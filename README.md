# Az Rulpazugun — sitio web

Portal interactivo de datos sobre las obras bilingües o traducidas desde y hacia el
**mapuzungun** (1606–1977). Sitio **100 % estático** (HTML/CSS/JS + ECharts), sin backend.
Implementa la propuesta `../propuesta_az_rulpazugun.md`.

## Estructura

```
sitio/
├─ index.html            # shell del sitio (SPA con router por hash #/…)
├─ assets/
│  ├─ css/styles.css     # sistema de diseño (azules, constelación, textil)
│  ├─ js/                # util, data, theme, viz, filters, ui, pages, app
│  └─ vendor/echarts.min.js
├─ data/                 # GENERADO por el pipeline (no editar a mano)
│  ├─ data.json          # 106 registros normalizados
│  ├─ meta.json          # conteos de control
│  ├─ az_rulpazugun.combined.csv
│  └─ original/*.xlsx    # copia de la base original (para descarga)
└─ scripts/
   ├─ normalize.py       # reglas de limpieza R1–R10 (editable por el equipo)
   ├─ build_data.py      # pipeline Excel → JSON/CSV
   └─ tests_data.py      # comprobaciones de control
```

## Cómo regenerar los datos

Los archivos `.xlsx` **nunca se modifican**. La limpieza se aplica de forma externa y
reproducible. Si cambia la base de datos, vuelve a ejecutar:

```bash
python scripts/build_data.py     # lee ../*.xlsx  →  escribe data/
python scripts/tests_data.py     # (opcional) verifica los conteos
```

Requisitos: Python 3.9+ con `openpyxl` (`pip install openpyxl`).
Las tablas de autoridad (unificación de nombres, mapeos de géneros/ámbitos) están en
`scripts/normalize.py` y pueden editarse sin tocar el resto del código.

## Cómo ver el sitio

El sitio carga datos por `fetch`, así que **debe servirse por HTTP** (no abriendo
`index.html` con doble clic). En esta carpeta:

```bash
python -m http.server 8000
```

y abre <http://localhost:8000>. Para publicarlo, sube la carpeta `sitio/` a cualquier
hosting estático (GitHub Pages, Netlify, Cloudflare Pages).

## Personalización

- **Constelaciones del inicio**: se configuran en `AZ.CONSTELLATIONS` (arriba de
  `V.heroSky` en `assets/js/viz.js`): posiciones de estrellas, líneas, nombres y glosas.
  Los valores actuales (Melipal, Pünon Choike, Ngau, Wünelfe) son ilustrativos.

## Pendiente (a cargo del equipo)

- **Contenido**: textos de «El proyecto», objetivos, y datos de la sección **Equipo**
  (ahora es una sección al final de la página «El proyecto», no una página aparte).
- **Imágenes** (con licencia): retratos de escritores/traductores y fotografías de los
  formatos bilingües (ver marcadores «pendiente» en las secciones *Escritores*,
  *Traductores* y *La lengua*).
- **Validación cultural/lingüística**: términos en mapuzungun, glosas, ejemplos de
  grafemarios y motivos (constelaciones, textil). Marcados en el código y la propuesta.
