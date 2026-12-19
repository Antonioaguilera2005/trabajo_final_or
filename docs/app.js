/* Interfaz sin dependencias. Los datos se generan exclusivamente en Python. */
"use strict";
(() => {
  const D = window.NETWORK_DATA;
  const $ = id => document.getElementById(id);
  if (!D) { $("status").textContent = "Falta data.js. Ejecuta python simulacion.py --all para generar los resultados."; return; }
  const TOL = D.metadata.tolerance;
  const n = value => value == null ? "No finito" : new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 }).format(Math.abs(value) < TOL ? 0 : value);
  const esc = text => String(text).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const table = (headers, rows) => `<div class="table-scroll"><table><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  let selected = "PP";
  function currentRows() {
    return D.runs.filter(r => r.instance === "base" && r.hub_rule === $("hub-rule").value && r.demand_rule === $("demand-rule").value && r.psi === +$("psi").value);
  }
  function efficient(rows) {
    const feasible = rows.filter(r=>r.solution);
    return feasible.filter(b=>!feasible.some(a=>a.solution.fc <= b.solution.fc+TOL && a.solution.fe <= b.solution.fe+TOL && (a.solution.fc < b.solution.fc-TOL || a.solution.fe < b.solution.fe-TOL))).map(r=>r.topology);
  }
  function infeasibleReason(r) {
    const count = [...r.topology].filter(c=>c==="H").length;
    return count && $("hub-rule").value === "corrected" ? `${count} FDP conectado${count>1?"s":""}; (5′) exige ${$("psi").value}.` : "El solver declara infactible este diseño.";
  }
  function update(message = "") {
    const rows = currentRows();
    let r = rows.find(t=>t.topology === selected);
    if (!r?.solution) {
      message = `${selected} es infactible. ${r ? infeasibleReason(r) : ""} Se muestra PP.`;
      selected = "PP"; r = rows.find(t=>t.topology === selected);
    }
    $("topology").innerHTML = rows.map(t=>`<option value="${t.topology}" ${t.solution?"":"disabled"} ${t.topology===selected?"selected":""}>${t.topology}${t.solution?"":" · infactible"}</option>`).join("");
    const corrected = $("hub-rule").value === "corrected";
    $("rule-formula").textContent = corrected ? "Σ Ldh ≥ ψ Ŷh" : "ψ Σ Ldh ≥ Ŷh";
    $("rule-explanation").textContent = corrected ? `Un hub abierto exige al menos ${$("psi").value} feeders conectados.` : "Para cualquier ψ entero positivo, basta un feeder conectado.";
    $("status").textContent = message || "Infraestructura común a ambos escenarios · flujos adaptados a la demanda · soluciones auditadas en Python";
    const s = r.solution;
    $("metrics").innerHTML = [
      ["Coste esperado",s.fc,"u. m. · fijo + operación esperada",""],
      ["Emisiones esperadas",s.fe,"u. CO₂ · fijas + operación esperada","emissions"],
      ["Inversión fija",s.fixed_cost,"u. m. · se cuenta una sola vez",""],
      ["Operación esperada",s.fc-s.fixed_cost,"u. m. · incluye penalizaciones",""]
    ].map(([label,value,note,cls])=>`<div class="metric ${cls}"><small>${label}</small><strong>${n(value)}</strong><span>${note}</span></div>`).join("");
    $("network-title").textContent = `La red ${selected}`;
    drawNetwork(r);
    drawPareto(rows);
    decisions();
    const front = efficient(rows);
    $("configuration-table").innerHTML = table(["D1 / D2","Coste esperado","Emisiones esperadas","Estado"],rows.map(t=>[t.solution?`<button class="table-button" data-top="${t.topology}">${t.topology}</button>`:t.topology,t.solution?n(t.solution.fc):"—",t.solution?n(t.solution.fe):"—",t.solution?`<span class="tag">${front.includes(t.topology)?"Eficiente":"Dominada"}</span>`:`<span class="tag bad">Infactible</span> ${infeasibleReason(t)}`]));
    $("configuration-table").querySelectorAll("button").forEach(b=>b.onclick=()=>{selected=b.dataset.top;update();});
    $("infeasible-list").textContent = `Diseños infactibles: ${rows.filter(t=>!t.solution).map(t=>t.topology).join(", ") || "ninguno"}. Primera letra: D1; segunda: D2. 0 = cerrado, P = salida al puerto, H = salida al hub.`;
  }
  function viewOperation(solution) {
    const scenario = $("scenario").value;
    if (scenario !== "expected") return solution.scenarios[scenario];
    const result = {};
    for (const [s,op] of Object.entries(solution.scenarios)) {
      const p = D.instances.base.scenarios[s].probability;
      for (const [k,v] of Object.entries(op)) {
        if (typeof v === "number") result[k] = (result[k]||0)+p*v;
        else if (v && typeof v === "object") {
          result[k] ||= {};
          for (const [node,value] of Object.entries(v)) result[k][node]=(result[k][node]||0)+p*value;
        }
      }
    }
    return result;
  }
  function drawNetwork(r) {
    const s = r.solution, op = viewOperation(s), a = D.instances.base;
    const pos = {C1:[75,92],C2:[75,262],D1:[280,92],D2:[280,262],H1:[510,177],P:[725,177]};
    const edges = [
      ["C1","D1","M 105 92 L 250 92",177,78,"x"],
      ["C2","D2","M 105 262 L 250 262",177,248,"x"],
      ["C1","P","M 75 62 C 235 -10 600 -10 716 147",435,25,"x"],
      ["C2","P","M 75 292 C 235 355 600 355 716 207",435,333,"x"],
      ["D1","P","M 308 85 Q 565 35 710 150",563,78,"z"],
      ["D2","P","M 308 269 Q 565 319 710 205",563,289,"z"],
      ["D1","H1","M 306 105 L 480 165",399,126,"z"],
      ["D2","H1","M 306 249 L 480 189",399,222,"z"],
      ["H1","P","M 540 177 L 695 177",620,163,"w"]
    ];
    let svg = `<title>${selected}, vista ${$("scenario").selectedOptions[0].textContent}. Las etiquetas de los arcos indican flujo.</title><defs><marker id="arrow-road" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#4979a4"/></marker><marker id="arrow-rail" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#086f70"/></marker><marker id="arrow-inactive" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#c8d1d9"/></marker></defs>`;
    for (const [f,t,path,lx,ly,type] of edges) {
      const flow = type === "w" ? op.w[f] : op[type][`${f}|${t}`];
      const active = flow > TOL, color = active ? type === "x" ? "#4979a4" : "#086f70" : "#c8d1d9";
      svg += `<path d="${path}" fill="none" stroke="${color}" stroke-width="${active?1.5+flow/25:1.2}" ${active?"":"stroke-dasharray='4 4'"} marker-end="url(#arrow-${active?type==="x"?"road":"rail":"inactive"})"><title>${f} a ${t}: ${n(flow)}</title></path><text class="edge-label" text-anchor="middle" x="${lx}" y="${ly}" style="fill:${color}">${n(flow)}</text>`;
    }
    for (const [node,[x,y]] of Object.entries(pos)) {
      const terminal = a.feeders[node] || a.hubs[node], opened = !terminal || (s.Y[node] ?? s.Yhat[node]) > .5;
      const caption = a.cities.includes(node) ? `demanda ${n($("scenario").value==="expected" ? Object.values(a.scenarios).reduce((sum,p)=>sum+p.probability*p.demand[node],0) : a.scenarios[$("scenario").value].demand[node])}` : terminal ? opened ? `cap. ${terminal.capacity} · ${n(op.utilization[node]*100)} %` : "cerrado" : "puerto marítimo";
      svg += `<circle cx="${x}" cy="${y}" r="29" fill="${opened?"#eaf4f2":"#f0f3f5"}" stroke="${opened?"#086f70":"#c8d1d9"}" stroke-width="1.7"/><text class="node-name" x="${x}" y="${y+5}" text-anchor="middle">${node}</text><text class="node-caption" text-anchor="middle" x="${x}" y="${y+47}">${caption}</text>`;
    }
    $("network").innerHTML = svg;
    $("scenario-note").textContent = $("scenario").value === "expected" ? "Vista de flujos promedio: 0,5 × baja + 0,5 × alta. No es un tercer escenario. Las restricciones se verifican en cada escenario original." : `Escenario ${$("scenario").value}: las aperturas y conexiones se mantienen; los flujos sí pueden cambiar.`;
    $("operations").innerHTML = [["Operación de esta vista",`${n(op.cost)} u. m.`],["Penalización / límite (18)",`${n(op.penalty)} / ${n(op.penalty_limit)}`],["Exceso enviado",n(Object.values(op.excess).reduce((a,b)=>a+b,0))]].map(([l,v])=>`<div><span>${l}</span><strong>${v}</strong></div>`).join("");
    const rows=[];
    for (const [scenario,v] of Object.entries(s.scenarios)) {
      for (const node of [...Object.keys(a.feeders),...Object.keys(a.hubs)]) rows.push([scenario,node,`${n(v.utilization[node]*100)} %`,n(v.u[node]??v.v[node])]);
    }
    const checkRows = r.validation.filter(c=>["13","15","18"].includes(c.family));
    $("audit").innerHTML=table(["Escenario","Terminal","Capacidad usada","Déficit actividad"],rows)+table(["Escenario","Restricción","Izquierda","Derecha","Auditoría"],checkRows.map(c=>[c.scenario,`(${c.family}) ${esc(c.key)}`,n(c.lhs),n(c.rhs),c.valid?"Cumple":"INCUMPLE"]))+`<p>${r.validation.filter(c=>c.valid).length} / ${r.validation.length} comprobaciones independientes satisfechas. Tolerancia absoluta ${TOL}. Solver: ${r.status}; gap ${r.gap==null?"no disponible":n(r.gap)}.</p>`;
  }
  function drawPareto(rows) {
    const valid=rows.filter(r=>r.solution), front=efficient(rows);
    const x = v=>57+(v-750)/300*380, y=v=>249-(v-390)/350*210;
    let svg=`<title>Diseños factibles. Coste esperado horizontal y emisiones esperadas vertical. Menor es mejor.</title>`;
    for (const t of [400,500,600,700]) svg+=`<path d="M57 ${y(t)}H445" stroke="#e8edf1"/><text x="45" y="${y(t)+4}" text-anchor="end" font-size="11">${t}</text>`;
    for (const t of [800,900,1000]) svg+=`<text x="${x(t)}" y="273" text-anchor="middle" font-size="11">${t}</text>`;
    svg+=`<path d="M57 30V249H445" fill="none" stroke="#9babb8"/><text x="250" y="299" text-anchor="middle" font-size="12">Coste esperado · u. m.</text><text transform="translate(15,145) rotate(-90)" text-anchor="middle" font-size="12">Emisiones · u. CO₂</text>`;
    for(const r of valid){
      const cx=x(r.solution.fc),cy=y(r.solution.fe),eff=front.includes(r.topology),sel=r.topology===selected;
      const shape=eff?`<path d="M${cx} ${cy-6}l6 6-6 6-6-6z" fill="#086f70"/>`:`<circle cx="${cx}" cy="${cy}" r="4.7" fill="#96a6b3"/>`;
      const labelX=r.topology==="PH"?-17:8, labelY=r.topology==="HP"?19:-9;
      svg+=`<g tabindex="0" role="button" data-top="${r.topology}" aria-label="Seleccionar ${r.topology}, coste ${n(r.solution.fc)}, emisiones ${n(r.solution.fe)}" style="cursor:pointer">${sel?`<circle cx="${cx}" cy="${cy}" r="12" fill="#e2f1ec" stroke="#086f70"/>`:""}<circle cx="${cx}" cy="${cy}" r="13" fill="transparent"/>${shape}<text x="${cx+labelX}" y="${cy+labelY}" font-size="12" font-weight="${sel?700:400}">${r.topology}</text></g>`;
    }
    $("pareto").innerHTML=svg;
    $("feasible-count").textContent=`${valid.length} / ${rows.length} factibles`;
    $("pareto").querySelectorAll("[data-top]").forEach(g=>{const choose=()=>{selected=g.dataset.top;update();};g.onclick=choose;g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose();}};});
  }
  function decisions() {
    const rows=currentRows().filter(r=>r.solution), lam=+$("lambda").value, eps=+$("epsilon").value;
    if(!Number.isFinite(lam)||lam<0||$("lambda").value==="")$("weighted-result").textContent="Introduce λ ≥ 0.";
    else {
      const best=Math.min(...rows.map(r=>r.solution.fc+lam*r.solution.fe)), ties=rows.filter(r=>Math.abs(r.solution.fc+lam*r.solution.fe-best)<TOL);
      $("weighted-result").innerHTML=`<strong>${ties.map(r=>r.topology).join(" y ")}</strong>${ties.length>1?" · empate":""}<small>J = fc + λ fe = ${n(best)}</small>`;
    }
    if(!Number.isFinite(eps)||$("epsilon").value==="")$("epsilon-result").textContent="Introduce un límite ε.";
    else {
      const feasible=rows.filter(r=>r.solution.fe<=eps+TOL).sort((a,b)=>a.solution.fc-b.solution.fc||a.solution.fe-b.solution.fe), best=feasible[0];
      $("epsilon-result").innerHTML=best?`<strong>${best.topology}</strong><small>Coste ${n(best.solution.fc)} · CO₂ ${n(best.solution.fe)} ≤ ${n(eps)}</small>`:`<strong class="negative">Infactible</strong><small>Ningún diseño cumple ε = ${n(eps)}.</small>`;
    }
  }
  function uncertainty() {
    const hr=$("st-hub").value, dr=$("st-demand").value;
    const titles={base:"Caso base",vss_positiva:"VSS positivo · γ = 0,30",sobreenvio:"Estrés · γ = 0,10"};
    $("stochastic-cards").innerHTML=["base","vss_positiva","sobreenvio"].map(name=>{
      const r=D.stochastic.find(t=>t.instance===name&&t.hub_rule===hr&&t.demand_rule===dr);
      const rows=[["RP",r.RP,r.RP_topology],["EV",r.EV,r.EV_topology],["EEV",r.EEV,r.EEV==null?"Recurso infactible en baja":r.EV_topology],["WS",r.WS,Object.entries(r.WS_decisions).map(([s,v])=>`${s}: ${v.topology}`).join(" / ")]];
      return `<article class="panel"><h3>${titles[name]}</h3><p class="caption">${name==="base"?"Baja (40,30) · alta (60,50)":"Baja (20,11) · alta (60,50)"}</p>${table(["Problema","Coste","Diseño"],rows.map(([k,v,t])=>[k,n(v),t]))}<div class="metric-pair"><div><small>VSS = EEV − RP</small><strong>${n(r.VSS)}</strong></div><div><small>EVPI = RP − WS</small><strong>${n(r.EVPI)}</strong></div></div><p class="caption">${name==="base"?"El diseño de demanda media también es óptimo en escenarios. VSS y EVPI son cero.":name==="vss_positiva"?"EV elige PP de forma única; RP elige P0. El ahorro estocástico es real y no necesita exceso de envío.":dr==="equality"?"RP usa 00. PP es óptimo para EV, pero no admite recurso en baja: EEV y VSS carecen de valor finito.":"Indicadores formales: RP y EEV incluyen sobreenvío permitido por (10)."}</p></article>`;
    }).join("");
    const rows=[];
    for (const top of ["PP","P0"]) for (const demand of ["inequality","equality"]) {
      const r=D.runs.find(t=>t.instance==="sobreenvio"&&t.hub_rule===hr&&t.demand_rule===demand&&t.topology===top), s=r.solution, op=s?.scenarios.baja;
      rows.push([top,demand==="inequality"?"≥":"=",s?"Factible":"Infactible",op?n(Object.values(op.excess).reduce((s,v)=>s+v,0)):"—",op?n(op.penalty):"—",op?n(op.penalty_limit):top==="PP"?"24":"12",op?n(s.fixed_cost+op.cost):"—"]);
    }
    $("stress-comparison").innerHTML=table(["Diseño fijo","Demanda","Estado MILP","Exceso en baja","Penalización","Límite (18)","Coste total baja"],rows)+"<p>PP necesita reducir un déficit mínimo de 29 al presupuesto de 24: al menos cinco unidades adicionales. P0 debe reducir 15 a 12: al menos tres. El reparto de los cinco de PP entre D1 y D2 puede tener empate.</p>";
  }
  function sensitivity() {
    const q=+$("analytic-q").value,K=+$("analytic-k").value,M=70+40*q,lam=(K+M)/(.5*M-20);
    $("analytic-result").innerHTML=`<p>q = ${n(q)} · K = ${n(K)} · M = ${n(M)}</p><strong>λ* = ${n(lam)}</strong><p class="caption">Δ coste = ${n(K+M)} · CO₂ evitado = ${n(.5*M-20)}. Comparación exclusiva de PP y HH.</p>`;
    const x=v=>52+v*465,y=v=>235-(v-4)/13*200,colors=["#086f70","#4979a4","#b56237","#6b5b95"];
    let svg="<title>Comparación analítica PP–HH. No representa una reoptimización global.</title>";
    for(const t of [6,8,10,12,14,16])svg+=`<path d="M52 ${y(t)}H520" stroke="#e8edf1"/><text x="42" y="${y(t)+4}" text-anchor="end" font-size="11">${t}</text>`;
    svg+='<path d="M52 25V235H520" fill="none" stroke="#9babb8"/><text x="280" y="273" font-size="12" text-anchor="middle">Probabilidad alta q</text><text x="12" y="30" font-size="12">λ*</text>';
    [60,80,110,160].forEach((cost,i)=>{
      const points=[0,.25,.5,.75,1].map(p=>`${x(p)},${y((cost+70+40*p)/(.5*(70+40*p)-20))}`).join(" ");
      svg+=`<polyline points="${points}" fill="none" stroke="${colors[i]}" stroke-width="2" ${i%2?"stroke-dasharray='5 4'":""}/><text x="${65+i*110}" y="17" font-size="11" style="fill:${colors[i]}">K=${cost}</text>`;
    });
    for(const t of [0,.25,.5,.75,1])svg+=`<text x="${x(t)}" y="253" font-size="11" text-anchor="middle">${n(t)}</text>`;
    $("sensitivity-plot").innerHTML=svg;
    const r=D.sensitivity.find(t=>t.q===+$("grid-q").value&&t.K===+$("grid-k").value&&t.hub_rule===$("grid-hub").value);
    $("global-sensitivity").innerHTML=`<p><span class="tag">${r.feasible.length} diseños factibles</span> · λ* por pares = ${n(r.lambda_star)}</p><p>Pareto ${r.simultaneous?"exacto del caso reducido":"muestreado"}: <strong>${r.pareto.join(", ")}</strong></p>${table(["λ ejecutado","Mejores diseños (empates)","Elegido por MILP"],r.global_checks.map(c=>[n(c.weight),c.ties.join(" y "),c.topology]))}<p class="caption">${esc(r.front_scope)}. Se resolvieron coste y emisiones por separado en todas las topologías.</p>`;
  }
  function connections() {
    const rows=["PH","HP","HH"].map(top=>{
      // Estos detalles de conexiones se exportan como resumen separado, y la tabla
      // completa de demanda media se conserva en los CSV del experimento F.
      const stochastic=D.runs.find(r=>r.instance==="base"&&r.topology===top&&r.psi===2&&r.hub_rule==="published"&&r.demand_rule==="inequality");
      const mean=D.connection_fixed.find(r=>r.case==="connections_mean_fixed"&&r.hub_rule==="published"&&r.topology===top);
      const corrected=D.connection_fixed.find(r=>r.case==="connections_stochastic_fixed"&&r.hub_rule==="corrected"&&r.topology===top);
      return [top,n(stochastic.solution.fc),n(stochastic.solution.fe),n(mean.fc),corrected.status==="optimal"?"Factible":"Infactible con ψ=2"];
    });
    $("connections-table").innerHTML=table(["Conexiones","Coste estocástico","Emisiones estocásticas","Coste demanda media","(5′) corregida"],rows);
  }
  function tab(name) {
    document.querySelectorAll(".tab-panel").forEach(p=>p.hidden=p.id!==name);
    document.querySelectorAll(".tabs button").forEach(b=>{b.classList.toggle("active",b.dataset.tab===name);b.setAttribute("aria-selected",String(b.dataset.tab===name));});
  }
  ["hub-rule","psi","demand-rule"].forEach(id=>$(id).onchange=()=>update());
  $("topology").onchange=()=>{selected=$("topology").value;update();};
  $("scenario").onchange=()=>update();
  ["lambda","epsilon"].forEach(id=>$(id).oninput=decisions);
  ["st-hub","st-demand"].forEach(id=>$(id).onchange=uncertainty);
  ["analytic-q","analytic-k"].forEach(id=>$(id).oninput=sensitivity);
  ["grid-q","grid-k","grid-hub"].forEach(id=>$(id).onchange=sensitivity);
  document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>tab(b.dataset.tab));
  $("demo-pp").onclick=()=>{selected="PP";update();};
  $("demo-hp").onclick=()=>{$("hub-rule").value="published";$("psi").value="2";selected="HP";$("epsilon").value="430";update("HP es eficiente y no soportada: ε=430 la recupera, pero ninguna λ ≥ 0 la selecciona.");};
  $("demo-correct").onclick=()=>{$("hub-rule").value="corrected";$("psi").value="2";update();};
  $("demo-hh").onclick=()=>{$("psi").value="2";selected="HH";update();};
  $("demo-stress").onclick=()=>tab("uncertainty");
  $("version-note").textContent=`Python ${D.metadata.python}; HiGHS ${D.metadata.versions.highspy}; ${D.metadata.solve_calls} ejecuciones registradas.`;
  update();uncertainty();sensitivity();connections();
})();
