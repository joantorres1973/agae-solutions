// src/types/annual-periods.ts
import { ManagementReviewAggregatedData } from '@/types/management-review';

export type AnnualPeriodStatus = 'ACTIVO' | 'CERRADO' | 'PLANIFICADO';

export interface AnnualPeriodCarryOverItem {
  id: string;
  sourceType: 'ACPM' | 'HALLAZGO' | 'COMPROMISO_DIRECCION' | 'MEJORA' | 'OBJETIVO';
  code: string;
  title: string;
  responsible: string;
  dueDate?: string;
  originalPeriod: number;
  targetPeriod: number;
  status: 'TRASLADADO_ABIERTO' | 'EN_SEGUIMIENTO' | 'CERRADO';
}

export interface ApprovedReportSnapshot {
  id: string;
  title: string;
  reportType: 'RENDICION_CUENTAS' | 'REVISION_DIRECCION' | 'CIERRE_ANUAL' | 'PLAN_ANUAL';
  generatedAt: string;
  generatedBy: string;
  snapshot: ManagementReviewAggregatedData;
}

export interface AnnualPeriodRecord {
  id: string;
  organizationId: string;
  year: number;
  label: string;
  startDate: string;
  endDate: string;
  status: AnnualPeriodStatus;
  openedAt: string;
  openedBy: string;
  closedAt?: string;
  closedBy?: string;
  closureNotes?: string;
  snapshot?: ManagementReviewAggregatedData;
  approvedReportSnapshots: ApprovedReportSnapshot[];
  carriedOverItems: AnnualPeriodCarryOverItem[];
  updatedObjectivesNotes?: string;
  updatedMatricesNotes?: string;
}

export interface AnnualPeriodModificationLog {
  id: string;
  timestamp: string;
  periodYear: number;
  action:
    | 'APERTURA_PERIODO'
    | 'CIERRE_PERIODO'
    | 'TRANSICION_ANUAL'
    | 'TRASLADO_PENDIENTES'
    | 'SNAPSHOT_INFORME'
    | 'ACTUALIZACION_OBJETIVOS_MATRICES'
    | 'CAMBIO_PERIODO_ACTIVO';
  description: string;
  responsibleName: string;
  details?: string;
}

export interface CompanyAnnualPeriodsState {
  organizationId: string;
  activeYear: number;
  periods: AnnualPeriodRecord[];
  traceabilityLog: AnnualPeriodModificationLog[];
}
