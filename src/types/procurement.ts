export type ProcurementCategory = 
  | 'EPP' 
  | 'MAQUINARIA_EQUIPOS' 
  | 'SUSTANCIAS_QUIMICAS' 
  | 'HERRAMIENTAS' 
  | 'INFRAESTRUCTURA' 
  | 'SERVICIOS_MANTENIMIENTO' 
  | 'SERVICIOS_ESPECIALIZADOS' 
  | 'SERVICIOS_CRITICOS'
  | 'DOTACION'
  | 'OTRO';

export type SstConceptStatus = 
  | 'APROBADO' 
  | 'APROBADO_CONDICIONADO' 
  | 'RECHAZADO' 
  | 'PENDIENTE_REVISION';

export type RequisitionLifecycleStatus =
  | 'SOLICITADO'
  | 'EN_GESTION'
  | 'ENTREGADO'
  | 'CANCELADO';

export type RequisitionPriority = 'BAJA' | 'MEDIA' | 'ALTA' | 'URGENTE';

export type ThirdPartyType =
  | 'PROVEEDOR_BIENES'
  | 'PROVEEDOR_SERVICIOS'
  | 'CONTRATISTA';

export type ThirdPartyEvaluationResult =
  | 'APROBADO'
  | 'APROBADO_CON_RESTRICCIONES'
  | 'NO_APROBADO'
  | 'PENDIENTE';

export type CriterionComplianceValue = 'CUMPLE' | 'NO_CUMPLE' | 'NO_APLICA';

export interface ThirdPartyDynamicCriterion {
  id: string;
  code?: string;
  category:
    | 'DOCUMENTAL_SST'
    | 'SEGURIDAD_SOCIAL'
    | 'COMPETENCIAS'
    | 'PELIGROS_CONTROLES'
    | 'PRODUCTO_CALIDAD'
    | 'ALTO_RIESGO'
    | 'SST_BIENES'
    | 'CONDICIONES_SEGURIDAD'
    | 'SST_GENERAL';
  requirement: string;
  legalBasis: string;
  compliance: CriterionComplianceValue;
  evidenceText?: string;
  evidenceName?: string;
  evidenceUrl?: string;
  expirationDate?: string;
  observations?: string;
}

export interface ThirdPartyAttachedDocument {
  id: string;
  name: string;
  type?: string;
  category?: string;
  fileName?: string;
  fileReference?: string;
  fileUrl?: string;
  issueDate?: string;
  uploadedAt?: string;
  expirationDate?: string;
  verified?: boolean;
  status?: 'VIGENTE' | 'POR_VENCER' | 'VENCIDO';
}

export interface ThirdPartyCommitment {
  id: string;
  description: string;
  responsible: string;
  dueDate: string;
  status: 'PENDIENTE' | 'EN_GESTION' | 'EN_PROCESO' | 'CUMPLIDO' | 'VENCIDO';
  linkedAcpmId?: string;
  associatedAcpmId?: string;
  createdAt?: string;
  closedAt?: string;
  notes?: string;
}

export interface ThirdPartyHistoryEntry {
  id: string;
  date: string;
  type?: 'EVALUACION_INICIAL' | 'REEVALUACION' | 'INCUMPLIMIENTO' | 'CAMBIO_ESTADO' | 'COMPROMISO' | 'APROBACION' | 'RESTRICCION';
  eventType?: 'EVALUACION_INICIAL' | 'REEVALUACION' | 'INCUMPLIMIENTO' | 'CAMBIO_ESTADO' | 'COMPROMISO' | 'APROBACION' | 'RESTRICCION';
  result: ThirdPartyEvaluationResult;
  score?: number;
  evaluator: string;
  summary: string;
}

export interface ProcurementRequisitionEmailTrace {
  id: string;
  sentAt: string;
  toEmail: string;
  toName?: string;
  systemTraceEmail: string;
  systemTraceName?: string;
  requesterCopyEmail?: string;
  subject: string;
  deliveryChannel?: 'SERVIDOR_SMTP' | 'CLIENTE_CORREO';
}

export interface ProcurementRequisition {
  id: string;
  consecutive: string; // Ej: REQ-SST-2026-001
  title: string;
  category: ProcurementCategory;
  requestDate: string;
  department: string;
  requestedBy: string;
  supplierProposed?: string;
  estimatedBudget?: number;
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
  // Campos del flujo simplificado de Requisiciones SST (Art. 2.2.4.6.27)
  quantity?: string;
  priority?: RequisitionPriority;
  responsibleSst?: string;
  observations?: string;
  generalObservations?: string;
  requestStatus?: RequisitionLifecycleStatus;
  deliveryDate?: string;
  deliveryNotes?: string;
  receivedBy?: string;
  sentToPurchasesAt?: string;
  purchasesEmail?: string;
  purchasesRecipientName?: string;
  systemTraceEmail?: string;
  systemTraceName?: string;
  emailTraceLog?: ProcurementRequisitionEmailTrace[];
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
  | 'BLOQUEADO'
  | 'BLOQUEADO_POR_INCUMPLIMIENTO';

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
  // Clasificación de Tercero y Evaluación Dinámica SST (Arts. 2.2.4.6.27 y 2.2.4.6.28)
  thirdPartyType?: ThirdPartyType;
  entersFacilities?: boolean;
  hasWorkersOnSite?: boolean;
  performsHighRiskTasks?: boolean;
  highRiskTypes?: string[];
  evaluationResult?: ThirdPartyEvaluationResult;
  evaluationJustification?: string;
  evaluatedBy?: string;
  evaluatedAt?: string;
  nextReevaluationDate?: string;
  dynamicCriteria?: ThirdPartyDynamicCriterion[];
  documents?: ThirdPartyAttachedDocument[];
  commitments?: ThirdPartyCommitment[];
  approvalHistory?: ThirdPartyHistoryEntry[];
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
    responsibleName?: string;
    approvedBy?: string;
    approvalDate?: string;
    versionHistory?: {
      version: string;
      date: string;
      author: string;
      changeReason: string;
    }[];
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
