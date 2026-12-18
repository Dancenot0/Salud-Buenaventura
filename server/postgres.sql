CREATE SCHEMA IF NOT EXISTS salud;
REVOKE ALL ON SCHEMA salud FROM PUBLIC;
CREATE TABLE IF NOT EXISTS usuarios (
  nombre text PRIMARY KEY, rol text NOT NULL CHECK(rol IN ('admin','editor','revisor')),
  clave text NOT NULL, activo integer NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS ciudadanos (
  identificador text PRIMARY KEY, creado timestamptz DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS historial (
  version integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tipo text NOT NULL, id text NOT NULL, accion text NOT NULL, autor text NOT NULL,
  fecha timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  datos text NOT NULL CHECK (jsonb_typeof(datos::jsonb) = 'object')
);
CREATE TABLE IF NOT EXISTS registros (
  tipo text NOT NULL, id text NOT NULL, cabeza integer NOT NULL REFERENCES historial(version),
  vigente integer REFERENCES historial(version), PRIMARY KEY(tipo,id)
);
CREATE TABLE IF NOT EXISTS reportes (
  codigo text PRIMARY KEY, sede text NOT NULL, campo text NOT NULL,
  estado text NOT NULL DEFAULT 'pendiente', fecha timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  responsable text
);
CREATE OR REPLACE VIEW publicados AS
  SELECT h.* FROM registros r JOIN historial h ON h.version=r.vigente;
