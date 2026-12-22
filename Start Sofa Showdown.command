#!/bin/bash
# Double-click to play: serves the game locally and opens it in Google Chrome.
cd "$(dirname "$0")"
PORT=8765
OLD=$(lsof -tiTCP:$PORT -sTCP:LISTEN 2>/dev/null | head -1)
if [ -z "$OLD" ]; then
  python3 serve.py $PORT >/dev/null 2>&1 &
  SERVER=$!
  sleep 1
else
  OLDDIR=$(lsof -a -p "$OLD" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p')
  if [ "$OLDDIR" != "$(pwd -P)" ]; then
    echo "Port $PORT is already used by another server (process $OLD, folder: $OLDDIR)."
    echo "Stop it first: double-click Stop Sofa Showdown.command (or close that server's Terminal window)."
    exit 1
  fi
fi
open -a "Google Chrome" "http://localhost:$PORT/"
echo "Sofa Showdown is running at http://localhost:$PORT/"
echo "Leave this window open while you play. Close it (or press Ctrl+C) to stop."
[ -n "$SERVER" ] && wait $SERVER
