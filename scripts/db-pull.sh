#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

DB=cloudflare-template-app
STATE=frontend/.wrangler/state
SCHEMA=$(mktemp -t d1-schema)
DATA=$(mktemp -t d1-data)
trap 'rm -f "$SCHEMA" "$DATA"' EXIT

echo "Exporting remote $DB..."
pnpm exec wrangler d1 export "$DB" --remote -y --no-data --output "$SCHEMA"
pnpm exec wrangler d1 export "$DB" --remote -y --no-schema --output "$DATA"

echo "Removing local database..."
rm -rf "$STATE/v3/d1"

echo "Importing into local $DB..."
pnpm exec wrangler d1 execute "$DB" --local --persist-to "$STATE" --file "$SCHEMA"
pnpm exec wrangler d1 execute "$DB" --local --persist-to "$STATE" --file "$DATA"

echo "Done."
