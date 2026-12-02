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
- [ ] Probar en el servidor (no hay PHP local): crear un trabajador en `prueba2` → F5 → el trabajador sigue ahí. Revisar en la consola si aparece `[AGAE] Migrando datos...`.
- [ ] Pendiente conocido: en cuentas **sin NIT**, los enlaces públicos con `?nit=<NIT de la organización>` (Aula Virtual, QR) buscan otra llave. Se resuelve en el paso 3 asociando la cuenta a su NIT en el servidor.

### 2. Servidor sin choques (causas B y C)
- [x] Almacenamiento compartido en `public/api/lib-estado-tenants.php`, usado por `estado-empresa.php` y `admin-master.php` (antes cada uno tenía su propia copia).
- [x] Bloqueo exclusivo (`flock`) por empresa alrededor de leer-fusionar-escribir, en cliente y Super-Admin (reiniciar BD, módulos, datos de empresa). Si no se obtiene en 20 s, responde 503 y el cliente reintenta.
- [x] Escritura atómica (temporal + `rename`) y `JSON_INVALID_UTF8_SUBSTITUTE` para que un carácter raro no impida guardar.
- [x] **Decisión:** en lugar de mover SQLite, se dejó de escribir en ella (en NFS se corrompe; en `/tmp` se borra). El archivo por empresa es la fuente de verdad y MySQL es opcional (`config-db.php`). La SQLite vieja de `/tmp` solo se lee y se borra (migración sin pérdida). Por eso el punto "activar WAL" ya no aplica.
- [x] Leer siempre la versión **más reciente** entre archivo, MySQL y SQLite vieja.
- [x] Respaldos rotativos en `tenants/respaldos/` (1 cada 15 min como máximo, últimos 10 por empresa).
- [x] Cliente: los envíos de una pestaña salen en fila y en orden (`pushTenantCloudState`), con reintento ante 503.
- [x] Probado con PHP 8.2 real (WebAssembly): fusión, protección de `workers: []`, respaldos, migración desde SQLite, listar y eliminar sin "revivir". **No verificable localmente:** que `flock` bloquee de verdad (en WASM no hace nada); en Linux/DonWeb sí funciona.
- [ ] Después de subir: confirmar en el servidor que se crean `api/tenants/tenant_*.lock` y `api/tenants/respaldos/`.

### 3. Autenticación de la API (causa D)
- [ ] `auth.php`: al iniciar sesión, emitir un token firmado (HMAC, como el de superadmin) que incluya la llave de la empresa.
- [ ] `estado-empresa.php`: exigir el token y verificar que la llave del token sea la misma empresa que se pide.
- [ ] Proteger las acciones de listar y administrar: `reportes.php?accion=listar`, `sociodemografico.php` (`listar`, `limpiar`), `copasst.php?accion=get_admin_sync`, `archivos.php`, `inspecciones.php`, `encuestas.php`. Los formularios públicos por QR siguen siendo públicos solo para **enviar**.
- [ ] `estado-empresa.php`: un POST de cliente no debe poder quitar la marca de "cuenta eliminada" del superadmin.

### 4. Mejoras estructurales (después)
- [ ] Separar `workers` en su propio endpoint o tabla con guardado por registro.
- [ ] Dividir `src/lib/store.tsx` (~19.700 líneas) en stores por módulo.
- [ ] Hacer que los efectos de guardado se vuelvan a ejecutar cuando termina la hidratación (hoy salen con `return` y no se reprograman).
- [ ] Pruebas automatizadas mínimas de persistencia.
