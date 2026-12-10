/* pages.js — render de cada página del sitio */
(function (AZ) {
  "use strict";
  const el = AZ.el, ui = AZ.ui, V = AZ.viz, T = AZ.content, P = AZ.pages = {};

  const page = () => document.createDocumentFragment();
  const sec = cls => el("section", { class: "section " + (cls || "") });
  const cont = () => el("div", { class: "container" });
  const ps = (arr, cls) => { const d = el("div", { class: cls || "narrow" }); arr.forEach(t => d.appendChild(el("p", { html: t }))); return d; };
  const share = AZ.share;
  const byPer = (rows, per) => rows.filter(r => r.periodo === per);
  const byDec = (rows, d) => rows.filter(r => r.decada === d);
  const has = (dim, val) => r => AZ.DIM[dim].get(r).includes(val);
  const firstYear = (rows, fn) => rows.filter(fn).reduce((m, r) => (r.anio && r.anio < m ? r.anio : m), 9999);
  const withData = dim => r => !AZ.DIM[dim].get(r).every(AZ.isEmptyCat);

  // Páginas de mucho texto: cada bloque (lo que hay entre dos divisores) pasa a ser una
  // franja de ancho completo con un tono de azul distinto, para dar ritmo a la lectura.
  function bands(c) {
    const out = document.createDocumentFragment();
    let cur = null, i = 0;
    const open = () => { const s = el("section", { class: "section band band-" + (i++ % 5) }); cur = cont(); s.appendChild(cur); out.appendChild(s); };
    Array.from(c.childNodes).forEach(n => {
      if (n.classList && n.classList.contains("divider")) { cur = null; return; }
      if (!cur) open();
      cur.appendChild(n);
    });
    return out;
  }

  // ============================ INICIO ============================
  P.inicio = function () {
    const f = page(), rows = AZ.records(), st = AZ.stats();
    f.appendChild(ui.hero({
      home: true, kicker: T.titulo,
      h: { pre: "Mapa de la traducción", italic: "en mapuzugun", bold: "" },
      lead: "Más de cuatro siglos de textos traducidos desde y hacia el mapuzugun —y de las personas e instituciones que los hicieron posibles—, reunidos en bases de datos abiertas, de 1606 a la actualidad.",
      buttons: [{ text: "Buscar en la base de datos", href: "#/explorar" }, { text: "Conoce el proyecto", href: "#/proyecto", ghost: true }]
    }));

    const s1 = sec(), c1 = cont();
    c1.appendChild(AZ.filters.scopeSwitch());
    c1.appendChild(ui.statGrid([
      { val: AZ.num(st.n_publicaciones), lbl: "publicaciones<br>registradas" },
      { val: AZ.num(st.n_registros), lbl: "registros de textos<br>traducidos o bilingües", href: "#/explorar" },
      { val: st.anio_min + "–" + st.anio_max, lbl: "más de cuatro siglos,<br>en tres periodos" },
      { val: AZ.num(st.n_traductores), lbl: "traductoras y traductores<br>identificados", href: "#/traductores", acc: true }
    ]));

    c1.appendChild(V.analysis({
      id: "inicio_produccion", short: true,
      title: { pre: "Cuatro siglos,", italic: "tres periodos", bold: "" },
      sub: "Publicaciones por década. Tras un goteo de casi trescientos años y la etapa etnográfica de comienzos del siglo XX, la producción se multiplica desde la década de 1980.",
      modes: {
        pub: { label: "Publicaciones", render: r => V.decadeStack(r, "periodo", { unit: "pub" }) },
        reg: { label: "Registros", render: r => V.decadeStack(r, "periodo"),
          note: "Registros por década. Una publicación puede aportar varios registros cuando reúne textos con características distintas." }
      }
    }));

    const pg = el("div", { class: "grid grid-3" });
    AZ.ORDER.periodo.forEach(per => {
      const sub = byPer(rows, per), info = T.periodos[per];
      const card = el("a", { class: "card period-card", href: "#/metodologia?s=periodos" });
      card.style.setProperty("--pc", AZ.COLORS.periodo[per]);
      card.appendChild(el("h3", { text: "Periodo " + per.toLowerCase() }));
      card.appendChild(el("div", { class: "years", text: info.anios }));
      card.appendChild(el("p", { class: "muted", text: info.corto }));
      card.appendChild(el("div", { class: "n", text: `${new Set(sub.map(r => r.pub)).size} publicaciones · ${sub.length} registros` }));
      pg.appendChild(card);
    });
    c1.appendChild(pg);
    s1.appendChild(c1); f.appendChild(s1);

    // ---- Hallazgos (calculados sobre los datos visibles) ----
    const s2 = sec("section--alt"), c2 = cont();
    c2.appendChild(el("h2", { html: "Lo que muestran <em>los datos</em>" }));
    c2.appendChild(el("p", { class: "muted narrow", text: "Algunas tendencias que emergen al leer las tres bases de datos en conjunto. Cada tarjeta lleva al análisis completo." }));
    const hacia = has("direccion", "Hacia el mapuzugun");
    const d80 = byDec(rows, 1980), d10 = byDec(rows, 2010), d20 = byDec(rows, 2020);
    const tMap = has("trad_pueblo", "Mapuche"), tFem = has("trad_genero", "Femenino");
    const mis = byPer(rows, "Misional"), etn = byPer(rows, "Etnográfico"), ins = byPer(rows, "Institucional");
    const alfIns = ins.filter(withData("alfabeto"));
    const findings = [
      { big: `${share(d80, hacia)}%<span class="arrow">→</span>${share(d10, hacia)}%`,
        t: "La dirección de la traducción se invierte",
        p: `En la década de 1980 solo el ${share(d80, hacia)} % de los registros se traducía hacia el mapuzugun: se publicaban sobre todo relatos mapuche vertidos al español. En la de 2010 es el ${share(d10, hacia)} %: el mapuzugun pasa de ser lengua documentada a ser lengua de llegada.`, href: "#/obras" },
      { big: `${share(mis, tMap)}%<span class="arrow">→</span>${share(ins, tMap)}%`,
        t: "Quien traduce hoy es mapuche",
        p: `En el periodo misional, ${share(mis, tMap) ? "el " + share(mis, tMap) + " % de los registros tiene" : "ningún registro tiene"} un responsable de traducción mapuche. En el etnográfico lo tiene el ${share(etn, tMap)} %, y en el institucional, el ${share(ins, tMap)} %.`, href: "#/traductores" },
      { big: `${share(d20, tFem)}%`,
        t: "Las traductoras llegan tarde, pero llegan",
        p: `Hasta 1980 ${(n => n === 1 ? "un solo registro consigna" : "solo " + n + " registros consignan")(rows.filter(r => r.anio <= 1980).filter(tFem).length)} a una mujer entre quienes traducen. En la década de 2010 participa una traductora en el ${share(d10, tFem)} % de los registros, y en la de 2020, en el ${share(d20, tFem)} %.`, href: "#/traductores" },
      { big: `${share(byDec(alfIns, 2010).concat(byDec(alfIns, 2020)), has("alfabeto", "Azümchefe"))}%`,
        t: "Tres alfabetos en disputa",
        p: `Hasta 1980 casi todos los autores escriben con un sistema propio. Después conviven el Alfabeto Mapuche Unificado, el Ragileo y, desde los 2000, el Azümchefe, que alcanza al ${share(byDec(alfIns, 2010).concat(byDec(alfIns, 2020)), has("alfabeto", "Azümchefe"))} % de los registros publicados desde 2010.`, href: "#/lengua" },
      { big: `${share(mis, has("ambito", "Religioso"))}%<span class="arrow">→</span>${share(ins, has("ambito", "Religioso"))}%`,
        t: "De la doctrina a nuevos ámbitos",
        p: `El ${share(mis, has("ambito", "Religioso"))} % de los registros misionales es religioso. En el periodo institucional lo religioso baja al ${share(ins, has("ambito", "Religioso"))} % y aparecen la literatura, la educación, los textos editoriales y el ámbito jurídico.`, href: "#/obras" },
      { big: `${share(mis, has("estatus", "Presumible"))}%`,
        t: "Una mediación mapuche sin nombre",
        p: `En el ${share(mis, has("estatus", "Presumible"))} % de los registros misionales la colaboración de hablantes mapuche solo puede presumirse: nadie la dejó escrita. Desde fines del siglo XIX los mediadores empiezan a aparecer con nombre propio.`, href: "#/mediacion" }
    ];
    const fg = el("div", { class: "grid grid-3", style: "margin-top:22px" });
    findings.forEach(x => {
      const card = el("a", { class: "card finding", href: x.href });
      card.appendChild(el("div", { class: "big", html: x.big }));
      card.appendChild(el("h3", { text: x.t }));
      card.appendChild(el("p", { text: x.p }));
      card.appendChild(el("div", { class: "go", text: "Ver el análisis →" }));
      fg.appendChild(card);
    });
    c2.appendChild(fg);
    s2.appendChild(c2); f.appendChild(s2);

    const s3 = sec(), c3 = cont();
    c3.appendChild(el("h2", { text: "Recorre el mapa" }));
    const grid = el("div", { class: "grid grid-3", style: "margin-top:18px" });
    [
      ["Los textos", "Ámbitos, géneros discursivos, dirección de la traducción y editoriales.", "#/obras"],
      ["Lenguas y escritura", "Alfabetos del mapuzugun y formatos de presentación de las lenguas.", "#/lengua"],
      ["Autoras y autores", "Quiénes escriben las obras y los textos que estas incorporan.", "#/autores"],
      ["Traductoras y traductores", "Quiénes son responsables de las traducciones y cómo ha cambiado su perfil.", "#/traductores"],
      ["Mediación y reconocimiento", "Otros agentes de mediación traductora y el estatus de su atribución.", "#/mediacion"],
      ["Los datos", "Cómo leer las bases —periodos, abreviaturas, glosario— y dónde descargarlas.", "#/metodologia"]
    ].forEach(([t, d, h]) => {
      const card = el("a", { class: "card", href: h });
      card.appendChild(el("h3", { text: t }));
      card.appendChild(el("p", { class: "muted", text: d }));
      card.appendChild(el("div", { class: "go", text: "Entrar →" }));
      grid.appendChild(card);
    });
    c3.appendChild(grid);
    s3.appendChild(c3); f.appendChild(s3);
    return f;
  };

  // ============================ PROYECTO ============================
  P.proyecto = function () {
    const f = page();
    f.appendChild(ui.hero({ kicker: "El proyecto", h: { pre: T.titulo + ".", italic: T.subtitulo, bold: "" } }));
    const s = sec(), c = cont();
    c.appendChild(ps(T.proyecto));

    c.appendChild(ui.divider());
    c.appendChild(el("h2", { text: "¿Qué información reúne el proyecto?" }));
    c.appendChild(el("p", { class: "narrow", text: T.dimensionesIntro }));
    const g = el("div", { class: "grid grid-3" });
    T.dimensiones.forEach(([t, d], i) => {
      const card = el("div", { class: "card" });
      card.appendChild(el("div", { class: "eyebrow", text: "Dimensión " + (i + 1) }));
      card.appendChild(el("h3", { text: t }));
      card.appendChild(el("p", { class: "muted", style: "font-size:.93rem", text: d }));
      g.appendChild(card);
    });
    c.appendChild(g);
    c.appendChild(ui.callout(T.dimensionesCierre, true));

    c.appendChild(ui.divider());
    c.appendChild(el("h2", { text: "¿Para qué sirve este mapa?" }));
    c.appendChild(ps(T.paraQue));
    const row = el("div", { class: "btn-row", style: "margin-top:8px" });
    row.appendChild(el("a", { class: "btn", href: "#/explorar", text: "Buscar en la base de datos" }));
    row.appendChild(el("a", { class: "btn btn--ghost", href: "#/metodologia", text: "Cómo leer los datos" }));
    c.appendChild(row);

    c.appendChild(ui.divider());
    c.appendChild(el("h2", { text: "Equipo", id: "equipo" }));
    const team = el("div", { class: "team", style: "margin-top:18px" });
    T.equipo.forEach(m => team.appendChild(ui.memberCard(m)));
    c.appendChild(team);

    c.appendChild(ui.divider());
    c.appendChild(el("h2", { text: "Agradecimientos", id: "agradecimientos" }));
    const ack = el("div", { class: "ack" });
    T.agradecimientos.forEach(a => {
      const row = el("div", { class: "ack-row" });
      const lg = el("div", { class: "ack-logo" });
      lg.appendChild(el("img", { src: a.logo, alt: a.alt, loading: "lazy" }));
      row.appendChild(lg);
      const tx = el("div", { class: "ack-txt" });
      a.lineas.forEach((l, i) => tx.appendChild(el("div", { class: i === a.lineas.length - 1 && a.lineas.length > 1 ? "ack-org" : "ack-line", text: l })));
      row.appendChild(tx);
      ack.appendChild(row);
    });
    c.appendChild(ack);
    f.appendChild(bands(c));
    return f;
  };

  // ============================ LOS TEXTOS ============================
  P.obras = function () {
    const f = page();
    f.appendChild(ui.hero({ kicker: "Análisis · Los textos", h: { pre: "Qué se ha traducido,", italic: "y hacia dónde", bold: "" },
      lead: "Ámbitos temáticos, géneros discursivos, dirección de la traducción y entidades editoras a lo largo de los tres periodos." }));
    const s = sec(), c = cont();
    c.appendChild(AZ.filters.renderBar());

    c.appendChild(V.catAnalysis({
      id: "textos_direccion", dimId: "direccion", defaultMode: "decada",
      title: { pre: "La dirección de la traducción", italic: "cambia dos veces", bold: "" },
      sub: "Cada barra reparte los registros de una década según la dirección de la traducción. Los misioneros traducen hacia el mapuzugun; la etapa etnográfica y la década de 1980 recogen textos mapuche y los vierten al español; desde los 2000 vuelve a predominar la traducción hacia el mapuzugun.",
      notePeriodo: "Composición de cada periodo según la dirección de la traducción. El promedio del periodo institucional esconde su giro interno: véase la vista por década.",
      breakdown: ["ambito", "trad_pueblo", "formato"]
    }));

    c.appendChild(V.catAnalysis({
      id: "textos_ambito", dimId: "ambito", maxCats: 8,
      title: { pre: "De la doctrina a", italic: "nuevos ámbitos de uso", bold: "" },
      sub: "Composición de cada periodo por ámbito. Lo religioso domina el periodo misional; lo tradicional mapuche, el etnográfico; en el institucional se suman la literatura, los textos editoriales, la educación y el derecho.",
      noteDecada: "Composición de cada década por ámbito (solo décadas con registros; n indica cuántos).",
      breakdown: ["direccion", "autor_pueblo", "alfabeto"]
    }));

    c.appendChild(V.analysis({
      id: "textos_generos",
      title: { pre: "Los géneros discursivos", italic: "de cada periodo", bold: "" },
      sub: "Los diez géneros más frecuentes en cada periodo (en cursiva, los géneros tradicionales mapuche). Haz clic en un género para ver sus registros.",
      modes: {
        periodo: { label: "Por periodo", render: rows => V.rankColumns(rows, "genero_disc", { topN: 10 }) },
        total: { label: "Total", render: rows => V.categoryBar(rows, "genero_disc", { hideEmpty: true, topN: 20 }),
          note: "Los veinte géneros discursivos con más registros. Un registro puede reunir varios géneros." }
      }, tall: true
    }));
    c.appendChild(el("p", { class: "muted", html: 'Las definiciones de cada género están en el <a href="#/metodologia?s=generos">glosario de géneros discursivos</a>.' }));

    c.appendChild(V.analysis({
      id: "textos_mandantes",
      title: "Quién publica: mandantes y editoriales",
      sub: "Las quince entidades con más registros. Imprentas misionales y universitarias en los primeros periodos; editoriales independientes, universidades y servicios públicos en el institucional.",
      tall: true,
      modes: {
        total: { label: "Total", render: rows => V.categoryBar(rows, "mandante", { hideEmpty: true, topN: 15 }) },
        cruce: { label: "Por periodo", render: rows => V.crossTab(rows, "mandante", "periodo", { hideEmpty: true, maxA: 16 }) }
      }
    }));

    c.appendChild(V.analysis({
      id: "textos_lenguas", short: true,
      title: "Más allá del español: otras lenguas",
      sub: "Registros en que interviene una lengua distinta del mapuzugun y del español, como lengua de origen o como lengua meta.",
      modes: { total: { label: "Total", render: rows => otherLangs(rows) } }
    }));
    s.appendChild(c); f.appendChild(s);
    return f;
  };

  function otherLangs(rows) {
    const skip = new Set(["Mapuzugun", "Español", "Indeterminada"]);
    const m = {};
    rows.forEach(r => {
      new Set(r.lo.filter(l => !skip.has(l))).forEach(l => { (m[l] = m[l] || { o: 0, d: 0 }).o++; });
      new Set(r.lm.filter(l => !skip.has(l))).forEach(l => { (m[l] = m[l] || { o: 0, d: 0 }).d++; });
    });
    const langs = Object.keys(m).sort((a, b) => (m[b].o + m[b].d) - (m[a].o + m[a].d));
    const rev = langs.slice().reverse();
    const gap = { borderColor: "#0C1A36", borderWidth: 1 };
    return {
      option: {
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
        legend: { bottom: 0 },
        grid: { left: 6, right: 20, top: 8, bottom: 40, containLabel: true },
        xAxis: { type: "value", minInterval: 1 },
        yAxis: { type: "category", data: rev },
        series: [
          { name: "Como lengua de origen", type: "bar", stack: "t", barMaxWidth: 22, itemStyle: Object.assign({ color: AZ.C.azul }, gap), data: rev.map(l => m[l].o) },
          { name: "Como lengua meta", type: "bar", stack: "t", barMaxWidth: 22, itemStyle: Object.assign({ color: AZ.C.cielo }, gap), data: rev.map(l => m[l].d) }
        ]
      },
      table: { columns: ["Lengua", "Como lengua de origen", "Como lengua meta"], rows: langs.map(l => [l, m[l].o, m[l].d]) }
    };
  }

  // ============================ LENGUAS Y ESCRITURA ============================
  P.lengua = function () {
    const f = page();
    f.appendChild(ui.hero({ kicker: "Análisis · Lenguas y escritura", h: { pre: "Cómo se escribe y", italic: "cómo se presenta", bold: "el mapuzugun" },
      lead: "Los sistemas de escritura empleados para el mapuzugun y las formas en que las lenguas conviven en la página." }));
    const s = sec(), c = cont();
    c.appendChild(AZ.filters.renderBar());

    c.appendChild(V.catAnalysis({
      id: "lengua_alfabeto", dimId: "alfabeto", defaultMode: "decada", maxCats: 8,
      title: { pre: "Del sistema propio a", italic: "los alfabetos normalizados", bold: "" },
      sub: "Composición de cada década según el alfabeto usado para el mapuzugun. Hasta 1980 casi todos los autores emplean un sistema propio; luego predomina el Alfabeto Mapuche Unificado y, desde los 2000, crece el Azümchefe.",
      breakdown: ["ambito", "trad_pueblo", "direccion"]
    }));
    const al = el("div", { class: "narrow" });
    al.appendChild(el("h3", { text: "Los sistemas de escritura registrados" }));
    c.appendChild(al);
    c.appendChild(ui.refTable(["Sistema", "Descripción"], T.alfabetos, ["term"]));

    c.appendChild(ui.divider());
    c.appendChild(V.catAnalysis({
      id: "lengua_formato", dimId: "formato", maxCats: 8,
      title: { pre: "Cómo conviven", italic: "las lenguas", bold: "en la página" },
      sub: "Composición de cada periodo según el formato de presentación. Las columnas caracterizan la etapa etnográfica; las páginas enfrentadas y los textos consecutivos, la institucional.",
      breakdown: ["ambito", "direccion"]
    }));
    c.appendChild(el("p", { class: "muted", html: 'Cada formato se describe en <a href="#/metodologia?s=formatos">Cómo leer los datos → Formato de presentación de las lenguas</a>.' }));

    c.appendChild(V.catAnalysis({
      id: "lengua_orden", dimId: "primera_lengua",
      title: { pre: "¿Qué lengua va", italic: "primero", bold: "?" },
      sub: "Lengua que aparece en primer lugar cuando el texto se presenta en más de una. El mapuzugun encabeza la mayoría de los registros.",
      breakdown: ["direccion", "ambito"]
    }));
    s.appendChild(c); f.appendChild(s);
    return f;
  };

  // ============================ AUTORAS Y AUTORES ============================
  function peopleStats(rows, roles) {
    const m = AZ.distinctPeople(rows, roles), arr = Array.from(m.values());
    return { n: arr.length, map: arr.filter(p => p.pueblo === "Sí").length, fem: arr.filter(p => p.genero === "Femenino").length };
  }

  P.autores = function () {
    const f = page(), rows = AZ.records();
    f.appendChild(ui.hero({ kicker: "Análisis · Autoras y autores", h: { pre: "Quiénes", italic: "escriben", bold: "" },
      lead: "Autoras y autores de las obras, y autoras y autores de los textos que estas incorporan: relatos, cantos y poemas recogidos en compilaciones." }));
    const s = sec(), c = cont();
    const a = peopleStats(rows, "autores"), t = peopleStats(rows, "autores_textos");
    c.appendChild(ui.statGrid([
      { val: AZ.num(a.n), lbl: "autoras y autores<br>de obras" },
      { val: AZ.num(t.n), lbl: "autoras y autores de<br>textos incorporados" },
      { val: AZ.num(AZ.distinctPeople(rows, ["autores", "autores_textos"]).size), lbl: "personas distintas<br>en total" },
      { val: AZ.num(Array.from(AZ.distinctPeople(rows, ["autores", "autores_textos"]).values()).filter(p => p.pueblo === "Sí").length), lbl: "de ellas, identificadas<br>como mapuche", acc: true }
    ]));
    c.appendChild(AZ.filters.renderBar());

    c.appendChild(V.catAnalysis({
      id: "autores_pueblo", dimId: "autor_pueblo",
      title: { pre: "La autoría mapuche", italic: "emerge", bold: "" },
      sub: `Composición de cada periodo según quién firma la obra. En el periodo misional, el ${share(byPer(rows, "Misional"), has("autor_pueblo", "Mapuche"))} % de los registros tiene autoría mapuche; en el etnográfico, el ${share(byPer(rows, "Etnográfico"), has("autor_pueblo", "Mapuche"))} %; en el institucional, el ${share(byPer(rows, "Institucional"), has("autor_pueblo", "Mapuche"))} %.`,
      breakdown: ["ambito", "direccion"]
    }));

    c.appendChild(V.catAnalysis({
      id: "autores_genero", dimId: "autor_genero", defaultMode: "decada",
      title: { pre: "Autoras:", italic: "una presencia reciente", bold: "" },
      sub: `Composición de cada década según el género de quienes firman la obra. La primera obra firmada por una mujer data de ${firstYear(rows, has("autor_genero", "Femenino"))}; en la década de 2010 hay una autora en el ${share(byDec(rows, 2010), has("autor_genero", "Femenino"))} % de los registros.`
    }));

    c.appendChild(V.analysis({
      id: "autores_ranking", tall: true,
      title: "Autoras y autores con más registros",
      sub: "Personas e instituciones que firman más registros. Haz clic en una barra para ver sus textos en el buscador.",
      modes: {
        obra: { label: "Autoría de la obra", render: rows => V.peopleRanking(AZ.rankPeople(rows, "autores", { topN: 18 })) },
        textos: { label: "Textos incorporados", render: rows => V.peopleRanking(AZ.rankPeople(rows, "autores_textos", { topN: 18 })),
          note: "Autoras y autores de los textos incorporados en compilaciones y otras publicaciones: narradores, cantores y poetas cuyos textos fueron recogidos por otros." }
      }
    }));

    c.appendChild(V.analysis({
      id: "autores_nuevos",
      title: "Cuándo aparecen nuevas voces",
      sub: "Personas que figuran por primera vez como autoras de una obra o de un texto incorporado, por década.",
      modes: {
        todos: { label: "Todas", render: rows => V.newcomers(AZ.cumulativeDistinct(rows, ["autores", "autores_textos"]), "autoras y autores") },
        mapuche: { label: "Mapuche", render: rows => V.newcomers(AZ.cumulativeDistinct(rows, ["autores", "autores_textos"], p => p.pueblo === "Sí"), "autoras y autores mapuche") },
        mujeres: { label: "Mujeres", render: rows => V.newcomers(AZ.cumulativeDistinct(rows, ["autores", "autores_textos"], p => p.genero === "Femenino"), "autoras"),
          note: "Autoras que figuran por primera vez, por década. El género solo se conoce para una parte de las personas registradas." }
      }
    }));
    s.appendChild(c); f.appendChild(s);
    return f;
  };

  // ============================ TRADUCTORAS Y TRADUCTORES ============================
  P.traductores = function () {
    const f = page(), rows = AZ.records();
    f.appendChild(ui.hero({ kicker: "Análisis · Traductoras y traductores", h: { pre: "Quiénes", italic: "traducen", bold: "" },
      lead: "Las personas e instituciones responsables de las traducciones: de los misioneros que se traducían a sí mismos a una mayoría de traductoras y traductores mapuche." }));
    const s = sec(), c = cont();
    const t = peopleStats(rows, "traductores");
    const ins = byPer(rows, "Institucional");
    c.appendChild(ui.statGrid([
      { val: AZ.num(t.n), lbl: "traductoras y traductores<br>identificados" },
      { val: AZ.num(t.map), lbl: "de ellos,<br>mapuche", acc: true },
      { val: AZ.num(t.fem), lbl: "traductoras<br>(mujeres)" },
      { val: share(ins, has("trad_pueblo", "No especificado")) + "%", lbl: "de los registros institucionales<br>no especifica quién tradujo" }
    ]));
    c.appendChild(AZ.filters.renderBar());

    c.appendChild(V.catAnalysis({
      id: "trad_pueblo", dimId: "trad_pueblo",
      title: { pre: "De misioneros a", italic: "traductores mapuche", bold: "" },
      sub: `Composición de cada periodo según quién es responsable de la traducción. Hay al menos una traductora o un traductor mapuche en el ${share(byPer(rows, "Misional"), has("trad_pueblo", "Mapuche"))} % de los registros misionales, el ${share(byPer(rows, "Etnográfico"), has("trad_pueblo", "Mapuche"))} % de los etnográficos y el ${share(ins, has("trad_pueblo", "Mapuche"))} % de los institucionales.`,
      breakdown: ["direccion", "ambito"]
    }));

    c.appendChild(V.catAnalysis({
      id: "trad_genero", dimId: "trad_genero", defaultMode: "decada",
      title: { pre: "Las traductoras", italic: "ganan terreno", bold: "" },
      sub: `Composición de cada década según el género de quienes traducen. Hasta 1980 las traductoras son una excepción (${(n => n === 1 ? "un registro" : n + " registros")(rows.filter(r => r.anio <= 1980).filter(has("trad_genero", "Femenino")).length)}); en la década de 2020 hay al menos una en el ${share(byDec(rows, 2020), has("trad_genero", "Femenino"))} % de los registros.`
    }));

    c.appendChild(V.catAnalysis({
      id: "trad_auto", dimId: "autotrad", hideEmpty: false,
      title: { pre: "Traducirse a sí mismo o", italic: "ser traducido", bold: "" },
      sub: "«Autotraducción»: al menos una de las personas que traduce es también autora de la obra o del texto. Era la norma entre los misioneros y en las publicaciones de la década de 1980; después la traducción se vuelve un oficio diferenciado.",
      breakdown: ["ambito", "direccion"]
    }));

    c.appendChild(V.analysis({
      id: "trad_ranking", tall: true,
      title: "Quiénes más traducen",
      sub: "Responsables de traducción con más registros. Haz clic en una barra para ver sus traducciones en el buscador.",
      modes: {
        todos: { label: "Todos", render: rows => V.peopleRanking(AZ.rankPeople(rows, "traductores", { topN: 20 })) },
        mujeres: { label: "Traductoras", render: rows => V.peopleRanking(AZ.rankPeople(rows, "traductores", { onlyPersons: true }).filter(p => p.genero === "Femenino").slice(0, 20)),
          note: "Traductoras con más registros (solo personas cuyo género consta en las bases de datos)." }
      }
    }));

    c.appendChild(V.analysis({
      id: "trad_nuevos",
      title: "Cuándo aparecen nuevas traductoras y traductores",
      sub: "Personas que figuran por primera vez como responsables de una traducción, por década.",
      modes: {
        todos: { label: "Todos", render: rows => V.newcomers(AZ.cumulativeDistinct(rows, "traductores"), "traductoras y traductores") },
        mapuche: { label: "Mapuche", render: rows => V.newcomers(AZ.cumulativeDistinct(rows, "traductores", p => p.pueblo === "Sí"), "traductoras y traductores mapuche") },
        mujeres: { label: "Mujeres", render: rows => V.newcomers(AZ.cumulativeDistinct(rows, "traductores", p => p.genero === "Femenino"), "traductoras") }
      }
    }));
    s.appendChild(c); f.appendChild(s);
    return f;
  };

  // ============================ MEDIACIÓN Y RECONOCIMIENTO ============================
  P.mediacion = function () {
    const f = page(), rows = AZ.records();
    f.appendChild(ui.hero({ kicker: "Análisis · Mediación y reconocimiento", h: { pre: "Quiénes más intervinieron,", italic: "y cuánto se les reconoció", bold: "" },
      lead: "Además de los responsables de cada traducción, el proyecto registra a otros agentes de mediación —intérpretes, consultores, revisores, correctores— y qué tan documentada está su participación." }));
    const s = sec(), c = cont();
    const mis = byPer(rows, "Misional");
    const med = AZ.distinctPeople(rows, "otros_agentes");
    const conAg = rows.filter(r => r.otros_agentes.length);
    c.appendChild(ui.statGrid([
      { val: AZ.num(conAg.length), lbl: "registros con otros agentes<br>de mediación" },
      { val: AZ.num(Array.from(med.values()).filter(p => p.pueblo === "Sí").length), lbl: "mediadoras y mediadores<br>mapuche con nombre", acc: true },
      { val: share(mis, has("estatus", "Presumible")) + "%", lbl: "de los registros misionales con<br>mediación mapuche solo presumible" },
      { val: AZ.num(rows.filter(r => r.otros_agentes.some(p => p.tipo === "anonimo")).length), lbl: "registros con mediadores<br>mapuche sin identificar" }
    ]));
    c.appendChild(AZ.filters.renderBar());

    c.appendChild(V.catAnalysis({
      id: "med_estatus", dimId: "estatus",
      title: { pre: "El estatus de atribución", italic: "en cada periodo", bold: "" },
      sub: "Entre los registros que consignan otros agentes de mediación, cómo se sabe que participaron. En el periodo misional casi todos suman una colaboración mapuche solo presumible junto a peritos declarados; después crecen las participaciones declaradas, documentadas e inferidas.",
      breakdown: ["otros_pueblo", "ambito", "direccion"]
    }));
    const defs = (AZ.store.glos.estatus || []).map(r => [r[0], r[1]]);
    c.appendChild(el("h3", { text: "Qué significa cada estatus" }));
    c.appendChild(ui.refTable(["Estatus", "Descripción"], defs, ["term"]));

    c.appendChild(ui.divider());
    c.appendChild(V.catAnalysis({
      id: "med_pueblo", dimId: "otros_pueblo",
      title: "Quiénes son los otros agentes de mediación",
      sub: "Composición de cada periodo, entre los registros que consignan otros agentes. «Mapuche» incluye tanto a personas con nombre como a hablantes sin identificar."
    }));

    c.appendChild(el("h2", { text: "Mediadoras y mediadores mapuche con nombre propio" }));
    c.appendChild(el("p", { class: "muted narrow", text: "Personas mapuche que las bases de datos registran como agentes de mediación traductora. Cada nombre lleva a sus registros en el buscador." }));
    c.appendChild(nameWall(rows));

    c.appendChild(ui.divider());
    const ins = byPer(rows, "Institucional");
    const noesp = ins.filter(has("trad_pueblo", "No especificado")).length;
    c.appendChild(ui.callout(`<p><strong>El anonimato no es solo cosa del pasado.</strong> En ${noesp} registros del periodo institucional (${AZ.pct(noesp, ins.length)}) la publicación no especifica quién es responsable de la traducción. Pueden consultarse en el <a href="#/explorar" id="lnk-noesp">buscador</a>.</p>`, true));
    s.appendChild(c); f.appendChild(s);
    f.querySelector("#lnk-noesp").addEventListener("click", ev => { ev.preventDefault(); AZ.filters.gotoExplorer({ trad_pueblo: "No especificado", periodo: "Institucional" }); });
    return f;
  };

  function nameWall(rows) {
    const w = el("div", { class: "namewall" });
    const set = new Map();
    rows.forEach(r => r.otros_agentes.forEach(p => { if (p.tipo === "persona" && p.pueblo === "Sí") set.set(p.canon, (set.get(p.canon) || 0) + 1); }));
    if (!set.size) { w.appendChild(el("p", { class: "muted", text: "—" })); return w; }
    Array.from(set.keys()).sort((a, b) => a.localeCompare(b, "es")).forEach(n => {
      const nm = el("button", { class: "nm", text: n });
      nm.addEventListener("click", () => AZ.filters.gotoExplorer({ q: n }));
      w.appendChild(nm);
    });
    return w;
  }

  // ============================ BUSCADOR ============================
  P.explorar = function () {
    const f = page(), st = AZ.stats();
    f.appendChild(ui.hero({ kicker: "Buscador", h: { pre: "Busca en", italic: "las bases de datos", bold: "" },
      lead: `Filtra y ordena los ${AZ.num(st.n_registros)} registros. Haz clic en una fila para ver todos sus metadatos.` }));
    const s = sec(), c = cont();
    c.appendChild(AZ.filters.scopeSwitch());
    c.appendChild(ui.explorer());
    c.appendChild(el("p", { class: "muted", style: "margin-top:16px;font-size:.9rem",
      html: 'Cada fila es un <strong>registro</strong>: un texto o conjunto de textos con características comunes dentro de una publicación. ¿Dudas sobre abreviaturas o categorías? Consulta <a href="#/metodologia">Cómo leer los datos</a>, donde también puedes <a href="#/descargas">descargar las bases completas</a>.' }));
    s.appendChild(c); f.appendChild(s);
    return f;
  };

  // ============================ CÓMO LEER LOS DATOS ============================
  P.metodologia = function () {
    const f = page(), m = AZ.store.meta, g = AZ.store.glos, all = AZ.store.all;
    f.appendChild(ui.hero({ kicker: "Los datos · Cómo leer los datos", h: { pre: "Periodos, abreviaturas", italic: "y criterios", bold: "" },
      lead: "Todo lo necesario para interpretar las bases de datos: cómo se organizan, qué significa cada código y cada categoría, y qué quedó fuera." }));
    const s = sec(), c = cont();
    const secs = [["periodos", "Los tres periodos"], ["alcance", "Chile y fuera de Chile"], ["registros", "Qué es un registro"],
      ["abreviaturas", "Abreviaturas"], ["formatos", "Formatos"], ["alfabetos", "Alfabetos"], ["estatus", "Estatus de atribución"],
      ["generos", "Géneros discursivos"], ["obras", "Obras mencionadas"], ["faltantes", "Obras no consultadas"],
      ["criterios", "Criterios de inclusión"], ["proceso", "Tratamiento de los datos"]];
    const nav = el("nav", { class: "subnav", "aria-label": "Secciones" });
    secs.forEach(([id, t]) => { const a = el("a", { href: "#/metodologia?s=" + id, text: t });
      a.addEventListener("click", ev => { ev.preventDefault(); const n = document.getElementById("m-" + id); if (n) n.scrollIntoView({ behavior: "smooth", block: "start" }); });
      nav.appendChild(a); });
    c.appendChild(nav);
    const H = (id, t) => { c.appendChild(ui.divider()); c.appendChild(el("h2", { id: "m-" + id, text: t, style: "scroll-margin-top:84px" })); };

    // --- periodos
    H("periodos", "Organización de los datos en tres periodos");
    c.appendChild(ps(T.periodosIntro));
    const pg = el("div", { class: "grid grid-3" });
    AZ.ORDER.periodo.forEach((per, i) => {
      const info = T.periodos[per], sub = all.filter(r => r.periodo === per);
      const card = el("div", { class: "card period-card" });
      card.style.setProperty("--pc", AZ.COLORS.periodo[per]);
      card.appendChild(el("h3", { text: `${i + 1}. Periodo ${per.toLowerCase()}` }));
      card.appendChild(el("div", { class: "years", text: info.anios }));
      card.appendChild(el("p", { class: "muted", style: "font-size:.92rem", text: info.texto }));
      card.appendChild(el("div", { class: "n", text: `${new Set(sub.map(r => r.pub)).size} publicaciones · ${sub.length} registros (incluye fuera de Chile)` }));
      pg.appendChild(card);
    });
    c.appendChild(pg);
    c.appendChild(el("p", { class: "muted", style: "margin-top:14px;font-size:.9rem", html: "<strong>Referencia bibliográfica.</strong> " + AZ.esc(T.refVillena) }));

    // --- alcance
    H("alcance", "Alcance territorial: Chile y fuera de Chile");
    const fuera = all.filter(r => r.alcance !== "Chile");
    const pre = all.filter(r => r.alcance === "Chile" && r.pais !== "Chile");
    const hito = m.hito_fronteras || 1816;
    const al = el("div", { class: "narrow" });
    al.innerHTML = `
      <p>El proyecto se centra en caracterizar el ecosistema de la traducción en mapuzugun <strong>en Chile</strong>. Sin embargo, también se han incorporado libros publicados en otros países —principalmente Argentina y España—, aunque <strong>no de manera sistemática</strong>: solo aquellos que se pueden adquirir desde Chile o consultar en bibliotecas chilenas.</p>
      <p>Por eso, los gráficos y el buscador muestran <strong>por defecto solo la información de Chile</strong>. Los ${fuera.length} registros publicados fuera de Chile pueden sumarse, de manera opcional, con el interruptor <em>«Incluir publicaciones fuera de Chile»</em> que aparece en cada sección.</p>
      <p>Como las bases incluyen textos anteriores a las fronteras político-administrativas actuales, se toma como hito el año <strong>${hito}</strong>: las publicaciones anteriores a esa fecha no se separan y se muestran junto a las de Chile, cualquiera sea su lugar de impresión (${pre.length} registros, impresos en ${Array.from(new Set(pre.map(r => r.pais))).join(", ")}).</p>`;
    c.appendChild(al);
    c.appendChild(V.analysis({ id: "met_paises", short: true, title: "Registros publicados fuera de Chile, por país",
      sub: `Publicaciones posteriores a ${hito} cuyo lugar de edición no es Chile. El país se infiere del lugar de edición indicado en la referencia bibliográfica.`,
      modes: { total: { label: "Total", render: () => {
        const b = V.categoryBar(fuera, "pais", { topN: 14 });
        b.option.tooltip.formatter = p => `<b>${AZ.esc(p.name)}</b><br>${p.value} registros`;
        b.table.columns = ["País", "Registros", "% de los registros fuera de Chile"];
        b.clickDim = null; return b; } } } }));

    // --- registros
    H("registros", "Qué es un registro");
    c.appendChild(ps([
      "Cada fila de las bases de datos es un <strong>registro</strong>: un texto, o un conjunto de textos, que comparten las mismas características (lenguas, formato, alfabeto, ámbito, género discursivo, autoría y traducción) dentro de una publicación. Una misma <strong>publicación</strong> aporta varios registros cuando reúne textos con características distintas; por ejemplo, una gramática misional que incluye un catecismo, un confesionario y unas coplas.",
      `En total, las bases reúnen ${AZ.num(m.todo.n_registros)} registros de ${AZ.num(m.todo.n_publicaciones)} publicaciones (${AZ.num(m.chile.n_registros)} registros de ${AZ.num(m.chile.n_publicaciones)} publicaciones en el alcance «Chile»). Salvo que se indique otra cosa, los gráficos cuentan registros.`,
      "Un registro puede tener más de un valor en una misma categoría (dos ámbitos, varios géneros discursivos, varias personas). En ese caso cuenta una vez en cada valor, por lo que las sumas de un gráfico pueden superar el número de registros.",
      "<strong>Colores.</strong> Una misma categoría conserva su color en todos los gráficos. El ocre señala siempre la categoría que el análisis sigue —lo mapuche o el mapuzugun, las mujeres, la participación solo presumible, la autotraducción—; el azul, su contraparte; el celeste, las instituciones o una tercera categoría, y el gris, los casos sin dato y el grupo «Otros»."
    ]));

    // --- abreviaturas
    H("abreviaturas", "Abreviaturas generales");
    c.appendChild(ui.refTable(["Abreviatura", "Significado"], g.abreviaturas || [], ["code"]));

    H("formatos", "Formato de presentación de las lenguas");
    c.appendChild(ui.refTable(["Código", "Forma completa", "Descripción"], (g.formatos || []).concat(T.formatosExtra), ["code", "term"]));
    c.appendChild(el("p", { class: "muted", style: "font-size:.88rem", text: "IND_JUNT y Pg_CONS aparecen solo en la base del periodo institucional." }));

    H("alfabetos", "Alfabetos y sistemas de escritura del mapuzugun");
    c.appendChild(ui.refTable(["Sistema", "Descripción"], T.alfabetos, ["term"]));

    H("estatus", "Estatus de atribución de la participación traductora");
    c.appendChild(el("p", { class: "narrow", text: "Se aplica a los «otros agentes de mediación traductora»: personas que, sin ser responsables de la traducción, contribuyeron a ella." }));
    c.appendChild(ui.refTable(["Estatus", "Descripción"], g.estatus || [], ["term"]));

    // --- géneros
    H("generos", "Géneros discursivos según ámbito");
    c.appendChild(el("p", { class: "narrow", text: "Glosario de los géneros discursivos registrados en los periodos misional y etnográfico. Escribe para filtrar." }));
    const q = el("input", { type: "search", class: "gloss-search", placeholder: "Buscar un género o ámbito…", "aria-label": "Buscar en el glosario" });
    c.appendChild(q);
    const gbox = el("div"); c.appendChild(gbox);
    const nrm = x => x.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const cnt = AZ.catCount(all, "genero_disc");
    function paintG() {
      const k = nrm(q.value.trim());
      const rws = (g.generos || []).filter(r => !k || nrm(r.join(" ")).includes(k));
      AZ.clear(gbox);
      const wrap = el("div", { class: "table-scroll" }), t = el("table", { class: "ref-table" });
      const hr = el("tr"); ["Género discursivo", "Ámbito", "Descripción", "Registros"].forEach(x => hr.appendChild(el("th", { text: x }))); t.appendChild(hr);
      rws.forEach(r => { const tr = el("tr");
        const td = el("td", { class: "term" });
        const a = el("a", { href: "#/explorar", text: r[1], title: "Ver los registros de este género" });
        a.addEventListener("click", ev => { ev.preventDefault(); AZ.setFuera(true, true); AZ.filters.gotoExplorer({ q: r[1] }); });
        td.appendChild(a); tr.appendChild(td);
        const ta = el("td"); ta.appendChild(el("span", { class: "tag" + (/mapuche/i.test(r[0]) ? " acc" : ""), text: r[0] })); tr.appendChild(ta);
        tr.appendChild(el("td", { text: r[2] }));
        tr.appendChild(el("td", { text: String(cnt.get(r[1]) || "—") }));
        t.appendChild(tr); });
      wrap.appendChild(t); gbox.appendChild(wrap);
      if (!rws.length) gbox.appendChild(el("p", { class: "muted", text: "Sin coincidencias." }));
    }
    q.addEventListener("input", paintG); paintG();

    // --- obras mencionadas
    H("obras", "Obras mencionadas");
    c.appendChild(el("p", { class: "narrow", text: "Referencias completas de las obras que se mencionan de forma abreviada en las notas de las bases de datos." }));
    (g.obras || []).forEach(([men, refs]) => {
      const d = el("details", { class: "acc-item" });
      d.appendChild(el("summary", { text: men }));
      const b = el("div", { class: "acc-body" });
      refs.forEach(r => b.appendChild(el("p", { text: r })));
      d.appendChild(b); c.appendChild(d);
    });

    // --- faltantes
    H("faltantes", "Obras documentadas en fuentes, pero que no se pudieron consultar");
    c.appendChild(el("p", { class: "narrow", text: "Estas obras aparecen citadas en la bibliografía, pero el equipo no pudo acceder a un ejemplar; por eso no forman parte de las bases de datos." }));
    AZ.ORDER.periodo.forEach(per => {
      const items = (m.textos_faltantes || []).filter(x => x.periodo === per);
      if (!items.length) return;
      c.appendChild(el("h3", { text: "Periodo " + per.toLowerCase(), style: "margin-top:18px" }));
      const ul = el("ul", { class: "reflist" });
      items.forEach(x => ul.appendChild(el("li", { text: x.obra })));
      c.appendChild(ul);
    });

    // --- criterios
    H("criterios", "Criterios de inclusión");
    const ol = el("ol", { class: "obs narrow" });
    (m.observaciones || []).forEach(o => ol.appendChild(el("li", { text: o })));
    c.appendChild(ol);

    // --- proceso
    H("proceso", "Tratamiento de los datos");
    const pr = el("div", { class: "narrow" });
    pr.innerHTML = `
      <p>Las planillas originales no se modifican. Para construir los gráficos y el buscador se aplica sobre ellas un proceso automático y reproducible:</p>
      <ul>
        <li><strong>Valores vacíos.</strong> Las marcas «x» y las celdas vacías se tratan como ausencia de dato.</li>
        <li><strong>Celdas con varios valores.</strong> Cada línea de una celda es un valor distinto (varias personas, varios géneros). En las columnas de otros agentes de mediación, una línea horizontal separa grupos: lo que está sobre la línea en una columna corresponde a lo que está sobre la línea en las columnas vecinas.</li>
        <li><strong>Nombres.</strong> Se unifican variantes de un mismo nombre (tildes, erratas, formas abreviadas).</li>
        <li><strong>Pueblo y género.</strong> Cuando una celda reúne a varias personas, la información se asigna a cada una solo si la correspondencia es inequívoca. Por eso el pueblo o el género de algunas personas figura como «sin dato», aunque el registro sí indique que entre ellas hay, por ejemplo, autoras mapuche.</li>
        <li><strong>País de publicación.</strong> Se infiere del lugar de edición que consta en la referencia bibliográfica.</li>
        <li><strong>Año.</strong> En los rangos («1895-1897») se usa el primer año; si la planilla indica el año original entre corchetes («[1673] 1863»), se usa ese.</li>
      </ul>`;
    c.appendChild(pr);

    c.appendChild(ui.divider());
    const go = el("div", { class: "btn-row" });
    go.appendChild(el("a", { class: "btn", href: "#/descargas", text: "Ir a la descarga de datos" }));
    go.appendChild(el("a", { class: "btn btn--ghost", href: "#/explorar", text: "Ir al buscador" }));
    c.appendChild(go);

    f.appendChild(bands(c));
    f._after = function () {
      const mm = (location.hash.split("?s=")[1] || "");
      const n = mm && document.getElementById("m-" + mm);
      if (n) setTimeout(() => n.scrollIntoView({ block: "start" }), 60);
    };
    return f;
  };

  // ============================ DESCARGA DE DATOS ============================
  P.descargas = function () {
    const f = page(), m = AZ.store.meta;
    f.appendChild(ui.hero({ kicker: "Los datos · Descarga de datos", h: { pre: "Descarga", italic: "las bases de datos", bold: "" },
      lead: "Las tres bases de datos elaboradas por el equipo, una por periodo, y una versión unificada lista para analizar." }));
    const s = sec(), c = cont();
    c.appendChild(el("h2", { text: "Bases de datos originales" }));
    c.appendChild(el("p", { class: "narrow", text: "Las planillas tal como las construyó el equipo de investigación. Cada archivo incluye, además de los registros, una hoja con las obras documentadas que no se pudieron consultar." }));
    const g = el("div", { class: "grid grid-3", style: "margin-top:18px" });
    (m.descargas || []).forEach(d => {
      const info = T.periodos[d.periodo], sub = AZ.store.all.filter(r => r.periodo === d.periodo);
      const prelim = /preliminar/.test(d.archivo), ext = d.archivo.split(".").pop();
      const card = el("div", { class: "card period-card" });
      card.style.setProperty("--pc", AZ.COLORS.periodo[d.periodo]);
      card.appendChild(el("h3", { text: "Periodo " + d.periodo.toLowerCase() }));
      card.appendChild(el("div", { class: "years", text: info.anios }));
      card.appendChild(el("p", { class: "muted", style: "font-size:.92rem", text: `${sub.length} registros de ${new Set(sub.map(r => r.pub)).size} publicaciones.` + (prelim ? " Versión preliminar: aún se están corroborando algunos datos." : "") }));
      card.appendChild(el("a", { class: "btn", href: "data/original/" + encodeURIComponent(d.archivo), download: "", text: "Descargar ." + ext, style: "margin-top:6px" }));
      g.appendChild(card);
    });
    c.appendChild(g);

    c.appendChild(ui.divider());
    c.appendChild(el("h2", { text: "Base unificada" }));
    const u = el("div", { class: "narrow" });
    u.innerHTML = `<p>Un solo archivo CSV con los ${AZ.num(m.todo.n_registros)} registros de los tres periodos, tal como se usan en los gráficos y en el buscador: con los nombres unificados, las abreviaturas desarrolladas y el país de publicación. El <a href="#/metodologia?s=proceso">tratamiento aplicado</a> se describe en «Cómo leer los datos».</p>`;
    c.appendChild(u);
    const row = el("div", { class: "btn-row", style: "margin-top:4px" });
    row.appendChild(el("a", { class: "btn", href: "data/az_rulpazugun.csv", download: "", text: "Descargar base unificada (.csv)" }));
    row.appendChild(el("a", { class: "btn btn--ghost", href: "#/explorar", text: "Descargar una selección desde el buscador" }));
    c.appendChild(row);

    c.appendChild(ui.divider());
    c.appendChild(ui.callout('<p><strong>Antes de usar los datos</strong>, revisa <a href="#/metodologia">Cómo leer los datos</a>: allí se explican los periodos, las abreviaturas, el alcance territorial (Chile y fuera de Chile) y los criterios de inclusión.</p>'));
    f.appendChild(bands(c));
    return f;
  };

})(window.AZ);
