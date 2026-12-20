// CONTROLES INTERACTIVOS. Las dos ventanas los pintan con este mismo código, así que siempre son iguales.
"use strict";
(() => {
  const R = window.ROTULOS;
  const REDES = ["00", "0P", "0H", "P0", "PP", "PH", "H0", "HP", "HH"];
  const LISTA = {
    demanda: { sec: "modelo", tipo: "opciones", valores: ["baja", "alta"], inicio: "baja" },
    diseno: { sec: "instancia", tipo: "matriz", valores: REDES, inicio: "PP" },
    lambda: { sec: "decision", tipo: "rango", min: 0, max: 20, paso: 0.5, inicio: 2 },
    eps: { sec: "decision", tipo: "rango", min: 400, max: 450, paso: 1, inicio: 440 },
    modo: { sec: "decision", tipo: "oculto", valores: ["lambda", "eps"], inicio: "lambda" },
    regla: { sec: "minimo", tipo: "opciones", valores: ["publicada", "corregida"], inicio: "publicada" },
    plan: { sec: "incertidumbre", tipo: "opciones", valores: ["media", "escenarios"], inicio: "media" },
    escenario: { sec: "incertidumbre", tipo: "opciones", valores: ["baja", "alta"], inicio: "baja" },
    signo: { sec: "fantasmas", tipo: "opciones", valores: ["mayor", "igual"], inicio: "mayor" },
  };
  const num = (v, dec = 1) => Number(v).toLocaleString("es-ES", { maximumFractionDigits: dec, useGrouping: Math.abs(v) >= 10000 });

  // Admite solo valores conocidos: lo que llega de otra ventana o de una recarga no puede romper nada.
  function valido(id, v) {
    const c = LISTA[id];
    if (!c) return null;
    if (c.tipo !== "rango") return c.valores.includes(v) ? v : null;
    v = Number(v);
    return Number.isFinite(v) ? Math.min(c.max, Math.max(c.min, Math.round(v / c.paso) * c.paso)) : null;
  }
  const iniciales = () => Object.fromEntries(Object.entries(LISTA).map(([k, c]) => [k, c.inicio]));

  // Dibujo mínimo de cada red: dos feeders, hub y puerto
  function icono(t) {
    const D = [[7, 7], [7, 29]], H = [32, 18], P = [60, 18];
    let s = "";
    [...t].forEach((c, i) => { if (c !== "0") { const f = c === "P" ? P : H; s += `<path d="M${D[i]}L${f}"/>`; } });
    if (t.includes("H")) s += `<path d="M${H}L${P}"/>`;
    const n = (p, on, r) => `<rect x="${p[0] - r}" y="${p[1] - r}" width="${2 * r}" height="${2 * r}" rx="1.5" class="${on ? "on" : ""}"/>`;
    return `<svg class="icono" viewBox="0 0 68 36" aria-hidden="true">${s}${n(D[0], t[0] !== "0", 4.5)}${n(D[1], t[1] !== "0", 4.5)}${n(H, t.includes("H"), 6)}<rect x="58" y="6" width="5" height="24" class="on"/></svg>`;
  }
  // Tabla de 3 × 3 redes. Es control en «instancia» y solo dibujo en «minimo».
  function matriz(opc = {}) {
    const r = R.diseno, B = window.DATOS.base, e = opc.boton ? "button" : "div";
    let h = `<div class="matriz"><span></span>` + [..."0PH"].map((c) => `<span class="cab">${r.D2} ${r[c]}</span>`).join("");
    for (const a of "0PH") {
      h += `<span class="cab fila">${r.D1} ${r[a]}</span>`;
      for (const b of "0PH") {
        const t = a + b;
        h += `<${e} class="celda" data-v="${t}"${opc.boton ? ' type="button"' : ""}><b>${t}</b>${icono(t)}<small>${num(B[t].fc)} · ${num(B[t].fe)}</small></${e}>`;
      }
    }
    return h + "</div>";
  }

  // Pinta en «caja» los controles indicados. alMover(id, valor) se llama cuando los toca una persona.
  function pintar(caja, ids, alMover) {
    const partes = ids.filter((id) => LISTA[id].tipo !== "oculto").map((id) => {
      const c = LISTA[id], div = document.createElement("div");
      div.className = "control c-" + c.tipo;
      div.dataset.control = id;
      if (c.tipo === "rango") {
        div.innerHTML = `<label>${R[id].nombre}<output></output></label><input type="range" min="${c.min}" max="${c.max}" step="${c.paso}" aria-label="${R[id].nombre}">`;
        const i = div.querySelector("input");
        i.addEventListener("input", () => { div.querySelector("output").textContent = num(i.value); alMover(id, Number(i.value)); });
        for (const ev of ["change", "pointerup", "pointercancel"]) i.addEventListener(ev, () => i.blur());   // las flechas vuelven a cambiar de sección
      } else {
        div.setAttribute("role", "group");
        div.setAttribute("aria-label", R[id].nombre);
        div.innerHTML = c.tipo === "matriz" ? matriz({ boton: true })
          : c.valores.map((v) => `<button type="button" data-v="${v}">${R[id][v]}</button>`).join("");
        div.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) alMover(id, b.dataset.v); });
      }
      caja.append(div);
      return { id, c, div };
    });
    return (valores) => partes.forEach(({ id, c, div }) => {
      if (c.tipo === "rango") {
        const i = div.querySelector("input");
        if (document.activeElement !== i) i.value = valores[id];      // no pelear con quien lo está arrastrando
        div.querySelector("output").textContent = num(valores[id]);
        i.style.setProperty("--p", ((valores[id] - c.min) / (c.max - c.min)) * 100 + "%");
        div.classList.toggle("activo", valores.modo === id);
      } else div.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === valores[id]));
    });
  }
  window.CONTROLES = { LISTA, valido, iniciales, pintar, matriz, num };
})();
