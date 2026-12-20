// VENTANA PRINCIPAL: secciones, teclado y partes interactivas. No sabe nada del presentador (eso está en enlace.js).
"use strict";
(() => {
  const $ = (id) => document.getElementById(id), T = window.TEXTOS, D = window.DATOS, C = window.CONTROLES, num = C.num;
  const SECCIONES = [...document.querySelectorAll("main > section:not(.reserva)")].map((s) => s.id);
  const RESERVA = [...document.querySelectorAll("main > section.reserva")].map((s) => s.id);
  const guarda = (k, v) => { try { sessionStorage.setItem("puertos." + k, JSON.stringify(v)); } catch {} };
  const lee = (k) => { try { return JSON.parse(sessionStorage.getItem("puertos." + k)); } catch { return null; } };

  // --- textos y fórmulas ---
  document.querySelectorAll("[data-t]").forEach((e) => { const [s, k] = e.dataset.t.split("."); e.innerHTML = T[s][k]; });
  document.querySelectorAll("[data-f]").forEach((e) => { e.innerHTML = window.FORMULAS[e.dataset.f] + (e.dataset.n ? `<small>${e.dataset.n}</small>` : ""); });

  // --- lienzo fijo de 1600 × 900 que se escala entero ---
  function encaja() {
    const k = Math.min(innerWidth / 1600, innerHeight / 900);
    $("escenario").style.transform = `translate(${(innerWidth - 1600 * k) / 2}px, ${(innerHeight - 900 * k) / 2}px) scale(${k})`;
  }
  addEventListener("resize", encaja); encaja();

  // --- estado ---
  const red = window.RED.crear($("red")), valores = C.iniciales(), avisos = [];
  for (const [k, v] of Object.entries(lee("controles") || {})) { const q = C.valido(k, v); if (q !== null) valores[k] = q; }
  let actual = null, origen = lee("origen") || SECCIONES[0], ultimaReserva = lee("reserva") || RESERVA[0];
  const refrescos = [...document.querySelectorAll("[data-controles]")].map((c) => C.pintar(c, c.dataset.controles.split(" "), (id, v) => fijar(id, v)));

  // Cifras que cambian: setInterval y hora real, para que no se congelen si otra ventana tapa a esta
  const cuentas = new Map();
  function contar(e, hasta, ms = 550) {
    clearInterval(cuentas.get(e));
    const desde = Number(e.dataset.v ?? hasta), t0 = Date.now();
    e.dataset.v = hasta;
    if (desde === hasta || document.visibilityState === "hidden") { e.textContent = num(hasta); return; }
    const paso = () => { const p = Math.min(1, (Date.now() - t0) / ms), v = desde + (hasta - desde) * (1 - Math.pow(1 - p, 3)); e.textContent = p < 1 ? num(Math.round(v), 0) : num(hasta); if (p >= 1) clearInterval(cuentas.get(e)); };
    cuentas.set(e, setInterval(paso, 30)); paso();
  }

  // --- gráfico de coste y emisiones ---
  const FRENTE = ["PP", "PH", "HP", "HH"];
  const X = (c) => 110 + ((c - 740) / 280) * 770, Y = (e) => 540 - ((e - 400) / 50) * 500;
  function mejor(v) {
    const L = Object.keys(D.base).map((t) => ({ t, ...D.base[t] }));
    if (v.modo === "eps") { const Q = L.filter((r) => r.fe <= v.eps + 1e-9).sort((a, b) => a.fc - b.fc); return { redes: Q.length ? [Q[0].t] : [] }; }
    const J = L.map((r) => ({ t: r.t, j: r.fc + v.lambda * r.fe })), min = Math.min(...J.map((r) => r.j));
    return { redes: J.filter((r) => r.j - min < 1e-6).map((r) => r.t).sort().reverse(), j: min };
  }
  function pintaPlano() {
    const g = [], lin = (x1, y1, x2, y2, c) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${c}"/>`, txt = (x, y, s, c = "", a = "middle") => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a}">${s}</text>`;
    g.push(`<defs><clipPath id="marco"><rect x="110" y="40" width="770" height="500"/></clipPath></defs>`);
    for (let e = 400; e <= 450; e += 10) g.push(lin(110, Y(e), 880, Y(e), "guia"), txt(96, Y(e) + 7, e, "marca", "end"));
    for (let c = 750; c <= 1000; c += 50) g.push(txt(X(c), 572, num(c), "marca"), lin(X(c), 540, X(c), 547, "eje"));
    g.push(lin(110, 540, 880, 540, "eje"), txt(880, 608, T.decision.ejex, "nombre-eje", "end"), txt(110, 22, T.decision.ejey, "nombre-eje", "start"));
    g.push(`<g clip-path="url(#marco)"><rect id="pl-zona" x="110" width="770"/><line id="pl-limite" x1="110" x2="880"/><line id="pl-union" x1="${X(D.base.PP.fc)}" y1="${Y(D.base.PP.fe)}" x2="${X(D.base.HH.fc)}" y2="${Y(D.base.HH.fe)}"/><line id="pl-recta"/></g>`, txt(872, 0, T.decision.fuera, "marca", "end").replace("<text", '<text id="pl-fuera"'));
    const pos = { PP: [26, 8, "start"], PH: [-24, -12, "end"], HP: [22, 33, "start"], HH: [-20, 35, "end"] };
    for (const t of FRENTE) {
      const r = D.base[t], [dx, dy, a] = pos[t], x = X(r.fc), y = Y(r.fe), dom = !D.pareto.publicada.includes(t);
      g.push(`<g class="red-punto${dom ? " dominada" : ""}" data-red="${t}"><circle class="aro" cx="${x}" cy="${y}" r="21"/><circle class="disco" cx="${x}" cy="${y}" r="${dom ? 7 : 10}"/>${txt(x + dx, y + dy, `<tspan class="cod">${t}</tspan> ${num(r.fc)} · ${num(r.fe)}`, "", a)}</g>`);
    }
    $("plano").innerHTML = g.join("");
  }
  pintaPlano();
  function refrescaPlano(v, m) {
    document.querySelectorAll(".red-punto").forEach((g) => g.classList.toggle("elegida", m.redes.includes(g.dataset.red)));
    const esL = v.modo === "lambda", rec = $("pl-recta"), p = D.base[m.redes[0] || "PP"];
    $("plano").classList.toggle("por-lambda", esL);
    // recta de igual coste total: fc + λ·fe = constante
    const dx = v.lambda ? 900 : 0, dy = v.lambda ? -dx / v.lambda : 900;
    const at = { x1: X(p.fc - dx), y1: Y(p.fe - dy), x2: X(p.fc + dx), y2: Y(p.fe + dy) };
    for (const k in at) rec.setAttribute(k, at[k]);
    const y = Math.max(40, Math.min(540, Y(v.eps)));
    $("pl-zona").setAttribute("y", 40); $("pl-zona").setAttribute("height", y - 40);
    $("pl-limite").setAttribute("y1", y); $("pl-limite").setAttribute("y2", y);
    $("pl-fuera").setAttribute("y", Math.max(64, y - 12));
  }

  // --- qué se actualiza en cada sección ---
  $("m-matriz").innerHTML = C.matriz();
  const PINTA = {
    instancia(v) { contar($("i-fc"), D.base[v.diseno].fc); contar($("i-fe"), D.base[v.diseno].fe); },
    decision(v) {
      const m = mejor(v), t = m.redes, d = T.decision;
      $("d-rotulo").textContent = t.length ? d.recomienda : ""; $("d-red").textContent = t.length ? t.join(" = ") : d.ninguna;
      $("d-red").classList.toggle("largo", !t.length);
      $("d-dato").textContent = t.length === 1 ? `${num(D.base[t[0]].fc)} · ${num(D.base[t[0]].fe)}` : "";
      $("d-nota").textContent = v.modo === "lambda" ? d.nunca : d.limite;
      refrescaPlano(v, m);
    },
    minimo(v) {
      const ok = v.regla === "publicada" ? Object.keys(D.base) : D.corregida;
      document.querySelectorAll("#m-matriz .celda").forEach((c) => { c.classList.toggle("fuera", !ok.includes(c.dataset.v)); c.classList.toggle("eficiente", D.pareto[v.regla].includes(c.dataset.v)); });
      document.querySelectorAll(".ecuacion").forEach((e) => e.classList.toggle("apagada", e.dataset.regla !== v.regla));
      contar($("m-n"), ok.length); $("m-frente").textContent = D.pareto[v.regla].join(" · ");
    },
    incertidumbre(v) {
      const i = T.incertidumbre, f = (t, n, on) => { const r = D.incierta[t], c = (k) => `<td class="${on && v.escenario === k ? "aqui" : ""}">${num(r.esc[k].coste)}</td>`; return `<tr class="${on ? "fuerte" : ""}"><td><b>${n}</b><span>${t}</span></td>${c("baja")}${c("alta")}<td class="total">${num(r.fc)}</td></tr>`; };
      $("u-tabla").innerHTML = `<thead><tr><th></th><th>${i.baja}</th><th>${i.alta}</th><th>${i.esperado}</th></tr></thead><tbody>${f("PP", i.plan_media, v.plan === "media")}${f("P0", i.plan_esc, v.plan === "escenarios")}</tbody>`;
    },
    fantasmas(v) {
      const t = v.signo === "mayor" ? "P0" : "00", r = D.fantasmas[v.signo][t], d = D.demandaIncierta.baja.demand, e = r.esc.baja.enviado;
      $("g-ec").innerHTML = window.FORMULAS[v.signo]; $("g-texto").innerHTML = T.fantasmas[v.signo + "_t"];
      $("g-red").textContent = t; contar($("g-fc"), r.fc); contar($("g-n"), e.C1 + e.C2 - d.C1 - d.C2);
    },
  };
  function pinta(conViaje) {
    const s = actual;
    refrescos.forEach((f) => f(valores));
    if (PINTA[s]) PINTA[s](valores);
    const esc = window.ESCENAS[s];
    if (esc) { const m = s === "decision" ? mejor(valores).redes[0] : null; red.ir(esc(valores, m), conViaje ? 950 : 600); if (s !== "pregunta" && s !== "literatura" && s !== "decision") red.viaja(conViaje ? 800 : 350); }
  }

  // --- navegación: rutas #/seccion ---
  const existe = (id) => SECCIONES.includes(id) || RESERVA.includes(id);
  const ruta = () => { const id = location.hash.replace(/^#\//, ""); return existe(id) ? id : null; };
  function ir(d) {
    const id = typeof d === "number" ? SECCIONES[d - 1] : d;
    if (existe(id) && id !== actual) location.hash = "#/" + id;
  }
  function mover(d) {                                    // las flechas nunca entran solas en la reserva
    const L = RESERVA.includes(actual) ? RESERVA : SECCIONES, i = L.indexOf(actual) + d;
    if (L[i]) ir(L[i]);
  }
  const reserva = () => ir(RESERVA.includes(actual) ? origen : ultimaReserva);
  function activa() {
    const id = ruta() || SECCIONES[0];
    if (id === actual) return;
    actual = id;
    const enR = RESERVA.includes(id);
    if (enR) { ultimaReserva = id; guarda("reserva", id); } else { origen = id; guarda("origen", id); }
    document.querySelectorAll("main > section").forEach((s) => { s.classList.toggle("activa", s.id === id); s.inert = s.id !== id; });
    document.body.classList.toggle("en-reserva", enR);
    $("numero").textContent = enR ? "" : SECCIONES.indexOf(id) + 1;
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    pinta(true); avisar();
  }
  addEventListener("hashchange", activa);

  function fijar(id, v) {
    v = C.valido(id, v);
    if (v === null || (valores[id] === v && !(id in { lambda: 1, eps: 1 }))) return;
    valores[id] = v;
    if (id === "lambda" || id === "eps") valores.modo = id;       // manda el último que se ha movido
    guarda("controles", valores);
    pinta(false); avisar();
  }
  function reinicia() { Object.assign(valores, C.iniciales()); guarda("controles", valores); pinta(false); avisar(); }

  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    if (k === "r" && !e.repeat) return reserva();
    if (e.target.matches("input, textarea, select")) return;
    if (k === "arrowright" || k === "pagedown") { e.preventDefault(); mover(1); }
    else if (k === "arrowleft" || k === "pageup") { e.preventDefault(); mover(-1); }
  });

  // --- reserva: tablas y listas ---
  $("ro-lista").innerHTML = [10, 11, 12, 13, 14, 15, 16, 17, 18].map((n) => `<div><span class="f">${window.FORMULAS["e" + n]}</span><small>(${n})</small><p>${T["r-operacion"]["e" + n]}</p></div>`).join("");
  {
    const K = [60, 80, 110, 160], q = [0, 0.25, 0.5, 0.75, 1], v = (a, b) => D.sensibilidad.find((s) => s.q === a && s.K === b).lambda;
    $("rs-tabla").innerHTML = `<thead><tr><th></th>${q.map((x) => `<th>q = ${num(x, 2)}</th>`).join("")}</tr></thead><tbody>${K.map((k) => `<tr><td>K = ${k}</td>${q.map((x) => `<td style="--t:${((v(x, k) - 4.8) / 10.6).toFixed(2)}" class="calor${k === 110 && x === 0.5 ? " base" : ""}">${v(x, k).toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td>`).join("")}</tr>`).join("")}</tbody>`;
    const i = T["r-indicadores"], f = (inst, dem) => D.estocastico.find((s) => s.instance === inst && s.demand_rule === dem), c = (x) => (x == null ? "—" : num(x)), col = ["RP", "EV", "EEV", "WS", "VSS", "EVPI"];
    $("ri-tabla").innerHTML = `<thead><tr><th>${i.caso}</th>${col.map((k) => `<th>${k}${i[k.toLowerCase()] ? `<small>${i[k.toLowerCase()]}</small>` : ""}</th>`).join("")}</tr></thead><tbody>${[[i.base, "base", "inequality"], [i.g30, "vss_positiva", "inequality"], [i.g10m, "sobreenvio", "inequality"], [i.g10i, "sobreenvio", "equality"]].map(([n, a, b]) => `<tr><td>${n}</td>${col.map((k) => `<td>${c(f(a, b)[k])}</td>`).join("")}</tr>`).join("")}</tbody>`;
    $("rr-lista").innerHTML = window.REFERENCIAS.map((r) => `<li>${r}</li>`).join("");
  }

  // --- interfaz para otros archivos ---
  const estado = () => {
    const enR = RESERVA.includes(actual), L = enR ? RESERVA : SECCIONES, i = L.indexOf(actual);
    return { id: actual, n: i + 1, total: L.length, reserva: enR, origen, siguiente: L[i + 1] || null, valores: { ...valores }, secciones: SECCIONES, reservas: RESERVA };
  };
  const avisar = () => avisos.forEach((f) => f(estado()));
  window.PRES = { ir, mover, reserva, fijar, reinicia, estado, alCambiar: (f) => avisos.push(f) };
  activa();
  document.documentElement.classList.add("lista");
})();
