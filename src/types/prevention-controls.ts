// src/types/prevention-controls.ts
/**
 * TIPOS OFICIALES PARA EL CAPÍTULO 4.2: MEDIDAS DE PREVENCIÓN Y CONTROL
 * (Estándares 4.2.1 al 4.2.6 - 15.0% del SG-SST total)
 * 
 * Normativa colombiana aplicable:
 * - Decreto 1072 de 2015 Art. 2.2.4.6.24 (Medidas de prevención y control jerarquizadas)
 * - Decreto 1072 de 2015 Art. 2.2.4.6.10 (Responsabilidades de los trabajadores y comportamiento)
 * - Decreto 1072 de 2015 Art. 2.2.4.6.24 Numeral 5 (Inspecciones periódicas con COPASST)
 * - Decreto 1072 de 2015 Art. 2.2.4.6.24 Numeral 6 (Mantenimiento preventivo y correctivo)
 * - Resolución 0312 de 2019 Estándares 4.2.1, 4.2.2, 4.2.3, 4.2.4, 4.2.5 y 4.2.6
 * - Resolución 4272 de 2021 (Trabajo en Alturas y Permisos de Trabajo)
 * - Resolución 0491 de 2020 (Espacios Confinados)
 * - Decreto 1072 de 2015 Art. 2.2.4.6.13 (Archivo y conservación a 20 años)
 */

export type HierarchyControlLevel =
  | 'ELIMINACION'
  | 'SUSTITUCION'
  | 'CONTROLES_INGENIERIA'
  | 'CONTROLES_ADMINISTRATIVOS'
  | 'EPP';

/**
 * 1. Aplicación de Medidas de Prevención y Control con Jerarquía (Estándar 4.2.1)
 */
export interface HierarchyControlApplication {
  id: string;
  code: string; // ej: CTL-2026-001
  hazardRefCode: string; // ej: PEL-TRA-001
  processName: string;
  activityName: string;
  hierarchyLevel: HierarchyControlLevel;
  controlTitle: string;
  technicalDescription: string;
  implementationDate: string;
  responsiblePerson: string;
  verificationFrequency: 'SEMANAL' | 'MENSUAL' | 'TRIMESTRAL' | 'SEMESTRAL';
  effectivenessStatus: 'ALTAMENTE_EFECTIVO' | 'PARCIALMENTE_EFECTIVO' | 'EN_REVISION';
  associatedCostCop: number;
  lastInspectionDate: string;
}

/**
 * 2. Observaciones de Comportamiento Seguro en Puesto de Trabajo (Estándar 4.2.2)
 */
export type ObservationResult = 'SEGURO' | 'EN_RIESGO' | 'CONDICION_ADVERSA';

export interface BehaviorObservationItem {
  behaviorCategory: 'EPP' | 'POSTURA_ERGONOMICA' | 'HERRAMIENTAS_EQUIPOS' | 'PROCEDIMIENTO_TRABAJO' | 'LINEA_DE_FUEGO';
  description: string;
  result: ObservationResult;
  comments: string;
}

export interface BehaviorObservation {
  id: string;
  consecutive: string; // ej: OBS-2026-001
  observationDate: string;
  observerName: string;
  observerRole: string;
  observedWorkerName: string;
  observedWorkerDocId: string;
  observedWorkerRole: string;
  areaLocation: string;
  activityObserved: string;
  durationMinutes: number;
  items: BehaviorObservationItem[];
  safeBehaviorsCount: number;
  atRiskBehaviorsCount: number;
  safetyIndexPercent: number; // (Seguros / Total) * 100
  immediateFeedbackProvided: boolean;
  workerCommitment: string;
  supervisorSignatureHash?: string;
  workerSignatureHash?: string;
}

/**
 * 3. Procedimientos de Trabajo Seguro, Instructivos y Permisos de Alto Riesgo (Estándar 4.2.3)
 */
export type HighRiskTaskType =
  | 'ALTURAS' // Res. 4272/21
  | 'ESPACIOS_CONFINADOS' // Res. 0491/20
  | 'CALIENTE_SOLDADURA' // NFPA 51B
  | 'ENERGIA_PELIGROSA_LOTO' // OSHA 1910.147
  | 'IZAJE_CARGAS'; // ASME B30.5

export type SafeWorkTaskCategory =
  | HighRiskTaskType
  | 'OPERATIVA_GENERAL'
  | 'MANIPULACION_CARGAS'
  | 'MAQUINARIA_HERRAMIENTAS'
  | 'RIESGO_QUIMICO'
  | 'RIESGO_ELECTRICO'
  | 'ADMINISTRATIVA_LOCATIVA'
  | 'SEGURIDAD_VIAL';

export type SafeWorkDocKind = 'PROCEDIMIENTO' | 'INSTRUCTIVO' | 'PROTOCOLO_PTS' | 'FICHA_TECNICA';

export interface SafeWorkProcedureStep {
  stepNumber: number;
  action: string;
  hazardsIdentified?: string;
  potentialConsequences?: string;
  safetyControl: string;
}

export interface SafeWorkNewHazardProposal {
  id: string;
  classification: string;
  description: string;
  source: string;
  possibleEffects: string;
  proposedControl: string;
  incorporatedToIpevr: boolean;
}

export interface SafeWorkComplementaryTools {
  requiresAts: boolean;
  requiresWorkPermit: boolean;
  permitType?: HighRiskTaskType;
  requiresPreInspection: boolean;
  requiresLoto: boolean;
  requiresSpecificEppDelivery: boolean;
  requiresTraining: boolean;
  rationale: string;
}

export interface SafeWorkProcedureDissemination {
  id: string;
  workerId?: string;
  workerName: string;
  workerDocId: string;
  workerPosition: string;
  workerArea?: string;
  deliveryDate: string;
  method: 'CHARLA_OPERATIVA' | 'CAPACITACION_PRACTICA' | 'ENTREGA_FISICA_DIGITAL' | 'INDUCCION_REINDUCCION';
  instructorOrIssuer: string;
  acknowledged: boolean;
  signatureHash?: string;
  observations?: string;
  evidenceUrl?: string;
  evidenceName?: string;
}

export interface SafeWorkProcedure {
  id: string;
  code: string; // ej: PTS-ALT-001, PR-SGSST-OPE-001, IN-SGSST-OPE-001
  title: string;
  docKind?: SafeWorkDocKind;
  taskType: SafeWorkTaskCategory;
  version: string;
  approvedDate: string;
  activityName?: string;
  processName?: string;
  areaLocation?: string;
  targetRoles?: string[];
  routineType?: 'RUTINARIA' | 'NO_RUTINARIA' | 'ESPORADICA';
  objective?: string;
  scope?: string;
  responsibilities?: { role: string; responsibility: string }[];
  resourcesAndTools?: {
    equipments: string[];
    tools: string[];
    materialsAndChemicals: string[];
  };
  preExecutionChecks?: string[];
  criticalSteps: SafeWorkProcedureStep[];
  mandatoryEpp: string[];
  prohibitionsAndRules?: string[];
  atmosphericTestingRequired: boolean;
  lockoutTagoutRequired: boolean;
  requiresSpecialPermit?: boolean;
  rescuePlanSummary: string;
  legalReferences?: string[];
  linkedIpevrHazardIds?: string[];
  newIdentifiedHazards?: SafeWorkNewHazardProposal[];
  complementaryTools?: SafeWorkComplementaryTools;
  status: 'VIGENTE' | 'EN_REVISION' | 'BORRADOR_IA' | 'BORRADOR' | 'PENDIENTE_APROBACION' | 'DESACTUALIZADO';
  createdBy?: string;
  approvedBy?: string;
  controlledDocumentId?: string;
  controlledDocumentCode?: string;
  hazardsSummary?: string;
  controlsSummary?: string;
  externalFileUrl?: string;
  externalFileName?: string;
  isExternalUpload?: boolean;
  disseminations?: SafeWorkProcedureDissemination[];
}

export interface SstHighRiskWorkPermit {
  id: string;
  permitNumber: string; // ej: PTA-2026-0042
  taskType: HighRiskTaskType;
  procedureCodeRef: string;
  locationDetails: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  descriptionOfWork: string;
  
  // Autorizaciones y personas involucradas
  issuerName: string; // Supervisor o Coordinador de Alturas / Tareas Críticas
  issuerLicenseOrCert: string;
  workersAuthorized: {
    workerName: string;
    docId: string;
    medicalFitStatus: boolean; // Concepto médico vigente apto
    trainingCertNumber: string; // Certificado de alturas/confinados vigente
    signed: boolean;
  }[];
  rescuerName: string;
  
  // Lista de verificación preoperacional obligatoria
  preJobChecklist: { checkItem: string; verified: boolean }[];
  atmosphericMeasurements?: {
    oxygenPercent: number; // Normal: 19.5% - 23.5%
    lelPercent: number; // Explosividad < 10%
    carbonMonoxidePpm: number; // CO < 25 ppm
    hydrogenSulfidePpm: number; // H2S < 10 ppm
    testingTime: string;
    testerName: string;
  };

  status: 'APROBADO_ACTIVO' | 'CERRADO_CONFORME' | 'CANCELADO_LLUVIA_RIESGO';
  closingRemarks?: string;
  closedAt?: string;
}

/**
 * 4. Inspecciones Periódicas de Seguridad con el COPASST (Estándar 4.2.4)
 */
export type InspectionCategory =
  | 'EQUIPOS_EMERGENCIA_EXTINTORES_BOTIQUINES'
  | 'LOCATIVA_ORDEN_Y_ASEO_5S'
  | 'HERRAMIENTAS_MANUALES_Y_DE_PODER'
  | 'MAQUINARIA_PESADA_MONTACARGAS'
  | 'PUESTOS_DE_TRABAJO_ERGONOMIA'
  | 'INSTALACIONES_ELECTRICAS_RETIE';

export interface InspectionChecklistItem {
  id: string;
  question: string;
  status: 'CONFORME' | 'NO_CONFORME' | 'NO_APLICA';
  findingDescription?: string;
  severity?: 'CRITICA' | 'MAYOR' | 'MENOR';
  photoUrl?: string;
  correctiveAction?: string;
}

export interface PeriodicSafetyInspection {
  id: string;
  consecutive: string; // ej: INSP-2026-001
  inspectionDate: string;
  category: InspectionCategory;
  areaLocation: string;
  scheduledFrequency: 'MENSUAL' | 'BIMESTRAL' | 'TRIMESTRAL';
  inspectors: {
    sstLeaderName: string;
    copasstRepresentativeName: string;
    areaSupervisorName: string;
  };
  copasstActaRef: string;
  checklistItems: InspectionChecklistItem[];
  compliancePercentage: number;
  criticalFindingsCount: number;
  totalFindingsCount: number;
  linkedAcpmIds: string[];
  status: 'EJECUTADA_CONFORME' | 'CON_HALLAZGOS_EN_ACPM' | 'CERRADA_EFECTIVA';
  assetId?: string;
  assetCode?: string;
  assetName?: string;
  photos?: string[];
  signatureUrl?: string;
  signatures?: {
    sstSigned?: boolean;
    copasstSigned?: boolean;
    supervisorSigned?: boolean;
    sstSignatureUrl?: string;
    copasstSignatureUrl?: string;
    supervisorSignatureUrl?: string;
    sstSignedAt?: string;
    executedByName?: string;
    executedByRole?: string;
  };
}

/**
 * 5. Mantenimiento Periódico Preventivo y Correctivo (Estándar 4.2.5)
 */
export type MaintenanceType = 'PREVENTIVO' | 'CORRECTIVO' | 'PREDICTIVO' | 'CALIBRACION';

export interface EquipmentAssetCard {
  id: string;
  assetCode: string; // ej: MAQ-MONTA-01
  assetName: string;
  category: 'MAQUINARIA_PESADA' | 'VEHICULO_CARGA' | 'HERRAMIENTA_PODER' | 'INSTALACION_LOCATIVA';
  brand: string;
  model: string;
  serialNumber: string;
  locationArea: string;
  purchaseDate: string;
  warrantyExpiry: string;
  technicalSpecs: string;
  maintenanceIntervalDays: number; // ej: 90 días
  lastMaintenanceDate: string;
  nextScheduledDate: string;
  operationalStatus: 'OPERATIVO_SEGURO' | 'MANTENIMIENTO_PENDIENTE' | 'FUERA_DE_SERVICIO';
}

export type MaintenanceSchedulingCriterion =
  | 'MANUAL_FABRICANTE'
  | 'CONDICIONES_USO'
  | 'CRITERIO_TECNICO_SST'
  | 'HALLAZGO_INSPECCION';

export interface MaintenanceVerificationCheckItem {
  id: string;
  item: string;
  verified: boolean;
  observation?: string;
}

export interface MaintenanceWorkOrder {
  id: string;
  orderNumber: string; // ej: OT-2026-0084
  assetId?: string; // Referencia directa al activo en el módulo Activos (SharedAsset.id)
  assetCode: string;
  assetName: string;
  assetCategory?: string;
  locationArea?: string;
  type: MaintenanceType;
  priority?: 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
  frequency?: string; // UNICA, MENSUAL, BIMESTRAL, TRIMESTRAL, SEMESTRAL, ANUAL, PERSONALIZADA
  intervalDays?: number;
  schedulingCriterion?: MaintenanceSchedulingCriterion;
  technicalReference?: string; // Manual del fabricante / horas de uso / norma técnica
  creationDate: string;
  scheduledDate?: string; // Fecha programada de mantenimiento
  executionDate: string; // Fecha real de ejecución (o programada mientras está pendiente)
  responsibleInternal?: string; // Responsable interno SST / Mantenimiento
  technicianName: string;
  contractorCompany?: string;
  plannedActivities?: string[]; // Actividades programadas a realizar en la OT
  descriptionOfWork: string;
  resourcesAssigned?: {
    human?: string;
    technical?: string;
    financialBudget?: number;
  };
  verificationChecklist?: MaintenanceVerificationCheckItem[];
  partsReplaced: string[];
  safetyTestsCompleted: boolean; // Prueba de paradas de emergencia, frenos, guardas
  costCop: number;
  status: 'EJECUTADA_CONFORME' | 'PENDIENTE' | 'EN_CURSO' | 'PROGRAMADA' | 'CON_RESTRICCION';
  postMaintenanceAssetStatus?: 'OPERATIVO' | 'REVISION_PENDIENTE' | 'MANTENIMIENTO' | 'BAJA';
  operationalRestrictionNotes?: string;
  temporaryWithdrawalFromService?: boolean;
  signedBySupervisor: boolean;
  linkedAcpmId?: string;
  validatedBy?: string;
  validatedAt?: string;
  evidenceUrl?: string;
  evidenceName?: string;
  evidenceType?: 'FOTO' | 'DOCUMENTO' | 'CERTIFICADO' | 'FACTURA' | 'REPORTE_TECNICO';
  evidenceNotes?: string;
  nextRecommendedMaintenanceDate?: string;
  linkedPatActivityId?: string;
  linkedPatActivityCode?: string;
  linkedTaskId?: string;
}

/**
 * 6. Gestión Integral, Matriz y Entrega de EPP (Estándar 4.2.6)
 */
export type EppBodyZone =
  | 'CABEZA'
  | 'OJOS_Y_ROSTRO'
  | 'AUDICION'
  | 'RESPIRATORIA'
  | 'MANOS_Y_BRAZOS'
  | 'PIES_Y_PIERNAS'
  | 'CUERPO_ENTERO_ALTURAS';

export type EppIllustrationType =
  | 'HELMET'
  | 'GLASSES'
  | 'GLOVES_CUT'
  | 'BOOTS'
  | 'EARMUFFS'
  | 'RESPIRATOR'
  | 'HARNESS'
  | 'FACESHIELD_WELDING'
  | 'GLOVES_DIELECTRIC'
  | 'GLOVES_CHEMICAL'
  | 'VEST_APRON';

export type EppCatalogCategory =
  | 'CABEZA'
  | 'OJOS_Y_ROSTRO'
  | 'AUDICION'
  | 'RESPIRATORIA'
  | 'MANOS_Y_BRAZOS'
  | 'PIES_Y_PIERNAS'
  | 'CORPORAL'
  | 'ALTURAS'
  | 'OTROS';

export interface EppCatalogItem {
  id: string;
  code: string;
  name: string;
  category: EppCatalogCategory;
  bodyZone: EppBodyZone;
  bodyPartProtected: string;
  isActive: boolean;
  isCustom?: boolean;
}

export interface EppMatrixDefinition {
  id: string;
  eppCode: string; // ej: EPP-CAS-01
  eppName: string;
  bodyZone: EppBodyZone;
  catalogCategory?: EppCatalogCategory;
  bodyPartProtected?: string;
  brandOrReference?: string;
  imageUrl?: string; // DataURL JPG/PNG/WEBP persistente
  observations?: string;
  inspectionMaintenanceCriteria?: string;
  standardNormativeCert: string; // ej: ANSI Z89.1 Tipo I Clase E, NTC 1523
  technicalFeatures: string;
  targetJobRoles: string[];
  protectionAgainstHazards: string;
  estimatedUsefulLifeDays: number;
  maintenanceInstructions: string;
  // Campos enriquecidos para la Matriz Inteligente y Visual de EPP (4.2.6)
  illustrationType?: EppIllustrationType;
  shortSummary?: string;
  recommendedTypeAndDesign?: string;
  materialAndTechSpecs?: string;
  protectionLevelClass?: string;
  availableSizes?: string;
  keyHighlights?: string[];
  usageRecommendations?: string;
  replacementCriteria?: string;
  restrictionsAndIncompatibilities?: string;
  importantNote?: string;
  linkedIpervHazardTypes?: string[];
  justifyingActivity?: string;
  selectionCriteria?: string;
  isAiGenerated?: boolean;
  reviewStatus?: 'CONSERVADO' | 'EDITADO' | 'AGREGADO_MANUAL';
}

export interface EppDeletedItemLog {
  eppCode: string;
  eppName: string;
  reason: string;
  deletedBy: string;
  deletedAt: string;
}

export interface EppMatrixVersionEntry {
  version: string;
  approvedAt: string;
  approvedBy: string;
  reason: string;
  eppCount: number;
}

export interface SmartRoleEppMatrix {
  id: string;
  area: string;
  jobRole: string;
  specificActivity: string;
  selectedEppCodes: string[];
  items: EppMatrixDefinition[];
  ipervHazardsAnalyzed: string[];
  analyzedAssets?: string[];
  workersCount?: number;
  status?: 'APROBADA';
  version?: string;
  versionHistory?: EppMatrixVersionEntry[];
  deletedItemsLog?: EppDeletedItemLog[];
  approvedBy: string;
  approvedAt: string;
  elaboratedBy?: string;
  reviewedBy?: string;
  elaboratedAt?: string;
  companyName?: string;
  companyNit?: string;
  validityStart: string;
  validityEnd: string;
  linkedPatActivityId?: string;
  linkedPatActivityCode?: string;
}

export interface EppDeliveryRecord {
  id: string;
  consecutive: string; // ej: DOT-2026-0120
  deliveryDate: string;
  workerName: string;
  workerDocId: string;
  workerJobRole: string;
  deliveryReason: 'DOTACION_INICIAL' | 'REPOSICION_DESGASTE' | 'DANO_ACCIDENTAL' | 'CAMBIO_DE_PUESTO';
  itemsDelivered: {
    eppCode: string;
    eppName: string;
    quantity: number;
    size?: string;
    brand: string;
    certCode: string;
  }[];
  trainingOnUseReceived: boolean;
  workerDigitalSignatureHash: string;
  workerSignatureDataUrl?: string;
  deliveryIssuerName: string;
}

/**
 * 7. Procedimiento Oficial de 18 Secciones para el Capítulo 4.2
 * PR-SGSST-CTL-001
 */
export interface PreventionProcedureSection {
  id: number;
  title: string;
  content: string;
  legalBasis: string;
  isCustomized: boolean;
}

export interface PreventionControlsProcedure {
  code: string; // PR-SGSST-CTL-001
  title: string;
  version: string;
  approvalDate: string;
  sections: PreventionProcedureSection[];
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
 * Estado Global del Módulo de Medidas de Prevención y Control (4.2)
 */
export interface PreventionControlsGlobalState {
  hierarchyControls: HierarchyControlApplication[];
  behaviorObservations: BehaviorObservation[];
  safeWorkProcedures: SafeWorkProcedure[];
  workPermits: SstHighRiskWorkPermit[];
  safetyInspections: PeriodicSafetyInspection[];
  equipmentCards: EquipmentAssetCard[];
  maintenanceOrders: MaintenanceWorkOrder[];
  eppCatalog: EppMatrixDefinition[];
  roleEppMatrices?: SmartRoleEppMatrix[];
  eppDeliveries: EppDeliveryRecord[];
  procedure: PreventionControlsProcedure;
}
