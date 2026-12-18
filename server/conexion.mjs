import { DatabaseSync } from "node:sqlite";
import { rootCertificates } from "node:tls";
import pg from "pg";
import { readFileSync } from "node:fs";

const sql = (name) => readFileSync(new URL(name, import.meta.url), "utf8");

function sqlite(path) {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA journal_mode=WAL;PRAGMA foreign_keys=ON;PRAGMA busy_timeout=3000");
  const raw = {
    get: (s, ...a) => db.prepare(s).get(...a),
    all: (s, ...a) => db.prepare(s).all(...a),
    run: (s, ...a) => db.prepare(s).run(...a),
  };
  // No intercalar peticiones en la conexión única durante una transacción.
  let tail = Promise.resolve();
  function queue(fn) {
    const result = tail.then(fn);
    tail = result.catch(() => {});
    return result;
  }
  return {
    ...Object.fromEntries(Object.entries(raw).map(([k, fn]) => [k, (...a) => queue(() => fn(...a))])),
    close: () => queue(() => db.close()),
    init() {
      if (!raw.get("PRAGMA user_version").user_version) db.exec(sql("001.sql"));
      db.exec(
        "CREATE TABLE IF NOT EXISTS ciudadanos (identificador TEXT PRIMARY KEY, creado TEXT DEFAULT CURRENT_TIMESTAMP)",
      );
    },
    transaction: (fn) =>
      queue(async () => {
        db.exec("BEGIN IMMEDIATE");
        try {
          const value = await fn(raw);
          db.exec("COMMIT");
          return value;
        } catch (err) {
          db.exec("ROLLBACK");
          throw err;
        }
      }),
  };
}

function queries(client) {
  function query(s, args) {
    let n = 0;
    return client.query(
      s.replaceAll("?", () => "$" + ++n),
      args,
    );
  }
  return {
    get: async (s, ...a) => (await query(s, a)).rows[0],
    all: async (s, ...a) => (await query(s, a)).rows,
    run: async (s, ...a) => ({ changes: (await query(s, a)).rowCount }),
    exec: (s) => client.query(s),
  };
}

// Certificado público distribuido por Supabase Studio para proyectos de producción.
// https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt
export function tlsPostgres(hostname, customCA = process.env.DATABASE_CA_CERT) {
  const cert = customCA?.replaceAll("\\n", "\n") ||
    (hostname.endsWith(".pooler.supabase.com") ? sql("supabase-ca.crt") : undefined);
  return { rejectUnauthorized: true, ca: cert ? [...rootCertificates, cert] : undefined };
}

export function conectar(path, databaseUrl) {
  if (!databaseUrl) return sqlite(path);
  let url;
  try {
    url = new URL(databaseUrl);
  } catch {
    throw Error("DATABASE_URL inválida");
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol) || url.hash)
    throw Error("Revise el formato de DATABASE_URL");
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  // Evitar que parámetros de la URI desactiven la validación TLS.
  url.search = "";
  const pool = new pg.Pool({
    connectionString: url.href,
    max: 4,
    connectionTimeoutMillis: 12000,
    ssl: local ? false : tlsPostgres(url.hostname),
    onConnect: async (client) => {
      await client.query("SET search_path TO salud");
    },
  });
  pool.on("error", (err) => console.error("Conexión PostgreSQL interrumpida", err.code));
  return {
    ...queries(pool),
    close: () => pool.end(),
    init: (tx) => tx.exec(sql("postgres.sql")),
    async seed(tx, rows) {
      await tx.run(
        `WITH inicial AS (
        INSERT INTO historial(tipo,id,accion,autor,datos)
        SELECT fila->>'tipo', fila->'datos'->>'id', 'base', 'documentación', (fila->'datos')::text
        FROM jsonb_array_elements(?::jsonb) AS fila
        RETURNING tipo,id,version
      ) INSERT INTO registros(tipo,id,cabeza,vigente) SELECT tipo,id,version,version FROM inicial`,
        JSON.stringify(rows),
      );
    },
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        // Serializar escrituras editoriales y el primer arranque entre instancias.
        await client.query("SELECT pg_advisory_xact_lock(7631091)");
        const value = await fn(queries(client));
        await client.query("COMMIT");
        return value;
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    },
  };
}
