/* data.js — carga, alcance territorial (Chile / fuera de Chile) y agregaciones */
(function (AZ) {
  "use strict";
  const store = AZ.store = { all: [], meta: {}, glos: {} };

  AZ.load = async function () {
    const [recs, meta, glos] = await Promise.all([
      fetch("data/data.json").then(r => r.json()),
      fetch("data/meta.json").then(r => r.json()).catch(() => ({})),
      fetch("data/glosario.json").then(r => r.json()).catch(() => ({}))
    ]);
    store.all = recs; store.meta = meta; store.glos = glos;
    recs.forEach(r => { r._autotrad = autotrad(r); });
    return store;
  };

  // ---- Alcance territorial -------------------------------------------------
  // Por defecto el sitio muestra solo lo publicado en Chile (y todo lo anterior a 1816,
  // cuando aún no existían las fronteras actuales). Lo publicado en otros países es
  // opcional: se activa con el interruptor «Incluir publicaciones fuera de Chile».
  const scope = AZ.scope = { fuera: false, subs: [] };
  try { scope.fuera = sessionStorage.getItem("az_fuera") === "1"; } catch (e) {}
  AZ.setFuera = function (v, silent) {
    if (scope.fuera === !!v) return;
    scope.fuera = !!v;
    try { sessionStorage.setItem("az_fuera", v ? "1" : "0"); } catch (e) {}
    if (!silent && AZ.rerender) AZ.rerender();      // se vuelve a pintar la página actual
  };
  AZ.onScope = fn => { scope.subs.push(fn); };
  AZ.clearScopeSubs = () => { scope.subs = []; };
  AZ.records = () => scope.fuera ? store.all : store.all.filter(r => r.alcance === "Chile");
  AZ.nFuera = () => store.all.filter(r => r.alcance !== "Chile").length;
  AZ.stats = () => (scope.fuera ? store.meta.todo : store.meta.chile) || {};

  // ---- Dimensiones (id -> {label, get(row)->[valores]}) --------------------
  const EMPTY = AZ.EMPTY = "Sin dato";
  const orEmpty = a => (a && a.length ? a : [EMPTY]);

  function pueblo(role) {
    return r => {
      const s = r.resumen[role], out = [];
      if (s.pueblo.includes("Sí")) out.push("Mapuche");
      if (s.pueblo.includes("No")) out.push("No mapuche");
      if (s.inst) out.push("Institución o colectivo");
      if (s.noesp) out.push("No especificado");
      return orEmpty(out);
    };
  }
  function genero(role) {
    return r => {
      const s = r.resumen[role], out = s.genero.slice();
      if (s.inst) out.push("Institución o colectivo");
      if (s.noesp) out.push("No especificado");
      return orEmpty(out);
    };
  }
  function autotrad(r) {
    const per = ps => ps.filter(p => p.tipo === "persona").map(p => p.canon);
    const t = per(r.traductores);
    if (!t.length) return "Sin traductor/a identificado";
    const a = new Set(per(r.autores).concat(per(r.autores_textos)));
    return t.some(x => a.has(x)) ? "Autotraducción" : "Traduce otra persona";
  }
  const ALF = v => (v === "Fonológico" || v === "Fonético") ? "Fonológico / fonético" : v;

  AZ.DIM = {
    periodo:        { label: "Periodo", get: r => [r.periodo] },
    ambito:         { label: "Ámbito", get: r => orEmpty(r.ambito) },
    genero_disc:    { label: "Género discursivo", get: r => orEmpty(r.generos) },
    direccion:      { label: "Dirección de la traducción", get: r => [r.direccion] },
    lo:             { label: "Lengua de origen", get: r => orEmpty(r.lo) },
    lm:             { label: "Lengua meta", get: r => orEmpty(r.lm) },
    alfabeto:       { label: "Alfabeto del mapuzugun", get: r => orEmpty(Array.from(new Set(r.alfabeto.map(ALF)))) },
    formato:        { label: "Formato de presentación", get: r => orEmpty(r.formato) },
    primera_lengua: { label: "Lengua que va primero", get: r => [r.primera_lengua] },
    estatus:        { label: "Estatus de atribución", get: r => r.estatus.length ? r.estatus : ["Sin otros agentes registrados"] },
    pais:           { label: "País de publicación", get: r => [r.pais] },
    alcance:        { label: "Alcance", get: r => [r.alcance] },
    mandante:       { label: "Mandante o editorial", get: r => orEmpty(r.mandante) },
    autor_pueblo:   { label: "Autoría: pueblo", get: pueblo("autores") },
    autor_genero:   { label: "Autoría: género", get: genero("autores") },
    autxt_pueblo:   { label: "Autoría de textos incorporados: pueblo", get: pueblo("autores_textos") },
    trad_pueblo:    { label: "Traducción: pueblo", get: pueblo("traductores") },
    trad_genero:    { label: "Traducción: género", get: genero("traductores") },
    otros_pueblo:   { label: "Otros agentes: pueblo", get: pueblo("otros_agentes") },
    autotrad:       { label: "Autotraducción", get: r => [r._autotrad] }
  };

  // Orden semántico (el resto se ordena por frecuencia)
  AZ.ORDER = {
    periodo: ["Misional", "Etnográfico", "Institucional"],
    estatus: ["Declarada", "Documentada en fuente externa", "Inferida", "Presumible", "Sin otros agentes registrados"],
    direccion: ["Hacia el mapuzugun", "Desde el mapuzugun", "Ambas direcciones", "Indeterminada", "Sin dato"],
    primera_lengua: ["Mapuzugun primero", "Español primero", "Otra lengua primero", "Alterna", "Sin dato"],
    autotrad: ["Autotraducción", "Traduce otra persona", "Sin traductor/a identificado"],
    autor_pueblo: ["Mapuche", "No mapuche", "Institución o colectivo", "No especificado", "Sin dato"],
    trad_pueblo: ["Mapuche", "No mapuche", "Institución o colectivo", "No especificado", "Sin dato"],
    autxt_pueblo: ["Mapuche", "No mapuche", "Institución o colectivo", "No especificado", "Sin dato"],
    otros_pueblo: ["Mapuche", "No mapuche", "Institución o colectivo", "No especificado", "Sin dato"],
    autor_genero: ["Femenino", "Masculino", "No binario", "Institución o colectivo", "No especificado", "Sin dato"],
    trad_genero: ["Femenino", "Masculino", "No binario", "Institución o colectivo", "No especificado", "Sin dato"],
    alfabeto: ["Propio", "Alfabeto Mapuche Unificado", "Azümchefe", "Ragileo", "ILV", "Fonológico / fonético", "Otro", "Sin dato"]
  };
  // categorías que no aportan información y pueden ocultarse
  const HIDEABLE = new Set([EMPTY, "Sin otros agentes registrados"]);
  AZ.isEmptyCat = v => HIDEABLE.has(v);

  AZ.catCount = function (rows, dimId, hideEmpty) {
    const m = AZ.countBy(rows, AZ.DIM[dimId].get);
    if (hideEmpty) HIDEABLE.forEach(k => m.delete(k));
    return m;
  };

  // Lista ordenada de categorías; pliega la cola en «Otros» si supera maxCats
  AZ.catList = function (rows, dimId, opts) {
    opts = opts || {};
    let e = AZ.sortedEntries(AZ.catCount(rows, dimId, opts.hideEmpty));
    const ord = AZ.ORDER[dimId];
    if (ord) e.sort((a, b) => (ord.indexOf(a[0]) < 0 ? 99 : ord.indexOf(a[0])) - (ord.indexOf(b[0]) < 0 ? 99 : ord.indexOf(b[0])));
    let cats = e.map(x => x[0]);
    let folded = null;
    if (opts.maxCats && cats.length > opts.maxCats) {
      const top = AZ.globalTop ? AZ.globalTop(dimId).slice(0, opts.maxCats - 1) : null;   // estable ante filtros
      const keep = top ? cats.filter(c => top.includes(c)) : cats.filter(c => !HIDEABLE.has(c)).slice(0, opts.maxCats - 1);
      folded = new Set(cats.filter(c => !keep.includes(c) && !HIDEABLE.has(c)));
      cats = keep.concat(["Otros"]).concat(cats.filter(c => HIDEABLE.has(c)));
    }
    return { cats, folded };
  };

  // ---- Agrupaciones temporales ---------------------------------------------
  AZ.GROUPS = {
    periodo: {
      label: "Periodo", of: r => r.periodo,
      list: () => AZ.ORDER.periodo, fmt: g => g
    },
    decada: {
      label: "Década", of: r => r.decada,
      list: rows => Array.from(new Set(rows.map(r => r.decada).filter(d => d != null))).sort((a, b) => a - b),
      fmt: g => g + "s"
    }
  };

  // Tabla cruzada dimensión × grupo. Cuenta registros (un registro con dos valores
  // cuenta en ambos). → { groups, labels, cats, counts{cat:[..]}, totals[..] (registros por grupo) }
  AZ.crossGroup = function (rows, dimId, groupId, opts) {
    opts = opts || {};
    const G = AZ.GROUPS[groupId], dim = AZ.DIM[dimId];
    const groups = G.list(rows).filter(g => rows.some(r => G.of(r) === g));
    const gi = new Map(groups.map((g, i) => [g, i]));
    const { cats, folded } = AZ.catList(rows, dimId, opts);
    const counts = {}; cats.forEach(c => counts[c] = new Array(groups.length).fill(0));
    const totals = new Array(groups.length).fill(0);
    rows.forEach(r => {
      const i = gi.get(G.of(r)); if (i == null) return;
      let vals = dim.get(r);
      if (opts.hideEmpty) vals = vals.filter(v => !HIDEABLE.has(v));
      if (!vals.length) return;
      totals[i]++;
      const seen = new Set();
      vals.forEach(v => {
        const c = folded && folded.has(v) ? "Otros" : v;
        if (seen.has(c) || !counts[c]) return; seen.add(c);
        counts[c][i]++;
      });
    });
    return { groups, labels: groups.map(G.fmt), cats, counts, totals, groupLabel: G.label };
  };

  // Décadas continuas (min..max) para series de producción
  AZ.decades = function (rows) {
    const ds = rows.map(r => r.decada).filter(d => d != null);
    if (!ds.length) return [];
    const out = [];
    for (let d = Math.min(...ds); d <= Math.max(...ds); d += 10) out.push(d);
    return out;
  };

  // ---- Personas -------------------------------------------------------------
  AZ.rankPeople = function (rows, roles, opts) {
    opts = opts || {};
    roles = Array.isArray(roles) ? roles : [roles];
    const m = new Map();
    rows.forEach(r => {
      const seen = new Set();
      roles.forEach(role => r[role].forEach(p => {
        if (p.tipo === "anonimo" || p.tipo === "no_especificado") return;
        if (opts.onlyPersons && p.tipo !== "persona") return;
        if (opts.onlyMapuche && p.pueblo !== "Sí") return;
        if (seen.has(p.canon)) return; seen.add(p.canon);
        const rec = m.get(p.canon) || { canon: p.canon, count: 0, pubs: new Set(), tipo: p.tipo,
          pueblo: p.pueblo, genero: p.genero, nacionalidad: p.nacionalidad };
        rec.count++; rec.pubs.add(r.pub);
        m.set(p.canon, rec);
      }));
    });
    let arr = Array.from(m.values()).sort((a, b) => b.count - a.count || a.canon.localeCompare(b.canon));
    if (opts.topN) arr = arr.slice(0, opts.topN);
    return arr;
  };

  AZ.distinctPeople = function (rows, roles) {
    const s = new Map();
    (Array.isArray(roles) ? roles : [roles]).forEach(role => rows.forEach(r => r[role].forEach(p => {
      if (p.tipo === "persona") s.set(p.canon, p);
    })));
    return s;
  };

  // Personas nuevas por década (primera aparición) y acumulado
  AZ.cumulativeDistinct = function (rows, roles, filterFn) {
    roles = Array.isArray(roles) ? roles : [roles];
    const periods = AZ.decades(rows);
    const first = new Map();
    rows.slice().sort((a, b) => (a.anio || 9999) - (b.anio || 9999)).forEach(r => {
      if (r.decada == null) return;
      roles.forEach(role => r[role].forEach(p => {
        if (p.tipo !== "persona" || (filterFn && !filterFn(p))) return;
        if (!first.has(p.canon)) first.set(p.canon, r.decada);
      }));
    });
    const idx = new Map(periods.map((d, i) => [d, i]));
    const nuevos = new Array(periods.length).fill(0);
    first.forEach(d => nuevos[idx.get(d)]++);
    let acc = 0; const acumulado = nuevos.map(n => (acc += n));
    return { periods, nuevos, acumulado };
  };

  // porcentaje de filas que cumplen una condición
  AZ.share = (rows, fn) => rows.length ? Math.round(100 * rows.filter(fn).length / rows.length) : 0;

})(window.AZ);
