// src/types/hazards-identification.ts
/**
 * TIPOS OFICIALES PARA EL CAPÍTULO 4.1: IDENTIFICACIÓN DE PELIGROS, EVALUACIÓN
 * Y VALORACIÓN DE RIESGOS, RIESGO QUÍMICO (SGA) Y MEDICIONES AMBIENTALES
 * 
 * Normativa colombiana aplicable:
 * - Decreto 1072 de 2015 Art. 2.2.4.6.15 (Identificación de peligros y valoración de riesgos)
 * - Decreto 1072 de 2015 Art. 2.2.4.6.15 Parágrafo 1 (Participación y reporte de los trabajadores)
 * - Decreto 1072 de 2015 Art. 2.2.4.6.24 (Medidas de prevención, control y monitoreo ambiental)
 * - Resolución 0312 de 2019 Estándares 4.1.1, 4.1.2, 4.1.3 y 4.1.4 (15.0% total del SG-SST)
 * - Guía Técnica Colombiana GTC 45 (Segunda actualización)
 * - Decreto 1496 de 2018 y Resolución 773 de 2021 (Sistema Globalmente Armonizado - SGA)
 * - Resolución 2400 de 1979 y Resolución 1792 de 1990 (Higiene y seguridad industrial, TLV de ruido)
 * - RETILAP (Reglamento Técnico de Iluminación y Alumbrado Público)
 * - Decreto 1072 de 2015 Art. 2.2.4.6.13 (Conservación documental a 20 años)
 */

export type HazardClassificationType =
  | 'BIOLOGICO'
  | 'FISICO'
  | 'QUIMICO'
  | 'PSICOSOCIAL'
  | 'BIOMECANICO'
  | 'CONDICIONES_SEGURIDAD'
  | 'FENOMENOS_NATURALES';

export type DeficiencyLevelValue = 0 | 2 | 6 | 10;
export type ExposureLevelValue = 1 | 2 | 3 | 4;
export type ConsequenceLevelValue = 10 | 25 | 60 | 100;
export type ProbabilityInterpretation = 'MUY_ALTO' | 'ALTO' | 'MEDIO' | 'BAJO';
export type RiskLevelInterpretation = 'I' | 'II' | 'III' | 'IV';
export type RiskAcceptability =
  | 'NO_ACEPTABLE'
  | 'NO_ACEPTABLE_O_ACEPTABLE_CON_CONTROL_ESPECIFICO'
  | 'MEJORABLE'
  | 'ACEPTABLE';

import type { ControlImplementationStatus } from './legal-matrix';
export type { ControlImplementationStatus };

export type InterventionExecutionStatus = 'PENDIENTE' | 'EN_EJECUCION' | 'IMPLEMENTADO' | 'VERIFICADO' | 'PROPUESTA' | 'IMPLEMENTADA_VERIFICADA' | 'DESCARTADA';
export type ControlEffectivenessEvaluation = 'EFICAZ' | 'PARCIALMENTE_EFICAZ' | 'NO_EFICAZ' | 'EN_EVALUACION' | 'ALTA_EFICAZ' | 'MEDIA_PARCIAL' | 'BAJA_DEFICIENTE';

export interface ExistingControlItemDetail {
  type?: 'FUENTE' | 'MEDIO' | 'INDIVIDUO';
  description: string;
  status: ControlImplementationStatus | string;
  evidence?: string;
}

export interface HierarchyInterventionDetail {
  hierarchyType?: 'ELIMINACION' | 'SUSTITUCION' | 'CONTROLES_INGENIERIA' | 'CONTROLES_ADMINISTRATIVOS' | 'EPP';
  measure?: string;
  proposedMeasure?: string;
  responsible?: string;
  responsibleName?: string;
  targetDate?: string;
  status: InterventionExecutionStatus | string;
  evidence?: string;
  verificationNotes?: string;
}

export interface Gtc45ResidualEvaluation {
  isEvaluated?: boolean;
  evaluationDate: string;
  evaluatorName: string;
  evaluatorLicense?: string;
  justification: string;
  implementedControlsSummary: string;
  // Variables cuantitativas GTC 45 para el riesgo residual
  deficiencyLevel: DeficiencyLevelValue;
  exposureLevel: ExposureLevelValue;
  probabilityLevel: number;
  probabilityInterpretation: ProbabilityInterpretation;
  consequenceLevel: ConsequenceLevelValue;
  riskLevel: number;
  riskInterpretation: RiskLevelInterpretation;
  acceptability: RiskAcceptability;
  effectiveness: ControlEffectivenessEvaluation | string;
  effectivenessStatus?: ControlEffectivenessEvaluation;
}

/**
 * Peligro registrado en la Matriz IPEVR bajo GTC 45 (Segunda Actualización)
 */
export interface Gtc45HazardItem {
  id: string;
  code: string; // ej: PEL-001
  process: string; // ej: Transporte de Carga Nacional
  zone: string; // ej: Patio de Maniobras / Taller Central
  activity: string; // ej: Mantenimiento y alistamiento de tractocamiones
  task: string; // ej: Cambio de llantas de artillería y frenos de aire
  isRoutine: boolean;
  exposedRole?: string; // Cargo o grupo ocupacional expuesto
  classification: HazardClassificationType;
  hazardDescription: string;
  possibleEffects: string;

  // Campos de visualización de tabla resumida (Hoja de cálculo IPEVR)
  hazardTitle?: string;
  classificationLabel?: string;
  mainRisk?: string;
  possibleEffectsShort?: string;
  controlStatus?: 'IMPLEMENTADA' | 'VERIFICADA' | 'EN_EJECUCION';
  actionsCount?: number;
  displayNr?: number;
  linkedAcpmId?: string;
  
  // Controles existentes en la fuente, medio e individuo
  existingControls: {
    source: string;
    medium: string;
    worker: string;
  };
  existingControlsDetails?: ExistingControlItemDetail[];

  // Evaluación cuantitativa inicial GTC 45
  deficiencyLevel: DeficiencyLevelValue; // ND: 0 (Sin deficiencia), 2 (Medio), 6 (Alto), 10 (Muy Alto)
  exposureLevel: ExposureLevelValue; // NE: 1 (Esporádica), 2 (Ocasional), 3 (Frecuente), 4 (Continua)
  probabilityLevel: number; // NP = ND * NE (2 a 40)
  probabilityInterpretation: ProbabilityInterpretation;
  consequenceLevel: ConsequenceLevelValue; // NC: 10 (Leve), 25 (Grave), 60 (Muy Grave), 100 (Mortal/Catastrófico)
  riskLevel: number; // NR = NP * NC (20 a 4000)
  riskInterpretation: RiskLevelInterpretation; // I (Crítico/No aceptable), II (No aceptable o específico), III (Mejorable), IV (Aceptable)
  acceptability: RiskAcceptability;

  // Criterios para establecer controles
  exposedCount: {
    plant: number;
    contractors: number;
    temporary: number;
    total: number;
  };
  worstConsequence: string;
  hasSpecificLegalRequirement?: boolean;
  associatedLegalRequirement: string;

  // Medidas de intervención jerarquizadas (Decreto 1072 Art. 2.2.4.6.24)
  interventionMeasures: {
    elimination?: string;
    substitution?: string;
    engineeringControls?: string;
    administrativeControls?: string;
    epp?: string;
  };
  interventionMeasuresDetails?: HierarchyInterventionDetail[];

  // Seguimiento, Revaloración y Riesgo Residual (GTC 45)
  residualEvaluation?: Gtc45ResidualEvaluation;
  evaluationHistory?: Gtc45ResidualEvaluation[];

  // Metadatos de auditoría y revisión
  evaluatorName: string;
  evaluatorLicense?: string;
  workerParticipation?: string;
  evaluationDate: string;
  lastReviewDate: string;
  nextReviewDate?: string;
  revisionReason?: string;
  status: 'ACTIVO' | 'EN_REVISION' | 'CONTROLADO';
}

/**
 * Reporte de Condiciones y Actos Inseguros por Trabajadores (Estándar 4.1.2)
 * Decreto 1072 Art. 2.2.4.6.15 Parágrafo 1
 */
export type UnsafeReportType =
  | 'ACTO_INSEGURO'
  | 'CONDICION_INSEGURA'
  | 'INCIDENTE_SIN_LESION'
  | 'SUGERENCIA_PREVENTIVA';

export type UnsafeReportSeverity = 'ALTA' | 'MEDIA' | 'BAJA';
export type UnsafeReportStatus =
  | 'REGISTRADO'
  | 'EN_REVISION_COPASST'
  | 'EN_INTERVENCION'
  | 'CERRADO_EFECTIVO';

export interface UnsafeConditionReport {
  id: string;
  consecutive: string; // ej: REP-2026-001
  reportDate: string;
  reportedBy: string; // Nombre del trabajador operativo o contratista
  reporterRole: string; // ej: Conductor de Tractocamión / Auxiliar de Bodega
  reporterDocId: string;
  locationArea: string; // ej: Bahía de Descarga No. 3
  reportType: UnsafeReportType;
  hazardClassification: HazardClassificationType;
  description: string;
  potentialConsequence: string;
  severity: UnsafeReportSeverity;
  photoUrl?: string;
  status: UnsafeReportStatus;
  
  // Gestión del COPASST / Vigía
  copasstReviewDate?: string;
  copasstConcept?: string;
  copasstActaNumber?: string;
  
  // Plan de acción / ACPM vinculada
  actionPlanDescription?: string;
  assignedResponsible?: string;
  targetClosureDate?: string;
  closedDate?: string;
  linkedAcpmId?: string; // Trazabilidad con módulo ACPM
  
  // Trazabilidad con Reporte Móvil QR e IPEVR
  qrReportId?: string;
  linkedHazardId?: string;
  linkedHazardCode?: string;
  linkedHazardDescription?: string;
  ipevrActionType?: 'VINCULADO_EXISTENTE' | 'NUEVO_PELIGRO_SOLICITADO';

  // Cierre Formal con Análisis y Evidencias
  closureAnalysis?: string;
  closureEvidenceUrl?: string;
  closureEvidenceName?: string;
  closureVerifiedBy?: string;
}

/**
 * Registro de Actualizaciones Obligatorias de la Matriz (Estándar 4.1.2)
 * Desencadenadas por accidentes graves/mortales, cambios de proceso o revisión anual
 */
export type MatrixRevisionTriggerType =
  | 'ACCIDENTE_GRAVE_MORTAL'
  | 'CAMBIO_PROCESO_INSTALACIONES_MOC'
  | 'ADQUISICION_MAQUINARIA_EQUIPO'
  | 'RESULTADO_MEDICION_AMBIENTAL'
  | 'REVISION_ANUAL_OBLIGATORIA';

export interface MatrixRevisionLog {
  id: string;
  revisionCode: string; // ej: REV-IPEVR-2026-02
  revisionDate: string;
  triggerType: MatrixRevisionTriggerType;
  triggerDescription: string;
  linkedReferenceCode?: string; // ej: FURAT-2026-001 o MOC-2026-002
  hazardsAddedCount: number;
  hazardsModifiedCount: number;
  participants: {
    sstLeaderName: string;
    copasstRepresentativeName: string;
    areaManagerName: string;
  };
  copasstActaRef: string;
  generalConclusions: string;
  approvalStatus: 'APROBADA' | 'PENDIENTE_FIRMA';
}

/**
 * Sistema Globalmente Armonizado (SGA / GHS) y Riesgo Químico (Estándar 4.1.3)
 * Decreto 1496 de 2018 y Resolución 773 de 2021
 */
export type SgaPhysicalState = 'LIQUIDO' | 'SOLIDO' | 'GAS' | 'AEROSOL';

export type SgaHazardPictogram =
  | 'GHS01_EXPLOSIVO'
  | 'GHS02_INFLAMABLE'
  | 'GHS03_COMBURENTE'
  | 'GHS04_GAS_PRESION'
  | 'GHS05_CORROSIVO'
  | 'GHS06_TOXICIDAD_AGUDA'
  | 'GHS07_IRRITACION_NOCIVO'
  | 'GHS08_PELIGRO_SALUD_CMR'
  | 'GHS09_MEDIO_AMBIENTE';

export type IarcCarcinogenGroup =
  | 'NO_APLICA'
  | 'GRUPO_1_CARCINOGENO_HUMANO'
  | 'GRUPO_2A_PROBABLE_CARCINOGENO'
  | 'GRUPO_2B_POSIBLE_CARCINOGENO'
  | 'GRUPO_3_NO_CLASIFICABLE';

export type UnStorageClass =
  | 'CLASE_1_EXPLOSIVOS'
  | 'CLASE_2_GASES'
  | 'CLASE_3_LIQUIDOS_INFLAMABLES'
  | 'CLASE_4_SOLIDOS_INFLAMABLES'
  | 'CLASE_5_COMBURENTES_PEROXIDOS'
  | 'CLASE_6_TOXICOS_INFECCIOSOS'
  | 'CLASE_7_RADIACTIVOS'
  | 'CLASE_8_CORROSIVOS'
  | 'CLASE_9_MISCELANEOS';

export interface ChemicalSgaProduct {
  id: string;
  internalCode: string; // ej: QUIM-001
  commercialName: string; // ej: Solvente Dieléctrico de Seguridad
  chemicalName: string; // ej: Hidrocarburos alifáticos desulfurados
  casNumber: string; // ej: 64742-47-8
  manufacturerOrSupplier: string;
  physicalState: SgaPhysicalState;
  storageLocation: string; // ej: Bodega de Químicos y Taller
  currentStock: number;
  stockUnit: 'GALONES' | 'LITROS' | 'KILOGRAMOS' | 'CILINDROS' | 'CANECAS';
  
  // Clasificación SGA
  signalWord: 'PELIGRO' | 'ATENCION' | 'SIN_PALABRA';
  pictograms: SgaHazardPictogram[];
  hazardStatementsH: string[]; // Frases H (ej: H226 Líquidos y vapores inflamables)
  precautionaryStatementsP: string[]; // Frases P (ej: P210 Mantener alejado del calor...)
  
  // Evaluación de Carcinogenicidad / Toxicidad
  iarcCategory: IarcCarcinogenGroup;
  isMutagenicOrReprotoxic: boolean;
  isHighAcuteToxicity: boolean;
  
  // Ficha de Datos de Seguridad (FDS 16 secciones)
  fdsStatus: 'VIGENTE_16_SECCIONES' | 'POR_ACTUALIZAR' | 'NO_DISPONIBLE';
  fdsRevisionDate: string;
  fdsExpiryDate: string;
  fdsFileName?: string;
  fdsFileSize?: string;
  fdsFileData?: string; // Data URL Base64 para visualización y descarga
  fdsUploadedAt?: string;
  fdsUploadedBy?: string;
  
  // Almacenamiento seguro
  unClass: UnStorageClass;
  incompatibleClasses: UnStorageClass[];
  requiredEpp: string[];
  emergencyFirstAid: string;
  spillControlProtocol: string;
  status: 'AUTORIZADO_USO' | 'USO_RESTRINGIDO' | 'DESCONTINUADO';
}

/**
 * Mediciones Ambientales e Higiene Ocupacional (Estándar 4.1.4)
 * Decreto 1072 Art. 2.2.4.6.24 y Resoluciones 2400/79, 1792/90, RETILAP
 */
export type HygieneAgentType =
  | 'RUIDO_SONOMETRIA'
  | 'RUIDO_DOSIMETRIA'
  | 'ILUMINACION_LUXOMETRIA'
  | 'MATERIAL_PARTICULADO_PM10_PM25'
  | 'GASES_VAPORES_COMBUSTION'
  | 'ESTRES_TERMICO_TGBH'
  | 'VIBRACION_SEGMENTO_CUERPO';

export type HygieneRiskLevel = 'BAJO_CONFORME' | 'MEDIO_ALERTA' | 'CRITICO_SUPERA_TLV';

export interface IndustrialHygieneMeasurement {
  id: string;
  reportCode: string; // ej: HIG-2026-RUIDO-01
  measurementDate: string;
  agentType: HygieneAgentType;
  assessedArea: string; // ej: Taller Mecánico y Mantenimiento Pesado
  assessedJobPosition: string; // ej: Mecánico Diésel / Conductor de Patio
  exposedWorkersCount: number;
  dailyExposureHours: number;
  
  // Equipamiento técnico y calibración ONAC
  instrumentModel: string; // ej: Sonómetro Integrador Tipo 1 Cirrus CR:161C
  instrumentSerial: string;
  onacCertificateNumber: string; // ej: CAL-ONAC-2025-8842
  calibrationDate: string;
  calibrationValidUntil: string;

  // Parámetros y resultados cuantitativos
  appliedMethodology: string; // ej: ISO 9612 / Resolución 1792 de 1990
  measuredValue: number; // ej: 87.4
  measurementUnit: string; // ej: dBA, Lux, mg/m³, °C TGBH
  regulatoryPermissibleLimitTlv: number; // ej: 85.0 dBA para 8h
  calculatedDosePercent?: number; // ej: 173.8 % de dosis diaria
  
  riskLevel: HygieneRiskLevel;
  technicalInterpretation: string;
  engineeringRecommendations: string[];
  administrativeRecommendations: string[];
  recommendedEppAttenuator: string;

  // Higienista profesional responsable
  hygienistName: string;
  hygienistLicense: string;
  accreditedLaboratoryName: string;
  status: 'EMITIDO_VIGENTE' | 'EN_SEGUIMIENTO_ACPM' | 'SUPERADO';

  // Informe de medición archivado y descargable
  attachedReportFileName?: string;
  attachedReportFileUrl?: string;
  attachedReportFileSize?: string;
  attachedReportUploadDate?: string;
}

/**
 * Procedimiento Oficial de 18 Secciones para el Capítulo 4.1
 * PR-SGSST-PEL-001
 */
export interface HazardsProcedureSection {
  id: number;
  title: string;
  content: string;
  legalBasis: string;
  isCustomized: boolean;
}

export interface HazardsIdentificationProcedure {
  code: string; // PR-SGSST-PEL-001
  title: string;
  version: string;
  approvalDate: string;
  sections: HazardsProcedureSection[];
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
 * Estado Global del Módulo de Gestión de Peligros y Riesgos (4.1)
 */
export interface HazardsIdentificationGlobalState {
  hazards: Gtc45HazardItem[];
  unsafeReports: UnsafeConditionReport[];
  revisionLogs: MatrixRevisionLog[];
  chemicals: ChemicalSgaProduct[];
  hygieneMeasurements: IndustrialHygieneMeasurement[];
  procedure: HazardsIdentificationProcedure;
}
