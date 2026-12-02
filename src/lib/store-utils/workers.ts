// Funciones puras extraídas de store.tsx (no usan estado de React).
import type { MasterWorker } from '@/types';

/**
 * Garantiza unicidad estricta de trabajadores en la Base Maestra:
 * 1 trabajador = 1 id = 1 número de documento = 1 perfil único (evita duplicación accidental)
 */
export const deduplicateWorkers = (list: MasterWorker[]): MasterWorker[] => {
  if (!Array.isArray(list)) return [];
  const seenIds = new Set<string>();
  const seenDocs = new Set<string>();
  const seenNames = new Set<string>();

  return list.filter(w => {
    if (!w || !w.id) return false;
    if (seenIds.has(w.id)) return false;
    seenIds.add(w.id);

    const cleanDoc = (w.docNumber || '').replace(/\D/g, '');
    if (cleanDoc && cleanDoc.length >= 6) {
      if (seenDocs.has(cleanDoc)) return false;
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
