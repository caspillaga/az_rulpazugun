# -*- coding: utf-8 -*-
"""
build_glosario.py — Extrae las tablas del documento «Abreviaturas_y_otros_MISION_ETNO.docx»
(abreviaturas, formatos, estatus de atribución, géneros discursivos y obras mencionadas)
y las escribe en sitio/data/glosario.json.   Requiere: python-docx.
Uso:  python scripts/build_glosario.py
"""
import os, json, re
import docx

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
SRC = os.path.join(os.path.dirname(SITE), "Data_nueva", "Abreviaturas_y_otros_MISION_ETNO.docx")

def cell(c):
    return re.sub(r"\s+", " ", c.text.replace("\xa0", " ")).strip()

def main():
    d = docx.Document(SRC)
    keys = ["abreviaturas", "formatos", "estatus", "generos", "obras"]
    out = {}
    for k, t in zip(keys, d.tables):
        rows = [[cell(c) for c in r.cells] for r in t.rows]
        out[k] = [r for r in rows[1:] if any(r)]
    # las referencias múltiples de una misma mención vienen separadas por párrafos
    obras = []
    for (mencion, _), row in zip(out["obras"], d.tables[4].rows[1:]):
        refs = [re.sub(r"\s+", " ", p.text).strip() for p in row.cells[1].paragraphs]
        obras.append([mencion, [r for r in refs if r]])
    out["obras"] = obras
    with open(os.path.join(SITE, "data", "glosario.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print("OK glosario:", {k: len(v) for k, v in out.items()})

if __name__ == "__main__":
    main()
