/* app.js — arranque + router por hash (#/ruta?s=ancla) */
(function (AZ) {
  "use strict";
  const app = document.getElementById("app");
  const routes = ["inicio", "proyecto", "obras", "lengua", "autores", "traductores", "mediacion", "explorar", "metodologia", "descargas"];
  const alias = { escritores: "autores", reconocimiento: "mediacion", equipo: "proyecto", glosario: "metodologia" };
  const titles = { inicio: "Inicio", proyecto: "El proyecto", obras: "Los textos", lengua: "Lenguas y escritura",
    autores: "Autoras y autores", traductores: "Traductoras y traductores", mediacion: "Mediación y reconocimiento",
    explorar: "Buscador", metodologia: "Cómo leer los datos", descargas: "Descarga de datos" };
  let last = null;

  function currentRoute() {
    let h = (location.hash || "").replace(/^#\/?/, "").split("?")[0];
    h = alias[h] || h;
    return routes.includes(h) ? h : "inicio";
  }

  function setActiveNav(route) {
    AZ.$$("#navlinks a").forEach(a => a.classList.toggle("active", a.getAttribute("href").replace("#/", "") === route));
    AZ.$$(".nav-group").forEach(g => {
      const btn = AZ.$(".nav-parent", g);
      if (btn) btn.classList.toggle("active", AZ.$$("a", g).some(a => a.classList.contains("active")));
    });
  }

  function render(keepScroll) {
    const route = currentRoute();
    const y = window.scrollY;
    AZ.viz.disposeAll();
    AZ.filters.clearSubs();
    AZ.clearScopeSubs();
    if (route !== last) AZ.filters.reset(true);
    // Al repintar la misma página (p. ej. al cambiar el alcance) se conserva la altura
    // mientras se reconstruye, para que el navegador no salte al inicio.
    const keep = keepScroll === true && route === last;
    if (keep) app.style.minHeight = app.offsetHeight + "px";
    AZ.clear(app);
    let node;
    try { node = (AZ.pages[route] || AZ.pages.inicio)(); }
    catch (e) {
      console.error("Error al renderizar", route, e);
      node = AZ.el("div", { class: "section" }, AZ.el("div", { class: "container" },
        AZ.el("p", { class: "muted", text: "Ocurrió un error al mostrar esta sección." })));
    }
    const after = node && node._after;
    app.appendChild(node);
    if (AZ.ANALISIS.some(a => a[0] === route)) app.appendChild(AZ.ui.sectionNav(route));
    setActiveNav(route);
    AZ.$("#navlinks").classList.remove("open");
    AZ.$$(".nav-group.open").forEach(g => g.classList.remove("open"));
    if (keep) {
      window.scrollTo({ top: y, behavior: "instant" });
      requestAnimationFrame(() => requestAnimationFrame(() => { app.style.minHeight = ""; window.scrollTo({ top: y, behavior: "instant" }); }));
    }
    else { window.scrollTo({ top: 0, behavior: "instant" }); if (after) after(); }
    document.title = titles[route] + " — Az rulpazugun";
    const fm = document.getElementById("foot-meta"), st = AZ.stats();
    if (fm && st.n_registros) fm.textContent = "Az rulpazugun. Mapa de la traducción en mapuzugun · " +
      st.n_registros + " registros de " + st.n_publicaciones + " publicaciones (" + st.anio_min + "–" + st.anio_max + ")" +
      (AZ.scope.fuera ? ", incluidas las publicadas fuera de Chile." : " publicadas en Chile.");
    last = route;
  }
  AZ.rerender = () => render(true);

  const toggle = AZ.$(".nav-toggle");
  if (toggle) toggle.addEventListener("click", () => {
    const open = AZ.$("#navlinks").classList.toggle("open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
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
  AZ.$$(".nav-menu a").forEach(a => a.addEventListener("click", () => {
    const g = a.closest(".nav-group"); if (!g) return;
    a.blur(); g.classList.remove("open"); g.classList.add("dismiss");
    const off = () => { g.classList.remove("dismiss"); g.removeEventListener("mouseleave", off); };
    g.addEventListener("mouseleave", off);
  }));

  window.addEventListener("hashchange", () => render(false));

  AZ.load().then(() => {
    AZ.filters.initBounds();
    if (!location.hash) history.replaceState(null, "", "#/inicio");
    render(false);
  }).catch(err => {
    console.error(err);
    app.innerHTML = "<div class='section'><div class='container'>" +
      "<h2>No se pudieron cargar los datos</h2>" +
      "<p class='muted'>Este sitio debe servirse por HTTP (no abriendo el archivo directamente). Ejecuta en la carpeta <code>sitio/</code>:</p>" +
      "<pre style='background:#0e2145;padding:14px;border-radius:8px;overflow:auto'>python -m http.server 8000</pre>" +
      "<p class='muted'>y abre <a href='http://localhost:8000'>http://localhost:8000</a></p></div></div>";
  });
})(window.AZ);
