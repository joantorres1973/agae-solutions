# Plan de corrección: Persistencia y Seguridad (AGAE360+)

> Creado: 02/12/2026 a partir de la revisión del bug "los trabajadores de la empresa `prueba 2` desaparecen al refrescar".
> Marca cada punto con `[x]` cuando esté hecho y probado.

## Diagnóstico (resumen)

| # | Causa | Dónde |
|---|-------|-------|
| A | `normalizeNitKey` deja solo los dígitos: `"prueba2"` → `"2"`, `"empresa2"` → `"2"`. Se **guarda** con `organization.nit` y se **lee** con `user.nit \|\| user.usuario` → llaves distintas, y empresas distintas comparten la llave `"2"`. | `src/lib/characterization-draft.ts` (`normalizeNitKey`), `src/lib/store.tsx` (efectos de guardado y restauración) |
| B | El servidor hace leer → fusionar → escribir **sin bloqueo**; varios POST simultáneos (workers / organización / plan anual) se pisan y se pierden trabajadores. | `public/api/estado-empresa.php` |
| C | SQLite en `/tmp` (se borra / puede ser distinto por proceso). Si SQLite falla al escribir, el archivo sí se guarda pero la lectura devuelve la fila vieja de SQLite. | `public/api/estado-empresa.php` (`obtenerConexionSql`) |
| D | `estado-empresa.php` y otros endpoints **no tienen autenticación**: cualquiera con un NIT puede leer o borrar los datos de una empresa (Ley 1581 de habeas data). | `public/api/*.php` |

## Pasos

### 1. Unificar la llave de empresa (causa A)
- [x] `normalizeNitKey`: extraer solo dígitos **únicamente** si el valor tiene forma de NIT (dígitos, puntos, guiones, espacios). `"prueba2"` debe quedar `"prueba2"`.
- [x] Una sola función para la llave de la sesión, usada igual al guardar y al leer (`getSessionTenantKey` / `resolveTenantSaveKey`).
- [x] Al restaurar: si la llave nueva no tiene datos, buscar también en las llaves anteriores (NIT de la organización y la llave antigua por dígitos) y migrar a la nueva solo si se confirma que son de la misma empresa (`fetchTenantCloudStateWithLegacy`).
- [x] Probar en el servidor (no hay PHP local): crear un trabajador en `prueba2` → F5 → el trabajador sigue ahí. Revisar en la consola si aparece `[AGAE] Migrando datos...`.
- [x] Cuentas **sin NIT**: los enlaces públicos (Aula Virtual, elecciones COPASST/CCL, encuesta sociodemográfica) y la sincronización de elecciones usan `publicLinkTenantKey()` (`qr-reports-storage.ts`): la misma llave con la que la empresa guarda sus datos. Antes llevaban el NIT de la organización y no encontraban la empresa (y la sincronización de la elección respondía 403). Para cuentas con NIT no cambia nada. `src/lib/tenant-key.ts` contiene la llave sin dependencias; `tests/api/llave.test.mjs` verifica que navegador y servidor calculan la misma.
- [ ] Limitación conocida: en empresas **sin NIT**, un usuario adicional (p. ej. `juan`) tiene su propia llave y no ve los datos de la cuenta principal. Solución: registrar el NIT de la empresa en la cuenta, o asociar usuarios adicionales a la llave de la cuenta principal en `data-usuarios-clientes.php`.

### 2. Servidor sin choques (causas B y C)
- [x] Almacenamiento compartido en `public/api/lib-estado-tenants.php`, usado por `estado-empresa.php` y `admin-master.php` (antes cada uno tenía su propia copia).
- [x] Bloqueo exclusivo (`flock`) por empresa alrededor de leer-fusionar-escribir, en cliente y Super-Admin (reiniciar BD, módulos, datos de empresa). Si no se obtiene en 20 s, responde 503 y el cliente reintenta.
- [x] Escritura atómica (temporal + `rename`) y `JSON_INVALID_UTF8_SUBSTITUTE` para que un carácter raro no impida guardar.
- [x] **Decisión:** en lugar de mover SQLite, se dejó de escribir en ella (en NFS se corrompe; en `/tmp` se borra). El archivo por empresa es la fuente de verdad y MySQL es opcional (`config-db.php`). La SQLite vieja de `/tmp` solo se lee y se borra (migración sin pérdida). Por eso el punto "activar WAL" ya no aplica.
- [x] Leer siempre la versión **más reciente** entre archivo, MySQL y SQLite vieja.
- [x] Respaldos rotativos en `tenants/respaldos/` (1 cada 15 min como máximo, últimos 10 por empresa).
- [x] Cliente: los envíos de una pestaña salen en fila y en orden (`pushTenantCloudState`), con reintento ante 503.
- [x] Probado con PHP 8.2 real (WebAssembly): fusión, protección de `workers: []`, respaldos, migración desde SQLite, listar y eliminar sin "revivir". **No verificable localmente:** que `flock` bloquee de verdad (en WASM no hace nada); en Linux/DonWeb sí funciona.
- [x] Después de subir: confirmar en el servidor que se crean `api/tenants/tenant_*.lock` y `api/tenants/respaldos/`.

### 3. Autenticación de la API (causa D)

**3a. Sesión y estado de empresa (hecho, commit `82d35ea`, falta subir)**
- [x] `lib-auth-sesion.php`: token firmado HMAC de tipo `sesion` (8 h) con la llave de la empresa. Los tokens de enlace (`enlace`) y de Super-Admin ya no son intercambiables con los de sesión.
- [x] `auth.php ?accion=sesion` solo entrega datos y renueva token si el que pregunta tiene token o cookie válidos de **esa misma** cuenta (antes bastaba con enviar `?usuario=...` para obtener un token de cualquier empresa).
- [x] `estado-empresa.php`: exige token; 401 sin sesión, 403 si se pide otra empresa. Nueva acción pública `aula_publica` que solo devuelve nombre/logo y cursos publicados.
- [x] Corregida toma de control de cuentas: `registrar_cliente` y `enviar_credenciales` ya no sobrescriben una cuenta existente sin sesión de esa empresa o token de Super-Admin (409 `CUENTA_EXISTENTE`). `recuperar_clave` envía el enlace solo al correo registrado y nunca lo devuelve al navegador (salvo al Super-Admin).
- [x] Un usuario adicional (ej. `juan`) ya no reemplaza la cuenta `admin.<NIT>` de la empresa.
- [x] El inicio de sesión ya no acepta la clave guardada en el navegador si el servidor la rechaza.
- [x] Un POST de cliente ya no puede quitar la marca de "cuenta eliminada" del superadmin.
- [x] Cliente: envía `Authorization` + `X-Auth-Token` (`src/lib/auth-token.ts`); ante 401 cierra la sesión y avisa "Tu sesión expiró".
- [x] Probado con PHP 8.2 real (WebAssembly): 30 casos (tokens alterados, otra empresa, NIT ajeno, enlaces, aula pública).

**Efectos al subir 3a**
- Todas las sesiones abiertas se cierran una vez (los tokens viejos no tienen tipo) → todos vuelven a iniciar sesión.
- Re-registrar un NIT que ya tiene cuenta (asistente/checkout) da 409: el cliente debe usar "¿Olvidaste tu contraseña?".
- El enlace copiable de restablecer clave solo lo ve el Super-Admin.

**3b. Resto de endpoints (hecho, commit `e98db18`, falta subir)**
- [x] **Fuga de datos a internet:** perfiles sociodemográficos (cédula, salud), encuestas e inspecciones se publicaban en temas **públicos** de `ntfy.sh` que cualquiera podía leer. Se eliminó ese "relay" por completo.
- [x] `lib-modulos.php`: control común. Formularios públicos (QR, enlaces) solo **crean** registros; listar, modificar, limpiar y administrar exigen la sesión de la empresa dueña o el Super-Admin.
- [x] `reportes.php`: `listar` exige sesión (antes `tenant=default` devolvía los reportes de **todas** las empresas). Un anónimo ya no reemplaza reportes existentes; el mismo consecutivo desde dos celulares ya no borra uno.
- [x] `sociodemografico.php`: `listar`/`limpiar` con sesión y solo de la propia empresa; la actualización por cédula ya no cruza empresas.
- [x] `encuestas.php`: `limpiar` sin empresa borraba las respuestas de **todas**; las preguntas eran globales. Ahora preguntas y respuestas son por empresa y el enlace de la encuesta lleva `?nit=`.
- [x] `inspecciones.php`: `listar`/`programar` con sesión; `obtener` exige la empresa del enlace; el celular no puede reemplazar una inspección ya REALIZADA; los códigos de hallazgo ya no chocan entre empresas.
- [x] `copasst.php`: `sync_election` y `get_admin_sync` (padrón con cédulas, votos) solo la empresa dueña. Antes, cualquiera con el enlace de votación podía reiniciar la elección. Escrituras con bloqueo (votos simultáneos se perdían).
- [x] `sugerencias.php`: el historial de cada cliente sale de su sesión; ver todas y responder solo Super-Admin.
- [x] `ia-gemini.php`: `consultar` exige sesión (antes cualquiera en internet gastaba la API Key); el token de sesión ya no se acepta como Super-Admin.
- [x] `auth-email.php`: `notificar_reunion_copasst` y `enviar_ticket_compras` exigen sesión; `confirmar_cambio` solo avisa al correo registrado y escapa el HTML (servían para enviar correos falsos desde el dominio de AGAE).
- [x] Escrituras con bloqueo + escritura atómica, y límite de registros **por empresa** (antes era global: una empresa con muchos registros borraba los de otras).
- [x] Probado con PHP 8.2 real (WebAssembly): 51 casos + los 30 de 3a.

**Efectos al subir 3b**
- Los enlaces de encuesta de eficacia ya compartidos (sin `?nit=`) siguen funcionando, pero esas respuestas quedan sin empresa: **volver a compartir el enlace nuevo** desde el módulo de Comunicación.
- Registros viejos guardados con llave `default` o con la llave antigua por dígitos (ej. `"2"`) solo los ve el Super-Admin.
- En cuentas sin NIT, la administración de elecciones COPASST/CCL puede responder 403 si la organización usa un NIT distinto al de la cuenta.

**3c. Pagos, archivos y catálogo normativo (hecho, commit `23900dc`, falta subir)**
- [x] `wompi.php`: `confirmar_pago` aceptaba el estado `APPROVED` y el NIT que enviaba el navegador: cualquiera podía marcar como pagada (y **desbloquear**) cualquier empresa. Ahora solo cuenta lo que responde la API de Wompi, y el NIT sale de la referencia firmada por el servidor.
- [x] `wompi.php`: el webhook aceptaba eventos sin firma. Ahora la firma es obligatoria (requiere configurar el *secreto de eventos* en el Super-Admin).
- [x] Modo SIMULADO (sin llaves de Wompi): ya no activa ni desbloquea cuentas. La pantalla de cuenta bloqueada pide contactar a soporte.
- [x] `archivos.php`: subir exige sesión y el archivo va siempre a la carpeta de la empresa de la sesión; nombre con 32 caracteres aleatorios.
- [x] `normatividad-oficial.php`: agregar normas al catálogo central (lo ven todas las empresas) solo Super-Admin; enlaces solo `http(s)`.
- [x] Probado con PHP 8.2 real: 7 casos de Wompi + 4 de archivos/normas, y se repitieron los 81 anteriores.

**3d. Votación con código por correo y precio en el servidor (hecho, falta subir)**
- [x] Votación COPASST/CCL: votar exige un código de 6 dígitos enviado al correo registrado del trabajador (SMTP de AGAE, `lib-correo.php`). Se eliminó el voto solo con cédula (`cast_vote_direct` → 410) y el código ya nunca se muestra en pantalla.
- [x] Límite: 1 código por minuto y 5 por hora por cédula; el código se anula tras 5 intentos fallidos. Validar cédula ya no revela el nombre completo (solo el primer nombre).
- [x] Aviso en COPASST y CCL: cuántos trabajadores activos no tienen correo y no podrán votar.
- [x] Precio: `lib-precios.php` replica `calculateQuotePricing()`; el servidor calcula el cobro de Wompi con los parámetros del plan (el `montoCop` del navegador se ignora). Comparado en 4.320 combinaciones: 0 diferencias. **Si se cambia una tarifa en `pricing-calculator.ts` o `plan-rules.ts`, cambiarla también en `lib-precios.php`.**
- [x] La tarifa de reactivación ($142.800) solo aplica a empresas que están bloqueadas; los planes que requieren asesor no se cobran en línea.

**Pendientes**
- [ ] El número de trabajadores y la clase de riesgo que determinan el precio los declara el cliente en la caracterización; el Super-Admin puede auditarlos en la transacción (`planCalculado`).
- [x] Archivos subidos: revisado. Los exámenes médicos, incapacidades y demás soportes de salud **no** van a `/uploads/`: viajan dentro del estado de la empresa (con sesión). En `/uploads/` solo quedan los soportes del responsable SST (hoja de vida, licencia, cursos) y las FDS de Peligros, con nombre aleatorio de 128 bits. Reforzado el `.htaccess` de `/uploads/` (versión `agae-uploads-v2`, se reescribe solo): sin listado, sin scripts, `X-Robots-Tag: noindex`, sin caché compartida y `Referrer-Policy: no-referrer`.
- [ ] (Opcional, más adelante) Si se empiezan a subir documentos médicos a `/uploads/`, pasar a almacenamiento privado con enlaces temporales firmados.
- [x] `data-superadmin-config.php`: toda acción que lo modifica (en `wompi.php`, `admin-master.php`, `auth.php` y `auth-email.php`) llama `superAdminConfigBloquear()` ANTES de leer, y guarda con `superAdminConfigGuardarSeguro()` (escritura atómica). Así dos pagos o un webhook y el Super-Admin al mismo tiempo no se pisan. Prueba: `tests/api/config-superadmin.test.mjs`.
- [x] `data-usuarios-clientes.php` (cuentas): mismo bloqueo que la configuración (uno solo y reentrante, para que dos acciones que tocan ambos archivos en distinto orden no se esperen mutuamente) y escritura atómica (`usuariosClientesGuardarSeguro`, `archivoDatosEscribirAtomico`). Todas las acciones autenticadas del Super-Admin trabajan con el bloqueo; registro y envío de credenciales lo sueltan antes de enviar correos.
- [x] Aula Virtual pública: sin sesión, el participante envía sus RESPUESTAS a `estado-empresa.php?accion=aula_registrar_resultado`; el servidor califica con las preguntas guardadas, emite el código del certificado y lo deja en la bandeja `aulaResultadosPendientes`. Al iniciar sesión, la plataforma de la empresa los incorpora (certificado, inducción, asistencia, expediente) y los confirma con `aula_confirmar_resultados`. El catálogo público ya no revela las respuestas correctas. Prueba: `tests/api/aula.test.mjs`.

### 4. Mejoras estructurales
- [x] Trabajadores guardados **por trabajador**: `fusionarTrabajadores()` en `lib-estado-tenants.php` fusiona por `id` en lugar de reemplazar la lista. Un navegador con una lista vieja o incompleta ya no borra a nadie; si el servidor tiene una versión con `updatedAt` más reciente, la conserva. Vaciar la base solo con `allowEmptyWorkers` (purgar).
- [x] Los autoguardados omitidos durante la carga de la nube se repiten al terminar (`saveSkippedDuringHydration` + `hydrationEpoch` en las dependencias), solo si el servidor respondió (`found`/`empty`), nunca tras 401/403/sin red.
- [x] Un trabajador agregado mientras carga la nube se conserva en pantalla al llegar la lista del servidor (`workerIdsAddedDuringHydration`).
- [x] Pruebas automáticas: `npm run test:api` (PHP 8.2 real en WebAssembly, sin red ni datos reales). Cubre sesión/tokens, módulos, archivos, Wompi, votación, precios (paridad PHP ↔ TypeScript) y fusión de trabajadores. Correr antes de cada despliegue.
- [ ] Dividir `src/lib/store.tsx` (~19.800 líneas) en stores por módulo. **Propuesta, por etapas** (un módulo por commit, probando en el navegador entre cada uno):
  1. Extraer funciones puras sin estado (deduplicación, normalizadores, valores por defecto) a `src/lib/store/*.ts`.
  2. Extraer la persistencia (efectos de autoguardado + bloque de restauración) a un hook `useTenantPersistence` con un registro de "slices" (nombre, valor, setter, restaurar), para que guardado y restauración sean simétricos por construcción.
  3. Mover módulos aislados (COPASST, CCL, emergencias) a contextos propios, empezando por el más pequeño.
  4. Trabajadores al final, por ser el más usado.
