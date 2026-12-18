# Publicar Salud Buenaventura con Render y Supabase

La dirección principal será la HTTPS que asigne Render. GitHub Pages seguirá siendo una copia estática sin cuentas ni envío de reportes. El servidor usa PostgreSQL al recibir DATABASE_URL. Sin esa variable, el arranque local conserva SQLite. El despliegue de Render exige PostgreSQL.

## 1. Preparar Supabase

1. En [Supabase](https://supabase.com/dashboard), cree un proyecto Free dedicado a esta aplicación. Elija una región próxima a Virginia, donde la plantilla ubica el servidor. Guarde la contraseña de PostgreSQL en su gestor de contraseñas.
2. Abra **Connect** y seleccione **Session pooler**. Copie la URI con el host terminado en `.pooler.supabase.com` y el puerto **5432**. Mantenga el usuario completo, incluido el identificador del proyecto. [Guía de conexiones de Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres).
3. Sustituya el marcador de contraseña con sus corchetes por la contraseña de la base. Si contiene caracteres especiales, codifique únicamente esa parte como componente de URL. Por ejemplo, @ se escribe %40 y # se escribe %23. No use un codificador en línea para secretos.
4. Mantenga privado el esquema `salud`. No lo agregue a los esquemas expuestos por la API de Supabase. El servidor crea sus tablas y carga el catálogo inicial una vez. No se importan cuentas ni archivos SQLite locales.

## 2. Publicar el servicio

1. En [Render](https://dashboard.render.com/), vaya a **New → Blueprint**. Autorice el acceso a **Dancenot0/Salud-Buenaventura**. Seleccione la rama **main** y el archivo **render.yaml** de la raíz.
2. Revise que el plan indique un solo Web Service gratuito. Si Render solicita un nombre de Blueprint, puede usar `salud-buenaventura`.
3. En **DATABASE_URL**, pegue la URI completa de Supabase. Confirme el despliegue. La [plantilla de Render](https://render.com/docs/infrastructure-as-code) configura Node, genera ADMIN_SETUP_TOKEN y obtiene la dirección de RENDER_EXTERNAL_URL.
4. Espere a que el servicio figure como **Live**. Abra su dirección y luego `/api/catalogo`. Debe aparecer un documento JSON con las instituciones. La ruta `/healthz` solo confirma que el proceso está activo.
5. El servidor ya incluye la raíz pública Supabase Root 2021 CA para el pooler. Si falla la validación del certificado, descargue el certificado raíz del proyecto según la [guía TLS de Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement), agregue el contenido PEM al servicio en **Environment → DATABASE_CA_CERT** y vuelva a desplegar. Mantenga la verificación TLS habilitada.

## 3. Crear el administrador y probar reportes

Abra el servicio en Render y consulte **Environment → ADMIN_SETUP_TOKEN**. Copie el valor privado, abra `/admin.html` en la web de Render, péguelo en el campo de activación y elija un usuario y una contraseña nueva de al menos 12 caracteres. Una vez creada la cuenta, el código deja de permitir el alta inicial. La aprobación de borradores requiere otra persona.

Abra el directorio en otra ventana, entre en una ficha normal y envíe un reporte de prueba. Anote su código y compruebe que aparece en **Reportes** del panel. Las fichas compartidas conservan la vista de lectura.

## 4. Activar el ingreso ciudadano con Google

1. En [Google Auth Platform](https://console.cloud.google.com/auth/clients) seleccione o cree un proyecto. Si es nuevo, configure el nombre, correo de soporte, público y contactos. En modo de prueba, añada las cuentas de prueba cuando corresponda.
2. Cree o edite un cliente OAuth de tipo **Aplicación web**. En **Orígenes autorizados de JavaScript** añada el origen HTTPS exacto de Render, sin ruta ni barra final. El cliente utiliza el botón de Google con respuesta JavaScript. [Instrucciones de Google](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).
3. En Render, abra **Environment**, agregue **GOOGLE_CLIENT_ID** con el ID que termina en `.apps.googleusercontent.com` y guarde con redespliegue. No hace falta el secreto OAuth. Supabase se usa como base de datos, sin configurar Supabase Auth.
4. Abra **Entrar** en la web pública y pruebe el ingreso y cierre de sesión. El acceso ciudadano no otorga permisos administrativos.

## Operación del piloto

Las cuentas, los reportes y las publicaciones persisten en PostgreSQL. Las sesiones se mantienen en memoria de una sola instancia y caducan al reiniciar. La [instancia gratuita de Render](https://render.com/docs/free) puede tardar en despertar. Los [proyectos gratuitos de Supabase](https://supabase.com/pricing) pueden pausarse por inactividad. Mantenga copias de seguridad y evite introducir información clínica o personal en las pruebas.

Nunca publique la URI de conexión, contraseñas ni códigos de activación en GitHub, chats o capturas de pantalla.
