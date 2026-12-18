// Aplicar la preferencia antes de pintar el primer fondo de la página.
try {
  const tema = localStorage.getItem("sb-theme");
  if (tema === "dark" || tema === "contrast") document.documentElement.dataset.theme = tema;
} catch {}
