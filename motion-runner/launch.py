"""Serve the bundled game only on the local loopback interface."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

class GameFiles(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      '.wasm': 'application/wasm', '.mjs': 'text/javascript'}

    def log_message(self, fmt, *args):
        pass

if __name__ == '__main__':
    root = Path(__file__).resolve().parent / 'dist'
    handler = partial(GameFiles, directory=str(root))
    try:
        server = ThreadingHTTPServer(('127.0.0.1', 8877), handler)
    except OSError:
        server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    with server:
        address = 'http://127.0.0.1:%d/' % server.server_port
        print('拾光疾跑  · ', address, flush=True)
        print('保持窗口开启。按 Control + C 结束游戏。', flush=True)
        webbrowser.open(address)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
