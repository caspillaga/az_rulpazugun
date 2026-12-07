# -*- coding: utf-8 -*-
"""
build_data.py — Pipeline planillas -> JSON/CSV para el sitio "Az rulpazugun".

Lee (SOLO LECTURA) las tres planillas de ../Data_nueva/ (periodos misional,
etnográfico e institucional), aplica las reglas de normalize.py y escribe en sitio/data/:

    data.json                registros normalizados (front-end)
    meta.json                conteos de control + textos faltantes + observaciones
    az_rulpazugun.csv        versión plana descargable
    revision_paises.csv      país inferido por publicación (para revisión del equipo)
    revision_nombres.csv     variantes de nombres unificadas (para revisión del equipo)
    original/*               copia de las planillas originales (descarga)

Uso:  python scripts/build_data.py
Requisitos: openpyxl (xlsx) y xlrd (xls).
"""
import os, sys, json, csv, shutil, datetime, re
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import normalize as N

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
ROOT = os.path.dirname(SITE)
SRC = os.path.join(ROOT, "Data_nueva")
DATA_OUT = os.path.join(SITE, "data")
ORIG_OUT = os.path.join(DATA_OUT, "original")

# (periodo, archivo fuente, hoja, nombre de descarga)
SOURCES = [
    ("Misional", "Mision_BDD Az rulpazugun_web.xlsx", "BBDD",
     "BDD_misional_Az_rulpazugun.xlsx"),
    ("Etnográfico", "Etno_BDD Az rulpazugun_web.xlsx", "BDD",
     "BDD_etnografico_Az_rulpazugun.xlsx"),
    ("Institucional", "Inst_BDD_Carlos_prefinal.xls", "BBDD",
     "BDD_institucional_Az_rulpazugun_preliminar.xls"),
]
PERIODOS = {"Misional": "1606–1894", "Etnográfico": "1895–1980",
            "Institucional": "1981–actualidad"}

# Posición (0-based) de cada columna; es la misma en las tres planillas.
C = dict(titulo=0, anio=1, mandante=2, lo=3, lm=4, formato=5, orden=6, alfabeto=7,
         ambito=8, genero=9, nota=10,
         autor=11, autor_nac=12, autor_pueblo=13, autor_gen=14,
         colab=15, colab_nac=16, colab_pueblo=17, colab_gen=18,
         autxt=19, autxt_nac=20, autxt_pueblo=21, autxt_gen=22, nota2=23,
         trad=24, trad_nac=25, trad_pueblo=26, trad_gen=27,
         otros=28, otros_est=29, otros_nac=30, otros_pueblo=31, otros_gen=32,
         nota5=33, reedicion=34, referencia=35)
NCOLS = 36


def read_sheet(path, sheet):
    """Devuelve filas como listas de str (sin modificar el archivo)."""
    def s(v):
        if v is None:
            return ""
        if isinstance(v, float) and v == int(v):
            return str(int(v))
        return str(v).strip()
    if path.lower().endswith(".xls"):
        import xlrd
        wb = xlrd.open_workbook(path)
        if sheet not in wb.sheet_names():
            return None
        sh = wb.sheet_by_name(sheet)
        return [[s(sh.cell_value(r, c)) for c in range(sh.ncols)] for r in range(sh.nrows)]
    import openpyxl
    wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
    if sheet not in wb.sheetnames:
        return None
    rows = [[s(v) for v in r] for r in wb[sheet].iter_rows(values_only=True)]
    wb.close()
    return rows


# ---------------------------------------------------------------------------
# Personas
# ---------------------------------------------------------------------------

def build_people(cell, nac, pueblo, genero, estatus=None, notes=None):
    """Celda de personas + columnas de atributos → lista de dicts."""
    per_line = []                       # [[(nombre, rol), ...] por línea]
    for ln in N.lines(cell):
        per_line.append(N.split_names(ln))
    per_line = [p for p in per_line if p]
    L = len(per_line)
    total = sum(len(p) for p in per_line)
    if not total:
        return []

    amb = {}                             # campo -> valores presentes sin orden fiable

    def aligned(col, fn, field=None):
        vals = [fn(x) for x in N.lines(col)]
        if len(set(vals)) == 1:
            return [vals[0]] * total
        # Dos valores en el orden «de formulario» (SÍ/NO, MASC/FEM) indican qué valores
        # hay en la celda, no a quién corresponde cada uno: no se asignan por posición.
        canonical = vals in (["Sí", "No"], ["Masculino", "Femenino"])
        if vals and not canonical:
            if len(vals) == L:
                return [v for v, grp in zip(vals, per_line) for _ in grp]
            if len(vals) == total:
                return vals
        if vals and field:
            amb[field] = vals
        return ["Sin dato"] * total

    nacs, pueblos, gens = (aligned(nac, N.norm_nacionalidad),
                           aligned(pueblo, N.norm_pueblo, "pueblo"),
                           aligned(genero, N.norm_genero, "genero"))
    ests = aligned(estatus, N.norm_estatus) if estatus is not None else [None] * total
    people, i = [], 0
    for grp in per_line:
        for name, rol in grp:
            canon, tipo = N.classify_name(name)
            if tipo == "nota":
                if notes is not None:
                    notes.append(name)
            else:
                p = {"raw": name, "canon": canon, "tipo": tipo, "pueblo": pueblos[i],
                     "genero": gens[i], "nacionalidad": nacs[i]}
                if nacs[i] == "Mapuche":
                    p["pueblo"] = "Sí"
                if tipo == "anonimo":
                    p["pueblo"] = "Sí"
                if tipo in ("institucion", "no_especificado"):
                    p["pueblo"] = p["genero"] = "No aplica"
                if estatus is not None:
                    p["estatus"] = ests[i]
                if rol:
                    p["rol"] = rol
                people.append(p)
            i += 1
    if amb:
        for p in people:
            p["_amb"] = amb                 # compartido por las personas de la celda
            p["_grp"] = people
    return people


def build_otros(r):
    """R3: «otros agentes» con grupos separados por línea de guiones bajos."""
    gs = N.groups(r[C["otros"]])
    cols = {k: N.groups(r[C[k]]) for k in ("otros_est", "otros_nac", "otros_pueblo")}
    out = []
    for gi, g in enumerate(gs):
        def part(k):
            parts = cols[k]
            if len(parts) == len(gs):
                return parts[gi]
            return parts[0] if gi == 0 else ""     # sin correspondencia → solo 1.er grupo
        est = part("otros_est")
        if len(cols["otros_est"]) != len(gs) and gi > 0:
            est = cols["otros_est"][-1]
        out += build_people(g, part("otros_nac"), part("otros_pueblo"),
                            r[C["otros_gen"]] if len(gs) == 1 else "", estatus=est)
    if len(gs) > 1:                                 # género único para toda la celda
        g1 = N.lines(r[C["otros_gen"]])
        if len(g1) == 1:
            for p in out:
                if p["tipo"] in ("persona", "anonimo"):
                    p["genero"] = N.norm_genero(g1[0])
    return out


# ---------------------------------------------------------------------------
# Registro
# ---------------------------------------------------------------------------

def build_record(periodo, rownum, r):
    anio, anio_raw = N.parse_year(r[C["anio"]])
    if anio and anio > datetime.date.today().year:      # errata evidente (p. ej. 2027)
        m = re.search(r"\((1[5-9]\d\d|20\d\d)\)", r[C["referencia"]])
        if m:
            print(f"   ! año {anio} corregido a {m.group(1)} según la referencia ({periodo} fila {rownum})")
            anio = int(m.group(1)); anio_raw = str(anio)
    lo, lm = N.norm_langs(r[C["lo"]]), N.norm_langs(r[C["lm"]])
    orden = N.norm_orden(r[C["orden"]])
    notes_extra = []
    autores = build_people(r[C["autor"]], r[C["autor_nac"]], r[C["autor_pueblo"]], r[C["autor_gen"]])
    colabs = build_people(r[C["colab"]], r[C["colab_nac"]], r[C["colab_pueblo"]], r[C["colab_gen"]])
    autxt = build_people(r[C["autxt"]], r[C["autxt_nac"]], r[C["autxt_pueblo"]], r[C["autxt_gen"]])
    trads = build_people(r[C["trad"]], r[C["trad_nac"]], r[C["trad_pueblo"]], r[C["trad_gen"]],
                         notes=notes_extra)
    otros = build_otros(r)
    ref = N.clean(r[C["referencia"]])
    titulo = N.clean(r[C["titulo"]]) or "(sin título)"
    mandante = [N.clean(x) for x in N.lines(r[C["mandante"]])]
    mandante = [m for m in mandante
                if N.key(m) not in ("sin editorial", "indet", "autoedicion", "autor", "s. e.")]
    pub_id = N.key(ref)[:90] if ref else N.key(titulo)[:70] + "|" + str(anio or "s.f.")
    pais, evid = N.detect_country(ref, " ".join(mandante), anio)
    nota5 = N.clean(r[C["nota5"]])
    if notes_extra:
        nota5 = (nota5 + " " if nota5 else "") + " ".join(notes_extra)
    estatus = [e for e in N.ESTATUS_ORDER if any(p.get("estatus") == e for p in otros)]
    cell_sets = {}
    for role, kp, kg in (("autores", "autor_pueblo", "autor_gen"),
                         ("colaboradores", "colab_pueblo", "colab_gen"),
                         ("autores_textos", "autxt_pueblo", "autxt_gen"),
                         ("traductores", "trad_pueblo", "trad_gen"),
                         ("otros_agentes", "otros_pueblo", "otros_gen")):
        cell_sets[role] = {
            "pueblo": sorted({N.norm_pueblo(x) for x in N.lines(re.sub(r"_{3,}", "\n", r[C[kp]]))} - {"Sin dato"}),
            "genero": sorted({N.norm_genero(x) for x in N.lines(r[C[kg]])} - {"Sin dato"})}
    return {
        "id": f"{periodo[:1]}{rownum}",
        "periodo": periodo,
        "titulo": titulo,
        "anio": anio, "anio_raw": anio_raw, "decada": N.decade(anio),
        "pub": pub_id,
        "mandante": mandante,
        "lo": lo, "lm": lm, "direccion": N.direction(lo, lm),
        "orden": orden, "primera_lengua": N.first_language(orden),
        "formato": N.norm_formats(r[C["formato"]]),
        "alfabeto": N.norm_alfabeto(r[C["alfabeto"]]),
        "ambito": N.norm_ambito(r[C["ambito"]]),
        "generos": N.norm_generos(r[C["genero"]]),
        "autores": autores, "colaboradores": colabs, "autores_textos": autxt,
        "traductores": trads, "otros_agentes": otros,
        "estatus": estatus, "_cell": cell_sets,
        "pais": pais, "pais_evidencia": evid, "alcance": N.scope(pais, anio),
        "reedicion": N.clean(r[C["reedicion"]]),
        "referencia": ref,
        "nota": N.clean(r[C["nota"]]),
        "nota_autoria": N.clean(r[C["nota2"]]),
        "nota_traduccion": nota5,
    }


ROLES = ["autores", "colaboradores", "autores_textos", "traductores", "otros_agentes"]


def lev(a, b, cap=3):
    if abs(len(a) - len(b)) >= cap:
        return cap
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def unify_names(records):
    """R6: unifica variantes de un mismo nombre. Devuelve la lista de fusiones."""
    freq, forms = Counter(), defaultdict(Counter)
    for r in records:
        for role in ROLES:
            for p in r[role]:
                if p["tipo"] in ("persona", "institucion"):
                    k = N.key(p["canon"]).strip(" .")
                    freq[k] += 1; forms[k][p["canon"].strip(" .")] += 1
    keys = sorted(freq)
    target = {}
    toks = {k: k.split() for k in keys}
    # (a) nombre abreviado que es prefijo de un único nombre más largo
    for k in keys:
        if len(toks[k]) < 2:
            continue
        if any(m in k + " " for m in N._INST):
            continue                       # no aplica a instituciones
        longer = [o for o in keys if o != k and 0 < len(toks[o]) - len(toks[k]) <= 2
                  and toks[o][:len(toks[k])] == toks[k]]
        if len(longer) == 1:
            target[k] = longer[0]
    # (b) erratas: misma cantidad de palabras, distancia de edición pequeña
    for i, a in enumerate(keys):
        if len(a) < 10 or len(toks[a]) < 2:
            continue
        for b in keys[i + 1:]:
            if b[0] != a[0]:
                break
            if len(toks[b]) != len(toks[a]) or toks[a][-1][:1] != toks[b][-1][:1]:
                continue
            if "(" in a or "(" in b:
                continue
            d = lev(a, b)
            if d == 1 or (d == 2 and min(len(a), len(b)) >= 20):
                lo_, hi_ = (a, b) if freq[a] < freq[b] else (b, a)
                target.setdefault(lo_, hi_)
    def resolve(k, depth=0):
        while k in target and depth < 6:
            k = target[k]; depth += 1
        return k
    display = {}
    for k in keys:
        root = resolve(k)
        display.setdefault(root, Counter()).update(forms[k] if k == root else {})
    canon_of = {}
    for k in keys:
        root = resolve(k)
        best = sorted(forms[root].items(), key=lambda x: (-x[1], -len(x[0])))[0][0]
        canon_of[k] = best
    merges = []
    for r in records:
        for role in ROLES:
            for p in r[role]:
                if p["tipo"] in ("persona", "institucion"):
                    k = N.key(p["canon"]).strip(" .")
                    new = canon_of[k]
                    if N.key(new) != N.key(p["raw"]).strip(" ."):
                        merges.append((p["raw"], new))
                    p["canon"] = new
    return sorted(set(merges), key=lambda x: N.key(x[1]))


def consolidate_identity(records):
    """R5: pueblo, género y nacionalidad de cada persona por mayoría de apariciones."""
    votes = defaultdict(lambda: {"pueblo": Counter(), "genero": Counter(), "nacionalidad": Counter()})
    for r in records:
        for role in ROLES:
            for p in r[role]:
                if p["tipo"] != "persona":
                    continue
                for f in ("pueblo", "genero", "nacionalidad"):
                    if p[f] != "Sin dato":
                        votes[p["canon"]][f][p[f]] += 1
    def apply():
        for r in records:
            for role in ROLES:
                for p in r[role]:
                    if p["tipo"] != "persona":
                        continue
                    ov = N.IDENTITY_OVERRIDE.get(N.key(p["canon"]))
                    if ov:
                        p["pueblo"], p["nacionalidad"] = ov
                        votes[p["canon"]]["pueblo"].clear(); votes[p["canon"]]["nacionalidad"].clear()
                    for f in ("pueblo", "genero", "nacionalidad"):
                        v = votes[p["canon"]][f]
                        if v:
                            p[f] = v.most_common(1)[0][0]
                    if p["nacionalidad"] == "Mapuche":
                        p["pueblo"] = "Sí"
    apply()
    # Eliminación: en una celda con N personas y N valores sin orden, si se conoce el
    # valor de todas menos una (por otras apariciones), la restante recibe el sobrante.
    for _ in range(2):
        for r in records:
            for role in ROLES:
                done = set()
                for p in r[role]:
                    grp = p.get("_grp")
                    if not grp or id(grp) in done:
                        continue
                    done.add(id(grp))
                    pers = [q for q in grp if q["tipo"] == "persona"]
                    for f, vals in p["_amb"].items():
                        if len(vals) != len(pers):
                            continue
                        rest = list(vals)
                        unknown = []
                        for q in pers:
                            if q[f] != "Sin dato" and q[f] in rest:
                                rest.remove(q[f])
                            elif q[f] == "Sin dato":
                                unknown.append(q)
                        if len(unknown) == 1 and len(rest) == 1:
                            votes[unknown[0]["canon"]][f][rest[0]] += 1
        apply()


def load_overrides():
    """scripts/paises_override.csv: columnas «referencia» (texto contenido en la
    referencia o el título) y «pais». Permite al equipo corregir el país inferido."""
    path = os.path.join(HERE, "paises_override.csv")
    out = []
    if os.path.exists(path):
        with open(path, encoding="utf-8-sig", newline="") as f:
            for row in csv.DictReader(f):
                if row.get("referencia") and row.get("pais"):
                    out.append((N.key(row["referencia"]), row["pais"].strip()))
    return out


def main():
    os.makedirs(ORIG_OUT, exist_ok=True)
    for old in os.listdir(ORIG_OUT):
        os.remove(os.path.join(ORIG_OUT, old))
    records, faltantes, observaciones = [], [], []
    for periodo, fname, sheet, dl in SOURCES:
        path = os.path.join(SRC, fname)
        if not os.path.exists(path):
            print(f"!! No se encontró: {path}"); sys.exit(1)
        rows = read_sheet(path, sheet)
        for i, row in enumerate(rows[1:], start=2):
            row = (row + [""] * NCOLS)[:NCOLS]
            if not any(row) or all(N.is_null(x) for x in row):
                continue
            records.append(build_record(periodo, i, row))
        tf = read_sheet(path, "Textos faltantes") or []
        for row in tf[1:]:
            row = (row + ["", ""])[:2]
            if row[0].strip():
                faltantes.append({"periodo": periodo, "obra": N.clean(row[0]),
                                  "observacion": N.clean(row[1])})
        ob = read_sheet(path, "Observaciones") or []
        for row in ob:
            if row and row[0].strip():
                observaciones.append(re.sub(r"^\d+\.\s*", "", N.clean(row[0])))
        shutil.copy2(path, os.path.join(ORIG_OUT, dl))

    merges = unify_names(records)
    consolidate_identity(records)

    # país: correcciones manuales
    ov = load_overrides()
    for r in records:
        hay = N.key(r["referencia"] + " " + r["titulo"])
        for sub, pais in ov:
            if sub in hay:
                r["pais"], r["pais_evidencia"] = pais, "corrección manual"
                r["alcance"] = N.scope(pais, r["anio"])

    # Resumen por registro y rol: pueblo/género presentes (celda + personas resueltas)
    for r in records:
        cell = r.pop("_cell")
        r["resumen"] = {}
        for role in ROLES:
            ps = r[role]
            for p in ps:
                p.pop("raw", None); p.pop("_amb", None); p.pop("_grp", None)
            # Si todas las personas quedaron resueltas se usa su identidad consolidada;
            # si no, se suma lo que declara la celda (aunque no se sepa a quién corresponde).
            pers = [p for p in ps if p["tipo"] in ("persona", "anonimo")]
            pueblo = {p["pueblo"] for p in pers if p["pueblo"] in ("Sí", "No")}
            genero = {p["genero"] for p in pers if p["genero"] not in ("Sin dato", "No aplica")}
            if any(p["pueblo"] == "Sin dato" for p in pers):
                pueblo |= set(cell[role]["pueblo"])
            if any(p["genero"] == "Sin dato" for p in pers):
                genero |= set(cell[role]["genero"])
            if not any(p["tipo"] in ("persona", "anonimo") for p in ps):
                pueblo, genero = set(), set()
            r["resumen"][role] = {
                "pueblo": sorted(pueblo), "genero": sorted(genero),
                "inst": any(p["tipo"] == "institucion" for p in ps),
                "noesp": any(p["tipo"] == "no_especificado" for p in ps)}

    # ---- data.json
    with open(os.path.join(DATA_OUT, "data.json"), "w", encoding="utf-8") as f:
        json.dump(records, f, ensure_ascii=False, separators=(",", ":"))

    # ---- CSV plano
    names = lambda ps: " · ".join(dict.fromkeys(p["canon"] for p in ps))
    cols = ["id", "periodo", "anio", "titulo", "mandante", "pais", "alcance", "lengua_origen",
            "lengua_meta", "direccion", "formato", "orden", "alfabeto", "ambito",
            "generos", "autores", "colaboradores", "autores_textos_incorporados",
            "traductores", "otros_agentes_mediacion", "estatus_atribucion",
            "reedicion", "referencia"]
    with open(os.path.join(DATA_OUT, "az_rulpazugun.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f); w.writerow(cols)
        for r in records:
            j = lambda k: " · ".join(r[k])
            w.writerow([r["id"], r["periodo"], r["anio_raw"], r["titulo"], j("mandante"),
                        r["pais"], r["alcance"], j("lo"), j("lm"), r["direccion"],
                        j("formato"), j("orden"), j("alfabeto"), j("ambito"), j("generos"),
                        names(r["autores"]), names(r["colaboradores"]),
                        names(r["autores_textos"]), names(r["traductores"]),
                        names(r["otros_agentes"]), j("estatus"), r["reedicion"],
                        r["referencia"]])

    # ---- revisión de países (una fila por publicación)
    seen = set()
    with open(os.path.join(DATA_OUT, "revision_paises.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["periodo", "anio", "pais_inferido", "alcance", "evidencia", "referencia"])
        for r in sorted(records, key=lambda r: (r["pais"] == "Chile", r["anio"] or 0)):
            if r["pub"] in seen:
                continue
            seen.add(r["pub"])
            w.writerow([r["periodo"], r["anio_raw"], r["pais"], r["alcance"],
                        r["pais_evidencia"], r["referencia"] or r["titulo"]])
    with open(os.path.join(DATA_OUT, "revision_nombres.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f); w.writerow(["forma_en_planilla", "forma_unificada"])
        w.writerows(merges)

    # ---- meta.json
    def stats(rs):
        people = lambda role: {p["canon"] for r in rs for p in r[role] if p["tipo"] == "persona"}
        ys = [r["anio"] for r in rs if r["anio"]]
        return {"n_registros": len(rs), "n_publicaciones": len({r["pub"] for r in rs}),
                "n_autores": len(people("autores") | people("autores_textos")),
                "n_traductores": len(people("traductores")),
                "anio_min": min(ys) if ys else None, "anio_max": max(ys) if ys else None,
                "por_periodo": dict(Counter(r["periodo"] for r in rs))}
    chile = [r for r in records if r["alcance"] == "Chile"]
    meta = {"generado": datetime.datetime.now().isoformat(timespec="seconds"),
            "hito_fronteras": N.HITO_FRONTERAS, "periodos": PERIODOS,
            "chile": stats(chile), "todo": stats(records),
            "por_pais": dict(Counter(r["pais"] for r in records).most_common()),
            "descargas": [{"periodo": p, "archivo": dl} for p, _, _, dl in SOURCES],
            "textos_faltantes": faltantes, "observaciones": observaciones}
    with open(os.path.join(DATA_OUT, "meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)

    print("OK registros:", len(records), "| en Chile:", len(chile),
          "| fuera:", len(records) - len(chile))
    print("   por periodo:", meta["todo"]["por_periodo"])
    print("   publicaciones:", meta["todo"]["n_publicaciones"],
          "| autores:", meta["todo"]["n_autores"], "| traductores:", meta["todo"]["n_traductores"])
    print("   países:", meta["por_pais"])
    print("   fusiones de nombres:", len(merges), "| textos faltantes:", len(faltantes))


if __name__ == "__main__":
    main()
