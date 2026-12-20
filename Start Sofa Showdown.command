#!/bin/bash
# Double-click to play: serves the game locally and opens it in Google Chrome.
cd "$(dirname "$0")"
PORT=8765
if ! lsof -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  python3 serve.py $PORT >/dev/null 2>&1 &
  SERVER=$!
  sleep 1
fi
open -a "Google Chrome" "http://localhost:$PORT/"
echo "Sofa Showdown is running at http://localhost:$PORT/"
echo "Leave this window open while you play. Close it (or press Ctrl+C) to stop."
[ -n "$SERVER" ] && wait $SERVER
