"""Tiny local web server for Sofa Showdown (macOS and Windows).
Same as `python3 -m http.server`, but tells the browser never to cache the game files,
so changes (new questions, settings pages, fixes) show up on a normal reload.

It also saves the question packs made on the pack editor page (editor.html) as .json files in the packs folder:
  GET /api/packs          every pack, plus the list of hidden built-in questions
  PUT /api/packs/<id>     save a pack        DELETE /api/packs/<id>   delete one
  PUT /api/hidden         save the list of hidden built-in questions
Only pages from this server can change them (the browser's Origin header is checked), and the server only
listens on this computer (127.0.0.1).

Usage: python3 serve.py [PORT] [--open]
  --open  open the game in Chrome (or Edge, or the default browser) once the server is up."""
import http.server, json, os, re, subprocess, sys, threading, urllib.request, webbrowser

HERE = os.path.dirname(os.path.abspath(__file__))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
OPEN = '--open' in sys.argv
port = int(args[0]) if args else 8765
url = f'http://localhost:{port}/'
PACKS = os.path.join(HERE, 'packs')
API_VERSION = 1
PACK_ID = re.compile(r'^[a-z0-9][a-z0-9-]{0,59}$')
KINDS = {'questions', 'films', 'songs', 'pictures'}
MAX_BODY = 8 * 1024 * 1024


def read_json(path, default):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def write_json(path, data):
    """Write via a temporary file, so a crash never leaves half a pack."""
    os.makedirs(PACKS, exist_ok=True)
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write('\n')
    os.replace(tmp, path)


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    # Set the types ourselves: on some Windows PCs the registry maps .js to text/plain,
    # and Chrome then refuses to run the game's scripts.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
                      '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
                      '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
                      '.avif': 'image/avif', '.bmp': 'image/bmp'}

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *args):  # keep the Terminal / Command Prompt window quiet
        pass

    # ---- pack API ----
    def send_json(self, code, data):
        body = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def api_path(self):
        path = self.path.split('?', 1)[0]
        return path if path == '/api' or path.startswith('/api/') else None

    def same_origin(self):
        """Changes must come from a page of this server, not from some other website open in the browser."""
        origin = self.headers.get('Origin')
        return origin in (f'http://localhost:{port}', f'http://127.0.0.1:{port}')

    def body_json(self):
        if not (self.headers.get('Content-Type') or '').startswith('application/json'):
            raise ValueError('expected JSON')
        n = int(self.headers.get('Content-Length') or 0)
        if n <= 0 or n > MAX_BODY:
            raise ValueError('too big' if n > 0 else 'empty')
        return json.loads(self.rfile.read(n).decode('utf-8'))

    def list_packs(self):
        packs = []
        if os.path.isdir(PACKS):
            for name in sorted(os.listdir(PACKS)):
                pid = name[:-5] if name.endswith('.json') else ''
                if not PACK_ID.match(pid) or pid == 'hidden':
                    continue
                p = read_json(os.path.join(PACKS, name), None)
                if isinstance(p, dict) and p.get('kind') in KINDS and isinstance(p.get('items'), list):
                    packs.append({**p, 'id': pid})
        hidden = read_json(os.path.join(PACKS, 'hidden.json'), {})
        return {'version': API_VERSION, 'packs': packs, 'hidden': hidden if isinstance(hidden, dict) else {}}

    def do_GET(self):
        path = self.api_path()
        if path is None:
            return super().do_GET()
        if path == '/api/packs':
            return self.send_json(200, self.list_packs())
        self.send_json(404, {'error': 'not found'})

    def do_PUT(self):
        path = self.api_path()
        if path is None:
            return self.send_json(405, {'error': 'not allowed'})
        if not self.same_origin():
            return self.send_json(403, {'error': 'only the game’s own pages can save packs'})
        try:
            data = self.body_json()
        except ValueError as e:
            return self.send_json(400, {'error': str(e)})
        if path == '/api/hidden':
            if not isinstance(data, dict):
                return self.send_json(400, {'error': 'expected an object'})
            clean = {k: [str(x) for x in v][:20000] for k, v in data.items() if k in KINDS and isinstance(v, list)}
            write_json(os.path.join(PACKS, 'hidden.json'), clean)
            return self.send_json(200, {'ok': True})
        pid = path[len('/api/packs/'):] if path.startswith('/api/packs/') else ''
        if not PACK_ID.match(pid) or pid == 'hidden':
            return self.send_json(400, {'error': 'bad pack id'})
        if not isinstance(data, dict) or data.get('kind') not in KINDS or not isinstance(data.get('items'), list):
            return self.send_json(400, {'error': 'not a pack'})
        data.pop('id', None)
        write_json(os.path.join(PACKS, pid + '.json'), data)
        self.send_json(200, {'ok': True, 'id': pid})

    def do_DELETE(self):
        path = self.api_path() or ''
        if not self.same_origin():
            return self.send_json(403, {'error': 'only the game’s own pages can delete packs'})
        pid = path[len('/api/packs/'):] if path.startswith('/api/packs/') else ''
        if not PACK_ID.match(pid) or pid == 'hidden':
            return self.send_json(400, {'error': 'bad pack id'})
        try:
            os.remove(os.path.join(PACKS, pid + '.json'))
        except FileNotFoundError:
            pass
        self.send_json(200, {'ok': True})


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
    """Is the server already on this port serving this very folder? 'old' if it's an older copy without the pack API."""
    try:
        with urllib.request.urlopen(url + 'index.html', timeout=2) as r:
            remote = r.read()
        with open(os.path.join(HERE, 'index.html'), 'rb') as f:
            if remote != f.read():
                return False
    except Exception:
        return False
    try:
        with urllib.request.urlopen(url + 'api/packs', timeout=2) as r:
            return json.load(r).get('version') == API_VERSION or 'old'
    except Exception:
        return 'old'


os.chdir(HERE)
try:
    server = Server(('127.0.0.1', port), NoCacheHandler)
except OSError:
    running = already_serving_this_game()
    if running == 'old':
        print(f'An older version of the Sofa Showdown server is still running at {url}.')
        print('Run "Stop Sofa Showdown" in this folder, then start the game again.')
        sys.exit(1)
    if running:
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
