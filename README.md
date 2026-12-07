# Az rulpazugun — sitio web

**Az rulpazugun. Mapa de la traducción en mapuzugun.** Portal de datos sobre los textos
traducidos desde y hacia el mapuzugun (1606–actualidad), en tres periodos: misional,
etnográfico e institucional. Sitio **100 % estático** (HTML/CSS/JS + ECharts), sin backend.

## Estructura

```
sitio/
├─ index.html              # shell del sitio (SPA con router por hash #/…)
├─ assets/
│  ├─ css/styles.css       # diseño: azules nocturnos, limpio (sin constelaciones ni motivos)
│  ├─ js/                  # util, data, theme, viz, filters, ui, content, pages, app
│  ├─ img/equipo/          # fotos del equipo
│  ├─ img/logos/           # logos del pie de página
│  └─ vendor/echarts.min.js
├─ data/                   # GENERADO por el pipeline (no editar a mano)
│  ├─ data.json            # registros normalizados
│  ├─ meta.json            # conteos, textos faltantes, observaciones
│  ├─ glosario.json        # abreviaturas, formatos, estatus, géneros, obras mencionadas
│  ├─ az_rulpazugun.csv    # base unificada descargable
│  ├─ revision_paises.csv  # país inferido de cada publicación (para revisar)
│  ├─ revision_nombres.csv # variantes de nombres unificadas (para revisar)
│  └─ original/            # copia de las planillas originales (descarga)
└─ scripts/
   ├─ normalize.py         # reglas de limpieza y tablas editables (alias, países…)
   ├─ build_data.py        # planillas → data/
   ├─ build_glosario.py    # documento de abreviaturas (.docx) → data/glosario.json
   ├─ paises_override.csv  # (opcional) correcciones manuales de país
   └─ tests_data.py        # comprobaciones de coherencia
```

## Cómo regenerar los datos

Las planillas de `../Data_nueva/` **nunca se modifican**. Si cambian, vuelve a ejecutar:

```bash
python scripts/build_data.py       # las tres planillas → data/
python scripts/build_glosario.py   # solo si cambia el .docx de abreviaturas
python scripts/tests_data.py       # verifica la coherencia
```

Requisitos: Python 3.9+ con `openpyxl`, `xlrd` y `python-docx`.
Los nombres de archivo y hojas esperados están al inicio de `build_data.py` (`SOURCES`).

### Reglas principales (detalle en `normalize.py`)

- «x» y celdas vacías = sin dato. Cada línea de una celda es un valor.
- En las columnas de **otros agentes de mediación** (AC–AF), una línea de guiones bajos
  separa grupos: lo que está antes de la línea en una columna corresponde a lo que está
  antes de la línea en las demás.
- **Chile / fuera de Chile.** El sitio muestra por defecto solo lo publicado en Chile; lo
  demás es opcional (interruptor «Incluir publicaciones fuera de Chile»). Todo lo anterior
  a **1816** cuenta como Chile. Las planillas no tienen columna de país: se infiere del
  lugar de edición de la referencia bibliográfica. Revisa `data/revision_paises.csv` y, para
  corregir un caso, crea `scripts/paises_override.csv` con columnas `referencia,pais`
  (`referencia` = cualquier fragmento del título o de la referencia).
- **Nombres.** Las variantes se unifican automáticamente (ver `data/revision_nombres.csv`);
  los alias manuales están en `ALIASES` y las identidades fijadas a mano en
  `IDENTITY_OVERRIDE`.

## Cómo ver el sitio

El sitio carga datos por `fetch`, así que **debe servirse por HTTP**:

```bash
python -m http.server 8000      # dentro de sitio/
```

y abre <http://localhost:8000>. Para publicarlo, sube la carpeta `sitio/` a cualquier
hosting estático (GitHub Pages, Netlify, Cloudflare Pages).

## Dónde cambiar cada cosa

- **Textos** (proyecto, equipo, periodos, alfabetos): `assets/js/content.js`.
- **Colores de los gráficos**: `AZ.COLORS` y `AZ.palette` en `assets/js/util.js`.
- **Gráficos de cada página**: `assets/js/pages.js`.

## Pendiente (a cargo del equipo)

- Reseña biográfica de Elisa Loncon; reseña y foto de Carlos Aspillaga.
- Texto de agradecimientos.
- Confirmar los logos del pie de página y la versión final de la planilla institucional.
