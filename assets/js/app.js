/* app.js — arranque + router hash */
(function (AZ) {
  "use strict";
  const app = document.getElementById("app");
  const routes = ["inicio", "proyecto", "obras", "lengua", "escritores",
    "traductores", "reconocimiento", "explorar", "equipo"];

  function currentRoute() {
    const h = (location.hash || "").replace(/^#\/?/, "").split("?")[0];
    return routes.includes(h) ? h : "inicio";
  }

  function setActiveNav(route) {
    AZ.$$("#navlinks a").forEach(a => {
      const r = a.getAttribute("href").replace("#/", "");
      a.classList.toggle("active", r === route);
    });
    AZ.$$(".nav-group").forEach(g => {
      const has = AZ.$$("a", g).some(a => a.classList.contains("active"));
      const btn = AZ.$(".nav-parent", g);
      if (btn) btn.classList.toggle("active", has);
    });
  }

  function render() {
    const route = currentRoute();
    // limpieza de la vista anterior
    AZ.viz.disposeAll();
    AZ.filters.clearSubs();
    AZ.filters.reset(true);
    AZ.clear(app);
    const fn = AZ.pages[route] || AZ.pages.inicio;
    let node;
    try { node = fn(); }
    catch (e) { console.error("Error al renderizar", route, e);
      node = AZ.el("div", { class: "section" },
        AZ.el("div", { class: "container" },
          AZ.el("p", { class: "muted", text: "Ocurrió un error al mostrar esta sección." }))); }
    app.appendChild(node);
    if (node && typeof node._mount === "function") requestAnimationFrame(node._mount);
    const sky = document.getElementById("hero-sky");
    if (sky) {
      const ch = AZ.viz.heroSky(sky, AZ.store.records);
      AZ.viz._register({ _azCleanup() { ch.dispose(); } }, () => ch.resize());
    }
    // navegación entre subsecciones de Análisis (para no invisibilizar las otras)
    const ANALISIS = ["obras", "lengua", "escritores", "traductores", "reconocimiento"];
    if (ANALISIS.includes(route)) app.appendChild(AZ.ui.sectionNav(route));
    setActiveNav(route);
    // cerrar menú móvil y desplegables
    AZ.$("#navlinks").classList.remove("open");
    AZ.$$(".nav-group.open").forEach(g => g.classList.remove("open"));
    window.scrollTo({ top: 0, behavior: "auto" });
    document.title = titleFor(route) + " — Az Rulpazugun";
  }

  function titleFor(r) {
    return ({ inicio: "Inicio", proyecto: "El proyecto", obras: "Las obras",
      lengua: "La lengua y la escritura", escritores: "Escritores",
      traductores: "Traductores", reconocimiento: "Reconocimiento y autoría",
      explorar: "Explorar los datos", equipo: "Equipo" })[r] || "Inicio";
  }

  // menú móvil
  const toggle = AZ.$(".nav-toggle");
  if (toggle) toggle.addEventListener("click", () => {
    const nav = AZ.$("#navlinks");
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  // desplegables del navbar (clic/táctil; en desktop además abren por hover vía CSS)
  AZ.$$(".nav-parent").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const g = btn.closest(".nav-group");
      const willOpen = !g.classList.contains("open");
      AZ.$$(".nav-group.open").forEach(x => { if (x !== g) x.classList.remove("open"); });
      g.classList.toggle("open", willOpen);
      btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
    });
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".nav-group")) AZ.$$(".nav-group.open").forEach(g => g.classList.remove("open"));
  });
  // al elegir un ítem del submenú, colapsarlo aunque el cursor siga encima
  AZ.$$(".nav-menu a").forEach(a => a.addEventListener("click", () => {
    const g = a.closest(".nav-group");
    if (!g) return;
    // quitar el foco: si no, :focus-within reabre el menú al cesar el "dismiss"
    a.blur();
    g.classList.remove("open");
    g.classList.add("dismiss");
    const off = () => { g.classList.remove("dismiss"); g.removeEventListener("mouseleave", off); };
    g.addEventListener("mouseleave", off);
  }));

  window.addEventListener("hashchange", render);

  // ---- bootstrap ----
  AZ.load().then(() => {
    AZ.filters.initBounds();
    const fm = document.getElementById("foot-meta");
    if (fm && AZ.store.meta) fm.textContent =
      `${AZ.store.meta.n_registros} registros · ${AZ.store.meta.anio_min}–${AZ.store.meta.anio_max} · corpus misional y etnográfico del mapuzungun.`;
    if (!location.hash) location.hash = "#/inicio";
    render();
  }).catch(err => {
    console.error(err);
    app.innerHTML = `<div class="section"><div class="container">
      <h2>No se pudieron cargar los datos</h2>
      <p class="muted">Este sitio debe servirse por HTTP (no abriendo el archivo directamente).
      Ejecuta en la carpeta <code>sitio/</code>:</p>
      <pre style="background:#0e2145;padding:14px;border-radius:8px;overflow:auto">python -m http.server 8000</pre>
      <p class="muted">y abre <a href="http://localhost:8000">http://localhost:8000</a></p>
      </div></div>`;
  });

})(window.AZ);
