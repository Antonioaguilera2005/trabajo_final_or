/* Lógica numérica pura. Misma dominancia y decisiones que la demo validada.
   Se carga con <script> sin red y se prueba con node:test. */
(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.NetworkLogic = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const TOL = 1e-5;
  const defaults = Object.freeze({hubRule:"published",psi:2,demandRule:"inequality",scenario:"baja",topology:"PP",lambda:5,epsilon:435,q:0.5,K:110});
  const format = (v, digits=2) => v == null ? "No finito" : new Intl.NumberFormat("es-ES", {maximumFractionDigits:digits}).format(Math.abs(v)<TOL?0:v);
  const records = (D,s) => D.runs.filter(r=>r.instance==="base"&&r.hub_rule===s.hubRule&&r.demand_rule===s.demandRule&&r.psi===s.psi);
  const dominates = (a,b) => a.fc<=b.fc+TOL&&a.fe<=b.fe+TOL&&(a.fc<b.fc-TOL||a.fe<b.fe-TOL);
  const efficient = rows => rows.filter(r=>r.solution&&!rows.some(t=>t.solution&&dominates(t.solution,r.solution))).map(r=>r.topology);
  function weighted(rows,lambda) {
    if(typeof lambda!=="number"||!Number.isFinite(lambda)||lambda<0) return {status:"invalid",ties:[],value:null};
    const feasible=rows.filter(r=>r.solution);
    if(!feasible.length)return {status:"infeasible",ties:[],value:null};
    const value=Math.min(...feasible.map(r=>r.solution.fc+lambda*r.solution.fe));
    return {status:"optimal",value,ties:feasible.filter(r=>Math.abs(r.solution.fc+lambda*r.solution.fe-value)<=TOL).map(r=>r.topology)};
  }
  function epsilon(rows,limit) {
    if(typeof limit!=="number"||!Number.isFinite(limit))return {status:"invalid",ties:[],solution:null};
    const eligible=rows.filter(r=>r.solution&&r.solution.fe<=limit+TOL).sort((a,b)=>a.solution.fc-b.solution.fc||a.solution.fe-b.solution.fe);
    if(!eligible.length)return {status:"infeasible",ties:[],solution:null};
    const first=eligible[0];
    return {status:"optimal",ties:eligible.filter(r=>Math.abs(r.solution.fc-first.solution.fc)<=TOL&&Math.abs(r.solution.fe-first.solution.fe)<=TOL).map(r=>r.topology),solution:first.solution};
  }
  function operation(solution,scenario,instance) {
    if(scenario!=="expected")return solution.scenarios[scenario];
    const result={};
    for(const [s,op] of Object.entries(solution.scenarios)){
      const p=instance.scenarios[s].probability;
      for(const [k,v] of Object.entries(op)){
        if(typeof v==="number")result[k]=(result[k]||0)+p*v;
        else if(v&&typeof v==="object"){
          result[k]||={};
          for(const [node,value] of Object.entries(v))result[k][node]=value==null?null:(result[k][node]||0)+p*value;
        }
      }
    }
    return result;
  }
  function hubRule(psi,links,opened=1){return {published:psi*links>=opened,corrected:links>=psi*opened};}
  function softMinimum(volume,minimum=35,rho=1,budget=12){const deficit=Math.max(0,minimum-volume);return {deficit,penalty:rho*deficit,valid:rho*deficit<=budget+TOL};}
  const threshold=(q,K)=>(K+70+40*q)/(0.5*(70+40*q)-20);
  return {TOL,defaults,format,records,dominates,efficient,weighted,epsilon,operation,hubRule,softMinimum,threshold};
});
