# -*- coding: utf-8 -*-
"""
build_data.py — Pipeline Excel -> JSON/CSV para el sitio "Az Rulpazugun".

Lee (SOLO LECTURA, jamas modifica) los dos .xlsx originales, los fusiona POR POSICION
de columna (R0), aplica las normalizaciones de normalize.py (R1-R10) y escribe archivos
NUEVOS y limpios en sitio/data/:
    - data.json                    registros normalizados (para el front-end)
    - meta.json                    metadatos + conteos + fecha de generacion
    - az_rulpazugun.combined.csv   version plana descargable
    - original/*.xlsx              copia de los originales para descarga

Uso:  python build_data.py
"""
import os, sys, json, csv, shutil, datetime
import openpyxl

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import normalize as N

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)                 # .../sitio
ROOT = os.path.dirname(SITE)                 # .../Web_Belen
DATA_OUT = os.path.join(SITE, "data")
ORIG_OUT = os.path.join(DATA_OUT, "original")

SOURCES = [
    ("Misión", os.path.join(ROOT, "Mision_BDD Az rulpazugun.xlsx"), "BBDD"),
    ("Etno",   os.path.join(ROOT, "Etno_BDD Az rulpazugun.xlsx"),   "BDD"),
]

# Esquema canonico por POSICION 1..39 (Anexo A). Se ignora col 40 (fantasma).
def cellval(ws, r, c):
    # Preserva los saltos de línea: son separadores de multivalor (ver split_multi).
    v = ws.cell(row=r, column=c).value
    return "" if v is None else str(v).strip()

def build_record(fuente, ws, r):
    g = lambda c: cellval(ws, r, c)
    anio, anio_raw = N.parse_year(g(2))
    lo, lm = g(4), g(5)
    generos = N.norm_generos(g(10))
    formatos = N.norm_formats(g(6))
    ambitos = N.norm_ambito(g(9))

    autores = N.build_people(g(12), g(14), g(15), g(13))
    colaboradores = N.build_people(g(16), g(18), g(19), g(17))
    autores_textos = N.build_people(g(20), g(22), g(23), g(21))
    traductores = N.build_people(g(26), g(28), g(29), g(27))
    otros_agentes = N.build_people(g(30), g(33), g(34), g(32), estatus_col=g(31))

    ref = N.clean(g(39))
    titulo_full = N.clean(g(1))
    titulo_display = N.split_multi(g(1))
    titulo_display = titulo_display[0] if titulo_display else (titulo_full or "(sin título)")
    pub_id = (N.key(ref)[:80] if ref and not N.is_null(ref)
              else N.key(titulo_display)[:60] + "|" + str(anio or "s.f."))

    return {
        "row_id": f"{fuente}-{r}",
        "fuente": fuente,
        "titulo": titulo_full,
        "titulo_display": titulo_display,
        "anio": anio,
        "anio_raw": anio_raw,
        "decada": N.decade(anio),
        "siglo": N.century(anio),
        "publication_id": pub_id,
        "mandante": N.clean(g(3)) if not N.is_null(g(3)) else "Sin dato",
        "lengua_origen": N.norm_langs(lo),
        "lengua_meta": N.norm_langs(lm),
        "direccion": N.direction(lo, lm),
        "orden": N.clean(g(7)) if not N.is_null(g(7)) else "",
        "grafemario": N.norm_grafemario(g(8)),
        "ambito": ambitos,
        "ambito_principal": ambitos[0] if ambitos else "Sin dato",
        "generos": generos,
        "generos_macro": sorted({x["macro"] for x in generos}) if generos else [],
        "formato": formatos,
        "formato_principal": formatos[0] if formatos else "Sin dato",
        "autores": autores,
        "colaboradores": colaboradores,
        "autores_textos": autores_textos,
        "traductores": traductores,
        "otros_agentes": otros_agentes,
        "estatus_atribucion": N.norm_estatus(g(31)),
        "reedicion": N.clean(g(38)) if not N.is_null(g(38)) else "",
        "referencia": ref,
        "nota_texto": N.clean(g(11)) if not N.is_null(g(11)) else "",
        "nota_escritor": N.clean(g(25)) if not N.is_null(g(25)) else "",
        "nota_traductor": N.clean(g(37)) if not N.is_null(g(37)) else "",
    }

def main():
    os.makedirs(ORIG_OUT, exist_ok=True)
    records = []
    for fuente, path, sheet in SOURCES:
        if not os.path.exists(path):
            print(f"!! No se encontró: {path}"); sys.exit(1)
        wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
        ws = wb[sheet]
        for r in range(2, ws.max_row + 1):
            # saltar filas totalmente vacias
            if all(N.is_null(cellval(ws, r, c)) for c in range(1, 40)):
                continue
            records.append(build_record(fuente, ws, r))
        wb.close()
        # copia del original para descarga (no modifica el fuente)
        shutil.copy2(path, os.path.join(ORIG_OUT, os.path.basename(path)))

    # ---- data.json
    with open(os.path.join(DATA_OUT, "data.json"), "w", encoding="utf-8") as f:
        json.dump(records, f, ensure_ascii=False, indent=1)

    # ---- CSV plano combinado
    csv_path = os.path.join(DATA_OUT, "az_rulpazugun.combined.csv")
    cols = ["row_id","fuente","anio","decada","titulo_display","mandante","direccion",
            "lengua_origen","lengua_meta","formato_principal","grafemario",
            "ambito_principal","generos_macro","autor_principal","traductor_principal",
            "estatus_atribucion","referencia"]
    with open(csv_path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(cols)
        for r in records:
            w.writerow([
                r["row_id"], r["fuente"], r["anio"] or "", r["decada"] or "",
                r["titulo_display"], r["mandante"], r["direccion"],
                " · ".join(r["lengua_origen"]), " · ".join(r["lengua_meta"]),
                r["formato_principal"], r["grafemario"], r["ambito_principal"],
                " · ".join(r["generos_macro"]),
                r["autores"][0]["canon"] if r["autores"] else "",
                r["traductores"][0]["canon"] if r["traductores"] else "",
                r["estatus_atribucion"], r["referencia"],
            ])

    # ---- meta.json (conteos de control)
    from collections import Counter
    def count_field(getter):
        c = Counter()
        for r in records:
            for v in getter(r):
                c[v] += 1
        return dict(c.most_common())
    pubs = {r["publication_id"] for r in records}
    obras = {(r["titulo_display"].lower(), r["anio"]) for r in records}
    autores_dist = {p["canon"] for r in records for p in r["autores"]
                    if p["tipo"] != "colectivo_anonimo"}
    trad_dist = {p["canon"] for r in records for p in r["traductores"]
                 if p["tipo"] != "colectivo_anonimo"}
    meta = {
        "generado": datetime.datetime.now().isoformat(timespec="seconds"),
        "n_registros": len(records),
        "n_publicaciones": len(pubs),
        "n_obras": len(obras),
        "n_autores_distintos": len(autores_dist),
        "n_traductores_distintos": len(trad_dist),
        "anio_min": min((r["anio"] for r in records if r["anio"]), default=None),
        "anio_max": max((r["anio"] for r in records if r["anio"]), default=None),
        "por_fuente": dict(Counter(r["fuente"] for r in records)),
        "por_ambito": count_field(lambda r: r["ambito"] or ["Sin dato"]),
        "por_estatus": dict(Counter(r["estatus_atribucion"] for r in records)),
        "por_grafemario": dict(Counter(r["grafemario"] for r in records)),
        "por_direccion": dict(Counter(r["direccion"] for r in records)),
    }
    with open(os.path.join(DATA_OUT, "meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)

    print("OK  registros:", len(records), "| publicaciones:", len(pubs),
          "| autores:", len(autores_dist), "| traductores:", len(trad_dist))
    print("    años:", meta["anio_min"], "-", meta["anio_max"])
    print("    ámbito:", meta["por_ambito"])
    print("    estatus:", meta["por_estatus"])
    print("    grafemario:", meta["por_grafemario"])
    print("    dirección:", meta["por_direccion"])

if __name__ == "__main__":
    main()
