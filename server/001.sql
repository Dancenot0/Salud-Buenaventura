PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS usuarios (
 nombre TEXT PRIMARY KEY, rol TEXT NOT NULL CHECK(rol IN ('admin','editor','revisor')),
 clave TEXT NOT NULL, activo INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS historial (
 version INTEGER PRIMARY KEY AUTOINCREMENT, tipo TEXT NOT NULL, id TEXT NOT NULL,
 accion TEXT NOT NULL, autor TEXT NOT NULL, fecha TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 datos TEXT NOT NULL CHECK(json_valid(datos))
);
CREATE TABLE IF NOT EXISTS registros (
 tipo TEXT NOT NULL, id TEXT NOT NULL, cabeza INTEGER NOT NULL REFERENCES historial(version),
 vigente INTEGER REFERENCES historial(version), PRIMARY KEY(tipo,id)
);
CREATE TABLE IF NOT EXISTS reportes (
 codigo TEXT PRIMARY KEY, sede TEXT NOT NULL, campo TEXT NOT NULL, estado TEXT NOT NULL DEFAULT 'pendiente',
 fecha TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, responsable TEXT
);
CREATE VIEW IF NOT EXISTS publicados AS
 SELECT h.* FROM registros r JOIN historial h ON h.version=r.vigente;
CREATE VIEW IF NOT EXISTS sedes AS SELECT id, json_extract(datos,'$.entidad') entidad, datos FROM publicados WHERE tipo='ips';
CREATE VIEW IF NOT EXISTS entidades AS SELECT DISTINCT entidad AS nombre FROM sedes;
CREATE VIEW IF NOT EXISTS servicios AS SELECT id,datos FROM publicados WHERE tipo='servicios';
CREATE VIEW IF NOT EXISTS ofertas AS SELECT s.id sede, o.key servicio, o.value datos FROM sedes s, json_each(s.datos,'$.ofertas') o;
CREATE VIEW IF NOT EXISTS horarios AS SELECT o.sede,o.servicio,h.value datos FROM ofertas o,json_each(o.datos,'$.horarios') h;
CREATE VIEW IF NOT EXISTS revisiones AS SELECT version,tipo,id,autor,json_extract(datos,'$.fuente') fuente,json_extract(datos,'$.campos') campos,json_extract(datos,'$.vence') vence FROM historial;
PRAGMA user_version=1;
