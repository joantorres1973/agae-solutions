// Llave de empresa (tenant): sin dependencias para poder probarla junto al servidor
// (tests/api/llave.test.mjs compara getSessionTenantKey con tenantClaveDeSesion de lib-auth-sesion.php).

/**
 * Un valor "tiene forma de NIT" si solo contiene dígitos y separadores (puntos, comas, espacios)
 * con un dígito de verificación opcional tras guion, y opcionalmente el prefijo "NIT".
 * Ej.: "900.123.456-7", "900123456", "NIT 900 123 456-7".
 */
export const NIT_SHAPE = /^(?:nit[\s.:#-]*)?\d[\d\s.,]*(?:-\s*\d+)?$/i;

/**
 * Llave canónica de empresa (tenant).
 * - Si el valor tiene forma de NIT → solo dígitos antes del guion (máx. 9).
 * - Si NO (usuario, correo, nombre) → minúsculas alfanuméricas completas.
 *   Antes "prueba2" se convertía en "2" y varias empresas compartían la misma llave.
 */
export function normalizeNitKey(nit: string | undefined | null): string {
  if (!nit) return '';
  const cleaned = String(nit).trim().replace(/^admin\./i, '');
  if (NIT_SHAPE.test(cleaned)) {
    const sinPrefijo = cleaned.replace(/^nit[\s.:#-]*/i, '');
    const beforeHyphen = sinPrefijo.split('-')[0] || sinPrefijo;
    const digits = beforeHyphen.replace(/\D+/g, '');
    if (digits) {
      return digits.length > 9 ? digits.slice(0, 9) : digits;
    }
  }
  return cleaned.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Algoritmo ANTERIOR de llave (solo dígitos aunque el valor no fuera un NIT: "prueba2" → "2").
 * Se conserva únicamente para localizar y migrar datos guardados con la llave vieja.
 */
export function legacyNitKey(nit: string | undefined | null): string {
  if (!nit) return '';
  const cleaned = String(nit).trim().replace(/^admin\./i, '');
  const beforeHyphen = cleaned.split('-')[0] || cleaned;
  const digits = beforeHyphen.replace(/\D+/g, '');
  if (digits) {
    return digits.length > 9 ? digits.slice(0, 9) : digits;
  }
  return cleaned.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export type TenantSessionUser = { usuario?: string; nit?: string; empresa?: string } | null | undefined;

/**
 * ÚNICA llave de empresa para la sesión activa. Se usa igual al GUARDAR y al LEER del servidor.
 * Prioridad: NIT de la cuenta → usuario → nombre de empresa.
 */
export function getSessionTenantKey(user: TenantSessionUser): string {
  if (!user) return '';
  return (
    normalizeNitKey(user.nit) ||
    normalizeNitKey(user.usuario) ||
    String(user.empresa || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  );
}
