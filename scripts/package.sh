#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RELEASE_DIR="$ROOT_DIR/release"
STAGE_DIR="$RELEASE_DIR/family-heritage-portal"
ARCHIVE_PATH="$RELEASE_DIR/family-heritage-portal-deploy.tar.gz"

if [ ! -d "$ROOT_DIR/dist" ]; then
  echo "dist/ not found. Run 'npm run build' first." >&2
  exit 1
fi

rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR"

cp -R "$ROOT_DIR/dist" "$STAGE_DIR/dist"
cp "$ROOT_DIR/nginx.conf" "$STAGE_DIR/nginx.conf"
cp "$ROOT_DIR/Dockerfile.prebuilt" "$STAGE_DIR/Dockerfile"
cp "$ROOT_DIR/docker-compose.yml" "$STAGE_DIR/docker-compose.yml"
cp "$ROOT_DIR/serve.mjs" "$STAGE_DIR/serve.mjs"
cp "$ROOT_DIR/DEPLOY.md" "$STAGE_DIR/DEPLOY.md"

tar -czf "$ARCHIVE_PATH" -C "$RELEASE_DIR" "family-heritage-portal"
rm -rf "$STAGE_DIR"

echo "Created deployment archive: $ARCHIVE_PATH"

