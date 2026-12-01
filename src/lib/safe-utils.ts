/**
 * Utilidades de seguridad en tiempo de ejecución para evitar excepciones
 * por valores undefined/null o JSON corrupto en almacenamiento local.
 */

export function safeStr(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return fallback;
  return String(value);
}

export function safeLower(value: unknown): string {
  return safeStr(value).toLowerCase();
}

export function safeUpper(value: unknown): string {
  return safeStr(value).toUpperCase();
}

export function safeTrim(value: unknown): string {
  return safeStr(value).trim();
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
