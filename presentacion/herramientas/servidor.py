"""Servidor local de la presentación (puerto 8001). Sin caché: lo que edites se ve al recargar.

Con --abrir, abre la presentación en Chrome en cuanto el servidor está listo.
"""
import os
import socket
import sys
import threading
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PUERTO = 8001


class Manejador(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".woff2": "font/woff2"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *a):
        pass


class Servidor(ThreadingHTTPServer):
    allow_reuse_address = False      # en Windows, evita que dos servidores compartan el puerto sin avisar


class Servidor6(Servidor):
    address_family = socket.AF_INET6


def abrir():
    if "--abrir" not in sys.argv:
        return
    url = f"http://localhost:{PUERTO}/index.html"
    try:
        os.startfile("chrome.exe", arguments=url)
    except (OSError, AttributeError, TypeError):      # sin Chrome: el navegador que haya
        webbrowser.open(url)


manejador = partial(Manejador, directory=str(Path(__file__).resolve().parent.parent))
try:
    s = Servidor(("127.0.0.1", PUERTO), manejador)
except OSError:
    abrir()
    sys.exit(f"El puerto {PUERTO} ya está en uso. Lo más probable es que la presentación ya esté en marcha.")
try:      # «localhost» también puede ser ::1; sin esto, cada conexión puede esperar a que falle
    threading.Thread(target=Servidor6(("::1", PUERTO), manejador).serve_forever, daemon=True).start()
except OSError:
    pass
abrir()
try:
    s.serve_forever()
except KeyboardInterrupt:
    pass
