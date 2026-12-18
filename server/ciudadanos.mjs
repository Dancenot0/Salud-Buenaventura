import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { exigir } from "./validar.mjs";

const google = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const token = () => randomBytes(32).toString("hex");
const digest = (value) => createHash("sha256").update(value).digest("hex");

export function ciudadanos(app, store, limite, clientId, keys = google, secure = false) {
  const sesiones = new Map();
  const opts = { secure, httpOnly: true, sameSite: "strict", path: "/api/cuenta" };
  const ruta = "/api/cuenta";
  app.use(ruta, (req, res, next) => {
    for (const [id, s] of sesiones) if (s.fin <= Date.now()) sesiones.delete(id);
    req.cuenta = req.headers.cookie?.match(/(?:^|;\s*)ciudadano=([a-f0-9]{64})(?:;|$)/)?.[1];
    next();
  });
  app.get(ruta, (req, res) => {
    const s = sesiones.get(req.cuenta);
    res.json({ activa: !!s, nombre: s?.nombre, disponible: !!clientId });
  });
  app.post(ruta + "/inicio", (req, res) => {
    exigir(clientId, "Google pendiente de configuración", 503);
    const reto = token();
    res.cookie("reto", reto, { ...opts, maxAge: 300000 }).json({ clientId, nonce: digest(reto) });
  });
  app.post(ruta + "/google", async (req, res) => {
    limite(req, 10);
    const reto = req.headers.cookie?.match(/(?:^|;\s*)reto=([a-f0-9]{64})(?:;|$)/)?.[1];
    exigir(clientId && reto && typeof req.body?.credential === "string", "Reinicie el acceso", 400);
    let p;
    try {
      const result = await jwtVerify(req.body.credential, keys, {
        algorithms: ["RS256"],
        audience: clientId,
        issuer: ["accounts.google.com", "https://accounts.google.com"],
        requiredClaims: ["exp", "sub", "iat"],
        maxTokenAge: "5m",
        clockTolerance: 5,
      });
      p = result.payload;
    } catch {
      exigir(false, "No se pudo validar la identidad con Google", 401);
    }
    exigir(p.nonce === digest(reto) && typeof p.sub === "string" && p.sub.length, "Acceso inválido", 401);
    const id = digest("google:" + p.sub);
    await store.run("INSERT INTO ciudadanos(identificador) VALUES(?) ON CONFLICT DO NOTHING", id);
    sesiones.delete(req.cuenta);
    const sid = token(),
      maxAge = 4 * 3600000;
    sesiones.set(sid, {
      id,
      nombre: typeof p.given_name === "string" ? p.given_name.slice(0, 60) : "",
      fin: Date.now() + maxAge,
    });
    res
      .clearCookie("reto", opts)
      .cookie("ciudadano", sid, { ...opts, maxAge })
      .json({ ok: true });
  });
  for (const accion of ["salir", "eliminar"])
    app.post(ruta + "/" + accion, async (req, res) => {
      const s = sesiones.get(req.cuenta);
      if (accion === "eliminar") {
        exigir(s, "Sesión vencida", 401);
        await store.run("DELETE FROM ciudadanos WHERE identificador=?", s.id);
        for (const [k, v] of sesiones) if (v.id === s.id) sesiones.delete(k);
      }
      sesiones.delete(req.cuenta);
      res.clearCookie("ciudadano", opts).clearCookie("reto", opts).json({ ok: true });
    });
}
