#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUN="$ROOT/.run"
mkdir -p "$RUN"

port_pids() {
  local port="$1"
  if command -v lsof >/dev/null 2>&1; then
    lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true
  else
    fuser -n tcp "$port" 2>/dev/null | tr ' ' '\n' | grep -E '^[0-9]+$' || true
  fi
}

kill_tree() {
  local pid="$1"
  [[ "$pid" =~ ^[0-9]+$ ]] || return 0
  kill -0 "$pid" 2>/dev/null || return 0
  local child
  while read -r child; do
    [[ -n "$child" ]] && kill_tree "$child"
  done < <(pgrep -P "$pid" 2>/dev/null || true)
  kill "$pid" 2>/dev/null || true
}

# PID files first, including npm and Prisma Studio launcher PIDs.
for f in "$RUN/frontend.pid" "$RUN/frontend.launcher.pid" \
         "$RUN/backend.pid" "$RUN/backend.launcher.pid" \
         "$RUN/prisma-studio.pid" "$RUN/prisma-studio.launcher.pid"; do
  [[ -f "$f" ]] || continue
  pid="$(cat "$f" 2>/dev/null || true)"
  kill_tree "$pid"
done
# Port-based cleanup makes stop reliable even if a previous launcher lost its PID file.
for port in 5173 3000 5555; do
  while read -r pid; do
    [[ -n "$pid" ]] && kill_tree "$pid"
  done < <(port_pids "$port")
done

sleep 1
for port in 5173 3000 5555; do
  while read -r pid; do
    [[ -n "$pid" ]] && kill -KILL "$pid" 2>/dev/null || true
  done < <(port_pids "$port")
done

rm -f "$RUN/frontend.pid" "$RUN/frontend.launcher.pid" \
      "$RUN/backend.pid" "$RUN/backend.launcher.pid" \
      "$RUN/prisma-studio.pid" "$RUN/prisma-studio.launcher.pid"
echo "Finance Accounting stopped."
