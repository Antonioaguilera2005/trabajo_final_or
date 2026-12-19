/* Ejecutar: node --test tests/presentation.test.cjs. Sin paquetes npm. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const L=require('../docs/model-view.js');
const dataText=fs.readFileSync(path.join(root,'docs/data.js'),'utf8');
const D=JSON.parse(dataText.split('window.NETWORK_DATA = ')[1].replace(/;\s*$/,''));
const base=(extra={})=>L.records(D,{...L.defaults,...extra});

test('Estado inicial: PP, publicada, psi2, baja, lambda5, epsilon435',()=>{
  assert.deepEqual(L.defaults,{hubRule:'published',psi:2,demandRule:'inequality',scenario:'baja',topology:'PP',lambda:5,epsilon:435,q:.5,K:110});
  const rows=base(),p=rows.find(r=>r.topology==='PP').solution;
  assert.ok(Math.abs(p.fc-780)<L.TOL);assert.ok(Math.abs(p.fe-435)<L.TOL);
  assert.deepEqual(L.weighted(rows,5).ties,['PP']);assert.deepEqual(L.epsilon(rows,435).ties,['PP']);
});
for(const [psi,pub,corr] of [[1,9,9],[2,9,5],[3,9,4]])test(`Factibilidad publicada/corregida psi=${psi}`,()=>{
  for(const demandRule of ['inequality','equality']){
    assert.equal(base({psi,demandRule}).filter(r=>r.solution).length,pub);
    assert.equal(base({psi,demandRule,hubRule:'corrected'}).filter(r=>r.solution).length,corr);
  }
});
test('Pareto exacto: HP eficiente y excluida al corregir',()=>{
  assert.deepEqual(L.efficient(base()).sort(),['HH','HP','PP']);
  assert.deepEqual(L.efficient(base({hubRule:'corrected'})).sort(),['HH','PP']);
  assert.equal(base({hubRule:'corrected'}).find(r=>r.topology==='HP').solution,null);
});
for(const [lambda,ties] of [[0,['PP']],[5,['PP']],[7.99,['PP']],[8,['PP','HH']],[8.01,['HH']],[10,['HH']],[33,['HH']]])test(`Ponderación lambda=${lambda}`,()=>{
  assert.deepEqual(L.weighted(base(),lambda).ties.sort(),ties.sort());
});
for(const [eps,pub,corr] of [[435,'PP','PP'],[434,'HP','HH'],[430,'HP','HH'],[429,'HH','HH'],[410,'HH','HH'],[409,null,null]])test(`Restricción epsilon=${eps}`,()=>{
  for(const [hubRule,top] of [['published',pub],['corrected',corr]]){
    const r=L.epsilon(base({hubRule}),eps);assert.equal(r.status,top?'optimal':'infeasible');assert.deepEqual(r.ties,top?[top]:[]);
  }
});
test('Cambiar la exploración no modifica las recomendaciones',()=>{
  const s={...L.defaults,topology:'HP'};assert.deepEqual(L.weighted(L.records(D,s),s.lambda).ties,['PP']);assert.deepEqual(L.epsilon(L.records(D,s),s.epsilon).ties,['PP']);
});
test('HP nunca soportada: no existe intervalo compatible',()=>{assert.ok(165/5>35/20);for(let lam=0;lam<=50;lam+=.25)assert.ok(!L.weighted(base(),lam).ties.includes('HP'));});
test('Flujos por escenario y promedio sin alterar infraestructura',()=>{
  const p=base().find(r=>r.topology==='PP').solution,before=JSON.stringify(p);
  assert.ok(Math.abs(L.operation(p,'baja',D.instances.base).x['C1|D1']-40)<L.TOL);
  assert.ok(Math.abs(L.operation(p,'alta',D.instances.base).x['C1|D1']-60)<L.TOL);
  assert.ok(Math.abs(L.operation(p,'expected',D.instances.base).x['C1|D1']-50)<L.TOL);
  assert.equal(JSON.stringify(p),before);assert.ok(Math.abs(p.fc-780)<L.TOL);
});
test('Concepto (5) independiente de las preferencias del ejemplo',()=>{
  assert.deepEqual(L.hubRule(3,1),{published:true,corrected:false});assert.deepEqual(L.hubRule(3,3),{published:true,corrected:true});assert.equal(L.defaults.psi,2);
});
test('Déficit blando no es demanda sin servir',()=>{assert.deepEqual(L.softMinimum(20),{deficit:15,penalty:15,valid:false});assert.deepEqual(L.softMinimum(23),{deficit:12,penalty:12,valid:true});assert.equal(L.softMinimum(40).deficit,0);});
test('Estrés: no convertir EEV/VSS no finitos a cero',()=>{
  for(const hr of ['published','corrected']){
    const exact=D.stochastic.find(r=>r.instance==='sobreenvio'&&r.hub_rule===hr&&r.demand_rule==='equality');
    assert.equal(exact.EEV,null);assert.equal(exact.VSS,null);assert.ok(Math.abs(exact.RP-705)<L.TOL);assert.equal(L.format(exact.EEV),'No finito');
    const loose=D.stochastic.find(r=>r.instance==='sobreenvio'&&r.hub_rule===hr&&r.demand_rule==='inequality');assert.ok(Math.abs(loose.VSS-10)<L.TOL);
  }
});
test('Sensibilidad: fórmula separada de malla ejecutada',()=>{assert.equal(L.threshold(.5,60),6);assert.equal(L.threshold(.5,110),8);assert.ok(D.sensitivity.find(r=>r.q===.5&&r.K===60&&r.hub_rule==='published'));assert.ok(!D.sensitivity.find(r=>r.q===.37));});
test('Entrada no válida no se convierte en una recomendación',()=>{assert.equal(L.weighted(base(),-1).status,'invalid');assert.equal(L.weighted(base(),null).status,'invalid');assert.equal(L.epsilon(base(),NaN).status,'invalid');assert.equal(L.epsilon(base(),null).status,'invalid');});
test('Tolerancia de dominancia y objetivos fijos contados una vez',()=>{assert.equal(L.dominates({fc:1,fe:2},{fc:1+1e-8,fe:2}),false);assert.equal(L.dominates({fc:1,fe:2},{fc:2,fe:2}),true);});
test('Diez escenas en orden, scripts locales y fórmulas sin LaTeX crudo',()=>{
  const html=fs.readFileSync(path.join(root,'docs/index.html'),'utf8');
  assert.deepEqual([...html.matchAll(/<section class="scene[^\"]*" id="escena-(\d+)"/g)].map(m=>+m[1]),[1,2,3,4,5,6,7,8,9,10]);
  const assets=[...html.matchAll(/(?:src|href)="([^\"]+\.(?:js|css))"/g)].map(m=>m[1]);
  for(const asset of assets){assert.ok(!/^https?:/.test(asset));assert.ok(fs.existsSync(path.join(root,'docs',asset)));}
  assert.ok(!html.includes('\\sum'));assert.ok(!html.includes('\\frac'));assert.ok(html.includes('value="5"'));assert.ok(html.includes('value="435"'));
  assert.ok(!fs.readFileSync(path.join(root,'docs/app.js'),'utf8').match(/\bfetch\s*\(/));
});
test('Contadores de la web salen de resultados, no de números manuales',()=>{
  const full=JSON.parse(fs.readFileSync(path.join(root,'results/experimentos.json'),'utf8'));
  assert.equal(D.validation.optimal,full.runs.filter(r=>r.status==='optimal').length);
  assert.equal(D.validation.checks,full.runs.reduce((sum,r)=>sum+r.validation.length,0));assert.equal(D.validation.violations,0);
});
