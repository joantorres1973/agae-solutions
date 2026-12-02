// Funciones puras extraídas de store.tsx (no usan estado de React).
// Reconocen datos de demostración/plantilla para que no se mezclen con los de una empresa cliente.
import type { Process } from '@/types';
import { isStarkingAccount } from '../starking-data';

/* eslint-disable @typescript-eslint/no-explicit-any */

export const isMockDemoWorker = (w: any) => {
  if (!w) return true;
  const id = String(w.id || '');
  if (id.startsWith('wrk-00') || id.startsWith('worker-00') || id.startsWith('worker-client-admin-')) return true;

  // Verificar si la sesión activa actual corresponde a la cuenta oficial de Starking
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

  // Para cualquier entorno o empresa cliente diferente a Starking, los colaboradores de plantilla Starking se consideran ajenos
  if (!isStk) {
    if (id.startsWith('wrk-stk-')) return true;
    const starkingDocs = [
      '1014299712', '1019053368', '80263257', '1014240663', '1023935665', '1019118249', '1019025857'
    ];
    const cleanDoc = String(w.docNumber || '').replace(/[^0-9a-zA-Z]/g, '').trim();
    if (cleanDoc && starkingDocs.includes(cleanDoc)) return true;
  }

  const demoDocs = ['1.020.784.952', '79.482.115', '1.020.334.890', '79.334.881', '80.412.998', '52.889.432', '1.015.442.110', '1.032.456.789'];
  if (w.docNumber && demoDocs.some(d => d.replace(/[^0-9a-zA-Z]/g, '') === String(w.docNumber).replace(/[^0-9a-zA-Z]/g, ''))) return true;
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
