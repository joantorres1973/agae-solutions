// =====================================================================
// ESTÁNDAR 2.5.1: MECANISMOS DE COMUNICACIÓN INTERNA Y EXTERNA EN SST
// Base Normativa: Decreto 1072 de 2015 Art. 2.2.4.6.14
//                 Resolución 0312 de 2019 Estándar 2.5.1
// AGAE SOLUTIONS - Sistema de Gestión de Seguridad y Salud en el Trabajo
// =====================================================================

export type CommunicationType = 'INTERNA' | 'EXTERNA' | 'MIXTA';

export type CommunicationStakeholderType = 'INTERNA' | 'EXTERNA';

export interface CommunicationStakeholder {
  id: string;
  name: string;
  type: CommunicationStakeholderType;
  category: string; // e.g. 'Alta Dirección', 'Trabajadores', 'COPASST', 'ARL', etc.
  contactPerson?: string;
  email?: string;
  phone?: string;
  isActive: boolean;
  description?: string;
}

export interface CommunicationChannel {
  id: string;
  name: string;
  type: 'DIGITAL' | 'PRESENCIAL' | 'DOCUMENTAL' | 'MOVIL' | 'OTRO';
  description: string;
  isActive: boolean;
  supportsEvidence: boolean;
}

export type CommunicationFrequency =
  | 'ANUAL'
  | 'SEMESTRAL'
  | 'TRIMESTRAL'
  | 'MENSUAL'
  | 'BIMESTRAL'
  | 'SEMANAL'
  | 'DIARIO'
  | 'PERMANENTE'
  | 'CUANDO_OCURRA'
  | 'SEGUN_PROGRAMACION';

export type CommunicationStatus =
  | 'PENDIENTE'
  | 'PROGRAMADA'
  | 'EJECUTADA'
  | 'VENCIDA'
  | 'CANCELADA'
  | 'EN_PROCESO';

export interface CommunicationMatrixItem {
  id: string;
  code: string; // e.g. "COM-INT-001"
  type: CommunicationType;
  stakeholderId: string;
  stakeholderName: string;
  targetAudience: string;
  topic: string;
  objective: string;
  senderResponsible: string;
  recipient: string;
  channelId: string;
  channelName: string;
  frequency: CommunicationFrequency;
  scheduledDate?: string;
  executionDate?: string;
  executorResponsible: string;
  evidenceCustodianResponsible: string;
  expectedEvidence: string;
  relatedAgaeModule?: string;
  status: CommunicationStatus;
  evidenceUrl?: string;
  evidenceDescription?: string;
  observations?: string;
  updatedAt: string;
  isActive: boolean;
}

export type QrReportType =
  | 'ACTO_INSEGURO'
  | 'CONDICION_INSEGURA'
  | 'PELIGRO_IDENTIFICADO'
  | 'INCIDENTE_TRABAJO'
  | 'ACCIDENTE_TRABAJO'
  | 'ENFERMEDAD_LABORAL'
  | 'PROPUESTA_MEJORA'
  | 'OTRO_SST';

export type QrReportPriority =
  | 'CRITICA_INMEDIATA'
  | 'ALTA'
  | 'MEDIA'
  | 'BAJA';

export type QrReportStatus =
  | 'RECIBIDO'
  | 'PENDIENTE_REVISION'
  | 'EN_EVALUACION'
  | 'REQUIERE_ATENCION_INMEDIATA'
  | 'EN_GESTION'
  | 'VINCULADO_ACPM'
  | 'ATENDIDO_PENDIENTE_VERIFICACION'
  | 'CERRADO'
  | 'NO_PROCEDE';

export interface QrReportInternalNote {
  id: string;
  author: string;
  date: string;
  comment: string;
}

export interface SstQrReport {
  id: string;
  consecutive: string; // e.g. "REP-2026-001"
  companyId: string;
  companyName: string;
  siteId: string;
  siteName: string;
  reportDate: string; // YYYY-MM-DD HH:mm
  reportType: QrReportType;
  location: string; // Área, proceso o lugar
  description: string;
  affectedPeople?: string;
  estimatedRisk: 'GRAVE_INMINENTE' | 'ALTO' | 'MEDIO' | 'BAJO';
  immediateActionTaken?: string;
  evidencePhotoUrl?: string;
  isAnonymous: boolean;
  reporterName?: string;
  reporterPhone?: string;
  reporterEmail?: string;
  reporterRole?: string;
  priority: QrReportPriority;
  status: QrReportStatus;
  assignedResponsible?: string;
  assignedDate?: string;
  dueDate?: string;
  closedAt?: string;
  closureJustification?: string;
  closureEvidenceUrl?: string;
  closureVerifiedBy?: string;
  isGraveOrImminentRisk: boolean;
  requiresImmediateCorrection: boolean;
  requiresInspection: boolean;
  requiresHazardMatrixReview: boolean;
  requiresFormalInvestigation: boolean;
  requiresAcpm: boolean;
  linkedAcpmId?: string;
  linkedAcpmCode?: string;
  linkedIpevr?: boolean;
  linkedIpevrDate?: string;
  linkedIpevrStatus?: 'PENDIENTE_GESTION' | 'VINCULADO_EXISTENTE' | 'NUEVO_PELIGRO_SOLICITADO';
  linkedHazardId?: string;
  linkedHazardCode?: string;
  linkedHazardDescription?: string;
  linkedAtelId?: string;
  linkedAtelCode?: string;
  internalNotes: QrReportInternalNote[];
  updatedAt: string;
}

export interface CommunicationProcedureSection {
  id: string;
  number: string;
  title: string;
  content: string;
  defaultContent: string;
  isEdited: boolean;
  updatedAt: string;
}

export interface CommunicationProcedure {
  code: string; // 'PR-SGSST-COM-001'
  version: string; // '1.0'
  title: string;
  effectiveDate: string;
  status: 'BORRADOR' | 'EN_REVISION' | 'APROBADO';
  reviewedBy: string;
  reviewDate?: string;
  approvedBy: string;
  approvalDate?: string;
  sections: CommunicationProcedureSection[];
  repositoryDocId?: string;
}

export interface CommunicationEffectivenessEvaluation {
  id: string;
  date: string;
  mechanismEvaluated: string;
  consultedPopulation: string;
  sampleSize: number;
  evaluationMethod: string;
  scorePercent: number;
  identifiedDifficulties: string;
  workerFeedback: string;
  opportunitiesForImprovement: string;
  derivedActions: string;
  responsibleName: string;
  followUpDate: string;
  linkedAcpmId?: string;
}

export interface CommunicationMetrics {
  totalScheduled: number;
  totalExecuted: number;
  totalOverdue: number;
  executionRate: number; // percentage
  totalReports: number;
  reportsByType: Record<QrReportType, number>;
  reportsByStatus: Record<QrReportStatus, number>;
  reportsPendingReview: number;
  reportsImmediateAttention: number;
  reportsLinkedToAcpm: number;
  averageAttentionHours: number;
  onTimeAttentionPercent: number;
  overallEffectivenessScore: number;
}

export interface CommunicationState {
  matrix: CommunicationMatrixItem[];
  stakeholders: CommunicationStakeholder[];
  channels: CommunicationChannel[];
  reports: SstQrReport[];
  procedure: CommunicationProcedure;
  evaluations: CommunicationEffectivenessEvaluation[];
  lastUpdated: string;
}
