#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

PROJECT_DIR="$(pwd -P)"
PORT="${PORT:-3000}"
DIST_DIR="$PROJECT_DIR/dist"
WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

/usr/bin/time -p test -d "$PROJECT_DIR/public"
/usr/bin/time -p mkdir -p "$DIST_DIR" "$WEB_DIR"

# Produce a clean static deployment from the source directory.
/usr/bin/time -p find "$DIST_DIR" -mindepth 1 -delete
/usr/bin/time -p cp -a "$PROJECT_DIR/public/." "$DIST_DIR/"

# Some static setups use an npm script, but this project has no dependencies.
/usr/bin/time -p test -f "$DIST_DIR/index.html"

/usr/bin/time -p /usr/bin/python3 - "$WEB_DIR/deployment-output.json" "$PROJECT_DIR" "$DIST_DIR" <<'PY'
import json
import os
import sys

metadata_path, project_dir, dist_dir = sys.argv[1:]
with open(metadata_path, "w", encoding="utf-8") as handle:
    json.dump({"project": os.path.abspath(project_dir), "directory": os.path.abspath(dist_dir)}, handle)
PY

printf 'Serving %s on http://127.0.0.1:%s\n' "$DIST_DIR" "$PORT"
exec /usr/bin/time -p /usr/bin/python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$DIST_DIR"
