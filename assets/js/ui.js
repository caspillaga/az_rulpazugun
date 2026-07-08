/* ui.js — componentes de interfaz reutilizables */
(function (AZ) {
  "use strict";
  const U = AZ.ui = {};
  const el = AZ.el;

  U.hero = function (cfg) {
    const hero = el("section", { class: "hero" });
    hero.appendChild(el("div", { id: "hero-sky" }));
    const c = el("div", { class: "container" });
    if (cfg.kicker) c.appendChild(el("div", { class: "kicker", text: cfg.kicker }));
    c.appendChild(typeof cfg.h === "string" ? el("h1", { text: cfg.h })
      : AZ.heading(1, cfg.h.pre, cfg.h.italic, cfg.h.bold));
    if (cfg.lead) c.appendChild(el("p", { class: "lead", text: cfg.lead }));
    if (cfg.buttons) {
      const row = el("div", { class: "btn-row" });
      cfg.buttons.forEach(b => row.appendChild(
        el("a", { class: "btn" + (b.ghost ? " btn--ghost" : ""), href: b.href, text: b.text,
          download: b.download || null })));
      c.appendChild(row);
    }
    hero.appendChild(c);
    return hero;
  };

  U.statGrid = function (stats) {
    const g = el("div", { class: "kpis" });
    stats.forEach(s => {
      const node = el(s.href ? "a" : "div", { class: "stat", href: s.href || null });
      node.appendChild(el("span", { class: "val", text: s.val }));
      node.appendChild(el("span", { class: "lbl", html: s.lbl }));
      g.appendChild(node);
    });
    return g;
  };

  U.divider = () => el("div", { class: "divider", "aria-hidden": "true" });

  U.callout = (html, kelu) => el("div", { class: "callout" + (kelu ? " kelu" : ""), html });

  // Navegación entre secciones de Análisis (se muestra al pie de cada subsección)
  U.sectionNav = function (current) {
    const ANALISIS = [["obras", "Las obras"], ["lengua", "La lengua"], ["escritores", "Escritores"],
      ["traductores", "Traductores"], ["reconocimiento", "Reconocimiento"]];
    const s = el("section", { class: "section section--alt" });
    const c = el("div", { class: "container" });
    c.appendChild(el("h3", { class: "sn-title", text: "Seguir explorando" }));
    const row = el("div", { class: "section-nav-row" });
    ANALISIS.forEach(([r, label]) => {
      if (r === current) return;
      row.appendChild(el("a", { class: "section-nav-btn", href: "#/" + r, text: label }));
    });
    row.appendChild(el("a", { class: "section-nav-btn alt", href: "#/explorar", text: "Explorar datos →" }));
    c.appendChild(row); s.appendChild(c);
    return s;
  };

  U.sectionIntro = function (containerCls, h, sub) {
    const s = el("div", { class: containerCls || "" });
    s.appendChild(typeof h === "string" ? el("h2", { text: h }) : AZ.heading(2, h.pre, h.italic, h.bold));
    if (sub) s.appendChild(el("p", { class: "muted", html: sub }));
    return s;
  };

  U.personCard = function (p) {
    const card = el("div", { class: "person" });
    const photo = el("div", { class: "photo" });
    if (p.photo) photo.appendChild(el("img", { src: p.photo, alt: p.canon, loading: "lazy" }));
    else photo.textContent = (p.canon || "?").slice(0, 1);
    card.appendChild(photo);
    const body = el("div", { class: "pbody" });
    body.appendChild(el("div", { class: "pname", text: p.canon }));
    if (p.role) body.appendChild(el("div", { class: "prole", text: p.role }));
    if (p.pueblo === "Sí") body.appendChild(el("span", { class: "badge mapu-yes", text: "Pueblo mapuche" }));
    else if (p.tipo === "institucion") body.appendChild(el("span", { class: "badge inst", text: "Institución" }));
    card.appendChild(body);
    if (p.onclick) { card.style.cursor = "pointer"; card.addEventListener("click", p.onclick); }
    return card;
  };

  U.gallery = function (items) {
    const g = el("div", { class: "gallery" });
    items.forEach(it => {
      const gi = el("div", { class: "gitem" });
      const ph = el("div", { class: "ph" });
      if (it.img) ph.appendChild(el("img", { src: it.img, alt: it.title, style: "width:100%;height:100%;object-fit:cover" }));
      else ph.textContent = it.placeholder || "Imagen pendiente";
      gi.appendChild(ph);
      const cap = el("div", { class: "cap" });
      cap.appendChild(el("b", { text: it.title }));
      cap.appendChild(document.createTextNode(it.caption || ""));
      gi.appendChild(cap);
      g.appendChild(gi);
    });
    return g;
  };

  // ---------------- EXPLORADOR DE DATOS ----------------
  U.explorer = function () {
    const recs = AZ.store.records;
    const wrap = el("div");
    const toolbar = el("div", { class: "explorer-toolbar" });
    const search = el("input", { type: "search", placeholder: "Buscar por título, autor, traductor, referencia…", "aria-label": "Buscar" });
    toolbar.appendChild(search);

    const filterDefs = [
      ["fuente", "Corpus", r => [r.fuente]],
      ["ambito", "Ámbito", r => r.ambito.length ? r.ambito : ["Sin dato"]],
      ["direccion", "Dirección", r => [r.direccion]],
      ["estatus_atribucion", "Estatus", r => [r.estatus_atribucion]],
      ["grafemario", "Grafemario", r => [r.grafemario]]
    ];
    const selects = {};
    filterDefs.forEach(([id, label, get]) => {
      const vals = Array.from(AZ.countBy(recs, get).keys()).sort();
      const s = el("select", { "aria-label": label });
      s.appendChild(el("option", { value: "", text: label + ": todos" }));
      vals.forEach(v => s.appendChild(el("option", { value: v, text: v })));
      s.addEventListener("change", update);
      selects[id] = { sel: s, get };
      toolbar.appendChild(s);
    });
    wrap.appendChild(toolbar);

    // Prefiltro entrante (desde un gráfico)
    if (AZ.filters.pending) {
      const pf = AZ.filters.pending;
      if (pf.persona) search.value = pf.persona;
      Object.keys(pf).forEach(k => { if (selects[k]) selects[k].sel.value = pf[k]; });
      AZ.filters.pending = null;
    }

    const info = el("p", { class: "muted", style: "margin:6px 0" });
    wrap.appendChild(info);

    const tableWrap = el("div", { class: "table-wrap" });
    const table = el("table", { class: "explorer" });
    tableWrap.appendChild(table);
    wrap.appendChild(tableWrap);

    const cols = [
      ["anio", "Año", r => r.anio || "s.f."],
      ["titulo_display", "Título", r => r.titulo_display],
      ["fuente", "Corpus", r => r.fuente],
      ["direccion", "Dirección", r => r.direccion],
      ["ambito_principal", "Ámbito", r => r.ambito_principal],
      ["autor", "Autor/a", r => r.autores.map(p => p.canon).join(" · ") || "—"],
      ["traductor", "Traductor/a", r => r.traductores.map(p => p.canon).join(" · ") || "—"],
      ["estatus_atribucion", "Estatus", r => r.estatus_atribucion]
    ];
    let sortKey = "anio", sortDir = 1;

    function matches(r) {
      const q = search.value.trim().toLowerCase();
      if (q) {
        const hay = [r.titulo, r.referencia, r.mandante,
          ...r.autores.map(p => p.canon), ...r.traductores.map(p => p.canon),
          ...r.otros_agentes.map(p => p.canon)].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      for (const id in selects) {
        const v = selects[id].sel.value;
        if (v && !selects[id].get(r).includes(v)) return false;
      }
      return true;
    }

    function detailRow(r) {
      const tr = el("tr", { class: "detail-row" });
      const td = el("td", { colspan: cols.length });
      const grid = el("div", { class: "detail-grid" });
      const add = (label, val) => {
        if (!val || val === "Sin dato" || (Array.isArray(val) && !val.length)) return;
        const d = el("div");
        d.appendChild(el("span", { text: label }));
        d.appendChild(document.createTextNode(Array.isArray(val) ? val.join(" · ") : String(val)));
        grid.appendChild(d);
      };
      add("Título completo", r.titulo);
      add("Año (original)", r.anio_raw);
      add("Mandante / editorial", r.mandante);
      add("Lengua origen → meta", r.lengua_origen.join("·") + " → " + r.lengua_meta.join("·"));
      add("Formato bilingüe", r.formato);
      add("Grafemario", r.grafemario);
      add("Ámbito", r.ambito);
      add("Géneros", r.generos.map(g => g.raw));
      add("Autores", r.autores.map(p => p.canon + (p.pueblo === "Sí" ? " (mapuche)" : "")));
      add("Colaboradores", r.colaboradores.map(p => p.canon));
      add("Traductores", r.traductores.map(p => p.canon + (p.pueblo === "Sí" ? " (mapuche)" : "")));
      add("Otros agentes de mediación", r.otros_agentes.map(p => p.canon));
      add("Estatus de atribución", r.estatus_atribucion);
      add("Reedición", r.reedicion);
      add("Referencia bibliográfica", r.referencia);
      td.appendChild(grid);
      tr.appendChild(td);
      return tr;
    }

    function update() {
      let rows = recs.filter(matches);
      rows.sort((a, b) => {
        let va = a[sortKey], vb = b[sortKey];
        if (sortKey === "autor") { va = (a.autores[0] || {}).canon || ""; vb = (b.autores[0] || {}).canon || ""; }
        if (sortKey === "traductor") { va = (a.traductores[0] || {}).canon || ""; vb = (b.traductores[0] || {}).canon || ""; }
        if (va == null) va = ""; if (vb == null) vb = "";
        return (va > vb ? 1 : va < vb ? -1 : 0) * sortDir;
      });
      info.innerHTML = `Mostrando <b>${rows.length}</b> de ${recs.length} registros`;
      AZ.clear(table);
      const thead = el("tr");
      cols.forEach(([k, label]) => {
        const th = el("th", { text: label + (sortKey === k ? (sortDir > 0 ? " ▲" : " ▼") : "") });
        th.addEventListener("click", () => {
          if (sortKey === k) sortDir *= -1; else { sortKey = k; sortDir = 1; }
          update();
        });
        thead.appendChild(th);
      });
      table.appendChild(thead);
      rows.forEach(r => {
        const tr = el("tr", { class: "exp-row" });
        cols.forEach(([k, label, get]) => tr.appendChild(el("td", { text: String(get(r)) })));
        let open = false, dr = null;
        tr.addEventListener("click", () => {
          open = !open;
          if (open) { dr = detailRow(r); tr.after(dr); } else if (dr) { dr.remove(); }
        });
        table.appendChild(tr);
      });
    }

    search.addEventListener("input", update);
    update();
    return wrap;
  };

})(window.AZ);
