document.addEventListener("sb:ready", () => {
  const D = window.SBData,
    U = window.SBUtils,
    { qs, qsa, escapeHTML: e } = U;
  const f = (k) => qs("#f-" + k);
  function options(key, values) {
    f(key).innerHTML = values.map(([v, t]) => `<option value="${e(v)}">${e(t)}</option>`).join("");
  }
  for (const [key, prop, title] of [
    ["tipo", "tipo", "Todos los tipos"],
    ["zona", "zonaGrupo", "Todas las zonas"],
  ]) {
    const vals = [...new Set(D.ips.map((i) => i[prop]))].sort();
    options(key, [
      ["", title],
      ...vals.map((v) => [v, v]),
      ...(key === "zona" ? [["rural", "Zona rural e itinerante"]] : []),
    ]);
  }
  options("serv", [["", "Todos los servicios"], ...D.servicios.map((s) => [s.id, s.nombre])]);
  const chips = qsa("[data-chip]");
  const init = {
    q: U.getParam("q") || new URLSearchParams(location.hash.slice(1)).get("buscar") || "",
    tipo: U.getParam("tipo"),
    zona: U.getParam("zona"),
    serv: U.getParam("serv") || (U.getParam("urg") === "1" ? "urgencias-24" : ""),
    sort: U.getParam("sort") || "relevancia",
  };
  let ver = U.getParam("ver") === "1";
  for (const [key, v] of Object.entries(init)) if (v) f(key).value = v;
  function render() {
    const { q, tipo, zona, serv, sort } = Object.fromEntries(Object.keys(init).map((k) => [k, f(k).value]));
    const urg = serv === "urgencias-24";
    U.setParams({
      q: null,
      tipo,
      zona,
      serv,
      urg: urg ? "1" : null,
      ver: ver ? "1" : null,
      sort: sort === "nombre" ? sort : null,
    });
    for (const c of chips) {
      const active = c.dataset.chip === "ver" ? ver : c.dataset.serv === serv;
      c.classList.toggle("is-active", active);
      c.setAttribute("aria-pressed", active);
    }
    const activos = [tipo, zona, D.servicioById(serv)?.nombre, ver ? "Verificadas" : ""].filter(Boolean);
    qs("#activos").textContent = activos.join(" · ");
    qs("#filters summary").textContent = "Filtros" + (activos.length ? " (" + activos.length + ")" : "");
    const out = D.ips.filter(
      (i) =>
        (!tipo || tipo === i.tipo) &&
        (!zona || (zona === "rural" ? /^(Rural|Itinerante)/.test(i.zonaGrupo) : i.zonaGrupo === zona)) &&
        (!serv || i.servicios.includes(serv)) &&
        (!urg || (!D.offline && U.aprobado(i) && i.urgencias24 && !i.cierres?.includes(U.fecha()))) &&
        (!ver || U.aprobado(i)) &&
        U.coincide(i, q),
    );
    const score = (i) =>
      Number(U.aprobado(i)) * 4 + Number(U.normal(i.nombre) === U.normal(q)) * 2 + Number(!!i.destacado);
    out.sort((a, b) => (sort === "nombre" ? a.nombre.localeCompare(b.nombre, "es") : score(b) - score(a)));
    qs("#result-count").textContent = out.length + " de " + D.ips.length + (D.demo ? " ejemplos" : " fichas");
    const guides = q.trim() ? D.tramites.filter((t) => U.coincide(t, q)) : [];
    qs("#guides").innerHTML = guides.length
      ? "Trámites relacionados · " +
        guides.map((t) => `<a class="link" href="tramites.html?id=${t.id}">${e(t.titulo)}</a>`).join(" · ")
      : "";
    const grid = qs("#resultados");
    const destacados = new Set(q.trim() ? D.servicios.filter((s) => U.coincide(s, q)).map((s) => s.id) : []);
    grid.innerHTML =
      out.map((i) => SBRender.ipsCardHTML(i, { serv, destacados })).join("") ||
      `<div class="empty" style="grid-column:1/-1"><h2>Sin coincidencias</h2><p>La cobertura es parcial. Pruebe otra zona o consulte las guías de trámites.</p><button class="btn btn--glass" id="limpiar-filtros">Limpiar filtros</button></div>`;
    if (!out.length && !D.demo) {
      const empty = grid.querySelector(".empty");
      empty.append(
        U.el(
          "p",
          {},
          U.el(
            "a",
            { class: "link", href: "https://prestadores.minsalud.gov.co/directorio/consultaips.aspx" },
            "Consultar el directorio de MinSalud",
          ),
        ),
      );
      if (serv && !urg)
        empty.append(
          U.el(
            "a",
            { class: "link", href: "servicios.html?demo=1&serv=" + encodeURIComponent(serv) },
            "Ver ejemplos sin validez asistencial",
          ),
        );
    }
    qs("#limpiar-filtros")?.addEventListener("click", limpiar);
    grid.querySelectorAll(".reveal").forEach((n) => n.classList.add("is-visible"));
    document.dispatchEvent(new CustomEvent("sb:results", { detail: { out, serv } }));
  }
  function limpiar() {
    for (const key of Object.keys(init)) f(key).value = key === "sort" ? "relevancia" : "";
    ver = false;
    render();
    f("q").focus();
  }
  qs("#btn-limpiar").onclick = limpiar;
  f("q").oninput = U.debounce(render, 130);
  for (const k of ["tipo", "zona", "serv", "sort"]) f(k).onchange = render;
  chips.forEach(
    (c) =>
      (c.onclick = () => {
        if (c.dataset.chip === "ver") ver = !ver;
        else f("serv").value = f("serv").value === c.dataset.serv ? "" : c.dataset.serv;
        render();
      }),
  );
  qs("#filters").open = innerWidth >= 900;
  qs("#mode").innerHTML = D.demo
    ? 'Demostración · Datos ficticios sin contacto. <a class="link" href="servicios.html">Cerrar demostración</a>'
    : 'Cobertura parcial. Revise el alcance de cada fuente. <a class="link" href="servicios.html?demo=1">Explorar 18 ejemplos académicos</a>';
  render();
});
