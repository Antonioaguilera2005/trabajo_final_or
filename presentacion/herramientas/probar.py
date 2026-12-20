"""Prueba de la presentación en Chrome, con las dos ventanas abiertas y visibles.
Necesita:  pip install websocket-client      y el servidor en marcha (iniciar.bat).
Uso:       python herramientas/probar.py
No toques el teclado ni el ratón mientras dura (1-2 minutos)."""
import base64, ctypes, json, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
import websocket

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
URL, PUERTO = "http://localhost:8001/", 9391
user32 = ctypes.windll.user32
user32.SetProcessDPIAware()
user32.GetForegroundWindow.restype = ctypes.c_void_p
fallos, sesiones = [], {}


class Pagina:
    def __init__(s, t):
        s.id, s.ws, s.n, s.log = t["id"], websocket.create_connection(t["webSocketDebuggerUrl"]), 0, []
        for m in ("Runtime.enable", "Log.enable", "Page.enable"):
            s.c(m)

    def c(s, m, **k):
        s.n += 1
        s.ws.send(json.dumps(dict(id=s.n, method=m, params=k)))
        while True:
            r = json.loads(s.ws.recv())
            if r.get("id") == s.n:
                return r.get("result", r)
            if r.get("method") in ("Runtime.exceptionThrown", "Log.entryAdded"):
                s.log.append(json.dumps(r)[:500])

    def js(s, e):
        r = s.c("Runtime.evaluate", expression=e, returnByValue=True, awaitPromise=True)
        if "exceptionDetails" in r:
            raise RuntimeError(json.dumps(r["exceptionDetails"])[:400])
        return r["result"].get("value")

    def tecla(s, k):
        cod = {"ArrowRight": 39, "ArrowLeft": 37, "PageDown": 34, "PageUp": 33}.get(k, ord(k.upper()[0]))
        base = dict(key=k, code=k if len(k) > 1 else "Key" + k.upper(), windowsVirtualKeyCode=cod)
        s.c("Input.dispatchKeyEvent", type="keyDown", **base, **({"text": k} if len(k) == 1 else {}))
        s.c("Input.dispatchKeyEvent", type="keyUp", **base)
        time.sleep(0.35)

    def centro(s, sel):
        return json.loads(s.js(f"(()=>{{const r=document.querySelector({json.dumps(sel)}).getBoundingClientRect();return JSON.stringify([r.left,r.top,r.width,r.height])}})()"))

    def clic(s, sel):
        x, y, w, h = s.centro(sel)
        for t in ("mousePressed", "mouseReleased"):
            s.c("Input.dispatchMouseEvent", type=t, x=x + w / 2, y=y + h / 2, button="left", clickCount=1)
        time.sleep(0.35)

    def arrastra(s, sel, a, b, medio=None):
        x, y, w, h = s.centro(sel)
        ev = lambda t, q: s.c("Input.dispatchMouseEvent", type=t, x=x + w * q, y=y + h / 2, button="left", buttons=1, clickCount=1)
        ev("mousePressed", a)
        for i in range(1, 9):
            ev("mouseMoved", a + (b - a) * i / 8)
            time.sleep(0.04)
        r = medio() if medio else None
        ev("mouseReleased", b)
        time.sleep(0.35)
        return r

    def foto(s, f):
        Path(f).write_bytes(base64.b64decode(s.c("Page.captureScreenshot")["data"]))


def ver(nombre, ok, dato=""):
    print(("  bien   " if ok else "  FALLO  ") + nombre + (f"  ({dato})" if dato != "" else ""))
    if not ok:
        fallos.append(nombre)


def paginas():
    return [t for t in json.load(urllib.request.urlopen(f"http://127.0.0.1:{PUERTO}/json")) if t["type"] == "page"]


def busca(txt, espera=6):
    fin = time.time() + espera
    while time.time() < fin:
        for t in paginas():
            if txt in t["url"]:
                if t["id"] not in sesiones:
                    sesiones[t["id"]] = Pagina(t)
                return sesiones[t["id"]]
        time.sleep(0.2)
    return None


def delante():
    h = user32.GetForegroundWindow()
    b = ctypes.create_unicode_buffer(300)
    user32.GetWindowTextW(h, b, 300)
    return b.value


def trae(titulo):
    """Pone delante una ventana de la prueba, como si se hiciera clic en ella en la barra de tareas."""
    hallada = []
    tipo = ctypes.WINFUNCTYPE(ctypes.c_bool, ctypes.c_void_p, ctypes.c_void_p)

    def mira(h, _):
        b = ctypes.create_unicode_buffer(300)
        user32.GetWindowTextW(ctypes.c_void_p(h), b, 300)
        if titulo in b.value and "Chrome" in b.value and user32.IsWindowVisible(ctypes.c_void_p(h)):
            hallada.append(h)
        return True
    user32.EnumWindows(tipo(mira), None)
    for _ in range(3):
        if not hallada or titulo in delante():
            break
        h = ctypes.c_void_p(hallada[0])
        yo = ctypes.windll.kernel32.GetCurrentThreadId()
        otro = user32.GetWindowThreadProcessId(ctypes.c_void_p(user32.GetForegroundWindow()), None)
        user32.AttachThreadInput(yo, otro, True)
        user32.ShowWindow(h, 5); user32.BringWindowToTop(h); user32.SetForegroundWindow(h)
        user32.AttachThreadInput(yo, otro, False)
        time.sleep(0.7)
    return titulo in delante()


def pulsa_real(vk, debe):
    """Tecla de verdad, por Windows. Solo si delante está una ventana de esta prueba."""
    if debe not in delante():
        return False
    user32.keybd_event(vk, 0, 0, 0)
    user32.keybd_event(vk, 0, 2, 0)
    time.sleep(1.0)
    return True


def main():
    fotos = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if fotos: fotos.mkdir(parents=True, exist_ok=True)
    proc = subprocess.Popen([CHROME, f"--remote-debugging-port={PUERTO}", "--remote-allow-origins=*", "--no-first-run", "--no-default-browser-check",
                             "--user-data-dir=" + tempfile.mkdtemp(), "--window-position=0,0", "--window-size=1300,800", URL], stderr=subprocess.DEVNULL)
    try:
        for _ in range(60):
            try:
                paginas(); break
            except OSError:
                time.sleep(0.25)
        A = busca("localhost:8001")
        time.sleep(1)
        sec = lambda: A.js("location.hash.slice(2) || 'pregunta'")
        val = lambda k: A.js(f"PRES.estado().valores[{json.dumps(k)}]")
        print("\n1. Abrir el presentador")
        ver("window.name de la principal", A.js("window.name") == "main-pres")
        A.tecla("p")
        B = busca("presenter.html")
        ver("P abre presenter.html", B is not None)
        time.sleep(1.2)
        tit = lambda: B.js("document.getElementById('titulo').textContent")
        ver("recibe el estado al abrirse", tit() == "La pregunta", tit())
        A.tecla("n"); time.sleep(.5)
        ver("N no abre una segunda", sum("presenter.html" in t["url"] for t in paginas()) == 1)

        print("\n2. Cambiar de sección desde las dos")
        A.tecla("ArrowRight"); ver("→ en la principal", (sec(), tit()) == ("problema", "El problema"), tit())
        ver("el cronómetro arranca solo en la 2.ª", B.js("!!JSON.parse(localStorage.getItem('puertos.crono')||'{}').inicio"))
        B.tecla("ArrowRight"); ver("→ en el presentador", (sec(), tit()) == ("literatura", "De dónde viene"), sec())
        A.tecla("PageDown"); ver("AvPág en la principal", sec() == "modelo")
        B.tecla("PageUp"); ver("RePág en el presentador", sec() == "literatura")
        B.clic("#adelante"); ver("botón → del presentador", sec() == "modelo")
        A.js("PRES.ir('conclusiones')"); time.sleep(.4); A.tecla("ArrowRight"); ver("la flecha no entra en la reserva", sec() == "conclusiones")
        A.tecla("r"); ver("R abre la reserva", sec() == "r-estrategia", sec())
        A.tecla("ArrowRight"); ver("flechas dentro de la reserva", sec() == "r-operacion")
        B.tecla("r"); ver("R vuelve a la sección de antes", sec() == "conclusiones", sec())
        B.clic("#lista-reserva button:nth-child(4)"); ver("ir a una reserva desde el presentador", sec() == "r-hga", sec()); A.tecla("r")

        print("\n3. Controles en los dos sentidos")
        A.js("PRES.ir('decision')"); time.sleep(1.3)
        otro = lambda P, k: P.js(f"Number(document.querySelector('{'#controles ' if P is B else ''}[data-control={k}] input').value)")
        m = A.arrastra("#decision [data-control=lambda] input", .1, .7, lambda: otro(B, "lambda"))
        ver("slider λ en la principal, durante el arrastre", m > 8, f"presentador {m}")
        ver("slider λ, al soltar", val("lambda") == otro(B, "lambda") and val("lambda") > 8, val("lambda"))
        ver("se elige HH", A.js("document.getElementById('d-red').textContent") == "HH")
        m = B.arrastra("#controles [data-control=eps] input", .8, .61, lambda: otro(A, "eps"))
        ver("slider ε en el presentador, durante el arrastre", 425 < m < 435, f"principal {m}")
        ver("slider ε, al soltar", val("eps") == otro(A, "eps") == otro(B, "eps"), val("eps"))
        ver("el foco se quita al soltar", A.js("document.activeElement===document.body") and B.js("document.activeElement===document.body"))
        B.js("document.querySelector('#controles input').focus()"); B.tecla("ArrowRight"); ver("con el foco en un slider, la flecha no cambia de sección", sec() == "decision")
        B.js("document.activeElement.blur()")
        for s, k, b, v in (("modelo", "demanda", "alta", "alta"), ("instancia", "diseno", "HH", "HH"), ("minimo", "regla", "corregida", "corregida"), ("incertidumbre", "plan", "escenarios", "escenarios"), ("fantasmas", "signo", "igual", "igual")):
            A.js(f"PRES.ir({json.dumps(s)})"); time.sleep(1)
            B.clic(f"#controles [data-control={k}] [data-v='{b}']")
            ver(f"botón {k} desde el presentador", val(k) == v and A.js(f"document.querySelector('section.activa [data-control={k}] [data-v=\"{b}\"]').getAttribute('aria-pressed')") == "true")
            ini = A.js(f"CONTROLES.LISTA['{k}'].inicio")
            A.clic(f"section.activa [data-control={k}] [data-v='{ini}']")
            ver(f"botón {k} desde la principal", B.js(f"document.querySelector('#controles [data-control={k}] [data-v=\"{ini}\"]').getAttribute('aria-pressed')") == "true")

        print("\n4. Recargar las dos")
        A.js("PRES.ir('decision')"); time.sleep(.4); lam = val("lambda"); antes = B.js("localStorage.getItem('puertos.crono')")
        B.c("Page.reload"); time.sleep(1.5); ver("el presentador se recupera", tit() == "Coste o emisiones", tit())
        ver("el cronómetro sigue", json.loads(B.js("localStorage.getItem('puertos.crono')"))["inicio"] == json.loads(antes)["inicio"])
        A.c("Page.reload"); time.sleep(1.5); ver("la principal conserva sección y controles", sec() == "decision" and val("lambda") == lam, lam)
        trae("PRESENTADOR"); B.tecla("ArrowRight"); ver("siguen enlazadas después", sec() == "minimo"); trae("Puertos secos bajo demanda"); A.tecla("ArrowLeft"); ver("y en el otro sentido", tit() == "Coste o emisiones")

        print("\n5. Tecla P: traer la ventana al frente (teclas reales de Windows)")
        a, b = "Puertos secos bajo demanda", "PRESENTADOR"
        for modo in ("normal", "pantalla completa"):
            ver(f"{modo}: ventana principal delante", trae(a), delante())
            if modo != "normal" and not pulsa_real(0x7A, a):
                ver("F11", False, "la ventana de la prueba no estaba delante"); break
            time.sleep(1.2)
            for i in range(3):
                ok = pulsa_real(0x50, a); ver(f"{modo}: P va al presentador, vez {i + 1}", ok and b in delante(), delante())
                ok = pulsa_real(0x50, b); ver(f"{modo}: P vuelve a la principal, vez {i + 1}", ok and a in delante(), delante())
            if modo != "normal":
                ver("sigue a pantalla completa", A.js("innerHeight===screen.height"), A.js("innerWidth+'×'+innerHeight"))
        n = len(paginas()); ver("no se han abierto ventanas de más", n == 2, n)
        ver("P no ha recargado nada", sec() == "decision")

        print("\n6. Guion: cabe entero en todas las secciones")
        for w, h in ((1280, 720), (1000, 600)):
            B.c("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=1, mobile=False); time.sleep(.4)
            tam = {}
            for s in json.loads(A.js("JSON.stringify(PRES.estado().secciones.concat(PRES.estado().reservas))")):
                A.js(f"PRES.ir('{s}')"); time.sleep(.35)
                c, t = json.loads(B.js("JSON.stringify([document.getElementById('guion').scrollHeight<=document.getElementById('caja').clientHeight,parseFloat(document.getElementById('guion').style.fontSize)])"))
                tam[s] = t
                if not c: ver(f"guion de {s} a {w}×{h}", False)
                if fotos and w == 1280 and s in ("modelo", "decision", "instancia", "conclusiones"): B.foto(fotos / f"p_{s}.png")
            ver(f"a {w}×{h}", min(tam.values()) >= 14, f"letra de {min(tam.values()):.0f} a {max(tam.values()):.0f} px")
        ver("sin errores en la consola", not A.log and not B.log, "\n".join(A.log + B.log))
    finally:
        proc.terminate()
    print(f"\n{'TODO BIEN' if not fallos else 'FALLOS: ' + '; '.join(fallos)}")
    return 1 if fallos else 0


sys.exit(main())
