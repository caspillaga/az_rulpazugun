# -*- coding: utf-8 -*-
"""
tests_data.py — Comprobaciones de control sobre los datos generados.
Fija conteos esperados para detectar regresiones si se edita la BDD o la
normalización. Ejecutar:  python scripts/tests_data.py
(No requiere pytest.)
"""
import os, sys, json

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(os.path.dirname(HERE), "data", "data.json")
META = os.path.join(os.path.dirname(HERE), "data", "meta.json")

def main():
    if not os.path.exists(DATA):
        print("!! Falta data.json. Ejecuta antes: python scripts/build_data.py"); sys.exit(1)
    recs = json.load(open(DATA, encoding="utf-8"))
    meta = json.load(open(META, encoding="utf-8"))

    checks = []
    def check(name, got, expected):
        ok = got == expected
        checks.append(ok)
        print(("OK  " if ok else "FAIL") + f" {name}: {got}" + ("" if ok else f" (esperado {expected})"))

    # conteos globales
    check("n_registros", len(recs), 106)
    check("por_fuente Etno", sum(1 for r in recs if r["fuente"] == "Etno"), 69)
    check("por_fuente Misión", sum(1 for r in recs if r["fuente"] == "Misión"), 37)
    check("año mínimo", meta["anio_min"], 1606)
    check("año máximo", meta["anio_max"], 1977)

    # ámbito
    amb = {}
    for r in recs:
        for a in (r["ambito"] or ["Sin dato"]):
            amb[a] = amb.get(a, 0) + 1
    check("ámbito Religioso", amb.get("Religioso", 0), 50)

    # estatus
    est = {}
    for r in recs:
        est[r["estatus_atribucion"]] = est.get(r["estatus_atribucion"], 0) + 1
    check("estatus Presumible", est.get("Presumible", 0), 38)
    check("estatus Declarada", est.get("Declarada", 0), 13)

    # grafemario
    graf = {}
    for r in recs:
        graf[r["grafemario"]] = graf.get(r["grafemario"], 0) + 1
    check("grafemario Propio", graf.get("Propio", 0), 100)

    # personas distintas (excluye colectivos anónimos)
    autores = {p["canon"] for r in recs for p in r["autores"] if p["tipo"] != "colectivo_anonimo"}
    check("autores distintos", len(autores), 31)

    # "Mapuche sin identificar" como agente
    anon = sum(1 for r in recs for p in r["otros_agentes"] if p["tipo"] == "colectivo_anonimo")
    check("menciones 'Mapuche sin identificar' >= 30", anon >= 30, True)

    print("-" * 40)
    if all(checks):
        print(f"TODO OK ({len(checks)} comprobaciones)")
    else:
        print(f"{checks.count(False)} de {len(checks)} FALLARON"); sys.exit(1)

if __name__ == "__main__":
    main()
