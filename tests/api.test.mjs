import { databaseUrl } from "./database.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { iniciar } from "../server/app.mjs";
import { hoy } from "../server/validar.mjs";
test("Flujo editorial, persistencia, aislamiento y reportes", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "sb-integration-"));
  let s = await iniciar({ dir, port: 0, databaseUrl });
  t.after(() => s.close());
  async function api(path, body, cookie = "", status = 200) {
    const r = await fetch(s.origin + "/api/" + path, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", origin: s.origin, cookie },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await r.json();
    assert.equal(r.status, status, JSON.stringify(j));
    return path === "login" ? r.headers.get("set-cookie").split(";")[0] : j;
  }
  const clave = crypto.randomUUID();
  const login = (nombre) => api("login", { nombre, clave });
  const activacion = readFileSync(join(dir, "activar.txt"), "utf8").trim().split("=")[1];
  await api("usuarios", { nombre: "admin", rol: "admin", clave, activacion }, "", 201);
  const admin = await login("admin");
  for (const rol of ["editor", "revisor"]) await api("usuarios", { nombre: rol, rol, clave }, admin, 201);
  const editor = await login("editor");
  let rev = await login("revisor");
  await api("panel", null, "", 401);
  const id = "sede-piloto",
    fuente = "https://example.org/ficha";
  const datos = {
    id,
    nombre: "Sede piloto",
    entidad: "Entidad",
    zona: "Zona",
    zonaGrupo: "Centro",
    tipo: "Centro",
    direccion: "Sede",
    descripcion: "Prueba",
    telefono: "+576020000000",
    campos: "Ficha",
    actualizado: hoy(),
    vence: "2099-12-31",
    fuente,
    urgencias24: false,
    servicios: ["vacunacion"],
    cierres: [],
    horarios: [],
    requisitos: [],
    ofertas: {
      vacunacion: {
        poblacion: "General",
        requisitos: "Consultar",
        canal: "Web",
        horarios: [{ dias: [1], abre: "08:00", cierra: "12:00" }],
        fuente,
      },
    },
  };
  let version = 0;
  const write = async (accion, usuario, status = 200, origen) => {
    const j = await api("registros", { tipo: "ips", id, version, accion, datos, origen }, usuario, status);
    if (j.version) version = j.version;
  };
  const sede = async () => (await api("catalogo")).ips.find((x) => x.id === id);
  await write("borrador", editor);
  const inicial = version;
  assert.equal(await sede(), undefined);
  await write("publicado", editor, 403);
  datos.telefono = "+576020000001";
  await write("borrador", editor);
  await write("publicado", rev);
  assert.equal((await sede()).telefono, datos.telefono);
  await write("borrador", editor);
  assert.equal((await sede()).telefono, datos.telefono);
  const { codigo } = await api("reportes", { sede: id, campo: "horario" }, "", 201);
  await api("revision", { codigo, estado: "resuelto" }, rev);
  await s.close();
  s = await iniciar({ dir, port: 0, databaseUrl });
  assert.equal((await sede()).telefono, datos.telefono);
  rev = await login("revisor");
  await write("archivo", rev);
  assert.equal(await sede(), undefined);
  await write("restaurar", await login("editor"), 200, inicial);
  await write("publicado", rev);
  assert.equal((await sede()).telefono, "+576020000000");
  assert.equal((await api("panel", null, rev)).reportes[0].estado, "resuelto");
});
