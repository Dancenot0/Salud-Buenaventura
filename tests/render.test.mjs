import { X509Certificate } from "node:crypto";
import { tlsPostgres } from "../server/conexion.mjs";
import { databaseUrl } from "./database.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { request } from "node:http";
import { iniciar } from "../server/app.mjs";

const renderUrl = "https://prueba.onrender.com";
test("Render exige una base persistente", async () => {
  await assert.rejects(iniciar({ port: 0, renderUrl }), /DATABASE_URL/);
});

test(
  "Render valida el origen HTTPS, la URL pública y las cookies seguras",
  {
    skip: !databaseUrl,
  },
  async (t) => {
    const s = await iniciar({
      databaseUrl,
      renderUrl,
      port: 0,
      activationToken: crypto.randomUUID(),
      googleId: "prueba",
    });
    t.after(() => s.close());
    const api = (path, origin = renderUrl, host = "prueba.onrender.com") =>
      new Promise((resolve, reject) => {
        const post = path.endsWith("inicio");
        const req = request(
          {
            hostname: "127.0.0.1",
            port: s.port,
            path,
            method: post ? "POST" : "GET",
            headers: { host, origin, "content-type": "application/json", "x-forwarded-proto": "https" },
          },
          (res) => {
            let body = "";
            res.on("data", (c) => (body += c));
            res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
          },
        );
        req.on("error", reject);
        req.end(post ? "{}" : undefined);
      });
    assert.equal((await api("/healthz")).status, 200);
    assert.equal((await api("/api/catalogo", renderUrl, "otro.example")).status, 403);
    assert.equal(JSON.parse((await api("/api/catalogo")).body).publicUrl, renderUrl);
    assert.equal((await api("/api/cuenta/inicio", "https://otro.example")).status, 403);
    const r = await api("/api/cuenta/inicio");
    assert.equal(r.status, 200);
    assert.match(r.headers["set-cookie"][0], /Secure/);
  },
);

test("La raíz oficial de Supabase se limita al pooler y conserva la verificación TLS", () => {
  const config = tlsPostgres("aws-0-us-east-1.pooler.supabase.com", "");
  assert.equal(config.rejectUnauthorized, true);
  const ca = new X509Certificate(config.ca.at(-1));
  assert.equal(ca.ca, true);
  assert.equal(ca.fingerprint256, "80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA");
  assert.ok(ca.verify(ca.publicKey));
  assert.ok(Date.parse(ca.validTo) > Date.now());
  assert.equal(tlsPostgres("pooler.supabase.com.example.org", "").ca, undefined);
});
