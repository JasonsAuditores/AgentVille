#!/bin/bash
set -eu
cd "$(dirname "$0")"
exec python3 -B - <<'PY'
import sys
if sys.version_info < (3, 10):
    sys.exit("AgentVille needs Python 3.10 or newer.")
from http.server import ThreadingHTTPServer
import office
import os
import webbrowser
os.umask(0o077)
with ThreadingHTTPServer(("127.0.0.1",8765),office.Handler) as server:
    server.address="127.0.0.1:"+str(server.server_port)
    url="http://"+server.address+"/"
    print(url," · Control-C to quit",flush=True)
    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
PY
