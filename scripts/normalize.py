# -*- coding: utf-8 -*-
"""
normalize.py — Funciones puras de normalizacion para la BDD "Az Rulpazugun".
Implementa las reglas R1-R10 de propuesta_az_rulpazugun.md (seccion 3).

No lee ni escribe archivos: solo transforma valores. Los .xlsx NUNCA se modifican.
Las tablas de autoridad/mapeos estan embebidas aqui y son editables por el equipo.
"""
import re
import unicodedata

# ---------------------------------------------------------------------------
# Utilidades base
# ---------------------------------------------------------------------------

def strip_accents(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFKD", s)
                   if not unicodedata.combining(c))

def key(s: str) -> str:
    """Clave normalizada para comparar: minuscula, sin acentos, sin signos, colapsada."""
    s = strip_accents(str(s)).lower()
    s = s.replace("¿", " ").replace("?", " ")
    s = re.sub(r"[_]+", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s

_NULL_TOKENS = {"", "x", "xx", "?", "-", "s/d", "sd", "n/a", "na"}

def is_null(v) -> bool:
    """R1: 'x' minuscula y variantes = ausencia de dato."""
    if v is None:
        return True
    t = str(v).strip().strip("/").strip()
    t = re.sub(r"\s+", " ", t)
    return key(t) in _NULL_TOKENS

def clean(v) -> str:
    if v is None:
        return ""
    return re.sub(r"\s+", " ", str(v).replace("\n", " ").replace("_", " ")).strip().strip("/").strip()

def split_multi(v):
    """R2: divide celda multivalor por '/' o salto de línea, descarta nulos, trim.
    (En el Excel varios autores/agentes se separan con saltos de línea dentro de una celda.)"""
    if v is None:
        return []
    parts = re.split(r"\s*[/\n]+\s*", str(v))
    out = []
    for p in parts:
        p = re.sub(r"\s+", " ", p).strip()
        if p and not is_null(p):
            out.append(p)
    return out

# ---------------------------------------------------------------------------
# R4: Año
# ---------------------------------------------------------------------------

def parse_year(v):
    """Devuelve (anio:int|None, raw:str).
    Si hay año entre corchetes [YYYY] = año ORIGINAL de la obra, se prefiere
    (evita datar un texto colonial por su reedición moderna, p.ej. '[1875] 2002').
    Si no, se usa el PRIMER año de 4 dígitos (inicio de rango como '1895-1897')."""
    raw = clean(v)
    brackets = re.findall(r"\[\s*(1[5-9]\d\d|20\d\d)\s*\]", raw)
    if brackets:
        return int(brackets[0]), raw
    yrs = re.findall(r"(1[5-9]\d\d|20\d\d)", raw)
    if not yrs:
        return None, raw
    return int(yrs[0]), raw

def decade(y):
    return (y // 10) * 10 if y else None

def century(y):
    return (y // 100) + 1 if y else None

# ---------------------------------------------------------------------------
# Normalizacion de lenguas y direccion (R6, R7)
# ---------------------------------------------------------------------------

LANG_MAP = {
    "map": "Mapuzungun", "mapu": "Mapuzungun", "mapuche": "Mapuzungun",
    "esp": "Español", "es": "Español", "castellano": "Español",
    "ingl": "Inglés", "ing": "Inglés", "en": "Inglés",
    "alem": "Alemán", "al": "Alemán", "de": "Alemán",
    "it": "Italiano", "ital": "Italiano",
    "lat": "Latín",
    "fr": "Francés", "franc": "Francés",
    "otra": "Otra",
}

def norm_langs(v):
    """Devuelve lista de lenguas normalizadas presentes en la celda."""
    out = []
    for tok in re.split(r"[\/\-,]", str(v or "")):
        k = key(tok)
        if not k or k in _NULL_TOKENS:
            continue
        out.append(LANG_MAP.get(k, tok.strip().title()))
    # dedup preservando orden
    seen, res = set(), []
    for x in out:
        if x not in seen:
            seen.add(x); res.append(x)
    return res

def has_map(langs):
    return any("Mapuzungun" in l for l in langs)

def direction(lo, lm):
    """R7: 'hacia' (otra->MAP), 'desde' (MAP->otra), 'mixto', 'sin dato'."""
    lo_l, lm_l = norm_langs(lo), norm_langs(lm)
    if is_null(lo) and is_null(lm):
        return "Sin dato"
    mo, mm = has_map(lo_l), has_map(lm_l)
    if mo and mm:
        return "Mixto"
    if mm and not mo:
        return "Hacia el mapuzungun"
    if mo and not mm:
        return "Desde el mapuzungun"
    return "Sin dato"

# ---------------------------------------------------------------------------
# Formatos bilingues (R6)
# ---------------------------------------------------------------------------

FORMAT_LABELS = {
    "pg_enf": "Páginas enfrentadas", "p_enf": "Páginas enfrentadas",
    "pg_cons": "Páginas consecutivas",
    "inter": "Interlineal", "inter_2": "Interlineal (doble versión)",
    "d_col": "Doble columna", "t_col": "Triple columna",
    "p_cons": "Párrafos consecutivos", "tx_cons": "Textos consecutivos",
    "ind": "Versiones independientes", "ind_junt": "Independientes (juntas)",
    "gl_mg": "Glosa al margen", "mult": "Múltiple", "otro": "Otro",
}

def _fmt_key(t):
    return key(t).replace(" ", "_")

def norm_formats(v):
    out = []
    for p in split_multi(v):
        toks = re.split(r"\s+", p.strip())
        codekeys = [_fmt_key(t) for t in toks]
        if len(toks) > 1 and all(ck in FORMAT_LABELS for ck in codekeys):
            # combo de códigos separados por espacio (p.ej. "INTER P_CONS")
            for ck in codekeys:
                out.append(FORMAT_LABELS[ck])
        else:
            k = _fmt_key(p)
            out.append(FORMAT_LABELS.get(k, FORMAT_LABELS.get(key(p), p)))
    # dedup preservando orden
    seen, res = set(), []
    for x in out:
        if x not in seen:
            seen.add(x); res.append(x)
    return res

# ---------------------------------------------------------------------------
# Ambito (R6)
# ---------------------------------------------------------------------------

def norm_ambito(v):
    out = []
    for p in split_multi(v):
        k = key(p)
        if k in _NULL_TOKENS:
            continue
        if "relig" in k:
            out.append("Religioso")
        elif "litera" in k:
            out.append("Literario")
        elif "lingu" in k or "linguistic" in k:
            out.append("Lingüístico")
        elif "etnog" in k or "entog" in k:
            out.append("Etnográfico")
        elif "referenc" in k:
            out.append("Referencial-personal")
        elif "histor" in k or "militar" in k:
            out.append("Histórico-militar")
        elif "educ" in k:
            out.append("Educativo")
        else:
            out.append(p.capitalize())
    # dedup
    seen, res = set(), []
    for x in out:
        if x not in seen:
            seen.add(x); res.append(x)
    return res

# ---------------------------------------------------------------------------
# Grafemario
# ---------------------------------------------------------------------------

def norm_grafemario(v):
    k = key(v)
    if k in _NULL_TOKENS:
        return "Sin dato"
    if "propio" in k:
        return "Propio"
    if "fonolog" in k:
        return "Fonológico"
    if "amu" in k or "unificado" in k:
        return "Alfabeto Mapuche Unificado"
    if "rag" in k:
        return "Ragileo"
    if "azum" in k:
        return "Azümchefe"
    return clean(v).capitalize()

# ---------------------------------------------------------------------------
# Genero discursivo — taxonomia de 2 niveles (R8)
# ---------------------------------------------------------------------------

# macro-categoria por token normalizado (subcadena)
_GENRE_RULES = [
    ("Tradición oral mapuche", [
        "ul", "ulkantun", "epew", "nutram", "nutramkan", "wewpin", "pewma",
        "perimontun", "gulam", "pentukun", "pentukuwun", "gillatun", "gillatu",
        "genpin", "imprecacion", "lamentacion", "kimel zugu", "cuento de animales",
        "gillatu", "wewpin",
    ]),
    ("Religioso-doctrinal", [
        "oracion", "catecismo", "catecismol", "confesionario", "doctrina",
        "doctrinal", "profesion de fe", "platica", "examen doctrinal",
        "texto biblico", "cantico", "sermon", "sacramento", "exequia", "himno",
        "liturgic", "instruccion biblica", "catequetic", "leyenda de imagen",
        "fe", "cantico religioso",
    ]),
    ("Literario", [
        "poema", "poesia", "cuento", "leyenda", "copla", "narracion",
        "descripcion", "proverbio", "refran",
    ]),
    ("Lingüístico-didáctico", [
        "elicitad", "frase", "dialogo", "lista", "kimeltuwun",
    ]),
    ("Documental", [
        "carta", "discurso", "guion", "manual",
    ]),
]

# glosas de terminos mapuche (VALIDAR con el equipo)
GENRE_GLOSS = {
    "ul": "canto / poema",
    "ulkantun": "canto",
    "epew": "relato o fábula",
    "nutram": "conversación, relato",
    "nutramkan": "conversación narrativa",
    "wewpin": "oratoria ceremonial",
    "pewma": "sueño",
    "perimontun": "visión",
    "gulam": "consejo",
    "pentukun": "saludo protocolar",
    "pentukuwun": "saludo protocolar",
    "gillatun": "rogativa",
    "gillatu": "rogativa",
}

def macro_genre(raw):
    k = key(raw)
    for macro, toks in _GENRE_RULES:
        for t in toks:
            if t in k:
                return macro
    return "Otro / sin clasificar"

def norm_genre_item(raw):
    incierto = "?" in str(raw) or "¿" in str(raw)
    base = clean(re.sub(r"[¿?]", "", str(raw)))
    k = key(base)
    gloss = None
    for token, g in GENRE_GLOSS.items():
        if k == token or k.startswith(token + " ") or (token in k and len(token) > 3):
            gloss = g
            break
    return {
        "raw": base,
        "macro": macro_genre(base),
        "incierto": incierto,
        "gloss": gloss,
    }

def norm_generos(v):
    return [norm_genre_item(p) for p in split_multi(v)]

# ---------------------------------------------------------------------------
# Atributos de persona (R10)
# ---------------------------------------------------------------------------

def norm_pueblo(v):
    k = key(v)
    if k in _NULL_TOKENS:
        return "Sin dato"
    if k.startswith("si"):
        return "Sí"
    if k.startswith("no"):
        return "No"
    if "otro" in k:
        return "Otro"
    return "Sin dato"

def norm_genero(v):
    k = key(v)
    if k in _NULL_TOKENS:
        return "Sin dato"
    if "masc" in k:
        return "Masculino"
    if "fem" in k:
        return "Femenino"
    if "otro" in k:
        return "Otro"
    return "Sin dato"

def norm_nacionalidad(v):
    if is_null(v):
        return "Sin dato"
    return clean(v)

def norm_estatus(v):
    k = key(v)
    if k in _NULL_TOKENS:
        return "Sin dato"
    if "declarad" in k:
        return "Declarada"
    if "documentad" in k:
        return "Documentada"
    if "inferid" in k:
        return "Inferida"
    if "presumib" in k:
        return "Presumible"
    return "Sin dato"

# ---------------------------------------------------------------------------
# R3: Tabla de autoridad de nombres (personas / instituciones / anonimos)
# ---------------------------------------------------------------------------
# Cada entrada: (canon, tipo, [subcadenas-clave], pueblo, nacionalidad)
# tipo: "persona" | "institucion" | "colectivo_anonimo"
AUTHORITIES = [
    ("Félix José de Augusta", "persona", ["augusta"], "No", "Alemana"),
    ("Andrés Febrés", "persona", ["febres"], "No", "Española"),
    ("Rodolfo Lenz", "persona", ["lenz"], "No", "Alemana"),
    ("Tomás Guevara", "persona", ["guevara"], "No", "Chilena"),
    ("Luis de Valdivia", "persona", ["valdivia"], "No", "Española"),
    ("Domenico Milanesio", "persona", ["milanesio"], "No", "Italiana"),
    ("Ernesto Wilhelm de Moesbach", "persona", ["moesbach"], "No", "Alemana"),
    ("Sebastián Englert", "persona", ["englert"], "No", "Alemana"),
    ("Sigifredo de Fraunhäusl", "persona", ["fraunhaeusl", "fraunhausl"], "No", "Alemana"),
    ("Manuel Manquilef", "persona", ["manquilef"], "Sí", "Mapuche"),
    ("Martín Alonqueo", "persona", ["alonqueo"], "Sí", "Mapuche"),
    ("Sebastián Queupul Quintremil", "persona", ["queupul"], "Sí", "Mapuche"),
    ("Pascual Painemilla Ñamkucheu", "persona", ["painemilla"], "Sí", "Mapuche"),
    ("Pascual Coña", "persona", ["pascual cona", "cona"], "Sí", "Mapuche"),
    ("Federico Barbará", "persona", ["barbara"], "No", "Argentina"),
    ("Juan Mariano Larsen", "persona", ["larsen"], "No", "Argentina"),
    ("Antonio Hernández Calzada", "persona", ["hernandez calzada"], "No", "Española"),
    ("Thomas Falkner", "persona", ["falkner"], "No", "Inglesa"),
    ("Bernardo de Havestadt", "persona", ["havestadt"], "No", "Alemana"),
    ("José María Salvaire", "persona", ["salvaire"], "No", "Francesa"),
    ("Alejandro Cañas Pinochet", "persona", ["canas pinochet", "cañas"], "No", "Chilena"),
    ("Rodolfo Casamiquela", "persona", ["casamiquela"], "No", "Argentina"),
    ("Perla Golbert", "persona", ["golbert"], "No", "Argentina"),
    ("Samuel Lillo", "persona", ["samuel lillo"], "No", "Chilena"),
    ("Juan de Dios Curilem", "persona", ["curilem"], "Sí", "Mapuche"),
    ("Francisco Núñez de Pineda y Bascuñán", "persona", ["nunez de pineda", "bascunan"], "No", "Chilena"),
    ("Blas de Ayesa", "persona", ["ayesa"], "No", "Española"),
    ("Serviliano Orbanel", "persona", ["orbanel"], "No", "Sin dato"),
    ("Pablo Emiliano Savino", "persona", ["savino"], "No", "Italiana"),
    ("José Pablo Birot", "persona", ["birot"], "No", "Francesa"),
    ("Misión Araucana", "institucion", ["mision araucana"], "Sin dato", "Sin dato"),
    ("Compañía de Jesús", "institucion", ["compania de jesus", "jesus"], "Sin dato", "Sin dato"),
    ("Congregación salesiana", "institucion", ["salesian"], "Sin dato", "Sin dato"),
    ("Orden lazarista", "institucion", ["lazarist"], "Sin dato", "Sin dato"),
    ("Congregación de las Hermanas de la Providencia", "institucion",
     ["hermanas de la providencia", "providencia"], "Sin dato", "Sin dato"),
]

_ANON_MARKERS = ["sin identificar", "no identificad", "coproductores mapuche",
                 "sin individualizar", "mapuche no identificados"]
_INST_MARKERS = ["mision", "compania", "congregacion", "orden ", "iglesia", "revista",
                 "imprenta", "gobierno", "sociedad", "universidad", "colegio",
                 "escuela", "anales", "tipografia", "editorial", "prefectura"]

def classify_name(raw):
    """Devuelve dict {raw, canon, tipo, pueblo_auth, nacion_auth}. R3."""
    base = clean(raw)
    k = key(base)
    # anonimos primero
    for m in _ANON_MARKERS:
        if m in k:
            return {"raw": base, "canon": "Mapuche sin identificar",
                    "tipo": "colectivo_anonimo", "pueblo_auth": "Sí", "nacion_auth": "Mapuche"}
    # autoridades conocidas
    for canon, tipo, subs, pueblo, nacion in AUTHORITIES:
        for s in subs:
            if s in k:
                return {"raw": base, "canon": canon, "tipo": tipo,
                        "pueblo_auth": pueblo, "nacion_auth": nacion}
    # heuristica institucion
    for m in _INST_MARKERS:
        if m in k:
            return {"raw": base, "canon": base, "tipo": "institucion",
                    "pueblo_auth": "Sin dato", "nacion_auth": "Sin dato"}
    return {"raw": base, "canon": base, "tipo": "persona",
            "pueblo_auth": None, "nacion_auth": None}

def build_people(cell, pueblo_col, genero_col, nacion_col, estatus_col=None):
    """Explota una celda de personas + sus atributos de columna pareada (R2+R3+R10).

    Para PERSONAS/COLECTIVOS conocidos (en la tabla de autoridad) la identidad
    (pueblo, nacionalidad) prima desde la autoridad: es un dato de identidad, no de
    fila, y la celda pareada aplica a todas las personas de la celda (ruidoso).
    Para personas no catalogadas se usa el valor de la celda."""
    people = []
    pueblo_cell = norm_pueblo(pueblo_col)
    genero = norm_genero(genero_col)
    nacion_cell = norm_nacionalidad(nacion_col)
    estatus = norm_estatus(estatus_col) if estatus_col is not None else None
    for name in split_multi(cell):
        info = classify_name(name)
        pueblo = info["pueblo_auth"] if info["pueblo_auth"] is not None else pueblo_cell
        nacion = info["nacion_auth"] if info["nacion_auth"] is not None else nacion_cell
        people.append({
            "raw": info["raw"],
            "canon": info["canon"],
            "tipo": info["tipo"],
            "pueblo": pueblo,
            "genero": genero,
            "nacionalidad": nacion,
            "estatus": estatus,
        })
    return people
