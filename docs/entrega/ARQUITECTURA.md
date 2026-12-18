# Arquitectura del piloto 2.0

La instalación se ejecuta en un equipo. Node.js atiende la interfaz y la API en el mismo origen. El navegador presenta las fichas y filtra localmente el catálogo. Solo el servidor escribe en SQLite. El primer arranque crea la base en var y deja el enlace privado de activación para quien configura el equipo.

## Casos de uso

~~~mermaid
flowchart LR
  C[Ciudadanía] --> D(Buscar y comparar sedes)
  C --> G(Consultar trámite o jornada)
  D --> F(Preparar e imprimir visita)
  D --> R(Reportar campo incorrecto)
  E[Editor] --> B(Crear o corregir borrador)
  E --> H(Restaurar versión como borrador)
  H --> B
  R --> V(Revisar reporte y comprobar fuente)
  V --> B
  B --> P(Revisar y publicar)
  T[Revisor] --> P
  T --> A(Archivar)
  M[Administrador] --> U(Gestionar cuentas)
  M --> B
  M --> P
  P --> D
~~~

**Regla editorial.** La cuenta que guarda el borrador no puede aprobarlo, incluso con permisos administrativos. La publicación requiere otra cuenta. Una corrección en preparación conserva la versión pública anterior. Archivar retira el registro. Recuperar una versión histórica genera un borrador nuevo y preserva la secuencia de cambios.

## Modelo lógico

~~~mermaid
erDiagram
  ENTIDAD ||--o{ SEDE : agrupa
  SEDE ||--o{ OFERTA : presta
  SERVICIO ||--o{ OFERTA : describe
  OFERTA ||--o{ HORARIO : programa
  OFERTA ||--o{ EVIDENCIA : acredita
  SEDE ||--o{ JORNADA : visita
  SEDE ||--o{ REPORTE : recibe
  REGISTRO ||--|{ VERSION : conserva
  VERSION ||--o{ EVIDENCIA : documenta
  USUARIO o|--o{ VERSION : firma
~~~

Los cuatro tipos de registro editorial son sedes (ips), servicios, jornadas y avisos. En una sede, cada clave de ofertas corresponde al identificador de un servicio. Se documentan las franjas, cierres, requisitos, canales y fuentes. Las jornadas referencian una unidad itinerante. Las fechas operativas usan America/Bogota. La marca temporal del historial usa UTC. Las guías y rutas informativas se mantienen en el código y se versionan con Git.

## Persistencia real

~~~mermaid
erDiagram
  usuarios {
    TEXT nombre PK
    TEXT rol
    TEXT clave
    INTEGER activo
  }
  registros {
    TEXT tipo PK
    TEXT id PK
    INTEGER cabeza FK
    INTEGER vigente FK
  }
  historial {
    INTEGER version PK
    TEXT tipo
    TEXT id
    TEXT accion
    TEXT autor
    TEXT fecha
    TEXT datos
  }
  reportes {
    TEXT codigo PK
    TEXT sede
    TEXT campo
    TEXT estado
    TEXT fecha
    TEXT responsable
  }
  historial ||--o| registros : cabeza
  historial o|--o| registros : vigente
~~~

[001.sql](../../server/001.sql) crea cuatro tablas. Las únicas claves externas físicas son los punteros al historial. El autor inicial es «documentación». La aplicación comprueba los demás vínculos. Los reportes conservan la identificación de la sede incluso tras su archivo. Cada versión contiene un documento JSON completo. Las vistas publicados, sedes, entidades, servicios, ofertas, horarios y revisiones permiten consultar el modelo. La entidad se agrupa por nombre. Si se integran varios prestadores con nombres similares, conviene migrar a identificadores institucionales únicos antes de importar en lote.

[db.mjs](../../server/db.mjs) inicia una transacción de escritura, compara la versión recibida con cabeza y responde con 409 si alguien ya la cambió. En ese caso hay que recargar y conciliar los cambios. Se comprueban rol, acción, fuentes, vigencia y relaciones según [validar.mjs](../../server/validar.mjs). Cada operación añade una versión y mueve los punteros correspondientes. Solo vigente alimenta el catálogo. El historial es acumulativo por diseño de aplicación. Una persona con permisos directos sobre el archivo podría modificarlo.

## Interfaces

Todas las rutas siguientes tienen el prefijo /api. Consulte [app.mjs](../../server/app.mjs) y [la prueba de integración](../../tests/api.test.mjs).

| Acceso | Método y ruta | Uso |
|---|---|---|
| Público | GET /catalogo, GET /qr/:id | Catálogo vigente y enlace PNG a una ficha. Parámetro opcional serv |
| Público | POST /reportes | Sede y categoría cerrada del error. Devuelve código |
| Acceso | GET /sesion, POST /login, POST /salir | Estado, autenticación y cierre |
| Activación o administrador | POST /usuarios | Primera cuenta mediante enlace privado y altas posteriores |
| Administrador | POST /estado | Activar o desactivar otra cuenta |
| Equipo | GET /panel, GET /historial/:tipo/:id | Bandejas e historial |
| Equipo | POST /registros, POST /revision | Acción sobre un registro según rol y gestión de reportes |

## Operación y privacidad

- La primera migración configura user_version en 1 e importa la semilla de [datos.js](../../js/data/datos.js). Reiniciar conserva las ediciones. Cambiar la semilla no modifica bases existentes. Para futuras migraciones, respaldar, comprobar user_version, aplicar el siguiente SQL en una transacción y probar la actualización sobre una copia.
- Para respaldar, detener el proceso con Ctrl+C y copiar la carpeta var completa a almacenamiento privado con acceso restringido. SQLite usa WAL. Conservar juntos la base y sus archivos auxiliares si existen. Para recuperar, cerrar la aplicación, conservar aparte la instalación actual y probar la copia en otro directorio con la misma versión. Verificar acceso, catálogo e historial antes de sustituir datos.
- Las claves se derivan con scrypt y sal aleatoria. Las sesiones viven cuatro horas en memoria con cookie HttpOnly y SameSite Strict. Se comprueban origen, host, formato JSON y permisos. Hay límites de solicitudes para acceso y reportes. La aplicación solo sirve recursos seleccionados. No compartir var, las credenciales ni el enlace inicial.
- [sw.js](../../sw.js) intenta la red primero y usa una lista de recursos para la interfaz pública. El panel y la API quedan fuera de esa caché. El catálogo público se guarda por separado hasta siete días. En un equipo compartido, cerrar sesión y borrar los datos del sitio tras la práctica.
- Se solicita cartografía externa al abrir el mapa. La voz depende del navegador y puede usar un proveedor externo. Evitar ingresar datos personales. El orientador usa reglas locales. No hay registro de pacientes.
- PORT permite cambiar el puerto. PUBLIC_URL cambia el destino de los QR. El proceso escucha en 127.0.0.1 y verifica el origen local. Para desplegar en red se requiere adaptar el origen autorizado, configurar HTTPS, cookies seguras, acceso editorial, respaldos, supervisión y revisión institucional. Cambiar PUBLIC_URL por sí solo no habilita la consulta desde otro dispositivo.
