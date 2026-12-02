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
     if (!isPlatformHydrated.current || isCloudHydrationInFlight.current || typeof window === 'undefined') return;
     ```
   - Esto aplica a `coreState`, `workers`, `annualWorkPlanDocument`, `accountabilityState`, `policyObjectivesState`, `trainingState`, `copasstState`, `cclState`, `emergencyManagementGlobalState`, `hazardsGlobalState`, `sstStandards`, `sstResponsible`, `organization` y `characterization`.
3. **Simetría absoluta entre guardado y restauración:**
   - Todo módulo o slice que se envíe en `pushTenantCloudState(...)` **debe** tener su bloque de restauración correspondiente dentro de `fetchTenantCloudState(tenantKey).then(cloudState => ...)` (incluyendo `trainingState`, `workers`, `copasstState`, `cclState`, `emergencyManagementGlobalState`, `coreState`, `hazardsGlobalState`, `accountabilityState`, `policyObjectivesState`, `annualWorkPlanDocument`, `organization`, `characterization`, `sstStandards` y `sstResponsible`).
4. **No usar `localStorage` como única fuente de verdad al refrescar:**
   - Si el navegador supera la cuota de `localStorage` (~5 MB) o inicia sesión en otro dispositivo, `localStorage` puede venir parcial o vacío; el servidor (`/api/estado-empresa.php`) es la fuente autoritativa y nunca debe ser sobrescrito por el estado inicial del cliente.
5. **Protección de Trabajadores (`workers`) en cliente y servidor:**
   - El `useEffect` reactivo de `workers` **jamás** debe enviar `workers: []` a `pushTenantCloudState` (solo sincroniza cuando `dedupedWorkers.length > 0` y `user` está autenticado).
   - `addWorker` y `bulkAddWorkers` deben invocar `persistWorkersImmediately(...)` fuera del updater `setWorkers(prev => ...)`.
   - El servidor (`public/api/estado-empresa.php`) ignora cualquier payload `workers: []` si la empresa ya tiene trabajadores guardados, salvo que se envíe explícitamente `allowEmptyWorkers: true` desde `purgeWorkers()`.
   - El desbloqueo de `isCloudHydrationInFlight` en `.finally(...)` debe esperar al menos `750ms` (> debounce máximo de `600ms`).
6. **Prohibición de `resetToCleanClientEnvironment` destructivo en relogueo:**
   - `resetToCleanClientEnvironment` **nunca** debe llamar `pushTenantCloudState` salvo cuando `options?.syncToCloud === true` (caracterización explícita del usuario).
   - Al iniciar o reiniciar sesión (`useEffect` de `user`), si no existe `tenantDb` en `localStorage`, **no** se debe inicializar entorno limpio ni mostrar el toast de entorno limpio hasta confirmar que `fetchTenantCloudState(tenantKey)` devolvió `null` desde el servidor.
   - El `useEffect` de cambio de usuario debe depender únicamente de `[user?.usuario, user?.nit]` (nunca de `resetToCleanClientEnvironment` ni `characterization`).
