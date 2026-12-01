// src/lib/annual-periods-engine.ts
import {
  AnnualPeriodCarryOverItem,
  AnnualPeriodModificationLog,
  AnnualPeriodRecord,
  CompanyAnnualPeriodsState
} from '@/types/annual-periods';
import { ManagementReviewAggregatedData } from '@/types/management-review';
import { AggregateInput, aggregateManagementReviewData } from '@/lib/management-review-aggregator';
import { loadManagementReviewSessions } from '@/lib/management-review-storage';
import { createDefaultPeriodRecord } from '@/lib/annual-periods-storage';

export type YearSnapshotInput = Omit<
  AggregateInput,
  'periodLabel' | 'year' | 'startDate' | 'endDate'
>;

export function captureYearSnapshot(
  year: number,
  input: YearSnapshotInput
): ManagementReviewAggregatedData {
  return aggregateManagementReviewData({
    ...input,
    periodLabel: `Vigencia Anual ${year}`,
    year,
    startDate: `${year}-01-01`,
    endDate: `${year}-12-31`
  });
}

export function collectOpenCarryOverItems(
  sourceYear: number,
  targetYear: number,
  input: YearSnapshotInput,
  orgId: string
): AnnualPeriodCarryOverItem[] {
  const items: AnnualPeriodCarryOverItem[] = [];

  // 1. ACPM abiertas o en proceso
  (input.acpmActions || []).forEach((a: any) => {
    const isClosed = a.status === 'CERRADA' || a.stage === 'CIERRE';
    if (!isClosed) {
      items.push({
        id: `co-acpm-${a.id}`,
        sourceType: 'ACPM',
        code: a.code || a.id,
        title: a.title || 'Acción ACPM abierta',
        responsible: a.responsibleName || 'Por asignar',
        dueDate: a.dueDate,
        originalPeriod: sourceYear,
        targetPeriod: targetYear,
        status: 'TRASLADADO_ABIERTO'
      });
    }
  });

  // 2. Hallazgos abiertos
  (input.findings || []).forEach((f: any) => {
    if (f.status === 'ABIERTO' || f.status === 'EN_ACPM') {
      items.push({
        id: `co-find-${f.id}`,
        sourceType: 'HALLAZGO',
        code: f.code || f.id,
        title: f.title || 'Hallazgo abierto',
        responsible: f.reportedBy || 'Responsable de proceso',
        originalPeriod: sourceYear,
        targetPeriod: targetYear,
        status: 'TRASLADADO_ABIERTO'
      });
    }
  });

  // 3. Acciones de mejora abiertas
  (input.improvementGlobalState?.actions || []).forEach((m: any) => {
    if (m.status !== 'CERRADA' && m.status !== 'IMPLEMENTADA') {
      items.push({
        id: `co-imp-${m.id}`,
        sourceType: 'MEJORA',
        code: m.code || m.id,
        title: m.title || m.description || 'Acción de mejora pendiente',
        responsible: m.responsible || 'Líder SG-SST',
        dueDate: m.dueDate,
        originalPeriod: sourceYear,
        targetPeriod: targetYear,
        status: 'TRASLADADO_ABIERTO'
      });
    }
  });

  // 4. Compromisos pendientes de Rendición de Cuentas / Revisión Alta Dirección
  const mrevSessions = loadManagementReviewSessions(orgId);
  mrevSessions.forEach(sess => {
    if (sess.year === sourceYear) {
      (sess.acta?.commitments || []).forEach(c => {
        if (c.status !== 'CUMPLIDO') {
          items.push({
            id: `co-comp-${c.id}`,
            sourceType: 'COMPROMISO_DIRECCION',
            code: sess.acta.consecutive,
            title: c.description,
            responsible: c.responsible,
            dueDate: c.dueDate,
            originalPeriod: sourceYear,
            targetPeriod: targetYear,
            status: 'TRASLADADO_ABIERTO'
          });
        }
      });
    }
  });

  return items;
}

export interface TransitionParams {
  state: CompanyAnnualPeriodsState;
  sourceYear: number;
  targetYear: number;
  responsibleName: string;
  closureNotes: string;
  carryOverOpenItems: boolean;
  objectivesNotes?: string;
  matricesNotes?: string;
  snapshotInput: YearSnapshotInput;
}

export function executeControlledYearTransition(
  params: TransitionParams
): {
  nextState: CompanyAnnualPeriodsState;
  carriedCount: number;
} {
  const {
    state,
    sourceYear,
    targetYear,
    responsibleName,
    closureNotes,
    carryOverOpenItems,
    objectivesNotes,
    matricesNotes,
    snapshotInput
  } = params;

  const now = new Date().toISOString();
  const orgId = state.organizationId;

  // 1. Capturar snapshot inmutable del año que se cierra
  const sourceSnapshot = captureYearSnapshot(sourceYear, snapshotInput);

  // 2. Recolectar pendientes abiertos para continuidad
  const carriedItems = carryOverOpenItems
    ? collectOpenCarryOverItems(sourceYear, targetYear, snapshotInput, orgId)
    : [];

  // 3. Actualizar periodo saliente (CERRADO con snapshot) sin borrar datos
  let updatedPeriods: AnnualPeriodRecord[] = state.periods.map(p =>
    p.year === sourceYear
      ? {
          ...p,
          status: 'CERRADO',
          closedAt: now,
          closedBy: responsibleName,
          closureNotes: closureNotes || `Cierre anual controlado de la vigencia ${sourceYear}.`,
          snapshot: sourceSnapshot,
          approvedReportSnapshots: [
            {
              id: `snap-close-${sourceYear}-${Date.now()}`,
              title: `Snapshot Oficial de Cierre Anual ${sourceYear}`,
              reportType: 'CIERRE_ANUAL',
              generatedAt: now,
              generatedBy: responsibleName,
              snapshot: sourceSnapshot
            },
            ...(p.approvedReportSnapshots || [])
          ]
        }
      : p
  );

  // Si no existía registro formal del sourceYear, crearlo cerrado con su snapshot
  if (!updatedPeriods.some(p => p.year === sourceYear)) {
    const closedSrc = createDefaultPeriodRecord(orgId, sourceYear, responsibleName, 'CERRADO');
    closedSrc.closedAt = now;
    closedSrc.closedBy = responsibleName;
    closedSrc.closureNotes = closureNotes || `Cierre anual controlado de la vigencia ${sourceYear}.`;
    closedSrc.snapshot = sourceSnapshot;
    closedSrc.approvedReportSnapshots = [
      {
        id: `snap-close-${sourceYear}-${Date.now()}`,
        title: `Snapshot Oficial de Cierre Anual ${sourceYear}`,
        reportType: 'CIERRE_ANUAL',
        generatedAt: now,
        generatedBy: responsibleName,
        snapshot: sourceSnapshot
      }
    ];
    updatedPeriods = [...updatedPeriods, closedSrc];
  }

  // 4. Abrir o activar targetYear preservando cualquier registro previo y sumando continuidad
  const existingTarget = updatedPeriods.find(p => p.year === targetYear);
  if (existingTarget) {
    updatedPeriods = updatedPeriods.map(p =>
      p.year === targetYear
        ? {
            ...p,
            status: 'ACTIVO',
            updatedObjectivesNotes: objectivesNotes || p.updatedObjectivesNotes,
            updatedMatricesNotes: matricesNotes || p.updatedMatricesNotes,
            carriedOverItems: [
              ...(p.carriedOverItems || []),
              ...carriedItems.filter(ci => !(p.carriedOverItems || []).some(ex => ex.id === ci.id))
            ]
          }
        : p
    );
  } else {
    const newTarget = createDefaultPeriodRecord(orgId, targetYear, responsibleName, 'ACTIVO');
    newTarget.carriedOverItems = carriedItems;
    newTarget.updatedObjectivesNotes = objectivesNotes;
    newTarget.updatedMatricesNotes = matricesNotes;
    updatedPeriods = [newTarget, ...updatedPeriods];
  }

  updatedPeriods.sort((a, b) => b.year - a.year);

  const newLogs: AnnualPeriodModificationLog[] = [
    {
      id: `log-trans-${Date.now()}-1`,
      timestamp: now,
      periodYear: sourceYear,
      action: 'CIERRE_PERIODO',
      description: `Cierre controlado del periodo ${sourceYear} con conservación íntegra de históricos y snapshot de resultados (${sourceSnapshot.executiveSummary.standardsScorePercent}% Estándares).`,
      responsibleName,
      details: closureNotes
    },
    {
      id: `log-trans-${Date.now()}-2`,
      timestamp: now,
      periodYear: targetYear,
      action: 'APERTURA_PERIODO',
      description: `Apertura del periodo anual ${targetYear} manteniendo continuidad de datos maestros (sin duplicar empresa ni trabajadores).`,
      responsibleName,
      details: objectivesNotes || matricesNotes
    }
  ];

  if (carriedItems.length > 0) {
    newLogs.push({
      id: `log-trans-${Date.now()}-3`,
      timestamp: now,
      periodYear: targetYear,
      action: 'TRASLADO_PENDIENTES',
      description: `Continuidad de ${carriedItems.length} acciones/compromisos abiertos trasladados desde ${sourceYear} hacia ${targetYear}.`,
      responsibleName
    });
  }

  return {
    nextState: {
      organizationId: orgId,
      activeYear: targetYear,
      periods: updatedPeriods,
      traceabilityLog: [...newLogs, ...(state.traceabilityLog || [])]
    },
    carriedCount: carriedItems.length
  };
}
