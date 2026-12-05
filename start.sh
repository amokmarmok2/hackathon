#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PY_BIN="${PY_BIN:-python3}"

if [ -x "$HOME/Projects/myenv/bin/python" ]; then
  PY_BIN="$HOME/Projects/myenv/bin/python"
fi

if [ ! -f "$ROOT_DIR/BackEnd/.env" ]; then
  cp "$ROOT_DIR/BackEnd/.env.example" "$ROOT_DIR/BackEnd/.env"
  echo "[!] Created BackEnd/.env from .env.example"
fi

echo "[1/3] Running DB migrations & seed..."
(cd "$ROOT_DIR/BackEnd" && "$PY_BIN" migrate.py && "$PY_BIN" seed.py)

echo "[2/3] Starting static frontend on http://127.0.0.1:3000 ..."
(cd "$ROOT_DIR" && "$PY_BIN" -m http.server 3000 >/tmp/eco_frontend.log 2>&1) &
FRONT_PID=$!

echo "[3/3] Starting FastAPI backend on http://127.0.0.1:8000 ..."
trap "kill $FRONT_PID 2>/dev/null || true" EXIT
cd "$ROOT_DIR/BackEnd"
exec "$PY_BIN" -m uvicorn API:app --host 0.0.0.0 --port 8000

