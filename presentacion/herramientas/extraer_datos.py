"""Genera js/datos.js a partir de los resultados del repositorio.
Uso:  python herramientas/extraer_datos.py
Ninguna cifra de nuestra instancia se escribe a mano: todo sale de results/experimentos.json."""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
# La carpeta puede estar dentro del repositorio del trabajo o a su lado
ORIGEN = next(p for p in (RAIZ.parent / "results" / "experimentos.json",
                          RAIZ.parent / "trabajo_final_or" / "results" / "experimentos.json") if p.exists())
d = json.loads(ORIGEN.read_text(encoding="utf8"))
TOPO = [a + b for a in "0PH" for b in "0PH"]
lim = lambda v: None if v is None else round(v, 3) + 0.0


def disenos(instancia, demanda, regla="published"):
    exp = "base_enumeration" if instancia == "base" else "variant_enumeration"
    sal = {}
    for r in d["runs"]:
        if (r["experiment"], r["instance"], r["demand_rule"], r["hub_rule"], r["psi"], r["objective"]) != (
                exp, instancia, demanda, regla, 2, "min_cost"):
            continue
        if r["status"] != "optimal":
            sal[r["topology"]] = None
            continue
        s = r["solution"]
        esc = {}
        for k, v in s["scenarios"].items():
            esc[k] = {
                "coste": lim(s["fixed_cost"] + v["cost"]),
                "x": {a: lim(b) for a, b in v["x"].items()},
                "z": {a: lim(b) for a, b in v["z"].items()},
                "w": lim(v["w"]["H1"]), "deficit": {**{a: lim(b) for a, b in v["u"].items()}, "H1": lim(v["v"]["H1"])},
                "penalizacion": lim(v["penalty"]), "limite": lim(v["penalty_limit"]),
                "enviado": {a: lim(b) for a, b in v["sent"].items()}}
        sal[r["topology"]] = {"fc": lim(s["fc"]), "fe": lim(s["fe"]), "fijo": lim(s["fixed_cost"]), "esc": esc}
    assert sorted(sal) == sorted(TOPO), (instancia, demanda, regla, sorted(sal))
    return sal


def pareto(regla):
    return next(p["topologies"] for p in d["pareto"]
                if (p["hub_rule"], p["demand_rule"], p["psi"]) == (regla, "inequality", 2))


datos = {
    "base": disenos("base", "inequality"),
    "corregida": [t for t, v in disenos("base", "inequality", "corrected").items() if v],
    "pareto": {"publicada": pareto("published"), "corregida": pareto("corrected")},
    "demandaBase": d["instances"]["base"]["scenarios"],
    "incierta": disenos("vss_positiva", "inequality"),
    "demandaIncierta": d["instances"]["vss_positiva"]["scenarios"],
    "fantasmas": {"mayor": disenos("sobreenvio", "inequality"), "igual": disenos("sobreenvio", "equality")},
    "terminales": {**d["instances"]["base"]["feeders"], **d["instances"]["base"]["hubs"]},
    "estocastico": [{k: (lim(s[k]) if isinstance(s[k], float) else s[k]) for k in
                     ("instance", "demand_rule", "RP", "EV", "EEV", "WS", "VSS", "EVPI", "RP_topology", "EV_topology")}
                    for s in d["stochastic"] if s["hub_rule"] == "published"],
    "sensibilidad": [{"q": s["q"], "K": s["K"], "lambda": lim(s["lambda_star"])}
                     for s in d["sensitivity"] if s["hub_rule"] == "published"],
}
txt = json.dumps(datos, ensure_ascii=False, separators=(",", ":"))
(RAIZ / "js" / "datos.js").write_text(
    "// Generado por herramientas/extraer_datos.py. No editar a mano.\nwindow.DATOS = " + txt + ";\n", encoding="utf8")
print("js/datos.js:", len(txt), "bytes")
