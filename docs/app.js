/* Presentación científica offline. Los resultados propios proceden de data.js.
   Los ejemplos conceptuales y las cifras publicadas están identificados como tales. */
"use strict";
(() => {
  const D=window.NETWORK_DATA,L=window.NetworkLogic,$=id=>document.getElementById(id);
  if(!D||!L){$("presentation-status").textContent="Faltan datos locales. Ejecuta simulacion.py --all.";return;}
  const n=L.format,esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const table=(headers,rows)=>`<div class="table-scroll"><table><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const state={...L.defaults};
  const colors={teal:"#075b5b",road:"#9a643c",ink:"#252d2e",muted:"#aab4ae",paper:"#fbfaf6",line:"#d5d9d3"};
  function defs(id){return `<defs>${["teal","road","muted"].map(k=>`<marker id="${id}-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${colors[k]}"/></marker>`).join("")}</defs>`;}
  function edge(id,path,type,active=true,flow=null,label=null,width=2){
    const color=active?type==="road"?"road":"teal":"muted";
    return `<path d="${path}" fill="none" stroke="${colors[color]}" stroke-width="${width}" ${type==="road"?'stroke-dasharray="7 6"':""} opacity="${active?1:.36}" marker-end="url(#${id}-${color})"/>${label?`<text class="svg-label" x="${label[0]}" y="${label[1]}" text-anchor="middle" style="font-size:20px;fill:${active?colors[color]:"#7d8882"}">${flow==null?label[2]||"":n(flow)}</text>`:""}`;
  }
  function node(x,y,name,caption,opened=true,r=31){return `<circle cx="${x}" cy="${y}" r="${r}" fill="${opened?colors.paper:"#edf0e9"}" stroke="${opened?colors.teal:colors.muted}" stroke-width="${opened?2:1}"/><text x="${x}" y="${y+6}" text-anchor="middle" style="font-size:22px;font-weight:600;fill:${opened?colors.ink:"#7b857f"}">${name}</text><text x="${x}" y="${y+r+24}" text-anchor="middle" style="font-size:16px;fill:#5e6a69">${caption}</text>`;}
  function conceptual(id,{route="all",mode="",stage=null}={}){
    const low=stage!=="high",a=low?20:40,b=low?15:25;
    const active=kind=>route==="all"||route===kind;
    let svg=`<title>Grafo conceptual; no es la instancia propia. ${stage?"Infraestructura fija y cantidades ilustrativas por escenario.":"Tipos de rutas permitidas en la red general."}</title>${defs(id)}`;
    const arcs=[
      ["M120 85L285 85","road","access",a,[200,68]], ["M120 255L285 255","road","access",b,[200,238]],
      ["M105 58C345 -3 670 -3 793 142","road","direct",null,[545,29,"directa"]],
      ["M110 245Q360 90 515 156","road","access",null,[320,166,"ciudad–HDP"]],
      ["M347 96L515 158","rail","rail",a,[435,104]], ["M347 244L515 182","rail","rail",b,[435,239]],
      ["M348 265Q590 340 790 203","rail","rail",null,[625,298,"FDP–puerto"]],
      ["M583 170L777 170","rail","rail",a+b,[680,153]]
    ];
    for(const [path,type,kind,flow,label] of arcs){
      const on=stage?flow!=null:active(kind)&&(mode!=="penalty");
      const chosen=mode==="fixed"?type==="rail":mode==="fixed-emissions"?false:mode==="capacity"?type==="rail":on;
      svg+=edge(id,path,type,chosen,stage&&flow!=null?flow:null,stage&&flow==null?null:label,stage&&flow!=null?2+flow/30:2);
    }
    const activity=stage?`mín. 50 · Û=${n(Math.max(0,50-a-b))}`:"consolidar";
    svg+=node(85,85,"Cα","ciudad")+node(85,255,"Cβ","ciudad")+node(317,85,"Dα",stage?`U=${n(Math.max(0,35-a))}`:"recoger")+node(317,255,"Dβ",stage?`U=${n(Math.max(0,25-b))}`:"recoger")+node(550,170,"H",activity)+node(815,170,"0","puerto marítimo");
    if(mode==="fixed"||mode==="fixed-emissions")svg+='<circle cx="317" cy="85" r="44" fill="none" stroke="#075b5b" stroke-dasharray="3 4"/><circle cx="550" cy="170" r="44" fill="none" stroke="#075b5b" stroke-dasharray="3 4"/>';
    if(mode==="penalty"||mode==="minimum"||mode==="budget")svg+='<text x="540" y="105" text-anchor="middle" style="font-size:24px;fill:#9d3c32">déficit Û ≥ 0</text>';
    if(mode==="capacity")svg+='<circle cx="317" cy="85" r="44" fill="none" stroke="#075b5b" stroke-width="3"/><circle cx="550" cy="170" r="44" fill="none" stroke="#075b5b" stroke-width="3"/><text x="335" y="25" font-size="22" fill="#075b5b">flujo ≤ capacidad × apertura</text>';
    if(mode==="budget")svg+='<path d="M270 25H600V308H270Z" fill="none" stroke="#9d3c32" stroke-dasharray="5 5"/><text class="svg-label" x="435" y="325" text-anchor="middle" font-size="22">ρU + ρ̂Û ≤ γF¹ · por escenario</text>';
    $(id).innerHTML=svg;
  }
  document.querySelectorAll("[data-route]").forEach(button=>button.onclick=()=>{
    document.querySelectorAll("[data-route]").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
    conceptual("intro-network",{route:button.dataset.route});
    $("route-caption").textContent={all:"Esquema conceptual del artículo: la red admite varias jerarquías y accesos.",direct:"La carretera directa evita terminales, pero su coste y emisiones deben compararse con las rutas intermodales.",access:"Las ciudades pueden acceder por carretera tanto a FDP como a HDP; el grafo general no obliga a pasar siempre por un feeder.",rail:"FDP–HDP, FDP–puerto y HDP–puerto: enlaces ferroviarios elegidos al diseñar la red."}[button.dataset.route];
  });
  document.querySelectorAll("[data-stage]").forEach(button=>button.onclick=()=>{
    document.querySelectorAll("[data-stage]").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
    $("stage-label").textContent=`Escenario ilustrativo ${button.dataset.stage==="low"?"bajo":"alto"}`;
    conceptual("stage-network",{stage:button.dataset.stage});
  });
  document.querySelectorAll("[data-objective]").forEach(button=>button.onclick=()=>{
    document.querySelectorAll("[data-objective]").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
    const mode=button.dataset.objective;conceptual("objective-network",{mode});
    $("objective-caption").textContent={fixed:"F¹: abrir terminales y seleccionar enlaces. Se paga una vez, sin multiplicar por el número de escenarios.",operation:"F²s: transporte, manipulación y déficits; la media usa las probabilidades ps.","fixed-emissions":"F̃¹: emisiones fijas al abrir FDP/HDP. Más terminales también añaden emisiones.",emissions:"F̃²s: emisiones unitarias por los flujos de transporte; se ponderan por escenarios.",penalty:"ρU + ρ̂Û: penalización de actividad en coste. Las holguras no son carga ni emisiones adicionales."}[mode];
  });
  function strategic(){
    const psi=+$("concept-psi").value,hub=$("concept-hub").checked,first=$("concept-feeder").checked;
    $("concept-links").max=first?3:2;
    if(!hub)$("concept-links").value=0;
    $("concept-links").disabled=!hub;
    const count=Math.min(+$("concept-links").value,first?3:2),rules=L.hubRule(psi,count,Number(hub));
    const result=(ok,text)=>`<span class="${ok?"valid":"invalid"}">${text} · ${ok?"✓ Cumple":"× No cumple"}</span>`;
    $("published-substitution").innerHTML=result(rules.published,`${psi} · ${count} ≥ ${Number(hub)}`);
    $("corrected-substitution").innerHTML=result(rules.corrected,`${count} ≥ ${psi} · ${Number(hub)}`);
    let svg=`<title>Concepto independiente de la instancia: ${count} enlaces al hub. Todos los FDP abiertos tienen exactamente una salida.</title>${defs("str")}`;
    let linked=0;
    for(let i=0;i<3;i++){
      const y=65+i*100,opened=i!==0||first,toHub=opened&&hub&&linked<count;
      if(toHub)linked++;
      if(opened)svg+=edge("str",toHub?`M145 ${y}L410 ${160+(i-1)*12}`:`M145 ${y}C280 ${i===2?320:Math.min(y,75)} 510 ${i===2?300:65} 610 ${i===2?195:140}`,"rail",true,null,null,2);
      svg+=node(110,y,["Dα","Dβ","Dγ"][i],opened?toHub?"salida a H":"salida a 0":"cerrado",opened,27);
    }
    svg+=edge("str","M472 165L600 165","rail",hub)+node(440,165,"H",hub?"abierto":"cerrado",hub)+node(635,165,"0","puerto");
    $("strategic-network").innerHTML=svg;
  }
  ["concept-psi","concept-links","concept-hub","concept-feeder"].forEach(id=>$(id).addEventListener("input",strategic));
  const families={balance:"(10), (13), (15): atender la demanda y conservar la carga en cada FDP y HDP. Un hub también puede recibir carretera.",capacity:"(11), (14), (16): capacidades activadas por aperturas y enlaces. El big-M de (14) es la propia capacidad del FDP.",minimum:"(12), (17): mínimos blandos. Lo que falta se contabiliza como déficit de actividad, sin dejar demanda sin atender.",budget:"(18): la penalización de CADA escenario no puede superar γF¹. Se limita contra el coste fijo, no contra el coste esperado."};
  document.querySelectorAll("[data-family]").forEach(button=>button.onclick=()=>{
    document.querySelectorAll("[data-family]").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
    $("family-caption").textContent=families[button.dataset.family];conceptual("operation-network",{mode:button.dataset.family});
  });
  function minimum(){const volume=+$("concept-volume").value,r=L.softMinimum(volume);$("minimum-result").innerHTML=`<p class="math">U=max(0,35−${volume})=${r.deficit}</p><p>Penalización <strong>${r.penalty}</strong> / presupuesto <strong>12</strong></p><p class="${r.valid?"valid":"invalid"}">${r.valid?"✓ Dentro del límite":"× Supera el límite"}</p>`;}
  $("concept-volume").oninput=minimum;$("cover-budget").onclick=()=>{$("concept-volume").value=23;minimum();};
  const equations=[
    ["10","Σ<sub>a∈A</sub>X̄<sub>cas</sub> ≥ δ<sub>cs</sub>","Demanda: permite enviar de más. La variante propia impone igualdad cuando es mercancía disponible exacta."],
    ["11","Σ<sub>c∈C</sub>X̄<sub>cds</sub> ≤ b<sub>d</sub>Y<sub>d</sub>","Capacidad FDP; cero si está cerrado."],
    ["12","θ<sub>d</sub>Y<sub>d</sub> ≤ U<sub>ds</sub> + Σ<sub>c∈C</sub>X̄<sub>cds</sub>","Actividad mínima flexible del FDP."],
    ["13","Σ<sub>c∈C</sub>X̄<sub>cds</sub> = Σ<sub>â∈Â</sub>X<sub>dâs</sub>","Balance de carga en el FDP."],
    ["14","X<sub>dâs</sub> ≤ b<sub>d</sub>L<sub>dâ</sub>","Activación del enlace y cota natural de capacidad."],
    ["15","Σ<sub>c∈C</sub>X̄<sub>chs</sub> + Σ<sub>d∈D</sub>X<sub>dhs</sub> = X̂<sub>hs</sub>","Balance HDP: recibe carretera y ferrocarril."],
    ["16","X̂<sub>hs</sub> ≤ b̂<sub>h</sub>Ŷ<sub>h</sub>","Capacidad del hub."],
    ["17","θ̂<sub>h</sub>Ŷ<sub>h</sub> ≤ Û<sub>hs</sub> + X̂<sub>hs</sub>","Actividad mínima flexible del hub."],
    ["18","Σ<sub>d∈D</sub>ρU<sub>ds</sub> + Σ<sub>h∈H</sub>ρ̂Û<sub>hs</sub> ≤ γF¹","Presupuesto de penalización por escenario respecto al coste fijo de infraestructura."],
    ["19–23","X̄<sub>cas</sub>, X<sub>dâs</sub>, X̂<sub>hs</sub>, U<sub>ds</sub>, Û<sub>hs</sub> ≥ 0","Variables continuas, no enteras."]
  ];
  $("operational-equations").innerHTML=equations.map(([num,formula,meaning])=>`<div class="equation"><p class="math">${formula}</p><span>(${num})</span><p>${meaning}</p></div>`).join("");
  const paper={deterministic:7832719174,S30:7768783044};
  $("paper-saving").innerHTML=`${n(100*(paper.deterministic-paper.S30)/paper.deterministic)}<span>%</span>`;
  $("paper-bars").innerHTML=[["Determinista",paper.deterministic],["S30",paper.S30]].map(([label,v])=>`<div class="paper-bar"><div class="paper-bar-label"><span>${label}</span><strong>${n(v)}</strong></div><div class="bar-track"><span style="width:${100*v/paper.deterministic}%"></span></div></div>`).join("")+"<p class='caption'>Barras desde cero; unidades monetarias del artículo. Cifras publicadas, no resultados de nuestro solver.</p>";

  function reason(r){const count=[...r.topology].filter(c=>c==="H").length;return state.hubRule==="corrected"&&count?`${count} enlace${count>1?"s":""} al hub; (5′) exige ${state.psi}.`:"Infactible según el solver.";}
  function baseRecord(top){return D.runs.find(r=>r.instance==="base"&&r.hub_rule==="published"&&r.demand_rule==="inequality"&&r.psi===2&&r.topology===top);}
  function updateExample(){
    const rows=L.records(D,state),r=rows.find(t=>t.topology===state.topology),s=r?.solution,front=L.efficient(rows);
    $("topology").innerHTML=rows.map(t=>`<option value="${t.topology}" ${t.solution?"":"disabled"} ${t.topology===state.topology?"selected":""}>${t.topology}${t.solution?"":" · infactible"}</option>`).join("");
    $("example-rules").textContent=`${state.hubRule==="published"?"(5) publicada":"(5′) corregida"} · ψ=${state.psi} · demanda ${state.demandRule==="inequality"?"≥":"="}`;
    $("explored-metrics").innerHTML=`<div><span>Diseño explorado</span><strong class="design-name">${state.topology}</strong></div><div><span>Coste esperado</span><strong>${s?n(s.fc):"—"}</strong></div><div><span>Emisiones esperadas</span><strong>${s?n(s.fe):"—"}</strong></div>`;
    $("example-status").textContent=s?`✓ Solución óptima auditada · inversión fija ${n(s.fixed_cost)} · operación esperada ${n(s.expected_operating_cost)}`:`× ${state.topology} es infactible. ${reason(r)} Elige un diseño factible; se conserva el diseño explorado para explicar la exclusión.`;
    $("initial-recommendation").textContent=s&&state.topology==="PP"?`Dos feeders abiertos, hub cerrado. Frente a 00, ahorra ${n(baseRecord("00").solution.fc-s.fc)} de coste y ${n(baseRecord("00").solution.fe-s.fe)} de emisiones. No minimiza ambos objetivos.`:"Explorar un diseño no modifica λ ni ε. Las recomendaciones se calculan con las preferencias de la siguiente escena.";
    $("topology-grid").innerHTML=rows.map(t=>`<button class="topology-tile ${t.topology===state.topology?"selected":""}" data-topology="${t.topology}" ${t.solution?"":"disabled"} aria-label="${t.topology}, ${t.solution?`coste ${n(t.solution.fc)}, emisiones ${n(t.solution.fe)}`:reason(t)}"><strong>${t.topology}</strong><span>${t.solution?`${n(t.solution.fc)} / ${n(t.solution.fe)}`:"Infactible"}</span><small>${t.solution?front.includes(t.topology)?"◆ Eficiente":"○ Dominada":reason(t)}</small></button>`).join("");
    $("topology-grid").querySelectorAll("button").forEach(button=>button.onclick=()=>{state.topology=button.dataset.topology;updateExample();});
    drawNetwork(r);drawPareto(rows);decisions(rows);audit(r);
    $("feasible-count").textContent=`${rows.filter(t=>t.solution).length} / 9 diseños factibles`;
    const excluded=rows.filter(t=>!t.solution);
    $("infeasible-list").textContent=excluded.length?`Fuera del conjunto factible: ${excluded.map(t=>`${t.topology} (${reason(t)})`).join(" · ")}`:"Las nueve topologías son factibles con esta regla.";
    $("explored-summary").innerHTML=`Diseño explorado: <strong>${state.topology}</strong> · ${s?`coste ${n(s.fc)}, emisiones ${n(s.fe)}`:`infactible: ${reason(r)}`}. Seleccionar un punto cambia la exploración, no las preferencias.`;
  }
  function drawNetwork(r){
    const id="own";
    if(!r?.solution){$("network").innerHTML=`<title>Diseño infactible, sin flujos inventados.</title><text x="425" y="170" text-anchor="middle" style="font-size:35px">${state.topology} · infactible</text><text x="425" y="215" text-anchor="middle" style="font-size:20px">${esc(reason(r))}</text>`;$("scenario-note").textContent="Sin solución operativa: no se representan flujos ni costes de una red infactible.";return;}
    const s=r.solution,a=D.instances.base,op=L.operation(s,state.scenario,a);
    const pos={C1:[75,100],C2:[75,275],D1:[290,100],D2:[290,275],H1:[535,187],P:[770,187]};
    const arcs=[
      ["C1","D1","M107 100L258 100",182,80,"x"],["C2","D2","M107 275L258 275",182,255,"x"],
      ["C1","P","M86 69C300 4 640 4 757 154",440,29,"x"],["C2","P","M86 306C300 371 640 371 757 220",440,362,"x"],
      ["D1","P","M320 89Q600 35 751 161",610,83,"z"],["D2","P","M320 285Q600 340 751 213",610,307,"z"],
      ["D1","H1","M320 112L505 177",420,126,"z"],["D2","H1","M320 263L505 198",420,240,"z"],["H1","P","M567 187L738 187",655,168,"w"]
    ];
    let svg=`<title>${r.topology}, ${state.scenario}, flujos verificados por arco. Aperturas comunes a los escenarios.</title>${defs(id)}`;
    for(const [f,t,path,x,y,type] of arcs){const flow=type==="w"?op.w[f]:op[type][`${f}|${t}`];svg+=edge(id,path,type==="x"?"road":"rail",flow>L.TOL,flow,[x,y],flow>L.TOL?2+flow/28:1.2);}
    for(const [nodeId,[x,y]] of Object.entries(pos)){
      const terminal=a.feeders[nodeId]||a.hubs[nodeId],opened=!terminal||(s.Y[nodeId]??s.Yhat[nodeId])>.5;
      const demand=state.scenario==="expected"?Object.values(a.scenarios).reduce((sum,p)=>sum+p.probability*p.demand[nodeId],0):a.scenarios[state.scenario].demand[nodeId];
      const caption=a.cities.includes(nodeId)?`demanda ${n(demand)}`:terminal?opened?`cap. ${terminal.capacity} · ${n(op.utilization[nodeId]*100)} %`:"cerrado":"puerto marítimo";
      svg+=node(x,y,nodeId,caption,opened);
    }
    $("network").innerHTML=svg;
    $("scenario-note").textContent=(state.scenario==="expected"?"Promedio ponderado 0,5 baja + 0,5 alta; no es otro escenario.":`Escenario ${state.scenario}. Infraestructura invariable.`)+` Operación de la vista: ${n(op.cost)}; penalización / límite (18): ${n(op.penalty)} / ${n(op.penalty_limit)}.`;
  }
  function audit(r){
    if(!r.solution){$("audit").innerHTML="<p>Sin valores de solución: el solver declara infactible.</p>";return;}
    const s=r.solution,rows=[];
    for(const [scenario,op] of Object.entries(s.scenarios))for(const terminal of [...Object.keys(D.instances.base.feeders),...Object.keys(D.instances.base.hubs)])rows.push([scenario,terminal,`${n(op.utilization[terminal]*100)} %`,n(op.u[terminal]??op.v[terminal]),`${n(op.penalty)} / ${n(op.penalty_limit)}`]);
    $("audit").innerHTML=table(["Escenario","Terminal","Capacidad usada","Déficit actividad","Penalización / límite"],rows)+`<p>${r.validation.filter(c=>c.valid).length}/${r.validation.length} comprobaciones independientes satisfechas; tolerancia absoluta ${D.metadata.tolerance}. Conservación: ${r.validation.filter(c=>["13","15"].includes(c.family)).every(c=>c.valid)?"cumple":"INCUMPLE"}. Costes y emisiones fijas se cuentan una vez.</p>`;
  }
  function drawPareto(rows){
    const id="plot",front=L.efficient(rows),x=v=>95+(v-750)/300*740,y=v=>360-(v-390)/350*305;
    let svg=`<title>Diseños factibles: coste horizontal, emisiones vertical. Menor es mejor. Seleccionar no cambia preferencias.</title>${defs(id)}`;
    for(const tick of [400,500,600,700])svg+=`<path d="M95 ${y(tick)}H835" stroke="#e1e4dc"/><text x="77" y="${y(tick)+6}" text-anchor="end" font-size="18">${tick}</text>`;
    for(const tick of [800,900,1000])svg+=`<text x="${x(tick)}" y="395" text-anchor="middle" font-size="18">${tick}</text>`;
    svg+='<path d="M95 45V360H835" fill="none" stroke="#84948b"/><text x="465" y="440" text-anchor="middle" font-size="20">Coste esperado · unidades monetarias abstractas</text><text transform="translate(24,206) rotate(-90)" text-anchor="middle" font-size="20">Emisiones · unidades CO₂ abstractas</text><path d="M760 100l-45 45" stroke="#075b5b" fill="none" marker-end="url(#plot-teal)"/><text x="680" y="75" font-size="18">Menor es mejor</text>';
    const labelOffsets={PH:[-65,-23],HP:[32,30],HH:[13,-17],PP:[14,-18]};
    for(const r of rows.filter(t=>t.solution)){
      const cx=x(r.solution.fc),cy=y(r.solution.fe),eff=front.includes(r.topology),selected=state.topology===r.topology,[dx,dy]=labelOffsets[r.topology]||[13,-14];
      svg+=`<g tabindex="0" role="button" data-topology="${r.topology}" aria-label="Explorar ${r.topology}, coste ${n(r.solution.fc)}, emisiones ${n(r.solution.fe)}, ${eff?"eficiente":"dominada"}" style="cursor:pointer">${selected?`<circle cx="${cx}" cy="${cy}" r="17" fill="#e5efeb" stroke="#075b5b"/>`:""}<circle cx="${cx}" cy="${cy}" r="14" fill="transparent"/>${eff?`<path d="M${cx} ${cy-7}l7 7-7 7-7-7z" fill="#075b5b"/>`:`<circle cx="${cx}" cy="${cy}" r="5.5" fill="#fbfaf6" stroke="#7c8b83" stroke-width="2"/>`}${["PH","HP"].includes(r.topology)?`<path d="M${cx} ${cy}l${dx*.65} ${dy*.7}" stroke="#7c8b83" fill="none"/>`:""}<text class="svg-label" x="${cx+dx}" y="${cy+dy}" font-size="21" style="font-weight:${eff?650:400}">${r.topology}</text></g>`;
    }
    $("pareto").innerHTML=svg;
    $("pareto").querySelectorAll("[data-topology]").forEach(g=>{const choose=()=>{state.topology=g.dataset.topology;updateExample();};g.onclick=choose;g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose();$("pareto").querySelector(`[data-topology="${state.topology}"]`)?.focus({preventScroll:true});}};});
  }
  function decisions(rows){
    const w=L.weighted(rows,state.lambda),e=L.epsilon(rows,state.epsilon);
    $("weighted-result").innerHTML=w.status==="invalid"?"Introduce un λ finito ≥0.":`Recomendado: <strong>${w.ties.join(" / ")}</strong>${w.ties.length>1?" · empate":""}<small>J = ${n(w.value)}</small>`;
    $("epsilon-result").innerHTML=e.status==="invalid"?"Introduce un límite ε finito.":e.status==="infeasible"?'<strong class="invalid">Infactible</strong><small>Ningún diseño cumple el límite.</small>':`Recomendado: <strong>${e.ties.join(" / ")}</strong><small>Coste ${n(e.solution.fc)} · CO₂ ${n(e.solution.fe)}</small>`;
    const front=L.efficient(rows);
    $("decision-insight").textContent=state.hubRule==="published"&&state.psi===2?`Eficientes: ${front.join(", ")}. HP no gana con ninguna λ≥0. Con preferencias iniciales λ=5 y ε=435, PP es la opción de coste mínimo razonable; no es óptima para todos los objetivos.`:`Eficientes con esta regla: ${front.join(", ")}. Corregir (5) puede retirar diseños; no cambia silenciosamente la exploración ni las preferencias.`;
  }
  function restore(){
    Object.assign(state,L.defaults);
    const mapping={"hub-rule":"hubRule",psi:"psi","demand-rule":"demandRule",scenario:"scenario",lambda:"lambda",epsilon:"epsilon"};
    for(const [id,key] of Object.entries(mapping))$(id).value=state[key];
    $("lambda-range").value=state.lambda;
    $("analytic-q").value=$("grid-q").value=state.q;$("analytic-k").value=$("grid-k").value=state.K;
    $("grid-hub").value=$("st-hub").value="published";$("stress-demand").value="inequality";
    updateExample();sensitivity();stochastic();$("presentation-status").textContent="Ejemplo restablecido: PP, publicada, ψ=2, demanda ≥, escenario bajo, λ=5 y ε=435.";
  }
  $("reset-example").onclick=restore;
  for(const [id,key] of Object.entries({"hub-rule":"hubRule",psi:"psi","demand-rule":"demandRule",scenario:"scenario",topology:"topology"}))$(id).onchange=()=>{state[key]=key==="psi"?+$(id).value:$(id).value;updateExample();};
  $("lambda").oninput=()=>{state.lambda=$("lambda").value===""?NaN:+$("lambda").value;if(Number.isFinite(state.lambda))$("lambda-range").value=Math.min(40,state.lambda);decisions(L.records(D,state));};
  $("lambda-range").oninput=()=>{state.lambda=+$("lambda-range").value;$("lambda").value=state.lambda;decisions(L.records(D,state));};
  $("epsilon").oninput=()=>{state.epsilon=$("epsilon").value===""?NaN:+$("epsilon").value;decisions(L.records(D,state));};
  document.querySelectorAll("[data-demo]").forEach(button=>button.onclick=()=>{
    if(button.dataset.demo==="initial"){restore();return;}
    if(button.dataset.demo==="correct"){$("hub-rule").value=state.hubRule="corrected";$("psi").value=state.psi=2;updateExample();return;}
    state.hubRule="published";state.psi=2;$("hub-rule").value="published";$("psi").value=2;
    state.lambda=button.dataset.demo==="tie"?8:button.dataset.demo==="green"?10:5;
    state.epsilon=button.dataset.demo==="epsilon"?430:435;
    $("lambda").value=$("lambda-range").value=state.lambda;$("epsilon").value=state.epsilon;updateExample();
  });
  function sensitivity(){
    const q=+$("analytic-q").value,K=+$("analytic-k").value,M=70+40*q;
    $("analytic-result").innerHTML=`<p>q=${n(q)} · K=${n(K)} · M=${n(M)}</p><p class="math">λ* = <strong>${n(L.threshold(q,K))}</strong></p>`;
    const x=v=>60+v*500,y=v=>248-(v-4)/13*200,marks=["","5 4","2 3","8 4 2 4"],clrs=["#075b5b","#9a643c","#4b647e","#6d617e"];
    let svg='<title>Umbral analítico de comparación PP-HH; no es un cambio global de óptimo interpolado.</title><path d="M60 28V248H565" fill="none" stroke="#8a9890"/>';
    [6,8,10,12,14,16].forEach(t=>{svg+=`<text x="46" y="${y(t)+5}" text-anchor="end" font-size="16">${t}</text><path d="M60 ${y(t)}H565" stroke="#e1e4dc"/>`;});
    [60,80,110,160].forEach((cost,i)=>{const pts=Array.from({length:41},(_,j)=>j/40).map(p=>`${x(p)},${y(L.threshold(p,cost))}`).join(" ");svg+=`<polyline points="${pts}" fill="none" stroke="${clrs[i]}" stroke-dasharray="${marks[i]}" stroke-width="2"/><text x="${65+i*130}" y="18" font-size="16" style="fill:${clrs[i]}">K=${cost}</text>`;});
    [0,.25,.5,.75,1].forEach(t=>{svg+=`<text x="${x(t)}" y="271" font-size="16" text-anchor="middle">${n(t)}</text>`;});
    svg+='<text x="300" y="296" font-size="17" text-anchor="middle">Probabilidad alta q</text><text x="15" y="30" font-size="19">λ*</text>';
    $("sensitivity-plot").innerHTML=svg;
    const r=D.sensitivity.find(t=>t.q===+$("grid-q").value&&t.K===+$("grid-k").value&&t.hub_rule===$("grid-hub").value);
    $("global-sensitivity").innerHTML=`<p>${r.feasible.length} factibles · Pareto ${r.simultaneous?"exacto del caso reducido":"muestreado"}: <strong>${r.pareto.join(", ")}</strong></p>${table(["λ ejecutado","Mejores diseños","MILP eligió"],r.global_checks.map(c=>[n(c.weight),c.ties.join(" / "),c.topology]))}`;
  }
  ["analytic-q","analytic-k"].forEach(id=>$(id).oninput=sensitivity);["grid-q","grid-k","grid-hub"].forEach(id=>$(id).onchange=sensitivity);
  function stochastic(){
    const hr=$("st-hub").value,dr=$("stress-demand").value;
    const selections=[{name:"base",dr:"equality",title:"A · Base",caption:"Baja (40,30) · alta (60,50)",message:"La demanda media también elige PP. VSS=0 no prueba que la incertidumbre sea irrelevante."},
      {name:"vss_positiva",dr:"equality",title:"B · Escenarios con valor",caption:"Baja (20,11) · γ=0,30 · demanda exacta",message:"RP elige P0; EV elige PP. Valor de planear con escenarios sin sobreenvío."},
      {name:"sobreenvio",dr,title:"C · Presupuesto estricto",caption:`Misma demanda de B · γ=0,10 · demanda ${dr==="equality"?"=":"≥"}`,message:dr==="equality"?"PP y P0 carecen de recurso en baja. RP usa 00; EEV no finito es un estado, no cero.":"RP elige P0 con tres unidades extra. Son indicadores formales con sobreenvío, no una política recomendada."}];
    const chosen=selections.map(s=>({...s,data:D.stochastic.find(r=>r.instance===s.name&&r.hub_rule===hr&&r.demand_rule===s.dr)}));
    $("stochastic-cases").innerHTML=chosen.map(s=>{const r=s.data;return `<article class="stochastic-case"><h3>${s.title}</h3><p class="case-caption">${s.caption}</p>${["RP","EEV","WS"].map((k,i)=>`<div class="case-bar-row"><span>${k}</span>${r[k]==null?'<span class="nonfinite">× Recurso infactible · no finito</span>':`<div class="bar-track"><span style="width:${100*r[k]/850}%;opacity:${[1,.7,.4][i]}"></span></div><strong>${n(r[k])}</strong>`}</div>`).join("")}<p class="caption">EV: ${n(r.EV)} en ${r.EV_topology} · RP: ${r.RP_topology}</p><div class="case-values"><div><small>VSS = EEV−RP</small><strong>${n(r.VSS)}</strong></div><div><small>EVPI = RP−WS</small><strong>${n(r.EVPI)}</strong></div></div><p class="case-message">${s.message}</p></article>`;}).join("");
    $("stochastic-table").innerHTML=table(["Caso","Demanda","RP","EV","EEV","WS","VSS","EVPI"],chosen.map(s=>[s.title,s.dr==="equality"?"=":"≥",...(["RP","EV","EEV","WS","VSS","EVPI"].map(k=>n(s.data[k])))]));
    const rows=[];
    for(const top of ["PP","P0"])for(const demand of ["inequality","equality"]){const r=D.runs.find(t=>t.instance==="sobreenvio"&&t.hub_rule===hr&&t.demand_rule===demand&&t.topology===top),sol=r.solution,op=sol?.scenarios.baja;const input=D.instances.sobreenvio,fixed=input.feeders.D1.opening+input.rail.find(a=>a.from==="D1"&&a.to==="P").link;rows.push([top,demand==="inequality"?"≥":"=",sol?"Óptimo factible":"Infactible",op?n(Object.values(op.excess).reduce((sum,v)=>sum+v,0)):"—",op?n(op.penalty):"—",n(op?.penalty_limit??input.gamma*fixed*(top==="PP"?2:1)),op?n(sol.fixed_cost+op.cost):"—"]);}
    $("stress-comparison").innerHTML=table(["Fijado","Demanda","Estado","Exceso baja","Penalización","Límite (18)","Coste total baja"],rows);
  }
  $("st-hub").onchange=stochastic;$("stress-demand").onchange=stochastic;
  const a=D.instances.base;
  $("instance-details").innerHTML=table(["Parámetro","Valor"],[["Demandas baja / alta",Object.entries(a.scenarios).map(([s,p])=>`${s}: (${Object.values(p.demand).map(v=>n(v)).join("; ")}), p=${n(p.probability)}`).join(" · ")],["FDP",`Apertura ${n(a.feeders.D1.opening)} + enlace ${n(a.rail[0].link)}; capacidad ${a.feeders.D1.capacity}; mínimos ${a.feeders.D1.minimum} y ${a.feeders.D2.minimum}; emisiones fijas ${a.feeders.D1.fixed_emissions} cada uno`],["HDP",`Apertura + enlace ${n(a.hubs.H1.opening+a.hubs.H1.link)}; capacidad ${a.hubs.H1.capacity}; mínimo ${a.hubs.H1.minimum}; emisiones fijas ${a.hubs.H1.fixed_emissions}`],["Control de actividad",`ρ=ρ̂=${a.rho}; γ=${n(a.gamma)}; ψ=${a.psi}`]])+table(["Ruta completa","Coste unitario","Emisión unitaria"],[["Directa ciudad–P",n(a.road.find(r=>r.to==="P").cost),n(a.road.find(r=>r.to==="P").emissions)],["Ciudad–FDP–P",n(a.road[0].cost+a.feeders.D1.handling+a.rail[0].cost),n(a.road[0].emissions+a.rail[0].emissions)],["Ciudad–FDP–HDP–P",n(a.road[0].cost+a.feeders.D1.handling+a.rail[1].cost+a.hubs.H1.handling+a.hubs.H1.transport),n(a.road[0].emissions+a.rail[1].emissions+a.hubs.H1.emissions)]]);
  $("tradeoff-details").innerHTML=table(["Cambio desde PP","Coste adicional","Emisiones evitadas"],["HP","HH"].map(top=>{const p=baseRecord("PP").solution,t=baseRecord(top).solution;return [`PP → ${top}`,`${n(t.fc-p.fc)} (${n(100*(t.fc-p.fc)/p.fc)} %)`,`${n(p.fe-t.fe)} (${n(100*(p.fe-t.fe)/p.fe)} %)`];}));
  $("connections-table").innerHTML=table(["Conexiones","Coste esperado","Emisiones esperadas","Coste demanda media","Corregida ψ=2"],["PH","HP","HH"].map(top=>{const p=baseRecord(top).solution,mean=D.connection_fixed.find(r=>r.case==="connections_mean_fixed"&&r.hub_rule==="published"&&r.topology===top),corr=D.connection_fixed.find(r=>r.case==="connections_stochastic_fixed"&&r.hub_rule==="corrected"&&r.topology===top);return [top,n(p.fc),n(p.fe),n(mean.fc),corr.status==="optimal"?"Factible":"Infactible"]; }));
  const v=D.validation;
  $("validation-strip").innerHTML=v?[[n(D.metadata.solve_calls),"llamadas al solver"],[n(D.metadata.phases),"fases"],[`${n(v.optimal)} / ${n(v.infeasible)}`,"óptimas / infactibles"],[n(v.checks),`comprobaciones · ${n(v.violations)} incumplimientos`],[v.pytest?`${v.pytest.passed} / ${v.pytest.failed}`:"No registrado","tests superados / fallos"],[`${D.metadata.python} / ${D.metadata.versions.pyomo} / ${D.metadata.versions.highspy}`,"Python / Pyomo / HiGHS"]].map(([value,label])=>`<span><strong>${value}</strong>${label}</span>`).join(""):"<p>Consulta el registro original en results/pytest_results.json y results/experimentos.json. Regenera la exportación para mostrar los contadores.</p>";
  const refs=[
    ["Irawan, Salhi, Jones, Dai y Liu (2024). A dry port hub-and-spoke network design: An optimization model, solution method, and application. Computers & Operations Research, 167, 106646.","10.1016/j.cor.2024.106646"],
    ["Campbell (1994). Integer programming formulations of discrete hub location problems.","10.1016/0377-2217(94)90318-2"],
    ["Ernst y Krishnamoorthy (1996). Efficient algorithms for the uncapacitated single allocation p-hub median problem.","10.1016/S0966-8349(96)00011-3"],
    ["Yaman (2009). The hierarchical hub median problem with single assignment.","10.1016/j.trb.2009.01.005"],
    ["Lättilä, Henttu y Hilmola (2013). Hinterland operations of sea ports do matter: Dry port usage effects on transportation costs and CO₂ emissions.","10.1016/j.tre.2013.03.007"],
    ["Feng, Zhang, Li y Wang (2013). A location-allocation model for seaport-dry port system optimization.","10.1155/2013/309585"],
    ["Wang, Chen y Huang (2018). Locating dry ports on a network: A case study on Tianjin Port.","10.1080/03088839.2017.1330558"],
    ["Contreras, Cordeau y Laporte (2011). Stochastic uncapacitated hub location.","10.1016/j.ejor.2011.02.018"],
    ["Alumur, Nickel y Saldanha-da-Gama (2012). Hub location under uncertainty.","10.1016/j.trb.2011.11.006"],
    ["Sarmadi, Amiri-Aref, Dong y Hicks (2020). Integrated strategic and operational planning of dry port container networks in a stochastic environment.","10.1016/j.trb.2020.06.002"],
    ["Golghamat Raad y Rajendran (2024). A hybrid scenario-based fuzzy stochastic model for closed-loop dry port network design with multiple robustness measures.","10.1016/j.tre.2024.103417"],
    ["Moyano Retamero y Camarero Orive (2025). Optimizing intermodal port–inland hub systems in Spain: A capacitated multiple-allocation model for strategic and sustainable freight planning.","10.3390/jmse13071301"],
    ["Moyano Retamero y Camarero Orive (2026). Comparing cost-only and multi-criteria hub location designs in Spain’s intermodal freight network.","10.1016/j.tranpol.2026.104081"],
    ["Bei, Geng, Murcio y Yang (2026). Multi-objective dry port location selection based on NSGA-II-α-conditional lexicographic approach: A case study on Northeast China.","10.1108/JM2-05-2025-0217"]
  ];
  $("sources").innerHTML='<div class="source-list">'+refs.map(([text,doi])=>`<p>${esc(text)} <a href="https://doi.org/${doi}">${doi}</a></p>`).join("")+"</div>";

  // Navegación: historia continua, sin temporizador ni captura de flechas en entradas.
  const scenes=[...document.querySelectorAll(".scene")];let current=0,scheduled=false;
  $("scene-jump").innerHTML=scenes.map((s,i)=>`<option value="${i}">${String(i+1).padStart(2,"0")} · ${s.dataset.title}</option>`).join("");
  function showPosition(index){current=index;const scene=scenes[index];$("scene-jump").value=index;$("scene-counter").textContent=`${String(index+1).padStart(2,"0")} / 10`;$("scene-name").textContent=scene.dataset.title;$("scene-time").textContent=scene.dataset.time;$("progress-fill").style.width=`${(index+1)*10}%`;document.querySelector(".progress-track").setAttribute("aria-valuenow",index+1);$("previous-scene").disabled=index===0;$("next-scene").disabled=index===9;document.querySelectorAll("[data-chapter]").forEach(el=>{if(el.tagName==="A")el.classList.toggle("active",el.dataset.chapter===scene.dataset.chapter);});}
  function go(index){const target=Math.max(0,Math.min(9,index));scenes[target].scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"});showPosition(target);}
  $("scene-jump").onchange=()=>go(+$("scene-jump").value);$("previous-scene").onclick=()=>go(current-1);$("next-scene").onclick=()=>go(current+1);
  window.addEventListener("scroll",()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{const cutoff=document.querySelector(".topbar").getBoundingClientRect().height+innerHeight*.28;let index=0;scenes.forEach((s,i)=>{if(s.getBoundingClientRect().top<cutoff)index=i;});showPosition(index);scheduled=false;});},{passive:true});
  async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else throw new Error("unsupported");}catch{ $("presentation-status").textContent="Pantalla completa no disponible aquí. Usa F11 del navegador; la presentación sigue siendo desplazable.";}}
  $("fullscreen").onclick=fullscreen;document.addEventListener("fullscreenchange",()=>{$("fullscreen").setAttribute("aria-pressed",String(Boolean(document.fullscreenElement)));$("fullscreen").textContent=document.fullscreenElement?"Salir de pantalla completa":"Presentar";});
  $("notes-toggle").onclick=()=>{const show=$("notes-toggle").getAttribute("aria-pressed")!=="true";$("notes-toggle").setAttribute("aria-pressed",String(show));document.querySelectorAll(".speaker-note").forEach(note=>note.hidden=!show);};
  document.addEventListener("keydown",e=>{if(e.target.closest("input,select,textarea,[contenteditable=true]")||e.altKey||e.ctrlKey||e.metaKey)return;if(["ArrowRight","ArrowDown","PageDown"].includes(e.key)){e.preventDefault();go(current+1);}else if(["ArrowLeft","ArrowUp","PageUp"].includes(e.key)){e.preventDefault();go(current-1);}else if(e.key.toLowerCase()==="f"){e.preventDefault();fullscreen();}else if(e.key.toLowerCase()==="r"){restore();}});
  conceptual("intro-network");conceptual("stage-network",{stage:"low"});conceptual("objective-network",{mode:"fixed"});conceptual("operation-network",{mode:"balance"});$("family-caption").textContent=families.balance;strategic();minimum();restore();showPosition(0);
  window.PRESENTATION={getState:()=>({...state}),reset:restore};
  // Diagnóstico de maquetación solo al abrir ?verificar=1; no forma parte del recorrido.
  if(new URLSearchParams(location.search).has("verificar")){
    const output=document.createElement("output");output.id="viewport-check";output.style.cssText="position:fixed;left:8px;bottom:62px;background:#fff;color:#252d2e;border:1px solid #075b5b;padding:5px 10px;font:14px sans-serif;z-index:90";
    document.body.append(output);
    const measure=()=>{output.textContent=`Vista ${innerWidth}×${innerHeight} · contenido ${document.documentElement.scrollWidth} · DPR ${devicePixelRatio}`;};
    window.addEventListener("resize",measure);measure();
  }
})();
