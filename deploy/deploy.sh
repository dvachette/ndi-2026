#!/usr/bin/env bash
# Deploys one git tag of ndi-2026: fetch, checkout, build, start, wait for healthchecks.
#
# Installed as /usr/local/bin/ndi-2026-deploy by install.sh, and run as the dedicated user:
#   - by the CI, through SSH: the key is restricted to this command and the tag is the SSH
#     command line (`ssh deploy-ndi-2026@server v1.2.3` sets SSH_ORIGINAL_COMMAND=v1.2.3);
#   - by hand: sudo -u deploy-ndi-2026 ndi-2026-deploy /home/deploy-ndi-2026/ndi-2026 v1.2.3
# The repository holds the production .env (git-ignored). Rolling back is deploying an older tag.
set -euo pipefail

repo_dir=${1:?usage: ndi-2026-deploy <repo-dir> <tag>}
tag=${SSH_ORIGINAL_COMMAND:-${2:-}}

# Only release tags: the value comes from the network and ends up in git arguments
if [[ ! $tag =~ ^v[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.]+)?$ ]]; then
  echo "error: expected a release tag like v1.2.3, got '${tag}'" >&2
  exit 2
fi

cd "$repo_dir"
if [[ ! -f .env ]]; then
  echo "error: $repo_dir/.env is missing (run install.sh)" >&2
  exit 1
fi

exec 9>.deploy.lock
if ! flock --nonblock 9; then
  echo "error: another deployment is running" >&2
  exit 1
fi

echo "==> Fetching $tag"
git fetch --quiet --force --prune --tags origin
git -c advice.detachedHead=false checkout --quiet --force "refs/tags/$tag"

echo "==> Building and starting $tag"
# compose.yaml only: compose.override.yaml holds local development settings
docker compose \
  --project-name ndi-2026 \
  --file compose.yaml \
  --env-file .env \
  up --detach --build --wait --remove-orphans

docker image prune --force --filter "until=168h" >/dev/null
echo "$tag" >.deployed
echo "==> $tag deployed"
