"""Genera entrega/presentacion.html: un único archivo que se abre con doble clic.
Sin ventana del presentador, sin guion y sin las teclas N y P. Al final comprueba que no se ha colado nada.
Uso:  python herramientas/generar_entrega.py"""
import base64, re, subprocess, sys, tempfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "entrega" / "presentacion.html"
FUERA = ["js/enlace.js"]                                   # lo único de la página principal que no se entrega
lee = lambda p: (RAIZ / p).read_text(encoding="utf8")

# Quien abra el archivo no conoce las teclas, así que aquí sí hay una navegación discreta
NAV_HTML = """<nav id="nav"><button type="button" data-n="-1" aria-label="Anterior">←</button><button type="button" data-n="1" aria-label="Siguiente">→</button><button type="button" data-n="r">Anexos</button></nav>"""
NAV_CSS = """#nav{position:absolute;right:120px;bottom:24px;display:flex;gap:8px;z-index:5}#nav button{font-size:18px;padding:5px 13px;color:var(--gris);border-color:var(--linea)}#escenario .fuente{width:1130px}"""
NAV_JS = """(()=>{const n=document.getElementById("nav"),p=()=>{const e=PRES.estado();n.children[0].disabled=e.n===1;n.children[1].disabled=e.n===e.total;n.children[2].textContent=e.reserva?"Volver":"Anexos"};
n.addEventListener("click",(e)=>{const b=e.target.closest("button");if(!b)return;b.dataset.n==="r"?PRES.reserva():PRES.mover(Number(b.dataset.n));b.blur()});PRES.alCambiar(p);p()})();"""


def sin_comentarios(js):
    js = re.sub(r"^\s*//.*\n", "", js, flags=re.M)
    js = re.sub(r"(?<=[;{},)])[ \t]+//[^\n\"'`]*$", "", js, flags=re.M)
    return re.sub(r"^\s*/\*.*?\*/\s*\n", "", js, flags=re.M | re.S)


def css(ruta):
    t = re.sub(r"/\*.*?\*/", "", lee(ruta), flags=re.S)
    return re.sub(r"url\(\.\./(fuentes/[^)]+)\)", lambda m: "url(data:font/woff2;base64," + base64.b64encode((RAIZ / m[1]).read_bytes()).decode() + ")", t)


def monta():
    h = re.sub(r"<!--.*?-->\n?", "", lee("index.html"), flags=re.S)
    h = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: f"<style>{css(m[1])}</style>", h)
    h = re.sub(r'<script src="([^"]+)"></script>\n?', lambda m: "" if m[1] in FUERA else f"<script>\n{sin_comentarios(lee(m[1]))}</script>\n", h)
    h = h.replace("</head>", f"<style>{NAV_CSS}</style>\n</head>").replace("</main>", NAV_HTML + "\n</main>").replace("</body>", f"<script>{NAV_JS}</script>\n</body>")
    return h


def comprueba(h):
    sin_fuentes = re.sub(r"base64,[A-Za-z0-9+/=]+", "base64,", h)
    mal = []
    for p in ["presenter", "presentador", "broadcastchannel", "postmessage", "window.open", "window.name", "main-pres", "guion", "objetivo:", "cronómetro", "localhost", "8001"]:
        if p in sin_fuentes.lower():
            i = sin_fuentes.lower().index(p)
            mal.append(f"aparece «{p}»: …{sin_fuentes[max(0, i - 40):i + 50]!r}")
    plano = re.sub(r"\s+", " ", sin_fuentes)
    frases = [f.strip() for t in re.findall(r'^\s+"(.*)",$', lee("js/guion.js"), flags=re.M) for f in re.split(r"(?<=[.?:])\s|\[[^\]]*\]", t)]
    frases = [f for f in frases if len(f) > 18]
    if len(frases) < 80:
        mal.append(f"solo he sabido leer {len(frases)} frases del guion; revisa el formato de guion.js")
    textos = re.sub(r"<[^>]+>", "", plano)
    colado = [f for f in frases if f in textos]
    mal += [f"frase del guion: «{f}»" for f in colado]
    for acot in re.findall(r"\[[A-ZÁÉÍÓÚ][^\]]{6,}\]", lee("js/guion.js")):
        if acot in textos:
            mal.append(f"acotación del guion: {acot}")
    for m in re.findall(r'(?:src|href)="([^"]+)"|url\(([^)]+)\)', sin_fuentes):
        u = m[0] or m[1]
        if not u.startswith(("data:", "#")):
            mal.append(f"recurso externo: {u}")
    return mal, len(frases)


def prueba_chrome():
    """Abre el archivo como con doble clic (file://) y mira que se pinta."""
    for exe in (r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"):
        if Path(exe).exists():
            r = subprocess.run([exe, "--headless=new", "--disable-gpu", "--user-data-dir=" + tempfile.mkdtemp(), "--virtual-time-budget=3000", "--dump-dom", SALIDA.as_uri() + "#/decision"],
                               capture_output=True, text=True, encoding="utf8", errors="replace", timeout=60)
            ok = bool(re.search(r'<section id="decision" class="activa"', r.stdout)) and 'data-red="HP"' in r.stdout and "<math" in r.stdout
            return ok
    return None


html = monta()
mal, n = comprueba(html)
if mal:
    print("NO se ha generado. Se ha colado algo:\n  - " + "\n  - ".join(mal))
    sys.exit(1)
SALIDA.parent.mkdir(exist_ok=True)
SALIDA.write_text(html, encoding="utf8", newline="\n")
ok = prueba_chrome()
print(f"{SALIDA}  ({SALIDA.stat().st_size / 1e6:.1f} MB)")
print(f"Comprobado: ninguna de las {n} frases del guion, ni presentador, ni teclas N/P, ni recursos externos.")
print({True: "Comprobado: se abre en Chrome con file://", False: "FALLO: Chrome no lo pinta bien", None: "Aviso: no encuentro Chrome para probarlo"}[ok])
sys.exit(0 if ok is not False else 1)
