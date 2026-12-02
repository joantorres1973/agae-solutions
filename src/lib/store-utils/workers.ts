// Funciones puras extraídas de store.tsx (no usan estado de React).
import type { MasterWorker } from '@/types';

/**
 * Garantiza unicidad estricta de trabajadores en la Base Maestra:
 * 1 trabajador = 1 id = 1 número de documento = 1 perfil único (evita duplicación accidental)
 */
const normalizeWorkerDate = (value: unknown): string =>
  String(value || '').trim().replace('T', ' ').substring(0, 19);

/**
 * true si `a` es una copia MEJOR que `b` del mismo trabajador: `updatedAt` más reciente (comparado con la
 * precisión común: "2026-12-02" vs "2026-12-02 10:00:00" empatan) y, en empate, el `id` menor (la copia
 * más antigua, que suele tener los documentos adjuntos).
 * Debe coincidir con `trabajadorPreferido()` de public/api/lib-estado-tenants.php.
 */
const isPreferredWorkerCopy = (a: MasterWorker, b: MasterWorker): boolean => {
  const da = normalizeWorkerDate(a.updatedAt);
  const db = normalizeWorkerDate(b.updatedAt);
  if (da && db) {
    const n = Math.min(da.length, db.length);
    const pa = da.substring(0, n);
    const pb = db.substring(0, n);
    if (pa !== pb) return pa > pb;
  } else if (da !== db) {
    return da !== '';
  }
  return String(a.id) < String(b.id);
};

export const deduplicateWorkers = (list: MasterWorker[]): MasterWorker[] => {
  if (!Array.isArray(list)) return [];
  const seenIds = new Set<string>();
  const seenDocs = new Set<string>();
  const seenNames = new Set<string>();

  // Por cada cédula, la copia que se conserva (no siempre la primera de la lista: p. ej. tras importar
  // el mismo Excel varias veces, se queda la copia editada más recientemente o la original).
  const bestByDoc = new Map<string, MasterWorker>();
  for (const w of list) {
    if (!w || !w.id) continue;
    const doc = (w.docNumber || '').replace(/\D/g, '');
    if (doc.length < 6) continue;
    const current = bestByDoc.get(doc);
    if (!current || isPreferredWorkerCopy(w, current)) bestByDoc.set(doc, w);
  }

  return list.filter(w => {
    if (!w || !w.id) return false;
    if (seenIds.has(w.id)) return false;
    seenIds.add(w.id);

    const cleanDoc = (w.docNumber || '').replace(/\D/g, '');
    if (cleanDoc && cleanDoc.length >= 6) {
      if (bestByDoc.get(cleanDoc) !== w || seenDocs.has(cleanDoc)) return false;
      seenDocs.add(cleanDoc);
    }

    const cleanName = `${w.firstName || ''} ${w.lastName || ''}`.trim().toLowerCase();
    if (cleanName && cleanName.length >= 5 && (!w.docNumber || w.docNumber.trim() === '')) {
      if (seenNames.has(cleanName)) return false;
      seenNames.add(cleanName);
    }

    return true;
  });
};
