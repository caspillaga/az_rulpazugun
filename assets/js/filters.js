/* filters.js — FilterBar global de sección + estado + filtrado + enlaces */
(function (AZ) {
  "use strict";
  const F = AZ.filters = {};
  let subs = [];
  let bars = [];
  const state = F.state = {
    yMin: null, yMax: null,
    fuente: new Set(), ambito: new Set(), direccion: new Set(), pueblo: new Set()
  };
  F.pending = null; // prefiltro para el explorador

  F.initBounds = function () {
    const ys = AZ.store.records.map(r => r.anio).filter(Boolean);
    state.yMin = Math.min(...ys); state.yMax = Math.max(...ys);
    F.BOUNDS = { min: state.yMin, max: state.yMax };
  };

  F.reset = function (silent) {
    state.yMin = F.BOUNDS.min; state.yMax = F.BOUNDS.max;
    state.fuente.clear(); state.ambito.clear(); state.direccion.clear(); state.pueblo.clear();
    if (!silent) F.notify();
  };

  F.onChange = function (fn) { subs.push(fn); return () => { subs = subs.filter(s => s !== fn); }; };
  F.clearSubs = function () { subs = []; bars = []; };
  F.notify = function () { bars.forEach(b => b.update()); subs.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }); };

  function anyPersonPueblo(r, val) {
    return r.autores.concat(r.traductores, r.otros_agentes, r.colaboradores)
      .some(p => p.pueblo === val);
  }

  F.filtered = function () {
    return AZ.store.records.filter(r => {
      if (r.anio != null && (r.anio < state.yMin || r.anio > state.yMax)) return false;
      if (r.anio == null && (state.yMin > F.BOUNDS.min || state.yMax < F.BOUNDS.max)) return false;
      if (state.fuente.size && !state.fuente.has(r.fuente)) return false;
      if (state.direccion.size && !state.direccion.has(r.direccion)) return false;
      if (state.ambito.size && !(r.ambito.some(a => state.ambito.has(a)) ||
          (r.ambito.length === 0 && state.ambito.has("Sin dato")))) return false;
      if (state.pueblo.size) {
        const ok = Array.from(state.pueblo).some(v => anyPersonPueblo(r, v));
        if (!ok) return false;
      }
      return true;
    });
  };

  // ---- Render de la barra ----
  F.renderBar = function (opts) {
    opts = opts || {};
    const bar = AZ.el("div", { class: "filterbar", role: "region", "aria-label": "Filtros" });

    // Período (un solo control de rango con dos handles; topes = min/max exactos)
    const per = AZ.el("div", { class: "fb-field fb-period" });
    const perLabel = AZ.el("label");
    perLabel.appendChild(document.createTextNode("Período "));
    const lblRange = AZ.el("span", { class: "dr-label" });
    perLabel.appendChild(lblRange);
    per.appendChild(perLabel);
    const dual = AZ.el("div", { class: "dual-range" });
    const fill = AZ.el("div", { class: "dr-fill" });
    const rmin = AZ.el("input", { type: "range", class: "dr-min", min: F.BOUNDS.min, max: F.BOUNDS.max, value: state.yMin, step: 1, "aria-label": "Año desde" });
    const rmax = AZ.el("input", { type: "range", class: "dr-max", min: F.BOUNDS.min, max: F.BOUNDS.max, value: state.yMax, step: 1, "aria-label": "Año hasta" });
    dual.append(AZ.el("div", { class: "dr-track" }), fill, rmin, rmax);
    per.appendChild(dual);
    bar.appendChild(per);
    function updateFill() {
      const span = F.BOUNDS.max - F.BOUNDS.min || 1;
      const a = (state.yMin - F.BOUNDS.min) / span * 100;
      const b = (state.yMax - F.BOUNDS.min) / span * 100;
      fill.style.left = a + "%"; fill.style.right = (100 - b) + "%";
      lblRange.textContent = state.yMin + "–" + state.yMax;
      // el thumb activo queda por encima para poder arrastrar cerca de los extremos
      rmin.style.zIndex = (state.yMin > F.BOUNDS.max - (span * 0.15)) ? 5 : 3;
    }
    rmin.addEventListener("input", () => {
      state.yMin = Math.min(+rmin.value, +rmax.value); rmin.value = state.yMin; updateFill(); F.notify();
    });
    rmax.addEventListener("input", () => {
      state.yMax = Math.max(+rmin.value, +rmax.value); rmax.value = state.yMax; updateFill(); F.notify();
    });
    updateFill();

    // atajos de corpus
    chipSet(bar, "Corpus", ["Misión", "Etno"], state.fuente);
    // ámbito
    if (!opts.hideAmbito) {
      const ambitos = AZ.sortedEntries(AZ.catCount(AZ.store.records, "ambito")).map(e => e[0]);
      chipSet(bar, "Ámbito", ambitos, state.ambito, null, "Todas");
    }
    // dirección
    chipSet(bar, "Dirección", ["Hacia el mapuzungun", "Desde el mapuzungun"], state.direccion, {
      "Hacia el mapuzungun": "→ mapuzungun", "Desde el mapuzungun": "mapuzungun →"
    });
    // pueblo implicado
    chipSet(bar, "Participación mapuche", ["Sí"], state.pueblo, { "Sí": "Con aporte mapuche" });

    // contador + reset
    const count = AZ.el("div", { class: "fb-count" });
    const reset = AZ.el("button", { class: "linkbtn", text: "Limpiar", onclick: () => { F.reset(); syncInputs(); } });
    const wrapCount = AZ.el("div", { class: "fb-count" });
    wrapCount.append(count, document.createTextNode(" · "), reset);
    bar.appendChild(wrapCount);

    function chipSet(parent, label, values, set, labelMap, allLabel) {
      const f = AZ.el("div", { class: "fb-field" });
      f.appendChild(AZ.el("label", { text: label }));
      const chips = AZ.el("div", { class: "chips" });
      if (allLabel) {
        const all = AZ.el("button", { class: "chip" + (set.size === 0 ? " on" : ""), text: allLabel });
        all.addEventListener("click", () => { set.clear(); F.notify(); });
        all._allSet = set;
        chips.appendChild(all);
      }
      values.forEach(v => {
        const c = AZ.el("button", { class: "chip" + (set.has(v) ? " on" : ""), text: (labelMap && labelMap[v]) || v });
        c.addEventListener("click", () => {
          if (set.has(v)) set.delete(v); else set.add(v);
          F.notify();
        });
        c._val = v; c._set = set;
        chips.appendChild(c);
      });
      f.appendChild(chips); parent.appendChild(f);
    }

    function syncInputs() {
      rmin.value = state.yMin; rmax.value = state.yMax; updateFill();
      AZ.$$(".chip", bar).forEach(c => {
        if (c._allSet) c.classList.toggle("on", c._allSet.size === 0);
        else if (c._set) c.classList.toggle("on", c._set.has(c._val));
      });
    }

    const api = {
      node: bar,
      update() {
        const n = F.filtered().length, tot = AZ.store.records.length;
        count.innerHTML = `Mostrando <b>${n}</b> de ${tot} registros`;
        syncInputs();
      }
    };
    bars.push(api);
    api.update();
    return bar;
  };

  // ---- Navegación al explorador con prefiltro ----
  F.gotoExplorer = function (prefilter) {
    F.pending = prefilter || null;
    location.hash = "#/explorar";
  };

})(window.AZ);
