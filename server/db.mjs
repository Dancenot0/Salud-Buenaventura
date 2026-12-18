import { DatabaseSync } from "node:sqlite";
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
export function abrir(archivo) {
  const db = new DatabaseSync(archivo);
  db.exec("PRAGMA journal_mode=WAL;PRAGMA foreign_keys=ON;PRAGMA busy_timeout=3000");
  const all = (s, ...a) => db.prepare(s).all(...a),
    get = (s, ...a) => db.prepare(s).get(...a),
    run = (s, ...a) => db.prepare(s).run(...a);
  function transaccion(fn) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = fn();
      db.exec("COMMIT");
      return result;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  function guardar(tipo, id, accion, autor, datos) {
    const v = run(
      "INSERT INTO historial(tipo,id,accion,autor,datos) VALUES(?,?,?,?,?)",
      tipo,
      id,
      accion,
      autor,
      JSON.stringify(datos),
    ).lastInsertRowid;
    run(
      "INSERT INTO registros(tipo,id,cabeza) VALUES(?,?,?) ON CONFLICT(tipo,id) DO UPDATE SET cabeza=excluded.cabeza",
      tipo,
      id,
      v,
    );
    if (accion !== "borrador")
      run("UPDATE registros SET vigente=? WHERE tipo=? AND id=?", accion === "archivo" ? null : v, tipo, id);
    return v;
  }
  if (!get("PRAGMA user_version").user_version)
    transaccion(() => {
      db.exec(read("001.sql"));
      for (const tipo of tipos) for (const i of seed[tipo]) guardar(tipo, i.id, "base", "documentación", i);
    });
  function catalogo() {
    const cat = { version: get("SELECT max(version) v FROM historial WHERE accion!=?", "borrador").v };
    for (const tipo of tipos)
      cat[tipo] = all("SELECT datos FROM publicados WHERE tipo=? ORDER BY version", tipo).map((r) =>
        JSON.parse(r.datos),
      );
    return cat;
  }
  function cambiar({ tipo, id, accion, datos, version, origen }, user) {
    return transaccion(() => {
      exigir(tipos.includes(tipo) && typeof id === "string", "Tipo inválido");
      const reg = get(
        "SELECT r.*,h.accion,h.autor,h.datos FROM registros r JOIN historial h ON r.cabeza=h.version WHERE r.tipo=? AND r.id=?",
        tipo,
        id,
      );
      exigir((reg?.cabeza || 0) === version, "Hay cambios más recientes. Recargue el panel.", 409);
      const cat = catalogo();
      const edit = ["borrador", "restaurar"].includes(accion);
      exigir(
        user.rol === "admin" || user.rol === (edit ? "editor" : "revisor"),
        "No tiene permiso para esta acción",
        403,
      );
      if (edit) {
        if (accion === "restaurar") {
          const row = get(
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
        return guardar(tipo, id, "borrador", user.nombre, clean);
      }
      exigir(reg, "Registro inexistente");
      if (accion === "archivo") {
        exigir(
          !(tipo === "servicios" && cat.ips.some((i) => i.servicios.includes(id))),
          "El servicio está asignado a una sede",
        );
        exigir(!(tipo === "ips" && cat.jornadas.some((i) => i.sede === id)), "Archive primero sus jornadas");
        return guardar(tipo, id, accion, user.nombre, JSON.parse(reg.datos));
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
      return guardar(tipo, id, accion, user.nombre, d);
    });
  }
  return { db, get, all, run, catalogo, cambiar };
}
