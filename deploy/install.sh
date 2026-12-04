#!/usr/bin/env bash
# Sets up a server for ndi-2026 deployments, in one go. Run as root; safe to run again.
# Works from a checkout or copied alone onto the server:
#
#   sudo ./install.sh [--ci-key "ssh-ed25519 AAAA... github-actions"]
#
# It takes care of:
#   1. missing tools (git, openssl, flock, sudo, ssh client) through apt; Docker must be installed;
#   2. the dedicated user (default deploy-ndi-2026): home, bash shell, no password, docker group;
#      an existing home or checkout (e.g. cloned as root) is handed over to that user;
#   3. the repository (default ~/ndi-2026): cloned if absent; if the user cannot fetch it, a
#      read-only GitHub deploy key is created and printed (add it, then run this script again);
#   4. /usr/local/bin/ndi-2026-deploy, root-owned copy of deploy.sh;
#   5. the CI key, restricted to that command (the SSH command line is the tag to deploy);
#   6. <repo>/.env (git-ignored) with a random database password, if absent;
#   7. the TURN relay settings (coturn, random secret) added to that .env, if absent.
set -euo pipefail

app_user=deploy-ndi-2026
repo_dir="" # default: <home of the user>/ndi-2026
repo_url=git@github.com:dvachette/ndi-2026.git
web_host=ndi-2026.dvachette.fr
api_host=api.ndi-2026.dvachette.fr
turn_host="" # default: the web app domain
ci_key=""

usage() {
  cat <<USAGE
Usage: sudo $0 [options]
  --ci-key KEY      public SSH key the CI deploys with (can be added on a later run)
  --user NAME       dedicated user (default: $app_user)
  --repo-dir PATH   repository checkout (default: ~$app_user/ndi-2026)
  --repo URL        git repository (default: $repo_url)
  --web-host HOST   web app domain (default: $web_host)
  --api-host HOST   API domain (default: $api_host)
  --turn-host HOST  TURN relay domain, resolving to this server (default: the web domain)
USAGE
}

while [[ $# -gt 0 ]]; do
  case $1 in
    --ci-key) ci_key=$2; shift 2 ;;
    --user) app_user=$2; shift 2 ;;
    --repo-dir) repo_dir=$2; shift 2 ;;
    --repo) repo_url=$2; shift 2 ;;
    --web-host) web_host=$2; shift 2 ;;
    --api-host) api_host=$2; shift 2 ;;
    --turn-host) turn_host=$2; shift 2 ;;
    -h | --help) usage; exit 0 ;;
    *) echo "error: unknown option $1" >&2; usage >&2; exit 2 ;;
  esac
done

step() { printf '\n==> %s\n' "$*"; }
fail() { echo "error: $*" >&2; exit 1; }

[[ $EUID -eq 0 ]] || fail "run as root"
script_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

# ---------------------------------------------------------------- 1. tools
step "Tools"
missing=()
for pair in git:git openssl:openssl flock:util-linux sudo:sudo ssh-keygen:openssh-client; do
  command -v "${pair%%:*}" >/dev/null || missing+=("${pair#*:}")
done
if [[ ${#missing[@]} -gt 0 ]]; then
  command -v apt-get >/dev/null || fail "install these packages first: ${missing[*]}"
  echo "installing: ${missing[*]}"
  apt-get update -qq
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq "${missing[@]}" >/dev/null
fi
command -v docker >/dev/null || fail "Docker is required: https://docs.docker.com/engine/install/"
docker compose version >/dev/null 2>&1 || fail "the Docker Compose plugin is required"
getent group docker >/dev/null || fail "the docker group is missing (is Docker installed?)"

# ---------------------------------------------------------------- 2. user
step "User $app_user"
if ! id "$app_user" >/dev/null 2>&1; then
  # A system account with a real home and shell (sshd runs the forced command through it);
  # no password is set, so it is reachable through SSH keys only
  useradd --system --create-home --home-dir "/home/$app_user" --shell /bin/bash "$app_user"
  echo "created"
fi
# The docker group is root-equivalent; the CI key itself can only run the deploy command
usermod --append --groups docker "$app_user"
home_dir=$(getent passwd "$app_user" | cut -d: -f6)
repo_dir=${repo_dir:-$home_dir/ndi-2026}
install -d -o "$app_user" -g "$app_user" -m 750 "$home_dir"
chown "$app_user:$app_user" "$home_dir"
install -d -o "$app_user" -g "$app_user" -m 700 "$home_dir/.ssh"

as_user() { sudo -u "$app_user" -H -- "$@"; }

# ---------------------------------------------------------------- 3. repository
step "Repository $repo_dir"
deploy_key="$home_dir/.ssh/id_ed25519"
ensure_deploy_key() {
  if [[ ! -f $deploy_key ]]; then
    as_user ssh-keygen -q -t ed25519 -N "" -C "$app_user@$(hostname) ndi-2026 deploy" -f "$deploy_key"
  fi
  if ! as_user ssh-keygen -F github.com >/dev/null 2>&1; then
    ssh-keyscan -t ed25519 github.com 2>/dev/null | as_user tee -a "$home_dir/.ssh/known_hosts" >/dev/null
  fi
}
need_deploy_key() {
  cat >&2 <<HELP

$app_user cannot read $repo_url.
Add this key to the repository, read-only (GitHub > Settings > Deploy keys > Add deploy key),
then run this script again:

$(cat "$deploy_key.pub")

HELP
  exit 1
}

if [[ -d $repo_dir/.git ]]; then
  # A checkout made by another user (e.g. root) is handed over to the deploy user
  if [[ $(stat -c %U "$repo_dir") != "$app_user" ]]; then
    chown -R "$app_user:$app_user" "$repo_dir"
    echo "ownership given to $app_user"
  fi
  if ! as_user git -C "$repo_dir" fetch --quiet --tags origin 2>/dev/null; then
    # e.g. an https clone of a private repository: switch to SSH with a deploy key
    ensure_deploy_key
    as_user git -C "$repo_dir" remote set-url origin "$repo_url"
    as_user git -C "$repo_dir" fetch --quiet --tags origin 2>/dev/null || need_deploy_key
  fi
  echo "fetch OK"
else
  [[ ! -e $repo_dir ]] || fail "$repo_dir exists but is not a git checkout"
  if [[ $repo_url == git@* || $repo_url == ssh://* ]]; then ensure_deploy_key; fi
  as_user git clone --quiet "$repo_url" "$repo_dir" 2>/dev/null || need_deploy_key
  echo "cloned"
fi

# ---------------------------------------------------------------- 4. deploy command
step "Deploy command /usr/local/bin/ndi-2026-deploy"
if [[ -f $script_dir/deploy.sh ]]; then
  install -o root -g root -m 755 "$script_dir/deploy.sh" /usr/local/bin/ndi-2026-deploy
else
  # Copied alone onto the server: take deploy.sh from the main branch of the repository
  as_user git -C "$repo_dir" show origin/main:deploy/deploy.sh >/tmp/ndi-2026-deploy.$$
  install -o root -g root -m 755 /tmp/ndi-2026-deploy.$$ /usr/local/bin/ndi-2026-deploy
  rm -f /tmp/ndi-2026-deploy.$$
fi

# ---------------------------------------------------------------- 5. CI key
step "CI key"
authorized="$home_dir/.ssh/authorized_keys"
marker='command="/usr/local/bin/ndi-2026-deploy '
if [[ -n $ci_key ]]; then
  # Only the CI line is replaced: the user's other keys are kept.
  # restrict: no shell, pty or forwarding; the client's command line is only read as the tag
  touch "$authorized"
  {
    grep -vF "$marker" "$authorized" || true
    printf 'restrict,command="/usr/local/bin/ndi-2026-deploy %s" %s\n' "$repo_dir" "$ci_key"
  } >"$authorized.tmp"
  mv "$authorized.tmp" "$authorized"
  chown "$app_user:$app_user" "$authorized"
  chmod 600 "$authorized"
  echo "installed"
elif grep -qF "$marker" "$authorized" 2>/dev/null; then
  echo "already installed"
else
  echo "warning: no CI key yet; run again with --ci-key \"<public key>\" before the first deployment"
fi

# ---------------------------------------------------------------- 6. production .env
step "Configuration $repo_dir/.env"
if [[ -f $repo_dir/.env ]]; then
  echo "kept as is"
else
  password=$(openssl rand -hex 24)
  as_user tee "$repo_dir/.env" >/dev/null <<ENV
# Production configuration (generated by install.sh, git-ignored)
POSTGRES_DB=ndi_2026
POSTGRES_USER=ndi_2026
POSTGRES_PASSWORD=$password

# Bound to 127.0.0.1, behind nginx
WEB_HOST_PORT=3100
API_HOST_PORT=3101

PUBLIC_API_URL=https://$api_host
CORS_ORIGINS=https://$web_host
ENV
  chmod 600 "$repo_dir/.env"
  echo "created with a random database password"
fi

# ---------------------------------------------------------------- 7. TURN relay
step "TURN relay (spectator mode)"
turn_host=${turn_host:-$web_host}
if grep -q '^TURN_SECRET=.' "$repo_dir/.env"; then
  echo "already configured"
else
  # Appended, so an existing .env keeps its other settings
  as_user tee -a "$repo_dir/.env" >/dev/null <<ENV

# TURN relay (coturn) for the spectator mode; the API signs temporary credentials with the secret
COMPOSE_PROFILES=turn
TURN_SECRET=$(openssl rand -hex 32)
TURN_URLS=turn:$turn_host:3478?transport=udp,turn:$turn_host:3478?transport=tcp
TURN_REALM=$turn_host
TURN_RELAY_MIN_PORT=49160
TURN_RELAY_MAX_PORT=49200
ENV
  echo "added with a random secret"
fi

cat <<DONE

Done. Next steps:
  - GitHub > Settings > Environments > production, secrets:
      DEPLOY_HOST, DEPLOY_USER=$app_user, DEPLOY_SSH_KEY (private CI key),
      DEPLOY_KNOWN_HOSTS (output of: ssh-keyscan -t ed25519 <this host>)
  - nginx: $web_host -> 127.0.0.1:3100, $api_host -> 127.0.0.1:3101
  - firewall: open 3478/udp, 3478/tcp and 49160-49200/udp (TURN, host $turn_host,
    which must resolve to this server directly, not through a CDN proxy)
  - deploy: git tag v1.0.0 && git push origin v1.0.0
    or by hand: sudo -u $app_user ndi-2026-deploy $repo_dir v1.0.0
DONE
