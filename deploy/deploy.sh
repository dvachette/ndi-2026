#!/usr/bin/env bash
# Deploys one git tag of ndi-2026: fetch, checkout, build, start, wait for healthchecks.
#
# Installed as /usr/local/bin/ndi-2026-deploy by install.sh, and run as the dedicated user:
#   - by the CI, through SSH: the key is restricted to this command and the tag is the SSH
#     command line (`ssh ndi2026@server v1.2.3` sets SSH_ORIGINAL_COMMAND=v1.2.3);
#   - by hand: sudo -u ndi2026 ndi-2026-deploy /srv/ndi-2026 v1.2.3
# Rolling back is deploying an older tag.
set -euo pipefail

app_dir=${1:?usage: ndi-2026-deploy <app-dir> <tag>}
tag=${SSH_ORIGINAL_COMMAND:-${2:-}}

# Only release tags: the value comes from the network and ends up in git arguments
if [[ ! $tag =~ ^v[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.]+)?$ ]]; then
  echo "error: expected a release tag like v1.2.3, got '${tag}'" >&2
  exit 2
fi

exec 9>"$app_dir/deploy.lock"
if ! flock --nonblock 9; then
  echo "error: another deployment is running" >&2
  exit 1
fi

cd "$app_dir/repo"
echo "==> Fetching $tag"
git fetch --quiet --force --prune --tags origin
git -c advice.detachedHead=false checkout --quiet --force "refs/tags/$tag"

echo "==> Building and starting $tag"
# compose.yaml only: compose.override.yaml holds local development settings
docker compose \
  --project-name ndi-2026 \
  --file compose.yaml \
  --env-file "$app_dir/.env" \
  up --detach --build --wait --remove-orphans

docker image prune --force --filter "until=168h" >/dev/null
echo "$tag" >"$app_dir/DEPLOYED"
echo "==> $tag deployed"
