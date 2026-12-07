# -*- coding: utf-8 -*-
"""
normalize.py — Funciones puras de normalización para las BDD "Az rulpazugun".

No lee ni escribe archivos: solo transforma valores. Las planillas NUNCA se modifican.
Las tablas de mapeo están aquí y son editables por el equipo.

Reglas principales
  R1  "x", "X", vacío, "No esp." = ausencia de dato.
  R2  Celdas multivalor: un valor por línea (salto de línea dentro de la celda).
  R3  Línea de guiones bajos "_____" dentro de una celda = separador de GRUPOS
      (columnas de «otros agentes de mediación»): lo que está antes de la línea en una
      columna se corresponde con lo que está antes de la línea en las columnas vecinas.
  R4  Atributos de persona (nacionalidad, pueblo, género): si la celda tiene tantas
      líneas como personas, se asignan una a una; si tiene un solo valor, vale para
      todas; si no calza, queda «Sin dato» y se resuelve por consolidación (R5).
  R5  Consolidación: la identidad de una persona (pueblo, género, nacionalidad) se fija
      por mayoría entre todas sus apariciones en las tres bases.
  R6  Unificación de nombres: sin tildes/mayúsculas, sin paréntesis de rol, variantes
      abreviadas («Jaime Huenún» → «Jaime Huenún Villa») y erratas de una letra.
  R7  País de publicación: se infiere de la referencia bibliográfica (ver detect_country)
      o se toma de scripts/paises_override.csv. Antes de 1816 todo se considera dentro
      del ámbito «Chile» (aún no existían las fronteras actuales).
"""
import re
import unicodedata

# ---------------------------------------------------------------------------
# Utilidades base
# ---------------------------------------------------------------------------

def strip_accents(s):
    return "".join(c for c in unicodedata.normalize("NFKD", str(s))
                   if not unicodedata.combining(c))

def key(s):
    """Clave para comparar: minúsculas, sin tildes, espacios colapsados."""
    s = strip_accents(s).lower()
    s = re.sub(r"[_]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()

_NULL = {"", "x", "xx", "?", "-", "s/d", "sd", "n/a", "na", "no esp.", "no esp",
         "sin dato", "none"}

def is_null(v):
    if v is None:
        return True
    return key(str(v).strip().strip("/")) in _NULL

def clean(v):
    """Texto en una línea, sin guiones bajos de separación."""
    if v is None:
        return ""
    s = re.sub(r"_{3,}", " — ", str(v))
    s = re.sub(r"\s+", " ", s.replace("\n", " ")).strip()
    return "" if is_null(s) else s

def lines(v):
    """R2: valores de una celda, uno por línea."""
    if v is None:
        return []
    out = []
    for p in str(v).split("\n"):
        p = re.sub(r"\s+", " ", p).strip()
        if p and not is_null(p):
            out.append(p)
    return out

def groups(v):
    """R3: divide una celda en grupos separados por una línea de guiones bajos."""
    return [g for g in re.split(r"_{3,}", str(v or ""))]

def dedup(seq):
    seen, res = set(), []
    for x in seq:
        if x not in seen:
            seen.add(x); res.append(x)
    return res

# ---------------------------------------------------------------------------
# Año
# ---------------------------------------------------------------------------

def parse_year(v):
    """(anio:int|None, raw). «[1673] 1863» → 1673 (año original entre corchetes);
    «1895-1897» → 1895 (inicio del rango)."""
    raw = clean(v)
    raw = re.sub(r"\.0$", "", raw)
    br = re.findall(r"\[\s*(1[5-9]\d\d|20\d\d)\s*\]", raw)
    if br:
        return int(br[0]), raw
    ys = re.findall(r"(1[5-9]\d\d|20\d\d)", raw)
    return (int(ys[0]) if ys else None), raw

def decade(y):
    return (y // 10) * 10 if y else None

# ---------------------------------------------------------------------------
# Lenguas y dirección
# ---------------------------------------------------------------------------

LANG_MAP = {
    "map": "Mapuzugun", "esp": "Español", "cast": "Español",
    "ingl": "Inglés", "ing": "Inglés", "eng": "Inglés",
    "alem": "Alemán", "it": "Italiano", "lat": "Latín",
    "gall": "Gallego", "bra": "Portugués", "port": "Portugués", "fr": "Francés",
    "indet": "Indeterminada", "idet": "Indeterminada",
}
LANG_CODE = {"Mapuzugun": "MAP", "Español": "ESP", "Inglés": "INGL", "Alemán": "ALEM",
             "Italiano": "IT", "Latín": "LAT", "Gallego": "GALL", "Portugués": "PORT",
             "Francés": "FR", "Indeterminada": "INDET"}

def norm_langs(v):
    out = []
    for tok in re.split(r"[\/\-,\s]+", str(v or "")):
        k = key(tok)
        if not k or k in _NULL:
            continue
        out.append(LANG_MAP.get(k, tok.strip().title()))
    return dedup(out)

def direction(lo, lm):
    """Dirección de la traducción respecto del mapuzugun."""
    mo, mm = "Mapuzugun" in lo, "Mapuzugun" in lm
    if mo and mm:
        return "Ambas direcciones"
    if mm:
        return "Hacia el mapuzugun"
    if mo:
        return "Desde el mapuzugun"
    if "Indeterminada" in lo or "Indeterminada" in lm:
        return "Indeterminada"
    return "Sin dato"

def norm_orden(v):
    """Orden de presentación de las lenguas → lista de secuencias de códigos."""
    out = []
    for p in lines(v):
        if key(p) in ("indet", "idet"):
            continue
        seq = [LANG_CODE.get(l, l) for l in norm_langs(p)]
        if seq:
            out.append("-".join(seq))
    return dedup(out)

def first_language(orden):
    firsts = dedup(o.split("-")[0] for o in orden)
    if not firsts:
        return "Sin dato"
    if len(firsts) > 1:
        return "Alterna"
    return {"MAP": "Mapuzugun primero", "ESP": "Español primero"}.get(
        firsts[0], "Otra lengua primero")

# ---------------------------------------------------------------------------
# Formato de presentación de las lenguas
# ---------------------------------------------------------------------------

FORMAT_LABELS = {
    "tx_cons": "Textos consecutivos",
    "p_cons": "Párrafos consecutivos",
    "pg_enf": "Páginas enfrentadas",
    "pg_cons": "Páginas consecutivas",
    "col": "Columnas", "d_col": "Columnas", "t_col": "Columnas",
    "inter": "Interlineal",
    "gl_mg": "Glosa marginal",
    "ind": "Independiente",
    "ind_junt": "Independientes juntas",
    "e_cons": "Enunciados consecutivos",
    "u_cons": "Enunciados consecutivos",   # se asume variante de E_CONS (validar)
}

def norm_formats(v):
    out = []
    for p in lines(v):
        for tok in re.split(r"\s+", p):
            out.append(FORMAT_LABELS.get(tok.lower(), tok))
    return dedup(out)

# ---------------------------------------------------------------------------
# Alfabeto / sistema de escritura del mapuzugun
# ---------------------------------------------------------------------------

def norm_alfabeto(v):
    out = []
    for p in lines(v):
        k = key(p)
        hit = []
        if "rag" in k: hit.append("Ragileo")
        if "amu" in k or "unificado" in k: hit.append("Alfabeto Mapuche Unificado")
        if "azum" in k: hit.append("Azümchefe")
        if "ilv" in k: hit.append("ILV")
        if "propio" in k: hit.append("Propio")
        if "fonolog" in k: hit.append("Fonológico")
        if "fonetic" in k: hit.append("Fonético")
        if k == "otro": hit.append("Otro")
        out.extend(hit)          # valores no reconocidos (errores de digitación) se omiten
    return dedup(out)

# ---------------------------------------------------------------------------
# Ámbito
# ---------------------------------------------------------------------------

_AMBITO_RULES = [
    ("tradicional", "Tradicional mapuche"), ("mapuche", "Tradicional mapuche"),
    ("relig", "Religioso"), ("litera", "Literario"), ("editorial", "Editorial"),
    ("educ", "Educativo"), ("jurid", "Jurídico"), ("linguist", "Lingüístico"),
    ("lexicog", "Lingüístico"), ("memoria", "Memoria"), ("personal", "Personal"),
    ("etnog", "Etnográfico"), ("histor", "Histórico"), ("academ", "Académico"),
    ("salud", "Salud"), ("music", "Música"), ("period", "Periodístico"),
    ("ambient", "Medioambiental"), ("turism", "Turismo"), ("patrim", "Patrimonial"),
    ("plater", "Patrimonial"), ("sociocult", "Sociocultural"),
]
# valores de género discursivo digitados por error en la columna Ámbito
_AMBITO_FROM_GENRE = {"texto biblico": "Religioso", "profesion de fe": "Religioso",
                      "oracion": "Religioso"}

def norm_ambito(v):
    s = str(v or "")
    # «Tradicional\nmapuche» viene partido en dos líneas en algunas celdas
    s = re.sub(r"(?i)(tradi\w*)\s+(mapuche)", r"\1 \2", s)
    s = re.sub(r"(?i)(mapuche)\s+(tradicional)", r"\1 \2", s)
    out = []
    for p in lines(s):
        k = key(p)
        if k in _AMBITO_FROM_GENRE:
            out.append(_AMBITO_FROM_GENRE[k]); continue
        for sub, lab in _AMBITO_RULES:
            if sub in k:
                out.append(lab); break
        else:
            out.append(p[:1].upper() + p[1:])
    return dedup(out)

# ---------------------------------------------------------------------------
# Género discursivo
# ---------------------------------------------------------------------------

_GENRE_ALIAS = {
    "nutram": "Nütxam", "nutxam": "Nütxam", "ngutram": "Nütxam", "gutxam": "Nütxam",
    "nutramkan": "Nütxamkan", "nutxamkan": "Nütxamkan",
    "ul": "Ül", "ulkantun": "Ül", "epew": "Epew", "epeu": "Epew",
    "poesia": "Poesía", "poema": "Poesía", "poemas": "Poesía",
    "cuento": "Cuento", "cuentos": "Cuento",
    "gillatun": "Gillatu", "ngillatun": "Gillatu", "gillatu": "Gillatu",
    "ngulam": "Gülam", "gulam": "Gülam",
    "weupin": "Wewpin", "wewpin": "Wewpin", "weupitun": "Wewpin",
    "cantico": "Cántico", "canticos": "Cántico",
    "oraciones": "Oraciones", "oracion": "Oración",
    "refran": "Refrán", "adivinanzas": "Adivinanza",
    "cotraportada": "Contraportada", "contraportada de libro": "Contraportada",
    "texto de contraportada": "Contraportada", "solapa de contraportada": "Solapa",
    "epigrafes": "Epígrafe", "epigrafe poesia": "Epígrafe",
    "dedicatoria de libro": "Dedicatoria", "indice de libro": "Índice",
    "sitematizacion de conocimientos tradicionales":
        "Sistematización de conocimientos tradicionales",
}

def norm_generos(v):
    out = []
    for p in lines(v):
        p = re.sub(r"[¿?]", "", p).strip(" .;,")
        if not p:
            continue
        k = key(p)
        out.append(_GENRE_ALIAS.get(k, p[:1].upper() + p[1:]))
    return dedup(out)

# ---------------------------------------------------------------------------
# Atributos de persona
# ---------------------------------------------------------------------------

def norm_pueblo(v):
    k = key(v)
    if k.startswith("si") or k == "mapuche":
        return "Sí"
    if k.startswith("no") and not k.startswith("no esp"):
        return "No"
    return "Sin dato"

def norm_genero(v):
    k = key(v)
    if "no bin" in k:
        return "No binario"
    if "masc" in k:
        return "Masculino"
    if "fem" in k:
        return "Femenino"
    return "Sin dato"

_NAC_FIX = {"canadiende": "Canadiense", "estaunidense": "Estadounidense",
            "austriaca": "Austríaca", "chilena": "Chilena"}

def norm_nacionalidad(v):
    k = key(v)
    if k in _NULL or k in ("indet", "idet"):
        return "Sin dato"
    return _NAC_FIX.get(k, clean(v)[:1].upper() + clean(v)[1:])

ESTATUS_ORDER = ["Declarada", "Documentada en fuente externa", "Inferida", "Presumible"]

def norm_estatus(v):
    k = key(v)
    if "declarad" in k: return "Declarada"
    if "documentad" in k: return "Documentada en fuente externa"
    if "inferid" in k: return "Inferida"
    if "presumib" in k: return "Presumible"
    return "Sin dato"

def attr_list(cell, n, fn, split_groups=False):
    """R4: devuelve n valores normalizados alineados con n personas."""
    vals = [fn(x) for x in lines(cell)]
    if len(vals) == n:
        return vals
    if len(vals) == 1:
        return vals * n
    if len(set(vals)) == 1 and vals:
        return [vals[0]] * n
    return ["Sin dato"] * n

# ---------------------------------------------------------------------------
# Nombres de personas e instituciones
# ---------------------------------------------------------------------------

_ANON = ["sin identificar", "no identificad", "sin individualizar", "hermano de una machi",
         "hijos de carmen"]
_UNSPEC = {"no especificado", "sin autor", "autor indeterminado", "indet", "idet",
           "no especificada"}
_INST = ["mision ", "compania", "congregacion", "orden ", "iglesia", "revista", "imprenta",
         "gobierno", "sociedad", "universidad", "colegio", "escuela", "editorial",
         "ministerio", "servicio nacional", "instituto", "fundacion", "corporacion",
         "consejo", "convencion", "comision", "organizacion", "oficina", "academia",
         "asociacion", "asamblea", "centro ", "corte ", "junta ", "unicef", "sodecam",
         "consultores", "watch", "naciones unidas", "equipo", "planeta sostenible",
         "ahora nos toca", "cultural survival", "traductores particulares", "alumn",
         "colegiales", "hijos de", "hermano de"]

# Alias manuales (clave sin tildes → forma canónica). Añadir aquí nuevas variantes.
ALIASES = {
    "felix de augusta": "Félix José de Augusta",
    "bernardo de havestadt": "Bernardo Havestadt",
    "alejando canas pinochet": "Alejandro Cañas Pinochet",
    "asalberto salas": "Adalberto Salas",
    "sebastan englert": "Sebastián Englert",
    "elisa loncon antileo": "Elisa Loncon Antileo",
    "elisa loncon": "Elisa Loncon Antileo",
    "elicrura chihuailaf": "Elicura Chihuailaf Nahuelpán",
    "elicura chiuailaf": "Elicura Chihuailaf Nahuelpán",
    "elicura chihuailaf": "Elicura Chihuailaf Nahuelpán",
    "elicura chihuailaf najuelpan": "Elicura Chihuailaf Nahuelpán",
    "manuel mankelef": "Manuel Manquilef",
    "necul painemal, n": "Necul Painemal Morales",
    "necul painemal": "Necul Painemal Morales",
    "pascual sagundo painemilla": "Pascual Segundo Painemilla Ñamkucheu",
    "pascual segundo painemilla": "Pascual Segundo Painemilla Ñamkucheu",
    "calvun": "Calvun (Segundo Jara)",
    "juan calvun": "Calvun (Segundo Jara)",
    "anselmo ragileo": "Anselmo Raguileo Lincopil",
    "anselmo raguileo": "Anselmo Raguileo Lincopil",
    "ineke smeet": "Ineke Smeets",
    "marissa malvestitti": "Marisa Malvestitti",
    "jaqueline caniguan": "Jacqueline Caniguan",
    "nevenka cayullan": "Nevenca Cayullán",
    "josuke kuramochi": "Yosuke Kuramochi",
    "cristian antullangka": "Cristian Antillanca",
    "manuel manquepi ayul": "Manuel Manquepi Cayul",
    "rodolfopainemal quidel": "Rodolfo Painemal Quidel",
    "rodolfo painemal": "Rodolfo Painemal Quidel",
    "juan hecto painequeo paillan": "Juan Héctor Painequeo Paillán",
    "hector painequeo paillan": "Juan Héctor Painequeo Paillán",
    "hector painequeo": "Juan Héctor Painequeo Paillán",
    "domigo weitra": "Domingo Weitra",
    "domigo segundo wenunamko": "Domingo Segundo Wenuñamko",
    "roxana miranda": "Roxana Miranda Rupailaf",
    "roxana mirand rupailaf": "Roxana Miranda Rupailaf",
    "jose pererira canio": "José Pereira Canio",
    "fundacion pehuen": "Fundación Pehuén",
    "organizacion de las naciones unidad": "Organización de las Naciones Unidas",
    "ministerio de educacion de chile, programa de educacion intercultural bilingue":
        "Ministerio de Educación, Programa de Educación Intercultural Bilingüe",
    "watchtower bible and tract society of new york":
        "Watch Tower Bible and Tract Society",
    "watch tower bible and tract society of pennsylvania":
        "Watch Tower Bible and Tract Society",
    "coproductor(es) mapuche sin identificar": "Mapuche sin identificar",
}

_ROLE_PAREN = re.compile(
    r"\((ed\.?|editor|editora|compilador|compiladora|coordinador|coordinadora|"
    r"autotraducci[oó]n|selecci[oó]n de textos|editor de textos[^)]*|[^)]*presb[^)]*|"
    r"[^)]*bachiller[^)]*|obispo[^)]*|director[^)]*|machi)\)\.?", re.I)

# Celdas con varios nombres en una misma línea (sin separador reconocible)
MANUAL_SPLIT = {
    "rosendo huisca melinao manuel loncornil conuenao":
        ["Rosendo Huisca Melinao", "Manuel Loncomil Coñuenao"],
    "mauricio ascencio zuniga cristian rodriguez dominguez":
        ["Mauricio Ascencio Zúñiga", "Cristian Rodríguez Domínguez"],
    "lucia golluscio fernando fischman diana lenton florencia palazuelos":
        ["Lucía Golluscio", "Fernando Fischman", "Diana Lenton", "Florencia Palazuelos"],
    "maria de la luz marques, rukmini becerra":
        ["María de la Luz Marqués", "Rukmini Becerra"],
    "manchileo, k. y painequeo j. y roa, c.":
        ["Manchileo, K.", "Painequeo, J.", "Roa, C."],
}

def split_names(cell):
    """Divide una celda de personas en [(nombre, rol|None)]."""
    out = []
    for ln in lines(cell):
        rol = None
        if key(ln) in MANUAL_SPLIT:
            out += [(n, None) for n in MANUAL_SPLIT[key(ln)]]
            continue
        if len(ln) > 110 and ". " in ln and ln.count(",") < 6 and ":" not in ln:
            out.append((ln, None))      # frase explicativa: classify_name la trata como nota
            continue
        # «Rol descriptivo: Nombre A, Nombre B y Nombre C»
        m = re.match(r"^(.{15,}?):\s*(.+)$", ln)
        if m:
            rol, ln = m.group(1).strip(), m.group(2)
            parts = re.split(r",\s*(?![^()]*\))|\s+y\s+", ln)
        elif ln.count(",") >= 3 and not any(t in key(ln) for t in
                                            ("ministerio", "fundacion", "unicef")):
            parts = re.split(r",\s*|\s+y\s+(?=[A-ZÁÉÍÓÚÑ])", ln)
        elif re.fullmatch(r"[^,]+ [^,]+ [^,]+, [^,]+ [^,]+ [^,]+", ln) and not any(
                t in key(ln) for t in _INST):
            parts = ln.split(", ")          # «Nombre Ap Ap, Nombre Ap Ap»
        else:
            parts = [ln]
        for p in parts:
            p = p.strip(" .;")
            r2 = rol
            mm = _ROLE_PAREN.search(p)
            if mm:
                r2 = r2 or mm.group(1).strip(" .").capitalize()
                p = _ROLE_PAREN.sub("", p).strip(" .;")
            if p and not is_null(p):
                out.append((p, r2))
    return out

def classify_name(raw):
    """→ (canon_provisional, tipo). tipo: persona | institucion | anonimo | no_especificado"""
    base = re.sub(r"\s+", " ", raw).strip()
    k = key(base)
    if k in _UNSPEC:
        return "No especificado", "no_especificado"
    if len(base) > 110 and ". " in base:           # frase explicativa, no un nombre
        return None, "nota"
    if k in ALIASES:
        base = ALIASES[k]; k = key(base)
    for m in _ANON:
        if m in k:
            return "Mapuche sin identificar", "anonimo"
    for m in _INST:
        if m in k + " " or k.startswith(m.strip()):
            return base, "institucion"
    return base, "persona"

# ---------------------------------------------------------------------------
# País de publicación (R7)
# ---------------------------------------------------------------------------

HITO_FRONTERAS = 1816

# (país, [marcadores en la referencia/mandante, sin tildes y en minúsculas])
_COUNTRY_RULES = [
    ("Argentina", ["buenos aires", "viedma", "sarmiento:", "esquel", "rio negro",
                   "rio nagro", "la plata", "bariloche", "neuquen", "bahia blanca",
                   "unrn", "museo mitre", "fundacion ameghino", "universidad de buenos",
                   "cordoba:", "santa rosa:", "trelew", "general roca", "argentina:",
                   "chubut", "rada tilly", "ediciones continente"]),
    ("España", ["madrid", "valladolid", "sevilla", "universidad de granada", "granada:",
                "barcelona:", "americania", "galicia", "a coruna", "santiago de compostela",
                "vigo:", "valencia:", "salamanca", "girona", "govern balear",
                "malaga", "coruna"]),
    ("Alemania", ["berlin", "westfalia", "friburgo", "anthropos", "leipzig", "munster",
                  "holzinger", "frankfurt", "hamburg"]),
    ("Reino Unido", ["hereford", "london", "londres", "oxford", "cambridge university"]),
    ("Estados Unidos", ["cambridge (estados unidos)", "new york:", "nueva york:",
                        "washington"]),
    ("Perú", ["en lima", "lima,", "lima:"]),
    ("México", ["ciudad de mexico", "mexico:", "mexico, d"]),
    ("Uruguay", ["montevideo", "boletin latinoamericano de musica"]),
    ("Australia", ["queensland"]),
    ("Panamá", ["ciudad de panama"]),
    ("Brasil", ["brasil:", "sao paulo", "rio de janeiro"]),
    ("Italia", ["roma:", "torino", "milano"]),
    ("Francia", ["paris:"]),
]
_CHILE_MARKERS = ["santiago", "temuco", "valparaiso", "valdivia", "concepcion", "osorno",
                  "padre las casas", "villarrica", "loncoche", "lonquimay", "chile",
                  "pucon", "puerto montt", "chillan", "angol", "canete", "arica",
                  "la serena", "talca", "punta arenas", "coyhaique", "ancud", "castro:",
                  "panguipulli", "pentukun", "kume dungu", "universidad de la frontera",
                  "ufro", "conadi", "indh", "senda", "lom", "pehuen", "ocho libros",
                  "fucoa", "estudios filologicos", "stylo", "alto bio bio", "cuhso",
                  "s. e.", "sin editorial", "planeta sostenible", "en viaje",
                  "vida musical", "acta literaria", "revista de arte"]

def detect_country(ref, mandante, anio):
    """→ (pais, evidencia). «evidencia»: marcador | supuesto | pre-1816."""
    txt = key((ref or "") + " || " + (mandante or ""))
    # la imprenta santiaguina «Imprenta Barcelona» no es la ciudad
    txt = txt.replace("imprenta barcelona", "impr-bcn").replace(": barcelona", ": impr-bcn")
    txt = txt.replace("santiago de compostela", "compostela-galicia")
    tail = txt[-260:] if len(txt) > 260 else txt
    # lugar de edición chileno explícito («Temuco: …») prevalece (coediciones)
    m = re.search(r"(santiago|temuco|valparaiso|valdivia|concepcion|osorno|villarrica|"
                  r"padre las casas|lonquimay|la serena|achao)( de chile)?\s*:", tail)
    if m:
        return "Chile", m.group(1)
    for pais, marks in _COUNTRY_RULES:
        for m in marks:
            if m in tail:
                # «Santiago: …» explícito como lugar de edición prevalece
                return pais, m
    for m in _CHILE_MARKERS:
        if m in txt:
            return "Chile", m
    return "Chile", "supuesto"

def scope(pais, anio):
    """Ámbito territorial del proyecto: «Chile» (por defecto) o «Fuera de Chile».
    Antes de 1816 no se separa: todo se muestra como parte del ámbito chileno."""
    if pais == "Chile":
        return "Chile"
    if anio is not None and anio < HITO_FRONTERAS:
        return "Chile"
    return "Fuera de Chile"


# ---------------------------------------------------------------------------
# Identidad fijada a mano (prevalece sobre lo deducido de las celdas). Se usa cuando
# una celda reúne a varias personas y sus atributos no se pueden repartir con certeza.
# clave sin tildes → (pueblo indígena, nacionalidad)
# ---------------------------------------------------------------------------
IDENTITY_OVERRIDE = {
    "augusto klinke": ("No", "Austríaca"),
    "jose munoz hermosilla": ("No", "Chilena"),
    "jose brahm": ("No", "Chilena"),
    "leoncio salas laso": ("No", "Chilena"),
}
