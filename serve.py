"""Tiny local web server for Sofa Showdown.
Same as `python3 -m http.server`, but tells Chrome never to cache the game files,
so changes (new questions, settings pages, fixes) show up on a normal reload."""
import http.server, os, sys

class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def log_message(self, *args):  # keep the Terminal window quiet
        pass

os.chdir(os.path.dirname(os.path.abspath(__file__)))
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
http.server.ThreadingHTTPServer(('127.0.0.1', port), NoCacheHandler).serve_forever()
