"""MILP de puertos secos, experimentos reproducibles y exportación de la demo.

Ejecutar: python simulacion.py --all
Único módulo Python de producción; adjuntar también data/base.json y requirements.txt.
Los benchmarks viven exclusivamente en tests/, nunca se usan para resolver.
"""
from __future__ import annotations

import argparse
import copy
import csv
import itertools
import json
import math
import platform
import sys
import time
import zipfile
from datetime import datetime, timezone
from importlib.metadata import version
from pathlib import Path

import pyomo.environ as pyo
from pyomo.opt import TerminationCondition

ROOT = Path(__file__).resolve().parent
TOL = 1e-5             # validación y comparación de objetivos, absoluta
LEX_TOL = 1e-7         # relajación absoluta del óptimo primario
SOLVER_TOL = 1e-8


def load_instance(path=None):
    data = json.loads(Path(path or ROOT / "data/base.json").read_text(encoding="utf-8"))
    validate_data(data)
    return data


def validate_data(a):
    """Rechaza identificadores ambiguos, parámetros incompletos y arcos ilegales."""
    def number(x, label, positive=False):
        if isinstance(x, bool) or not isinstance(x, (int, float)) or not math.isfinite(x) or x < 0 or (positive and x == 0):
            raise ValueError(f"Parámetro no válido: {label}={x}")
    C, D, H, P = a["cities"], a["feeders"], a["hubs"], a["port"]
    ids = list(C) + list(D) + list(H) + [P]
    if not C or len(ids) != len(set(ids)) or any(not isinstance(i, str) or not i or "|" in i for i in ids):
        raise ValueError("Los conjuntos de nodos deben ser disjuntos y los identificadores únicos")
    if isinstance(a["psi"], bool) or not isinstance(a["psi"], int) or a["psi"] < 1:
        raise ValueError("psi debe ser entero positivo")
    for k in ("rho", "rhohat", "gamma"):
        number(a[k], k, k != "gamma")
    for typ, keys in (("feeders", ("capacity", "minimum", "opening", "handling", "fixed_emissions")),
                      ("hubs", ("capacity", "minimum", "opening", "link", "handling", "transport", "emissions", "fixed_emissions"))):
        for node, pars in a[typ].items():
            for k in keys:
                number(pars[k], f"{node}.{k}")
    for typ in ("road", "rail"):
        seen = set()
        for arc in a[typ]:
            f, t = arc["from"], arc["to"]
            if (f, t) in seen or f not in (C if typ == "road" else D) or t not in (set(D) | set(H) | {P} if typ == "road" else set(H) | {P}):
                raise ValueError(f"Arco ilegal o duplicado {typ}: {f}, {t}")
            seen.add((f, t))
            for k in (("cost", "emissions") if typ == "road" else ("cost", "emissions", "link")):
                number(arc[k], f"{typ}.{k}")
    if any(not any(r["from"] == c for r in a["road"]) for c in C):
        raise ValueError("Cada ciudad necesita al menos un arco permitido")
    if not a["scenarios"]:
        raise ValueError("Faltan escenarios")
    for s, d in a["scenarios"].items():
        number(d["probability"], f"p_{s}")
        if set(d["demand"]) != set(C):
            raise ValueError("Demanda debe incluir exactamente las ciudades")
        for c, v in d["demand"].items():
            number(v, f"demanda_{c}_{s}")
    if not math.isclose(sum(s["probability"] for s in a["scenarios"].values()), 1, abs_tol=1e-10):
        raise ValueError("Las probabilidades deben sumar uno")


def arc_key(f, t):
    return f + "|" + t


def infrastructures(a):
    """Enumeración independiente de las reglas; incluye diseños infactibles."""
    ds = list(a["feeders"])
    choices = [[None] + [r["to"] for r in a["rail"] if r["from"] == d] for d in ds]
    for row in itertools.product(*choices):
        y = {d: int(t is not None) for d, t in zip(ds, row)}
        l = {arc_key(r["from"], r["to"]): int(row[ds.index(r["from"])] == r["to"]) for r in a["rail"]}
        yh = {h: int(h in row) for h in a["hubs"]}
        if ds == ["D1", "D2"] and set(a["hubs"]) == {"H1"} and a["port"] == "P":
            label = "".join("0" if t is None else "H" if t == "H1" else "P" for t in row)
        else:
            label = ";".join(f"{d}:{t or '0'}" for d, t in zip(ds, row))
        yield label, {"Y": y, "Yhat": yh, "L": l}


def build_model(a, hub_rule="published", demand_rule="inequality", fixed=None, openings=None):
    validate_data(a)
    if hub_rule not in ("published", "corrected") or demand_rule not in ("inequality", "equality"):
        raise ValueError("Regla desconocida")
    m = pyo.ConcreteModel()
    m.C = pyo.Set(initialize=a["cities"])
    m.D = pyo.Set(initialize=list(a["feeders"]))
    m.H = pyo.Set(initialize=list(a["hubs"]))
    m.S = pyo.Set(initialize=list(a["scenarios"]))
    R = {(r["from"], r["to"]): r for r in a["road"]}
    T = {(r["from"], r["to"]): r for r in a["rail"]}
    m.R = pyo.Set(initialize=list(R), dimen=2)
    m.T = pyo.Set(initialize=list(T), dimen=2)
    m.Y = pyo.Var(m.D, domain=pyo.Binary)
    m.Yhat = pyo.Var(m.H, domain=pyo.Binary)
    m.L = pyo.Var(m.T, domain=pyo.Binary)
    m.x = pyo.Var(m.R, m.S, domain=pyo.NonNegativeReals)
    m.z = pyo.Var(m.T, m.S, domain=pyo.NonNegativeReals)
    m.w = pyo.Var(m.H, m.S, domain=pyo.NonNegativeReals)
    m.u = pyo.Var(m.D, m.S, domain=pyo.NonNegativeReals)
    m.v = pyo.Var(m.H, m.S, domain=pyo.NonNegativeReals)
    D, H = a["feeders"], a["hubs"]
    m.F1 = pyo.Expression(expr=sum(D[d]["opening"] * m.Y[d] for d in m.D)
        + sum(T[d,t]["link"] * m.L[d,t] for d,t in m.T)
        + sum((H[h]["opening"] + H[h]["link"]) * m.Yhat[h] for h in m.H))
    m.E1 = pyo.Expression(expr=sum(D[d]["fixed_emissions"] * m.Y[d] for d in m.D)
        + sum(H[h]["fixed_emissions"] * m.Yhat[h] for h in m.H))
    m.F2 = pyo.Expression(m.S, rule=lambda m,s: sum(R[c,t]["cost"] * m.x[c,t,s] for c,t in m.R)
        + sum((D[d]["handling"]+T[d,t]["cost"]) * m.z[d,t,s] for d,t in m.T)
        + sum((H[h]["handling"]+H[h]["transport"]) * m.w[h,s] for h in m.H)
        + a["rho"] * sum(m.u[d,s] for d in m.D) + a["rhohat"] * sum(m.v[h,s] for h in m.H))
    m.E2 = pyo.Expression(m.S, rule=lambda m,s: sum(R[c,t]["emissions"] * m.x[c,t,s] for c,t in m.R)
        + sum(T[d,t]["emissions"] * m.z[d,t,s] for d,t in m.T)
        + sum(H[h]["emissions"] * m.w[h,s] for h in m.H))
    m.fc = pyo.Expression(expr=m.F1 + sum(a["scenarios"][s]["probability"] * m.F2[s] for s in m.S))
    m.fe = pyo.Expression(expr=m.E1 + sum(a["scenarios"][s]["probability"] * m.E2[s] for s in m.S))
    m.cons = pyo.ConstraintList()
    def add(expr):
        m.cons.add(pyo.Constraint.Feasible if expr is True else pyo.Constraint.Infeasible if expr is False else expr)
    for d,t in m.T:
        add(m.L[d,t] <= m.Y[d])  # (2)
        if t in H:
            add(m.L[d,t] <= m.Yhat[t])  # (4)
    for d in m.D:
        add(sum(m.L[f,t] for f,t in m.T if f == d) == m.Y[d])  # (3)
    for h in m.H:
        incoming = sum(m.L[d,t] for d,t in m.T if t == h)
        add(a["psi"] * incoming >= m.Yhat[h] if hub_rule == "published" else incoming >= a["psi"] * m.Yhat[h])
    for s in m.S:
        for c in m.C:
            sent = sum(m.x[f,t,s] for f,t in m.R if f == c)
            demand = a["scenarios"][s]["demand"][c]
            add(sent >= demand if demand_rule == "inequality" else sent == demand)  # (10)
        for d in m.D:
            flow = sum(m.x[c,t,s] for c,t in m.R if t == d)
            add(flow <= D[d]["capacity"] * m.Y[d])  # (11)
            add(D[d]["minimum"] * m.Y[d] <= m.u[d,s] + flow)  # (12)
            add(flow == sum(m.z[f,t,s] for f,t in m.T if f == d))  # (13)
        for d,t in m.T:
            add(m.z[d,t,s] <= D[d]["capacity"] * m.L[d,t])  # (14)
        for h in m.H:
            add(sum(m.x[c,t,s] for c,t in m.R if t == h) + sum(m.z[d,t,s] for d,t in m.T if t == h) == m.w[h,s])  # (15)
            add(m.w[h,s] <= H[h]["capacity"] * m.Yhat[h])  # (16)
            add(H[h]["minimum"] * m.Yhat[h] <= m.v[h,s] + m.w[h,s])  # (17)
        add(a["rho"] * sum(m.u[d,s] for d in m.D) + a["rhohat"] * sum(m.v[h,s] for h in m.H) <= a["gamma"] * m.F1)  # (18)
    if fixed:
        for name in ("Y", "Yhat", "L"):
            for k, v in fixed[name].items():
                getattr(m, name)[tuple(k.split("|")) if name == "L" else k].fix(v)
    if openings:
        for name in ("Y", "Yhat"):
            for k, v in openings.get(name, {}).items():
                getattr(m, name)[k].fix(v)
    return m


def audit(a, sol, hub_rule, demand_rule, epsilon=None, tol=TOL):
    """Comprobador numérico independiente: no recibe ningún objeto Pyomo."""
    rows = []
    def check(family, key, lhs, rhs, sense="<=", scenario="first_stage"):
        violation = (abs(lhs-rhs) if sense == "=" else max(0, lhs-rhs) if sense == "<=" else max(0, rhs-lhs)) if math.isfinite(lhs) and math.isfinite(rhs) else math.inf
        rows.append(dict(family=family, key=key, scenario=scenario, lhs=lhs, rhs=rhs,
                         sense=sense, violation=violation, valid=violation <= tol))
    Y, Yh, L = (sol[k] for k in ("Y", "Yhat", "L"))
    D, H = a["feeders"], a["hubs"]
    for name in ("Y", "Yhat", "L"):
        for k, v in sol[name].items():
            check("6-8", f"{name}:{k}", min(abs(v), abs(v-1)), 0, "=")
    F1 = sum(D[d]["opening"]*Y[d] for d in D) + sum(r["link"]*L[arc_key(r["from"],r["to"])] for r in a["rail"]) + sum((H[h]["opening"]+H[h]["link"])*Yh[h] for h in H)
    E1 = sum(D[d]["fixed_emissions"]*Y[d] for d in D) + sum(H[h]["fixed_emissions"]*Yh[h] for h in H)
    for r in a["rail"]:
        d,t = r["from"],r["to"]
        check("2", arc_key(d,t), L[arc_key(d,t)], Y[d])
        if t in H:
            check("4", arc_key(d,t), L[arc_key(d,t)], Yh[t])
    for d in D:
        check("3",d,sum(L[arc_key(r["from"],r["to"])] for r in a["rail"] if r["from"]==d),Y[d],"=")
    for h in H:
        n = sum(L[arc_key(r["from"],r["to"])] for r in a["rail"] if r["to"]==h)
        check("5",h,a["psi"]*n if hub_rule=="published" else n,Yh[h] if hub_rule=="published" else a["psi"]*Yh[h],">=")
    cost, emissions = F1, E1
    for s, pars in a["scenarios"].items():
        op = sol["scenarios"][s]
        x,z,w,u,v = (op[k] for k in ("x","z","w","u","v"))
        for name in ("x","z","w","u","v"):
            for k, val in op[name].items():
                check("19-23",f"{name}:{k}",val,0,">=",s)
        for c in a["cities"]:
            sent=sum(x[arc_key(r["from"],r["to"])] for r in a["road"] if r["from"]==c)
            check("10",c,sent,pars["demand"][c],"=" if demand_rule=="equality" else ">=",s)
        for d in D:
            inflow=sum(x[arc_key(r["from"],r["to"])] for r in a["road"] if r["to"]==d)
            outflow=sum(z[arc_key(r["from"],r["to"])] for r in a["rail"] if r["from"]==d)
            check("11",d,inflow,D[d]["capacity"]*Y[d],"<=",s)
            check("12",d,D[d]["minimum"]*Y[d],u[d]+inflow,"<=",s)
            check("13",d,inflow,outflow,"=",s)
        for r in a["rail"]:
            k=arc_key(r["from"],r["to"])
            check("14",k,z[k],D[r["from"]]["capacity"]*L[k],"<=",s)
        for h in H:
            inflow=sum(x[arc_key(r["from"],r["to"])] for r in a["road"] if r["to"]==h)+sum(z[arc_key(r["from"],r["to"])] for r in a["rail"] if r["to"]==h)
            check("15",h,inflow,w[h],"=",s)
            check("16",h,w[h],H[h]["capacity"]*Yh[h],"<=",s)
            check("17",h,H[h]["minimum"]*Yh[h],v[h]+w[h],"<=",s)
        penalty=a["rho"]*sum(u.values())+a["rhohat"]*sum(v.values())
        check("18","penalty",penalty,a["gamma"]*F1,"<=",s)
        f2=sum(r["cost"]*x[arc_key(r["from"],r["to"])] for r in a["road"])+sum((D[r["from"]]["handling"]+r["cost"])*z[arc_key(r["from"],r["to"])] for r in a["rail"])+sum((H[h]["handling"]+H[h]["transport"])*w[h] for h in H)+penalty
        e2=sum(r["emissions"]*x[arc_key(r["from"],r["to"])] for r in a["road"])+sum(r["emissions"]*z[arc_key(r["from"],r["to"])] for r in a["rail"])+sum(H[h]["emissions"]*w[h] for h in H)
        check("25-31", "F2",op["cost"],f2,"=",s)
        check("25-31", "E2",op["emissions"],e2,"=",s)
        cost += pars["probability"]*f2
        emissions += pars["probability"]*e2
    for k, v in (("fixed_cost",F1),("fixed_emissions",E1),("fc",cost),("fe",emissions)):
        check("25-31",k,sol[k],v,"=")
    for k,v in (("expected_operating_cost",cost-F1),("expected_operating_emissions",emissions-E1),
                ("expected_penalty",sum(p["probability"]*(a["rho"]*sum(sol["scenarios"][s]["u"].values())+a["rhohat"]*sum(sol["scenarios"][s]["v"].values())) for s,p in a["scenarios"].items()))):
        check("25-31",k,sol[k],v,"=")
    if epsilon is not None:
        check("epsilon","fe",emissions,epsilon)
    return rows


def solve(a, hub_rule="published", demand_rule="inequality", objective="min_cost", fixed=None,
          weight=0, epsilon=None, openings=None):
    if objective not in ("min_cost","min_emissions","weighted","epsilon"):
        raise ValueError("Objetivo desconocido")
    if not math.isfinite(weight) or weight < 0:
        raise ValueError("lambda debe ser finito y no negativo")
    if objective == "epsilon" and (epsilon is None or not math.isfinite(epsilon)):
        raise ValueError("Falta epsilon finito")
    start=time.perf_counter()
    m=build_model(a,hub_rule,demand_rule,fixed,openings)
    primary=m.fe if objective=="min_emissions" else m.fc+weight*m.fe if objective=="weighted" else m.fc
    m.obj=pyo.Objective(expr=primary)
    if objective=="epsilon":
        m.epsilon=pyo.Constraint(expr=m.fe<=epsilon)
    solver=pyo.SolverFactory("appsi_highs")
    solver.highs_options.update({"mip_rel_gap":0.0,"primal_feasibility_tolerance":SOLVER_TOL,
        "dual_feasibility_tolerance":SOLVER_TOL,"mip_feasibility_tolerance":SOLVER_TOL,"threads":1})
    phases=[]
    def run():
        result=solver.solve(m,load_solutions=False)
        term=result.solver.termination_condition
        phases.append({"termination":str(term),"lower_bound":float(result.problem.lower_bound) if result.problem.lower_bound is not None and math.isfinite(result.problem.lower_bound) else None,
                       "upper_bound":float(result.problem.upper_bound) if result.problem.upper_bound is not None and math.isfinite(result.problem.upper_bound) else None})
        if term==TerminationCondition.optimal:
            solver.load_vars()
        return term
    term=run()
    meta=dict(hub_rule=hub_rule,demand_rule=demand_rule,psi=a["psi"],objective=objective,weight=weight,epsilon=epsilon,
        status="optimal" if term==TerminationCondition.optimal else "infeasible" if term==TerminationCondition.infeasible else str(term),
        phases=phases,solution=None,validation=[],gap=None)
    if term!=TerminationCondition.optimal:
        meta["seconds"]=time.perf_counter()-start
        return meta
    best=float(pyo.value(primary))
    if objective!="weighted":
        m.lex=pyo.Constraint(expr=primary<=best+LEX_TOL)
        m.obj.set_value(m.fc if objective=="min_emissions" else m.fe)
        term=run()
        if term!=TerminationCondition.optimal:
            meta.update(status=f"lexicographic_{term}",seconds=time.perf_counter()-start)
            return meta
    val=lambda expr: float(pyo.value(expr))
    sol={"Y":{d:val(m.Y[d]) for d in m.D},"Yhat":{h:val(m.Yhat[h]) for h in m.H},
        "L":{arc_key(d,t):val(m.L[d,t]) for d,t in m.T},"fixed_cost":val(m.F1),"fixed_emissions":val(m.E1),
        "fc":val(m.fc),"fe":val(m.fe),"scenarios":{}}
    for s in m.S:
        op={"x":{arc_key(c,t):val(m.x[c,t,s]) for c,t in m.R},"z":{arc_key(d,t):val(m.z[d,t,s]) for d,t in m.T},
            "w":{h:val(m.w[h,s]) for h in m.H},"u":{d:val(m.u[d,s]) for d in m.D},"v":{h:val(m.v[h,s]) for h in m.H},
            "cost":val(m.F2[s]),"emissions":val(m.E2[s])}
        op["sent"]={c:sum(v for k,v in op["x"].items() if k.split("|")[0]==c) for c in m.C}
        op["excess"]={c:op["sent"][c]-a["scenarios"][s]["demand"][c] for c in m.C}
        op["utilization"]={d:sum(v for k,v in op["x"].items() if k.split("|")[1]==d)/a["feeders"][d]["capacity"] if a["feeders"][d]["capacity"] else None for d in m.D}
        op["utilization"].update({h:op["w"][h]/a["hubs"][h]["capacity"] if a["hubs"][h]["capacity"] else None for h in m.H})
        op["penalty"]=a["rho"]*sum(op["u"].values())+a["rhohat"]*sum(op["v"].values())
        op["penalty_limit"]=a["gamma"]*sol["fixed_cost"]
        sol["scenarios"][s]=op
    sol["expected_operating_cost"]=sum(p["probability"]*sol["scenarios"][s]["cost"] for s,p in a["scenarios"].items())
    sol["expected_operating_emissions"]=sum(p["probability"]*sol["scenarios"][s]["emissions"] for s,p in a["scenarios"].items())
    sol["expected_penalty"]=sum(p["probability"]*sol["scenarios"][s]["penalty"] for s,p in a["scenarios"].items())
    lb,ub=phases[0]["lower_bound"],phases[0]["upper_bound"]
    gap=abs(ub-lb)/max(1,abs(ub)) if lb is not None and ub is not None else None
    meta.update(solution=sol,primary_optimum=best,seconds=time.perf_counter()-start,gap=gap)
    meta["validation"]=audit(a,sol,hub_rule,demand_rule,epsilon if objective=="epsilon" else None)
    if not all(r["valid"] for r in meta["validation"]):
        raise AssertionError(f"Solución rechazada por validador independiente: {[r for r in meta['validation'] if not r['valid']]}")
    meta["topology"]=next((label for label,infra in infrastructures(a) if all(abs(infra[k][i]-sol[k][i])<TOL for k in ("Y","Yhat","L") for i in infra[k])),"custom")
    return meta


def dominates(a,b,tol=TOL):
    return a["fc"]<=b["fc"]+tol and a["fe"]<=b["fe"]+tol and (a["fc"]<b["fc"]-tol or a["fe"]<b["fe"]-tol)


def pareto(records):
    feasible=[r for r in records if r["status"]=="optimal"]
    return [r["topology"] for r in feasible if not any(dominates(t["solution"],r["solution"]) for t in feasible)]


def enumerate_network(a,hub_rule="published",demand_rule="inequality",both=True):
    rows=[]
    for label,infra in infrastructures(a):
        cost=solve(a,hub_rule,demand_rule,fixed=infra)
        cost["topology"]=label
        rows.append(cost)
        if both:
            emissions=solve(a,hub_rule,demand_rule,objective="min_emissions",fixed=infra)
            emissions["topology"]=label
            rows.append(emissions)
    return rows


def mean_instance(a):
    b=copy.deepcopy(a)
    b["scenarios"]={"media":{"probability":1,"demand":{c:sum(s["probability"]*s["demand"][c] for s in a["scenarios"].values()) for c in a["cities"]}}}
    return b


def stochastic(a,hr,dr,register):
    rp=register(solve(a,hr,dr),"RP")
    ev_a=mean_instance(a)
    ev=register(solve(ev_a,hr,dr),"EV",ev_a)
    ev_enum=enumerate_network(ev_a,hr,dr,both=False)
    for r in ev_enum:
        register(r,"EV_enumeration",ev_a)
    ties=[r["topology"] for r in ev_enum if r["status"]=="optimal" and abs(r["solution"]["fc"]-ev["solution"]["fc"])<TOL]
    infra={k:ev["solution"][k] for k in ("Y","Yhat","L")}
    eev=register(solve(a,hr,dr,fixed=infra),"EEV")
    ws=0
    ws_rows={}
    for s,pars in a["scenarios"].items():
        single=copy.deepcopy(a)
        single["scenarios"]={s:{**pars,"probability":1}}
        r=register(solve(single,hr,dr),f"WS_{s}",single)
        ws+=pars["probability"]*r["solution"]["fc"]
        ws_rows[s]={"fc":r["solution"]["fc"],"topology":r["topology"]}
    rpv=rp["solution"]["fc"]
    eevv=eev["solution"]["fc"] if eev["solution"] else None
    if ws>rpv+TOL or (eevv is not None and rpv>eevv+TOL):
        raise AssertionError("WS <= RP <= EEV incumplido")
    return dict(instance=a["name"],hub_rule=hr,demand_rule=dr,RP=rpv,EV=ev["solution"]["fc"],EEV=eevv,WS=ws,
        VSS=eevv-rpv if eevv is not None else None,EVPI=rpv-ws,RP_topology=rp["topology"],EV_topology=ev["topology"],
        EEV_status=eev["status"],EV_ties=ties,WS_decisions=ws_rows,ev_selection="coste y después emisiones (lexicográfico)")


def threshold(q,K):
    M=70+40*q
    return (K+M)/(0.5*M-20)


def run_experiments(base):
    start=time.perf_counter()
    bundle={"metadata":{"python":platform.python_version(),"versions":{p:version(p) for p in ("pyomo","highspy","matplotlib","pytest")},
        "solver":"Pyomo appsi_highs / HiGHS","utc":datetime.now(timezone.utc).isoformat(),"tolerance":TOL,"lex_tolerance":LEX_TOL,
        "solver_tolerance":SOLVER_TOL,"mip_rel_gap":0,"zero_probability":"Se mantienen TODOS los escenarios y su factibilidad, incluso p=0; los flujos sin peso pueden no ser únicos."},
        "instances":{"base":base},"runs":[],"pareto":[],"weighted":[],"epsilon":[],"stochastic":[],"sensitivity":[],"connections":[]}
    serial=itertools.count(1)
    def reg(r,experiment,a):
        r.update(id=f"run_{next(serial):05}",experiment=experiment,instance=a["name"],scenario_data=a["scenarios"])
        bundle["runs"].append(r)
        return r
    # A y B: todas las combinaciones visibles en la web, extremos libres y diseños fijados.
    for psi,hr,dr in itertools.product((1,2,3),("published","corrected"),("inequality","equality")):
        a=copy.deepcopy(base);a["psi"]=psi
        rows=enumerate_network(a,hr,dr)
        for r in rows:
            reg(r,"base_enumeration",a)
        cost_rows=[r for r in rows if r["objective"]=="min_cost"]
        front=pareto(cost_rows)
        bundle["pareto"].append(dict(hub_rule=hr,demand_rule=dr,psi=psi,topologies=front))
        for obj in ("min_cost","min_emissions"):
            reg(solve(a,hr,dr,objective=obj),"free_extreme",a)
        if psi!=2:
            continue
        for lam in (0,1,4,7.99,8,8.01,10,20,33):
            r=reg(solve(a,hr,dr,objective="weighted",weight=lam),"weighted",a)
            vals={t["topology"]:t["solution"]["fc"]+lam*t["solution"]["fe"] for t in cost_rows if t["solution"]}
            best=min(vals.values())
            ties=[k for k,v in vals.items() if abs(v-best)<TOL]
            if abs(r["primary_optimum"]-best)>TOL:
                raise AssertionError("Suma ponderada no coincide con enumeración")
            bundle["weighted"].append(dict(hub_rule=hr,demand_rule=dr,weight=lam,topology=r["topology"],ties=ties,J=best,run_id=r["id"]))
        for eps in (720,435,434,430,429,410,409):
            r=reg(solve(a,hr,dr,objective="epsilon",epsilon=eps),"epsilon",a)
            bundle["epsilon"].append(dict(hub_rule=hr,demand_rule=dr,epsilon=eps,status=r["status"],topology=r.get("topology"),
                fc=r["solution"]["fc"] if r["solution"] else None,fe=r["solution"]["fe"] if r["solution"] else None,run_id=r["id"]))
    # D y E: RP, EV, EEV y WS con la misma función de costes; también enumeración completa.
    positive=copy.deepcopy(base);positive.update(name="vss_positiva",gamma=0.3)
    positive["scenarios"]["baja"]["demand"]={"C1":20,"C2":11}
    stress=copy.deepcopy(positive);stress.update(name="sobreenvio",gamma=0.1)
    for a in (base,positive,stress):
        bundle["instances"][a["name"]]=a
        for hr,dr in itertools.product(("published","corrected"),("inequality","equality")):
            if a["name"]!="base":
                for r in enumerate_network(a,hr,dr):
                    reg(r,"variant_enumeration",a)
            register=lambda r,e,other=None:reg(r,e,other or a)
            bundle["stochastic"].append(stochastic(a,hr,dr,register))
    # F: apertura fijada, decisión ferroviaria libre; y demanda media, mismos costes.
    bundle["connection_fixed"]=[]
    for a in (base,mean_instance(base)):
        tag="connections_mean" if "media" in a["scenarios"] else "connections_stochastic"
        for hr in ("published","corrected"):
            for obj in ("min_cost","min_emissions"):
                r=reg(solve(a,hr,objective=obj,openings={"Y":{"D1":1,"D2":1},"Yhat":{"H1":1}}),tag,a)
                bundle["connections"].append(dict(case=tag,hub_rule=hr,objective=obj,topology=r["topology"],fc=r["solution"]["fc"],fe=r["solution"]["fe"]))
            for label,infra in infrastructures(a):
                if label in ("PH","HP","HH"):
                    r=reg(solve(a,hr,fixed=infra),tag+"_fixed",a)
                    bundle["connection_fixed"].append(dict(case=tag+"_fixed",hub_rule=hr,topology=label,status=r["status"],
                        fc=r["solution"]["fc"] if r["solution"] else None,fe=r["solution"]["fe"] if r["solution"] else None))
    # C: malla real, reenumera y contrasta dos extremos por diseño; p=0 conserva restricciones.
    for q,K,hr in itertools.product((0,0.25,0.5,0.75,1),(60,80,110,160),("published","corrected")):
        a=copy.deepcopy(base);a["name"]=f"sens_q{q}_K{K}"
        a["hubs"]["H1"]["opening"]=K
        a["scenarios"]["alta"]["probability"]=q;a["scenarios"]["baja"]["probability"]=1-q
        bundle["instances"][a["name"]]=a
        rows=enumerate_network(a,hr)
        for r in rows:
            reg(r,"sensitivity_enumeration",a)
        costs=[r for r in rows if r["objective"]=="min_cost"]
        simultaneous=all(c["status"]==e["status"] and (c["solution"] is None or (abs(c["solution"]["fc"]-e["solution"]["fc"])<TOL and abs(c["solution"]["fe"]-e["solution"]["fe"])<TOL)) for c,e in zip(rows[::2],rows[1::2]))
        optimum=[]
        lam_star=threshold(q,K)
        for lam in sorted(set((0,8,lam_star,20))):
            r=reg(solve(a,hr,objective="weighted",weight=lam),"sensitivity_free",a)
            values={c["topology"]:c["solution"]["fc"]+lam*c["solution"]["fe"] for c in costs if c["solution"]}
            v=min(values.values())
            if abs(v-r["primary_optimum"])>TOL:
                raise AssertionError("Sensibilidad libre difiere de enumeración")
            optimum.append(dict(weight=lam,topology=r["topology"],ties=[k for k,j in values.items() if abs(j-v)<TOL],fc=r["solution"]["fc"],fe=r["solution"]["fe"]))
        bundle["sensitivity"].append(dict(q=q,K=K,hub_rule=hr,lambda_star=lam_star,simultaneous=simultaneous,
            feasible=[r["topology"] for r in costs if r["solution"]],pareto=pareto(costs),global_checks=optimum,
            front_scope="exacto: red base con óptimos simultáneos verificados" if simultaneous else "muestra, sin certificado de frente completo"))
    bundle["metadata"].update(experiment_seconds=time.perf_counter()-start,solve_calls=len(bundle["runs"]),
        solver_seconds=sum(r["seconds"] for r in bundle["runs"]),phases=sum(len(r["phases"]) for r in bundle["runs"]))
    return bundle


def write_csv(path,rows):
    if not rows:
        path.write_text("",encoding="utf-8");return
    keys=list(dict.fromkeys(k for r in rows for k in r))
    with path.open("w",encoding="utf-8-sig",newline="") as f:
        writer=csv.DictWriter(f,fieldnames=keys);writer.writeheader()
        for row in rows:
            writer.writerow({k:json.dumps(v,ensure_ascii=False,allow_nan=False) if isinstance(v,(dict,list)) else v for k,v in row.items()})


def export(bundle,out,html_data):
    out.mkdir(parents=True,exist_ok=True)
    configs,flows,checks,scenarios=[],[],[],[]
    for r in bundle["runs"]:
        ctx={k:r.get(k) for k in ("id","instance","experiment","hub_rule","demand_rule","psi","topology","objective")}
        sol=r["solution"]
        configs.append({**ctx,"status":r["status"],"seconds":r["seconds"],"gap":r["gap"],"fc":sol["fc"] if sol else None,"fe":sol["fe"] if sol else None,
            **({k:sol[k] for k in ("fixed_cost","fixed_emissions","expected_operating_cost","expected_operating_emissions","expected_penalty","Y","Yhat","L")} if sol else {})})
        for row in r["validation"]:
            checks.append({**ctx,**row})
        if sol:
            for s,op in sol["scenarios"].items():
                scenarios.append({**ctx,"scenario":s,**{k:v for k,v in op.items() if k not in ("x","z","w")}})
                for name in ("x","z","w"):
                    for k,v in op[name].items():
                        f,t=k.split("|") if "|" in k else (k,bundle["instances"][r["instance"]]["port"])
                        flows.append({**ctx,"scenario":s,"variable":name,"from":f,"to":t,"flow":v})
    for name,rows in (("configuraciones",configs),("flujos",flows),("restricciones",checks),("escenarios",scenarios),
        ("pareto",bundle["pareto"]),("epsilon",bundle["epsilon"]),("ponderaciones",bundle["weighted"]),
        ("sensibilidad",bundle["sensitivity"]),("estocastico",bundle["stochastic"]),("conexiones",bundle["connections"])):
        write_csv(out/f"{name}.csv",rows)
    payload=json.dumps(bundle,ensure_ascii=False,allow_nan=False,separators=(",",":"))
    (out/"experimentos.json").write_text(payload,encoding="utf-8")
    export_html(bundle,out,html_data)


def export_html(bundle,out,html_data):
    """Exporta datos y contadores reales sin modificar resultados ni el MILP."""
    # La web necesita detalles de la base y estrés, no miles de auditorías de sensibilidad.
    web={k:v for k,v in bundle.items() if k!="runs"}
    web["runs"]=[{k:v for k,v in r.items() if k!="phases"} for r in bundle["runs"] if r["experiment"] in ("base_enumeration","variant_enumeration") and r["objective"]=="min_cost"]
    tests_path=out/"pytest_results.json"
    web["validation"]={"optimal":sum(r["status"]=="optimal" for r in bundle["runs"]),
        "infeasible":sum(r["status"]=="infeasible" for r in bundle["runs"]),
        "checks":sum(len(r["validation"]) for r in bundle["runs"]),
        "violations":sum(not c["valid"] for r in bundle["runs"] for c in r["validation"]),
        "pytest":json.loads(tests_path.read_text(encoding="utf-8")) if tests_path.exists() else None}
    html_data.parent.mkdir(parents=True,exist_ok=True)
    html_data.write_text("// Generado por simulacion.py. No editar.\nwindow.NETWORK_DATA = "+json.dumps(web,ensure_ascii=False,allow_nan=False,separators=(",",":"))+";\n",encoding="utf-8")


def figures(bundle,out):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.patches import FancyArrowPatch
    plt.rcParams.update({"font.size":10,"axes.spines.top":False,"axes.spines.right":False,"savefig.bbox":"tight"})
    dest=out/"figures";dest.mkdir(exist_ok=True)
    def save(fig,name):
        for ext in ("png","pdf"):
            fig.savefig(dest/f"{name}.{ext}",dpi=300)
        plt.close(fig)
    fig,axes=plt.subplots(1,2,figsize=(10,4),layout="constrained")
    for ax,hr,title in zip(axes,("published","corrected"),("(5) publicada","(5') corregida")):
        rows=[r for r in bundle["runs"] if r["experiment"]=="base_enumeration" and r["psi"]==2 and r["hub_rule"]==hr and r["demand_rule"]=="inequality" and r["objective"]=="min_cost" and r["solution"]]
        front=pareto(rows)
        for r in rows:
            p=r["solution"];eff=r["topology"] in front
            ax.scatter(p["fc"],p["fe"],c="black" if eff else "0.65",marker="D" if eff else "o",s=42,zorder=3)
            offset=(-18,9) if r["topology"]=="PH" else (6,-4) if r["topology"]=="HP" else (4,6)
            ax.annotate(r["topology"],(p["fc"],p["fe"]),xytext=offset,textcoords="offset points")
        ax.set(xlabel="Coste esperado (u. m. abstractas)",ylabel="Emisiones esperadas (u. CO₂)",title=title)
        ax.grid(alpha=.2)
        ax.set_xlim(760,1045);ax.set_ylim(390,750)
    fig.suptitle("Diamante: eficiente; círculo: dominada. No hay interpolación factible.")
    save(fig,"pareto")
    fig,axes=plt.subplots(1,2,figsize=(10,4),layout="constrained")
    positions={"C1":(0,1),"C2":(0,-1),"D1":(1.7,1),"D2":(1.7,-1),"H1":(3.4,0),"P":(5.2,0)}
    for ax,top in zip(axes,("PP","HH")):
        r=next(r for r in bundle["runs"] if r["experiment"]=="base_enumeration" and r["topology"]==top and r["objective"]=="min_cost" and r["psi"]==2 and r["hub_rule"]=="published" and r["demand_rule"]=="inequality")
        s=r["solution"];op=s["scenarios"]["baja"]
        arcs=[(k,v) for name in ("x","z") for k,v in op[name].items()]+[(h+"|P",v) for h,v in op["w"].items()]
        for k,v in arcs:
            if v<TOL:continue
            f,t=k.split("|");p1,p2=positions[f],positions[t]
            ax.add_patch(FancyArrowPatch(p1,p2,arrowstyle="-|>",mutation_scale=12,shrinkA=17,shrinkB=17,lw=1+v/30,color="0.25"))
            ax.text((p1[0]+p2[0])/2,(p1[1]+p2[1])/2+.13,f"{v:.0f}",ha="center",bbox=dict(facecolor="white",edgecolor="none",pad=1))
        for n,(x,y) in positions.items():
            active=n in ("C1","C2","P") or s["Y"].get(n,s["Yhat"].get(n,0))>.5
            ax.scatter(x,y,s=650,facecolor="white" if active else ".9",edgecolor="black",zorder=4)
            ax.text(x,y,n,ha="center",va="center",zorder=5)
        ax.set(xlim=(-.5,5.7),ylim=(-1.5,1.5),title=f"{top} · escenario bajo · flujo por arco");ax.axis("off")
    save(fig,"redes")
    fig,axes=plt.subplots(1,2,figsize=(10,4),layout="constrained")
    for K,mark in zip((60,80,110,160),("o","s","^","D")):
        rows=[r for r in bundle["sensitivity"] if r["K"]==K and r["hub_rule"]=="published"]
        axes[0].plot([r["q"] for r in rows],[r["lambda_star"] for r in rows],marker=mark,label=f"K={K}")
    axes[0].set(xlabel="Probabilidad alta q",ylabel="λ* de la comparación PP–HH",title="Umbral analítico");axes[0].legend()
    for hr,offset,mark in (("published",-.02,"o"),("corrected",.02,"x")):
        for r in bundle["sensitivity"]:
            if r["K"]!=110 or r["hub_rule"]!=hr:continue
            for c in r["global_checks"]:
                axes[1].scatter(r["q"]+offset,c["weight"],marker=mark,c="black" if "HH" in c["ties"] else "0.65")
    axes[1].set(xlabel="q (desplazamiento ±0,02 por regla)",ylabel="λ ejecutado en MILP libre",title="K=110: negro incluye HH; gris sin HH\n○ publicada; × corregida")
    save(fig,"sensibilidad")
    fig,ax=plt.subplots(figsize=(7,4),layout="constrained")
    for j,key in enumerate(("RP","EEV","WS")):
        rows=[next(r for r in bundle["stochastic"] if r["instance"]==name and r["hub_rule"]=="published" and r["demand_rule"]=="equality") for name in ("base","vss_positiva")]
        bars=ax.bar([i+(j-1)*.24 for i in range(2)],[r[key] for r in rows],width=.22,label=key,color=(".2",".55",".85")[j],hatch=("","//","..")[j])
        ax.bar_label(bars,fmt="%g",padding=3,fontsize=9)
    ax.set(xticks=[0,1],xticklabels=["Base · VSS=0","Baja (20,11), γ=0,30 · VSS=5"],ylabel="Coste (u. m. abstractas)",ylim=(0,880),title="Valor de la información estocástica · demanda exacta");ax.legend()
    save(fig,"valor_estocastico")


def report(bundle,out):
    m=bundle["metadata"]
    base_rows=[r for r in bundle["runs"] if r["experiment"]=="base_enumeration" and r["psi"]==2 and r["hub_rule"]=="published" and r["demand_rule"]=="inequality" and r["objective"]=="min_cost"]
    table="| Diseño | Coste | Emisiones | Fijo |\n|---|---:|---:|---:|\n"+"".join(f"| {r['topology']} | {r['solution']['fc']:.6g} | {r['solution']['fe']:.6g} | {r['solution']['fixed_cost']:.6g} |\n" for r in base_rows)
    st="| Instancia | Demanda | RP | EV | EEV | WS | VSS | EVPI |\n|---|---|---:|---:|---:|---:|---:|---:|\n"
    fmt=lambda v:"no finito (recurso infactible)" if v is None else f"{v:.6g}"
    for r in bundle["stochastic"]:
        if r["hub_rule"]=="published":
            st+=f"| {r['instance']} | {r['demand_rule']} | "+" | ".join(fmt(r[k]) for k in ("RP","EV","EEV","WS","VSS","EVPI"))+" |\n"
    tests_path=out/"pytest_results.json"
    test_text="Pruebas aún no registradas; ejecutar pytest y regenerar --reports-only."
    if tests_path.exists():
        test=json.loads(tests_path.read_text(encoding="utf-8"));test_text=f"pytest: {test['passed']} pruebas superadas, {test['failed']} fallos, {test['errors']} errores; {test['seconds']:.3f} s."
    method=f"Se ejecutó Python {m['python']}, Pyomo {m['versions']['pyomo']} y HiGHS {m['versions']['highspy']} mediante appsi_highs. Se implementaron (2)–(8), (10)–(23) y los objetivos (25)–(31), distinguiendo (5)/(5') y demanda ≥/=. Se enumeró toda infraestructura base, resolviendo coste y emisiones por separado, y se contrastó con MILP libre. Se exigió estado optimal, mip_rel_gap=0, tolerancia del solver {SOLVER_TOL:g}, auditoría independiente absoluta {TOL:g} y desempate lexicográfico con relajación {LEX_TOL:g}. Se realizaron {m['solve_calls']} llamadas y {m['phases']} fases; tiempo de experimentos {m['experiment_seconds']:.3f} s (suma de tiempos de construcción y solución: {m['solver_seconds']:.3f} s)."
    text=f"# Resultados computacionales para el informe\n\n{method}\n\n{test_text}\n\n## Caso base\n\n{table}\nLa regla publicada permite nueve diseños; la corregida con ψ=2 permite 00, 0P, P0, PP y HH. 0H, H0, PH y HP violan (5'): un FDP conectado no satisface el mínimo de dos. Con ψ=1 hay nueve en ambas; con ψ=3 hay nueve/cuatro. La demanda exacta no cambia los resultados base. No se observa sobreenvío. Los flujos óptimos de cada diseño usan íntegramente el FDP propio abierto; la comparación de coste/emisiones verifica óptimos simultáneos.\n\n## Pareto y decisiones\n\nEl frente publicado contiene PP=(780,435), HP=(945,430), HH=(980,410); el corregido, PP y HH. La exactitud depende aquí de la enumeración y de los óptimos simultáneos; no se extiende a redes genéricas. HP requiere λ≥165/5=33 para superar PP y λ≤35/20=1,75 para superar HH: intervalos incompatibles. PP y HH empatan con λ=200/25=8. La enumeración informa el empate aunque el MILP elija un diseño. Épsilon 430 recupera HP en publicada y HH en corregida; épsilon 409 es infactible. Los puntos no se interpolan.\n\n## Programación estocástica y sobreenvío\n\n{st}\nLas reglas de hub producen los mismos indicadores. RP optimiza infraestructura común; EV usa demanda media y las mismas penalizaciones; EEV reevalúa la infraestructura EV en escenarios originales; WS adapta también la infraestructura. En la variante γ=0,30 RP=P0, EV=PP único, sin sobreenvío; VSS/EEV=5/677,5≈0,738%. En γ=0,10, PP exige cinco envíos adicionales y P0 tres con desigualdad. Los costes totales de baja son 480 y 380. Con igualdad son infactibles; 455 para PP sería el coste de un plan que viola (18), no un óptimo factible. En igualdad EV sigue siendo PP, pero EEV carece de recurso en baja: JSON null, VSS sin valor finito.\n\n## Sensibilidad\n\nSe recorrieron q∈{{0,0,25,0,5,0,75,1}}, K∈{{60,80,110,160}} y ambas reglas. Se mantuvo la factibilidad de todos los escenarios incluso cuando su probabilidad es cero. Se reenumeraron las nueve infraestructuras y resolvieron ambos objetivos, además de MILP libres ponderados en λ=0,8,20 y el umbral por pares. λ*=(K+M)/(0,5M−20), M=70+40q, compara solo PP–HH. Para K=110 los umbrales son 12; 9,5; 8; 7; 6,285714. Para q=0,5 son 6; 6,8; 8; 10 (K=60,80,110,160). Consultar sensibilidad.csv para factibilidad, Pareto recalculado y decisiones globales verificadas. No se interpola la topología óptima.\n\n## Selección de conexiones\n\nCon todas las instalaciones abiertas, publicada: PH cuesta 940 (435 emisiones), HP 945 (430), HH 980 (410). A demanda media PH/HP empatan a coste 940 y HH cuesta 980. Con corregida solo HH cumple (5'). La selección exclusiva por coste puede eliminar opciones eficientes para estos coeficientes. No se implementó ni evaluó el HGA completo.\n\n## Figuras y límites\n\nInsertar figures/pareto.pdf, figures/redes.pdf, figures/sensibilidad.pdf y figures/valor_estocastico.pdf; también PNG a 300 dpi. Procedencia: elaboración propia a partir de la implementación. Datos ficticios, unidades abstractas; no se reproduce Tianjin ni los resultados empíricos del artículo. No se implementan HGA ni ARIMA; futuras líneas: redes grandes, validación empírica y comparación de heurísticas. La malla de sensibilidad es finita. Auditorías y estados completos están en experimentos.json y restricciones.csv.\n"
    (out/"resumen_para_informe.md").write_text(text,encoding="utf-8")
    comparison="| Resultado analítico / v3 | Resultado computacional | Comparación |\n|---|---|---|\n"
    expected=[("base","equality",780,780,780,0,0),("vss_positiva","equality",672.5,677.5,605,5,67.5),("sobreenvio","inequality",680,690,605,10,75),("sobreenvio","equality",705,None,605,None,100)]
    for name,dr,*vals in expected:
        r=next(t for t in bundle["stochastic"] if t["instance"]==name and t["demand_rule"]==dr and t["hub_rule"]=="published")
        actual=[r[k] for k in ("RP","EEV","WS","VSS","EVPI")]
        match=all((x is None and y is None) or (x is not None and y is not None and abs(x-y)<TOL) for x,y in zip(actual,vals))
        comparison+=f"| {name}, {dr}: "+", ".join(fmt(x) for x in vals)+" | "+", ".join(fmt(x) for x in actual)+f" | {'Coincide' if match else 'DISCREPANCIA'} |\n"
    integration=f"# Texto propuesto para integrar en el PDF v3\n\n## Frase para el resumen\n\nLa implementación computacional del MILP verificó el caso reducido y confirmó un valor de la solución estocástica de 5 unidades monetarias en la variante sin sobreenvío.\n\n## Metodología\n\n{method} El programa reproducible se entrega como simulacion.py con data/base.json y requirements.txt. {test_text}\n\n## Comparación (orden: RP, EEV, WS, VSS, EVPI)\n\n{comparison}\n## Conclusiones\n\nSe completó la validación del ejemplo mediante enumeración de infraestructuras y ejecución del MILP libre, con auditoría independiente de sus restricciones. Se confirmó la pérdida de HP al corregir (5), su condición de eficiente no soportado y su recuperación por restricción épsilon. La variante γ=0,30 mostró VSS=5 sin exceso de envío; γ=0,10 puso de manifiesto la interacción entre (10) y (18) y la posible ausencia de recurso al exigir demanda exacta. Quedan para trabajo futuro las redes grandes, la validación empírica y la comparación de heurísticas. No se ha reproducido Tianjin.\n\n## Figura preparada\n\nRuta: results/figures/pareto.pdf (vectorial; alternativa PNG a 300 dpi). Pie: «Conjuntos de diseños factibles y eficientes bajo (5) publicada y (5') corregida, ψ=2. Diamantes negros: eficientes; círculos grises: dominados. Elaboración propia a partir del MILP ejecutado; datos ficticios».\n"
    (out/"integracion_pdf_v3.md").write_text(integration,encoding="utf-8")


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all",action="store_true",help="Ejecutar todos los experimentos A–F, figuras y exportaciones")
    parser.add_argument("--instance",type=Path,default=ROOT/"data/base.json")
    parser.add_argument("--out",type=Path,default=ROOT/"results")
    parser.add_argument("--html-data",type=Path,default=ROOT/"docs/data.js")
    parser.add_argument("--reports-only",action="store_true",help="Regenerar textos desde los resultados y registro pytest existentes")
    parser.add_argument("--package",action="store_true",help="Crear entrega_codigo.zip sin entornos, cachés ni documentos privados")
    parser.add_argument("--objective",choices=("min_cost","min_emissions","weighted","epsilon"),default="min_cost")
    parser.add_argument("--hub-rule",choices=("published","corrected"),default="published")
    parser.add_argument("--demand-rule",choices=("inequality","equality"),default="inequality")
    parser.add_argument("--weight",type=float,default=0)
    parser.add_argument("--epsilon",type=float)
    args=parser.parse_args()
    def package():
        private_paths={"GUION_PRESENTACION.md","presentacion/js/guion.js","presentacion/presenter.html","presentacion/js/presentador.js","presentacion/js/enlace.js","presentacion/css/presentador.css","presentacion/herramientas/probar.py"}
        files=[ROOT/name for name in ("simulacion.py","requirements.txt","README.md",".gitignore",".gitattributes") if (ROOT/name).exists()]
        for folder in ("data","tests","docs","results","presentacion"):
            files.extend(p for p in (ROOT/folder).rglob("*") if p.is_file() and "__pycache__" not in p.parts and p.suffix!=".pyc")
        with zipfile.ZipFile(ROOT/"entrega_codigo.zip","w",zipfile.ZIP_DEFLATED) as archive:
            for path in sorted(files):
                relative=path.relative_to(ROOT).as_posix()
                if relative not in private_paths:
                    archive.write(path,relative)
        print("Paquete creado:",ROOT/"entrega_codigo.zip")
    if args.package and not args.all:
        package();return
    if args.reports_only:
        bundle=json.loads((args.out/"experimentos.json").read_text(encoding="utf-8"))
        report(bundle,args.out)
        export_html(bundle,args.out,args.html_data)
        return
    a=load_instance(args.instance)
    if not args.all:
        print(json.dumps(solve(a,args.hub_rule,args.demand_rule,args.objective,weight=args.weight,epsilon=args.epsilon),ensure_ascii=False,indent=2,allow_nan=False));return
    bundle=run_experiments(a)
    export(bundle,args.out,args.html_data)
    figures(bundle,args.out)
    report(bundle,args.out)
    if args.package:
        package()
    print(json.dumps(bundle["metadata"],ensure_ascii=False,indent=2))
    print("Resultados y auditoría exportados a",args.out)


if __name__=="__main__":
    main()
