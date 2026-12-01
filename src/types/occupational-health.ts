// src/types/occupational-health.ts
/**
 * TIPOS OFICIALES PARA EL CAPÍTULO 3.1: GESTIÓN DE LA SALUD Y MEDICINA LABORAL
 * Marco Regulatorio:
 * - Decreto 1072 de 2015, Artículo 2.2.4.6.24 (Gestión de la Salud)
 * - Resolución 2346 de 2007 (Evaluaciones médicas ocupacionales y profesiograma)
 * - Resolución 1918 de 2009 (Custodia y reserva legal de historias clínicas ocupacionales)
 * - Resolución 2400 de 1979 (Servicios de higiene y saneamiento básico)
 * - Resolución 2184 de 2019 (Código nacional de colores para manejo de residuos)
 * - Resolución 0312 de 2019, Estándares 3.1.1 al 3.1.9 (Ponderación total: 12.0%)
 */

export type MedicalExamType = 'INGRESO' | 'PERIODICO' | 'EGRESO' | 'POST_INCAPACIDAD' | 'CAMBIO_CARGO' | 'OTRA';

export interface RecommendationLetterVersion {
  id: string;
  versionNumber: number;
  issuedDate: string;
  communicatedBy: string;
  communicatedRole: string;
  administrativeInstructions: string;
  workerReceivedConfirmed?: boolean;
  workerReceivedDate?: string;
  deliveryEvidenceFileName?: string;
}

export type MedicalAptitudeConcept = 
  | 'APTO' 
  | 'APTO_CON_RECOMENDACIONES' 
  | 'APTO_CON_RESTRICCIONES_TEMPORALES' 
  | 'APTO_CON_RESTRICCIONES_PERMANENTES' 
  | 'NO_APTO';

export type ParaclinicalType = 
  | 'AUDIOMETRIA' 
  | 'VISIOMETRIA' 
  | 'ESPIROMETRIA' 
  | 'OSTEOMUSCULAR' 
  | 'ELECTROCARDIOGRAMA' 
  | 'LABORATORIO_CLINICO' 
  | 'TAMIZAJE_ALTURAS';

export type ParaclinicalResult = 
  | 'NORMAL' 
  | 'ALTERACION_LEVE_NO_LABORAL' 
  | 'ALTERACION_MODERADA_VIGILANCIA' 
  | 'ALTERACION_SEVERA_POSIBLE_ATEL';

export interface ParaclinicalTestDetail {
  type: ParaclinicalType;
  result: ParaclinicalResult;
  findings: string;
}

export interface OccupationalMedicalExamRecord {
  id: string;
  workerId: string;
  workerName: string;
  documentNumber: string;
  position: string;
  area: string;
  site: string;
  examType: MedicalExamType;
  examDate: string;
  nextDueDate: string;
  medicalIpsName: string;
  medicalLicenseNumber: string;
  doctorName: string;
  aptitudeConcept: MedicalAptitudeConcept;
  generalRecommendations: string;
  hasRestrictions: boolean;
  restrictionsSummary?: string;
  paraclinicalTests: ParaclinicalTestDetail[];
  certificateFileUrl?: string;
  complementaryFiles?: string[];
  recommendationsValidity?: string;
  administrativeMeasures?: string;
  followUpResponsible?: string;
  followUpStatus?: 'PENDIENTE' | 'EN_SEGUIMIENTO' | 'CUMPLIDO' | 'CERRADO';
  nextReviewDate?: string;
  workerCommunicated?: boolean;
  workerCommunicationDate?: string;
  communicationEvidenceFile?: string;
  linkedAcpmId?: string;
  letterHistory?: RecommendationLetterVersion[];
  followUpHistory?: {
    id: string;
    date: string;
    author: string;
    status: string;
    note: string;
    evidenceFile?: string;
    evidenceFileUrl?: string;
  }[];
  status: 'VIGENTE' | 'POR_VENCER' | 'VENCIDO';
}

export interface ProfesiogramItem {
  id: string;
  positionCode: string;
  positionTitle: string;
  area: string;
  riskLevelArl: 1 | 2 | 3 | 4 | 5;
  primaryHazards: string[];
  requiredParaclinicals: {
    type: ParaclinicalType;
    periodicity: 'INGRESO_Y_PERIODICO_ANUAL' | 'INGRESO_Y_BIANUAL' | 'SOLO_INGRESO' | 'EGRESO_OPCIONAL';
    specificEmphasis: string;
  }[];
  medicalContraindications: string[];
  ppeRequired: string[];
  formalTransmissionDate: string;
  ipsAcknowledgementReceived: boolean;
  version?: string;
  lastUpdatedDate?: string;
  validatedByDoctor?: string;
  doctorLicense?: string;
  approvedDocumentFile?: string;
  needsUpdate?: boolean;
}

export interface HealthDiagnosticSociodemographic {
  period: string; // "2026"
  ipsName: string;
  evaluatingDoctor: string;
  medicalLicense: string;
  totalEvaluatedWorkers: number;
  coveragePercentage: number;
  ageDistribution: { range: string; count: number; percentage: number }[];
  genderDistribution: { gender: 'M' | 'F'; count: number; percentage: number }[];
  seniorityDistribution: { range: string; count: number; percentage: number }[];
  educationDistribution: { level: string; count: number; percentage: number }[];
  morbidityFindings: {
    system: string;
    casesCount: number;
    percentage: number;
    priorityLevel: 'ALTA' | 'MEDIA' | 'BAJA';
    preventiveRecommendation: string;
  }[];
  pyramidRiskLevels: {
    sanos: number;
    conRecomendaciones: number;
    conRestricciones: number;
    noAptos: number;
  };
  executiveSummary: string;
  conclusions: string[];
  consolidatedPdfFileName?: string;
  generalInterventionNeeds?: string;
  lastUpdatedAt?: string;
}

export interface MedicalRecordCustodyRecord {
  id?: string;
  year?: number;
  registeredAt?: string;
  documentCode?: string;
  ipsName: string;
  ipsNit: string;
  ipsSstLicense: string;
  custodianDoctor: string;
  agreementDate: string;
  validUntil: string;
  protocolReference: string;
  verifiedStatus: 'VIGENTE' | 'POR_RENOVAR' | 'HISTORICO';
  contractFileName?: string;
  contractFileUrl?: string;
}

export interface MedicalRestrictionCase {
  id: string;
  workerId: string;
  workerName: string;
  position: string;
  area: string;
  origin: 'ENFERMEDAD_COMUN' | 'ENFERMEDAD_LABORAL' | 'ACCIDENTE_TRABAJO';
  issuingEntity: 'EPS' | 'ARL' | 'IPS_OCUPACIONAL';
  entityName: string;
  restrictionType: 'TEMPORAL' | 'DEFINITIVA' | 'REUBICACION' | 'ADAPTACION_PUESTO';
  startDate: string;
  reviewDate: string;
  detailedRestrictions: string;
  adaptationsImplemented: string;
  supervisorAcknowledged: boolean;
  supervisorName: string;
  workerAcknowledged: boolean;
  followUpStatus: 'EN_SEGUIMIENTO' | 'REUBICADO_ADAPTADO' | 'SUBSANADO_ALTA' | 'ACPM_ABIERTA' | 'PENDIENTE' | 'CUMPLIDO' | 'CERRADO';
  linkedAcpmId?: string;
  sourceExamId?: string;
  examDate?: string;
  recommendationType?: 'RECOMENDACION_MEDICA' | 'RESTRICCION_LABORAL' | 'AMBAS';
  validityPeriod?: string;
  evidenceFileName?: string;
  communicationDate?: string;
  letterGenerated?: boolean;
  followUpHistory?: {
    id: string;
    date: string;
    author: string;
    status: string;
    note: string;
    evidenceFile?: string;
    evidenceFileUrl?: string;
  }[];
}

export interface PreventiveHealthActivity {
  id: string;
  name: string;
  activityType:
    | 'ESTILOS_VIDA_SALUDABLE'
    | 'PROMOCION_Y_PREVENCION'
    | 'CAMPANA_PREVENCION'
    | 'HIGIENE_Y_SANEAMIENTO'
    | 'CONTROL_AGUA_POTABLE'
    | 'INTERVENCION_DIAGNOSTICO_SALUD';
  objective: string;
  scheduledDate: string;
  executedDate?: string;
  responsible: string;
  targetPopulation: string;
  executionStatus: 'PROGRAMADA' | 'EN_EJECUCION' | 'EJECUTADA';
  evidenceFileName?: string;
  evidenceUrl?: string;
  observations?: string;
  linkedTrainingId?: string;
}

export interface HealthPromotionProgram {
  id: string;
  name: string;
  category: 'CARDIOVASCULAR' | 'PAUSAS_ACTIVAS' | 'ANTITABACO_ALCOHOL' | 'SALUD_VISUAL' | 'VACUNACION';
  targetWorkers: number;
  executedSessions: number;
  participantsCount: number;
  coveragePercentage: number;
  responsible: string;
  status: 'PROGRAMADO' | 'EN_EJECUCION' | 'COMPLETADO';
}

export interface HygieneSanitationInspection {
  id: string;
  inspectionDate: string;
  siteName: string;
  inspector: string;
  bathroomsCountMen: number;
  bathroomsCountWomen: number;
  complianceRatio: boolean; // 1 por cada 15
  hygieneCondition: 'CONFORME' | 'OBSERVACIONES' | 'CRITICO';
  waterQualityTest: {
    labName: string;
    sampleDate: string;
    ircaScore: number; // IRCA < 5% Apta
    isPotable: boolean;
    chlorineResidualPpm: number;
    coliformsPresent: boolean;
    reportDocRef: string;
  };
  diningAreaCondition: 'CONFORME' | 'NO_CONFORME';
}

export interface WasteManagementRecord {
  period: string;
  hazardousWasteKg: number;
  recyclableWasteKg: number;
  organicWasteKg: number;
  nonRecyclableWasteKg: number;
  licensedManagerName: string;
  lastManifestNumber: string;
  lastDisposalCertificate: string;
  compliancePgir: boolean;
}

export interface HealthProcedureSection {
  number: number;
  title: string;
  content: string;
}

export interface HealthProcedure18Sections {
  code: string; // PR-SGSST-MED-001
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
  sections: HealthProcedureSection[];
}

export interface OccupationalHealthState {
  diagnostic: HealthDiagnosticSociodemographic;
  exams: OccupationalMedicalExamRecord[];
  profesiograms: ProfesiogramItem[];
  custody: MedicalRecordCustodyRecord;
  custodyHistory?: MedicalRecordCustodyRecord[];
  restrictions: MedicalRestrictionCase[];
  promotions: HealthPromotionProgram[];
  preventiveActivities?: PreventiveHealthActivity[];
  hygiene: HygieneSanitationInspection[];
  waste: WasteManagementRecord;
  procedure: HealthProcedure18Sections;
}
