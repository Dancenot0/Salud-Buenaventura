document.addEventListener("sb:ready", () => {
  const { qs, escapeHTML: e, fecha } = SBUtils,
    app = qs("#app"),
    msg = qs("#mensaje");
  app.classList.add("editor");
  const token = new URLSearchParams(location.hash.slice(1)).get("activar");
  if (token) history.replaceState(null, "", location.pathname);
  let me,
    state,
    view = "ips";
  const titles = {
    ips: "Sedes",
    servicios: "Servicios",
    jornadas: "Jornadas",
    avisos: "Avisos",
    reportes: "Reportes",
    usuarios: "Usuarios",
  };
  const campos = {
    ips: {
      nombre: "Nombre de la sede",
      entidad: "Entidad",
      tipo: "Tipo de institución",
      zonaGrupo: "Zona general",
      localidad: "Localidad",
      zona: "Barrio, comuna o comunidad",
      direccion: "Dirección o punto de referencia",
      sigla: "Sigla",
      descripcion: "Descripción",
      telefono: "Teléfono (+57…)",
      whatsapp: "WhatsApp (+57…)",
      web: "Sitio web",
      email: "Correo",
      coords: "Latitud, longitud documentadas",
      horarios: "Horario general",
      cierres: "Cierres (fechas AAAA-MM-DD, separadas por coma)",
      requisitos: "Requisitos generales (uno por línea)",
    },
    servicios: { nombre: "Nombre del servicio", grupo: "Categoría", desc: "Descripción" },
    jornadas: {
      comunidad: "Parada o comunidad",
      rio: "Río o costa",
      fecha: "Día de visita",
      sede: "Unidad itinerante",
      situacion: "Situación",
      descripcion: "Hora, oferta y condiciones de acceso",
    },
    avisos: {
      titulo: "Título",
      fecha: "Fecha de publicación",
      extracto: "Texto del aviso",
      categoria: "Categoría",
    },
  };
  async function api(path, body) {
    const r = await fetch(
      "/api/" + path,
      body
        ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
        : {},
    );
    const j = await r.json();
    if (!r.ok) {
      if (r.status === 401 && me) {
        me = null;
        login(false);
      }
      throw Error(j.error || "Solicitud rechazada");
    }
    return j;
  }
  function say(s) {
    msg.textContent = s;
    if (s) msg.focus();
  }
  const attempt = (fn) => async (ev) => {
    ev?.preventDefault();
    try {
      msg.textContent = "";
      await fn(ev);
    } catch (err) {
      say(err.message);
    }
  };
  const fields = `<div class="fields"><label>Usuario<input name="nombre" autocomplete="username" pattern="[a-z0-9_.]{3,40}" required></label>
 <label>Contraseña<input name="clave" type="password" minlength="12" maxlength="128" required></label></div>`;
  function login(setup) {
    app.innerHTML = `<form class="card stack"><h2 class="h3">${setup ? "Crear administrador" : "Acceso del equipo"}</h2>
   ${setup && !token ? '<label>Código privado de activación<input name="activacion" type="password" autocomplete="off" required></label><p>Use ADMIN_SETUP_TOKEN de Render o el enlace privado de var/activar.txt en local.</p>' : ""}
   <p>Use al menos 12 caracteres en la contraseña. El usuario admite minúsculas, números, punto y guion bajo.</p>${fields}
   <button class="btn btn--primary">${setup ? "Crear cuenta" : "Ingresar"}</button></form>`;
    app.querySelector("form").onsubmit = attempt(async (ev) => {
      const d = Object.fromEntries(new FormData(ev.target));
      if (setup) await api("usuarios", { ...d, rol: "admin", activacion: token || d.activacion });
      await api("login", { nombre: d.nombre, clave: d.clave });
      await start();
    });
  }
  async function start() {
    const s = await api("sesion");
    if (!s.usuario) return login(s.primera);
    me = s.usuario;
    await panel();
  }
  const label = (d) => d.nombre || d.titulo || d.comunidad || d.id;
  const button = (k, t) =>
    `<button type="button" class="btn btn--glass btn--sm" data-key="${e(k)}">${e(t)}</button>`;
  async function panel(message = "") {
    state = await api("panel");
    const { catalogo: c, registros: rows, reportes } = state;
    const stats = [
      ["Sedes visibles", c.ips.length],
      ["Borradores", rows.filter((x) => x.accion === "borrador").length],
      ["Por revisar", c.ips.filter((i) => !SBUtils.aprobado(i)).length],
      ["Reportes abiertos", reportes.filter((x) => ["pendiente", "en revisión"].includes(x.estado)).length],
    ];
    app.innerHTML = `<div class="row"><b>${e(me.nombre)} · ${me.rol}</b>${button("salir", "Cerrar sesión")}</div>
   <div class="split">${stats.map(([k, v]) => `<div class="card"><span class="metric">${v}</span>${k}</div>`).join("")}</div>
   <nav class="actions" aria-label="Gestionar">${Object.entries(titles)
     .filter(([k]) => k !== "usuarios" || me.rol === "admin")
     .map(
       ([k, t]) =>
         `<button class="chip ${view === k ? "is-active" : ""}" aria-pressed="${view === k}" data-view="${k}">${t}</button>`,
     )
     .join("")}</nav><div id="area" class="stack"></div>`;
    qs("[data-key=salir]").onclick = attempt(async () => {
      await api("salir", {});
      location.reload();
    });
    app.querySelectorAll("[data-view]").forEach(
      (b) =>
        (b.onclick = attempt(async () => {
          view = b.dataset.view;
          await panel();
        })),
    );
    const area = qs("#area");
    if (view === "reportes") {
      area.innerHTML =
        reportes
          .map(
            (
              r,
            ) => `<div class="row"><div>${e(r.sede)} · ${e(r.campo)}<p class="small">${r.codigo} · ${r.fecha} UTC · ${e(r.responsable || "Sin asignar")}</p></div>
   <select class="field" aria-label="Estado ${r.codigo}" data-report="${r.codigo}">${["pendiente", "en revisión", "resuelto", "descartado"].map((s) => `<option ${s === r.estado ? "selected" : ""}>${s}</option>`).join("")}</select></div>`,
          )
          .join("") || "Sin reportes.";
      area.querySelectorAll("select").forEach(
        (n) =>
          (n.onchange = attempt(async () => {
            await api("revision", { codigo: n.dataset.report, estado: n.value });
            await panel("Reporte actualizado.");
          })),
      );
    } else if (view === "usuarios") {
      area.innerHTML =
        `<form class="card stack">${fields}<label>Rol<select name="rol"><option>editor</option><option>revisor</option><option>admin</option></select></label><button class="btn btn--primary">Crear cuenta</button></form>` +
        state.usuarios
          .map(
            (u) =>
              `<div class="row">${e(u.nombre)} · ${u.rol}${u.nombre === me.nombre ? "" : button(u.nombre, u.activo ? "Desactivar" : "Activar")}</div>`,
          )
          .join("");
      area.querySelector("form").onsubmit = attempt(async (ev) => {
        await api("usuarios", Object.fromEntries(new FormData(ev.target)));
        await panel("Cuenta creada.");
      });
      area.querySelectorAll("[data-key]").forEach(
        (b) =>
          (b.onclick = attempt(async () => {
            const nombre = b.dataset.key;
            await api("estado", { nombre, activo: !state.usuarios.find((u) => u.nombre === nombre).activo });
            await panel();
          })),
      );
    } else {
      const set = rows.filter((x) => x.tipo === view);
      area.innerHTML =
        `<div class="row"><h2 class="h3">${titles[view]}</h2>${me.rol !== "revisor" ? button("nuevo", "Crear registro") : ""}</div>` +
        set
          .map(
            (r) =>
              `<div class="row"><div><b>${e(label(r.datos))}</b><p class="small">${r.accion} · v${r.version} · ${e(r.autor)} · ${r.vigente ? "visible v" + r.vigente : "sin publicar"} ${r.datos.vence && r.datos.vence < fecha() ? "· vencido" : ""}</p></div>${button(r.version, "Revisar")}</div>`,
          )
          .join("");
      area
        .querySelectorAll("[data-key]")
        .forEach(
          (b) => (b.onclick = attempt(() => edit(set.find((r) => String(r.version) === b.dataset.key)))),
        );
    }
    if (message) say(message);
  }
  const horas = (h) => (h || []).map((v) => v.dias.join(",") + " " + v.abre + " " + v.cierra).join("\n");
  const parse = (s) =>
    s.trim()
      ? s
          .trim()
          .split(/\n+/)
          .map((row) => {
            const [dias, abre, cierra] = row.trim().split(/\s+/);
            if (!/^[0-6](,[0-6])*$/.test(dias) || !abre || !cierra)
              throw Error("Revise el formato de las franjas");
            return { dias: dias.split(",").map(Number), abre, cierra };
          })
      : [];
  function field(k, t, v = "", name = k) {
    const list =
      k === "sede"
        ? state.catalogo.ips.filter((i) => i.zonaGrupo === "Itinerante").map((i) => [i.id, i.nombre])
        : k === "situacion"
          ? ["pendiente", "confirmada", "cancelada"].map((s) => [s, s])
          : null;
    if (list)
      return `<label>${t}<select name="${name}">${list.map(([id, l]) => `<option value="${e(id)}" ${id === v ? "selected" : ""}>${e(l)}</option>`).join("")}</select></label>`;
    const value =
      k === "horarios"
        ? horas(Array.isArray(v) ? v : [])
        : Array.isArray(v)
          ? v.join(k === "coords" ? "," : "\n")
          : (v ?? "");
    if (["horarios", "extracto", "requisitos", "desc", "descripcion"].includes(k))
      return `<label>${t}<textarea name="${name}" rows="3">${e(value)}</textarea></label>`;
    return `<label>${t}<input name="${name}" type="${["actualizado", "fecha", "vence"].includes(k) ? "date" : "text"}" value="${e(value)}"></label>`;
  }
  async function edit(r) {
    const d = r?.datos || {},
      c = state.catalogo;
    const revision = me.rol === "revisor";
    const canPublish = r?.accion === "borrador" && r.autor !== me.nombre && me.rol !== "editor";
    const historial = r ? await api("historial/" + view + "/" + r.id) : [];
    const values = { ...d, cierres: d.cierres?.join(", ") };
    const offers =
      view === "ips"
        ? `<fieldset class="stack"><legend>Ofertas por sede</legend>
   <p>Una franja por línea, con domingo 0 y sábado 6. Ejemplo <code>1,2,3,4,5 08:00 16:00</code>. Para la unidad móvil escriba Itinerante en zona general. Solo marque urgencias si su prestación permanente está respaldada.</p>
   <label class="check"><input type="checkbox" name="destacado" ${d.destacado ? "checked" : ""}>Destacar en Inicio</label>
   ${c.servicios
     .map((s) => {
       const o = d.ofertas?.[s.id] || {};
       return `<label class="check"><input type="checkbox" name="serv" value="${s.id}" ${d.servicios?.includes(s.id) ? "checked" : ""}>${e(s.nombre)}</label>
     <div class="fields" ${d.servicios?.includes(s.id) ? "" : "hidden"}>${Object.entries({
       poblacion: "Público",
       canal: "Canal de confirmación",
       requisitos: "Documentos",
       horarios: "Horario del servicio",
       fuente: "Fuente específica HTTPS",
     })
       .map(([k, t]) => field(k, t, o[k], s.id + "_" + k))
       .join("")}</div>`;
     })
     .join("")}</fieldset>`
        : "";
    app.innerHTML = `<div class="actions">${button("volver", "← Volver")}<h2 class="h3">${e(label(d) || titles[view])}</h2></div>
   <form class="card stack"><fieldset class="stack" ${revision ? "disabled" : ""}><legend>Contenido</legend>
   <label>Identificador estable, ej. sede-centro<input required pattern="[a-z0-9\\-]{2,71}" name="id" value="${e(d.id || "")}" ${r ? "readonly" : ""}></label>
   <div class="fields">${Object.entries(campos[view])
     .map(([k, t]) => field(k, t, values[k]))
     .join("")}</div>${offers}
   <h3>Comprobación documental</h3>
   <p>Identifique qué respalda cada documento. Antes de aprobar verifique teléfono, oferta y ubicación. No incluya información clínica o personal.</p>
   <div class="fields">${Object.entries({
     fuente: "Fuente HTTPS",
     campos: "Campos comprobados",
     actualizado: "Fecha de revisión",
     vence: "Próxima revisión",
   })
     .map(([k, t]) => field(k, t, d[k] || (k === "actualizado" ? fecha() : "")))
     .join("")}</div>
   ${revision ? "" : '<button class="btn btn--primary">Guardar borrador</button>'}</fieldset></form>
   <div class="actions">${canPublish ? button("publicado", "Aprobar y publicar") : ""}${r && r.accion !== "archivo" && me.rol !== "editor" ? button("archivo", "Archivar") : ""}</div>
   ${r?.accion === "borrador" ? "<p>La aprobación requiere una cuenta distinta de quien guardó el borrador. Las acciones de revisión se aplican a la versión guardada.</p>" : ""}
   ${historial.map((h) => `<details class="card"><summary>v${h.version} · ${h.accion} · ${e(h.autor)} · ${h.fecha} UTC</summary><pre>${e(JSON.stringify(JSON.parse(h.datos), null, 2))}</pre>${revision ? "" : button(h.version, "Restaurar como borrador")}</details>`).join("")}`;
    scrollTo(0, 0);
    const form = app.querySelector("form");
    form.oninput = () => {
      const pub = app.querySelector("[data-key=publicado]");
      if (pub) {
        pub.disabled = true;
        pub.textContent = "Guarde los cambios antes de revisar";
      }
    };
    form
      .querySelectorAll("[name=serv]")
      .forEach((b) => (b.onchange = () => (b.parentNode.nextElementSibling.hidden = !b.checked)));
    async function save(accion, datos, origen) {
      await api("registros", {
        tipo: view,
        id: r?.id || datos.id,
        accion,
        datos,
        version: r?.version || 0,
        origen,
      });
      await panel("Registro actualizado.");
    }
    form.onsubmit = attempt(async () => {
      const f = new FormData(form),
        obj = {};
      for (const key of [...Object.keys(campos[view]), "id", "fuente", "campos", "actualizado", "vence"])
        obj[key] = f.get(key)?.trim();
      if (view === "ips") {
        obj.destacado = f.has("destacado");
        obj.coords = obj.coords ? obj.coords.split(",").map(Number) : null;
        obj.cierres = obj.cierres.split(/[,\s]+/).filter(Boolean);
        obj.horarios = parse(obj.horarios);
        obj.requisitos = obj.requisitos.split("\n").filter(Boolean);
        obj.servicios = f.getAll("serv");
        obj.urgencias24 = obj.servicios.includes("urgencias-24");
        obj.ofertas = {};
        for (const id of obj.servicios) {
          const o = (obj.ofertas[id] = {});
          for (const k of ["canal", "poblacion", "requisitos", "fuente", "horarios"])
            o[k] = f.get(id + "_" + k).trim();
          o.horarios = parse(o.horarios);
        }
      }
      await save("borrador", obj);
    });
    app.querySelectorAll("[data-key]").forEach(
      (b) =>
        (b.onclick = attempt(async () => {
          const k = b.dataset.key;
          if (k === "volver") return panel();
          if (k === "archivo" && !confirm("¿Retirar este registro del catálogo y conservar su historial?"))
            return;
          if (k === "publicado" && !confirm("¿Revisó las fuentes y desea publicar la versión guardada?"))
            return;
          await save(Number(k) ? "restaurar" : k, undefined, Number(k) || undefined);
        })),
    );
  }
  attempt(start)();
});
