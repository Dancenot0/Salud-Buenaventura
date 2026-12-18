import { chromium } from "playwright-core";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { iniciar } from "../server/app.mjs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const server = process.env.BASE_URL
  ? null
  : await iniciar({ dir: mkdtempSync(join(tmpdir(), "sb-qa-")), port: 0 });
const base = process.env.BASE_URL || server.origin + "/";
const browser = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
const page = await browser.newPage({ reducedMotion: "reduce", timezoneId: "Europe/Madrid" });
const bad = [];
page.on("pageerror", (e) => bad.push(String(e)));
async function go(path) {
  await page.goto(base + path);
  await page.waitForSelector(".is-ready", { timeout: 4000 });
}
try {
  for (const route of [
    "index",
    "servicios",
    "detalle",
    "tramites",
    "urgencias",
    "agenda",
    "admin",
    "proyecto",
    "sistema-de-diseno",
  ]) {
    await go(route + ".html" + (route === "detalle" ? "?id=hospital-luis-ablanque" : ""));
    for (const width of [320, 360, 390, 430, 768, 1366]) {
      await page.setViewportSize({ width, height: 850 });
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (extra > 1)
        bad.push([
          route,
          width,
          extra,
          await page.evaluate(() =>
            [...document.querySelectorAll("body *")]
              .filter((n) => n.getBoundingClientRect().right > innerWidth + 2)
              .map((n) => n.className)
              .slice(0, 4),
          ),
        ]);
      if (width === 390 && process.env.CAP)
        await page.screenshot({ path: process.env.CAP + "/" + route + ".png" });
    }
    for (const theme of ["light", "dark", "contrast"]) {
      await page.selectOption("#theme", theme);
      const fondo = { light: "rgb(244, 248, 249)", dark: "rgb(8, 30, 39)", contrast: "rgb(0, 0, 0)" };
      const comprobarFondo = async () =>
        assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), fondo[theme]);
      await comprobarFondo();
      await page.reload();
      await comprobarFondo();
      await page.waitForSelector(".is-ready");
      await page.evaluate(
        readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8"),
      );

      const fails = await page.evaluate(async () =>
        (
          await axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } })
        ).violations.map((v) => [
          v.id,
          v.nodes.length,
          v.nodes[0].target,
          v.nodes[0].failureSummary,
          v.nodes.slice(-2).map((n) => n.target),
        ]),
      );
      if (fails.length) bad.push([route, theme, fails]);
    }
  }
  console.log("Layout / axe", JSON.stringify(bad));
  await go("servicios.html?demo=1");
  for (const [id, n] of Object.entries({
    vacunacion: 10,
    odontologia: 5,
    laboratorio: 6,
    "salud-mental": 2,
    materna: 4,
    "afiliacion-eps": 3,
  })) {
    await page.locator('[data-serv="' + id + '"]').click({ timeout: 2500 });
    assert.equal(await page.locator(".ips-card").count(), n, id);
  }
  await page.click("#btn-limpiar");
  for (const [q, n] of Object.entries({
    odontologia: 5,
    odontología: 5,
    vacunacion: 10,
    vacunación: 10,
    dentista: 5,
    pediatria: 3,
    HDLAB: 1,
    "vacunación Juanchaco": 1,
  })) {
    await page.fill("#f-q", q);
    await page.waitForTimeout(240);
    assert.equal(await page.locator(".ips-card").count(), n, q);
    if (q === "odontologia") {
      assert.equal(await page.locator(".ips-card__tags .tag:first-child", { hasText: /odontología/i }).count(), 5);
      assert.equal(await page.locator("#mode, .simulation").count(), 1);
    }
  }
  await page.setViewportSize({ width: 320, height: 640 });
  await page.click("#sb-burger");
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => document.activeElement.id), "sb-burger");
  await go("detalle.html?demo=1&id=clinica-del-puerto");
  assert.equal(await page.locator('main a:is([href^="tel:"],[href^="http"],[href^="mailto:"])').count(), 0);
  await go("urgencias.html");
  assert.equal(await page.locator('[data-id="clinica-del-puerto"]').count(), 0);
  await go("servicios.html");
  const card = page.locator(".ips-card").first();
  const name = await card.locator("h3").innerText();
  await card.locator("[data-share]").click();
  const dialog = page.locator("dialog[open]");
  const url = await dialog.locator("input").inputValue();
  const wa = new URL(await dialog.getByText("WhatsApp", { exact: true }).getAttribute("href"));
  assert.ok(wa.searchParams.get("text").includes(name));
  assert.ok(wa.searchParams.get("text").endsWith(url));
  assert.equal(new URL(url).searchParams.get("compartida"), "1");
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  const text = wa.searchParams.get("text");
  const ficha = await page.evaluate(id => SBData.ips.find(i => i.id === id), new URL(url).searchParams.get("id"));
  for (const value of [ficha.descripcion, ficha.direccion, ficha.fuente, ficha.vence, ...ficha.requisitos]) {
    assert.ok(text.includes(value));
  }
  for (const offer of Object.values(ficha.ofertas || {})) {
    for (const value of [offer.poblacion, offer.requisitos, offer.fuente]) assert.ok(text.includes(value));
  }
  await dialog.locator("[data-full]").click();
  await dialog.getByText("Ficha y enlace copiados para pegar en el chat").waitFor({ timeout: 3000 });
  assert.equal((await page.evaluate(() => navigator.clipboard.readText())).replaceAll("\r", ""), text);
  await dialog.locator("[data-copy]").click();
  await dialog.getByText("Enlace copiado").waitFor({ timeout: 3000 });
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), url);
  await go("detalle.html?id=" + encodeURIComponent(ficha.id));
  assert.equal(await page.locator("#acciones form").count(), 1);
  const guest = await browser.newPage({ viewport: { width: 320, height: 640 } });
  const requests = [];
  guest.on("pageerror", e => bad.push(String(e)));
  guest.on("request", r => {
    const path = new URL(r.url()).pathname;
    if (path.startsWith("/api/")) requests.push(path);
  });
  await guest.goto(url);
  await guest.waitForSelector("#plan", { timeout: 5000 });
  assert.equal(await guest.locator("h1").innerText(), name);
  assert.equal(await guest.locator(".ips-card, .cuenta-btn, nav").count(), 0);
  assert.deepEqual(requests, ["/api/fichas/" + new URL(url).searchParams.get("id")]);
  await guest.locator("[data-share]").click();
  assert.ok(await guest.locator("dialog[open]").isVisible());
  await guest.close();
  assert.deepEqual(bad, []);
  console.log("Interacciones OK");
} finally {
  await browser.close();
  await server?.close();
}
