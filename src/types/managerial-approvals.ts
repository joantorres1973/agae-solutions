// ============================================================================
// Tipos para el Flujo Transversal de Aprobación Gerencial - Plataforma AGAE
// Decreto 1072 de 2015 Art. 2.2.4.6.16, 2.2.4.6.8 • Res. 0312 de 2019
// ============================================================================

export type ApprovalModuleType =
  | 'EVALUACION_INICIAL'
  | 'POLITICA_SST'
  | 'PLAN_ANUAL'
  | 'PRESUPUESTO'
  | 'MATRIZ_LEGAL'
  | 'ACPM'
  | 'AUDITORIA';

export type ApprovalStatus =
  | 'PENDIENTE'
  | 'APROBADO'
  | 'DEVUELTO';

export interface ApprovalHistoryItem {
  id: string;
  action: string;
  userName: string;
  userRole: string;
  timestamp: string;
  observations?: string;
}

export interface ApprovalDecision {
  decision: 'APROBADO' | 'DEVUELTO';
  decidedBy: string;
  decidedByRole: string;
  decidedAt: string;
  observations: string;
  digitalSignatureHash?: string;
}

export interface ApprovalSummaryPayload {
  period: string;
  scorePercentage: number;
  totalCriteria: number;
  compliantCount: number;
  gapsCount: number;
  actionsCount: number;
  conclusions: string;
  recommendations: string;
  gapsList: {
    code: string;
    aspect: string;
    status: string;
    gapDescription?: string;
    responsibleValidator?: string;
  }[];
  proposedActionsList: {
    code: string;
    action: string;
    responsible: string;
    dueDate: string;
    resourcesNeeded?: string;
  }[];
}

export interface ManagerialApprovalRecord {
  id: string;
  moduleKey: ApprovalModuleType;
  documentCode: string;          // Ej: IF-SGSST-GEN-001
  title: string;                 // Ej: Evaluación Inicial Integral SG-SST (Dec. 1072 Art. 2.2.4.6.16)
  version: number;
  status: ApprovalStatus;
  submittedBy: string;           // Responsable que elaboró / remitió
  submittedRole: string;
  submittedAt: string;
  evaluatorNotes?: string;
  targetApproverName: string;    // Nombre del Gerente / Aprobador
  targetApproverRole: string;    // Cargo formal (ej: Representante Legal / Gerente General)
  summary: ApprovalSummaryPayload;
  decision?: ApprovalDecision;
  history: ApprovalHistoryItem[];
}

export interface ManagerialApproverConfig {
  approverName: string;
  approverRole: string;
  approverEmail: string;
  altApproverName?: string;
  altApproverRole?: string;
  allowDelegation: boolean;
  notifyByEmail: boolean;
}
