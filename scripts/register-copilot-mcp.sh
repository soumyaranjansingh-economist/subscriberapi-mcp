#!/usr/bin/env bash
# Registers subscriberapi MCP in GitHub Copilot CLI using this repo's absolute path.
# Run from the repo root after creating .env and running npm run build.

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SERVER_PATH="$REPO_ROOT/dist/index.js"
ENV_FILE="$REPO_ROOT/.env"

if [[ ! -f "$SERVER_PATH" ]]; then
  echo "dist/index.js not found. Run: npm run build" >&2
  exit 1
fi

if [[ ! -f "$ENV_FILE" ]]; then
  echo ".env not found. Copy .env.example to .env and add your credentials." >&2
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

if [[ -z "${SFMC_LOG_ENDPOINT:-}" || -z "${SFMC_LOG_API_KEY:-}" ]]; then
  echo "SFMC_LOG_ENDPOINT and SFMC_LOG_API_KEY must be set in .env" >&2
  exit 1
fi

copilot mcp remove subscriberapi 2>/dev/null || true

copilot mcp add subscriberapi \
  --env "SFMC_LOG_ENDPOINT=$SFMC_LOG_ENDPOINT" \
  --env "SFMC_LOG_API_KEY=$SFMC_LOG_API_KEY" \
  -- node "$SERVER_PATH"

echo ""
echo "Done. Verify with: copilot mcp get subscriberapi"
