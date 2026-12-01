// src/lib/management-review-storage.ts
import {
  ManagementReviewActa,
  ManagementReviewPeriodPreset,
  ManagementReviewSession,
  ManagementReviewSessionType,
  PptxSectionKey,
  SectionNarrative
} from '@/types/management-review';

const STORAGE_KEY_PREFIX = 'agae_management_review_sessions_v1_';

export const PPTX_SECTION_DEFINITIONS: Array<{
  key: PptxSectionKey;
  order: number;
  title: string;
  subtitle: string;
}> = [
  { key: 'portada', order: 1, title: 'Portada Corporativa AGAE', subtitle: 'Identificación de empresa, periodo y tipo de jornada' },
  { key: 'resumen_ejecutivo', order: 2, title: 'Resumen Ejecutivo del SG-SST', subtitle: 'Estándares Mínimos Res. 0312 y Rendición de Cuentas' },
  { key: 'indicadores', order: 3, title: 'Indicadores y Gráficas Existentes', subtitle: 'Indicadores de Estructura, Proceso y Resultado' },
  { key: 'plan_anual', order: 4, title: 'Cumplimiento del Plan Anual', subtitle: 'Ejecución de actividades programadas en el PAT' },
  { key: 'riesgos_inspecciones', order: 5, title: 'Gestión de Riesgos e Inspecciones', subtitle: 'Matriz GTC 45, inspecciones y condiciones inseguras' },
  { key: 'accidentes_salud', order: 6, title: 'Accidentes, Incidentes y Salud Laboral', subtitle: 'Eventos ATEL, ausentismo médico y PVE' },
  { key: 'capacitaciones', order: 7, title: 'Capacitaciones y Formación', subtitle: 'Programa de capacitación, cobertura e inducciones' },
  { key: 'auditorias', order: 8, title: 'Auditorías y Resultados', subtitle: 'Auditorías internas SG-SST / ISO 45001 y hallazgos' },
  { key: 'hallazgos_acpm', order: 9, title: 'Hallazgos, Acciones y Eficacia ACPM', subtitle: 'Acciones correctivas, preventivas y de mejora' },
  { key: 'objetivos_legal', order: 10, title: 'Objetivos y Requisitos Legales', subtitle: 'Avance de objetivos SST y matriz legal' },
  { key: 'recursos_mejora', order: 11, title: 'Recursos, Necesidades y Mejora', subtitle: 'Presupuesto asignado/ejecutado y oportunidades de mejora' },
  { key: 'conclusiones_compromisos', order: 12, title: 'Conclusiones y Compromisos', subtitle: 'Dictamen de Alta Dirección, cierre y compromisos' }
];

export function createEmptyNarratives(): Record<PptxSectionKey, SectionNarrative> {
  const empty = (): SectionNarrative => ({
    analysis: '',
    observations: '',
    recommendations: ''
  });
  return {
    portada: empty(),
    resumen_ejecutivo: empty(),
    indicadores: empty(),
    plan_anual: empty(),
    riesgos_inspecciones: empty(),
    accidentes_salud: empty(),
    capacitaciones: empty(),
    auditorias: empty(),
    hallazgos_acpm: empty(),
    objetivos_legal: empty(),
    recursos_mejora: empty(),
    conclusiones_compromisos: empty()
  };
}

export function computePeriodDates(
  preset: ManagementReviewPeriodPreset,
  year: number,
  customStart?: string,
  customEnd?: string
): { startDate: string; endDate: string; periodLabel: string } {
  switch (preset) {
    case 'SEMESTRAL_1':
      return { startDate: `${year}-01-01`, endDate: `${year}-06-30`, periodLabel: `Semestre I - ${year}` };
    case 'SEMESTRAL_2':
      return { startDate: `${year}-07-01`, endDate: `${year}-12-31`, periodLabel: `Semestre II - ${year}` };
    case 'Q1':
      return { startDate: `${year}-01-01`, endDate: `${year}-03-31`, periodLabel: `Trimestre 1 - ${year}` };
    case 'Q2':
      return { startDate: `${year}-04-01`, endDate: `${year}-06-30`, periodLabel: `Trimestre 2 - ${year}` };
    case 'Q3':
      return { startDate: `${year}-07-01`, endDate: `${year}-09-30`, periodLabel: `Trimestre 3 - ${year}` };
    case 'Q4':
      return { startDate: `${year}-10-01`, endDate: `${year}-12-31`, periodLabel: `Trimestre 4 - ${year}` };
    case 'PERSONALIZADO': {
      const s = customStart || `${year}-01-01`;
      const e = customEnd || `${year}-12-31`;
      return { startDate: s, endDate: e, periodLabel: `Personalizado (${s} a ${e})` };
    }
    case 'ANUAL':
    default:
      return { startDate: `${year}-01-01`, endDate: `${year}-12-31`, periodLabel: `Vigencia Anual ${year}` };
  }
}

export function getSessionTypeLabel(type: ManagementReviewSessionType): string {
  switch (type) {
    case 'RENDICION_CUENTAS':
      return 'Rendición de Cuentas del SG-SST (Dec. 1072 Art. 2.2.4.6.8 Num. 3)';
    case 'REVISION_ALTA_DIRECCION':
      return 'Revisión por la Alta Dirección (Dec. 1072 Art. 2.2.4.6.31)';
    case 'JORNADA_CONJUNTA':
      return 'Jornada Conjunta: Rendición de Cuentas + Revisión por la Alta Dirección';
  }
}

export function getDefaultActaObjective(type: ManagementReviewSessionType, periodLabel: string): string {
  if (type === 'RENDICION_CUENTAS') {
    return `Presentar ante la Alta Dirección, COPASST/Vigía y responsables de proceso la rendición de cuentas sobre el desempeño, cumplimiento de responsabilidades y resultados del SG-SST correspondientes al periodo ${periodLabel}.`;
  }
  if (type === 'REVISION_ALTA_DIRECCION') {
    return `Realizar la Revisión por la Alta Dirección del SG-SST para el periodo ${periodLabel} conforme al Decreto 1072 de 2015 Art. 2.2.4.6.31, evaluando la conveniencia, adecuación y eficacia del sistema y definiendo recursos y directrices estratégicas.`;
  }
  return `Ejecutar en una misma jornada diferenciada la Rendición de Cuentas del SG-SST (Art. 2.2.4.6.8 Num. 3) y la Revisión por la Alta Dirección (Art. 2.2.4.6.31) para el periodo ${periodLabel}, evaluando resultados reales, eficacia de controles, necesidades de recursos y compromisos de mejora.`;
}

export function createNewSessionDraft(params: {
  organizationId: string;
  companyName: string;
  sessionType: ManagementReviewSessionType;
  periodPreset: ManagementReviewPeriodPreset;
  year: number;
  customStart?: string;
  customEnd?: string;
  existingCount: number;
}): ManagementReviewSession {
  const { startDate, endDate, periodLabel } = computePeriodDates(
    params.periodPreset,
    params.year,
    params.customStart,
    params.customEnd
  );
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const seq = String(params.existingCount + 1).padStart(3, '0');
  const consecutive = `RAD-RC-${params.year}-${seq}`;

  const defaultActa: ManagementReviewActa = {
    consecutive: `ACTA-${consecutive}`,
    date: today,
    modality: 'PRESENCIAL',
    location: 'Sala de Juntas / Sede Principal',
    objective: getDefaultActaObjective(params.sessionType, periodLabel),
    topicsCovered: PPTX_SECTION_DEFINITIONS.filter(s => s.key !== 'portada').map(
      s => `${s.order}. ${s.title}`
    ),
    attendees: [],
    conclusions: '',
    commitments: []
  };

  return {
    id: `mrev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    consecutive,
    organizationId: params.organizationId,
    sessionType: params.sessionType,
    periodPreset: params.periodPreset,
    periodLabel,
    year: params.year,
    startDate,
    endDate,
    status: 'BORRADOR',
    narratives: createEmptyNarratives(),
    acta: defaultActa,
    evidences: [],
    createdAt: now,
    updatedAt: now
  };
}

export function loadManagementReviewSessions(organizationId: string): ManagementReviewSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${organizationId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveManagementReviewSessions(
  organizationId: string,
  sessions: ManagementReviewSession[]
): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${organizationId}`, JSON.stringify(sessions));
  } catch {
    // ignore storage quota errors
  }
}
