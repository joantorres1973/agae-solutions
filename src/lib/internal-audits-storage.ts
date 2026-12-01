// src/lib/internal-audits-storage.ts
import {
  AnnualAuditProgram,
  AuditClientProfile,
  AuditExecutionItem,
  AuditNormTag,
  InternalAuditDossier
} from '@/types/internal-audits';
import { saveSingleAgendaEvent } from '@/lib/user-agenda-storage';

const CLIENTS_KEY = 'agae_audit_clients_v1';
const PROGRAMS_KEY = 'agae_audit_programs_v1';
const DOSSIERS_KEY = 'agae_audit_dossiers_v1';

export function loadAuditClients(defaultOrg?: AuditClientProfile): AuditClientProfile[] {
  if (typeof window === 'undefined') return defaultOrg ? [defaultOrg] : [];
  try {
    const raw = localStorage.getItem(CLIENTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return defaultOrg ? [defaultOrg] : [];
}

export function saveAuditClients(clients: AuditClientProfile[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients));
}

export function loadAuditPrograms(): AnnualAuditProgram[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PROGRAMS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveAuditPrograms(programs: AnnualAuditProgram[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(PROGRAMS_KEY, JSON.stringify(programs));
}

export function loadAuditDossiers(): InternalAuditDossier[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DOSSIERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveAuditDossiers(dossiers: InternalAuditDossier[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(DOSSIERS_KEY, JSON.stringify(dossiers));
}

export function syncAuditWithMiAgenda(dossier: InternalAuditDossier): string {
  const eventId = dossier.agendaEventId || `agenda-audit-${dossier.id}`;
  const startHour = Number((dossier.startTime || '08:00').split(':')[0]) || 8;
  const endHour = Math.min(23, startHour + Math.max(1, Math.round(dossier.durationHours || 4)));
  const endTime = `${String(endHour).padStart(2, '0')}:00`;

  saveSingleAgendaEvent({
    id: eventId,
    title: `Auditoría Interna ${dossier.consecutive} — ${dossier.companyName} (${dossier.modality})`,
    eventType: 'VISITA',
    date: dossier.scheduledDate,
    startTime: dossier.startTime || '08:00',
    endTime,
    location: `${dossier.siteName} — ${dossier.processesAndAreas.join(', ') || 'General'}`,
    responsibleName: dossier.leadAuditorName || 'Auditor Líder',
    participants: dossier.auditTeam.join(', '),
    description: `${dossier.kind} • ${dossier.checklistType === 'ISO_45001_2018' ? 'ISO 45001:2018' : 'SG-SST Res. 0312 + Dec. 1072'} • Duración: ${dossier.durationHours}h`,
    priority: 'ALTA',
    status:
      dossier.status === 'APROBADA_Y_CERRADA' || dossier.status === 'INFORME_EMITIDO'
        ? 'REALIZADA'
        : dossier.status === 'EN_EJECUCION'
        ? 'EN_CURSO'
        : 'PROGRAMADA',
    alarmSetting: '1_DAY',
    linkedModule: 'SST',
    linkedId: dossier.id,
    createdAt: dossier.createdAt,
    updatedAt: new Date().toISOString()
  });
  return eventId;
}

export interface AuditMetricsSummary {
  totalCriteria: number;
  applicableCount: number;
  verifiedCount: number;
  pendingCount: number;
  conformingCount: number;
  nonConformingCount: number;
  improvementCount: number;
  observationCount: number;
  notApplicableCount: number;
  progressPercent: number;
  compliancePercent: number | null;
  byNorm: Record<AuditNormTag, { total: number; verified: number; conforming: number; compliancePercent: number | null }>;
}

export function computeAuditMetrics(items: AuditExecutionItem[]): AuditMetricsSummary {
  const totalCriteria = items.length;
  const notApplicableCount = items.filter(i => i.result === 'NO_APLICA').length;
  const applicableItems = items.filter(i => i.result !== 'NO_APLICA');
  const applicableCount = applicableItems.length;
  const verifiedItems = applicableItems.filter(i => i.result !== 'PENDIENTE');
  const verifiedCount = verifiedItems.length;
  const pendingCount = applicableCount - verifiedCount;

  const conformingCount = verifiedItems.filter(i => i.result === 'CONFORME').length;
  const nonConformingCount = verifiedItems.filter(i => i.result === 'NO_CONFORME').length;
  const improvementCount = verifiedItems.filter(i => i.result === 'OPORTUNIDAD_MEJORA').length;
  const observationCount = verifiedItems.filter(i => i.result === 'OBSERVACION').length;

  const progressPercent = applicableCount > 0 ? Math.round((verifiedCount / applicableCount) * 100) : 0;
  const compliancePercent = verifiedCount > 0 ? Number(((conformingCount / verifiedCount) * 100).toFixed(1)) : null;

  const calcNorm = (tag: AuditNormTag) => {
    const sub = applicableItems.filter(i => i.norm === tag);
    const ver = sub.filter(i => i.result !== 'PENDIENTE');
    const conf = ver.filter(i => i.result === 'CONFORME').length;
    return {
      total: sub.length,
      verified: ver.length,
      conforming: conf,
      compliancePercent: ver.length > 0 ? Number(((conf / ver.length) * 100).toFixed(1)) : null
    };
  };

  return {
    totalCriteria,
    applicableCount,
    verifiedCount,
    pendingCount,
    conformingCount,
    nonConformingCount,
    improvementCount,
    observationCount,
    notApplicableCount,
    progressPercent,
    compliancePercent,
    byNorm: {
      RES_0312: calcNorm('RES_0312'),
      DEC_1072: calcNorm('DEC_1072'),
      ISO_45001: calcNorm('ISO_45001')
    }
  };
}
