import { resolveCurrentTenantId } from './qr-reports-storage';

const TENANT_STATE_API = '/api/estado-empresa.php';
const FILES_API = '/api/archivos.php';

/**
 * Guarda de forma segura en localStorage evitando caídas por QuotaExceededError (límite de 5 MB).
 * Si el navegador alcanza el límite de cuota, poda automáticamente cadenas Base64 pesadas
 * en copias locales mientras el respaldo completo permanece en el servidor.
 */
export function safeSetLocalStorageItem(key: string, value: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err: any) {
    // QuotaExceededError (code 22 / 1014)
    try {
      const compactValue = value.replace(
        /"data:(image|application)\/[^;]+;base64,[A-Za-z0-9+/=]{40000,}"/g,
        '""'
      );
      localStorage.setItem(key, compactValue);
      return true;
    } catch {
      console.warn(`Cuota de localStorage alcanzada para la clave ${key}; respaldado en servidor.`);
      return false;
    }
  }
}

/**
 * Sube un archivo en Base64 al servidor (/api/archivos.php) y devuelve su URL ligera (/uploads/...).
 * Si está en modo local sin PHP, conserva el dataUrl original como fallback.
 */
export async function uploadEvidenceToServerIfAvailable(
  fileName: string,
  dataUrl: string,
  customTenantId?: string
): Promise<string> {
  if (typeof window === 'undefined' || !dataUrl || !dataUrl.startsWith('data:')) {
    return dataUrl;
  }
  const tenantId = customTenantId || resolveCurrentTenantId();
  try {
    const res = await fetch(`${FILES_API}?tenant=${encodeURIComponent(tenantId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileName, dataUrl, tenantId })
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.ok && data?.url) {
        return data.url as string;
      }
    }
  } catch {
    // En desarrollo local sin PHP devuelve el dataUrl original
  }
  return dataUrl;
}

/**
 * Descarga el estado persistido en el servidor para la empresa activa (multi-dispositivo).
 */
export async function fetchTenantCloudState(customTenantId?: string): Promise<Record<string, any> | null> {
  if (typeof window === 'undefined') return null;
  const tenantId = customTenantId || resolveCurrentTenantId();
  if (!tenantId || tenantId === 'default' || tenantId === 'demo') return null;

  try {
    const res = await fetch(
      `${TENANT_STATE_API}?accion=obtener&tenant=${encodeURIComponent(tenantId)}`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const data = await res.json();
      if (data?.ok && data?.state && typeof data.state === 'object') {
        return data.state;
      }
    }
  } catch {
    // Modo local offline
  }
  return null;
}

function isEmptyValue(v: unknown): boolean {
  if (v === null || v === undefined) return true;
  if (Array.isArray(v)) return v.length === 0;
  return false;
}

function hasMeaningfulTenantData(state: Record<string, any> | null): boolean {
  if (!state) return false;
  return (
    (Array.isArray(state.workers) && state.workers.length > 0) ||
    Boolean(state.characterization?.identification?.nit || state.characterization?.identification?.razonSocial)
  );
}

export type LegacyTenantCandidate = {
  key: string;
  /** Devuelve true solo si el estado encontrado pertenece con certeza a la empresa de la sesión. */
  accept: (state: Record<string, any>) => boolean;
};

/**
 * Descarga el estado de la empresa con la llave canónica y, si está vacía o incompleta,
 * busca en llaves antiguas (migración de "prueba2" → "2" o del NIT de la organización).
 * Los datos de una llave antigua solo se usan si `accept` confirma que son de esta empresa.
 * Devuelve `migratedFrom` cuando se tomaron datos de una llave antigua, para re-guardarlos en la nueva.
 */
export async function fetchTenantCloudStateWithLegacy(
  primaryKey: string,
  legacyCandidates: LegacyTenantCandidate[]
): Promise<{ state: Record<string, any> | null; migratedFrom: string | null }> {
  const primaryState = await fetchTenantCloudState(primaryKey);
  if (hasMeaningfulTenantData(primaryState)) {
    return { state: primaryState, migratedFrom: null };
  }

  const tried = new Set<string>([primaryKey]);
  for (const cand of legacyCandidates) {
    if (!cand.key || tried.has(cand.key) || cand.key === 'default' || cand.key === 'demo') continue;
    tried.add(cand.key);
    const legacyState = await fetchTenantCloudState(cand.key);
    if (!hasMeaningfulTenantData(legacyState) || !legacyState || !cand.accept(legacyState)) continue;

    // Fusión: lo que exista en la llave nueva gana, salvo valores vacíos que la llave antigua sí tiene
    const merged: Record<string, any> = { ...legacyState, ...(primaryState || {}) };
    for (const k of Object.keys(legacyState)) {
      if (isEmptyValue(merged[k]) && !isEmptyValue(legacyState[k])) {
        merged[k] = legacyState[k];
      }
    }
    return { state: merged, migratedFrom: cand.key };
  }

  return { state: primaryState, migratedFrom: null };
}

/**
 * Quita metadatos que agrega el servidor antes de re-enviar un estado completo.
 */
export function stripServerMetadata(state: Record<string, any>): Record<string, any> {
  const rest = { ...state };
  delete rest.updatedAtServer;
  delete rest.dbEngine;
  return rest;
}

/**
 * Cola de envíos: los guardados de esta pestaña salen UNO A LA VEZ y en el orden en que se pidieron.
 * Sin la cola, un envío viejo (p. ej. trabajadores [w1]) podía llegar al servidor DESPUÉS de uno
 * nuevo ([w1, w2]) y sobrescribirlo.
 */
let pushQueue: Promise<unknown> = Promise.resolve();

const PUSH_MAX_REINTENTOS = 2;

async function sendTenantState(
  tenantId: string,
  body: string
): Promise<boolean> {
  for (let intento = 0; intento <= PUSH_MAX_REINTENTOS; intento++) {
    try {
      const res = await fetch(
        `${TENANT_STATE_API}?accion=guardar&tenant=${encodeURIComponent(tenantId)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body
        }
      );
      if (res.ok) {
        const data = await res.json();
        return !!data?.ok;
      }
      // 503 = el servidor está ocupado guardando otro cambio de la misma empresa: reintentar
      if (res.status !== 503) return false;
    } catch {
      // Modo local offline / error de red
      return false;
    }
    await new Promise(resolve => setTimeout(resolve, 1000 * (intento + 1)));
  }
  return false;
}

/**
 * Sincroniza el estado de la empresa activa hacia el servidor en DonWeb.
 */
export async function pushTenantCloudState(
  stateSlice: Record<string, any>,
  customTenantId?: string,
  extraFlags?: { allowEmptyWorkers?: boolean }
): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const tenantId = customTenantId || resolveCurrentTenantId();
  if (!tenantId || tenantId === 'default' || tenantId === 'demo') return false;

  // Se serializa en el momento de pedir el guardado (captura exacta del estado en ese instante)
  const body = JSON.stringify({
    tenantId,
    state: stateSlice,
    ...(extraFlags || {})
  });

  const resultado = pushQueue.then(() => sendTenantState(tenantId, body));
  pushQueue = resultado.catch(() => false);
  return resultado;
}

