document.addEventListener("sb:ready", () => {
  const U = SBUtils,
    D = SBData,
    { qs, escapeHTML: e } = U,
    i = D.ips.find((x) => x.id === U.getParam("id"));
  if (!i || i.demo) return;
  const host = U.el("section", { class: "card stack", id: "preparar", style: "margin-top:1.5rem" });
  qs("#acciones").prepend(host);
  host.innerHTML = `<h2 class="h2">Antes de salir</h2>
 <label class="no-print">Servicio<select class="field" id="plan"><option value="">Información general</option>
 ${i.servicios.map((id) => `<option value="${id}">${e(D.servicioById(id)?.nombre)}</option>`).join("")}</select></label>
 <div id="plan-info" class="stack" aria-live="polite"></div>
 <div class="actions no-print"><button class="btn btn--primary" id="imprimir">Imprimir o guardar PDF</button>
 <button class="btn btn--glass" id="descargar">Descargar texto</button>
 ${D.servidor && !D.offline ? '<button id="qr" class="btn btn--glass">Código QR</button>' : ""}
 </div><div id="qr-box"></div>`;
  const select = qs("#plan"),
    info = qs("#plan-info");
  select.value = i.servicios.includes(U.getParam("serv")) ? U.getParam("serv") : "";
  const render = () => {
    const id = select.value,
      o = i.ofertas?.[id],
      times = o?.horarios || i.horarios;
    const rows = [
      ["Sede", i.nombre],
      ["Servicio", D.servicioById(id)?.nombre || "Consulta general de la ficha"],
      ["Ubicación", i.direccion],
      ["Dirigido a", o?.poblacion],
      [
        "Horario",
        id === "urgencias-24"
          ? "Urgencias permanentes"
          : times.map((h) => U.labelDias(h.dias) + " " + h.abre + "–" + h.cierra).join(" / ") ||
            "Por confirmar",
      ],
      ["Cierres programados", i.cierres?.join(", ")],
      ["Documentos", o?.requisitos || i.requisitos.join(" · ") || "Confirme qué debe llevar"],
      [
        "Canal",
        U.vigente(i)
          ? o?.canal || i.telefono || i.email || "Consulte la fuente institucional"
          : "Revise la fuente vigente",
      ],
      ["Última revisión", i.actualizado + " · Revisar de nuevo el " + i.vence],
    ];
    info.innerHTML =
      `<p class="notice">${D.offline ? "Copia sin conexión. " : ""}${U.aprobado(i) ? "Confirme disponibilidad antes de salir." : "Información parcial o vencida. No planifique un viaje sin confirmación."}</p>` +
      rows
        .filter((r) => r[1])
        .map(([k, t]) => `<p><b>${k}</b> · ${e(t)}</p>`)
        .join("") +
      `<a class="link" href="${e(o?.fuente || i.fuente)}">Ver evidencia</a>`;
    U.setParams({ serv: id });
    qs("#qr-box").replaceChildren();
  };
  render();
  select.onchange = render;
  qs("#imprimir").onclick = () => print();
  qs("#descargar").onclick = () => {
    const txt = info.innerText + "\n" + info.querySelector("a").href + "\n" + location.href;
    const url = URL.createObjectURL(new Blob([txt], { type: "text/plain;charset=utf-8" }));
    U.el("a", { href: url, download: i.id + ".txt" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };
  const qr = qs("#qr");
  if (qr)
    qr.onclick = () => {
      const box = qs("#qr-box"),
        img = U.el("img", {
          src: "/api/qr/" + i.id + "?serv=" + encodeURIComponent(select.value),
          alt: "QR de la ficha de " + i.nombre,
          width: 240,
          height: 240,
        });
      box.replaceChildren(
        img,
        U.el(
          "p",
          { class: "tiny" },
          D.publicUrl ? "Escanee para abrir la ficha sin iniciar sesión." : "En el piloto local, el enlace solo abre en el equipo servidor. Para otros dispositivos configure una URL pública.",
        ),
      );
      img.onerror = () => (box.textContent = "Código no disponible sin servidor.");
    };
});
