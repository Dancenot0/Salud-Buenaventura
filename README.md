# Salud Buenaventura 2.0

Piloto académico de orientación para el Distrito de Buenaventura. La consulta ciudadana es abierta. La edición exige una cuenta. No agenda citas, gestiona historias clínicas ni confirma cupos. Los datos iniciales son referencias parciales y ejemplos separados.

## Publicación en internet

[Guía de Render, Supabase y acceso con Google](docs/DESPLIEGUE.md). La plantilla [render.yaml](render.yaml) crea un servicio web gratuito.

## Inicio local

En Windows, abra [Iniciar.cmd](Iniciar.cmd) y mantenga abierta la ventana. En el primer uso instalará las dependencias si faltan. Abra la dirección que aparece en la consola.

Para iniciar manualmente, el proyecto requiere Node.js 24.15 o posterior de la rama 24. Desde la raíz del proyecto ejecute

~~~sh
npm ci
npm start
~~~

Abra [Inicio](http://127.0.0.1:3000/), [muestra académica](http://127.0.0.1:3000/servicios.html?demo=1), [agenda fluvial](http://127.0.0.1:3000/agenda.html) o [sustentación](http://127.0.0.1:3000/proyecto.html#sustentacion). La primera ejecución inicializa SQLite. Para crear su primera cuenta, copie en el navegador la URL privada de **var/activar.txt**. Se renueva al reiniciar mientras no haya usuarios. Después use el [panel](http://127.0.0.1:3000/admin.html).

En Windows se puede usar npm.cmd. Cierre con Ctrl+C en la terminal del servidor. Los cambios de JS o CSS y del servidor se incorporan al reiniciar. El contenido editorial se publica sin reinicio. Un servidor de archivos genérico no proporciona la API. Abrir archivos con doble clic solo sirve para inspección estática.

## Qué incluye

- Buscador local con sugerencias, siglas, sinónimos, tolerancia a tildes y errores, entrada por voz opcional y orientador basado en reglas.
- Fichas por sede y oferta, comparador, selección de servicio, impresión, descarga de texto, QR, reportes, guías y emergencia con enlace HTML.
- Mapa de Leaflet bajo demanda con cartografía OpenStreetMap, agenda y copia del catálogo para consultas sin conexión.
- Temas claro, oscuro y contraste. Experiencia móvil y navegación por teclado.
- Express, SQLite integrado en Node, compresión HTTP, minificación con esbuild al iniciar, revisión independiente e historial.

## Documentos de entrega

- [Manual ciudadano y editorial](docs/entrega/MANUAL.md)
- [Diseño técnico, base de datos y casos de uso](docs/entrega/ARQUITECTURA.md)
- [Pruebas, cambios y evaluación de campo](docs/entrega/VALIDACION.md)
- [Registro para pruebas de usabilidad](docs/entrega/usabilidad.csv)
- [especificación de diseño](docs/BIBLIA.md)

## Verificación

Con Chrome instalado, ejecute desde la raíz

~~~sh
npm ci --prefix tools
npm test
npm run ui
node tools/piloto.mjs
~~~

La integración continua se define en .github/workflows/qa.yml. Las pruebas de API y navegador crean bases aisladas en el directorio temporal del equipo. El servidor de desarrollo escucha únicamente en 127.0.0.1. La carpeta var contiene información privada. No la incluya en entregas, servidores estáticos o repositorios.

## Registro ciudadano con Google

La consulta sigue abierta. Al pulsar Entrar con la integración habilitada se carga Google Identity Services y se ofrece continuar con Google. En la primera autenticación se crea una cuenta ciudadana. En las siguientes se recupera la misma. El acceso administrativo es independiente.

1. Entre en [Google Cloud](https://console.cloud.google.com/auth/clients) con la cuenta responsable del proyecto y cree o seleccione un proyecto.
2. En Google Auth Platform complete la información de marca, correo de soporte y audiencia. Para cuentas personales seleccione audiencia externa y añada cuentas de prueba si la consola lo requiere.
3. En Clientes elija Crear cliente y Aplicación web. Añada los orígenes JavaScript autorizados http://localhost y http://localhost:3000 en líneas separadas. Se usa el botón con ventana emergente y callback de JavaScript.
4. Copie únicamente el ID público terminado en .apps.googleusercontent.com. Ejecute [Configurar-Google.cmd](Configurar-Google.cmd) y péguelo. El asistente guarda GOOGLE_CLIENT_ID en .env local. No necesita secreto de cliente.
5. Detenga el servidor anterior, abra Iniciar.cmd y use [localhost](http://localhost:3000/). Pulse Entrar. Compruebe el alta, el cierre de sesión, el segundo acceso y la eliminación con una cuenta de prueba. Para otro puerto registre el origen correspondiente.

El servidor verifica la firma del token, emisor, destinatario, vigencia y reto de la sesión. La tabla ciudadanos se crea al iniciar y guarda la huella del identificador de Google y la fecha de alta. El nombre de pila vive en memoria hasta cerrar sesión o vencer el acceso de cuatro horas. Eliminar la cuenta borra su fila y cierra sus sesiones locales. Los permisos concedidos a Google se gestionan desde la cuenta de Google. Antes de abrir el servicio al público revise el aviso de privacidad y el tratamiento de datos.

[Configuración oficial de Google](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) · [Validación de identidad](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)
