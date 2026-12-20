// QUÉ RED SE VE EN CADA SECCIÓN. Coordenadas sobre un lienzo de 1600 × 900.
"use strict";
(() => {
  const E = window.ETIQUETAS, D = window.DATOS;
  // ---- Red genérica del artículo (secciones 1, 2, 4 y 11), en una caja de 1000 × 560 ----
  const CIUDADES = [[130, 60], [120, 470], [30, 25], [40, 130], [150, 165], [50, 225], [165, 265], [30, 315], [140, 365], [40, 420], [30, 520], [165, 548], [235, 108], [235, 415]];
  const FEEDERS = [[420, 70], [420, 490], [430, 165], [410, 262], [440, 375], [400, 560]], HUBS = [[690, 175], [690, 420]], PUERTO = [960, 290];
  const ROAD = { "c0>f0": 1, "c3>f0": 1, "c12>f0": 1, "c4>h0": 1, "c5>f3": 1, "c6>f3": 1, "c7>f3": 1, "c8>f4": 1, "c13>f4": 1, "c9>f1": 1, "c10>f1": 1, "c1>f1": 1, "c11>f1": 1 };
  const RAIL = { "f0>h0": 1, "f3>h0": 1, "f4>h0": 1, "f1>p": 1, "h0>p": 1 };
  const TAL_VEZ = ["c4>f2", "c12>f2", "c11>f5", "c10>f5", "f2>h0", "f2>h1", "f4>h1", "f5>h1", "f1>h1", "h1>p"];
  const JUNTA = {};                                      // al reducir la red, cada nodo se funde con el suyo
  [2, 3, 4, 5, 6, 7, 12].forEach((i) => (JUNTA["c" + i] = "c0")); [8, 9, 10, 11, 13].forEach((i) => (JUNTA["c" + i] = "c1"));
  for (let i = 2; i < 22; i++) JUNTA["f" + i] = i % 2 ? "f1" : "f0";
  for (let i = 1; i < 6; i++) JUNTA["h" + i] = "h0";
  JUNTA.g = "f0";

  function generica(x0, y0, sx, sy, o = {}) {
    const q = ([x, y]) => ({ x: x0 + x * sx, y: y0 + y * sy }), e = o.e || 1, n = {}, a = {}, viva = !o.vacia;
    CIUDADES.forEach((c, i) => (n["c" + i] = { ...q(c), r: 9 * e, a: 1 }));
    FEEDERS.forEach((c, i) => (n["f" + i] = { ...q(c), r: 17 * e, a: viva && i !== 2 && i !== 5 ? 1 : 0 }));
    HUBS.forEach((c, i) => (n["h" + i] = { ...q(c), r: 27 * e, a: viva && i === 0 ? 1 : 0 }));
    n.p = { ...q(PUERTO), r: 30 * e, a: 1 };
    const w = o.w || 4;
    const curva = (alto, ancho) => (alto * sy) / (ancho * sx);          // misma forma sea cual sea la escala
    const K = { "c4>h0": curva(97, 540), "f1>p": curva(150, 525) };
    for (const k in ROAD) a[k] = { t: "road", w: viva ? w * 0.7 : 1.6, a: viva ? 1 : 0, viaje: o.viaje || 1, k: K[k] || 0 };
    for (const k in RAIL) a[k] = { t: "rail", w: viva ? w * (k === "h0>p" ? 2.1 : 1.5) : 1.6, a: viva ? 1 : 0, viaje: (o.viaje || 1) * 2, k: K[k] || 0 };
    a["c2>p"] = { t: "road", w: viva ? w * 0.7 : 1.6, a: viva ? 1 : 0, k: -curva(225, 930), viaje: o.viaje || 1 };
    if (!o.limpia) for (const k of TAL_VEZ) a[k] = { t: k[0] === "c" ? "road" : "rail", w: 1.6, a: 0, o: viva ? 0.55 : 1 };
    return { nodos: n, arcos: a };
  }

  // ---- Nuestra red (secciones 6 a 10) ----
  const POS = { c0: [250, 110], c1: [250, 430], f0: [500, 110], f1: [500, 430], h0: [745, 270], p: [960, 270] };
  function propia(red, esc, o = {}) {
    const { x0 = 60, y0 = 215, e = 1 } = o, q = (k) => ({ x: x0 + POS[k][0] * e, y: y0 + POS[k][1] * e }), ch = e < 0.7;
    const on = [red && red[0] !== "0", red && red[1] !== "0"], hub = !!red && red.includes("H"), fs = ch ? 19 : 23;
    const nom = (t, cerrado) => (ch ? { et: t, fs } : { dentro: t, et: cerrado ? E.cerrado : "", fs: 20 });
    const n = {
      c0: { ...q("c0"), r: 24 * e, a: 1, ...nom("C1") }, c1: { ...q("c1"), r: 24 * e, a: 1, ...nom("C2") },
      f0: { ...q("f0"), r: 27 * e, a: on[0] ? 1 : 0, ...nom("D1", !on[0]) },
      f1: { ...q("f1"), r: 27 * e, a: on[1] ? 1 : 0, ...nom("D2", !on[1]) },
      h0: { ...q("h0"), r: 34 * e, a: hub ? 1 : 0, ...nom("H1", !hub) },
      p: { ...q("p"), r: 34 * e, a: 1, et: ch ? "P" : E.puerto, fs },
    };
    const F = {
      "c0>f0": ["road", "C1|D1"], "c1>f1": ["road", "C2|D2"], "c0>p": ["road", "C1|P", -0.3], "c1>p": ["road", "C2|P", o.barras ? 0.42 : 0.3],
      "f0>p": ["rail", "D1|P", -0.06], "f1>p": ["rail", "D2|P", ch ? 0.13 : 0.06], "f0>h0": ["rail", "D1|H1"], "f1>h0": ["rail", "D2|H1"], "h0>p": ["rail", "w"],
    };
    const a = {};
    for (const k in F) {
      const [t, c, curva = 0] = F[k], v = !esc ? 0 : c === "w" ? esc.w : esc.x[c] ?? esc.z[c] ?? 0;
      a[k] = { t, k: curva, n: v, num: !ch, a: v > 0.01 ? 1 : 0, w: v > 0.01 ? (3 + v / 6.5) * (ch ? 0.62 : 1) : 1.6, pos: t === "road" && c.endsWith("P") ? 0.45 : k === "f1>p" ? 0.36 : 0.5, bajo: ["c0>f0", "f0>p", "c1>p"].includes(k) };
    }
    const s = { nodos: n, arcos: a, junta: JUNTA };
    if (o.pilas) {
      const [d1, d2] = o.pilas, pone = (k, d) => ({ e: 1.4, x: q(k).x - 44 - 5 * 18 * 1.4, y: q(k).y + Math.ceil((d.n + (d.extra || 0) + (d.fant || 0)) / 5) * 5.5 * 1.4, col: 5, ...d });
      s.pilas = { c0: pone("c0", d1), c1: pone("c1", d2) };
    }
    if (o.barras) {
      s.barras = {};
      ["f0", "f1"].forEach((k, i) => { if (on[i]) { const d = "D" + (i + 1); s.barras[k] = { x: q(k).x, y: q(k).y + 46, v: esc.x[`C${i + 1}|${d}`], m: D.terminales[d].minimum }; } });
    }
    return s;
  }
  const media = (t) => {                                 // caudal medio de los dos escenarios
    const { baja: b, alta: a } = D.base[t].esc, m = (u, v) => Object.fromEntries(Object.keys(u).map((k) => [k, (u[k] + v[k]) / 2]));
    return { x: m(b.x, a.x), z: m(b.z, a.z), w: (b.w + a.w) / 2 };
  };

  const ESCENAS = {
    pregunta: () => ({ ...generica(800, 200, 0.74, 0.92, { vacia: true, e: 0.95 }) }),
    problema: () => {
      const s = generica(120, 345, 1.36, 0.78, { w: 4, e: 1.1 });
      s.arcos["c2>p"].et = E.carretera; s.arcos["c2>p"].pos = 0.6; s.arcos["h0>p"].et = E.tren;
      return s;
    },
    literatura: () => {
      const n = {}, a = {}, X = [470, 720, 970], Y = [280, 490, 700];
      E.papeles.forEach(([et, sub], i) => {
        const f = Math.floor(i / 3), c = i % 3;
        n["c" + (i + 2)] = { x: X[c], y: Y[f], r: 11, a: 1, et, sub, fs: 21 };
        a[(c < 2 ? `c${i + 2}>c${i + 3}` : `c${i + 2}>h0`) + "~"] = { t: "linea", w: 3.5, a: 1, k: c < 2 ? 0 : [-0.38, 0, 0.38][f] };
      });
      n.h0 = { x: 1235, y: 490, r: 34, a: 1, et: E.irawan[0], sub: E.irawan[1], fs: 25, derecha: true };
      n.c11 = { x: 1385, y: 650, r: 9, a: 0.45, et: E.despues[0], sub: E.despues[1], fs: 19 };
      a["h0>c11~"] = { t: "linea", w: 2.5, a: 0.35, k: 0.18 };
      return { nodos: n, arcos: a };
    },
    modelo: (v) => generica(85, 225, 0.86, 0.68, { w: v.demanda === "alta" ? 6.4 : 2.6, viaje: v.demanda === "alta" ? 3 : 1, e: 0.95, limpia: true }),
    tianjin: () => {
      const n = {}, a = {}, nace = {};
      for (let i = 0; i < 21; i++) { n["f" + i] = { x: 110 + (i % 3) * 44, y: 268 + Math.floor(i / 3) * 50, r: 13, a: 1 }; nace["f" + i] = "f" + (i % 6); }
      n.f21 = { x: 154, y: 705, r: 13, a: 1, et: E.tangshan, fs: 20 };
      n.g = { x: 222, y: 418, r: 1, a: 0, o: 0 };
      E.hubs.forEach((et, i) => { n["h" + i] = { x: 500, y: 238 + i * 78, r: 19, a: 1, et, fs: 19 }; a[`g>h${i}`] = { t: "rail", w: 5, viaje: 1 }; a[`h${i}>p`] = { t: "rail", w: 7, viaje: 2 }; });
      n.p = { x: 850, y: 433, r: 36, a: 1, et: E.puerto, fs: 22 };
      a["f21>p"] = { t: "rail", w: 5, k: 0.3, viaje: 1 };
      return { nodos: n, arcos: a, nace };
    },
    instancia: (v) => propia(v.diseno, media(v.diseno), { pilas: [{ n: 40, extra: 20 }, { n: 30, extra: 20 }] }),
    decision: (v, res) => propia(res, res ? media(res) : null, { x0: 1010, y0: 586, e: 0.5 }),
    minimo: () => propia("HP", media("HP"), { x0: 0, y0: 130, e: 0.8 }),
    incertidumbre: (v) => {
      const t = v.plan === "media" ? "PP" : "P0", d = D.demandaIncierta[v.escenario].demand;
      return propia(t, D.incierta[t].esc[v.escenario], { pilas: [{ n: d.C1 }, { n: d.C2 }], barras: true });
    },
    fantasmas: (v) => {
      const t = v.signo === "mayor" ? "P0" : "00", e = D.fantasmas[v.signo][t].esc.baja, d = D.demandaIncierta.baja.demand;
      return propia(t, e, { pilas: [{ n: d.C1, fant: e.enviado.C1 - d.C1 }, { n: d.C2, fant: e.enviado.C2 - d.C2 }], barras: true });
    },
    conclusiones: () => generica(880, 215, 0.66, 0.92, { w: 4, e: 0.9, limpia: true }),
  };
  window.ESCENAS = ESCENAS;
})();
