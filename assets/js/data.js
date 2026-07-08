/* data.js — carga y agregación de la base de datos */
(function (AZ) {
  "use strict";
  const store = AZ.store = { records: [], meta: {} };

  AZ.load = async function () {
    const [recs, meta] = await Promise.all([
      fetch("data/data.json").then(r => r.json()),
      fetch("data/meta.json").then(r => r.json()).catch(() => ({}))
    ]);
    store.records = recs;
    store.meta = meta;
    return store;
  };

  // ---- Dimensiones categóricas (id -> {label, get(row)->[valores]}) ----
  const uniq = a => Array.from(new Set(a));
  const PUEBLO_LABEL = { "Sí": "Mapuche", "No": "No mapuche", "Otro": "Otro pueblo", "Sin dato": "Sin dato" };
  const peoplePueblo = role => r =>
    r[role].length ? uniq(r[role].map(p => PUEBLO_LABEL[p.pueblo] || p.pueblo)) : ["Sin dato"];
  const peopleGenero = role => r =>
    r[role].length ? uniq(r[role].map(p => p.genero)) : ["Sin dato"];

  AZ.DIM = {
    ambito:        { label: "Ámbito", get: r => r.ambito.length ? r.ambito : ["Sin dato"] },
    direccion:     { label: "Dirección de traducción", get: r => [r.direccion] },
    grafemario:    { label: "Grafemario", get: r => [r.grafemario] },
    formato:       { label: "Formato bilingüe", get: r => r.formato.length ? r.formato : ["Sin dato"] },
    genero_macro:  { label: "Tipo de texto", get: r => r.generos_macro.length ? r.generos_macro : ["Sin dato"] },
    estatus_atribucion: { label: "Estatus de atribución", get: r => [r.estatus_atribucion] },
    fuente:        { label: "Corpus", get: r => [r.fuente] },
    autor_pueblo:  { label: "Pueblo del autor", get: peoplePueblo("autores") },
    autor_genero:  { label: "Género del autor", get: peopleGenero("autores") },
    trad_pueblo:   { label: "Pueblo del traductor", get: peoplePueblo("traductores") },
    trad_genero:   { label: "Género del traductor", get: peopleGenero("traductores") }
  };

  // ---- Conteo por categoría ----
  AZ.EMPTY = "Sin dato";
  AZ.catCount = function (rows, dimId, hideEmpty) {
    const dim = AZ.DIM[dimId];
    const m = AZ.countBy(rows, dim.get);
    if (hideEmpty) m.delete(AZ.EMPTY);
    return m;
  };

  // Orden semántico opcional para ciertas dimensiones
  AZ.ORDER = {
    estatus_atribucion: ["Declarada", "Documentada", "Inferida", "Presumible", "Sin dato"],
    direccion: ["Hacia el mapuzungun", "Desde el mapuzungun", "Mixto", "Sin dato"],
    fuente: ["Misión", "Etno"]
  };

  // ---- Ranking de personas ----
  AZ.rankPeople = function (rows, role, opts) {
    opts = opts || {};
    const m = new Map();
    rows.forEach(r => r[role].forEach(p => {
      if (opts.excludeAnon && p.tipo === "colectivo_anonimo") return;
      if (opts.onlyMapuche && p.pueblo !== "Sí") return;
      const rec = m.get(p.canon) || { count: 0, tipo: p.tipo, pueblo: p.pueblo,
        nacionalidad: p.nacionalidad, canon: p.canon };
      rec.count++;
      if (p.pueblo === "Sí") rec.pueblo = "Sí";
      m.set(p.canon, rec);
    }));
    let arr = Array.from(m.values()).sort((a, b) => b.count - a.count);
    if (opts.topN) arr = arr.slice(0, opts.topN);
    return arr;
  };

  AZ.distinctPeople = function (rows, role, opts) {
    opts = opts || {};
    const s = new Set();
    rows.forEach(r => r[role].forEach(p => {
      if (opts.excludeAnon && p.tipo === "colectivo_anonimo") return;
      s.add(p.canon);
    }));
    return s;
  };

  // ---- Décadas presentes (continuas de min a max) ----
  AZ.decades = function (rows) {
    const ds = rows.map(r => r.decada).filter(d => d != null);
    if (!ds.length) return [];
    const min = Math.min(...ds), max = Math.max(...ds);
    const out = [];
    for (let d = min; d <= max; d += 10) out.push(d);
    return out;
  };

  // ---- Serie temporal por categoría (para área apilada / líneas) ----
  // devuelve { periods:[dec], cats:[...], matrix: {cat: [valores por periodo]} }
  AZ.timeSeriesByCat = function (rows, dimId, opts) {
    opts = opts || {};
    const dim = AZ.DIM[dimId];
    const periods = AZ.decades(rows);
    const idx = new Map(periods.map((d, i) => [d, i]));
    const cats = new Map(); // cat -> array
    rows.forEach(r => {
      if (r.decada == null) return;
      const i = idx.get(r.decada);
      dim.get(r).forEach(v => {
        if (!cats.has(v)) cats.set(v, new Array(periods.length).fill(0));
        cats.get(v)[i] += 1;
      });
    });
    let catList = Array.from(cats.keys());
    if (opts.hideEmpty) catList = catList.filter(c => c !== AZ.EMPTY);
    const order = AZ.ORDER[dimId];
    if (order) catList.sort((a, b) => {
      const ia = order.indexOf(a), ib = order.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    else catList.sort((a, b) => {
      const sa = cats.get(a).reduce((x, y) => x + y, 0);
      const sb = cats.get(b).reduce((x, y) => x + y, 0);
      return sb - sa;
    });
    const matrix = {};
    catList.forEach(c => matrix[c] = cats.get(c));
    return { periods, cats: catList, matrix };
  };

  // ---- Conteo simple por década (una serie) ----
  AZ.countByDecade = function (rows, unit) {
    const periods = AZ.decades(rows);
    const idx = new Map(periods.map((d, i) => [d, i]));
    const arr = new Array(periods.length).fill(0);
    if (unit === "publicacion") {
      const seen = {};
      rows.forEach(r => {
        if (r.decada == null) return;
        const k = r.decada + "|" + r.publication_id;
        if (seen[k]) return; seen[k] = 1;
        arr[idx.get(r.decada)]++;
      });
    } else {
      rows.forEach(r => { if (r.decada != null) arr[idx.get(r.decada)]++; });
    }
    return { periods, values: arr };
  };

  // ---- Emergencia acumulada de autores/traductores distintos ----
  AZ.cumulativeDistinct = function (rows, role) {
    const periods = AZ.decades(rows);
    const firstDecade = new Map(); // canon -> decada de 1ª aparición
    rows.slice().sort((a, b) => (a.anio || 9999) - (b.anio || 9999)).forEach(r => {
      if (r.decada == null) return;
      r[role].forEach(p => {
        if (p.tipo === "colectivo_anonimo") return;
        if (!firstDecade.has(p.canon)) firstDecade.set(p.canon, r.decada);
      });
    });
    const perDecade = new Array(periods.length).fill(0);
    const idx = new Map(periods.map((d, i) => [d, i]));
    firstDecade.forEach(d => perDecade[idx.get(d)]++);
    const cum = []; let acc = 0;
    perDecade.forEach(n => { acc += n; cum.push(acc); });
    return { periods, nuevos: perDecade, acumulado: cum };
  };

})(window.AZ);
