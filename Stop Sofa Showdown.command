#!/bin/bash
# Double-click to stop any Sofa Showdown servers left running, e.g. from an old Terminal window
# or a copy of the game in another folder that is still holding the game's port.
cd "$(dirname "$0")"
PORT=${PORT:-8765}
HERE=$(pwd -P)

# The server on the game's port, plus any serve.py started from this folder (on any port).
PIDS=$(lsof -tiTCP:$PORT -sTCP:LISTEN 2>/dev/null)
for p in $(pgrep -f "serve\.py" 2>/dev/null); do
  d=$(lsof -a -p "$p" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p')
  [ "$d" = "$HERE" ] && PIDS="$PIDS $p"
done
PIDS=$(echo $PIDS | tr ' ' '\n' | sort -un)

STOPPED=0
for p in $PIDS; do
  NAME=$(ps -o comm= -p "$p" 2>/dev/null)
  [ -z "$NAME" ] && continue
  DIR=$(lsof -a -p "$p" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p')
  case "$(basename "$NAME" | tr 'A-Z' 'a-z')" in
    python*)
      echo "Stopping server (process $p, folder: $DIR)"
      kill "$p" 2>/dev/null
      for i in 1 2 3 4 5 6 7 8 9 10; do kill -0 "$p" 2>/dev/null || break; sleep 0.3; done
      kill -0 "$p" 2>/dev/null && kill -9 "$p" 2>/dev/null
      STOPPED=$((STOPPED + 1)) ;;
    *)
      echo "Port $PORT is used by $(basename "$NAME") (process $p), which isn't Sofa Showdown, so it was left running." ;;
  esac
done

if [ $STOPPED -eq 0 ]; then echo "No Sofa Showdown server was running."
else echo "Done. You can start the game again with Start Sofa Showdown.command."; fi
