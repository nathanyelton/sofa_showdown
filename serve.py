"""Tiny local web server for Sofa Showdown (macOS and Windows).
Same as `python3 -m http.server`, but tells the browser never to cache the game files,
so changes (new questions, settings pages, fixes) show up on a normal reload.

Usage: python3 serve.py [PORT] [--open]
  --open  open the game in Chrome (or Edge, or the default browser) once the server is up."""
import http.server, os, subprocess, sys, threading, urllib.request, webbrowser

HERE = os.path.dirname(os.path.abspath(__file__))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
OPEN = '--open' in sys.argv
port = int(args[0]) if args else 8765
url = f'http://localhost:{port}/'


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    # Set the types ourselves: on some Windows PCs the registry maps .js to text/plain,
    # and Chrome then refuses to run the game's scripts.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
                      '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml'}

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *args):  # keep the Terminal / Command Prompt window quiet
        pass


class Server(http.server.ThreadingHTTPServer):
    # On Windows, address reuse would let two servers share the port silently.
    allow_reuse_address = sys.platform != 'win32'


def open_browser():
    if sys.platform == 'win32':
        for p in (r'%ProgramFiles%\Google\Chrome\Application\chrome.exe',
                  r'%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe',
                  r'%LocalAppData%\Google\Chrome\Application\chrome.exe',
                  r'%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe',
                  r'%ProgramFiles%\Microsoft\Edge\Application\msedge.exe'):
            p = os.path.expandvars(p)
            if os.path.isfile(p):
                subprocess.Popen([p, url])
                return
    webbrowser.open(url)


def already_serving_this_game():
    """Is the server already on this port serving this very folder?"""
    try:
        with urllib.request.urlopen(url + 'index.html', timeout=2) as r:
            remote = r.read()
        with open(os.path.join(HERE, 'index.html'), 'rb') as f:
            return remote == f.read()
    except Exception:
        return False


os.chdir(HERE)
try:
    server = Server(('127.0.0.1', port), NoCacheHandler)
except OSError:
    if already_serving_this_game():
        print(f'Sofa Showdown is already running at {url}')
        if OPEN:
            open_browser()
        sys.exit(0)
    print(f'Port {port} is already in use by another program or another copy of the game.')
    print('Close the other Sofa Showdown window, or run "Stop Sofa Showdown" in this folder, and try again.')
    sys.exit(1)

if OPEN:
    threading.Timer(0.5, open_browser).start()
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
