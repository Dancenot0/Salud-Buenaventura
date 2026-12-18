import { conectar } from "./conexion.mjs";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { exigir, tipos, validar, hoy } from "./validar.mjs";
const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const sandbox = { window: {} };
vm.runInNewContext(read("../js/data/datos.js"), sandbox);
const seed = sandbox.window.SBData;
const permitidos = {
  ips: "nombre entidad tipo zona zonaGrupo localidad sigla direccion descripcion horarios telefono whatsapp email web servicios ofertas cierres coords requisitos urgencias24 destacado",
  servicios: "nombre grupo desc",
  avisos: "titulo fecha extracto categoria",
  jornadas: "sede comunidad rio fecha situacion descripcion",
};
export async function abrir(archivo, databaseUrl) {
  const db = conectar(archivo, databaseUrl);
  async function guardar({ get, run }, tipo, id, accion, autor, datos) {
    const { version: v } = await get(
      "INSERT INTO historial(tipo,id,accion,autor,datos) VALUES(?,?,?,?,?) RETURNING version",
      tipo,
      id,
      accion,
      autor,
      JSON.stringify(datos),
    );
    await run(
      "INSERT INTO registros(tipo,id,cabeza) VALUES(?,?,?) ON CONFLICT(tipo,id) DO UPDATE SET cabeza=excluded.cabeza",
      tipo,
      id,
      v,
    );
    if (accion !== "borrador")
      await run(
        "UPDATE registros SET vigente=? WHERE tipo=? AND id=?",
        accion === "archivo" ? null : v,
        tipo,
        id,
      );
    return v;
  }
  try {
    await db.transaction(async (tx) => {
      await db.init(tx);
      if (await tx.get("SELECT 1 FROM historial LIMIT 1")) return;
      if (db.seed)
        return db.seed(
          tx,
          tipos.flatMap((tipo) => seed[tipo].map((datos) => ({ tipo, datos }))),
        );
      for (const tipo of tipos)
        for (const i of seed[tipo]) await guardar(tx, tipo, i.id, "base", "documentación", i);
    });
  } catch (error) {
    await db.close();
    throw error;
  }
  async function catalogo(conn = db) {
    const cat = Object.fromEntries(tipos.map((tipo) => [tipo, []]));
    const rows = await conn.all(
      "SELECT p.tipo,p.datos,v.version FROM (SELECT max(version) version FROM historial WHERE accion!='borrador') v LEFT JOIN publicados p ON 1=1 ORDER BY p.version",
    );
    cat.version = rows[0].version;
    for (const row of rows) if (row.tipo) cat[row.tipo].push(JSON.parse(row.datos));
    return cat;
  }
  function cambiar({ tipo, id, accion, datos, version, origen }, user) {
    return db.transaction(async (tx) => {
      exigir(tipos.includes(tipo) && typeof id === "string", "Tipo inválido");
      const reg = await tx.get(
        "SELECT r.*,h.accion,h.autor,h.datos FROM registros r JOIN historial h ON r.cabeza=h.version WHERE r.tipo=? AND r.id=?",
        tipo,
        id,
      );
      exigir((reg?.cabeza || 0) === version, "Hay cambios más recientes. Recargue el panel.", 409);
      const cat = await catalogo(tx);
      const edit = ["borrador", "restaurar"].includes(accion);
      exigir(
        user.rol === "admin" || user.rol === (edit ? "editor" : "revisor"),
        "No tiene permiso para esta acción",
        403,
      );
      if (edit) {
        if (accion === "restaurar") {
          const row = await tx.get(
            "SELECT datos FROM historial WHERE tipo=? AND id=? AND version=?",
            tipo,
            id,
            origen,
          );
          exigir(row, "Versión inexistente");
          datos = JSON.parse(row.datos);
        }
        validar(tipo, id, datos, cat, false);
        const keys = ("id actualizado vence fuente campos " + permitidos[tipo]).split(" ");
        const clean = Object.fromEntries(
          keys.filter((k) => Object.hasOwn(datos, k)).map((k) => [k, datos[k]]),
        );
        for (const [k, value] of Object.entries(clean)) {
          if (["destacado", "urgencias24"].includes(k))
            exigir(typeof value === "boolean", "Valor lógico esperado");
          else if (["servicios", "horarios", "requisitos", "cierres"].includes(k))
            exigir(Array.isArray(value), "Listado inválido");
          else if (k === "ofertas")
            exigir(value && typeof value === "object" && !Array.isArray(value), "Revise ofertas");
          else if (k === "coords") exigir(value === null || Array.isArray(value), "Ubicación inválida");
          else exigir(typeof value === "string", "Valor de texto esperado");
        }
        return guardar(tx, tipo, id, "borrador", user.nombre, clean);
      }
      exigir(reg, "Registro inexistente");
      if (accion === "archivo") {
        exigir(
          !(tipo === "servicios" && cat.ips.some((i) => i.servicios.includes(id))),
          "El servicio está asignado a una sede",
        );
        exigir(!(tipo === "ips" && cat.jornadas.some((i) => i.sede === id)), "Archive primero sus jornadas");
        return guardar(tx, tipo, id, accion, user.nombre, JSON.parse(reg.datos));
      }
      exigir(accion === "publicado" && reg.accion === "borrador", "Se necesita un borrador");
      exigir(reg.autor !== user.nombre, "Otra persona debe aprobar el borrador", 403);
      const d = JSON.parse(reg.datos);
      validar(tipo, id, d, cat, true);
      if (tipo === "ips") {
        const franja = ({ abre, cierra, dias }) => ({ abre, cierra, dias });
        d.horarios = d.horarios.map(franja);
        d.ofertas = Object.fromEntries(
          d.servicios.map((k) => {
            const { canal, requisitos, poblacion, fuente, horarios } = d.ofertas[k];
            return [k, { canal, requisitos, poblacion, fuente, horarios: horarios.map(franja) }];
          }),
        );
      }
      d.estado = "publicado";
      d.verificado = true;
      if (tipo === "servicios") d.icono = "hospital";
      if (tipo === "avisos") d.icono = "info";
      return guardar(tx, tipo, id, accion, user.nombre, d);
    });
  }
  return { ...db, catalogo, cambiar };
}
