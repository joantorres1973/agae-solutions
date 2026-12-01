// src/types/management-review.ts

export type ManagementReviewSessionType =
  | 'RENDICION_CUENTAS'
  | 'REVISION_ALTA_DIRECCION'
  | 'JORNADA_CONJUNTA';

export type ManagementReviewPeriodPreset =
  | 'ANUAL'
  | 'SEMESTRAL_1'
  | 'SEMESTRAL_2'
  | 'Q1'
  | 'Q2'
  | 'Q3'
  | 'Q4'
  | 'PERSONALIZADO';

export type PptxSectionKey =
  | 'portada'
  | 'resumen_ejecutivo'
  | 'indicadores'
  | 'plan_anual'
  | 'riesgos_inspecciones'
  | 'accidentes_salud'
  | 'capacitaciones'
  | 'auditorias'
  | 'hallazgos_acpm'
  | 'objetivos_legal'
  | 'recursos_mejora'
  | 'conclusiones_compromisos';

export interface SectionNarrative {
  analysis: string;
  observations: string;
  recommendations: string;
}

export interface ReviewAttendee {
  id: string;
  name: string;
  role: string;
  docNumber: string;
  organization: string;
  signatureMethod?: 'DIGITAL_PAD' | 'FISICO_ESCANEADO';
  signatureDataUrl?: string;
  signedAt?: string;
}

export interface ReviewCommitment {
  id: string;
  description: string;
  responsible: string;
  dueDate: string;
  status: 'PENDIENTE' | 'EN_PROCESO' | 'CUMPLIDO';
}

export interface ManagementReviewActa {
  consecutive: string;
  date: string;
  modality: 'PRESENCIAL' | 'VIRTUAL' | 'HIBRIDA';
  location: string;
  objective: string;
  topicsCovered: string[];
  attendees: ReviewAttendee[];
  conclusions: string;
  commitments: ReviewCommitment[];
  physicalSignedFileName?: string;
  physicalSignedFileUrl?: string;
  signedAt?: string;
}

export interface MissingDataAlert {
  section: PptxSectionKey;
  sectionTitle: string;
  reason: string;
}

export interface ManagementReviewAggregatedData {
  generatedAt: string;
  periodLabel: string;
  year: number;
  startDate: string;
  endDate: string;
  companyName: string;
  companyNit: string;
  economicActivity: string;
  riskLevel: string;
  sstResponsibleName: string;
  sstResponsibleLicense: string;
  activeWorkersCount: number;
  // 2. Resumen Ejecutivo
  executiveSummary: {
    standardsTotal: number;
    standardsCompliant: number;
    standardsPartial: number;
    standardsNonCompliant: number;
    standardsScorePercent: number;
    accountabilityReportsCount: number;
    accountabilityFinalizedCount: number;
    accountabilityAvgCompliance: number;
  };
  // 3. Indicadores existentes
  indicators: {
    structureCount: number;
    processCount: number;
    outcomeCount: number;
    structureAvg: number;
    processAvg: number;
    outcomeAvg: number;
    compliantCount: number;
    alertCount: number;
    criticalCount: number;
    items: Array<{
      code: string;
      name: string;
      category: string;
      value: number;
      goal: number;
      status: string;
    }>;
  };
  // 4. Plan Anual
  annualPlan: {
    totalActivities: number;
    executedCount: number;
    scheduledCount: number;
    pendingOrOverdueCount: number;
    compliancePercent: number;
    byCategory: Array<{ category: string; total: number; executed: number }>;
  };
  // 5. Riesgos e Inspecciones
  risksAndInspections: {
    totalHazards: number;
    criticalHazards: number; // Nivel I
    highHazards: number; // Nivel II
    mediumHazards: number; // Nivel III
    lowHazards: number; // Nivel IV
    totalInspections: number;
    closedInspections: number;
    openInspections: number;
    unsafeConditionsCount: number;
  };
  // 6. Accidentes, Incidentes y Salud Laboral
  atelAndHealth: {
    totalAtelEvents: number;
    accidentsCount: number;
    incidentsCount: number;
    diseasesCount: number;
    investigatedCount: number;
    absenteeismCases: number;
    absenteeismDays: number;
    pveProgramsCount: number;
  };
  // 7. Capacitaciones
  trainings: {
    totalScheduled: number;
    executedCount: number;
    pendingCount: number;
    compliancePercent: number;
    averageAttendanceRate: number;
    inductionsTotal: number;
    inductionsCompleted: number;
  };
  // 8. Auditorías
  audits: {
    totalAudits: number;
    closedAudits: number;
    averageCompliancePercent: number;
    totalConformities: number;
    totalNonConformities: number;
    totalOpportunities: number;
    latestAuditConsecutive?: string;
    latestAuditDate?: string;
  };
  // 9. Hallazgos y ACPM
  findingsAndAcpm: {
    totalFindings: number;
    openFindings: number;
    totalAcpm: number;
    acpmOpen: number;
    acpmInProgress: number;
    acpmClosed: number;
    acpmEffective: number;
    acpmIneffective: number;
    efficacyPercent: number;
  };
  // 10. Objetivos y Requisitos Legales
  objectivesAndLegal: {
    totalObjectives: number;
    objectivesOnTrack: number;
    objectivesAvgProgress: number;
    legalTotal: number;
    legalCompliant: number;
    legalPartial: number;
    legalNonCompliant: number;
    legalCompliancePercent: number;
  };
  // 11. Recursos y Mejora
  resourcesAndImprovement: {
    budgetPlannedCop: number;
    budgetExecutedCop: number;
    budgetExecutionPercent: number;
    budgetStatus: string;
    improvementActionsTotal: number;
    improvementActionsClosed: number;
    arlRecommendationsCount: number;
  };
  // Datos faltantes detectados
  missingDataAlerts: MissingDataAlert[];
}

export interface ReviewEvidenceAttachment {
  id: string;
  name: string;
  url: string;
  size?: string;
  uploadedAt: string;
}

export interface ManagementReviewSession {
  id: string;
  consecutive: string;
  organizationId: string;
  sessionType: ManagementReviewSessionType;
  periodPreset: ManagementReviewPeriodPreset;
  periodLabel: string;
  year: number;
  startDate: string;
  endDate: string;
  status: 'BORRADOR' | 'EN_REUNION' | 'CERRADA';
  narratives: Record<PptxSectionKey, SectionNarrative>;
  acta: ManagementReviewActa;
  pptxGeneratedAt?: string;
  pptxFileName?: string;
  evidences: ReviewEvidenceAttachment[];
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
  closedBy?: string;
  archivedToRepo?: boolean;
}
