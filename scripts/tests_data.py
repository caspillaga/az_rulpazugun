# -*- coding: utf-8 -*-
"""
tests_data.py — Comprobaciones de control sobre los datos generados.
Verifica la coherencia interna de data.json (no fija conteos, porque las planillas
aún pueden cambiar). Ejecutar:  python scripts/tests_data.py
"""
import os, sys, json

HERE = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(os.path.dirname(HERE), "data")

def main():
    recs = json.load(open(os.path.join(D, "data.json"), encoding="utf-8"))
    meta = json.load(open(os.path.join(D, "meta.json"), encoding="utf-8"))
    ok = []
    def check(name, cond, detail=""):
        ok.append(bool(cond))
        print(("OK   " if cond else "FAIL ") + name + (f"  → {detail}" if detail and not cond else ""))

    check("hay registros", len(recs) > 0)
    check("conteo coincide con meta", len(recs) == meta["todo"]["n_registros"])
    check("tres periodos", {r["periodo"] for r in recs} == {"Misional", "Etnográfico", "Institucional"})
    sin_anio = [r["id"] for r in recs if not r["anio"]]
    check("todos los registros tienen año", not sin_anio, sin_anio)
    rangos = {"Misional": (1606, 1894), "Etnográfico": (1895, 1980), "Institucional": (1981, 2100)}
    fuera = [(r["id"], r["anio"]) for r in recs if r["anio"] and not rangos[r["periodo"]][0] <= r["anio"] <= rangos[r["periodo"]][1]]
    check("años dentro del rango de su periodo", not fuera, fuera)
    check("alcance válido", {r["alcance"] for r in recs} <= {"Chile", "Fuera de Chile"})
    hito = meta["hito_fronteras"]
    mal = [r["id"] for r in recs if r["anio"] and r["anio"] < hito and r["alcance"] != "Chile"]
    check(f"todo lo anterior a {hito} cuenta como Chile", not mal, mal)
    mal = [r["id"] for r in recs if r["pais"] == "Chile" and r["alcance"] != "Chile"]
    check("lo publicado en Chile está en el alcance Chile", not mal, mal)
    codigos = [(r["id"], f) for r in recs for f in r["formato"] if "_" in f or f.isupper()]
    check("formatos sin códigos sin traducir", not codigos, codigos)
    sin_dir = [r["id"] for r in recs if r["direccion"] == "Sin dato"]
    check("dirección determinada (≤ 5 sin dato)", len(sin_dir) <= 5, sin_dir)
    # regla de la línea de guiones bajos: peritos «Declarada» + mapuche «Presumible»
    m = [r for r in recs if r["periodo"] == "Misional" and
         any(p["tipo"] == "anonimo" and p.get("estatus") == "Presumible" for p in r["otros_agentes"]) and
         any(p["tipo"] == "persona" and p.get("estatus") == "Declarada" and p["pueblo"] == "No" for p in r["otros_agentes"])]
    check("celdas divididas por línea se interpretan por grupos", len(m) >= 15, len(m))
    guion = [r["id"] for r in recs for k in ("titulo", "referencia") if "___" in r[k]]
    check("sin restos de líneas de guiones bajos", not guion, guion)

    print("-" * 46)
    print(f"{sum(ok)} de {len(ok)} comprobaciones correctas")
    sys.exit(0 if all(ok) else 1)

if __name__ == "__main__":
    main()
