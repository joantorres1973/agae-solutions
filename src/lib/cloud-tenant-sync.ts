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

  try {
    const res = await fetch(
      `${TENANT_STATE_API}?accion=guardar&tenant=${encodeURIComponent(tenantId)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          state: stateSlice,
          ...(extraFlags || {})
        })
      }
    );
    if (res.ok) {
      const data = await res.json();
      return !!data?.ok;
    }
  } catch {
    // Modo local offline
  }
  return false;
}

