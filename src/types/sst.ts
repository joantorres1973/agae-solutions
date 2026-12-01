export type SstStandardCycle = 'PLANEAR' | 'HACER' | 'VERIFICAR' | 'ACTUAR';

export type SstStandardStatus = 'CUMPLE' | 'NO_CUMPLE' | 'NO_APLICA_JUSTIFICADO' | 'EN_PROCESO' | 'NO_EVALUADO';

export interface SstStandardDefinition {
  id: string;
  code: string; // e.g. "1.1.1"
  cycle: SstStandardCycle;
  numeralGroup: string; // e.g. "1.1 Recursos financieros, técnicos, humanos y de otra índole"
  title: string;
  criterion: string; // Criterio Resolución 0312
  decreto1072Article: string; // e.g. "Art. 2.2.4.6.8 Parágrafo 1 y Art. 2.2.4.6.35"
  decreto1072Title: string; // e.g. "Obligaciones de los empleadores - Asignación de Responsable"
  decreto1072Excerpt: string; // Texto legal citado
  weight: number; // Porcentaje oficial de ponderación (e.g. 0.5, 2.0, 4.0, etc.)
  applicableIn7: boolean;
  applicableIn21: boolean;
  applicableIn60: boolean;
  applicableIn3?: boolean;
  applicableArticle?: 'ART_3' | 'ART_7' | 'ART_8' | 'ART_9' | 'ART_15' | 'ART_16';
  normativeArticleLabel?: string; // e.g. "Artículo 3", "Artículo 7", "Artículo 9", "Artículo 16"
  normativeReference?: string; // e.g. "Resolución 0312 de 2019, Artículo 3"
  officialStandardName?: string; // Denominación textual exacta de la Resolución 0312
  isOfficialNumeral?: boolean; // true solo para Art. 16 (1.1.1 a 7.1.4 de la Tabla de Valores Art. 27)
  processId?: 'PROC_1_ORGANIZACION' | 'PROC_2_PLANIFICACION' | 'PROC_3_MEDICINA' | 'PROC_4_PELIGROS' | 'PROC_5_CONDICIONES' | 'PROC_6_INCIDENTES' | 'PROC_7_FORMACION' | 'PROC_8_MEJORA';
  modeOfVerification: string; // Modo de verificación según Res. 0312
  status: SstStandardStatus;
  evidenceIds: string[];
  actionType?: 'RESPONSIBLE' | 'BUDGET' | 'COPASST' | 'CCL' | 'TRAINING' | 'POLICY' | 'HAZARDS' | 'INSPECTION' | 'EMERGENCY' | 'EVIDENCE' | 'ACPM' | 'INITIAL_EVALUATION' | 'DOCUMENTATION' | 'ACCOUNTABILITY' | 'LEGAL_MATRIX' | 'COMMUNICATION' | 'PROCUREMENT' | 'CHANGE_MANAGEMENT' | 'HEALTH' | 'ATEL' | 'EPIDEMIOLOGY' | 'VERIFICATION' | 'IMPROVEMENT' | 'ANNUAL_PLAN' | 'GENERAL';
  notes?: string;
}

export interface SstResponsibleProfile {
  fullName: string;
  docType: 'CC' | 'CE' | 'PASAPORTE';
  docNumber: string;
  professionalRole: 'TECNICO' | 'TECNOLOGO' | 'PROFESIONAL' | 'ESPECIALISTA';
  profession: string;
  licenseNumber: string;
  licenseExpDate: string;
  course50hDate: string;
  course20hDate: string;
  courseEntity: string;
  appointmentDate: string;
  acceptanceDate: string;
  isFormallyAssigned: boolean;
  hvEvidenceId?: string;
  hvFileName?: string;
  hvFileUrl?: string;
  licenseEvidenceId?: string;
  licenseFileName?: string;
  licenseFileUrl?: string;
  courseEvidenceId?: string;
  courseFileName?: string;
  courseFileUrl?: string;
  assignmentLetterEvidenceId?: string;
  letterSignedAt?: string;
  signedByManager: boolean;
  signedByResponsible: boolean;
  managerName: string;
  managerDocNumber: string;
}

export type BudgetSystem = 'SST' | 'PESV' | 'AMBIENTAL' | 'ISO';
export type BudgetResourceCategory = 
  | 'HUMANO' 
  | 'TECNICO' 
  | 'FISICO' 
  | 'FINANCIERO' 
  | 'CAPACITACION' 
  | 'MEDICO' 
  | 'EPP' 
  | 'EMERGENCIAS';

export interface BudgetItemExecution {
  id: string;
  date: string;
  amount: number;
  description: string;
  invoiceNumber?: string;
  evidenceName?: string;
  registeredBy: string;
  role: string;
}

export interface SstBudgetItem {
  id: string;
  system: BudgetSystem;
  isAllSystems?: boolean; // Aplica a todos los sistemas integrados transversalmente
  category: BudgetResourceCategory;
  concept: string;
  description: string;
  decreto1072Rel: string;
  pesvRel?: string;
  plannedAmount: number;
  committedAmount: number;
  executedAmount: number;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANUAL';
  responsible: string;
  status: 'PROGRAMADO' | 'EN_EJECUCION' | 'EJECUTADO' | 'AJUSTADO';
  hasObservation?: boolean; // Rubro objetado por la gerencia
  observationComment?: string;
  observationResolved?: boolean; // Marcado como subsanado/corregido
  resolvedAt?: string;
  executions?: BudgetItemExecution[];
}

export interface BudgetApprovalHistory {
  id: string;
  timestamp: string;
  role: 'GERENCIA' | 'DIRECTOR_FINANCIERO' | 'LIDER_SST' | 'COPASST';
  userName: string;
  action: string;
  comment?: string;
}

export interface DigitalSignatureInfo {
  name: string;
  title: string;
  docNumber: string;
  licenseNumber?: string;
  signedAt: string;
  token: string;
}

export interface CopasstBudgetReview {
  id: string;
  meetingDate: string;
  actaNumber: string;
  reviewedBy: string; // Ej: "Marcela Rincón (Secretaria) y Carlos Mendoza (Presidente)"
  observations: string;
  status: 'CONFORME' | 'CON_OBSERVACIONES';
  timestamp: string;
}

export interface ArchivedBudgetVersion {
  id: string;
  version: number;
  fiscalYear: number;
  archivedAt: string;
  archivedBy: string;
  reason?: string;
  totalPlanned: number;
  totalExecuted: number;
  items: SstBudgetItem[];
  signatures: {
    manager?: DigitalSignatureInfo;
    financial?: DigitalSignatureInfo;
    sstLeader?: DigitalSignatureInfo;
  };
  copasstReviews: CopasstBudgetReview[];
}

export interface SstBudgetState {
  fiscalYear: number;
  version?: number;
  status: 'BORRADOR' | 'EN_REVISION' | 'APROBADO_GERENCIA' | 'RECHAZADO';
  requiresFinancialReview?: boolean;
  approvalDate?: string;
  approvedBy?: string;
  approvalNotes?: string;
  reopenReason?: string;
  reopenedBy?: string;
  reopenedAt?: string;
  financialRoleTitle: string; // 'Director Financiero' | 'Contador Público' | 'Director Administrativo y Financiero'
  financialOfficerName: string;
  financialOfficerDoc: string;
  signatures: {
    manager?: DigitalSignatureInfo;
    financial?: DigitalSignatureInfo;
    sstLeader?: DigitalSignatureInfo;
  };
  copasstReviews: CopasstBudgetReview[];
  history: BudgetApprovalHistory[];
  archivedVersions?: ArchivedBudgetVersion[];
}

export type SimulatedRole = 'GERENCIA' | 'LIDER_SST' | 'DIRECTOR_FINANCIERO' | 'AUDITOR_COPASST';

