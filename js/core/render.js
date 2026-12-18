(function () {
  const U = SBUtils,
    { escapeHTML: e } = U,
    { svgIcon: icon } = SBIcons;
  function badgesHTML(i) {
    const [kind, status] = i.demo
      ? ["warn", "Ejemplo académico"]
      : U.aprobado(i)
        ? ["ok", "Verificado"]
        : U.vigente(i)
          ? ["info", "Fuente parcial"]
          : ["warn", "Revisión vencida"];
    return `<span class="badge badge--${kind}">${status}</span> <span class="small muted">${e(i.tipo)}</span>`;
  }
  function ipsCardHTML(i, { serv, destacados } = {}) {
    const url = U.ficha(i, serv);
    const prioridad = (id) => (id === serv ? 2 : destacados?.has(id) ? 1 : 0);
    return `<article class="card ips-card reveal" data-id="${e(i.id)}">
   <div>${badgesHTML(i)}</div>
   <div class="ips-card__head"><span class="tile">${icon(i.zonaGrupo === "Itinerante" ? "anchor" : "building")}</span>
    <div><h3 class="ips-card__title"><a href="${url}">${e(i.nombre)}</a></h3>${i.demo ? "" : `<p class="ips-card__tipo">${e(i.entidad)}</p>`}</div></div>
   <div class="meta-row">${icon("map-pin")}${e(i.zona)}</div>
   <div class="ips-card__tags">${i.servicios
     .filter((id) => id !== "urgencias-24" || !i.demo)
     .sort((a, b) => prioridad(b) - prioridad(a))
     .slice(0, 4)
     .map((id) => `<span class="tag">${e(SBData.servicioById(id)?.nombre || id)}</span>`)
     .join("")}</div>
   <div class="ips-card__foot">${U.badgeEstado(i)}${shareButton(i, serv)}<a class="btn btn--glass btn--sm" href="${url}" aria-label="Ver detalle de ${e(i.nombre)}">Ver detalle ${icon("chevron-right")}</a></div></article>`;
  }
  function fichaTexto(i, selected) {
    const lines = (...items) => items.filter(Boolean).join("\n");
    const hours = (times) =>
      times.map((h) => U.labelDias(h.dias) + " " + h.abre + "–" + h.cierra).join("\n") ||
      "Horario por confirmar";
    const vigente = U.vigente(i);
    const services = i.servicios
      .filter((id) => !i.demo || id !== "urgencias-24")
      .map((id) => {
        const s = SBData.servicioById(id);
        const o = i.ofertas?.[id];
        return lines(
          "*" + (s?.nombre || id) + "*" + (id === selected ? " (servicio elegido)" : ""),
          s?.desc,
          o && "Dirigido a " + o.poblacion,
          o && (id === "urgencias-24" ? "Urgencias permanentes" : hours(o.horarios || i.horarios)),
          o && "Requisitos · " + o.requisitos,
          vigente && o && "Canal · " + o.canal,
          o && o.fuente !== i.fuente && "Fuente · " + o.fuente,
        );
      });
    return [
      lines(
        "*" + i.nombre + "*",
        i.tipo,
        i.entidad,
        i.descripcion,
        SBData.offline && "Copia sin conexión",
        i.demo
          ? "Simulación académica sin validez asistencial."
          : U.aprobado(i)
            ? "Ficha verificada. Confirme disponibilidad antes de salir."
            : "Información parcial o vencida. Confirme con la entidad antes de viajar.",
      ),
      lines(
        "*Ubicación*",
        i.zona,
        i.direccion,
        i.localidad,
        vigente && i.coords && U.mapsLink(i.coords.join(",")),
      ),
      vigente &&
        lines(
          i.telefono && "Teléfono · " + i.telefono,
          i.whatsapp && "WhatsApp · " + i.whatsapp,
          i.email && "Correo · " + i.email,
          i.web && "Sitio oficial · " + i.web,
        ),
      lines(
        "*Horarios en Colombia*",
        hours(i.horarios),
        i.cierres?.length && "Cierres previstos · " + i.cierres.join(", "),
      ),
      lines("*Requisitos generales*", i.requisitos.join("\n") || "Confirme los documentos con la entidad."),
      "*Servicios*",
      ...services,
      !i.demo &&
        lines(
          "*Fuente y vigencia*",
          i.fuente,
          i.campos,
          "Revisión " + i.actualizado + " · Vigencia hasta " + i.vence,
        ),
      "*Ficha en Salud Buenaventura*",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  function shareButton(i, serv = "") {
    return `<button type="button" class="btn btn--glass btn--sm no-print" data-share="${e(i.id)}" data-serv="${e(serv)}" aria-haspopup="dialog" aria-label="Compartir ficha de ${e(i.nombre)}">Compartir</button>`;
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-share]");
    if (!button) return;
    const D = SBData;
    const i = D.ips.find((x) => x.id === button.dataset.share);
    if (!i) return;
    const serv = button.closest(".ips-card") ? button.dataset.serv : U.qs("#plan")?.value;
    const selected = i.servicios.includes(serv) ? serv : "";
    const link = new URL(U.ficha(i, selected), D.publicUrl || location.href);
    link.searchParams.set("compartida", "1");
    const url = link.href;
    const message = fichaTexto(i, selected);
    const full = message + "\n" + url;
    const local =
      !/^https?:$/.test(link.protocol) || ["localhost", "127.0.0.1", "[::1]"].includes(link.hostname);
    const dialog = U.el("dialog", { class: "assistant stack", "aria-labelledby": "share-title" });
    const enc = encodeURIComponent;
    dialog.innerHTML = `<form method="dialog" class="row"><h2 class="h3" id="share-title">Compartir ficha</h2><button class="link">Cerrar</button></form>
      <p><strong>${e(i.nombre)}</strong></p>
      <p class="small">WhatsApp incluye la ficha completa en el chat. El enlace al final es opcional.</p>
      ${local ? '<p class="notice">Este enlace solo funciona en este equipo. Puedes enviar la ficha en texto por WhatsApp.</p>' : ""}
      <div class="actions">
        <a class="btn btn--primary" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${enc(full)}">WhatsApp</a>
        <a class="btn btn--glass" target="_blank" rel="noopener noreferrer" href="https://t.me/share/url?url=${enc(url)}&amp;text=${enc(i.nombre)}">Telegram</a>
        <a class="btn btn--glass" target="_blank" rel="noopener noreferrer" href="https://www.facebook.com/sharer/sharer.php?u=${enc(url)}">Facebook</a>
        ${navigator.share ? '<button class="btn btn--glass" data-more>Más opciones</button>' : ""}
      </div>
      <button class="btn btn--glass" data-full>Copiar ficha y enlace</button>
      <textarea class="field" hidden readonly rows="6" aria-label="Ficha completa"></textarea>
      <input class="field" aria-label="Enlace de la ficha" readonly value="${e(url)}">
      <button class="btn btn--glass" data-copy>Copiar enlace</button>
      <p role="status" class="small"></p>`;
    const status = dialog.querySelector("[role=status]");
    dialog.querySelector("[data-full]").onclick = async () => {
      try {
        await navigator.clipboard.writeText(full);
        status.textContent = "Ficha y enlace copiados para pegar en el chat";
      } catch {
        const area = dialog.querySelector("textarea");
        area.hidden = false;
        area.value = full;
        area.select();
        status.textContent = "Copia el texto seleccionado con el menú de tu dispositivo.";
      }
    };
    dialog.querySelector("[data-copy]").onclick = async () => {
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = "Enlace copiado";
      } catch {
        dialog.querySelector("input").select();
        status.textContent = "Copia el enlace seleccionado con el menú de tu dispositivo.";
      }
    };
    dialog.querySelector("[data-more]")?.addEventListener("click", async () => {
      try {
        await navigator.share({ title: i.nombre, text: message, url });
      } catch (err) {
        if (err.name !== "AbortError") status.textContent = "No se pudo compartir. Prueba con Copiar enlace.";
      }
    });
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  });
  window.SBRender = { badgesHTML, ipsCardHTML, shareButton };
})();
