// src/components/sst/verification/VerificationAuditModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { UniversalSignTrigger } from '@/components/common/UniversalSignatureModal';
import { DocumentEndSignatures } from '@/components/common/DocumentEndSignatures';
import { InternalAuditsWorkspace } from './InternalAuditsWorkspace';
import { ManagementReviewWorkspace } from './ManagementReviewWorkspace';
import { getSidebarIndicatorsSummary } from '@/lib/indicators-summary';
import {
  IndicatorCategory,
  IndicatorPeriodicity,
  IndicatorComplianceStatus,
  TechnicalIndicatorRecord,
  AuditFindingType,
  AuditAspectEvaluation,
  InternalAuditProgram,
  ManagementReviewAgendaItem,
  AnnualManagementReview,
  VerificationProcedureSection,
  VerificationProcedure
} from '@/types/verification-audit';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Activity,
  Search,
  Filter,
  Plus,
  Edit,
  Trash2,
  Calendar,
  Clock,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  Eye,
  Check,
  RotateCcw,
  Building,
  Wrench,
  HardHat,
  ClipboardList,
  Flame,
  Zap,
  Layers,
  ChevronRight,
  Download,
  Printer,
  Sparkles,
  Users,
  Award,
  Compass,
  FolderArchive,
  Lock,
  BarChart3,
  LineChart,
  PieChart,
  CheckSquare,
  FileSpreadsheet,
  Briefcase,
  DollarSign,
  HeartPulse
} from 'lucide-react';

interface VerificationAuditModuleProps {
  onNavigateToDocumentManagement?: () => void;
  onNavigateToAcpm?: (acpmId?: string) => void;
}

export function VerificationAuditModule({
  onNavigateToDocumentManagement,
  onNavigateToAcpm
}: VerificationAuditModuleProps) {
  const {
    verificationGlobalState,
    addTechnicalIndicator,
    updateTechnicalIndicator,
    recordIndicatorMeasurement,
    addInternalAuditProgram,
    updateInternalAuditProgram,
    socializeAuditToCopasst,
    addAnnualManagementReview,
    updateAnnualManagementReview,
    signManagementReviewParty,
    updateVerificationProcedureSection,
    resetVerificationProcedureSectionToDefault,
    approveVerificationProcedure,
    registerVerificationInRepository,
    organization,
    workers,
    acpmActions,
    atelGlobalState,
    epidemiologyGlobalState,
    occupationalHealthState,
    trainingState,
    annualWorkPlanDocument,
    annualPlanMetrics,
    preventionControlsGlobalState,
    createManualAcpm,
    showNotification,
    setActiveTab: setGlobalTab
  } = useApp();

  // Active Tab (los indicadores se gestionan exclusivamente en el módulo lateral Indicadores)
  const [activeTab, setActiveTab] = useState<
    'audit' | 'management_review' | 'procedure'
  >('audit');

  React.useEffect(() => {
    const applyDeepLink = (payload?: any) => {
      try {
        const data =
          payload ||
          (() => {
            const raw = sessionStorage.getItem('agae_doc_deeplink');
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (parsed?.ts && Date.now() - parsed.ts < 10000) return parsed;
            return null;
          })();
        if (!data) return;
        if (data.code === 'PR-SGSST-AUD-009' || (data.sstSub === 'VERIFICATION' && data.subView === 'procedure')) {
          setActiveTab('procedure');
        } else if (data.sstSub === 'VERIFICATION' && data.subView === 'audit') {
          setActiveTab('audit');
        } else if (data.sstSub === 'VERIFICATION' && data.subView === 'management_review') {
          setActiveTab('management_review');
        }
      } catch {
        // ignore
      }
    };
    applyDeepLink();
    const handleDocDeepLink = (e: Event) => applyDeepLink((e as CustomEvent).detail);
    window.addEventListener('agae-doc-deeplink', handleDocDeepLink);
    return () => window.removeEventListener('agae-doc-deeplink', handleDocDeepLink);
  }, []);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPeriodicity, setFilterPeriodicity] = useState<string>('TODOS');

  // Modals state
  const [isAddIndicatorModalOpen, setIsAddIndicatorModalOpen] = useState(false);
  const [isAddAuditModalOpen, setIsAddAuditModalOpen] = useState(false);
  const [isAddReviewModalOpen, setIsAddReviewModalOpen] = useState(false);
  const [selectedAuditDetail, setSelectedAuditDetail] = useState<InternalAuditProgram | null>(null);
  const [selectedIndicatorDetail, setSelectedIndicatorDetail] = useState<TechnicalIndicatorRecord | null>(null);

  // New Indicator Form State
  const [newIndicatorData, setNewIndicatorData] = useState({
    code: `IND-CUST-${Date.now().toString().slice(-4)}`,
    name: '',
    category: 'PROCESO' as IndicatorCategory,
    standardCode: '6.1.2' as '6.1.1' | '6.1.2' | '6.1.3',
    decreto1072Article: 'Art. 2.2.4.6.21',
    definition: '',
    interpretation: '',
    mathematicalFormula: '',
    sourceData: '',
    periodicity: 'TRIMESTRAL' as IndicatorPeriodicity,
    unitOfMeasurement: 'PORCENTAJE' as 'PORCENTAJE' | 'TASA' | 'NUMERO_ABSOLUTO' | 'DIAS',
    targetGoal: 90,
    baselineHistoric: 85,
    toleranceMinimum: 80,
    responsibleRole: 'Líder del SG-SST',
    disseminationAudiences: ['Alta Dirección', 'COPASST'],
    measurements: [
      {
        period: '2025-Anual',
        calculatedValue: 92,
        status: 'CUMPLIDO' as IndicatorComplianceStatus,
        analysisObservations: 'Meta alcanzada satisfactoriamente.',
        actionPlanRequired: false
      }
    ]
  });

  // Procedure editing state
  const [editingSectionId, setEditingSectionId] = useState<number | null>(null);
  const [editingSectionContent, setEditingSectionContent] = useState('');

  // Filtering calculations
  const structureIndicators = useMemo(() => {
    return verificationGlobalState.indicators.filter(i => i.category === 'ESTRUCTURA');
  }, [verificationGlobalState.indicators]);

  const processIndicators = useMemo(() => {
    return verificationGlobalState.indicators.filter(i => i.category === 'PROCESO');
  }, [verificationGlobalState.indicators]);

  const outcomeIndicators = useMemo(() => {
    return verificationGlobalState.indicators.filter(i => i.category === 'RESULTADO');
  }, [verificationGlobalState.indicators]);

  // KPIs de Indicadores tomados directamente del módulo lateral Indicadores
  const sidebarInds = useMemo(
    () =>
      getSidebarIndicatorsSummary(new Date().getFullYear(), {
        workers,
        atelGlobalState,
        epidemiologyGlobalState,
        occupationalHealthState,
        trainingState,
        annualWorkPlanDocument,
        annualPlanMetrics,
        preventionControlsGlobalState,
        acpmActions
      }),
    [
      workers,
      atelGlobalState,
      epidemiologyGlobalState,
      occupationalHealthState,
      trainingState,
      annualWorkPlanDocument,
      annualPlanMetrics,
      preventionControlsGlobalState,
      acpmActions
    ]
  );

  const totalIndicators = sidebarInds.totalCount;
  const complianceRatePercent = sidebarInds.complianceRatePercent;

  const latestAudit = verificationGlobalState.auditPrograms[0];
  const latestReview = verificationGlobalState.managementReviews[0];

  // Helper styles
  const getStatusBadge = (status: IndicatorComplianceStatus) => {
    switch (status) {
      case 'CUMPLIDO':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800';
      case 'EN_ALERTA':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800';
      case 'DESVIADO_CRITICO':
        return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800';
    }
  };

  const handleCreateIndicator = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIndicatorData.name.trim()) return;
    addTechnicalIndicator(newIndicatorData);
    setIsAddIndicatorModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Oficial de Estándares 6.1.1 al 6.1.4 */}
      <div className="glass-card p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-md shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="p-3 rounded-2xl bg-teal-50 text-teal-700 border border-teal-200 shadow-xs shrink-0">
            <BarChart3 className="w-7 h-7" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Verificación y Auditoría del SG-SST
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200 uppercase tracking-wide">
                Estándares 6.1.1 al 6.1.4 • Res. 0312 de 2019
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                Dec. 1072 de 2015 Arts. 2.2.4.6.29 al 2.2.4.6.31
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                CUMPLE 100%
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1 max-w-4xl leading-relaxed">
              Batería de indicadores de estructura, proceso y resultado, planeación de la auditoría interna anual con participación del COPASST y revisión directiva anual sobre las entradas obligatorias.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => setGlobalTab('indicadores')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs transition-colors shadow-xs cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Ir a Indicadores (Panel Lateral)</span>
          </button>
          <button
            onClick={() => setActiveTab('procedure')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 transition-colors shadow-xs"
          >
            <FileText className="w-3.5 h-3.5 text-teal-700" />
            <span>Procedimiento (PR-SGSST-VER-001)</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <button
          type="button"
          onClick={() => setGlobalTab('indicadores')}
          className="text-left p-4 rounded-xl border border-slate-200/60 bg-white/60 hover:border-teal-400 backdrop-blur-sm shadow-sm space-y-1 transition-all cursor-pointer"
          title="Abrir módulo de Indicadores del panel lateral"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Indicadores Totales</span>
            <BarChart3 className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-slate-900">
            {totalIndicators}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
            {complianceRatePercent}% en meta
          </div>
        </button>

        <button
          type="button"
          onClick={() => setGlobalTab('indicadores')}
          className="text-left p-4 rounded-xl border border-slate-200/60 bg-white/60 hover:border-teal-400 backdrop-blur-sm shadow-sm space-y-1 transition-all cursor-pointer"
          title="Abrir módulo de Indicadores del panel lateral"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">6.1.1 Estructura</span>
            <Layers className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-slate-900">
            {sidebarInds.structureCount}
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            Módulo Indicadores
          </div>
        </button>

        <button
          type="button"
          onClick={() => setGlobalTab('indicadores')}
          className="text-left p-4 rounded-xl border border-slate-200/60 bg-white/60 hover:border-teal-400 backdrop-blur-sm shadow-sm space-y-1 transition-all cursor-pointer"
          title="Abrir módulo de Indicadores del panel lateral"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">6.1.2 Proceso</span>
            <Activity className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-slate-900">
            {sidebarInds.processCount}
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            Plan, Capacitación, Peligros
          </div>
        </button>

        <button
          type="button"
          onClick={() => setGlobalTab('indicadores')}
          className="text-left p-4 rounded-xl border border-slate-200/60 bg-white/60 hover:border-teal-400 backdrop-blur-sm shadow-sm space-y-1 transition-all cursor-pointer"
          title="Abrir módulo de Indicadores del panel lateral"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">6.1.3 Resultado</span>
            <LineChart className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-slate-900">
            {sidebarInds.outcomeCount}
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            Objetivos, ACPM, Siniestralidad
          </div>
        </button>

        <div className="p-4 rounded-xl border border-slate-200/60 bg-white/60 backdrop-blur-sm shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">6.1.4 Auditoría</span>
            <ClipboardList className="w-4 h-4 text-teal-700" />
          </div>
          <div className="text-2xl font-black tracking-tight text-slate-900">
            {latestAudit ? `${latestAudit.overallComplianceScorePercent}%` : 'N/A'}
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            14 aspectos evaluados
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200/60 bg-white/60 backdrop-blur-sm shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">6.1.5 Revisión Dir.</span>
            <Award className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-slate-900 truncate text-sm pt-1">
            {latestReview ? 'CONVENIENTE' : 'PENDIENTE'}
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            22 entradas suscritas
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/60 pb-3">
        <button
          onClick={() => setActiveTab('audit')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'audit'
              ? 'bg-teal-700 text-white shadow-md shadow-teal-700/20'
              : 'bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          6.1.4 Auditoría Interna Anual ({verificationGlobalState.auditPrograms.length})
        </button>

        <button
          onClick={() => setActiveTab('management_review')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'management_review'
              ? 'bg-teal-700 text-white shadow-md shadow-teal-700/20'
              : 'bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          6.1.5 Revisión por la Dirección ({verificationGlobalState.managementReviews.length})
        </button>

        <button
          onClick={() => setActiveTab('procedure')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'procedure'
              ? 'bg-teal-700 text-white shadow-md shadow-teal-700/20'
              : 'bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <FileText className="w-4 h-4" />
          PR-SGSST-VER-001 (18 Secciones)
        </button>
      </div>

      {/* TAB 4: AUDITORÍA INTERNA ANUAL (6.1.4) */}
      {activeTab === 'audit' && (
        <div className="space-y-6">
          <InternalAuditsWorkspace
            organization={{
              id: organization.id,
              name: organization.name,
              nit: organization.nit,
              economicActivity: organization.economicActivity,
              riskLevelArl: organization.riskLevelArl,
              employeeCount: organization.employeeCount,
              logoUrl: (organization as unknown as { logoUrl?: string }).logoUrl,
              sites: organization.sites
            }}
            workers={workers}
            acpmActions={acpmActions}
            createManualAcpm={createManualAcpm}
            onOpenAcpmModule={() => (onNavigateToAcpm ? onNavigateToAcpm() : setGlobalTab('acpm'))}
            showNotification={(msg, type) => showNotification(msg, type)}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/60 p-4 rounded-xl border border-slate-200/60">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-teal-700" />
                Estándar 6.1.4: Auditoría Interna Anual Planificada con el COPASST
              </h2>
              <p className="text-xs text-slate-500">
                Decreto 1072 Art. 2.2.4.6.29 y 2.2.4.6.30. Evaluación rigurosa de los 14 aspectos obligatorios con idoneidad, independencia y socialización en acta paritaria.
              </p>
            </div>
          </div>

          {/* Audit Programs Cards */}
          <div className="space-y-4">
            {verificationGlobalState.auditPrograms.map((audit) => (
              <div key={audit.id} className="p-5 rounded-xl border border-slate-200/80 bg-white shadow-sm space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200/60 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-teal-50 dark:bg-indigo-950/50 text-teal-700 dark:text-indigo-300 border border-teal-200 dark:border-indigo-800">
                        {audit.consecutive}
                      </span>
                      <h3 className="font-bold text-slate-900 text-base">
                        Auditoría Interna de Cumplimiento SG-SST {audit.auditPeriodYear}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {audit.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Auditor Líder: <strong className="text-slate-900">{audit.leadAuditorName}</strong> ({audit.leadAuditorQualification})
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-slate-500">Calificación Global de Conformidad</div>
                    <div className="text-2xl font-black text-teal-700 dark:text-indigo-400">
                      {audit.overallComplianceScorePercent}%
                    </div>
                  </div>
                </div>

                {/* Score breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Conformes:</span>
                    <strong className="text-emerald-600 font-bold text-sm">
                      {audit.conformingCount} aspectos
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Oportunidades de Mejora:</span>
                    <strong className="text-amber-600 font-bold text-sm">
                      {audit.improvementCount} hallazgos
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">No Conformidades Menores:</span>
                    <strong className="text-rose-600 font-bold text-sm">
                      {audit.minorNcCount} hallazgos
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Socialización COPASST:</span>
                    <strong className="text-slate-900 text-xs">
                      {audit.socializedToCopasstDate || 'Pendiente'}
                    </strong>
                  </div>
                </div>

                {/* 14 Aspects Table Preview */}
                <div className="rounded-lg border border-slate-200/60 overflow-hidden">
                  <div className="p-2.5 bg-slate-50 border-b border-slate-200/60 text-xs font-bold text-slate-900 flex items-center justify-between">
                    <span>Evaluación de los 14 Aspectos del Artículo 2.2.4.6.30:</span>
                    <button
                      onClick={() => setSelectedAuditDetail(audit)}
                      className="text-teal-700 hover:underline text-xs flex items-center gap-1"
                    >
                      Ver Informe Técnico Completo <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="divide-y divide-border/40 text-xs">
                    {audit.aspectEvaluations.slice(0, 5).map((asp) => (
                      <div key={asp.aspectId} className="p-2.5 flex items-center justify-between hover:bg-slate-50">
                        <div>
                          <span className="font-bold text-slate-900">{asp.aspectId}. {asp.aspectTitle}</span>
                          <p className="text-[11px] text-slate-500">{asp.auditorComments}</p>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          asp.findingType === 'CONFORME' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                          asp.findingType === 'OPORTUNIDAD_MEJORA' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                          'bg-rose-50 text-rose-700 border-rose-200'
                        }`}>
                          {asp.findingType.replace(/_/g, ' ')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: REVISIÓN POR LA ALTA DIRECCIÓN (6.1.5) */}
      {activeTab === 'management_review' && (
        <div className="space-y-6">
          <ManagementReviewWorkspace />

          {/* Management Review Cards */}
          <div className="space-y-4">
            {verificationGlobalState.managementReviews.map((rev) => (
              <div key={rev.id} className="p-5 rounded-xl border border-slate-200/80 bg-white shadow-sm space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200/60 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                        {rev.consecutive}
                      </span>
                      <h3 className="font-bold text-slate-900 text-base">
                        Revisión Anual del SG-SST — Periodo Fiscal {rev.reviewYear}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {rev.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Fecha: {rev.meetingDate} — Duración: {rev.meetingDurationHours} horas — Asistentes: {rev.attendeesCount} directivos
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-slate-500">Dictamen de la Dirección</div>
                    <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                      {rev.overallSystemSuitability.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-2">
                  <div className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    Decisiones Estratégicas y Presupuesto Aprobado para el Siguiente Periodo:
                  </div>
                  <p className="text-slate-500 leading-relaxed italic">
                    &quot;{rev.strategicDirectivesSummary}&quot;
                  </p>
                  <div className="pt-2 border-t border-slate-200/40 text-xs font-bold text-slate-900">
                    Presupuesto oficial aprobado: ${rev.budgetApprovedNextYearCop.toLocaleString('es-CO')} COP
                  </div>
                </div>

                {/* Firmas Digitales */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                  <div className="p-3 rounded-lg border bg-white text-xs space-y-1">
                    <div className="text-slate-500 font-semibold">Representante Legal:</div>
                    <div className="font-bold text-slate-900">{rev.generalManagerName}</div>
                    <div className="text-[10px] text-emerald-600 font-mono">✓ Firmado {rev.digitalSignatures.generalManager.date}</div>
                  </div>

                  <div className="p-3 rounded-lg border bg-white text-xs space-y-1">
                    <div className="text-slate-500 font-semibold">Líder del SG-SST:</div>
                    <div className="font-bold text-slate-900">{rev.sstLeaderName}</div>
                    <div className="text-[10px] text-emerald-600 font-mono">✓ Firmado {rev.digitalSignatures.sstLeader.date}</div>
                  </div>

                  <div className="p-3 rounded-lg border bg-white text-xs space-y-1">
                    <div className="text-slate-500 font-semibold">Presidente COPASST:</div>
                    <div className="font-bold text-slate-900">{rev.copasstPresidentName}</div>
                    <div className="text-[10px] text-emerald-600 font-mono">✓ Firmado {rev.digitalSignatures.copasstPresident.date}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: PROCEDIMIENTO OFICIAL PR-SGSST-VER-001 (18 SECCIONES & FIRMAS) */}
      {activeTab === 'procedure' && (
        <div className="space-y-6">
          <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200/60 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-teal-50 dark:bg-purple-950/50 text-teal-700 dark:text-purple-300 border border-teal-200 dark:border-purple-800">
                    {verificationGlobalState.procedure.code}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    Versión {verificationGlobalState.procedure.version} — Aprobado: {verificationGlobalState.procedure.approvalDate}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 mt-1">
                  {verificationGlobalState.procedure.title}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Estructura institucional de 18 secciones conforme al Decreto 1072/15 Arts. 2.2.4.6.19 al 31 y Res. 0312 Estándares 6.1.1 al 6.1.5.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={registerVerificationInRepository}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
                >
                  <FolderArchive className="w-4 h-4" />
                  Archivar en Repositorio a 20 Años (Dec. 1072)
                </button>
              </div>
            </div>

            {/* Lista de las 18 Secciones */}
            <div className="space-y-3 pt-2">
              {verificationGlobalState.procedure.sections.map((sec) => (
                <div key={sec.id} className="p-4 rounded-xl border border-slate-200/70 bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-teal-700 dark:text-purple-400 bg-teal-50 dark:bg-purple-950/50 px-2 py-0.5 rounded border border-teal-200 dark:border-purple-900">
                        Sección {sec.id}
                      </span>
                      <h4 className="font-bold text-slate-900 text-sm">{sec.title}</h4>
                    </div>

                    <div className="flex items-center gap-2">
                      {sec.isCustomized && (
                        <button
                          onClick={() => resetVerificationProcedureSectionToDefault(sec.id)}
                          className="p-1 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-900 text-xs"
                          title="Restablecer al texto original"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setEditingSectionId(sec.id);
                          setEditingSectionContent(sec.content);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-900 flex items-center gap-1"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        Editar
                      </button>
                    </div>
                  </div>

                  {editingSectionId === sec.id ? (
                    <div className="space-y-2 pt-2">
                      <textarea
                        value={editingSectionContent}
                        onChange={e => setEditingSectionContent(e.target.value)}
                        rows={4}
                        className="w-full p-2.5 rounded-lg border border-purple-500 bg-background text-xs text-slate-900 focus:outline-none"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setEditingSectionId(null)}
                          className="px-3 py-1 rounded-lg border border-slate-200 text-xs font-semibold"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={() => {
                            updateVerificationProcedureSection(sec.id, editingSectionContent);
                            setEditingSectionId(null);
                          }}
                          className="px-3 py-1 rounded-lg bg-teal-700 text-white text-xs font-bold"
                        >
                          Guardar Cambios
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {sec.content}
                    </p>
                  )}

                  <div className="pt-2 border-t border-slate-200/40 text-[10px] text-slate-500 italic">
                    Base Legal: {sec.legalBasis}
                  </div>
                </div>
              ))}
            </div>

            <DocumentEndSignatures
              documentTitle={verificationGlobalState.procedure.code}
              signers={[
                {
                  key: 'emp',
                  roleTitle: '1. Representante Legal',
                  name: verificationGlobalState.procedure.digitalSignatures.employer.name,
                  subtitle: verificationGlobalState.procedure.digitalSignatures.employer.role,
                  docKey: `verif_proc_emp_${organization?.nit || 'default'}`,
                  onSigned: () => approveVerificationProcedure('employer')
                },
                {
                  key: 'sst',
                  roleTitle: '2. Líder del SG-SST',
                  name: verificationGlobalState.procedure.digitalSignatures.sstLeader.name,
                  subtitle: verificationGlobalState.procedure.digitalSignatures.sstLeader.license,
                  docKey: `verif_proc_sst_${organization?.nit || 'default'}`,
                  onSigned: () => approveVerificationProcedure('sstLeader')
                },
                {
                  key: 'cop',
                  roleTitle: '3. Presidente del COPASST',
                  name: verificationGlobalState.procedure.digitalSignatures.copasstPresident.name,
                  subtitle: verificationGlobalState.procedure.digitalSignatures.copasstPresident.role,
                  docKey: `verif_proc_cop_${organization?.nit || 'default'}`,
                  onSigned: () => approveVerificationProcedure('copasstPresident')
                }
              ]}
            />
          </div>
        </div>
      )}

      {/* MODAL DETALLE DE INDICADOR */}
      {selectedIndicatorDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border">
                  {selectedIndicatorDetail.code} ({selectedIndicatorDetail.category})
                </span>
                <h3 className="font-bold text-slate-900 text-base mt-1">{selectedIndicatorDetail.name}</h3>
              </div>
              <button onClick={() => setSelectedIndicatorDetail(null)} className="text-slate-500 hover:text-slate-900">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 border space-y-1.5">
                <div><strong>Definición:</strong> {selectedIndicatorDetail.definition}</div>
                <div><strong>Fórmula:</strong> {selectedIndicatorDetail.mathematicalFormula}</div>
                <div><strong>Base Legal:</strong> {selectedIndicatorDetail.decreto1072Article}</div>
              </div>

              <div>
                <span className="font-bold text-slate-900 block text-[11px] mb-2 uppercase">Historial de Mediciones:</span>
                <div className="space-y-2">
                  {selectedIndicatorDetail.measurements.map((m, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg border bg-white flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-900">{m.period}</div>
                        <div className="text-[11px] text-slate-500">{m.analysisObservations}</div>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-sm text-slate-900">{m.calculatedValue}%</span>
                        <span className={`block px-2 py-0.5 rounded text-[10px] font-bold border mt-0.5 ${getStatusBadge(m.status)}`}>
                          {m.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
