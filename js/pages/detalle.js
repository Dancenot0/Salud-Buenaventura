document.addEventListener("sb:ready", () => {
  const D = SBData,
    U = SBUtils,
    { qs, escapeHTML: e } = U,
    i = D.ips.find((i) => i.id === U.getParam("id")),
    root = qs("#detalle-root");
  if (!i) {
    document.title = "Ficha no encontrada · Salud Buenaventura";
    root.innerHTML =
      '<section class="empty"><h1>Institución no encontrada</h1><a class="link" href="servicios.html">Volver al directorio</a></section>';
    return;
  }
  document.title = i.nombre + " · Salud Buenaventura";
  const related = D.ips
    .filter((x) => x.id !== i.id && (x.tipo === i.tipo || x.zonaGrupo === i.zonaGrupo))
    .slice(0, 2);
  const channels = U.vigente(i)
    ? [
        i.telefono && [U.telLink(i.telefono), i.telefono],
        i.email && ["mailto:" + i.email, i.email],
        i.whatsapp && [U.waLink(i.whatsapp), "WhatsApp"],
        i.web && [i.web, "Sitio oficial"],
        i.coords && [U.mapsLink(i.coords.join(",")), "Abrir en Google Maps"],
      ]
        .filter(Boolean)
        .map(([href, t]) => `<a class="btn btn--glass" href="${e(href)}" rel="noreferrer">${e(t)}</a>`)
        .join("")
    : "";
  root.innerHTML = `<div class="container section section--tight">
  ${D.compartida ? "<strong>Salud Buenaventura</strong>" : `<a class="link" href="servicios.html${i.demo ? "?demo=1" : ""}">← Directorio</a>`}
  <section class="card stack"><div class="row"><div>${SBRender.badgesHTML(i)}</div>${SBRender.shareButton(i)}</div>
  <h1 class="detail-hero__title">${e(i.nombre)}</h1><p>${e(i.descripcion)}</p>
  <p>${e(i.zona)} ·  ${e(i.direccion)} ${i.localidad ? e(i.localidad) : ""}</p>
  ${i.demo ? "" : `<p class="small"><a class="link" href="${e(i.fuente)}" rel="noreferrer">Consultar fuente</a> · ${e(i.campos)}<br>Revisión ${e(i.actualizado)} · Vigencia hasta ${e(i.vence)}</p>`}
  <div class="detail-hero__contacts">${channels}${U.aprobado(i) ? '<button class="btn btn--primary" id="copy">Copiar dirección</button>' : ""}</div></section>
  <div class="detail-grid" style="margin-top:1.25rem">
  <section class="card stack"><h2 class="h3">Servicios</h2>
   ${
     i.servicios
       .filter((id) => id !== "urgencias-24" || !i.demo)
       .map((id) => D.servicioById(id))
       .filter(Boolean)
       .map((s) => `<div class="serv-item"><span><b>${e(s.nombre)}</b><br>${e(s.desc)}</span></div>`)
       .join("") || "Oferta pendiente de comprobación."
   }
   <h2 class="h3">Requisitos generales</h2>${i.requisitos.map((r) => `<p>${e(r)}</p>`).join("") || "Confirme los documentos con la entidad."}
  </section>
  <section class="card stack"><h2 class="h3">Horarios en Colombia</h2>${U.badgeEstado(i)}
   ${i.horarios.map((h) => `<p data-days="${h.dias.join(",")}">${e(U.labelDias(h.dias))} · ${e(h.abre)} – ${e(h.cierra)}</p>`).join("")}
   ${i.urgencias24 && U.aprobado(i) ? "<p>Urgencias permanentes. Los demás servicios tienen horarios propios.</p>" : ""}
   <p class="small">Consulte disponibilidad y posibles cierres antes de viajar.</p></section></div>
  <div id="acciones"></div>
  ${related.length ? `<h2 class="h3" style="margin-block:2rem">Otras fichas</h2><div class="ips-grid">${related.map((x) => SBRender.ipsCardHTML(x)).join("")}</div>` : ""}
 </div>`;
  qs("#copy")?.addEventListener("click", () => U.copyText(i.direccion));
  U.initReveal(root);
});
