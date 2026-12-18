/* ============================================================
   SALUD BUENAVENTURA · EL PROYECTO (proyecto.html)
   Página mayormente estática; aquí solo los contadores de la
   banda de metas (se inicializan tras la hidratación del chrome).
   ============================================================ */
(function () {
  "use strict";
  document.addEventListener("sb:ready", function () {
    window.SBUtils.initCounters();
  });
})();

document.addEventListener("sb:ready", () => {
  const { qs, el } = SBUtils;
  const pasos = [
    [
      "El costo de un viaje en vano",
      "¿Cómo puede una persona de Buenaventura saber dónde acudir y qué documentos llevar antes de desplazarse? La propuesta reúne la información dispersa y remite a canales institucionales.",
      "index.html",
      "Ver inicio",
    ],
    [
      "Una búsqueda cotidiana",
      "Escriba odontologia sin tilde en la muestra de 18 ejemplos. Los cinco resultados permiten comparar dos fichas sin activar contactos ficticios.",
      "servicios.html?demo=1",
      "Probar la búsqueda",
    ],
    [
      "Qué sabemos de una sede",
      "Una referencia parcial acredita solo los campos indicados. Antes de salir permite guardar la información y reconocer qué falta confirmar.",
      "detalle.html?id=hospital-luis-ablanque",
      "Preparar una visita",
    ],
    [
      "Orientación para trámites",
      "Las nueve guías reúnen pasos y enlaces institucionales. El ciudadano completa su solicitud en el canal oficial.",
      "tramites.html?id=consulta-adres",
      "Consultar una guía",
    ],
    [
      "Comunidades ribereñas",
      "La agenda distingue jornadas confirmadas, pendientes y canceladas. Al recuperar conexión actualiza la copia local. Una agenda vacía indica falta de registros.",
      "agenda.html",
      "Explorar la agenda",
    ],
    [
      "Quién puede publicar",
      "El editor adjunta evidencias. Otra cuenta revisa el borrador antes de publicarlo. SQLite conserva las versiones anteriores y el estado de cada reporte.",
      "admin.html",
      "Abrir el panel",
    ],
    [
      "Pruebas y próximos pasos",
      "Comprobamos búsqueda, navegación, persistencia y cancelación al reconectar. Falta medir con participantes urbanos y rurales el tiempo, la comprensión y el éxito sin ayuda. El impacto sobre desplazamientos sigue sin medirse.",
      "servicios.html",
      "Examinar la cobertura",
    ],
  ];
  let paso = 0;
  function mostrar() {
    const [title, text, href, link] = pasos[paso];
    qs("#tour").replaceChildren(
      el("p", { class: "small" }, paso + 1 + " / " + pasos.length),
      el("h3", { class: "h2" }, title),
      el("p", { class: "lead" }, text),
      el("a", { class: "link", href, target: "_blank", rel: "noopener" }, link + " ↗"),
    );
    qs("#prev").disabled = paso === 0;
    qs("#next").textContent = paso === pasos.length - 1 ? "Volver al inicio" : "Siguiente";
  }
  qs("#prev").onclick = () => {
    paso--;
    mostrar();
  };
  qs("#next").onclick = () => {
    paso = (paso + 1) % pasos.length;
    mostrar();
  };
  qs("#full").onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await qs("#sustentacion").requestFullscreen();
  };
  mostrar();
});
