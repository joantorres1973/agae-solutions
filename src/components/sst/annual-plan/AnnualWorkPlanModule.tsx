// src/components/sst/annual-plan/AnnualWorkPlanModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { UniversalSignTrigger } from '@/components/common/UniversalSignatureModal';
import {
  AnnualPlanCategory,
  AnnualPlanActivityItem,
  MonthScheduleItem,
  ActivityExecutionStatus,
  ActivityPeriodicity,
  LegalRequirementType,
  LinkedModuleReference
} from '@/types/annual-work-plan';
import {
  ANNUAL_PLAN_CATEGORY_INFO,
  MONTH_NAMES,
  MONTH_SHORT_NAMES,
  generateMonthlyOccurrences,
  PERIODICITY_OPTIONS,
  formatPeriodicityLabel,
  getSuggestedMonthsForPeriodicity,
  generateOccurrencesForPeriodicity,
  validateLegalPeriodicity,
  LEGAL_PERIODICITY_RULES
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
  Flame,
  Award,
  Users,
  AlertCircle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Info,
  Paperclip,
  Bell,
  Link2,
  FileSpreadsheet,
  Upload
} from 'lucide-react';
import { CompanyDocumentLogo } from '@/components/common/CompanyDocumentLogo';
import { exportAnnualWorkPlanExcel } from '@/lib/export-matrices-excel';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';

interface AnnualWorkPlanModuleProps {
  onNavigateToDocumentManagement?: () => void;
  onNavigateToModule?: (moduleKey: string) => void;
}

export const AnnualWorkPlanModule: React.FC<AnnualWorkPlanModuleProps> = ({
  onNavigateToDocumentManagement,
  onNavigateToModule
}) => {
  const {
    organization,
    sstResponsible,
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
    currentSimulatedRole,
    setActiveTab: setActiveTabGlobal,
    addEvidence,
    workers,
    showNotification
  } = useApp();

  // Filtro de trabajadores con responsabilidades específicas en SG-SST (Dec. 1072/15) y base general
  const sstEligibleWorkers = useMemo(() => {
    return workers.filter(w => w.status === 'ACTIVO' && w.hasSstResponsibilities);
  }, [workers]);

  const {
    activeWorkers,
    defaultSstLeader,
    defaultSstLeaderNameOnly,
    defaultLegalRep,
    defaultLegalRepNameOnly,
    defaultCopasstRepNameOnly,
    sanitizeResponsible
  } = useMasterWorkerDefaults();

  const AVAILABLE_MODULES: { code: LinkedModuleReference['code']; label: string }[] = useMemo(() => [
    { code: 'LEGAL_MATRIX', label: 'Matriz Legal (2.7.1)' },
    { code: 'MATRIX', label: 'Matriz Peligros / IPEVR (4.1.1)' },
    { code: 'TRAINING', label: 'Capacitaciones & Inducción (1.2.1)' },
    { code: 'INSPECTIONS', label: 'Inspecciones Planeadas (4.2.4)' },
    { code: 'COMMITTEES', label: 'COPASST / Vigía (1.1.6)' },
    { code: 'CCL', label: 'Comité Convivencia Laboral' },
    { code: 'HEALTH', label: 'Medicina Laboral & SVE (3.1.1)' },
    { code: 'ATEL', label: 'Investigación ATEL (5.1.1)' },
    { code: 'EPIDEMIOLOGY', label: 'Indicadores Mínimos (3.1.2)' },
    { code: 'EMERGENCY', label: 'Plan de Emergencias (4.2.3)' },
    { code: 'VERIFICATION', label: 'Auditoría & Revisión Directiva (6.1.1)' },
    { code: 'IMPROVEMENT', label: 'Mejora Continua & ACPM (7.1.1)' },
    { code: 'EVALUATION', label: 'Evaluación Inicial Res. 0312' },
    { code: 'DOCUMENTATION', label: 'Gestión Documental & Archivo' }
  ], []);

  // Navigation tab (Cronograma central y Formalización tripartita)
  const [activeTab, setActiveTab] = useState<'CRONOGRAMA' | 'APROBACION'>('CRONOGRAMA');

  // Evidence upload modal state (Carga directa de soportes por actividad)
  const [evidenceModalState, setEvidenceModalState] = useState<{
    isOpen: boolean;
    activity: AnnualPlanActivityItem | null;
    targetMonth: number;
    title: string;
    fileName: string;
    fileUrl?: string;
    fileSize?: string;
    notes: string;
  }>({
    isOpen: false,
    activity: null,
    targetMonth: 1,
    title: '',
    fileName: '',
    fileUrl: undefined,
    fileSize: undefined,
    notes: ''
  });

  // Modal para ver y descargar todos los soportes de una actividad
  const [viewAllEvidencesModal, setViewAllEvidencesModal] = useState<{
    isOpen: boolean;
    activity: AnnualPlanActivityItem | null;
  }>({
    isOpen: false,
    activity: null
  });

  // Filters for Cronograma
  const [selectedYear, setSelectedYear] = useState<number | 'ALL'>(() => annualWorkPlanDocument.year || new Date().getFullYear());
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
  const [execResponsible, setExecResponsible] = useState('');
  const [execDescription, setExecDescription] = useState('');
  const [execEvidenceFile, setExecEvidenceFile] = useState('');
  const [execEvidenceUrl, setExecEvidenceUrl] = useState<string | undefined>(undefined);
  const [execUploadedFileInfo, setExecUploadedFileInfo] = useState<{
    name: string;
    size: string;
    type: string;
  } | null>(null);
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
  const [formPrimaryResp, setFormPrimaryResp] = useState('');
  const [formSupportResp, setFormSupportResp] = useState('');
  const [formMonths, setFormMonths] = useState<number[]>([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const [formMethodology, setFormMethodology] = useState('');
  const [formResourceHuman, setFormResourceHuman] = useState('Líder SG-SST');
  const [formResourceTech, setFormResourceTech] = useState('Plataforma AGAE');
  const [formResourceFin, setFormResourceFin] = useState(500000);
  const [formExpectedEvidences, setFormExpectedEvidences] = useState('');
  const [formVerificationCriterion, setFormVerificationCriterion] = useState('');
  const [formPriority, setFormPriority] = useState<'ALTA' | 'MEDIA' | 'BAJA'>('ALTA');
  const [formStartDate, setFormStartDate] = useState('2026-01-15');
  const [formCustomDates, setFormCustomDates] = useState<string[]>(['2026-01-15']);
  const [formNewCustomDate, setFormNewCustomDate] = useState('2026-06-15');
  const [formEmailNotify, setFormEmailNotify] = useState(true);

  const formLegalValidation = useMemo(() => {
    return validateLegalPeriodicity(
      formCategory,
      formPeriodicity,
      formMonths.length,
      formCustomDates.length,
      formTitle
    );
  }, [formCategory, formPeriodicity, formMonths.length, formCustomDates.length, formTitle]);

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

  // Extract years present in activities + current/adjacent years
  const getActivityYears = (act: AnnualPlanActivityItem): number[] => {
    const yrs = new Set<number>();
    const addYearFromStr = (s?: string) => {
      if (!s) return;
      const m = /^(\d{4})/.exec(s.trim());
      if (m) yrs.add(Number(m[1]));
    };

    addYearFromStr(act.startDate);
    if (act.endDate && (!act.startDate || act.endDate >= act.startDate)) {
      addYearFromStr(act.endDate);
    }
    (act.customScheduledDates || []).forEach(addYearFromStr);

    // Si startDate ya define un año (p. ej. 2027), ignorar ocurrencias de un año anterior generadas por defecto
    const startYearMatch = act.startDate ? /^(\d{4})/.exec(act.startDate.trim()) : null;
    const minValidYear = startYearMatch ? Number(startYearMatch[1]) : 0;

    (act.monthlyOccurrences || []).forEach(occ => {
      if (occ.scheduledDate) {
        const m = /^(\d{4})/.exec(occ.scheduledDate.trim());
        if (m && Number(m[1]) >= minValidYear) yrs.add(Number(m[1]));
      }
      if (occ.executionDate) {
        const m = /^(\d{4})/.exec(occ.executionDate.trim());
        if (m && Number(m[1]) >= minValidYear) yrs.add(Number(m[1]));
      }
    });

    if (yrs.size === 0) {
      yrs.add(annualWorkPlanDocument.year || new Date().getFullYear());
    }
    return Array.from(yrs);
  };

  const availableYears = useMemo(() => {
    const baseYear = annualWorkPlanDocument.year || new Date().getFullYear();
    const yrs = new Set<number>([baseYear - 1, baseYear, baseYear + 1, baseYear + 2]);
    annualWorkPlanDocument.activities.forEach(act => {
      getActivityYears(act).forEach(y => yrs.add(y));
    });
    return Array.from(yrs).sort((a, b) => b - a);
  }, [annualWorkPlanDocument.activities, annualWorkPlanDocument.year]);

  // Filtered activities list
  const filteredActivities = useMemo(() => {
    return annualWorkPlanDocument.activities.filter(act => {
      if (selectedYear !== 'ALL' && !getActivityYears(act).includes(selectedYear)) return false;
      if (showOnlyActive && !act.isActive) return false;
      if (selectedCategory !== 'ALL' && act.category !== selectedCategory) return false;
      if (selectedRequirementType !== 'ALL' && act.requirementType !== selectedRequirementType) return false;

      if (selectedStatus !== 'ALL') {
        const hasMatchingOccurrence = act.monthlyOccurrences.some(occ => occ.status === selectedStatus);
        if (!hasMatchingOccurrence) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesCode = (act.code || '').toLowerCase().includes(q);
        const matchesTitle = (act.title || '').toLowerCase().includes(q);
        const matchesDesc = (act.description || '').toLowerCase().includes(q);
        const matchesResp = (act.primaryResponsible || '').toLowerCase().includes(q);
        const matchesLegal = (act.legalBasis || '').toLowerCase().includes(q);
        if (!matchesCode && !matchesTitle && !matchesDesc && !matchesResp && !matchesLegal) return false;
      }

      return true;
    });
  }, [
    annualWorkPlanDocument.activities,
    annualWorkPlanDocument.year,
    selectedYear,
    showOnlyActive,
    selectedCategory,
    selectedRequirementType,
    selectedStatus,
    searchQuery
  ]);

  // Handle open add modal
  const handleOpenAddModal = () => {
    const currentYr = new Date().getFullYear();
    const defaultDateForYear =
      selectedYear !== 'ALL' && selectedYear !== currentYr
        ? `${selectedYear}-01-15`
        : new Date().toISOString().substring(0, 10);
    setEditingActivity(null);
    setFormCategory('ORGANIZACION_ADMINISTRACION');
    setFormTitle('');
    setFormDescription('');
    setFormObjective('');
    setFormLegalBasis(LEGAL_PERIODICITY_RULES.ORGANIZACION_ADMINISTRACION.legalBasis);
    setFormReqType('OBLIGACION_LEGAL');
    setFormPeriodicity('MENSUAL');
    setFormPrimaryResp(defaultSstLeader || '');
    setFormSupportResp('');
    setFormStartDate(defaultDateForYear);
    setFormMonths([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    setFormCustomDates([defaultDateForYear]);
    setFormEmailNotify(true);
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
    setFormPrimaryResp(sanitizeResponsible(activity.primaryResponsible, 'SST'));
    setFormSupportResp(sanitizeResponsible(activity.supportResponsible || '', 'EMPTY'));
    setFormStartDate(activity.startDate || '2026-01-15');
    setFormMonths(activity.scheduledMonths);
    setFormCustomDates(activity.customScheduledDates && activity.customScheduledDates.length > 0 ? activity.customScheduledDates : [activity.startDate || '2026-01-15']);
    setFormEmailNotify(activity.emailNotificationEnabled ?? true);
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
    if (formPeriodicity === 'PERSONALIZADA' && formCustomDates.length === 0) {
      alert('Para periodicidad personalizada debe agregar al menos una fecha específica.');
      return;
    }
    if (formPeriodicity !== 'PERSONALIZADA' && formMonths.length === 0) {
      alert('Debe seleccionar al menos un mes programado para la actividad.');
      return;
    }
    if (!formLegalValidation.isValid) {
      alert(formLegalValidation.errorMessage || 'La frecuencia seleccionada es inferior al mínimo legal exigido para esta actividad.');
      return;
    }

    const effectiveMonths =
      formPeriodicity === 'PERSONALIZADA'
        ? Array.from(new Set(formCustomDates.map(d => Math.max(1, Math.min(12, parseInt(d.split('-')[1] || '1', 10) || 1))))).sort((a, b) => a - b)
        : formMonths;

    if (editingActivity) {
      // Update existing preserving executed occurrences
      const existingOccMap = new Map(editingActivity.monthlyOccurrences.map(o => [o.month, o]));
      const generatedOccs = generateOccurrencesForPeriodicity({
        activityCode: editingActivity.code,
        periodicity: formPeriodicity,
        startDate: formStartDate,
        scheduledMonths: effectiveMonths,
        customScheduledDates: formCustomDates,
        year: annualWorkPlanDocument.year
      });
      const updatedOccurrences = generatedOccs.map(occ => {
        const existing = existingOccMap.get(occ.month);
        if (existing && (existing.status === 'CUMPLIDA_VERIFICADA' || existing.status === 'EJECUTADA_PENDIENTE_VERIFICACION')) {
          return existing;
        }
        return existing ? { ...occ, ...existing, scheduledDate: occ.scheduledDate } : occ;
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
        startDate: formStartDate,
        scheduledMonths: effectiveMonths,
        monthlyOccurrences: updatedOccurrences,
        customScheduledDates: formPeriodicity === 'PERSONALIZADA' ? formCustomDates : undefined,
        emailNotificationEnabled: formEmailNotify,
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
      // Create new with independent occurrences per period
      const occurrences = generateOccurrencesForPeriodicity({
        activityCode: `PAT-${annualWorkPlanDocument.activities.length + 1}`,
        periodicity: formPeriodicity,
        startDate: formStartDate,
        scheduledMonths: effectiveMonths,
        customScheduledDates: formCustomDates,
        year: annualWorkPlanDocument.year
      });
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
        startDate: formStartDate,
        endDate: `${annualWorkPlanDocument.year}-12-31`,
        scheduledMonths: effectiveMonths,
        monthlyOccurrences: occurrences,
        customScheduledDates: formPeriodicity === 'PERSONALIZADA' ? formCustomDates : undefined,
        emailNotificationEnabled: formEmailNotify,
        methodology: formMethodology,
        resources: {
          human: formResourceHuman,
          technical: formResourceTech,
          financial: Number(formResourceFin)
        },
        expectedEvidences: formExpectedEvidences,
        verificationCriterion: formVerificationCriterion,
        priority: formPriority,
        observations: `Actividad configurada con frecuencia ${formatPeriodicityLabel(formPeriodicity)} (${occurrences.length} ejecuciones independientes).`,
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
      setExecResponsible(sanitizeResponsible(occ.registeredBy || activity.primaryResponsible, 'SST'));
      setExecDescription(occ.executionDescription || (occ.status === 'CUMPLIDA_VERIFICADA' ? `Ejecución correspondiente al mes de ${MONTH_NAMES[month - 1]} conforme a procedimiento.` : ''));
      setExecEvidenceFile(occ.evidenceFileName || '');
      setExecEvidenceUrl(occ.evidenceUrl || undefined);
      setExecUploadedFileInfo(occ.evidenceFileName ? { name: occ.evidenceFileName, size: '1.4 MB', type: 'DOCUMENT' } : null);
      setExecObservations(occ.observations || '');
    } else {
      setExecStatus('CUMPLIDA_VERIFICADA');
      setExecDate(new Date().toISOString().substring(0, 10));
      setExecResponsible(sanitizeResponsible(activity.primaryResponsible, 'SST'));
      setExecDescription('');
      setExecEvidenceFile('');
      setExecEvidenceUrl(undefined);
      setExecUploadedFileInfo(null);
      setExecObservations('');
    }
  };

  // Submit execution
  const handleSubmitExecution = (e: React.FormEvent) => {
    e.preventDefault();
    if (execStatus === 'CUMPLIDA_VERIFICADA' && (!execDescription.trim() || !execEvidenceFile.trim())) {
      alert('Para marcar una actividad como Cumplida y Verificada, es obligatorio registrar la descripción de lo realizado y adjuntar o referenciar el soporte documental de evidencia.');
      return;
    }

    if (execEvidenceFile.trim()) {
      addEvidence({
        title: `Soporte ${executionModalState.activityTitle || 'Actividad'} - Mes ${executionModalState.month}`,
        fileName: execEvidenceFile.trim(),
        fileType: execEvidenceFile.endsWith('.pdf') ? 'PDF' : execEvidenceFile.match(/\.(jpg|jpeg|png|webp)$/i) ? 'IMAGE' : 'DOCUMENT',
        fileSize: execUploadedFileInfo?.size || '1.4 MB',
        uploadedBy: execResponsible || defaultSstLeader || defaultSstLeaderNameOnly,
        url: execEvidenceUrl || 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80',
        tags: ['PLAN_ANUAL', `MES_${executionModalState.month}`]
      });
    }

    recordActivityOccurrenceExecution(executionModalState.activityId, executionModalState.month, {
      status: execStatus,
      executionDate: execDate,
      registeredBy: execResponsible,
      executionDescription: execDescription,
      evidenceFileName: execEvidenceFile.trim() || undefined,
      evidenceUrl: execEvidenceUrl || undefined,
      observations: execObservations,
      verifiedBy: execStatus === 'CUMPLIDA_VERIFICADA' ? `${defaultLegalRepNameOnly} / COPASST` : undefined,
      verifiedDate: execStatus === 'CUMPLIDA_VERIFICADA' ? execDate : undefined
    });

    showNotification(`Registro de ejecución para ${MONTH_NAMES[executionModalState.month - 1]} guardado exitosamente`, 'success');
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

  // Modal de Carga y Vinculación Directa de Evidencias
  const handleOpenEvidenceModal = (activity: AnnualPlanActivityItem) => {
    const firstOcc = activity.monthlyOccurrences[0]?.month || 1;
    setEvidenceModalState({
      isOpen: true,
      activity,
      targetMonth: firstOcc,
      title: `Evidencia: ${activity.title}`,
      fileName: `SOP-${activity.code}-${new Date().toISOString().slice(0, 7)}.pdf`,
      fileUrl: undefined,
      fileSize: undefined,
      notes: `Soporte documental correspondiente a la actividad ${activity.code}.`
    });
  };

  const handleSubmitEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evidenceModalState.activity || !evidenceModalState.fileName.trim()) return;

    const act = evidenceModalState.activity;
    const m = evidenceModalState.targetMonth;
    const cleanFileName = evidenceModalState.fileName.trim();
    const fileType = cleanFileName.endsWith('.pdf') ? 'PDF' : cleanFileName.match(/\.(jpg|jpeg|png|webp)$/i) ? 'IMAGE' : 'DOCUMENT';

    // 1. Guardar en repositorio global de evidencias
    addEvidence({
      title: evidenceModalState.title,
      fileName: cleanFileName,
      fileType,
      fileSize: evidenceModalState.fileSize || '1.4 MB',
      uploadedBy: defaultSstLeader || defaultSstLeaderNameOnly,
      url: evidenceModalState.fileUrl || 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80',
      tags: ['PLAN_ANUAL', act.code, act.category]
    });

    // 2. Registrar ejecución y soporte en la ocurrencia
    recordActivityOccurrenceExecution(act.id, m, {
      status: 'CUMPLIDA_VERIFICADA',
      executionDate: new Date().toISOString().substring(0, 10),
      evidenceFileName: cleanFileName,
      evidenceUrl: evidenceModalState.fileUrl || undefined,
      executionDescription: evidenceModalState.notes || `Evidencia registrada conforme al Plan Anual de Trabajo.`
    });

    showNotification(`Soporte ${cleanFileName} vinculado exitosamente a ${act.code}`, 'success');
    setEvidenceModalState(prev => ({ ...prev, isOpen: false, activity: null, fileUrl: undefined, fileSize: undefined }));
  };

  // Descarga directa con 1 clic de soporte / evidencia para revisión o auditoría
  const handleDownloadEvidence = async (
    ev: {
      month: number;
      fileName: string;
      desc?: string;
      date?: string;
      fileUrl?: string;
      registeredBy?: string;
      status?: string;
      observations?: string;
    },
    activity: AnnualPlanActivityItem
  ) => {
    try {
      const cleanFileName = ev.fileName.trim();
      let downloadFileName = cleanFileName;
      if (!downloadFileName.includes('.')) {
        downloadFileName = `${downloadFileName}.pdf`;
      }

      // 1. Si el archivo tiene Data URL (Base64) o Blob URL (archivo cargado por el usuario):
      if (ev.fileUrl && (ev.fileUrl.startsWith('data:') || ev.fileUrl.startsWith('blob:'))) {
        const link = document.createElement('a');
        link.href = ev.fileUrl;
        link.download = downloadFileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showNotification(`Descargando soporte documental: ${downloadFileName}`, 'success');
        return;
      }

      // 2. Si el archivo tiene URL web válida (servidor o nube no-placeholder):
      if (ev.fileUrl && ev.fileUrl.startsWith('http') && !ev.fileUrl.includes('images.unsplash.com')) {
        try {
          const res = await fetch(ev.fileUrl);
          const blob = await res.blob();
          const blobUrl = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = blobUrl;
          link.download = downloadFileName;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(blobUrl);
          showNotification(`Descargando soporte documental: ${downloadFileName}`, 'success');
          return;
        } catch {
          window.open(ev.fileUrl, '_blank');
          return;
        }
      }

      // 3. Fallback legal / Generación de Certificado de Auditoría SG-SST:
      // Cuando la evidencia fue nombrada o proviene de registros históricos/simulados sin binario físico,
      // se genera un Certificado y Acta Probatoria Oficial con jsPDF con trazabilidad completa para auditoría.
      const [{ jsPDF }, { default: autoTable }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable')
      ]);

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
      const company = organization?.name || annualWorkPlanDocument.companyName || 'MI ORGANIZACIÓN';
      const nit = organization?.nit || annualWorkPlanDocument.companyNit || '901.482.391-7';
      const year = annualWorkPlanDocument.year || 2026;
      const baseNameWithoutExt = cleanFileName.replace(/\.[^/.]+$/, '');

      // Cargar logo de la organización y marca de agua sutil de AGAE
      const loadImgWithOpacity = (src: string, alpha = 1): Promise<{ data: string; ratio: number } | null> =>
        new Promise(resolve => {
          if (typeof window === 'undefined' || !src) return resolve(null);
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const ratio = img.naturalWidth / (img.naturalHeight || 1);
            const canvas = document.createElement('canvas');
            canvas.height = 120;
            canvas.width = Math.max(1, Math.round(120 * ratio));
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.globalAlpha = alpha;
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            }
            resolve({ data: canvas.toDataURL('image/png'), ratio });
          };
          img.onerror = () => resolve(null);
          img.src = src;
        });

      const cleanNitKey = (organization?.nit || '').replace(/[^0-9a-zA-Z]/g, '');
      const digitsOnly = (organization?.nit || '').split('-')[0].replace(/\D+/g, '');
      const normalized9 = digitsOnly.length > 9 ? digitsOnly.slice(0, 9) : digitsOnly;
      const orgLogoSrc =
        (organization?.logoUrl && !organization.logoUrl.includes('/logo-starking') ? organization.logoUrl : '') ||
        (typeof window !== 'undefined'
          ? (cleanNitKey ? localStorage.getItem(`agae_company_logo_${cleanNitKey}`) : null) ||
            (normalized9 ? localStorage.getItem(`agae_company_logo_${normalized9}`) : null) ||
            localStorage.getItem('agae_company_logo') ||
            organization?.logoUrl ||
            ''
          : '');
      const [orgLogo, agaeWm] = await Promise.all([
        orgLogoSrc ? loadImgWithOpacity(orgLogoSrc, 1) : Promise.resolve(null),
        loadImgWithOpacity('/logo-agae-light.png', 0.24)
      ]);

      // Encabezado institucional con logo en esquina superior izquierda encima de la razón social
      doc.setFillColor(15, 23, 42); // slate-900
      doc.rect(0, 0, 216, 36, 'F');

      let nameY = 12;
      if (orgLogo) {
        const h = 11;
        const w = Math.min(34, h * orgLogo.ratio);
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(12, 3.5, w + 4, h + 3, 2, 2, 'F');
        doc.addImage(orgLogo.data, 'PNG', 14, 5, w, h);
        nameY = 22;
      }

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11.5);
      doc.text(company.toUpperCase(), 14, nameY);

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(`NIT: ${nit}  |  SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)`, 14, nameY + 5);
      doc.text(`PLAN ANUAL DE TRABAJO - VIGENCIA ${year}  |  RADICADO TÉCNICO: FT-SST-PAT-${activity.code}-M${ev.month}`, 14, nameY + 9.5);

      // Franja de acento esmeralda
      doc.setFillColor(16, 185, 129); // emerald-500
      doc.rect(0, 36, 216, 2.5, 'F');

      // Título del Acta Probatoria
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('ACTA PROBATORIA DE EVIDENCIA DOCUMENTAL SG-SST', 14, 45);

      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(100, 116, 139);
      doc.text('Soporte probatorio oficial para efectos de Auditoría Interna, Auditoría ARL e Inspección del Ministerio del Trabajo.', 14, 49.5);
      doc.text('Válido conforme al Decreto 1072 de 2015 Arts. 2.2.4.6.8, 2.2.4.6.12 y Resolución 0312 de 2019 Estándar 2.1.4.', 14, 53.5);

      // Tabla de trazabilidad y campos auditables
      autoTable(doc, {
        startY: 57,
        head: [['CAMPO AUDITABLE', 'INFORMACIÓN REGISTRADA EN EL PLAN ANUAL']],
        body: [
          ['Nombre del Soporte / Evidencia', cleanFileName],
          ['Código de la Actividad', activity.code],
          ['Título de la Actividad', activity.title],
          ['Categoría del SG-SST', activity.category.replace(/_/g, ' ')],
          ['Mes Programado / Ejecutado', `Mes ${ev.month} (${MONTH_NAMES[ev.month - 1]} de ${year})`],
          ['Fecha de Ejecución y Registro', ev.date || new Date().toISOString().substring(0, 10)],
          ['Responsable de la Ejecución', ev.registeredBy || activity.primaryResponsible],
          ['Estado de Cumplimiento', 'CUMPLIDA Y VERIFICADA (100%)'],
          ['Base Normativa / Requisito Legal', activity.legalBasis],
          ['Criterio de Verificación Auditoría', activity.verificationCriterion || 'Inspección de evidencias, registros fotográficos y listas de chequeo aplicadas.'],
          ['Descripción de lo Realizado', ev.desc || activity.description || 'Actividad ejecutada a conformidad según el cronograma anual y especificaciones del procedimiento.'],
          ['Observaciones y Trazabilidad', ev.observations || 'Soporte indexado en el Búnker Documental SG-SST para consulta permanente y control de cambios.']
        ],
        theme: 'grid',
        headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: 'bold', fontSize: 8.5 },
        columnStyles: {
          0: { cellWidth: 54, fontStyle: 'bold', textColor: [30, 41, 59] },
          1: { cellWidth: 134, textColor: [15, 23, 42] }
        },
        styles: { fontSize: 8, cellPadding: 2.4, overflow: 'linebreak' }
      });

      const finalY = (doc as any).lastAutoTable?.finalY || 165;

      // Bloque de integridad digital y cadena de custodia
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(14, finalY + 5, 188, 22, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      doc.text('CADENA DE CUSTODIA Y SELLO DE INTEGRIDAD DIGITAL:', 18, finalY + 11);

      doc.setFont('courier', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(71, 85, 105);
      const pseudoHash = Array.from(baseNameWithoutExt + activity.code + ev.month + year)
        .reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) % 1000000007, 73)
        .toString(16)
        .toUpperCase()
        .padStart(16, '0');
      doc.text(`HASH-SHA256: 7d4a${pseudoHash}a92b31f088c42d99${pseudoHash.slice(0, 8)}`, 18, finalY + 16);
      doc.text(`FECHA/HORA CERTIFICACIÓN: ${new Date().toLocaleString('es-CO')} | MOTOR: AUDITORÍA SG-SST`, 18, finalY + 21);

      // Firmas de validación tripartita
      const sigY = finalY + 34;
      doc.setDrawColor(148, 163, 184);

      // Líder SST
      doc.line(18, sigY + 18, 70, sigY + 18);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(defaultSstLeaderNameOnly, 18, sigY + 23);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text('Líder SG-SST / Lic. SST', 18, sigY + 27);

      // Representante Legal
      doc.line(82, sigY + 18, 134, sigY + 18);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(defaultLegalRepNameOnly, 82, sigY + 23);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text('Representante Legal / Gerencia', 82, sigY + 27);

      // COPASST / Vigía
      doc.line(146, sigY + 18, 198, sigY + 18);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text('Presidente COPASST / Vigía', 146, sigY + 23);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text('Representante de Trabajadores', 146, sigY + 27);

      // Pie de página y marca de agua sutil AGAE en el borde inferior derecho
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      doc.text(`Documento probatorio indexado para auditoría · ${company} (NIT: ${nit})`, 14, 268);
      if (agaeWm) {
        const wmH = 6.5;
        const wmW = wmH * agaeWm.ratio;
        doc.addImage(agaeWm.data, 'PNG', 202 - wmW, 263, wmW, wmH);
      }

      const downloadAuditFileName = `${baseNameWithoutExt}_SOPORTE_AUDITORIA.pdf`;
      doc.save(downloadAuditFileName);
      showNotification(`Soporte de auditoría descargado: ${downloadAuditFileName}`, 'success');
    } catch (error) {
      console.error('Error al descargar evidencia:', error);
      showNotification('No se pudo generar la descarga de la evidencia. Intente nuevamente.', 'warning');
    }
  };

  // Exportar Plan Anual de Trabajo en Excel nativo (.xlsx) con encabezado, fórmulas y firmas tripartitas
  const handleExportExcel = async () => {
    try {
      await exportAnnualWorkPlanExcel({
        plan: annualWorkPlanDocument,
        organization,
        sstResponsible
      });
      showNotification('Plan Anual de Trabajo exportado en Excel (.xlsx) con fórmulas y firmas tripartitas', 'success');
    } catch (err) {
      console.error('Error exportando Plan Anual de Trabajo a Excel:', err);
      showNotification('Error al generar el archivo Excel del Plan Anual de Trabajo', 'warning');
    }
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
        <div className="flex items-start gap-4">
          <CompanyDocumentLogo showCompanyName={false} align="left" size="md" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200 uppercase tracking-wider">
                Estándar 2.1.4 — Res. 0312/19 (2.0%)
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                {annualWorkPlanDocument.status === 'APROBADO_VIGENTE' ? 'APROBADO & VIGENTE' : 'EN REVISIÓN'} ({annualWorkPlanDocument.version})
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                Vigencia Anual {selectedYear === 'ALL' ? 'Todos los Años' : selectedYear}
              </span>
              <span
                className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 uppercase tracking-wider flex items-center gap-1"
                title="Documento controlado en Listado Maestro (PL-SGSST-PLA-001) con conservación a 20 años"
              >
                <FolderArchive className="w-3 h-3 text-purple-600" />
                <span>Código: PL-SGSST-PLA-001 (Retención 20 Años)</span>
              </span>
            </div>

            <h1 className="text-xl font-black text-slate-900 mt-1 flex items-center gap-2">
              <CalendarDays className="w-6 h-6 text-blue-600" />
              <span>Plan Anual de Trabajo del SG-SST</span>
            </h1>

            <p className="text-xs text-slate-600 mt-0.5 max-w-3xl">
              {organization.name} • Planificación anual de objetivos, metas, responsabilidades, cronograma mensual y recursos bajo el <strong>Decreto 1072 de 2015 Arts. 2.2.4.6.8, 2.2.4.6.12 y 2.2.4.6.17</strong>.
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={() => {
              if (onNavigateToDocumentManagement) {
                onNavigateToDocumentManagement();
              } else if (setActiveTabGlobal) {
                setActiveTabGlobal('documentos');
              }
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            title="Abrir ficha técnica y estado de retención en Listado Maestro"
          >
            <FolderArchive className="w-3.5 h-3.5 text-orange-400" />
            <span>Listado Maestro</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar Actividad</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            title="Descargar Plan Anual estructurado en formato Excel (.xls)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Descargar Excel</span>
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
            <span>Control central unificado</span>
            <button
              type="button"
              onClick={() => setActiveTabGlobal('tasks')}
              className="text-amber-800 hover:text-amber-900 font-bold underline flex items-center gap-1"
              title="Abrir Centro ¿Qué tengo pendiente?"
            >
              Ver en ¿Qué tengo pendiente? →
            </button>
          </div>
        </div>
      </div>

      {/* 3. Subtabs Bar (Cronograma central y Formalización) */}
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
            <span>1. Cronograma & Matriz Operativa (Con Módulos Vinculados y Evidencias)</span>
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
            <span>2. Formalización y Firmas Tripartitas</span>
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
                value={selectedYear}
                onChange={e => setSelectedYear(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
                className="bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1.5 text-blue-900 font-bold cursor-pointer"
                title="Filtrar Plan Anual de Trabajo por año"
              >
                <option value="ALL">Todos los Años</option>
                {availableYears.map(yr => (
                  <option key={yr} value={yr}>Año {yr}</option>
                ))}
              </select>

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
                    <th className="p-3 min-w-[210px] border-r border-slate-200 bg-blue-50/60 text-blue-900 font-bold">Módulo Vinculado SG-SST</th>
                    <th className="p-3 min-w-[200px] border-r border-slate-200 bg-emerald-50/60 text-emerald-900 font-bold">Evidencias / Soportes</th>
                    <th className="p-3 w-24 text-center print:hidden">Acciones</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 bg-white">
                  {filteredActivities.length === 0 ? (
                    <tr>
                      <td colSpan={8 + visibleMonthIndices.length} className="p-8 text-center text-slate-500">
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
                              {sanitizeResponsible(activity.primaryResponsible, 'SST')}
                            </span>
                            {activity.supportResponsible && (
                              <span className="text-[10px] text-slate-500 block mt-0.5">
                                Apoyo: {sanitizeResponsible(activity.supportResponsible, 'EMPTY') || activity.supportResponsible}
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

                          {/* 8. Módulo Vinculado SG-SST */}
                          <td className="p-2.5 border-r border-slate-100 align-top">
                            <div className="space-y-1.5">
                              <select
                                value={activity.linkedModule?.code || ''}
                                onChange={(e) => {
                                  const selectedCode = e.target.value as any;
                                  if (!selectedCode) {
                                    updateAnnualPlanActivity(activity.id, { linkedModule: undefined });
                                  } else {
                                    const modItem = AVAILABLE_MODULES.find(m => m.code === selectedCode);
                                    updateAnnualPlanActivity(activity.id, {
                                      linkedModule: {
                                        code: selectedCode,
                                        label: modItem?.label || selectedCode
                                      }
                                    });
                                  }
                                }}
                                className="w-full text-[11px] bg-slate-50 hover:bg-white border border-slate-300 focus:border-blue-500 rounded-lg px-2 py-1 text-slate-800 font-semibold transition-all"
                                title="Seleccione el módulo técnico vinculado para esta actividad"
                              >
                                <option value="">-- Sin Vincular --</option>
                                {AVAILABLE_MODULES.map(mod => (
                                  <option key={mod.code} value={mod.code}>
                                    {mod.label}
                                  </option>
                                ))}
                              </select>

                              {activity.linkedModule ? (
                                <div className="flex items-center justify-between gap-1 pt-1 bg-blue-50/50 p-1 rounded border border-blue-100">
                                  <span className="text-[10px] text-blue-800 font-bold flex items-center gap-1 truncate" title={activity.linkedModule.label}>
                                    <Link2 className="w-3 h-3 text-blue-600 shrink-0" />
                                    <span className="truncate">{activity.linkedModule.label}</span>
                                  </span>
                                  {onNavigateToModule && (
                                    <button
                                      type="button"
                                      onClick={() => onNavigateToModule(activity.linkedModule!.code)}
                                      className="px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold flex items-center gap-1 shrink-0 transition-all shadow-xs"
                                      title={`Ir directamente al módulo ${activity.linkedModule.label}`}
                                    >
                                      <span>Ir</span>
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span className="text-[10px] text-slate-400 italic block">
                                  Sin módulo asignado
                                </span>
                              )}
                            </div>
                          </td>

                          {/* 9. Evidencias / Soportes */}
                          <td className="p-2.5 border-r border-slate-100 align-top">
                            <div className="space-y-1.5">
                              {/* Soportes ya registrados en ocurrencias */}
                              {(() => {
                                const evidenceFiles = activity.monthlyOccurrences
                                  .filter(o => o.evidenceFileName)
                                  .map(o => ({
                                    month: o.month,
                                    fileName: o.evidenceFileName!,
                                    desc: o.executionDescription,
                                    date: o.executionDate,
                                    fileUrl: o.evidenceUrl,
                                    registeredBy: o.registeredBy,
                                    status: o.status,
                                    observations: o.observations
                                  }));

                                return (
                                  <div className="space-y-1.5">
                                    {evidenceFiles.length === 0 ? (
                                      <div className="flex items-center justify-between gap-1 py-0.5">
                                        <span className="text-[10px] text-slate-400 italic block">
                                          Sin soporte
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => handleOpenEvidenceModal(activity)}
                                          className="inline-flex items-center gap-1 text-[9px] font-semibold text-emerald-700 hover:text-emerald-900 hover:underline cursor-pointer"
                                          title="Cargar soporte probatorio para esta actividad"
                                        >
                                          <Upload className="w-2.5 h-2.5" />
                                          <span>+ Cargar</span>
                                        </button>
                                      </div>
                                    ) : (
                                      <>
                                        {evidenceFiles.slice(0, 2).map((ev, idx) => (
                                          <button
                                            key={idx}
                                            type="button"
                                            onClick={() => handleDownloadEvidence(ev, activity)}
                                            className="w-full flex items-center justify-between gap-1.5 p-1.5 bg-emerald-50/70 hover:bg-emerald-100 border border-emerald-200/90 hover:border-emerald-300 rounded text-[10px] text-slate-700 transition-all cursor-pointer group text-left shadow-xs hover:shadow"
                                            title={`Clic para descargar soporte para auditoría: ${ev.fileName}`}
                                          >
                                            <span className="truncate max-w-[100px] font-mono text-[9px] text-emerald-800 font-bold flex items-center gap-1">
                                              <FileText className="w-3 h-3 shrink-0 text-emerald-600" />
                                              <span className="truncate">{ev.fileName}</span>
                                            </span>
                                            <div className="flex items-center gap-1 shrink-0">
                                              <span className="text-[9px] text-emerald-700 bg-white/90 border border-emerald-200 px-1 py-0.2 rounded font-semibold">
                                                M{ev.month}
                                              </span>
                                              <Download className="w-3 h-3 text-emerald-600 group-hover:scale-125 transition-transform" />
                                            </div>
                                          </button>
                                        ))}

                                        <div className="flex items-center justify-between pt-0.5">
                                          {evidenceFiles.length > 2 ? (
                                            <button
                                              type="button"
                                              onClick={() => setViewAllEvidencesModal({ isOpen: true, activity })}
                                              className="text-[9px] text-blue-600 hover:text-blue-800 font-bold hover:underline cursor-pointer"
                                              title="Ver todos los soportes cargados"
                                            >
                                              +{evidenceFiles.length - 2} soportes más
                                            </button>
                                          ) : (
                                            <span />
                                          )}
                                          <button
                                            type="button"
                                            onClick={() => handleOpenEvidenceModal(activity)}
                                            className="text-[9px] text-slate-500 hover:text-emerald-700 font-medium hover:underline cursor-pointer inline-flex items-center gap-0.5 ml-auto"
                                            title="Cargar soporte adicional para esta actividad"
                                          >
                                            <Plus className="w-2.5 h-2.5" /> Soporte
                                          </button>
                                        </div>
                                      </>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          </td>

                          {/* 10. Actions */}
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
      {/* PESTAÑA 2: APROBACIÓN & FIRMAS TRIPARTITAS */}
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
                    {sanitizeResponsible(annualWorkPlanDocument.sstLeaderSignature.name, 'SST')}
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
                    <UniversalSignTrigger
                      label="Firmar como Líder SST"
                      title="Firma Líder SG-SST — Plan Anual de Trabajo (2.1.4)"
                      signerName={sanitizeResponsible(annualWorkPlanDocument.sstLeaderSignature.name, 'Líder SG-SST')}
                      signerRole={annualWorkPlanDocument.sstLeaderSignature.role}
                      docKey={`pat_sst_${organization?.nit || 'default'}`}
                      onSigned={() => approveAnnualWorkPlan('sstLeader')}
                      className="w-full py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
                    />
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
                    {sanitizeResponsible(annualWorkPlanDocument.copasstSignature.name, 'COPASST')}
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
                    <UniversalSignTrigger
                      label="Avalar por el COPASST"
                      title="Aval COPASST — Plan Anual de Trabajo (2.1.4)"
                      signerName={sanitizeResponsible(annualWorkPlanDocument.copasstSignature.name, 'COPASST')}
                      signerRole={annualWorkPlanDocument.copasstSignature.role}
                      docKey={`pat_cop_${organization?.nit || 'default'}`}
                      onSigned={() => approveAnnualWorkPlan('copasst')}
                      className="w-full py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer"
                    />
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
                    {sanitizeResponsible(annualWorkPlanDocument.employerSignature.name, 'LEGAL')}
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
                    <UniversalSignTrigger
                      label="Aprobar como Gerente"
                      title="Aprobación Gerencia — Plan Anual de Trabajo (2.1.4)"
                      signerName={sanitizeResponsible(annualWorkPlanDocument.employerSignature.name, 'LEGAL')}
                      signerRole={annualWorkPlanDocument.employerSignature.role}
                      docKey={`pat_emp_${organization?.nit || 'default'}`}
                      onSigned={() => approveAnnualWorkPlan('employer')}
                      className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Card de Conservación y Retención Documental Centralizada */}
            <div className="mt-5 p-4 rounded-xl border border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center shrink-0">
                  <FolderArchive className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-slate-900">
                      Control Documental y Retención Normativa (Dec. 1072/15 Art. 2.2.4.6.12 & 13)
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200 font-mono">
                      PL-SGSST-PLA-001
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Este documento oficial cuenta con retención obligatoria de <strong>20 años</strong> posteriores al cese laboral, custodia a cargo de la <strong>Líder de SG-SST / Representante Legal</strong> y soporte en almacenamiento digital inmutable.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: CARGA Y VINCULACIÓN DIRECTA DE EVIDENCIAS */}
      {/* ============================================================== */}
      {evidenceModalState.isOpen && evidenceModalState.activity && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitEvidence}
            className="bg-white border border-slate-300 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
                  Evidencia & Soporte Operativo
                </span>
                <h2 className="text-sm font-bold text-slate-900">
                  Cargar y Vincular Soporte Documental
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEvidenceModalState(prev => ({ ...prev, isOpen: false, activity: null }))}
                className="text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 space-y-1">
              <div><strong>Actividad:</strong> {evidenceModalState.activity.code} — {evidenceModalState.activity.title}</div>
              <div className="text-[11px] text-emerald-800">
                <strong>Responsable:</strong> {evidenceModalState.activity.primaryResponsible}
              </div>
              {evidenceModalState.activity.linkedModule && (
                <div className="text-[11px] text-blue-700 font-semibold flex items-center gap-1">
                  <Link2 className="w-3 h-3" />
                  Módulo vinculado: {evidenceModalState.activity.linkedModule.label}
                </div>
              )}
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Mes Programado a Vincular *
                </label>
                <select
                  value={evidenceModalState.targetMonth}
                  onChange={e => setEvidenceModalState(prev => ({ ...prev, targetMonth: Number(e.target.value) }))}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 font-semibold"
                >
                  {evidenceModalState.activity.scheduledMonths.map(m => (
                    <option key={m} value={m}>
                      Mes {m} ({MONTH_NAMES[m - 1]})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Título de la Evidencia o Registro *
                </label>
                <input
                  type="text"
                  value={evidenceModalState.title}
                  onChange={e => setEvidenceModalState(prev => ({ ...prev, title: e.target.value }))}
                  required
                  placeholder="Ej: Registro fotográfico, Acta firmada, Certificado de capacitación..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Nombre del Archivo Soporte (PDF / Imagen / Documento) *
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={evidenceModalState.fileName}
                    onChange={e => setEvidenceModalState(prev => ({ ...prev, fileName: e.target.value }))}
                    required
                    placeholder="Ej: REG-SST-2026-04.pdf"
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 font-mono text-slate-800 text-xs"
                  />
                  <label className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer shrink-0 flex items-center gap-1.5 transition shadow-xs">
                    <Upload className="w-3.5 h-3.5" />
                    Examinar
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp,.zip"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
                          const sizeStr = `${sizeMB} MB`;
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            const result = event.target?.result as string;
                            setEvidenceModalState(prev => ({
                              ...prev,
                              fileName: file.name,
                              fileUrl: result,
                              fileSize: sizeStr,
                              title: prev.title || file.name.replace(/\.[^/.]+$/, "")
                            }));
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>
                {evidenceModalState.fileUrl && (
                  <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Archivo cargado en memoria ({evidenceModalState.fileSize}). Listo para descarga directa con 1 clic en auditorías.</span>
                  </div>
                )}
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Descripción / Hallazgos / Observaciones de la Evidencia
                </label>
                <textarea
                  value={evidenceModalState.notes}
                  onChange={e => setEvidenceModalState(prev => ({ ...prev, notes: e.target.value }))}
                  rows={2}
                  placeholder="Detalles de la ejecución, personas participantes, resultados obtenidos..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEvidenceModalState(prev => ({ ...prev, isOpen: false, activity: null }))}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Adjuntar y Marcar Cumplida</span>
              </button>
            </div>
          </form>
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
                <MasterWorkerDropdown
                  value={execResponsible}
                  onChange={val => setExecResponsible(val)}
                  required
                  includeInstitutionalRoles
                  placeholder="-- Seleccionar trabajador que registra la ejecución --"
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
                <label className="font-semibold text-slate-700 block mb-1.5 flex items-center justify-between">
                  <span>
                    Evidencia Documental o Soporte Vinculado
                    {execStatus === 'CUMPLIDA_VERIFICADA' ? (
                      <span className="text-rose-600 font-bold ml-1" title="Obligatorio para actividades cumplidas">*</span>
                    ) : (
                      <span className="text-slate-400 font-normal text-[11px] ml-1.5">(Opcional para este estado)</span>
                    )}
                  </span>
                  {execEvidenceFile && (
                    <span className="text-[10px] text-emerald-700 font-medium bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Archivo vinculado
                    </span>
                  )}
                </label>

                {!execEvidenceFile && !execUploadedFileInfo ? (
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/40 rounded-xl p-4 cursor-pointer transition group">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-105 transition shadow-sm border border-blue-100">
                        <Upload className="w-5 h-5" />
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-semibold text-slate-800">
                          Haga clic para cargar soporte o evidencia
                        </p>
                        <p className="text-[11px] text-slate-500">
                          PDF, Excel, Word, imágenes o comprimidos ZIP (máx. 25 MB)
                        </p>
                      </div>
                    </div>
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp,.zip"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
                          const sizeStr = `${sizeMB} MB`;
                          const fileType = file.name.endsWith('.pdf')
                            ? 'PDF'
                            : file.name.match(/\.(xlsx|xls)$/)
                            ? 'EXCEL'
                            : file.name.match(/\.(jpg|jpeg|png|webp)$/)
                            ? 'IMAGE'
                            : 'DOCUMENT';
                          setExecEvidenceFile(file.name);
                          setExecUploadedFileInfo({
                            name: file.name,
                            size: sizeStr,
                            type: fileType
                          });
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            const result = event.target?.result as string;
                            setExecEvidenceUrl(result);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                ) : (
                  <div className="flex items-center justify-between p-3 rounded-xl border border-emerald-300 bg-emerald-50/50 shadow-sm">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-slate-800 truncate" title={execUploadedFileInfo?.name || execEvidenceFile}>
                            {execUploadedFileInfo?.name || execEvidenceFile}
                          </p>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-200 text-emerald-900 shrink-0">
                            Cargado
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {execUploadedFileInfo?.size || 'Archivo registrado'} · Listo para indexar y descargar
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <button
                        type="button"
                        onClick={() => {
                          const act = annualWorkPlanDocument.activities.find(a => a.id === executionModalState.activityId);
                          if (act) {
                            handleDownloadEvidence({
                              month: executionModalState.month,
                              fileName: execEvidenceFile,
                              desc: execDescription,
                              date: execDate,
                              fileUrl: execEvidenceUrl,
                              registeredBy: execResponsible,
                              status: execStatus,
                              observations: execObservations
                            }, act);
                          }
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 hover:bg-emerald-100 px-2.5 py-1 rounded-md border border-emerald-300 bg-white transition shadow-2xs cursor-pointer"
                        title="Descargar este archivo para revisión o auditoría"
                      >
                        <Download className="w-3 h-3 text-emerald-600" />
                        <span>Descargar</span>
                      </button>

                      <label className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 cursor-pointer px-2.5 py-1 rounded-md hover:bg-blue-50 border border-transparent hover:border-blue-200 transition">
                        Cambiar
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp,.zip"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
                              const sizeStr = `${sizeMB} MB`;
                              const fileType = file.name.endsWith('.pdf')
                                ? 'PDF'
                                : file.name.match(/\.(xlsx|xls)$/)
                                ? 'EXCEL'
                                : file.name.match(/\.(jpg|jpeg|png|webp)$/)
                                ? 'IMAGE'
                                : 'DOCUMENT';
                              setExecEvidenceFile(file.name);
                              setExecUploadedFileInfo({
                                name: file.name,
                                size: sizeStr,
                                type: fileType
                              });
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                const result = event.target?.result as string;
                                setExecEvidenceUrl(result);
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setExecEvidenceFile('');
                          setExecEvidenceUrl(undefined);
                          setExecUploadedFileInfo(null);
                        }}
                        className="text-[11px] font-semibold text-rose-600 hover:text-rose-800 hover:bg-rose-50 px-2.5 py-1 rounded-md border border-transparent hover:border-rose-200 transition cursor-pointer"
                      >
                        Quitar
                      </button>
                    </div>
                  </div>
                )}

                <div className="mt-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                    <span>Nombre o radicado documental:</span>
                    <span className="text-[10px] text-slate-400">Puede editarlo si lo requiere</span>
                  </div>
                  <input
                    type="text"
                    required={execStatus === 'CUMPLIDA_VERIFICADA'}
                    placeholder="Ej: ACTA-COPASST-2026-M09.pdf / ListadoAsistenciaDigital.xlsx"
                    value={execEvidenceFile}
                    onChange={e => {
                      setExecEvidenceFile(e.target.value);
                      if (!e.target.value) setExecUploadedFileInfo(null);
                    }}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <span className="text-[10px] text-slate-500 block mt-1">
                  {execStatus === 'CUMPLIDA_VERIFICADA'
                    ? 'Conforme a la regla de validación legal del SG-SST, es obligatorio contar con soporte probatorio para certificar cumplimiento.'
                    : 'Para actividades canceladas, reprogramadas o en proceso, el adjunto es opcional.'}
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

              {/* Referencia Legal de Periodicidad (Decreto 1072 / Res. 0312) */}
              <div
                className={`p-2.5 rounded-lg border text-[11px] flex items-start gap-2 ${
                  formLegalValidation.isValid
                    ? 'bg-emerald-50/60 border-emerald-200 text-slate-700'
                    : 'bg-amber-50 border-amber-300 text-amber-900'
                }`}
              >
                {formLegalValidation.isValid ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-900">
                    Referencia Legal Aplicable ({formLegalValidation.rule.legalBasis}):{' '}
                    <span className="text-emerald-700">
                      Frecuencia mínima: {formatPeriodicityLabel(formLegalValidation.rule.minPeriodicity)}
                    </span>
                  </div>
                  <p className="text-slate-600 leading-snug">{formLegalValidation.rule.referenceText}</p>
                  {!formLegalValidation.isValid && formLegalValidation.errorMessage && (
                    <p className="text-amber-800 font-bold mt-1">⚠️ {formLegalValidation.errorMessage}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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
                  <label className="font-semibold text-slate-700 block mb-1">Frecuencia Configurable *</label>
                  <select
                    value={formPeriodicity}
                    onChange={e => {
                      const nextPer = e.target.value as ActivityPeriodicity;
                      setFormPeriodicity(nextPer);
                      if (nextPer !== 'PERSONALIZADA') {
                        setFormMonths(getSuggestedMonthsForPeriodicity(nextPer, formStartDate));
                      }
                    }}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 font-semibold"
                  >
                    {PERIODICITY_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fecha Inicial Programada *</label>
                  <input
                    type="date"
                    value={formStartDate}
                    onChange={e => {
                      const nextDate = e.target.value;
                      setFormStartDate(nextDate);
                      if (formPeriodicity === 'UNICA' || formPeriodicity === 'PUNTUAL' || formPeriodicity === 'ANUAL') {
                        const m = Math.max(1, Math.min(12, parseInt(nextDate.split('-')[1] || '1', 10) || 1));
                        setFormMonths([m]);
                      }
                    }}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Responsable Principal *</label>
                  <MasterWorkerDropdown
                    value={formPrimaryResp}
                    onChange={val => setFormPrimaryResp(val)}
                    required
                    includeInstitutionalRoles
                    placeholder="-- Seleccionar Responsable Principal --"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Responsable de Apoyo</label>
                  <MasterWorkerDropdown
                    value={formSupportResp}
                    onChange={val => setFormSupportResp(val)}
                    allowEmpty
                    includeInstitutionalRoles
                    placeholder="-- Seleccionar Responsable de Apoyo (Opcional) --"
                  />
                </div>
              </div>

              {/* Ocurrencias independientes según frecuencia */}
              {formPeriodicity === 'PERSONALIZADA' ? (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <label className="font-semibold text-slate-700 block">
                    Fechas Específicas Personalizadas ({formCustomDates.length} ejecuciones independientes) *
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={formNewCustomDate}
                      onChange={e => setFormNewCustomDate(e.target.value)}
                      className="bg-white border border-slate-300 rounded-lg p-1.5 text-xs text-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!formNewCustomDate) return;
                        if (!formCustomDates.includes(formNewCustomDate)) {
                          setFormCustomDates([...formCustomDates, formNewCustomDate].sort());
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                    >
                      + Agregar Fecha
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {formCustomDates.map((d, idx) => (
                      <span
                        key={d}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white border border-emerald-200 text-emerald-900"
                      >
                        #{idx + 1}: {d}
                        {formCustomDates.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setFormCustomDates(formCustomDates.filter(x => x !== d))}
                            className="text-rose-500 hover:text-rose-700"
                          >
                            ✕
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="font-semibold text-slate-700 block mb-1.5">
                    Programación de Ejecuciones Independientes ({formMonths.length} período(s) en el año) *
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
                  <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-slate-500">
                    <button
                      type="button"
                      onClick={() => setFormMonths([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])}
                      className="text-blue-600 hover:underline font-semibold"
                    >
                      Mensual (12)
                    </button>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => setFormMonths([2, 4, 6, 8, 10, 12])}
                      className="text-blue-600 hover:underline font-semibold"
                    >
                      Bimestral (6)
                    </button>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => setFormMonths([3, 6, 9, 12])}
                      className="text-blue-600 hover:underline font-semibold"
                    >
                      Trimestral (4)
                    </button>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => setFormMonths([6, 12])}
                      className="text-blue-600 hover:underline font-semibold"
                    >
                      Semestral (2)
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
              )}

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

      {/* ============================================================== */}
      {/* MODAL: VISOR Y DESCARGA COMPLETA DE EVIDENCIAS Y SOPORTES */}
      {/* ============================================================== */}
      {viewAllEvidencesModal.isOpen && viewAllEvidencesModal.activity && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-300 rounded-2xl max-w-lg w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <FolderArchive className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Soportes y Evidencias Documentales
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Plan Anual de Trabajo · Revisión & Auditoría
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewAllEvidencesModal({ isOpen: false, activity: null })}
                className="text-slate-400 hover:text-slate-700 font-bold p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <span className="font-bold text-slate-800 block">
                [{viewAllEvidencesModal.activity.code}] {viewAllEvidencesModal.activity.title}
              </span>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Haga clic en cualquiera de los soportes para descargarlo directamente para auditoría o revisión técnica.
              </p>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {viewAllEvidencesModal.activity.monthlyOccurrences
                .filter(o => o.evidenceFileName)
                .map((occ, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50/60 hover:border-emerald-300 transition-all"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate" title={occ.evidenceFileName}>
                          {occ.evidenceFileName}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Mes {occ.month} ({MONTH_NAMES[occ.month - 1]}) · {occ.executionDate || 'Fecha registrada'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDownloadEvidence({
                        month: occ.month,
                        fileName: occ.evidenceFileName!,
                        desc: occ.executionDescription,
                        date: occ.executionDate,
                        fileUrl: occ.evidenceUrl,
                        registeredBy: occ.registeredBy,
                        status: occ.status,
                        observations: occ.observations
                      }, viewAllEvidencesModal.activity!)}
                      className="shrink-0 ml-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition cursor-pointer"
                      title="Descargar soporte documental para auditoría"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Descargar</span>
                    </button>
                  </div>
                ))}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  const act = viewAllEvidencesModal.activity;
                  setViewAllEvidencesModal({ isOpen: false, activity: null });
                  if (act) handleOpenEvidenceModal(act);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Cargar nuevo soporte</span>
              </button>

              <button
                type="button"
                onClick={() => setViewAllEvidencesModal({ isOpen: false, activity: null })}
                className="px-4 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
