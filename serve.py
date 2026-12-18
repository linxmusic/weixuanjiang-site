# -*- coding: utf-8 -*-
"""本地服务：强制不缓存，改完刷新就能看到。"""
import http.server, socketserver, os, sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8802
os.chdir(os.path.dirname(os.path.abspath(__file__)))

class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()
    def log_message(self, *a):
        pass

with socketserver.ThreadingTCPServer(('127.0.0.1', PORT), H) as httpd:
    print(f'星火镇本地服务 http://127.0.0.1:{PORT}/index.html')
    httpd.serve_forever()
