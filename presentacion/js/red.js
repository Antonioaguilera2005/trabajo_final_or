// LA RED. Un único dibujo que se transforma entre secciones: nodos, arcos, pilas de contenedores y barras de actividad.
// Las animaciones van con setInterval y se calculan con la hora: si el navegador las frena, terminan igual en su sitio.
"use strict";
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const COLOR = { road: [214, 84, 28], rail: [15, 82, 138], linea: [23, 32, 42], gris: [197, 205, 213], tinta: [23, 32, 42], claro: [255, 255, 255] };
  const mezcla = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t))})`;
  const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  const el = (n, padre, at = {}) => { const e = document.createElementNS(NS, n); for (const k in at) e.setAttribute(k, at[k]); padre.append(e); return e; };
  const at2 = (e, o) => { for (const k in o) e.setAttribute(k, o[k]); };
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function crear(svg) {
    const capas = ["arcos", "viajeros", "nodos", "pilas", "barras"].reduce((o, k) => ((o[k] = el("g", svg)), o), {});
    const N = {}, A = {}, P = {}, B = {};                // cada uno: {act, ini, fin, ...elementos}
    let t0 = 0, dur = 0, reloj = 0, viajes = [], ultima = null;

    // --- creación perezosa ---
    function nodo(id) {
      if (N[id]) return N[id];
      const g = el("g", capas.nodos), tipo = id[0], n = { id, tipo, g, act: { x: 0, y: 0, r: 0, o: 0, a: 0 }, txt: "", sub: "", nuevo: true };
      if (tipo === "c") n.f = el("circle", g);
      else { n.f = el("rect", g); if (tipo === "h") n.f2 = el("rect", g, { fill: "none" }); }
      n.t = el("text", g, { class: "nombre", "text-anchor": "middle" });
      n.s = el("text", g, { class: "subnombre", "text-anchor": "middle" });
      n.in = el("text", g, { class: "dentro", "text-anchor": "middle" });
      return (N[id] = n);
    }
    function arco(id, tipo) {
      if (A[id]) return A[id];
      const g = el("g", capas.arcos), a = { id, tipo, g, act: { w: 2, o: 0, a: 0, k: 0, n: 0 } };
      a.p = el("path", g, { fill: "none", "stroke-linecap": "round" });
      if (tipo === "rail") a.q = el("path", g, { fill: "none", stroke: "#fff", "stroke-dasharray": "9 9" });
      a.t = el("text", g, { class: "caudal", "text-anchor": "middle", fill: mezcla(COLOR[tipo], COLOR[tipo], 0) });
      [a.de, a.a] = id.replace("~", "").split(">");
      return (A[id] = a);
    }
    const CONT = { w: 15, h: 8, dx: 18, dy: 11 };
    function pila(id) {
      if (P[id]) return P[id];
      const g = el("g", capas.pilas);
      return (P[id] = { g, t: el("text", g, { class: "falsos" }), cajas: [], act: { x: 0, y: 0, o: 0, n: 0, extra: 0, fant: 0, e: 1 }, col: 5, nuevo: true });
    }
    function barra(id) {
      if (B[id]) return B[id];
      const g = el("g", capas.barras), b = { g, act: { x: 0, y: 0, o: 0, v: 0, m: 1 }, nuevo: true };
      b.hueco = el("rect", g, { class: "hueco", rx: 3 }); b.lleno = el("rect", g, { class: "lleno", rx: 3 }); b.t = el("text", g, { class: "actividad" });
      return (B[id] = b);
    }

    // --- geometría ---
    const puertoH = (n) => n.act.r * 1.9;
    function camino(a) {
      const u = N[a.de].act, v = N[a.a].act, esP = N[a.a].tipo === "p";
      let x1 = u.x, y1 = u.y, x2 = v.x, y2 = v.y;
      if (esP) { y2 = v.y + Math.max(-0.8, Math.min(0.8, (u.y - v.y) / 330 + a.act.k * 0.9)) * puertoH(N[a.a]); x2 = v.x - v.r * 0.6; }
      const dx = x2 - x1, dy = y2 - y1, cx = (x1 + x2) / 2 + dy * a.act.k * -1, cy = (y1 + y2) / 2 + dx * a.act.k;
      const corta = (x, y, r) => { const d = Math.hypot(cx - x, cy - y) || 1; return [x + ((cx - x) / d) * r, y + ((cy - y) / d) * r]; };
      [x1, y1] = corta(x1, y1, u.r * 1.12 + 4);
      if (!esP) [x2, y2] = corta(x2, y2, v.r * 1.12 + 4); else x2 -= 5;
      return { x1, y1, cx, cy, x2, y2 };
    }
    const punto = (c, t) => { const s = 1 - t; return [s * s * c.x1 + 2 * s * t * c.cx + t * t * c.x2, s * s * c.y1 + 2 * s * t * c.cy + t * t * c.y2]; };

    // --- pintar el estado actual ---
    function pintar() {
      for (const n of Object.values(N)) {
        const s = n.act, v = s.o > 0.004;
        n.g.style.display = v ? "" : "none";
        if (!v) continue;
        n.g.setAttribute("opacity", s.o.toFixed(3));
        const borde = mezcla(COLOR.gris, COLOR.tinta, Math.max(s.a, 0)), relleno = mezcla(COLOR.claro, COLOR.tinta, s.a), gr = Math.max(1.6, s.r * 0.13);
        const at = at2;
        if (n.tipo === "c") at(n.f, { cx: s.x, cy: s.y, r: s.r, fill: relleno, stroke: borde, "stroke-width": gr });
        else {
          const w = n.tipo === "p" ? s.r * 0.6 : s.r, h = n.tipo === "p" ? puertoH(n) : s.r;
          at(n.f, { x: s.x - w, y: s.y - h, width: 2 * w, height: 2 * h, rx: n.tipo === "p" ? 3 : s.r * 0.2, fill: relleno, stroke: borde, "stroke-width": gr });
          n.f.setAttribute("stroke-dasharray", n.tipo !== "p" && s.a < 0.5 ? `${s.r * 0.35} ${s.r * 0.25}` : "none");
          if (n.f2) n.f2.style.display = n.dentro ? "none" : "";
          if (n.f2) { const k = s.r * 0.52; at(n.f2, { x: s.x - k, y: s.y - k, width: 2 * k, height: 2 * k, rx: 2, stroke: mezcla(COLOR.gris, COLOR.claro, s.a), "stroke-width": gr }); }
        }
        n.in.textContent = n.dentro || "";
        if (n.dentro) at2(n.in, { x: s.x, y: s.y + s.r * 0.27, "font-size": (s.r * 0.78).toFixed(1), fill: mezcla([120, 132, 144], COLOR.claro, s.a) });
        const lado = n.derecha, tx = lado ? s.x + s.r + 16 : s.x;
        n.t.setAttribute("text-anchor", lado ? "start" : "middle"); n.s.setAttribute("text-anchor", lado ? "start" : "middle");
        const base = s.y + (lado ? -4 : n.arriba ? -s.r - 12 : (n.tipo === "p" ? puertoH(n) : s.r) + (n.fs || 22) + 5);
        at2(n.t, { x: tx, y: base, "font-size": n.fs || 22, opacity: n.to == null ? 1 : n.to });
        at2(n.s, { x: tx, y: base + (n.fs || 22) * 1.08, "font-size": (n.fs || 22) * 0.86, opacity: n.to == null ? 1 : n.to });
      }
      for (const a of Object.values(A)) {
        const s = a.act, v = s.o > 0.004;
        a.g.style.display = v ? "" : "none";
        if (!v) continue;
        const c = camino(a), d = `M${c.x1.toFixed(1)} ${c.y1.toFixed(1)}Q${c.cx.toFixed(1)} ${c.cy.toFixed(1)} ${c.x2.toFixed(1)} ${c.y2.toFixed(1)}`;
        a.g.setAttribute("opacity", s.o.toFixed(3));
        a.p.setAttribute("d", d); a.p.setAttribute("stroke", mezcla(COLOR.gris, COLOR[a.tipo], s.a)); a.p.setAttribute("stroke-width", s.w.toFixed(2));
        if (a.q) { a.q.setAttribute("d", d); a.q.setAttribute("stroke-width", Math.max(0, s.w * 0.36).toFixed(2)); a.q.setAttribute("opacity", s.a * (s.w > 3 ? 1 : 0)); }
        const txt = a.et != null ? a.et : s.n > 0.5 && a.num ? String(Math.round(s.n)) : "";
        if (a.t.textContent !== txt) a.t.textContent = txt;
        if (txt) { const [x, y] = punto(c, a.pos || 0.5); a.t.setAttribute("x", x); a.t.setAttribute("y", a.bajo ? y + s.w / 2 + 25 : y - s.w / 2 - 9); a.t.setAttribute("font-size", a.et != null ? 20 : 25); }
      }
      for (const p of Object.values(P)) {
        const s = p.act, total = Math.round(s.n) + Math.round(s.extra) + Math.round(s.fant);
        p.g.style.display = s.o > 0.004 ? "" : "none"; p.g.setAttribute("opacity", s.o);
        const falsos = Math.round(s.fant);
        p.t.textContent = falsos ? window.ETIQUETAS.noExisten.replace("{n}", falsos) : "";
        p.t.setAttribute("x", s.x); p.t.setAttribute("y", s.y - Math.ceil(total / p.col) * CONT.dy * s.e - 10);
        while (p.cajas.length < total) p.cajas.push(el("rect", p.g, { rx: 1.5 }));
        p.cajas.forEach((r, i) => {
          if (i >= total) { r.style.display = "none"; return; }
          r.style.display = "";
          const f = Math.floor(i / p.col), c = i % p.col, e = s.e;
          r.setAttribute("x", s.x + c * CONT.dx * e); r.setAttribute("y", s.y - (f + 1) * CONT.dy * e); r.setAttribute("width", CONT.w * e); r.setAttribute("height", CONT.h * e);
          r.setAttribute("class", i < Math.round(s.n) ? "caja" : i < Math.round(s.n) + Math.round(s.extra) ? "caja extra" : "caja fantasma");
        });
      }
      for (const b of Object.values(B)) {
        const s = b.act, e = 3.2, w = s.m * e, l = Math.min(s.v, s.m) * e;
        b.g.style.display = s.o > 0.004 ? "" : "none"; b.g.setAttribute("opacity", s.o);
        b.hueco.setAttribute("x", s.x - w / 2); b.hueco.setAttribute("y", s.y); b.hueco.setAttribute("width", w); b.hueco.setAttribute("height", 13);
        b.lleno.setAttribute("x", s.x - w / 2); b.lleno.setAttribute("y", s.y); b.lleno.setAttribute("width", Math.max(0, l)); b.lleno.setAttribute("height", 13);
        b.t.setAttribute("x", s.x); b.t.setAttribute("y", s.y + 36); b.t.setAttribute("text-anchor", "middle");
        const txt = (Math.round(s.v) < Math.round(s.m) ? window.ETIQUETAS.deMinimo : window.ETIQUETAS.sobraMinimo).replace("{v}", Math.round(s.v)).replace("{m}", Math.round(s.m));
        if (b.t.textContent !== txt) b.t.textContent = txt;
      }
    }

    // --- transición ---
    const TODO = [N, A, P, B];
    function prepara(o, fin) { o.ini = { ...o.act }; o.fin = { ...o.act, ...fin }; }
    function ir(esc, ms = 950) {
      const ya = Date.now(), junta = esc.junta || {};
      for (const id in esc.nodos) nodo(id);
      for (const id in esc.arcos) { const [a, b] = id.replace("~", "").split(">"); nodo(a); nodo(b); arco(id, esc.arcos[id].t); }
      for (const id in esc.pilas || {}) pila(id);
      for (const id in esc.barras || {}) barra(id);
      for (const id in N) {
        const n = N[id], d = esc.nodos[id];
        if (d) {
          if (n.nuevo) { const de = esc.nace && esc.nodos[esc.nace[id]]; n.act.x = (de || d).x; n.act.y = (de || d).y; n.act.r = d.r; n.act.a = d.a || 0; n.nuevo = false; }
          prepara(n, { x: d.x, y: d.y, r: d.r, o: d.o == null ? 1 : d.o, a: d.a || 0 });
          n.sig = { txt: d.et || "", sub: d.sub || "", fs: d.fs, arriba: d.arriba, derecha: d.derecha, dentro: d.dentro };
        } else {
          const q = esc.nodos[junta[id]];
          prepara(n, q ? { x: q.x, y: q.y, r: q.r * 0.5, o: 0 } : { o: 0 });
          n.sig = { txt: "", sub: "", dentro: q ? undefined : n.dentro };
        }
        n.cambiaTxt = n.sig.txt !== n.txt || n.sig.sub !== n.sub || n.sig.arriba !== n.arriba || n.sig.derecha !== n.derecha || n.sig.dentro !== n.dentro;
      }
      for (const id in A) {
        const a = A[id], d = esc.arcos[id];
        prepara(a, d ? { w: d.w || 2, o: d.o == null ? 1 : d.o, a: d.a == null ? 1 : d.a, k: d.k || 0, n: d.n || 0 } : { o: 0, n: 0 });
        if (d) { if (a.ini.o < 0.01) { a.act.k = a.ini.k = d.k || 0; } a.et = d.et; a.num = d.num !== false; a.pos = d.pos; a.bajo = d.bajo; }
      }
      for (const [M, k] of [[P, "pilas"], [B, "barras"]]) for (const id in M) {
        const p = M[id], d = (esc[k] || {})[id];
        if (d) { if (p.nuevo || p.act.o < 0.01) { p.act.x = d.x; p.act.y = d.y; p.act.m = d.m; p.act.e = d.e || 1; p.nuevo = false; } if (d.col) p.col = d.col; }
        prepara(p, d ? { o: 1, n: 0, extra: 0, fant: 0, ...d } : { o: 0 });
      }
      t0 = ya; dur = quieto || document.visibilityState === "hidden" ? 0 : ms; ultima = esc; viajes = [];
      capas.viajeros.replaceChildren();
      arranca();
    }
    // Contenedores que recorren los arcos activos: primero camión, luego tren, luego el tramo del hub
    function viaja(retraso = 500) {
      if (quieto || !ultima || document.visibilityState === "hidden") return;
      const orden = { c: 0, f: 750, h: 1500 }, ya = Date.now() + retraso;
      for (const id in ultima.arcos) {
        const d = ultima.arcos[id], a = A[id];
        if (a.tipo === "linea" || d.a === 0 || d.o === 0) continue;
        const k = d.n ? Math.max(1, Math.min(6, Math.round(d.n / 10))) : d.viaje || 2;
        const largo = a.a[0] === "p" && a.de[0] === "c" ? 2000 : 900;
        for (let i = 0; i < k; i++) viajes.push({ a, t: ya + orden[a.de[0]] + i * 130, d: largo, e: null });
      }
      arranca();
    }
    function tic() {
      const ya = Date.now(), p = dur ? Math.min(1, (ya - t0) / dur) : 1, t = suave(p);
      for (const M of TODO) for (const o of Object.values(M)) if (o.fin) for (const k in o.fin) o.act[k] = lerp(o.ini[k] ?? o.fin[k], o.fin[k], t);
      for (const n of Object.values(N)) if (n.sig) {
        if (!n.cambiaTxt) { n.to = 1; n.fs = n.sig.fs; continue; }
        if (p < 0.4) n.to = 1 - p / 0.4;
        else {
          if (n.txt !== n.sig.txt || n.sub !== n.sig.sub) { n.txt = n.sig.txt; n.sub = n.sig.sub; n.t.textContent = n.txt; n.s.textContent = n.sub; }
          n.arriba = n.sig.arriba; n.derecha = n.sig.derecha; n.dentro = n.sig.dentro; n.fs = n.sig.fs; n.to = (p - 0.4) / 0.6;
        }
      }
      pintar();
      viajes = viajes.filter((v) => {
        const q = (ya - v.t) / v.d;
        if (q >= 1) { v.e && v.e.remove(); return false; }
        if (q > 0) {
          if (!v.e) v.e = el("rect", capas.viajeros, { width: 17, height: 10, rx: 1.5, class: "viajero" });
          const c = camino(v.a), [x, y] = punto(c, q), [x2, y2] = punto(c, Math.min(1, q + 0.02));
          v.e.setAttribute("transform", `translate(${x} ${y}) rotate(${(Math.atan2(y2 - y, x2 - x) * 180) / Math.PI}) translate(-8.5 -5)`);
          v.e.setAttribute("opacity", Math.min(1, q * 8, (1 - q) * 8));
        }
        return true;
      });
      if (p >= 1 && !viajes.length) { clearInterval(reloj); reloj = 0; }
    }
    const arranca = () => { if (!reloj) reloj = setInterval(tic, 16); tic(); };
    return { ir, viaja };
  }
  window.RED = { crear };
})();
