/* ============================================================
   SALUD BUENAVENTURA · HOME (index.html)
   ============================================================ */
(function () {
  "use strict";
  const { svgIcon } = window.SBIcons;
  const U = window.SBUtils;
  const R = window.SBRender;
  const D = window.SBData;
  const { qs, qsa, el, escapeHTML: esc } = U;

  function init() {
    renderHeroVisual();
    renderPopulares();
    renderDestacadas();
    renderContadores();
    renderAvisos();
    renderFaqs();
    initBusqueda();
  }

  /* ---------- Composición visual del hero ---------- */
  function renderHeroVisual() {
    const host = qs("#hero-visual");
    if (!host) return;
    const count = D.ips.filter((i) => U.aprobado(i)).length;
    host.innerHTML = `<div class="visual-card stack">
     <p class="eyebrow">Consulta ciudadana</p><h2 class="h2">Antes de salir</h2>
     <p>Revise la fuente, los documentos y los horarios de su sede. Confirme el servicio antes de viajar.</p>
     <a class="btn btn--primary" href="servicios.html">Explorar el directorio</a>
     <div class="visual-row">${svgIcon("check-circle")}${count} de ${D.ips.length} fichas con revisión completa</div>
    </div>`;
  }

  /* ---------- Servicios más buscados (top por cobertura) ---------- */
  function renderPopulares() {
    const host = qs("#popular-grid");
    if (!host) return;
    const conteo = Object.fromEntries(D.servicios.map((s) => [s.id, 0]));
    D.ips
      .filter((i) => U.aprobado(i))
      .forEach((i) =>
        (i.servicios || []).forEach((s) => {
          conteo[s] = (conteo[s] || 0) + 1;
        }),
      );
    const top = Object.entries(conteo)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    host.innerHTML = top
      .map(([id, n]) => {
        const s = D.servicioById(id);
        if (!s) return "";
        return `<a class="popular-item" href="servicios.html?serv=${encodeURIComponent(id)}">
        ${svgIcon(s.icono, { size: 19 })}
        <span>${esc(s.nombre)}<small>${n ? n + " con revisión vigente" : "Consultar opciones"}</small></span>
      </a>`;
      })
      .join("");
  }

  /* ---------- Instituciones destacadas ---------- */
  function renderDestacadas() {
    const host = qs("#featured-grid");
    if (!host) return;
    const destacadas = D.ips
      .filter((i) => U.vigente(i) || i.estado === "referencia")
      .sort((a, b) => Number(!!b.destacado) - Number(!!a.destacado))
      .slice(0, 3);
    host.innerHTML = destacadas.map((i, n) => R.ipsCardHTML(i, { delay: n * 90 })).join("");
    if (!destacadas.length) host.textContent = "Sin fichas vigentes.";
    U.initReveal(host);
  }

  /* ---------- Contadores ---------- */
  function renderContadores() {
    const urg = D.ips.filter((i) => U.aprobado(i) && i.urgencias24).length;
    const rural = D.ips.filter((i) => i.zonaGrupo.startsWith("Rural") || i.zonaGrupo === "Itinerante").length;
    const map = {
      "#stat-ips": { n: D.ips.length, suf: "" },
      "#stat-servicios": { n: D.servicios.length, suf: "" },
      "#stat-urgencias": { n: urg, suf: "" },
      "#stat-rural": { n: rural, suf: "" },
    };
    for (const [sel, cfg] of Object.entries(map)) {
      const node = qs(sel);
      if (node) {
        node.dataset.count = cfg.n;
        node.dataset.suffix = cfg.suf;
        node.textContent = "0";
      }
    }
    U.initCounters(); // vincula ahora que los valores reales están en data-count
  }

  /* ---------- Avisos ---------- */
  function renderAvisos() {
    const host = qs("#news-list");
    if (!host) return;
    const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    host.innerHTML = D.avisos
      .filter((a) => a.fecha <= U.fecha() && a.vence >= U.fecha())
      .slice(0, 4)
      .map((a) => {
        const d = new Date(a.fecha + "T12:00:00");
        return `<a class="news-item reveal" href="${esc(a.fuente)}">
        <div class="news-item__date">
          <span class="news-item__day">${String(d.getDate()).padStart(2, "0")}</span>
          <span class="news-item__month">${MESES[d.getMonth()]}</span>
        </div>
        <div class="news-item__body">
          <div class="news-item__title">${esc(a.titulo)}</div>
          <div class="news-item__excerpt">${esc(a.extracto)}</div>
        </div>
        <span class="badge badge--info news-item__cat">${svgIcon(a.icono, { size: 13 })} ${esc(a.categoria)}</span>
      </a>`;
      })
      .join("");
    if (!host.children.length) host.textContent = "Sin avisos vigentes. Consulte las fuentes de cada ficha.";
    U.initReveal(host);
  }

  /* ---------- FAQ ---------- */
  function renderFaqs() {
    const host = qs("#faq-list");
    if (!host) return;
    host.innerHTML = D.faqs
      .map(
        (f, idx) => `
      <div class="acc-item">
        <button class="acc-trigger" aria-expanded="false" aria-controls="faq-p-${idx}" id="faq-t-${idx}">
          ${esc(f.q)}
          <span class="acc-trigger__chev" aria-hidden="true">${svgIcon("chevron-down", { size: 18 })}</span>
        </button>
        <div class="acc-panel" id="faq-p-${idx}" role="region" aria-labelledby="faq-t-${idx}">
          <div class="acc-panel__inner"><div class="acc-panel__content">${esc(f.a)}</div></div>
        </div>
      </div>`,
      )
      .join("");
  }

  /* ---------- Búsqueda del hero + chips rápidos ---------- */
  function initBusqueda() {
    const form = qs("#hero-search-form");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const q = qs("#hero-search-input").value.trim();
        const guia = D.tramites.find(
          (t) => U.normal(q).length > 2 && U.normal(t.titulo).includes(U.normal(q)),
        );
        if (guia) {
          location.href = "tramites.html?id=" + guia.id;
          return;
        }
        location.href = q ? "servicios.html#buscar=" + encodeURIComponent(q) : "servicios.html";
      });
    }
    qsa("[data-chip-serv]").forEach((chip) => {
      chip.addEventListener("click", () => {
        location.href = `servicios.html?serv=${encodeURIComponent(chip.dataset.chipServ)}`;
      });
    });
  }

  document.addEventListener("sb:ready", init);
})();

document.addEventListener("sb:ready", function () {
  var mini = document.getElementById("stat-total-mini");
  if (mini) mini.textContent = window.SBData.ips.length;
});
