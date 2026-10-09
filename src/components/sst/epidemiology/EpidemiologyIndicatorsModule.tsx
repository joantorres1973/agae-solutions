// src/components/sst/epidemiology/EpidemiologyIndicatorsModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import {
  MinIndicatorType,
  AbsenteeismContingency,
  AbsenteeismMedicalRecord
} from '@/types/epidemiology-indicators';
import {
  TrendingUp,
  Activity,
  Calendar,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Clock,
  PlusCircle,
  Search,
  Filter,
  DollarSign,
  Send,
  Building2,
  FolderArchive,
  ChevronRight,
  ShieldCheck,
  Award,
  AlertCircle,
  Eye,
  RefreshCw,
  Zap,
  Check,
  X,
  Stethoscope,
  BarChart3,
  Layers,
  ArrowRight,
  Users
} from 'lucide-react';

export const EpidemiologyIndicatorsModule: React.FC = () => {
  const {
    epidemiologyGlobalState,
    addAbsenteeismRecord,
    updateAbsenteeismRecord,
    updateMonthlyIndicatorAnalysis,
    generateAcpmFromIndicatorAlert,
    updateEpidemiologyProcedureSection,
    resetEpidemiologyProcedureSectionToDefault,
    approveEpidemiologyProcedure,
    registerEpidemiologyInRepository,
    showNotification
  } = useApp();

  type TabKey =
    | 'DASHBOARD'
    | 'TECHNICAL_SHEETS'
    | 'ABSENTEEISM_LOG'
    | 'MONTHLY_CONSOLIDATED'
    | 'ALERTS_ACPM'
    | 'PROCEDURE';

  const [activeTab, setActiveTab] = useState<TabKey>('DASHBOARD');

  // Search & Filter for Absenteeism
  const [absenteeismSearch, setAbsenteeismSearch] = useState('');
  const [contingencyFilter, setContingencyFilter] = useState<'TODOS' | AbsenteeismContingency>('TODOS');

  // Modal: New Absenteeism Record
  const [isNewAbsModalOpen, setIsNewAbsModalOpen] = useState(false);
  const [newAbsWorkerName, setNewAbsWorkerName] = useState('');
  const [newAbsDocNumber, setNewAbsDocNumber] = useState('');
  const [newAbsPosition, setNewAbsPosition] = useState('Operario de Ensamble y Mecanizado');
  const [newAbsArea, setNewAbsArea] = useState('Planta Principal - Ensamble');
  const [newAbsContingency, setNewAbsContingency] = useState<AbsenteeismContingency>('ENFERMEDAD_COMUN');
  const [newAbsCie10Code, setNewAbsCie10Code] = useState('M545');
  const [newAbsCie10Diag, setNewAbsCie10Diag] = useState('Lumbago no especificado');
  const [newAbsStartDate, setNewAbsStartDate] = useState('2026-03-10');
  const [newAbsEndDate, setNewAbsEndDate] = useState('2026-03-12');
  const [newAbsDays, setNewAbsDays] = useState<number>(3);
  const [newAbsIssuingEntity, setNewAbsIssuingEntity] = useState('EPS Sanitas');
  const [newAbsEntityRef, setNewAbsEntityRef] = useState('INC-SAN-2026-8891');
  const [newAbsCost, setNewAbsCost] = useState<number>(285000);
  const [newAbsPayrollStatus, setNewAbsPayrollStatus] = useState<'PAGADA_EMPRESA' | 'RECONOCIDA_EPS' | 'RECONOCIDA_ARL'>('PAGADA_EMPRESA');
  const [newAbsNotes, setNewAbsNotes] = useState('');

  // Modal: Analysis Editor
  const [selectedSheetForHistory, setSelectedSheetForHistory] = useState<MinIndicatorType | null>(null);
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [analysisIndicatorType, setAnalysisIndicatorType] = useState<MinIndicatorType>('FRECUENCIA_ACCIDENTALIDAD');
  const [analysisMonth, setAnalysisMonth] = useState('2026-02');
  const [analysisText, setAnalysisText] = useState('');
  const [analysisAction, setAnalysisAction] = useState('');

  // Modal: Generate ACPM from alert
  const [isAcpmModalOpen, setIsAcpmModalOpen] = useState(false);
  const [acpmIndicatorType, setAcpmIndicatorType] = useState<MinIndicatorType>('INCIDENCIA_ENFERMEDAD_LABORAL');
  const [acpmMonth, setAcpmMonth] = useState('2025-12');
  const [acpmDescription, setAcpmDescription] = useState('Intervención ergonómica integral en puestos de trabajo de ensamble manual y rotación de tareas.');
  const [acpmResponsible, setAcpmResponsible] = useState('Ing. Marcela Rincón Ortiz (Líder SST)');
  const [acpmDueDate, setAcpmDueDate] = useState('2026-04-30');

  // Filtered Absenteeism Records
  const filteredAbsenteeism = useMemo(() => {
    return epidemiologyGlobalState.absenteeismRecords.filter(r => {
      const matchSearch =
        r.workerName.toLowerCase().includes(absenteeismSearch.toLowerCase()) ||
        r.documentNumber.includes(absenteeismSearch) ||
        r.cie10Code.toLowerCase().includes(absenteeismSearch.toLowerCase()) ||
        r.cie10Diagnosis.toLowerCase().includes(absenteeismSearch.toLowerCase()) ||
        r.code.toLowerCase().includes(absenteeismSearch.toLowerCase());

      const matchCont = contingencyFilter === 'TODOS' || r.contingencyType === contingencyFilter;
      return matchSearch && matchCont;
    });
  }, [epidemiologyGlobalState.absenteeismRecords, absenteeismSearch, contingencyFilter]);

  // Executive Dashboard KPIs
  const dashboardKpis = useMemo(() => {
    const totalRecords = epidemiologyGlobalState.absenteeismRecords.length;
    const totalDaysLost = epidemiologyGlobalState.absenteeismRecords.reduce((acc, c) => acc + c.daysOfAbsence, 0);
    const totalCostCop = epidemiologyGlobalState.absenteeismRecords.reduce((acc, c) => acc + c.directCostEstimateCop, 0);

    // Latest month calculations
    const latestConsol = epidemiologyGlobalState.monthlyConsolidated[epidemiologyGlobalState.monthlyConsolidated.length - 1];
    const latestRate = latestConsol ? latestConsol.absenteeismRatePct : 1.97;
    const latestIfa = latestConsol ? latestConsol.ifaFrequencyIndex : 18.75;
    const latestIsa = latestConsol ? latestConsol.isaSeverityIndex : 59.07;

    // Minimum indicator status
    const freqList = epidemiologyGlobalState.indicatorValues.FRECUENCIA_ACCIDENTALIDAD;
    const latestFreq = freqList[freqList.length - 1]?.calculatedValue || 0;

    const sevList = epidemiologyGlobalState.indicatorValues.SEVERIDAD_ACCIDENTALIDAD;
    const latestSev = sevList[sevList.length - 1]?.calculatedValue || 0;

    return {
      totalRecords,
      totalDaysLost,
      totalCostCop,
      latestRate,
      latestIfa,
      latestIsa,
      latestFreq,
      latestSev
    };
  }, [epidemiologyGlobalState]);

  // Handle Create Absenteeism
  const handleCreateAbsenteeism = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAbsWorkerName.trim() || !newAbsDocNumber.trim() || !newAbsCie10Code.trim()) {
      showNotification('Complete los campos obligatorios del registro de ausentismo', 'warning');
      return;
    }

    addAbsenteeismRecord({
      workerId: `W-${Date.now().toString().slice(-4)}`,
      workerName: newAbsWorkerName,
      documentNumber: newAbsDocNumber,
      position: newAbsPosition,
      area: newAbsArea,
      contingencyType: newAbsContingency,
      cie10Code: newAbsCie10Code.toUpperCase(),
      cie10Diagnosis: newAbsCie10Diag,
      startDate: newAbsStartDate,
      endDate: newAbsEndDate,
      daysOfAbsence: newAbsDays,
      issuingEntity: newAbsIssuingEntity,
      entityFilingRef: newAbsEntityRef,
      directCostEstimateCop: newAbsCost,
      payrollChargeStatus: newAbsPayrollStatus,
      isWorkplaceReintegrationDone: true,
      notes: newAbsNotes
    });

    setIsNewAbsModalOpen(false);
    setNewAbsWorkerName('');
    setNewAbsDocNumber('');
    setNewAbsNotes('');
  };

  // Handle Save Analysis
  const handleSaveAnalysis = () => {
    updateMonthlyIndicatorAnalysis(analysisIndicatorType, analysisMonth, analysisText, analysisAction);
    setIsAnalysisModalOpen(false);
  };

  // Handle Create ACPM
  const handleCreateAcpm = () => {
    generateAcpmFromIndicatorAlert(acpmIndicatorType, acpmMonth, acpmDescription, acpmResponsible, acpmDueDate);
    setIsAcpmModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 p-6 md:p-8 border border-teal-800/40 shadow-2xl text-white">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-teal-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-500/30 text-teal-300 text-xs font-semibold uppercase tracking-wider">
              <TrendingUp className="w-3.5 h-3.5" />
              Estándares 3.3.1 y 3.3.2 • Resolución 0312 de 2019 Art. 30
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
              Mecanismos de Vigilancia Epidemiológica e Indicadores Mínimos del SG-SST
            </h1>
            <p className="text-slate-300 text-sm max-w-3xl leading-relaxed">
              Monitoreo oficial de los <strong className="text-white">6 Indicadores Mínimos de Ley</strong> (Frecuencia AT, Severidad AT, Mortalidad AT, Prevalencia EL, Incidencia EL y Ausentismo Médico) con fichas técnicas normalizadas, seguimiento del <strong className="text-white">Ausentismo por CIE-10</strong> (Estándar 3.3.2), cálculo de IFA / ISA, vinculación de <strong className="text-white">ACPM</strong> ante desviaciones y archivo regulatorio a 20 años (Dec. 1072 Art. 2.2.4.6.13).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => setIsNewAbsModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-500 hover:to-teal-600 text-white font-medium text-sm shadow-lg shadow-teal-900/40 transition-all border border-teal-500/30"
            >
              <PlusCircle className="w-4 h-4" />
              Registrar Ausentismo Médico
            </button>
            <button
              onClick={() => registerEpidemiologyInRepository()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 font-medium text-sm border border-slate-700 transition-all shadow-md"
            >
              <FolderArchive className="w-4 h-4 text-teal-400" />
              Archivar en Repositorio 20 Años
            </button>
          </div>
        </div>

        {/* Top Badges Bar */}
        <div className="mt-6 pt-5 border-t border-teal-900/50 flex flex-wrap items-center gap-4 text-xs text-slate-300">
          <div className="flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-teal-400" />
            <span>Frecuencia y Severidad AT: <strong>Medición Mensual Obligatoria</strong></span>
          </div>
          <div className="w-1.5 h-1.5 rounded-full bg-teal-500/60 hidden sm:block" />
          <div className="flex items-center gap-1.5">
            <Stethoscope className="w-4 h-4 text-sky-400" />
            <span>Ausentismo Médico: <strong>Clasificación CIE-10 (Estándar 3.3.2)</strong></span>
          </div>
          <div className="w-1.5 h-1.5 rounded-full bg-teal-500/60 hidden sm:block" />
          <div className="flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>Desviación de Metas: <strong>Apertura obligatoria de ACPM</strong></span>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 overflow-x-auto no-scrollbar gap-2 pb-1">
        {[
          { key: 'DASHBOARD', label: '1. Tablero Ejecutivo & Semáforo', icon: Activity },
          { key: 'TECHNICAL_SHEETS', label: '2. Fichas Técnicas Res. 0312 Art. 30', icon: FileText },
          { key: 'ABSENTEEISM_LOG', label: '3. Registro de Ausentismo Médico CIE-10', icon: Stethoscope },
          { key: 'MONTHLY_CONSOLIDATED', label: '4. Matriz Mensual & Estadísticas (IFA/ISA)', icon: BarChart3 },
          { key: 'ALERTS_ACPM', label: '5. Alertas & ACPM de Mejoramiento', icon: AlertTriangle },
          { key: 'PROCEDURE', label: '6. Procedimiento Oficial PR-SGSST-IND-001 (18 Sec)', icon: Award }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as TabKey)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all ${
                isActive
                  ? 'border-teal-600 text-teal-600 dark:text-teal-400 dark:border-teal-400 font-semibold bg-teal-50/50 dark:bg-teal-950/20 rounded-t-lg'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:border-slate-300'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-teal-600 dark:text-teal-400' : 'text-slate-400'}`} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: DASHBOARD */}
      {activeTab === 'DASHBOARD' && (
        <div className="space-y-6">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Tasa de Ausentismo Médico
                </span>
                <span className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400">
                  <Activity className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-teal-600 dark:text-teal-400">
                  {dashboardKpis.latestRate}%
                </span>
                <span className="text-xs text-slate-500">Meta: &le; 2.8%</span>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Resultado dentro de tolerancia. IFA: <strong>{dashboardKpis.latestIfa}</strong>
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Frecuencia de AT (Mes)
                </span>
                <span className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                  <TrendingUp className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  {dashboardKpis.latestFreq}%
                </span>
                <span className="text-xs text-emerald-600 font-medium">Meta: &le; 1.5%</span>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                0 accidentes en el mes en curso. Severidad: <strong>{dashboardKpis.latestSev}%</strong>
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Días de Incapacidad Médica
                </span>
                <span className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
                  <Clock className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                  {dashboardKpis.totalDaysLost}
                </span>
                <span className="text-xs text-indigo-600 font-medium">Días Perdidos</span>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {dashboardKpis.totalRecords} certificados médicos registrados en 2026.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Costo Económico Estimado
                </span>
                <span className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
                  <DollarSign className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                  ${(dashboardKpis.totalCostCop / 1000000).toFixed(1)}M
                </span>
                <span className="text-xs text-slate-500">COP Directo</span>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Incluye días 1 y 2 pagados por empresa y subsidios EPS/ARL.
              </p>
            </div>
          </div>

          {/* Traffic Light Grid for the 6 Official Indicators */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-teal-600" />
                  Semáforo Oficial de los Seis (6) Indicadores Mínimos del SG-SST (Res. 0312 Art. 30)
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Evaluación cuantitativa frente a metas institucionales y límites de tolerancia reglamentarios.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200">
                  Verde: Cumple
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 border border-amber-200">
                  Amarillo: Alerta
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border border-rose-200">
                  Rojo: Crítico
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {epidemiologyGlobalState.technicalSheets.map(sheet => {
                const values = epidemiologyGlobalState.indicatorValues[sheet.type] || [];
                const latest = values[values.length - 1];
                const status = latest?.status || 'CUMPLE';
                return (
                  <div
                    key={sheet.id}
                    className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[10px] font-extrabold text-teal-600 bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded">
                          {sheet.code}
                        </span>
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white mt-1">
                          {sheet.name}
                        </h3>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        status === 'CUMPLE'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : status === 'ALERTA'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                      }`}>
                        {status}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between pt-1">
                      <div>
                        <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                          {latest ? latest.calculatedValue : 0}
                          {sheet.unit === 'PORCENTAJE' ? '%' : ''}
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          Periodo: {latest?.month || '2026-03'}
                        </span>
                      </div>
                      <div className="text-right text-[11px] text-slate-500">
                        <span>Meta: <strong>&le; {sheet.targetValue}{sheet.unit === 'PORCENTAJE' ? '%' : ''}</strong></span>
                        <span className="block text-[10px]">Tol: &le; {sheet.toleranceMax}</span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                      {latest?.qualitativeAnalysis || sheet.interpretation}
                    </p>

                    <div className="flex items-center justify-between pt-2 text-xs">
                      <button
                        onClick={() => {
                          setSelectedSheetForHistory(sheet.type);
                          setActiveTab('TECHNICAL_SHEETS');
                        }}
                        className="text-[11px] font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400 flex items-center gap-1"
                      >
                        Ver Ficha Técnica <ChevronRight className="w-3 h-3" />
                      </button>

                      <button
                        onClick={() => {
                          setAnalysisIndicatorType(sheet.type);
                          setAnalysisMonth(latest?.month || '2026-02');
                          setAnalysisText(latest?.qualitativeAnalysis || '');
                          setAnalysisAction(latest?.improvementAction || '');
                          setIsAnalysisModalOpen(true);
                        }}
                        className="text-[11px] px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        Analizar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TECHNICAL_SHEETS */}
      {activeTab === 'TECHNICAL_SHEETS' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
              <FileText className="w-5 h-5 text-teal-600" />
              Fichas Técnicas Reglamentarias de los Indicadores (Resolución 0312 de 2019 Art. 30)
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {epidemiologyGlobalState.technicalSheets.map(sheet => (
                <div
                  key={sheet.id}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="font-mono text-xs font-extrabold text-teal-600 bg-teal-50 dark:bg-teal-950 px-2.5 py-0.5 rounded-md">
                      {sheet.code}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      Periodicidad: {sheet.periodicity}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{sheet.name}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{sheet.definition}</p>

                  <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 font-mono text-xs text-teal-950 dark:text-teal-200">
                    <strong>Fórmula Oficial:</strong> {sheet.formula}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <span>Meta Institucional:</span>
                      <strong className="block text-slate-900 dark:text-white">&le; {sheet.targetValue} {sheet.unit}</strong>
                    </div>
                    <div>
                      <span>Responsable:</span>
                      <strong className="block text-slate-900 dark:text-white">{sheet.responsibleRole}</strong>
                    </div>
                  </div>

                  <div className="text-xs text-slate-500">
                    <span>Interpretación:</span>
                    <p className="text-slate-700 dark:text-slate-300 italic mt-0.5">{sheet.interpretation}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ABSENTEEISM_LOG */}
      {activeTab === 'ABSENTEEISM_LOG' && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por trabajador, CIE-10 o código..."
                value={absenteeismSearch}
                onChange={e => setAbsenteeismSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <Filter className="w-3.5 h-3.5" />
                <span>Contingencia:</span>
                <select
                  value={contingencyFilter}
                  onChange={e => setContingencyFilter(e.target.value as any)}
                  className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="TODOS">Todas</option>
                  <option value="ENFERMEDAD_COMUN">Enfermedad Común</option>
                  <option value="ACCIDENTE_TRABAJO">Accidente de Trabajo</option>
                  <option value="ENFERMEDAD_LABORAL">Enfermedad Laboral</option>
                  <option value="MATERNIDAD_PATERNIDAD">Maternidad / Paternidad</option>
                </select>
              </div>

              <button
                onClick={() => setIsNewAbsModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm transition-colors ml-auto md:ml-0"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Nueva Incapacidad
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 font-semibold">
                    <th className="py-3 px-4">Código / Fecha</th>
                    <th className="py-3 px-4">Colaborador</th>
                    <th className="py-3 px-4">Contingencia</th>
                    <th className="py-3 px-4">CIE-10 & Diagnóstico</th>
                    <th className="py-3 px-4">Días Perdidos</th>
                    <th className="py-3 px-4">Entidad Emisora</th>
                    <th className="py-3 px-4">Costo Estimado</th>
                    <th className="py-3 px-4">Reintegro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredAbsenteeism.map(rec => (
                    <tr key={rec.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-mono">
                        <strong className="text-teal-600 block">{rec.code}</strong>
                        <span className="text-[10px] text-slate-400">{rec.startDate}</span>
                      </td>
                      <td className="py-3 px-4">
                        <strong className="text-slate-900 dark:text-white block">{rec.workerName}</strong>
                        <span className="text-[10px] text-slate-500">{rec.position}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          rec.contingencyType === 'ACCIDENTE_TRABAJO'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                            : rec.contingencyType === 'ENFERMEDAD_LABORAL'
                            ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                            : rec.contingencyType === 'MATERNIDAD_PATERNIDAD'
                            ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}>
                          {rec.contingencyType}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-teal-600 block">{rec.cie10Code}</span>
                        <span className="text-slate-600 dark:text-slate-300 line-clamp-1">{rec.cie10Diagnosis}</span>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                        {rec.daysOfAbsence} días
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {rec.issuingEntity}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-800 dark:text-slate-200">
                        ${rec.directCostEstimateCop.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        {rec.isWorkplaceReintegrationDone ? (
                          <span className="flex items-center gap-1 text-emerald-600 font-semibold text-[11px]">
                            <Check className="w-3.5 h-3.5" /> Reintegrado
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-amber-600 font-semibold text-[11px]">
                            <Clock className="w-3.5 h-3.5" /> En Curso
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MONTHLY_CONSOLIDATED */}
      {activeTab === 'MONTHLY_CONSOLIDATED' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-teal-600" />
              Consolidado Mensual de Ausentismo & Estadísticas (IFA / ISA)
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              Medición de Índices de Frecuencia de Ausentismo (IFA), Severidad de Ausentismo (ISA) y Tasa Global con K = 240.000 HHT.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 font-semibold">
                    <th className="py-3 px-4">Mes</th>
                    <th className="py-3 px-4">Trabajadores</th>
                    <th className="py-3 px-4">HHT Programadas</th>
                    <th className="py-3 px-4">Días Perdidos</th>
                    <th className="py-3 px-4">Enf. Común</th>
                    <th className="py-3 px-4">Accidente AT</th>
                    <th className="py-3 px-4">Enf. Laboral</th>
                    <th className="py-3 px-4 text-teal-600">Tasa Ausentismo (%)</th>
                    <th className="py-3 px-4 text-sky-600">Índice IFA</th>
                    <th className="py-3 px-4 text-indigo-600">Índice ISA</th>
                    <th className="py-3 px-4 text-amber-600">Costo Total (COP)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {epidemiologyGlobalState.monthlyConsolidated.map(row => (
                    <tr key={row.month} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{row.month}</td>
                      <td className="py-3 px-4 font-mono">{row.totalWorkers}</td>
                      <td className="py-3 px-4 font-mono">{row.scheduledManHours.toLocaleString()}</td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">{row.totalDaysLost} d</td>
                      <td className="py-3 px-4">{row.commonDiseaseDays} d</td>
                      <td className="py-3 px-4">{row.workAccidentDays} d</td>
                      <td className="py-3 px-4">{row.occupationalDiseaseDays} d</td>
                      <td className="py-3 px-4 font-mono font-bold text-teal-600">{row.absenteeismRatePct}%</td>
                      <td className="py-3 px-4 font-mono font-bold text-sky-600">{row.ifaFrequencyIndex}</td>
                      <td className="py-3 px-4 font-mono font-bold text-indigo-600">{row.isaSeverityIndex}</td>
                      <td className="py-3 px-4 font-mono font-bold text-amber-600">${row.totalEconomicCostCop.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ALERTS_ACPM */}
      {activeTab === 'ALERTS_ACPM' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  Control de Desviaciones & ACPM Vinculadas a Indicadores
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Apertura obligatoria de Acciones Correctivas o Preventivas ante resultados calificados en estado Alerta o Crítico (Dec. 1072 Art. 2.2.4.6.33).
                </p>
              </div>

              <button
                onClick={() => setIsAcpmModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white text-xs font-semibold shadow-md transition-all"
              >
                <PlusCircle className="w-4 h-4" />
                Vincular ACPM por Desviación
              </button>
            </div>

            {/* List of active deviations */}
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-800 dark:text-amber-300">
                    Incidencia de Enfermedad Laboral (Cierre 2025)
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-200 text-amber-900 font-bold text-[10px]">
                    ALERTA
                  </span>
                </div>
                <p className="text-slate-700 dark:text-slate-300">
                  Resultado: 793.65 casos/100k trabajadores frente a una meta máxima de 400.0 casos/100k trabajadores.
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-amber-200 dark:border-amber-900/40 text-[11px]">
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    ACPM-SST-2025-014 Vinculada en Mejoramiento Continuo
                  </span>
                  <span className="text-slate-500">Responsable: Ing. Marcela Rincón (SST)</span>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-800 dark:text-amber-300">
                    Ausentismo por Causa Médica (Enero 2026)
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-200 text-amber-900 font-bold text-[10px]">
                    ALERTA
                  </span>
                </div>
                <p className="text-slate-700 dark:text-slate-300">
                  Resultado: 2.88% frente a la meta de 2.80% por pico estacional de infecciones respiratorias agudas (IRA).
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-amber-200 dark:border-amber-900/40 text-[11px]">
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    Plan de Contingencia y Campaña de Vacunación Ejecutada
                  </span>
                  <span className="text-slate-500">Descendió a 2.44% en Febrero</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: PROCEDURE (18 SECTIONS) */}
      {activeTab === 'PROCEDURE' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-teal-600 bg-teal-50 dark:bg-teal-950 px-2.5 py-0.5 rounded-lg border border-teal-200 dark:border-teal-800">
                    {epidemiologyGlobalState.procedure.code}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    Versión {epidemiologyGlobalState.procedure.version} • {epidemiologyGlobalState.procedure.effectiveDate}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                  {epidemiologyGlobalState.procedure.title}
                </h2>
                <p className="text-xs text-slate-500">
                  Procedimiento normativo de 18 secciones conforme a Resolución 0312 de 2019 Art. 30 y Decreto 1072/15 Art. 2.2.4.6.19 al 2.2.4.6.22 con archivo a 20 años.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => registerEpidemiologyInRepository()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                >
                  <FolderArchive className="w-4 h-4 text-teal-500" />
                  Archivar Procedimiento a 20 Años
                </button>
              </div>
            </div>

            {/* Tripartite Approvals Bar */}
            <div className="my-6 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                Firmas y Aprobaciones Tripartitas Oficiales
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Manager */}
                <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-slate-700 dark:text-slate-300">Gerencia General</span>
                    {epidemiologyGlobalState.procedure.approvals.manager.signed ? (
                      <span className="text-emerald-600 font-bold flex items-center gap-0.5">
                        <Check className="w-3.5 h-3.5" /> Aprobado
                      </span>
                    ) : (
                      <button
                        onClick={() => approveEpidemiologyProcedure('MANAGER')}
                        className="px-2 py-0.5 bg-teal-600 text-white rounded font-semibold text-[10px]"
                      >
                        Firmar
                      </button>
                    )}
                  </div>
                  <p className="text-slate-500 text-[11px]">{epidemiologyGlobalState.procedure.approvals.manager.name}</p>
                  {epidemiologyGlobalState.procedure.approvals.manager.token && (
                    <p className="text-[9px] font-mono text-slate-400 mt-1 truncate">
                      {epidemiologyGlobalState.procedure.approvals.manager.token}
                    </p>
                  )}
                </div>

                {/* SST Leader */}
                <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-slate-700 dark:text-slate-300">Líder de SG-SST</span>
                    {epidemiologyGlobalState.procedure.approvals.sstLeader.signed ? (
                      <span className="text-emerald-600 font-bold flex items-center gap-0.5">
                        <Check className="w-3.5 h-3.5" /> Aprobado
                      </span>
                    ) : (
                      <button
                        onClick={() => approveEpidemiologyProcedure('SST_LEADER')}
                        className="px-2 py-0.5 bg-teal-600 text-white rounded font-semibold text-[10px]"
                      >
                        Firmar
                      </button>
                    )}
                  </div>
                  <p className="text-slate-500 text-[11px]">{epidemiologyGlobalState.procedure.approvals.sstLeader.name}</p>
                  {epidemiologyGlobalState.procedure.approvals.sstLeader.token && (
                    <p className="text-[9px] font-mono text-slate-400 mt-1 truncate">
                      {epidemiologyGlobalState.procedure.approvals.sstLeader.token}
                    </p>
                  )}
                </div>

                {/* COPASST */}
                <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-slate-700 dark:text-slate-300">Presidente COPASST</span>
                    {epidemiologyGlobalState.procedure.approvals.copasst.signed ? (
                      <span className="text-emerald-600 font-bold flex items-center gap-0.5">
                        <Check className="w-3.5 h-3.5" /> Aprobado
                      </span>
                    ) : (
                      <button
                        onClick={() => approveEpidemiologyProcedure('COPASST')}
                        className="px-2 py-0.5 bg-teal-600 text-white rounded font-semibold text-[10px]"
                      >
                        Firmar
                      </button>
                    )}
                  </div>
                  <p className="text-slate-500 text-[11px]">{epidemiologyGlobalState.procedure.approvals.copasst.presidentName}</p>
                  {epidemiologyGlobalState.procedure.approvals.copasst.token && (
                    <p className="text-[9px] font-mono text-slate-400 mt-1 truncate">
                      {epidemiologyGlobalState.procedure.approvals.copasst.token}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* 18 Sections Accordion / Viewer */}
            <div className="space-y-4">
              {epidemiologyGlobalState.procedure.sections.map(section => (
                <div
                  key={section.number}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 font-bold flex items-center justify-center text-xs">
                        {section.number}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {section.title}
                      </h3>
                    </div>

                    <button
                      onClick={() => resetEpidemiologyProcedureSectionToDefault(section.number)}
                      className="text-[11px] text-slate-400 hover:text-teal-600 flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" /> Restablecer
                    </button>
                  </div>

                  <textarea
                    rows={4}
                    value={section.content}
                    onChange={e => updateEpidemiologyProcedureSection(section.number, e.target.value)}
                    className="w-full p-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-teal-500 font-sans leading-relaxed"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NUEVO REGISTRO DE AUSENTISMO MÉDICO */}
      {isNewAbsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-2xl w-full shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-teal-600" />
                Registrar Incapacidad Médica / Ausentismo (Estándar 3.3.2)
              </h3>
              <button onClick={() => setIsNewAbsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAbsenteeism} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Nombre del Colaborador:</label>
                  <input
                    type="text"
                    required
                    value={newAbsWorkerName}
                    onChange={e => setNewAbsWorkerName(e.target.value)}
                    placeholder="Ej. Andrés Camilo Morales"
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Documento de Identidad:</label>
                  <input
                    type="text"
                    required
                    value={newAbsDocNumber}
                    onChange={e => setNewAbsDocNumber(e.target.value)}
                    placeholder="Ej. C.C. 1.020.334.551"
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Cargo u Oficio:</label>
                  <input
                    type="text"
                    value={newAbsPosition}
                    onChange={e => setNewAbsPosition(e.target.value)}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Área o Sección:</label>
                  <input
                    type="text"
                    value={newAbsArea}
                    onChange={e => setNewAbsArea(e.target.value)}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Tipo de Contingencia:</label>
                  <select
                    value={newAbsContingency}
                    onChange={e => setNewAbsContingency(e.target.value as AbsenteeismContingency)}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="ENFERMEDAD_COMUN">Enfermedad Común / General</option>
                    <option value="ACCIDENTE_TRABAJO">Accidente de Trabajo (AT)</option>
                    <option value="ENFERMEDAD_LABORAL">Enfermedad Laboral Calificada</option>
                    <option value="MATERNIDAD_PATERNIDAD">Licencia Maternidad / Paternidad</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Código CIE-10 (OMS):</label>
                  <input
                    type="text"
                    required
                    value={newAbsCie10Code}
                    onChange={e => setNewAbsCie10Code(e.target.value)}
                    placeholder="Ej. M545, J00, G560..."
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono uppercase"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Diagnóstico Médico CIE-10:</label>
                  <input
                    type="text"
                    required
                    value={newAbsCie10Diag}
                    onChange={e => setNewAbsCie10Diag(e.target.value)}
                    placeholder="Ej. Lumbago no especificado / Rinofaringitis aguda..."
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Fecha de Inicio:</label>
                  <input
                    type="date"
                    value={newAbsStartDate}
                    onChange={e => setNewAbsStartDate(e.target.value)}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Fecha de Finalización:</label>
                  <input
                    type="date"
                    value={newAbsEndDate}
                    onChange={e => setNewAbsEndDate(e.target.value)}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Días de Incapacidad Concedidos:</label>
                  <input
                    type="number"
                    min="1"
                    value={newAbsDays}
                    onChange={e => setNewAbsDays(Number(e.target.value))}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Entidad Emisora:</label>
                  <input
                    type="text"
                    value={newAbsIssuingEntity}
                    onChange={e => setNewAbsIssuingEntity(e.target.value)}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsNewAbsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold"
                >
                  Registrar Incapacidad
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDITAR ANÁLISIS CUALITATIVO DEL INDICADOR */}
      {isAnalysisModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-teal-600" />
                Análisis Cualitativo del Indicador
              </h3>
              <button onClick={() => setIsAnalysisModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-2.5 rounded-lg bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-300">
                <strong>{analysisIndicatorType}</strong> • Mes: <strong>{analysisMonth}</strong>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Análisis Causal del Resultado:</label>
                <textarea
                  rows={3}
                  value={analysisText}
                  onChange={e => setAnalysisText(e.target.value)}
                  placeholder="Detalle el comportamiento del indicador, factores influyentes o causas de desviaciones..."
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Acción de Mejora Propuesta:</label>
                <textarea
                  rows={2}
                  value={analysisAction}
                  onChange={e => setAnalysisAction(e.target.value)}
                  placeholder="Medida preventiva o de refuerzo acordada en el comité..."
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAnalysisModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveAnalysis}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold"
                >
                  Guardar Análisis
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VINCULAR ACPM POR DESVIACIÓN */}
      {isAcpmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                Vincular ACPM Oficial por Desviación de Indicador
              </h3>
              <button onClick={() => setIsAcpmModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Indicador Desviado:</label>
                <select
                  value={acpmIndicatorType}
                  onChange={e => setAcpmIndicatorType(e.target.value as MinIndicatorType)}
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="FRECUENCIA_ACCIDENTALIDAD">Frecuencia de Accidentalidad</option>
                  <option value="SEVERIDAD_ACCIDENTALIDAD">Severidad de Accidentalidad</option>
                  <option value="PREVALENCIA_ENFERMEDAD_LABORAL">Prevalencia Enfermedad Laboral</option>
                  <option value="INCIDENCIA_ENFERMEDAD_LABORAL">Incidencia Enfermedad Laboral</option>
                  <option value="AUSENTISMO_CAUSA_MEDICA">Ausentismo por Causa Médica</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Acción Correctiva Propuesta:</label>
                <textarea
                  rows={3}
                  value={acpmDescription}
                  onChange={e => setAcpmDescription(e.target.value)}
                  placeholder="Detalle la acción de fondo para revertir la tendencia negativa del indicador..."
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Responsable:</label>
                <input
                  type="text"
                  value={acpmResponsible}
                  onChange={e => setAcpmResponsible(e.target.value)}
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Fecha Límite:</label>
                <input
                  type="date"
                  value={acpmDueDate}
                  onChange={e => setAcpmDueDate(e.target.value)}
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAcpmModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleCreateAcpm}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold"
                >
                  Generar y Vincular ACPM
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
