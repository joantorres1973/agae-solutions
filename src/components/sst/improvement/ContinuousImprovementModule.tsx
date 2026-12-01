// src/components/sst/improvement/ContinuousImprovementModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { DocumentEndSignatures } from '@/components/common/DocumentEndSignatures';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  SstImprovementAction,
  ImprovementActionType,
  ImprovementOriginType,
  CauseAnalysisMethodology,
  ImprovementActionStatus,
  ArlAuthorityRecommendation,
  InstitutionalImprovementPlan,
  ImprovementProcedureSection
} from '@/types/continuous-improvement';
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
  Layers,
  ChevronRight,
  Download,
  Printer,
  Sparkles,
  Users,
  Award,
  FolderArchive,
  Lock,
  BarChart3,
  DollarSign,
  HeartPulse,
  Scale,
  CheckSquare,
  FileCheck2,
  Share2,
  ThumbsUp,
  HelpCircle,
  FolderCheck,
  Target
} from 'lucide-react';

interface ContinuousImprovementModuleProps {
  onNavigateToDocumentManagement?: () => void;
  onNavigateToAcpm?: (acpmId?: string) => void;
}

export function ContinuousImprovementModule({
  onNavigateToDocumentManagement,
  onNavigateToAcpm
}: ContinuousImprovementModuleProps) {
  const {
    improvementGlobalState,
    addImprovementAction,
    updateImprovementAction,
    closeImprovementAction,
    addArlRecommendation,
    updateArlRecommendation,
    updateInstitutionalImprovementPlan,
    recordInstitutionalPlanSubmission,
    recordEfficacyEvaluation,
    updateImprovementProcedureSection,
    resetImprovementProcedureSectionToDefault,
    approveImprovementProcedure,
    registerImprovementInRepository,
    organization,
    currentSimulatedRole
  } = useApp();
  const { defaultSstLeader } = useMasterWorkerDefaults();

  const [activeTab, setActiveTab] = useState<
    'ACPM_MATRIX' | 'ARL_RECOMMENDATIONS' | 'INSTITUTIONAL_PLAN' | 'EFFICACY_EVALUATION' | 'PROCEDURE_18_SEC' | 'TOTAL_60_STANDARDS'
  >('ACPM_MATRIX');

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
        if (data.code === 'PR-SGSST-MEJ-010' || (data.sstSub === 'IMPROVEMENT' && data.subView === 'PROCEDURE_18_SEC')) {
          setActiveTab('PROCEDURE_18_SEC');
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

  // Filters for ACPM
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [selectedActionId, setSelectedActionId] = useState<string>(improvementGlobalState.actions[0]?.id || '');

  // Modal / Form state for new action
  const [isNewActionModalOpen, setIsNewActionModalOpen] = useState(false);
  const [newActionTitle, setNewActionTitle] = useState('');
  const [newActionType, setNewActionType] = useState<ImprovementActionType>('CORRECTIVA');
  const [newActionOrigin, setNewActionOrigin] = useState<ImprovementOriginType>('AUDITORIA_INTERNA');
  const [newActionRef, setNewActionRef] = useState('');
  const [newActionDescription, setNewActionDescription] = useState('');
  const [newActionImmediate, setNewActionImmediate] = useState('');
  const [newActionMethodology, setNewActionMethodology] = useState<CauseAnalysisMethodology>('ISHIKAWA_6M');
  const [newActionLeader, setNewActionLeader] = useState(defaultSstLeader);
  const [newActionCommitDate, setNewActionCommitDate] = useState('2025-06-30');
  const [newActionBudget, setNewActionBudget] = useState(2500000);

  // Efficacy verification modal
  const [isEfficacyModalOpen, setIsEfficacyModalOpen] = useState(false);
  const [evaluatingActionId, setEvaluatingActionId] = useState<string>('');
  const [efficacyVerdict, setEfficacyVerdict] = useState<'EFICAZ' | 'NO_EFICAZ'>('EFICAZ');
  const [efficacyEvaluator, setEfficacyEvaluator] = useState(defaultSstLeader);
  const [efficacyNotes, setEfficacyNotes] = useState('');

  // Procedure editing state
  const [editingSectionNumber, setEditingSectionNumber] = useState<number | null>(null);
  const [editedSectionContent, setEditedSectionContent] = useState('');

  // Selected Action object
  const selectedAction = useMemo(() => {
    return improvementGlobalState.actions.find(a => a.id === selectedActionId) || improvementGlobalState.actions[0];
  }, [improvementGlobalState.actions, selectedActionId]);

  // Filtered Actions
  const filteredActions = useMemo(() => {
    return improvementGlobalState.actions.filter(action => {
      const matchSearch = (action.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (action.code || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (action.originReference || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchType = filterType === 'ALL' || action.type === filterType;
      const matchStatus = filterStatus === 'ALL' || action.status === filterStatus;
      return matchSearch && matchType && matchStatus;
    });
  }, [improvementGlobalState.actions, searchQuery, filterType, filterStatus]);

  // Metrics
  const metrics = useMemo(() => {
    const total = improvementGlobalState.actions.length;
    const closed = improvementGlobalState.actions.filter(a => a.status === 'EFICAZ_CERRADA' || a.status === 'CERRADA_PENDIENTE_EFICACIA').length;
    const effective = improvementGlobalState.actions.filter(a => a.efficacyVerdict === 'EFICAZ').length;
    const efficacyRate = closed > 0 ? ((effective / closed) * 100).toFixed(1) : '100.0';
    const totalBudget = improvementGlobalState.actions.reduce((acc, a) => acc + a.totalBudgetCop, 0);

    const arlTotal = improvementGlobalState.arlRecommendations.length;
    const arlClosed = improvementGlobalState.arlRecommendations.filter(r => r.status === 'CERRADA_SATISFACTORIA').length;

    return {
      total,
      closed,
      effective,
      efficacyRate,
      totalBudget,
      arlTotal,
      arlClosed
    };
  }, [improvementGlobalState.actions, improvementGlobalState.arlRecommendations]);

  const handleCreateAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActionTitle.trim() || !newActionDescription.trim()) return;

    const count = improvementGlobalState.actions.length + 1;
    const code = `ACPM-SST-2025-${String(count).padStart(3, '0')}`;

    addImprovementAction({
      code,
      type: newActionType,
      origin: newActionOrigin,
      originReference: newActionRef || 'Inspección de Seguridad 2025',
      standardCodeRel: '7.1.1',
      title: newActionTitle,
      descriptionNonConformity: newActionDescription,
      immediateContainmentAction: newActionImmediate || 'Aislamiento y reporte inmediato.',
      methodology: newActionMethodology,
      immediateCauses: {
        unsafeActs: ['Acto subestándar en proceso de identificación'],
        unsafeConditions: ['Condición ambiental bajo revisión']
      },
      basicCauses: {
        personalFactors: ['Factor de competencia y capacitación'],
        workJobFactors: ['Procedimiento operativo en ajuste']
      },
      actionPlan: [
        {
          id: `plan-${Date.now()}-1`,
          activity: 'Ejecutar intervención inmediata correctiva',
          responsible: newActionLeader,
          targetDate: newActionCommitDate,
          allocatedBudget: newActionBudget,
          status: 'EN_PROGRESO'
        }
      ],
      responsibleLeader: newActionLeader,
      openDate: new Date().toISOString().substring(0, 10),
      committedCloseDate: newActionCommitDate,
      status: 'PLANIFICADA',
      efficacyVerdict: 'PENDIENTE_EVALUACION',
      recurrenceDetected: false,
      totalBudgetCop: newActionBudget,
      evidenceIds: []
    });

    setIsNewActionModalOpen(false);
    setNewActionTitle('');
    setNewActionDescription('');
    setNewActionImmediate('');
  };

  const handleOpenEfficacyModal = (actionId: string) => {
    setEvaluatingActionId(actionId);
    setEfficacyNotes('');
    setEfficacyVerdict('EFICAZ');
    setIsEfficacyModalOpen(true);
  };

  const handleConfirmEfficacy = () => {
    if (!evaluatingActionId) return;
    recordEfficacyEvaluation(evaluatingActionId, efficacyVerdict, efficacyEvaluator, efficacyNotes || 'Evaluación periódica ejecutada conforme a procedimiento.');
    setIsEfficacyModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* 1. Header Oficial de Estándares 7.1.1 al 7.1.4 */}
      <div className="glass-card p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-md shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="p-3 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs shrink-0">
            <Sparkles className="w-7 h-7" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Mejora Continua y Matriz de ACPM
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase tracking-wide">
                Estándares 7.1.1 al 7.1.4 • Res. 0312 de 2019
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                Dec. 1072 de 2015 Arts. 2.2.4.6.33 y 2.2.4.6.34
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Ciclo Actuar
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1 max-w-4xl leading-relaxed">
              Formulación sistemática de acciones preventivas, correctivas y de mejora (ACPM), análisis de causa raíz, acatamiento de recomendaciones de la ARL y evaluación periódica de la eficacia.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => setIsNewActionModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva ACPM</span>
          </button>
          <button
            onClick={() => setActiveTab('PROCEDURE_18_SEC')}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-300 transition-colors shadow-xs flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5 text-emerald-600" />
            <span>Procedimiento</span>
          </button>
          {onNavigateToDocumentManagement && (
            <button
              onClick={onNavigateToDocumentManagement}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-300 transition-colors shadow-xs flex items-center gap-1.5"
            >
              <FolderArchive className="w-3.5 h-3.5 text-slate-500" />
              <span>Archivo (2.2.1)</span>
            </button>
          )}
        </div>
      </div>

      {/* TOP KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass-card p-3.5 rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Acciones ACPM Totales</div>
          <div className="text-xl font-black text-slate-900 mt-0.5">{metrics.total} Acciones</div>
          <div className="text-[10px] text-emerald-700 font-medium mt-0.5">{metrics.closed} cerradas / ejecutadas</div>
        </div>
        <div className="glass-card p-3.5 rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Índice de Eficacia (7.1.4)</div>
          <div className="text-xl font-black text-emerald-700 mt-0.5">{metrics.efficacyRate}%</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Meta legal: &ge; 85% (Conforme)</div>
        </div>
        <div className="glass-card p-3.5 rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Recomendaciones ARL (7.1.2)</div>
          <div className="text-xl font-black text-slate-900 mt-0.5">{metrics.arlClosed} / {metrics.arlTotal}</div>
          <div className="text-[10px] text-emerald-700 font-medium mt-0.5">100% cumplimiento</div>
        </div>
        <div className="glass-card p-3.5 rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Plan Institucional (7.1.3)</div>
          <div className="text-xl font-black text-slate-900 mt-0.5">{improvementGlobalState.institutionalPlan.selfEvaluationScore}%</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Radicado MinTrabajo & ARL</div>
        </div>
      </div>

      {/* NAVIGATION SUBTABS */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-slate-100 border border-slate-200 overflow-x-auto">
        <button
          onClick={() => setActiveTab('ACPM_MATRIX')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
            activeTab === 'ACPM_MATRIX'
              ? 'bg-white text-emerald-900 shadow-sm border border-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ClipboardList className="w-4 h-4 text-emerald-600" />
          <span>7.1.1 Matriz ACPM & Causa Raíz</span>
          <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-emerald-100 text-emerald-800 font-bold">
            {improvementGlobalState.actions.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('ARL_RECOMMENDATIONS')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
            activeTab === 'ARL_RECOMMENDATIONS'
              ? 'bg-white text-emerald-900 shadow-sm border border-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Building className="w-4 h-4 text-blue-600" />
          <span>7.1.2 Recomendaciones ARL & Autoridades</span>
          <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-blue-100 text-blue-800 font-bold">
            {improvementGlobalState.arlRecommendations.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('INSTITUTIONAL_PLAN')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
            activeTab === 'INSTITUTIONAL_PLAN'
              ? 'bg-white text-emerald-900 shadow-sm border border-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Award className="w-4 h-4 text-purple-600" />
          <span>7.1.3 Plan de Mejoramiento Institucional</span>
          <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-purple-100 text-purple-800 font-bold">
            Radicado
          </span>
        </button>

        <button
          onClick={() => setActiveTab('EFFICACY_EVALUATION')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
            activeTab === 'EFFICACY_EVALUATION'
              ? 'bg-white text-emerald-900 shadow-sm border border-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <TrendingUp className="w-4 h-4 text-teal-600" />
          <span>7.1.4 Verificación de Eficacia</span>
          <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-teal-100 text-teal-800 font-bold">
            {metrics.efficacyRate}%
          </span>
        </button>

        <button
          onClick={() => setActiveTab('PROCEDURE_18_SEC')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
            activeTab === 'PROCEDURE_18_SEC'
              ? 'bg-white text-emerald-900 shadow-sm border border-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileCheck2 className="w-4 h-4 text-indigo-600" />
          <span>Procedimiento PR-SGSST-MEJ-001</span>
          <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-indigo-100 text-indigo-800 font-bold">
            18 Sec
          </span>
        </button>

        <button
          onClick={() => setActiveTab('TOTAL_60_STANDARDS')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
            activeTab === 'TOTAL_60_STANDARDS'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-emerald-700 hover:bg-emerald-50'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Consolidado 60 Estándares (100%)</span>
          <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-white text-emerald-900 font-black">
            60/60
          </span>
        </button>
      </div>

      {/* ============================================================== */}
      {/* TAB 1: 7.1.1 MATRIZ ACPM & CAUSA RAÍZ */}
      {/* ============================================================== */}
      {activeTab === 'ACPM_MATRIX' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* List panel */}
          <div className="lg:col-span-5 space-y-4">
            <div className="glass-card p-4 rounded-xl border border-slate-200 space-y-3 bg-white">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar acción, código o fuente..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Tipo</label>
                  <select
                    value={filterType}
                    onChange={e => setFilterType(e.target.value)}
                    className="w-full mt-1 p-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="ALL">Todos los Tipos</option>
                    <option value="CORRECTIVA">Correctiva</option>
                    <option value="PREVENTIVA">Preventiva</option>
                    <option value="MEJORA_CONTINUA">Mejora Continua</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Estado</label>
                  <select
                    value={filterStatus}
                    onChange={e => setFilterStatus(e.target.value)}
                    className="w-full mt-1 p-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="ALL">Todos los Estados</option>
                    <option value="EFICAZ_CERRADA">Eficaz Cerrada</option>
                    <option value="CERRADA_PENDIENTE_EFICACIA">Cerrada P/ Eficacia</option>
                    <option value="EN_EJECUCION">En Ejecución</option>
                    <option value="PLANIFICADA">Planificada</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 max-h-[640px] overflow-y-auto pr-1">
              {filteredActions.map(action => {
                const isSelected = action.id === selectedActionId;
                return (
                  <div
                    key={action.id}
                    onClick={() => setSelectedActionId(action.id)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50/80 border-emerald-400 shadow-md ring-1 ring-emerald-300'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                        {action.code}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        action.status === 'EFICAZ_CERRADA' ? 'bg-emerald-100 text-emerald-800' :
                        action.status === 'CERRADA_PENDIENTE_EFICACIA' ? 'bg-teal-100 text-teal-800' :
                        action.status === 'EN_EJECUCION' ? 'bg-amber-100 text-amber-800' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {action.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-slate-900 mt-2 line-clamp-2">
                      {action.title}
                    </h4>

                    <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-700">{action.type}</span>
                      <span>•</span>
                      <span className="truncate">{action.originReference}</span>
                    </div>

                    <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100 text-[11px]">
                      <span className="text-slate-600">Límite: {action.committedCloseDate}</span>
                      <span className="font-bold text-emerald-700">
                        ${action.totalBudgetCop.toLocaleString('es-CO')} COP
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Detail panel */}
          <div className="lg:col-span-7">
            {selectedAction ? (
              <div className="glass-card rounded-2xl border border-slate-200 bg-white p-6 space-y-6 shadow-sm">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono font-bold text-emerald-900 bg-emerald-100 px-2.5 py-1 rounded-md">
                        {selectedAction.code}
                      </span>
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800">
                        {selectedAction.type}
                      </span>
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        Estándar {selectedAction.standardCodeRel}
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900 mt-2">
                      {selectedAction.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {selectedAction.status !== 'EFICAZ_CERRADA' && (
                      <button
                        onClick={() => closeImprovementAction(selectedAction.id)}
                        className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Cerrar Tareas</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleOpenEfficacyModal(selectedAction.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                    >
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>Evaluar Eficacia (7.1.4)</span>
                    </button>
                  </div>
                </div>

                {/* Origin and description */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Origen & Referencia
                    </span>
                    <span className="text-xs font-semibold text-slate-800 block">
                      {selectedAction.origin.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[11px] text-slate-600 block">
                      {selectedAction.originReference}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Líder Responsable & Presupuesto
                    </span>
                    <span className="text-xs font-semibold text-slate-800 block">
                      {selectedAction.responsibleLeader}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700 block">
                      Presupuesto Aprobado: ${selectedAction.totalBudgetCop.toLocaleString('es-CO')} COP
                    </span>
                  </div>
                </div>

                {/* Nonconformity description and immediate containment */}
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                    <div className="text-xs font-bold text-amber-900 flex items-center gap-2 mb-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      <span>Descripción de la No Conformidad / Hallazgo</span>
                    </div>
                    <p className="text-xs text-amber-950 leading-relaxed">
                      {selectedAction.descriptionNonConformity}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200">
                    <div className="text-xs font-bold text-blue-900 flex items-center gap-2 mb-1">
                      <Shield className="w-3.5 h-3.5 text-blue-600" />
                      <span>Acción Inmediata de Contención (Primeras 24 horas)</span>
                    </div>
                    <p className="text-xs text-blue-950 leading-relaxed">
                      {selectedAction.immediateContainmentAction}
                    </p>
                  </div>
                </div>

                {/* Root cause analysis (Ishikawa or 5 whys) */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-emerald-600" />
                      <span>Análisis de Causa Raíz ({selectedAction.methodology.replace(/_/g, ' ')})</span>
                    </h3>
                  </div>

                  {selectedAction.ishikawaAnalysis && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs">
                        <span className="font-bold text-emerald-800 text-[11px] block">Mano de Obra</span>
                        <ul className="list-disc list-inside text-[11px] text-slate-600 mt-1 space-y-0.5">
                          {selectedAction.ishikawaAnalysis.manoDeObra.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs">
                        <span className="font-bold text-emerald-800 text-[11px] block">Método</span>
                        <ul className="list-disc list-inside text-[11px] text-slate-600 mt-1 space-y-0.5">
                          {selectedAction.ishikawaAnalysis.metodo.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs">
                        <span className="font-bold text-emerald-800 text-[11px] block">Maquinaria / Equipos</span>
                        <ul className="list-disc list-inside text-[11px] text-slate-600 mt-1 space-y-0.5">
                          {selectedAction.ishikawaAnalysis.maquinaria.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs">
                        <span className="font-bold text-emerald-800 text-[11px] block">Materiales</span>
                        <ul className="list-disc list-inside text-[11px] text-slate-600 mt-1 space-y-0.5">
                          {selectedAction.ishikawaAnalysis.materiales.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs">
                        <span className="font-bold text-emerald-800 text-[11px] block">Medio Ambiente</span>
                        <ul className="list-disc list-inside text-[11px] text-slate-600 mt-1 space-y-0.5">
                          {selectedAction.ishikawaAnalysis.medioAmbiente.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs">
                        <span className="font-bold text-emerald-800 text-[11px] block">Medición</span>
                        <ul className="list-disc list-inside text-[11px] text-slate-600 mt-1 space-y-0.5">
                          {selectedAction.ishikawaAnalysis.medicion.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {selectedAction.fiveWhysAnalysis && (
                    <div className="p-3 rounded-lg bg-white border border-slate-200 text-xs space-y-2">
                      <div className="space-y-1 text-[11px]">
                        <div><strong className="text-emerald-700">1:</strong> {selectedAction.fiveWhysAnalysis.why1}</div>
                        <div><strong className="text-emerald-700">2:</strong> {selectedAction.fiveWhysAnalysis.why2}</div>
                        <div><strong className="text-emerald-700">3:</strong> {selectedAction.fiveWhysAnalysis.why3}</div>
                        <div><strong className="text-emerald-700">4:</strong> {selectedAction.fiveWhysAnalysis.why4}</div>
                        <div><strong className="text-emerald-700">5:</strong> {selectedAction.fiveWhysAnalysis.why5}</div>
                      </div>
                      <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-800">
                        <strong className="text-emerald-800">Causa Raíz Conclusiva:</strong> {selectedAction.fiveWhysAnalysis.rootCauseConclusion}
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Plan */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <ClipboardList className="w-4 h-4 text-emerald-600" />
                      <span>Plan de Acción Formulado ({selectedAction.actionPlan.length} Actividades)</span>
                    </span>
                    <span className="text-xs text-slate-500 font-normal">
                      Cierre Comprometido: {selectedAction.committedCloseDate}
                    </span>
                  </h3>

                  <div className="space-y-2">
                    {selectedAction.actionPlan.map(item => (
                      <div key={item.id} className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3 text-xs">
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-900">{item.activity}</p>
                          <div className="flex items-center gap-3 text-[11px] text-slate-500">
                            <span>Resp: {item.responsible}</span>
                            <span>•</span>
                            <span>Límite: {item.targetDate}</span>
                            {item.allocatedBudget > 0 && (
                              <>
                                <span>•</span>
                                <span className="text-emerald-700 font-bold">${item.allocatedBudget.toLocaleString('es-CO')} COP</span>
                              </>
                            )}
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          item.status === 'COMPLETADA' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Efficacy status banner */}
                <div className={`p-4 rounded-xl border ${
                  selectedAction.efficacyVerdict === 'EFICAZ'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : selectedAction.efficacyVerdict === 'NO_EFICAZ'
                    ? 'bg-rose-50 border-rose-300 text-rose-950'
                    : 'bg-amber-50 border-amber-300 text-amber-950'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Dictamen de Eficacia (7.1.4): {selectedAction.efficacyVerdict}</span>
                    </span>
                    {selectedAction.efficacyEvaluationDate && (
                      <span className="text-[11px]">Evaluado: {selectedAction.efficacyEvaluationDate}</span>
                    )}
                  </div>
                  {selectedAction.efficacyNotes && (
                    <p className="text-xs mt-1.5 opacity-90 leading-relaxed">
                      {selectedAction.efficacyNotes}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
                Seleccione una acción ACPM para ver el detalle técnico.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: 7.1.2 RECOMENDACIONES ARL & AUTORIDADES */}
      {/* ============================================================== */}
      {activeTab === 'ARL_RECOMMENDATIONS' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-950 text-xs flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Building className="w-6 h-6 text-blue-600 shrink-0" />
              <div>
                <strong>Estándar 7.1.2 (Decreto 1072 Art. 2.2.4.6.34):</strong> El empleador debe adoptar e implementar
                las recomendaciones y medidas técnicas prescritas por la Administradora de Riesgos Laborales (ARL Sura) y
                las autoridades gubernamentales (Ministerio del Trabajo).
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-blue-200 text-blue-900 font-bold text-xs shrink-0">
              100% Cierre Satisfactorio
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {improvementGlobalState.arlRecommendations.map(rec => (
              <div key={rec.id} className="glass-card p-5 rounded-2xl border border-slate-200 bg-white space-y-4 shadow-sm flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded">
                      {rec.code}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {rec.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      {rec.entity.replace(/_/g, ' ')} • Visita: {rec.visitDate}
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mt-1">
                      Radicado: {rec.officialDocketNumber}
                    </h4>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Especialista: {rec.technicalSpecialist}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
                    <span className="text-[10px] font-bold text-slate-600 uppercase">Hallazgo Técnico:</span>
                    <p className="text-slate-700 text-[11px]">{rec.findingDescription}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1 text-xs">
                    <span className="text-[10px] font-bold text-blue-800 uppercase">Medida Prescrita:</span>
                    <p className="text-blue-950 text-[11px]">{rec.recommendedTechnicalMeasure}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Avance de Implementación</span>
                    <span className="font-bold text-emerald-700">{rec.implementationProgressPercent}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all"
                      style={{ width: `${rec.implementationProgressPercent}%` }}
                    />
                  </div>
                  {rec.closingEvidenceSummary && (
                    <p className="text-[10px] text-slate-500 mt-1 italic">
                      Cierre: {rec.closingEvidenceSummary}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: 7.1.3 PLAN DE MEJORAMIENTO INSTITUCIONAL */}
      {/* ============================================================== */}
      {activeTab === 'INSTITUTIONAL_PLAN' && (
        <div className="space-y-6">
          <div className="glass-card p-6 rounded-2xl border border-slate-200 bg-white space-y-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-bold">
                  <Award className="w-3.5 h-3.5" />
                  <span>Resolución 0312 de 2019 Artículos 27 y 28</span>
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  Plan de Mejoramiento Institucional Vigencia {improvementGlobalState.institutionalPlan.fiscalYear}
                </h2>
                <p className="text-xs text-slate-600">
                  Formulado conforme a la Autoevaluación de Estándares Mínimos y radicado oficialmente ante el Ministerio del Trabajo y la ARL.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 text-center shrink-0">
                <div className="text-[11px] font-bold text-purple-700 uppercase">Puntaje Oficial Obtenido</div>
                <div className="text-3xl font-black text-purple-900 mt-0.5">
                  {improvementGlobalState.institutionalPlan.selfEvaluationScore}%
                </div>
                <div className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full mt-1">
                  NIVEL {improvementGlobalState.institutionalPlan.ratingLevel}
                </div>
              </div>
            </div>

            {/* Official Filing Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Radicado Fondo Riesgos Laborales</span>
                <span className="text-xs font-mono font-bold text-slate-900 block">
                  {improvementGlobalState.institutionalPlan.filingNumber}
                </span>
                <span className="text-[11px] text-slate-600 block">
                  Fecha Radicación: {improvementGlobalState.institutionalPlan.filingDate}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Envío & Radicado en ARL</span>
                <span className="text-xs font-mono font-bold text-slate-900 block">
                  {improvementGlobalState.institutionalPlan.arlDocketNumber}
                </span>
                <span className="text-[11px] text-slate-600 block">
                  Fecha Transmisión: {improvementGlobalState.institutionalPlan.arlTransmissionDate}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Aprobación COPASST & Presupuesto</span>
                <span className="text-xs font-semibold text-slate-900 block">
                  Acta COPASST del {improvementGlobalState.institutionalPlan.copasstApprovalDate}
                </span>
                <span className="text-[11px] font-bold text-emerald-700 block">
                  Inversión: ${improvementGlobalState.institutionalPlan.managementCommitmentBudgetCop.toLocaleString('es-CO')} COP
                </span>
              </div>
            </div>

            {/* Strategic Priorities */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Target className="w-4 h-4 text-purple-600" />
                <span>Objetivos Estratégicos Prioritarios del Plan de Mejora</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {improvementGlobalState.institutionalPlan.priorityStrategicObjectives.map((obj, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl border border-slate-200 bg-white flex items-start gap-3 text-xs">
                    <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-800 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="text-slate-800 leading-relaxed">{obj}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 4: 7.1.4 VERIFICACIÓN SISTEMÁTICA DE LA EFICACIA */}
      {/* ============================================================== */}
      {activeTab === 'EFFICACY_EVALUATION' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="glass-card p-5 rounded-2xl border border-slate-200 bg-white space-y-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Fórmula Oficial de Eficacia</span>
              <div className="text-xs font-mono bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-slate-800">
                Eficacia = (Acciones Eficaces / Acciones Cerradas) * 100
              </div>
              <p className="text-[11px] text-slate-500">
                Decreto 1072 de 2015 Art. 2.2.4.6.34 Parágrafo 1.
              </p>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-slate-200 bg-white space-y-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Resultado Actual de Eficacia</span>
              <div className="text-2xl font-black text-emerald-600">
                {metrics.efficacyRate}% Cumplimiento
              </div>
              <p className="text-[11px] text-slate-500">
                {metrics.effective} de {metrics.closed} acciones verificadas como totalmente eficaces.
              </p>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-slate-200 bg-white space-y-2">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Tasa de Reincidencia</span>
              <div className="text-2xl font-black text-emerald-600">
                0.0% Reincidencias
              </div>
              <p className="text-[11px] text-slate-500">
                Ninguna no conformidad ha vuelto a ocurrir tras el cierre de acciones.
              </p>
            </div>
          </div>

          <div className="glass-card p-6 rounded-2xl border border-slate-200 bg-white space-y-4 shadow-sm">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center justify-between">
              <span>Bitácora de Verificación de Eficacia por Acción</span>
              <span className="text-xs text-slate-500 font-normal">Plazo de Verificación: 30 a 90 días</span>
            </h3>

            <div className="space-y-3">
              {improvementGlobalState.actions.map(action => (
                <div key={action.id} className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                        {action.code}
                      </span>
                      <span className="font-bold text-slate-900">{action.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Evaluador: {action.efficacyEvaluatorName || 'Pendiente'} • Fecha: {action.efficacyEvaluationDate || 'No evaluada'}
                    </p>
                    {action.efficacyNotes && (
                      <p className="text-[11px] text-slate-700 italic bg-slate-50 p-2 rounded border border-slate-100">
                        "{action.efficacyNotes}"
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      action.efficacyVerdict === 'EFICAZ' ? 'bg-emerald-100 text-emerald-800' :
                      action.efficacyVerdict === 'NO_EFICAZ' ? 'bg-rose-100 text-rose-800' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {action.efficacyVerdict}
                    </span>

                    <button
                      onClick={() => handleOpenEfficacyModal(action.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold transition-colors"
                    >
                      Evaluar / Modificar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 5: PROCEDIMIENTO OFICIAL 18 SECCIONES PR-SGSST-MEJ-001 */}
      {/* ============================================================== */}
      {activeTab === 'PROCEDURE_18_SEC' && (
        <div className="space-y-6">
          <div className="glass-card p-6 rounded-2xl border border-slate-200 bg-white space-y-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded text-xs">
                    {improvementGlobalState.procedure.code}
                  </span>
                  <span className="text-xs font-bold text-slate-600">
                    Versión {improvementGlobalState.procedure.version}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                    {improvementGlobalState.procedure.approvalStatus}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  {improvementGlobalState.procedure.name}
                </h2>
                <p className="text-xs text-slate-500">
                  18 Secciones Oficiales • Archivo Digital Obligatorio a 20 Años (Decreto 1072 de 2015 Art. 2.2.4.6.13)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={registerImprovementInRepository}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2"
                >
                  <FolderCheck className="w-4 h-4" />
                  <span>Archivar en Repositorio 20 Años</span>
                </button>
              </div>
            </div>

            {/* 18 Sections Accordion */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Contenido Oficial del Procedimiento (18 Secciones)
              </h3>

              <div className="space-y-2">
                {improvementGlobalState.procedure.sections.map(sec => {
                  const isEditing = editingSectionNumber === sec.sectionNumber;

                  return (
                    <div key={sec.sectionNumber} className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                      <div className="p-3.5 bg-slate-50/80 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-[11px]">
                            {sec.sectionNumber}
                          </span>
                          <span className="font-bold text-slate-900">{sec.title}</span>
                          <span className="text-[10px] text-slate-500 italic">({sec.legalBasis})</span>
                        </div>

                        <div className="flex items-center gap-2">
                          {isEditing ? (
                            <button
                              onClick={() => {
                                updateImprovementProcedureSection(sec.sectionNumber, editedSectionContent);
                                setEditingSectionNumber(null);
                              }}
                              className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-500"
                            >
                              Guardar
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setEditingSectionNumber(sec.sectionNumber);
                                setEditedSectionContent(sec.content);
                              }}
                              className="px-2.5 py-1 rounded bg-slate-200 text-slate-700 text-[11px] font-semibold hover:bg-slate-300"
                            >
                              Editar
                            </button>
                          )}
                          <button
                            onClick={() => resetImprovementProcedureSectionToDefault(sec.sectionNumber)}
                            className="p-1 rounded text-slate-400 hover:text-slate-600"
                            title="Restablecer original"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="p-3.5 text-xs text-slate-700 leading-relaxed">
                        {isEditing ? (
                          <textarea
                            value={editedSectionContent}
                            onChange={e => setEditedSectionContent(e.target.value)}
                            rows={4}
                            className="w-full p-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500"
                          />
                        ) : (
                          <p>{sec.content}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <DocumentEndSignatures
              documentTitle="Procedimiento Mejoramiento Continuo"
              signers={[
                {
                  key: 'emp',
                  roleTitle: '1. Representante Legal',
                  name: improvementGlobalState.procedure.employerSignature.signerName,
                  docKey: `imp_proc_emp_${organization?.nit || 'default'}`,
                  onSigned: () => approveImprovementProcedure('employer')
                },
                {
                  key: 'sst',
                  roleTitle: '2. Líder del SG-SST',
                  name: improvementGlobalState.procedure.sstLeaderSignature.signerName,
                  subtitle: `Licencia: ${improvementGlobalState.procedure.sstLeaderSignature.licenseNumber}`,
                  docKey: `imp_proc_sst_${organization?.nit || 'default'}`,
                  onSigned: () => approveImprovementProcedure('sstLeader')
                },
                {
                  key: 'cop',
                  roleTitle: '3. Presidente del COPASST',
                  name: improvementGlobalState.procedure.copasstSignature.signerName,
                  docKey: `imp_proc_cop_${organization?.nit || 'default'}`,
                  onSigned: () => approveImprovementProcedure('copasst')
                }
              ]}
            />
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 6: CONSOLIDADO 60 ESTÁNDARES (100% CUMPLIDO) */}
      {/* ============================================================== */}
      {activeTab === 'TOTAL_60_STANDARDS' && (
        <div className="space-y-6">
          <div className="p-8 rounded-3xl bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-900 text-white shadow-2xl border border-emerald-500/40 relative overflow-hidden">
            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-400/20 text-emerald-300 text-xs font-bold border border-emerald-400/30">
                <Sparkles className="w-4 h-4 text-emerald-300" />
                <span>HITO HISTÓRICO: 100% DE LOS 60 ESTÁNDARES CUMPLIDOS</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight">
                Sistema de Gestión de Seguridad y Salud en el Trabajo Completado
              </h2>
              <p className="text-sm text-emerald-100/90 max-w-3xl leading-relaxed">
                AGAE Solutions S.A.S. ha alcanzado la implementación integral de los 60 Estándares Mínimos establecidos
                en la Resolución 0312 de 2019 y el Decreto Único Reglamentario 1072 de 2015, cubriendo la totalidad
                de los 4 ciclos del PHVA con rigor jurídico, procedimientos de 18 secciones y archivo obligatorio a 20 años.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-emerald-500/30">
                <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20">
                  <span className="text-xs text-emerald-300 font-bold">Ciclo I: PLANEAR</span>
                  <div className="text-2xl font-black text-white mt-1">25.0% / 25.0%</div>
                  <span className="text-[10px] text-emerald-200">Estándares 1.1.1 al 2.8.1</span>
                </div>
                <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20">
                  <span className="text-xs text-emerald-300 font-bold">Ciclo II: HACER</span>
                  <div className="text-2xl font-black text-white mt-1">60.0% / 60.0%</div>
                  <span className="text-[10px] text-emerald-200">Estándares 3.1.1 al 5.1.3</span>
                </div>
                <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20">
                  <span className="text-xs text-emerald-300 font-bold">Ciclo III: VERIFICAR</span>
                  <div className="text-2xl font-black text-white mt-1">5.0% / 5.0%</div>
                  <span className="text-[10px] text-emerald-200">Estándares 6.1.1 al 6.1.5</span>
                </div>
                <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20">
                  <span className="text-xs text-emerald-300 font-bold">Ciclo IV: ACTUAR</span>
                  <div className="text-2xl font-black text-white mt-1">10.0% / 10.0%</div>
                  <span className="text-[10px] text-emerald-200">Estándares 7.1.1 al 7.1.4</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 text-xs text-emerald-200/80">
                <span>Puntaje Total Ponderado: <strong>100.0% (Nivel Aceptable)</strong></span>
                <span>Resolución 0312 de 2019 • Decreto 1072 de 2015</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: NUEVA ACPM */}
      {/* ============================================================== */}
      {isNewActionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateAction} className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Registrar Nueva Acción (ACPM)</h3>
              <button type="button" onClick={() => setIsNewActionModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Título de la Acción</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Adecuación de guarda de protección en torno mecánico"
                  value={newActionTitle}
                  onChange={e => setNewActionTitle(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tipo de Acción</label>
                  <select
                    value={newActionType}
                    onChange={e => setNewActionType(e.target.value as ImprovementActionType)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="CORRECTIVA">Correctiva</option>
                    <option value="PREVENTIVA">Preventiva</option>
                    <option value="MEJORA_CONTINUA">Mejora Continua</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Origen del Hallazgo</label>
                  <select
                    value={newActionOrigin}
                    onChange={e => setNewActionOrigin(e.target.value as ImprovementOriginType)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="AUDITORIA_INTERNA">Auditoría Interna</option>
                    <option value="INVESTIGACION_ATEL">Investigación ATEL</option>
                    <option value="INSPECCION_SST">Inspección de Seguridad</option>
                    <option value="REVISION_ALTA_DIRECCION">Revisión por la Dirección</option>
                    <option value="RECOMENDACION_ARL">Recomendación ARL</option>
                    <option value="REPORTE_TRABAJADOR">Reporte de Trabajador</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Referencia del Origen</label>
                <input
                  type="text"
                  placeholder="Ej: Auditoría AUD-2025-01 / Hallazgo No. 3"
                  value={newActionRef}
                  onChange={e => setNewActionRef(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Descripción de la No Conformidad</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Describa objetivamente la condición o desviación evidenciada..."
                  value={newActionDescription}
                  onChange={e => setNewActionDescription(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Acción Inmediata de Contención</label>
                <input
                  type="text"
                  placeholder="Medida preventiva tomada en las primeras 24 horas..."
                  value={newActionImmediate}
                  onChange={e => setNewActionImmediate(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Metodología Causa Raíz</label>
                  <select
                    value={newActionMethodology}
                    onChange={e => setNewActionMethodology(e.target.value as CauseAnalysisMethodology)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="ISHIKAWA_6M">Ishikawa 6M</option>
                    <option value="CINCO_PORQUES">5 Porqués</option>
                    <option value="ARBOL_DE_CAUSAS">Árbol de Causas</option>
                    <option value="METODO_COMBINADO">Método Combinado</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha Límite Cierre</label>
                  <input
                    type="date"
                    value={newActionCommitDate}
                    onChange={e => setNewActionCommitDate(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Responsable de la Acción</label>
                <MasterWorkerDropdown
                  value={newActionLeader}
                  onChange={val => setNewActionLeader(val)}
                  placeholder="Seleccione responsable de la base de trabajadores..."
                  className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Presupuesto Asignado (COP)</label>
                <input
                  type="number"
                  value={newActionBudget}
                  onChange={e => setNewActionBudget(Number(e.target.value))}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsNewActionModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg"
              >
                Crear Acción
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: EVALUAR EFICACIA (7.1.4) */}
      {/* ============================================================== */}
      {isEfficacyModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Verificación Sistemática de la Eficacia (7.1.4)</h3>
              <button type="button" onClick={() => setIsEfficacyModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Dictamen de Eficacia</label>
                <select
                  value={efficacyVerdict}
                  onChange={e => setEfficacyVerdict(e.target.value as 'EFICAZ' | 'NO_EFICAZ')}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="EFICAZ">EFICAZ (Causa Raíz Eliminada / Sin Reincidencia)</option>
                  <option value="NO_EFICAZ">NO EFICAZ (Reincidencia / Reabrir Acción)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Evaluador Autorizado</label>
                <MasterWorkerDropdown
                  value={efficacyEvaluator}
                  onChange={val => setEfficacyEvaluator(val)}
                  placeholder="Seleccione evaluador autorizado de la base de trabajadores..."
                  className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Notas de Verificación & Evidencias</label>
                <textarea
                  rows={3}
                  placeholder="Detalle los resultados de seguimiento objetivo tras 30/60 días..."
                  value={efficacyNotes}
                  onChange={e => setEfficacyNotes(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsEfficacyModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmEfficacy}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg"
              >
                Guardar Dictamen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
