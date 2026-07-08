/* viz.js — constructores de gráficos ECharts + componente <analysis> con ViewSwitcher */
(function (AZ) {
  "use strict";
  const V = AZ.viz = {};
  const C = AZ.C;

  function decLabel(d){ return d + "s"; }
  function colorArr(cats, dimId){
    return cats.map((c,i)=> (AZ.colorFor(dimId,c) || AZ.palette[i % AZ.palette.length]));
  }

  // ---- entradas ordenadas de un Map con orden semántico opcional ----
  function orderedEntries(map, dimId){
    let arr = Array.from(map.entries());
    const order = AZ.ORDER[dimId];
    if (order) arr.sort((a,b)=>{
      const ia=order.indexOf(a[0]), ib=order.indexOf(b[0]);
      return (ia<0?99:ia)-(ib<0?99:ib);
    });
    else arr.sort((a,b)=>b[1]-a[1]);
    return arr;
  }

  // ===================== BUILDERS (devuelven {option, table, onClick?}) ====

  // Barras horizontales de categoría
  V.categoryBar = function (map, dimId, dimLabel, opts){
    opts = opts||{};
    const entries = orderedEntries(map, dimId);
    const total = entries.reduce((s,e)=>s+e[1],0);
    const names = entries.map(e=>e[0]);
    const data = entries.map(e=>({ value:e[1], name:e[0],
      itemStyle:{ color: AZ.colorFor(dimId,e[0]) || C.azul, borderRadius:[0,4,4,0] }}));
    const option = {
      grid:{left:6,right:34,top:8,bottom:6,containLabel:true},
      tooltip:{trigger:"item", formatter:p=>`${p.name}<br><b>${p.value}</b> registros · ${AZ.pct(p.value,total)}`},
      xAxis:{type:"value", minInterval:1},
      yAxis:{type:"category", data:names.slice().reverse(),
             axisLabel:{color:C.plata, width:170, overflow:"truncate"}},
      series:[{ type:"bar", data:data.slice().reverse(), barMaxWidth:26,
        label:{show:true, position:"right", color:C.plata, formatter:p=>p.value}}]
    };
    const table = { columns:[dimLabel,"Registros","%"],
      rows: entries.map(e=>[e[0], e[1], AZ.pct(e[1],total)]) };
    return { option, table, clickDim:dimId };
  };

  // Dona de categoría
  V.donut = function (map, dimId, dimLabel){
    const entries = orderedEntries(map, dimId);
    const total = entries.reduce((s,e)=>s+e[1],0);
    const data = entries.map(e=>({ value:e[1], name:e[0],
      itemStyle:{ color: AZ.colorFor(dimId,e[0]) || null }}));
    const option = {
      tooltip:{trigger:"item", formatter:"{b}: <b>{c}</b> ({d}%)"},
      legend:{ bottom:0, textStyle:{color:C.plata}, type:"scroll" },
      series:[{ type:"pie", radius:["46%","72%"], center:["50%","46%"],
        avoidLabelOverlap:true, itemStyle:{borderColor:C.wenu, borderWidth:2},
        label:{color:C.plata, formatter:"{b}\n{d}%"}, data }]
    };
    const table = { columns:[dimLabel,"Registros","%"],
      rows: entries.map(e=>[e[0], e[1], AZ.pct(e[1],total)]) };
    return { option, table, clickDim:dimId };
  };

  // Área apilada por décadas (o %)
  V.stackedArea = function (ts, dimId, dimLabel, opts){
    opts = opts||{};
    const cols = colorArr(ts.cats, dimId);
    let matrix = ts.matrix, periods = ts.periods;
    let yAxis = { type:"value", minInterval: opts.percent?undefined:1 };
    let series;
    if (opts.percent){
      const totals = periods.map((_,i)=> ts.cats.reduce((s,c)=>s+matrix[c][i],0));
      series = ts.cats.map((c,ci)=>({ name:c, type:"line", stack:"t", areaStyle:{opacity:.75},
        emphasis:{focus:"series"}, symbol:"none", lineStyle:{width:0}, itemStyle:{color:cols[ci]},
        data: matrix[c].map((v,i)=> totals[i]? +(v/totals[i]*100).toFixed(1):0) }));
      yAxis.max=100; yAxis.axisLabel={formatter:"{value}%",color:C.plata};
    } else {
      series = ts.cats.map((c,ci)=>({ name:c, type:"line", stack:"t", areaStyle:{opacity:.75},
        emphasis:{focus:"series"}, symbol:"none", lineStyle:{width:0}, itemStyle:{color:cols[ci]},
        data: matrix[c] }));
    }
    const option = {
      tooltip:{trigger:"axis", valueFormatter:v=> opts.percent? v+"%":v},
      legend:{ bottom:0, type:"scroll", textStyle:{color:C.plata}, data:ts.cats },
      grid:{left:6,right:18,top:12,bottom:40,containLabel:true},
      xAxis:{type:"category", boundaryGap:false, data:periods.map(decLabel)},
      yAxis, series
    };
    const table = { columns:[dimLabel, ...periods.map(decLabel)],
      rows: ts.cats.map(c=>[c, ...matrix[c]]) };
    return { option, table };
  };

  // Líneas múltiples por décadas
  V.multiLine = function (ts, dimId, dimLabel){
    const cols = colorArr(ts.cats, dimId);
    const option = {
      tooltip:{trigger:"axis"},
      legend:{ bottom:0, type:"scroll", textStyle:{color:C.plata}, data:ts.cats },
      grid:{left:6,right:18,top:12,bottom:40,containLabel:true},
      xAxis:{type:"category", boundaryGap:false, data:ts.periods.map(decLabel)},
      yAxis:{type:"value", minInterval:1},
      series: ts.cats.map((c,ci)=>({ name:c, type:"line", smooth:true, symbol:"circle",
        symbolSize:6, itemStyle:{color:cols[ci]}, data: ts.matrix[c] }))
    };
    const table = { columns:[dimLabel, ...ts.periods.map(decLabel)],
      rows: ts.cats.map(c=>[c, ...ts.matrix[c]]) };
    return { option, table };
  };

  // Barras apiladas por décadas (para desglose)
  V.stackedBar = function (ts, dimId, dimLabel){
    const cols = colorArr(ts.cats, dimId);
    const option = {
      tooltip:{trigger:"axis"},
      legend:{ bottom:0, type:"scroll", textStyle:{color:C.plata}, data:ts.cats },
      grid:{left:6,right:18,top:12,bottom:40,containLabel:true},
      xAxis:{type:"category", data:ts.periods.map(decLabel)},
      yAxis:{type:"value", minInterval:1},
      series: ts.cats.map((c,ci)=>({ name:c, type:"bar", stack:"t",
        itemStyle:{color:cols[ci]}, data: ts.matrix[c], barMaxWidth:30 }))
    };
    const table = { columns:[dimLabel, ...ts.periods.map(decLabel)],
      rows: ts.cats.map(c=>[c, ...ts.matrix[c]]) };
    return { option, table };
  };

  // Barras por década, una serie, con pico resaltado
  V.decadeBar = function (cbd, label, opts){
    opts = opts||{};
    const max = Math.max(...cbd.values);
    const data = cbd.values.map(v=>({ value:v,
      itemStyle:{ color: v===max? C.chod : C.azul, borderRadius:[4,4,0,0] }}));
    const option = {
      tooltip:{trigger:"axis", valueFormatter:v=>v+" "+(opts.unitLabel||"registros")},
      grid:{left:6,right:14,top:14,bottom:24,containLabel:true},
      xAxis:{type:"category", data:cbd.periods.map(decLabel), axisLabel:{interval:0, rotate: cbd.periods.length>12?45:0}},
      yAxis:{type:"value", minInterval:1, name:label, nameTextStyle:{color:C.plata}},
      series:[{type:"bar", data, barMaxWidth:34,
        label:{show:true,position:"top",color:C.plata,formatter:p=>p.value||""}}]
    };
    const table = { columns:["Década", label], rows: cbd.periods.map((d,i)=>[decLabel(d), cbd.values[i]]) };
    return { option, table };
  };

  // Área divergente: dirección hacia/desde el mapuzungun por década
  V.divergingDirection = function (rows){
    const ts = AZ.timeSeriesByCat(rows, "direccion");
    const periods = ts.periods;
    const hacia = ts.matrix["Hacia el mapuzungun"] || periods.map(()=>0);
    const desde = ts.matrix["Desde el mapuzungun"] || periods.map(()=>0);
    const option = {
      tooltip:{trigger:"axis", formatter:ps=>{
        const d=ps[0].axisValue; let s=d+"<br>";
        ps.forEach(p=>{ s+=`${p.marker}${p.seriesName}: <b>${Math.abs(p.value)}</b><br>`; });
        return s; }},
      legend:{bottom:0, textStyle:{color:C.plata}},
      grid:{left:6,right:16,top:14,bottom:40,containLabel:true},
      xAxis:{type:"category", data:periods.map(decLabel)},
      yAxis:{type:"value", axisLabel:{formatter:v=>Math.abs(v)}},
      series:[
        {name:"Hacia el mapuzungun", type:"bar", stack:"d", itemStyle:{color:C.chod},
         data:hacia, barMaxWidth:30},
        {name:"Desde el mapuzungun", type:"bar", stack:"d", itemStyle:{color:C.estelar},
         data:desde.map(v=>-v), barMaxWidth:30}
      ]
    };
    const table = { columns:["Década","Hacia el mapuzungun","Desde el mapuzungun"],
      rows: periods.map((d,i)=>[decLabel(d), hacia[i], desde[i]]) };
    return { option, table };
  };

  // Ranking de personas (barras horizontales)
  V.peopleRanking = function (arr, opts){
    opts = opts||{};
    const total = arr.reduce((s,p)=>s+p.count,0);
    const data = arr.map(p=>({ value:p.count, name:p.canon,
      itemStyle:{ color: p.pueblo==="Sí"? C.chod : (p.tipo==="institucion"? C.crepusculo : C.azul),
        borderRadius:[0,4,4,0] } }));
    const option = {
      grid:{left:6,right:40,top:8,bottom:6,containLabel:true},
      tooltip:{trigger:"item", formatter:p=>{
        const rec = arr.find(x=>x.canon===p.name)||{};
        return `<b>${p.name}</b><br>${p.value} ${opts.unit||"menciones"}`+
          (rec.pueblo==="Sí"?"<br><span style='color:#E0A24A'>Pueblo mapuche</span>":"")+
          (rec.tipo==="institucion"?"<br><span style='color:#b9bbe6'>Institución/colectivo</span>":"")+
          (rec.nacionalidad&&rec.nacionalidad!=="Sin dato"?"<br>"+rec.nacionalidad:""); }},
      xAxis:{type:"value", minInterval:1},
      yAxis:{type:"category", data:arr.map(p=>p.canon).reverse(),
             axisLabel:{color:C.plata, width:180, overflow:"truncate"}},
      series:[{type:"bar", data:data.reverse(), barMaxWidth:22,
        label:{show:true,position:"right",color:C.plata,formatter:p=>p.value}}]
    };
    const table = { columns:["Persona/entidad", opts.unit||"Menciones", "Pueblo mapuche"],
      rows: arr.map(p=>[p.canon, p.count, p.pueblo==="Sí"?"Sí":""]) };
    const legend = [];
    if (arr.some(p=>p.pueblo==="Sí")) legend.push({ color:C.chod, label:"Persona de pueblo mapuche" });
    if (arr.some(p=>p.tipo==="institucion")) legend.push({ color:C.crepusculo, label:"Institución o colectivo" });
    if (arr.some(p=>p.pueblo!=="Sí"&&p.tipo!=="institucion")) legend.push({ color:C.azul, label:"Otra persona" });
    return { option, table, clickPeople:true, legend };
  };

  // Emergencia acumulada
  V.cumulative = function (cd, label){
    const option = {
      tooltip:{trigger:"axis"},
      legend:{bottom:0, textStyle:{color:C.plata}},
      grid:{left:6,right:16,top:14,bottom:40,containLabel:true},
      xAxis:{type:"category", boundaryGap:false, data:cd.periods.map(decLabel)},
      yAxis:{type:"value", minInterval:1},
      series:[
        {name:"Acumulado", type:"line", step:"end", smooth:false, symbol:"circle",
         areaStyle:{opacity:.25, color:C.azul}, lineStyle:{color:C.estelar,width:2},
         itemStyle:{color:C.estelar}, data:cd.acumulado},
        {name:"Nuevos por década", type:"bar", itemStyle:{color:C.chod}, barMaxWidth:22, data:cd.nuevos}
      ]
    };
    const table = { columns:["Década","Nuevos","Acumulado"],
      rows: cd.periods.map((d,i)=>[decLabel(d), cd.nuevos[i], cd.acumulado[i]]) };
    return { option, table };
  };

  // Treemap de géneros (macro -> específico)
  V.genreTreemap = function (rows){
    const macro = new Map();
    rows.forEach(r=> r.generos.forEach(g=>{
      if(!macro.has(g.macro)) macro.set(g.macro, new Map());
      const m=macro.get(g.macro);
      m.set(g.raw, (m.get(g.raw)||0)+1);
    }));
    const macroColors = {
      "Tradición oral mapuche":C.chod, "Religioso-doctrinal":C.estelar,
      "Literario":C.glaciar, "Lingüístico-didáctico":C.crepusculo,
      "Documental":"#c9a0dc", "Otro / sin clasificar":C.plata };
    const data = Array.from(macro.entries()).map(([mk,mm])=>({
      name:mk, itemStyle:{color:macroColors[mk]||C.azul},
      children:Array.from(mm.entries()).map(([k,v])=>({name:k, value:v}))
    }));
    const option = {
      tooltip:{formatter:p=>`${p.name}<br><b>${p.value}</b> menciones`},
      series:[{type:"treemap", roam:false, nodeClick:false, breadcrumb:{show:false},
        upperLabel:{show:true, height:22, color:"#fff", fontFamily:"Fraunces"},
        itemStyle:{borderColor:C.wenu, borderWidth:2, gapWidth:2},
        label:{color:"#08152f", fontSize:11}, levels:[{},{colorSaturation:[.35,.6]}],
        data }]
    };
    const tblRows=[];
    macro.forEach((mm,mk)=> mm.forEach((v,k)=> tblRows.push([mk,k,v])));
    tblRows.sort((a,b)=>b[2]-a[2]);
    const table = { columns:["Categoría","Género","Menciones"], rows:tblRows };
    return { option, table };
  };

  // ------- Constelaciones mapuche del héroe (SVG animado, customizable) -------
  // Coordenadas en un lienzo 0..100 (x) × 0..56 (y). Las figuras, nombres y glosas
  // son ILUSTRATIVOS y deben validarse con el equipo. Edita AZ.CONSTELLATIONS para
  // cambiar posiciones, añadir/quitar figuras o motivos.
  AZ.CONSTELLATIONS = {
    backgroundStars: 90,
    figures: [
      { id:"melipal", name:"Melipal", gloss:"Cruz del Sur (meli = 4)",
        stars:[{x:87,y:9,mag:1.3},{x:87,y:23,mag:1.1},{x:80,y:16,mag:1},{x:94,y:15,mag:1},{x:87,y:16,mag:.7}],
        lines:[[0,1],[2,3]], label:{x:87,y:31} },
      { id:"choike", name:"Pünon Choike", gloss:"huella del ñandú",
        stars:[{x:60,y:47,mag:1.2},{x:60,y:39,mag:.9},{x:53,y:31,mag:1},{x:61,y:29,mag:1},{x:68,y:32,mag:1}],
        lines:[[0,1],[1,2],[1,3],[1,4]], label:{x:60,y:53} },
      { id:"ngau", name:"Ngau", gloss:"las Pléyades",
        stars:[{x:88,y:40,mag:.9},{x:91,y:38,mag:.8},{x:93,y:42,mag:.9},{x:90,y:44,mag:.8},{x:86,y:43,mag:.8},{x:92,y:46,mag:.7}],
        lines:[[0,1],[1,2],[2,3],[3,4],[4,0]], label:{x:89,y:52} }
    ],
    brightStar: { x:71, y:7, name:"Wünelfe", gloss:"el lucero del alba", rays:5 }
  };

  V.heroSky = function (dom){
    const NS = "http://www.w3.org/2000/svg";
    const C = AZ.CONSTELLATIONS;
    const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag);
      for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
    // Lienzo con margen y 'meet' para que las figuras se vean SIEMPRE completas
    // (sin recortes) y el cielo quede algo alejado (zoom out).
    const VB = { x:-14, y:-4, w:128, h:64 };
    const svg = mk("svg", { viewBox:`${VB.x} ${VB.y} ${VB.w} ${VB.h}`,
      preserveAspectRatio:"xMidYMid meet", class:"cst-svg" });

    // estrellas de fondo, repartidas por todo el lienzo (incluidos los márgenes)
    const nbg = C.backgroundStars || 80;
    for (let i=0;i<nbg;i++){
      const s = mk("circle", { cx:(VB.x + Math.random()*VB.w).toFixed(1),
        cy:(VB.y + Math.random()*VB.h).toFixed(1),
        r:(Math.random()*0.1+0.04).toFixed(2), class:"cst-bg" });
      s.style.animationDelay = (Math.random()*4).toFixed(2)+"s";
      s.style.animationDuration = (Math.random()*3+3).toFixed(2)+"s";
      svg.appendChild(s);
    }

    // Cada figura: un grupo con sus líneas (ocultas al inicio) y sus estrellas
    // (siempre visibles). No hay líneas permanentes: solo el trazo las revela.
    const groups = [];
    (C.figures||[]).forEach(fig => {
      const g = mk("g", { class:"cst-fig" });
      (fig.lines||[]).forEach(([a,b]) => {
        const A = fig.stars[a], B = fig.stars[b];
        g.appendChild(mk("line", { x1:A.x, y1:A.y, x2:B.x, y2:B.y, class:"cst-flow", pathLength:"1" }));
      });
      svg.appendChild(g);
      groups.push(g);
      (fig.stars||[]).forEach(st => {
        const c = mk("circle", { cx:st.x, cy:st.y, r:((st.mag||1)*0.35).toFixed(2), class:"cst-star" });
        c.style.animationDelay = (Math.random()*3).toFixed(2)+"s";
        svg.appendChild(c);
      });
    });

    const bs = C.brightStar;
    if (bs) svg.appendChild(mk("circle", { cx:bs.x, cy:bs.y, r:0.65, class:"cst-star cst-bright" }));

    AZ.clear(dom); dom.appendChild(svg);

    // ocultar todas las líneas al inicio (dash desplazado = invisible)
    svg.querySelectorAll(".cst-flow").forEach(ln => ln.style.strokeDashoffset = "1");

    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Parallax al hacer scroll: el cielo se desplaza más lento que el contenido,
    // dando sensación de lejanía (estrellas en otro plano). Se limpia en dispose().
    let onScroll = null;
    if (!reduce){
      let ticking = false;
      const apply = () => { svg.style.transform = "translate3d(0," + (window.scrollY*0.6).toFixed(1) + "px,0)"; ticking = false; };
      onScroll = () => { if (!ticking){ ticking = true; requestAnimationFrame(apply); } };
      window.addEventListener("scroll", onScroll, { passive:true });
      apply();
    }

    if (reduce){
      // sin animación: revela una figura al azar y la deja fija
      const g = groups[Math.floor(Math.random()*groups.length)];
      if (g) g.querySelectorAll(".cst-flow").forEach(ln => ln.style.strokeDashoffset = "0");
      return { dispose(){}, resize(){} };
    }

    // Bucle infinito: se elige una figura al azar, se traza segmento a segmento,
    // se mantiene un instante, se difumina y desaparece; repite. Cada estado deja
    // el estilo en línea explícito (sin animaciones "forwards" residuales) para que
    // ninguna línea reaparezca tras desvanecerse.
    const SEG = 520;    // ms por segmento (5 segmentos → 2,6 s)
    const HOLD = 1100;  // ms que permanece dibujada
    const FADE = 900;   // ms del desvanecido
    const GAP = 400;    // ms entre figuras
    let alive = true, timer = null, prev = -1;

    const flowsOf = g => [...g.querySelectorAll(".cst-flow")];

    function hideLines(g){
      flowsOf(g).forEach(ln => {
        ln.getAnimations().forEach(a => a.cancel());
        ln.style.strokeDashoffset = "1";
      });
    }

    function resetGroup(g){
      if (g.getAnimations) g.getAnimations().forEach(a => a.cancel());
      g.style.opacity = "1"; g.style.filter = "none";
      hideLines(g);
    }

    function pick(){
      if (groups.length <= 1) return 0;
      let i; do { i = Math.floor(Math.random()*groups.length); } while (i === prev);
      prev = i; return i;
    }

    function cycle(){
      if (!alive || !groups.length) return;
      const g = groups[pick()];
      resetGroup(g);
      const flows = flowsOf(g);
      flows.forEach((ln, i) => {
        const a = ln.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
          { duration: SEG, delay: i*SEG, easing: "ease-out", fill: "forwards" });
        // fijar el valor final en línea y descartar la animación: no queda "forwards" residual
        a.onfinish = () => { ln.style.strokeDashoffset = "0"; a.cancel(); };
      });
      timer = setTimeout(() => {
        if (!alive) return;
        const fade = g.animate(
          [{ opacity: 1, filter: "blur(0px)" }, { opacity: 0, filter: "blur(1.6px)" }],
          { duration: FADE, easing: "ease-in", fill: "forwards" });
        fade.onfinish = () => {
          if (!alive) return;
          hideLines(g);                 // ocultar ANTES de restaurar la opacidad
          fade.cancel();
          g.style.opacity = "1"; g.style.filter = "none";
          timer = setTimeout(cycle, GAP);
        };
      }, flows.length*SEG + HOLD);
    }
    cycle();

    return {
      dispose(){
        alive = false;
        clearTimeout(timer);
        if (onScroll) window.removeEventListener("scroll", onScroll);
        try { svg.getAnimations({ subtree: true }).forEach(a => a.cancel()); } catch(e){}
      },
      resize(){}
    };
  };

  // ===================== COMPONENTE <analysis> ==============================
  // cfg: { id, title:{pre,italic,bold}|string, sub, unitNote,
  //        modes:{agregado:{label,render(rows)->build}, años:{...}, desglose:{...}},
  //        breakdown:[{id,label}], onBreakdown(rows,bid)->build }
  V.analysis = function (cfg){
    const wrap = AZ.el("section", { class:"analysis", id:cfg.id||null });
    const head = AZ.el("div", { class:"analysis-head" });
    const h = (typeof cfg.title==="string")
      ? AZ.el("h3",{text:cfg.title})
      : AZ.heading(3, cfg.title.pre, cfg.title.italic, cfg.title.bold);
    head.appendChild(h);

    const modeKeys = Object.keys(cfg.modes);
    const sw = AZ.el("div",{ class:"viewswitch", role:"tablist" });
    head.appendChild(sw);
    wrap.appendChild(head);

    const sub = AZ.el("p",{ class:"sub", text: cfg.sub||"" });
    wrap.appendChild(sub);

    // control de desglose (solo visible en modo desglose)
    const chartDiv = AZ.el("div",{ class:"chart"+(cfg.tall?" tall":"") });
    wrap.appendChild(chartDiv);

    const legendBox = AZ.el("div",{ class:"chart-legend" });
    wrap.appendChild(legendBox);

    const tools = AZ.el("div",{ class:"chart-tools" });
    const btnCSV = AZ.el("button",{ text:"Descargar datos (CSV)" });
    const btnTable = AZ.el("button",{ text:"Ver como tabla" });
    tools.appendChild(btnCSV); tools.appendChild(btnTable);
    let hideEmpty = cfg.hideEmpty ? true : false;
    if (cfg.hideEmpty){
      const lbl = AZ.el("label",{ class:"chk" });
      const chk = AZ.el("input",{ type:"checkbox" }); chk.checked = true;
      chk.addEventListener("change", ()=>{ hideEmpty = chk.checked; render(); });
      lbl.appendChild(chk);
      lbl.appendChild(document.createTextNode(" Ocultar registros sin información"));
      tools.appendChild(lbl);
    }
    let bdSelect = null;
    if (cfg.breakdown && cfg.breakdown.length){
      const bd = AZ.el("span",{ class:"breakdown" });
      bd.appendChild(AZ.el("label",{ text:"Desglosar por:", for:"bd-"+(cfg.id||"") }));
      bdSelect = AZ.el("select",{ id:"bd-"+(cfg.id||"") });
      cfg.breakdown.forEach(o=> bdSelect.appendChild(AZ.el("option",{value:o.id,text:o.label})));
      bd.appendChild(bdSelect);
      tools.appendChild(bd);
    }
    wrap.appendChild(tools);

    const tableBox = AZ.el("div",{ class:"hidden" });
    wrap.appendChild(tableBox);

    let chart = null, current = cfg.defaultMode || modeKeys[0], lastBuild = null;

    function ensureChart(){
      if (!chart){ chart = echarts.init(chartDiv, "az");
        chart.on("click", p=>{
          if (!lastBuild) return;
          if (lastBuild.clickPeople) AZ.filters.gotoExplorer({ persona:p.name });
          else if (lastBuild.clickDim) AZ.filters.gotoExplorer({ [lastBuild.clickDim]:p.name });
        });
      }
      return chart;
    }

    function render(){
      const rows = AZ.filters.filtered();
      const ctx = { hideEmpty };
      let build;
      const mode = cfg.modes[current];
      if (current==="desglose" && cfg.onBreakdown){
        build = cfg.onBreakdown(rows, bdSelect? bdSelect.value : null, ctx);
      } else {
        build = mode.render(rows, ctx);
      }
      lastBuild = build;
      if (!rows.length || (build.table && !build.table.rows.length)){
        AZ.clear(chartDiv);
        chartDiv.innerHTML = "<div class='empty-state'>Ningún registro cumple estos filtros. Prueba a ampliar el período o quitar filtros.</div>";
        if(chart){ chart.dispose(); chart=null; }
        tableBox.classList.add("hidden");
        AZ.clear(legendBox);
        return;
      }
      if (!chart && chartDiv.querySelector(".empty-state")) chartDiv.innerHTML="";
      build.option.animation = false; // primera pintura nítida y determinista
      ensureChart().setOption(build.option, true);
      if (mode.note!==undefined) sub.textContent = mode.note;
      else if (cfg.sub) sub.textContent = cfg.sub;
      renderTable(build.table);
      renderLegend(build.legend);
    }

    function renderLegend(items){
      AZ.clear(legendBox);
      if(!items || !items.length) return;
      items.forEach(it=>{
        const sw = AZ.el("span",{ class:"sw" });
        sw.appendChild(AZ.el("span",{ class:"dot", style:"background:"+it.color }));
        sw.appendChild(document.createTextNode(it.label));
        legendBox.appendChild(sw);
      });
    }

    let tableVisible=false;
    function renderTable(table){
      if(!table){ tableBox.classList.add("hidden"); return; }
      if(!tableVisible){ tableBox.classList.add("hidden"); return; }
      const t = AZ.el("table",{class:"data-equiv"});
      const thead = AZ.el("tr");
      table.columns.forEach(c=>thead.appendChild(AZ.el("th",{text:c})));
      t.appendChild(thead);
      table.rows.forEach(r=>{ const tr=AZ.el("tr");
        r.forEach(c=>tr.appendChild(AZ.el("td",{text:String(c)}))); t.appendChild(tr); });
      AZ.clear(tableBox); tableBox.appendChild(t); tableBox.classList.remove("hidden");
    }

    modeKeys.forEach(k=>{
      const b = AZ.el("button",{ text:cfg.modes[k].label, role:"tab" });
      if(k===current) b.classList.add("active");
      b.addEventListener("click", ()=>{
        current=k;
        AZ.$$(".viewswitch button", wrap).forEach(x=>x.classList.remove("active"));
        b.classList.add("active");
        if(bdSelect) bdSelect.parentElement.style.display = (k==="desglose")?"":"none";
        render();
      });
      sw.appendChild(b);
    });
    if(bdSelect){ bdSelect.addEventListener("change", render);
      bdSelect.parentElement.style.display = (current==="desglose")?"":"none"; }

    btnTable.addEventListener("click", ()=>{ tableVisible=!tableVisible;
      btnTable.textContent = tableVisible?"Ocultar tabla":"Ver como tabla";
      if(lastBuild) renderTable(lastBuild.table); });
    btnCSV.addEventListener("click", ()=>{
      if(!lastBuild||!lastBuild.table) return;
      AZ.downloadCSV((cfg.id||"datos")+".csv",
        [lastBuild.table.columns, ...lastBuild.table.rows]); });

    // re-render on filter change
    const unsub = AZ.filters.onChange(render);
    wrap._azCleanup = ()=>{ unsub(); if(chart){ chart.dispose(); chart=null; } };
    // primera pintura diferida (para que el DOM tenga tamaño)
    requestAnimationFrame(render);
    AZ.viz._register(wrap, ()=>{ if(chart) chart.resize(); });
    return wrap;
  };

  // registro de charts vivos para resize/cleanup
  V._live = [];
  V._register = function (node, resizeFn){ V._live.push({node, resizeFn}); };
  V.disposeAll = function (){
    V._live.forEach(x=>{ if(x.node._azCleanup) x.node._azCleanup(); });
    V._live = [];
  };
  window.addEventListener("resize", ()=>{ V._live.forEach(x=>{ try{x.resizeFn();}catch(e){} }); });

})(window.AZ);
