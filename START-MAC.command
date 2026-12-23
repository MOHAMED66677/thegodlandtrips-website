#!/bin/bash
# Double-click to see the website on this Mac. Close the window to stop.
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"

if command -v node >/dev/null 2>&1; then
  node start.mjs "$@"
  code=$?
  # 1 = this version of Node is too old: use the ready copy below
  [ "$code" -ne 1 ] && { [ "$code" -eq 2 ] && read -r -p "Press Enter to close."; exit "$code"; }
fi

if [ ! -f site/index.html ]; then
  echo 'The folder "site" is missing. Install Node.js from https://nodejs.org, then double-click this file again.'
  read -r -p "Press Enter to close."
  exit 1
fi

# On a Mac without developer tools, /usr/bin/python3 only opens an "install" window: do not call it then.
py="$(command -v python3 || true)"
if [ "$py" = "/usr/bin/python3" ] && [ "$(uname)" = "Darwin" ] && ! xcode-select -p >/dev/null 2>&1; then py=""; fi

if [ -n "$py" ]; then
  cd site || exit 1
  port="$("$py" -c '
import socket
for p in range(3000, 3051):
    s = socket.socket()
    try:
        s.bind(("127.0.0.1", p)); s.close(); print(p); break
    except OSError:
        s.close()')"
  if [ -n "$port" ]; then
    echo
    echo "  The website is open at:  http://localhost:$port"
    echo
    echo "  Keep this window open while you look at it."
    echo "  To stop: close this window, or press Ctrl and C."
    echo
    if [ "$1" != "--no-open" ] && command -v open >/dev/null 2>&1; then (sleep 1; open "http://localhost:$port") & fi
    exec "$py" -m http.server "$port" --bind 127.0.0.1
  fi
  cd ..
fi

echo "Opening the website directly from the folder."
open site/index.html
