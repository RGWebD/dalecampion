import http.server, socketserver, os, sys, functools
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site'))
H = functools.partial(http.server.SimpleHTTPRequestHandler)
H.log_message = lambda *a: None
with socketserver.TCPServer(('127.0.0.1', 0), H) as s:
    open('/tmp/tb-port', 'w').write(str(s.server_address[1])); s.serve_forever()
