#!/usr/bin/env python3
"""
FlowMate Safari-Compatible Server
Safari macOS 26+ ile uyumlu HTTP sunucu.
Vite'ın dev sunucusu Safari'de çalışmadığı için bu alternatif sunucuyu kullanıyoruz.
"""

import http.server
import socketserver
import os
import sys
import urllib.request
import urllib.error
import json

PORT = 8080
DIST_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'frontend', 'dist')
BACKEND_URL = 'http://127.0.0.1:4000'

# API proxy paths
API_PREFIXES = ['/auth', '/api', '/ai-plan', '/chat', '/chatbot', '/sentiment']

class FlowMateHandler(http.server.SimpleHTTPRequestHandler):
    """SPA routing + API proxy handler"""
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIST_DIR, **kwargs)
    
    def do_GET(self):
        # Check if this is an API request that needs proxying
        for prefix in API_PREFIXES:
            if self.path.startswith(prefix):
                self._proxy_request('GET')
                return
        
        # Check if the file exists in dist
        file_path = os.path.join(DIST_DIR, self.path.lstrip('/'))
        if os.path.isfile(file_path):
            super().do_GET()
        elif self.path.startswith('/assets/') or self.path.endswith(('.js', '.css', '.png', '.jpg', '.svg', '.ico', '.json', '.webmanifest')):
            super().do_GET()
        else:
            # SPA fallback - serve index.html for all routes
            self.path = '/index.html'
            super().do_GET()
    
    def do_POST(self):
        for prefix in API_PREFIXES:
            if self.path.startswith(prefix):
                self._proxy_request('POST')
                return
        self.send_error(404)
    
    def do_PUT(self):
        for prefix in API_PREFIXES:
            if self.path.startswith(prefix):
                self._proxy_request('PUT')
                return
        self.send_error(404)
    
    def do_DELETE(self):
        for prefix in API_PREFIXES:
            if self.path.startswith(prefix):
                self._proxy_request('DELETE')
                return
        self.send_error(404)
    
    def _proxy_request(self, method):
        """Proxy API requests to backend"""
        target_url = BACKEND_URL + self.path
        
        try:
            # Read request body for POST/PUT
            content_length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(content_length) if content_length > 0 else None
            
            # Create proxy request
            req = urllib.request.Request(target_url, data=body, method=method)
            
            # Copy relevant headers
            for header in ['Content-Type', 'Authorization', 'Accept']:
                value = self.headers.get(header)
                if value:
                    req.add_header(header, value)
            
            # Make the request
            with urllib.request.urlopen(req) as response:
                response_body = response.read()
                
                self.send_response(response.status)
                # Copy response headers
                for key, value in response.headers.items():
                    if key.lower() not in ('transfer-encoding', 'connection'):
                        self.send_header(key, value)
                # Add CORS headers
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(response_body)
                
        except urllib.error.HTTPError as e:
            error_body = e.read()
            self.send_response(e.code)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(error_body)
        except urllib.error.URLError as e:
            self.send_response(502)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            error_msg = json.dumps({'error': f'Backend bağlantı hatası: {str(e.reason)}'})
            self.wfile.write(error_msg.encode())
    
    def do_OPTIONS(self):
        """Handle CORS preflight"""
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.end_headers()
    
    def log_message(self, format, *args):
        """Custom log format"""
        print(f"[FlowMate] {self.client_address[0]} - {format % args}")


class DualStackServer(socketserver.TCPServer):
    """IPv4 + IPv6 dual stack server"""
    allow_reuse_address = True
    
    def server_bind(self):
        import socket
        self.socket = socket.socket(socket.AF_INET6, socket.SOCK_STREAM)
        self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        # Allow both IPv4 and IPv6
        self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        self.socket.bind(('::', PORT))
        self.server_address = self.socket.getsockname()


if __name__ == '__main__':
    if not os.path.isdir(DIST_DIR):
        print(f"❌ Dist klasörü bulunamadı: {DIST_DIR}")
        print("   Önce 'npm run build' çalıştırın")
        sys.exit(1)
    
    print(f"""
╔══════════════════════════════════════════════════╗
║  🚀 FlowMate Safari-Compatible Server          ║
╠══════════════════════════════════════════════════╣
║                                                  ║
║  📱 Safari:  http://localhost:{PORT}/             ║
║  🖥️  Chrome:  http://localhost:{PORT}/             ║
║  🔧 Backend: {BACKEND_URL}                  ║
║                                                  ║
║  ✅ IPv4 + IPv6 destekli                        ║
║  ✅ SPA routing aktif                           ║
║  ✅ API proxy aktif                             ║
║                                                  ║
╚══════════════════════════════════════════════════╝
""")
    
    try:
        with DualStackServer(('::', PORT), FlowMateHandler) as httpd:
            httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n⏹️  Sunucu kapatıldı.")
    except OSError as e:
        if 'Address already in use' in str(e):
            print(f"❌ Port {PORT} zaten kullanımda!")
            print(f"   Çözüm: kill $(lsof -t -i :{PORT})")
        else:
            raise
