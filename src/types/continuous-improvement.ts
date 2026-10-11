// src/types/continuous-improvement.ts
/**
 * Tipos oficiales para el Capítulo 7: Mejoramiento (Estándares 7.1.1 al 7.1.4 - 10.0% del SG-SST)
 * Conforme a Resolución 0312 de 2019 y Decreto 1072 de 2015 (Artículos 2.2.4.6.33 y 2.2.4.6.34).
 */

export type ImprovementActionType = 'PREVENTIVA' | 'CORRECTIVA' | 'MEJORA_CONTINUA';

export type ImprovementOriginType = 
  | 'AUDITORIA_INTERNA' 
  | 'INVESTIGACION_ATEL' 
  | 'REVISION_ALTA_DIRECCION' 
  | 'INSPECCION_SST' 
  | 'RECOMENDACION_ARL' 
  | 'REPORTE_TRABAJADOR' 
  | 'REQUISITO_LEGAL' 
  | 'EVALUACION_ESTANDARES';

export type CauseAnalysisMethodology = 'CINCO_PORQUES' | 'ISHIKAWA_6M' | 'ARBOL_DE_CAUSAS' | 'METODO_COMBINADO';

export type ImprovementActionStatus = 
  | 'ABIERTA' 
  | 'EN_ANALISIS' 
  | 'PLANIFICADA' 
  | 'EN_EJECUCION' 
  | 'CERRADA_PENDIENTE_EFICACIA' 
  | 'EFICAZ_CERRADA' 
  | 'NO_EFICAZ_REABIERTA';

export type EfficacyVerdict = 'EFICAZ' | 'NO_EFICAZ' | 'PENDIENTE_EVALUACION';

/**
 * 7.1.1: Acción Preventiva, Correctiva o de Mejora (ACPM)
 */
export interface IshikawaCauses {
  manoDeObra: string[];
  metodo: string[];
  maquinaria: string[];
  materiales: string[];
  medioAmbiente: string[];
  medicion: string[];
}

export interface FiveWhysChain {
  why1: string;
  why2: string;
  why3: string;
  why4: string;
  why5: string;
  rootCauseConclusion: string;
}

export interface ImprovementActionPlanItem {
  id: string;
  activity: string;
  responsible: string;
  targetDate: string;
  completionDate?: string;
  allocatedBudget: number;
  status: 'PENDIENTE' | 'EN_PROGRESO' | 'COMPLETADA';
  evidenceUrl?: string;
  evidenceName?: string;
}

export interface SstImprovementAction {
  id: string;
  code: string; // e.g. "ACPM-SST-2025-001"
  type: ImprovementActionType;
  origin: ImprovementOriginType;
  originReference: string; // e.g. "Informe Auditoría AUD-2025-01 / Aspecto 6"
  standardCodeRel: '7.1.1' | '7.1.2' | '7.1.3' | '7.1.4';
  title: string;
  descriptionNonConformity: string;
  immediateContainmentAction: string;
  methodology: CauseAnalysisMethodology;
  immediateCauses: {
    unsafeActs: string[];
    unsafeConditions: string[];
  };
  basicCauses: {
    personalFactors: string[];
    workJobFactors: string[];
  };
  ishikawaAnalysis?: IshikawaCauses;
  fiveWhysAnalysis?: FiveWhysChain;
  actionPlan: ImprovementActionPlanItem[];
  responsibleLeader: string;
  openDate: string;
  committedCloseDate: string;
  actualCloseDate?: string;
  status: ImprovementActionStatus;
  efficacyVerdict: EfficacyVerdict;
  efficacyEvaluationDate?: string;
  efficacyEvaluatorName?: string;
  efficacyNotes?: string;
  recurrenceDetected: boolean;
  totalBudgetCop: number;
  evidenceIds: string[];
}

/**
 * 7.1.2: Registro de Recomendaciones de ARL y Autoridades
 */
export interface ArlAuthorityRecommendation {
  id: string;
  code: string; // e.g. "REC-ARL-2025-04"
  entity: 'ARL_SURA' | 'MINISTERIO_DEL_TRABAJO' | 'SECRETARIA_DE_SALUD' | 'BOMBEROS';
  visitDate: string;
  technicalSpecialist: string;
  officialDocketNumber: string; // Número de radicado oficial de la ARL o acta
  focusArea: 'BIOMECANICO' | 'HIGIENE_RUIDO' | 'PSICOSOCIAL' | 'TRABAJO_EN_ALTURAS' | 'EMERGENCIAS' | 'LEGAL_0312';
  findingDescription: string;
  recommendedTechnicalMeasure: string;
  priorityLevel: 'CRITICA' | 'ALTA' | 'MEDIA';
  interventionDeadline: string;
  implementationProgressPercent: number; // 0 - 100%
  status: 'ABIERTA' | 'EN_EJECUCION' | 'CERRADA_SATISFACTORIA';
  closingDate?: string;
  closingEvidenceSummary?: string;
  linkedAcpmCode?: string;
}

/**
 * 7.1.3: Plan de Mejoramiento Institucional derivado de Autoevaluación
 */
export interface InstitutionalImprovementPlan {
  id: string;
  fiscalYear: number;
  selfEvaluationScore: number; // e.g. 96.25%
  ratingLevel: 'ACEPTABLE' | 'MODERADAMENTE_ACEPTABLE' | 'CRITICO';
  legalResolutionReference: 'Resolución 0312 de 2019 Arts. 27 y 28 / Dec. 1072 Art. 2.2.4.6.34';
  filingPlatform: 'FONDO_RIESGOS_LABORALES_MINTRABAJO';
  filingNumber: string; // e.g. "RAD-FRL-2025-88912"
  filingDate: string;
  arlTransmissionDate: string;
  arlDocketNumber: string; // e.g. "RAD-ARL-SURA-2025-992144"
  priorityStrategicObjectives: string[];
  copasstApprovalDate: string;
  managementCommitmentBudgetCop: number;
  progressPercent: number;
  status: 'FORMULADO' | 'RADICADO_MINTRABAJO' | 'EN_SEGUIMIENTO_ARL' | 'CONCLUIDO_CONFORME';
}

/**
 * 7.1.4: Evaluación Sistemática de la Eficacia
 */
export interface EfficacyAuditMetric {
  totalClosedActions: number;
  verifiedEffectiveActions: number;
  ineffectiveActions: number;
  reopenedActions: number;
  efficacyPercentage: number; // (verifiedEffective / totalClosed) * 100
  targetEfficacyPercentage: number; // e.g. 85%
  recurrenceRate: number; // porcentaje de reincidencias
  complianceStatus: 'CONFORME_EFICAZ' | 'EN_RIESGO' | 'CRITICO_INEFICAZ';
}

/**
 * Procedimiento Oficial de 18 Secciones para Capítulo 7 (PR-SGSST-MEJ-001)
 */
export interface ImprovementProcedureSection {
  sectionNumber: number;
  title: string;
  content: string;
  legalBasis: string;
  isMandatory: boolean;
  version: string;
  lastUpdated: string;
}

export interface ImprovementProcedure {
  code: string; // "PR-SGSST-MEJ-001"
  name: string; // "Procedimiento para la Gestión de Acciones Preventivas, Correctivas y de Mejora Continua (ACPM)"
  version: string; // "3.0"
  effectiveDate: string; // "2025-01-15"
  reviewFrequencyMonths: number; // 12
  approvalStatus: 'BORRADOR' | 'EN_REVISION' | 'APROBADO_VIGENTE';
  legalArchivalYears: number; // 20 años según Decreto 1072 Art. 2.2.4.6.13
  employerSignature: {
    signed: boolean;
    signerName: string;
    signerRole: string;
    signedAt?: string;
  };
  sstLeaderSignature: {
    signed: boolean;
    signerName: string;
    licenseNumber: string;
    signedAt?: string;
  };
  copasstSignature: {
    signed: boolean;
    signerName: string;
    representativeRole: string;
    signedAt?: string;
  };
  sections: ImprovementProcedureSection[];
}

export interface ImprovementGlobalState {
  actions: SstImprovementAction[];
  arlRecommendations: ArlAuthorityRecommendation[];
  institutionalPlan: InstitutionalImprovementPlan;
  procedure: ImprovementProcedure;
}
