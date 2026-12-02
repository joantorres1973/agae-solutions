# Reglas Críticas de Persistencia Multi-Tenant (AGAE Solutions)

> [!CAUTION]
> **Incidente prevenido (01/12/2026 — Empresa `prueba2`):**
> Al refrescar la página (`F5`), los `useEffect` de autoguardado (`pushTenantCloudState`) se ejecutaban a los `250ms–600ms` con estado inicial vacío (`workers: []`, `cclState`, `copasstState`, `emergencyManagementGlobalState`, etc.) **antes** de que terminara la descarga asíncrona desde el servidor (`fetchTenantCloudState` en `/api/estado-empresa.php`). Como `estado-empresa.php` fusiona con `array_merge`, esos arreglos vacíos sobrescribían los datos reales ya guardados en el servidor.

## Reglas Obligatorias para `src/lib/store.tsx` y `public/api/estado-empresa.php`

1. **Bloqueo estricto durante hidratación en la nube (`isCloudHydrationInFlight`):**
   - Antes de llamar `fetchTenantCloudState(tenantKey)` en `src/lib/store.tsx`, se debe activar `isCloudHydrationInFlight.current = true`.
   - Solo se libera en `.finally(...)` tras un pequeño margen (`setTimeout(..., 150)`) para que React aplique los `setState(...)` restaurados antes de reactivar cualquier autoguardado.
2. **Todos los `useEffect` de autoguardado deben validar el bloqueo:**
   - Tanto al inicio del `useEffect` como **dentro del callback de `setTimeout`**:
     ```ts
     if (typeof window === 'undefined' || !isPlatformHydrated.current) return;
     if (isCloudHydrationInFlight.current) { saveSkippedDuringHydration.current = true; return; }
     ```
   - Cada efecto de autoguardado incluye `hydrationEpoch` en sus dependencias: al terminar la carga de la nube (solo con respuesta `found`/`empty`), si algún guardado se omitió, `hydrationEpoch` aumenta y los efectos se repiten. Un efecto nuevo sin `hydrationEpoch` puede quedarse sin guardar.
   - Esto aplica a `coreState`, `workers`, `annualWorkPlanDocument`, `accountabilityState`, `policyObjectivesState`, `trainingState`, `copasstState`, `cclState`, `emergencyManagementGlobalState`, `hazardsGlobalState`, `sstStandards`, `sstResponsible`, `organization` y `characterization`.
3. **Simetría absoluta entre guardado y restauración:**
   - Todo módulo o slice que se envíe en `pushTenantCloudState(...)` **debe** tener su bloque de restauración correspondiente dentro de `fetchTenantCloudState(tenantKey).then(cloudState => ...)` (incluyendo `trainingState`, `workers`, `copasstState`, `cclState`, `emergencyManagementGlobalState`, `coreState`, `hazardsGlobalState`, `accountabilityState`, `policyObjectivesState`, `annualWorkPlanDocument`, `organization`, `characterization`, `sstStandards` y `sstResponsible`).
4. **No usar `localStorage` como única fuente de verdad al refrescar:**
   - Si el navegador supera la cuota de `localStorage` (~5 MB) o inicia sesión en otro dispositivo, `localStorage` puede venir parcial o vacío; el servidor (`/api/estado-empresa.php`) es la fuente autoritativa y nunca debe ser sobrescrito por el estado inicial del cliente.
5. **Protección de Trabajadores (`workers`) en cliente y servidor:**
   - El `useEffect` reactivo de `workers` **jamás** debe enviar `workers: []` a `pushTenantCloudState` (solo sincroniza cuando `dedupedWorkers.length > 0` y `user` está autenticado).
   - `addWorker` y `bulkAddWorkers` deben invocar `persistWorkersImmediately(...)` fuera del updater `setWorkers(prev => ...)`.
   - El servidor (`public/api/estado-empresa.php`) **fusiona por trabajador** con `fusionarTrabajadores()`: inserta/actualiza por `id`, conserva la versión guardada si su `updatedAt` es más reciente y **nunca** borra a un trabajador ausente del envío. Solo `allowEmptyWorkers: true` (desde `purgeWorkers()`) reemplaza la lista.
   - Por eso los retiros de trabajadores deben ser lógicos (cambiar su estado y `updatedAt`), no quitarlos del arreglo: quitarlo del arreglo no lo borra del servidor.
   - **Nunca** descartar trabajadores por su número de cédula o nombre para "limpiar datos de demostración" (incidente 02/12/2026: seis trabajadores reales importados en prueba 2 desaparecían al refrescar porque sus cédulas estaban en una lista fija de Starking). Los datos sembrados se reconocen solo por su `id` (`wrk-00*`, `worker-00*`, `wrk-stk-*`) en `isMockDemoWorker()`.
   - Las plantillas descargables solo llevan filas de ejemplo ficticias que empiezan por `EJEMPLO` (el importador las ignora); nunca datos de personas reales.
   - Toda modificación de un trabajador debe actualizar `updatedAt` (la plataforma guarda la fecha `YYYY-MM-DD`; el servidor compara con la precisión común y en empate gana el último envío), o un dispositivo con una copia vieja de otro día podría ganar.
   - El desbloqueo de `isCloudHydrationInFlight` en `.finally(...)` debe esperar al menos `750ms` (> debounce máximo de `600ms`).
6. **Llave única de empresa (incidente 02/12/2026 — `prueba2` → `"2"`):**
   - Toda lectura y escritura en `/api/estado-empresa.php` usa la llave de `getSessionTenantKey(user)` (con sesión) o `resolveTenantSaveKey(user, organization.nit, characterization nit)` (que devuelve la misma llave, o `''` si la organización en memoria es de otra empresa). **Nunca** calcular la llave a mano con `normalizeNitKey(organization.nit || ...)`.
   - `normalizeNitKey` solo reduce a dígitos los valores con forma de NIT. `legacyNitKey` (algoritmo viejo) existe **solo** para migrar datos antiguos en `fetchTenantCloudStateWithLegacy`, que exige comprobar que los datos son de esta empresa (`accept`) antes de usarlos.

7. **Prohibición de `resetToCleanClientEnvironment` destructivo en relogueo:**
   - `resetToCleanClientEnvironment` **nunca** debe llamar `pushTenantCloudState` salvo cuando `options?.syncToCloud === true` (caracterización explícita del usuario).
   - Al iniciar o reiniciar sesión (`useEffect` de `user`), si no existe `tenantDb` en `localStorage`, **no** se debe inicializar entorno limpio ni mostrar el toast de entorno limpio hasta confirmar que `fetchTenantCloudState(tenantKey)` devolvió `null` desde el servidor.
   - El `useEffect` de cambio de usuario debe depender únicamente de `[user?.usuario, user?.nit]` (nunca de `resetToCleanClientEnvironment` ni `characterization`).

8. **Almacenamiento en el servidor (02/12/2026):**
   - Todo acceso al estado de una empresa en PHP pasa por `public/api/lib-estado-tenants.php` (definir `AGAE_TENANT_LIB` antes del `require_once`). Prohibido leer o escribir `tenants/tenant_*.php` o `agae_tenant_states` directamente.
   - Cualquier leer → modificar → escribir va dentro de `conBloqueoTenant()` o entre `adquirirBloqueoTenant()` y `liberarBloqueoTenant()`.
   - No volver a escribir en SQLite de `/tmp`. Fuente de verdad: el archivo por empresa; MySQL es opcional.
   - En el cliente, `pushTenantCloudState` encola los envíos: no hacer `fetch` directo a `estado-empresa.php`.
   - `data-superadmin-config.php` y `data-usuarios-clientes.php` comparten UN bloqueo reentrante: llamar `superAdminConfigBloquear()` antes de leer en cualquier acción que los modifique (emparejado con `superAdminConfigLiberar()`; se suelta solo al terminar la petición), y guardar solo con `superAdminConfigGuardarSeguro()` / `usuariosClientesGuardarSeguro()` / `archivoDatosEscribirAtomico()` (`lib-auth-sesion.php`). Nunca `file_put_contents` directo. No agregar un segundo bloqueo para estos archivos (riesgo de bloqueo mutuo). Soltar el bloqueo antes de enviar correos o llamar APIs lentas cuando ya se guardó.

9. **Autenticación de la API (02/12/2026):**
   - Toda llamada a `estado-empresa.php` (salvo `aula_publica`) lleva el token de sesión con `authHeaders()` de `src/lib/auth-token.ts`. El servidor solo acepta la empresa de `tenantClaveDeSesion()` del token.
   - Un 401 llama `notifyAuthExpired()`: **nunca** tratar 401/403/error de red como "empresa vacía" (no reiniciar el entorno ni subir datos vacíos). Usar `status` de `fetchTenantCloudStateResult`.
   - Páginas públicas (Aula Virtual, QR) usan `fetchPublicAulaState` u otras acciones públicas mínimas, nunca el estado completo.
   - `aulaResultadosPendientes` es una clave que SOLO escribe el servidor (`guardar` la descarta del payload). Las evaluaciones públicas las califica el servidor; nunca aceptar un puntaje enviado por el navegador ni exponer `correctAnswerIndex` en `aula_publica`.
   - Tipos de token: `sesion` (login), `enlace` (crear/restablecer clave), Super-Admin (sin `typ`). Cada endpoint verifica el tipo que espera.
   - Endpoints de módulos (`reportes`, `sociodemografico`, `encuestas`, `inspecciones`, `copasst`, `sugerencias`, `ia-gemini`): usar `lib-modulos.php`. Los formularios públicos solo **crean**; listar, modificar o limpiar exige `moduloExigirSesion()` y filtrar con `moduloTenantPermitido()`. Toda escritura va entre `moduloBloquear()` y `moduloLiberar()`.
   - **Prohibido** enviar datos de trabajadores o de empresas a servicios externos públicos (ntfy.sh, pastebins, webhooks de terceros).

10. **Pruebas (02/12/2026):** antes de desplegar cambios en `public/api/` correr `npm run test:api`. Al agregar una regla de seguridad o persistencia, agregar su prueba en `tests/api/`.
