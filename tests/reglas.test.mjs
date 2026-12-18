import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { franjas, validar, hoy } from "../server/validar.mjs";
const win = {
  location: { search: "", pathname: "/servicios.html" },
  document: { addEventListener() {} },
  URLSearchParams,
};
win.window = win;
for (const name of ["core/iconos", "core/utils", "data/datos", "core/catalogo"])
  vm.runInNewContext(readFileSync(new URL("../js/" + name + ".js", import.meta.url), "utf8"), win);
const { estadoAbierto, normal, coincide } = win.SBUtils;
const sede = {
  id: "prueba",
  actualizado: "2026-01-01",
  vence: "2026-12-31",
  fuente: "https://example.org",
  verificado: true,
  estado: "publicado",
  horarios: [
    { dias: [1, 2], abre: "08:00", cierra: "12:00" },
    { dias: [1, 2], abre: "14:00", cierra: "16:00" },
  ],
};
test("Bogotá, cambio de día, pausa, cierre y jornada itinerante", () => {
  const at = (time, extra = {}) => estadoAbierto({ ...sede, ...extra }, new Date(time));
  assert.equal(at("2026-12-14T14:00Z").abierto, true);
  assert.match(at("2026-12-14T17:00Z").texto, /hoy 14/);
  assert.equal(at("2026-12-14T21:00Z").abierto, false);
  assert.match(at("2026-12-15T02:00Z").texto, /mañana 08/);
  assert.match(at("2026-12-14T14:00Z", { cierres: ["2026-12-14"] }).texto, /excepcional/);
  assert.match(at("2026-12-14T14:00Z", { zonaGrupo: "Itinerante" }).texto, /confirmar/);
  assert.equal(at("2027-01-04T14:00Z").abierto, null);
});
test("Búsqueda con ñ, siglas, error ortográfico y tildes", () => {
  assert.notEqual(normal("año"), normal("ano"));
  for (const [q, n] of Object.entries({
    odontologia: 5,
    odontolgia: 5,
    dentista: 5,
    vacunacion: 10,
    HDLAB: 1,
  }))
    assert.equal(win.SBData.muestra.filter((i) => coincide(i, q)).length, n);
  assert.equal(win.SBData.tramites.filter((t) => coincide(t, "sisben")).length, 2);
});
test("Se rechazan horarios inválidos, fichas sin fuente y fechas imposibles", () => {
  assert.throws(() => franjas([...sede.horarios, sede.horarios[0]]));
  assert.throws(() => franjas([{ dias: [1.5], abre: "00:00", cierra: "17:00" }]));
  const d = {
    id: "prueba",
    campos: "Agenda",
    titulo: "Prueba",
    categoria: "Aviso",
    extracto: "Texto",
    fecha: hoy(),
    actualizado: hoy(),
    vence: "2099-12-31",
  };
  assert.throws(() => validar("avisos", d.id, d, {}, true));
  assert.throws(() => validar("avisos", d.id, { ...d, fuente: sede.fuente, fecha: "2026-02-30" }, {}, true));
});
