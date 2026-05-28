#!/usr/bin/env python3
"""
CORS Proxy for AP Chemistry Knowledge Gap Map
Run: python3 proxy.py
Then open the app in your browser.
"""

import http.server
import socketserver
import urllib.request
import json

PORT = 8766

class ProxyHandler(http.server.BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Target-Url, X-Api-Key, Anthropic-Version')
        self.end_headers()

    def do_POST(self):
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length)

        target_url = self.headers.get('X-Target-Url')
        if not target_url:
            self.send_error(400, 'Missing X-Target-Url header')
            return

        # Build forwarded headers
        forward_headers = {'Content-Type': 'application/json'}
        for h in ['Authorization', 'X-Api-Key', 'Anthropic-Version']:
            val = self.headers.get(h)
            if val:
                forward_headers[h] = val

        try:
            req = urllib.request.Request(
                target_url,
                data=body,
                headers=forward_headers,
                method='POST'
            )

            with urllib.request.urlopen(req, timeout=120) as response:
                self.send_response(response.status)
                self.send_header('Access-Control-Allow-Origin', '*')
                content_type = response.headers.get('Content-Type', 'application/json')
                self.send_header('Content-Type', content_type)
                self.end_headers()
                self.wfile.write(response.read())

        except urllib.error.HTTPError as e:
            self.send_response(e.code)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            error_body = e.read()
            self.wfile.write(error_body)

        except Exception as e:
            self.send_response(500)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'error': str(e)}).encode())

    def log_message(self, format, *args):
        print(f"[PROXY] {args[0]}")

if __name__ == '__main__':
    print(f"=" * 50)
    print(f"CORS Proxy running on http://localhost:{PORT}")
    print(f"=" * 50)
    print("Keep this terminal open while using the app.")
    print("Press Ctrl+C to stop.")
    print(f"=" * 50)
    with socketserver.TCPServer(("", PORT), ProxyHandler) as httpd:
        httpd.serve_forever()
