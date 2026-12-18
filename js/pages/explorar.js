(function () {
  const U = SBUtils,
    D = SBData,
    { qs, escapeHTML: e } = U;
  let map,
    markers,
    last,
    selected = [];
  function compare() {
    const box = qs("#comparativa");
    box.hidden = !selected.length;
    const sel = qs("#f-serv").value;
    box.innerHTML = `<div class="row"><h2 class="h3">Comparar sedes · ${selected.length}/2</h2><button class="btn btn--glass" id="clear">Borrar selección</button></div>
  <div class="split">${selected
    .map((i) => {
      const o = i.ofertas?.[sel];
      return `<div class="stack"><h3>${e(i.nombre)}</h3>
    <p>${SBRender.badgesHTML(i)}</p><p>${e(i.zona)} · ${e(i.direccion)}</p>
    <p><b>Oferta</b> · ${e(
      sel
        ? i.servicios.includes(sel)
          ? D.servicioById(sel)?.nombre
          : "No registrada"
        : i.servicios
            .filter((id) => id !== "urgencias-24" || !i.demo)
            .map((id) => D.servicioById(id)?.nombre)
            .join(", ") || "Por confirmar",
    )}</p>
    <p><b>Horario</b> · ${e((o?.horarios || i.horarios).map((h) => U.labelDias(h.dias) + " " + h.abre + "–" + h.cierra).join(" / ") || "Consultar")}</p>
    <p><b>Requisitos</b> · ${e(o?.requisitos || i.requisitos.join(", ") || "Consultar")}</p>
    <p><b>Canal</b> · ${e(U.vigente(i) ? o?.canal || i.telefono || i.email || "Consultar" : "Revisión vencida")}</p><a class="link" href="${U.ficha(i, sel)}">Abrir ficha</a></div>`;
    })
    .join("")}</div>`;
    qs("#clear").onclick = () => {
      selected = [];
      update();
    };
  }
  function update() {
    U.qsa("[data-compare]").forEach((b) => {
      b.checked = selected.some((i) => i.id === b.dataset.compare);
      b.disabled = selected.length === 2 && !b.checked;
    });
    compare();
  }
  function draw() {
    const points = last.filter((i) => U.aprobado(i) && i.coords);
    markers.clearLayers();
    for (const i of points) {
      const link = U.el("a", { href: U.ficha(i) }, i.nombre);
      L.circleMarker(i.coords, { radius: 10, color: "#105B72", fillOpacity: 0.9 })
        .bindPopup(link)
        .addTo(markers);
    }
    qs("#map-status").textContent = points.length
      ? points.length + " ubicaciones revisadas en los resultados."
      : "Vista general del Distrito. Sin coordenadas verificadas para estos resultados.";
    if (points.length) map.fitBounds(markers.getBounds(), { maxZoom: 15, padding: [25, 25] });
    else map.setView([3.88, -77.03], 12);
  }
  async function openMap() {
    if (map) return;
    const btn = qs("#open-map");
    if (SBData.estatico) {
      qs("#map-status").textContent = "El mapa solo está disponible en la versión con servidor.";
      return;
    }
    btn.disabled = true;
    try {
      if (!window.L)
        await new Promise((ok, fail) => {
          document.head.append(U.el("link", { rel: "stylesheet", href: "/vendor/leaflet.css" }));
          const script = U.el("script", { src: "/vendor/leaflet.js" });
          script.onload = ok;
          script.onerror = fail;
          document.head.append(script);
        });
      qs("#map").hidden = false;
      map = L.map("map", { scrollWheelZoom: false });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      })
        .on(
          "tileerror",
          () => (qs("#map-status").textContent = "No se pudo cargar el mapa. Consulte las fichas."),
        )
        .addTo(map);
      markers = L.featureGroup().addTo(map);
      draw();
      btn.hidden = true;
    } catch {
      btn.disabled = false;
      qs("#map-status").textContent = "El mapa necesita conexión al servidor.";
    }
  }
  document.addEventListener("sb:results", (ev) => {
    last = ev.detail.out;
    if (!qs("#comparativa")) {
      qs("#resultados").insertAdjacentHTML(
        "beforebegin",
        `<section class="stack" style="margin-bottom:1.5rem">
   <p class="small">Marque dos fichas para comparar servicios y requisitos.</p>
   ${D.demo ? "" : '<details><summary>Mapa del Distrito</summary><p class="small">Al abrir el mapa se descargan imágenes de OpenStreetMap. Solo se ubican sedes con coordenadas revisadas.</p><button class="btn btn--glass" id="open-map">Cargar mapa</button><p id="map-status" role="status"></p><div id="map" hidden style="height:360px;isolation:isolate"></div></details>'}
   <div class="card stack" id="comparativa" hidden></div></section>`,
      );
      if (qs("#open-map")) qs("#open-map").onclick = openMap;
    }
    for (const card of U.qsa("#resultados .ips-card")) {
      const id = card.dataset.id;
      const b = U.el("input", { type: "checkbox", "data-compare": id });
      card.append(U.el("label", { class: "check" }, b, " Comparar"));
      b.onchange = () => {
        if (b.checked) selected.push(D.ips.find((i) => i.id === id));
        else selected = selected.filter((i) => i.id !== id);
        update();
      };
    }
    update();
    if (map) draw();
  });
})();
