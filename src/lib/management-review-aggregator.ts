// src/lib/management-review-aggregator.ts
import {
  ManagementReviewAggregatedData,
  MissingDataAlert
} from '@/types/management-review';
import { loadAuditDossiers } from '@/lib/internal-audits-storage';
import { getSidebarIndicatorsSummary } from '@/lib/indicators-summary';

function inDateRange(dateStr: string | undefined | null, startDate: string, endDate: string): boolean {
  if (!dateStr) return true; // If record has no date, include it in current state
  const normalized = String(dateStr).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) return true;
  return normalized >= startDate && normalized <= endDate;
}

export interface AggregateInput {
  periodLabel: string;
  year: number;
  startDate: string;
  endDate: string;
  organization: any;
  sstResponsible: any;
  workers: any[];
  sstStandards: any[];
  accountabilityState: any;
  verificationGlobalState: any;
  annualWorkPlanDocument: any;
  annualPlanMetrics: any;
  hazardsGlobalState: any;
  preventionControlsGlobalState: any;
  atelGlobalState: any;
  epidemiologyGlobalState: any;
  trainingState: any;
  acpmActions: any[];
  findings: any[];
  policyObjectivesState: any;
  legalMatrixState: any;
  sstBudgetItems: any[];
  sstBudgetState: any;
  improvementGlobalState: any;
}

export function aggregateManagementReviewData(
  input: AggregateInput
): ManagementReviewAggregatedData {
  const {
    periodLabel,
    year,
    startDate,
    endDate,
    organization,
    sstResponsible,
    workers = [],
    sstStandards = [],
    accountabilityState,
    verificationGlobalState,
    annualWorkPlanDocument,
    hazardsGlobalState,
    preventionControlsGlobalState,
    atelGlobalState,
    epidemiologyGlobalState,
    trainingState,
    acpmActions = [],
    findings = [],
    policyObjectivesState,
    legalMatrixState,
    sstBudgetItems = [],
    sstBudgetState,
    improvementGlobalState
  } = input;

  const missingDataAlerts: MissingDataAlert[] = [];
  const activeWorkers = workers.filter((w: any) => !w.status || w.status === 'ACTIVO');

  // 2. Resumen Ejecutivo (Estándares 0312 + Rendición de Cuentas)
  const standardsTotal = sstStandards.length;
  const standardsCompliant = sstStandards.filter((s: any) => s.status === 'CUMPLE').length;
  const standardsPartial = sstStandards.filter((s: any) => s.status === 'EN_PROCESO' || s.status === 'PARCIAL').length;
  const standardsNonCompliant = sstStandards.filter((s: any) => s.status === 'NO_CUMPLE' || s.status === 'PENDIENTE').length;
  const totalWeight = sstStandards.reduce((acc: number, s: any) => acc + (Number(s.weight) || 0), 0);
  const earnedWeight = sstStandards.reduce((acc: number, s: any) => {
    const w = Number(s.weight) || 0;
    if (s.status === 'CUMPLE' || s.status === 'NO_APLICA') return acc + w;
    if (s.status === 'EN_PROCESO' || s.status === 'PARCIAL') return acc + w * 0.5;
    return acc;
  }, 0);
  const standardsScorePercent = totalWeight > 0
    ? Math.round((earnedWeight / totalWeight) * 100)
    : standardsTotal > 0
      ? Math.round((standardsCompliant / standardsTotal) * 100)
      : 0;

  const periodReports = (accountabilityState?.reports || []).filter(
    (r: any) => String(r.period) === String(year) || !r.period
  );
  const accountabilityFinalizedCount = periodReports.filter((r: any) => r.status === 'FINALIZADA').length;
  const accountabilityAvgCompliance = periodReports.length > 0
    ? Math.round(
        periodReports.reduce((acc: number, r: any) => acc + (Number(r.compliancePercentage) || 0), 0) /
          periodReports.length
      )
    : 0;

  if (standardsTotal === 0) {
    missingDataAlerts.push({
      section: 'resumen_ejecutivo',
      sectionTitle: 'Resumen Ejecutivo',
      reason: 'No hay estándares mínimos evaluados en el sistema.'
    });
  }

  // 3. Indicadores existentes (tomados del módulo lateral Indicadores)
  const sidebarInds = getSidebarIndicatorsSummary(year, {
    workers,
    atelGlobalState,
    epidemiologyGlobalState,
    occupationalHealthState: { exams: [], profiles: [], surveillance: [] } as any,
    trainingState,
    annualWorkPlanDocument,
    annualPlanMetrics: input.annualPlanMetrics,
    preventionControlsGlobalState,
    acpmActions
  });

  if (sidebarInds.totalCount === 0) {
    missingDataAlerts.push({
      section: 'indicadores',
      sectionTitle: 'Indicadores y Gráficas',
      reason: 'No existen indicadores registrados en el módulo Indicadores del panel lateral.'
    });
  }

  // 4. Plan Anual
  const patActivities: any[] = (annualWorkPlanDocument?.activities || []).filter(
    (a: any) => !a.isDeactivated
  );
  let executedCount = 0;
  let scheduledCount = 0;
  let pendingOrOverdueCount = 0;
  const catMap: Record<string, { total: number; executed: number }> = {};

  patActivities.forEach((act: any) => {
    const cat = act.category || 'GENERAL';
    if (!catMap[cat]) catMap[cat] = { total: 0, executed: 0 };
    const schedule: any[] = act.schedule || act.months || [];
    if (schedule.length > 0) {
      const relevant = schedule.filter((m: any) =>
        m.plannedDate ? inDateRange(m.plannedDate, startDate, endDate) : true
      );
      relevant.forEach((m: any) => {
        catMap[cat].total += 1;
        if (m.status === 'EJECUTADA' || m.executed) {
          executedCount += 1;
          catMap[cat].executed += 1;
        } else if (m.status === 'PROGRAMADA') {
          scheduledCount += 1;
        } else {
          pendingOrOverdueCount += 1;
        }
      });
    } else {
      catMap[cat].total += 1;
      if (act.status === 'EJECUTADA' || act.status === 'COMPLETADA') {
        executedCount += 1;
        catMap[cat].executed += 1;
      } else if (act.status === 'PROGRAMADA') {
        scheduledCount += 1;
      } else {
        pendingOrOverdueCount += 1;
      }
    }
  });
  const patTotal = executedCount + scheduledCount + pendingOrOverdueCount;
  const patCompliancePercent = patTotal > 0 ? Math.round((executedCount / patTotal) * 100) : 0;

  if (patTotal === 0) {
    missingDataAlerts.push({
      section: 'plan_anual',
      sectionTitle: 'Cumplimiento del Plan Anual',
      reason: 'No se encontraron actividades en el Plan Anual de Trabajo (Estándar 2.1.4).'
    });
  }

  // 5. Riesgos e Inspecciones
  const hazards: any[] = hazardsGlobalState?.hazards || [];
  const criticalHazards = hazards.filter((h: any) => h.acceptability === 'NO_ACEPTABLE' || h.riskLevel === 'I').length;
  const highHazards = hazards.filter((h: any) => h.riskLevel === 'II').length;
  const mediumHazards = hazards.filter((h: any) => h.riskLevel === 'III').length;
  const lowHazards = hazards.filter((h: any) => h.riskLevel === 'IV').length;

  const inspections: any[] = (preventionControlsGlobalState?.safetyInspections || []).filter((ins: any) =>
    inDateRange(ins.date || ins.scheduledDate, startDate, endDate)
  );
  const closedInspections = inspections.filter((i: any) => i.status === 'CERRADA' || i.status === 'EJECUTADA').length;
  const unsafeConditionsCount = (hazardsGlobalState?.unsafeReports || []).filter((r: any) =>
    inDateRange(r.reportDate || r.createdAt, startDate, endDate)
  ).length;

  if (hazards.length === 0 && inspections.length === 0) {
    missingDataAlerts.push({
      section: 'riesgos_inspecciones',
      sectionTitle: 'Gestión de Riesgos e Inspecciones',
      reason: 'Sin peligros GTC 45 ni inspecciones de seguridad registradas en el periodo.'
    });
  }

  // 6. Accidentes, Incidentes y Salud Laboral
  const atelRecords: any[] = (atelGlobalState?.records || []).filter((r: any) =>
    inDateRange(r.eventDate, startDate, endDate)
  );
  const accidentsCount = atelRecords.filter((r: any) => r.eventType === 'ACCIDENTE_TRABAJO' || r.eventType === 'ACCIDENTE').length;
  const incidentsCount = atelRecords.filter((r: any) => r.eventType === 'INCIDENTE').length;
  const diseasesCount = atelRecords.filter((r: any) => r.eventType === 'ENFERMEDAD_LABORAL').length;
  const investigatedCount = atelRecords.filter((r: any) => r.investigationStatus === 'INVESTIGADO' || r.investigationStatus === 'CERRADO').length;

  const absRecords: any[] = (epidemiologyGlobalState?.absenteeismRecords || []).filter((r: any) =>
    inDateRange(r.startDate || r.date, startDate, endDate)
  );
  const absenteeismDays = absRecords.reduce((acc: number, r: any) => acc + (Number(r.daysLost) || Number(r.durationDays) || 0), 0);
  const pveProgramsCount = (epidemiologyGlobalState?.pvePrograms || []).length;

  if (atelRecords.length === 0 && absRecords.length === 0) {
    missingDataAlerts.push({
      section: 'accidentes_salud',
      sectionTitle: 'Accidentes, Incidentes y Salud Laboral',
      reason: 'No hay eventos ATEL ni registros de ausentismo médico en el periodo seleccionado.'
    });
  }

  // 7. Capacitaciones
  const trainingActs: any[] = (trainingState?.planActivities || []).filter((t: any) =>
    inDateRange(t.scheduledDate || t.actualDate, startDate, endDate)
  );
  const executedTrainings = trainingActs.filter((t: any) => t.status === 'EJECUTADA').length;
  const trainingCompliancePercent =
    trainingActs.length > 0 ? Math.round((executedTrainings / trainingActs.length) * 100) : 0;
  const avgAttendanceRate =
    executedTrainings > 0
      ? Math.round(
          trainingActs
            .filter((t: any) => t.status === 'EJECUTADA')
            .reduce((acc: number, t: any) => acc + (Number(t.attendanceRate) || 0), 0) / executedTrainings
        )
      : 0;
  const inductions: any[] = trainingState?.inductions || [];
  const inductionsCompleted = inductions.filter((i: any) => i.status === 'COMPLETADA').length;

  if (trainingActs.length === 0) {
    missingDataAlerts.push({
      section: 'capacitaciones',
      sectionTitle: 'Capacitaciones',
      reason: 'No hay actividades de capacitación registradas para el periodo.'
    });
  }

  // 8. Auditorías (InternalAuditsWorkspace + verificationGlobalState)
  const localAudits = loadAuditDossiers().filter(
    (a: any) =>
      (!organization?.id || !a.clientId || a.clientId === organization.id) &&
      inDateRange(a.scheduledDate, startDate, endDate)
  );
  const storeAudits: any[] = (verificationGlobalState?.auditPrograms || []).filter((a: any) =>
    Number(a.auditPeriodYear) === Number(year)
  );
  const totalAudits = localAudits.length > 0 ? localAudits.length : storeAudits.length;

  let closedAudits = 0;
  let avgAuditCompliance = 0;
  let totalConformities = 0;
  let totalNonConformities = 0;
  let totalOpportunities = 0;
  let latestAuditConsecutive: string | undefined;
  let latestAuditDate: string | undefined;

  if (localAudits.length > 0) {
    closedAudits = localAudits.filter((a: any) => a.status === 'CERRADA').length;
    const scores = localAudits.map((a: any) => {
      const items = a.checklistItems || [];
      const conf = items.filter((i: any) => i.result === 'CONFORME').length;
      const nc = items.filter((i: any) => i.result === 'NO_CONFORME').length;
      const om = items.filter((i: any) => i.result === 'OPORTUNIDAD_MEJORA').length;
      totalConformities += conf;
      totalNonConformities += nc;
      totalOpportunities += om;
      const evals = conf + nc + om;
      return evals > 0 ? Math.round((conf / evals) * 100) : 0;
    });
    avgAuditCompliance = Math.round(scores.reduce((a, b) => a + b, 0) / localAudits.length);
    latestAuditConsecutive = localAudits[0]?.consecutive;
    latestAuditDate = localAudits[0]?.scheduledDate;
  } else if (storeAudits.length > 0) {
    closedAudits = storeAudits.filter((a: any) => a.status === 'SOCIALIZADA_Y_CERRADA' || a.status === 'INFORME_EMITIDO').length;
    avgAuditCompliance = Math.round(
      storeAudits.reduce((acc: number, a: any) => acc + (Number(a.overallComplianceScorePercent) || 0), 0) /
        storeAudits.length
    );
    storeAudits.forEach((a: any) => {
      totalConformities += Number(a.conformingCount) || 0;
      totalNonConformities += (Number(a.minorNcCount) || 0) + (Number(a.majorNcCount) || 0);
      totalOpportunities += Number(a.improvementCount) || 0;
    });
    latestAuditConsecutive = storeAudits[0]?.consecutive;
    latestAuditDate = storeAudits[0]?.auditDates;
  } else {
    missingDataAlerts.push({
      section: 'auditorias',
      sectionTitle: 'Auditorías y Resultados',
      reason: 'No hay auditorías internas registradas para el periodo seleccionado.'
    });
  }

  // 9. Hallazgos y ACPM
  const periodFindings = findings.filter((f: any) => inDateRange(f.createdAt, startDate, endDate));
  const periodAcpm = acpmActions.filter((a: any) => inDateRange(a.openDate || a.createdAt, startDate, endDate));
  const acpmClosed = periodAcpm.filter((a: any) => a.status === 'CERRADA' || a.stage === 'CIERRE').length;
  const acpmOpen = periodAcpm.filter((a: any) => a.status === 'ABIERTA' || a.status === 'PENDIENTE').length;
  const acpmInProgress = periodAcpm.length - acpmClosed - acpmOpen;
  const acpmEffective = periodAcpm.filter((a: any) => a.efficacyResult === 'EFICAZ').length;
  const acpmIneffective = periodAcpm.filter((a: any) => a.efficacyResult === 'NO_EFICAZ').length;
  const verifiedTotal = acpmEffective + acpmIneffective;
  const efficacyPercent = verifiedTotal > 0 ? Math.round((acpmEffective / verifiedTotal) * 100) : 0;

  if (periodFindings.length === 0 && periodAcpm.length === 0) {
    missingDataAlerts.push({
      section: 'hallazgos_acpm',
      sectionTitle: 'Hallazgos y ACPM',
      reason: 'No hay hallazgos ni acciones ACPM registradas en el periodo.'
    });
  }

  // 10. Objetivos y Requisitos Legales
  const objectives: any[] = policyObjectivesState?.objectives || [];
  const objectivesOnTrack = objectives.filter((o: any) => (Number(o.progressPercentage) || 0) >= 80 || o.status === 'CUMPLIDO').length;
  const objectivesAvgProgress =
    objectives.length > 0
      ? Math.round(objectives.reduce((acc: number, o: any) => acc + (Number(o.progressPercentage) || 0), 0) / objectives.length)
      : 0;

  const legalReqs: any[] = legalMatrixState?.requirements || [];
  const legalCompliant = legalReqs.filter((r: any) => r.complianceStatus === 'CUMPLE').length;
  const legalPartial = legalReqs.filter((r: any) => r.complianceStatus === 'PARCIAL' || r.complianceStatus === 'EN_PROCESO').length;
  const legalNonCompliant = legalReqs.filter((r: any) => r.complianceStatus === 'NO_CUMPLE').length;
  const legalCompliancePercent =
    legalReqs.length > 0 ? Math.round(((legalCompliant + legalPartial * 0.5) / legalReqs.length) * 100) : 0;

  if (objectives.length === 0 && legalReqs.length === 0) {
    missingDataAlerts.push({
      section: 'objetivos_legal',
      sectionTitle: 'Objetivos y Requisitos Legales',
      reason: 'Sin objetivos SST ni requisitos legales evaluados.'
    });
  }

  // 11. Recursos y Mejora
  const budgetPlannedCop = sstBudgetItems.reduce((acc: number, b: any) => acc + (Number(b.plannedAmount) || 0), 0);
  const budgetExecutedCop = sstBudgetItems.reduce((acc: number, b: any) => acc + (Number(b.executedAmount) || 0), 0);
  const budgetExecutionPercent = budgetPlannedCop > 0 ? Math.round((budgetExecutedCop / budgetPlannedCop) * 100) : 0;
  const impActions: any[] = improvementGlobalState?.actions || [];
  const impClosed = impActions.filter((a: any) => a.status === 'CERRADA' || a.status === 'IMPLEMENTADA').length;
  const arlRecs: any[] = improvementGlobalState?.arlRecommendations || [];

  if (sstBudgetItems.length === 0) {
    missingDataAlerts.push({
      section: 'recursos_mejora',
      sectionTitle: 'Recursos, Necesidades y Mejora',
      reason: 'No hay rubros presupuestales registrados en el Presupuesto SST.'
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    periodLabel,
    year,
    startDate,
    endDate,
    companyName: organization?.name || 'Empresa Cliente',
    companyNit: organization?.nit || 'Sin NIT',
    economicActivity: organization?.economicActivity || 'No registrada',
    riskLevel: String(organization?.riskLevel || 'N/A'),
    sstResponsibleName: sstResponsible?.fullName || sstResponsible?.name || 'Por asignar',
    sstResponsibleLicense: sstResponsible?.licenseNumber || 'Sin licencia registrada',
    activeWorkersCount: activeWorkers.length,
    executiveSummary: {
      standardsTotal,
      standardsCompliant,
      standardsPartial,
      standardsNonCompliant,
      standardsScorePercent,
      accountabilityReportsCount: periodReports.length,
      accountabilityFinalizedCount,
      accountabilityAvgCompliance
    },
    indicators: {
      structureCount: sidebarInds.structureCount,
      processCount: sidebarInds.processCount,
      outcomeCount: sidebarInds.outcomeCount,
      structureAvg: sidebarInds.structureAvg,
      processAvg: sidebarInds.processAvg,
      outcomeAvg: sidebarInds.outcomeAvg,
      compliantCount: sidebarInds.compliantCount,
      alertCount: sidebarInds.alertCount,
      criticalCount: sidebarInds.criticalCount,
      items: sidebarInds.items.slice(0, 8)
    },
    annualPlan: {
      totalActivities: patTotal,
      executedCount,
      scheduledCount,
      pendingOrOverdueCount,
      compliancePercent: patCompliancePercent,
      byCategory: Object.entries(catMap)
        .slice(0, 6)
        .map(([category, vals]) => ({ category, ...vals }))
    },
    risksAndInspections: {
      totalHazards: hazards.length,
      criticalHazards,
      highHazards,
      mediumHazards,
      lowHazards,
      totalInspections: inspections.length,
      closedInspections,
      openInspections: inspections.length - closedInspections,
      unsafeConditionsCount
    },
    atelAndHealth: {
      totalAtelEvents: atelRecords.length,
      accidentsCount,
      incidentsCount,
      diseasesCount,
      investigatedCount,
      absenteeismCases: absRecords.length,
      absenteeismDays,
      pveProgramsCount
    },
    trainings: {
      totalScheduled: trainingActs.length,
      executedCount: executedTrainings,
      pendingCount: trainingActs.length - executedTrainings,
      compliancePercent: trainingCompliancePercent,
      averageAttendanceRate: avgAttendanceRate,
      inductionsTotal: inductions.length,
      inductionsCompleted
    },
    audits: {
      totalAudits,
      closedAudits,
      averageCompliancePercent: avgAuditCompliance,
      totalConformities,
      totalNonConformities,
      totalOpportunities,
      latestAuditConsecutive,
      latestAuditDate
    },
    findingsAndAcpm: {
      totalFindings: periodFindings.length,
      openFindings: periodFindings.filter((f: any) => f.status === 'ABIERTO').length,
      totalAcpm: periodAcpm.length,
      acpmOpen,
      acpmInProgress,
      acpmClosed,
      acpmEffective,
      acpmIneffective,
      efficacyPercent
    },
    objectivesAndLegal: {
      totalObjectives: objectives.length,
      objectivesOnTrack,
      objectivesAvgProgress,
      legalTotal: legalReqs.length,
      legalCompliant,
      legalPartial,
      legalNonCompliant,
      legalCompliancePercent
    },
    resourcesAndImprovement: {
      budgetPlannedCop,
      budgetExecutedCop,
      budgetExecutionPercent,
      budgetStatus: sstBudgetState?.status || 'BORRADOR',
      improvementActionsTotal: impActions.length,
      improvementActionsClosed: impClosed,
      arlRecommendationsCount: arlRecs.length
    },
    missingDataAlerts
  };
}
