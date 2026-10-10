// src/components/sst/verification/VerificationAuditModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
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
    registerVerificationInRepository
  } = useApp();

  // Active Tab
  const [activeTab, setActiveTab] = useState<
    'structure' | 'process' | 'outcome' | 'audit' | 'management_review' | 'procedure'
  >('structure');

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

  // KPIs
  const totalIndicators = verificationGlobalState.indicators.length;
  const compliantIndicatorsCount = verificationGlobalState.indicators.filter(
    i => i.latestStatus === 'CUMPLIDO'
  ).length;
  const complianceRatePercent = totalIndicators > 0 ? Number(((compliantIndicatorsCount / totalIndicators) * 100).toFixed(1)) : 100;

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
      {/* Header Banner - Normativo y Técnico */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-purple-950 via-indigo-900 to-slate-900 text-white p-6 shadow-xl border border-purple-800/40">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs font-semibold backdrop-blur-sm">
              <BarChart3 className="w-3.5 h-3.5 text-purple-400" />
              CAPÍTULO 6: VERIFICACIÓN DEL SG-SST (5.0% SG-SST TOTAL)
            </div>
            <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
              Indicadores de Estructura, Proceso y Resultado, Auditoría y Revisión Directiva
            </h1>
            <p className="text-purple-200/90 text-sm max-w-3xl leading-relaxed">
              Cumplimiento del <strong className="text-white">Decreto 1072 de 2015 Artículos 2.2.4.6.19 al 2.2.4.6.31</strong> y
              los <strong className="text-white">Estándares 6.1.1 al 6.1.5 de la Resolución 0312 de 2019</strong>. Fichas técnicas oficiales
              con fórmulas y metas, auditoría interna anual con cobertura integral de los 14 aspectos legales concertada con el COPASST,
              revisión directiva sobre las 22 entradas obligatorias y archivo a 20 años (Art. 2.2.4.6.13).
            </p>
          </div>

          <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-2.5">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Estándares 6.1.1 al 6.1.5: CUMPLE 100%
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-500/20 border border-blue-500/30 text-blue-200 text-xs font-mono">
              <FolderArchive className="w-4 h-4 text-blue-300" />
              Custodia a 20 Años: Dec. 1072 Art. 2.2.4.6.13
            </div>
            <button
              onClick={() => setActiveTab('procedure')}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold backdrop-blur-md transition-all shadow-sm flex items-center gap-2"
            >
              <FileText className="w-4 h-4 text-purple-300" />
              Ver Procedimiento PR-SGSST-VER-001 (18 Sec)
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="p-4 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Indicadores Totales</span>
            <BarChart3 className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-foreground">
            {totalIndicators}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
            {complianceRatePercent}% en meta
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">6.1.1 Estructura</span>
            <Layers className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-foreground">
            {structureIndicators.length}
          </div>
          <div className="text-[11px] text-muted-foreground font-medium">
            100% conformes
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">6.1.2 Proceso</span>
            <Activity className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-foreground">
            {processIndicators.length}
          </div>
          <div className="text-[11px] text-muted-foreground font-medium">
            Plan, Capacitación, Peligros
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">6.1.3 Resultado</span>
            <LineChart className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-foreground">
            {outcomeIndicators.length}
          </div>
          <div className="text-[11px] text-muted-foreground font-medium">
            Objetivos, ACPM, Siniestralidad
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">6.1.4 Auditoría</span>
            <ClipboardList className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-foreground">
            {latestAudit ? `${latestAudit.overallComplianceScorePercent}%` : 'N/A'}
          </div>
          <div className="text-[11px] text-muted-foreground font-medium">
            14 aspectos evaluados
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">6.1.5 Revisión Dir.</span>
            <Award className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-foreground truncate text-sm pt-1">
            {latestReview ? 'CONVENIENTE' : 'PENDIENTE'}
          </div>
          <div className="text-[11px] text-muted-foreground font-medium">
            22 entradas suscritas
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3">
        <button
          onClick={() => setActiveTab('structure')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'structure'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
              : 'bg-card hover:bg-muted text-muted-foreground hover:text-foreground border border-border/50'
          }`}
        >
          <Layers className="w-4 h-4" />
          6.1.1 Indicadores Estructura ({structureIndicators.length})
        </button>

        <button
          onClick={() => setActiveTab('process')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'process'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
              : 'bg-card hover:bg-muted text-muted-foreground hover:text-foreground border border-border/50'
          }`}
        >
          <Activity className="w-4 h-4" />
          6.1.2 Indicadores Proceso ({processIndicators.length})
        </button>

        <button
          onClick={() => setActiveTab('outcome')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'outcome'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
              : 'bg-card hover:bg-muted text-muted-foreground hover:text-foreground border border-border/50'
          }`}
        >
          <LineChart className="w-4 h-4" />
          6.1.3 Indicadores Resultado ({outcomeIndicators.length})
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'audit'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
              : 'bg-card hover:bg-muted text-muted-foreground hover:text-foreground border border-border/50'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          6.1.4 Auditoría Interna Anual ({verificationGlobalState.auditPrograms.length})
        </button>

        <button
          onClick={() => setActiveTab('management_review')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'management_review'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
              : 'bg-card hover:bg-muted text-muted-foreground hover:text-foreground border border-border/50'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          6.1.5 Revisión por la Dirección ({verificationGlobalState.managementReviews.length})
        </button>

        <button
          onClick={() => setActiveTab('procedure')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'procedure'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
              : 'bg-card hover:bg-muted text-muted-foreground hover:text-foreground border border-border/50'
          }`}
        >
          <FileText className="w-4 h-4" />
          PR-SGSST-VER-001 (18 Secciones)
        </button>
      </div>

      {/* TAB 1: INDICADORES DE ESTRUCTURA (6.1.1) */}
      {activeTab === 'structure' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card/60 p-4 rounded-xl border border-border/60">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-500" />
                Estándar 6.1.1: Indicadores que Evalúan la Estructura del SG-SST
              </h2>
              <p className="text-xs text-muted-foreground">
                Decreto 1072 de 2015 Artículo 2.2.4.6.20. Medición obligatoria de la disponibilidad de recursos, política, organización y responsabilidades.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setIsAddIndicatorModalOpen(true)}
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                Nueva Ficha Técnica
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {structureIndicators.map((ind) => (
              <div key={ind.id} className="p-4 rounded-xl border border-border/80 bg-card hover:shadow-md transition-all shadow-sm space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                      {ind.code}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getStatusBadge(ind.latestStatus)}`}>
                      {ind.latestStatus}
                    </span>
                  </div>

                  <h3 className="font-bold text-foreground text-sm leading-snug">{ind.name}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{ind.definition}</p>

                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/50 text-[11px] space-y-1">
                    <div className="text-muted-foreground"><strong>Fórmula:</strong> {ind.mathematicalFormula}</div>
                    <div className="text-muted-foreground"><strong>Fuente:</strong> {ind.sourceData}</div>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/50 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Valor Obtenido:</span>
                    <strong className="text-foreground text-sm">{ind.latestCalculatedValue}%</strong>
                    <span className="text-[10px] text-emerald-600 block font-medium">Meta: {ind.targetGoal}%</span>
                  </div>

                  <button
                    onClick={() => setSelectedIndicatorDetail(ind)}
                    className="px-3 py-1.5 rounded-lg bg-muted hover:bg-muted/80 text-foreground font-semibold text-xs flex items-center gap-1"
                  >
                    Ver Historial <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: INDICADORES DE PROCESO (6.1.2) */}
      {activeTab === 'process' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card/60 p-4 rounded-xl border border-border/60">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Activity className="w-5 h-5 text-amber-500" />
                Estándar 6.1.2: Indicadores que Evalúan el Proceso del SG-SST
              </h2>
              <p className="text-xs text-muted-foreground">
                Decreto 1072 de 2015 Artículo 2.2.4.6.21. Seguimiento periódico de avance del plan de trabajo, capacitación, inspecciones e intervención de peligros.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setIsAddIndicatorModalOpen(true)}
                className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                Nueva Ficha Técnica
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {processIndicators.map((ind) => (
              <div key={ind.id} className="p-4 rounded-xl border border-border/80 bg-card hover:shadow-md transition-all shadow-sm space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                      {ind.code}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getStatusBadge(ind.latestStatus)}`}>
                      {ind.latestStatus}
                    </span>
                  </div>

                  <h3 className="font-bold text-foreground text-sm leading-snug">{ind.name}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{ind.definition}</p>

                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/50 text-[11px] space-y-1">
                    <div className="text-muted-foreground"><strong>Fórmula:</strong> {ind.mathematicalFormula}</div>
                    <div className="text-muted-foreground"><strong>Periodicidad:</strong> {ind.periodicity}</div>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/50 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Última Medición:</span>
                    <strong className="text-foreground text-sm">{ind.latestCalculatedValue}%</strong>
                    <span className="text-[10px] text-emerald-600 block font-medium">Meta: &gt; {ind.targetGoal}%</span>
                  </div>

                  <button
                    onClick={() => setSelectedIndicatorDetail(ind)}
                    className="px-3 py-1.5 rounded-lg bg-muted hover:bg-muted/80 text-foreground font-semibold text-xs flex items-center gap-1"
                  >
                    Ver Mediciones <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: INDICADORES DE RESULTADO (6.1.3) */}
      {activeTab === 'outcome' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card/60 p-4 rounded-xl border border-border/60">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <LineChart className="w-5 h-5 text-emerald-500" />
                Estándar 6.1.3: Indicadores que Evalúan el Resultado del SG-SST
              </h2>
              <p className="text-xs text-muted-foreground">
                Decreto 1072 de 2015 Artículo 2.2.4.6.22. Medición del impacto: cumplimiento de objetivos, eficacia de ACPM y reducción de la siniestralidad.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setIsAddIndicatorModalOpen(true)}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                Nueva Ficha Técnica
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {outcomeIndicators.map((ind) => (
              <div key={ind.id} className="p-4 rounded-xl border border-border/80 bg-card hover:shadow-md transition-all shadow-sm space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      {ind.code}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getStatusBadge(ind.latestStatus)}`}>
                      {ind.latestStatus}
                    </span>
                  </div>

                  <h3 className="font-bold text-foreground text-sm leading-snug">{ind.name}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{ind.definition}</p>

                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/50 text-[11px] space-y-1">
                    <div className="text-muted-foreground"><strong>Fórmula:</strong> {ind.mathematicalFormula}</div>
                    <div className="text-muted-foreground"><strong>Interpretación:</strong> {ind.interpretation}</div>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/50 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Resultado Fiscal:</span>
                    <strong className="text-foreground text-sm">
                      {ind.latestCalculatedValue} {ind.unitOfMeasurement === 'PORCENTAJE' ? '%' : ''}
                    </strong>
                    <span className="text-[10px] text-muted-foreground block">Meta: {ind.targetGoal}</span>
                  </div>

                  <button
                    onClick={() => setSelectedIndicatorDetail(ind)}
                    className="px-3 py-1.5 rounded-lg bg-muted hover:bg-muted/80 text-foreground font-semibold text-xs flex items-center gap-1"
                  >
                    Ver Análisis <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: AUDITORÍA INTERNA ANUAL (6.1.4) */}
      {activeTab === 'audit' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card/60 p-4 rounded-xl border border-border/60">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-indigo-500" />
                Estándar 6.1.4: Auditoría Interna Anual Planificada con el COPASST
              </h2>
              <p className="text-xs text-muted-foreground">
                Decreto 1072 Art. 2.2.4.6.29 y 2.2.4.6.30. Evaluación rigurosa de los 14 aspectos obligatorios con idoneidad, independencia y socialización en acta paritaria.
              </p>
            </div>
          </div>

          {/* Audit Programs Cards */}
          <div className="space-y-4">
            {verificationGlobalState.auditPrograms.map((audit) => (
              <div key={audit.id} className="p-5 rounded-xl border border-border/80 bg-card shadow-sm space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-border/60 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        {audit.consecutive}
                      </span>
                      <h3 className="font-bold text-foreground text-base">
                        Auditoría Interna de Cumplimiento SG-SST {audit.auditPeriodYear}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {audit.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Auditor Líder: <strong className="text-foreground">{audit.leadAuditorName}</strong> ({audit.leadAuditorQualification})
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">Calificación Global de Conformidad</div>
                    <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                      {audit.overallComplianceScorePercent}%
                    </div>
                  </div>
                </div>

                {/* Score breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-muted/20 p-3 rounded-lg border border-border/50 text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Conformes:</span>
                    <strong className="text-emerald-600 font-bold text-sm">
                      {audit.conformingCount} aspectos
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Oportunidades de Mejora:</span>
                    <strong className="text-amber-600 font-bold text-sm">
                      {audit.improvementCount} hallazgos
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">No Conformidades Menores:</span>
                    <strong className="text-rose-600 font-bold text-sm">
                      {audit.minorNcCount} hallazgos
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Socialización COPASST:</span>
                    <strong className="text-foreground text-xs">
                      {audit.socializedToCopasstDate || 'Pendiente'}
                    </strong>
                  </div>
                </div>

                {/* 14 Aspects Table Preview */}
                <div className="rounded-lg border border-border/60 overflow-hidden">
                  <div className="p-2.5 bg-muted/40 border-b border-border/60 text-xs font-bold text-foreground flex items-center justify-between">
                    <span>Evaluación de los 14 Aspectos del Artículo 2.2.4.6.30:</span>
                    <button
                      onClick={() => setSelectedAuditDetail(audit)}
                      className="text-indigo-600 hover:underline text-xs flex items-center gap-1"
                    >
                      Ver Informe Técnico Completo <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="divide-y divide-border/40 text-xs">
                    {audit.aspectEvaluations.slice(0, 5).map((asp) => (
                      <div key={asp.aspectId} className="p-2.5 flex items-center justify-between hover:bg-muted/20">
                        <div>
                          <span className="font-bold text-foreground">{asp.aspectId}. {asp.aspectTitle}</span>
                          <p className="text-[11px] text-muted-foreground">{asp.auditorComments}</p>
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card/60 p-4 rounded-xl border border-border/60">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-rose-500" />
                Estándar 6.1.5: Revisión Anual por la Alta Dirección Documentada en Actas
              </h2>
              <p className="text-xs text-muted-foreground">
                Decreto 1072 de 2015 Artículo 2.2.4.6.31. Análisis de las 22 entradas obligatorias, decisión sobre idoneidad del sistema y asignación de recursos.
              </p>
            </div>
          </div>

          {/* Management Review Cards */}
          <div className="space-y-4">
            {verificationGlobalState.managementReviews.map((rev) => (
              <div key={rev.id} className="p-5 rounded-xl border border-border/80 bg-card shadow-sm space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-border/60 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                        {rev.consecutive}
                      </span>
                      <h3 className="font-bold text-foreground text-base">
                        Revisión Anual del SG-SST — Periodo Fiscal {rev.reviewYear}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {rev.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Fecha: {rev.meetingDate} — Duración: {rev.meetingDurationHours} horas — Asistentes: {rev.attendeesCount} directivos
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">Dictamen de la Dirección</div>
                    <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                      {rev.overallSystemSuitability.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-muted/30 border border-border/50 text-xs space-y-2">
                  <div className="font-bold text-foreground uppercase tracking-wider text-[11px] flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    Decisiones Estratégicas y Presupuesto Aprobado para el Siguiente Periodo:
                  </div>
                  <p className="text-muted-foreground leading-relaxed italic">
                    &quot;{rev.strategicDirectivesSummary}&quot;
                  </p>
                  <div className="pt-2 border-t border-border/40 text-xs font-bold text-foreground">
                    Presupuesto oficial aprobado: ${rev.budgetApprovedNextYearCop.toLocaleString('es-CO')} COP
                  </div>
                </div>

                {/* Firmas Digitales */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                  <div className="p-3 rounded-lg border bg-card text-xs space-y-1">
                    <div className="text-muted-foreground font-semibold">Representante Legal:</div>
                    <div className="font-bold text-foreground">{rev.generalManagerName}</div>
                    <div className="text-[10px] text-emerald-600 font-mono">✓ Firmado {rev.digitalSignatures.generalManager.date}</div>
                  </div>

                  <div className="p-3 rounded-lg border bg-card text-xs space-y-1">
                    <div className="text-muted-foreground font-semibold">Líder del SG-SST:</div>
                    <div className="font-bold text-foreground">{rev.sstLeaderName}</div>
                    <div className="text-[10px] text-emerald-600 font-mono">✓ Firmado {rev.digitalSignatures.sstLeader.date}</div>
                  </div>

                  <div className="p-3 rounded-lg border bg-card text-xs space-y-1">
                    <div className="text-muted-foreground font-semibold">Presidente COPASST:</div>
                    <div className="font-bold text-foreground">{rev.copasstPresidentName}</div>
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
          <div className="p-6 rounded-xl border border-border bg-card shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border/60 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                    {verificationGlobalState.procedure.code}
                  </span>
                  <span className="text-xs font-bold text-muted-foreground">
                    Versión {verificationGlobalState.procedure.version} — Aprobado: {verificationGlobalState.procedure.approvalDate}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-foreground mt-1">
                  {verificationGlobalState.procedure.title}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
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

            {/* Panel de Firmas Tripartitas Digitales */}
            <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-500" />
                  Firmas Digitales Tripartitas de Validación Oficial
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Autenticación inalterable con Hash SHA256 (Decreto 1072 Art. 2.2.4.6.13)
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* Empleador */}
                <div className="p-3.5 rounded-lg border bg-card space-y-2">
                  <div className="text-[11px] font-bold text-muted-foreground uppercase">1. Representante Legal</div>
                  <div className="font-bold text-xs text-foreground">
                    {verificationGlobalState.procedure.digitalSignatures.employer.name}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {verificationGlobalState.procedure.digitalSignatures.employer.role}
                  </div>
                  {verificationGlobalState.procedure.digitalSignatures.employer.signed ? (
                    <div className="p-2 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono">
                      ✓ Firmado: {verificationGlobalState.procedure.digitalSignatures.employer.date}
                      <div className="truncate text-[9px] opacity-75">{verificationGlobalState.procedure.digitalSignatures.employer.signatureHash}</div>
                    </div>
                  ) : (
                    <button
                      onClick={() => approveVerificationProcedure('employer')}
                      className="w-full py-1.5 rounded bg-purple-600 text-white text-xs font-bold"
                    >
                      Firmar como Empleador
                    </button>
                  )}
                </div>

                {/* Líder SST */}
                <div className="p-3.5 rounded-lg border bg-card space-y-2">
                  <div className="text-[11px] font-bold text-muted-foreground uppercase">2. Líder del SG-SST</div>
                  <div className="font-bold text-xs text-foreground">
                    {verificationGlobalState.procedure.digitalSignatures.sstLeader.name}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {verificationGlobalState.procedure.digitalSignatures.sstLeader.license}
                  </div>
                  {verificationGlobalState.procedure.digitalSignatures.sstLeader.signed ? (
                    <div className="p-2 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono">
                      ✓ Firmado: {verificationGlobalState.procedure.digitalSignatures.sstLeader.date}
                      <div className="truncate text-[9px] opacity-75">{verificationGlobalState.procedure.digitalSignatures.sstLeader.signatureHash}</div>
                    </div>
                  ) : (
                    <button
                      onClick={() => approveVerificationProcedure('sstLeader')}
                      className="w-full py-1.5 rounded bg-purple-600 text-white text-xs font-bold"
                    >
                      Firmar como Líder SST
                    </button>
                  )}
                </div>

                {/* COPASST */}
                <div className="p-3.5 rounded-lg border bg-card space-y-2">
                  <div className="text-[11px] font-bold text-muted-foreground uppercase">3. Presidente del COPASST</div>
                  <div className="font-bold text-xs text-foreground">
                    {verificationGlobalState.procedure.digitalSignatures.copasstPresident.name}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {verificationGlobalState.procedure.digitalSignatures.copasstPresident.role}
                  </div>
                  {verificationGlobalState.procedure.digitalSignatures.copasstPresident.signed ? (
                    <div className="p-2 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono">
                      ✓ Firmado: {verificationGlobalState.procedure.digitalSignatures.copasstPresident.date}
                      <div className="truncate text-[9px] opacity-75">{verificationGlobalState.procedure.digitalSignatures.copasstPresident.signatureHash}</div>
                    </div>
                  ) : (
                    <button
                      onClick={() => approveVerificationProcedure('copasstPresident')}
                      className="w-full py-1.5 rounded bg-purple-600 text-white text-xs font-bold"
                    >
                      Firmar como COPASST
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Lista de las 18 Secciones */}
            <div className="space-y-3 pt-2">
              {verificationGlobalState.procedure.sections.map((sec) => (
                <div key={sec.id} className="p-4 rounded-xl border border-border/70 bg-card space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/50 px-2 py-0.5 rounded border border-purple-200 dark:border-purple-900">
                        Sección {sec.id}
                      </span>
                      <h4 className="font-bold text-foreground text-sm">{sec.title}</h4>
                    </div>

                    <div className="flex items-center gap-2">
                      {sec.isCustomized && (
                        <button
                          onClick={() => resetVerificationProcedureSectionToDefault(sec.id)}
                          className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground text-xs"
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
                        className="px-2.5 py-1 rounded-lg border border-border hover:bg-muted text-xs font-semibold text-foreground flex items-center gap-1"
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
                        className="w-full p-2.5 rounded-lg border border-purple-500 bg-background text-xs text-foreground focus:outline-none"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setEditingSectionId(null)}
                          className="px-3 py-1 rounded-lg border border-border text-xs font-semibold"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={() => {
                            updateVerificationProcedureSection(sec.id, editingSectionContent);
                            setEditingSectionId(null);
                          }}
                          className="px-3 py-1 rounded-lg bg-purple-600 text-white text-xs font-bold"
                        >
                          Guardar Cambios
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {sec.content}
                    </p>
                  )}

                  <div className="pt-2 border-t border-border/40 text-[10px] text-muted-foreground italic">
                    Base Legal: {sec.legalBasis}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETALLE DE INDICADOR */}
      {selectedIndicatorDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-xl rounded-2xl bg-card border border-border p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded border">
                  {selectedIndicatorDetail.code} ({selectedIndicatorDetail.category})
                </span>
                <h3 className="font-bold text-foreground text-base mt-1">{selectedIndicatorDetail.name}</h3>
              </div>
              <button onClick={() => setSelectedIndicatorDetail(null)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-muted/30 border space-y-1.5">
                <div><strong>Definición:</strong> {selectedIndicatorDetail.definition}</div>
                <div><strong>Fórmula:</strong> {selectedIndicatorDetail.mathematicalFormula}</div>
                <div><strong>Base Legal:</strong> {selectedIndicatorDetail.decreto1072Article}</div>
              </div>

              <div>
                <span className="font-bold text-foreground block text-[11px] mb-2 uppercase">Historial de Mediciones:</span>
                <div className="space-y-2">
                  {selectedIndicatorDetail.measurements.map((m, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg border bg-card flex items-center justify-between">
                      <div>
                        <div className="font-bold text-foreground">{m.period}</div>
                        <div className="text-[11px] text-muted-foreground">{m.analysisObservations}</div>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-sm text-foreground">{m.calculatedValue}%</span>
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
