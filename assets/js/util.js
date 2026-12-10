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

  // ---- paleta (azules nocturnos + acento ocre) ----
  AZ.C = {
    wenu:"#0A1B3D", indigo:"#122A54", azulProf:"#2A5B9C", estelar:"#4A90D9", celeste:"#8EC0EC",
    plata:"#9FB2C9", chod:"#E0A24A", glaciar:"#4FB3A0", crepusculo:"#8E90D6", rosa:"#D98C9B",
    linea:"#2A3F63", blanco:"#F2F7FD", gris:"#5A6B85",
    // alias usados por los gráficos
    azul:"#4A90D9", cielo:"#8EC0EC", fucsia:"#E0A24A", cian:"#4FB3A0", tinta:"#8E90D6",
    texto:"#F2F7FD", texto2:"#9FB2C9", linea2:"#1c2f4f"
  };
  // Categórica: azules primero; ocre, verde, violeta y rosa cuando hay muchas categorías
  AZ.palette = ["#4A90D9","#8EC0EC","#E0A24A","#4FB3A0","#8E90D6","#D98C9B","#2A5B9C"];
  const C = AZ.C, G = C.gris;
  // Reglas de consistencia entre gráficos:
  //  · ocre         = siempre la categoría que el análisis sigue (lo mapuche / el mapuzugun,
  //    las mujeres, lo solo presumible, la autotraducción);
  //  · azul         = su contraparte principal;
  //  · celeste      = instituciones o tercera categoría; violeta = no especificado;
  //  · gris         = sin dato, indeterminado y «Otros».
  //  Una misma categoría conserva su color en todos los gráficos y vistas.
  AZ.COLORS = {
    periodo: { "Misional":"#F2B632", "Etnográfico":"#8B6FF0", "Institucional":C.celeste },   // dorado, morado, celeste
    direccion: { "Hacia el mapuzugun":C.chod, "Desde el mapuzugun":C.estelar,
      "Ambas direcciones":C.celeste, "Indeterminada":G, "Sin dato":G },
    pueblo: { "Mapuche":C.chod, "No mapuche":C.estelar, "Institución o colectivo":C.celeste,
      "No especificado":C.crepusculo, "Sin dato":G },
    genero: { "Femenino":C.chod, "Masculino":C.estelar, "No binario":C.glaciar,
      "Institución o colectivo":C.celeste, "No especificado":C.crepusculo, "Sin dato":G },
    estatus: { "Declarada":C.estelar, "Documentada en fuente externa":C.celeste, "Inferida":C.crepusculo,
      "Presumible":C.chod, "Sin otros agentes registrados":G },
    alfabeto: { "Propio":C.celeste, "Alfabeto Mapuche Unificado":C.estelar, "Azümchefe":C.glaciar, "Ragileo":C.rosa,
      "ILV":C.crepusculo, "Fonológico / fonético":C.azulProf, "Otro":G, "Sin dato":G },
    primera_lengua: { "Mapuzugun primero":C.chod, "Español primero":C.estelar,
      "Otra lengua primero":C.celeste, "Alterna":C.crepusculo, "Sin dato":G },
    autotrad: { "Autotraducción":C.chod, "Traduce otra persona":C.estelar,
      "Sin traductor/a identificado":G },
    alcance: { "Chile":C.estelar, "Fuera de Chile":C.celeste }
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
