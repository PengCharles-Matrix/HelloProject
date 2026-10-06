#!/usr/bin/env bash
set -u
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUN="$ROOT/.run"
echo '=== Finance Accounting status ==='
if curl -fsS --max-time 2 http://127.0.0.1:3000/api/health >/tmp/finance-api-health 2>/dev/null; then
  echo 'Backend:  ONLINE'; cat /tmp/finance-api-health
else echo 'Backend:  OFFLINE'; fi
if curl -fsS --max-time 2 http://127.0.0.1:5173 >/dev/null 2>&1; then echo 'Frontend: ONLINE'; else echo 'Frontend: OFFLINE'; fi
for service in backend frontend; do
  f="$RUN/$service.pid"
  if [[ -f "$f" ]]; then
    pid=$(cat "$f" 2>/dev/null || true)
    if [[ "$pid" =~ ^[0-9]+$ ]] && kill -0 "$pid" 2>/dev/null; then echo "$service PID: $pid (alive)"; else echo "$service PID: stale"; fi
  else echo "$service PID: not recorded"; fi
done
