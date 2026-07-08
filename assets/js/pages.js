/* pages.js — render de cada página del sitio */
(function (AZ) {
  "use strict";
  const el = AZ.el, ui = AZ.ui, V = AZ.viz, P = AZ.pages = {};

  function page() { return document.createDocumentFragment(); }
  function sec(cls) { return el("section", { class: "section " + (cls || "") }); }
  function cont(node) { const c = el("div", { class: "container" }); if (node) c.appendChild(node); return c; }

  // ---------- helper cross-tab (desglose categoría × categoría) ----------
  function orderedCats(rows, dimId, hideEmpty) {
    let e = AZ.sortedEntries(AZ.catCount(rows, dimId, hideEmpty));
    const ord = AZ.ORDER[dimId];
    if (ord) e.sort((a, b) => (ord.indexOf(a[0]) < 0 ? 99 : ord.indexOf(a[0])) - (ord.indexOf(b[0]) < 0 ? 99 : ord.indexOf(b[0])));
    return e.map(x => x[0]);
  }
  function crossTab(rows, dimA, dimB, hideEmpty) {
    const A = AZ.DIM[dimA], B = AZ.DIM[dimB];
    const aCats = orderedCats(rows, dimA, hideEmpty), bCats = orderedCats(rows, dimB, hideEmpty);
    const counts = {}; aCats.forEach(a => counts[a] = {});
    rows.forEach(r => A.get(r).forEach(a => B.get(r).forEach(b => {
      if (!counts[a]) counts[a] = {}; counts[a][b] = (counts[a][b] || 0) + 1;
    })));
    const series = bCats.map((b, i) => ({
      name: b, type: "bar", stack: "t",
      itemStyle: { color: AZ.colorFor(dimB, b) || AZ.palette[i % AZ.palette.length] },
      data: aCats.map(a => counts[a][b] || 0).reverse()
    }));
    const option = {
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      legend: { bottom: 0, type: "scroll", textStyle: { color: AZ.C.plata } },
      grid: { left: 6, right: 20, top: 8, bottom: 40, containLabel: true },
      xAxis: { type: "value", minInterval: 1 },
      yAxis: { type: "category", data: aCats.slice().reverse(), axisLabel: { color: AZ.C.plata, width: 150, overflow: "truncate" } },
      series
    };
    const table = { columns: [AZ.DIM[dimA].label, ...bCats], rows: aCats.map(a => [a, ...bCats.map(b => counts[a][b] || 0)]) };
    return { option, table };
  }

  // ---------- factoría de análisis de categoría (3 modos) ----------
  function catAnalysis(cfg) {
    const dimId = cfg.dimId, label = AZ.DIM[dimId].label;
    const modes = {
      agregado: {
        label: "Agregado",
        render: cfg.aggRender || ((rows, ctx) => cfg.chart === "donut"
          ? V.donut(AZ.catCount(rows, dimId, ctx && ctx.hideEmpty), dimId, label)
          : V.categoryBar(AZ.catCount(rows, dimId, ctx && ctx.hideEmpty), dimId, label))
      },
      años: {
        label: "Por años",
        render: cfg.timeRender || ((rows, ctx) => V.stackedArea(AZ.timeSeriesByCat(rows, dimId, { hideEmpty: ctx && ctx.hideEmpty }), dimId, label, { percent: cfg.percent }))
      }
    };
    if (cfg.breakdown && cfg.breakdown.length) {
      modes.desglose = { label: "Desglose", render: () => ({}) };
    }
    return V.analysis({
      id: cfg.id, title: cfg.title, sub: cfg.sub, tall: cfg.tall,
      hideEmpty: cfg.hideEmpty !== false,
      modes,
      breakdown: cfg.breakdown ? cfg.breakdown.map(d => ({ id: d, label: AZ.DIM[d].label })) : null,
      onBreakdown: cfg.breakdown ? (rows, bid, ctx) => crossTab(rows, dimId, bid, ctx && ctx.hideEmpty) : null
    });
  }

  // ============================ INICIO ============================
  P.inicio = function () {
    const f = page(), m = AZ.store.meta;
    const hero = ui.hero({
      sky: true, kicker: "Az Rulpazugun · la forma de la traducción",
      h: { pre: "Cuatro siglos de traducción", italic: "en", bold: "mapuzungun." },
      lead: "Un recorrido por las obras bilingües y traducidas desde y hacia el mapuzungun entre 1606 y 1977: qué se tradujo, cómo se escribió y quiénes fueron —o no fueron— reconocidos.",
      buttons: [
        { text: "Conoce el proyecto →", href: "#/proyecto" },
        { text: "Explorar los datos", href: "#/explorar", ghost: true }
      ]
    });
    f.appendChild(hero);

    const s1 = sec(); const c1 = cont();
    c1.appendChild(ui.statGrid([
      { val: (m.n_obras || 103), lbl: "obras / ediciones<br>catalogadas" },
      { val: (m.anio_min || 1606) + "–" + (m.anio_max || 1977), lbl: "cuatro siglos<br>de traducción" },
      { val: (m.n_autores_distintos || 30) + " / " + (m.n_traductores_distintos || 32), lbl: "escritores /<br>traductores distintos" },
      { val: (m.por_estatus && m.por_estatus.Presumible) || 38, lbl: "obras con aporte mapuche<br>solo <em>presumible</em>", href: "#/reconocimiento" }
    ]));
    c1.appendChild(ui.divider());
    const grid = el("div", { class: "grid grid-3" });
    [
      ["Las obras", "Géneros, ámbitos y la dirección de la traducción a lo largo del tiempo.", "#/obras"],
      ["La lengua y la escritura", "Grafemarios, ejemplos de escritura y formatos bilingües.", "#/lengua"],
      ["Escritores", "Los autores más traducidos y la emergencia de la autoría mapuche.", "#/escritores"],
      ["Traductores", "Quiénes tradujeron: misioneros, lingüistas y mediadores mapuche.", "#/traductores"],
      ["Reconocimiento y autoría", "De la invisibilización al reconocimiento del aporte mapuche.", "#/reconocimiento"],
      ["Explorar los datos", "Filtra los 106 registros y descarga la base completa.", "#/explorar"]
    ].forEach(([t, d, h]) => {
      const card = el("a", { class: "card", href: h });
      card.appendChild(el("div", { class: "eyebrow", text: "Sección" }));
      card.appendChild(el("h3", { text: t }));
      card.appendChild(el("p", { class: "muted", text: d }));
      card.appendChild(el("div", { class: "go", text: "Ver datos →" }));
      grid.appendChild(card);
    });
    c1.appendChild(grid);
    s1.appendChild(c1); f.appendChild(s1);

    return f;
  };

  // ============================ PROYECTO ============================
  P.proyecto = function () {
    const f = page(), m = AZ.store.meta;
    f.appendChild(ui.hero({
      kicker: "El proyecto",
      h: { pre: "El universo de la traducción mapuche contado en", italic: "", bold: "datos." },
      lead: "Una base de datos que reúne obras bilingües o traducidas que involucran el mapuzungun, desde los primeros catecismos coloniales (1606) hasta la documentación etnográfica del siglo XX (1977)."
    }));

    const s = sec(); const c = cont();
    const intro = el("div", { class: "narrow" });
    intro.appendChild(el("p", { html: "El sitio trata como <strong>una sola base</strong> dos archivos que se recopilaron por separado: el corpus <strong>misional</strong> (1606–1884) y el <strong>etnográfico</strong> (1890–1977). Juntos forman una línea de tiempo continua de casi cuatro siglos." }));
    c.appendChild(intro);

    c.appendChild(ui.divider());
    c.appendChild(el("h2", { text: "Los tres núcleos" }));
    const nuc = el("div", { class: "grid grid-3" });
    [
      ["Textos · chillka", "Cada obra: título, año, editorial o mandante, lenguas, formato bilingüe, grafemario, ámbito y género discursivo."],
      ["Escritores · wirintukufe", "Quién escribe o compone: autores, colaboradores y autores de los textos incorporados, con su nacionalidad, pueblo y género."],
      ["Traductores · rulpazugufe", "Quién traduce o media: responsables de la traducción y otros agentes de mediación, con su estatus de atribución."]
    ].forEach(([t, d]) => {
      const card = el("div", { class: "card" });
      card.appendChild(el("h3", { text: t }));
      card.appendChild(el("p", { class: "muted", text: d }));
      nuc.appendChild(card);
    });
    c.appendChild(nuc);

    c.appendChild(ui.divider());
    c.appendChild(el("h2", { text: "Cómo leer estos datos" }));
    const met = el("div", { class: "narrow" });
    met.innerHTML = `
      <p>Unos apuntes de método para interpretar los gráficos:</p>
      <ul class="muted">
        <li><strong>Registro vs. obra.</strong> Hay ${m.n_registros || 106} <em>registros</em> textuales y ~${m.n_obras || 103} <em>obras</em>: una misma publicación puede aportar varias filas cuando cambia algún metadato.</li>
        <li><strong>Estatus de atribución.</strong> «Declarada», «Documentada», «Inferida» y «Presumible» indican <em>cuánta evidencia</em> hay del aporte de las personas mapuche a la traducción. «Presumible» = se supone, pero no está acreditado.</li>
        <li><strong>Limpieza automática.</strong> Los archivos originales no se modifican: la normalización (unificación de nombres, marcas «x» = sin dato, valores múltiples) se aplica de forma externa y reproducible.</li>
        <li><strong>Identidad territorial.</strong> Se excluye del análisis por su muy baja cobertura en la fuente.</li>
      </ul>`;
    c.appendChild(met);

    c.appendChild(ui.divider());
    c.appendChild(el("h2", { text: "Las dos mitades del corpus" }));
    c.appendChild(V.analysis({
      id: "proj_corpus",
      title: "Registros por década y corpus",
      sub: "El corpus misional y el etnográfico se relevan en el tiempo y forman una sola serie continua.",
      modes: {
        años: { label: "Por años", render: rows => V.stackedBar(AZ.timeSeriesByCat(rows, "fuente"), "fuente", "Corpus") },
        agregado: { label: "Total", render: rows => V.categoryBar(AZ.catCount(rows, "fuente"), "fuente", "Corpus") }
      }, defaultMode: "años"
    }));

    const dl = el("div", { class: "card" });
    dl.appendChild(el("h3", { text: "Datos abiertos" }));
    dl.appendChild(el("p", { class: "muted", text: "La base de datos original se puede descargar íntegra, junto con una versión procesada." }));
    const row = el("div", { class: "btn-row" });
    row.appendChild(el("a", { class: "btn", href: "data/original/Etno_BDD%20Az%20rulpazugun.xlsx", download: "", text: "BDD Etno (.xlsx)" }));
    row.appendChild(el("a", { class: "btn", href: "data/original/Mision_BDD%20Az%20rulpazugun.xlsx", download: "", text: "BDD Misión (.xlsx)" }));
    row.appendChild(el("a", { class: "btn btn--ghost", href: "data/az_rulpazugun.combined.csv", download: "", text: "Datos procesados (.csv)" }));
    dl.appendChild(row);
    c.appendChild(ui.divider()); c.appendChild(dl);

    // --- Equipo (en la misma página, debajo de lo demás) ---
    c.appendChild(ui.divider());
    c.appendChild(el("h2", { text: "Equipo", id: "equipo" }));
    c.appendChild(ui.callout("<strong>Sección pendiente de contenido.</strong> El equipo debe aportar: nombres, fotos, roles y filiaciones de cada integrante, logos de instituciones colaboradoras y un texto de contacto."));
    const people = el("div", { class: "people" });
    ["Dirección / Investigación", "Recopilación de la base de datos", "Asesoría lingüística (mapuzungun)", "Diseño y desarrollo web"].forEach(role =>
      people.appendChild(ui.personCard({ canon: "Nombre Apellido", role: role })));
    c.appendChild(people);
    const con = el("div", { class: "card", style: "margin-top:22px" });
    con.appendChild(el("h3", { text: "Contacto" }));
    con.appendChild(el("p", { class: "muted", html: 'Para consultas, correcciones o aportes de datos: <a href="mailto:contacto@example.org">contacto@example.org</a> (a definir por el equipo).' }));
    c.appendChild(con);

    s.appendChild(c); f.appendChild(s);
    return f;
  };

  // ============================ OBRAS ============================
  P.obras = function () {
    const f = page();
    f.appendChild(ui.hero({
      kicker: "Las obras",
      h: { pre: "Qué se tradujo,", italic: "y cómo", bold: "cambió." },
      lead: "Del catecismo colonial a la etnografía del siglo XX: los ámbitos, los géneros discursivos y la dirección de la traducción."
    }));
    const s = sec(); const c = cont();
    c.appendChild(AZ.filters.renderBar());

    c.appendChild(catAnalysis({
      id: "O1_ambito", dimId: "ambito", chart: "bar",
      title: { pre: "Los ámbitos más", italic: "", bold: "traducidos." },
      sub: "Predomina el ámbito religioso; lo literario y etnográfico crecen en el siglo XX.",
      breakdown: ["direccion", "fuente", "autor_pueblo"]
    }));

    c.appendChild(V.analysis({
      id: "O2_genero",
      title: { pre: "Los géneros", italic: "discursivos", bold: "" },
      sub: "Oraciones y catecismos frente al ül, el epew y el nütram de la tradición oral mapuche.",
      tall: true,
      modes: {
        agregado: { label: "Agregado", render: rows => V.genreTreemap(rows) },
        años: { label: "Por años", render: rows => V.stackedArea(AZ.timeSeriesByCat(rows, "genero_macro"), "genero_macro", "Tipo de texto") },
        desglose: { label: "Desglose", render: rows => crossTab(rows, "genero_macro", "direccion") }
      }
    }));

    c.appendChild(V.analysis({
      id: "O3_direccion",
      title: { pre: "La", italic: "dirección", bold: "de la traducción." },
      sub: "En el período misional se traduce hacia el mapuzungun (evangelizar); en el etnográfico, desde el mapuzungun (documentar).",
      hideEmpty: true,
      modes: {
        agregado: { label: "Agregado", render: (rows, ctx) => V.categoryBar(AZ.catCount(rows, "direccion", ctx && ctx.hideEmpty), "direccion", "Dirección") },
        años: { label: "Por años", render: rows => V.divergingDirection(rows) },
        desglose: { label: "Desglose", render: (rows, ctx) => crossTab(rows, "direccion", "ambito", ctx && ctx.hideEmpty) }
      }, defaultMode: "años"
    }));

    c.appendChild(V.analysis({
      id: "O4_produccion",
      title: "La producción a lo largo del tiempo",
      sub: "Un goteo colonial y un estallido etnográfico: el máximo está en la década de 1910.",
      modes: {
        años: { label: "Por décadas", render: rows => V.decadeBar(AZ.countByDecade(rows), "Registros") },
        agregado: { label: "Por corpus", render: rows => V.categoryBar(AZ.catCount(rows, "fuente"), "fuente", "Corpus") }
      }, defaultMode: "años"
    }));

    c.appendChild(ui.divider());
    c.appendChild(ui.sectionIntro("", "Obras emblemáticas", "Portadas y ediciones representativas del corpus (imágenes pendientes de recopilación con licencia)."));
    c.appendChild(ui.gallery([
      { title: "Arte y gramática — L. de Valdivia (1606)", caption: "Primera gramática con doctrina en mapuzungun.", placeholder: "Portada 1606" },
      { title: "Lecturas araucanas — F. de Augusta (1910)", caption: "Textos orales mapuche en doble columna.", placeholder: "Portada 1910" },
      { title: "Comentarios del pueblo araucano — M. Manquilef (1911)", caption: "Autoría y traducción mapuche.", placeholder: "Portada 1911" }
    ]));
    c.appendChild(el("p", { class: "muted", html: 'Explora todas las obras en el <a href="#/explorar">Explorador de datos →</a>' }));
    s.appendChild(c); f.appendChild(s);
    return f;
  };

  // ============================ LENGUA Y ESCRITURA ============================
  P.lengua = function () {
    const f = page();
    f.appendChild(ui.hero({
      kicker: "La lengua y la escritura",
      h: { pre: "Con qué alfabeto y en qué", italic: "formato", bold: "se escribió." },
      lead: "Grafemarios y formatos bilingües del corpus, con ejemplos de escritura para el público general."
    }));
    const s = sec(); const c = cont();
    c.appendChild(AZ.filters.renderBar({ hideAmbito: true }));

    c.appendChild(catAnalysis({
      id: "L1_grafemario", dimId: "grafemario", chart: "donut",
      title: { pre: "¿Con qué", italic: "alfabeto", bold: "se escribió?" },
      sub: "Casi todo el corpus usa un grafemario «propio» (la ortografía de cada autor)."
    }));
    c.appendChild(ui.callout("<strong>Un matiz importante:</strong> los grafemarios <em>estandarizados</em> (Alfabeto Mapuche Unificado, Ragileo, Azümchefe) son <strong>posteriores</strong> a casi todas estas obras. Aquí cada autor usó su propia ortografía; por eso domina «Propio»."));

    c.appendChild(ui.divider());
    c.appendChild(el("h2", { text: "Conoce los grafemarios" }));
    c.appendChild(el("p", { class: "muted narrow", html: "Una misma palabra puede escribirse de formas muy distintas según el sistema. <strong>Ejemplos ilustrativos, pendientes de validación por el equipo lingüístico.</strong>" }));
    c.appendChild(grafComparator());

    c.appendChild(ui.divider());
    c.appendChild(catAnalysis({
      id: "L3_formato", dimId: "formato", chart: "bar",
      title: { pre: "Cómo conviven las", italic: "dos lenguas", bold: "en la página." },
      sub: "La doble columna y las páginas enfrentadas son los formatos dominantes.",
      breakdown: ["direccion", "fuente"]
    }));

    c.appendChild(ui.divider());
    c.appendChild(ui.sectionIntro("", "Galería de formatos", "Fotografías reales de cada formato bilingüe (pendientes de recopilación)."));
    c.appendChild(ui.gallery([
      { title: "Doble columna (D_COL)", caption: "Mapuzungun y español en dos columnas paralelas.", placeholder: "Foto de doble columna" },
      { title: "Páginas enfrentadas (Pg_ENF)", caption: "Cada lengua en una página opuesta.", placeholder: "Foto de páginas enfrentadas" },
      { title: "Interlineal (INTER)", caption: "Traducción entre líneas del texto original.", placeholder: "Foto interlineal" },
      { title: "Glosa al margen (GL_MG)", caption: "Anotaciones traductoras en el margen.", placeholder: "Foto glosa al margen" }
    ]));
    s.appendChild(c); f.appendChild(s);
    return f;
  };

  function grafComparator() {
    const t = el("table", { class: "graf-table" });
    t.innerHTML = `<tr><th>Sistema</th><th>Origen</th><th>Rasgo distintivo</th><th>Ejemplo (ilustrativo)</th></tr>`;
    const rows = [
      ["Ortografías «propias»", "Siglos XVII–XX (cada autor)", "Basadas en la ortografía española/latina de la época; muy variables.", "cudun, ñuke, mapu"],
      ["Alfabeto Mapuche Unificado", "1986 (Soc. Chilena de Lingüística)", "Usa dígrafos (tr, ng, ll) y la sexta vocal ü.", "mapudungun"],
      ["Ragileo", "1982 (Anselmo Raguileo)", "Un sonido, una letra: c=ch, z=zdental, q=ng, x=tr, v=ü.", "mapuzugun"],
      ["Azümchefe", "2003 (grafemario oficial CONADI)", "Compromiso: tx=tr, dígrafos y la sexta vocal ü.", "mapuzugun"]
    ];
    rows.forEach(r => {
      const tr = el("tr");
      tr.appendChild(el("td", { html: "<strong>" + r[0] + "</strong>" }));
      tr.appendChild(el("td", { class: "muted", text: r[1] }));
      tr.appendChild(el("td", { class: "muted", text: r[2] }));
      tr.appendChild(el("td", { class: "ej", text: r[3] }));
      t.appendChild(tr);
    });
    return t;
  }

  // ============================ ESCRITORES ============================
  P.escritores = function () {
    const f = page();
    f.appendChild(ui.hero({
      kicker: "Escritores · wirintukufe",
      h: { pre: "Los autores más", italic: "traducidos", bold: "—y su emergencia." },
      lead: "Misioneros extranjeros, lingüistas y, cada vez más, autores mapuche."
    }));
    const s = sec(); const c = cont();
    const m = AZ.store.meta;
    c.appendChild(ui.statGrid([
      { val: m.n_autores_distintos || 30, lbl: "escritores<br>distintos" },
      { val: "1", lbl: "única autora<br><em>mujer</em>" },
      { val: (m.por_fuente && (m.por_fuente["Etno"] || 0)) || 69, lbl: "registros del<br>período etnográfico" }
    ]));
    c.appendChild(AZ.filters.renderBar());

    c.appendChild(peopleAnalysis({
      id: "E1_autores", role: "autores",
      title: { pre: "Los autores más", italic: "", bold: "traducidos." },
      sub: "Ranking por número de registros textuales."
    }));

    c.appendChild(catAnalysis({
      id: "E2_nacion", dimId: "autor_pueblo", chart: "bar",
      title: "¿De qué pueblo eran los autores?",
      sub: "La autoría mapuche emerge sobre todo en el siglo XX.",
      breakdown: ["fuente"]
    }));

    c.appendChild(V.analysis({
      id: "E3_emergencia",
      title: "Cuántos autores distintos ha habido en el tiempo",
      sub: "Antes, un puñado de nombres; con el tiempo, muchos más —incluidos autores mapuche.",
      modes: {
        años: { label: "Emergencia", render: rows => V.cumulative(AZ.cumulativeDistinct(rows, "autores"), "Autores") }
      }
    }));

    c.appendChild(catAnalysis({
      id: "E4_genero", dimId: "autor_genero", chart: "bar",
      title: "La brecha de género",
      sub: "El corpus es abrumadoramente masculino: una sola autora mujer en cuatro siglos."
    }));

    c.appendChild(ui.divider());
    c.appendChild(ui.sectionIntro("", "Figuras relevantes", "Retratos y biografías (imágenes con licencia, pendientes)."));
    c.appendChild(peopleCards("autores"));
    s.appendChild(c); f.appendChild(s);
    return f;
  };

  // ============================ TRADUCTORES ============================
  P.traductores = function () {
    const f = page();
    f.appendChild(ui.hero({
      kicker: "Traductores · rulpazugufe",
      h: { pre: "Quiénes", italic: "tradujeron", bold: "la lengua." },
      lead: "Misioneros, lingüistas y mediadores mapuche que hicieron pasar los textos de una lengua a otra."
    }));
    const s = sec(); const c = cont();
    const m = AZ.store.meta;
    c.appendChild(ui.statGrid([
      { val: m.n_traductores_distintos || 32, lbl: "traductores<br>distintos" },
      { val: "≈23", lbl: "traducciones con<br>traductor <em>mapuche</em>" }
    ]));
    c.appendChild(AZ.filters.renderBar());

    c.appendChild(peopleAnalysis({
      id: "T1_trad", role: "traductores",
      title: { pre: "Los traductores que", italic: "más", bold: "traducen." },
      sub: "Ranking por número de registros textuales."
    }));

    c.appendChild(catAnalysis({
      id: "T2_pueblo", dimId: "trad_pueblo", chart: "bar",
      title: "¿Quién traducía: misioneros, lingüistas o mapuche?",
      sub: "La emergencia de traductores mapuche se concentra en el siglo XX.",
      breakdown: ["fuente"]
    }));

    c.appendChild(ui.divider());
    c.appendChild(ui.sectionIntro("", "Traductores relevantes", "Retratos y biografías (imágenes con licencia, pendientes)."));
    c.appendChild(peopleCards("traductores"));
    s.appendChild(c); f.appendChild(s);
    return f;
  };

  // ============================ RECONOCIMIENTO ============================
  P.reconocimiento = function () {
    const f = page();
    f.appendChild(ui.hero({
      kicker: "Reconocimiento y autoría",
      h: { pre: "De la", italic: "invisibilización", bold: "al reconocimiento." },
      lead: "Durante siglos, el trabajo lingüístico mapuche se presume pero no se acredita. El registro documenta ese silencio y su lenta reversión."
    }));
    const s = sec(); const c = cont();
    const m = AZ.store.meta, est = m.por_estatus || {};
    c.appendChild(ui.statGrid([
      { val: est.Presumible || 38, lbl: "obras con aporte mapuche<br>solo <em>presumible</em>" },
      { val: est.Declarada || 13, lbl: "participaciones<br><em>declaradas</em>" },
      { val: est.Documentada || 5, lbl: "documentadas en<br>fuente externa" }
    ]));
    c.appendChild(AZ.filters.renderBar());

    c.appendChild(V.analysis({
      id: "R1_estatus",
      title: { pre: "El", italic: "estatus de la atribución", bold: "en el tiempo." },
      sub: "El rojo es todo lo que sabemos que ocurrió, pero nadie escribió: el aporte mapuche presumido, no acreditado.",
      tall: true, hideEmpty: true,
      modes: {
        agregado: { label: "Agregado", render: (rows, ctx) => V.categoryBar(AZ.catCount(rows, "estatus_atribucion", ctx && ctx.hideEmpty), "estatus_atribucion", "Estatus") },
        años: { label: "Por años", render: (rows, ctx) => V.stackedArea(AZ.timeSeriesByCat(rows, "estatus_atribucion", { hideEmpty: ctx && ctx.hideEmpty }), "estatus_atribucion", "Estatus") },
        desglose: { label: "Desglose", render: (rows, ctx) => crossTab(rows, "estatus_atribucion", "fuente", ctx && ctx.hideEmpty) }
      }, defaultMode: "años"
    }));

    c.appendChild(ui.callout("En el período colonial-misional casi toda participación mapuche es <strong>presumible</strong>. En el siglo XX crecen las participaciones <em>declaradas</em> y <em>documentadas</em>, y aparecen mediadores mapuche con nombre propio.", true));

    c.appendChild(ui.divider());
    c.appendChild(el("h2", { text: "Los mediadores invisibles" }));
    c.appendChild(el("p", { class: "muted narrow", text: "El corpus nombra a algunas personas mapuche que participaron en la traducción. Rescatarlas es parte de reparar el silencio. Cada nombre enlaza a sus obras." }));
    c.appendChild(nameWall());

    c.appendChild(ui.divider());
    c.appendChild(V.analysis({
      id: "R3_mapuche",
      title: "Autoría mapuche reconocida a lo largo del tiempo",
      sub: "Registros con al menos un autor o traductor de pueblo mapuche, por década.",
      modes: {
        años: {
          label: "Por décadas", render: rows => {
            const mapuRows = rows.filter(r => r.autores.concat(r.traductores).some(p => p.pueblo === "Sí"));
            return V.decadeBar(AZ.countByDecade(mapuRows), "Registros con autoría mapuche", { unitLabel: "registros" });
          }
        }
      }
    }));
    s.appendChild(c); f.appendChild(s);
    return f;
  };

  function nameWall() {
    const w = el("div", { class: "namewall" });
    const set = new Map();
    AZ.store.records.forEach(r => r.otros_agentes.concat(r.colaboradores, r.traductores).forEach(p => {
      if (p.pueblo === "Sí" && p.tipo === "persona" && p.canon.length > 3 &&
        !/sin identificar|no identificad|revisor|alumn|colegial|director|obispo/i.test(p.canon)) {
        set.set(p.canon, (set.get(p.canon) || 0) + 1);
      }
    }));
    if (!set.size) { w.appendChild(el("p", { class: "muted", text: "—" })); return w; }
    Array.from(set.keys()).sort().forEach(n => {
      const nm = el("button", { class: "nm", text: n });
      nm.addEventListener("click", () => AZ.filters.gotoExplorer({ persona: n }));
      w.appendChild(nm);
    });
    return w;
  }

  // ============================ EXPLORAR ============================
  P.explorar = function () {
    const f = page();
    f.appendChild(ui.hero({
      kicker: "Explorar los datos",
      h: { pre: "La base de datos,", italic: "abierta", bold: "para ti." },
      lead: "Filtra, busca y ordena los 106 registros. Haz clic en una fila para ver todos sus campos."
    }));
    const s = sec(); const c = cont();
    c.appendChild(ui.explorer());
    c.appendChild(ui.divider());
    const dl = el("div", { class: "card" });
    dl.appendChild(el("h3", { text: "Descargas" }));
    const row = el("div", { class: "btn-row" });
    row.appendChild(el("a", { class: "btn", href: "data/original/Etno_BDD%20Az%20rulpazugun.xlsx", download: "", text: "BDD original — Etno (.xlsx)" }));
    row.appendChild(el("a", { class: "btn", href: "data/original/Mision_BDD%20Az%20rulpazugun.xlsx", download: "", text: "BDD original — Misión (.xlsx)" }));
    row.appendChild(el("a", { class: "btn btn--ghost", href: "data/az_rulpazugun.combined.csv", download: "", text: "Datos procesados (.csv)" }));
    dl.appendChild(row);
    dl.appendChild(el("p", { class: "muted", style: "margin-top:10px", text: "Los archivos .xlsx son la base original sin modificar. El CSV refleja la limpieza automática (unificación de nombres, valores múltiples, marcas «x» = sin dato)." }));
    c.appendChild(dl);
    s.appendChild(c); f.appendChild(s);
    return f;
  };

  // ============================ EQUIPO (alias → El proyecto) ============================
  // El equipo vive ahora como sección dentro de /proyecto; se mantiene el alias por si
  // llega un enlace antiguo a #/equipo.
  P.equipo = function () { return P.proyecto(); };

  // ---------- helpers de personas ----------
  function peopleAnalysis(cfg) {
    const dim = cfg.role === "autores" ? "autor_pueblo" : "trad_pueblo";
    return V.analysis({
      id: cfg.id, title: cfg.title, sub: cfg.sub, tall: true, hideEmpty: true,
      modes: {
        agregado: {
          label: "Agregado",
          render: rows => V.peopleRanking(AZ.rankPeople(rows, cfg.role, { excludeAnon: true, topN: 15 }), { unit: "registros" })
        },
        años: {
          label: "Mapuche en el tiempo",
          render: (rows, ctx) => V.stackedArea(AZ.timeSeriesByCat(rows, dim, { hideEmpty: ctx && ctx.hideEmpty }), dim, "Pueblo"),
          note: "Composición por pueblo (mapuche / no mapuche) de " + (cfg.role === "autores" ? "autores" : "traductores") + " por década."
        }
      }
    });
  }

  function peopleCards(role) {
    const arr = AZ.rankPeople(AZ.store.records, role, { excludeAnon: true, topN: 12 });
    const wrap = el("div", { class: "people" });
    arr.forEach(p => wrap.appendChild(ui.personCard({
      canon: p.canon, tipo: p.tipo, pueblo: p.pueblo,
      role: p.count + (role === "autores" ? " obras escritas" : " traducciones"),
      onclick: () => AZ.filters.gotoExplorer({ persona: p.canon })
    })));
    return wrap;
  }

})(window.AZ);
