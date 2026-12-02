import { resolveCurrentTenantId } from './qr-reports-storage';
import { authHeaders, notifyAuthExpired } from './auth-token';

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
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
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
 * Resultado de leer el estado de una empresa:
 * - found: hay datos · empty: la empresa aún no tiene datos en el servidor
 * - unauthorized: sesión inválida/expirada (401) · forbidden: no es tu empresa (403)
 * - error: red caída / servidor no disponible (NO significa "empresa vacía")
 */
export type TenantFetchStatus = 'found' | 'empty' | 'unauthorized' | 'forbidden' | 'error';
export type TenantFetchResult = { status: TenantFetchStatus; state: Record<string, any> | null };

export async function fetchTenantCloudStateResult(customTenantId?: string): Promise<TenantFetchResult> {
  if (typeof window === 'undefined') return { status: 'error', state: null };
  const tenantId = customTenantId || resolveCurrentTenantId();
  if (!tenantId || tenantId === 'default' || tenantId === 'demo') return { status: 'empty', state: null };

  try {
    const res = await fetch(
      `${TENANT_STATE_API}?accion=obtener&tenant=${encodeURIComponent(tenantId)}`,
      { cache: 'no-store', headers: authHeaders() }
    );
    if (res.status === 401) {
      notifyAuthExpired();
      return { status: 'unauthorized', state: null };
    }
    if (res.status === 403) return { status: 'forbidden', state: null };
    if (res.ok) {
      const data = await res.json();
      if (data?.ok && data?.state && typeof data.state === 'object') {
        return { status: 'found', state: data.state };
      }
      if (data?.ok) return { status: 'empty', state: null };
    }
  } catch {
    // Modo local offline / sin PHP
  }
  return { status: 'error', state: null };
}

/**
 * Descarga el estado persistido en el servidor para la empresa activa (multi-dispositivo).
 * Devuelve null si no hay datos o no se pudo leer (usar fetchTenantCloudStateResult para distinguirlo).
 */
export async function fetchTenantCloudState(customTenantId?: string): Promise<Record<string, any> | null> {
  const r = await fetchTenantCloudStateResult(customTenantId);
  return r.state;
}

/**
 * Aula Virtual pública (sin sesión): solo catálogo de cursos publicados y datos visibles de la empresa.
 */
export async function fetchPublicAulaState(tenantId: string): Promise<Record<string, any> | null> {
  if (typeof window === 'undefined' || !tenantId || tenantId === 'default' || tenantId === 'demo') return null;
  try {
    const res = await fetch(
      `${TENANT_STATE_API}?accion=aula_publica&tenant=${encodeURIComponent(tenantId)}`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const data = await res.json();
      if (data?.ok && data?.state && typeof data.state === 'object') return data.state;
    }
  } catch {
    // Sin conexión
  }
  return null;
}

export interface PublicAulaResultResponse {
  ok: boolean;
  error?: string;
  resultId?: string;
  scorePercentage?: number;
  minPassingPercentage?: number;
  passed?: boolean;
  certificate?: Record<string, unknown> | null;
}

/**
 * Aula Virtual pública (sin sesión): envía las RESPUESTAS al servidor, que califica con las preguntas
 * guardadas, emite el certificado y deja el resultado en la bandeja de la empresa.
 */
export async function submitPublicAulaResult(
  tenantId: string,
  data: { courseId: string; docNumber: string; workerName: string; answers: Record<string, number>; inductionId?: string }
): Promise<PublicAulaResultResponse> {
  if (typeof window === 'undefined' || !tenantId) return { ok: false, error: 'Enlace del Aula Virtual incompleto (falta la empresa).' };
  try {
    const res = await fetch(`${TENANT_STATE_API}?accion=aula_registrar_resultado&tenant=${encodeURIComponent(tenantId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const json = await res.json().catch(() => null);
    if (json && typeof json === 'object') return json as PublicAulaResultResponse;
    return { ok: false, error: 'Respuesta inválida del servidor.' };
  } catch {
    return { ok: false, error: 'Sin conexión. Revisa tu internet e intenta de nuevo.' };
  }
}

/** Resultado del Aula Virtual pública pendiente de incorporar en la plataforma de la empresa. */
export interface AulaPendingResult {
  id: string;
  courseId: string;
  docNumber: string;
  workerName: string;
  inductionId?: string;
  answers?: Record<string, number>;
  scorePercentage: number;
  passed: boolean;
  certificateCode?: string;
  issueDate?: string;
}

/** La plataforma ya aplicó estos resultados: quitarlos de la bandeja del servidor (requiere sesión). */
export async function confirmAulaPendingResults(tenantId: string, ids: string[]): Promise<boolean> {
  if (typeof window === 'undefined' || !tenantId || ids.length === 0) return false;
  try {
    const res = await fetch(`${TENANT_STATE_API}?accion=aula_confirmar_resultados&tenant=${encodeURIComponent(tenantId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ ids })
    });
    if (res.status === 401) notifyAuthExpired();
    return res.ok;
  } catch {
    return false;
  }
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
): Promise<{ state: Record<string, any> | null; migratedFrom: string | null; status: TenantFetchStatus }> {
  const primary = await fetchTenantCloudStateResult(primaryKey);
  const primaryState = primary.state;
  // Sin sesión o sin conexión: no seguir buscando ni tomar decisiones sobre datos "vacíos"
  if (primary.status === 'unauthorized' || primary.status === 'error' || primary.status === 'forbidden') {
    return { state: null, migratedFrom: null, status: primary.status };
  }
  if (hasMeaningfulTenantData(primaryState)) {
    return { state: primaryState, migratedFrom: null, status: 'found' };
  }

  const tried = new Set<string>([primaryKey]);
  for (const cand of legacyCandidates) {
    if (!cand.key || tried.has(cand.key) || cand.key === 'default' || cand.key === 'demo') continue;
    tried.add(cand.key);
    const legacyState = (await fetchTenantCloudStateResult(cand.key)).state;
    if (!hasMeaningfulTenantData(legacyState) || !legacyState || !cand.accept(legacyState)) continue;

    // Fusión: lo que exista en la llave nueva gana, salvo valores vacíos que la llave antigua sí tiene
    const merged: Record<string, any> = { ...legacyState, ...(primaryState || {}) };
    for (const k of Object.keys(legacyState)) {
      if (isEmptyValue(merged[k]) && !isEmptyValue(legacyState[k])) {
        merged[k] = legacyState[k];
      }
    }
    return { state: merged, migratedFrom: cand.key, status: 'found' };
  }

  return { state: primaryState, migratedFrom: null, status: primary.status };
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
          headers: { 'Content-Type': 'application/json', ...authHeaders() },
          body
        }
      );
      if (res.ok) {
        const data = await res.json();
        return !!data?.ok;
      }
      if (res.status === 401) {
        notifyAuthExpired();
        return false;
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

