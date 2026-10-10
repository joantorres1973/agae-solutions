// src/types/verification-audit.ts
/**
 * TIPOS OFICIALES PARA EL CAPÍTULO 6: VERIFICACIÓN DEL SG-SST
 * (Estándares 6.1.1, 6.1.2, 6.1.3, 6.1.4 y 6.1.5 - 5.0% del SG-SST total)
 * 
 * Normativa colombiana aplicable:
 * - Decreto 1072 de 2015 Art. 2.2.4.6.19 (Indicadores del SG-SST)
 * - Decreto 1072 de 2015 Art. 2.2.4.6.20 (Indicadores de Estructura)
 * - Decreto 1072 de 2015 Art. 2.2.4.6.21 (Indicadores de Proceso)
 * - Decreto 1072 de 2015 Art. 2.2.4.6.22 (Indicadores de Resultado)
 * - Decreto 1072 de 2015 Art. 2.2.4.6.29 (Auditoría de cumplimiento del SG-SST)
 * - Decreto 1072 de 2015 Art. 2.2.4.6.30 (Alcance de la auditoría de cumplimiento - 14 aspectos)
 * - Decreto 1072 de 2015 Art. 2.2.4.6.31 (Revisión por la alta dirección - 22 entradas)
 * - Decreto 1072 de 2015 Art. 2.2.4.6.13 (Archivo y custodia obligatoria a 20 años)
 * - Resolución 0312 de 2019 Estándares 6.1.1 al 6.1.5
 */

export type IndicatorCategory = 'ESTRUCTURA' | 'PROCESO' | 'RESULTADO';
export type IndicatorPeriodicity = 'MENSUAL' | 'TRIMESTRAL' | 'SEMESTRAL' | 'ANUAL';
export type IndicatorTrend = 'MEJORANDO' | 'ESTABLE' | 'DETERIORANDO';
export type IndicatorComplianceStatus = 'CUMPLIDO' | 'EN_ALERTA' | 'DESVIADO_CRITICO';

/**
 * 1. Ficha Técnica de Indicador (Estándares 6.1.1, 6.1.2 y 6.1.3 - Dec. 1072 Arts. 2.2.4.6.20 a 22)
 */
export interface TechnicalIndicatorRecord {
  id: string;
  code: string; // ej: IND-EST-01, IND-PRO-03, IND-RES-02
  name: string;
  category: IndicatorCategory;
  standardCode: '6.1.1' | '6.1.2' | '6.1.3';
  decreto1072Article: string;
  definition: string;
  interpretation: string;
  mathematicalFormula: string;
  sourceData: string;
  periodicity: IndicatorPeriodicity;
  unitOfMeasurement: 'PORCENTAJE' | 'TASA' | 'NUMERO_ABSOLUTO' | 'DIAS';
  targetGoal: number; // Meta esperada ej: 90%, 100%, 0
  baselineHistoric: number; // Línea base histórica
  toleranceMinimum: number; // Umbral mínimo de alerta
  responsibleRole: string;
  disseminationAudiences: string[]; // Alta Dirección, COPASST, Trabajadores
  
  // Mediciones históricas del periodo fiscal vigente
  measurements: {
    period: string; // ej: 2025-Q1, 2025-Q4, 2025-Anual
    calculatedValue: number;
    status: IndicatorComplianceStatus;
    numeratorValue?: number;
    denominatorValue?: number;
    analysisObservations: string;
    actionPlanRequired: boolean;
    linkedAcpmCode?: string;
  }[];

  latestCalculatedValue: number;
  latestStatus: IndicatorComplianceStatus;
  trend: IndicatorTrend;
  lastCalculatedDate: string;
}

/**
 * 2. Auditoría Interna Anual del SG-SST (Estándar 6.1.4 - Dec. 1072 Arts. 2.2.4.6.29 y 30)
 */
export type AuditFindingType = 'CONFORME' | 'OPORTUNIDAD_MEJORA' | 'NO_CONFORMIDAD_MENOR' | 'NO_CONFORMIDAD_MAYOR';

export interface AuditAspectEvaluation {
  aspectId: number; // 1 a 14 según Decreto 1072 Art. 2.2.4.6.30
  aspectTitle: string; // ej: "Cumplimiento de la política", "Gestión del cambio", etc.
  legalRequirementSummary: string;
  auditedEvidenceSample: string;
  findingType: AuditFindingType;
  auditorComments: string;
  responsibleProcess: string;
  associatedAcpmCode?: string;
}

export interface InternalAuditProgram {
  id: string;
  consecutive: string; // ej: AUD-INT-2025-001
  auditPeriodYear: number;
  auditDates: string; // ej: 2025-11-10 al 2025-11-14
  auditType: 'AUDITORIA_INTERNA_DE_CUMPLIMIENTO';
  leadAuditorName: string;
  leadAuditorQualification: string; // Licencia SST, Certificado Auditor Interno ISO 45001 (50h)
  auditTeamMembers: string[];
  copasstObservers: string[];
  auditScope: string; // Cobertura total de los 14 numerales del Art. 2.2.4.6.30
  auditObjectives: string;
  
  // Evaluación de los 14 aspectos obligatorios del Decreto 1072
  aspectEvaluations: AuditAspectEvaluation[];
  
  conformingCount: number;
  improvementCount: number;
  minorNcCount: number;
  majorNcCount: number;
  overallComplianceScorePercent: number; // 0 - 100
  
  leadAuditorExecutiveSummary: string;
  strengthsIdentified: string[];
  criticalConclusions: string[];
  correctiveActionsRequiredCount: number;
  
  copasstConsultationDate: string;
  copasstConsultationActaRef: string;
  socializedToCopasstDate: string;
  
  reportApprovalDate: string;
  auditReportFileUrl?: string;
  status: 'PROGRAMADA' | 'EN_EJECUCION' | 'INFORME_EMITIDO' | 'SOCIALIZADA_Y_CERRADA';
}

/**
 * 3. Revisión por la Alta Dirección Anual (Estándar 6.1.5 - Dec. 1072 Art. 2.2.4.6.31)
 */
export interface ManagementReviewAgendaItem {
  id: number; // 1 a 22 según Art. 2.2.4.6.31
  topicTitle: string;
  analysisSummary: string;
  conclusions: string;
  strategicDecisionsAndDirectives: string;
  assignedBudgetAction?: string;
  responsibleName: string;
  dueDate: string;
  linkedAcpmId?: string;
}

export interface AnnualManagementReview {
  id: string;
  consecutive: string; // ej: RAD-2025-001
  reviewYear: number;
  meetingDate: string;
  generalManagerName: string; // Representante Legal
  generalManagerRole: string;
  sstLeaderName: string;
  sstLeaderRole: string;
  copasstPresidentName: string;
  financialManagerName: string;
  attendeesCount: number;
  meetingDurationHours: number;
  
  // 22 Entradas Obligatorias del Decreto 1072 Art. 2.2.4.6.31
  agendaItems: ManagementReviewAgendaItem[];
  
  overallSystemSuitability: 'CONVENIENTE_ADECUADO_Y_EFICAZ' | 'REQUIERE_AJUSTES_ESTRUCTURALES' | 'NO_ADECUADO';
  budgetApprovedNextYearCop: number;
  strategicDirectivesSummary: string;
  
  digitalSignatures: {
    generalManager: {
      signed: boolean;
      date?: string;
      hash?: string;
    };
    sstLeader: {
      signed: boolean;
      date?: string;
      hash?: string;
    };
    copasstPresident: {
      signed: boolean;
      date?: string;
      hash?: string;
    };
  };
  
  copasstCommunicationDate: string;
  copasstCommunicationActRef: string;
  archivedTo20YearsRepository: boolean;
  status: 'BORRADOR' | 'APROBADA_ALTA_DIRECCION' | 'CUSTODIADA_EN_REPOSITORIO';
}

/**
 * 4. Procedimiento Institucional Oficial de 18 Secciones (PR-SGSST-VER-001)
 */
export interface VerificationProcedureSection {
  id: number;
  title: string;
  content: string;
  legalBasis: string;
  isCustomized: boolean;
}

export interface VerificationProcedure {
  code: string; // PR-SGSST-VER-001
  title: string;
  version: string;
  approvalDate: string;
  sections: VerificationProcedureSection[];
  digitalSignatures: {
    employer: {
      name: string;
      role: string;
      signed: boolean;
      date?: string;
      signatureHash?: string;
    };
    sstLeader: {
      name: string;
      role: string;
      license: string;
      signed: boolean;
      date?: string;
      signatureHash?: string;
    };
    copasstPresident: {
      name: string;
      role: string;
      signed: boolean;
      date?: string;
      signatureHash?: string;
    };
  };
  archivedTo20YearsRepository: boolean;
  repositoryRecordId?: string;
}

/**
 * Estado Global del Capítulo 6: Verificación del SG-SST (6.1)
 */
export interface VerificationGlobalState {
  indicators: TechnicalIndicatorRecord[];
  auditPrograms: InternalAuditProgram[];
  managementReviews: AnnualManagementReview[];
  procedure: VerificationProcedure;
}
