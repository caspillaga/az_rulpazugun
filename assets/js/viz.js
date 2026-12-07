/* viz.js — constructores de gráficos ECharts + componente <analysis> con cambio de vista */
(function (AZ) {
  "use strict";
  const V = AZ.viz = {};
  const C = AZ.C;
  const GAP = { borderColor: "#0C1A36", borderWidth: 1 };          // separación entre segmentos
  const LEGEND = { bottom: 0, type: "scroll", textStyle: { color: C.texto2 } };

  // Color estable por entidad: semántico si existe; si no, por ranking global de la dimensión
  const rankCache = {};
  AZ.globalTop = function (dimId) {
    if (!rankCache[dimId]) rankCache[dimId] = AZ.sortedEntries(AZ.catCount(AZ.store.all, dimId, true)).map(e => e[0]);
    return rankCache[dimId];
  };
  function colorOf(dimId, cat) {
    const s = AZ.colorFor(dimId, cat);
    if (s) return s;
    const i = AZ.globalTop(dimId).indexOf(cat);
    return i >= 0 && i < AZ.palette.length ? AZ.palette[i] : C.gris;
  }
  V.colorOf = colorOf;
  const hasSemantic = dimId => !!AZ.colorFor(dimId, (AZ.ORDER[dimId] || [])[0]);

  // ===================== BUILDERS (devuelven {option, table, ...}) =====================

  // Barras horizontales: cuántos registros tiene cada categoría
  V.categoryBar = function (rows, dimId, opts) {
    opts = opts || {};
    const dim = AZ.DIM[dimId];
    const m = AZ.catCount(rows, dimId, opts.hideEmpty);
    let entries = AZ.sortedEntries(m);
    const ord = AZ.ORDER[dimId];
    if (ord && opts.keepOrder) entries.sort((a, b) => ord.indexOf(a[0]) - ord.indexOf(b[0]));
    if (opts.topN && entries.length > opts.topN) entries = entries.slice(0, opts.topN);
    const total = rows.length;
    const sem = hasSemantic(dimId);
    const names = entries.map(e => e[0]);
    const data = entries.map(e => ({ value: e[1], name: e[0],
      itemStyle: { color: (sem || opts.colorByCat) ? colorOf(dimId, e[0]) : (AZ.isEmptyCat(e[0]) ? C.gris : C.azul), borderRadius: [0, 4, 4, 0] } }));
    const option = {
      grid: { left: 16, right: 54, top: 8, bottom: 6, containLabel: true },
      tooltip: { trigger: "item", formatter: p => `<b>${AZ.esc(p.name)}</b><br>${p.value} registros · ${AZ.pct(p.value, total)} del total` },
      xAxis: { type: "value", minInterval: 1 },
      yAxis: { type: "category", data: names.slice().reverse(), axisLabel: { color: C.texto, width: 210, overflow: "truncate" } },
      series: [{ type: "bar", data: data.slice().reverse(), barMaxWidth: 22,
        label: { show: true, position: "right", color: C.texto2, formatter: p => p.value } }]
    };
    const table = { columns: [dim.label, "Registros", "% de los registros"],
      rows: entries.map(e => [e[0], e[1], AZ.pct(e[1], total)]) };
    return { option, table, clickDim: dimId };
  };

  // Barras 100 %: composición de cada periodo o década
  V.shareBars = function (rows, dimId, groupId, opts) {
    opts = opts || {};
    const dim = AZ.DIM[dimId];
    const x = AZ.crossGroup(rows, dimId, groupId, opts);
    const sums = x.groups.map((_, i) => x.cats.reduce((s, c) => s + x.counts[c][i], 0));
    const series = x.cats.map(c => ({
      name: c, type: "bar", stack: "t", barMaxWidth: 64,
      itemStyle: Object.assign({ color: colorOf(dimId, c) }, GAP),
      emphasis: { focus: "series" },
      data: x.counts[c].map((v, i) => ({ value: sums[i] ? +(100 * v / sums[i]).toFixed(1) : 0, n: v, tot: x.totals[i] }))
    }));
    const many = x.groups.length > 8;
    const option = {
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, formatter: ps => {
        const i = ps[0].dataIndex;
        let s = `<b>${x.labels[i]}</b> · ${x.totals[i]} registros<br>`;
        ps.filter(p => p.data.n).reverse().forEach(p => {
          s += `${p.marker}${AZ.esc(p.seriesName)}: <b>${p.data.n}</b> (${AZ.pct(p.data.n, p.data.tot)})<br>`;
        });
        return s; } },
      legend: Object.assign({ data: x.cats }, LEGEND),
      grid: { left: 6, right: 14, top: 14, bottom: 44, containLabel: true },
      xAxis: { type: "category", data: x.labels.map((l, i) => l + "\nn=" + x.totals[i]),
        axisLabel: { interval: 0, fontSize: many ? 10 : 12, lineHeight: 15, rotate: 0, hideOverlap: true } },
      yAxis: { type: "value", max: 100, axisLabel: { formatter: "{value}%" } },
      series
    };
    const table = { columns: [dim.label, ...x.labels.map((l, i) => `${l} (n=${x.totals[i]})`)],
      rows: x.cats.map(c => [c, ...x.counts[c].map((v, i) => `${v} (${AZ.pct(v, x.totals[i])})`)]) };
    return { option, table };
  };

  // Barras apiladas en números absolutos por década (eje continuo)
  V.decadeStack = function (rows, dimId, opts) {
    opts = opts || {};
    const dim = AZ.DIM[dimId];
    const periods = AZ.decades(rows);
    const idx = new Map(periods.map((d, i) => [d, i]));
    const { cats, folded } = AZ.catList(rows, dimId, opts);
    const counts = {}; cats.forEach(c => counts[c] = new Array(periods.length).fill(0));
    const seenPub = new Set();
    rows.forEach(r => {
      if (r.decada == null) return;
      if (opts.unit === "pub") { if (seenPub.has(r.pub)) return; seenPub.add(r.pub); }
      const used = new Set();
      dim.get(r).forEach(v => {
        const c = folded && folded.has(v) ? "Otros" : v;
        if (!counts[c] || used.has(c)) return; used.add(c);
        counts[c][idx.get(r.decada)]++;
      });
    });
    const unit = opts.unit === "pub" ? "publicaciones" : "registros";
    const option = {
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: v => v + " " + unit },
      legend: Object.assign({ data: cats }, LEGEND),
      grid: { left: 6, right: 14, top: 14, bottom: 40, containLabel: true },
      xAxis: { type: "category", data: periods.map(d => d + "s"), axisLabel: { hideOverlap: true } },
      yAxis: { type: "value", minInterval: 1 },
      series: cats.map(c => ({ name: c, type: "bar", stack: "t", barMaxWidth: 26,
        itemStyle: Object.assign({ color: colorOf(dimId, c) }, GAP), data: counts[c] }))
    };
    const table = { columns: [dim.label, ...periods.map(d => d + "s")], rows: cats.map(c => [c, ...counts[c]]) };
    return { option, table };
  };

  // Tabla cruzada categoría × categoría (barras horizontales apiladas)
  V.crossTab = function (rows, dimA, dimB, opts) {
    opts = opts || {};
    const A = AZ.DIM[dimA], B = AZ.DIM[dimB];
    const a = AZ.catList(rows, dimA, { hideEmpty: opts.hideEmpty, maxCats: opts.maxA || 10 });
    const b = AZ.catList(rows, dimB, { hideEmpty: opts.hideEmpty, maxCats: 6 });
    const counts = {}; a.cats.forEach(x => counts[x] = {});
    rows.forEach(r => {
      const as = new Set(A.get(r).map(v => a.folded && a.folded.has(v) ? "Otros" : v));
      const bs = new Set(B.get(r).map(v => b.folded && b.folded.has(v) ? "Otros" : v));
      as.forEach(x => { if (!counts[x]) return; bs.forEach(y => { counts[x][y] = (counts[x][y] || 0) + 1; }); });
    });
    const rev = a.cats.slice().reverse();
    const option = {
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      legend: Object.assign({ data: b.cats }, LEGEND),
      grid: { left: 16, right: 20, top: 8, bottom: 40, containLabel: true },
      xAxis: { type: "value", minInterval: 1 },
      yAxis: { type: "category", data: rev, axisLabel: { color: C.texto, width: 190, overflow: "truncate" } },
      series: b.cats.map(y => ({ name: y, type: "bar", stack: "t", barMaxWidth: 22,
        itemStyle: Object.assign({ color: colorOf(dimB, y) }, GAP), data: rev.map(x => counts[x][y] || 0) }))
    };
    const table = { columns: [A.label, ...b.cats], rows: a.cats.map(x => [x, ...b.cats.map(y => counts[x][y] || 0)]) };
    return { option, table };
  };

  // Ranking de personas e instituciones
  V.peopleRanking = function (arr, opts) {
    opts = opts || {};
    const col = p => p.tipo === "institucion" ? C.cielo : (p.pueblo === "Sí" ? C.fucsia : (p.pueblo === "No" ? C.azul : C.gris));
    const data = arr.map(p => ({ value: p.count, name: p.canon, itemStyle: { color: col(p), borderRadius: [0, 4, 4, 0] } }));
    const option = {
      grid: { left: 16, right: 44, top: 8, bottom: 6, containLabel: true },
      tooltip: { trigger: "item", formatter: p => {
        const rec = arr.find(x => x.canon === p.name) || {};
        return `<b>${AZ.esc(p.name)}</b><br>${p.value} registros en ${rec.pubs ? rec.pubs.size : "—"} publicaciones` +
          (rec.tipo === "institucion" ? "<br>Institución o colectivo" : (rec.pueblo === "Sí" ? "<br>Pueblo mapuche" : "")) +
          "<br><span style='color:#9FB2C9'>Clic para ver sus registros</span>"; } },
      xAxis: { type: "value", minInterval: 1 },
      yAxis: { type: "category", data: arr.map(p => p.canon).reverse(), axisLabel: { color: C.texto, width: 220, overflow: "truncate" } },
      series: [{ type: "bar", data: data.reverse(), barMaxWidth: 20,
        label: { show: true, position: "right", color: C.texto2, formatter: p => p.value } }]
    };
    const table = { columns: ["Persona o entidad", "Registros", "Publicaciones", "Pueblo mapuche"],
      rows: arr.map(p => [p.canon, p.count, p.pubs.size, p.tipo === "institucion" ? "—" : (p.pueblo === "Sin dato" ? "s/d" : p.pueblo)]) };
    const legend = [];
    if (arr.some(p => p.tipo !== "institucion" && p.pueblo === "Sí")) legend.push({ color: C.fucsia, label: "Persona mapuche" });
    if (arr.some(p => p.tipo !== "institucion" && p.pueblo === "No")) legend.push({ color: C.azul, label: "Persona no mapuche" });
    if (arr.some(p => p.tipo === "institucion")) legend.push({ color: C.cielo, label: "Institución o colectivo" });
    if (arr.some(p => p.tipo !== "institucion" && p.pueblo === "Sin dato")) legend.push({ color: C.gris, label: "Sin dato de pueblo" });
    return { option, table, clickPeople: true, legend };
  };

  // Personas nuevas por década (barras) — una sola serie
  V.newcomers = function (cd, label) {
    const option = {
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, formatter: ps => {
        const i = ps[0].dataIndex;
        return `<b>${cd.periods[i]}s</b><br>${cd.nuevos[i]} ${label} nuevos<br>${cd.acumulado[i]} acumulados desde 1606`; } },
      grid: { left: 6, right: 14, top: 22, bottom: 8, containLabel: true },
      xAxis: { type: "category", data: cd.periods.map(d => d + "s"), axisLabel: { hideOverlap: true } },
      yAxis: { type: "value", minInterval: 1 },
      series: [{ type: "bar", barMaxWidth: 26, itemStyle: { color: C.azul, borderRadius: [4, 4, 0, 0] }, data: cd.nuevos,
        label: { show: true, position: "top", color: C.texto2, fontSize: 11, formatter: p => p.value > 0 ? p.value : "" } }]
    };
    const table = { columns: ["Década", "Nuevos", "Acumulado"], rows: cd.periods.map((d, i) => [d + "s", cd.nuevos[i], cd.acumulado[i]]) };
    return { option, table };
  };

  // Listas ordenadas por periodo (HTML, no ECharts): p. ej. géneros discursivos más frecuentes
  V.rankColumns = function (rows, dimId, opts) {
    opts = opts || {};
    const wrap = AZ.el("div", { class: "rank-cols" });
    const tableRows = [];
    const mapuGenres = new Set((AZ.store.glos.generos || []).filter(g => /mapuche/i.test(g[0])).map(g => g[1]));
    AZ.ORDER.periodo.forEach(per => {
      const sub = rows.filter(r => r.periodo === per);
      if (!sub.length) return;
      const col = AZ.el("div", { class: "rank-col" });
      const h = AZ.el("h4", { text: `${per} · ${sub.length} registros` });
      h.style.borderColor = AZ.COLORS.periodo[per];
      col.appendChild(h);
      const e = AZ.sortedEntries(AZ.catCount(sub, dimId, true)).slice(0, opts.topN || 10);
      const max = e.length ? e[0][1] : 1;
      e.forEach(([k, v]) => {
        const row = AZ.el("div", { class: "rank-row", title: `${k}: ${v} registros (${AZ.pct(v, sub.length)})` });
        row.appendChild(AZ.el("span", { class: "nm" + (mapuGenres.has(k) ? " mapu-g" : ""), text: k }));
        row.appendChild(AZ.el("span", { class: "v", text: v + " · " + AZ.pct(v, sub.length) }));
        const bar = AZ.el("span", { class: "bar" }); const i = AZ.el("i");
        i.style.width = (100 * v / max) + "%"; i.style.background = AZ.COLORS.periodo[per];
        bar.appendChild(i); row.appendChild(bar);
        row.style.cursor = "pointer";
        row.addEventListener("click", () => AZ.filters.gotoExplorer({ q: k, periodo: per }));
        col.appendChild(row);
        tableRows.push([per, k, v, AZ.pct(v, sub.length)]);
      });
      wrap.appendChild(col);
    });
    return { html: wrap, table: { columns: ["Periodo", AZ.DIM[dimId].label, "Registros", "% del periodo"], rows: tableRows } };
  };

  // ===================== COMPONENTE <analysis> ==============================
  // cfg: { id, title, sub, tall, short, hideEmpty, modes:{key:{label, render(rows,ctx)->build, note}},
  //        defaultMode, breakdown:[{id,label}], onBreakdown(rows,bid,ctx)->build }
  V.analysis = function (cfg) {
    const wrap = AZ.el("section", { class: "analysis", id: cfg.id || null });
    const head = AZ.el("div", { class: "analysis-head" });
    head.appendChild(typeof cfg.title === "string" ? AZ.el("h3", { text: cfg.title })
      : AZ.heading(3, cfg.title.pre, cfg.title.italic, cfg.title.bold));
    const modeKeys = Object.keys(cfg.modes);
    const sw = AZ.el("div", { class: "viewswitch", role: "tablist" });
    if (modeKeys.length > 1) head.appendChild(sw);
    wrap.appendChild(head);
    const sub = AZ.el("p", { class: "sub", text: cfg.sub || "" });
    wrap.appendChild(sub);

    const chartDiv = AZ.el("div", { class: "chart" + (cfg.tall ? " tall" : "") + (cfg.short ? " short" : ""),
      role: "img", "aria-label": typeof cfg.title === "string" ? cfg.title : [cfg.title.pre, cfg.title.italic, cfg.title.bold].join(" ") });
    const htmlDiv = AZ.el("div", { class: "hidden" });
    wrap.appendChild(chartDiv); wrap.appendChild(htmlDiv);
    const legendBox = AZ.el("div", { class: "chart-legend" });
    wrap.appendChild(legendBox);

    const tools = AZ.el("div", { class: "chart-tools" });
    const btnTable = AZ.el("button", { text: "Ver como tabla" });
    const btnCSV = AZ.el("button", { text: "Descargar datos (CSV)" });
    tools.appendChild(btnTable); tools.appendChild(btnCSV);
    let hideEmpty = !!cfg.hideEmpty;
    if (cfg.hideEmpty) {
      const lbl = AZ.el("label", { class: "chk" });
      const chk = AZ.el("input", { type: "checkbox" }); chk.checked = true;
      chk.addEventListener("change", () => { hideEmpty = chk.checked; render(); });
      lbl.appendChild(chk); lbl.appendChild(document.createTextNode(" Ocultar registros sin información"));
      tools.appendChild(lbl);
    }
    let bdSelect = null;
    if (cfg.breakdown && cfg.breakdown.length) {
      const bd = AZ.el("span", { class: "breakdown" });
      bd.appendChild(AZ.el("label", { text: "Cruzar con:", for: "bd-" + (cfg.id || "") }));
      bdSelect = AZ.el("select", { id: "bd-" + (cfg.id || "") });
      cfg.breakdown.forEach(o => bdSelect.appendChild(AZ.el("option", { value: o.id, text: o.label })));
      bd.appendChild(bdSelect); tools.appendChild(bd);
    }
    wrap.appendChild(tools);
    const tableBox = AZ.el("div", { class: "hidden table-scroll" });
    wrap.appendChild(tableBox);

    let chart = null, current = cfg.defaultMode || modeKeys[0], lastBuild = null, tableVisible = false;

    function ensureChart() {
      if (!chart) {
        chart = echarts.init(chartDiv, "az");
        chart.on("click", p => {
          if (!lastBuild) return;
          if (lastBuild.clickPeople) AZ.filters.gotoExplorer({ q: p.name });
          else if (lastBuild.clickDim) AZ.filters.gotoExplorer({ [lastBuild.clickDim]: p.name });
        });
      }
      return chart;
    }

    function render() {
      const rows = AZ.filters.filtered();
      const ctx = { hideEmpty };
      const mode = cfg.modes[current];
      const build = (current === "cruce" && cfg.onBreakdown)
        ? cfg.onBreakdown(rows, bdSelect ? bdSelect.value : null, ctx) : mode.render(rows, ctx);
      lastBuild = build;
      sub.textContent = mode.note !== undefined ? mode.note : (cfg.sub || "");
      const empty = !rows.length || (build.table && !build.table.rows.length);
      if (empty || build.html) {
        if (chart) { chart.dispose(); chart = null; }
        chartDiv.classList.add("hidden"); htmlDiv.classList.remove("hidden");
        AZ.clear(htmlDiv);
        htmlDiv.appendChild(empty ? AZ.el("div", { class: "empty-state", text: "Ningún registro cumple estos filtros. Prueba a ampliar el periodo o quitar filtros." }) : build.html);
        AZ.clear(legendBox);
        renderTable(empty ? null : build.table);
        return;
      }
      htmlDiv.classList.add("hidden"); chartDiv.classList.remove("hidden");
      build.option.animation = false;   // primera pintura nítida y determinista
      ensureChart().setOption(build.option, true);
      chart.resize();
      renderTable(build.table);
      AZ.clear(legendBox);
      (build.legend || []).forEach(it => {
        const s = AZ.el("span", { class: "sw" });
        s.appendChild(AZ.el("span", { class: "dot", style: "background:" + it.color }));
        s.appendChild(document.createTextNode(it.label));
        legendBox.appendChild(s);
      });
    }

    function renderTable(table) {
      if (!table || !tableVisible) { tableBox.classList.add("hidden"); return; }
      const t = AZ.el("table", { class: "data-equiv" });
      const thead = AZ.el("tr");
      table.columns.forEach(c => thead.appendChild(AZ.el("th", { text: c })));
      t.appendChild(thead);
      table.rows.forEach(r => { const tr = AZ.el("tr"); r.forEach(c => tr.appendChild(AZ.el("td", { text: String(c) }))); t.appendChild(tr); });
      AZ.clear(tableBox); tableBox.appendChild(t); tableBox.classList.remove("hidden");
    }

    modeKeys.forEach(k => {
      const b = AZ.el("button", { text: cfg.modes[k].label, role: "tab" });
      if (k === current) b.classList.add("active");
      b.addEventListener("click", () => {
        current = k;
        AZ.$$(".viewswitch button", wrap).forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        if (bdSelect) bdSelect.parentElement.style.display = (k === "cruce") ? "" : "none";
        render();
      });
      sw.appendChild(b);
    });
    if (bdSelect) { bdSelect.addEventListener("change", render);
      bdSelect.parentElement.style.display = (current === "cruce") ? "" : "none"; }

    btnTable.addEventListener("click", () => { tableVisible = !tableVisible;
      btnTable.textContent = tableVisible ? "Ocultar tabla" : "Ver como tabla";
      if (lastBuild) renderTable(lastBuild.table); });
    btnCSV.addEventListener("click", () => {
      if (!lastBuild || !lastBuild.table) return;
      AZ.downloadCSV((cfg.id || "datos") + ".csv", [lastBuild.table.columns, ...lastBuild.table.rows]); });

    const unsub = AZ.filters.onChange(render);
    wrap._azCleanup = () => { unsub(); if (chart) { chart.dispose(); chart = null; } };
    requestAnimationFrame(render);
    AZ.viz._register(wrap, () => { if (chart) chart.resize(); });
    return wrap;
  };

  // Fábrica habitual: Total / Por periodo / Por década (+ Cruce)
  V.catAnalysis = function (cfg) {
    const d = cfg.dimId, o = { maxCats: cfg.maxCats || 6 };
    const modes = {};
    if (cfg.total !== false) modes.total = { label: "Total",
      render: (rows, ctx) => V.categoryBar(rows, d, { hideEmpty: ctx.hideEmpty, topN: cfg.topN || 14, keepOrder: cfg.keepOrder, colorByCat: true }) };
    modes.periodo = { label: "Por periodo", note: cfg.notePeriodo,
      render: (rows, ctx) => V.shareBars(rows, d, "periodo", Object.assign({ hideEmpty: ctx.hideEmpty }, o)) };
    modes.decada = { label: "Por década", note: cfg.noteDecada,
      render: (rows, ctx) => V.shareBars(rows, d, "decada", Object.assign({ hideEmpty: ctx.hideEmpty }, o)) };
    if (cfg.breakdown) modes.cruce = { label: "Cruce", render: () => ({}) };
    return V.analysis({
      id: cfg.id, title: cfg.title, sub: cfg.sub, tall: cfg.tall, hideEmpty: cfg.hideEmpty !== false,
      modes, defaultMode: cfg.defaultMode || "periodo",
      breakdown: cfg.breakdown ? cfg.breakdown.map(b => ({ id: b, label: AZ.DIM[b].label })) : null,
      onBreakdown: cfg.breakdown ? (rows, bid, ctx) => V.crossTab(rows, d, bid, { hideEmpty: ctx.hideEmpty }) : null
    });
  };

  // registro de gráficos vivos para resize/cleanup
  V._live = [];
  V._register = function (node, resizeFn) { V._live.push({ node, resizeFn }); };
  V.disposeAll = function () {
    V._live.forEach(x => { if (x.node._azCleanup) x.node._azCleanup(); });
    V._live = [];
  };
  window.addEventListener("resize", () => { V._live.forEach(x => { try { x.resizeFn(); } catch (e) {} }); });

})(window.AZ);
