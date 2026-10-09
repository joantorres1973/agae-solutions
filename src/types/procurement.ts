export type ProcurementCategory = 
  | 'EPP' 
  | 'MAQUINARIA_EQUIPOS' 
  | 'SUSTANCIAS_QUIMICAS' 
  | 'HERRAMIENTAS' 
  | 'INFRAESTRUCTURA' 
  | 'SERVICIOS_MANTENIMIENTO' 
  | 'SERVICIOS_ESPECIALIZADOS' 
  | 'OTRO';

export type SstConceptStatus = 
  | 'APROBADO' 
  | 'APROBADO_CONDICIONADO' 
  | 'RECHAZADO' 
  | 'PENDIENTE_REVISION';

export interface ProcurementRequisition {
  id: string;
  consecutive: string; // Ej: REQ-SST-2026-001
  title: string;
  category: ProcurementCategory;
  requestDate: string;
  department: string;
  requestedBy: string;
  supplierProposed?: string;
  estimatedBudget: number;
  description: string;
  sstTechnicalRequirements: string[];
  requiresSafetyDataSheet: boolean;
  requiresEppHomologation: boolean;
  requiresMachineGuardsCheck: boolean;
  requiresNoiseVibrationCheck: boolean;
  requiresSpecialTraining: boolean;
  sstConcept: SstConceptStatus;
  sstEvaluatorName?: string;
  sstEvaluatorLicense?: string;
  sstEvaluationDate?: string;
  sstConceptObservations?: string;
  physicalVerificationStatus: 'PENDIENTE' | 'CONFORME' | 'NO_CONFORME';
  physicalVerificationDate?: string;
  physicalVerificationNotes?: string;
  associatedAcpmId?: string;
}

export interface EppHomologationItem {
  id: string;
  code: string; // Ej: HOM-EPP-001
  eppName: string;
  protectionArea: 'CABEZA' | 'OJOS_ROSTRO' | 'AUDITIVA' | 'RESPIRATORIA' | 'MANOS' | 'PIES' | 'TRONCO' | 'ALTURAS_ANTICAIDAS';
  technicalNorm: string; // Ej: ANSI Z87.1 / EN 397 / NTC 2272
  technicalSpecs: string;
  approvedBrands: string[];
  maximumLifespanMonths: number;
  inspectionFrequency: 'DIARIA' | 'SEMANAL' | 'MENSUAL';
  hazardTarget: string;
  status: 'HOMOLOGADO' | 'EN_EVALUACION' | 'DESCONTINUADO';
  lastReviewDate: string;
}

export interface ChemicalProductEvaluation {
  id: string;
  commercialName: string;
  chemicalName: string;
  casNumber: string;
  unNumber: string;
  ghsClassification: string;
  hazardPictograms: ('EXPLOSIVO' | 'INFLAMABLE' | 'COMBURENTE' | 'GAS_PRESION' | 'CORROSIVO' | 'TOXICO' | 'IRRITANTE' | 'CARCINOGENO' | 'MEDIO_AMBIENTE')[];
  safetyDataSheetAvailable: boolean; // FDS 16 secciones SGA
  sdsIssueDate: string;
  sdsVersion: string;
  storageIncompatibilities: string;
  requiredEpp: string[];
  firstAidKeyMeasure: string;
  status: 'AUTORIZADO' | 'RESTRINGIDO' | 'PROHIBIDO';
}

export type ContractorRiskClass = 'CLASE_I' | 'CLASE_II' | 'CLASE_III' | 'CLASE_IV' | 'CLASE_V';

export type ContractorStatus = 
  | 'ACTIVO' 
  | 'SUSPENDIDO' 
  | 'EN_EVALUACION' 
  | 'BLOQUEADO';

export interface ContractorWorker {
  id: string;
  fullName: string;
  documentType: 'CC' | 'CE' | 'PAS';
  documentNumber: string;
  jobTitle: string;
  epsName: string;
  afpName: string;
  arlName: string;
  arlRiskLevel: number;
  pilaVerificationStatus: 'VIGENTE' | 'VENCIDO' | 'PENDIENTE';
  pilaLastPeriod: string; // Ej: 2026-03
  heightWorkCertified: boolean;
  heightCertExpiration?: string;
  confinedSpaceCertified: boolean;
  medicalFitnessStatus: 'APTO' | 'APTO_CON_RESTRICCIONES' | 'PENDIENTE';
  medicalExamExpirationDate: string;
  inductionDate?: string;
}

export interface ContractorCompany {
  id: string;
  nit: string;
  companyName: string;
  legalRepresentative: string;
  contactEmail: string;
  contactPhone: string;
  serviceCategory: string;
  activityDescription: string;
  arlClass: ContractorRiskClass;
  status: ContractorStatus;
  inductionDelivered: boolean;
  manualDeliveredAndSigned: boolean;
  rcePolicyNumber: string;
  rcePolicyExpiration: string;
  workers: ContractorWorker[];
  lastSstAuditScore: number; // 0 - 100
  lastAuditDate?: string;
  observations?: string;
}

export interface HighRiskWorkPermit {
  id: string;
  consecutive: string; // Ej: PTS-ALT-2026-042
  contractorId: string;
  contractorName: string;
  workType: 'ALTURAS' | 'ESPACIOS_CONFINADOS' | 'TRABAJO_EN_CALIENTE' | 'ENERGIA_PELIGROSA' | 'EXCAVACIONES' | 'IZAJES_CRITICOS';
  location: string;
  exactArea: string;
  startDate: string;
  endDate: string;
  executorWorkers: string[];
  safetyChecklist: {
    item: string;
    verified: boolean;
  }[];
  atmosphericTestDone?: boolean;
  atmosphericDetails?: string;
  rescuePlanAvailable: boolean;
  sstSupervisorName: string;
  status: 'VIGENTE' | 'CERRADO' | 'CANCELADO_POR_RIESGO';
  closedAt?: string;
  closingRemarks?: string;
}

export interface ContractorEvaluationCriteria {
  criteriaId: string;
  name: string;
  weight: number; // Porcentaje (suma 100)
  scoreAchieved: number; // 0 a 100
  notes: string;
}

export interface ContractorPerformanceEvaluation {
  id: string;
  consecutive: string; // Ej: EVAL-CTR-2026-015
  contractorId: string;
  contractorName: string;
  evaluationDate: string;
  evaluatedPeriod: string;
  evaluatorName: string;
  evaluatorRole: string;
  criteria: ContractorEvaluationCriteria[];
  totalScore: number; // Calculado
  rating: 'EXCELENTE' | 'SATISFACTORIO' | 'CONDICIONADO' | 'NO_CONFORME';
  accidentsInPeriod: number;
  recommendations: string;
  requiresAcpm: boolean;
  associatedAcpmId?: string;
  nextEvaluationDate: string;
}

export interface ProcurementProcedureSection {
  id: string;
  numeral: string;
  title: string;
  content: string;
  defaultContent: string;
  isEdited: boolean;
  legalBasis: string;
  updatedAt: string;
}

export interface ProcurementContractorsState {
  requisitions: ProcurementRequisition[];
  eppHomologations: EppHomologationItem[];
  chemicals: ChemicalProductEvaluation[];
  contractors: ContractorCompany[];
  workPermits: HighRiskWorkPermit[];
  evaluations: ContractorPerformanceEvaluation[];
  procedure: {
    code: string;
    version: string;
    title: string;
    status: 'BORRADOR' | 'EN_REVISION' | 'APROBADO';
    approvedBy?: string;
    approvalDate?: string;
    sections: ProcurementProcedureSection[];
  };
  metrics: {
    totalRequisitions: number;
    approvedRequisitionsPercent: number;
    totalContractors: number;
    activeContractors: number;
    compliantPilaWorkersPercent: number;
    activeHighRiskPermits: number;
    averageContractorSstScore: number;
  };
  lastUpdated: string;
}
