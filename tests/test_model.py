import copy
import csv
import json
from pathlib import Path

import pytest
import simulacion as sim


@pytest.fixture(scope="session")
def bundle():
    path = sim.ROOT / "results/experimentos.json"
    if not path.exists():
        pytest.fail("Ejecutar primero python simulacion.py --all")
    return json.loads(path.read_text(encoding="utf-8"))


def base_rows(b,hr="published",dr="inequality",psi=2,obj="min_cost"):
    return [r for r in b["runs"] if r["experiment"]=="base_enumeration" and r["hub_rule"]==hr and r["demand_rule"]==dr and r["psi"]==psi and r["objective"]==obj]


BENCHMARK = {
    "00": (900,720,0,700,1100,0,0), "0P": (860,595,120,580,900,0,0),
    "0H": (1020,595,230,630,950,20,0), "P0": (820,560,120,540,860,0,0),
    "PP": (780,435,240,420,660,0,0), "PH": (940,435,350,470,710,20,0),
    "H0": (985,555,230,590,920,10,0), "HP": (945,430,350,470,720,10,0),
    "HH": (980,410,350,490,770,0,0)
}


@pytest.mark.parametrize("hr",["published","corrected"])
@pytest.mark.parametrize("dr",["inequality","equality"])
@pytest.mark.parametrize("obj",["min_cost","min_emissions"])
@pytest.mark.parametrize("top",BENCHMARK)
def test_analytic_table_and_actual_flows(bundle,hr,dr,obj,top):
    r=next(r for r in base_rows(bundle,hr,dr,obj=obj) if r["topology"]==top)
    if hr=="corrected" and top in ("0H","H0","PH","HP"):
        assert r["status"]=="infeasible" and r["solution"] is None
        return
    sol=r["solution"]
    actual=[sol["fc"],sol["fe"],sol["fixed_cost"],sol["scenarios"]["baja"]["cost"],sol["scenarios"]["alta"]["cost"],sol["scenarios"]["baja"]["v"]["H1"],sol["scenarios"]["alta"]["v"]["H1"]]
    assert actual==pytest.approx(BENCHMARK[top],abs=sim.TOL)
    for s,op in sol["scenarios"].items():
        for i,state in enumerate(top,1):
            demand=bundle["instances"]["base"]["scenarios"][s]["demand"][f"C{i}"]
            assert op["x"][f"C{i}|D{i}"]==pytest.approx(demand if state!="0" else 0,abs=sim.TOL)
            assert op["x"][f"C{i}|P"]==pytest.approx(0 if state!="0" else demand,abs=sim.TOL)
        assert sum(op["excess"].values())==pytest.approx(0,abs=sim.TOL)


@pytest.mark.parametrize("hr,psi,count",[("published",1,9),("published",2,9),("published",3,9),("corrected",1,9),("corrected",2,5),("corrected",3,4)])
@pytest.mark.parametrize("dr",["inequality","equality"])
def test_topology_counts(bundle,hr,psi,count,dr):
    rows=base_rows(bundle,hr,dr,psi)
    assert len(rows)==9
    assert sum(r["status"]=="optimal" for r in rows)==count
    assert all(r["solution"] is None or r["solution"]["Yhat"]["H1"]<=sum(r["solution"]["L"][f"D{i}|H1"] for i in (1,2))+sim.TOL for r in rows)


@pytest.mark.parametrize("change",["probability","negative","nan","psi","duplicate","illegal","overlap","missing_demand","missing_parameter","negative_link"])
def test_invalid_data(change):
    a=sim.load_instance()
    if change=="probability":a["scenarios"]["alta"]["probability"]=.6
    if change=="negative":a["scenarios"]["baja"]["demand"]["C1"]=-1
    if change=="nan":a["gamma"]=float("nan")
    if change=="psi":a["psi"]=1.5
    if change=="duplicate":a["road"].append(copy.deepcopy(a["road"][0]))
    if change=="illegal":a["road"][0]["to"]="UNKNOWN"
    if change=="overlap":a["cities"].append("D1")
    if change=="missing_demand":del a["scenarios"]["alta"]["demand"]["C1"]
    if change=="missing_parameter":del a["feeders"]["D1"]["opening"]
    if change=="negative_link":a["rail"][0]["link"]=-1
    with pytest.raises((ValueError,KeyError)):
        sim.validate_data(a)


def test_all_solutions_rechecked_and_objective_weighting(bundle):
    for r in bundle["runs"]:
        if not r["solution"]:
            assert r["status"]=="infeasible"
            continue
        a=copy.deepcopy(bundle["instances"][r["instance"]])
        a["psi"]=r["psi"];a["scenarios"]=r["scenario_data"]
        checks=sim.audit(a,r["solution"],r["hub_rule"],r["demand_rule"],r["epsilon"])
        assert checks and all(c["valid"] for c in checks), r["id"]
        assert r["status"]=="optimal"
        assert all(p["termination"]=="optimal" for p in r["phases"])
        sol=r["solution"]
        assert sol["fc"]==pytest.approx(sol["fixed_cost"]+sum(p["probability"]*sol["scenarios"][s]["cost"] for s,p in a["scenarios"].items()),abs=sim.TOL)
        assert sol["fe"]==pytest.approx(sol["fixed_emissions"]+sum(p["probability"]*sol["scenarios"][s]["emissions"] for s,p in a["scenarios"].items()),abs=sim.TOL)


@pytest.mark.parametrize("family",["2","3","4","5","6-8","10","11","12","13","14","15","16","17","18","19-23","25-31","epsilon"])
def test_validator_detects_each_family(bundle,family):
    a=sim.load_instance()
    sol=copy.deepcopy(next(r["solution"] for r in base_rows(bundle) if r["topology"]=="HH"))
    op=sol["scenarios"]["baja"]
    if family=="2":sol["Y"]["D1"]=0
    if family=="3":sol["L"]["D1|P"]=1
    if family=="4":sol["Yhat"]["H1"]=0
    if family=="5":sol["L"]["D1|H1"]=0;sol["L"]["D2|H1"]=0
    if family=="6-8":sol["Y"]["D1"]=.5
    if family=="10":op["x"]["C1|D1"]=0
    if family=="11":op["x"]["C1|D1"]=71
    if family=="12":op["x"]["C1|D1"]=0;op["u"]["D1"]=0
    if family=="13":op["z"]["D1|H1"]=0
    if family=="14":op["z"]["D1|H1"]=71
    if family=="15":op["w"]["H1"]=1
    if family=="16":op["w"]["H1"]=151
    if family=="17":op["w"]["H1"]=0;op["v"]["H1"]=0
    if family=="18":op["u"]["D1"]=100
    if family=="19-23":op["x"]["C1|P"]=-1
    if family=="25-31":sol["fc"]+=10
    checks=sim.audit(a,sol,"published","inequality",epsilon=409 if family=="epsilon" else None)
    assert any(not r["valid"] and r["family"]==family for r in checks)


@pytest.mark.parametrize("hr,front",[("published",{"PP","HP","HH"}),("corrected",{"PP","HH"})])
def test_pareto_weighted_and_epsilon(bundle,hr,front):
    assert set(sim.pareto(base_rows(bundle,hr)))==front
    rows=[r for r in bundle["weighted"] if r["hub_rule"]==hr]
    for r in rows:
        expected={"PP"} if r["weight"]<8 else {"HH"} if r["weight"]>8 else {"PP","HH"}
        assert set(r["ties"])==expected
        assert r["topology"] in expected
    eps=[r for r in bundle["epsilon"] if r["hub_rule"]==hr]
    for r in eps:
        e=r["epsilon"]
        expected="PP" if e>=435 else "HP" if e>=430 and hr=="published" else "HH" if e>=410 else None
        assert r["topology"]==expected
        assert r["status"]==("optimal" if expected else "infeasible")
    assert 165/5 > 35/20  # no λ que haga HP mejor que ambos extremos


@pytest.mark.parametrize("hr",["published","corrected"])
@pytest.mark.parametrize("dr",["inequality","equality"])
@pytest.mark.parametrize("name",["base","vss_positiva","sobreenvio"])
def test_stochastic_indicators(bundle,hr,dr,name):
    r=next(r for r in bundle["stochastic"] if r["instance"]==name and r["hub_rule"]==hr and r["demand_rule"]==dr)
    actual=[r[k] for k in ("RP","EV","EEV","WS","VSS","EVPI")]
    expected=[780,780,780,780,0,0] if name=="base" else [672.5,663,677.5,605,5,67.5] if name=="vss_positiva" else [680,663,690,605,10,75] if dr=="inequality" else [705,663,None,605,None,100]
    for x,y in zip(actual,expected):
        assert x is None if y is None else x==pytest.approx(y,abs=sim.TOL)
    assert r["EV_ties"]==["PP"]
    if name=="vss_positiva":assert r["RP_topology"]=="P0"
    if name=="sobreenvio" and dr=="equality":assert r["EEV_status"]=="infeasible"


@pytest.mark.parametrize("hr",["published","corrected"])
@pytest.mark.parametrize("top,excess,low_cost,penalty,limit",[("PP",5,480,24,24),("P0",3,380,12,12)])
def test_stress_extra_shipments(bundle,hr,top,excess,low_cost,penalty,limit):
    def get(dr):
        return next(r for r in bundle["runs"] if r["instance"]=="sobreenvio" and r["experiment"]=="variant_enumeration" and r["objective"]=="min_cost" and r["hub_rule"]==hr and r["demand_rule"]==dr and r["topology"]==top)
    assert get("equality")["status"]=="infeasible"
    sol=get("inequality")["solution"];op=sol["scenarios"]["baja"]
    assert sum(op["excess"].values())==pytest.approx(excess,abs=sim.TOL)
    assert sol["fixed_cost"]+op["cost"]==pytest.approx(low_cost,abs=sim.TOL)
    assert op["penalty"]==pytest.approx(penalty,abs=sim.TOL)
    assert op["penalty_limit"]==pytest.approx(limit,abs=sim.TOL)


POSITIVE={"00":(310,1100,705,705),"0P":(400,1020,710,703),"0H":(560,1180,870,863),"P0":(365,980,672.5,665),"PP":(455,900,677.5,663),"PH":(615,1060,837.5,823),"H0":(525,1150,837.5,825),"HP":(615,1070,842.5,823),"HH":(615,1120,867.5,843.5)}


@pytest.mark.parametrize("top",POSITIVE)
def test_positive_variant_full_table(bundle,top):
    rows=[r for r in bundle["runs"] if r["instance"]=="vss_positiva" and r["hub_rule"]=="published" and r["demand_rule"]=="inequality" and r.get("topology")==top]
    s=next(r["solution"] for r in rows if r["experiment"]=="variant_enumeration" and r["objective"]=="min_cost")
    ev=next(r["solution"] for r in rows if r["experiment"]=="EV_enumeration")
    assert [s["fixed_cost"]+s["scenarios"]["baja"]["cost"],s["fixed_cost"]+s["scenarios"]["alta"]["cost"],s["fc"],ev["fc"]]==pytest.approx(POSITIVE[top],abs=sim.TOL)
    assert all(abs(v)<sim.TOL for op in s["scenarios"].values() for v in op["excess"].values())


@pytest.mark.parametrize("q,K,expected",[(0,110,12),(.25,110,9.5),(.5,110,8),(.75,110,7),(1,110,6.2857142857),(.5,60,6),(.5,80,6.8),(.5,160,10)])
def test_sensitivity_controls(bundle,q,K,expected):
    assert sim.threshold(q,K)==pytest.approx(expected)
    rows=[r for r in bundle["sensitivity"] if r["q"]==q and r["K"]==K]
    assert len(rows)==2
    for r in rows:
        assert r["lambda_star"]==pytest.approx(expected)
        assert r["simultaneous"]
        assert len(r["global_checks"])>=3
        assert all(t["topology"] in t["ties"] for t in r["global_checks"])


def test_generic_network_fractional_flows():
    a=sim.load_instance()
    a["cities"].append("C3")
    a["hubs"]["H2"]=copy.deepcopy(a["hubs"]["H1"])
    a["road"].extend([{"from":"C3","to":"H2","cost":2,"emissions":1},{"from":"C3","to":"D1","cost":3,"emissions":2},{"from":"C3","to":"P","cost":10,"emissions":8}])
    a["rail"].append({"from":"D1","to":"H2","cost":2,"emissions":1,"link":30})
    for s in a["scenarios"].values():s["demand"]["C3"]=10.5
    r=sim.solve(a,demand_rule="equality")
    assert r["status"]=="optimal" and all(c["valid"] for c in r["validation"])
    assert r["solution"]["scenarios"]["baja"]["sent"]["C3"]==pytest.approx(10.5)


def test_free_extremes_and_fixed_connections(bundle):
    for r in bundle["runs"]:
        if r["experiment"]=="free_extreme" and r["psi"]==2:
            assert r["topology"]==("PP" if r["objective"]=="min_cost" else "HH")
    for r in bundle["connections"]:
        if r["hub_rule"]=="corrected" or r["objective"]=="min_emissions":assert r["topology"]=="HH"
        else:assert r["topology"] in ({"PH","HP"} if r["case"]=="connections_mean" else {"PH"})


def test_html_and_csv_share_generated_data(bundle):
    text=(sim.ROOT/"docs/data.js").read_text(encoding="utf-8")
    web=json.loads(text.split("window.NETWORK_DATA = ",1)[1].rstrip(";\n"))
    assert web["stochastic"]==bundle["stochastic"]
    assert web["sensitivity"]==bundle["sensitivity"]
    by_id={r["id"]:r for r in bundle["runs"]}
    for r in web["runs"]:
        assert r["solution"]==by_id[r["id"]]["solution"]
        if r["status"]=="infeasible":assert r["solution"] is None
    with (sim.ROOT/"results/configuraciones.csv").open(encoding="utf-8-sig",newline="") as f:
        for row in csv.DictReader(f):
            s=by_id[row["id"]]["solution"]
            assert float(row["fc"])==pytest.approx(s["fc"]) if s else row["fc"]==""


def test_source_data_matches_exports(bundle):
    assert bundle["instances"]["base"]==sim.load_instance()


def test_nonfinite_solution_is_not_validated(bundle):
    a=sim.load_instance()
    sol=copy.deepcopy(next(r["solution"] for r in base_rows(bundle) if r["topology"]=="PP"))
    sol["scenarios"]["baja"]["x"]["C1|D1"]=float("nan")
    assert not all(r["valid"] for r in sim.audit(a,sol,"published","inequality"))


@pytest.mark.parametrize("hr",["published","corrected"])
def test_stress_exact_only_closed_and_positive_no_excess(bundle,hr):
    exact=[r for r in bundle["runs"] if r["instance"]=="sobreenvio" and r["experiment"]=="variant_enumeration" and r["hub_rule"]==hr and r["demand_rule"]=="equality" and r["objective"]=="min_cost"]
    assert {r["topology"] for r in exact if r["solution"]}=={"00"}
    for r in bundle["runs"]:
        if r["instance"]=="vss_positiva" and r["experiment"] in ("RP","EEV") and r["hub_rule"]==hr:
            assert all(abs(v)<sim.TOL for op in r["solution"]["scenarios"].values() for v in op["excess"].values())


def test_conditional_connection_full_values(bundle):
    for r in bundle["connection_fixed"]:
        if r["hub_rule"]=="corrected" and r["topology"]!="HH":
            assert r["status"]=="infeasible" and r["fc"] is None
        else:
            expected={"PH":940,"HP":940 if r["case"]=="connections_mean_fixed" else 945,"HH":980}
            assert r["fc"]==pytest.approx(expected[r["topology"]],abs=sim.TOL)
