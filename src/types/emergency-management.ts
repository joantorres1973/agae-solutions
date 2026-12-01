// src/types/emergency-management.ts
/**
 * TIPOS OFICIALES PARA EL CAPÍTULO 5: GESTIÓN DE AMENAZAS Y EMERGENCIAS
 * (Estándares 5.1.1, 5.1.2 y 5.1.3 - 10.0% del SG-SST total)
 * 
 * Normativa colombiana aplicable:
 * - Decreto 1072 de 2015 Art. 2.2.4.6.25 (Prevención, preparación y respuesta ante emergencias)
 * - Ley 1523 de 2012 (Política Nacional de Gestión del Riesgo de Desastres)
 * - Resolución 0312 de 2019 Estándares 5.1.1, 5.1.2 y 5.1.3
 * - Resolución 2400 de 1979 (Higiene y Seguridad Industrial - Título VI Contraincendios)
 * - Resolución 0705 de 2007 (Dotación y botiquines de primeros auxilios)
 * - Norma Técnica Colombiana NTC 2885 / NFPA 10 (Extintores portátiles contra incendios)
 * - Decreto 1072 de 2015 Art. 2.2.4.6.13 (Archivo y custodia obligatoria a 20 años)
 */

import type { PonFlowchartGraph } from './pon-flowchart';

export type ThreatOrigin = 'NATURAL' | 'TECNOLOGICA' | 'SOCIAL';
export type ThreatFrequencyRating = 'POSIBLE' | 'PROBABLE' | 'INMINENTE';
export type VulnerabilityLevelColor = 'VERDE_BUENO' | 'AMARILLO_REGULAR' | 'ROJO_MALO';
export type OverallEmergencyRiskLevel = 'BAJO' | 'MEDIO' | 'ALTO';

/**
 * 1. Análisis de Amenazas y Evaluación de Vulnerabilidad (Estándar 5.1.1)
 */
export interface ThreatIdentificationItem {
  id: string;
  code: string; // ej: AMN-NAT-01
  name: string; // Sismo, Incendio, Inundación, etc.
  origin: ThreatOrigin;
  internalOrExternal: 'INTERNO' | 'EXTERNO' | 'MIXTO';
  description: string;
  historicalPrecedents: string;
  rating: ThreatFrequencyRating;
  sourceOfInformation: string;
}

export interface VulnerabilityDimensionScore {
  dimension: 'PERSONAS' | 'RECURSOS' | 'SISTEMAS_Y_PROCESOS';
  elementsEvaluated: {
    element: string; // ej: Capacitación, Dotación, Procedimientos
    score: number; // 0.0 a 1.0
    color: VulnerabilityLevelColor;
    observations: string;
  }[];
  totalScore: number; // 0.0 - 3.0
  overallColor: VulnerabilityLevelColor;
}

export interface ThreatVulnerabilityMatrixItem {
  id: string;
  threatCode: string;
  threatName: string;
  threatOrigin: ThreatOrigin;
  threatRating: ThreatFrequencyRating;
  vulnerabilityPeople: VulnerabilityLevelColor;
  vulnerabilityResources: VulnerabilityLevelColor;
  vulnerabilitySystems: VulnerabilityLevelColor;
  diamondColorSummary: string; // ej: "1 Verde, 2 Amarillos"
  overallRiskLevel: OverallEmergencyRiskLevel;
  requiredActionSummary: string;
}

/**
 * Procedimientos Operativos Normalizados (PON)
 */
export interface EmergencyPonStep {
  phase: 'ANTES_PREVENCION' | 'DURANTE_RESPUESTA' | 'DESPUES_RECUPERACION';
  actionOrder: number;
  actionTitle: string;
  instruction: string;
  responsibleRole: string;
}

export type EmergencyDirectoryCategory =
  | 'BOMBEROS'
  | 'AMBULANCIA'
  | 'POLICIA'
  | 'CENTRO_MEDICO'
  | 'ARL'
  | 'IPS'
  | 'BRIGADA_INTERNA'
  | 'RESPONSABLE_SST'
  | 'OTRO';

export interface EmergencyDirectoryContact {
  id: string;
  siteName: string;
  category: EmergencyDirectoryCategory;
  entityName: string;
  phone: string;
  alternativePhone?: string;
  address?: string;
  verifiedByProfessional: boolean;
  notes?: string;
  updatedAt?: string;
}

export interface EmergencyOperationProcedure {
  id: string;
  code: string; // ej: PON-SIS-001
  title: string;
  threatRef: string;
  threatId?: string;
  threatCode?: string;
  siteName?: string;
  objective?: string;
  scope?: string;
  activationCriteria?: string;
  scenarioDetails?: Record<string, string>;
  resourcesAvailable?: string[];
  responsibleRoles?: string[];
  flowchart?: PonFlowchartGraph;
  version: string;
  approvedDate: string;
  approvedBy?: string;
  updatedAt?: string;
  versionHistory?: Array<{
    version: string;
    updatedAt: string;
    status: string;
    summary: string;
    updatedBy?: string;
  }>;
  steps: EmergencyPonStep[];
  emergencyContacts: { entity: string; phone: string; address?: string }[];
  status: 'BORRADOR' | 'VIGENTE' | 'EN_REVISION' | 'APROBADO';
}

export interface EvacuationRoutePlan {
  id: string;
  headquartersOrSite: string;
  areaLocation: string;
  assemblyPointName: string; // Punto de encuentro
  assemblyPointCapacity: number;
  totalOccupantsAvg: number;
  primaryRouteDescription: string;
  secondaryRouteDescription: string;
  emergencyExitsCount: number;
  signageStatus: 'CONFORME_FOTOLUMINISCENTE' | 'REQUIERE_MANTENIMIENTO';
  alarmSystemType: 'SIRENA_CONTINUA_Y_ESTROBOSCOPICA' | 'CAMPANA_MANUAL' | 'MEGAFONO';
  lastInspectionDate: string;
}

/**
 * 2. Brigada de Emergencias y Recursos de Respuesta (Estándar 5.1.2)
 */
export type BrigadeRole =
  | 'JEFE_DE_BRIGADA'
  | 'LIDER_PRIMEROS_AUXILIOS'
  | 'LIDER_CONTRAINCENDIOS'
  | 'LIDER_EVACUACION_Y_RESCATE'
  | 'BRIGADISTA_OPERATIVO';

export interface BrigadeMember {
  id: string;
  workerIdRef: string;
  fullName: string;
  docNumber: string;
  corporateRole: string;
  brigadeRole: BrigadeRole;
  headquarters: string;
  shift: 'DIURNO' | 'NOCTURNO' | 'ROTATIVO';
  medicalFitnessStatus: 'APTO_CLINICO' | 'EN_REVISION';
  medicalCertificateDate: string;
  contactPhone: string;
  trainingsCompleted: string[]; // Cursos completados
  equipmentAssigned: string[]; // Chaleco, linterna, etc.
  joinedDate: string;
  isActive: boolean;
}

export interface BrigadeTrainingCourse {
  id: string;
  code: string; // ej: CAP-BRIG-01
  courseName: string;
  durationHours: number;
  trainingEntity: string; // ej: Defensa Civil, Bomberos de Cali, Cruz Roja, ARL
  instructorName: string;
  executionDate: string;
  participantsCount: number;
  approvalPercentage: number;
  certificateRef: string;
}

export interface EmergencyResourceItem {
  id: string;
  code: string; // ej: EXT-01, BOT-01, CAM-01
  type: 'EXTINTOR_PORTATIL' | 'BOTIQUIN_PRIMEROS_AUXILIOS' | 'CAMILLA_RIGIDA_MILLER' | 'SISTEMA_ALARMA' | 'GABINETE_CONTRAINCENDIO';
  location: string;
  technicalSpecs: string; // ej: Solkaflam 3700g, Extintor PQS 20lbs, Botiquín Tipo B
  inspectionFrequencyDays: number; // ej: 30 días
  lastInspectionDate: string;
  nextInspectionDueDate: string;
  expiryOrHydrotestDate: string; // Vencimiento recarga / Prueba hidrostática
  operationalStatus: 'OPERATIVO_CONFORME' | 'MANTENIMIENTO_RECARGA_PENDIENTE' | 'FUERA_DE_SERVICIO';
  responsibleInspector: string;
}

/**
 * 3. Simulacros Anuales de Emergencia y Evacuación (Estándar 5.1.3)
 */
export interface EmergencyDrillParticipantGroup {
  groupName: string; // ej: Empleados Administrativos, Operarios de Taller, Contratistas, Visitantes
  evacuatedCount: number;
}

export interface EmergencyDrillScriptStep {
  timeMark: string; // ej: T+00:00
  phase: string; // DETECCION | ALARMA | EVACUACION | BRIGADA | CENSO | CIERRE
  eventDescription: string;
  expectedAction: string;
  responsible: string;
  evaluationStatus?: 'PENDIENTE' | 'CUMPLIDO' | 'PARCIAL' | 'NO_CUMPLIDO';
  actualTimeMark?: string;
  observation?: string;
}

export interface EmergencyDrillRecord {
  id: string;
  consecutive: string; // ej: SIM-2026-001
  drillDate: string;
  headquarters: string;
  simulatedScenario: string; // ej: Sismo de magnitud 6.8 con colapso parcial y amago de incendio en taller
  announcementType: 'AVISADO' | 'SORPRESIVO';
  startTime: string; // ej: 10:00:00
  evacuationAlarmTime: string; // ej: 10:00:25
  allEvacuatedTime: string; // ej: 10:04:12
  totalEvacuationMinutes: number; // ej: 3.78
  expectedEvacuationMinutesGoal: number; // ej: 4.0
  totalPeopleEvacuated: number;
  missingPeopleCount: number;
  participantGroups: EmergencyDrillParticipantGroup[];
  scriptSteps?: EmergencyDrillScriptStep[];
  objectives?: string[];
  
  // Evaluación del Desempeño
  brigadeResponseScore: number; // 0 - 100
  communicationSystemsScore: number; // 0 - 100
  evacuationRoutesScore: number; // 0 - 100
  assemblyPointConductScore: number; // 0 - 100
  overallDrillScore: number; // 0 - 100
  
  findingsAndObservations: string[];
  correctiveActionsRequired: string[];
  linkedAcpmId?: string;
  copasstObserverName: string;
  sstLeaderName: string;
  externalObserverAgency?: string; // ej: Bomberos / Cruz Roja / ARL
  evaluationReportUrl?: string;
  status: 'PROGRAMADO' | 'EVALUADO_CONFORME' | 'CON_ACCIONES_DE_MEJORA_ACPM';
}

/**
 * 4. Procedimiento Oficial de 18 Secciones para el Capítulo 5 (PR-SGSST-EME-001)
 */
export interface EmergencyProcedureSection {
  id: number;
  title: string;
  content: string;
  legalBasis: string;
  isCustomized: boolean;
}

export interface EmergencyManagementProcedure {
  code: string; // PR-SGSST-EME-001
  title: string;
  version: string;
  approvalDate: string;
  sections: EmergencyProcedureSection[];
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

export interface EmergencyPlanSection {
  id: string;
  number: number;
  title: string;
  subtitle?: string;
  content: string;
  legalBasis: string;
  isCustomized: boolean;
  dataSource: string;
  missingFields: string[];
}

export interface EmergencyPlanVersionSnapshot {
  version: string;
  versionNumber: number;
  savedAt: string;
  savedBy: string;
  reason: string;
  status: 'BORRADOR' | 'APROBADO';
  sectionsSnapshot: EmergencyPlanSection[];
}

export interface EmergencyPlanDocument {
  code: string; // PL-SGSST-EME-001
  title: string;
  version: string;
  versionNumber: number;
  status: 'BORRADOR' | 'APROBADO';
  approvalDate?: string;
  preparedBy: string;
  reviewedBy: string;
  approvedBy: string;
  diamondColors: {
    bueno: string;
    regular: string;
    malo: string;
    bajo: string;
    medio: string;
    alto: string;
  };
  vulnerabilityMethodologyNote: string;
  sections: EmergencyPlanSection[];
  versionHistory: EmergencyPlanVersionSnapshot[];
  lastSyncedAt: string;
  archivedTo20YearsRepository?: boolean;
}

/**
 * Estado Global del Módulo de Gestión de Amenazas y Emergencias (5.1)
 */
export interface EmergencyManagementGlobalState {
  threats: ThreatIdentificationItem[];
  vulnerabilityMatrix: ThreatVulnerabilityMatrixItem[];
  pons: EmergencyOperationProcedure[];
  evacuationPlans: EvacuationRoutePlan[];
  brigadeMembers: BrigadeMember[];
  brigadeTrainings: BrigadeTrainingCourse[];
  resources: EmergencyResourceItem[];
  drills: EmergencyDrillRecord[];
  procedure: EmergencyManagementProcedure;
  emergencyDirectory?: EmergencyDirectoryContact[];
  emergencyPlanDoc?: EmergencyPlanDocument;
}
