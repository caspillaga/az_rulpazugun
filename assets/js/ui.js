/* ui.js — componentes de interfaz reutilizables */
(function (AZ) {
  "use strict";
  const U = AZ.ui = {};
  const el = AZ.el;

  U.hero = function (cfg) {
    const hero = el("section", { class: "hero" + (cfg.home ? "" : " hero--page") });
    const c = el("div", { class: "container" });
    if (cfg.kicker) c.appendChild(el("div", { class: "kicker", text: cfg.kicker }));
    c.appendChild(typeof cfg.h === "string" ? el("h1", { text: cfg.h }) : AZ.heading(1, cfg.h.pre, cfg.h.italic, cfg.h.bold));
    if (cfg.lead) c.appendChild(el("p", { class: "lead", text: cfg.lead }));
    if (cfg.buttons) {
      const row = el("div", { class: "btn-row" });
      cfg.buttons.forEach(b => row.appendChild(el("a", { class: "btn" + (b.ghost ? " btn--ghost" : ""), href: b.href, text: b.text })));
      c.appendChild(row);
    }
    hero.appendChild(c);
    return hero;
  };

  U.statGrid = function (stats) {
    const g = el("div", { class: "kpis" });
    stats.forEach(s => {
      const node = el(s.href ? "a" : "div", { class: "stat" + (s.acc ? " acc" : ""), href: s.href || null });
      node.appendChild(el("span", { class: "val", text: s.val }));
      node.appendChild(el("span", { class: "lbl", html: s.lbl }));
      g.appendChild(node);
    });
    return g;
  };

  U.divider = () => el("div", { class: "divider", "aria-hidden": "true" });
  U.callout = (html, acc) => el("div", { class: "callout" + (acc ? " acc" : ""), html });

  U.sectionNav = function (current) {
    const s = el("section", { class: "section section--alt" });
    const c = el("div", { class: "container" });
    c.appendChild(el("h3", { class: "sn-title", text: "Seguir explorando" }));
    const row = el("div", { class: "section-nav-row" });
    AZ.ANALISIS.forEach(([r, label]) => { if (r !== current) row.appendChild(el("a", { class: "section-nav-btn", href: "#/" + r, text: label })); });
    row.appendChild(el("a", { class: "section-nav-btn alt", href: "#/explorar", text: "Ir al buscador →" }));
    c.appendChild(row); s.appendChild(c);
    return s;
  };
  AZ.ANALISIS = [["obras", "Los textos"], ["lengua", "Lenguas y escritura"], ["autores", "Autoras y autores"],
    ["traductores", "Traductoras y traductores"], ["mediacion", "Mediación y reconocimiento"]];

  U.memberCard = function (m) {
    const card = el("article", { class: "member" });
    const photo = el("div", { class: "photo" });
    if (m.foto) {
      const img = el("img", { src: m.foto, alt: "Retrato de " + m.nombre, loading: "lazy" });
      if (m.pos) img.style.objectPosition = m.pos;
      photo.appendChild(img);
      if (m.credito) photo.appendChild(el("span", { class: "credit", text: m.credito }));
    } else photo.textContent = m.nombre.slice(0, 1);
    card.appendChild(photo);
    const body = el("div", { class: "mbody" });
    body.appendChild(el("div", { class: "mname", text: m.nombre }));
    body.appendChild(el("div", { class: "mrole", text: m.rol }));
    if (m.bio) body.appendChild(el("p", { class: "mbio", text: m.bio }));
    else body.appendChild(el("span", { class: "pending", text: "Reseña biográfica pendiente" }));
    card.appendChild(body);
    return card;
  };

  // tabla de referencia simple
  U.refTable = function (columns, rows, classes) {
    const wrap = el("div", { class: "table-scroll" });
    const t = el("table", { class: "ref-table" });
    const hr = el("tr"); columns.forEach(c => hr.appendChild(el("th", { text: c }))); t.appendChild(hr);
    rows.forEach(r => { const tr = el("tr");
      r.forEach((c, i) => tr.appendChild(el("td", { class: (classes && classes[i]) || null, text: c }))); t.appendChild(tr); });
    wrap.appendChild(t);
    return wrap;
  };

  // ---------------- BUSCADOR ----------------
  const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const people = (ps) => Array.from(new Set(ps.map(p => p.canon)));

  U.explorer = function () {
    const wrap = el("div");
    const toolbar = el("div", { class: "explorer-toolbar" });
    const search = el("input", { type: "search", placeholder: "Buscar por título, persona, género discursivo, editorial, referencia…", "aria-label": "Buscar" });
    toolbar.appendChild(search);

    const filterDefs = [["periodo", "Periodo"], ["ambito", "Ámbito"], ["direccion", "Dirección"], ["alfabeto", "Alfabeto"],
      ["formato", "Formato"], ["trad_pueblo", "Traducción: pueblo"], ["estatus", "Estatus de atribución"], ["pais", "País"]];
    const selects = {};
    filterDefs.forEach(([id, label]) => {
      const s = el("select", { "aria-label": label });
      s.addEventListener("change", () => { update(); });
      selects[id] = s; toolbar.appendChild(s);
    });
    function fillSelects() {
      const recs = AZ.records();
      filterDefs.forEach(([id, label]) => {
        const s = selects[id], cur = s.value;
        const vals = AZ.sortedEntries(AZ.catCount(recs, id));
        AZ.clear(s);
        s.appendChild(el("option", { value: "", text: label + ": todos" }));
        vals.forEach(([v, n]) => s.appendChild(el("option", { value: v, text: `${v} (${n})` })));
        s.value = vals.some(e => e[0] === cur) ? cur : "";
      });
      selects.pais.classList.toggle("hidden", !AZ.scope.fuera);
    }
    const clearBtn = el("button", { class: "linkbtn", text: "Limpiar", onclick: () => {
      search.value = ""; Object.values(selects).forEach(s => s.value = ""); update(); } });
    toolbar.appendChild(clearBtn);
    wrap.appendChild(toolbar);

    const infoRow = el("div", { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin:4px 0 8px" });
    const info = el("span", { class: "muted", style: "font-size:.9rem" });
    const dl = el("button", { class: "linkbtn", text: "Descargar esta selección (CSV)" });
    infoRow.append(info, dl); wrap.appendChild(infoRow);

    const tableWrap = el("div", { class: "table-wrap" });
    const table = el("table", { class: "explorer" });
    tableWrap.appendChild(table); wrap.appendChild(tableWrap);

    const cols = [
      ["anio", "Año", r => r.anio_raw || "s. f."],
      ["titulo", "Título", r => cut(r.titulo, 150)],
      ["periodo", "Periodo", r => r.periodo],
      ["direccion", "Lenguas", r => (r.lo.join("/") || "—") + " → " + (r.lm.join("/") || "—")],
      ["ambito", "Ámbito · género", r => r.ambito.join(", ") + (r.generos.length ? " · " + r.generos.slice(0, 3).join(", ") + (r.generos.length > 3 ? "…" : "") : "")],
      ["autor", "Autoría", r => short(people(r.autores).map(n => cut(n, 60)))],
      ["traductor", "Traducción", r => short(people(r.traductores).map(n => cut(n, 60)))]
    ];
    // textos largos: se cortan en un límite de palabra (el texto completo está en el detalle)
    function cut(t, n) { if (t.length <= n) return t; const c = t.slice(0, n); return c.slice(0, Math.max(c.lastIndexOf(" "), n - 30)).replace(/[\s,;:.]+$/, "") + "…"; }
    function short(a) { return a.length ? a.slice(0, 2).join(" · ") + (a.length > 2 ? ` (+${a.length - 2})` : "") : "—"; }
    let sortKey = "anio", sortDir = 1, current = [];

    function hay(r) {
      if (!r._hay) r._hay = norm([r.titulo, r.referencia, r.mandante.join(" "), r.generos.join(" "), r.ambito.join(" "), r.pais,
        ...["autores", "colaboradores", "autores_textos", "traductores", "otros_agentes"].flatMap(k => r[k].map(p => p.canon))].join(" | "));
      return r._hay;
    }
    function matches(r) {
      const q = norm(search.value.trim());
      if (q && !q.split(/\s+/).every(w => hay(r).includes(w))) return false;
      for (const id in selects) { const v = selects[id].value; if (v && !AZ.DIM[id].get(r).includes(v)) return false; }
      return true;
    }

    function personList(ps, withStatus) {
      const span = el("span");
      const seen = new Set();
      ps.forEach(p => {
        const k = p.canon + "|" + (p.estatus || ""); if (seen.has(k)) return; seen.add(k);
        const one = el("span", { style: "display:block;margin-bottom:2px" });
        if (p.tipo === "persona") {
          const a = el("a", { href: "#/explorar", text: p.canon, title: "Ver todos los registros de " + p.canon });
          a.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); search.value = p.canon;
            Object.values(selects).forEach(s => s.value = ""); update(); window.scrollTo({ top: 0, behavior: "smooth" }); });
          one.appendChild(a);
        } else one.appendChild(document.createTextNode(p.canon));
        if (p.pueblo === "Sí") one.appendChild(el("span", { class: "tag acc", text: "mapuche", style: "margin-left:6px" }));
        if (withStatus && p.estatus && p.estatus !== "Sin dato") one.appendChild(el("span", { class: "tag", text: p.estatus, style: "margin-left:6px" }));
        if (p.rol) one.appendChild(el("span", { class: "muted", text: " — " + p.rol, style: "font-size:.8rem" }));
        span.appendChild(one);
      });
      return span;
    }

    function detailRow(r) {
      const tr = el("tr", { class: "detail-row" });
      const td = el("td", { colspan: cols.length });
      const grid = el("div", { class: "detail-grid" });
      const add = (label, val, wide) => {
        if (val == null || val === "" || (Array.isArray(val) && !val.length)) return;
        const d = el("div", { class: wide ? "wide" : null });
        d.appendChild(el("span", { class: "dl", text: label }));
        if (val instanceof Node) d.appendChild(val);
        else d.appendChild(document.createTextNode(Array.isArray(val) ? val.join(" · ") : String(val)));
        grid.appendChild(d);
      };
      add("Título", r.titulo, true);
      add("Año", r.anio_raw);
      add("Periodo", r.periodo);
      add("Mandante o editorial", r.mandante);
      add("País de publicación", r.pais + (r.alcance === "Chile" && r.pais !== "Chile" ? " (anterior a 1816: se muestra junto a Chile)" : ""));
      add("Lengua de origen → lengua meta", (r.lo.join(" / ") || "—") + " → " + (r.lm.join(" / ") || "—"));
      add("Formato de presentación", r.formato);
      add("Orden de las lenguas", r.orden);
      add("Alfabeto", r.alfabeto);
      add("Ámbito", r.ambito);
      add("Género discursivo", r.generos);
      if (r.autores.length) add("Autor/a", personList(r.autores));
      if (r.colaboradores.length) add("Colaboradores/as", personList(r.colaboradores));
      if (r.autores_textos.length) add("Autor/a de los textos incorporados", personList(r.autores_textos));
      if (r.traductores.length) add("Responsable de la traducción", personList(r.traductores));
      if (r.otros_agentes.length) add("Otros agentes de mediación traductora", personList(r.otros_agentes, true));
      add("Nota sobre el texto", r.nota, true);
      add("Nota sobre la autoría", r.nota_autoria, true);
      add("Nota sobre la traducción", r.nota_traduccion, true);
      add("Reedición", r.reedicion, true);
      add("Referencia bibliográfica", r.referencia, true);
      td.appendChild(grid); tr.appendChild(td);
      return tr;
    }

    function sortVal(r, k) {
      if (k === "anio") return r.anio || 0;
      if (k === "autor") return norm((r.autores[0] || {}).canon || "\uffff");
      if (k === "traductor") return norm((r.traductores[0] || {}).canon || "\uffff");
      if (k === "ambito") return norm(r.ambito[0] || "\uffff");
      return norm(r[k]);
    }

    function update() {
      const recs = AZ.records();
      current = recs.filter(matches);
      current.sort((a, b) => { const va = sortVal(a, sortKey), vb = sortVal(b, sortKey); return (va > vb ? 1 : va < vb ? -1 : 0) * sortDir; });
      const pubs = new Set(current.map(r => r.pub)).size;
      info.innerHTML = `<b style="color:var(--tinta)">${current.length}</b> registros de ${recs.length} · ${pubs} publicaciones` +
        (AZ.scope.fuera ? "" : " · solo Chile");
      Object.values(selects).forEach(s => s.classList.toggle("set", !!s.value));
      AZ.clear(table);
      const thead = el("tr");
      cols.forEach(([k, label]) => {
        const th = el("th", { text: label + (sortKey === k ? (sortDir > 0 ? " ▲" : " ▼") : ""), title: "Ordenar por " + label.toLowerCase() });
        th.addEventListener("click", () => { if (sortKey === k) sortDir *= -1; else { sortKey = k; sortDir = 1; } update(); });
        thead.appendChild(th);
      });
      table.appendChild(thead);
      if (!current.length) {
        const tr = el("tr"); tr.appendChild(el("td", { colspan: cols.length, class: "empty-state",
          text: "Ningún registro coincide con la búsqueda." + (AZ.scope.fuera ? "" : " Prueba a incluir las publicaciones fuera de Chile.") }));
        table.appendChild(tr); return;
      }
      const fragm = document.createDocumentFragment();
      current.forEach(r => {
        const tr = el("tr", { class: "exp-row", tabindex: "0" });
        cols.forEach(([k, label, get]) => {
          const td = el("td", { class: k === "titulo" ? "t" : null, text: String(get(r)) });
          if (k === "titulo" && r.alcance !== "Chile") td.appendChild(el("span", { class: "tag acc", text: r.pais, style: "margin-left:8px" }));
          tr.appendChild(td);
        });
        let dr = null;
        const toggle = () => { if (dr) { dr.remove(); dr = null; } else { dr = detailRow(r); tr.after(dr); } };
        tr.addEventListener("click", toggle);
        tr.addEventListener("keydown", e => { if (e.key === "Enter") toggle(); });
        fragm.appendChild(tr);
      });
      table.appendChild(fragm);
    }

    dl.addEventListener("click", () => {
      const j = a => a.join(" · ");
      const head = ["Año", "Título", "Periodo", "País", "Mandante o editorial", "Lengua de origen", "Lengua meta", "Formato", "Orden",
        "Alfabeto", "Ámbito", "Género discursivo", "Autor/a", "Colaboradores/as", "Autor/a de textos incorporados",
        "Responsable de la traducción", "Otros agentes de mediación", "Estatus de atribución", "Reedición", "Referencia"];
      AZ.downloadCSV("az_rulpazugun_seleccion.csv", [head].concat(current.map(r => [r.anio_raw, r.titulo, r.periodo, r.pais,
        j(r.mandante), j(r.lo), j(r.lm), j(r.formato), j(r.orden), j(r.alfabeto), j(r.ambito), j(r.generos), j(people(r.autores)),
        j(people(r.colaboradores)), j(people(r.autores_textos)), j(people(r.traductores)), j(people(r.otros_agentes)),
        j(r.estatus), r.reedicion, r.referencia])));
    });

    function applyPending() {
      const pf = AZ.filters.pending; if (!pf) return;
      AZ.filters.pending = null;
      search.value = pf.q || "";
      Object.keys(selects).forEach(k => { selects[k].value = ""; });
      Object.keys(pf).forEach(k => { if (selects[k]) selects[k].value = pf[k]; });
    }
    let t = null;
    search.addEventListener("input", () => { clearTimeout(t); t = setTimeout(update, 120); });
    AZ.onScope(() => { fillSelects(); update(); });
    fillSelects(); applyPending(); update();
    return wrap;
  };

})(window.AZ);
