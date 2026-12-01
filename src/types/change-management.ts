// src/types/change-management.ts
/**
 * TIPOS OFICIALES PARA EL ESTÁNDAR 2.8.1: GESTIÓN DEL CAMBIO
 * Marco Regulatorio:
 * - Decreto 1072 de 2015, Artículo 2.2.4.6.26 (Gestión del cambio)
 * - Decreto 1072 de 2015, Artículo 2.2.4.6.8 Parágrafo 2 (Participación del COPASST)
 * - Decreto 1072 de 2015, Artículo 2.2.4.6.13 (Retención documental por 20 años)
 * - Resolución 0312 de 2019, Estándar 2.8.1 (Procedimiento para la Gestión del Cambio - 1.0%)
 */

export type ChangeCategory = 'INTERNO' | 'EXTERNO';

export type ChangeSourceType =
  // Categorías unificadas conforme a la norma (Art. 2.2.4.6.26)
  | 'PROCESOS'
  | 'INSTALACIONES'
  | 'EQUIPOS'
  | 'MAQUINARIA'
  | 'METODOS_TRABAJO'
  | 'PERSONAL'
  | 'SUSTANCIAS_QUIMICAS'
  | 'TECNOLOGIA'
  | 'NORMATIVIDAD'
  // Compatibilidad con registros históricos
  | 'NUEVO_PROCESO'
  | 'METODO_TRABAJO'
  | 'INSTALACIONES_LOCATIVAS'
  | 'MAQUINARIA_EQUIPOS'
  | 'CAMBIO_ORGANIZACIONAL'
  | 'CARGOS_CRITICOS'
  | 'NUEVA_LEGISLACION'
  | 'AVANCE_TECNOLOGICO'
  | 'EMERGENCIA_SANITARIA'
  | 'PROVEEDORES_CRITICOS';

export type ChangeStatus =
  | 'RADICADO'
  | 'EN_EVALUACION'
  | 'PENDIENTE_CONTROLES'
  | 'AUTORIZADO'
  | 'EN_IMPLEMENTACION'
  | 'CERRADO'
  | 'RECHAZADO'
  | 'CANCELADO'
  // Compatibilidad con estados históricos
  | 'SOLICITADO'
  | 'EVALUACION_SST'
  | 'CONCEPTO_COPASST'
  | 'APROBADO_CON_PLAN'
  | 'VERIFICACION_POST'
  | 'CERRADO_EFECTIVO';

export type ChangeRiskLevel =
  | 'I_NO_ACEPTABLE'
  | 'II_ACEPTABLE_CONTROL'
  | 'III_MEJORABLE'
  | 'IV_ACEPTABLE';

export type TransitionActionCategory =
  | 'CAPACITACION'
  | 'POE_PROCEDIMIENTO'
  | 'CONTROL_INGENIERIA'
  | 'MEDICO'
  | 'EPP'
  | 'SENALIZACION'
  | 'PLAN_EMERGENCIAS';

export interface PreChangeHazardAssessment {
  id: string;
  hazardCategory: string; // Biomecánico, Mecánico, Eléctrico, Químico, etc.
  specificHazard: string;
  potentialHarm: string;
  exposedWorkersCount: number;
  inherentRisk: ChangeRiskLevel;
  hierarchyControls: {
    elimination?: string;
    substitution?: string;
    engineering?: string;
    administrative?: string;
    epp?: string;
  };
  residualRisk: ChangeRiskLevel;
  requiresIpecUpdate: boolean;
  requiresAnnualPlanUpdate: boolean;
  linkedHazardMatrixId?: string;
  linkedHazardMatrixCode?: string;
  responsible?: string;
  dueDate?: string;
  evidenceRef?: string;
}

export interface CopasstConcept {
  actaNumber: string;
  meetingDate: string;
  verdict: 'FAVORABLE_SIN_OBSERVACIONES' | 'FAVORABLE_CON_RECOMENDACIONES' | 'REQUIERE_AJUSTES_PREVIOS' | 'DESFAVORABLE';
  recommendations: string;
  presidentSigned: boolean;
  presidentName: string;
  secretarySigned: boolean;
  secretaryName: string;
  signatureDate: string;
}

export interface TransitionActionItem {
  id: string;
  description: string;
  category: TransitionActionCategory;
  responsible: string;
  deadline: string;
  status: 'PENDIENTE' | 'EN_PROGRESO' | 'COMPLETADA';
  completionDate?: string;
  evidenceRef?: string;
}

export interface PostImplementationVerification {
  verificationDate: string;
  inspector: string;
  inspectorRole: string;
  incidentsReported: number;
  unplannedDeviations: string;
  effectivenessScore: number; // 0 a 100%
  isSuccessful: boolean;
  ipecUpdated: boolean;
  ipecUpdatedDate?: string;
  annualPlanUpdated: boolean;
  annualPlanUpdatedDate?: string;
  closedBy: string;
  closingDate: string;
  closingNotes: string;
}

export interface ChangeManagementRecord {
  id: string;
  code: string; // MOC-2026-001
  title: string;
  requestDate: string;
  targetImplementationDate: string;
  requesterName: string;
  requesterRole: string;
  areaAffected: string;
  category: ChangeCategory;
  sourceType: ChangeSourceType;
  description: string;
  justification: string;
  status: ChangeStatus;
  overallInherentRisk: ChangeRiskLevel;
  overallResidualRisk: ChangeRiskLevel;
  hazardAssessments: PreChangeHazardAssessment[];
  copasstConcept?: CopasstConcept;
  transitionPlan: TransitionActionItem[];
  postVerification?: PostImplementationVerification;
  linkedAcpmId?: string;
  repositoryDocId?: string;
  retentionYears: number; // 20 años según Art. 2.2.4.6.13
  signatures: {
    managerSigned: boolean;
    managerName: string;
    managerDate?: string;
    sstLeaderSigned: boolean;
    sstLeaderName: string;
    sstLicense: string;
    sstLeaderDate?: string;
  };
  // Campos del Expediente Único Optimizado (Art. 2.2.4.6.26)
  possibleSstImpacts?: string;
  hasSstImpact?: boolean; // Si es false, evaluación simplificada con justificación
  noImpactJustification?: string;
  noImpactReviewedBy?: string;
  noImpactReviewDate?: string;
  linkedHazardMatrixIds?: string[];
  linkedDocumentIds?: string[];
  linkedWorkPlanIds?: string[];
  linkedTrainingIds?: string[];
  copasstParticipationRequired?: boolean;
  authorization?: {
    authorizedBy: string;
    authorizedRole: string;
    authorizedDate: string;
    preControlsVerified: boolean;
    notes?: string;
  };
  rejectionJustification?: string;
  implementationNotes?: string;
  workerCommunicationDone?: boolean;
  workerCommunicationDetails?: string;
  evidences?: {
    id: string;
    name: string;
    stage: 'EVALUACION' | 'IMPLEMENTACION' | 'VERIFICACION';
    date: string;
    fileRef: string;
  }[];
}

export interface ChangeProcedureSection {
  number: number;
  title: string;
  content: string;
}

export interface ChangeProcedure18Sections {
  code: string; // PR-SGSST-CAM-001
  title: string;
  version: string;
  effectiveDate: string;
  reviewDate: string;
  retentionPeriodYears: number; // 20
  storageLocation: string;
  approvals: {
    manager: {
      name: string;
      role: string;
      signed: boolean;
      signedAt?: string;
      token?: string;
    };
    sstLeader: {
      name: string;
      role: string;
      license: string;
      signed: boolean;
      signedAt?: string;
      token?: string;
    };
    copasst: {
      presidentName: string;
      secretaryName: string;
      signed: boolean;
      signedAt?: string;
      token?: string;
    };
  };
  changeHistory: {
    version: string;
    date: string;
    description: string;
    author: string;
  }[];
  sections: ChangeProcedureSection[];
}
