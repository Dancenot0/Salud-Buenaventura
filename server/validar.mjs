export const hoy = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Bogota" }).format(new Date());
export const tipos = ["ips", "servicios", "avisos", "jornadas"];
export function exigir(ok, msg, status = 400) {
  if (!ok) throw Object.assign(new Error(msg), { status, publico: true });
}
export const fecha = (d) =>
  typeof d === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().startsWith(d);
export const codigo = (id) => typeof id === "string" && /^[a-z0-9][a-z0-9-]{1,70}$/.test(id);
const texto = (v, max = 500) => typeof v === "string" && v.trim() && v.length <= max;
const enlace = (s) => {
  try {
    const u = new URL(s);
    return (
      texto(s, 2048) && u.protocol === "https:" && !u.username && !u.password && !u.hostname.endsWith(".demo")
    );
  } catch {
    return false;
  }
};
export function franjas(list) {
  exigir(Array.isArray(list), "Horario incompleto");
  const hasta = Array(7).fill("");
  for (const h of list) {
    exigir(
      h &&
        [h.abre, h.cierra].every((t) => typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t)) &&
        h.abre < h.cierra,
      "Revise horas de apertura y cierre",
    );
    exigir(Array.isArray(h.dias) && h.dias.length, "Indique días");
    for (const d of h.dias) {
      exigir(
        Number.isInteger(d) && d >= 0 && d <= 6 && h.abre >= hasta[d],
        "Día inválido, franjas desordenadas o superpuestas",
      );
      hasta[d] = h.cierra;
    }
  }
}
export function validar(tipo, id, d, cat, publicar) {
  exigir(tipos.includes(tipo) && codigo(id) && d?.id === id && !d.demo, "Identificador inválido");
  const requiere = (...args) => args.forEach((k) => exigir(texto(d[k]), "Revise el campo " + k));
  requiere(tipo === "avisos" ? "titulo" : tipo === "jornadas" ? "comunidad" : "nombre");
  exigir(!Object.hasOwn(d, "__proto__"), "Registro inválido");
  if (!publicar) return;
  requiere("campos");
  exigir(enlace(d.fuente), "Se requiere una fuente HTTPS");
  exigir(
    fecha(d.actualizado) && fecha(d.vence) && d.actualizado <= hoy() && d.vence >= hoy(),
    "Revise las fechas de comprobación y vigencia",
  );
  if (tipo === "ips") {
    requiere("tipo", "zona", "zonaGrupo", "entidad", "direccion", "descripcion");
    for (const k of ["telefono", "whatsapp"])
      exigir(
        !d[k] || (typeof d[k] === "string" && /^\+57\d{10}$/.test(d[k])),
        "Use +57 y diez dígitos para " + k,
      );
    exigir(
      !d.email || (/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(d.email) && !d.email.endsWith(".demo")),
      "Correo inválido",
    );
    exigir(!d.web || enlace(d.web), "Web inválida");
    exigir(
      !d.coords ||
        (Array.isArray(d.coords) &&
          d.coords.length === 2 &&
          d.coords.every(Number.isFinite) &&
          d.coords[0] > 3 &&
          d.coords[0] < 4.6 &&
          d.coords[1] > -78 &&
          d.coords[1] < -76),
      "Revise coordenadas en el Distrito",
    );
    exigir(Array.isArray(d.cierres) && d.cierres.every(fecha), "Cierre inválido");
    exigir(Array.isArray(d.requisitos) && d.requisitos.every((v) => texto(v)), "Requisitos inválidos");
    franjas(d.horarios);
    exigir(
      Array.isArray(d.servicios) &&
        d.servicios.length > 0 &&
        new Set(d.servicios).size === d.servicios.length,
      "Indique servicios sin repetir",
    );
    exigir(
      typeof d.urgencias24 === "boolean" && d.urgencias24 === d.servicios.includes("urgencias-24"),
      "Inconsistencia de urgencias",
    );
    exigir(d.ofertas && Object.keys(d.ofertas).every((k) => d.servicios.includes(k)), "Revise ofertas");
    for (const key of d.servicios) {
      exigir(
        cat.servicios.some((s) => s.id === key),
        "Servicio inexistente",
      );
      const o = d.ofertas?.[key];
      exigir(
        o && texto(o.poblacion) && texto(o.canal) && texto(o.requisitos) && enlace(o.fuente),
        "Complete población, requisitos, canal y fuente de cada servicio",
      );
      franjas(o.horarios);
      exigir(
        key === "urgencias-24" || o.horarios.length || d.zonaGrupo === "Itinerante",
        "Falta horario de la oferta",
      );
    }
  }
  if (tipo === "servicios") requiere("desc", "grupo");
  if (tipo === "avisos" || tipo === "jornadas")
    exigir(fecha(d.fecha) && d.fecha <= d.vence, "Fecha del evento inválida");
  if (tipo === "avisos") requiere("extracto", "categoria");
  if (tipo === "jornadas") {
    requiere("rio", "descripcion");
    exigir(
      cat.ips.some((x) => x.id === d.sede && x.zonaGrupo === "Itinerante"),
      "Elija una unidad itinerante",
    );
    exigir(["confirmada", "cancelada", "pendiente"].includes(d.situacion), "Estado inválido");
  }
}
