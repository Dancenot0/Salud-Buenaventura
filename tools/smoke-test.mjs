/* ============================================================
   SUBAGENTE · SMOKE TEST DE PÁGINAS
   ------------------------------------------------------------
   Ejecuta cada página con jsdom (DOM real + scripts) y verifica
   el resultado renderizado: chrome inyectado, listas de datos,
   filtros por URL, estados vacíos y ausencia de errores de JS.
   Requisito:  npm install --prefix tools jsdom   (solo dev)
   Uso:        node tools/smoke-test.mjs
   ============================================================ */
import { JSDOM, VirtualConsole } from "jsdom";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const cases = [
  {
    file: "agenda.html",
    checks: [["sin jornadas inventadas", (d) => d.querySelector("#total").textContent.includes("No hay")]],
  },
  {
    file: "servicios.html",
    checks: [["sin demostraciones", (d) => d.querySelectorAll(".ips-card").length === 3]],
  },
  {
    file: "detalle.html?demo=1&id=clinica-del-puerto",
    checks: [
      ["demo aislada", (d) => !d.querySelector('main a[href^="tel:"],main a[href^="http"],#preparar')],
    ],
  },

  {
    file: "index.html",
    checks: [
      ["header inyectado", (d) => !!d.querySelector("#sb-nav")],
      ["footer inyectado", (d) => !!d.querySelector("footer.footer")],
      [
        "nav activo = Inicio",
        (d) => d.querySelector('.nav__link[aria-current="page"]')?.textContent.trim() === "Inicio",
      ],
      ["hero visual renderizado", (d) => !!d.querySelector("#hero-visual .visual-card")],
      ["destacadas >= 3", (d) => d.querySelectorAll("#featured-grid .ips-card").length >= 3],
      ["populares = 8", (d) => d.querySelectorAll("#popular-grid .popular-item").length === 8],
      ["sin avisos vencidos", (d) => d.querySelectorAll("#news-list .news-item").length === 0],
      ["faqs = 6", (d) => d.querySelectorAll("#faq-list .acc-item").length === 6],
      ["contador público", (d) => d.querySelector("#stat-ips").textContent.trim() === "3"],
      [
        "iconos hidratados",
        (d) => d.querySelectorAll("[data-icon]").length === 0 && d.querySelectorAll("svg").length > 20,
      ],
    ],
  },
  {
    file: "servicios.html?demo=1",
    checks: [
      ["18 tarjetas", (d) => d.querySelectorAll("#resultados .ips-card").length === 18],
      ["select tipo con opciones", (d) => d.querySelectorAll("#f-tipo option").length > 5],
      [
        "select zona con alias rural",
        (d) => [...d.querySelectorAll("#f-zona option")].some((o) => o.value === "rural"),
      ],
      ["conteo visible", (d) => d.querySelector("#result-count").textContent.includes("18")],
    ],
  },
  {
    file: "servicios.html?demo=1&q=odontologia",
    checks: [
      ["filtro q=odontolog >= 1", (d) => d.querySelectorAll("#resultados .ips-card").length >= 1],
      ["input sincronizado", (d) => d.querySelector("#f-q").value === "odontologia"],
    ],
  },
  {
    file: "servicios.html?demo=1&zona=rural",
    checks: [["alias rural filtra 4", (d) => d.querySelectorAll("#resultados .ips-card").length === 4]],
  },
  {
    file: "servicios.html?urg=1",
    checks: [
      ["urg=1 excluye todos los ejemplos", (d) => d.querySelectorAll("#resultados .ips-card").length === 0],
      ["chip urg activo", (d) => d.querySelector('[data-chip="urg"]').classList.contains("is-active")],
    ],
  },
  {
    file: "detalle.html?id=hospital-luis-ablanque",
    checks: [
      [
        "titulo correcto",
        (d) => d.querySelector(".detail-hero__title").textContent.includes("Luis Ablanque"),
      ],
      ["document.title actualizado", (d) => d.title.includes("Luis Ablanque")],
      [
        "referencia con evidencia",
        (d) => !!d.querySelector('main a[href^="https://www.buenaventura.gov.co"]'),
      ],
      ["sin contacto inventado", (d) => !d.querySelector('main a[href^="tel:"]')],
      ["plan de salida", (d) => !!d.querySelector("#preparar")],
      ["sin formulario de reporte en la versión estática", (d) => !d.querySelector("#acciones form")],
      ["compartir ficha", (d) => !!d.querySelector("#detalle-root [data-share]")],
      ["relacionadas >= 1", (d) => d.querySelectorAll(".ips-card").length >= 1],
    ],
  },
  {
    file: "detalle.html?id=no-existe",
    checks: [["estado vacio amigable", (d) => d.body.textContent.includes("Institución no encontrada")]],
  },
  {
    file: "tramites.html",
    checks: [
      ["9 tramites", (d) => d.querySelectorAll("#tramites-list .acc-item").length === 9],
      ["chips de categoria", (d) => d.querySelectorAll("#t-chips .chip").length >= 4],
      ["pasos renderizados", (d) => d.querySelectorAll(".mini-steps li").length > 20],
    ],
  },
  {
    file: "tramites.html?q=encuesta",
    checks: [
      ["busqueda encuesta = 1 (Sisbén)", (d) => d.querySelectorAll("#tramites-list .acc-item").length === 1],
    ],
  },
  {
    file: "urgencias.html",
    checks: [
      ["2 canales respaldados", (d) => d.querySelectorAll("#lineas-grid .line-card").length === 2],
      ["6 rutas", (d) => d.querySelectorAll("#rutas-list .route-card").length === 6],
      ["sin puntos ficticios", (d) => d.querySelectorAll("#puntos-24 .ips-card").length === 0],
      ["tel links", (d) => [...d.querySelectorAll("#lineas-grid a")].every((a) => a.href.startsWith("tel:"))],
    ],
  },
  {
    file: "proyecto.html",
    checks: [
      ["timeline 4 fases", (d) => d.querySelectorAll(".timeline__item").length === 4],
      ["tabla riesgos >= 6", (d) => d.querySelectorAll("tbody tr").length >= 6],
    ],
  },
  {
    file: "sistema-de-diseno.html",
    checks: [
      ["paletas renderizadas", (d) => d.querySelectorAll("#ds-paletas .swatch").length > 15],
      ["tokens renderizados", (d) => d.querySelectorAll("#ds-tokens .token-row").length > 10],
      ["galeria iconos", (d) => d.querySelectorAll("#ds-iconos .icon-cell").length > 40],
      ["card demo", (d) => !!d.querySelector("#ds-card-demo .ips-card")],
      ["nav secciones", (d) => d.querySelectorAll(".ds-nav a").length === 11],
    ],
  },
];

let failed = 0;
for (const c of cases) {
  const [file, query] = c.file.split("?");
  const path = join(ROOT, file);
  const url = pathToFileURL(path).href + (query ? "?" + query : "");
  const vc = new VirtualConsole();
  const runtimeErrors = [];
  vc.on("jsdomError", (e) => runtimeErrors.push(e.message || String(e)));

  const dom = await JSDOM.fromFile(path, {
    url,
    runScripts: "dangerously",
    resources: "usable",
    pretendToBeVisual: true,
    virtualConsole: vc,
  });
  await new Promise((r) => dom.window.addEventListener("load", r, { once: true }));
  await new Promise((r) => setTimeout(r, 55));

  const d = dom.window.document;
  const results = c.checks.map(([name, fn]) => {
    try {
      return [name, Boolean(fn(d))];
    } catch (e) {
      return [name, false, e.message];
    }
  });
  const bad = results.filter((r) => !r[1]);
  const ok = bad.length === 0 && runtimeErrors.length === 0;
  console.log(`${ok ? "✔" : "✖"} ${c.file}`);
  if (!ok) {
    failed++;
    bad.forEach(([n, , e]) => console.log(`    · FALLO: ${n}${e ? " → " + e : ""}`));
    runtimeErrors.slice(0, 4).forEach((e) => console.log(`    · JS: ${e.split("\n")[0]}`));
  }
  dom.window.close();
}
console.log(failed ? `\n${failed} caso(s) con fallos` : "\nTodas las páginas pasan el smoke test");
process.exit(failed ? 1 : 0);
