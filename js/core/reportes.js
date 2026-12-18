document.addEventListener("sb:ready", () => {
  if (SBData.estatico || SBData.compartida) return;
  const D = SBData,
    U = SBUtils,
    host = U.qs("#acciones");
  const id = U.getParam("id");
  if (!host || D.demo) return;
  const form = U.el("form", { class: "card editor stack", style: "margin-top:1.25rem" });
  form.innerHTML = `<h2 class="h3">Reportar dato incorrecto</h2><p>Solo se enviarán el identificador de esta ficha y el campo elegido al equipo editorial. Para emergencias llame al 123.</p>
 <label>Campo a revisar<select name="campo">${["horario", "servicio", "contacto", "ubicación", "fuente", "jornada"].map((c) => `<option>${c}</option>`).join("")}</select></label>
 <button class="btn btn--glass">Enviar reporte</button><p role="status"></p>`;
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const status = form.querySelector("[role=status]"),
      b = form.querySelector("button");
    if (!D.servidor || D.offline) {
      status.textContent = "Necesita conexión al servidor para enviar el reporte.";
      return;
    }
    b.disabled = true;
    try {
      const res = await fetch("/api/reportes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sede: id, campo: form.elements.campo.value }),
      });
      const j = await res.json();
      if (!res.ok) throw Error(j.error);
      status.textContent = "Reporte registrado · Guarde el código " + j.codigo;
    } catch {
      b.disabled = false;
      status.textContent = "No se pudo confirmar la recepción. Inténtelo más tarde.";
    }
  };
  host.append(form);
});
