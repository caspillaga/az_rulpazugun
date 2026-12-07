/* util.js — helpers globales (namespace AZ) */
window.AZ = window.AZ || {};
(function (AZ) {
  "use strict";

  // ---- DOM ----
  AZ.el = function (tag, attrs, children) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === "class") e.className = attrs[k];
      else if (k === "html") e.innerHTML = attrs[k];
      else if (k === "text") e.textContent = attrs[k];
      else if (k.startsWith("on") && typeof attrs[k] === "function")
        e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    }
    if (children != null) (Array.isArray(children) ? children : [children])
      .forEach(c => { if (c == null) return;
        e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  };
  AZ.$ = (sel, ctx) => (ctx || document).querySelector(sel);
  AZ.$$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  AZ.clear = (node) => { while (node && node.firstChild) node.removeChild(node.firstChild); };

  // ---- format ----
  AZ.num = (n) => (n == null ? "—" : n.toLocaleString("es-CL"));
  AZ.pct = (n, tot) => (tot ? Math.round((n / tot) * 100) + "%" : "0%");
  AZ.esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---- paleta (blancos y azules; fucsia como acento puntual) ----
  AZ.C = {
    tinta:"#0B1F4B", marino:"#153A9E", azul:"#1D4ED8", celeste:"#4F9CF0", cielo:"#93C5FD", hielo:"#DBEAFE",
    fucsia:"#E6007E", verde:"#0FA968", violeta:"#7A2FBF", cian:"#06A0C4", gris:"#B4BFD1",
    texto:"#0F1E3D", texto2:"#4A5B7C", linea:"#D6E0F2", linea2:"#E8EEF9", fluor:"#3DFF9E", blanco:"#FFFFFF"
  };
  // Gama de azules (de distinto valor, para que se distingan también por claridad);
  // el fucsia queda como único acento y solo donde hay una categoría que destacar.
  AZ.palette = ["#1D4ED8","#93C5FD","#0B1F4B","#0FA968","#F29CCB","#06A0C4","#8FDDB8"];   // azules primero; verdes y rosa cuando hay muchas categorías
  const C = AZ.C, G = C.gris;
  // El color sigue a la entidad (no a su posición en el gráfico)
  // Reglas de consistencia entre gráficos:
  //  · fucsia intenso  = siempre la categoría que el análisis sigue (lo mapuche / el
  //    mapuzugun, las mujeres, lo solo presumible, la autotraducción);
  //  · azul            = su contraparte principal;
  //  · azul claro      = instituciones o tercera categoría; azul tinta = no especificado;
  //  · gris            = sin dato, indeterminado y «Otros».
  //  Una misma categoría conserva su color en todos los gráficos y vistas.
  AZ.COLORS = {
    periodo: { "Misional":C.cielo, "Etnográfico":C.azul, "Institucional":C.tinta },
    direccion: { "Hacia el mapuzugun":C.fucsia, "Desde el mapuzugun":C.azul,
      "Ambas direcciones":C.cielo, "Indeterminada":G, "Sin dato":G },
    pueblo: { "Mapuche":C.fucsia, "No mapuche":C.azul, "Institución o colectivo":C.cielo,
      "No especificado":C.tinta, "Sin dato":G },
    genero: { "Femenino":C.fucsia, "Masculino":C.azul, "No binario":C.verde,
      "Institución o colectivo":C.cielo, "No especificado":C.tinta, "Sin dato":G },
    estatus: { "Declarada":C.azul, "Documentada en fuente externa":C.cielo, "Inferida":C.tinta,
      "Presumible":C.fucsia, "Sin otros agentes registrados":G },
    alfabeto: { "Propio":C.cielo, "Alfabeto Mapuche Unificado":C.azul, "Azümchefe":C.verde, "Ragileo":"#F29CCB",
      "ILV":C.tinta, "Fonológico / fonético":C.cian, "Otro":G, "Sin dato":G },
    primera_lengua: { "Mapuzugun primero":C.fucsia, "Español primero":C.azul,
      "Otra lengua primero":C.cielo, "Alterna":C.tinta, "Sin dato":G },
    autotrad: { "Autotraducción":C.fucsia, "Traduce otra persona":C.azul,
      "Sin traductor/a identificado":G },
    alcance: { "Chile":C.azul, "Fuera de Chile":C.cielo }
  };
  const FAMILY = { autor_pueblo:"pueblo", trad_pueblo:"pueblo", autxt_pueblo:"pueblo", otros_pueblo:"pueblo",
    autor_genero:"genero", trad_genero:"genero" };
  AZ.colorFor = function (dim, value) {
    if (value === "Otros" || value === "Sin dato") return G;
    const m = AZ.COLORS[FAMILY[dim] || dim];
    return (m && m[value]) || null;
  };

  // ---- counting helpers ----
  AZ.countBy = function (rows, keyFn) {
    const m = new Map();
    rows.forEach(r => {
      const ks = keyFn(r);
      (Array.isArray(ks) ? ks : [ks]).forEach(k => {
        if (k == null || k === "") return;
        m.set(k, (m.get(k) || 0) + 1);
      });
    });
    return m;
  };
  AZ.sortedEntries = (map, desc = true) =>
    Array.from(map.entries()).sort((a, b) => desc ? b[1] - a[1] : a[1] - b[1]);

  // ---- CSV download ----
  AZ.downloadCSV = function (filename, rows) {
    const csv = rows.map(r => r.map(c => {
      const s = String(c == null ? "" : c);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(",")).join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const a = AZ.el("a", { href: URL.createObjectURL(blob), download: filename });
    document.body.appendChild(a); a.click(); a.remove();
  };

  // ---- gloss tooltip para términos mapuche ----
  let gp = null;
  AZ.glossTerm = function (term, gloss) {
    const s = AZ.el("span", { class: "mapu", text: term, tabindex: "0",
      "aria-label": term + (gloss ? " — " + gloss : "") });
    if (!gloss) return s;
    const show = (ev) => {
      hide();
      gp = AZ.el("span", { class: "gloss-pop", html: "<b>" + AZ.esc(term) + "</b> — " + AZ.esc(gloss) });
      document.body.appendChild(gp);
      const r = s.getBoundingClientRect();
      gp.style.left = Math.min(r.left, window.innerWidth - 250) + "px";
      gp.style.top = (r.bottom + 6) + "px";
    };
    const hide = () => { if (gp) { gp.remove(); gp = null; } };
    s.addEventListener("mouseenter", show); s.addEventListener("focus", show);
    s.addEventListener("mouseleave", hide); s.addEventListener("blur", hide);
    return s;
  };

  // Heading recto + cursiva + negrita (patrón editorial del sitio de referencia)
  AZ.heading = function (level, pre, italic, bold) {
    const h = AZ.el("h" + level);
    if (pre) h.appendChild(document.createTextNode(pre + " "));
    if (italic) h.appendChild(AZ.el("em", { text: italic + " " }));
    if (bold) h.appendChild(AZ.el("strong", { text: bold }));
    return h;
  };

})(window.AZ);
