import { iniciar } from "../server/app.mjs";
import { chromium } from "playwright-core";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { hoy } from "../server/validar.mjs";
const dir = mkdtempSync(join(tmpdir(), "sb-piloto-"));
const s = await iniciar({ dir, port: 0 });
const b = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
const errors = [];
p.on("pageerror", (err) => errors.push(err.message));
p.setDefaultTimeout(5000);
const go = async (url) => {
  await p.goto(s.origin + "/" + url);
  await p.waitForSelector(".is-ready");
};
const pass = crypto.randomUUID();
const button = (t) => p.getByRole("button", { name: t, exact: true }).first().click();
const enter = async (name, clave) => p.fill('[name="' + name + '"]', clave);
try {
  await p.goto(readFileSync(join(dir, "activar.txt"), "utf8").trim());
  await enter("nombre", "gestor");
  await enter("clave", pass);
  await button("Crear cuenta");
  await button("Usuarios");
  await enter("nombre", "revision");
  await enter("clave", pass);
  await p.selectOption("[name=rol]", "revisor");
  await button("Crear cuenta");
  await p.waitForSelector('#area .row:has-text("revision")');
  await button("Jornadas");
  await button("Crear registro");
  for (const [k, v] of Object.entries({
    id: "prueba-rio",
    comunidad: "Muestra aislada",
    rio: "Rio",
    descripcion: "Ensayo",
    fecha: hoy(),
    vence: "2099-01-01",
    fuente: "https://example.org",
    campos: "Muestra",
  }))
    await enter(k, v);
  await p.selectOption("[name=situacion]", "confirmada");
  await button("Guardar borrador");
  await p.waitForSelector('#area .row:has-text("Muestra aislada")');
  await button("Cerrar sesión");
  await enter("nombre", "revision");
  await enter("clave", pass);
  await button("Ingresar");
  await button("Jornadas");
  await button("Revisar");
  p.on("dialog", (dialog) => dialog.accept());
  await button("Aprobar y publicar");
  await p.waitForSelector('#area .row:has-text("publicado")');
  console.log("Aprobación desde panel OK");
  await go("agenda.html");
  assert.match(await p.innerText("#visitas"), /confirmada/);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
  await go("servicios.html");
  const selection = p.locator("[data-compare]");
  await selection.nth(0).check();
  await selection.nth(1).check();
  assert.equal(await p.locator("#comparativa h3").count(), 2);
  await p.locator('summary:has-text("Mapa")').click();
  await p.route("https://tile.openstreetmap.org/**", (route) =>
    route.fulfill({
      contentType: "image/png",
      body: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9TWOIAAAAASUVORK5CYII=",
        "base64",
      ),
    }),
  );
  await button("Cargar mapa");
  await p.waitForSelector("#map.leaflet-container");
  await go("detalle.html?id=hospital-luis-ablanque");
  await button("Código QR");
  await p.waitForFunction(() => document.querySelector("#qr-box img")?.naturalWidth === 320);
  await button("Enviar reporte");
  await p.waitForSelector('#acciones form p:has-text("Reporte registrado")');
  await go("index.html");
  await button("Abrir orientador");
  await enterQuery();
  async function enterQuery() {
    await p.fill("#consulta", "como solicito una cita");
    await button("Consultar");
    await p.waitForSelector('#respuesta a[href*="cita-medica"]');
  }
  const auth = await p.context().cookies();
  const cookie = auth.map((x) => x.name + "=" + x.value).join(";");
  await p.context().setOffline(true);
  // Esperar la recarga automática de Inicio antes de navegar a la agenda.
  await p.waitForSelector('.is-ready .notice:has-text("Sin conexión · Copia")');
  await go("agenda.html");
  await p.waitForSelector('.notice:has-text("Sin conexión")');
  assert.match(await p.innerText("#visitas"), /Último registro/);
  const api = async (url, body) => {
    const r = await fetch(s.origin + "/api/" + url, {
      method: body ? "POST" : "GET",
      headers: { cookie, origin: s.origin, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.ok(r.ok, url);
    return r.json();
  };
  const row = (await api("panel")).registros.find((i) => i.id === "prueba-rio");
  const login = await fetch(s.origin + "/api/login", {
    method: "POST",
    headers: { origin: s.origin, "Content-Type": "application/json" },
    body: JSON.stringify({ nombre: "gestor", clave: pass }),
  });
  const save = await fetch(s.origin + "/api/registros", {
    method: "POST",
    headers: {
      cookie: login.headers.get("set-cookie").split(";")[0],
      origin: s.origin,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ...row, accion: "borrador", datos: { ...row.datos, situacion: "cancelada" } }),
  });
  await api("registros", { ...row, version: (await save.json()).version, accion: "publicado" });
  await p.context().setOffline(false);
  await p.waitForSelector('#visitas :text("cancelada")');
  await go("agenda.html");
  assert.match(await p.innerText("#visitas"), /cancelada/);
  console.log("Comparación, mapa local, QR, orientador, reporte y cancelación tras reconectar OK");
  assert.deepEqual(errors, []);
} catch (err) {
  console.error(
    p.url().split("#")[0],
    (
      await p
        .locator("main")
        .innerText()
        .catch(() => "")
    ).slice(0, 600),
    errors,
  );
  throw err;
} finally {
  await b.close();
  await s.close();
}
