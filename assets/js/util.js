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

  // ---- paletas (propuesta §6.1) ----
  AZ.C = {
    wenu:"#0A1B3D", indigo:"#122A54", azul:"#2A5B9C", estelar:"#4A90D9",
    celeste:"#8EC0EC", plata:"#9FB2C9", kelu:"#B23A48", chod:"#E0A24A",
    glaciar:"#3E8E7E", crepusculo:"#6C6FB0", linea:"#2A3F63", blanco:"#F2F7FD"
  };
  // categórica (garantiza contraste)
  AZ.palette = ["#4A90D9","#8EC0EC","#E0A24A","#3E8E7E","#6C6FB0","#B23A48",
                "#2A5B9C","#c9a0dc","#7fd1c4","#f0c987","#5a6b85","#d98c8c"];
  // semánticas
  AZ.colorEstatus = {
    "Declarada":"#4A90D9","Documentada":"#3E8E7E","Inferida":"#E0A24A",
    "Presumible":"#B23A48","Sin dato":"#5A6B85"
  };
  AZ.colorPueblo = { "Mapuche":"#E0A24A","No mapuche":"#4A90D9","Otro pueblo":"#6C6FB0","Sin dato":"#5A6B85" };
  AZ.colorFuente = { "Misión":"#6C6FB0","Etno":"#4A90D9" };
  AZ.colorDir = {
    "Hacia el mapuzungun":"#E0A24A","Desde el mapuzungun":"#4A90D9",
    "Mixto":"#3E8E7E","Sin dato":"#5A6B85"
  };
  AZ.colorGenero = { "Masculino":"#4A90D9","Femenino":"#B23A48","Otro":"#6C6FB0","Sin dato":"#5A6B85" };

  AZ.colorFor = function (key, value) {
    if (key === "estatus_atribucion") return AZ.colorEstatus[value] || AZ.C.azul;
    if (key === "direccion") return AZ.colorDir[value] || AZ.C.azul;
    if (key === "fuente") return AZ.colorFuente[value] || AZ.C.azul;
    if (key === "genero" || key === "autor_genero" || key === "trad_genero")
      return AZ.colorGenero[value] || AZ.C.azul;
    if (key === "pueblo" || key === "autor_pueblo" || key === "trad_pueblo")
      return AZ.colorPueblo[value] || AZ.C.azul;
    return null;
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
