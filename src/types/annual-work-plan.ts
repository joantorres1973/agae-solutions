// src/types/annual-work-plan.ts
// Centro Operativo del Plan Anual de Trabajo SG-SST (Estándar 2.1.4 - Res. 0312/19 y Dec. 1072/15)

export type AnnualPlanCategory =
  | 'ORGANIZACION_ADMINISTRACION'
  | 'RESPONSABILIDADES_RECURSOS'
  | 'PELIGROS_RIESGOS_GTC45'
  | 'REQUISITOS_LEGALES'
  | 'CAPACITACION_ENTRENAMIENTO'
  | 'MEDICINA_SALUD_PREVENCION'
  | 'INSPECCIONES_SEGURIDAD'
  | 'EMERGENCIAS_PREPARACION'
  | 'COMITES_PARTICIPACION'
  | 'INVESTIGACION_ATEL'
  | 'INDICADORES_OBJETIVOS'
  | 'AUDITORIA_REVISION_DIRECCION'
  | 'MEJORA_CONTINUA_ACPM'
  | 'ACTIVIDADES_ADICIONALES_EVAL_INICIAL';

export type LegalRequirementType =
  | 'OBLIGACION_LEGAL'
  | 'CONDICIONAL_APLICABLE'
  | 'RECOMENDADA_MEJORA';

export type ActivityExecutionStatus =
  | 'PROGRAMADA'
  | 'EN_EJECUCION'
  | 'EJECUTADA_PENDIENTE_VERIFICACION'
  | 'CUMPLIDA_VERIFICADA'
  | 'VENCIDA'
  | 'REPROGRAMADA'
  | 'CANCELADA';

export type ActivityPeriodicity =
  | 'UNICA'
  | 'DIARIA'
  | 'SEMANAL'
  | 'MENSUAL'
  | 'BIMESTRAL'
  | 'TRIMESTRAL'
  | 'SEMESTRAL'
  | 'ANUAL'
  | 'PERSONALIZADA'
  | 'PUNTUAL';

export interface MonthScheduleItem {
  id: string;
  month: number; // 1 to 12
  monthName: string;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime?: string; // HH:mm
  occurrenceIndex?: number; // 1..N
  periodLabel?: string; // e.g. "Semana 12", "Día 2026-05-10", "Mes Mayo"
  status: ActivityExecutionStatus;
  executionDate?: string;
  registeredBy?: string;
  executionDescription?: string;
  evidenceFileName?: string;
  evidenceUrl?: string;
  linkedModuleId?: string;
  observations?: string;
  resultsObtained?: string;
  verifiedBy?: string;
  verifiedDate?: string;
  reprogrammedReason?: string;
  reprogrammedNewDate?: string;
  cancellationReason?: string;
}

export interface LinkedModuleReference {
  code:
    | 'TRAINING'
    | 'LEGAL_MATRIX'
    | 'MATRIX'
    | 'INSPECTIONS'
    | 'COMMITTEES'
    | 'CCL'
    | 'HEALTH'
    | 'ATEL'
    | 'EPIDEMIOLOGY'
    | 'EMERGENCY'
    | 'VERIFICATION'
    | 'IMPROVEMENT'
    | 'EVALUATION'
    | 'DOCUMENTATION';
  label: string;
  referenceId?: string;
  referenceName?: string;
}

export interface ActivityHistoryItem {
  id: string;
  date: string;
  user: string;
  action: 'CREADA' | 'EDITADA' | 'REPROGRAMADA' | 'EJECUTADA' | 'VERIFICADA' | 'DESACTIVADA' | 'REACTIVADA';
  detail: string;
}

export interface AnnualPlanActivityItem {
  id: string;
  code: string; // e.g. "PAT-001"
  category: AnnualPlanCategory;
  title: string;
  description: string;
  objective: string; // Objetivo o resultado esperado
  legalBasis: string; // e.g. "Decreto 1072 Art. 2.2.4.6.8 num 7"
  requirementType: LegalRequirementType;
  applicabilityCondition?: string; // e.g. "Universal", ">50 trabajadores o Riesgo IV/V"
  periodicity: ActivityPeriodicity;
  primaryResponsible: string;
  supportResponsible?: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  scheduledMonths: number[]; // Array of months 1..12
  monthlyOccurrences: MonthScheduleItem[];
  methodology: string; // Metodología de ejecución
  resources: {
    human: string;
    technical: string;
    financial: number;
  };
  expectedEvidences: string;
  verificationCriterion: string;
  priority: 'ALTA' | 'MEDIA' | 'BAJA';
  linkedModule?: LinkedModuleReference;
  originRecordId?: string;
  originRecordCode?: string;
  customScheduledDates?: string[]; // Fechas específicas YYYY-MM-DD cuando periodicity === 'PERSONALIZADA'
  targetGoal?: string; // Meta cuantitativa o cualitativa
  emailNotificationEnabled?: boolean;
  observations: string;
  isActive: boolean;
  deactivationReason?: string;
  history: ActivityHistoryItem[];
}

export interface LinkToAnnualPlanConfig {
  enabled: boolean;
  mode: 'NEW' | 'EXISTING';
  existingActivityId?: string;
  periodicity: ActivityPeriodicity;
  startDate: string;
  endDate?: string;
  scheduledMonths: number[];
  customScheduledDates: string[];
  responsibleName: string;
  supportResponsible?: string;
  resourcesHuman?: string;
  resourcesTechnical?: string;
  resourcesFinancial?: number;
  targetGoal?: string;
  priority?: 'ALTA' | 'MEDIA' | 'BAJA';
  emailNotificationEnabled?: boolean;
}

export interface PlanSignature {
  name: string;
  role: string;
  licenseOrId?: string;
  signed: boolean;
  signedAt?: string;
}

export interface AnnualWorkPlanDocument {
  id: string;
  year: number;
  companyName: string;
  companyNit: string;
  economicActivity: string;
  riskClass: string;
  employeeCount: number;
  version: string;
  status: 'BORRADOR' | 'EN_REVISION' | 'APROBADO_VIGENTE';
  generalObjectives: string[];
  specificGoals: string[];
  preparationDate: string;
  sstLeaderSignature: PlanSignature;
  copasstSignature: PlanSignature;
  employerSignature: PlanSignature;
  activities: AnnualPlanActivityItem[];
}

export interface AnnualPlanCalculatedMetrics {
  totalActivities: number;
  activeActivities: number;
  totalOccurrences: number;
  dueToDateOccurrences: number; // Exigibles a la fecha (meses <= mes actual o fecha <= hoy)
  verifiedToDateOccurrences: number; // Cumplidas y verificadas a la fecha
  inProgressOccurrences: number;
  pendingVerificationOccurrences: number;
  overdueOccurrences: number; // Vencidas a la fecha
  compliancePercentageToDate: number; // (verifiedToDate / dueToDate) * 100
  annualProgressPercentage: number; // (verifiedTotal / totalOccurrences) * 100
  hasDueActivities: boolean;
  categoryBreakdown: Record<
    AnnualPlanCategory,
    {
      categoryName: string;
      totalOccurrences: number;
      dueOccurrences: number;
      verifiedOccurrences: number;
      compliancePercentage: number;
    }
  >;
  monthlyBreakdown: Array<{
    month: number;
    monthName: string;
    scheduledCount: number;
    verifiedCount: number;
    overdueCount: number;
    pendingCount: number;
    compliancePercentage: number;
  }>;
}
