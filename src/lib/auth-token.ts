/**
 * Token de sesión del cliente (emitido por /api/auth.php al iniciar sesión o al verificar la sesión).
 * Se envía a la API en `Authorization: Bearer …` y también en `X-Auth-Token`, porque algunos hostings
 * compartidos (Apache + PHP-FPM) no le pasan la cabecera Authorization a PHP.
 */
export const AUTH_TOKEN_KEY = 'agae360-auth-token';
export const ADMIN_TOKEN_KEY = 'agae_superadmin_token';

/** Evento que se dispara cuando la API responde 401 (sesión inválida o expirada). */
export const AUTH_EXPIRED_EVENT = 'agae-auth-expired';

export function getAuthToken(): string {
  if (typeof window === 'undefined') return '';
  try {
    return sessionStorage.getItem(AUTH_TOKEN_KEY) || localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token: string): void {
  if (typeof window === 'undefined' || !token) return;
  try {
    sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch { }
}

export function clearAuthToken(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch { }
}

/** Cabeceras de autenticación del cliente (vacías si no hay sesión). */
export function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}`, 'X-Auth-Token': token } : {};
}

/** Token de Super-Administrador, si la consola de administración inició sesión en este navegador. */
export function getAdminToken(): string {
  if (typeof window === 'undefined') return '';
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || localStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function notifyAuthExpired(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
}
