(function () {
  const D = window.SBData,
    U = window.SBUtils;
  function fecha(now = new Date()) {
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: "America/Bogota",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  }
  const vigente = (i, d = fecha()) => Boolean(i && !i.demo && i.fuente && i.actualizado <= d && i.vence >= d);
  const aprobado = (i, d) => vigente(i, d) && i.verificado === true && i.estado === "publicado";
  function normal(s) {
    return String(s ?? "")
      .toLowerCase()
      .normalize("NFC")
      .replace(/[áéíóúü]/g, (c) => "aeiouu"["áéíóúü".indexOf(c)])
      .replace(/[^a-zñ0-9]+/g, " ")
      .trim();
  }
  const alias = {
    dentista: "odontologia",
    dientes: "odontologia",
    muela: "odontologia",
    vacunas: "vacunacion",
    vacuna: "vacunacion",
    vacunarse: "vacunacion",
    psicologo: "psicologia",
    psicologa: "psicologia",
    citas: "cita",
    medico: "consulta",
    embarazo: "materna",
    pediatra: "pediatria",
  };
  const terminos = (q) =>
    normal(q)
      .split(" ")
      .filter(
        (w) =>
          !["de", "del", "la", "en", "para", "un", "una", "necesito", "quiero", "buscar", "mi"].includes(w),
      );
  function cerca(a, b) {
    if (a.includes("ñ") !== b.includes("ñ") || a.length < 5 || Math.abs(a.length - b.length) > 1)
      return false;
    let i = 0,
      j = 0,
      fallos = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        i++;
        j++;
        continue;
      }
      if (++fallos > 1) return false;
      if (a.length >= b.length) i++;
      if (a.length <= b.length) j++;
    }
    return fallos + a.length - i + b.length - j <= 1;
  }
  const indice = new WeakMap();
  function coincide(i, q) {
    if (!indice.has(i))
      indice.set(
        i,
        normal(
          [
            i.nombre,
            i.sigla,
            i.zona,
            i.zonaGrupo,
            i.direccion,
            i.entidad,
            i.tipo,
            i.descripcion,
            i.titulo,
            i.resumen,
            ...(i.servicios || []).map((id) => {
              const s = D.servicioById(id);
              return s ? s.nombre + " " + s.desc : "";
            }),
          ].join(" "),
        ),
      );
    const texto = indice.get(i);
    return terminos(q).every(
      (w) =>
        texto.includes(w) ||
        (alias[w] && texto.includes(alias[w])) ||
        texto.split(" ").some((v) => cerca(w, v)),
    );
  }
  function ficha(i, serv = "") {
    const p = new URLSearchParams({ id: i.id });
    if (i.demo) p.set("demo", "1");
    if (serv) p.set("serv", serv);
    return "detalle.html?" + p;
  }
  Object.assign(U, { fecha, vigente, aprobado, normal, coincide, ficha });
  D.demo =
    U.getParam("demo") === "1" &&
    ["servicios.html", "detalle.html"].some((f) => location.pathname.endsWith(f));
  if (D.demo) D.ips = D.muestra;
})();
