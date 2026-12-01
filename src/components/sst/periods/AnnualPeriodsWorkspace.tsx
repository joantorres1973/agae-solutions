// src/components/sst/periods/AnnualPeriodsWorkspace.tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '@/lib/store';
import {
  AnnualPeriodRecord,
  CompanyAnnualPeriodsState
} from '@/types/annual-periods';
import {
  createDefaultPeriodRecord,
  loadCompanyAnnualPeriods,
  saveCompanyAnnualPeriods
} from '@/lib/annual-periods-storage';
import {
  YearSnapshotInput,
  captureYearSnapshot,
  executeControlledYearTransition
} from '@/lib/annual-periods-engine';
import { ManagementReviewWorkspace } from '@/components/sst/verification/ManagementReviewWorkspace';
import {
  ArrowRightLeft,
  BarChart3,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  History,
  Layers,
  Lock,
  Plus,
  Presentation,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';

type PeriodsTab = 'PERIODS_TRANSITION' | 'COMPARE_YEARS' | 'CONTINUITY_SNAPSHOTS' | 'TRACEABILITY_REVIEW';

export const AnnualPeriodsWorkspace: React.FC = () => {
  const {
    organization,
    sstResponsible,
    workers,
    sstStandards,
    accountabilityState,
    setCurrentAccountabilityPeriod,
    verificationGlobalState,
    annualWorkPlanDocument,
    annualPlanMetrics,
    hazardsGlobalState,
    preventionControlsGlobalState,
    atelGlobalState,
    epidemiologyGlobalState,
    trainingState,
    acpmActions,
    findings,
    policyObjectivesState,
    legalMatrixState,
    sstBudgetItems,
    sstBudgetState,
    improvementGlobalState,
    showNotification
  } = useApp();

  const orgId = organization?.id || 'default';
  const respName = sstResponsible?.fullName || 'Responsable SG-SST';

  const [state, setState] = useState<CompanyAnnualPeriodsState>(() =>
    loadCompanyAnnualPeriods(orgId, respName)
  );
  const [activeTab, setActiveTab] = useState<PeriodsTab>('PERIODS_TRANSITION');

  // Formulario de transición controlada
  const [sourceYear, setSourceYear] = useState<number>(new Date().getFullYear());
  const [targetYear, setTargetYear] = useState<number>(new Date().getFullYear() + 1);
  const [closureNotes, setClosureNotes] = useState('');
  const [objectivesNotes, setObjectivesNotes] = useState('');
  const [matricesNotes, setMatricesNotes] = useState('');
  const [carryOverOpen, setCarryOverOpen] = useState(true);
  const [syncAccountability, setSyncAccountability] = useState(true);

  // Crear año histórico o futuro rápido
  const [manualYear, setManualYear] = useState<number>(new Date().getFullYear() - 1);

  useEffect(() => {
    const loaded = loadCompanyAnnualPeriods(orgId, respName);
    setState(loaded);
    setSourceYear(loaded.activeYear);
    setTargetYear(loaded.activeYear + 1);
  }, [orgId, respName]);

  const snapshotInput: YearSnapshotInput = useMemo(
    () => ({
      organization,
      sstResponsible,
      workers,
      sstStandards,
      accountabilityState,
      verificationGlobalState,
      annualWorkPlanDocument,
      annualPlanMetrics,
      hazardsGlobalState,
      preventionControlsGlobalState,
      atelGlobalState,
      epidemiologyGlobalState,
      trainingState,
      acpmActions,
      findings,
      policyObjectivesState,
      legalMatrixState,
      sstBudgetItems,
      sstBudgetState,
      improvementGlobalState
    }),
    [
      organization,
      sstResponsible,
      workers,
      sstStandards,
      accountabilityState,
      verificationGlobalState,
      annualWorkPlanDocument,
      annualPlanMetrics,
      hazardsGlobalState,
      preventionControlsGlobalState,
      atelGlobalState,
      epidemiologyGlobalState,
      trainingState,
      acpmActions,
      findings,
      policyObjectivesState,
      legalMatrixState,
      sstBudgetItems,
      sstBudgetState,
      improvementGlobalState
    ]
  );

  const persistState = (next: CompanyAnnualPeriodsState) => {
    setState(next);
    saveCompanyAnnualPeriods(orgId, next);
  };

  const handleSetActiveYear = (year: number) => {
    const log = {
      id: `log-switch-${Date.now()}`,
      timestamp: new Date().toISOString(),
      periodYear: year,
      action: 'CAMBIO_PERIODO_ACTIVO' as const,
      description: `Consulta / activación del periodo anual ${year}. Los registros históricos permanecen intactos.`,
      responsibleName: respName
    };
    const next: CompanyAnnualPeriodsState = {
      ...state,
      activeYear: year,
      traceabilityLog: [log, ...state.traceabilityLog]
    };
    persistState(next);
    if (accountabilityState?.availablePeriods?.includes(String(year))) {
      setCurrentAccountabilityPeriod(String(year));
    }
    showNotification(`Periodo activo cambiado a ${year} (sin reiniciar módulos).`, 'success');
  };

  const handleAddManualYear = () => {
    if (!manualYear || manualYear < 2015 || manualYear > 2050) {
      showNotification('Ingrese un año válido entre 2015 y 2050.', 'warning');
      return;
    }
    if (state.periods.some(p => p.year === manualYear)) {
      showNotification(`El periodo ${manualYear} ya existe para esta empresa.`, 'info');
      return;
    }
    const rec = createDefaultPeriodRecord(
      orgId,
      manualYear,
      respName,
      manualYear < state.activeYear ? 'CERRADO' : 'PLANIFICADO'
    );
    const snap = captureYearSnapshot(manualYear, snapshotInput);
    rec.snapshot = snap;
    const log = {
      id: `log-add-${Date.now()}`,
      timestamp: new Date().toISOString(),
      periodYear: manualYear,
      action: 'APERTURA_PERIODO' as const,
      description: `Registro de periodo anual ${manualYear} para consulta histórica o planificación.`,
      responsibleName: respName
    };
    const next: CompanyAnnualPeriodsState = {
      ...state,
      periods: [rec, ...state.periods].sort((a, b) => b.year - a.year),
      traceabilityLog: [log, ...state.traceabilityLog]
    };
    persistState(next);
    showNotification(`Periodo anual ${manualYear} creado correctamente.`, 'success');
  };

  const handleCaptureSnapshotNow = (year: number) => {
    const snap = captureYearSnapshot(year, snapshotInput);
    const now = new Date().toISOString();
    const next: CompanyAnnualPeriodsState = {
      ...state,
      periods: state.periods.map(p =>
        p.year === year
          ? {
              ...p,
              snapshot: snap,
              approvedReportSnapshots: [
                {
                  id: `snap-manual-${year}-${Date.now()}`,
                  title: `Copia de Respaldo de Resultados ${year}`,
                  reportType: 'RENDICION_CUENTAS',
                  generatedAt: now,
                  generatedBy: respName,
                  snapshot: snap
                },
                ...(p.approvedReportSnapshots || [])
              ]
            }
          : p
      ),
      traceabilityLog: [
        {
          id: `log-snap-${Date.now()}`,
          timestamp: now,
          periodYear: year,
          action: 'SNAPSHOT_INFORME',
          description: `Copia de datos y resultados guardada para el periodo ${year}.`,
          responsibleName: respName
        },
        ...state.traceabilityLog
      ]
    };
    persistState(next);
    showNotification(`Snapshot de resultados guardado para ${year}.`, 'success');
  };

  const handleExecuteTransition = () => {
    if (sourceYear === targetYear) {
      showNotification('El año de cierre y el año nuevo deben ser diferentes.', 'warning');
      return;
    }
    const { nextState, carriedCount } = executeControlledYearTransition({
      state,
      sourceYear,
      targetYear,
      responsibleName: respName,
      closureNotes,
      carryOverOpenItems: carryOverOpen,
      objectivesNotes,
      matricesNotes,
      snapshotInput
    });
    persistState(nextState);
    if (syncAccountability && accountabilityState?.availablePeriods?.includes(String(targetYear))) {
      setCurrentAccountabilityPeriod(String(targetYear));
    }
    setClosureNotes('');
    setObjectivesNotes('');
    setMatricesNotes('');
    setSourceYear(targetYear);
    setTargetYear(targetYear + 1);
    showNotification(
      `Transición controlada completada: ${sourceYear} cerrado con snapshot histórico y ${targetYear} abierto (${carriedCount} pendientes trasladados).`,
      'success'
    );
  };

  // Snapshots calculados para comparativo multi-año
  const periodComparisons = useMemo(() => {
    return state.periods.map(p => {
      const data = p.status === 'CERRADO' && p.snapshot
        ? p.snapshot
        : captureYearSnapshot(p.year, snapshotInput);
      return { period: p, data };
    });
  }, [state.periods, snapshotInput]);

  const allCarriedItems = useMemo(
    () => state.periods.flatMap(p => p.carriedOverItems || []),
    [state.periods]
  );

  const allSnapshots = useMemo(
    () =>
      state.periods.flatMap(p =>
        (p.approvedReportSnapshots || []).map(s => ({ ...s, periodYear: p.year }))
      ),
    [state.periods]
  );

  return (
    <div className="space-y-6">
      {/* CABECERA */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-xl bg-slate-900 text-white shadow-sm shrink-0">
              <History className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                  Gestión Multianual SG-SST
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Vigencia Activa: {state.activeYear}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-100 text-slate-700 border border-slate-200">
                  {organization?.name} • NIT {organization?.nit}
                </span>
              </div>
              <h2 className="text-lg font-black text-slate-900 mt-1">
                Gestión de Periodos Anuales e Historial SG-SST
              </h2>
              <p className="text-xs text-slate-600">
                Transición controlada año a año: cierre de vigencia con respaldo histórico inmutable, continuidad de acciones abiertas y comparativo multianual sin duplicar trabajadores ni reiniciar el SG-SST.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs">
              <Calendar className="w-4 h-4 text-teal-700" />
              <span className="font-bold text-slate-700">Consultar Año:</span>
              <select
                value={state.activeYear}
                onChange={e => handleSetActiveYear(Number(e.target.value))}
                className="bg-transparent font-black text-slate-900 focus:outline-none cursor-pointer"
              >
                {state.periods.map(p => (
                  <option key={p.id} value={p.year}>
                    {p.year} ({p.status})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* NAVEGACIÓN 4 PESTAÑAS */}
        <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-200">
          {[
            { id: 'PERIODS_TRANSITION', label: `1. Periodos y Transición Anual (${state.periods.length})`, icon: ArrowRightLeft },
            { id: 'COMPARE_YEARS', label: '2. Comparativo Multi-Año', icon: BarChart3 },
            { id: 'CONTINUITY_SNAPSHOTS', label: `3. Continuidad y Snapshots (${allCarriedItems.length})`, icon: Layers },
            { id: 'TRACEABILITY_REVIEW', label: '4. Trazabilidad y Revisión por Año', icon: Presentation }
          ].map(t => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as PeriodsTab)}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: PERIODOS Y TRANSICIÓN CONTROLADA */}
      {activeTab === 'PERIODS_TRANSITION' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LISTA DE PERIODOS */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-black text-slate-900">
                Periodos Anuales de {organization?.name}
              </h3>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  value={manualYear}
                  onChange={e => setManualYear(Number(e.target.value))}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold"
                />
                <button
                  type="button"
                  onClick={handleAddManualYear}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Agregar Año
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {state.periods.map(p => (
                <div
                  key={p.id}
                  className={`p-4 rounded-xl border transition-all ${
                    p.year === state.activeYear
                      ? 'border-teal-600 bg-teal-50/40'
                      : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-black text-slate-900">{p.year}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            p.status === 'ACTIVO'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : p.status === 'CERRADO'
                                ? 'bg-slate-200 text-slate-800 border-slate-300'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {p.status}
                        </span>
                        {p.year === state.activeYear && (
                          <span className="text-[10px] font-bold text-teal-700">• En consulta</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {p.startDate} al {p.endDate} • Pendientes trasladados: {p.carriedOverItems.length} • Snapshots: {p.approvedReportSnapshots.length}
                      </div>
                      {p.closedAt && (
                        <div className="text-[11px] text-slate-600 mt-1">
                          <Lock className="w-3 h-3 inline mr-1" />
                          Cerrado el {p.closedAt.slice(0, 10)} por {p.closedBy}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSetActiveYear(p.year)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-800"
                      >
                        Consultar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCaptureSnapshotNow(p.year)}
                        className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold flex items-center gap-1"
                        title="Guardar copia de los resultados actuales del periodo"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Snapshot
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* TRANSICIÓN CONTROLADA DE AÑO */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-teal-700" />
                Transición Controlada de Año (Cierre y Apertura)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Cierra la vigencia saliente guardando su snapshot histórico, traslada acciones abiertas y habilita el nuevo año sin borrar ni bloquear ningún módulo.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Año a Cerrar</label>
                <input
                  type="number"
                  value={sourceYear}
                  onChange={e => setSourceYear(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Nuevo Año a Abrir</label>
                <input
                  type="number"
                  value={targetYear}
                  onChange={e => setTargetYear(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Observaciones de Cierre del Periodo {sourceYear}
              </label>
              <textarea
                rows={2}
                value={closureNotes}
                onChange={e => setClosureNotes(e.target.value)}
                placeholder="Resumen ejecutivo del cierre anual, logros y aspectos pendientes..."
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Actualización de Objetivos y Metas ({targetYear})
                </label>
                <input
                  type="text"
                  value={objectivesNotes}
                  onChange={e => setObjectivesNotes(e.target.value)}
                  placeholder="Ej: Ajuste de meta accidentalidad y PAT..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Actualización de Matrices / Documentos
                </label>
                <input
                  type="text"
                  value={matricesNotes}
                  onChange={e => setMatricesNotes(e.target.value)}
                  placeholder="Ej: Revisión GTC 45 y Matriz Legal..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={carryOverOpen}
                  onChange={e => setCarryOverOpen(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span>Mantener continuidad de ACPM, hallazgos, mejoras y compromisos abiertos</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncAccountability}
                  onChange={e => setSyncAccountability(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span>Sincronizar vigencia en Rendición de Cuentas si el año está habilitado</span>
              </label>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>
                <strong>Garantía de integridad:</strong> Ningún módulo será bloqueado ni reiniciado; trabajadores, empresa y sedes permanecen únicos sin duplicarse.
              </span>
            </div>

            <button
              type="button"
              onClick={handleExecuteTransition}
              className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
            >
              <ArrowRightLeft className="w-4 h-4" />
              Cerrar {sourceYear} y Abrir {targetYear} (Transición Controlada)
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: COMPARATIVO MULTI-AÑO */}
      {activeTab === 'COMPARE_YEARS' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div>
            <h3 className="text-sm font-black text-slate-900">
              Comparativo Histórico y Evolución del SG-SST por Periodo Anual
            </h3>
            <p className="text-xs text-slate-500">
              Los años cerrados muestran su snapshot congelado; los años activos muestran los datos reales en tiempo real.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white text-left">
                  <th className="p-3 border border-slate-700">Indicador / Módulo</th>
                  {periodComparisons.map(({ period }) => (
                    <th key={period.id} className="p-3 border border-slate-700 text-center">
                      {period.year}
                      <span className="block text-[10px] font-normal text-slate-300">{period.status}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { label: 'Estándares Mínimos Res. 0312 (%)', getVal: (d: any) => `${d.executiveSummary.standardsScorePercent}%` },
                  { label: 'Cumplimiento Plan Anual (%)', getVal: (d: any) => `${d.annualPlan.compliancePercent}% (${d.annualPlan.executedCount}/${d.annualPlan.totalActivities})` },
                  { label: 'Indicadores Estructura / Proceso / Resultado', getVal: (d: any) => `${d.indicators.structureAvg}% / ${d.indicators.processAvg}% / ${d.indicators.outcomeAvg}%` },
                  { label: 'Peligros Críticos (Nivel I)', getVal: (d: any) => `${d.risksAndInspections.criticalHazards} de ${d.risksAndInspections.totalHazards}` },
                  { label: 'Inspecciones Cerradas', getVal: (d: any) => `${d.risksAndInspections.closedInspections} / ${d.risksAndInspections.totalInspections}` },
                  { label: 'Accidentes / Incidentes (ATEL)', getVal: (d: any) => `${d.atelAndHealth.accidentsCount} AT / ${d.atelAndHealth.incidentsCount} Inc.` },
                  { label: 'Días de Ausentismo Médico', getVal: (d: any) => `${d.atelAndHealth.absenteeismDays} días` },
                  { label: 'Cumplimiento Capacitaciones (%)', getVal: (d: any) => `${d.trainings.compliancePercent}%` },
                  { label: 'Auditorías Internas (Cumplimiento Prom.)', getVal: (d: any) => `${d.audits.averageCompliancePercent}% (${d.audits.totalAudits} aud.)` },
                  { label: 'ACPM Cerradas / Eficacia', getVal: (d: any) => `${d.findingsAndAcpm.acpmClosed}/${d.findingsAndAcpm.totalAcpm} (${d.findingsAndAcpm.efficacyPercent}%)` },
                  { label: 'Objetivos SST / Matriz Legal', getVal: (d: any) => `${d.objectivesAndLegal.objectivesAvgProgress}% / ${d.objectivesAndLegal.legalCompliancePercent}%` },
                  { label: 'Presupuesto Ejecutado', getVal: (d: any) => `${d.resourcesAndImprovement.budgetExecutionPercent}% ($${d.resourcesAndImprovement.budgetExecutedCop.toLocaleString('es-CO')})` }
                ].map(row => (
                  <tr key={row.label} className="hover:bg-slate-50">
                    <td className="p-2.5 border border-slate-200 font-bold text-slate-800">{row.label}</td>
                    {periodComparisons.map(({ period, data }) => (
                      <td key={period.id} className="p-2.5 border border-slate-200 text-center font-semibold text-slate-900">
                        {row.getVal(data)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CONTINUIDAD DE PENDIENTES Y SNAPSHOTS */}
      {activeTab === 'CONTINUITY_SNAPSHOTS' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-teal-700" />
              Continuidad de Acciones y Compromisos Abiertos ({allCarriedItems.length})
            </h3>
            {allCarriedItems.length === 0 ? (
              <p className="text-xs text-slate-500 p-4 rounded-xl bg-slate-50 border border-slate-200">
                No hay elementos trasladados aún. Al ejecutar una transición anual se trasladan aquí las ACPM, hallazgos, mejoras y compromisos abiertos.
              </p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {allCarriedItems.map(item => (
                  <div key={item.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-teal-800">
                        {item.sourceType} • {item.code}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        {item.originalPeriod} → {item.targetPeriod}
                      </span>
                    </div>
                    <div className="font-bold text-slate-900 mt-1">{item.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Responsable: {item.responsible} {item.dueDate ? `• Vence: ${item.dueDate}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Camera className="w-4 h-4 text-teal-700" />
              Snapshots de Datos e Informes Aprobados ({allSnapshots.length})
            </h3>
            {allSnapshots.length === 0 ? (
              <p className="text-xs text-slate-500 p-4 rounded-xl bg-slate-50 border border-slate-200">
                Use el botón &quot;Snapshot&quot; en cualquier periodo o ejecute un cierre anual para conservar copias exactas de los resultados.
              </p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {allSnapshots.map(snap => (
                  <div key={snap.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{snap.title}</span>
                      <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px]">
                        {snap.periodYear}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Generado: {snap.generatedAt.slice(0, 16).replace('T', ' ')} por {snap.generatedBy}
                    </div>
                    <div className="text-[11px] text-slate-700 pt-1">
                      Estándares: <strong>{snap.snapshot.executiveSummary.standardsScorePercent}%</strong> • PAT: <strong>{snap.snapshot.annualPlan.compliancePercent}%</strong> • Cap.: <strong>{snap.snapshot.trainings.compliancePercent}%</strong> • ACPM Eficacia: <strong>{snap.snapshot.findingsAndAcpm.efficacyPercent}%</strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: TRAZABILIDAD Y RENDICIÓN / REVISIÓN POR AÑO */}
      {activeTab === 'TRACEABILITY_REVIEW' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-teal-700" />
              Bitácora de Trazabilidad Multianual ({state.traceabilityLog.length})
            </h3>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {state.traceabilityLog.map(log => (
                <div key={log.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold">
                        {log.periodYear}
                      </span>
                      <span className="font-bold text-teal-800">{log.action}</span>
                    </div>
                    <div className="text-slate-800 mt-1">{log.description}</div>
                    {log.details && <div className="text-[11px] text-slate-500 italic mt-0.5">{log.details}</div>}
                  </div>
                  <div className="text-right text-[11px] text-slate-500 shrink-0">
                    <div className="font-bold text-slate-700">{log.responsibleName}</div>
                    <div>{log.timestamp.slice(0, 16).replace('T', ' ')}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <ManagementReviewWorkspace />
        </div>
      )}
    </div>
  );
};
