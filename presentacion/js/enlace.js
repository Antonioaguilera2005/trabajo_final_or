// ENLACE CON EL PRESENTADOR (solo en la ventana principal). La versión de entrega no incluye este archivo.
// Mensajes que llegan: {go: 3} o {go: "r-hga"}, {mover: 1}, {set: "lambda", v: 8}, {reserva: true}, {reinicia: true}, {focus: true}, {pide: true}
// Mensaje que sale:    {estado: {...}}
"use strict";
(() => {
  window.name = "main-pres";
  const canal = new BroadcastChannel("puertos-secos-presentacion"), P = window.PRES;
  const enviar = () => canal.postMessage({ estado: P.estado() });
  P.alCambiar(enviar);
  canal.onmessage = ({ data: m }) => {
    if (m.go) P.ir(m.go);
    else if (m.mover) P.mover(m.mover);
    else if (m.set) P.fijar(m.set, m.v);
    else if (m.reserva) P.reserva();
    else if (m.reinicia) P.reinicia();
    else if (m.focus) window.focus();
    else if (m.pide) enviar();
  };
  function presentador() {
    // Con nombre y sin dirección: si ya está abierta, no la recarga
    const w = window.open("", "presentador-puertos", `popup,width=${Math.min(1280, screen.availWidth)},height=${Math.min(800, screen.availHeight)}`);
    if (!w) return;
    let vacia = true;
    try { vacia = w.location.href === "about:blank"; } catch {}
    if (vacia) w.location.href = new URL("presenter.html", location.href).href;
    w.focus();
    canal.postMessage({ focusPresentador: true });
  }
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    if (["p", "n"].includes(e.key.toLowerCase())) { e.preventDefault(); presentador(); }
  });
  enviar();
})();
