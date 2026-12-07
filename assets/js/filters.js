/* filters.js — barra de filtros de sección + interruptor de alcance + enlaces al buscador */
(function (AZ) {
  "use strict";
  const F = AZ.filters = {};
  let subs = [], bars = [];
  const state = F.state = { yMin: null, yMax: null, periodo: new Set(), ambito: new Set(), direccion: new Set() };
  F.pending = null; // prefiltro para el buscador

  F.initBounds = function () {
    const ys = AZ.store.all.map(r => r.anio).filter(Boolean);
    F.BOUNDS = { min: Math.min(...ys), max: Math.max(...ys) };
    state.yMin = F.BOUNDS.min; state.yMax = F.BOUNDS.max;
  };
  F.reset = function (silent) {
    state.yMin = F.BOUNDS.min; state.yMax = F.BOUNDS.max;
    state.periodo.clear(); state.ambito.clear(); state.direccion.clear();
    if (!silent) F.notify();
  };
  F.onChange = function (fn) { subs.push(fn); return () => { subs = subs.filter(s => s !== fn); }; };
  F.clearSubs = function () { subs = []; bars = []; };
  F.notify = function () { bars.forEach(b => b.update()); subs.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }); };

  F.filtered = function () {
    return AZ.records().filter(r => {
      if (r.anio != null && (r.anio < state.yMin || r.anio > state.yMax)) return false;
      if (state.periodo.size && !state.periodo.has(r.periodo)) return false;
      if (state.direccion.size && !state.direccion.has(r.direccion)) return false;
      if (state.ambito.size && !r.ambito.some(a => state.ambito.has(a))) return false;
      return true;
    });
  };

  // ---- Interruptor de alcance: Chile (por defecto) / + fuera de Chile ----
  F.scopeSwitch = function (opts) {
    opts = opts || {};
    const box = AZ.el("div", { class: "scope", role: "region", "aria-label": "Alcance territorial" });
    const txt = AZ.el("div", { class: "scope-txt" });
    const lab = AZ.el("label", { class: "switch" });
    const inp = AZ.el("input", { type: "checkbox", role: "switch" });
    inp.checked = AZ.scope.fuera;
    lab.append(inp, AZ.el("span", { class: "track" }), document.createTextNode("Incluir publicaciones fuera de Chile"));
    function paint() {
      const n = AZ.nFuera(), hito = AZ.store.meta.hito_fronteras || 1816;
      txt.innerHTML = AZ.scope.fuera
        ? `<b>Mostrando Chile y otros países.</b> Se suman ${n} registros publicados fuera de Chile, que el proyecto recoge de manera no sistemática. <a href="#/metodologia?s=alcance">Más información</a>`
        : `<b>Mostrando solo publicaciones de Chile.</b> Lo publicado antes de ${hito} cuenta como Chile, porque aún no existían las fronteras actuales. Hay ${n} registros de otros países disponibles como consulta opcional. <a href="#/metodologia?s=alcance">Más información</a>`;
      inp.checked = AZ.scope.fuera;
    }
    inp.addEventListener("change", () => AZ.setFuera(inp.checked));
    AZ.onScope(paint);
    paint();
    box.append(txt, lab);
    return box;
  };

  // ---- Barra de filtros ----
  F.renderBar = function (opts) {
    opts = opts || {};
    const frag = document.createDocumentFragment();
    frag.appendChild(F.scopeSwitch());
    const bar = AZ.el("div", { class: "filterbar", role: "region", "aria-label": "Filtros" });
    frag.appendChild(bar);

    const per = AZ.el("div", { class: "fb-field fb-period" });
    const perLabel = AZ.el("label", { class: "fl" });
    perLabel.appendChild(document.createTextNode("Años "));
    const lblRange = AZ.el("span", { class: "dr-label" });
    perLabel.appendChild(lblRange); per.appendChild(perLabel);
    const dual = AZ.el("div", { class: "dual-range" });
    const fill = AZ.el("div", { class: "dr-fill" });
    const rmin = AZ.el("input", { type: "range", class: "dr-min", min: F.BOUNDS.min, max: F.BOUNDS.max, value: state.yMin, step: 1, "aria-label": "Año desde" });
    const rmax = AZ.el("input", { type: "range", class: "dr-max", min: F.BOUNDS.min, max: F.BOUNDS.max, value: state.yMax, step: 1, "aria-label": "Año hasta" });
    dual.append(AZ.el("div", { class: "dr-track" }), fill, rmin, rmax);
    per.appendChild(dual); bar.appendChild(per);
    function updateFill() {
      const span = F.BOUNDS.max - F.BOUNDS.min || 1;
      fill.style.left = ((state.yMin - F.BOUNDS.min) / span * 100) + "%";
      fill.style.right = (100 - (state.yMax - F.BOUNDS.min) / span * 100) + "%";
      lblRange.textContent = state.yMin + "–" + state.yMax;
      rmin.style.zIndex = (state.yMin > F.BOUNDS.max - span * 0.15) ? 5 : 3;
    }
    rmin.addEventListener("input", () => { state.yMin = Math.min(+rmin.value, +rmax.value); rmin.value = state.yMin; updateFill(); F.notify(); });
    rmax.addEventListener("input", () => { state.yMax = Math.max(+rmin.value, +rmax.value); rmax.value = state.yMax; updateFill(); F.notify(); });

    const P = AZ.store.meta.periodos || {};
    chipSet("Periodo", AZ.ORDER.periodo, state.periodo, null, v => {
      // elegir un periodo ajusta también el rango de años visible
      return v + (P[v] ? " · " + P[v].replace("actualidad", "hoy") : "");
    });
    if (!opts.hideAmbito) chipSet("Ámbito", AZ.globalTop("ambito").slice(0, 6), state.ambito);
    if (!opts.hideDireccion) chipSet("Dirección", ["Hacia el mapuzugun", "Desde el mapuzugun"], state.direccion,
      { "Hacia el mapuzugun": "→ mapuzugun", "Desde el mapuzugun": "mapuzugun →" });

    const count = AZ.el("span");
    const reset = AZ.el("button", { class: "linkbtn", text: "Limpiar filtros", onclick: () => F.reset() });
    const wrapCount = AZ.el("div", { class: "fb-count" });
    wrapCount.append(count, document.createTextNode(" · "), reset);
    bar.appendChild(wrapCount);

    function chipSet(label, values, set, labelMap, fmt) {
      const f = AZ.el("div", { class: "fb-field" });
      f.appendChild(AZ.el("label", { class: "fl", text: label }));
      const chips = AZ.el("div", { class: "chips" });
      values.forEach(v => {
        const c = AZ.el("button", { class: "chip", text: fmt ? fmt(v) : ((labelMap && labelMap[v]) || v), "aria-pressed": "false" });
        c.addEventListener("click", () => { if (set.has(v)) set.delete(v); else set.add(v); F.notify(); });
        c._val = v; c._set = set;
        chips.appendChild(c);
      });
      f.appendChild(chips); bar.appendChild(f);
    }

    const api = {
      update() {
        const n = F.filtered().length, tot = AZ.records().length;
        count.innerHTML = `<b>${n}</b> de ${tot} registros`;
        rmin.value = state.yMin; rmax.value = state.yMax; updateFill();
        AZ.$$(".chip", bar).forEach(c => { if (c._set) { const on = c._set.has(c._val);
          c.classList.toggle("on", on); c.setAttribute("aria-pressed", on ? "true" : "false"); } });
      }
    };
    bars.push(api); api.update();
    AZ.onScope(() => F.notify());
    return frag;
  };

  // ---- Navegación al buscador con prefiltro ----
  F.gotoExplorer = function (prefilter) {
    F.pending = prefilter || null;
    if (location.hash.replace(/\?.*/, "") === "#/explorar") window.dispatchEvent(new HashChangeEvent("hashchange"));
    else location.hash = "#/explorar";
  };

})(window.AZ);
