#!/usr/bin/env bash
# Run the isolated consumer matrix from Jenkins.
# The Playwright image supplies Chromium; pnpm is installed into a temporary
# prefix so the script can run as the unprivileged Jenkins agent user.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

PW_VERSION="$(node -p "require('./node_modules/@playwright/test/package.json').version")"
AGENT_CONTAINER="$(hostname)"

if docker inspect "$AGENT_CONTAINER" >/dev/null 2>&1; then
  echo '[ci] Running isolated install matrix in the Playwright image'
  docker run --rm \
    --network "container:${AGENT_CONTAINER}" \
    --volumes-from "$AGENT_CONTAINER" \
    --user "$(id -u):$(id -g)" \
    -e CI=1 \
    -e HOME=/tmp \
    -w "$ROOT" \
    "mcr.microsoft.com/playwright:v${PW_VERSION}-noble" \
    sh -lc '
      set -eu
      npm install --global --prefix /tmp/quark-ci-pnpm pnpm@10.15.0 >/tmp/quark-ci-pnpm.log 2>&1
      PATH="/tmp/quark-ci-pnpm/bin:$PATH" pnpm test:install
    '
else
  echo '[ci] Agent container not detected; using local pnpm'
  pnpm test:install
fi
