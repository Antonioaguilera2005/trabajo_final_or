// VENTANA DEL PRESENTADOR. La principal manda: aquí solo se piden cambios y se pinta el estado que devuelve.
"use strict";
(() => {
  window.name = "presentador-puertos";
  const $ = (id) => document.getElementById(id), T = window.TEXTOS, G = window.GUION, C = window.CONTROLES;
  const canal = new BroadcastChannel("puertos-secos-presentacion"), di = (m) => canal.postMessage(m);
  let E = null, visto = 0, pintada = "", refresco = null;

  // --- cronómetro: se guarda la hora de inicio, así que aguanta recargas ---
  const CLAVE = "puertos.crono", nuevo = () => ({ inicio: 0, sec: null, desde: 0, acum: {} });
  let K = nuevo();
  try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g && g.inicio && Date.now() - g.inicio < 3 * 3600e3) K = g; } catch {}
  const guarda = () => localStorage.setItem(CLAVE, JSON.stringify(K));
  const mmss = (s) => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const meta = (id) => (G[id] ? G[id].objetivo : 0);
  function empieza() { if (K.inicio) return; K = { ...nuevo(), inicio: Date.now(), sec: E && E.id, desde: Date.now() }; guarda(); reloj(); }
  function cambiaSeccion(id) {
    if (!K.inicio || K.sec === id) return;
    const ya = Date.now();
    if (K.sec) K.acum[K.sec] = (K.acum[K.sec] || 0) + ya - K.desde;
    K.sec = id; K.desde = ya; guarda();
  }
  function reloj() {
    const ya = Date.now(), tot = K.inicio ? (ya - K.inicio) / 1000 : 0, id = E && E.id;
    const par = K.inicio && K.sec ? ((K.acum[K.sec] || 0) + ya - K.desde) / 1000 : 0;
    $("total").textContent = mmss(tot); $("parcial").textContent = mmss(par);
    $("crono").hidden = !!K.inicio;
    if (E) {
      const suma = E.secciones.reduce((s, x) => s + meta(x), 0);
      $("meta-total").textContent = "de " + mmss(suma); $("meta-parcial").textContent = "de " + mmss(meta(id));
      $("parcial").classList.toggle("pasado", !!K.inicio && par > meta(id));
      const i = E.secciones.indexOf(id);
      if (!K.inicio || i < 0) $("ritmo").textContent = "";
      else {                                              // retraso: tiempo real frente al previsto a estas alturas
        const antes = E.secciones.slice(0, i).reduce((s, x) => s + meta(x), 0), dif = Math.round(tot - antes - Math.min(par, meta(id)));
        $("ritmo").textContent = dif > 5 ? `Vais ${mmss(dif)} por detrás` : dif < -5 ? `Vais ${mmss(-dif)} por delante` : "Vais a tiempo";
        $("ritmo").classList.toggle("tarde", dif > 20);
      }
    }
  }
  setInterval(reloj, 250);

  // --- guion: la letra más grande con la que cabe entero ---
  function ajusta() {
    const c = $("caja"), g = $("guion");
    let a = 12, b = 60;
    while (b - a > 0.4) { const m = (a + b) / 2; g.style.fontSize = m + "px"; if (g.scrollHeight <= c.clientHeight && g.scrollWidth <= c.clientWidth) a = m; else b = m; }
    g.style.fontSize = a + "px";
  }
  new ResizeObserver(ajusta).observe($("caja"));
  document.fonts.ready.then(ajusta);

  function escribe(id) {
    const g = G[id] || { quien: "", texto: ["(Sin guion para esta sección)"] };
    $("quien").textContent = g.quien; $("quien").dataset.quien = g.quien;
    $("guion").replaceChildren(...g.texto.map((p) => {
      const e = document.createElement("p");
      p.split(/(\[[^\]]*\])/).forEach((t) => { if (t[0] === "[") { const m = document.createElement("mark"); m.textContent = t; e.append(m); } else e.append(t); });
      return e;
    }));
    ajusta();
  }

  function pinta() {
    const s = E;
    $("titulo").textContent = T[s.id].corto; $("cuenta").textContent = `${s.reserva ? "Reserva " : ""}${s.n} de ${s.total}`;
    const sig = s.siguiente, cambia = sig && G[sig] && G[sig].quien !== G[s.id].quien && !s.reserva ? ` (habla ${G[sig].quien})` : "";
    $("siguiente").textContent = sig ? T[sig].corto + cambia : s.reserva ? "Última de la reserva" : "Fin. Preguntas";
    $("atras").disabled = s.n === 1; $("adelante").disabled = s.n === s.total;
    if (pintada !== s.id) {
      pintada = s.id; escribe(s.id);
      const ids = Object.keys(C.LISTA).filter((k) => C.LISTA[k].sec === s.id);
      $("controles").replaceChildren(); refresco = ids.length ? C.pintar($("controles"), ids, (id, v) => di({ set: id, v })) : null;
      if (!$("lista-reserva").children.length) $("lista-reserva").append(...s.reservas.map((r) => { const b = document.createElement("button"); b.type = "button"; b.textContent = T[r].corto; b.dataset.id = r; b.onclick = () => di({ go: r }); return b; }));
      document.querySelectorAll("#lista-reserva button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.id === s.id));
      if (s.reserva || s.id === s.secciones.at(-1)) $("reserva").open = true; else $("reserva").open = false;
    }
    if (refresco) refresco(s.valores);
    reloj();
  }
  canal.onmessage = ({ data: m }) => {
    if (m.focusPresentador) return window.focus();
    if (!m.estado) return;
    visto = Date.now(); $("aviso").hidden = true;
    const antes = E && E.id; E = m.estado;
    if (antes && antes !== E.id && !K.inicio && !E.reserva && E.n >= 2) empieza();     // por si se olvida la T
    cambiaSeccion(E.id); pinta();
  };
  di({ pide: true });
  setInterval(() => { if (document.visibilityState === "visible") { di({ pide: true }); if (Date.now() - visto > 5000) $("aviso").hidden = false; } }, 2000);

  // --- volver a la principal: las dos vías a la vez ---
  function volver() {
    const w = window.open("", "main-pres");
    if (w) {
      let vacia = false;
      try { vacia = w.location.href === "about:blank"; } catch {}
      if (vacia) w.location.href = new URL("index.html", location.href).href + (E ? "#/" + E.id : "");
      w.focus();
    }
    di({ focus: true });
  }
  $("volver").onclick = volver;
  $("atras").onclick = () => di({ mover: -1 }); $("adelante").onclick = () => di({ mover: 1 });
  $("reinicia").onclick = () => di({ reinicia: true });
  $("crono").onclick = empieza;
  $("cero").onclick = () => { K = nuevo(); localStorage.removeItem(CLAVE); reloj(); };
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    if (!e.repeat && k === "p") { e.preventDefault(); return volver(); }
    if (!e.repeat && k === "t") return empieza();
    if (!e.repeat && k === "r") return di({ reserva: true });
    if (e.target.matches("input, textarea, select")) return;
    if (k === "arrowright" || k === "pagedown") { e.preventDefault(); di({ mover: 1 }); }
    else if (k === "arrowleft" || k === "pageup") { e.preventDefault(); di({ mover: -1 }); }
  });
  reloj();
})();
