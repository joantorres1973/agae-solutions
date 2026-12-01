// src/types/epidemiology-indicators.ts
/**
 * TIPOS OFICIALES PARA EL NUMERAL 3.3: MECANISMOS DE VIGILANCIA EPIDEMIOLÓGICA E INDICADORES MÍNIMOS DEL SG-SST
 * Marco Regulatorio Colombiano:
 * - Resolución 0312 de 2019, Artículo 30 (Indicadores mínimos de Seguridad y Salud en el Trabajo)
 * - Decreto 1072 de 2015, Artículos 2.2.4.6.19, 2.2.4.6.20, 2.2.4.6.21 y 2.2.4.6.22 (Indicadores de estructura, proceso y resultado)
 * - Estándares 3.3.1 (Medición de Severidad, Frecuencia y Mortalidad de AT - 2.0%) y 3.3.2 (Ausentismo laboral por causa médica - 1.0%)
 */

export type MinIndicatorType =
  | 'FRECUENCIA_ACCIDENTALIDAD'
  | 'SEVERIDAD_ACCIDENTALIDAD'
  | 'PROPORCION_AT_MORTALES'
  | 'PREVALENCIA_ENFERMEDAD_LABORAL'
  | 'INCIDENCIA_ENFERMEDAD_LABORAL'
  | 'AUSENTISMO_CAUSA_MEDICA';

export type AbsenteeismContingency =
  | 'ENFERMEDAD_COMUN'
  | 'ACCIDENTE_TRABAJO'
  | 'ENFERMEDAD_LABORAL'
  | 'MATERNIDAD_PATERNIDAD'
  | 'LICENCIA'
  | 'OTRA';

export type IndicatorTrafficStatus = 'CUMPLE' | 'ALERTA' | 'CRITICO';

export interface IndicatorTechnicalSheet {
  id: string;
  code: string; // e.g. "IND-0312-01"
  type: MinIndicatorType;
  name: string;
  definition: string;
  formula: string;
  numeratorName: string;
  denominatorName: string;
  constantMultiplier: number; // e.g. 100, 100000
  periodicity: 'MENSUAL' | 'TRIMESTRAL' | 'SEMESTRAL' | 'ANUAL';
  targetValue: number; // Meta numérica
  toleranceMax: number; // Límite de alerta
  unit: 'PORCENTAJE' | 'TASA' | 'INDICE';
  interpretation: string;
  sourceData: string;
  responsibleRole: string;
}

export interface MonthlyIndicatorValue {
  month: string; // "2026-01", "2026-02", etc.
  numeratorValue: number;
  denominatorValue: number;
  calculatedValue: number;
  targetValue: number;
  status: IndicatorTrafficStatus;
  qualitativeAnalysis: string;
  improvementAction?: string;
  linkedAcpmId?: string;
}

export interface AbsenteeismMedicalRecord {
  id: string;
  code: string; // e.g. "AUS-2026-001"
  workerId: string;
  workerName: string;
  documentNumber: string;
  position: string;
  area: string;
  contingencyType: AbsenteeismContingency;
  cie10Code: string; // e.g. "M545", "J00", "G560"
  cie10Diagnosis: string;
  startDate: string;
  endDate: string;
  daysOfAbsence: number;
  issuingEntity: string; // EPS / ARL / IPS
  entityFilingRef: string;
  directCostEstimateCop: number; // Costo directo estimado en pesos
  payrollChargeStatus: 'PAGADA_EMPRESA' | 'RECONOCIDA_EPS' | 'RECONOCIDA_ARL';
  isWorkplaceReintegrationDone: boolean;
  notes?: string;
  recordStatus?: 'ACTIVA' | 'FINALIZADA' | 'PENDIENTE_SOPORTE' | 'ANULADA';
  supportFileName?: string;
  supportFileUrl?: string;
  supportFileSize?: string;
  createdAt?: string;
  createdBy?: string;
}

export interface AbsenteeismMonthlyConsolidated {
  month: string; // "2026-01"
  totalWorkers: number;
  scheduledWorkDays: number;
  scheduledManHours: number;
  totalDaysLost: number;
  commonDiseaseDays: number;
  workAccidentDays: number;
  occupationalDiseaseDays: number;
  maternityDays: number;
  lostHoursTotal: number;
  absenteeismRatePct: number; // (Dias perdidos / Dias programados) * 100
  ifaFrequencyIndex: number; // No. Eventos / HHT * 240,000
  isaSeverityIndex: number; // Dias perdidos / HHT * 240,000
  totalEconomicCostCop: number;
}

export interface EpidemiologyProcedureSection {
  number: number;
  title: string;
  content: string;
}

export interface EpidemiologyProcedure18Sections {
  code: string; // PR-SGSST-IND-001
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
  sections: EpidemiologyProcedureSection[];
}

export type PveRiskCategory =
  | 'BIOMECANICO'
  | 'FISICO_RUIDO'
  | 'FISICO_ILUMINACION'
  | 'PSICOSOCIAL'
  | 'QUIMICO'
  | 'BIOLOGICO'
  | 'VISUAL'
  | 'CARDIOVASCULAR_METABOLICO'
  | 'VOZ'
  | 'OTRO';

export type PveMeasureType =
  | 'ADMINISTRATIVA_CAPACITACION'
  | 'INSPECCION_PUESTO_TRABAJO'
  | 'SEGUIMIENTO_EXAMENES_MEDICOS'
  | 'CONTROL_INGENIERIA_AMBIENTAL'
  | 'INTERVENCION_PSICOSOCIAL'
  | 'OTRA';

export interface PveProgramActivity {
  id: string;
  programId: string;
  title: string;
  measureType: PveMeasureType;
  interventionDescription: string;
  scheduledDate: string;
  executedDate?: string;
  responsible: string;
  coveredWorkersCount: number;
  status: 'PENDIENTE' | 'EN_EJECUCION' | 'EJECUTADA';
  evidenceFileName?: string;
  evidenceFileUrl?: string;
  observations?: string;
  linkedHazardId?: string;
  linkedHygieneId?: string;
  linkedAcpmId?: string;
}

export interface PveEvolutionRecord {
  id: string;
  period: string; // ej: "2026-S1" o "2026"
  evaluationDate: string;
  coveragePct: number;
  compliancePct: number;
  effectivenessResult: 'EFICAZ_CONTROLADO' | 'EN_SEGUIMIENTO' | 'REQUIERE_AJUSTE_ACPM';
  evolutionSummary: string;
  nextCycleRecommendations: string;
  evaluatedBy: string;
}

export interface PveStructuredDocumentSections {
  objectives: string; // 1. Objetivos (General y específicos)
  scope: string; // 2. Alcance
  responsibilities: string; // 3. Responsabilidades
  legalFramework: string; // 4. Marco legal (normatividad legal vigente relacionada)
  conceptualFramework: string; // 5. Marco conceptual
  methodology: string; // 6. Metodología que se va a emplear
  targetPopulationCharacteristics: string; // 7. Características de la población objeto de estudio
  allocatedResources: string; // 8. Recursos destinados para el PVE
  programEvaluation: string; // 9. Evaluación del PVE
}

export interface EpidemiologicalSurveillanceProgram {
  id: string;
  code: string; // ej: "PVE-001"
  name: string; // ej: "Programa de Vigilancia Epidemiológica Biomecánico (DME)"
  riskCategory: PveRiskCategory;
  priorityHazardSummary: string;
  objective: string;
  targetPopulationRoles: string[]; // Cargos o áreas objeto
  targetWorkersCount: number;
  coveredWorkersCount: number;
  responsible: string;
  status: 'ACTIVO' | 'EN_DISENO' | 'INACTIVO';
  createdAt: string;
  updatedAt: string;
  // Estructura documental mínima obligatoria del PVE (9 capítulos editables)
  pveSections?: PveStructuredDocumentSections;
  // Relaciones con módulos existentes (sin duplicar registros)
  linkedHazardIds: string[]; // IDs de Gtc45HazardItem en Matriz de Peligros
  linkedExamEmphasis: string[]; // Ej: ['OSTEOMUSCULAR', 'AUDIOMETRIA', 'VISIOMETRIA', 'ESPIROMETRIA']
  linkedHygieneIds: string[]; // IDs de IndustrialHygieneMeasurement en Mediciones Ambientales
  linkedAcpmIds: string[]; // IDs de AcpmAction en ACPM
  // Seguimiento y Resultados
  activities: PveProgramActivity[];
  evolutionHistory: PveEvolutionRecord[];
}

export interface EpidemiologyGlobalState {
  technicalSheets: IndicatorTechnicalSheet[];
  indicatorValues: Record<MinIndicatorType, MonthlyIndicatorValue[]>;
  absenteeismRecords: AbsenteeismMedicalRecord[];
  monthlyConsolidated: AbsenteeismMonthlyConsolidated[];
  procedure: EpidemiologyProcedure18Sections;
  pvePrograms?: EpidemiologicalSurveillanceProgram[];
  sociodemographicPdfFileName?: string;
  sociodemographicPdfUrl?: string;
}
