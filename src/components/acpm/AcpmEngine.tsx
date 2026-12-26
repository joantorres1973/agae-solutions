'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '@/lib/store';
import { AcpmFiveStageDossier } from './AcpmFiveStageDossier';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import { LinkToAnnualPlanWidget, createInitialPatLinkConfig } from '@/components/sst/annual-plan/LinkToAnnualPlanWidget';
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  Filter,
  Plus,
  Search,
  FileCheck,
  ShieldAlert,
  ArrowRight,
  Eye,
  History,
  Check,
  X,
  UploadCloud,
  FileText,
  AlertCircle,
  Download,
  Trash2,
  Upload,
  Link as LinkIcon,
  Image as ImageIcon,
  QrCode,
  Wrench,
  Shield,
  CheckCheck,
  HelpCircle,
  RefreshCw,
  Zap,
  Tag,
  ChevronRight,
  ChevronLeft,
  Layers,
  Award,
  FileQuestion,
  Sparkles,
  Bot,
  UserCheck,
  Edit3,
  Lightbulb,
  Calendar,
  CalendarDays,
  ExternalLink,
  RefreshCcw,
  CheckSquare,
  GitFork,
  ArrowUpRight,
  AlertTriangle,
  Scale,
  Users,
  Activity,
  ShieldCheck,
  Home,
  SlidersHorizontal,
  RotateCcw,
  ClipboardList,
  MoreVertical
} from 'lucide-react';
import { exportAcpmExcel } from '@/lib/export-acpm-excel';
import { AcpmAction, AcpmStatus, Finding, ModuleType, Evidence, AcpmWhysAnalysis, EvidenceCategory, AcpmIshikawaAnalysis } from '@/types';
import { syncInspectionRecordsToCoreState } from '@/lib/inspections-storage';
import { generateAiWhysAnalysis, generateAiIshikawaAnalysis, isGenericMaintenanceWhy, deriveContextualCorrectiveAction } from '@/lib/acpm-ai-cause';
import { askGeminiSst } from '@/lib/gemini-client';


// Helper para determinar la etapa formal del flujo PHVA
export function getAcpmStage(action: AcpmAction): 'ANALISIS' | 'PLAN_ACCION' | 'EJECUCION' | 'VERIFICACION' | 'CIERRE' {
  if (action.stage) return action.stage;
  if (action.status === 'CERRADA') return 'CIERRE';
  if (action.status === 'PENDIENTE_VERIFICACION') return 'VERIFICACION';
  if (action.status === 'EN_EJECUCION') return 'EJECUCION';
  if (action.causeValidated) return 'PLAN_ACCION';
  if (action.status === 'REABIERTA') return 'ANALISIS';
  return 'ANALISIS';
}

// Helper para cálculo y estado de vencimiento
export function getAcpmDueDateStatus(action: AcpmAction): {
  isOverdue: boolean;
  daysDiff: number;
  label: string;
} {
  if (action.status === 'CERRADA') {
    return { isOverdue: false, daysDiff: 0, label: 'Cerrada (Concluida)' };
  }
  if (!action.dueDate) {
    return { isOverdue: false, daysDiff: 0, label: 'Sin fecha límite' };
  }
  const today = new Date('2026-10-13');
  const due = new Date(action.dueDate);
  const diffTime = due.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { isOverdue: true, daysDiff: Math.abs(diffDays), label: `Vencida hace ${Math.abs(diffDays)} días` };
  }
  if (diffDays === 0) {
    return { isOverdue: false, daysDiff: 0, label: 'Vence hoy' };
  }
  return { isOverdue: false, daysDiff: diffDays, label: `${diffDays} días restantes` };
}

// Helper para coherencia cronológica de fechas
export function checkDateCoherence(
  actionOrOpen: AcpmAction | string | undefined,
  executionDate?: string,
  dueDate?: string
): { isCoherent: boolean; valid: boolean; warning?: string; message: string } {
  let openStr: string | undefined;
  let execStr: string | undefined;
  let dueStr: string | undefined;
  let verifiedStr: string | undefined;

  if (typeof actionOrOpen === 'object' && actionOrOpen !== null) {
    openStr = actionOrOpen.openDate;
    execStr = actionOrOpen.executionDate;
    dueStr = actionOrOpen.dueDate;
    verifiedStr = actionOrOpen.verifiedAt;
  } else {
    openStr = actionOrOpen;
    execStr = executionDate;
    dueStr = dueDate;
  }

  const open = openStr ? new Date(openStr) : null;
  const exec = execStr ? new Date(execStr) : null;
  const due = dueStr ? new Date(dueStr) : null;
  const verified = verifiedStr ? new Date(verifiedStr.split(' ')[0]) : null;

  if (open && due && open > due) {
    const msg = 'Fecha de apertura posterior a la fecha de vencimiento.';
    return { isCoherent: false, valid: false, warning: msg, message: msg };
  }
  if (open && exec && open > exec) {
    const msg = 'Fecha de ejecución anterior a la apertura de la acción.';
    return { isCoherent: false, valid: false, warning: msg, message: msg };
  }
  if (exec && verified && exec > verified) {
    const msg = 'Fecha de verificación anterior a la ejecución reportada.';
    return { isCoherent: false, valid: false, warning: msg, message: msg };
  }
  return { isCoherent: true, valid: true, message: 'Cronograma coherente y ordenado conforme a la línea de tiempo técnica.' };
}

export const AcpmEngine: React.FC = () => {
  const {
    acpmActions,
    findings,
    evidences,
    organization,
    updateAcpmStatus,
    addAcpmRootCause,
    saveAcpmCauseAnalysis,
    attachEvidenceToAcpm,
    uploadAndAttachEvidenceToAcpm,
    detachEvidenceFromAcpm,
    verifyAcpmEfficacy,
    createManualAcpm,
    triageFinding,
    showNotification,
    reopenAcpmAction,
    advanceAcpmStage,
    validateAcpmCauses,
    saveAcpmIshikawaAnalysis,
    updateAcpmDates,
    setActiveTab,
    setSstTargetSubTab,
    sstResponsible,
    linkModuleActivityToAnnualPlan,
    atelGlobalState
  } = useApp();
  const { defaultSstLeader, sanitizeResponsible } = useMasterWorkerDefaults();
  const [acpmPatLinkConfig, setAcpmPatLinkConfig] = useState(() =>
    createInitialPatLinkConfig({ enabled: true, periodicity: 'UNICA' })
  );

  const findLinkedAtelRecord = (acpm?: AcpmAction | null) => {
    if (!acpm || !atelGlobalState?.records) return undefined;
    return atelGlobalState.records.find(
      r =>
        r.id === acpm.findingId ||
        r.code === acpm.findingCode ||
        (acpm.originEntityCode && r.code === acpm.originEntityCode) ||
        acpm.title.includes(r.code)
    );
  };

  const [selectedAcpmId, setSelectedAcpmId] = useState<string>(acpmActions[0]?.id || '');
  const selectedAcpm = useMemo(() => {
    return acpmActions.find(a => a.id === selectedAcpmId) || acpmActions[0] || null;
  }, [acpmActions, selectedAcpmId]);

  const [acpmSearch, setAcpmSearch] = useState<string>('');
  const [filterModule, setFilterModule] = useState<string>('ALL');
  const [filterStage, setFilterStage] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [isSidePanelOpen, setIsSidePanelOpen] = useState<boolean>(false);
  const [sidePanelTab, setSidePanelTab] = useState<'DETALLE' | 'PHVA' | 'EVIDENCIAS' | 'TRAZABILIDAD'>('DETALLE');
  const [openMenuAcpmId, setOpenMenuAcpmId] = useState<string | null>(null);
  const [showVersionHistoryModal, setShowVersionHistoryModal] = useState<boolean>(false);
  const [activeTabSub, setActiveTabSub] = useState<'ACTIONS' | 'FINDINGS'>('ACTIONS');

  // Finding filters in FINDINGS sub-tab
  const [findingSearch, setFindingSearch] = useState<string>('');
  const [findingOriginFilter, setFindingOriginFilter] = useState<string>('ALL');
  const [findingStatusFilter, setFindingStatusFilter] = useState<string>('ALL');
  const [findingSeverityFilter, setFindingSeverityFilter] = useState<string>('ALL');

  // Triage modal state
  const [showTriageModal, setShowTriageModal] = useState<boolean>(false);
  const [selectedFindingForTriage, setSelectedFindingForTriage] = useState<Finding | null>(null);
  const [triageTreatment, setTriageTreatment] = useState<'CORRECCION_INMEDIATA' | 'CREAR_ACPM' | 'DESCARTAR'>('CREAR_ACPM');
  // Immediate correction fields
  const [immActionDesc, setImmActionDesc] = useState<string>('');
  const [immResponsible, setImmResponsible] = useState<string>(defaultSstLeader);
  const [immEvidenceNotes, setImmEvidenceNotes] = useState<string>('');
  // ACPM creation fields
  const [triageAcpmType, setTriageAcpmType] = useState<'CORRECTIVA' | 'PREVENTIVA' | 'MEJORA'>('CORRECTIVA');
  const [triageAcpmTitle, setTriageAcpmTitle] = useState<string>('');
  const [triageAcpmPriority, setTriageAcpmPriority] = useState<'ALTA' | 'MEDIA' | 'BAJA'>('ALTA');
  const [triageAcpmResponsible, setTriageAcpmResponsible] = useState<string>('');
  const [triageAcpmEmail, setTriageAcpmEmail] = useState<string>('hseq@andina.com.co');
  const [triageAcpmDueDate, setTriageAcpmDueDate] = useState<string>('');
  const [triageAcpmBudget, setTriageAcpmBudget] = useState<number>(150000);
  const [triageAcpmMethod, setTriageAcpmMethod] = useState<'5_WHY' | 'ISHIKAWA' | 'ARBOL_CAUSAS' | 'OTRO'>('5_WHY');
  const [triageAcpmImmediate, setTriageAcpmImmediate] = useState<string>('');
  const [triageAcpmCorrective, setTriageAcpmCorrective] = useState<string>('');
  // Discard fields
  const [triageDismissReason, setTriageDismissReason] = useState<string>('');

  // Modal states for Cause Analysis (5 Porqués / Ishikawa 6M / Causa Raíz)
  const [showCauseModal, setShowCauseModal] = useState<boolean>(false);
  const [causeActionText, setCauseActionText] = useState<string>('');
  const [causeMethod, setCauseMethod] = useState<'5_WHY' | 'ISHIKAWA' | 'ARBOL_CAUSAS' | 'OTRO'>('5_WHY');
  const [causeWhy1, setCauseWhy1] = useState<string>('');
  const [causeWhy2, setCauseWhy2] = useState<string>('');
  const [causeWhy3, setCauseWhy3] = useState<string>('');
  const [causeWhy4, setCauseWhy4] = useState<string>('');
  const [causeWhy5, setCauseWhy5] = useState<string>('');
  const [causeConclusion, setCauseConclusion] = useState<string>('');
  const [causeProfessionalName, setCauseProfessionalName] = useState<string>(defaultSstLeader);
  const [causeIsAiAssisted, setCauseIsAiAssisted] = useState<boolean>(false);
  const [isGeneratingAiCause, setIsGeneratingAiCause] = useState<boolean>(false);

  // Ishikawa fields
  const [ishikawaManpower, setIshikawaManpower] = useState<string>('');
  const [ishikawaMachinery, setIshikawaMachinery] = useState<string>('');
  const [ishikawaMethods, setIshikawaMethods] = useState<string>('');
  const [ishikawaMaterials, setIshikawaMaterials] = useState<string>('');
  const [ishikawaEnvironment, setIshikawaEnvironment] = useState<string>('');
  const [ishikawaMeasurement, setIshikawaMeasurement] = useState<string>('');

  // Modal states for Cause Formal Validation by Responsible
  const [showValidateCauseModal, setShowValidateCauseModal] = useState<boolean>(false);
  const [validatorName, setValidatorName] = useState<string>(defaultSstLeader);
  const [validatorRole, setValidatorRole] = useState<string>('Especialista SST / Lic. Vigente');

  // Modal states for Reopen Action (when not effective or re-evaluating)
  const [showReopenModal, setShowReopenModal] = useState<boolean>(false);
  const [reopenReason, setReopenReason] = useState<string>('');
  const [reopenName, setReopenName] = useState<string>(defaultSstLeader);
  const [reopenDueDate, setReopenDueDate] = useState<string>('2026-11-30');

  // Modal states for Origin Inspection & Cross-Module Traceability
  const [showOriginModal, setShowOriginModal] = useState<boolean>(false);

  // Modal states for Dates & Deadlines Management (Audit trail preserved)
  const [showDatesModal, setShowDatesModal] = useState<boolean>(false);
  const [editOpenDate, setEditOpenDate] = useState<string>('');
  const [editExecutionDate, setEditExecutionDate] = useState<string>('');
  const [editDueDate, setEditDueDate] = useState<string>('');
  const [editDateReason, setEditDateReason] = useState<string>('');

  // Modal states for Verification & Closure
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyNotes, setVerifyNotes] = useState('');
  const [verifyResult, setVerifyResult] = useState<'EFICAZ' | 'NO_EFICAZ'>('EFICAZ');
  const [verifyMethod, setVerifyMethod] = useState('Inspección de comprobación en campo');
  const [verifyVerifierName, setVerifyVerifierName] = useState(defaultSstLeader);
  const [verifyMethodology, setVerifyMethodology] = useState<'5_WHY' | 'ISHIKAWA' | 'ARBOL_CAUSAS' | 'OTRO'>('5_WHY');
  const [verifyEfficacyCriterion, setVerifyEfficacyCriterion] = useState<string>('Cero recurrencias de la desviación durante los siguientes 60 días y cumplimiento del 100% de la inspección preoperacional');
  const [verifyDate, setVerifyDate] = useState<string>('2026-10-13');
  const [verifyWhy1, setVerifyWhy1] = useState<string>('');
  const [verifyWhy2, setVerifyWhy2] = useState<string>('');
  const [verifyWhy3, setVerifyWhy3] = useState<string>('');
  const [verifyWhy4, setVerifyWhy4] = useState<string>('');
  const [verifyWhy5, setVerifyWhy5] = useState<string>('');
  const [verifyRootCauseConclusion, setVerifyRootCauseConclusion] = useState<string>('');
  const [verifyIsAiAssisted, setVerifyIsAiAssisted] = useState<boolean>(false);
  const [isGeneratingAiVerify, setIsGeneratingAiVerify] = useState<boolean>(false);

  // Evidence states: Categorization (HALLAZGO, EJECUCION, EFICACIA)
  const [showEvidenceModal, setShowEvidenceModal] = useState<boolean>(false);
  const [evidenceTab, setEvidenceTab] = useState<'UPLOAD' | 'EXISTING'>('UPLOAD');
  const [evidenceCategoryFilter, setEvidenceCategoryFilter] = useState<'ALL' | 'HALLAZGO' | 'EJECUCION' | 'EFICACIA'>('ALL');
  const [newEvidenceCategory, setNewEvidenceCategory] = useState<EvidenceCategory>('EJECUCION');
  const [evidenceTitle, setEvidenceTitle] = useState<string>('');
  const [evidenceType, setEvidenceType] = useState<'IMAGE' | 'PDF' | 'DOCUMENT' | 'CERTIFICATE'>('PDF');
  const [evidenceFileName, setEvidenceFileName] = useState<string>('');
  const [evidenceFileSize, setEvidenceFileSize] = useState<string>('');
  const [evidenceFileUrl, setEvidenceFileUrl] = useState<string>('');
  const [evidenceUploadedBy, setEvidenceUploadedBy] = useState<string>(defaultSstLeader);
  const [evidenceTags, setEvidenceTags] = useState<string>('ACPM, Evidencia, Plan de Acción');
  const [existingEvidenceSearch, setExistingEvidenceSearch] = useState<string>('');

  // Modal new action
  const [showNewModal, setShowNewModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newModule, setNewModule] = useState<ModuleType>('SST');
  const [newRequirement, setNewRequirement] = useState('');
  const [newImmediate, setNewImmediate] = useState('');
  const [newCorrective, setNewCorrective] = useState('');
  const [newResponsible, setNewResponsible] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [newPriority, setNewPriority] = useState<'ALTA' | 'MEDIA' | 'BAJA'>('ALTA');

  // Helper para abreviar responsable para formato compacto tipo hoja de cálculo
  const formatShortResponsible = (name?: string) => {
    if (!name) return 'Sin asignar';
    const clean = name.replace(/^Ing\.\s+|^Dra\.\s+|^Dr\.\s+|^Lic\.\s+/i, '').trim();
    const parts = clean.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}. ${parts[parts.length - 1]}`;
    }
    return clean;
  };

  // Filtered ACPM actions with search, module, PHVA stage, and status
  const filteredAcpm = useMemo(() => {
    return acpmActions.filter(a => {
      // Filtro módulo
      if (filterModule !== 'ALL') {
        if (filterModule === 'SST' && a.originModule !== 'SST') return false;
        if (filterModule === 'ENVIRONMENTAL' && a.originModule !== 'ENVIRONMENTAL') return false;
        if (filterModule === 'PESV' && a.originModule !== 'PESV') return false;
        if (filterModule === 'ISO_9001' && a.originModule !== 'ISO_9001') return false;
      }
      // Filtro etapa PHVA
      if (filterStage !== 'ALL') {
        const stage = getAcpmStage(a);
        if (stage !== filterStage) return false;
      }
      // Filtro estado
      if (filterStatus === 'VENCIDAS') {
        if (!getAcpmDueDateStatus(a).isOverdue && a.status !== 'VENCIDA') return false;
      } else if (filterStatus === 'CERRADA') {
        if (a.status !== 'CERRADA') return false;
      } else if (filterStatus === 'EN_EJECUCION') {
        if (a.status !== 'EN_EJECUCION') return false;
      } else if (filterStatus === 'ABIERTA') {
        if (a.status !== 'ABIERTA') return false;
      } else if (filterStatus === 'PENDIENTE_VERIFICACION') {
        if (a.status !== 'PENDIENTE_VERIFICACION') return false;
      } else if (filterStatus !== 'ALL') {
        if (a.status !== filterStatus) return false;
      }
      // Búsqueda por texto libre
      if (acpmSearch.trim()) {
        const q = acpmSearch.toLowerCase();
        const matchesCode = (a.code || '').toLowerCase().includes(q);
        const matchesTitle = (a.title || '').toLowerCase().includes(q);
        const matchesOrigin = (a.originEntityCode || a.findingCode || '').toLowerCase().includes(q);
        const matchesResp = (a.responsibleName || '').toLowerCase().includes(q);
        const matchesReq = (a.associatedRequirement || '').toLowerCase().includes(q);
        const matchesDesc = (a.correctiveAction || a.immediateAction || '').toLowerCase().includes(q);
        if (!matchesCode && !matchesTitle && !matchesOrigin && !matchesResp && !matchesReq && !matchesDesc) {
          return false;
        }
      }
      return true;
    });
  }, [acpmActions, filterModule, filterStage, filterStatus, acpmSearch]);

  // Cálculos de paginación
  const totalResults = filteredAcpm.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalResults);
  const paginatedAcpm = useMemo(() => {
    return filteredAcpm.slice(startIndex, endIndex);
  }, [filteredAcpm, startIndex, endIndex]);

  // Contadores dinámicos para los 4 indicadores superiores
  const kpiTotal = acpmActions.length;
  const kpiOverdue = acpmActions.filter(a => getAcpmDueDateStatus(a).isOverdue || a.status === 'VENCIDA').length;
  const kpiInExecution = acpmActions.filter(a => a.status === 'EN_EJECUCION').length;
  const kpiClosed = acpmActions.filter(a => a.status === 'CERRADA').length;

  // Filtered Findings computation
  const filteredFindings = useMemo(() => {
    return findings.filter(f => {
      if (filterModule !== 'ALL' && f.originModule !== filterModule) return false;
      if (findingOriginFilter !== 'ALL' && f.originType !== findingOriginFilter) return false;
      if (findingStatusFilter !== 'ALL' && f.status !== findingStatusFilter) return false;
      if (findingSeverityFilter !== 'ALL' && f.severity !== findingSeverityFilter) return false;
      if (findingSearch.trim()) {
        const q = findingSearch.toLowerCase();
        const matchesCode = (f.code || '').toLowerCase().includes(q);
        const matchesTitle = (f.title || '').toLowerCase().includes(q);
        const matchesDesc = (f.description || '').toLowerCase().includes(q);
        const matchesAsset = f.sharedAssetName ? (f.sharedAssetName || '').toLowerCase().includes(q) : false;
        const matchesReporter = f.reportedBy ? (f.reportedBy || '').toLowerCase().includes(q) : false;
        if (!matchesCode && !matchesTitle && !matchesDesc && !matchesAsset && !matchesReporter) return false;
      }
      return true;
    });
  }, [findings, filterModule, findingOriginFilter, findingStatusFilter, findingSeverityFilter, findingSearch]);

  // Auto-selección y sincronización de acción ACPM dirigida desde Inspecciones u otros módulos
  useEffect(() => {
    try {
      syncInspectionRecordsToCoreState();
    } catch { }

    const handleTargetAcpm = (e?: Event) => {
      let targetCode = (e as CustomEvent<{ code?: string }>)?.detail?.code;
      if (!targetCode && typeof window !== 'undefined') {
        targetCode = sessionStorage.getItem('agae_target_acpm_code') || '';
      }
      if (!targetCode) return;

      const norm = targetCode.trim().toLowerCase();
      const match = acpmActions.find(
        a =>
          (a.code || '').toLowerCase() === norm ||
          (a.id || '').toLowerCase() === norm ||
          (a.code || '').toLowerCase().includes(norm) ||
          norm.includes((a.code || '').toLowerCase()) ||
          (a.findingCode && (a.findingCode || '').toLowerCase().includes(norm))
      );

      if (match) {
        setSelectedAcpmId(match.id);
        setActiveTabSub('ACTIONS');
        setFilterModule('ALL');
        setFilterStage('ALL');
        setFilterStatus('ALL');
        setAcpmSearch('');
        try {
          sessionStorage.removeItem('agae_target_acpm_code');
        } catch { }
      }
    };

    handleTargetAcpm();
    window.addEventListener('agae-target-acpm', handleTargetAcpm);
    return () => {
      window.removeEventListener('agae-target-acpm', handleTargetAcpm);
    };
  }, [acpmActions]);

  // Sincronización con el Asistente IA Contextual (Regla de 3 Opciones AGAE)
  useEffect(() => {
    const handleAiSuggestion = (e: Event) => {
      const customEvt = e as CustomEvent<any>;
      const detail = customEvt.detail;
      if (!detail) return;

      if (showTriageModal) {
        if (detail.structuredDetails?.accionInmediata) {
          setImmActionDesc(detail.structuredDetails.accionInmediata);
        }
        if (detail.structuredDetails?.accionCorrectiva) {
          setTriageAcpmCorrective(detail.structuredDetails.accionCorrectiva);
        } else if (detail.content) {
          setTriageAcpmCorrective(detail.content);
        }
        if (detail.structuredDetails?.presupuestoEstimado) {
          setTriageAcpmBudget(detail.structuredDetails.presupuestoEstimado);
        }
      } else if (showNewModal) {
        if (detail.structuredDetails?.accionInmediata) {
          setNewImmediate(detail.structuredDetails.accionInmediata);
        }
        if (detail.structuredDetails?.accionCorrectiva) {
          setNewCorrective(detail.structuredDetails.accionCorrectiva);
        } else if (detail.content) {
          setNewCorrective(detail.content);
        }
      } else if (selectedAcpmId && detail.structuredDetails?.cincoPorques) {
        const cp = detail.structuredDetails.cincoPorques;
        const whysObj: AcpmWhysAnalysis = {
          why1: cp[0] || 'Desviación operativa identificada.',
          why2: cp[1] || 'Falla en la condición de trabajo.',
          why3: cp[2] || 'Ausencia de detección oportuna preoperacional.',
          why4: cp[3] || 'Falta de divulgación del procedimiento seguro.',
          why5: cp[4] || 'Causa básica en factores del sistema de gestión.',
          rootCauseConclusion: cp[4] || 'Causa básica del sistema de gestión.',
          isAiAssisted: true,
          analyzedBy: 'Asistente IA SST (Co-piloto HSEQ)',
          analyzedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
        };
        saveAcpmCauseAnalysis(selectedAcpmId, '5_WHY', cp, whysObj, { isAiAssisted: true, advanceStatus: true });
      } else if (selectedAcpmId && detail.content && !showNewModal && !showTriageModal) {
        addAcpmRootCause(selectedAcpmId, '5_WHY', [detail.content.slice(0, 160)]);
      }
    };

    window.addEventListener('agae-ai-suggestion-applied', handleAiSuggestion);
    return () => window.removeEventListener('agae-ai-suggestion-applied', handleAiSuggestion);
  }, [showTriageModal, showNewModal, selectedAcpmId, addAcpmRootCause, saveAcpmCauseAnalysis]);

  // Auto-saneamiento de acciones ACPM que tenían porqués genéricos de mantenimiento o títulos heredados del reportante
  useEffect(() => {
    acpmActions.forEach(a => {
      const linkedAtel = findLinkedAtelRecord(a);
      const linkedFinding = findings.find(f => f.id === a.findingId || f.code === a.findingCode);
      const isTrueMaint =
        a.associatedRequirement?.includes('4.2.5') ||
        /mantenimiento\s+vencido|orden\s+de\s+trabajo/i.test(`${a.title} ${a.findingCode || ''}`);

      const hasStaleMaintWhy = !isTrueMaint && isGenericMaintenanceWhy(a.whysAnalysis?.why1);
      const hasLegacyReporterTitle =
        Boolean(linkedAtel?.workerName) &&
        /\(Responsable del SG-SST/i.test(a.title) &&
        !/\(Responsable del SG-SST/i.test(linkedAtel?.workerName || '');

      if (hasStaleMaintWhy || hasLegacyReporterTitle) {
        const contextualAction = deriveContextualCorrectiveAction(a, linkedFinding, linkedAtel);
        const updatedWhys = generateAiWhysAnalysis(a, linkedFinding, {
          atelRecord: linkedAtel,
          actionToClose: contextualAction,
          immediateAction: a.immediateAction,
          verificationNotes: a.verificationNotes
        });
        const cleanTitle =
          hasLegacyReporterTitle && linkedAtel
            ? `Plan de Acción Correctivo por Investigación de Accidente / Incidente (${linkedAtel.code}): ${linkedAtel.workerName}`
            : a.title;

        saveAcpmCauseAnalysis(
          a.id,
          a.causeAnalysisMethod || '5_WHY',
          [
            `¿Por qué 1? ${updatedWhys.why1}`,
            `¿Por qué 2? ${updatedWhys.why2}`,
            `¿Por qué 3? ${updatedWhys.why3}`,
            `¿Por qué 4? ${updatedWhys.why4}`,
            `¿Por qué 5 (Causa Raíz)? ${updatedWhys.why5}`,
            `Causa Raíz Conclusiva: ${updatedWhys.rootCauseConclusion}`
          ],
          {
            ...updatedWhys,
            isAiAssisted: true,
            analyzedBy: a.whysAnalysis?.analyzedBy || defaultSstLeader,
            analyzedAt: a.whysAnalysis?.analyzedAt || new Date().toISOString().replace('T', ' ').substring(0, 16)
          },
          {
            advanceStatus: false,
            isAiAssisted: true,
            correctiveAction: contextualAction,
            title: cleanTitle,
            silent: true
          }
        );
      }
    });
  }, [acpmActions, atelGlobalState?.records, findings]);

  const openCauseModalForAcpm = (acpm: AcpmAction, autoTriggerAi: boolean = false) => {
    setCauseMethod(acpm.causeAnalysisMethod || '5_WHY');
    setCauseProfessionalName(sanitizeResponsible(acpm.whysAnalysis?.analyzedBy || acpm.ishikawaAnalysis?.analyzedBy, 'SST'));
    const linkedFinding = findings.find(f => f.id === acpm.findingId || f.code === acpm.findingCode);
    const linkedAtel = findLinkedAtelRecord(acpm);
    const contextualAction = deriveContextualCorrectiveAction(acpm, linkedFinding, linkedAtel);
    setCauseActionText(contextualAction);
    const aiCtx = {
      atelRecord: linkedAtel,
      actionToClose: contextualAction,
      immediateAction: acpm.immediateAction,
      verificationNotes: acpm.verificationNotes
    };

    const isTrueMaint =
      acpm.associatedRequirement?.includes('4.2.5') ||
      /mantenimiento\s+vencido|orden\s+de\s+trabajo/i.test(`${acpm.title} ${acpm.findingCode || ''}`);
    const hasValidSavedWhys =
      Boolean(acpm.whysAnalysis?.why1) && (isTrueMaint || !isGenericMaintenanceWhy(acpm.whysAnalysis?.why1));

    // Preparar 5 Porqués
    if (hasValidSavedWhys && acpm.whysAnalysis) {
      setCauseWhy1(acpm.whysAnalysis.why1 || '');
      setCauseWhy2(acpm.whysAnalysis.why2 || '');
      setCauseWhy3(acpm.whysAnalysis.why3 || '');
      setCauseWhy4(acpm.whysAnalysis.why4 || '');
      setCauseWhy5(acpm.whysAnalysis.why5 || '');
      setCauseConclusion(acpm.whysAnalysis.rootCauseConclusion || '');
      setCauseIsAiAssisted(Boolean(acpm.whysAnalysis.isAiAssisted));
    } else {
      const aiData = generateAiWhysAnalysis(acpm, linkedFinding, aiCtx);
      setCauseWhy1(aiData.why1);
      setCauseWhy2(aiData.why2);
      setCauseWhy3(aiData.why3);
      setCauseWhy4(aiData.why4);
      setCauseWhy5(aiData.why5);
      setCauseConclusion(aiData.rootCauseConclusion);
      setCauseIsAiAssisted(true);
    }

    // Preparar Ishikawa 6M
    if (acpm.ishikawaAnalysis) {
      setIshikawaManpower((acpm.ishikawaAnalysis.manpower || acpm.ishikawaAnalysis.manoDeObra || []).join('\n'));
      setIshikawaMachinery((acpm.ishikawaAnalysis.machinery || acpm.ishikawaAnalysis.maquinaria || []).join('\n'));
      setIshikawaMethods((acpm.ishikawaAnalysis.methods || acpm.ishikawaAnalysis.metodos || []).join('\n'));
      setIshikawaMaterials((acpm.ishikawaAnalysis.materials || acpm.ishikawaAnalysis.materiales || []).join('\n'));
      setIshikawaEnvironment((acpm.ishikawaAnalysis.environment || acpm.ishikawaAnalysis.medioAmbiente || []).join('\n'));
      setIshikawaMeasurement((acpm.ishikawaAnalysis.measurement || acpm.ishikawaAnalysis.medicion || []).join('\n'));
      if (!hasValidSavedWhys) {
        setCauseConclusion(acpm.ishikawaAnalysis.rootCauseConclusion);
      }
    } else {
      const ishikawaData = generateAiIshikawaAnalysis(acpm, linkedFinding, aiCtx);
      setIshikawaManpower(ishikawaData.manpower.join('\n'));
      setIshikawaMachinery(ishikawaData.machinery.join('\n'));
      setIshikawaMethods(ishikawaData.methods.join('\n'));
      setIshikawaMaterials(ishikawaData.materials.join('\n'));
      setIshikawaEnvironment(ishikawaData.environment.join('\n'));
      setIshikawaMeasurement(ishikawaData.measurement.join('\n'));
    }

    if (autoTriggerAi) {
      if (acpm.causeAnalysisMethod === 'ISHIKAWA') {
        const ishikawaData = generateAiIshikawaAnalysis(acpm, linkedFinding, aiCtx);
        setIshikawaManpower(ishikawaData.manpower.join('\n'));
        setIshikawaMachinery(ishikawaData.machinery.join('\n'));
        setIshikawaMethods(ishikawaData.methods.join('\n'));
        setIshikawaMaterials(ishikawaData.materials.join('\n'));
        setIshikawaEnvironment(ishikawaData.environment.join('\n'));
        setIshikawaMeasurement(ishikawaData.measurement.join('\n'));
        setCauseConclusion(ishikawaData.rootCauseConclusion);
        setCauseIsAiAssisted(true);
        showNotification('Ishikawa 6M sugerido desde el análisis de la acción y el evento de origen', 'success');
      } else {
        const aiData = generateAiWhysAnalysis(acpm, linkedFinding, aiCtx);
        setCauseWhy1(aiData.why1);
        setCauseWhy2(aiData.why2);
        setCauseWhy3(aiData.why3);
        setCauseWhy4(aiData.why4);
        setCauseWhy5(aiData.why5);
        setCauseConclusion(aiData.rootCauseConclusion);
        setCauseIsAiAssisted(true);
        showNotification('5 Porqués sugeridos desde el análisis de la acción y el evento de origen', 'success');
      }
    }

    setShowCauseModal(true);
  };

  const openVerifyModalForAcpm = (acpm: AcpmAction) => {
    const linkedFinding = findings.find(f => f.id === acpm.findingId || f.code === acpm.findingCode);
    const linkedAtel = findLinkedAtelRecord(acpm);
    const contextualAction = deriveContextualCorrectiveAction(acpm, linkedFinding, linkedAtel);
    setCauseActionText(contextualAction);
    const initialVerifyNotes =
      acpm.verificationNotes ||
      `Se verificó en campo (${linkedAtel?.area || linkedFinding?.sharedAssetName || 'área operativa'}) la ejecución eficaz de la acción: "${contextualAction}", comprobando la eliminación de la causa raíz y cero recurrencia.`;
    setVerifyNotes(initialVerifyNotes);
    setVerifyResult(acpm.verificationResult || 'EFICAZ');
    setVerifyMethod(acpm.verificationMethod || 'Inspección de comprobación en campo');
    setVerifyVerifierName(sanitizeResponsible(acpm.verifiedBy, 'SST'));
    setVerifyMethodology(acpm.causeAnalysisMethod || '5_WHY');
    setVerifyEfficacyCriterion(acpm.efficacyCriterion || 'Cero recurrencias de la desviación durante los siguientes 60 días calendario y cumplimiento del 100% de la verificación operativa en sitio');
    setVerifyDate(new Date().toISOString().split('T')[0]);

    const isTrueMaint =
      acpm.associatedRequirement?.includes('4.2.5') ||
      /mantenimiento\s+vencido|orden\s+de\s+trabajo/i.test(`${acpm.title} ${acpm.findingCode || ''}`);
    const hasValidSavedWhys =
      Boolean(acpm.whysAnalysis?.why1) && (isTrueMaint || !isGenericMaintenanceWhy(acpm.whysAnalysis?.why1));

    if (hasValidSavedWhys && acpm.whysAnalysis) {
      setVerifyWhy1(acpm.whysAnalysis.why1 || '');
      setVerifyWhy2(acpm.whysAnalysis.why2 || '');
      setVerifyWhy3(acpm.whysAnalysis.why3 || '');
      setVerifyWhy4(acpm.whysAnalysis.why4 || '');
      setVerifyWhy5(acpm.whysAnalysis.why5 || '');
      setVerifyRootCauseConclusion(acpm.whysAnalysis.rootCauseConclusion || '');
      setVerifyIsAiAssisted(Boolean(acpm.whysAnalysis.isAiAssisted));
    } else {
      const aiData = generateAiWhysAnalysis(acpm, linkedFinding, {
        atelRecord: linkedAtel,
        actionToClose: contextualAction,
        immediateAction: acpm.immediateAction,
        verificationNotes: initialVerifyNotes
      });
      setVerifyWhy1(aiData.why1);
      setVerifyWhy2(aiData.why2);
      setVerifyWhy3(aiData.why3);
      setVerifyWhy4(aiData.why4);
      setVerifyWhy5(aiData.why5);
      setVerifyRootCauseConclusion(aiData.rootCauseConclusion);
      setVerifyIsAiAssisted(true);
    }
    setShowVerifyModal(true);
  };

  const handleTriggerAiCause = () => {
    if (!selectedAcpm) return;
    setIsGeneratingAiCause(true);
    setTimeout(() => {
      const linkedFinding = findings.find(f => f.id === selectedAcpm.findingId || f.code === selectedAcpm.findingCode);
      const linkedAtel = findLinkedAtelRecord(selectedAcpm);
      const activeActionText = causeActionText.trim() || deriveContextualCorrectiveAction(selectedAcpm, linkedFinding, linkedAtel);
      const aiCtx = {
        atelRecord: linkedAtel,
        actionToClose: activeActionText,
        immediateAction: selectedAcpm.immediateAction,
        verificationNotes: selectedAcpm.verificationNotes,
        customFocus: activeActionText
      };
      if (causeMethod === 'ISHIKAWA') {
        askGeminiSst<{
          manpower?: string[];
          machinery?: string[];
          methods?: string[];
          materials?: string[];
          environment?: string[];
          measurement?: string[];
          rootCauseConclusion?: string;
        }>({
          module: 'ACPM',
          expectJson: true,
          prompt: 'Genera un análisis Ishikawa 6M en JSON con claves manpower, machinery, methods, materials, environment, measurement (arreglos de strings) y rootCauseConclusion (string).',
          context: {
            title: selectedAcpm.title,
            immediateAction: selectedAcpm.immediateAction,
            actionToClose: activeActionText,
            findingDescription: linkedFinding?.description
          }
        }).then(gem => {
          if (gem.ok && gem.json && gem.json.rootCauseConclusion) {
            setIshikawaManpower((gem.json.manpower || []).join('\n'));
            setIshikawaMachinery((gem.json.machinery || []).join('\n'));
            setIshikawaMethods((gem.json.methods || []).join('\n'));
            setIshikawaMaterials((gem.json.materials || []).join('\n'));
            setIshikawaEnvironment((gem.json.environment || []).join('\n'));
            setIshikawaMeasurement((gem.json.measurement || []).join('\n'));
            setCauseConclusion(gem.json.rootCauseConclusion);
            setCauseIsAiAssisted(true);
            setIsGeneratingAiCause(false);
            showNotification('Ishikawa 6M generado con Gemini AI', 'success');
            return;
          }
          const ishikawaData = generateAiIshikawaAnalysis(selectedAcpm, linkedFinding, aiCtx);
          setIshikawaManpower(ishikawaData.manpower.join('\n'));
          setIshikawaMachinery(ishikawaData.machinery.join('\n'));
          setIshikawaMethods(ishikawaData.methods.join('\n'));
          setIshikawaMaterials(ishikawaData.materials.join('\n'));
          setIshikawaEnvironment(ishikawaData.environment.join('\n'));
          setIshikawaMeasurement(ishikawaData.measurement.join('\n'));
          setCauseConclusion(ishikawaData.rootCauseConclusion);
          setCauseIsAiAssisted(true);
          setIsGeneratingAiCause(false);
          showNotification('Ishikawa 6M generado desde el análisis de la acción y el hallazgo/evento', 'success');
        });
      } else {
        askGeminiSst<{
          why1?: string;
          why2?: string;
          why3?: string;
          why4?: string;
          why5?: string;
          rootCauseConclusion?: string;
        }>({
          module: 'ACPM',
          expectJson: true,
          prompt: 'Genera un análisis de 5 Porqués en JSON con claves why1, why2, why3, why4, why5 y rootCauseConclusion.',
          context: {
            title: selectedAcpm.title,
            immediateAction: selectedAcpm.immediateAction,
            actionToClose: activeActionText,
            findingDescription: linkedFinding?.description
          }
        }).then(gem => {
          if (gem.ok && gem.json && gem.json.why1) {
            setCauseWhy1(gem.json.why1 || '');
            setCauseWhy2(gem.json.why2 || '');
            setCauseWhy3(gem.json.why3 || '');
            setCauseWhy4(gem.json.why4 || '');
            setCauseWhy5(gem.json.why5 || '');
            setCauseConclusion(gem.json.rootCauseConclusion || '');
            setCauseIsAiAssisted(true);
            setIsGeneratingAiCause(false);
            showNotification('5 Porqués generados con Gemini AI', 'success');
            return;
          }
          const aiData = generateAiWhysAnalysis(selectedAcpm, linkedFinding, aiCtx);
          setCauseWhy1(aiData.why1);
          setCauseWhy2(aiData.why2);
          setCauseWhy3(aiData.why3);
          setCauseWhy4(aiData.why4);
          setCauseWhy5(aiData.why5);
          setCauseConclusion(aiData.rootCauseConclusion);
          setCauseIsAiAssisted(true);
          setIsGeneratingAiCause(false);
          showNotification('5 Porqués generados desde el análisis de la acción que se está ejecutando/cerrando', 'success');
        });
      }
    }, 300);
  };

  const handleTriggerAiVerify = () => {
    if (!selectedAcpm) return;
    setIsGeneratingAiVerify(true);
    setTimeout(() => {
      const linkedFinding = findings.find(f => f.id === selectedAcpm.findingId || f.code === selectedAcpm.findingCode);
      const linkedAtel = findLinkedAtelRecord(selectedAcpm);
      const activeActionText = causeActionText.trim() || deriveContextualCorrectiveAction(selectedAcpm, linkedFinding, linkedAtel);
      const aiData = generateAiWhysAnalysis(selectedAcpm, linkedFinding, {
        atelRecord: linkedAtel,
        actionToClose: activeActionText,
        immediateAction: selectedAcpm.immediateAction,
        verificationNotes: verifyNotes || selectedAcpm.verificationNotes,
        customFocus: `${activeActionText} ${verifyNotes || ''}`.trim()
      });
      setVerifyWhy1(aiData.why1);
      setVerifyWhy2(aiData.why2);
      setVerifyWhy3(aiData.why3);
      setVerifyWhy4(aiData.why4);
      setVerifyWhy5(aiData.why5);
      setVerifyRootCauseConclusion(aiData.rootCauseConclusion);
      setVerifyIsAiAssisted(true);
      setIsGeneratingAiVerify(false);
      showNotification('5 Porqués para cierre generados a partir de la acción y verificación en campo', 'success');
    }, 300);
  };

  const handleSaveCauseAnalysis = () => {
    if (!selectedAcpm) return;

    if (causeMethod === 'ISHIKAWA') {
      const ishikawaObj: AcpmIshikawaAnalysis = {
        manpower: ishikawaManpower.split('\n').map(s => s.trim()).filter(Boolean),
        machinery: ishikawaMachinery.split('\n').map(s => s.trim()).filter(Boolean),
        methods: ishikawaMethods.split('\n').map(s => s.trim()).filter(Boolean),
        materials: ishikawaMaterials.split('\n').map(s => s.trim()).filter(Boolean),
        environment: ishikawaEnvironment.split('\n').map(s => s.trim()).filter(Boolean),
        measurement: ishikawaMeasurement.split('\n').map(s => s.trim()).filter(Boolean),
        rootCauseConclusion: causeConclusion || 'Causa básica identificada en el sistema de gestión.',
        isAiAssisted: causeIsAiAssisted,
        analyzedBy: causeProfessionalName,
        analyzedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
      };

      saveAcpmIshikawaAnalysis(selectedAcpm.id, ishikawaObj, {
        isAiAssisted: causeIsAiAssisted,
        authorName: causeProfessionalName,
        advanceStatus: true,
        correctiveAction: causeActionText.trim() || selectedAcpm.correctiveAction
      });
      setShowCauseModal(false);
      return;
    }

    const causesList = [
      `¿Por qué 1? ${causeWhy1}`,
      `¿Por qué 2? ${causeWhy2}`,
      `¿Por qué 3? ${causeWhy3}`,
      `¿Por qué 4? ${causeWhy4}`,
      `¿Por qué 5 (Causa Raíz)? ${causeWhy5}`,
      `Causa Raíz Conclusiva: ${causeConclusion}`
    ];
    const whysAnalysis: AcpmWhysAnalysis = {
      why1: causeWhy1,
      why2: causeWhy2,
      why3: causeWhy3,
      why4: causeWhy4,
      why5: causeWhy5,
      rootCauseConclusion: causeConclusion,
      isAiAssisted: causeIsAiAssisted,
      analyzedBy: causeProfessionalName,
      analyzedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    saveAcpmCauseAnalysis(
      selectedAcpm.id,
      causeMethod,
      causesList,
      whysAnalysis,
      {
        isAiAssisted: causeIsAiAssisted,
        authorName: causeProfessionalName,
        advanceStatus: true,
        correctiveAction: causeActionText.trim() || selectedAcpm.correctiveAction
      }
    );
    setShowCauseModal(false);
  };

  const handleSaveVerifyClosure = () => {
    if (!selectedAcpm) return;

    // Regla de Oro Regulatoria (Dec. 1072/15 Art. 2.2.4.6.33):
    // No permitir el cierre eficaz sin evidencia, criterio de eficacia, responsable y justificación
    if (verifyResult === 'EFICAZ') {
      if (selectedAcpm.evidences.length === 0) {
        showNotification('Bloqueo Regulatorio: No se puede cerrar como EFICAZ sin adjuntar al menos una evidencia probatoria', 'warning');
        return;
      }
      if (!verifyEfficacyCriterion.trim()) {
        showNotification('Debe definir el criterio de eficacia cuantificable para autorizar el cierre', 'warning');
        return;
      }
      if (!verifyVerifierName.trim()) {
        showNotification('Debe indicar el nombre y licencia del profesional responsable de la verificación', 'warning');
        return;
      }
      if (!verifyNotes.trim()) {
        showNotification('Debe consignar las notas y justificación técnica de la verificación en campo', 'warning');
        return;
      }
    }

    const causesList = [
      `¿Por qué 1? ${verifyWhy1}`,
      `¿Por qué 2? ${verifyWhy2}`,
      `¿Por qué 3? ${verifyWhy3}`,
      `¿Por qué 4? ${verifyWhy4}`,
      `¿Por qué 5 (Causa Raíz)? ${verifyWhy5}`,
      `Causa Raíz Conclusiva: ${verifyRootCauseConclusion}`
    ];
    const whysAnalysis: AcpmWhysAnalysis = {
      why1: verifyWhy1,
      why2: verifyWhy2,
      why3: verifyWhy3,
      why4: verifyWhy4,
      why5: verifyWhy5,
      rootCauseConclusion: verifyRootCauseConclusion,
      isAiAssisted: verifyIsAiAssisted,
      analyzedBy: verifyVerifierName,
      analyzedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    verifyAcpmEfficacy(
      selectedAcpm.id,
      verifyResult,
      verifyNotes || 'Verificación aprobada por la dirección HSEQ tras comprobación en campo',
      verifyVerifierName,
      verifyMethod,
      {
        method: verifyMethodology,
        causes: causesList,
        whysAnalysis,
        correctiveAction: causeActionText.trim() || selectedAcpm.correctiveAction
      },
      verifyEfficacyCriterion
    );
    setShowVerifyModal(false);
  };

  const openTriageForFinding = (finding: Finding) => {
    setSelectedFindingForTriage(finding);
    setTriageTreatment('CREAR_ACPM');
    // Pre-populate immediate correction fields
    setImmActionDesc('');
    setImmResponsible('Ing. Carlos Mendoza (Líder SST)');
    setImmEvidenceNotes('');
    // Pre-populate ACPM fields automatically with finding data
    setTriageAcpmType(finding.severity === 'CRITICA' ? 'CORRECTIVA' : 'PREVENTIVA');
    setTriageAcpmTitle(finding.title);
    setTriageAcpmPriority(finding.severity === 'CRITICA' ? 'ALTA' : 'MEDIA');
    setTriageAcpmResponsible(finding.reportedBy || 'Ing. Carlos Mendoza (Líder SST)');
    setTriageAcpmEmail('hseq@andina.com.co');
    setTriageAcpmDueDate(new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]);
    setTriageAcpmBudget(finding.severity === 'CRITICA' ? 350000 : 150000);
    setTriageAcpmMethod('5_WHY');
    setTriageAcpmImmediate(finding.description.length > 25 ? finding.description.slice(0, 160) : 'Mitigar el riesgo y asegurar el área involucrada.');
    setTriageAcpmCorrective('Implementar control correctivo definitivo de fondo, documentar lección aprendida y asegurar no recurrencia.');
    setTriageDismissReason('');
    setShowTriageModal(true);
  };

  const handleExecuteTriage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFindingForTriage) return;

    if (triageTreatment === 'CORRECCION_INMEDIATA') {
      if (!immActionDesc.trim()) {
        showNotification('Debe describir la acción inmediata ejecutada', 'warning');
        return;
      }
      triageFinding(selectedFindingForTriage.id, 'CORRECCION_INMEDIATA', {
        immediateActionDescription: immActionDesc.trim(),
        immediateResponsible: immResponsible.trim(),
        immediateEvidenceNotes: immEvidenceNotes.trim()
      });
    } else if (triageTreatment === 'DESCARTAR') {
      if (!triageDismissReason.trim()) {
        showNotification('Debe ingresar la justificación técnica de descarte', 'warning');
        return;
      }
      triageFinding(selectedFindingForTriage.id, 'DESCARTAR', {
        dismissalReason: triageDismissReason.trim()
      });
    } else {
      // CREAR_ACPM
      if (!triageAcpmTitle.trim() || !triageAcpmResponsible.trim()) {
        showNotification('Complete los campos requeridos de la acción ACPM', 'warning');
        return;
      }
      triageFinding(selectedFindingForTriage.id, 'CREAR_ACPM', {
        actionType: triageAcpmType,
        acpmTitle: triageAcpmTitle.trim(),
        priority: triageAcpmPriority,
        responsibleName: triageAcpmResponsible.trim(),
        responsibleEmail: triageAcpmEmail.trim(),
        dueDate: triageAcpmDueDate,
        allocatedBudget: triageAcpmBudget,
        causeAnalysisMethod: triageAcpmMethod,
        immediateAction: triageAcpmImmediate.trim(),
        correctiveAction: triageAcpmCorrective.trim()
      });
    }

    setShowTriageModal(false);
    setSelectedFindingForTriage(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setEvidenceFileName(file.name);
    const sizeKb = Math.round(file.size / 1024);
    const sizeStr = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
    setEvidenceFileSize(sizeStr);

    if (!evidenceTitle) {
      setEvidenceTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '));
    }

    if (file.type.includes('image')) {
      setEvidenceType('IMAGE');
    } else if (file.type.includes('pdf')) {
      setEvidenceType('PDF');
    } else if (file.name.includes('cert') || file.name.includes('diploma')) {
      setEvidenceType('CERTIFICATE');
    } else {
      setEvidenceType('DOCUMENT');
    }

    const reader = new FileReader();
    reader.onload = () => {
      setEvidenceFileUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAcpm) return;
    if (!evidenceTitle.trim()) {
      showNotification('Por favor ingrese un título para la evidencia', 'warning');
      return;
    }

    const fileName = evidenceFileName || `${evidenceTitle.toLowerCase().replace(/\s+/g, '-')}.pdf`;
    const fileSize = evidenceFileSize || '1.2 MB';
    const url = evidenceFileUrl || `data:application/pdf;base64,mock_${Date.now()}`;
    const tags = evidenceTags.split(',').map(t => t.trim()).filter(Boolean);

    uploadAndAttachEvidenceToAcpm(selectedAcpm.id, {
      title: evidenceTitle.trim(),
      fileType: evidenceType,
      fileName,
      fileSize,
      uploadedBy: evidenceUploadedBy,
      url,
      tags,
      evidenceCategory: newEvidenceCategory
    });

    setShowEvidenceModal(false);
    setEvidenceTitle('');
    setEvidenceFileName('');
    setEvidenceFileSize('');
    setEvidenceFileUrl('');
  };

  const getStatusBadge = (status: AcpmStatus) => {
    switch (status) {
      case 'CERRADA':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-50 text-emerald-700 border border-emerald-200">CERRADA (EFICAZ)</span>;
      case 'PENDIENTE_VERIFICACION':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-purple-50 text-purple-700 border border-purple-200">POR VERIFICAR</span>;
      case 'EN_EJECUCION':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-sky-50 text-sky-700 border border-sky-200">EN EJECUCIÓN</span>;
      case 'EN_ANALISIS':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-50 text-amber-700 border border-amber-200">EN ANÁLISIS DE CAUSA</span>;
      case 'REABIERTA':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-rose-50 text-rose-700 border border-rose-200">REABIERTA (NO EFICAZ)</span>;
      default:
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-slate-100 text-slate-700 border border-slate-300">ABIERTA</span>;
    }
  };

  const handleCreateAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newResponsible) return;

    const manualFindingCode = `MANUAL-${Date.now().toString().slice(-4)}`;
    createManualAcpm({
      findingId: `find-manual-${Date.now()}`,
      findingCode: manualFindingCode,
      title: newTitle,
      originModule: newModule,
      associatedRequirement: newRequirement || 'Norma aplicable del Sistema de Gestión',
      causeAnalysisMethod: '5_WHY',
      rootCauses: ['Pendiente de investigación de causa raíz'],
      immediateAction: newImmediate || 'Corrección inmediata',
      correctiveAction: newCorrective || 'Acción de fondo para eliminar causa',
      responsibleName: newResponsible,
      responsibleEmail: 'responsable@andina.com.co',
      dueDate: newDueDate || '2026-04-30',
      priority: newPriority,
      status: 'ABIERTA',
      evidences: []
    });

    if (acpmPatLinkConfig.enabled) {
      linkModuleActivityToAnnualPlan({
        originRecordId: manualFindingCode,
        originRecordCode: manualFindingCode,
        title: `Plan de Acción ACPM: ${newTitle}`,
        description: newCorrective || newImmediate || newTitle,
        objective: acpmPatLinkConfig.targetGoal || 'Cierre eficaz verificado con evidencia en Matriz ACPM',
        category: 'MEJORA_CONTINUA_ACPM',
        legalBasis: 'Decreto 1072/15 Art. 2.2.4.6.33 y Res. 0312 Est. 7.1.1',
        expectedEvidences: 'Acta de cierre eficaz y evidencias en Matriz ACPM',
        linkedModule: {
          code: 'IMPROVEMENT',
          label: 'Matriz de ACPM (Est. 7.1.1 / 7.1.2)',
          referenceId: manualFindingCode,
          referenceName: newTitle,
        },
        config: {
          ...acpmPatLinkConfig,
          startDate: acpmPatLinkConfig.startDate || newDueDate || '2026-04-30',
          responsibleName: acpmPatLinkConfig.responsibleName || newResponsible,
        },
      });
    }

    setShowNewModal(false);
    setNewTitle('');
    setNewRequirement('');
    setNewImmediate('');
    setNewCorrective('');
    setNewResponsible('');
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* 1. Breadcrumbs */}
      <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-slate-500">
        <div className="flex items-center gap-1.5">
          <Home className="w-3.5 h-3.5 text-slate-400" />
          <span>Gestión del SG-SST</span>
          <ChevronRight className="w-3 h-3 text-slate-300" />
          <span className="font-semibold text-slate-700">Matriz de ACPM</span>
        </div>

        {/* Toggle para Hallazgos Transversales */}
        <div className="flex rounded-lg bg-slate-100 p-0.5 border border-slate-200 text-xs">
          <button
            type="button"
            onClick={() => setActiveTabSub('ACTIONS')}
            className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${activeTabSub === 'ACTIONS'
              ? 'bg-white text-teal-700 shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            Matriz de ACPM ({acpmActions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTabSub('FINDINGS')}
            className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${activeTabSub === 'FINDINGS'
              ? 'bg-white text-teal-700 shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            Hallazgos Transversales ({findings.length})
          </button>
        </div>
      </div>

      {/* 2. Main Title Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-teal-50 border border-teal-200/80 flex items-center justify-center text-teal-700 shadow-xs shrink-0">
            <FileText className="w-6 h-6 text-teal-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Matriz de ACPM
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Gestión integral de Acciones Correctivas, Preventivas y de Mejora. Trazabilidad desde el origen hasta el cierre verificado.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setShowVersionHistoryModal(true)}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
          >
            <FileCheck className="w-3.5 h-3.5 text-slate-600" />
            <span>Historial de versiones</span>
          </button>

          <button
            type="button"
            onClick={() => exportAcpmExcel({ actions: filteredAcpm, organization, sstResponsible })}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            title="Descargar matriz en Excel oficial .xlsx"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>Exportar Excel</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="px-4 py-2 rounded-xl bg-[#00897b] hover:bg-[#00796b] text-white text-xs font-bold shadow-sm shadow-teal-700/20 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Nueva ACPM</span>
          </button>
        </div>
      </div>

      {activeTabSub === 'ACTIONS' ? (
        isSidePanelOpen && selectedAcpm ? (
          <AcpmFiveStageDossier
            action={selectedAcpm}
            linkedFinding={findings.find(f => f.id === selectedAcpm.findingId)}
            organization={organization}
            defaultResponsible={defaultSstLeader || sstResponsible?.fullName || 'Responsable SG-SST'}
            onBackToMatrix={() => setIsSidePanelOpen(false)}
            onSaveCauseAnalysis={saveAcpmCauseAnalysis}
            onValidateCauses={(id) =>
              validateAcpmCauses(
                id,
                defaultSstLeader || sstResponsible?.fullName || 'Responsable SG-SST',
                sstResponsible?.licenseNumber
              )
            }
            onUpdateDates={updateAcpmDates}
            onUpdateStatus={updateAcpmStatus}
            onVerifyEfficacy={(id, isEffective, notes) =>
              verifyAcpmEfficacy(
                id,
                isEffective ? 'EFICAZ' : 'NO_EFICAZ',
                notes,
                defaultSstLeader || sstResponsible?.fullName || 'Responsable SG-SST'
              )
            }
            onReopenAction={(id, reason) =>
              reopenAcpmAction(id, reason, defaultSstLeader || sstResponsible?.fullName || 'Responsable SG-SST')
            }
            onUploadEvidence={(id, file, notes) => {
              const reader = new FileReader();
              reader.onload = () => {
                const fileType: 'IMAGE' | 'PDF' | 'DOCUMENT' = file.type.startsWith('image/')
                  ? 'IMAGE'
                  : file.type === 'application/pdf'
                  ? 'PDF'
                  : 'DOCUMENT';
                uploadAndAttachEvidenceToAcpm(id, {
                  title: notes || file.name,
                  fileType,
                  fileName: file.name,
                  fileSize: `${(file.size / 1024).toFixed(1)} KB`,
                  uploadedBy: defaultSstLeader || sstResponsible?.fullName || 'Responsable SG-SST',
                  url: typeof reader.result === 'string' ? reader.result : URL.createObjectURL(file),
                  tags: ['ACPM']
                });
              };
              reader.readAsDataURL(file);
            }}
            onDetachEvidence={detachEvidenceFromAcpm}
            showNotification={showNotification}
          />
        ) : (
        <div className="space-y-4">
          {/* 3. Cuatro Indicadores Superiores (KPI Cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total hallazgos */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                <ClipboardList className="w-5 h-5 text-sky-600" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-xs text-slate-500 font-medium block">Total hallazgos</span>
                <span className="text-2xl font-black text-slate-900 tracking-tight leading-none mt-1 block">
                  {kpiTotal}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFilterModule('ALL');
                    setFilterStage('ALL');
                    setFilterStatus('ALL');
                    setAcpmSearch('');
                    setCurrentPage(1);
                  }}
                  className="text-xs font-semibold text-sky-700 hover:text-sky-800 flex items-center gap-1 mt-2 cursor-pointer transition-all"
                >
                  <span>Ver todos</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Card 2: Vencidos */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertOctagon className="w-5 h-5 text-rose-600" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-xs text-slate-500 font-medium block">Vencidos</span>
                <span className="text-2xl font-black text-rose-600 tracking-tight leading-none mt-1 block">
                  {kpiOverdue}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFilterStatus('VENCIDAS');
                    setCurrentPage(1);
                  }}
                  className="text-xs font-semibold text-rose-700 hover:text-rose-800 flex items-center gap-1 mt-2 cursor-pointer transition-all"
                >
                  <span>Ver vencidos</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Card 3: En ejecución */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-amber-600" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-xs text-slate-500 font-medium block">En ejecución</span>
                <span className="text-2xl font-black text-amber-700 tracking-tight leading-none mt-1 block">
                  {kpiInExecution}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFilterStatus('EN_EJECUCION');
                    setCurrentPage(1);
                  }}
                  className="text-xs font-semibold text-amber-800 hover:text-amber-900 flex items-center gap-1 mt-2 cursor-pointer transition-all"
                >
                  <span>Ver en ejecución</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Card 4: Cerrados (eficaces) */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-xs text-slate-500 font-medium block">Cerrados (eficaces)</span>
                <span className="text-2xl font-black text-emerald-700 tracking-tight leading-none mt-1 block">
                  {kpiClosed}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFilterStatus('CERRADA');
                    setCurrentPage(1);
                  }}
                  className="text-xs font-semibold text-emerald-800 hover:text-emerald-900 flex items-center gap-1 mt-2 cursor-pointer transition-all"
                >
                  <span>Ver cerrados</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* 4. Barra de Búsqueda y Filtros */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={acpmSearch}
                onChange={(e) => {
                  setAcpmSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Buscar por código (ej: ACPM-2026-025), hallazgo (H-SST-029), criterio (EVAL-01)..."
                className="w-full pl-9 pr-8 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
                title="Búsqueda transversal: Código ACPM, Código de hallazgo H-SST, criterio EVAL-XX, título, responsable o módulo"
              />
              {acpmSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setAcpmSearch('');
                    setCurrentPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={filterModule}
              onChange={(e) => {
                setFilterModule(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-200 text-slate-700 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-teal-500 cursor-pointer shadow-xs"
            >
              <option value="ALL">Todos los módulos</option>
              <option value="SST">SST (Seguridad y Salud)</option>
              <option value="ENVIRONMENTAL">Ambiental</option>
              <option value="PESV">Vial (PESV)</option>
              <option value="ISO_9001">Calidad / ISO</option>
            </select>

            <select
              value={filterStage}
              onChange={(e) => {
                setFilterStage(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-200 text-slate-700 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-teal-500 cursor-pointer shadow-xs"
            >
              <option value="ALL">Todas las etapas PHVA</option>
              <option value="ANALISIS">1. Análisis de causa</option>
              <option value="PLAN_ACCION">2. Plan de acción</option>
              <option value="EJECUCION">3. Ejecución</option>
              <option value="VERIFICACION">4. Verificación de eficacia</option>
              <option value="CIERRE">5. Cierre formal</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-200 text-slate-700 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-teal-500 cursor-pointer shadow-xs"
            >
              <option value="ALL">Todos los estados</option>
              <option value="ABIERTA">Abierta</option>
              <option value="EN_EJECUCION">En ejecución</option>
              <option value="PENDIENTE_VERIFICACION">En verificación</option>
              <option value="CERRADA">Cerrada (Eficaz)</option>
              <option value="VENCIDAS">Vencida</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setAcpmSearch('');
                setFilterModule('ALL');
                setFilterStage('ALL');
                setFilterStatus('ALL');
                setCurrentPage(1);
              }}
              className="px-3 py-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer"
              title="Restablecer filtros"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
              <span>Limpiar</span>
            </button>
          </div>

          {/* 5. Central Layout: Spreadsheet Table + Detail Side Panel */}
          <div className="flex flex-col lg:flex-row gap-5 items-start">
            {/* Left: Central Spreadsheet Table */}
            <div className="w-full bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                      <th className="py-3 px-3.5 whitespace-nowrap">Código</th>
                      <th className="py-3 px-3.5 whitespace-nowrap min-w-[220px]">Hallazgo / Descripción</th>
                      <th className="py-3 px-3.5 whitespace-nowrap">Origen</th>
                      <th className="py-3 px-3.5 whitespace-nowrap">Módulo</th>
                      <th className="py-3 px-3.5 whitespace-nowrap">Responsable</th>
                      <th className="py-3 px-3.5 whitespace-nowrap">Fecha límite</th>
                      <th className="py-3 px-3.5 whitespace-nowrap">Etapa PHVA</th>
                      <th className="py-3 px-3.5 whitespace-nowrap">Estado</th>
                      <th className="py-3 px-2 text-center w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedAcpm.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-slate-500 text-xs">
                          No se encontraron acciones ACPM con los filtros seleccionados.
                        </td>
                      </tr>
                    ) : (
                      paginatedAcpm.map((action) => {
                        const isSelected = selectedAcpm?.id === action.id && isSidePanelOpen;
                        const dueStatus = getAcpmDueDateStatus(action);
                        const stage = getAcpmStage(action);
                        const isOverdue = dueStatus.isOverdue || action.status === 'VENCIDA';

                        return (
                          <tr
                            key={action.id}
                            onClick={() => {
                              setSelectedAcpmId(action.id);
                              setIsSidePanelOpen(true);
                            }}
                            className={`transition-colors cursor-pointer group ${isSelected
                              ? 'bg-teal-50/50 relative border-l-4 border-l-teal-600'
                              : 'hover:bg-slate-50/80'
                              }`}
                          >
                            {/* Código y Formato Listado Maestro */}
                            <td className="py-3 px-3.5 whitespace-nowrap">
                              <span className="font-mono text-xs font-bold text-slate-900 block">
                                {action.code}
                              </span>
                              <span className="font-mono text-[9px] text-slate-400 block font-normal" title="Formato oficial en Listado Maestro de Documentos (PR-SGSST-GEN-001)">
                                FT-SGSST-MEJ-001
                              </span>
                            </td>

                            {/* Hallazgo / Descripción */}
                            <td className="py-3 px-3.5 text-xs text-slate-800 font-medium">
                              <div className="line-clamp-2" title={action.title}>
                                {action.title}
                              </div>
                            </td>

                            {/* Origen y Referencia */}
                            <td className="py-3 px-3.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedAcpmId(action.id);
                                  setShowOriginModal(true);
                                }}
                                className="hover:text-teal-700 flex flex-col items-start gap-0.5 cursor-pointer text-left"
                                title="Consultar origen técnico y trazabilidad documental"
                              >
                                <span className="font-mono text-xs font-bold text-slate-700 hover:underline">
                                  {action.originEntityCode || action.findingCode || 'Directo'}
                                </span>
                                {action.title.includes('EVAL-') && (
                                  <span className="inline-flex items-center text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-purple-100 text-purple-800 border border-purple-200" title="Derivado de la Evaluación Inicial (Dec. 1072 Art. 2.2.4.6.16)">
                                    {action.title.match(/EVAL-\d+/)?.[0] || 'EVAL-INICIAL'}
                                  </span>
                                )}
                              </button>
                            </td>

                            {/* Módulo */}
                            <td className="py-3 px-3.5 whitespace-nowrap">
                              {action.originModule === 'SST' && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                                  SST
                                </span>
                              )}
                              {action.originModule === 'ENVIRONMENTAL' && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Ambiental
                                </span>
                              )}
                              {action.originModule === 'PESV' && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                  Vial
                                </span>
                              )}
                              {action.originModule === 'ISO_9001' && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                  Calidad
                                </span>
                              )}
                            </td>

                            {/* Responsable */}
                            <td className="py-3 px-3.5 text-xs text-slate-700 font-medium whitespace-nowrap">
                              {formatShortResponsible(action.responsibleName)}
                            </td>

                            {/* Fecha límite */}
                            <td className={`py-3 px-3.5 font-mono text-xs whitespace-nowrap ${isOverdue ? 'text-rose-600 font-bold' : 'text-slate-600 font-medium'
                              }`}>
                              {action.dueDate}
                            </td>

                            {/* Etapa PHVA */}
                            <td className="py-3 px-3.5 whitespace-nowrap">
                              {stage === 'VERIFICACION' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#fff8e6] text-[#b45309] border border-[#fde68a]">
                                  Verificación
                                </span>
                              )}
                              {stage === 'EJECUCION' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#fff3eb] text-[#c2410c] border border-[#fed7aa] inline-flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#ea580c]"></span>
                                  Ejecución
                                </span>
                              )}
                              {stage === 'PLAN_ACCION' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#eff6ff] text-[#2563eb] border border-[#bfdbfe]">
                                  Plan de acción
                                </span>
                              )}
                              {stage === 'ANALISIS' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#fef2f2] text-[#dc2626] border border-[#fecaca]">
                                  Análisis de causa
                                </span>
                              )}
                              {stage === 'CIERRE' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0]">
                                  Cierre formal
                                </span>
                              )}
                            </td>

                            {/* Estado */}
                            <td className="py-3 px-3.5 whitespace-nowrap">
                              {action.status === 'CERRADA' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0] inline-flex items-center gap-1">
                                  <Check className="w-3 h-3 text-emerald-600 stroke-[3]" />
                                  Cerrada
                                </span>
                              )}
                              {action.status === 'EN_EJECUCION' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#fff7ed] text-[#ea580c] border border-[#fed7aa]">
                                  En ejecución
                                </span>
                              )}
                              {action.status === 'ABIERTA' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#eff6ff] text-[#2563eb] border border-[#bfdbfe]">
                                  Abierta
                                </span>
                              )}
                              {(action.status === 'VENCIDA' || (action.status !== 'CERRADA' && isOverdue)) && action.status !== 'EN_EJECUCION' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#fef2f2] text-[#dc2626] border border-[#fecaca]">
                                  Vencida
                                </span>
                              )}
                              {action.status === 'PENDIENTE_VERIFICACION' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#fefce8] text-[#ca8a04] border border-[#fef08a]">
                                  En verificación
                                </span>
                              )}
                              {action.status === 'REABIERTA' && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  Reabierta
                                </span>
                              )}
                            </td>

                            {/* Opciones (3 puntos ⋮) */}
                            <td className="py-3 px-2 text-center relative">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenMenuAcpmId(openMenuAcpmId === action.id ? null : action.id);
                                }}
                                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>

                              {/* Dropdown menu */}
                              {openMenuAcpmId === action.id && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className="absolute right-2 top-8 w-48 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-20 text-left text-xs"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedAcpmId(action.id);
                                      setIsSidePanelOpen(true);
                                      setSidePanelTab('DETALLE');
                                      setOpenMenuAcpmId(null);
                                    }}
                                    className="w-full px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-teal-600" />
                                    <span>Ver detalle completo</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedAcpmId(action.id);
                                      setIsSidePanelOpen(true);
                                      setSidePanelTab('PHVA');
                                      setOpenMenuAcpmId(null);
                                    }}
                                    className="w-full px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                                  >
                                    <Layers className="w-3.5 h-3.5 text-blue-600" />
                                    <span>Flujo PHVA & Causa</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      openVerifyModalForAcpm(action);
                                      setOpenMenuAcpmId(null);
                                    }}
                                    className="w-full px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Verificar eficacia & cierre</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedAcpmId(action.id);
                                      setShowOriginModal(true);
                                      setOpenMenuAcpmId(null);
                                    }}
                                    className="w-full px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5 text-sky-600" />
                                    <span>Ver reporte origen</span>
                                  </button>
                                  <div className="border-t border-slate-100 my-1"></div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditOpenDate(action.openDate || '2024-10-15');
                                      setEditExecutionDate(action.executionDate || '');
                                      setEditDueDate(action.dueDate || '2024-11-30');
                                      setEditDateReason('');
                                      setSelectedAcpmId(action.id);
                                      setShowDatesModal(true);
                                      setOpenMenuAcpmId(null);
                                    }}
                                    className="w-full px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                                  >
                                    <Calendar className="w-3.5 h-3.5 text-amber-600" />
                                    <span>Gestionar fechas</span>
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Table Footer / Paginación */}
              <div className="p-3.5 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
                <div>
                  Mostrando <strong className="text-slate-800">{totalResults === 0 ? 0 : startIndex + 1}</strong> a <strong className="text-slate-800">{endIndex}</strong> de <strong className="text-slate-800">{totalResults}</strong> resultados
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        className={`w-7 h-7 rounded-lg text-xs font-semibold transition-all cursor-pointer ${currentPage === page
                          ? 'bg-teal-600 text-white shadow-xs font-bold'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                      >
                        {page}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="bg-white border border-slate-200 text-slate-700 rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-teal-500 cursor-pointer shadow-xs"
                  >
                    <option value={10}>10 por página</option>
                    <option value={25}>25 por página</option>
                    <option value={50}>50 por página</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Right: Detail Side Panel (Drawer) - Replaced by full-screen AcpmFiveStageDossier */}
            {false && isSidePanelOpen && selectedAcpm && (
              <div className="w-full lg:w-[420px] xl:w-[460px] shrink-0 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-4">
                {/* Header Side Panel */}
                <div className="border-b border-slate-200/80 pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        {selectedAcpm.code}
                      </span>
                      <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                        {selectedAcpm.originModule}
                      </span>
                      {selectedAcpm.status === 'CERRADA' ? (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-300">
                          CERRADA (EFICAZ)
                        </span>
                      ) : selectedAcpm.status === 'EN_EJECUCION' ? (
                        <span className="text-[10px] font-bold text-orange-700 bg-orange-50 px-2.5 py-0.5 rounded-full border border-orange-300">
                          EN EJECUCIÓN
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-300">
                          {selectedAcpm.status}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsSidePanelOpen(false)}
                      className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-all cursor-pointer"
                      title="Cerrar panel lateral"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 mt-2 line-clamp-2">
                    {selectedAcpm.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                    Requisito: {selectedAcpm.associatedRequirement}
                  </p>

                  {/* Tabs del Side Panel */}
                  <div className="flex items-center gap-4 mt-3 border-b border-slate-100 text-xs">
                    <button
                      type="button"
                      onClick={() => setSidePanelTab('DETALLE')}
                      className={`pb-2 transition-all cursor-pointer ${sidePanelTab === 'DETALLE'
                        ? 'border-b-2 border-teal-600 text-teal-700 font-bold'
                        : 'text-slate-500 hover:text-slate-800'
                        }`}
                    >
                      Detalle
                    </button>
                    <button
                      type="button"
                      onClick={() => setSidePanelTab('PHVA')}
                      className={`pb-2 transition-all cursor-pointer ${sidePanelTab === 'PHVA'
                        ? 'border-b-2 border-teal-600 text-teal-700 font-bold'
                        : 'text-slate-500 hover:text-slate-800'
                        }`}
                    >
                      Flujo PHVA
                    </button>
                    <button
                      type="button"
                      onClick={() => setSidePanelTab('EVIDENCIAS')}
                      className={`pb-2 transition-all cursor-pointer flex items-center gap-1 ${sidePanelTab === 'EVIDENCIAS'
                        ? 'border-b-2 border-teal-600 text-teal-700 font-bold'
                        : 'text-slate-500 hover:text-slate-800'
                        }`}
                    >
                      <span>Evidencias</span>
                      {selectedAcpm.evidences && selectedAcpm.evidences.length > 0 && (
                        <span className="w-4 h-4 rounded-full bg-slate-100 text-slate-700 text-[10px] flex items-center justify-center font-bold">
                          {selectedAcpm.evidences.length}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSidePanelTab('TRAZABILIDAD')}
                      className={`pb-2 transition-all cursor-pointer ${sidePanelTab === 'TRAZABILIDAD'
                        ? 'border-b-2 border-teal-600 text-teal-700 font-bold'
                        : 'text-slate-500 hover:text-slate-800'
                        }`}
                    >
                      Trazabilidad
                    </button>
                  </div>
                </div>

                {/* Contenido según Tab del Side Panel */}
                {sidePanelTab === 'DETALLE' && (
                  <div className="space-y-3.5">
                    {/* Flujo PHVA (5 etapas) Stepper Header */}
                    <div>
                      <div className="text-xs font-bold text-slate-800 flex items-center gap-1 mb-2.5">
                        <ChevronRight className="w-3.5 h-3.5 text-teal-600" />
                        <span>Flujo PHVA (5 etapas)</span>
                      </div>

                      {/* 5 Connected Steps Horizontal Stepper */}
                      {(() => {
                        const currentStage = getAcpmStage(selectedAcpm);
                        const stageOrder = ['ANALISIS', 'PLAN_ACCION', 'EJECUCION', 'VERIFICACION', 'CIERRE'];
                        const currentIdx = stageOrder.indexOf(currentStage);
                        const isClosed = selectedAcpm.status === 'CERRADA';

                        const steps = [
                          { num: 1, label: 'Análisis de causa' },
                          { num: 2, label: 'Plan de acción' },
                          { num: 3, label: 'Ejecución' },
                          { num: 4, label: 'Verificación de eficacia' },
                          { num: 5, label: 'Cierre formal' }
                        ];

                        return (
                          <div className="relative pb-2">
                            {/* Línea conectora base */}
                            <div className="absolute top-3.5 left-4 right-4 h-0.5 bg-slate-200 -z-0"></div>
                            {/* Línea conectora activa */}
                            <div
                              className="absolute top-3.5 left-4 h-0.5 bg-teal-600 -z-0 transition-all duration-300"
                              style={{
                                width: isClosed ? 'calc(100% - 32px)' : `${Math.min(100, (currentIdx / 4) * 100)}%`
                              }}
                            ></div>

                            <div className="flex items-start justify-between relative z-10">
                              {steps.map((st, idx) => {
                                const isDone = isClosed || currentIdx > idx;
                                const isCurrent = !isClosed && currentIdx === idx;

                                return (
                                  <div key={st.num} className="flex flex-col items-center text-center w-14">
                                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${isDone
                                      ? 'bg-teal-700 text-white shadow-xs'
                                      : isCurrent
                                        ? 'bg-teal-600 text-white ring-4 ring-teal-100 shadow-sm'
                                        : 'bg-white border-2 border-slate-300 text-slate-400'
                                      }`}>
                                      {isDone ? (
                                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                                      ) : (
                                        st.num
                                      )}
                                    </div>
                                    <span className={`text-[9px] mt-1 leading-tight ${isDone || isCurrent ? 'text-teal-950 font-bold' : 'text-slate-400'
                                      }`}>
                                      {st.label}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Card de Estado de Eficacia */}
                    {selectedAcpm.status === 'CERRADA' ? (
                      <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3 flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-emerald-950">Acción cerrada como eficaz</h4>
                          <p className="text-[11px] text-emerald-800 mt-0.5">Se verificó la implementación y eficacia de la acción.</p>
                          <p className="text-[10px] text-emerald-700 mt-0.5">
                            Fecha de cierre: {selectedAcpm.verifiedAt ? selectedAcpm.verifiedAt?.split(' ')[0] : '2024-11-20'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-start justify-between gap-2 text-xs">
                        <div>
                          <h4 className="font-bold text-slate-800">
                            Estado: {selectedAcpm.status === 'EN_EJECUCION' ? 'En ejecución operativa' : selectedAcpm.status}
                          </h4>
                          <p className="text-[11px] text-slate-600 mt-0.5">
                            Fecha límite programada: <strong className="font-mono text-slate-900">{selectedAcpm.dueDate}</strong>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSidePanelTab('PHVA')}
                          className="text-xs font-bold text-teal-700 hover:text-teal-800 underline shrink-0 cursor-pointer"
                        >
                          Avanzar etapa →
                        </button>
                      </div>
                    )}

                    {/* Sección Información General */}
                    <div className="pt-2 border-t border-slate-100 space-y-2.5">
                      <h4 className="text-xs font-bold text-slate-900">Información general</h4>

                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-slate-400" />
                            <span>Código</span>
                          </span>
                          <span className="font-mono font-bold text-slate-900">{selectedAcpm.code}</span>
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5 shrink-0">
                            <AlertCircle className="w-3.5 h-3.5 text-slate-400" />
                            <span>Hallazgo</span>
                          </span>
                          <p className="text-right text-[11px] text-slate-800 font-medium max-w-[260px] line-clamp-3" title={selectedAcpm.correctiveAction}>
                            {selectedAcpm.correctiveAction}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <GitFork className="w-3.5 h-3.5 text-slate-400" />
                            <span>Origen</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowOriginModal(true)}
                            className="text-teal-700 hover:underline flex items-center gap-1 font-mono font-bold cursor-pointer"
                          >
                            <span>{selectedAcpm.originEntityCode || selectedAcpm.findingCode || 'REP-2026-010'}</span>
                            <span className="text-[10px] text-slate-500 font-normal">
                              ({selectedAcpm.originType || (selectedAcpm.findingCode?.startsWith('REP-') ? 'Reporte QR Trabajador' : 'Auditoría')})
                            </span>
                            <ExternalLink className="w-3 h-3 text-teal-600" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-slate-400" />
                            <span>Módulo</span>
                          </span>
                          <span className="font-semibold text-slate-800">{selectedAcpm.originModule}</span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                            <span>Responsable</span>
                          </span>
                          <span className="font-semibold text-slate-800">{selectedAcpm.responsibleName}</span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>Fecha apertura</span>
                          </span>
                          <span className="font-mono text-slate-700">{selectedAcpm.openDate || '2024-10-15'}</span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                            <span>Fecha límite</span>
                          </span>
                          <span className={`font-mono font-bold ${getAcpmDueDateStatus(selectedAcpm).isOverdue || selectedAcpm.status === 'VENCIDA'
                            ? 'text-rose-600'
                            : 'text-slate-800'
                            }`}>
                            {selectedAcpm.dueDate}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
                            <span>Fecha cierre</span>
                          </span>
                          <span className="font-mono text-slate-700">
                            {selectedAcpm.verifiedAt ? selectedAcpm.verifiedAt?.split(' ')[0] : (selectedAcpm.status === 'CERRADA' ? '2024-11-20' : 'Pendiente')}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                            <span>Estado</span>
                          </span>
                          {selectedAcpm.status === 'CERRADA' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0] inline-flex items-center gap-1">
                              <Check className="w-3 h-3 text-emerald-600 stroke-[3]" />
                              Cerrada (Eficaz)
                            </span>
                          ) : (
                            getStatusBadge(selectedAcpm.status)
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Botones de acción inferiores */}
                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShowOriginModal(true)}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
                      >
                        <span>Ver reporte origen</span>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditOpenDate(selectedAcpm.openDate || '2024-10-15');
                          setEditExecutionDate(selectedAcpm.executionDate || '');
                          setEditDueDate(selectedAcpm.dueDate || '2024-11-30');
                          setEditDateReason('');
                          setShowDatesModal(true);
                        }}
                        className="flex-1 px-4 py-2 rounded-xl bg-[#00897b] hover:bg-[#00796b] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm shadow-teal-700/20 cursor-pointer"
                      >
                        <span>Editar ACPM</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Tab: Flujo PHVA Detallado */}
                {sidePanelTab === 'PHVA' && (
                  <div className="space-y-3.5 text-xs">
                    {/* Botones de avance de etapa */}
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <span className="font-bold text-slate-800 block text-[11px]">Transición de etapa PHVA:</span>
                      <div className="flex flex-wrap gap-2">
                        {selectedAcpm.status !== 'CERRADA' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openCauseModalForAcpm(selectedAcpm)}
                              className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] cursor-pointer"
                            >
                              Editar Causa Raíz
                            </button>
                            <button
                              type="button"
                              onClick={() => openVerifyModalForAcpm(selectedAcpm)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Verificar Eficacia</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setReopenReason('');
                              setReopenDueDate(new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
                              setShowReopenModal(true);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] cursor-pointer flex items-center gap-1"
                          >
                            <RefreshCcw className="w-3.5 h-3.5" />
                            <span>Reabrir por No Eficacia</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Metodología Causa Raíz */}
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          Método: {selectedAcpm.causeAnalysisMethod === '5_WHY' ? '5 Porqués' : 'Ishikawa 6M'}
                        </span>
                        {selectedAcpm.causeValidated && (
                          <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                            Validado
                          </span>
                        )}
                      </div>

                      {/* Lista de Porqués o Ishikawa */}
                      {selectedAcpm.whysAnalysis ? (
                        <div className="space-y-1 text-[11px] text-slate-700">
                          <p><strong>1:</strong> {selectedAcpm.whysAnalysis?.why1}</p>
                          <p><strong>2:</strong> {selectedAcpm.whysAnalysis?.why2}</p>
                          <p><strong>3:</strong> {selectedAcpm.whysAnalysis?.why3}</p>
                          <p><strong>4:</strong> {selectedAcpm.whysAnalysis?.why4}</p>
                          <p><strong>5 (Raíz):</strong> {selectedAcpm.whysAnalysis?.why5}</p>
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-600">
                          {selectedAcpm.rootCauses?.join(' | ') || 'Investigación de causa completada.'}
                        </p>
                      )}

                      <div className="p-2 rounded-lg bg-white border border-teal-200 text-teal-950 font-medium text-[11px]">
                        <strong>Causa Raíz Conclusiva:</strong> {selectedAcpm.whysAnalysis?.rootCauseConclusion || 'Falla en el control operacional preventivo.'}
                      </div>
                    </div>

                    {/* Medidas Inmediata y Correctiva */}
                    <div className="space-y-2">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">Acción Inmediata (Corrección)</span>
                        <p className="text-slate-800 text-xs mt-0.5">{selectedAcpm.immediateAction}</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">Acción Correctiva (Causa Raíz)</span>
                        <p className="text-slate-800 text-xs mt-0.5">{selectedAcpm.correctiveAction}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab: Evidencias */}
                {sidePanelTab === 'EVIDENCIAS' && (
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">
                        Evidencias de cumplimiento ({selectedAcpm.evidences ? selectedAcpm.evidences.length : 0})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setNewEvidenceCategory('EJECUCION');
                          setShowEvidenceModal(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Cargar evidencia</span>
                      </button>
                    </div>

                    {selectedAcpm.evidences && selectedAcpm.evidences.length > 0 ? (
                      <div className="space-y-2">
                        {selectedAcpm.evidences.map((evi) => (
                          <div key={evi.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-800 block truncate">{evi.title}</span>
                              <span className="text-[10px] text-slate-500">
                                {evi.evidenceCategory || 'EJECUCION'} • {evi.uploadedAt || '2024-11-18'}
                              </span>
                            </div>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                              {evi.fileType}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        No hay evidencias adjuntas aún.
                      </div>
                    )}
                  </div>
                )}

                {/* Tab: Trazabilidad */}
                {sidePanelTab === 'TRAZABILIDAD' && (
                  <div className="space-y-3 text-xs">
                    <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200">
                      <span className="font-bold text-sky-950 block text-[11px] mb-1">Origen Vinculado:</span>
                      <p className="text-slate-700 text-[11px]">
                        Código: <strong className="font-mono text-sky-900">{selectedAcpm.originEntityCode || selectedAcpm.findingCode || 'REP-2026-010'}</strong>
                      </p>
                      <p className="text-slate-600 text-[10px] mt-0.5">
                        Trazabilidad inmutable sin duplicación de registros (Dec. 1072 Art. 2.2.4.6.33).
                      </p>
                    </div>

                    <div className="space-y-2">
                      <span className="font-bold text-slate-800 block text-[11px]">Historial de cambios:</span>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {(selectedAcpm.history || []).map((h, i) => (
                          <div key={h.id || i} className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px]">
                            <div className="flex items-center justify-between text-[10px] text-slate-500 mb-0.5">
                              <span>{h.userName}</span>
                              <span>{h.timestamp}</span>
                            </div>
                            <p className="text-slate-700">{h.action}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        )
      ) : (
        /* Findings list view & Central Triage Workspace */
        <div className="space-y-4">
          {/* Summary KPI Cards for Findings */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-medium text-slate-500 block">Total Hallazgos</span>
              <span className="text-xl font-bold text-slate-900">{findings.length}</span>
            </div>
            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
              <span className="text-[11px] font-semibold text-amber-700 block flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                Por Tratar (Abiertos)
              </span>
              <span className="text-xl font-bold text-amber-900">
                {findings.filter(f => f.status === 'ABIERTO').length}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200">
              <span className="text-[11px] font-semibold text-teal-700 block">En Matriz ACPM</span>
              <span className="text-xl font-bold text-teal-900">
                {findings.filter(f => f.status === 'EN_ACPM').length}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <span className="text-[11px] font-semibold text-emerald-700 block">Corrección Inmediata</span>
              <span className="text-xl font-bold text-emerald-900">
                {findings.filter(f => f.status === 'CORREGIDO_INMEDIATO').length}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200">
              <span className="text-[11px] font-semibold text-indigo-700 block">Resueltos / Eficaces</span>
              <span className="text-xl font-bold text-indigo-900">
                {findings.filter(f => f.status === 'RESUELTO').length}
              </span>
            </div>
          </div>

          {/* Filtering and search bar */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={findingSearch}
                onChange={(e) => setFindingSearch(e.target.value)}
                placeholder="Buscar por código, título, activo, origen o reportado por..."
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-medium">Origen:</span>
                <select
                  value={findingOriginFilter}
                  onChange={(e) => setFindingOriginFilter(e.target.value)}
                  className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800"
                >
                  <option value="ALL">Todos los orígenes</option>
                  <option value="REPORTE_QR">Reporte QR (Actos/Condiciones)</option>
                  <option value="INSPECTION">Inspección de Seguridad/Activos</option>
                  <option value="AUDIT">Auditoría Interna/Externa</option>
                  <option value="SIMULACRO">Simulacros y Emergencias</option>
                  <option value="ACCIDENT">Incidentes / Accidentes (ATEL)</option>
                  <option value="LEGAL_REQUIREMENT">Evaluación Estándares / Legal</option>
                  <option value="ROUTINE">Rondas / COPASST</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-medium">Estado:</span>
                <select
                  value={findingStatusFilter}
                  onChange={(e) => setFindingStatusFilter(e.target.value)}
                  className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800"
                >
                  <option value="ALL">Todos los estados</option>
                  <option value="ABIERTO">Abiertos (Requieren Triaje)</option>
                  <option value="EN_ACPM">En Acción ACPM</option>
                  <option value="CORREGIDO_INMEDIATO">Corrección Inmediata</option>
                  <option value="RESUELTO">Resueltos / Eficaces</option>
                  <option value="DESCARTADO">Descartados</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-medium">Criticidad:</span>
                <select
                  value={findingSeverityFilter}
                  onChange={(e) => setFindingSeverityFilter(e.target.value)}
                  className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800"
                >
                  <option value="ALL">Todas</option>
                  <option value="CRITICA">Crítica</option>
                  <option value="MAYOR">Mayor</option>
                  <option value="MENOR">Menor</option>
                  <option value="OBSERVACION">Observación</option>
                </select>
              </div>
            </div>
          </div>

          {/* Findings cards list */}
          {filteredFindings.length === 0 ? (
            <div className="p-10 text-center bg-white border border-dashed border-slate-300 rounded-2xl">
              <FileQuestion className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-slate-700">No se encontraron hallazgos</h3>
              <p className="text-xs text-slate-500 mt-1">Modifique los criterios de búsqueda o filtros seleccionados.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFindings.map((f) => {
                const linkedAction = acpmActions.find(a => a.findingId === f.id || a.findingCode === f.code || a.id === f.linkedAcpmId);

                return (
                  <div key={f.id} className="bg-white rounded-xl p-4 border border-slate-300 shadow-xs flex flex-col justify-between hover:border-teal-500/50 transition-all">
                    <div>
                      {/* Top Header of card */}
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                            {f.code}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded flex items-center gap-1">
                            {f.originType === 'REPORTE_QR' && <QrCode className="w-3 h-3 text-purple-600" />}
                            {f.originType === 'INSPECTION' && <Wrench className="w-3 h-3 text-sky-600" />}
                            {f.originType === 'AUDIT' && <Shield className="w-3 h-3 text-teal-600" />}
                            {f.originType === 'SIMULACRO' && <Zap className="w-3 h-3 text-amber-600" />}
                            {f.originType === 'ACCIDENT' && <AlertOctagon className="w-3 h-3 text-rose-600" />}
                            <span>{f.originType}</span>
                          </span>
                        </div>

                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${f.severity === 'CRITICA' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                          f.severity === 'MAYOR' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                            f.severity === 'MENOR' ? 'bg-sky-50 text-sky-700 border border-sky-200' :
                              'bg-slate-100 text-slate-700 border border-slate-300'
                          }`}>
                          {f.severity}
                        </span>
                      </div>

                      <h3 className="text-xs font-bold text-slate-900 mb-1 leading-snug">{f.title}</h3>
                      <p className="text-[11px] text-slate-600 mb-2 leading-relaxed line-clamp-3">{f.description}</p>

                      {f.sharedAssetName && (
                        <div className="text-[10px] text-teal-800 bg-teal-50/80 px-2 py-1 rounded border border-teal-200 mb-2 flex items-center gap-1">
                          <Wrench className="w-3 h-3 text-teal-600" />
                          <span>Activo: <strong>{f.sharedAssetName}</strong></span>
                        </div>
                      )}

                      <div className="text-[10px] text-slate-500 space-y-0.5 pt-1 border-t border-slate-100">
                        <div>Detalle origen: <strong>{f.originDetail}</strong></div>
                        {f.legalCriterion && <div>Criterio: <span className="font-mono text-slate-700">{f.legalCriterion}</span></div>}
                        <div>Reportado por: {f.reportedBy}</div>
                      </div>

                      {/* Display immediate correction details if applicable */}
                      {f.status === 'CORREGIDO_INMEDIATO' && f.immediateCorrection && (
                        <div className="mt-2 p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-[10px] text-emerald-800">
                          <div className="font-bold flex items-center gap-1 mb-0.5">
                            <CheckCheck className="w-3 h-3 text-emerald-600" />
                            <span>Corrección Inmediata Registrada</span>
                          </div>
                          <p>{f.immediateCorrection.actionDescription}</p>
                          <div className="text-[9px] text-emerald-700 mt-1">
                            Resp: {f.immediateCorrection.responsibleName} • {f.immediateCorrection.completionDate}
                          </div>
                        </div>
                      )}

                      {/* Display discard details if applicable */}
                      {f.status === 'DESCARTADO' && f.treatmentNotes && (
                        <div className="mt-2 p-2 rounded-lg bg-slate-100 border border-slate-200 text-[10px] text-slate-700">
                          <strong className="block text-slate-900">Desestimado con criterio técnico:</strong>
                          <p className="italic">{f.treatmentNotes}</p>
                        </div>
                      )}
                    </div>

                    {/* Bottom actions & triage triggers */}
                    <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400 font-mono text-[10px]">{f.createdAt}</span>

                      {f.status === 'ABIERTO' ? (
                        <button
                          type="button"
                          onClick={() => openTriageForFinding(f)}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Tratar Hallazgo</span>
                        </button>
                      ) : f.status === 'EN_ACPM' && linkedAction ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAcpmId(linkedAction.id);
                            setActiveTabSub('ACTIONS');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold border border-teal-200 text-[10px] flex items-center gap-1 transition-all cursor-pointer shadow-xs"
                          title="Abrir y gestionar acción en Matriz ACPM"
                        >
                          <span>Ver en Matriz ACPM ({linkedAction.code})</span>
                          <ArrowRight className="w-3 h-3 text-teal-600" />
                        </button>
                      ) : (
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${f.status === 'RESUELTO' ? 'bg-emerald-100 text-emerald-800' :
                          f.status === 'CORREGIDO_INMEDIATO' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                          {f.status}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal: Triaje Profesional del Hallazgo */}
      {showTriageModal && selectedFindingForTriage && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white border border-slate-300 rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-600" />
                  <span>Triaje y Tratamiento Profesional • {selectedFindingForTriage.code}</span>
                </h2>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  El profesional SST determina si procede corrección inmediata en campo o apertura de ACPM formal.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTriageModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Finding summary chip */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-slate-800">{selectedFindingForTriage.title}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">
                  {selectedFindingForTriage.severity}
                </span>
              </div>
              <p className="text-[11px] text-slate-600">{selectedFindingForTriage.description}</p>
              <div className="mt-1 text-[10px] text-slate-500">
                Origen: <strong>{selectedFindingForTriage.originType}</strong> ({selectedFindingForTriage.originDetail}) • Reportado por: {selectedFindingForTriage.reportedBy}
              </div>
            </div>

            {/* Treatment Selector Tabs */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setTriageTreatment('CORRECCION_INMEDIATA')}
                className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all ${triageTreatment === 'CORRECCION_INMEDIATA'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
              >
                <div className="font-bold">⚡ Corrección Inmediata</div>
                <div className="text-[10px] font-normal text-slate-500 mt-0.5">Cierre en campo sin abrir ACPM</div>
              </button>

              <button
                type="button"
                onClick={() => setTriageTreatment('CREAR_ACPM')}
                className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all ${triageTreatment === 'CREAR_ACPM'
                  ? 'bg-teal-50 border-teal-500 text-teal-800 shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
              >
                <div className="font-bold">📋 Abrir Acción ACPM</div>
                <div className="text-[10px] font-normal text-slate-500 mt-0.5">Análisis de causa y plan formal</div>
              </button>

              <button
                type="button"
                onClick={() => setTriageTreatment('DESCARTAR')}
                className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all ${triageTreatment === 'DESCARTAR'
                  ? 'bg-slate-200 border-slate-400 text-slate-800 shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
              >
                <div className="font-bold">✕ Descartar</div>
                <div className="text-[10px] font-normal text-slate-500 mt-0.5">Observación justificada</div>
              </button>
            </div>

            {/* Dynamic form body */}
            <form onSubmit={handleExecuteTriage} className="overflow-y-auto flex-1 space-y-3.5 text-xs pr-1">
              {triageTreatment === 'CORRECCION_INMEDIATA' && (
                <div className="space-y-3 p-3 rounded-xl bg-emerald-50/50 border border-emerald-200">
                  <div className="text-[11px] text-emerald-900 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Solución inmediata en campo (No satura la Matriz ACPM con trámites redundantes)</span>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Descripción de la Corrección Inmediata Ejecutada *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={immActionDesc}
                      onChange={(e) => setImmActionDesc(e.target.value)}
                      placeholder="Ej: Se despejó de inmediato el extintor, se reubicaron las estibas y se notificó al supervisor del área..."
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Responsable de la Corrección</label>
                      <input
                        type="text"
                        value={immResponsible}
                        onChange={(e) => setImmResponsible(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Notas de Evidencia / Inspección</label>
                      <input
                        type="text"
                        value={immEvidenceNotes}
                        onChange={(e) => setImmEvidenceNotes(e.target.value)}
                        placeholder="Ej: Verificado visualmente y con registro fotográfico."
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                      />
                    </div>
                  </div>
                </div>
              )}

              {triageTreatment === 'CREAR_ACPM' && (
                <div className="space-y-3 p-3 rounded-xl bg-teal-50/40 border border-teal-200">
                  <div className="text-[11px] text-teal-900 font-semibold flex items-center gap-1.5">
                    <FileCheck className="w-4 h-4 text-teal-600" />
                    <span>Datos pre-cargados automáticamente desde el hallazgo para la Matriz ACPM</span>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Clasificación de Acción</label>
                      <select
                        value={triageAcpmType}
                        onChange={(e) => setTriageAcpmType(e.target.value as any)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                      >
                        <option value="CORRECTIVA">Acción Correctiva (No Conformidad)</option>
                        <option value="PREVENTIVA">Acción Preventiva (Riesgo Potencial)</option>
                        <option value="MEJORA">Acción de Mejora Continua</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Prioridad</label>
                      <select
                        value={triageAcpmPriority}
                        onChange={(e) => setTriageAcpmPriority(e.target.value as any)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                      >
                        <option value="ALTA">Alta (Crítica)</option>
                        <option value="MEDIA">Media</option>
                        <option value="BAJA">Baja</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Método Causa Raíz</label>
                      <select
                        value={triageAcpmMethod}
                        onChange={(e) => setTriageAcpmMethod(e.target.value as any)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                      >
                        <option value="5_WHY">5 Porqués</option>
                        <option value="ISHIKAWA">Ishikawa (Espina de Pescado 6M)</option>
                        <option value="ARBOL_CAUSAS">Árbol de Causas</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Título de la Acción ACPM *</label>
                    <input
                      type="text"
                      required
                      value={triageAcpmTitle}
                      onChange={(e) => setTriageAcpmTitle(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 focus:outline-none focus:border-teal-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Medida Inmediata (Contención)</label>
                      <input
                        type="text"
                        value={triageAcpmImmediate}
                        onChange={(e) => setTriageAcpmImmediate(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Plan Correctivo de Fondo</label>
                      <input
                        type="text"
                        value={triageAcpmCorrective}
                        onChange={(e) => setTriageAcpmCorrective(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Líder Responsable *</label>
                      <input
                        type="text"
                        required
                        value={triageAcpmResponsible}
                        onChange={(e) => setTriageAcpmResponsible(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Fecha Compromiso</label>
                      <input
                        type="date"
                        value={triageAcpmDueDate}
                        onChange={(e) => setTriageAcpmDueDate(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Presupuesto Asignado ($ COP)</label>
                      <input
                        type="number"
                        value={triageAcpmBudget}
                        onChange={(e) => setTriageAcpmBudget(Number(e.target.value))}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                      />
                    </div>
                  </div>
                </div>
              )}

              {triageTreatment === 'DESCARTAR' && (
                <div className="space-y-3 p-3 rounded-xl bg-slate-100 border border-slate-300">
                  <div className="text-[11px] text-slate-800 font-semibold">
                    Justificación técnica para desestimar el hallazgo
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Concepto Técnico Profesional *</label>
                    <textarea
                      rows={3}
                      required
                      value={triageDismissReason}
                      onChange={(e) => setTriageDismissReason(e.target.value)}
                      placeholder="Explique las razones técnicas o normativas por las cuales el reporte no amerita apertura de ACPM ni corrección..."
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowTriageModal(false)}
                  className="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-600/20 flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Aplicar Tratamiento Profesional</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Análisis de Causa Raíz (5 Porqués / Profesional & Asistido por IA) */}
      {/* Modal: Historial de Versiones de la Matriz ACPM */}
      {showVersionHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
                  <FileCheck className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Historial de Versiones & Control Documental</h3>
                  <p className="text-xs text-slate-500">Matriz ACPM | Decreto 1072/15 Art. 2.2.4.6.33 y Res. 0312/19</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowVersionHistoryModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700 max-h-[380px] overflow-y-auto pr-1">
              <div className="p-3.5 rounded-xl bg-teal-50/60 border border-teal-200">
                <div className="flex items-center justify-between font-bold text-teal-950 mb-1">
                  <span>Versión 4.0 (Vigente 2026)</span>
                  <span className="px-2 py-0.5 rounded bg-teal-600 text-white text-[10px]">Aprobada COPASST</span>
                </div>
                <p className="text-[11px] text-teal-900">
                  Rediseño visual integral tipo hoja de cálculo con panel lateral interactivo PHVA (5 etapas). Integración bidireccional inmutable con reportes QR de trabajadores, inspecciones locativas y matriz legal sin duplicar registros.
                </p>
                <div className="text-[10px] text-teal-800/80 mt-1 flex items-center justify-between">
                  <span>Responsable: {defaultSstLeader || 'Responsable SG-SST'}</span>
                  <span>Fecha: 2026-03-29</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between font-bold text-slate-900 mb-1">
                  <span>Versión 3.1</span>
                  <span className="text-[10px] text-slate-500">2025-10-15</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Implementación de metodologías obligatorias 5 Porqués e Ishikawa 6M con validación explícita por responsable de área antes del cierre.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between font-bold text-slate-900 mb-1">
                  <span>Versión 3.0</span>
                  <span className="text-[10px] text-slate-500">2025-04-10</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Inmutabilidad de fechas de vencimiento y requerimiento de justificación técnica formal para reprogramaciones.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between font-bold text-slate-900 mb-1">
                  <span>Versión 2.0</span>
                  <span className="text-[10px] text-slate-500">2024-01-20</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Estructuración inicial de la Matriz ACPM bajo ISO 45001 y Decreto 1072 de 2015.
                </p>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setShowVersionHistoryModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {showCauseModal && selectedAcpm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full p-5 shadow-2xl animate-in fade-in zoom-in duration-200 max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-teal-600" />
                  <span>Análisis de Causa Raíz & 5 Porqués • {selectedAcpm.code}</span>
                </h3>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Requisito de conformidad bajo Decreto 1072 de 2015 Art. 2.2.4.6.33 y ciclo PHVA
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCauseModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 pr-1 py-3 space-y-4 text-xs">
              {/* Context Summary Card + Acción que se está analizando / cerrando */}
              {(() => {
                const linkedAtel = findLinkedAtelRecord(selectedAcpm);
                const linkedFinding = findings.find(f => f.id === selectedAcpm.findingId || f.code === selectedAcpm.findingCode);
                return (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div>
                      <div className="text-[11px] text-slate-500">Hallazgo / Evento Origen Analizado:</div>
                      <div className="font-bold text-slate-900 text-xs">{selectedAcpm.title}</div>
                      <div className="text-[10px] text-slate-600 mt-0.5">
                        Requisito Normativo: <strong>{selectedAcpm.associatedRequirement}</strong>
                      </div>
                      {linkedAtel && (
                        <div className="mt-1.5 p-2 rounded-lg bg-teal-50/70 border border-teal-200 text-[11px] text-teal-950 space-y-0.5">
                          <div>
                            <strong>Relato Investigado ({linkedAtel.code}):</strong>{' '}
                            {linkedAtel.investigation?.expandedNarrative || linkedAtel.furatDetails?.eventNarrative || selectedAcpm.title}
                          </div>
                          <div className="text-[10px] text-teal-800">
                            <strong>Área / Lugar:</strong> {linkedAtel.area} ({linkedAtel.siteName || 'Sede Principal'}) • <strong>Trabajador:</strong> {linkedAtel.workerName}
                          </div>
                        </div>
                      )}
                      {!linkedAtel && linkedFinding && (
                        <div className="mt-1.5 p-2 rounded-lg bg-teal-50/70 border border-teal-200 text-[11px] text-teal-950">
                          <strong>Descripción del Hallazgo ({linkedFinding.code}):</strong> {linkedFinding.description}
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-200 space-y-1">
                      <label className="text-[11px] font-bold text-slate-800 flex items-center justify-between">
                        <span>Acción Correctiva / Preventiva en Ejecución o Cierre (Base para Sugerencia IA):</span>
                        <span className="text-[10px] font-semibold text-purple-700">
                          La IA sugiere causas desde esta acción y el hallazgo
                        </span>
                      </label>
                      <textarea
                        rows={2}
                        value={causeActionText}
                        onChange={(e) => setCauseActionText(e.target.value)}
                        placeholder="Describa la acción correctiva/preventiva que se está implementando o cerrando para que el Asistente IA deduzca la cadena causal..."
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-purple-500 font-medium"
                      />
                    </div>
                  </div>
                );
              })()}

              {/* AI Assistant Banner / Actions */}
              <div className="p-3.5 rounded-xl bg-purple-50/80 border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-bold text-purple-950 flex items-center gap-1.5 text-xs">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    <span>Asistente de IA HSEQ (Contextual según la Acción y el Evento)</span>
                  </div>
                  <p className="text-[11px] text-purple-800">
                    Deduce los 5 niveles causales directamente del análisis de la acción que se está cerrando y del hallazgo/investigación de origen.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleTriggerAiCause}
                    disabled={isGeneratingAiCause}
                    className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer transition-all disabled:opacity-50"
                  >
                    {isGeneratingAiCause ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Analizando Causalidad...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Generar con Asistente IA</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCauseIsAiAssisted(false);
                      showNotification('Modo de redacción libre por profesional activado', 'info');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-purple-300 text-purple-900 font-semibold text-xs hover:bg-purple-50 transition-colors"
                  >
                    Redactar Libre
                  </button>
                </div>
              </div>

              {/* Author & Methodology Header */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Metodología Causal *</label>
                  <select
                    value={causeMethod}
                    onChange={(e) => setCauseMethod(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs text-slate-800"
                  >
                    <option value="5_WHY">Técnica de los 5 Porqués (Cadena de Causalidad)</option>
                    <option value="ISHIKAWA">Diagrama de Espina de Pescado (Ishikawa 6M)</option>
                    <option value="ARBOL_CAUSAS">Árbol de Fallos / Causas</option>
                    <option value="OTRO">Otro método estandarizado</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Profesional Responsable del Análisis *</label>
                  <MasterWorkerDropdown
                    value={causeProfessionalName}
                    onChange={(val) => setCauseProfessionalName(val)}
                    placeholder="Seleccione profesional responsable de la base de trabajadores..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs text-slate-800"
                  />
                </div>
              </div>

              {/* Metodología Causal Seleccionada: Ishikawa 6M vs 5 Porqués */}
              {causeMethod === 'ISHIKAWA' ? (
                <div className="space-y-3">
                  <label className="font-bold text-slate-800 block text-xs flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-teal-600" />
                      Diagrama de Espina de Pescado (Ishikawa 6M - Editable por el Profesional)
                    </span>
                    {causeIsAiAssisted && (
                      <span className="text-[10px] text-purple-700 font-bold bg-purple-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Asistido por IA (Validación requerida)
                      </span>
                    )}
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <label className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-teal-600" />
                        <span>1. Mano de Obra (Personal / Competencias / Supervisión)</span>
                      </label>
                      <textarea
                        rows={2}
                        value={ishikawaManpower}
                        onChange={(e) => { setIshikawaManpower(e.target.value); setCauseIsAiAssisted(false); }}
                        placeholder="Causas atribuibles a formación, supervisión de cuadrilla, fatiga..."
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
                      />
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <label className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                        <Wrench className="w-3.5 h-3.5 text-sky-600" />
                        <span>2. Maquinaria & Equipos (Herramientas / Vehículos / Sensores)</span>
                      </label>
                      <textarea
                        rows={2}
                        value={ishikawaMachinery}
                        onChange={(e) => { setIshikawaMachinery(e.target.value); setCauseIsAiAssisted(false); }}
                        placeholder="Fallas mecánicas, obsolescencia, falta de inspección preoperacional..."
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
                      />
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <label className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-indigo-600" />
                        <span>3. Métodos & Procedimientos (Estándares / Permisos / ATS)</span>
                      </label>
                      <textarea
                        rows={2}
                        value={ishikawaMethods}
                        onChange={(e) => { setIshikawaMethods(e.target.value); setCauseIsAiAssisted(false); }}
                        placeholder="Procedimientos ausentes, confusos o no divulgados en inducción..."
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
                      />
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <label className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                        <span>4. Materiales & EPP (Insumos / Sustancias / Fichas)</span>
                      </label>
                      <textarea
                        rows={2}
                        value={ishikawaMaterials}
                        onChange={(e) => { setIshikawaMaterials(e.target.value); setCauseIsAiAssisted(false); }}
                        placeholder="Calidad de insumos, falta de stock de EPP certificado..."
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
                      />
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <label className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-emerald-600" />
                        <span>5. Medio Ambiente (Condiciones Locativas / Iluminación / Clima)</span>
                      </label>
                      <textarea
                        rows={2}
                        value={ishikawaEnvironment}
                        onChange={(e) => { setIshikawaEnvironment(e.target.value); setCauseIsAiAssisted(false); }}
                        placeholder="Higiene locativa, ruido, calor, iluminación deficiente..."
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
                      />
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <label className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                        <CheckSquare className="w-3.5 h-3.5 text-purple-600" />
                        <span>6. Medición & Control (Inspecciones / Indicadores / Calibración)</span>
                      </label>
                      <textarea
                        rows={2}
                        value={ishikawaMeasurement}
                        onChange={(e) => { setIshikawaMeasurement(e.target.value); setCauseIsAiAssisted(false); }}
                        placeholder="Frecuencia insuficiente de inspecciones, indicadores reactivos..."
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>

                  {/* Root Cause Conclusion */}
                  <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 space-y-1">
                    <label className="font-bold text-teal-950 text-xs block flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-teal-700" />
                      <span>Conclusión de Causa Raíz Formal (Ishikawa 6M) *</span>
                    </label>
                    <textarea
                      rows={2}
                      value={causeConclusion}
                      onChange={(e) => {
                        setCauseConclusion(e.target.value);
                        setCauseIsAiAssisted(false);
                      }}
                      placeholder="Sintetice la causa básica del sistema de gestión que debe ser erradicada para garantizar no recurrencia..."
                      className="w-full bg-white border border-teal-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-teal-600 font-medium"
                    />
                  </div>
                </div>
              ) : (
                /* 5 Whys Fields */
                <div className="space-y-2.5">
                  <label className="font-bold text-slate-800 block text-xs flex items-center justify-between">
                    <span>Cadena Causal de los 5 Porqués (Editable por el Profesional)</span>
                    {causeIsAiAssisted && (
                      <span className="text-[10px] text-purple-700 font-bold bg-purple-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Asistido por IA (Puede editar cualquier campo)
                      </span>
                    )}
                  </label>

                  {[
                    { num: 1, title: '¿Por qué 1? (Síntoma / Desviación Inmediata)', val: causeWhy1, set: setCauseWhy1, placeholder: '¿Por qué ocurrió la condición o acto subestándar en el área?' },
                    { num: 2, title: '¿Por qué 2? (Falla Operativa / Condición de Trabajo)', val: causeWhy2, set: setCauseWhy2, placeholder: '¿Por qué se ejecutó la maniobra o existía esa condición física?' },
                    { num: 3, title: '¿Por qué 3? (Falla de Detección / Supervisión)', val: causeWhy3, set: setCauseWhy3, placeholder: '¿Por qué la inspección rutinaria o la supervisión no detectó la anomalía?' },
                    { num: 4, title: '¿Por qué 4? (Vacío Procedimental / Estándar)', val: causeWhy4, set: setCauseWhy4, placeholder: '¿Por qué el procedimiento de trabajo seguro no cubría o no exigía este control?' },
                    { num: 5, title: '¿Por qué 5? (Causa Raíz Sistémica del Sistema de Gestión)', val: causeWhy5, set: setCauseWhy5, placeholder: '¿Por qué falló el sistema de gestión en asignación de recursos o mejora continua?' }
                  ].map((item) => (
                    <div key={item.num} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-teal-700 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                          {item.num}
                        </span>
                        <span className="text-[11px] font-bold text-slate-700">{item.title}</span>
                      </div>
                      <textarea
                        rows={2}
                        value={item.val}
                        onChange={(e) => {
                          item.set(e.target.value);
                          setCauseIsAiAssisted(false);
                        }}
                        placeholder={item.placeholder}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  ))}

                  {/* Root Cause Conclusion */}
                  <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 space-y-1">
                    <label className="font-bold text-teal-950 text-xs block flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-teal-700" />
                      <span>Conclusión de Causa Raíz Formal (Para Acta de Comité y Cierre) *</span>
                    </label>
                    <textarea
                      rows={2}
                      value={causeConclusion}
                      onChange={(e) => {
                        setCauseConclusion(e.target.value);
                        setCauseIsAiAssisted(false);
                      }}
                      placeholder="Sintetice la causa básica del sistema de gestión que debe ser erradicada para garantizar no recurrencia..."
                      className="w-full bg-white border border-teal-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-teal-600 font-medium"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <span className="text-[10px] text-slate-500">
                Al guardar, el análisis quedará asentado en el expediente inmutable de auditoría.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCauseModal(false)}
                  className="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveCauseAnalysis}
                  className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Guardar Análisis Causal</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Verification Efficacy & Formal Closure Modal (Con Análisis de Causa y 5 Porqués Integrados) */}
      {showVerifyModal && selectedAcpm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white border border-slate-300 rounded-2xl max-w-3xl w-full p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200 max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Verificación de Eficacia & Cierre Formal de Acción • {selectedAcpm.code}</span>
                </h2>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Conformidad legal según Decreto 1072 de 2015 Art. 2.2.4.6.33 y ciclo PHVA
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowVerifyModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 pr-1 space-y-4 text-xs">
              {/* Mandatory Regulatory Warning */}
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <strong className="block text-[11px]">Principio de Cierre Formal y No Recurrencia:</strong>
                  <p className="text-[11px] text-amber-900 leading-relaxed">
                    Una acción ACPM no se cierra únicamente con el cumplimiento de tareas. El profesional debe verificar en campo que las causas identificadas en los 5 porqués han sido efectivamente erradicadas mediante las evidencias aportadas.
                  </p>
                </div>
              </div>

              {/* SECCIÓN 1: ANÁLISIS DE CAUSA RAÍZ Y 5 PORQUÉS DEL CIERRE */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-800 flex items-center justify-between">
                    <span>Acción Correctiva / Medida que se está Cerrando:</span>
                    <span className="text-[10px] text-purple-700 font-semibold">Base del análisis IA de cierre</span>
                  </label>
                  <textarea
                    rows={2}
                    value={causeActionText}
                    onChange={(e) => setCauseActionText(e.target.value)}
                    placeholder="Describa o ajuste la acción ejecutada que se está cerrando..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-purple-500 font-medium"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-teal-900 uppercase tracking-wider text-xs flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-teal-600" />
                      1. Análisis de Causa Raíz y 5 Porqués para el Cierre
                    </span>
                    {verifyIsAiAssisted ? (
                      <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200 text-[10px] font-bold flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-purple-600" /> Asistido por IA
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 border border-teal-200 text-[10px] font-bold flex items-center gap-1">
                        <UserCheck className="w-3 h-3 text-teal-600" /> Redactado por Profesional
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTriggerAiVerify}
                      disabled={isGeneratingAiVerify}
                      className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px] flex items-center gap-1.5 shadow-xs cursor-pointer transition-all disabled:opacity-50"
                      title="Generar o actualizar los 5 Porqués con Inteligencia Artificial antes de cerrar"
                    >
                      {isGeneratingAiVerify ? (
                        <>
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          <span>Generando...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3 h-3" />
                          <span>Asistir con IA (5 Porqués)</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setVerifyIsAiAssisted(false);
                        showNotification('Modo de redacción libre por profesional activado', 'info');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 font-semibold text-[11px] hover:bg-slate-100"
                    >
                      Redactar Manual
                    </button>
                  </div>
                </div>

                {/* 5 Whys fields inside Closure modal */}
                <div className="space-y-2">
                  {[
                    { num: 1, label: '¿Por qué 1? (Síntoma / Desviación Inmediata)', val: verifyWhy1, set: setVerifyWhy1 },
                    { num: 2, label: '¿Por qué 2? (Falla Operativa / Condición en Puesto)', val: verifyWhy2, set: setVerifyWhy2 },
                    { num: 3, label: '¿Por qué 3? (Falla de Supervisión / Chequeo no Detectado)', val: verifyWhy3, set: setVerifyWhy3 },
                    { num: 4, label: '¿Por qué 4? (Vacío Procedimental / Estándar no Divulgado)', val: verifyWhy4, set: setVerifyWhy4 },
                    { num: 5, label: '¿Por qué 5? (Causa Raíz Sistémica del SG-SST / Recursos)', val: verifyWhy5, set: setVerifyWhy5 }
                  ].map((w) => (
                    <div key={w.num} className="flex items-start gap-2 bg-white p-2 rounded-lg border border-slate-200">
                      <span className="w-5 h-5 rounded-full bg-teal-700 text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-1">
                        {w.num}
                      </span>
                      <div className="flex-1 min-w-0">
                        <label className="text-[10px] font-bold text-slate-500 block">{w.label}</label>
                        <input
                          type="text"
                          value={w.val}
                          onChange={(e) => {
                            w.set(e.target.value);
                            setVerifyIsAiAssisted(false);
                          }}
                          placeholder={`Describa el porqué ${w.num}...`}
                          className="w-full text-xs text-slate-800 font-medium focus:outline-none focus:border-teal-500 bg-transparent py-0.5"
                        />
                      </div>
                    </div>
                  ))}

                  {/* Conclusion field */}
                  <div className="p-2.5 rounded-lg bg-teal-50 border border-teal-200">
                    <label className="text-[10px] font-bold text-teal-900 block mb-1">
                      Causa Raíz Conclusiva Formal para el Acta de Cierre:
                    </label>
                    <textarea
                      rows={2}
                      value={verifyRootCauseConclusion}
                      onChange={(e) => {
                        setVerifyRootCauseConclusion(e.target.value);
                        setVerifyIsAiAssisted(false);
                      }}
                      placeholder="Conclusión pericial de la causa raíz formal erradicada..."
                      className="w-full bg-white border border-teal-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-teal-600 font-medium"
                    />
                  </div>
                </div>
              </div>

              {/* SECCIÓN 2: CALIFICACIÓN Y VERIFICACIÓN EN CAMPO */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <span className="font-bold text-slate-900 uppercase tracking-wider text-xs block border-b border-slate-200 pb-2">
                  2. Calificación del Cierre y Verificación en Terreno
                </span>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 block">Calificación de la Verificación *</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setVerifyResult('EFICAZ')}
                      className={`p-3 rounded-lg border text-xs font-bold text-center transition-all cursor-pointer ${verifyResult === 'EFICAZ'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs ring-2 ring-emerald-500/20'
                        : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                      ✓ EFICAZ (Cierre Formal de Ciclo)
                    </button>

                    <button
                      type="button"
                      onClick={() => setVerifyResult('NO_EFICAZ')}
                      className={`p-3 rounded-lg border text-xs font-bold text-center transition-all cursor-pointer ${verifyResult === 'NO_EFICAZ'
                        ? 'bg-rose-50 border-rose-500 text-rose-800 shadow-xs ring-2 ring-rose-500/20'
                        : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                      ✗ NO EFICAZ (Reabrir para Nuevo Análisis)
                    </button>
                  </div>
                </div>

                {/* Criterio de Eficacia Predefinido (Exigencia Regulatoria) */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block flex items-center justify-between">
                    <span>Criterio de Eficacia Cuantificable o Verificable *</span>
                    <span className="text-[10px] text-teal-700 font-bold bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                      Requisito Dec. 1072 Art. 2.2.4.6.33
                    </span>
                  </label>
                  <input
                    type="text"
                    value={verifyEfficacyCriterion}
                    onChange={(e) => setVerifyEfficacyCriterion(e.target.value)}
                    placeholder="Ej: Cero desviaciones en 60 días calendario y 100% de inspecciones de comprobación conformes"
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-teal-500 font-medium"
                  />
                  <p className="text-[10px] text-slate-500">
                    Establezca la métrica objetiva con la cual se valida que la causa raíz no volvió a manifestarse.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Fecha de Verificación en Campo *
                    </label>
                    <input
                      type="date"
                      value={verifyDate}
                      onChange={(e) => setVerifyDate(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Método de Verificación Utilizado *
                    </label>
                    <select
                      value={verifyMethod}
                      onChange={(e) => setVerifyMethod(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800"
                    >
                      <option value="Inspección de comprobación en campo">Inspección de comprobación en campo</option>
                      <option value="Auditoría interna de seguimiento">Auditoría interna de seguimiento</option>
                      <option value="Medición estadística de indicadores">Medición de indicadores post-implementación</option>
                      <option value="Revisión documental y técnica">Revisión técnica de registros operativos</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Profesional que Certifica la Verificación *
                    </label>
                    <MasterWorkerDropdown
                      value={verifyVerifierName}
                      onChange={setVerifyVerifierName}
                      required
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Notas y Justificación Técnica de la Verificación en Campo *
                  </label>
                  <textarea
                    rows={2}
                    value={verifyNotes}
                    onChange={(e) => setVerifyNotes(e.target.value)}
                    placeholder="Describa la inspección realizada para constatar que la medida fue eficaz y no se han vuelto a presentar desviaciones..."
                    className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
                  />
                </div>

                {/* Checklist de Conformidad Legal para Cierre */}
                <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
                  <span className="text-[11px] font-bold text-slate-800 block">
                    Requisitos Mandatorios para Cierre Eficaz (Dec. 1072/15):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className={`p-1.5 rounded-lg border flex items-center gap-1.5 ${selectedAcpm.evidences.length > 0 ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold' : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}>
                      {selectedAcpm.evidences.length > 0 ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                      <span>Evidencia probatoria ({selectedAcpm.evidences.length} soporte(s))</span>
                    </div>

                    <div className={`p-1.5 rounded-lg border flex items-center gap-1.5 ${verifyEfficacyCriterion.trim() ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold' : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}>
                      {verifyEfficacyCriterion.trim() ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                      <span>Criterio de eficacia definido</span>
                    </div>

                    <div className={`p-1.5 rounded-lg border flex items-center gap-1.5 ${verifyVerifierName.trim() ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold' : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}>
                      {verifyVerifierName.trim() ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                      <span>Responsable & Licencia SST</span>
                    </div>

                    <div className={`p-1.5 rounded-lg border flex items-center gap-1.5 ${verifyNotes.trim() ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold' : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}>
                      {verifyNotes.trim() ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                      <span>Justificación técnica en campo</span>
                    </div>
                  </div>

                  {verifyResult === 'EFICAZ' && (selectedAcpm.evidences.length === 0 || !verifyEfficacyCriterion.trim() || !verifyVerifierName.trim() || !verifyNotes.trim()) && (
                    <div className="p-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-[10px] flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>Bloqueo Activo: Complete todos los requisitos en verde antes de registrar el cierre eficaz.</span>
                      </span>
                      {selectedAcpm.evidences.length === 0 && (
                        <button
                          type="button"
                          onClick={() => { setShowVerifyModal(false); setShowEvidenceModal(true); }}
                          className="font-bold underline text-teal-800 cursor-pointer ml-2"
                        >
                          + Vincular Evidencia
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <span className="text-[10px] text-slate-500">
                La verificación queda registrada con fecha, hora y firma del profesional evaluador.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowVerifyModal(false)}
                  className="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveVerifyClosure}
                  disabled={verifyResult === 'EFICAZ' && (selectedAcpm.evidences.length === 0 || !verifyEfficacyCriterion.trim() || !verifyVerifierName.trim() || !verifyNotes.trim())}
                  className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5 transition-all"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Registrar Verificación y Cierre Formal</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New ACPM Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateAction} className="bg-slate-50 border border-slate-300 rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-bold text-slate-900">Nueva Acción ACPM</h2>
              <button type="button" onClick={() => setShowNewModal(false)} className="text-slate-600 hover:text-slate-900">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {findings.filter(f => f.status === 'ABIERTO').length > 0 && (
                <div className="p-2.5 rounded-lg bg-teal-50/80 border border-teal-200">
                  <label className="font-bold text-teal-950 block mb-1 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-teal-700" />
                    <span>Importar datos de un Hallazgo Abierto Existente</span>
                  </label>
                  <select
                    onChange={(e) => {
                      const found = findings.find(f => f.id === e.target.value);
                      if (found) {
                        setNewTitle(found.title);
                        setNewModule(found.originModule);
                        setNewRequirement(found.legalCriterion || 'Requisito HSEQ');
                        setNewImmediate(found.description.slice(0, 150));
                        setNewPriority(found.severity === 'CRITICA' ? 'ALTA' : 'MEDIA');
                        setNewResponsible(found.reportedBy || 'Líder SST');
                      }
                    }}
                    className="w-full bg-white border border-teal-300 rounded-md p-1.5 text-xs text-slate-800"
                  >
                    <option value="">-- Diligenciar desde cero (o seleccione un hallazgo para auto-rellenar) --</option>
                    {findings.filter(f => f.status === 'ABIERTO').map(f => (
                      <option key={f.id} value={f.id}>{f.code} • {f.title} ({f.originType})</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Título de la Acción *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ej: Implementación de barreras y demarcación en zona de cargue..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Módulo Origen</label>
                  <select
                    value={newModule}
                    onChange={(e) => setNewModule(e.target.value as ModuleType)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="SST">SG-SST (Dec 1072)</option>
                    <option value="ENVIRONMENTAL">Gestión Ambiental</option>
                    <option value="PESV">Seguridad Vial (PESV)</option>
                    <option value="ISO_9001">ISO 9001 / Tri-Norma</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Prioridad</label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as 'ALTA' | 'MEDIA' | 'BAJA')}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="ALTA">Alta (Crítica)</option>
                    <option value="MEDIA">Media</option>
                    <option value="BAJA">Baja</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Requisito Legal o Normativo</label>
                <input
                  type="text"
                  value={newRequirement}
                  onChange={(e) => setNewRequirement(e.target.value)}
                  placeholder="Ej: Dec 1072 Art. 2.2.4.6.24 / Res 40595 Paso 8..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Acción Inmediata (Corrección provisional)</label>
                <input
                  type="text"
                  value={newImmediate}
                  onChange={(e) => setNewImmediate(e.target.value)}
                  placeholder="Ej: Despejar inmediatamente el pasillo y aislar la zona..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Acción Correctiva (Plan definitivo)</label>
                <textarea
                  rows={2}
                  value={newCorrective}
                  onChange={(e) => setNewCorrective(e.target.value)}
                  placeholder="Ej: Modificación del layout de almacenamiento y capacitación obligatoria a operadores..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Responsable de Ejecución *</label>
                  <MasterWorkerDropdown
                    value={newResponsible}
                    onChange={setNewResponsible}
                    required
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fecha Compromiso</label>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              <LinkToAnnualPlanWidget
                defaultCategory="MEJORA_CONTINUA_ACPM"
                activityTitle={newTitle}
                defaultStartDate={newDueDate}
                defaultResponsible={newResponsible}
                value={acpmPatLinkConfig}
                onChange={setAcpmPatLinkConfig}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold"
              >
                Crear Acción ACPM
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Cargar / Vincular Evidencia a la Acción ACPM */}
      {showEvidenceModal && selectedAcpm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-teal-600" />
                  <span>Soporte Probatorio de Cumplimiento • {selectedAcpm.code}</span>
                </h3>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Cargue un archivo digital o vincule un soporte existente del repositorio HSEQ para justificar el cierre.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEvidenceModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sub-tabs inside modal */}
            <div className="flex rounded-lg bg-slate-100 p-1 border border-slate-200 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setEvidenceTab('UPLOAD')}
                className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-all ${evidenceTab === 'UPLOAD' ? 'bg-white text-teal-800 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <Upload className="w-3.5 h-3.5 text-teal-600" />
                <span>Cargar Nuevo Archivo / Soporte</span>
              </button>
              <button
                type="button"
                onClick={() => setEvidenceTab('EXISTING')}
                className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-all ${evidenceTab === 'EXISTING' ? 'bg-white text-teal-800 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <LinkIcon className="w-3.5 h-3.5 text-teal-600" />
                <span>Vincular del Repositorio ({evidences.length})</span>
              </button>
            </div>

            <div className="overflow-y-auto flex-1 pr-1">
              {evidenceTab === 'UPLOAD' ? (
                <form onSubmit={handleUploadEvidence} className="space-y-3.5 text-xs">
                  {/* File drop zone / picker */}
                  <div className="border-2 border-dashed border-teal-300 hover:border-teal-500 rounded-xl p-4 bg-teal-50/40 text-center transition-colors">
                    <input
                      type="file"
                      id="acpm-evidence-file"
                      className="hidden"
                      accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx"
                      onChange={handleFileChange}
                    />
                    <label
                      htmlFor="acpm-evidence-file"
                      className="cursor-pointer flex flex-col items-center justify-center gap-1.5"
                    >
                      <div className="p-2.5 rounded-full bg-teal-100 text-teal-700">
                        <UploadCloud className="w-6 h-6" />
                      </div>
                      <span className="font-bold text-teal-900">
                        {evidenceFileName ? evidenceFileName : 'Haga clic para seleccionar o arrastre el archivo aquí'}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Formatos soportados: PDF, Imágenes fotográficas (PNG, JPG), Documentos Word o Excel (máx. 15MB)
                      </span>
                      {evidenceFileSize && (
                        <span className="text-[10px] font-mono font-bold text-teal-700 bg-teal-100/70 px-2 py-0.5 rounded-full mt-1">
                          Tamaño: {evidenceFileSize}
                        </span>
                      )}
                    </label>
                  </div>

                  {/* Category Selector */}
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Categoría Probatoria de la Evidencia *
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setNewEvidenceCategory('HALLAZGO')}
                        className={`p-2 rounded-lg border text-left transition-all ${newEvidenceCategory === 'HALLAZGO'
                          ? 'bg-amber-50 border-amber-500 text-amber-900 font-bold ring-2 ring-amber-500/20'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                      >
                        <span className="text-[11px] block">Del Hallazgo</span>
                        <span className="text-[9px] text-slate-500 block">Condición inicial</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewEvidenceCategory('EJECUCION')}
                        className={`p-2 rounded-lg border text-left transition-all ${newEvidenceCategory === 'EJECUCION'
                          ? 'bg-sky-50 border-sky-500 text-sky-900 font-bold ring-2 ring-sky-500/20'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                      >
                        <span className="text-[11px] block">De Ejecución</span>
                        <span className="text-[9px] text-slate-500 block">Soporte del plan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewEvidenceCategory('EFICACIA')}
                        className={`p-2 rounded-lg border text-left transition-all ${newEvidenceCategory === 'EFICACIA'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold ring-2 ring-emerald-500/20'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                      >
                        <span className="text-[11px] block">De Eficacia</span>
                        <span className="text-[9px] text-slate-500 block">Seguimiento / Cierre</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Nombre o Título Descriptivo de la Evidencia *
                    </label>
                    <input
                      type="text"
                      required
                      value={evidenceTitle}
                      onChange={(e) => setEvidenceTitle(e.target.value)}
                      placeholder="Ej: Registro fotográfico demarcación y despeje de pasillo bodega..."
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 focus:outline-none focus:border-teal-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Tipo de Documento</label>
                      <select
                        value={evidenceType}
                        onChange={(e) => setEvidenceType(e.target.value as any)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                      >
                        <option value="PDF">Documento Técnico / Acta (PDF)</option>
                        <option value="IMAGE">Registro Fotográfico / Imagen</option>
                        <option value="CERTIFICATE">Certificado / Aptitud Laboral</option>
                        <option value="DOCUMENT">Hoja de Cálculo / Otro</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Responsable del Cargue</label>
                      <MasterWorkerDropdown
                        value={evidenceUploadedBy}
                        onChange={setEvidenceUploadedBy}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Etiquetas / Tags (separadas por coma)</label>
                    <input
                      type="text"
                      value={evidenceTags}
                      onChange={(e) => setEvidenceTags(e.target.value)}
                      placeholder="Ej: Inspección, Bodega, Extintores, Cierre ACPM"
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setShowEvidenceModal(false)}
                      className="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Cargar y Vincular Evidencia</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3 text-xs">
                  {/* Category Selector for Linking Existing Evidence */}
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Asignar Categoría a las Evidencias Vinculadas:
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setNewEvidenceCategory('HALLAZGO')}
                        className={`px-3 py-1 rounded-lg border text-xs font-bold transition-all ${newEvidenceCategory === 'HALLAZGO'
                          ? 'bg-amber-100 border-amber-400 text-amber-900 ring-2 ring-amber-400/20'
                          : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                          }`}
                      >
                        Del Hallazgo
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewEvidenceCategory('EJECUCION')}
                        className={`px-3 py-1 rounded-lg border text-xs font-bold transition-all ${newEvidenceCategory === 'EJECUCION'
                          ? 'bg-sky-100 border-sky-400 text-sky-900 ring-2 ring-sky-400/20'
                          : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                          }`}
                      >
                        De Ejecución
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewEvidenceCategory('EFICACIA')}
                        className={`px-3 py-1 rounded-lg border text-xs font-bold transition-all ${newEvidenceCategory === 'EFICACIA'
                          ? 'bg-emerald-100 border-emerald-400 text-emerald-900 ring-2 ring-emerald-400/20'
                          : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                          }`}
                      >
                        De Eficacia
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      value={existingEvidenceSearch}
                      onChange={(e) => setExistingEvidenceSearch(e.target.value)}
                      placeholder="Buscar por nombre, archivo o etiqueta..."
                      className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 placeholder-slate-400 text-xs focus:outline-none focus:border-teal-500"
                    />
                  </div>

                  {(() => {
                    const unlinked = evidences.filter(
                      evi => !selectedAcpm.evidences.some(ae => ae.id === evi.id) &&
                        (existingEvidenceSearch === '' ||
                          (evi.title || '').toLowerCase().includes(existingEvidenceSearch.toLowerCase()) ||
                          (evi.fileName || '').toLowerCase().includes(existingEvidenceSearch.toLowerCase()) ||
                          evi.tags?.some(t => t.toLowerCase().includes(existingEvidenceSearch.toLowerCase())))
                    );

                    if (unlinked.length === 0) {
                      return (
                        <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                          No hay evidencias disponibles para vincular con este criterio de búsqueda.
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {unlinked.map(evi => (
                          <div
                            key={evi.id}
                            className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="p-2 rounded-lg bg-teal-50 text-teal-700 border border-teal-200 shrink-0">
                                <FileText className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-bold text-slate-900 truncate">{evi.title}</h4>
                                <p className="text-[10px] text-slate-500 truncate">
                                  {evi.fileName} • {evi.fileSize} • Subido por: {evi.uploadedBy}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                attachEvidenceToAcpm(selectedAcpm.id, evi.id, newEvidenceCategory);
                                setShowEvidenceModal(false);
                              }}
                              className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] shrink-0 transition-colors cursor-pointer"
                            >
                              + Vincular como {newEvidenceCategory === 'HALLAZGO' ? 'Hallazgo' : newEvidenceCategory === 'EJECUCION' ? 'Ejecución' : 'Eficacia'}
                            </button>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal 1: Reapertura Formal de Acción ACPM */}
      {showReopenModal && selectedAcpm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white border border-rose-300 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-rose-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-rose-950 flex items-center gap-2">
                  <RefreshCcw className="w-4 h-4 text-rose-600" />
                  <span>Reapertura Formal de Acción ACPM • {selectedAcpm.code}</span>
                </h3>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Ciclo de mejora continua (PHVA): Reinicio de etapa de análisis causal por no eficacia comprobada.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowReopenModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-1.5 text-xs text-rose-950">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Impacto de la Reapertura en el SG-SST:</span>
              </div>
              <p className="text-[11px] text-rose-900 leading-relaxed">
                La acción pasará a estado <strong>REABIERTA</strong> (Ciclo {(selectedAcpm.reopenCount || 0) + 2}) y retornará automáticamente a la etapa de <strong>Análisis de Causa</strong>. Se invalidará la aprobación causal previa para forzar una investigación exhaustiva bajo Dec. 1072/2015 Art. 2.2.4.6.33.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Motivo Técnico de Reapertura / Justificación de No Eficacia *
                </label>
                <textarea
                  rows={3}
                  required
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  placeholder="Explique detalladamente por qué la medida anterior no erradicó la desviación, o si se presentaron reincidencias en campo..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Profesional que Autoriza la Reapertura *
                  </label>
                  <MasterWorkerDropdown
                    value={reopenName}
                    onChange={setReopenName}
                    required
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Nueva Fecha Límite de Compromiso *
                  </label>
                  <input
                    type="date"
                    required
                    value={reopenDueDate}
                    onChange={(e) => setReopenDueDate(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowReopenModal(false)}
                className="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!reopenReason.trim()) {
                    showNotification('Debe ingresar el motivo técnico de la reapertura', 'warning');
                    return;
                  }
                  reopenAcpmAction(selectedAcpm.id, reopenReason.trim(), reopenName.trim() || 'Líder SST');
                  if (reopenDueDate) {
                    updateAcpmDates(selectedAcpm.id, { dueDate: reopenDueDate }, `Fecha reprogramada por reapertura (Ciclo ${(selectedAcpm.reopenCount || 0) + 2})`);
                  }
                  setShowReopenModal(false);
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <RefreshCcw className="w-3.5 h-3.5" />
                <span>Confirmar Reapertura de Acción</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Validación y Aprobación Formal de Causas */}
      {showValidateCauseModal && selectedAcpm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Validación y Aprobación Formal de Causas • {selectedAcpm.code}</span>
                </h3>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Conformidad legal según Decreto 1072 de 2015 Art. 2.2.4.6.33
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowValidateCauseModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 space-y-1.5 text-xs text-teal-950">
              <span className="font-bold block text-[11px]">Resumen de Causa Analizada ({selectedAcpm.causeAnalysisMethod}):</span>
              <p className="text-[11px] text-teal-900 italic">
                "{selectedAcpm.whysAnalysis?.rootCauseConclusion || selectedAcpm.ishikawaAnalysis?.rootCauseConclusion || selectedAcpm.rootCauses[0] || 'Causa básica identificada en el SG-SST'}"
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Profesional Responsable de Validación *
                  </label>
                  <MasterWorkerDropdown
                    value={validatorName}
                    onChange={setValidatorName}
                    required
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Licencia SST / Cargo Técnico *
                  </label>
                  <input
                    type="text"
                    required
                    value={validatorRole}
                    onChange={(e) => setValidatorRole(e.target.value)}
                    placeholder="Ej: Especialista SST / Lic. 45892-2022"
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    id="cause-confirm-check"
                    defaultChecked
                    className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  <label htmlFor="cause-confirm-check" className="text-[11px] text-slate-700 leading-tight">
                    Certifico como profesional competente que he verificado la coherencia de las causas identificadas frente al hallazgo, descartando síntomas superficiales y aprobando la causa raíz como sustento oficial para la formulación del Plan de Acción.
                  </label>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowValidateCauseModal(false)}
                className="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!validatorName.trim()) {
                    showNotification('Debe ingresar el nombre del profesional validador', 'warning');
                    return;
                  }
                  validateAcpmCauses(selectedAcpm.id, validatorName.trim(), validatorRole.trim());
                  setShowValidateCauseModal(false);
                }}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Validar y Aprobar Causa Raíz</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Consulta de Origen & Trazabilidad Intermódulos */}
      {showOriginModal && selectedAcpm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <LinkIcon className="w-4 h-4 text-teal-600" />
                  <span>Expediente de Origen & Trazabilidad Intermódulos • {selectedAcpm.code}</span>
                </h3>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Consulta de registro original sin duplicación de datos ni alteración de matrices de riesgo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowOriginModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Integrity Guarantee Banner */}
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <strong className="block text-[11px]">Garantía de Integridad y Trazabilidad Unidireccional:</strong>
                <p className="text-[11px] text-sky-900 leading-relaxed">
                  Esta consulta vincula directamente con el registro original en su respectivo módulo. No duplica registros ni modifica la valoración de riesgo de la matriz IPEVR ni las calificaciones originales.
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 block">Tipo de Origen</span>
                  <span className="font-bold text-slate-900 uppercase">
                    {selectedAcpm.originType?.replace('_', ' ') || 'HALLAZGO GENERAL'}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 block">Módulo del Sistema</span>
                  <span className="font-bold text-teal-900">
                    {selectedAcpm.originModule}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] text-slate-500 block">Identificador & Código del Registro Origen:</span>
                <div className="font-mono font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-teal-600" />
                  <span>{selectedAcpm.originEntityCode || selectedAcpm.findingCode || 'N/A'}</span>
                  {selectedAcpm.originEntityTitle && (
                    <span className="font-sans font-normal text-slate-600">• {selectedAcpm.originEntityTitle}</span>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] text-slate-500 block">Descripción del Hallazgo / Desviación Inicial:</span>
                <p className="text-xs text-slate-800 leading-relaxed">
                  {selectedAcpm.immediateAction || selectedAcpm.title}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] text-slate-500 block">Requisito Legal o Estándar Aplicable:</span>
                <span className="font-bold text-slate-800 text-xs">
                  {selectedAcpm.associatedRequirement || 'Decreto 1072 de 2015'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <span className="text-[10px] text-slate-500">
                Presione el botón para saltar al módulo de origen en un solo clic.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowOriginModal(false)}
                  className="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowOriginModal(false);
                    const orig = selectedAcpm.originType;
                    if (orig === 'INSPECCION') {
                      setActiveTab('sst');
                      setSstTargetSubTab?.('inspections');
                      showNotification(`Navegando a Inspecciones de Seguridad para consultar ${selectedAcpm.originEntityCode || selectedAcpm.findingCode}`, 'info');
                    } else if (orig === 'REPORTE_TRABAJADOR') {
                      setActiveTab('sst');
                      setSstTargetSubTab?.('communication');
                      showNotification(`Navegando a Reportes de Trabajadores para consultar ${selectedAcpm.originEntityCode || selectedAcpm.findingCode}`, 'info');
                    } else if (orig === 'IPEVR') {
                      setActiveTab('sst');
                      setSstTargetSubTab?.('ipevr');
                      showNotification(`Navegando a Matriz IPEVR para consultar ${selectedAcpm.originEntityCode || selectedAcpm.findingCode}`, 'info');
                    } else if (orig === 'ACCIDENTE_INCIDENTE') {
                      setActiveTab('sst');
                      setSstTargetSubTab?.('accident_rate');
                      showNotification(`Navegando a Investigación de Incidentes para consultar ${selectedAcpm.originEntityCode || selectedAcpm.findingCode}`, 'info');
                    } else {
                      setActiveTab('sst');
                      showNotification(`Consultando registro original en el SG-SST`, 'info');
                    }
                  }}
                  className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Ir al Registro Original en su Módulo</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 4: Control Cronológico y Reprogramación de Fechas */}
      {showDatesModal && selectedAcpm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-teal-600" />
                  <span>Gestión & Reprogramación de Fechas • {selectedAcpm.code}</span>
                </h3>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Control de coherencia temporal y registro inmutable en expediente de auditoría.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDatesModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Coherence Indicator */}
            {(() => {
              const coherence = checkDateCoherence(editOpenDate, editExecutionDate, editDueDate);
              return (
                <div className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${coherence.valid
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
                  }`}>
                  {coherence.valid ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                  <span className="text-[11px] font-medium">{coherence.message}</span>
                </div>
              );
            })()}

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fecha de Apertura *</label>
                  <input
                    type="date"
                    required
                    value={editOpenDate}
                    onChange={(e) => setEditOpenDate(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fecha de Ejecución</label>
                  <input
                    type="date"
                    value={editExecutionDate}
                    onChange={(e) => setEditExecutionDate(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fecha Límite *</label>
                  <input
                    type="date"
                    required
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Motivo Técnico de Reprogramación / Justificación de Ajuste *
                </label>
                <textarea
                  rows={2}
                  required
                  value={editDateReason}
                  onChange={(e) => setEditDateReason(e.target.value)}
                  placeholder="Justifique el motivo por el cual se reprograma o ajusta el cronograma de la acción para soportar ante auditoría..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-500 font-medium"
                />
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  Obligatorio: Las reprogramaciones no se realizan de forma silenciosa; quedará una entrada inmutable en el historial.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowDatesModal(false)}
                className="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editDateReason.trim()) {
                    showNotification('Debe ingresar el motivo técnico de la reprogramación para la auditoría', 'warning');
                    return;
                  }
                  updateAcpmDates(
                    selectedAcpm.id,
                    {
                      openDate: editOpenDate,
                      executionDate: editExecutionDate,
                      dueDate: editDueDate
                    },
                    editDateReason.trim()
                  );
                  setShowDatesModal(false);
                }}
                className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Guardar Fechas con Registro Inmutable</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
