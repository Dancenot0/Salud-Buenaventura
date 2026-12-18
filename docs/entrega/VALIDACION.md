# Entrega y validación del piloto 2.0

14 de diciembre de 2026 · Buenaventura

Para presentar el producto utilice [las capturas actuales](MANUAL.md#accesos-visuales) y el [recorrido interactivo](http://127.0.0.1:3000/proyecto.html#sustentacion).

## Trabajo por fase técnica

| Fase | Corrección o funcionalidad | Cómo comprobarla |
|---|---|---|
| 1 | Aislamiento de la muestra, urgencias informativas, horarios, búsquedas y filtros | Abrir la clínica de ejemplo y comprobar que su ficha carece de enlaces de contacto. Comparar ambas grafías de odontología |
| 2 | Interfaz móvil, navegación y contraste | Cambiar tema, abrir el menú a 320 px, pulsar Escape y verificar el retorno del foco |
| 3 | API y base versionada | Crear un borrador en una base de prueba. Confirmar que sigue oculto y que la publicación persiste tras reiniciar |
| 4 | Panel, permisos y reportes | Rechazar la aprobación propia. Publicar con otra cuenta, recibir un reporte, archivar y restaurar como borrador |
| 5 | Preparación de visita, comparación, mapa, voz, orientador, QR y agenda sin conexión | Usar la muestra, consultar una guía y abrir una agenda de prueba desconectada. Reconectar tras una cancelación |
| 6 | Optimización, pruebas, documentación y sustentación | Ejecutar los comandos del README y abrir el recorrido de siete pasos |

La formulación académica organiza el trabajo en cuatro fases. La investigación inicial cuenta con revisión documental y un protocolo pendiente de aplicación. El análisis dispone de [casos y modelo](ARQUITECTURA.md). El desarrollo corresponde a las entregas técnicas 1 a 5. La cuarta fase académica dispone de pruebas de software y material de sustentación. Quedan pendientes la evaluación humana, las correcciones que de ella surjan y la sustentación ante la institución.

## Antes y después

La columna inicial reproduce las mediciones de la auditoría complementaria. El límite final de la prueba de ancho admite 1 px de redondeo.

| Incidencia | Antes | Después en el piloto |
|---|---|---|
| Ancho del documento con pantalla de 320 px | Inicio 418, directorio 440, detalle 414, trámites 320, urgencias 379, proyecto 339, diseño 647 | Las siete vistas, la agenda y el acceso al panel pasan la comprobación |
| Búsqueda sin tilde en la muestra | odontologia y vacunacion daban 0 | 5 y 10, iguales con tilde |
| Filtros por clic | Seis botones sin efecto | Vacunación 10, odontología 5, laboratorio 6, salud mental 2, materna 4, afiliación 3 |
| Accesibilidad automática en escritorio | Problemas de contraste e interacción anidada | Sin infracciones detectadas en las nueve vistas y tres temas ensayados |
| Oferta itinerante | Podía sugerir atención sin parada confirmada | Regla de fecha y confirmación, cancelación visible al reconectar |
| Edición | Cambios manuales en el código | Borrador, publicación independiente, archivo, recuperación e historial persistente |

**Pruebas locales ejecutadas.** Consulte [las instrucciones](../../README.md#verificación). El flujo automatizado está definido en [qa.yml](../../.github/workflows/qa.yml). No se ejecutó en un repositorio remoto.

- npm test. Cuatro pruebas de Node para integración y reglas, validación de datos, comprobación de enlaces internos y 15 escenarios jsdom. Incluye cambio de día, franjas, cierres, escritura con versión desactualizada, falta de fuente y fechas imposibles.
- npm run ui. Playwright en Chrome con zona de Madrid y movimiento reducido, alturas de 850 px y anchos de 320, 360, 390, 430, 768 y 1366 px. Axe a 1366 px con wcag2a, wcag2aa, wcag21aa y wcag22aa en temas claro, oscuro y contraste. Comprobaciones adicionales de teclado, filtros y enlaces de ejemplo.
- node tools/piloto.mjs. Pantalla de 390 px y base temporal. Alta de cuentas, revisión de jornada, comparación, mapa con imágenes simuladas, QR PNG de 320 px, reporte, orientación por reglas y publicación de una cancelación mientras el navegador estaba desconectado.
- npm audit --omit=dev. Sin alertas conocidas en las dependencias de ejecución consultadas en esta revisión.

**Rendimiento.** Se midieron 64.408 bytes CSS y 98.904 bytes de JavaScript propio minificado antes de compresión HTTP, sumando hojas de estilo y scripts de core, data y pages. Se excluyen dependencias y service worker. Ambos quedan dentro de los presupuestos de 90 y 120 KB. Las cifras iniciales de la otra auditoría corresponden a archivos sin minificar. Para estimar el tiempo real de carga aún se requiere medir por ruta en un Android de gama baja y una conexión limitada.

**Límites.** Faltan lector de pantalla, dispositivos físicos, reconocimiento de voz con micrófono, disponibilidad del proveedor de mapas, lectura de QR desde otro equipo y pruebas de campo. No se hicieron llamadas ni se enviaron mensajes. Las comprobaciones automatizadas cubren los estados seleccionados, sin certificar conformidad integral, pertinencia sanitaria ni seguridad de un despliegue público.

## Cobertura de la información

Las 18 fichas ilustrativas se consultan en [la muestra](http://127.0.0.1:3000/servicios.html?demo=1). El catálogo inicial tiene tres referencias parciales y cero sedes plenamente verificadas. No hay jornadas confirmadas ni coordenadas acreditadas cargadas. La fecha interna de próxima revisión de las referencias iniciales es el 14 de enero de 2027. Es un plazo de trabajo fijado para el piloto.

| Fuente consultada | Alcance documental |
|---|---|
| [Alcaldía, entidades descentralizadas](https://www.buenaventura.gov.co/articulos/entidades-descentralizadas-del-distrito) | Nombre y dirección de la sede de El Jorge |
| [Directorio distrital](https://www.buenaventura.gov.co/images/multimedia/20260513_secretarios_y_dependencias__actualizado.pdf#page=1) | Entidad y correo de la Secretaría |
| [Ministerio de Salud, misión fluvial](https://www.minsalud.gov.co/Comunicaciones/noticias/2026/Paginas/Buque-Hospital-Benkos-Bioho-inicia-su-segunda-mision.aspx) | Actividad anterior del buque. La agenda futura requiere confirmación independiente |
| [Policía Nacional](https://www.policia.gov.co/sites/default/files/2026-03/Portafolio_de_Servicios_Policia_Nacional.pdf#page=27) y [Supersalud](https://docs.supersalud.gov.co/PortalWeb/planeacion/AdministracionSIG/RLMN01.pdf#page=22) | Referencias de canales de orientación |
| [Decreto 780, artículo 2.1.7.4](https://www2.minsalud.gov.co/Normatividad_Nuevo/Decreto%200780%20de%202016.pdf#page=36) | Referencia para la guía de traslado de EPS |

Antes de publicar, priorizar la verificación de acceso rural, urgencias y teléfonos. Comprobar con cada institución la ubicación, el servicio, el horario, la población, las excepciones y el canal. Registrar fuentes y plazos por oferta. Solicitar revisión institucional de las rutas. Para medir cobertura, delimitar primero el conjunto de sedes objetivo y calcular cuántas tienen información aprobada vigente sobre ese total.

## Evaluación con participantes pendiente

Propuesta formativa de dos rondas de cinco personas adultas cada una, con participación urbana y rural, distinta experiencia digital y conectividad. Evitar combinaciones de datos que permitan identificar a alguien. Preparar una instalación de ejercicios separada de la base operativa. Cargar únicamente escenarios ficticios controlados para la sesión. No pedir documentos ni historias personales.

**Invitación verbal sugerida.** «Queremos observar qué tan fácil es utilizar este prototipo. La participación es voluntaria y puedes detenerte cuando quieras. Usaremos casos inventados. Anotaremos tiempos y dificultades sin tu nombre y sin grabarte. ¿Aceptas participar?». Iniciar solo si acepta. Permitir omitir tareas.

1. Preguntar cómo suele comprobar una visita y qué información le cuesta encontrar. Resumir las barreras sin anotar situaciones clínicas.
2. Solicitar una búsqueda sin tilde, comparar dos ejemplos y explicar si los contactos son reales.
3. Elegir un trámite, localizar los documentos y el canal de confirmación. Pedir que señale los datos aún pendientes antes de viajar.
4. Consultar una comunidad con jornada pendiente. Después, usar una copia sin red, reconectar e interpretar una cancelación. Pedir que indique la vigencia de la copia.
5. Localizar la opción de urgencias sin iniciar una llamada. Preguntar qué cambiaría y solicitar satisfacción por tarea entre 1 y 5.

Guardar una fila por tarea en [usabilidad.csv](usabilidad.csv). Asignar códigos aleatorios sin tabla de nombres. Medir desde la lectura de la consigna hasta terminar o abandonar. Contar éxito sin ayuda solo si identifica correctamente el resultado y su vigencia sin intervención. Marcar las variables no aplicables como NA. Separar el porcentaje de éxito, la mediana de tiempo de quienes concluyen, los errores y la distribución de satisfacción. Informar siempre numerador y denominador.

Como criterio propuesto, investigar toda tarea con menos de cuatro éxitos de cinco. Tratar como bloqueo cualquier confusión de una simulación con atención real o de una cancelación con disponibilidad. Corregir y repetir con las mismas consignas en la segunda ronda. Registrar cambios y resultados por separado. No extrapolar a la población del Distrito ni atribuir ahorro de desplazamientos sin seguimiento.

## Guion para la sustentación

Dedique un minuto a explicar el problema de desplazarse con información incompleta. Muestre la búsqueda y la comparación en la muestra. Cambie al catálogo documental y explique el alcance de una fuente parcial. Abra la guía y la agenda. Muestre con dos cuentas de prueba el paso de borrador a publicación. Cierre con los resultados automatizados y la evaluación de campo pendiente. La [presentación integrada](http://127.0.0.1:3000/proyecto.html#sustentacion) incluye accesos directos para cada paso.
