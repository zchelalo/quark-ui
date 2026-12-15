#!/usr/bin/env bash
# Run the catalog Playwright/axe suite from Jenkins.
# Inside the local Jenkins agent, Chromium is executed from the official
# Playwright image so the agent does not need browser system libraries.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

PW_VERSION="$(node -p "require('./node_modules/@playwright/test/package.json').version")"
AGENT_CONTAINER="$(hostname)"
SERVER_PID=""
SERVER_LOG="$(mktemp)"

cleanup() {
  local status=$?
  trap - EXIT INT TERM
  if [[ -n "$SERVER_PID" ]]; then
    kill "$SERVER_PID" >/dev/null 2>&1 || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
  rm -f "$SERVER_LOG"
  exit "$status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

if docker inspect "$AGENT_CONTAINER" >/dev/null 2>&1; then
  echo '[ci] Starting catalog dev server'
  pnpm dev --host 127.0.0.1 --port 5183 --strictPort >"$SERVER_LOG" 2>&1 &
  SERVER_PID=$!

  ready=0
  for _ in $(seq 1 80); do
    if curl -fsS http://127.0.0.1:5183/ >/dev/null 2>&1; then
      ready=1
      break
    fi
    sleep 0.25
  done
  if [[ "$ready" -ne 1 ]]; then
    cat "$SERVER_LOG" >&2
    exit 1
  fi

  echo "[ci] Running Playwright ${PW_VERSION} in the Playwright image"
  docker run --rm \
    --network "container:${AGENT_CONTAINER}" \
    --volumes-from "$AGENT_CONTAINER" \
    --user "$(id -u):$(id -g)" \
    -e CI=1 \
    -e HOME=/tmp \
    -w "$ROOT" \
    "mcr.microsoft.com/playwright:v${PW_VERSION}-noble" \
    node "$ROOT/node_modules/@playwright/test/cli.js" test --trace=off
else
  echo '[ci] Agent container not detected; using local Playwright'
  pnpm test:e2e
fi
