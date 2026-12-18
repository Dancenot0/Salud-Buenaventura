# Manual ciudadano y editorial

## Consultar un servicio

1. Abra **Inicio**. Busque por trámite, sigla, servicio, sede o barrio. Si su navegador ofrece **Buscar por voz**, decida si autoriza al proveedor de voz a procesar el audio. Evite mencionar nombres de pacientes o documentos.
2. En **Directorio** abra **Filtros** y elija zona, tipo o servicio. Los filtros estructurados se conservan en el enlace. El texto libre se elimina de la URL al cargar el directorio. Pulse **Limpiar** para retirar los filtros.
3. La etiqueta **Fuente parcial** significa que solo se documentaron los campos indicados. **Verificado** significa que el equipo editorial aprobó la ficha y sigue dentro del plazo de revisión. No garantiza disponibilidad. **Ejemplo académico** identifica una simulación sin contactos de la sede.
4. Marque **Comparar** en dos fichas y revise el resumen sobre los resultados. Borre la selección antes de elegir otras dos. En el mapa solo aparecen ubicaciones con coordenadas revisadas. Abrirlo descarga imágenes externas.
5. Abra una ficha y elija el servicio en **Antes de salir**. Revise documentos, horario, cierres, canal y fecha. Puede imprimir, guardar en PDF desde el navegador, descargar texto o compartir el enlace. Los QR del piloto apuntan al servidor local.
6. Para informar un error, seleccione el campo afectado y pulse **Enviar reporte**. Conserve el código que se muestra. Se requiere conexión. No se solicitan datos clínicos.

**Ejercicio académico.** Abra [la muestra](http://127.0.0.1:3000/servicios.html?demo=1), escriba «odontologia» y compruebe los cinco resultados. Al salir se vuelve al catálogo documental. No utilice ejemplos como destinos asistenciales.

## Trámites, viajes rurales y conectividad

**Trámites** ofrece nueve guías. Seleccione una para abrir sus pasos y siga el enlace institucional. El orientador local conduce a guías y a fichas aprobadas. No analiza síntomas.

En **Agenda fluvial** elija río, comunidad, fecha inicial y estado. Confirme la parada antes de viajar. Una jornada pendiente, cancelada o sin registrar no acredita atención en la comunidad. El sistema no recomienda rutas fluviales por distancia en línea recta.

Tras la primera carga completa con conexión, el navegador compatible guarda la interfaz y la última copia pública. La fecha y la versión se ven al pie. Sin red la copia dura hasta siete días. Una jornada puede haber cambiado. Al restablecerse la conexión la pantalla se actualiza. Si se borraron los datos del navegador o el servidor cambió de puerto, vuelva a abrir el sitio conectado.

En una emergencia use el acceso **Urgencias**. La página ofrece el enlace telefónico aunque los scripts estén desactivados. Durante ejercicios académicos nunca marque números reales.

## Configurar el equipo editorial

1. Con el servidor activo, abra en su navegador la dirección completa de **var/activar.txt**. Es privada y deja de servir una vez creada la cuenta. Elija usuario y una contraseña personal de al menos 12 caracteres.
2. En **Usuarios**, cree una cuenta de editor y otra de revisor para personas diferentes. El administrador puede desactivar cuentas ajenas. Las sesiones terminan tras cuatro horas o al reiniciar el servidor.
3. El editor entra en **Sedes → Crear registro** o **Revisar**. El identificador es permanente. Use solo letras minúsculas sin tilde, números y guiones. Ejemplo de formato de horario de lunes a viernes, con dos franjas separadas por un salto de línea.

~~~text
1,2,3,4,5 08:00 12:00
1,2,3,4,5 14:00 17:00
~~~

4. El domingo es 0. Registre las franjas en orden. Use fechas de cierre en formato AAAA-MM-DD. Para una unidad móvil escriba **Itinerante** como zona general. Los teléfonos de sede se escriben con +57 y diez dígitos.
5. En **Ofertas por sede** marque cada servicio y complete público, canal, requisitos, horarios y fuente específica. La oferta de urgencias permanentes requiere evidencia expresa. Registre coordenadas únicamente si se comprobó la sede exacta.
6. Indique qué campos acredita cada documento, su enlace HTTPS, fecha de comprobación y próxima revisión. Guarde el borrador. La versión anterior permanece visible.
7. El revisor abre el registro, comprueba las fuentes y elige **Aprobar y publicar**. No puede aprobar quien guardó esa versión. Si hay errores, pida al editor que los corrija. Use **Archivar** para retirar la publicación. Desde una versión histórica el editor puede restaurar un borrador que requerirá nueva aprobación.
8. Para **Jornadas** elija la unidad itinerante, el río, la comunidad y la fecha. Ante una cancelación edite el mismo registro, cambie su estado y solicite revisión inmediata. Mantenga la cancelación visible hasta la fecha prevista. **Avisos** usa fechas de publicación y retiro.
9. En **Reportes** revise el código, la sede y el campo. Cambie el estado a revisión y resuélvalo solo tras documentar la verificación. El cambio de estado no modifica la ficha.

## Accesos visuales

[Inicio móvil](inicio.png) · [Resultados](movil.png) · [Preparación de visita](ficha.png) · [Agenda](agenda.png) · [Sustentación](sustentacion.png)
