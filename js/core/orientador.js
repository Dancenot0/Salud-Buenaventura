document.addEventListener("sb:ready", () => {
  if (SBData.compartida) return;
  const D = SBData,
    U = SBUtils,
    { qs, el } = U;
  if (document.body.dataset.page === "admin") return;
  const search = qs("[data-search-main]");
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (search && Speech) {
    const btn = el("button", { type: "button", class: "link small voice" }, "Buscar por voz");
    search.closest(".searchbar").after(btn);
    btn.onclick = () => {
      if (
        !confirm(
          "Su navegador puede enviar el audio a su proveedor de voz. Diga solo el nombre del servicio o trámite. ¿Continuar?",
        )
      )
        return;
      const rec = new Speech();
      rec.lang = "es-CO";
      btn.disabled = true;
      btn.textContent = "Escuchando…";
      rec.onresult = (event) => {
        search.value = event.results[0][0].transcript.replace(/[.?!]$/, "");
        search.dispatchEvent(new Event("input", { bubbles: true }));
        search.focus();
      };
      rec.onerror = () => U.toast("Voz no disponible. Escriba su consulta.", "info");
      rec.onend = () => {
        btn.disabled = false;
        btn.textContent = "Buscar por voz";
      };
      rec.start();
    };
  }
  const dlg = el("dialog", { class: "card stack assistant", "aria-labelledby": "orient-title" });
  dlg.innerHTML = `<div class="row"><h2 id="orient-title" class="h3">Orientador local</h2><form method="dialog"><button class="btn btn--glass">Cerrar</button></form></div>
 <p>Busco trámites, sedes y jornadas en este catálogo. No evalúo síntomas. Evite escribir datos personales.</p>
 <form class="stack" id="preguntar"><label>¿Qué necesita?<input class="field" autocomplete="off" maxlength="120" id="consulta" placeholder="Ej. ¿Cómo solicito una cita?"></label>
 <div class="actions"><button class="btn btn--primary">Consultar</button><button class="chip" type="button">Mi EPS</button><button class="chip" type="button">Jornadas</button></div></form>
 <div id="respuesta" role="status" class="stack"></div><a class="link" href="urgencias.html">Ver emergencias</a>`;
  const trigger = el("button", { type: "button", class: "btn btn--glass" }, "Abrir orientador");
  const place = qs(".hero__trust") || qs(".page-head .container") || qs("#contenido>.container");
  if (!place) return;
  place.append(trigger);
  document.body.append(dlg);
  trigger.onclick = () => dlg.showModal();
  const form = qs("#preguntar");
  form.onsubmit = (ev) => {
    ev.preventDefault();
    const text = U.normal(qs("#consulta").value);
    const out = qs("#respuesta");
    out.replaceChildren();
    const link = (t, url) => out.append(el("p", {}, el("a", { class: "link", href: url }, t)));
    if (/emergenc|urgencia/.test(text)) {
      link("Contactar emergencias", "urgencias.html");
      return;
    }
    if (/jornada|fluvial|buque|rio|brigada/.test(text)) {
      link("Consultar agenda por río y comunidad", "agenda.html");
      return;
    }
    const terms = text
      .split(" ")
      .filter(
        (w) =>
          w.length > 2 &&
          ![
            "como",
            "solicito",
            "solicitar",
            "donde",
            "una",
            "para",
            "quiero",
            "necesito",
            "puedo",
            "hacer",
            "sacar",
            "que",
            "por",
            "hay",
            "ver",
          ].includes(w),
      );
    if (!terms.length) {
      out.textContent = "Pruebe «cita», «Sisbén» o «vacunas».";
      return;
    }
    const q = terms.join(" ");
    const guides = D.tramites
      .filter((t) => U.coincide(t, q))
      .sort((a, b) => Number(U.normal(b.titulo).includes(q)) - Number(U.normal(a.titulo).includes(q)));
    if (q === "eps") link("Consultar mi afiliación en ADRES", "tramites.html?id=consulta-adres");
    for (const t of guides.slice(0, 3)) link(t.titulo, "tramites.html?id=" + t.id);
    for (const i of D.ips.filter((i) => U.aprobado(i) && U.coincide(i, q)).slice(0, 4))
      link(i.nombre, U.ficha(i));
    if (!out.children.length)
      out.textContent =
        "No encontré una respuesta respaldada en esta muestra. Pruebe otra palabra o revise el directorio.";
  };
  form.querySelectorAll(".chip").forEach(
    (btn) =>
      (btn.onclick = () => {
        qs("#consulta").value = btn.textContent;
        form.requestSubmit();
      }),
  );
});
