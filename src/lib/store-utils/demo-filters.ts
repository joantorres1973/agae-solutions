// Funciones puras extraídas de store.tsx (no usan estado de React).
// Reconocen datos de demostración/plantilla para que no se mezclen con los de una empresa cliente.
import type { Process } from '@/types';
import { isStarkingAccount } from '../starking-data';

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * true solo para trabajadores SEMBRADOS por la plataforma (datos de demostración y plantilla Starking),
 * reconocidos por su `id` interno.
 *
 * Antes también se descartaba a cualquier trabajador cuya CÉDULA estuviera en una lista fija: un
 * trabajador real con ese documento importado por una empresa cliente desaparecía al refrescar
 * (incidente 02/12/2026, prueba 2). La cédula nunca debe usarse para decidir si un dato es de prueba.
 */
export const isMockDemoWorker = (w: any) => {
  if (!w) return true;
  const id = String(w.id || '');
  if (id.startsWith('wrk-00') || id.startsWith('worker-00') || id.startsWith('worker-client-admin-')) return true;

  // Los trabajadores sembrados de la plantilla Starking (wrk-stk-*) solo pertenecen a la cuenta Starking
  if (id.startsWith('wrk-stk-')) {
    let isStk = false;
    if (typeof window !== 'undefined') {
      try {
        const devSessionStr = sessionStorage.getItem('agae360-dev-session') || localStorage.getItem('agae360-dev-session');
        if (devSessionStr) {
          const u = JSON.parse(devSessionStr);
          isStk = isStarkingAccount(u?.usuario) || isStarkingAccount(u?.empresa) || isStarkingAccount(u?.nombre);
        }
      } catch { }
    }
    return !isStk;
  }
  return false;
};

export const isMockDemoHazardItem = (h: any) =>
  !h ||
  ['gtc-001', 'gtc-002', 'gtc-003', 'gtc-004', 'gtc-005', 'gtc-006', 'gtc-007', 'gtc-008'].includes(h.id) ||
  ['PEL-TRA-001', 'PEL-OFI-002', 'PEL-BOD-003', 'PEL-MAQ-004', 'PEL-QUI-005', 'PEL-ELC-006', 'PEL-LOC-007', 'PEL-INC-008'].includes(h.code);
export const isMockDemoUnsafeReport = (r: any) =>
  !r ||
  ['rep-001', 'rep-002', 'rep-003', 'rep-004', 'rep-005'].includes(r.id) ||
  ['REP-2026-001', 'REP-2026-002', 'REP-2026-02-28', 'REP-2026-003', 'REP-2026-004', 'REP-2026-005'].includes(r.consecutive);
export const isMockDemoRevisionLog = (rev: any) =>
  !rev || rev.id?.startsWith('rev-00') || rev.revisionCode?.startsWith('REV-IPEVR-202');
export const isMockDemoChemicalProduct = (c: any) =>
  !c || c.id?.startsWith('quim-00') || c.internalCode?.startsWith('QUIM-SGA-00');
export const isMockDemoHygieneItem = (m: any) =>
  !m || m.id?.startsWith('hig-00') || m.reportCode?.startsWith('HIG-2026-');
export const isMockAndinaProcessesList = (procs?: Process[] | null) =>
  !procs ||
  procs.length === 0 ||
  (procs.some(p => p.id === 'proc-transporte') && procs.some(p => p.id === 'proc-bodega'));
