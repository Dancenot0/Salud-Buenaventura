document.addEventListener("sb:ready", () => {
  const U = SBUtils,
    D = SBData,
    { qs, escapeHTML: e } = U;
  qs("#app").innerHTML =
    `<p class="lead">Busque jornadas por río o comunidad. Revise la parada y la fecha antes de organizar su desplazamiento.</p>
 <div class="card fields"><label>Río o comunidad<input class="field" type="search" id="comunidad" placeholder="Ej. Raposo o Juanchaco"></label>
 <label>Desde<input type="date" id="desde" value="${U.fecha()}"></label>
 <label>Estado<select id="situacion"><option value="">Todos</option><option>confirmada</option><option>cancelada</option><option>pendiente</option></select></label></div>
 <p id="total" role="status"></p><div id="visitas" class="split"></div>
 <div class="card stack"><h2 class="h3">¿No encuentra su comunidad?</h2><p>La cobertura es parcial. Confirme la programación con la autoridad local. Las rutas fluviales dependen de los puntos de embarque y las condiciones del recorrido.</p>
 <div class="actions"><a class="btn btn--primary" href="servicios.html?zona=rural">Ver directorio rural</a><a class="link" href="https://www.buenaventura.gov.co/articulos/contactenos">Contactar al Distrito</a></div></div>`;
  const render = () => {
    const q = U.normal(qs("#comunidad").value),
      desde = qs("#desde").value,
      s = qs("#situacion").value;
    const list = D.jornadas
      .filter(
        (j) =>
          U.vigente(j) &&
          j.fecha >= desde &&
          (!s || s === j.situacion) &&
          U.normal(j.rio + " " + j.comunidad).includes(q),
      )
      .sort((a, b) => a.fecha.localeCompare(b.fecha));
    qs("#total").textContent = list.length
      ? list.length + " jornadas en el registro"
      : "No hay jornadas registradas con estos filtros.";
    qs("#visitas").innerHTML = list
      .map(
        (j) => `<article class="card stack">
   <span class="badge badge--${j.situacion === "cancelada" ? "danger" : D.offline ? "warn" : "info"}">${D.offline ? "Último registro · " : ""}${e(j.situacion)}</span>
   <h2 class="h3">${e(j.comunidad)} · ${e(j.rio)}</h2><b>${e(j.fecha)}</b>
   <p>${e(j.descripcion)}</p><p>${D.offline ? "Sin conexión. Confirme posibles cambios al volver a conectarse." : j.situacion !== "confirmada" ? "No planifique el viaje con esta fecha." : "Confirme antes de salir."}</p>
   <p><a class="link" href="${e(j.fuente)}">Fuente</a> · Revisada ${e(j.actualizado)}</p>
   <a class="link" href="detalle.html?id=${e(j.sede)}">Ver unidad y reportar cambios</a></article>`,
      )
      .join("");
  };
  qs("#app").oninput = render;
  render();
});
