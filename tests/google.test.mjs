import { databaseUrl } from "./database.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPair, SignJWT } from "jose";
import { iniciar } from "../server/app.mjs";
import { mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { conectar } from "../server/conexion.mjs";

test("Google simulado: registro único, aislamiento, cierre y eliminación", async (t) => {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const dir = mkdtempSync(join(tmpdir(), "sb-google-"));
  const s = await iniciar({ databaseUrl, dir, port: 0, googleId: "prueba", googleKeys: publicKey });
  t.after(() => s.close());
  const db = conectar(join(dir, "salud.sqlite"), databaseUrl);
  t.after(() => db.close());
  const cantidad = async () => Number((await db.get("SELECT count(*) AS n FROM ciudadanos")).n);
  const api = (ruta, cookie = "", body) =>
    fetch(s.origin + "/api/" + ruta, {
      method: body ? "POST" : "GET",
      headers: { cookie, origin: s.origin, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  const cookie = (r) => r.headers.getSetCookie().at(-1).split(";")[0];
  for (const accion of ["salir", "eliminar"]) {
    const inicio = await api("cuenta/inicio", "", {});
    const { nonce } = await inicio.json();
    const firmar = (aud, reto) =>
      new SignJWT({ nonce: reto, given_name: "Prueba" })
        .setProtectedHeader({ alg: "RS256" })
        .setSubject("123")
        .setAudience(aud)
        .setIssuer("https://accounts.google.com")
        .setIssuedAt()
        .setExpirationTime("5m")
        .sign(privateKey);
    for (const credential of [await firmar("otro", nonce), await firmar("prueba", "otro")])
      assert.equal((await api("cuenta/google", cookie(inicio), { credential })).status, 401);
    const login = await api("cuenta/google", cookie(inicio), { credential: await firmar("prueba", nonce) });
    assert.equal(login.status, 200);
    const sid = cookie(login);
    assert.equal(await cantidad(), 1);
    assert.equal((await (await api("cuenta", sid)).json()).nombre, "Prueba");
    assert.equal((await api("panel", sid)).status, 401);
    assert.equal((await api("cuenta/" + accion, sid, {})).status, 200);
    assert.equal((await (await api("cuenta", sid)).json()).activa, false);
    assert.equal(await cantidad(), accion === "salir" ? 1 : 0);
  }
});
