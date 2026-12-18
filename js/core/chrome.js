/* ============================================================
   SALUD BUENAVENTURA · CHROME (cabecera + pie compartidos)
   ------------------------------------------------------------
   "Subagente" DRY: todas las páginas montan <div id="sb-header">
   y <div id="sb-footer">; este módulo inyecta la navegación y el
   pie completos, marca el enlace activo según body[data-page],
   y activa: navbar con scroll, hoja móvil, atajo "/" de búsqueda,
   iconos estáticos, revelados, contadores y acordeones.
   ============================================================ */
(function (global) {
  "use strict";
  const { svgIcon } = global.SBIcons;
  const U = global.SBUtils;
  const { qs, el } = U;

  const LINKS = [
    { href: "index.html", page: "inicio", label: "Inicio" },
    { href: "servicios.html", page: "directorio", label: "Directorio" },
    { href: "tramites.html", page: "tramites", label: "Trámites" },
    { href: "urgencias.html", page: "urgencias", label: "Urgencias" },
    { href: "agenda.html", page: "agenda", label: "Agenda fluvial" },
    { href: "proyecto.html", page: "proyecto", label: "El proyecto" },
  ];

  /* ---------- Logotipo (cruz médica + ola del Pacífico) ---------- */
  function logoMark() {
    return `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M10.2 4.2h3.6v5.4h5.4v3.6h-5.4v5.4h-3.6v-5.4H4.8V9.6h5.4V4.2Z" fill="currentColor"/>
      <path d="M3.4 19.6c1.6-1.3 3.1-1.3 4.6 0 1.5 1.3 3 1.3 4.6 0 1.5-1.3 3-1.3 4.6 0 .9.8 1.8 1.1 2.7.9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" opacity="0.85"/>
    </svg>`;
  }

  function brandHTML(opts = {}) {
    const sub = opts.sub ? `<span class="brand__sub">${opts.sub}</span>` : "";
    return `<span class="brand__mark" aria-hidden="true">${logoMark()}</span>
      <span class="brand__name">Salud <strong>Buenaventura</strong>${sub}</span>`;
  }

  /* ---------- Cabecera ---------- */
  function renderHeader() {
    const page = document.body.dataset.page || "";
    const links = LINKS.map(
      (l) =>
        `<a class="nav__link" href="${l.href}"${l.page === page ? ' aria-current="page"' : ""}>${l.label}</a>`,
    ).join("");

    const header = el("header", { class: "nav", id: "sb-nav" });
    header.innerHTML = `
      <div class="nav__inner container">
        <a class="brand" href="index.html" aria-label="Salud Buenaventura — inicio">
          ${brandHTML({ sub: "Distrito · Colombia" })}
        </a>
        <nav class="nav__links" aria-label="Navegación principal">${links}</nav>
        <div class="nav__actions">
          <select id="theme" class="theme" aria-label="Apariencia"><option value="light">Claro</option><option value="dark">Oscuro</option><option value="contrast">Contraste</option></select>
          <a class="btn btn--danger-soft btn--sm nav__desktop-cta" href="urgencias.html">
            ${svgIcon("siren", { size: 15 })} Urgencias · 123
          </a>
          <button class="nav__burger" id="sb-burger" aria-label="Abrir menú" aria-expanded="false" aria-controls="sb-sheet">
            ${svgIcon("menu", { size: 20 })}
          </button>
        </div>
      </div>`;

    /* Hoja móvil */
    const sheet = el("div", {
      class: "sheet",
      id: "sb-sheet",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "Menú de navegación",
    });
    const sheetLinks = LINKS.map(
      (l) =>
        `<a class="sheet__link" href="${l.href}"${l.page === page ? ' aria-current="page"' : ""}>${l.label}
        <span aria-hidden="true">${svgIcon("chevron-right", { size: 16 })}</span></a>`,
    ).join("");
    sheet.innerHTML = `
      <div class="sheet__scrim" data-close-sheet></div>
      <div class="sheet__panel">
        <div class="sheet__head">
          <a class="brand" href="index.html">${brandHTML()}</a>
          <button class="sheet__close" data-close-sheet aria-label="Cerrar menú">${svgIcon("x", { size: 18 })}</button>
        </div>
        ${sheetLinks}
        <a class="btn btn--danger btn--block" href="urgencias.html" style="margin-top:1rem">
          ${svgIcon("siren", { size: 16 })} Urgencias · Línea 123
        </a>
        <a class="btn btn--glass btn--block" href="sistema-de-diseno.html" style="margin-top:.5rem">
          ${svgIcon("star", { size: 16 })} Sistema de diseño
        </a>
      </div>`;

    document.body.prepend(sheet);
    qs("#sb-header").replaceWith(header);

    /* Comportamiento: scroll + hoja + escape */
    const theme = qs("#theme");
    function apply() {
      document.documentElement.dataset.theme = theme.value;
      try {
        localStorage.setItem("sb-theme", theme.value);
      } catch {}
    }
    try {
      theme.value = localStorage.getItem("sb-theme") || "light";
    } catch {}
    apply();
    theme.onchange = apply;
    const nav = qs("#sb-nav");
    const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const openSheet = (open) => {
      if (!open && !sheet.classList.contains("is-open")) return;
      for (const el of document.querySelectorAll("main,header,footer,.skip-link")) el.inert = open;
      if (!open) qs("#sb-burger").focus();

      sheet.classList.toggle("is-open", open);
      qs("#sb-burger").setAttribute("aria-expanded", String(open));
      document.body.style.overflow = open ? "hidden" : "";
      if (open) sheet.querySelector(".sheet__link, .sheet__close")?.focus();
    };
    sheet.addEventListener("keydown", (ev) => {
      if (ev.key !== "Tab") return;
      const nodes = [...sheet.querySelectorAll("a,button")];
      const edge = ev.shiftKey ? nodes[0] : nodes.at(-1);
      if (document.activeElement === edge) {
        ev.preventDefault();
        (ev.shiftKey ? nodes.at(-1) : nodes[0]).focus();
      }
    });
    qs("#sb-burger").addEventListener("click", () => openSheet(true));
    sheet
      .querySelectorAll("[data-close-sheet], a")
      .forEach((n) => n.addEventListener("click", () => openSheet(false)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") openSheet(false);
    });
  }

  /* ---------- Pie ---------- */
  function renderFooter() {
    const year = new Date().getFullYear();
    const footer = el("footer", { class: "footer" });
    footer.innerHTML = `
      <div class="container">
        <div class="footer__grid">
          <div>
            <div class="footer__brandline">${brandHTML({ sub: "Prototipo · 2026" })}</div>
            <p class="footer__desc">
              Plataforma de orientación ciudadana que centraliza la información de los
              servicios de salud del Distrito de Buenaventura. No sustituye los sistemas
              institucionales de agendamiento ni la gestión clínica.
            </p>
            <a class="footer__sos" href="tel:123">${svgIcon("siren", { size: 15 })} Emergencias · Llamar al 123</a>
          </div>
          <div>
            <h4>Plataforma</h4>
            <div class="footer__links">
              <a href="index.html">Inicio</a>
              <a href="servicios.html">Directorio de servicios</a>
              <a href="tramites.html">Trámites guiados</a>
              <a href="urgencias.html">Urgencias y rutas</a>
            </div>
          </div>
          <div>
            <h4>Institucional</h4>
            <div class="footer__links">
              <a href="proyecto.html">Sobre el proyecto</a>
              <a href="sistema-de-diseno.html">Sistema de diseño</a>
              <a href="https://www.minsalud.gov.co" target="_blank" rel="noopener">MinSalud ${svgIcon("external-link", { size: 12 })}</a>
              <a href="https://www.supersalud.gov.co" target="_blank" rel="noopener">SuperSalud ${svgIcon("external-link", { size: 12 })}</a>
            </div>
          </div>
          <div>
            <h4>Contacto del prototipo</h4>
            <div class="footer__links">
              <a href="servicios.html">Reportar desde una ficha</a>
              <a href="proyecto.html#metodologia">Metodología y equipo</a>
              <a href="admin.html">Panel editorial</a><a href="proyecto.html#datos">Gobierno de datos</a>
            </div>
          </div>
        </div>
        <div class="footer__bottom">
          <span>© ${year} Salud Buenaventura · Prototipo académico con datos ilustrativos sujetos a verificación oficial.</span>
          <span class="footer__legal">
            <a href="proyecto.html#riesgos">Riesgos y mitigación</a>
            <a href="sistema-de-diseno.html">Sistema de diseño</a>
          </span>
        </div>
      </div>`;
    qs("#sb-footer").replaceWith(footer);
  }

  /* ---------- Atajo de teclado "/" → búsqueda ---------- */
  function initShortcut() {
    document.addEventListener("keydown", (e) => {
      if (qs(".sheet.is-open") || qs("dialog[open]") || e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey)
        return;
      const tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable) return;
      const input = qs("[data-search-main]");
      if (input) {
        e.preventDefault();
        input.focus();
        input.select?.();
      }
    });
  }

  /* ---------- Arranque ---------- */
  async function boot() {
    const D = global.SBData;
    const admin = document.body.dataset.page === "admin";
    // GitHub Pages publica los archivos del sitio sin el servidor Node.
    D.estatico = location.protocol === "file:" || location.hostname.endsWith(".github.io");
    D.compartida = !!qs("#detalle-root") && U.getParam("compartida") === "1";
    const endpoint = D.compartida
      ? "/api/fichas/" + encodeURIComponent(U.getParam("id") || "")
      : "/api/catalogo";
    if (!D.compartida && !admin && !D.estatico && "serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    if (!D.estatico && !D.demo && !admin) {
      try {
        const resp = await fetch(endpoint, { signal: AbortSignal.timeout(location.hostname.endsWith(".onrender.com") ? 20000 : 4000) });
        if (D.compartida && resp.status === 404) {
          D.ips = [];
        } else {
          if (!resp.ok) throw Error();
          const cat = await resp.json();
          if (!Array.isArray(cat.ips) || !Array.isArray(cat.servicios)) throw Error();
          Object.assign(D, cat);
          D.servidor = true;
          D.guardado = Date.now();
          try {
            if (!D.compartida) localStorage.setItem("sb-public-v2", JSON.stringify({ cat, guardado: D.guardado }));
          } catch {}
          window.addEventListener("offline", () => location.reload(), { once: true });
        }
      } catch {
        D.offline = true;
        D.ips = [];
        let cache;
        try {
          cache = JSON.parse(localStorage.getItem("sb-public-v2"));
        } catch {}
        const edad = Date.now() - cache?.guardado;
        const disponible = edad >= 0 && edad < 7 * 86400000 && Array.isArray(cache?.cat?.ips);
        if (disponible) {
          Object.assign(D, cache.cat);
          D.guardado = cache.guardado;
        }
        qs("main").prepend(
          el(
            "p",
            { class: "notice" },
            disponible
              ? "Sin conexión · Copia del " +
                  new Date(D.guardado).toLocaleString("es-CO", { timeZone: "America/Bogota" }) +
                  " · Pueden existir cancelaciones. Confirme al reconectar."
              : "Catálogo no disponible o copia vencida. Conéctese al servidor para actualizar.",
          ),
        );
        window.addEventListener("online", () => location.reload(), { once: true });
        const retry = setInterval(async () => {
          try {
            const r = await fetch(endpoint);
            if (r.ok) {
              clearInterval(retry);
              location.reload();
            }
          } catch {}
        }, 30000);
      }
    }
    if (!admin && !D.demo) {
      D.ips = D.ips.filter((i) => U.vigente(i) || i.estado === "referencia");
      D.jornadas = D.jornadas.filter((j) => D.ips.some((i) => i.id === j.sede));
      let date = U.fecha();
      const check = () => {
        if (date !== U.fecha()) location.reload();
      };
      document.addEventListener("visibilitychange", check);
      setInterval(check, 60000);
    }
    if (D.compartida) {
      D.ips = D.ips.filter(i => i.id === U.getParam("id"));
    } else if (qs("#sb-header")) renderHeader();
    if (!D.compartida && qs("#sb-footer")) renderFooter();
    if (!D.compartida && D.guardado)
      qs(".footer__desc").after(
        el(
          "p",
          { class: "small" },
          "Catálogo v" +
            D.version +
            " · " +
            new Date(D.guardado).toLocaleString("es-CO", { timeZone: "America/Bogota" }) +
            " (Colombia) · Copia local hasta 7 días.",
        ),
      );
    if (global.SBData.demo && !qs("#mode"))
      qs("main").insertAdjacentHTML(
        "afterbegin",
        '<div class="notice simulation">Demostración académica · Sin validez asistencial · <a class="link" href="servicios.html">Salir</a></div>',
      );
    U.hydrateIcons();
    U.initAccordions();
    U.initReveal();
    U.initCounters();
    initShortcut();
    const inputs = U.qsa("[data-search-main]");
    for (const input of inputs) {
      const dl = el("datalist", { id: "sugerencias" });
      const D = global.SBData;
      const opts =
        input.id === "t-q"
          ? D.tramites.map((t) => t.titulo)
          : [
              ...D.servicios.map((s) => s.nombre),
              ...D.ips.map((i) => i.nombre),
              ...D.tramites.map((t) => t.titulo),
            ];
      for (const o of opts) dl.append(el("option", { value: o }));
      input.setAttribute("list", dl.id);
      input.after(dl);
    }
    document.body.classList.add("is-ready");
    document.dispatchEvent(new CustomEvent("sb:ready"));
    global.syncPanels();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  global.SBChrome = { brandHTML, logoMark, LINKS };
})(window);

document.addEventListener("sb:ready", async () => {
  if (SBData.estatico || SBData.compartida || document.body.dataset.page === "admin") return;
  const btn = document.createElement("button");
  btn.className = "btn btn--glass btn--sm cuenta-btn";
  btn.textContent = "Entrar";
  btn.setAttribute("aria-haspopup", "dialog");
  document.querySelector(".nav__actions")?.prepend(btn);
  const modal = document.createElement("dialog");
  modal.className = "assistant cuenta";
  modal.setAttribute("aria-labelledby","cuenta-titulo");
  modal.innerHTML = '<form method="dialog"><button class="link">Cerrar</button></form><p class="eyebrow">Acceso ciudadano</p><h2 class="h3" id="cuenta-titulo">Mi cuenta</h2><p role="status"></p><div class="opciones"></div>';
  document.body.append(modal);
  const estado = modal.querySelector("[role=status]");
  const opciones = modal.querySelector(".opciones");
  const titulo = modal.querySelector("h2");
  async function api(path = "", data = {}) {
    const r = await fetch("/api/cuenta" + path, path ? {
      method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(data)
    } : {});
    if (!r.ok) throw Error();
    return r.json();
  }
  function fallo() {
    estado.textContent = "No se pudo conectar. Cierra esta ventana y vuelve a intentarlo. Puedes seguir consultando sin cuenta.";
  }
  function boton(texto, accion) {
    const b = document.createElement("button");
    b.className = "btn btn--glass";
    b.textContent = texto;
    b.onclick = async () => {
      if (accion === "eliminar" && !confirm("¿Eliminar tu cuenta de Salud Buenaventura y cerrar todas tus sesiones ciudadanas? Tu cuenta de Google se conservará.")) return;
      try {
        await api("/" + accion);
        btn.textContent = "Entrar";
        modal.close();
      } catch { fallo(); }
    };
    opciones.append(b);
  }
  let biblioteca;
  function cargar() {
    if (!biblioteca) biblioteca = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.onload = resolve;
      script.onerror = () => { biblioteca = null; reject(Error()); };
      document.head.append(script);
    });
    return biblioteca;
  }
  async function mostrar() {
    opciones.replaceChildren();
    titulo.textContent = "Mi cuenta";
    estado.textContent = "Consultando…";
    try {
      const s = await api();
      btn.textContent = s.activa ? "Cuenta" : "Entrar";
      if (s.activa) {
        titulo.textContent = s.nombre ? "Hola, " + s.nombre : "Mi cuenta";
        estado.textContent = "Has iniciado sesión con Google. La consulta es pública y tu cuenta no guarda búsquedas.";
        boton("Cerrar sesión", "salir");
        boton("Eliminar cuenta", "eliminar");
      } else if (!s.disponible) {
        estado.textContent = "El acceso con Google aún no está habilitado en este piloto. Puedes consultar toda la plataforma sin registrarte.";
      } else {
        titulo.textContent = "Entrar o registrarme";
        estado.textContent = "Al continuar con Google se creará tu cuenta si es tu primera visita. Guardamos una huella de tu identificador y la fecha de registro. Tu nombre solo se usa durante la sesión. Puedes consultar sin registrarte.";
        const [, inicio] = await Promise.all([cargar(), api("/inicio")]);
        if (!modal.open) return;
        google.accounts.id.initialize({
          client_id: inicio.clientId, nonce: inicio.nonce, auto_select:false,
          callback:async ({credential}) => {
            try { await api("/google",{credential}); await mostrar(); }
            catch { fallo(); }
          }
        });
        google.accounts.id.renderButton(opciones,{theme:"outline",size:"large",text:"continue_with",locale:"es"});
      }
    } catch { fallo(); }
  }
  btn.onclick = () => { modal.showModal(); mostrar(); };
  try { if ((await api()).activa) btn.textContent = "Cuenta"; } catch {}
});
