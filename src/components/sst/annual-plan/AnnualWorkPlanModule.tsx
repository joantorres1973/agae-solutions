// src/components/sst/annual-plan/AnnualWorkPlanModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import {
  AnnualPlanCategory,
  AnnualPlanActivityItem,
  MonthScheduleItem,
  ActivityExecutionStatus,
  ActivityPeriodicity,
  LegalRequirementType
} from '@/types/annual-work-plan';
import {
  ANNUAL_PLAN_CATEGORY_INFO,
  MONTH_NAMES,
  MONTH_SHORT_NAMES,
  generateMonthlyOccurrences
} from '@/lib/annual-work-plan-mock';
import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Plus,
  Search,
  Filter,
  FileText,
  Download,
  Printer,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  Layers,
  Building,
  UserCheck,
  Check,
  RotateCcw,
  Eye,
  Edit,
  Trash2,
  Copy,
  FolderArchive,
  BarChart3,
  Flame,
  Award,
  Users,
  AlertCircle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Info
} from 'lucide-react';

interface AnnualWorkPlanModuleProps {
  onNavigateToDocumentManagement?: () => void;
  onNavigateToModule?: (moduleKey: string) => void;
}

export const AnnualWorkPlanModule: React.FC<AnnualWorkPlanModuleProps> = ({
  onNavigateToDocumentManagement,
  onNavigateToModule
}) => {
  const {
    annualWorkPlanDocument,
    annualPlanMetrics,
    addAnnualPlanActivity,
    updateAnnualPlanActivity,
    duplicateAnnualPlanActivity,
    deactivateAnnualPlanActivity,
    reactivateAnnualPlanActivity,
    recordActivityOccurrenceExecution,
    reprogramActivityOccurrence,
    approveAnnualWorkPlan,
    resetAnnualWorkPlanToDefault,
    registerAnnualPlanInRepository,
    currentSimulatedRole
  } = useApp();

  // Navigation tab
  const [activeTab, setActiveTab] = useState<
    'CRONOGRAMA' | 'DASHBOARD' | 'ALERTAS' | 'APROBACION' | 'VINCULACION'
  >('CRONOGRAMA');

  // Filters for Cronograma
  const [selectedQuarter, setSelectedQuarter] = useState<'ALL' | 'Q1' | 'Q2' | 'Q3' | 'Q4' | number>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedRequirementType, setSelectedRequirementType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnlyActive, setShowOnlyActive] = useState(true);

  // Modals state
  const [showAddActivityModal, setShowAddActivityModal] = useState(false);
  const [editingActivity, setEditingActivity] = useState<AnnualPlanActivityItem | null>(null);

  // Execution modal state
  const [executionModalState, setExecutionModalState] = useState<{
    isOpen: boolean;
    activityId: string;
    activityTitle: string;
    month: number;
    occurrence: MonthScheduleItem | null;
  }>({
    isOpen: false,
    activityId: '',
    activityTitle: '',
    month: 1,
    occurrence: null
  });

  const [execStatus, setExecStatus] = useState<ActivityExecutionStatus>('CUMPLIDA_VERIFICADA');
  const [execDate, setExecDate] = useState(new Date().toISOString().substring(0, 10));
  const [execResponsible, setExecResponsible] = useState('Ing. Marcela Rincón Ortiz (Líder SG-SST)');
  const [execDescription, setExecDescription] = useState('');
  const [execEvidenceFile, setExecEvidenceFile] = useState('');
  const [execObservations, setExecObservations] = useState('');

  // Reprogram modal state
  const [reprogramModalState, setReprogramModalState] = useState<{
    isOpen: boolean;
    activityId: string;
    month: number;
    currentDate: string;
  }>({
    isOpen: false,
    activityId: '',
    month: 1,
    currentDate: ''
  });
  const [reprogramNewDate, setReprogramNewDate] = useState('');
  const [reprogramReason, setReprogramReason] = useState('');

  // Deactivate modal state
  const [deactivateModalState, setDeactivateModalState] = useState<{
    isOpen: boolean;
    activity: AnnualPlanActivityItem | null;
  }>({
    isOpen: false,
    activity: null
  });
  const [deactivateReason, setDeactivateReason] = useState('');

  // Form state for creating / editing activity
  const [formCategory, setFormCategory] = useState<AnnualPlanCategory>('ORGANIZACION_ADMINISTRACION');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formObjective, setFormObjective] = useState('');
  const [formLegalBasis, setFormLegalBasis] = useState('Decreto 1072 de 2015 Art. 2.2.4.6.8 num 7');
  const [formReqType, setFormReqType] = useState<LegalRequirementType>('OBLIGACION_LEGAL');
  const [formPeriodicity, setFormPeriodicity] = useState<ActivityPeriodicity>('MENSUAL');
  const [formPrimaryResp, setFormPrimaryResp] = useState('Ing. Marcela Rincón Ortiz (Líder SG-SST)');
  const [formSupportResp, setFormSupportResp] = useState('Lic. Fernando Ortiz Salazar (Gerente General)');
  const [formMonths, setFormMonths] = useState<number[]>([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const [formMethodology, setFormMethodology] = useState('');
  const [formResourceHuman, setFormResourceHuman] = useState('Líder SG-SST');
  const [formResourceTech, setFormResourceTech] = useState('Plataforma AGAE');
  const [formResourceFin, setFormResourceFin] = useState(500000);
  const [formExpectedEvidences, setFormExpectedEvidences] = useState('');
  const [formVerificationCriterion, setFormVerificationCriterion] = useState('');
  const [formPriority, setFormPriority] = useState<'ALTA' | 'MEDIA' | 'BAJA'>('ALTA');

  // Month range based on quarter selection
  const visibleMonthIndices = useMemo(() => {
    if (selectedQuarter === 'ALL') return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    if (selectedQuarter === 'Q1') return [1, 2, 3];
    if (selectedQuarter === 'Q2') return [4, 5, 6];
    if (selectedQuarter === 'Q3') return [7, 8, 9];
    if (selectedQuarter === 'Q4') return [10, 11, 12];
    if (typeof selectedQuarter === 'number') return [selectedQuarter];
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  }, [selectedQuarter]);

  // Filtered activities list
  const filteredActivities = useMemo(() => {
    return annualWorkPlanDocument.activities.filter(act => {
      if (showOnlyActive && !act.isActive) return false;
      if (selectedCategory !== 'ALL' && act.category !== selectedCategory) return false;
      if (selectedRequirementType !== 'ALL' && act.requirementType !== selectedRequirementType) return false;

      if (selectedStatus !== 'ALL') {
        const hasMatchingOccurrence = act.monthlyOccurrences.some(occ => occ.status === selectedStatus);
        if (!hasMatchingOccurrence) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesCode = act.code.toLowerCase().includes(q);
        const matchesTitle = act.title.toLowerCase().includes(q);
        const matchesDesc = act.description.toLowerCase().includes(q);
        const matchesResp = act.primaryResponsible.toLowerCase().includes(q);
        const matchesLegal = act.legalBasis.toLowerCase().includes(q);
        if (!matchesCode && !matchesTitle && !matchesDesc && !matchesResp && !matchesLegal) return false;
      }

      return true;
    });
  }, [
    annualWorkPlanDocument.activities,
    showOnlyActive,
    selectedCategory,
    selectedRequirementType,
    selectedStatus,
    searchQuery
  ]);

  // Handle open add modal
  const handleOpenAddModal = () => {
    setEditingActivity(null);
    setFormCategory('ORGANIZACION_ADMINISTRACION');
    setFormTitle('');
    setFormDescription('');
    setFormObjective('');
    setFormLegalBasis('Decreto 1072 de 2015 Art. 2.2.4.6.8 num 7');
    setFormReqType('OBLIGACION_LEGAL');
    setFormPeriodicity('MENSUAL');
    setFormPrimaryResp('Ing. Marcela Rincón Ortiz (Líder SG-SST)');
    setFormSupportResp('Lic. Fernando Ortiz Salazar (Representante Legal)');
    setFormMonths([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    setFormMethodology('Procedimiento operativo con listas de verificación y registro documental.');
    setFormResourceHuman('Líder SG-SST');
    setFormResourceTech('Plataforma Digital AGAE');
    setFormResourceFin(500000);
    setFormExpectedEvidences('Acta de ejecución, listado de asistencia y soporte documental.');
    setFormVerificationCriterion('100% de personal evaluado y acta firmada.');
    setFormPriority('ALTA');
    setShowAddActivityModal(true);
  };

  // Handle open edit modal
  const handleOpenEditModal = (activity: AnnualPlanActivityItem) => {
    setEditingActivity(activity);
    setFormCategory(activity.category);
    setFormTitle(activity.title);
    setFormDescription(activity.description);
    setFormObjective(activity.objective);
    setFormLegalBasis(activity.legalBasis);
    setFormReqType(activity.requirementType);
    setFormPeriodicity(activity.periodicity);
    setFormPrimaryResp(activity.primaryResponsible);
    setFormSupportResp(activity.supportResponsible || '');
    setFormMonths(activity.scheduledMonths);
    setFormMethodology(activity.methodology);
    setFormResourceHuman(activity.resources.human);
    setFormResourceTech(activity.resources.technical);
    setFormResourceFin(activity.resources.financial);
    setFormExpectedEvidences(activity.expectedEvidences);
    setFormVerificationCriterion(activity.verificationCriterion);
    setFormPriority(activity.priority);
    setShowAddActivityModal(true);
  };

  // Handle save activity (create or update)
  const handleSaveActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (formMonths.length === 0) {
      alert('Debe seleccionar al menos un mes programado para la actividad.');
      return;
    }

    if (editingActivity) {
      // Update existing
      const existingOccMap = new Map(editingActivity.monthlyOccurrences.map(o => [o.month, o]));
      const updatedOccurrences = formMonths.map(m => {
        if (existingOccMap.has(m)) return existingOccMap.get(m)!;
        const monthPadded = String(m).padStart(2, '0');
        return {
          id: `occ-${editingActivity.code.toLowerCase()}-m${m}`,
          month: m,
          monthName: MONTH_NAMES[m - 1],
          scheduledDate: `2026-${monthPadded}-20`,
          status: 'PROGRAMADA' as ActivityExecutionStatus
        };
      });

      updateAnnualPlanActivity(editingActivity.id, {
        category: formCategory,
        title: formTitle,
        description: formDescription,
        objective: formObjective,
        legalBasis: formLegalBasis,
        requirementType: formReqType,
        periodicity: formPeriodicity,
        primaryResponsible: formPrimaryResp,
        supportResponsible: formSupportResp,
        scheduledMonths: formMonths,
        monthlyOccurrences: updatedOccurrences,
        methodology: formMethodology,
        resources: {
          human: formResourceHuman,
          technical: formResourceTech,
          financial: Number(formResourceFin)
        },
        expectedEvidences: formExpectedEvidences,
        verificationCriterion: formVerificationCriterion,
        priority: formPriority
      });
    } else {
      // Create new
      const occurrences = generateMonthlyOccurrences('PAT-NEW', formMonths, 2026, 0);
      addAnnualPlanActivity({
        category: formCategory,
        title: formTitle,
        description: formDescription,
        objective: formObjective,
        legalBasis: formLegalBasis,
        requirementType: formReqType,
        periodicity: formPeriodicity,
        primaryResponsible: formPrimaryResp,
        supportResponsible: formSupportResp,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        scheduledMonths: formMonths,
        monthlyOccurrences: occurrences,
        methodology: formMethodology,
        resources: {
          human: formResourceHuman,
          technical: formResourceTech,
          financial: Number(formResourceFin)
        },
        expectedEvidences: formExpectedEvidences,
        verificationCriterion: formVerificationCriterion,
        priority: formPriority,
        observations: 'Actividad formulada y aprobada para la vigencia 2026.',
        isActive: true
      });
    }

    setShowAddActivityModal(false);
  };

  // Open execution modal for a month
  const handleOpenExecutionModal = (activity: AnnualPlanActivityItem, month: number) => {
    const occ = activity.monthlyOccurrences.find(o => o.month === month) || null;
    setExecutionModalState({
      isOpen: true,
      activityId: activity.id,
      activityTitle: activity.title,
      month,
      occurrence: occ
    });

    if (occ) {
      setExecStatus(occ.status === 'PROGRAMADA' ? 'CUMPLIDA_VERIFICADA' : occ.status);
      setExecDate(occ.executionDate || new Date().toISOString().substring(0, 10));
      setExecResponsible(occ.registeredBy || 'Ing. Marcela Rincón Ortiz (Líder SG-SST)');
      setExecDescription(occ.executionDescription || `Ejecución correspondiente al mes de ${MONTH_NAMES[month - 1]} conforme a procedimiento.`);
      setExecEvidenceFile(occ.evidenceFileName || `REG-${activity.code}-2026-${String(month).padStart(2, '0')}.pdf`);
      setExecObservations(occ.observations || '');
    } else {
      setExecStatus('CUMPLIDA_VERIFICADA');
      setExecDate(new Date().toISOString().substring(0, 10));
      setExecResponsible('Ing. Marcela Rincón Ortiz (Líder SG-SST)');
      setExecDescription('');
      setExecEvidenceFile('');
      setExecObservations('');
    }
  };

  // Submit execution
  const handleSubmitExecution = (e: React.FormEvent) => {
    e.preventDefault();
    if (execStatus === 'CUMPLIDA_VERIFICADA' && (!execDescription.trim() || !execEvidenceFile.trim())) {
      alert('Para marcar una actividad como Cumplida y Verificada, es obligatorio registrar la descripción de lo realizado y el soporte documental de evidencia.');
      return;
    }

    recordActivityOccurrenceExecution(executionModalState.activityId, executionModalState.month, {
      status: execStatus,
      executionDate: execDate,
      registeredBy: execResponsible,
      executionDescription: execDescription,
      evidenceFileName: execEvidenceFile,
      observations: execObservations,
      verifiedBy: execStatus === 'CUMPLIDA_VERIFICADA' ? 'Lic. Fernando Ortiz Salazar / COPASST' : undefined,
      verifiedDate: execStatus === 'CUMPLIDA_VERIFICADA' ? execDate : undefined
    });

    setExecutionModalState(prev => ({ ...prev, isOpen: false }));
  };

  // Open reprogram modal
  const handleOpenReprogramModal = (activityId: string, month: number, currentDate: string) => {
    setReprogramModalState({
      isOpen: true,
      activityId,
      month,
      currentDate
    });
    setReprogramNewDate('');
    setReprogramReason('');
  };

  const handleSubmitReprogram = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reprogramNewDate || !reprogramReason.trim()) {
      alert('Debe ingresar la nueva fecha y el motivo formal de la reprogramación.');
      return;
    }

    reprogramActivityOccurrence(
      reprogramModalState.activityId,
      reprogramModalState.month,
      reprogramNewDate,
      reprogramReason
    );
    setReprogramModalState(prev => ({ ...prev, isOpen: false }));
  };

  // Handle deactivate activity with justification
  const handleConfirmDeactivation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deactivateReason.trim() || !deactivateModalState.activity) {
      alert('Es obligatorio ingresar la justificación técnica o normativa para desactivar una actividad del Plan Anual.');
      return;
    }

    deactivateAnnualPlanActivity(deactivateModalState.activity.id, deactivateReason);
    setDeactivateModalState({ isOpen: false, activity: null });
  };

  // Export to CSV
  const handleExportCsv = () => {
    const headers = [
      'Código',
      'Categoría',
      'Actividad',
      'Fundamento Legal',
      'Tipo Requisito',
      'Responsable',
      'Periodicidad',
      'Recurso Financiero (COP)',
      'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
      'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
      'Cumplimiento Individual (%)',
      'Estado'
    ];

    const rows = annualWorkPlanDocument.activities.map(act => {
      const monthStatusCols = Array.from({ length: 12 }, (_, i) => {
        const m = i + 1;
        const occ = act.monthlyOccurrences.find(o => o.month === m);
        return occ ? occ.status : '-';
      });

      const totalScheduled = act.monthlyOccurrences.length;
      const verified = act.monthlyOccurrences.filter(o => o.status === 'CUMPLIDA_VERIFICADA').length;
      const pct = totalScheduled > 0 ? Math.round((verified / totalScheduled) * 100) : 0;

      return [
        `"${act.code}"`,
        `"${ANNUAL_PLAN_CATEGORY_INFO[act.category]?.label || act.category}"`,
        `"${act.title.replace(/"/g, '""')}"`,
        `"${act.legalBasis.replace(/"/g, '""')}"`,
        `"${act.requirementType}"`,
        `"${act.primaryResponsible}"`,
        `"${act.periodicity}"`,
        act.resources.financial,
        ...monthStatusCols.map(s => `"${s}"`),
        `${pct}%`,
        `"${act.isActive ? 'ACTIVA' : 'DESACTIVADA'}"`
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Plan_Anual_Trabajo_SGSST_${annualWorkPlanDocument.year}_AGAE.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Status badge styling helper
  const getStatusBadge = (status: ActivityExecutionStatus) => {
    switch (status) {
      case 'CUMPLIDA_VERIFICADA':
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-300',
          dot: 'bg-emerald-500',
          label: 'Cumplida',
          icon: Check
        };
      case 'EN_EJECUCION':
        return {
          bg: 'bg-blue-50 text-blue-700 border-blue-300',
          dot: 'bg-blue-500',
          label: 'En Ejecución',
          icon: Clock
        };
      case 'EJECUTADA_PENDIENTE_VERIFICACION':
        return {
          bg: 'bg-amber-50 text-amber-700 border-amber-300',
          dot: 'bg-amber-500',
          label: 'Pendiente Verif.',
          icon: AlertCircle
        };
      case 'VENCIDA':
        return {
          bg: 'bg-rose-50 text-rose-700 border-rose-300',
          dot: 'bg-rose-500',
          label: 'Vencida',
          icon: AlertTriangle
        };
      case 'REPROGRAMADA':
        return {
          bg: 'bg-purple-50 text-purple-700 border-purple-300',
          dot: 'bg-purple-500',
          label: 'Reprogramada',
          icon: RotateCcw
        };
      case 'CANCELADA':
        return {
          bg: 'bg-slate-100 text-slate-500 border-slate-300',
          dot: 'bg-slate-400',
          label: 'Cancelada',
          icon: Trash2
        };
      case 'PROGRAMADA':
      default:
        return {
          bg: 'bg-slate-50 text-slate-700 border-slate-200',
          dot: 'bg-slate-400',
          label: 'Programada',
          icon: Calendar
        };
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Oficial del Plan Anual */}
      <div className="glass-card p-5 rounded-2xl border border-slate-300 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200 uppercase tracking-wider">
              Estándar 2.1.4 — Res. 0312/19 (2.0%)
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              {annualWorkPlanDocument.status === 'APROBADO_VIGENTE' ? 'APROBADO & VIGENTE' : 'EN REVISIÓN'} ({annualWorkPlanDocument.version})
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
              Vigencia Anual {annualWorkPlanDocument.year}
            </span>
          </div>

          <h1 className="text-xl font-black text-slate-900 mt-1 flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-blue-600" />
            <span>Centro Operativo: Plan Anual de Trabajo del SG-SST</span>
          </h1>

          <p className="text-xs text-slate-600 mt-0.5 max-w-3xl">
            Centro neurálgico de planificación, coordinación mensual, asignación de recursos y control de ejecución bajo el <strong>Decreto 1072 de 2015 Arts. 2.2.4.6.8, 2.2.4.6.12 y 2.2.4.6.17</strong>.
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar Actividad</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-all flex items-center gap-1.5 border border-slate-300"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Excel / CSV</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-all flex items-center gap-1.5 border border-slate-300"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir / PDF</span>
          </button>

          <button
            type="button"
            onClick={registerAnnualPlanInRepository}
            className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
          >
            <FolderArchive className="w-3.5 h-3.5" />
            <span>Archivar a 20 Años</span>
          </button>
        </div>
      </div>

      {/* 2. Top KPI Dashboard: Fórmulas Transparentes conforme al Numeral 8 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Cumplimiento a la Fecha (Exigibles) */}
        <div className="glass-card p-4 rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50/50 to-white flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-blue-900 font-semibold mb-1">
              <span>Cumplimiento a la Fecha</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold">
                Exigibles (Corte Oct)
              </span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-black text-blue-700">
                {annualPlanMetrics.hasDueActivities ? `${annualPlanMetrics.compliancePercentageToDate}%` : 'N/A'}
              </span>
              <span className="text-xs text-slate-500 font-medium">
                ({annualPlanMetrics.verifiedToDateOccurrences} de {annualPlanMetrics.dueToDateOccurrences} exigibles)
              </span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-blue-100 text-[10px] text-slate-600 flex items-center justify-between">
            <span>Fórmula: Cumplidas / Exigibles × 100</span>
            <span className="text-emerald-700 font-bold">Meta: ≥ 95.0%</span>
          </div>
        </div>

        {/* KPI 2: Avance Anual Completo */}
        <div className="glass-card p-4 rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50/50 to-white flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-emerald-900 font-semibold mb-1">
              <span>Avance Anual del Plan</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                Total Anual 2026
              </span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-black text-emerald-700">
                {annualPlanMetrics.annualProgressPercentage}%
              </span>
              <span className="text-xs text-slate-500 font-medium">
                ({annualPlanMetrics.verifiedToDateOccurrences} de {annualPlanMetrics.totalOccurrences} ocurrencias)
              </span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-emerald-100 text-[10px] text-slate-600 flex items-center justify-between">
            <span>Incluye meses futuros programados</span>
            <span className="text-blue-700 font-bold">12 Meses</span>
          </div>
        </div>

        {/* KPI 3: Total Actividades & Estado */}
        <div className="glass-card p-4 rounded-xl border border-slate-300 bg-white flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-700 font-semibold mb-1">
              <span>Catálogo Operativo</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 font-bold">
                14 Categorías
              </span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-black text-slate-900">
                {annualPlanMetrics.activeActivities}
              </span>
              <span className="text-xs text-slate-500 font-medium">
                actividades activas ({annualPlanMetrics.totalActivities} total)
              </span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 text-[10px] text-slate-600 flex items-center justify-between">
            <span>En ejecución: {annualPlanMetrics.inProgressOccurrences}</span>
            <span>Pend. verif: {annualPlanMetrics.pendingVerificationOccurrences}</span>
          </div>
        </div>

        {/* KPI 4: Alertas & Vencimientos */}
        <div className="glass-card p-4 rounded-xl border border-rose-200 bg-gradient-to-br from-rose-50/40 to-white flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-rose-900 font-semibold mb-1">
              <span>Alertas de Desviación</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                annualPlanMetrics.overdueOccurrences === 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
              }`}>
                {annualPlanMetrics.overdueOccurrences === 0 ? 'Sin Atrasos' : 'Atención Requerida'}
              </span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className={`text-3xl font-black ${
                annualPlanMetrics.overdueOccurrences === 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}>
                {annualPlanMetrics.overdueOccurrences}
              </span>
              <span className="text-xs text-slate-500 font-medium">
                ocurrencias vencidas a la fecha
              </span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-rose-100 text-[10px] text-slate-600 flex items-center justify-between">
            <span>Control de reincidencias</span>
            <button
              type="button"
              onClick={() => setActiveTab('ALERTAS')}
              className="text-rose-700 hover:text-rose-800 font-bold underline"
            >
              Ver alertas →
            </button>
          </div>
        </div>
      </div>

      {/* 3. Subtabs Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2 print:hidden">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('CRONOGRAMA')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'CRONOGRAMA'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>1. Cronograma Interactivo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('DASHBOARD')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'DASHBOARD'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>2. Dashboard Analítico</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ALERTAS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'ALERTAS'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>3. Alertas & Reprogramaciones</span>
            {annualPlanMetrics.overdueOccurrences > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-500 text-white font-black">
                {annualPlanMetrics.overdueOccurrences}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('APROBACION')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'APROBACION'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>4. Aprobación & Firmas Tripartitas</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('VINCULACION')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'VINCULACION'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>5. Integración con Módulos AGAE</span>
          </button>
        </div>

        <button
          type="button"
          onClick={resetAnnualWorkPlanToDefault}
          className="px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 transition-all flex items-center gap-1"
          title="Restablece las 14 categorías al catálogo normativo sugerido"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Restablecer Catálogo</span>
        </button>
      </div>

      {/* ============================================================== */}
      {/* PESTAÑA 1: CRONOGRAMA INTERACTIVO (VISTA EXCEL MODERNA) */}
      {/* ============================================================== */}
      {activeTab === 'CRONOGRAMA' && (
        <div className="space-y-4">
          {/* Controls & Filter Bar */}
          <div className="glass-card p-3.5 rounded-xl border border-slate-300 space-y-3 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Quarter buttons */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedQuarter('ALL')}
                  className={`px-2.5 py-1 rounded font-bold transition-all ${
                    selectedQuarter === 'ALL' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Año Completo (12M)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedQuarter('Q1')}
                  className={`px-2.5 py-1 rounded font-bold transition-all ${
                    selectedQuarter === 'Q1' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Q1 (Ene-Mar)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedQuarter('Q2')}
                  className={`px-2.5 py-1 rounded font-bold transition-all ${
                    selectedQuarter === 'Q2' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Q2 (Abr-Jun)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedQuarter('Q3')}
                  className={`px-2.5 py-1 rounded font-bold transition-all ${
                    selectedQuarter === 'Q3' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Q3 (Jul-Sep)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedQuarter('Q4')}
                  className={`px-2.5 py-1 rounded font-bold transition-all ${
                    selectedQuarter === 'Q4' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Q4 (Oct-Dic)
                </button>
              </div>

              {/* Search box */}
              <div className="relative min-w-[240px] flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Buscar actividad, código, responsable o norma..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Dropdown filters */}
            <div className="flex flex-wrap items-center gap-2 text-xs pt-2 border-t border-slate-200">
              <select
                value={selectedCategory}
                onChange={e => setSelectedCategory(e.target.value)}
                className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-700"
              >
                <option value="ALL">Todas las Categorías (14)</option>
                {Object.entries(ANNUAL_PLAN_CATEGORY_INFO).map(([key, info]) => (
                  <option key={key} value={key}>{info.label}</option>
                ))}
              </select>

              <select
                value={selectedRequirementType}
                onChange={e => setSelectedRequirementType(e.target.value)}
                className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-700"
              >
                <option value="ALL">Todos los Requisitos</option>
                <option value="OBLIGACION_LEGAL">Obligación Legal</option>
                <option value="CONDICIONAL_APLICABLE">Condicional / Aplicable</option>
                <option value="RECOMENDADA_MEJORA">Recomendada para Fortalecimiento</option>
              </select>

              <select
                value={selectedStatus}
                onChange={e => setSelectedStatus(e.target.value)}
                className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-700"
              >
                <option value="ALL">Todos los Estados</option>
                <option value="PROGRAMADA">Programada</option>
                <option value="EN_EJECUCION">En Ejecución</option>
                <option value="EJECUTADA_PENDIENTE_VERIFICACION">Pendiente Verificación</option>
                <option value="CUMPLIDA_VERIFICADA">Cumplida y Verificada</option>
                <option value="VENCIDA">Vencida</option>
                <option value="REPROGRAMADA">Reprogramada</option>
              </select>

              <label className="flex items-center gap-1.5 text-slate-600 cursor-pointer ml-auto">
                <input
                  type="checkbox"
                  checked={showOnlyActive}
                  onChange={e => setShowOnlyActive(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span>Ocultar actividades desactivadas</span>
              </label>
            </div>
          </div>

          {/* Interactive Cronograma Table */}
          <div className="glass-card rounded-2xl border border-slate-300 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300 sticky top-0 z-10">
                  <tr>
                    <th className="p-3 w-16 text-center border-r border-slate-200">ID</th>
                    <th className="p-3 w-44 border-r border-slate-200">Categoría</th>
                    <th className="p-3 min-w-[280px] border-r border-slate-200">Actividad & Metodología</th>
                    <th className="p-3 w-40 border-r border-slate-200">Responsable</th>
                    <th className="p-3 w-32 border-r border-slate-200">Recursos ($ COP)</th>

                    {/* Months header */}
                    {visibleMonthIndices.map(m => (
                      <th
                        key={m}
                        className={`p-2.5 text-center w-12 border-r border-slate-200 font-extrabold ${
                          m <= 10 ? 'bg-blue-50/70 text-blue-900' : 'text-slate-700'
                        }`}
                        title={MONTH_NAMES[m - 1]}
                      >
                        {MONTH_SHORT_NAMES[m - 1]}
                      </th>
                    ))}

                    <th className="p-3 w-28 text-center border-r border-slate-200">Cumplimiento</th>
                    <th className="p-3 w-28 text-center print:hidden">Acciones</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 bg-white">
                  {filteredActivities.length === 0 ? (
                    <tr>
                      <td colSpan={6 + visibleMonthIndices.length} className="p-8 text-center text-slate-500">
                        No se encontraron actividades en el Plan Anual con los filtros seleccionados.
                      </td>
                    </tr>
                  ) : (
                    filteredActivities.map(activity => {
                      const categoryInfo = ANNUAL_PLAN_CATEGORY_INFO[activity.category];
                      const totalScheduled = activity.monthlyOccurrences.length;
                      const verifiedCount = activity.monthlyOccurrences.filter(
                        o => o.status === 'CUMPLIDA_VERIFICADA'
                      ).length;
                      const individualPct =
                        totalScheduled > 0 ? Math.round((verifiedCount / totalScheduled) * 100) : 0;

                      return (
                        <tr
                          key={activity.id}
                          className={`hover:bg-slate-50/70 transition-colors ${
                            !activity.isActive ? 'bg-slate-50 opacity-60' : ''
                          }`}
                        >
                          {/* 1. Code */}
                          <td className="p-3 text-center border-r border-slate-100 align-top">
                            <span className="font-mono font-bold text-slate-900 text-[11px] block">
                              {activity.code}
                            </span>
                            <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold block mt-1 ${
                              activity.priority === 'ALTA'
                                ? 'bg-rose-100 text-rose-800'
                                : activity.priority === 'MEDIA'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}>
                              {activity.priority}
                            </span>
                          </td>

                          {/* 2. Category */}
                          <td className="p-3 border-r border-slate-100 align-top">
                            <span className="text-[11px] font-bold text-slate-800 block">
                              {categoryInfo?.shortLabel || activity.category}
                            </span>
                            <span className={`text-[9px] px-1.5 py-0.2 rounded font-semibold inline-block mt-1 ${
                              activity.requirementType === 'OBLIGACION_LEGAL'
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : activity.requirementType === 'CONDICIONAL_APLICABLE'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}>
                              {activity.requirementType === 'OBLIGACION_LEGAL'
                                ? 'Obligación Legal'
                                : activity.requirementType === 'CONDICIONAL_APLICABLE'
                                ? 'Condicional'
                                : 'Mejora'}
                            </span>
                          </td>

                          {/* 3. Title & Method */}
                          <td className="p-3 border-r border-slate-100 align-top">
                            <div className="font-bold text-slate-900 text-xs">
                              {activity.title}
                            </div>
                            <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                              {activity.description}
                            </p>
                            <div className="mt-1.5 text-[10px] text-slate-500 flex flex-wrap items-center gap-2">
                              <span className="font-mono text-blue-700 font-semibold">
                                {activity.legalBasis}
                              </span>
                              {activity.linkedModule && (
                                <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded flex items-center gap-1 font-semibold">
                                  <ExternalLink className="w-2.5 h-2.5" />
                                  {activity.linkedModule.label}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* 4. Responsible */}
                          <td className="p-3 border-r border-slate-100 align-top">
                            <span className="text-[11px] font-semibold text-slate-800 block">
                              {activity.primaryResponsible}
                            </span>
                            {activity.supportResponsible && (
                              <span className="text-[10px] text-slate-500 block mt-0.5">
                                Apoyo: {activity.supportResponsible}
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400 block mt-1">
                              {activity.periodicity}
                            </span>
                          </td>

                          {/* 5. Resources */}
                          <td className="p-3 border-r border-slate-100 align-top text-right">
                            <span className="font-mono font-bold text-slate-800 text-[11px] block">
                              ${activity.resources.financial.toLocaleString('es-CO')}
                            </span>
                            <span className="text-[10px] text-slate-500 block mt-0.5">
                              {activity.resources.human}
                            </span>
                          </td>

                          {/* 6. Months Occurrences Grid */}
                          {visibleMonthIndices.map(m => {
                            const occ = activity.monthlyOccurrences.find(o => o.month === m);
                            if (!occ) {
                              return (
                                <td
                                  key={m}
                                  className="p-1 text-center border-r border-slate-100 bg-slate-50/30 text-slate-300"
                                >
                                  -
                                </td>
                              );
                            }

                            const badge = getStatusBadge(occ.status);
                            const IconComponent = badge.icon;

                            return (
                              <td
                                key={m}
                                className="p-1 text-center border-r border-slate-100 align-middle"
                              >
                                <button
                                  type="button"
                                  onClick={() => handleOpenExecutionModal(activity, m)}
                                  className={`w-8 h-8 rounded-lg border ${badge.bg} flex items-center justify-center mx-auto transition-transform hover:scale-110 shadow-sm`}
                                  title={`${MONTH_NAMES[m - 1]}: ${badge.label} - Clic para registrar ejecución`}
                                >
                                  <IconComponent className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            );
                          })}

                          {/* 7. Individual Compliance */}
                          <td className="p-3 border-r border-slate-100 text-center align-middle">
                            <span className={`text-xs font-black block ${
                              individualPct >= 95 ? 'text-emerald-700' : individualPct >= 70 ? 'text-blue-700' : 'text-amber-700'
                            }`}>
                              {individualPct}%
                            </span>
                            <div className="w-16 h-1.5 bg-slate-100 rounded-full mx-auto mt-1 overflow-hidden border border-slate-200">
                              <div
                                className={`h-full ${
                                  individualPct >= 95 ? 'bg-emerald-500' : individualPct >= 70 ? 'bg-blue-500' : 'bg-amber-500'
                                }`}
                                style={{ width: `${individualPct}%` }}
                              />
                            </div>
                            <span className="text-[9px] text-slate-500 block mt-0.5">
                              {verifiedCount}/{totalScheduled} mes(es)
                            </span>
                          </td>

                          {/* 8. Actions */}
                          <td className="p-3 text-center align-middle print:hidden">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEditModal(activity)}
                                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-all"
                                title="Editar actividad"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => duplicateAnnualPlanActivity(activity.id)}
                                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-all"
                                title="Duplicar actividad"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>

                              {activity.isActive ? (
                                <button
                                  type="button"
                                  onClick={() => setDeactivateModalState({ isOpen: true, activity })}
                                  className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-all"
                                  title="Desactivar con justificación"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => reactivateAnnualPlanActivity(activity.id)}
                                  className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-600 transition-all"
                                  title="Reactivar actividad"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Table legend */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between text-[11px] text-slate-600 gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-bold text-slate-700">Convenciones:</span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Cumplida & Verificada
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> En Ejecución
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Pendiente Verificación
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Vencida
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500" /> Reprogramada
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-400" /> Programada Futura
                </span>
              </div>
              <div>
                <span>Total actividades en vista: <strong>{filteredActivities.length}</strong></span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* PESTAÑA 2: DASHBOARD ANALÍTICO & METAS */}
      {/* ============================================================== */}
      {activeTab === 'DASHBOARD' && (
        <div className="space-y-6">
          {/* Gráfica de Barras Mensual Ene - Dic */}
          <div className="glass-card p-5 rounded-2xl border border-slate-300">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              <span>Ejecución y Cumplimiento Mensual (Enero a Diciembre {annualWorkPlanDocument.year})</span>
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 lg:grid-cols-12 gap-2 pt-2">
              {annualPlanMetrics.monthlyBreakdown.map(m => {
                const isCurrentOrPast = m.month <= 10;
                return (
                  <div
                    key={m.month}
                    className={`p-2.5 rounded-xl border flex flex-col justify-between text-center ${
                      isCurrentOrPast
                        ? 'bg-blue-50/40 border-blue-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div>
                      <span className="text-[11px] font-black text-slate-800 block">
                        {m.monthName.substring(0, 3)}
                      </span>
                      <span className="text-[9px] text-slate-500 block mt-0.5">
                        Mes {m.month}
                      </span>
                    </div>

                    <div className="my-2">
                      <div className="text-base font-black text-blue-700">
                        {m.compliancePercentage}%
                      </div>
                      <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1">
                        <div
                          className="bg-blue-600 h-full rounded-full"
                          style={{ width: `${m.compliancePercentage}%` }}
                        />
                      </div>
                    </div>

                    <div className="text-[9px] text-slate-600 border-t border-slate-200 pt-1">
                      <span>{m.verifiedCount} / {m.scheduledCount} ok</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Distribución por Categorías */}
          <div className="glass-card p-5 rounded-2xl border border-slate-300">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
              <Layers className="w-4 h-4 text-emerald-600" />
              <span>Desglose de Cumplimiento por las 14 Categorías Normativas</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {Object.entries(annualPlanMetrics.categoryBreakdown).map(([catKey, stats]) => {
                const info = ANNUAL_PLAN_CATEGORY_INFO[catKey as AnnualPlanCategory];
                return (
                  <div
                    key={catKey}
                    className="p-3 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs truncate">
                          {info?.label || catKey}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">
                        {info?.description}
                      </p>
                      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1.5 border border-slate-200">
                        <div
                          className="bg-emerald-500 h-full rounded-full"
                          style={{ width: `${stats.compliancePercentage}%` }}
                        />
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-sm font-black text-slate-900 block">
                        {stats.compliancePercentage}%
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        {stats.verifiedOccurrences} de {stats.dueOccurrences} exigibles
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Metas y Objetivos del Plan */}
          <div className="glass-card p-5 rounded-2xl border border-slate-300 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Objetivos Generales de la Vigencia {annualWorkPlanDocument.year}</span>
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {annualWorkPlanDocument.generalObjectives.map((obj, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-emerald-600" />
                <span>Metas Específicas Cuantificables</span>
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {annualWorkPlanDocument.specificGoals.map((goal, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <span>{goal}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* PESTAÑA 3: BANDEJA DE ALERTAS & REPROGRAMACIONES */}
      {/* ============================================================== */}
      {activeTab === 'ALERTAS' && (
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-xl border border-slate-300">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Actividades Próximas a Vencer y Vencidas Requeridas por Ley</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Control de desviaciones del cronograma anual. Cada reprogramación exige fecha límite justificada y conservación en el historial.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {annualWorkPlanDocument.activities.flatMap(act =>
              act.monthlyOccurrences
                .filter(occ => occ.status === 'VENCIDA' || occ.status === 'REPROGRAMADA')
                .map(occ => (
                  <div
                    key={`${act.id}-${occ.month}`}
                    className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                      occ.status === 'VENCIDA'
                        ? 'bg-rose-50/50 border-rose-200'
                        : 'bg-purple-50/50 border-purple-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {act.code} — Mes {occ.month} ({MONTH_NAMES[occ.month - 1]})
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          occ.status === 'VENCIDA' ? 'bg-rose-100 text-rose-800' : 'bg-purple-100 text-purple-800'
                        }`}>
                          {occ.status}
                        </span>
                      </div>
                      <h3 className="font-bold text-slate-800 text-xs mt-1">
                        {act.title}
                      </h3>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Responsable: {act.primaryResponsible} | Fecha prevista: {occ.scheduledDate}
                      </p>
                      {occ.reprogrammedReason && (
                        <p className="text-[11px] text-purple-900 font-medium mt-1">
                          Motivo reprogramación: {occ.reprogrammedReason} (Nueva fecha: {occ.reprogrammedNewDate})
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenExecutionModal(act, occ.month)}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-sm"
                      >
                        Registrar Ejecución
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenReprogramModal(act.id, occ.month, occ.scheduledDate)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold transition-all"
                      >
                        Reprogramar
                      </button>
                    </div>
                  </div>
                ))
            )}

            {annualPlanMetrics.overdueOccurrences === 0 && (
              <div className="p-8 text-center text-slate-500 bg-white rounded-xl border border-slate-200">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-800">¡Cronograma al día!</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  No existen ocurrencias vencidas en este momento. Todas las actividades exigibles a la fecha se encuentran cumplidas y verificadas.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* PESTAÑA 4: APROBACIÓN & FIRMAS TRIPARTITAS */}
      {/* ============================================================== */}
      {activeTab === 'APROBACION' && (
        <div className="space-y-6">
          <div className="glass-card p-5 rounded-2xl border border-slate-300">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>Aprobación Legal y Firmas Tripartitas del Plan Anual de Trabajo</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-3xl">
              Conforme al <strong>Decreto 1072 de 2015 Art. 2.2.4.6.8 Numeral 7</strong>, el Plan Anual de Trabajo debe ser firmado por el empleador y el responsable de SST, con constancia de revisión por parte del COPASST.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
              {/* Firma 1: Responsable SG-SST */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                    <span>1. Elaborado por</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                      Líder SG-SST
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 mt-3">
                    {annualWorkPlanDocument.sstLeaderSignature.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {annualWorkPlanDocument.sstLeaderSignature.role}
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                    {annualWorkPlanDocument.sstLeaderSignature.licenseOrId}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200">
                  {annualWorkPlanDocument.sstLeaderSignature.signed ? (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Firmado digitalmente</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => approveAnnualWorkPlan('sstLeader')}
                      className="w-full py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                    >
                      Firmar como Líder SST
                    </button>
                  )}
                </div>
              </div>

              {/* Firma 2: COPASST */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                    <span>2. Revisado por</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                      COPASST
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 mt-3">
                    {annualWorkPlanDocument.copasstSignature.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {annualWorkPlanDocument.copasstSignature.role}
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                    Acta de Sesión Ordinaria No. 01-2026
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200">
                  {annualWorkPlanDocument.copasstSignature.signed ? (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Avalado en Acta de COPASST</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => approveAnnualWorkPlan('copasst')}
                      className="w-full py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold"
                    >
                      Avalar por el COPASST
                    </button>
                  )}
                </div>
              </div>

              {/* Firma 3: Representante Legal */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                    <span>3. Aprobado por</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      Representante Legal
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 mt-3">
                    {annualWorkPlanDocument.employerSignature.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {annualWorkPlanDocument.employerSignature.role}
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                    {annualWorkPlanDocument.employerSignature.licenseOrId}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200">
                  {annualWorkPlanDocument.employerSignature.signed ? (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Aprobado & Asignado</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => approveAnnualWorkPlan('employer')}
                      className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                    >
                      Aprobar como Gerente
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* PESTAÑA 5: VINCULACIÓN CON MÓDULOS TÉCNICOS */}
      {/* ============================================================== */}
      {activeTab === 'VINCULACION' && (
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-xl border border-slate-300">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>Mapa de Integración Central: Plan Anual vs Módulos del Sistema</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-3xl">
              El Plan Anual de Trabajo no duplica evidencias: actúa como centro de coordinación que consulta y vincula directamente las evidencias generadas en cada módulo de AGAE SOLUTIONS.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { code: 'TRAINING', name: 'Capacitaciones & Inducción (1.2)', count: 12, desc: 'Cursos virtuales, listados digitales y certificados' },
              { code: 'LEGAL_MATRIX', name: 'Matriz Legal SST (2.4.1)', count: 4, desc: 'Evaluaciones trimestrales de cumplimiento normativo' },
              { code: 'MATRIX', name: 'Matriz GTC 45 & SGA (4.1)', count: 2, desc: 'Actualización de peligros y jerarquía de controles' },
              { code: 'INSPECTIONS', name: 'Inspecciones de Seguridad (4.2)', count: 12, desc: 'Extintores, botiquines, EPP y orden/limpieza' },
              { code: 'COMMITTEES', name: 'Comité COPASST (1.1.6)', count: 12, desc: 'Actas mensuales ordinarias y comisiones técnicas' },
              { code: 'HEALTH', name: 'Medicina Laboral & SVE (3.1)', count: 2, desc: 'Exámenes médicos periódicos y diagnóstico de salud' },
              { code: 'ATEL', name: 'Investigación ATEL (3.2)', count: 4, desc: 'Informes de investigación técnica con Res. 1401' },
              { code: 'EPIDEMIOLOGY', name: 'Indicadores Mínimos (3.3)', count: 4, desc: 'Frecuencia, severidad y ausentismo Res. 0312 Art. 30' },
              { code: 'EMERGENCY', name: 'Emergencias & Simulacros (5.1)', count: 1, desc: 'Plan de evacuación y simulacro anual evaluado' },
              { code: 'VERIFICATION', name: 'Auditoría & Revisión (6.1)', count: 2, desc: 'Auditoría interna anual y sesión de Alta Dirección' },
              { code: 'IMPROVEMENT', name: 'Mejoramiento ACPM (7.1)', count: 6, desc: 'Cierre de hallazgos con Ishikawa y eficacia a 30-90 días' },
              { code: 'DOCUMENTATION', name: 'Bóveda 20 Años (2.2.1)', count: 1, desc: 'Archivo digital seguro con retención legal' }
            ].map(mod => (
              <div
                key={mod.code}
                className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">{mod.name}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">
                      {mod.count} ocurrencias
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {mod.desc}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Vinculado sin duplicidad
                  </span>
                  {onNavigateToModule && (
                    <button
                      type="button"
                      onClick={() => onNavigateToModule(mod.code)}
                      className="text-[10px] text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1"
                    >
                      Abrir módulo <ArrowRight className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: REGISTRO DE EJECUCIÓN DE OCURRENCIA (NUMERAL 7) */}
      {/* ============================================================== */}
      {executionModalState.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitExecution}
            className="bg-white border border-slate-300 rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">
                  Mes {executionModalState.month}: {MONTH_NAMES[executionModalState.month - 1]}
                </span>
                <h2 className="text-sm font-bold text-slate-900">
                  Registrar Ejecución de Actividad
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setExecutionModalState(prev => ({ ...prev, isOpen: false }))}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
              <strong>Actividad:</strong> {executionModalState.activityTitle}
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Estado de Ejecución</label>
                  <select
                    value={execStatus}
                    onChange={e => setExecStatus(e.target.value as ActivityExecutionStatus)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="CUMPLIDA_VERIFICADA">Cumplida y Verificada</option>
                    <option value="EN_EJECUCION">En Ejecución</option>
                    <option value="EJECUTADA_PENDIENTE_VERIFICACION">Ejecutada Pendiente de Verificación</option>
                    <option value="VENCIDA">Vencida</option>
                    <option value="CANCELADA">Cancelada (Justificada)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fecha Real de Ejecución</label>
                  <input
                    type="date"
                    required
                    value={execDate}
                    onChange={e => setExecDate(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                  </input>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Responsable que Registra</label>
                <input
                  type="text"
                  required
                  value={execResponsible}
                  onChange={e => setExecResponsible(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Descripción Detallada de lo Realizado *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Detalle de actividades desarrolladas, personal asistente, temas cubiertos y resultados..."
                  value={execDescription}
                  onChange={e => setExecDescription(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Evidencia Documental o Soporte Vinculado *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: ACTA-COPASST-2026-M09.pdf / ListadoAsistenciaDigital.xlsx"
                  value={execEvidenceFile}
                  onChange={e => setExecEvidenceFile(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 placeholder:text-slate-400"
                />
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  Conforme a la regla de validación legal, no se permite marcar una actividad como cumplida sin soporte de evidencia.
                </span>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Observaciones / Resultados Obtenidos</label>
                <textarea
                  rows={2}
                  placeholder="Conclusiones, dificultades encontradas o compromisos derivados..."
                  value={execObservations}
                  onChange={e => setExecObservations(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setExecutionModalState(prev => ({ ...prev, isOpen: false }))}
                className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm"
              >
                Guardar Registro de Ejecución
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: REPROGRAMAR OCURRENCIA (NUMERAL 10) */}
      {/* ============================================================== */}
      {reprogramModalState.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReprogram}
            className="bg-white border border-slate-300 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4 text-purple-600" />
                <span>Reprogramar Actividad en el Cronograma</span>
              </h2>
              <button
                type="button"
                onClick={() => setReprogramModalState(prev => ({ ...prev, isOpen: false }))}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600">
                Mes actual: <strong>{MONTH_NAMES[reprogramModalState.month - 1]}</strong>. Fecha original prevista: {reprogramModalState.currentDate}.
              </p>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nueva Fecha Límite Prevista *</label>
                <input
                  type="date"
                  required
                  value={reprogramNewDate}
                  onChange={e => setReprogramNewDate(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Motivo Justificado del Cambio *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Justifique la causa del aplazamiento (ej: reprogramación de capacitador ARL, mantenimiento preventivo de planta, etc.)..."
                  value={reprogramReason}
                  onChange={e => setReprogramReason(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setReprogramModalState(prev => ({ ...prev, isOpen: false }))}
                className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold"
              >
                Guardar Reprogramación
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: DESACTIVAR CON JUSTIFICACIÓN (NUMERAL 5) */}
      {/* ============================================================== */}
      {deactivateModalState.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmDeactivation}
            className="bg-white border border-slate-300 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-bold text-rose-700 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Desactivar Actividad del Plan Anual</span>
              </h2>
              <button
                type="button"
                onClick={() => setDeactivateModalState({ isOpen: false, activity: null })}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-700">
                Actividad: <strong>{deactivateModalState.activity?.code} — {deactivateModalState.activity?.title}</strong>
              </p>

              {deactivateModalState.activity?.requirementType === 'OBLIGACION_LEGAL' && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-[11px]">
                  <strong>Advertencia Legal:</strong> Esta actividad corresponde a una obligación legal ({deactivateModalState.activity?.legalBasis}). No debe eliminarse de forma inadvertida y se requiere una justificación técnica o de no aplicabilidad formal.
                </div>
              )}

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Justificación Técnica / Normativa *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Indique el motivo por el cual no aplica o se desactiva esta actividad en la vigencia..."
                  value={deactivateReason}
                  onChange={e => setDeactivateReason(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setDeactivateModalState({ isOpen: false, activity: null })}
                className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
              >
                Confirmar Desactivación
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: AGREGAR / EDITAR ACTIVIDAD (NUMERAL 5) */}
      {/* ============================================================== */}
      {showAddActivityModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveActivity}
            className="bg-white border border-slate-300 rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4 text-blue-600" />
                <span>{editingActivity ? `Editar Actividad (${editingActivity.code})` : 'Agregar Nueva Actividad al Plan Anual'}</span>
              </h2>
              <button
                type="button"
                onClick={() => setShowAddActivityModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Categoría del SG-SST *</label>
                  <select
                    value={formCategory}
                    onChange={e => setFormCategory(e.target.value as AnnualPlanCategory)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    {Object.entries(ANNUAL_PLAN_CATEGORY_INFO).map(([key, info]) => (
                      <option key={key} value={key}>{info.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tipo de Requisito *</label>
                  <select
                    value={formReqType}
                    onChange={e => setFormReqType(e.target.value as LegalRequirementType)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="OBLIGACION_LEGAL">Obligación Legal</option>
                    <option value="CONDICIONAL_APLICABLE">Condicional / Aplicable</option>
                    <option value="RECOMENDADA_MEJORA">Recomendada para Fortalecimiento</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nombre de la Actividad *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Simulacro de Evacuación / Inspección de Puestos..."
                  value={formTitle}
                  onChange={e => setFormTitle(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Descripción de la Actividad *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Descripción detallada de la acción a ejecutar..."
                  value={formDescription}
                  onChange={e => setFormDescription(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Objetivo o Resultado Esperado *</label>
                <input
                  type="text"
                  required
                  placeholder="Meta a alcanzar con esta actividad..."
                  value={formObjective}
                  onChange={e => setFormObjective(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 placeholder:text-slate-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fundamento Legal o Técnico</label>
                  <input
                    type="text"
                    placeholder="Ej: Dec 1072/15 Art. 2.2.4.6.24..."
                    value={formLegalBasis}
                    onChange={e => setFormLegalBasis(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Periodicidad</label>
                  <select
                    value={formPeriodicity}
                    onChange={e => setFormPeriodicity(e.target.value as ActivityPeriodicity)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="MENSUAL">Mensual</option>
                    <option value="BIMESTRAL">Bimestral</option>
                    <option value="TRIMESTRAL">Trimestral</option>
                    <option value="SEMESTRAL">Semestral</option>
                    <option value="ANUAL">Anual</option>
                    <option value="PUNTUAL">Puntual</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Responsable Principal *</label>
                  <input
                    type="text"
                    required
                    value={formPrimaryResp}
                    onChange={e => setFormPrimaryResp(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Responsable de Apoyo</label>
                  <input
                    type="text"
                    placeholder="Ej: COPASST / Gerente..."
                    value={formSupportResp}
                    onChange={e => setFormSupportResp(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              {/* Meses programados (Checkboxes 1..12) */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1.5">
                  Programación Mensual (Seleccione los meses de ejecución) *
                </label>
                <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                  {MONTH_NAMES.map((name, i) => {
                    const monthNum = i + 1;
                    const isChecked = formMonths.includes(monthNum);
                    return (
                      <button
                        type="button"
                        key={monthNum}
                        onClick={() => {
                          if (isChecked) {
                            setFormMonths(formMonths.filter(m => m !== monthNum));
                          } else {
                            setFormMonths([...formMonths, monthNum].sort((a, b) => a - b));
                          }
                        }}
                        className={`p-1.5 rounded-lg border text-center transition-all ${
                          isChecked
                            ? 'bg-blue-600 text-white border-blue-600 font-bold shadow-sm'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span className="text-[10px] block">{MONTH_SHORT_NAMES[i]}</span>
                        <span className="text-[9px] opacity-75">{monthNum}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2 mt-1.5 text-[11px] text-slate-500">
                  <button
                    type="button"
                    onClick={() => setFormMonths([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])}
                    className="text-blue-600 hover:underline font-semibold"
                  >
                    Seleccionar Todos (12 Meses)
                  </button>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => setFormMonths([3, 6, 9, 12])}
                    className="text-blue-600 hover:underline font-semibold"
                  >
                    Trimestral
                  </button>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => setFormMonths([6, 12])}
                    className="text-blue-600 hover:underline font-semibold"
                  >
                    Semestral
                  </button>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => setFormMonths([])}
                    className="text-slate-500 hover:underline"
                  >
                    Limpiar
                  </button>
                </div>
              </div>

              {/* Recursos */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Recursos Humanos</label>
                  <input
                    type="text"
                    value={formResourceHuman}
                    onChange={e => setFormResourceHuman(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Recursos Técnicos</label>
                  <input
                    type="text"
                    value={formResourceTech}
                    onChange={e => setFormResourceTech(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Presupuesto ($ COP)</label>
                  <input
                    type="number"
                    value={formResourceFin}
                    onChange={e => setFormResourceFin(Number(e.target.value))}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Evidencias Esperadas *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Acta firmada, lista de asistencia, informe..."
                    value={formExpectedEvidences}
                    onChange={e => setFormExpectedEvidences(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Prioridad</label>
                  <select
                    value={formPriority}
                    onChange={e => setFormPriority(e.target.value as any)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="ALTA">Alta</option>
                    <option value="MEDIA">Media</option>
                    <option value="BAJA">Baja</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowAddActivityModal(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm"
              >
                {editingActivity ? 'Actualizar Actividad' : 'Guardar en el Plan Anual'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
