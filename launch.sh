#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUN="$ROOT/.run"
mkdir -p "$RUN"
API="http://127.0.0.1:3000/api/health"
WEB="http://127.0.0.1:5173"
ORM="http://127.0.0.1:5555"
BACKEND_PORT=3000
FRONTEND_PORT=5173
ORM_PORT=5555

require_cmd() { command -v "$1" >/dev/null 2>&1 || { echo "ERROR: $1 is required." >&2; exit 1; }; }
require_cmd npm
require_cmd curl

up() { curl -fsS --max-time 2 "$1" >/dev/null 2>&1; }
port_pid() {
  if command -v lsof >/dev/null 2>&1; then
    lsof -tiTCP:"$1" -sTCP:LISTEN 2>/dev/null | head -n1 || true
  else
    fuser -n tcp "$1" 2>/dev/null | awk '{print $1}' || true
  fi
}

start_backend() {
  echo "Starting backend..."
  (cd "$ROOT/backend" && exec npm start) >"$RUN/backend.log" 2>&1 &
  echo $! >"$RUN/backend.launcher.pid"
  for i in {1..30}; do
    if up "$API"; then
      local pid; pid="$(port_pid "$BACKEND_PORT")"
      [[ -n "$pid" ]] && echo "$pid" >"$RUN/backend.pid"
      return 0
    fi
    sleep 1
  done
  return 1
}

start_frontend() {
  echo "Starting frontend..."
  (cd "$ROOT/frontend" && exec npm start -- --host 127.0.0.1) >"$RUN/frontend.log" 2>&1 &
  echo $! >"$RUN/frontend.launcher.pid"
  for i in {1..30}; do
    if up "$WEB"; then
      local pid; pid="$(port_pid "$FRONTEND_PORT")"
      [[ -n "$pid" ]] && echo "$pid" >"$RUN/frontend.pid"
      return 0
    fi
    sleep 1
  done
  return 1
}

start_studio() {
  echo "Starting Prisma Studio..."
  (cd "$ROOT/backend" && exec npm run prisma:studio -- --hostname 127.0.0.1) >"$RUN/prisma-studio.log" 2>&1 &
  echo $! >"$RUN/prisma-studio.launcher.pid"
  for i in {1..30}; do
    if up "$ORM"; then
      local pid; pid="$(port_pid "$ORM_PORT")"
      [[ -n "$pid" ]] && echo "$pid" >"$RUN/prisma-studio.pid"
      return 0
    fi
    sleep 1
  done
  return 1
}

if ! up "$API"; then
  start_backend || { echo "ERROR: Backend failed. See $RUN/backend.log" >&2; exit 1; }
else
  pid="$(port_pid "$BACKEND_PORT")"; [[ -n "$pid" ]] && echo "$pid" >"$RUN/backend.pid"
fi
if ! up "$WEB"; then
  start_frontend || { echo "ERROR: Frontend failed. See $RUN/frontend.log" >&2; exit 1; }
else
  pid="$(port_pid "$FRONTEND_PORT")"; [[ -n "$pid" ]] && echo "$pid" >"$RUN/frontend.pid"
fi

if ! up "$ORM"; then
  start_studio || { echo "ERROR: Prisma Studio failed. See $RUN/prisma-studio.log" >&2; exit 1; }
else
  pid="$(port_pid "$ORM_PORT")"; [[ -n "$pid" ]] && echo "$pid" >"$RUN/prisma-studio.pid"
fi

echo
echo "Finance Accounting is running."
echo "Frontend:      $WEB"
echo "Backend:       http://127.0.0.1:3000"
echo "Prisma Studio: $ORM"

if command -v firefox >/dev/null 2>&1; then
  # Open one Firefox window, with the frontend and Prisma Studio as two tabs.
  nohup firefox --new-window "$WEB" >/dev/null 2>&1 &
  sleep 1
  nohup firefox --new-tab "$ORM" >/dev/null 2>&1 &
elif command -v xdg-open >/dev/null 2>&1; then
  nohup xdg-open "$WEB" >/dev/null 2>&1 &
  nohup xdg-open "$ORM" >/dev/null 2>&1 &
fi
