import { ciudadanos } from "./ciudadanos.mjs";
import express from "express";
import { transformSync } from "esbuild";
import { readdirSync, readFileSync } from "node:fs";
import compression from "compression";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve, join } from "node:path";
import { mkdirSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import QRCode from "qrcode";
import { abrir } from "./db.mjs";
import { exigir } from "./validar.mjs";
const root = fileURLToPath(new URL("../", import.meta.url));
const bytes = () => randomBytes(32).toString("hex");
const derivar = promisify(scrypt);
export async function iniciar({ googleId = process.env.GOOGLE_CLIENT_ID, googleKeys, dir = join(root, "var"), port = Number(process.env.PORT || 3000) } = {}) {
  mkdirSync(dir, { recursive: true });
  const store = abrir(join(dir, "salud.sqlite"));
  const { db, all, get, run } = store;
  const app = express(),
    sesiones = new Map(),
    limites = new Map();
  const token = bytes(),
    file = join(dir, "activar.txt");
  const first = () => !get("SELECT 1 FROM usuarios");
  app.disable("x-powered-by");
  let origin;
  app.use((req, res, next) => {
    if (![origin, origin.replace("127.0.0.1", "localhost")].includes("http://" + req.headers.host))
      return res.sendStatus(403);
    res.set({
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Content-Security-Policy":
        "default-src 'self'; script-src 'self' https://accounts.google.com/gsi/client; connect-src 'self' https://accounts.google.com/gsi/; frame-src https://accounts.google.com/gsi/; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style; img-src 'self' data: blob: https://tile.openstreetmap.org; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    });
    if (
      req.method !== "GET" &&
      req.method !== "HEAD" &&
      (req.headers.origin !== "http://" + req.headers.host || !req.is("application/json"))
    )
      return res.sendStatus(403);
    next();
  });
  app.use(compression(), express.json({ limit: "64kb" }));
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    const sid = req.headers.cookie?.match(/(?:^|;\s*)sb=([a-f0-9]{64})(?:;|$)/)?.[1];
    const ses = sesiones.get(sid);
    if (ses && ses.hasta > Date.now())
      req.user = get("SELECT nombre,rol FROM usuarios WHERE nombre=? AND activo=1", ses.nombre);
    req.sid = sid;
    next();
  });
  const limite = (req, max) => {
    const key = req.ip + req.path;
    const a = (limites.get(key) || []).filter((t) => t > Date.now() - 60000);
    exigir(a.length < max, "Espere un minuto para volver a intentarlo", 429);
    a.push(Date.now());
    limites.set(key, a);
  };
  ciudadanos(app, store, limite, googleId, googleKeys);
  app.get("/api/catalogo", (req, res) => res.json({ ...store.catalogo(), publicUrl: process.env.PUBLIC_URL }));
  app.get("/api/fichas/:id", (req, res) => {
    const { ips, servicios } = store.catalogo();
    const ficha = ips.find(i => i.id === req.params.id);
    exigir(ficha, "Ficha inexistente", 404);
    res.json({
      ips: [ficha],
      servicios: servicios.filter(s => ficha.servicios.includes(s.id)),
      publicUrl: process.env.PUBLIC_URL,
    });
  });
  app.get("/api/qr/:id", async (req, res) => {
    exigir(
      store.catalogo().ips.some((i) => i.id === req.params.id),
      "Ficha inexistente",
      404,
    );
    const base = process.env.PUBLIC_URL || origin;
    const link = new URL("/detalle.html?id=" + encodeURIComponent(req.params.id), base);
    link.searchParams.set("compartida", "1");
    if (typeof req.query.serv === "string" && store.catalogo().servicios.some((i) => i.id === req.query.serv))
      link.searchParams.set("serv", req.query.serv);
    res.type("png").send(await QRCode.toBuffer(link.href, { width: 320 }));
  });
  app.post("/api/reportes", (req, res) => {
    limite(req, 12);
    const { sede, campo } = req.body;
    exigir(
      ["horario", "servicio", "contacto", "ubicación", "fuente", "jornada"].includes(campo) &&
        store.catalogo().ips.some((i) => i.id === sede),
      "Reporte inválido",
    );
    const codigo = bytes().slice(0, 12);
    run("INSERT INTO reportes(codigo,sede,campo) VALUES(?,?,?)", codigo, sede, campo);
    res.status(201).json({ codigo });
  });
  app.get("/api/sesion", (req, res) => res.json({ usuario: req.user, primera: first() }));
  app.post("/api/usuarios", async (req, res) => {
    const { nombre, clave, rol, activacion } = req.body;
    const setup = first();
    exigir(setup ? activacion === token : req.user?.rol === "admin", "Se requiere autorización", 403);
    exigir(
      typeof nombre === "string" &&
        /^[a-z0-9_.-]{3,40}$/.test(nombre) &&
        typeof clave === "string" &&
        clave.length >= 12 &&
        clave.length <= 128 &&
        ["editor", "revisor", "admin"].includes(rol),
      "Revise usuario, rol y contraseña de 12 a 128 caracteres",
    );
    const salt = bytes(),
      hash = (await derivar(clave, salt, 64)).toString("hex");
    exigir(
      setup === first() && !get("SELECT nombre FROM usuarios WHERE nombre=?", nombre),
      "La cuenta ya existe",
      409,
    );
    run(
      "INSERT INTO usuarios(nombre,rol,clave) VALUES(?,?,?)",
      nombre,
      setup ? "admin" : rol,
      salt + ":" + hash,
    );
    if (setup && existsSync(file)) unlinkSync(file);
    res.status(201).json({ ok: true });
  });
  app.post("/api/login", async (req, res) => {
    limite(req, 15);
    const { nombre, clave } = req.body;
    exigir(
      typeof nombre === "string" && typeof clave === "string" && clave.length <= 128,
      "Credenciales inválidas",
    );
    const u = get("SELECT * FROM usuarios WHERE nombre=? AND activo=1", nombre);
    const [salt, hash] = u ? u.clave.split(":") : [bytes(), null];
    const candidate = await derivar(clave, salt, 64);
    exigir(hash && timingSafeEqual(candidate, Buffer.from(hash, "hex")), "Credenciales inválidas", 401);
    const sid = bytes();
    for (const [k, v] of sesiones) if (v.hasta < Date.now() || k === req.sid) sesiones.delete(k);
    sesiones.set(sid, { nombre, hasta: Date.now() + 4 * 3600000 });
    res
      .cookie("sb", sid, { httpOnly: true, sameSite: "strict", maxAge: 4 * 3600000, path: "/api" })
      .json({ ok: true });
  });
  app.use("/api", (req, res, next) => (req.user ? next() : res.status(401).json({ error: "Inicie sesión" })));
  app.post("/api/salir", (req, res) => {
    sesiones.delete(req.sid);
    res.clearCookie("sb", { path: "/api" }).json({ ok: true });
  });
  app.post("/api/estado", (req, res) => {
    const { nombre, activo } = req.body;
    exigir(
      req.user.rol === "admin" && req.user.nombre !== nombre && typeof activo === "boolean",
      "Operación no permitida",
      403,
    );
    run("UPDATE usuarios SET activo=? WHERE nombre=?", Number(activo), nombre);
    for (const [k, v] of sesiones) if (v.nombre === nombre) sesiones.delete(k);
    res.json({ ok: true });
  });
  app.get("/api/panel", (req, res) =>
    res.json({
      registros: all(
        "SELECT h.*,r.vigente FROM registros r JOIN historial h ON r.cabeza=h.version ORDER BY h.version DESC",
      ).map((r) => ({ ...r, datos: JSON.parse(r.datos) })),
      reportes: all("SELECT * FROM reportes ORDER BY fecha DESC"),
      usuarios: req.user.rol === "admin" ? all("SELECT nombre,rol,activo FROM usuarios") : [],
      catalogo: store.catalogo(),
    }),
  );
  app.get("/api/historial/:tipo/:id", (req, res) =>
    res.json(
      all(
        "SELECT * FROM historial WHERE tipo=? AND id=? ORDER BY version DESC",
        req.params.tipo,
        req.params.id,
      ),
    ),
  );
  app.post("/api/registros", (req, res) => res.json({ version: store.cambiar(req.body, req.user) }));
  app.post("/api/revision", (req, res) => {
    const { estado, codigo } = req.body;
    exigir(["pendiente", "en revisión", "resuelto", "descartado"].includes(estado), "Estado incorrecto");
    exigir(
      run("UPDATE reportes SET estado=?,responsable=? WHERE codigo=?", estado, req.user.nombre, codigo)
        .changes,
      "No encontrado",
      404,
    );
    res.json({ ok: true });
  });
  for (const ext of ["js", "css"])
    app.get("/vendor/leaflet." + ext, (req, res) =>
      res.sendFile(join(root, "node_modules/leaflet/dist/leaflet." + ext)),
    );
  // Archivos preparados una vez al arrancar. El código fuente permanece legible.
  for (const dir of ["css", "js/core", "js/pages", "js/data"]) {
    const loader = dir === "css" ? "css" : "js";
    for (const name of readdirSync(join(root, dir)).filter((f) => f.endsWith("." + loader))) {
      const { code } = transformSync(readFileSync(join(root, dir, name), "utf8"), {
        loader,
        minify: true,
        target: "es2022",
        charset: "utf8",
      });
      app.get("/" + dir + "/" + name, (req, res) =>
        res.type(loader).set("Cache-Control", "no-cache").send(code),
      );
    }
  }
  app.use("/assets", express.static(join(root, "assets"), { index: false, maxAge: 0 }));
  for (const file of [
    "index.html",
    "servicios.html",
    "tramites.html",
    "urgencias.html",
    "proyecto.html",
    "detalle.html",
    "sistema-de-diseno.html",
    "admin.html",
    "agenda.html",
    "sw.js",
    "manifest.webmanifest",
  ]) {
    app.get("/" + file, (req, res) => res.sendFile(join(root, file)));
  }
  app.get("/", (req, res) => res.sendFile(join(root, "index.html")));
  app.use((err, req, res, next) => {
    if (!err.status) console.error(err);
    res
      .status(err.status || 500)
      .json({ error: err.publico ? err.message : "No se pudo procesar la solicitud" });
  });
  const server = await new Promise((ok, fail) => {
    const s = app.listen(port, "127.0.0.1", () => ok(s)).on("error", fail);
  });
  origin = "http://127.0.0.1:" + server.address().port;
  if (first()) writeFileSync(file, origin + "/admin.html#activar=" + token + "\n", { mode: 0o600 });
  return {
    origin,
    close: async () => {
      await new Promise((r) => server.close(r));
      db.close();
    },
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { origin } = await iniciar();
  console.log("Salud Buenaventura · " + origin);
  if (existsSync(join(root, "var/activar.txt")))
    console.log("Primera cuenta · Abra el enlace privado en var/activar.txt");
}
