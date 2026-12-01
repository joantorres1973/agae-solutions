// src/types/internal-audits.ts
export type AuditChecklistStandard = 'SG_SST_COLOMBIA' | 'ISO_45001_2018';
export type AuditNormTag = 'RES_0312' | 'DEC_1072' | 'ISO_45001';
export type AuditKind = 'ORDINARIA' | 'EXTRAORDINARIA' | 'SEGUIMIENTO';
export type AuditModality = 'PRESENCIAL' | 'VIRTUAL' | 'HIBRIDA';

export type AuditCriterionResult =
  | 'CONFORME'
  | 'NO_CONFORME'
  | 'OPORTUNIDAD_MEJORA'
  | 'OBSERVACION'
  | 'NO_APLICA'
  | 'PENDIENTE';

export interface AuditNormativeCriterion {
  id: string;
  checklistType: AuditChecklistStandard;
  norm: AuditNormTag;
  normVersion: string;
  chapterOrStandard: string;
  numeral: string;
  question: string;
  expectedEvidence: string;
  verificationMethod: string;
  applicabilityRule: 'TODOS' | 'MINIMO_21' | 'ESTANDAR_60' | 'DECRETO_1072' | 'ISO_45001';
  isActive: boolean;
}

export interface AuditExecutionItem {
  criterionId: string;
  norm: AuditNormTag;
  normVersion: string;
  chapterOrStandard: string;
  numeral: string;
  question: string;
  expectedEvidence: string;
  verificationMethod: string;
  result: AuditCriterionResult;
  objectiveEvidence: string;
  observations: string;
  interviewsAndDocs: string;
  attachments: Array<{ id: string; name: string; url: string; size?: string }>;
  nonApplicableJustification?: string;
  linkedAcpmCode?: string;
  linkedAcpmId?: string;
  updatedAt?: string;
}

export interface AuditScheduleRow {
  id: string;
  timeRange: string;
  processOrArea: string;
  activity: string; // Apertura, Entrevistas, Revisión documental, Inspecciones, Verificación en campo, Cierre
  auditorName: string;
  areaResponsible: string;
}

export interface AuditMeetingAttendee {
  id: string;
  name: string;
  roleOrArea: string;
  docNumber?: string;
  signatureDataUrl?: string;
  signedAt?: string;
}

export interface AuditMeetingRecord {
  date: string;
  participants: string;
  attendees?: AuditMeetingAttendee[];
  objectiveAndScope: string;
  methodology: string;
  resultsSummary: string;
  findingsSummary: string;
  conclusionsAndRecommendations: string;
  commitments: string;
  observations: string;
  signed: boolean;
  signedAt?: string;
  physicalSignedFileName?: string;
  physicalSignedFileUrl?: string;
}

export interface AuditClientProfile {
  id: string;
  name: string;
  nit: string;
  economicActivity: string;
  riskLevelArl: 1 | 2 | 3 | 4 | 5;
  employeeCount: number;
  sites: string[];
  subscriptionPlan?: 'CONSULTOR_BASICO' | 'CONSULTOR_PRO' | 'EMPRESARIAL';
}

export interface AnnualAuditProgram {
  id: string;
  clientId: string;
  year: number;
  objective: string;
  scope: string;
  norms: AuditChecklistStandard[];
  processesAndSites: string;
  leadAuditorName: string;
  auditTeam: string;
  resourcesAndMethodology: string;
  periodicity: string;
  status: 'BORRADOR' | 'APROBADO' | 'EN_EJECUCION' | 'CERRADO';
  approvedBy?: string;
  approvedAt?: string;
}

export interface InternalAuditDossier {
  id: string;
  consecutive: string;
  programId?: string;
  clientId: string;
  companyName: string;
  companyNit: string;
  siteName: string;
  auditedPeriod: string;
  kind: AuditKind;
  modality: AuditModality;
  checklistType: AuditChecklistStandard;
  normativeSnapshotVersion: string;
  objective: string;
  scope: string;
  criteriaSummary: string;
  processesAndAreas: string[];
  leadAuditorName: string;
  leadAuditorQualification: string;
  auditTeam: string[];
  processOwners: string[];
  methodologyAndResources: string;
  scheduledDate: string;
  startTime: string;
  durationHours: number;
  status: 'PROGRAMADA' | 'EN_EJECUCION' | 'INFORME_EMITIDO' | 'APROBADA_Y_CERRADA';
  agendaEventId?: string;
  patActivityId?: string;
  schedule: AuditScheduleRow[];
  openingMeeting: AuditMeetingRecord;
  closingMeeting: AuditMeetingRecord;
  items: AuditExecutionItem[];
  executiveSummary: string;
  conclusions: string;
  recommendations: string;
  reportVersion: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}
