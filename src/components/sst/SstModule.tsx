'use client';

import React, { useState, useMemo, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import {
  HardHat,
  ShieldCheck,
  AlertTriangle,
  ClipboardList,
  Users,
  HeartPulse,
  Plus,
  CheckCircle2,
  FileText,
  Search,
  BookOpen,
  DollarSign,
  UserCheck,
  Car,
  SlidersHorizontal,
  ChevronRight,
  Printer,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  TrendingUp,
  FileCheck2,
  FileCheck,
  Award,
  HeartHandshake,
  GraduationCap,
  Target,
  ClipboardCheck,
  FolderArchive,
  Scale,
  MessageSquareShare,
  ShoppingBag,
  GitCompare,
  ShieldAlert,
  Activity,
  Flame,
  Calendar,
  Clock,
  Bell,
  Layers,
  Eye,
  ExternalLink,
  Building2,
  Siren
} from 'lucide-react';
import { SstStandardDefinition, SstStandardCycle, SstStandardStatus } from '@/types/sst';
import { AppErrorBoundary } from '@/components/common/AppErrorBoundary';
import { SST_PROCESSES_CATALOG, SstProcessDefinition, calculateProcessMetrics } from '@/types/sst-processes';
import { SstProcessWorkspaceModal } from './processes/SstProcessWorkspaceModal';
import { SstHazardItem } from '@/types';
import { isStandardApplicable, calculateScore, getStandardDisplayInfo } from '@/lib/sst-standards-data';
import { determineSstCategory } from '@/lib/applicability-engine';
import { SstResponsibleModal } from './SstResponsibleModal';
import { SstBudgetModal } from './SstBudgetModal';
import { SstStandardDetailModal } from './SstStandardDetailModal';
import { PilaSocialSecurityModal } from './PilaSocialSecurityModal';
const CopasstVigiaModule = dynamic(() => import('./copasst/CopasstVigiaModule').then(m => m.CopasstVigiaModule));
const CclModule = dynamic(() => import('./ccl/CclModule').then(m => m.CclModule));
const TrainingModule = dynamic(() => import('./training/TrainingModule').then(m => m.TrainingModule));
const SstPolicyObjectivesModule = dynamic(() => import('./policy/SstPolicyObjectivesModule').then(m => m.SstPolicyObjectivesModule));
const SstInitialEvaluationModule = dynamic(() => import('./evaluation/SstInitialEvaluationModule').then(m => m.SstInitialEvaluationModule));
const DocumentManagementModule = dynamic(() => import('./documents/DocumentManagementModule').then(m => m.DocumentManagementModule));
const AccountabilityModule = dynamic(() => import('./accountability/AccountabilityModule').then(m => m.AccountabilityModule));
const LegalMatrixModule = dynamic(() => import('./legal/LegalMatrixModule').then(m => m.LegalMatrixModule));
const CommunicationModule = dynamic(() => import('./communication/CommunicationModule').then(m => m.CommunicationModule));
const ProcurementContractorsModule = dynamic(() => import('./procurement/ProcurementContractorsModule').then(m => m.ProcurementContractorsModule));
const ChangeManagementModule = dynamic(() => import('./change-management/ChangeManagementModule').then(m => m.ChangeManagementModule));
const OccupationalHealthModule = dynamic(() => import('./health/OccupationalHealthModule').then(m => m.OccupationalHealthModule));
const HygieneSanitation318Module = dynamic(() => import('./health/HygieneSanitation318Module').then(m => m.HygieneSanitation318Module));
const AtelInvestigationModule = dynamic(() => import('./atel/AtelInvestigationModule').then(m => m.AtelInvestigationModule));
const EpidemiologyIndicatorsModule = dynamic(() => import('./epidemiology/EpidemiologyIndicatorsModule').then(m => m.EpidemiologyIndicatorsModule));
const HazardsIdentificationModule = dynamic(() => import('./hazards/HazardsIdentificationModule').then(m => m.HazardsIdentificationModule));
const PreventionControlsModule = dynamic(() => import('./controls/PreventionControlsModule').then(m => m.PreventionControlsModule));
const EmergencyManagementModule = dynamic(() => import('./emergency/EmergencyManagementModule').then(m => m.EmergencyManagementModule));
const VerificationAuditModule = dynamic(() => import('./verification/VerificationAuditModule').then(m => m.VerificationAuditModule));
const ContinuousImprovementModule = dynamic(() => import('./improvement/ContinuousImprovementModule').then(m => m.ContinuousImprovementModule));
const AnnualWorkPlanModule = dynamic(() => import('./annual-plan/AnnualWorkPlanModule').then(m => m.AnnualWorkPlanModule));
const AnnualPeriodsWorkspace = dynamic(() => import('./periods/AnnualPeriodsWorkspace').then(m => m.AnnualPeriodsWorkspace));

export const SstModule: React.FC = () => {
  const {
    organization,
    characterization,
    sstStandards,
    updateStandardStatus,
    sstResponsible,
    sstBudgetItems,
    sstBudgetState,
    currentSimulatedRole,
    setCurrentSimulatedRole,
    sstHazards,
    addSstHazard,
    addFinding,
    assets,
    workers,
    pilaRecords,
    tasks,
    acpmActions,
    evidences,
    annualWorkPlanDocument,
    isCleanClientEnvironment,
    showNotification,
    setActiveTab,
    sstTargetSubTab,
    setSstTargetSubTab
  } = useApp();
  const { user } = useAuth();

  // Navigation subtabs
  const [activeSubTab, setActiveSubTab] = useState<
    'OVERVIEW' | 'PROCESSES' | 'STANDARDS' | 'RESPONSIBLE' | 'BUDGET' | 'PILA' | 'MATRIX' | 'INSPECTIONS' | 'COMMITTEES' | 'CCL' | 'TRAINING' | 'POLICY' | 'EVALUATION' | 'DOCUMENTATION' | 'ACCOUNTABILITY' | 'LEGAL_MATRIX' | 'COMMUNICATION' | 'PROCUREMENT' | 'CHANGE_MANAGEMENT' | 'HEALTH' | 'HYGIENE_SANITATION' | 'ATEL' | 'EPIDEMIOLOGY' | 'EMERGENCY' | 'VERIFICATION' | 'IMPROVEMENT' | 'ANNUAL_PLAN' | 'ANNUAL_PERIODS'
  >('OVERVIEW');
  const [hygieneInitialSection, setHygieneInitialSection] = useState<'WATER' | 'SANITARY' | 'WASTE'>('WATER');
  const [overviewMode, setOverviewMode] = useState<'PROCESSES' | 'STANDARDS_CATALOG'>('PROCESSES');

  // React to programmatic navigation to SST subtabs (e.g. from "¿Qué tengo pendiente?" or campana de alertas)
  useEffect(() => {
    if (sstTargetSubTab) {
      const normalized =
        sstTargetSubTab === 'plan-trabajo'
          ? 'ANNUAL_PLAN'
          : sstTargetSubTab === 'politica'
            ? 'POLICY'
            : sstTargetSubTab;

      if (normalized === 'STANDARDS') {
        setActiveSubTab('OVERVIEW');
        setOverviewMode('STANDARDS_CATALOG');
      } else if (normalized === 'PILA') {
        setActiveSubTab('PILA');
        setIsPilaModalOpen(true);
      } else if (normalized === 'DOCUMENTATION') {
        setActiveTab('documentos');
        setActiveSubTab('OVERVIEW');
      } else if (normalized === 'INSPECTIONS') {
        setActiveTab('inspecciones');
        setActiveSubTab('OVERVIEW');
      } else if (normalized === 'CONTROLS_MAINT_425') {
        setControlsInitialTab('maintenance');
        setActiveSubTab('INSPECTIONS');
      } else if (normalized === 'CONTROLS_PTS_423') {
        setControlsInitialTab('high_risk');
        setActiveSubTab('INSPECTIONS');
      } else if (normalized === 'CONTROLS_EPP_426') {
        setControlsInitialTab('epp');
        setActiveSubTab('INSPECTIONS');
      } else {
        setActiveSubTab(normalized as any);
      }
      setSstTargetSubTab(null);
    }
  }, [sstTargetSubTab, setSstTargetSubTab, setActiveTab]);

  // Redirigir la subpestaña DOCUMENTATION directamente al módulo principal 'documentos' para evitar duplicidad de vistas
  useEffect(() => {
    if (activeSubTab === 'DOCUMENTATION') {
      setActiveSubTab('OVERVIEW');
      setActiveTab('documentos');
    }
  }, [activeSubTab, setActiveTab]);

  // Process Workspace Modal State
  const [selectedProcessForWorkspace, setSelectedProcessForWorkspace] = useState<SstProcessDefinition | null>(null);
  const [processSearchQuery, setProcessSearchQuery] = useState('');
  const [copasstInitialTab, setCopasstInitialTab] = useState<
    'DASHBOARD' | 'CONFORMATION' | 'MEETINGS' | 'FINDINGS' | 'TRAININGS' | 'DOCUMENTS' | 'ELECTION' | 'VIGIA'
  >('DASHBOARD');
  const [cclInitialTab, setCclInitialTab] = useState<
    'DASHBOARD' | 'CASES' | 'ELECTIONS' | 'CONFORMATION' | 'MEETINGS' | 'REGULATION' | 'REPORTS'
  >('DASHBOARD');
  const [policyInitialTab, setPolicyInitialTab] = useState<'POLICY' | 'OBJECTIVES'>('POLICY');
  const [evaluationInitialTab, setEvaluationInitialTab] = useState<'CHECKLIST' | 'DASHBOARD' | 'ACTIONS' | 'VALIDATION' | 'REPORT'>('CHECKLIST');
  const [documentInitialTab, setDocumentInitialTab] = useState<'REPOSITORY' | 'PROCEDURE' | 'CODING' | 'RETENTION'>('REPOSITORY');
  const [controlsInitialTab, setControlsInitialTab] = useState<
    'hierarchy' | 'behavior' | 'high_risk' | 'inspections' | 'maintenance' | 'epp' | 'procedure'
  >('high_risk');

  useEffect(() => {
    const applyDocDeepLink = (payload?: any) => {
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

        if (data.sstSub) {
          setActiveSubTab(data.sstSub as any);
        }
        if (data.code === 'FT-SGSST-GEN-001' || data.subView === 'LETTER') {
          setActiveSubTab('RESPONSIBLE');
          setIsResponsibleModalOpen(true);
        } else if (data.code === 'PL-SGSST-PLA-002' || data.subView === 'BUDGET_MODAL') {
          setActiveSubTab('BUDGET');
          setIsBudgetModalOpen(true);
        } else if (data.code === 'PL-SGSST-IND-003' || data.subView === 'OBJECTIVES') {
          setPolicyInitialTab('OBJECTIVES');
          setActiveSubTab('POLICY');
        } else if ((data.code && data.code.startsWith('PO-')) || (data.subView && data.subView.startsWith('POLICY_'))) {
          setPolicyInitialTab('POLICY');
          setActiveSubTab('POLICY');
        } else if (data.code === 'FT-SGSST-COP-004') {
          setCopasstInitialTab('CONFORMATION');
          setActiveSubTab('COMMITTEES');
        } else if (data.code === 'FT-SGSST-CCL-005') {
          setCclInitialTab('CONFORMATION');
          setActiveSubTab('CCL');
        } else if (data.code === 'FT-SGSST-GEN-002') {
          setEvaluationInitialTab('CHECKLIST');
          setActiveSubTab('EVALUATION');
        }
      } catch {
        // ignore
      }
    };

    const savedSubTab = sessionStorage.getItem('agae_sst_target_subtab');
    const savedEvalTab = sessionStorage.getItem('agae_sst_eval_tab');
    if (savedSubTab) {
      setActiveSubTab(savedSubTab as any);
      sessionStorage.removeItem('agae_sst_target_subtab');
    }
    if (savedEvalTab) {
      setEvaluationInitialTab(savedEvalTab as any);
      sessionStorage.removeItem('agae_sst_eval_tab');
    }

    applyDocDeepLink();

    const handleTargetSubTab = (e: Event) => {
      const custom = e as CustomEvent<{ subtab?: any; subSubTab?: any }>;
      if (custom.detail?.subtab) {
        setActiveSubTab(custom.detail.subtab);
      }
      if (custom.detail?.subSubTab) {
        setEvaluationInitialTab(custom.detail.subSubTab);
      }
    };
    const handleDocDeepLink = (e: Event) => {
      const custom = e as CustomEvent<any>;
      applyDocDeepLink(custom.detail);
    };
    window.addEventListener('agae-target-sst-subtab', handleTargetSubTab);
    window.addEventListener('agae-doc-deeplink', handleDocDeepLink);
    return () => {
      window.removeEventListener('agae-target-sst-subtab', handleTargetSubTab);
      window.removeEventListener('agae-doc-deeplink', handleDocDeepLink);
    };
  }, [sstTargetSubTab]);

  // Filter state for the 60 Standards
  const [showOnlyApplicable, setShowOnlyApplicable] = useState(true);
  const [cycleFilter, setCycleFilter] = useState<'ALL' | SstStandardCycle>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | SstStandardStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isResponsibleModalOpen, setIsResponsibleModalOpen] = useState(false);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [selectedStandardForModal, setSelectedStandardForModal] = useState<SstStandardDefinition | null>(null);
  const [isPilaModalOpen, setIsPilaModalOpen] = useState(false);
  const [pilaModalType, setPilaModalType] = useState<'GENERAL' | 'ALTO_RIESGO'>('GENERAL');

  // Inspection form state
  const [inspectAssetId, setInspectAssetId] = useState(assets[0]?.id || '');
  const [inspectCondition, setInspectCondition] = useState('');
  const [inspectSeverity, setInspectSeverity] = useState<'CRITICA' | 'MAYOR' | 'MENOR'>('MAYOR');
  const [inspectLegal, setInspectLegal] = useState('Resolución 2400/79 & Dec 1072/15 Art. 2.2.4.6.24');

  // Hazard Modal form state
  const [showHazardModal, setShowHazardModal] = useState(false);
  const [hProcess, setHProcess] = useState('Operaciones Logísticas y Transporte');
  const [hActivity, setHActivity] = useState('');
  const [hClass, setHClass] = useState<SstHazardItem['hazardClass']>('CONDICIONES_SEGURIDAD');
  const [hDesc, setHDesc] = useState('');
  const [hEffects, setHEffects] = useState('');
  const [hDef, setHDef] = useState(6);
  const [hExp, setHExp] = useState(3);
  const [hSev, setHSev] = useState(25);
  const [hEng, setHEng] = useState('');
  const [hAdm, setHAdm] = useState('');
  const [hEpp, setHEpp] = useState('');

  // Dynamic Score Calculation
  const scoreResult = useMemo(() => {
    return calculateScore(sstStandards, organization.sstStandardCount);
  }, [sstStandards, organization.sstStandardCount]);

  // Clasificación normativa Res. 0312 de 2019 leída de la caracterización
  const sstNormative = useMemo(() => {
    return characterization ? determineSstCategory(characterization) : null;
  }, [characterization]);

  // Filtered standards list
  const filteredStandards = useMemo(() => {
    return sstStandards.filter(std => {
      // Applicability filter
      if (showOnlyApplicable && !isStandardApplicable(std, organization.sstStandardCount)) {
        return false;
      }
      // Cycle filter
      if (cycleFilter !== 'ALL' && std.cycle !== cycleFilter) {
        return false;
      }
      // Status filter
      if (statusFilter !== 'ALL' && std.status !== statusFilter) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesCode = (std.code || '').toLowerCase().includes(q);
        const matchesTitle = (std.title || '').toLowerCase().includes(q);
        const matchesArticle = (std.decreto1072Article || '').toLowerCase().includes(q);
        const matchesGroup = (std.numeralGroup || '').toLowerCase().includes(q);
        if (!matchesCode && !matchesTitle && !matchesArticle && !matchesGroup) {
          return false;
        }
      }
      return true;
    });
  }, [sstStandards, showOnlyApplicable, cycleFilter, statusFilter, searchQuery, organization.sstStandardCount]);

  // Cycle breakdown stats
  const cycleStats = useMemo(() => {
    const cycles: SstStandardCycle[] = ['PLANEAR', 'HACER', 'VERIFICAR', 'ACTUAR'];
    return cycles.map(c => {
      const standardsInCycle = sstStandards.filter(
        s => s.cycle === c && (!showOnlyApplicable || isStandardApplicable(s, organization.sstStandardCount))
      );
      const total = standardsInCycle.length;
      const complies = standardsInCycle.filter(s => s.status === 'CUMPLE' || s.status === 'NO_APLICA_JUSTIFICADO').length;
      const inProgress = standardsInCycle.filter(s => s.status === 'EN_PROCESO').length;
      const percentage = total > 0 ? ((complies + inProgress * 0.5) / total) * 100 : 0;
      return {
        cycle: c,
        total,
        complies,
        percentage: Number(percentage.toFixed(0))
      };
    });
  }, [sstStandards, showOnlyApplicable, organization.sstStandardCount]);

  // Cantidad de estándares conformes (dentro de los aplicables a la categoría de la empresa)
  const compliantStandardsCount = useMemo(() => {
    return sstStandards.filter(
      s => isStandardApplicable(s, organization.sstStandardCount) && (s.status === 'CUMPLE' || s.status === 'NO_APLICA_JUSTIFICADO')
    ).length;
  }, [sstStandards, organization.sstStandardCount]);

  // Handlers
  const handleCreateInspectionFinding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectCondition) return;

    const targetAsset = assets.find(a => a.id === inspectAssetId);

    addFinding(
      {
        title: `Desviación en Inspección: ${targetAsset?.name || 'Área Operativa'}`,
        originModule: 'SST',
        originType: 'INSPECTION',
        originDetail: `Inspección de Seguridad Estándar 4.2.4 (Dec 1072) - Sede ${organization.sites[0]?.name}`,
        sharedAssetId: targetAsset?.id,
        sharedAssetName: targetAsset?.name,
        siteName: targetAsset?.siteName || organization.sites[0]?.name || 'Sede Principal',
        processName: targetAsset?.processName || 'Operaciones',
        description: inspectCondition,
        legalCriterion: inspectLegal,
        severity: inspectSeverity,
        status: 'EN_ACPM',
        reportedBy: 'Inspector SST en Campo'
      },
      true
    );

    setInspectCondition('');
    showNotification('¡Inspección registrada! Hallazgo transferido automáticamente a la Matriz ACPM');
  };

  const handleAddHazard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hActivity || !hDesc) return;

    const np = hDef * hExp;
    const nr = np * hSev;
    let interp: 'I' | 'II' | 'III' | 'IV' = 'IV';
    let accept: 'NO_ACEPTABLE' | 'ACEPTABLE_CON_CONTROL' | 'ACEPTABLE' = 'ACEPTABLE';

    if (nr >= 600) {
      interp = 'I';
      accept = 'NO_ACEPTABLE';
    } else if (nr >= 150) {
      interp = 'II';
      accept = 'ACEPTABLE_CON_CONTROL';
    } else if (nr >= 40) {
      interp = 'III';
      accept = 'ACEPTABLE_CON_CONTROL';
    } else {
      interp = 'IV';
      accept = 'ACEPTABLE';
    }

    addSstHazard({
      process: hProcess,
      activity: hActivity,
      isRoutine: true,
      hazardClass: hClass,
      hazardDescription: hDesc,
      possibleEffects: hEffects || 'Lesiones osteomusculares o traumatismos',
      deficiencyLevel: hDef,
      exposureLevel: hExp,
      severityLevel: hSev,
      riskLevelInterpretation: interp,
      acceptability: accept,
      controls: {
        engineering: hEng,
        administrative: hAdm,
        epp: hEpp
      }
    });

    setShowHazardModal(false);
    setHActivity('');
    setHDesc('');
    setHEffects('');
  };

  // Helper for budget totals
  const isPesvActive = organization.activeModules.includes('PESV');
  const activeBudgetItems = sstBudgetItems.filter(i => isPesvActive || i.system !== 'PESV');
  const totalPlannedBudget = activeBudgetItems.reduce((acc, curr) => acc + curr.plannedAmount, 0);
  const totalExecutedBudget = activeBudgetItems.reduce((acc, curr) => acc + curr.executedAmount, 0);

  const orgAllowedSstTools = Array.isArray(organization.allowedSstTools)
    ? organization.allowedSstTools
    : null;
  const userAllowedSstTools =
    user?.modulosPermitidos?.mode === 'CUSTOM' && Array.isArray(user.modulosPermitidos.sstTools)
      ? user.modulosPermitidos.sstTools
      : null;

  const isSstToolAuthorized = (toolId: string) => {
    if (orgAllowedSstTools && !orgAllowedSstTools.includes(toolId)) return false;
    if (userAllowedSstTools && !userAllowedSstTools.includes(toolId)) return false;
    return true;
  };

  // Filtered processes based on authorization and search input
  const filteredProcesses = useMemo(() => {
    const authorizedCatalog = SST_PROCESSES_CATALOG.filter(proc =>
      proc.tools.some(t => isSstToolAuthorized(t.id))
    );
    if (!processSearchQuery.trim()) return authorizedCatalog;
    const q = processSearchQuery.toLowerCase();
    return authorizedCatalog.filter(proc => {
      const matchTitle = (proc.title || '').toLowerCase().includes(q);
      const matchSub = (proc.subtitle || '').toLowerCase().includes(q);
      const matchRange = (proc.standardsRangeDisplay || '').toLowerCase().includes(q);
      const matchTools = proc.tools.some(
        t => isSstToolAuthorized(t.id) && ((t.name || '').toLowerCase().includes(q) || (t.shortDesc || '').toLowerCase().includes(q))
      );
      const matchStds = proc.standardCodes.some(c => c.toLowerCase().includes(q));
      return matchTitle || matchSub || matchRange || matchTools || matchStds;
    });
  }, [processSearchQuery, orgAllowedSstTools, userAllowedSstTools]);

  const pendingActivitiesCount = useMemo(() => {
    if (isCleanClientEnvironment) {
      const planPending = (annualWorkPlanDocument?.activities || []).filter(
        a => a.isActive !== false
      ).length;
      const tasksPending = tasks.filter(t => t.status !== 'COMPLETADA').length;
      return planPending + tasksPending;
    }
    return 12;
  }, [isCleanClientEnvironment, annualWorkPlanDocument, tasks]);

  const overdueActionsCount = useMemo(() => {
    if (isCleanClientEnvironment) {
      const openAcpm = acpmActions.filter(a => a.status !== 'CERRADA').length;
      const overdueTasks = tasks.filter(t => t.status === 'VENCIDA').length;
      return openAcpm + overdueTasks;
    }
    return 4;
  }, [isCleanClientEnvironment, acpmActions, tasks]);

  const pendingEvidencesCount = useMemo(() => {
    if (isCleanClientEnvironment) {
      return evidences.filter(e => e.status !== 'VALIDADO').length;
    }
    return 8;
  }, [isCleanClientEnvironment, evidences]);

  // Alertas prioritarias consolidadas ("Requiere atención")
  const priorityAlerts = useMemo(() => {
    if (isCleanClientEnvironment) {
      const realAlerts: Array<{
        id: string;
        typeLabel: string;
        typeBadgeStyle: string;
        title: string;
        details: string;
        processLabel: string;
        dueDate: string;
        statusLabel: string;
        statusBadgeStyle: string;
        responsible: string;
        onAction: () => void;
      }> = [];

      tasks
        .filter(t => t.status !== 'COMPLETADA')
        .slice(0, 5)
        .forEach(t => {
          realAlerts.push({
            id: `task-${t.id}`,
            typeLabel: t.module === 'SST' ? 'SG-SST' : t.module,
            typeBadgeStyle: 'bg-blue-50 text-blue-700 border-blue-200',
            title: t.title,
            details: t.description || 'Actividad programada en el sistema de gestión.',
            processLabel: `Módulo ${t.module}`,
            dueDate: t.dueDate,
            statusLabel: t.status === 'VENCIDA' ? 'Vencido' : 'Pendiente',
            statusBadgeStyle: t.status === 'VENCIDA' ? 'bg-rose-100 text-rose-800 font-bold' : 'bg-amber-100 text-amber-800 font-bold',
            responsible: t.responsible || 'Responsable SG-SST',
            onAction: () => setActiveTab('tasks')
          });
        });

      acpmActions
        .filter(a => a.status !== 'CERRADA')
        .slice(0, Math.max(0, 5 - realAlerts.length))
        .forEach(a => {
          realAlerts.push({
            id: `acpm-${a.id}`,
            typeLabel: 'ACPM',
            typeBadgeStyle: 'bg-purple-50 text-purple-700 border-purple-200',
            title: a.title || a.correctiveAction || 'Acción correctiva / preventiva',
            details: a.rootCauses?.[0] || a.immediateAction || 'Plan de acción en seguimiento',
            processLabel: 'Proceso 8: Evaluación y mejora',
            dueDate: a.dueDate || 'Por definir',
            statusLabel: 'En gestión',
            statusBadgeStyle: 'bg-purple-100 text-purple-800 font-bold',
            responsible: a.responsibleName || 'Líder SG-SST',
            onAction: () => setActiveTab('acpm')
          });
        });

      return realAlerts;
    }

    return [
      {
        id: 'alt-1',
        typeLabel: 'Examen médico',
        typeBadgeStyle: 'bg-rose-50 text-rose-700 border-rose-200',
        title: 'Exámenes médicos ocupacionales periódicos',
        details: '14 trabajadores de áreas operativas requieren renovación de examen médico periódico (Res. 2346/07).',
        processLabel: 'Proceso 3: Medicina laboral',
        dueDate: '15 Oct 2026',
        statusLabel: 'Vencido',
        statusBadgeStyle: 'bg-rose-100 text-rose-800 font-bold',
        responsible: 'Dra. Laura Méndez (SST)',
        onAction: () => setActiveSubTab('HEALTH')
      },
      {
        id: 'alt-2',
        typeLabel: 'Inspección',
        typeBadgeStyle: 'bg-amber-50 text-amber-700 border-amber-200',
        title: 'Inspección locativa y de extintores en Bodega Principal',
        details: 'Verificación trimestral de orden, aseo, señalización y presión de extintores ABC (Estándar 4.2.4).',
        processLabel: 'Proceso 5: Condiciones de trabajo',
        dueDate: '20 Oct 2026',
        statusLabel: 'Próximo',
        statusBadgeStyle: 'bg-amber-100 text-amber-800 font-bold',
        responsible: 'Inspector SST en Campo',
        onAction: () => setActiveSubTab('INSPECTIONS')
      },
      {
        id: 'alt-3',
        typeLabel: 'Capacitación',
        typeBadgeStyle: 'bg-blue-50 text-blue-700 border-blue-200',
        title: 'Reunión ordinaria y seguimiento a compromisos COPASST',
        details: 'Sesión mensual obligatoria del comité paritario para revisión de accidentalidad y tareas de alto riesgo.',
        processLabel: 'Proceso 7: Formación y comités',
        dueDate: '22 Oct 2026',
        statusLabel: 'En curso',
        statusBadgeStyle: 'bg-blue-100 text-blue-800 font-bold',
        responsible: 'Secretario COPASST',
        onAction: () => setActiveSubTab('COMMITTEES')
      },
      {
        id: 'alt-4',
        typeLabel: 'Peligros & GTC 45',
        typeBadgeStyle: 'bg-orange-50 text-orange-700 border-orange-200',
        title: 'Actualización de matriz de peligros por nueva maquinaria',
        details: 'Valoración de riesgos mecánicos y ruido en la línea de empaque y sellado (Decreto 1072 Art. 2.2.4.6.15).',
        processLabel: 'Proceso 4: Peligros y controles',
        dueDate: '28 Oct 2026',
        statusLabel: 'En curso',
        statusBadgeStyle: 'bg-orange-100 text-orange-800 font-bold',
        responsible: 'Especialista SST',
        onAction: () => setActiveSubTab('MATRIX')
      },
      {
        id: 'alt-5',
        typeLabel: 'ACPM',
        typeBadgeStyle: 'bg-purple-50 text-purple-700 border-purple-200',
        title: 'Plan de acción para no conformidad de auditoría interna',
        details: 'Implementación de causa raíz (Ishikawa) para desviación en registro de entrega de EPP (Estándar 7.1.1).',
        processLabel: 'Proceso 8: Evaluación y mejora',
        dueDate: '30 Oct 2026',
        statusLabel: 'Prioritario',
        statusBadgeStyle: 'bg-purple-100 text-purple-800 font-bold',
        responsible: 'Líder SG-SST',
        onAction: () => setActiveTab('acpm')
      }
    ];
  }, [isCleanClientEnvironment, tasks, acpmActions, setActiveTab]);

  return (
    <div className="space-y-5 animate-in fade-in duration-300">

      {(activeSubTab === 'OVERVIEW' || activeSubTab === 'PROCESSES' || activeSubTab === 'STANDARDS') && (
        <>
          {/* 1. Header General del Módulo SG-SST */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center shrink-0 shadow-2xs">
                <HardHat className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-black text-slate-900 tracking-tight">
                    SG-SST
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                    {organization.sstStandardCount} estándares
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600 uppercase">
                    Colombia • Res. 0312 / Dec. 1072
                  </span>
                  {sstNormative && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {sstNormative.isRemission ? `${sstNormative.primaryArticle} → Cap. III (Art. 16)` : sstNormative.primaryArticle}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                  Gestión integral del Sistema de Seguridad y Salud en el Trabajo basada en la Resolución 0312 de 2019 y Decreto 1072 de 2015.
                </p>
              </div>
            </div>

            {/* Tarjeta derecha: Caracterización y Regresar al panel principal */}
            <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3 sm:px-4 sm:py-3 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-2xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Caracterización de la empresa
                </span>
                <div className="text-xs font-bold text-slate-800 mt-0.5">
                  Estándares: <span className="text-orange-600 font-extrabold">{organization.sstStandardCount}</span> • Riesgo: <span className="text-slate-900 font-extrabold">{sstNormative?.riskClass || organization.riskLevelArl}</span> • {sstNormative?.workersCount ?? organization.employeeCount} trabajadores
                </div>
                {(sstNormative?.ciiuCode || sstNormative?.economicActivity || organization.economicActivity) && (
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[340px]" title={`${sstNormative?.ciiuCode ? `CIIU ${sstNormative.ciiuCode} • ` : ''}${sstNormative?.economicActivity || organization.economicActivity}`}>
                    {sstNormative?.ciiuCode ? (
                      <span className="font-mono font-bold text-slate-700">CIIU {sstNormative.ciiuCode}: </span>
                    ) : null}
                    <span>{sstNormative?.economicActivity || organization.economicActivity}</span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('characterization')}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs border border-slate-200 shadow-2xs transition-all shrink-0 cursor-pointer"
                >
                  Ver perfil
                </button>
                <button
                  onClick={() => setActiveTab('inicio')}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-all shrink-0 cursor-pointer"
                  title="Regresar al panel principal"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Panel Principal</span>
                </button>
              </div>
            </div>
          </div>

          {/* 2. Top 4 Tarjetas de Indicadores Principales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
            {/* KPI 1: Cumplimiento */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Cumplimiento
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-slate-900 font-mono">
                    {scoreResult.percentage}%
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${scoreResult.level === 'ACEPTABLE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                    scoreResult.level === 'MODERADAMENTE_ACEPTABLE' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                      'bg-rose-50 text-rose-700 border-rose-200'
                    }`}>
                    {scoreResult.level === 'ACEPTABLE' ? 'Aceptable' : scoreResult.level === 'MODERADAMENTE_ACEPTABLE' ? 'Moderado' : 'Crítico'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  {compliantStandardsCount} de {scoreResult.applicableCount} estándares calificados
                </p>
              </div>

              {/* Circular Donut Gauge */}
              <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                <svg className="w-14 h-14 -rotate-90 transform" viewBox="0 0 36 36">
                  <path
                    className="text-slate-100"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className={scoreResult.level === 'ACEPTABLE' ? 'text-emerald-500' : scoreResult.level === 'MODERADAMENTE_ACEPTABLE' ? 'text-amber-500' : 'text-rose-500'}
                    strokeDasharray={`${Math.min(scoreResult.percentage, 100)}, 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <span className="absolute text-[11px] font-black text-slate-800 font-mono">
                  {scoreResult.percentage}%
                </span>
              </div>
            </div>

            {/* KPI 2: Pendientes */}
            <div
              onClick={() => setActiveSubTab('ANNUAL_PLAN')}
              className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex items-center justify-between gap-3 cursor-pointer hover:border-blue-300 hover:shadow-xs transition-all group"
            >
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Pendientes
                </span>
                <div className="text-2xl font-black text-slate-900 group-hover:text-blue-600 transition-colors">
                  {pendingActivitiesCount} {pendingActivitiesCount === 1 ? 'actividad' : 'actividades'}
                </div>
                <p className="text-[11px] text-slate-500">
                  En curso del plan anual de trabajo
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0">
                <Clock className="w-6 h-6" />
              </div>
            </div>

            {/* KPI 3: Acciones Vencidas */}
            <div
              onClick={() => setActiveTab('acpm')}
              className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex items-center justify-between gap-3 cursor-pointer hover:border-rose-300 hover:shadow-xs transition-all group"
            >
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Acciones vencidas
                </span>
                <div className="text-2xl font-black text-slate-900 group-hover:text-rose-600 transition-colors">
                  {overdueActionsCount} gestión inmediata
                </div>
                <p className="text-[11px] text-slate-500">
                  Acciones ACPM y tareas prioritarias
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
            </div>

            {/* KPI 4: Evidencias por Revisar */}
            <div
              onClick={() => setActiveTab('documentos')}
              className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex items-center justify-between gap-3 cursor-pointer hover:border-amber-300 hover:shadow-xs transition-all group"
            >
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Evidencias por revisar
                </span>
                <div className="text-2xl font-black text-slate-900 group-hover:text-amber-600 transition-colors">
                  {pendingEvidencesCount} {pendingEvidencesCount === 1 ? 'pendiente' : 'pendientes'}
                </div>
                <p className="text-[11px] text-slate-500">
                  Pendientes de validación y firma
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                <FileCheck2 className="w-6 h-6" />
              </div>
            </div>
          </div>
        </>
      )}

      {/* 3. Barra de Navegación Principal del Módulo SG-SST (Sin pestaña duplicada de 60 estándares) */}
      <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center gap-1.5 overflow-x-auto text-xs font-bold print:hidden">
        <button
          onClick={() => setActiveSubTab('OVERVIEW')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${activeSubTab === 'OVERVIEW' || activeSubTab === 'PROCESSES'
            ? 'bg-slate-900 text-white shadow-xs'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
        >
          <Layers className="w-4 h-4" />
          <span>Vista general</span>
        </button>

        <button
          onClick={() => setActiveSubTab('ANNUAL_PLAN')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${activeSubTab === 'ANNUAL_PLAN'
            ? 'bg-slate-900 text-white shadow-xs'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Plan anual</span>
        </button>

        <button
          onClick={() => setActiveSubTab('EPIDEMIOLOGY')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${activeSubTab === 'EPIDEMIOLOGY'
            ? 'bg-slate-900 text-white shadow-xs'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
        >
          <Activity className="w-4 h-4" />
          <span>Vigilancia Epidemiológica</span>
        </button>

        <button
          onClick={() => setActiveSubTab('VERIFICATION')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${activeSubTab === 'VERIFICATION'
            ? 'bg-slate-900 text-white shadow-xs'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Auditoría</span>
        </button>

        <button
          onClick={() => setActiveSubTab('ANNUAL_PERIODS')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${activeSubTab === 'ANNUAL_PERIODS'
            ? 'bg-slate-900 text-white shadow-xs'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
        >
          <Clock className="w-4 h-4" />
          <span>Periodos Anuales</span>
        </button>

        <div className="h-6 w-px bg-slate-200 mx-1 hidden md:block" />

        {/* Botón rápido a Base Maestra */}
        <button
          onClick={() => setActiveTab('workers')}
          className="ml-auto px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold transition-colors flex items-center gap-1.5 text-xs whitespace-nowrap cursor-pointer"
        >
          <Users className="w-3.5 h-3.5" />
          <span>Base Maestra</span>
        </button>
      </div>

      {/* Migas de pan cuando se navega dentro de una herramienta operativa específica */}
      {activeSubTab !== 'OVERVIEW' &&
        activeSubTab !== 'PROCESSES' &&
        activeSubTab !== 'STANDARDS' &&
        activeSubTab !== 'ANNUAL_PLAN' &&
        activeSubTab !== 'EPIDEMIOLOGY' &&
        activeSubTab !== 'VERIFICATION' &&
        activeSubTab !== 'ANNUAL_PERIODS' && (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs print:hidden">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveSubTab('OVERVIEW')}
                className="p-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors flex items-center gap-1.5 text-xs font-bold shadow-2xs cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver a Procesos SG-SST</span>
              </button>
              <div className="h-5 w-px bg-slate-300 hidden sm:block" />
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Herramienta Operativa</span>
                <h3 className="text-xs font-extrabold text-slate-900 leading-tight">
                  {activeSubTab === 'RESPONSIBLE' && '1.1.1 Responsable SG-SST & Carta Oficial'}
                  {activeSubTab === 'BUDGET' && 'Presupuesto Integrado'}
                  {activeSubTab === 'PILA' && '1.1.4 & 1.1.5 Afiliación a Seguridad Social & Planillas PILA'}
                  {activeSubTab === 'MATRIX' && '4.1 Matriz de Peligros y Riesgos (GTC 45)'}
                  {activeSubTab === 'INSPECTIONS' && '4.2 Prevención, Inspecciones de Seguridad & EPP'}
                  {activeSubTab === 'COMMITTEES' && '1.1.6 COPASST / Vigía de Seguridad y Salud'}
                  {activeSubTab === 'CCL' && '1.1.8 Comité de Convivencia Laboral (CCL)'}
                  {activeSubTab === 'TRAINING' && '1.2 Programa de Capacitación & Aula Virtual'}
                  {activeSubTab === 'POLICY' && '2.1 Política y Objetivos del SG-SST'}
                  {activeSubTab === 'EVALUATION' && '2.1.3 Evaluación Inicial (Decreto 1072)'}
                  {activeSubTab === 'DOCUMENTATION' && '2.2.1 Archivo y Retención Documental (20 Años)'}
                  {activeSubTab === 'ACCOUNTABILITY' && '2.3.1 Rendición de Cuentas Anual'}
                  {activeSubTab === 'LEGAL_MATRIX' && '2.4.1 Matriz de Requisitos Legales'}
                  {activeSubTab === 'COMMUNICATION' && '2.5.1 Mecanismos de Comunicación & Reporte QR'}
                  {activeSubTab === 'PROCUREMENT' && '2.6 & 2.7 Gestión de Compras y Contratistas'}
                  {activeSubTab === 'CHANGE_MANAGEMENT' && '2.8.1 Gestión del Cambio'}
                  {activeSubTab === 'HEALTH' && '3.1 Gestión de la Salud en el Trabajo'}
                  {activeSubTab === 'HYGIENE_SANITATION' && '3.1.8 & 3.1.9 Higiene y Saneamiento Básico Laboral'}
                  {activeSubTab === 'ATEL' && '3.2 Investigación de Accidentes e Incidentes (ATEL)'}
                  {activeSubTab === 'EMERGENCY' && '5.1 Plan de Prevención, Preparación y Respuesta ante Emergencias'}
                  {activeSubTab === 'IMPROVEMENT' && '7.1 Planes de Mejora y Acciones ACPM'}
                </h3>
              </div>
            </div>
          </div>
        )}

      {/* ============================================================== */}
      {/* VISTA PRINCIPAL: 8 PROCESOS INTEGRADOS Y ALERTAS PRIORITARIAS */}
      {/* ============================================================== */}
      {(activeSubTab === 'OVERVIEW' || activeSubTab === 'PROCESSES') && (
        <div className="space-y-6">
          {/* Sección: Gestiona por procesos y selector de vista */}
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-1 h-10 rounded-full bg-[#167C80] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-lg font-black text-[#25234A] tracking-tight">
                    {overviewMode === 'PROCESSES' ? 'Gestión del SG-SST' : 'Catálogo de los 60 Estándares Mínimos'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {overviewMode === 'PROCESSES'
                      ? 'Accede a los procesos, herramientas y registros del ciclo de gestión.'
                      : 'Exploración de los 60 estándares mínimos de la Resolución 0312 de 2019 y Decreto 1072.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Selector de Vista: 8 Procesos vs 60 Estándares */}
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setOverviewMode('PROCESSES')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${overviewMode === 'PROCESSES'
                      ? 'bg-[#E6F7F7] text-[#167C80] border border-[#167C80]/20 shadow-xs'
                      : 'text-slate-600 hover:text-[#25234A]'
                      }`}
                  >
                    8 Procesos
                  </button>
                  <button
                    type="button"
                    onClick={() => setOverviewMode('STANDARDS_CATALOG')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${overviewMode === 'STANDARDS_CATALOG'
                      ? 'bg-white text-[#25234A] shadow-xs'
                      : 'text-slate-600 hover:text-[#25234A]'
                      }`}
                  >
                    Estándares ({scoreResult.applicableCount})
                  </button>
                </div>

                {overviewMode === 'PROCESSES' && (
                  <div className="relative w-full md:w-64">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Buscar proceso o herramienta..."
                      value={processSearchQuery}
                      onChange={(e) => setProcessSearchQuery(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#167C80] shadow-2xs"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Grilla de los 8 Procesos (visible en modo procesos) */}
            {overviewMode === 'PROCESSES' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {filteredProcesses.map((proc) => {
                  const metrics = calculateProcessMetrics(proc, sstStandards, organization.sstStandardCount);
                  const hasEnabledInCategory = metrics.hasApplicableStandards;
                  const qualifiedCount = hasEnabledInCategory ? metrics.compliantCount : 0;
                  const totalStandardsCount = hasEnabledInCategory ? metrics.totalCount : metrics.totalCatalogCount;

                  const iconConfig = (() => {
                    switch (proc.orderNumber) {
                      case 1:
                        return { Icon: Building2, boxClass: 'bg-[#E6F7F7] text-[#167C80]' };
                      case 2:
                        return { Icon: ClipboardList, boxClass: 'bg-[#EEF0FF] text-[#25234A]' };
                      case 3:
                        return { Icon: HeartPulse, boxClass: 'bg-[#E8F8F0] text-[#15803D]' };
                      case 4:
                        return { Icon: ShieldCheck, boxClass: 'bg-[#FEF3C7] text-[#B45309]' };
                      case 5:
                        return { Icon: HardHat, boxClass: 'bg-[#DCFCE7] text-[#15803D]' };
                      case 6:
                        return { Icon: Siren, boxClass: 'bg-[#FFE4E6] text-[#BE123C]' };
                      case 7:
                        return { Icon: Users, boxClass: 'bg-[#EDE9FE] text-[#4338CA]' };
                      case 8:
                      default:
                        return { Icon: TrendingUp, boxClass: 'bg-[#E2E8F0] text-[#25234A]' };
                    }
                  })();
                  const ProcessIcon = iconConfig.Icon;

                  return (
                    <button
                      key={proc.id}
                      type="button"
                      onClick={() => setSelectedProcessForWorkspace(proc)}
                      className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-col justify-between shadow-2xs hover:shadow-md hover:border-[#167C80]/40 transition-all group cursor-pointer text-left"
                    >
                      {/* Encabezado con icono lineal, nombre del proceso y flecha */}
                      <div className="flex items-start justify-between gap-3 w-full">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconConfig.boxClass}`}>
                            <ProcessIcon className="w-5 h-5" strokeWidth={1.9} />
                          </div>
                          <h3 className="text-sm font-bold text-[#25234A] group-hover:text-[#167C80] transition-colors leading-snug">
                            {proc.orderNumber}. {proc.title.replace(/^\d+\.\s*/, '')}
                          </h3>
                        </div>
                        <span className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-[#25234A] group-hover:bg-[#25234A] group-hover:text-white group-hover:border-[#25234A] transition-colors shrink-0">
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>

                      {/* Estándares calificados, porcentaje y barra de progreso */}
                      <div className="mt-4 w-full">
                        <div className="flex items-center justify-between text-xs mb-2">
                          <span className="text-slate-500 font-medium">
                            {qualifiedCount} de {totalStandardsCount} estándares
                          </span>
                          <span className="font-black text-[#25234A] text-sm">
                            {metrics.percentage} %
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500 bg-[#167C80]"
                            style={{ width: `${metrics.percentage}%` }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* CATÁLOGO DE LOS 60 ESTÁNDARES MÍNIMOS EN VISTA GENERAL */}
      {/* ============================================================== */}
      {(activeSubTab === 'STANDARDS' || (activeSubTab === 'OVERVIEW' && overviewMode === 'STANDARDS_CATALOG')) && (
        <div className="space-y-4">

          {/* PHVA Cycle Progress Bar Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {cycleStats.map(stat => (
              <button
                key={stat.cycle}
                onClick={() => setCycleFilter(cycleFilter === stat.cycle ? 'ALL' : stat.cycle)}
                className={`p-3 rounded-xl border text-left transition-all ${cycleFilter === stat.cycle
                  ? 'bg-slate-100 border-teal-500 shadow-md ring-1 ring-teal-200'
                  : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                  }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${stat.cycle === 'PLANEAR' ? 'text-teal-700' :
                    stat.cycle === 'HACER' ? 'text-orange-700' :
                      stat.cycle === 'VERIFICAR' ? 'text-purple-700' : 'text-rose-700'
                    }`}>
                    {stat.cycle}
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-900">{stat.percentage}%</span>
                </div>
                <div className="text-[11px] text-slate-600 mt-1">
                  {stat.complies} de {stat.total} conformes
                </div>
                <div className="w-full bg-white rounded-full h-1 mt-1.5">
                  <div
                    className={`h-1 rounded-full ${stat.cycle === 'PLANEAR' ? 'bg-teal-500' :
                      stat.cycle === 'HACER' ? 'bg-orange-500' :
                        stat.cycle === 'VERIFICAR' ? 'bg-purple-500' : 'bg-rose-500'
                      }`}
                    style={{ width: `${stat.percentage}%` }}
                  />
                </div>
              </button>
            ))}
          </div>

          {/* Filter Bar */}
          <div className="glass-card p-4 rounded-xl border border-slate-300 flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-600" />
              <input
                type="text"
                placeholder="Buscar por código (ej: 1.1.1), artículo (Dec 1072) o palabra clave..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
              />
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
              >
                <option value="ALL">Todos los Estados</option>
                <option value="CUMPLE">Cumple</option>
                <option value="EN_PROCESO">En Proceso</option>
                <option value="NO_CUMPLE">No Cumple</option>
                <option value="NO_APLICA_JUSTIFICADO">No Aplica Justificado</option>
              </select>

              <button
                type="button"
                onClick={() => setShowOnlyApplicable(!showOnlyApplicable)}
                className={`px-3 py-2 rounded-lg font-semibold transition-all border ${showOnlyApplicable
                  ? 'bg-orange-100 text-orange-700 border-orange-200'
                  : 'bg-white text-slate-600 border-slate-300 hover:text-slate-900'
                  }`}
              >
                {showOnlyApplicable ? `Solo Aplicables (${scoreResult.applicableCount})` : 'Catálogo 60 Estándares'}
              </button>
            </div>
          </div>

          {/* Standards Cards Grid (5 per row on wide screens) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {filteredStandards.map(std => {
              const isApplicableForCompany = isStandardApplicable(std, organization.sstStandardCount);
              const displayInfo = getStandardDisplayInfo(std);
              const cycleStyle =
                std.cycle === 'PLANEAR' ? { bar: 'bg-teal-500', chip: 'bg-teal-50 text-teal-700 border-teal-200' } :
                  std.cycle === 'HACER' ? { bar: 'bg-orange-500', chip: 'bg-orange-50 text-orange-700 border-orange-200' } :
                    std.cycle === 'VERIFICAR' ? { bar: 'bg-purple-500', chip: 'bg-purple-50 text-purple-700 border-purple-200' } :
                      { bar: 'bg-rose-500', chip: 'bg-rose-50 text-rose-700 border-rose-200' };

              const actionBtn = 'w-full px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1';
              const isPilaStandard = std.code === '1.1.4' || std.code === '1.1.5';
              const isCclStandard = std.code === '1.1.8' || std.actionType === 'CCL';
              const isCopasstStandard = (std.code === '1.1.6' || std.code === '1.1.7' || std.actionType === 'COPASST') && !isCclStandard;
              const isCourse50Standard = std.code === '1.2.3';
              const isTrainingStandard = (std.code.startsWith('1.2.') || std.actionType === 'TRAINING') && std.actionType !== 'RESPONSIBLE' && !isCourse50Standard;
              const isPolicyStandard = std.code === '2.1.1';
              const isObjectivesStandard = std.code === '2.1.2';
              const isEvaluationStandard = std.code === '2.1.3' || std.actionType === 'INITIAL_EVALUATION';
              const isAnnualPlanStandard = std.code === '2.1.4' || std.actionType === 'ANNUAL_PLAN';
              const isDocumentationStandard = std.code === '2.2.1' || std.actionType === 'DOCUMENTATION';
              const isAccountabilityStandard = std.code === '2.3.1' || std.actionType === 'ACCOUNTABILITY';
              const isLegalMatrixStandard = std.code === '2.4.1' || std.actionType === 'LEGAL_MATRIX';
              const isCommunicationStandard = std.code === '2.5.1' || std.actionType === 'COMMUNICATION';
              const isProcurementStandard = std.code === '2.6.1' || std.code === '2.7.1' || std.actionType === 'PROCUREMENT';
              const isChangeManagementStandard = std.code === '2.8.1' || std.actionType === 'CHANGE_MANAGEMENT';
              const isHygieneSanitationStandard = std.code === '3.1.8' || std.code === '3.1.9';
              const isHealthStandard = (['3.1.1', '3.1.2', '3.1.3', '3.1.4', '3.1.5', '3.1.6', '3.1.7'].includes(std.code) || std.actionType === 'HEALTH') && !isHygieneSanitationStandard;
              const isAtelStandard = ['3.2.1', '3.2.2', '3.2.3'].includes(std.code) || std.actionType === 'ATEL';
              const isEpidemiologyStandard = ['3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.5', '3.3.6'].includes(std.code) || std.actionType === 'EPIDEMIOLOGY';
              const isHazardsStandard = ['4.1.1', '4.1.2', '4.1.3', '4.1.4'].includes(std.code) || std.actionType === 'HAZARDS';
              const isControlsStandard = ['4.2.1', '4.2.2', '4.2.3', '4.2.4', '4.2.5', '4.2.6'].includes(std.code) || std.actionType === 'INSPECTION';
              const isEmergencyStandard = ['5.1.1', '5.1.2'].includes(std.code) || std.actionType === 'EMERGENCY';
              const isVerificationStandard = ['6.1.1', '6.1.2', '6.1.3', '6.1.4'].includes(std.code) || std.actionType === 'VERIFICATION';
              const isImprovementStandard = ['7.1.1', '7.1.2', '7.1.3', '7.1.4'].includes(std.code) || std.actionType === 'IMPROVEMENT';

              const action =
                isPilaStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPilaModalType(std.code === '1.1.5' ? 'ALTO_RIESGO' : 'GENERAL');
                      setIsPilaModalOpen(true);
                    }}
                    className={`${actionBtn} bg-emerald-700 hover:bg-emerald-600 text-white shadow-sm`}
                  >
                    <FileCheck className="w-3.5 h-3.5" /> Planilla PILA & Pagos
                  </button>
                ) : isCclStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCclInitialTab('DASHBOARD');
                      setActiveSubTab('CCL');
                    }}
                    className={`${actionBtn} bg-teal-700 hover:bg-teal-600 text-white shadow-sm`}
                  >
                    <HeartHandshake className="w-3.5 h-3.5" />
                    <span>1.1.8 Convivencia (CCL)</span>
                  </button>
                ) : isCopasstStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (std.code === '1.1.7') {
                        setCopasstInitialTab('TRAININGS');
                      } else {
                        setCopasstInitialTab('CONFORMATION');
                      }
                      setActiveSubTab('COMMITTEES');
                    }}
                    className={`${actionBtn} ${std.code === '1.1.7'
                      ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-sm'
                      : 'bg-teal-600 hover:bg-teal-500 text-white shadow-sm'
                      }`}
                  >
                    {std.code === '1.1.7' ? (
                      <>
                        <Award className="w-3.5 h-3.5" />
                        <span>1.1.7 Capacitación COPASST</span>
                      </>
                    ) : (
                      <>
                        <Users className="w-3.5 h-3.5" />
                        <span>1.1.6 Conformación COPASST</span>
                      </>
                    )}
                  </button>
                ) : isCourse50Standard ? (
                  <button
                    type="button"
                    onClick={() => setIsResponsibleModalOpen(true)}
                    className={`${actionBtn} bg-purple-700 hover:bg-purple-600 text-white shadow-sm`}
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>1.2.3 Articulado con 1.1.1 (Cargar 50h)</span>
                  </button>
                ) : isTrainingStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubTab('TRAINING');
                    }}
                    className={`${actionBtn} bg-orange-700 hover:bg-orange-600 text-white shadow-sm`}
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>1.2 Capacitación SG-SST</span>
                  </button>
                ) : isPolicyStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPolicyInitialTab('POLICY');
                      setActiveSubTab('POLICY');
                    }}
                    className={`${actionBtn} bg-teal-700 hover:bg-teal-600 text-white shadow-sm`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>2.1.1 Política SST</span>
                  </button>
                ) : isObjectivesStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPolicyInitialTab('OBJECTIVES');
                      setActiveSubTab('POLICY');
                    }}
                    className={`${actionBtn} bg-teal-700 hover:bg-teal-600 text-white shadow-sm`}
                  >
                    <Target className="w-3.5 h-3.5" />
                    <span>2.1.2 Objetivos SG-SST</span>
                  </button>
                ) : isEvaluationStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEvaluationInitialTab('CHECKLIST');
                      setActiveSubTab('EVALUATION');
                    }}
                    className={`${actionBtn} bg-teal-800 hover:bg-teal-700 text-white shadow-sm`}
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>2.1.3 Evaluación Inicial (Dec. 1072)</span>
                  </button>
                ) : isAnnualPlanStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubTab('ANNUAL_PLAN');
                    }}
                    className={`${actionBtn} bg-blue-700 hover:bg-blue-600 text-white shadow-sm`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>2.1.4 Plan Anual de Trabajo</span>
                  </button>
                ) : isDocumentationStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setDocumentInitialTab('REPOSITORY');
                      setActiveSubTab('DOCUMENTATION');
                    }}
                    className={`${actionBtn} bg-indigo-700 hover:bg-indigo-600 text-white shadow-sm`}
                  >
                    <FolderArchive className="w-3.5 h-3.5" />
                    <span>2.2.1 Archivo & Retención</span>
                  </button>
                ) : isAccountabilityStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubTab('ACCOUNTABILITY');
                    }}
                    className={`${actionBtn} bg-orange-600 hover:bg-orange-500 text-white shadow-sm`}
                  >
                    <FileCheck className="w-3.5 h-3.5" />
                    <span>2.3.1 Rendición de Cuentas</span>
                  </button>
                ) : isLegalMatrixStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubTab('LEGAL_MATRIX');
                    }}
                    className={`${actionBtn} bg-indigo-700 hover:bg-indigo-600 text-white shadow-sm`}
                  >
                    <Scale className="w-3.5 h-3.5" />
                    <span>2.4.1 Matriz Legal</span>
                  </button>
                ) : isCommunicationStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubTab('COMMUNICATION');
                    }}
                    className={`${actionBtn} bg-teal-700 hover:bg-teal-600 text-white shadow-sm`}
                  >
                    <MessageSquareShare className="w-3.5 h-3.5" />
                    <span>2.5.1 Comunicación & QR</span>
                  </button>
                ) : isProcurementStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubTab('PROCUREMENT');
                    }}
                    className={`${actionBtn} bg-teal-700 hover:bg-teal-600 text-white shadow-sm`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>2.6 / 2.7 Compras & Contratistas</span>
                  </button>
                ) : isChangeManagementStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubTab('CHANGE_MANAGEMENT');
                    }}
                    className={`${actionBtn} bg-purple-700 hover:bg-purple-600 text-white shadow-sm`}
                  >
                    <GitCompare className="w-3.5 h-3.5" />
                    <span>2.8.1 Gestión del Cambio</span>
                  </button>
                ) : isHygieneSanitationStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setHygieneInitialSection(std.code === '3.1.9' ? 'WASTE' : 'WATER');
                      setActiveSubTab('HYGIENE_SANITATION');
                    }}
                    className={`${actionBtn} bg-teal-700 hover:bg-teal-600 text-white shadow-sm`}
                  >
                    <HeartPulse className="w-3.5 h-3.5" />
                    <span>{std.code === '3.1.9' ? '3.1.9 Manejo de Residuos' : '3.1.8 Agua y Saneamiento'}</span>
                  </button>
                ) : isHealthStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubTab('HEALTH');
                    }}
                    className={`${actionBtn} bg-emerald-700 hover:bg-emerald-600 text-white shadow-sm`}
                  >
                    <HeartPulse className="w-3.5 h-3.5" />
                    <span>Gestión de la Salud en el Trabajo</span>
                  </button>
                ) : isAtelStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubTab('ATEL');
                    }}
                    className={`${actionBtn} bg-rose-700 hover:bg-rose-600 text-white shadow-sm`}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>3.2 Investigación ATEL</span>
                  </button>
                ) : isEpidemiologyStandard ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubTab('EPIDEMIOLOGY');
                    }}
                    className={`${actionBtn} bg-cyan-700 hover:bg-cyan-600 text-white shadow-sm`}
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>Vigilancia Epidemiológica</span>
                  </button>
                ) : std.actionType === 'RESPONSIBLE' ? (
                  <button type="button" onClick={() => setIsResponsibleModalOpen(true)} className={`${actionBtn} bg-orange-600 hover:bg-orange-500 text-white shadow-sm`}>
                    <UserCheck className="w-3.5 h-3.5" /> Carta & HV
                  </button>
                ) : std.actionType === 'BUDGET' ? (
                  <button type="button" onClick={() => setIsBudgetModalOpen(true)} className={`${actionBtn} bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm`}>
                    <DollarSign className="w-3.5 h-3.5" /> Presupuesto
                  </button>
                ) : isHazardsStandard ? (
                  <button type="button" onClick={() => setActiveSubTab('MATRIX')} className={`${actionBtn} bg-orange-700 hover:bg-orange-600 text-white shadow-sm`}>
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>4.1 Peligros GTC 45</span>
                  </button>
                ) : isControlsStandard ? (
                  <button type="button" onClick={() => setActiveSubTab('INSPECTIONS')} className={`${actionBtn} bg-blue-700 hover:bg-blue-600 text-white shadow-sm`}>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>4.2 Controles & EPP</span>
                  </button>
                ) : isEmergencyStandard ? (
                  <button type="button" onClick={() => setActiveSubTab('EMERGENCY')} className={`${actionBtn} bg-red-700 hover:bg-red-600 text-white shadow-sm`}>
                    <Flame className="w-3.5 h-3.5" />
                    <span>5.1 Plan Emergencias</span>
                  </button>
                ) : isVerificationStandard ? (
                  <button type="button" onClick={() => setActiveSubTab('VERIFICATION')} className={`${actionBtn} bg-indigo-700 hover:bg-indigo-600 text-white shadow-sm`}>
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>6.1 Indicadores & Auditoría</span>
                  </button>
                ) : isImprovementStandard ? (
                  <button type="button" onClick={() => setActiveSubTab('IMPROVEMENT')} className={`${actionBtn} bg-emerald-700 hover:bg-emerald-600 text-white shadow-sm`}>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>7.1 Mejoramiento Continuo</span>
                  </button>
                ) : std.actionType === 'INSPECTION' ? (
                  <button type="button" onClick={() => setActiveSubTab('INSPECTIONS')} className={`${actionBtn} bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200`}>
                    Inspección
                  </button>
                ) : std.actionType === 'ACPM' ? (
                  <button type="button" onClick={() => setActiveTab('acpm')} className={`${actionBtn} bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200`}>
                    ACPM
                  </button>
                ) : (
                  <button type="button" onClick={() => setSelectedStandardForModal(std)} className={`${actionBtn} bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200`}>
                    Detalles & Dec 1072
                  </button>
                );

              return (
                <div
                  key={std.id}
                  className={`group relative flex flex-col overflow-hidden rounded-2xl bg-white border shadow-[0_8px_28px_-18px_rgba(15,90,60,0.35)] hover:shadow-[0_16px_36px_-18px_rgba(15,90,60,0.45)] hover:-translate-y-0.5 transition-all ${isApplicableForCompany ? 'border-emerald-100' : 'border-slate-200 opacity-60'
                    }`}
                >
                  <span className={`h-1 w-full ${cycleStyle.bar}`} />

                  <div className="flex-1 flex flex-col p-3.5 gap-2">
                    {/* Code, weight and applicability */}
                    <div className="flex items-start justify-between gap-2">
                      <button
                        onClick={() => setSelectedStandardForModal(std)}
                        className={`px-2 py-1 rounded-lg border font-mono font-bold text-xs leading-tight text-left transition-transform hover:scale-105 ${cycleStyle.chip}`}
                        title="Ver detalle legal y Decreto 1072"
                      >
                        {displayInfo.codeBadge}
                        <span className="block text-[9px] font-sans font-normal opacity-80">Peso {std.weight}%</span>
                      </button>
                      <div className="flex items-center gap-1">
                        {std.applicableIn3 && (
                          <span className="px-1.5 rounded text-[9px] font-bold bg-amber-50 text-amber-700 border border-amber-200" title="Aplica a Unidades de Producción Agropecuaria (Art. 7)">3 (UPA)</span>
                        )}
                        {std.applicableIn7 && (
                          <span className="px-1.5 rounded text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-200" title="Aplica a empresas de hasta 10 trabajadores (Art. 3)">7</span>
                        )}
                        {std.applicableIn21 && (
                          <span className="px-1.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200" title="Aplica a empresas de 11 a 50 trabajadores (Art. 9)">21</span>
                        )}
                        {std.applicableIn60 && (
                          <span className="px-1.5 rounded text-[9px] font-bold bg-purple-50 text-purple-700 border border-purple-200" title="Aplica a empresas de más de 50 trabajadores o riesgo IV y V (Art. 16)">60</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 line-clamp-1" title={std.numeralGroup}>
                        {std.cycle} • {std.numeralGroup}
                      </span>
                      {std.normativeArticleLabel && (
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 border border-slate-200">
                          {std.normativeArticleLabel}
                        </span>
                      )}
                    </div>

                    <h3
                      onClick={() => setSelectedStandardForModal(std)}
                      className="text-xs font-bold text-slate-900 leading-snug hover:text-orange-700 transition-colors cursor-pointer line-clamp-3"
                      title={displayInfo.officialName || std.title}
                    >
                      {displayInfo.officialName || std.title}
                    </h3>

                    <p className="text-[10px] text-teal-700 font-mono font-semibold flex items-start gap-1">
                      <BookOpen className="w-3 h-3 shrink-0 mt-px" />
                      <span className="line-clamp-2">{std.decreto1072Article}</span>
                    </p>
                    <p className="text-[11px] text-slate-600 leading-snug line-clamp-2" title={std.criterion}>{std.criterion}</p>

                    {!isApplicableForCompany && (
                      <span className="self-start px-1.5 py-0.5 rounded text-[9px] font-medium bg-slate-100 text-slate-600">
                        No exigido a su tamaño de empresa
                      </span>
                    )}
                  </div>

                  {/* Status and action */}
                  <div className="p-3 pt-0 mt-auto space-y-1.5">
                    <select
                      value={std.status}
                      onChange={(e) => updateStandardStatus(std.id, e.target.value as SstStandardStatus)}
                      className={`w-full text-[11px] font-bold rounded-lg px-2 py-1.5 border focus:outline-none cursor-pointer ${std.status === 'CUMPLE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        std.status === 'EN_PROCESO' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                          std.status === 'NO_APLICA_JUSTIFICADO' ? 'bg-slate-100 text-slate-700 border-slate-300' :
                            'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                    >
                      <option value="CUMPLE">✓ CUMPLE</option>
                      <option value="EN_PROCESO">⏳ EN PROCESO</option>
                      <option value="NO_CUMPLE">✕ NO CUMPLE</option>
                      <option value="NO_APLICA_JUSTIFICADO">⊘ NO APLICA</option>
                    </select>
                    {action}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 2: ESTÁNDAR 1.1.1 RESPONSABLE SG-SST & CARTA OFICIAL */}
      {/* ============================================================== */}
      {activeSubTab === 'RESPONSIBLE' && (
        <div className="space-y-4">
          <div className="glass-card p-5 rounded-2xl border border-slate-300 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-orange-100 text-orange-700 border border-orange-200">
                  <UserCheck className="w-5 h-5" />
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  Estándar 1.1.1: Responsable Asignado del SG-SST
                </h2>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Decreto 1072 de 2015 Art. 2.2.4.6.8 Parágrafo 1 y Art. 2.2.4.6.35 • Resolución 0312 de 2019.
              </p>
            </div>

            <button
              onClick={() => setIsResponsibleModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition-all shadow-md shadow-orange-600/20"
            >
              <FileText className="w-4 h-4" />
              <span>Abrir Editor Completo y Carta Formal</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Responsible Profile Details */}
            <div className="md:col-span-2 glass-card p-5 rounded-xl border border-slate-300 space-y-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                Identificación y Acreditación del Profesional
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-600 block">Nombre del Responsable</span>
                  <span className="text-sm font-bold text-slate-900 block mt-0.5">{sstResponsible.fullName}</span>
                  <span className="text-[11px] text-slate-600 block mt-0.5">{sstResponsible.profession}</span>
                </div>

                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-600 block">Identificación Oficial</span>
                  <span className="text-sm font-mono font-bold text-teal-700 block mt-0.5">
                    {sstResponsible.docType} {sstResponsible.docNumber}
                  </span>
                  <span className="text-[11px] text-slate-600 block mt-0.5">
                    Nivel: {sstResponsible.professionalRole}
                  </span>
                </div>

                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-600 block">Licencia de SST</span>
                  <span className="text-xs font-mono font-bold text-emerald-700 block mt-0.5">
                    {sstResponsible.licenseNumber}
                  </span>
                  <span className="text-[10px] text-slate-600 block mt-0.5">
                    Vigente hasta: {sstResponsible.licenseExpDate}
                  </span>
                </div>

                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-600 block">Capacitación 50h / 20h SST</span>
                  <span className="text-xs font-semibold text-purple-700 block mt-0.5">
                    Certificado Válido (MinTrabajo/SENA)
                  </span>
                  <span className="text-[10px] text-slate-600 block mt-0.5">
                    {sstResponsible.courseEntity}
                  </span>
                </div>
              </div>

              {/* Status and Delegation */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">Delegación de Autoridad Expresa:</span>
                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] rounded font-bold border border-emerald-200">
                    Facultad de Parar Labores Activa
                  </span>
                </div>
                <p className="text-slate-600 text-[11px]">
                  El responsable cuenta con autoridad legal para ordenar la suspensión preventiva de cualquier actividad o tarea de alto riesgo que represente un peligro inminente para la salud de los trabajadores.
                </p>
              </div>
            </div>

            {/* Quick Soportes & Carta status */}
            <div className="glass-card p-5 rounded-xl border border-slate-300 space-y-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Soportes Exigidos Res. 0312
              </h3>

              <div className="space-y-2 text-xs">
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-slate-900 block">Hoja de Vida</span>
                    <span className="text-[10px] text-slate-600">Soportes de idoneidad</span>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                </div>

                <div className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-slate-900 block">Licencia SST</span>
                    <span className="text-[10px] text-slate-600">Resolución seccional</span>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                </div>

                <div className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-slate-900 block">Certificado Curso 50h</span>
                    <span className="text-[10px] text-slate-600">Actualización 20h</span>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                </div>

                <div className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-slate-900 block">Carta de Asignación</span>
                    <span className="text-[10px] text-slate-600">Firmada por empleador</span>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsResponsibleModalOpen(true)}
                className="w-full py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold transition-colors mt-2"
              >
                Ver Documento y Firmas →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 3: ESTÁNDAR 1.1.3 PRESUPUESTO INTEGRADO (SST + PESV) */}
      {/* ============================================================== */}
      {activeSubTab === 'BUDGET' && (
        <div className="space-y-4">
          <div className="glass-card p-5 rounded-2xl border border-slate-300 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700 border border-emerald-200">
                  <DollarSign className="w-5 h-5" />
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  Presupuesto Integrado
                </h2>
              </div>
              <p className="text-xs text-slate-700 mt-1">
                Decreto 1072 de 2015 Art. 2.2.4.6.8 Numeral 4 {isPesvActive ? '• Integrado con PESV Vial (Res. 40595 de 2022 Paso 3)' : ''}.
              </p>
            </div>

            <button
              onClick={() => setIsBudgetModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/20"
            >
              <DollarSign className="w-4 h-4" />
              <span>Abrir Gestor Presupuestal Completo</span>
            </button>
          </div>

          {/* Quick Summary of Budget */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass-card p-4 rounded-xl border border-slate-300">
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">
                Total Presupuestado 2026
              </span>
              <div className="text-2xl font-black text-slate-900 font-mono mt-1">
                ${totalPlannedBudget.toLocaleString('es-CO')} COP
              </div>
              <span className="text-[11px] text-emerald-700 font-semibold block mt-1">
                Presupuesto Integrado
              </span>
            </div>

            <div className="glass-card p-4 rounded-xl border border-slate-300">
              <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wider block">
                Total Ejecutado en Recursos
              </span>
              <div className="text-2xl font-black text-slate-900 font-mono mt-1">
                ${totalExecutedBudget.toLocaleString('es-CO')} COP
              </div>
              <span className="text-[11px] text-teal-700 font-semibold block mt-1">
                {((totalExecutedBudget / (totalPlannedBudget || 1)) * 100).toFixed(1)}% ejecutado
              </span>
            </div>

            <div className="glass-card p-4 rounded-xl border border-slate-300">
              <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider block">
                Aprobación Gerencial
              </span>
              <div className="text-base font-bold text-slate-900 mt-1">
                {sstBudgetState.status === 'APROBADO_GERENCIA' ? '✓ Aprobado por Gerencia' : sstBudgetState.status}
              </div>
              <span className="text-[10px] text-slate-600 block mt-1">
                {sstBudgetState.approvalDate || 'Vigencia Fiscal 2026'}
              </span>
            </div>
          </div>

          {/* Budget Items Preview */}
          <div className="glass-card rounded-xl border border-slate-300 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Líneas Presupuestales Activas ({activeBudgetItems.length})
              </h3>
              <button
                onClick={() => setIsBudgetModalOpen(true)}
                className="text-emerald-700 text-xs hover:underline font-semibold"
              >
                Ver todos y editar →
              </button>
            </div>

            <div className="space-y-2 text-xs">
              {activeBudgetItems.slice(0, 4).map(item => (
                <div key={item.id} className="p-3 rounded-lg bg-white border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${item.system === 'SST' ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-teal-50 text-teal-700 border-teal-200'
                        }`}>
                        {item.system}
                      </span>
                      <span className="font-semibold text-slate-900">{item.concept}</span>
                    </div>
                    <span className="text-[11px] text-slate-600 mt-0.5 block">{item.responsible}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-slate-900 block">
                      ${item.plannedAmount.toLocaleString('es-CO')}
                    </span>
                    <span className="text-[10px] text-emerald-700 font-mono">
                      Ejec: ${item.executedAmount.toLocaleString('es-CO')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB PILA: ESTÁNDARES 1.1.4 Y 1.1.5 SEGURIDAD SOCIAL & PILA   */}
      {/* ============================================================== */}
      {activeSubTab === 'PILA' && (
        <div className="space-y-4">
          <div className="glass-card p-5 rounded-2xl border border-slate-300 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-teal-100 text-teal-800 border border-teal-200">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  Estándares 1.1.4 y 1.1.5: Afiliación a Seguridad Social & Planillas PILA
                </h2>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Decreto 1072 de 2015 Art. 2.2.4.6.8 Parágrafo 2 • Ley 100 de 1993 • Decreto 2090 de 2003 (Pensión Especial en Alto Riesgo).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  setPilaModalType('ALTO_RIESGO');
                  setIsPilaModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 text-xs font-bold transition-all shadow-xs"
              >
                <Flame className="w-4 h-4 text-orange-600" />
                <span>Pensión Especial Alto Riesgo (1.1.5)</span>
              </button>

              <button
                onClick={() => {
                  setPilaModalType('GENERAL');
                  setIsPilaModalOpen(true);
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition-all shadow-md shadow-teal-700/20"
              >
                <FileCheck className="w-4 h-4" />
                <span>Abrir Gestor Integral PILA & Pagos</span>
              </button>
            </div>
          </div>

          {/* Tarjetas KPI de Seguridad Social y Planillas */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card p-4 rounded-xl border border-slate-300">
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">
                Planillas Registradas
              </span>
              <div className="text-2xl font-black text-slate-900 font-mono mt-1">
                {pilaRecords.length}
              </div>
              <span className="text-[11px] text-teal-700 font-semibold block mt-1">
                Historial completo verificado
              </span>
            </div>

            <div className="glass-card p-4 rounded-xl border border-slate-300">
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">
                Trabajadores Afiliados
              </span>
              <div className="text-2xl font-black text-slate-900 font-mono mt-1">
                {workers.length} / {organization.employeeCount}
              </div>
              <span className="text-[11px] text-emerald-700 font-semibold block mt-1">
                100% cobertura activa (EPS, ARL, AFP, CCF)
              </span>
            </div>

            <div className="glass-card p-4 rounded-xl border border-slate-300">
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">
                Alto Riesgo (1.1.5)
              </span>
              <div className="text-2xl font-black text-orange-700 font-mono mt-1">
                {pilaRecords.filter(r => r.payrollType === 'ALTO_RIESGO').length}
              </div>
              <span className="text-[11px] text-orange-600 font-semibold block mt-1">
                Planillas con cotización especial +10 pts
              </span>
            </div>

            <div className="glass-card p-4 rounded-xl border border-slate-300">
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">
                Total Aportes PILA
              </span>
              <div className="text-2xl font-black text-slate-900 font-mono mt-1">
                ${pilaRecords.reduce((acc, r) => acc + (r.totalAmount || 0), 0).toLocaleString('es-CO')}
              </div>
              <span className="text-[11px] text-slate-500 font-semibold block mt-1">
                Suma consolidada de aportes
              </span>
            </div>
          </div>

          {/* Tabla Resumen de Planillas Recientes */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-teal-700" />
                  <span>Historial de Planillas PILA y Soportes de Pago</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Consulta de comprobantes oficiales, PIN de pago, operadores de información y verificación por trabajador.
                </p>
              </div>

              <button
                onClick={() => {
                  setPilaModalType('GENERAL');
                  setIsPilaModalOpen(true);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-xs flex items-center gap-1.5 transition-colors self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Cargar Planilla PILA</span>
              </button>
            </div>

            {pilaRecords.length === 0 ? (
              <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <p className="text-xs text-slate-500">No se han registrado planillas de seguridad social aún.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-bold bg-slate-50/70">
                      <th className="py-2.5 px-3">Periodo</th>
                      <th className="py-2.5 px-3">PIN / Planilla</th>
                      <th className="py-2.5 px-3">Tipo</th>
                      <th className="py-2.5 px-3">Operador</th>
                      <th className="py-2.5 px-3">Fecha de Pago</th>
                      <th className="py-2.5 px-3">Trabajadores</th>
                      <th className="py-2.5 px-3">Valor Pagado</th>
                      <th className="py-2.5 px-3">Estado</th>
                      <th className="py-2.5 px-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pilaRecords.slice(0, 8).map(record => (
                      <tr key={record.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 font-bold text-slate-900">{record.period}</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-teal-800">{record.pinNumber}</td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${record.payrollType === 'ALTO_RIESGO'
                            ? 'bg-orange-100 text-orange-800 border border-orange-200'
                            : 'bg-teal-50 text-teal-800 border border-teal-200'
                            }`}>
                            {record.payrollType === 'ALTO_RIESGO' ? 'Alto Riesgo' : 'General'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-700">{record.operator}</td>
                        <td className="py-2.5 px-3 text-slate-600">{record.paymentDate}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-800">{record.coveredWorkerIds?.length || 0} empleados</td>
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                          ${(record.totalAmount || 0).toLocaleString('es-CO')}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            PAGADA
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            onClick={() => {
                              setPilaModalType(record.payrollType);
                              setIsPilaModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-teal-400 text-teal-700 font-bold text-[11px] transition-all shadow-2xs"
                          >
                            Ver Planilla
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 4: MATRIZ GTC 45, RIESGO QUÍMICO SGA E HIGIENE (Estándares 4.1.1 al 4.1.4) */}
      {/* ============================================================== */}
      {activeSubTab === 'MATRIX' && (
        <AppErrorBoundary moduleName="Matriz de Peligros y Riesgos (4.1)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <HazardsIdentificationModule />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 5: MEDIDAS DE PREVENCIÓN Y CONTROL (Estándares 4.2.1 al 4.2.6) */}
      {/* ============================================================== */}
      {activeSubTab === 'INSPECTIONS' && (
        <AppErrorBoundary moduleName="Medidas de Prevención y Control (4.2.1 - 4.2.6)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <PreventionControlsModule
            initialTab={controlsInitialTab}
            onNavigateToDocumentManagement={() => {
              setActiveTab('documentos');
            }}
            onNavigateToAcpm={() => setActiveTab('acpm')}
            onNavigateToExternalModule={(mod) => {
              if (mod === 'MATRIX') {
                setActiveTab('riesgos');
              } else if (mod === 'INSPECTIONS') {
                setActiveTab('inspecciones');
              } else if (mod === 'TRAINING') {
                setActiveTab('capacitacion');
              } else if (mod === 'DOCUMENTS') {
                setActiveTab('documentos');
              } else if (mod === 'ASSETS') {
                setActiveTab('activos');
              } else if (mod === 'ANNUAL_PLAN') {
                setActiveSubTab('ANNUAL_PLAN');
              } else if (mod === 'CALENDAR') {
                setActiveTab('tareas');
              } else if (mod === 'WORKERS') {
                setActiveTab('workers');
              }
            }}
          />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 6: GESTIÓN INTEGRAL DEL COPASST O VIGÍA DE SST */}
      {/* ============================================================== */}
      {activeSubTab === 'COMMITTEES' && (
        <AppErrorBoundary moduleName="COPASST / Vigía de SST (1.1.6)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <CopasstVigiaModule initialTab={copasstInitialTab} />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 7: GESTIÓN INTEGRAL DEL COMITÉ DE CONVIVENCIA LABORAL (CCL) */}
      {/* ============================================================== */}
      {activeSubTab === 'CCL' && (
        <AppErrorBoundary moduleName="Comité de Convivencia Laboral (1.1.8)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <CclModule initialTab={cclInitialTab} />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 8: CAPACITACIÓN, FORMACIÓN, INDUCCIÓN & AULA VIRTUAL (1.2) */}
      {/* ============================================================== */}
      {activeSubTab === 'TRAINING' && (
        <AppErrorBoundary moduleName="Programa de Capacitación y Aula Virtual (1.2)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <TrainingModule />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 9: POLÍTICA Y OBJETIVOS DEL SG-SST (2.1.1 & 2.1.2) */}
      {/* ============================================================== */}
      {activeSubTab === 'POLICY' && (
        <AppErrorBoundary moduleName="Política y Objetivos SG-SST (2.1)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <SstPolicyObjectivesModule
            initialTab={policyInitialTab}
            onNavigateToModule={(targetTab, sstSub) => {
              if (sstSub) {
                setActiveSubTab(sstSub as any);
              } else if (targetTab) {
                setActiveTab(targetTab);
              }
            }}
          />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 10: EVALUACIÓN INICIAL DEL SG-SST (Dec. 1072 Art. 2.2.4.6.16) */}
      {/* ============================================================== */}
      {activeSubTab === 'EVALUATION' && (
        <AppErrorBoundary moduleName="Evaluación Inicial SG-SST (2.1.3)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <SstInitialEvaluationModule
            initialSubTab={evaluationInitialTab}
            onNavigateToModule={(routeTab, moduleCode) => {
              if (routeTab === 'acpm' || moduleCode === 'MATRIZ_ACPM' || moduleCode === 'ACPM_REPORTES') {
                setActiveTab('acpm');
                return;
              }
              if (routeTab === 'workers' || moduleCode === 'BASE_MAESTRA') {
                setActiveTab('workers');
                return;
              }

              // Map module codes to SST subtabs
              switch (moduleCode) {
                case 'MATRIZ_LEGAL':
                  setActiveSubTab('LEGAL_MATRIX');
                  break;
                case 'AUTOEVALUACION_0312':
                  setActiveSubTab('OVERVIEW');
                  setOverviewMode('STANDARDS_CATALOG');
                  break;
                case 'MATRIZ_GTC45':
                  setActiveSubTab('MATRIX');
                  break;
                case 'COPASST_ACTAS':
                case 'COPASST_MODULO':
                  setActiveSubTab('COMMITTEES');
                  break;
                case 'CCL_MODULO':
                  setActiveSubTab('CCL');
                  break;
                case 'EMERGENCIAS':
                case 'BRIGADA':
                case 'SIMULACROS':
                  setActiveSubTab('EMERGENCY');
                  break;
                case 'INSPECCIONES':
                  setActiveSubTab('INSPECTIONS');
                  break;
                case 'CAPACITACION_ANUAL':
                case 'INDUCCION_SST':
                  setActiveSubTab('TRAINING');
                  break;
                case 'RESPONSABLE_50H':
                case 'RESPONSABLE_SST':
                  setActiveSubTab('RESPONSIBLE');
                  break;
                case 'PRESUPUESTO_SST':
                  setActiveSubTab('BUDGET');
                  break;
                case 'PUESTOS_TRABAJO':
                case 'EXAMENES_MEDICOS':
                case 'DIAGNOSTICO_SALUD':
                  setActiveSubTab('HEALTH');
                  break;
                case 'INVESTIGACION_AT':
                case 'ESTADISTICAS_ATEL':
                  setActiveSubTab('ATEL');
                  break;
                case 'INDICADORES_SST':
                  setActiveSubTab('VERIFICATION');
                  break;
                case 'OBJETIVOS_SST':
                  setActiveSubTab('POLICY');
                  break;
                case 'COMUNICACIONES_SST':
                  setActiveSubTab('COMMUNICATION');
                  break;
                case 'PLAN_ANUAL':
                  setActiveSubTab('ANNUAL_PLAN');
                  break;
                case 'ADQUISICIONES':
                case 'CONTRATISTAS':
                  setActiveSubTab('PROCUREMENT');
                  break;
                case 'DOCUMENTACION':
                case 'ARCHIVO':
                  setActiveTab('documentos');
                  break;
                case 'RENDICION_CUENTAS':
                  setActiveSubTab('ACCOUNTABILITY');
                  break;
                case 'GESTION_CAMBIO':
                  setActiveSubTab('CHANGE_MANAGEMENT');
                  break;
                case 'MEJORA_CONTINUA':
                  setActiveSubTab('IMPROVEMENT');
                  break;
                default:
                  if (routeTab && routeTab !== 'sst') {
                    setActiveTab(routeTab);
                  } else {
                    setActiveSubTab('OVERVIEW');
                  }
                  break;
              }
            }}
          />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 11: ARCHIVO Y RETENCIÓN DOCUMENTAL (Dec. 1072 Art. 2.2.4.6.12 & 13) */}
      {/* ============================================================== */}
      {activeSubTab === 'DOCUMENTATION' && (
        <AppErrorBoundary moduleName="Archivo y Control Documental (2.2.1)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <DocumentManagementModule
            initialTab={documentInitialTab}
            onNavigateToModule={(targetTab, sstSub) => {
              if (sstSub) {
                setActiveSubTab(sstSub as any);
              } else if (targetTab) {
                setActiveTab(targetTab);
              }
            }}
          />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 12: RENDICIÓN DE CUENTAS SOBRE EL DESEMPEÑO EN SST (Estándar 2.3.1) */}
      {/* ============================================================== */}
      {activeSubTab === 'ACCOUNTABILITY' && (
        <AppErrorBoundary moduleName="Rendición de Cuentas (2.3.1)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <AccountabilityModule
            onNavigateToModule={(targetTab, sstSub) => {
              if (sstSub) {
                setActiveSubTab(sstSub as any);
              } else if (targetTab) {
                setActiveTab(targetTab);
              }
            }}
          />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 13: MATRIZ DE REQUISITOS LEGALES (Estándar 2.4.1) */}
      {/* ============================================================== */}
      {activeSubTab === 'LEGAL_MATRIX' && (
        <AppErrorBoundary moduleName="Matriz Legal (2.4.1)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <LegalMatrixModule
            onNavigateToTab={(tab) => {
              if (tab === 'acpm') {
                setActiveTab('acpm');
              } else {
                setActiveSubTab('OVERVIEW');
              }
            }}
          />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 14: MECANISMOS DE COMUNICACIÓN EN SST (Estándar 2.5.1) */}
      {/* ============================================================== */}
      {activeSubTab === 'COMMUNICATION' && (
        <AppErrorBoundary moduleName="Comunicación y Reporte QR (2.5.1)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <CommunicationModule
            onNavigateToTab={(tab) => {
              if (tab === 'acpm') {
                setActiveTab('acpm');
              } else {
                setActiveSubTab('OVERVIEW');
              }
            }}
          />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 15: ADQUISICIONES, COMPRAS Y CONTRATISTAS (Estándares 2.6.1 y 2.7.1) */}
      {/* ============================================================== */}
      {activeSubTab === 'PROCUREMENT' && (
        <AppErrorBoundary moduleName="Adquisiciones y Contratistas (2.6 - 2.7)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <ProcurementContractorsModule
            onNavigateToTab={(tab) => {
              if (tab === 'acpm') {
                setActiveTab('acpm');
              } else {
                setActiveSubTab('OVERVIEW');
              }
            }}
          />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 16: GESTIÓN DEL CAMBIO (Estándar 2.8.1 - Dec. 1072 Art. 2.2.4.6.26) */}
      {/* ============================================================== */}
      {activeSubTab === 'CHANGE_MANAGEMENT' && (
        <AppErrorBoundary moduleName="Gestión del Cambio (2.8.1)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <ChangeManagementModule />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 17: GESTIÓN DE LA SALUD Y MEDICINA LABORAL (Estándares 3.1.1 al 3.1.7) */}
      {/* ============================================================== */}
      {activeSubTab === 'HEALTH' && (
        <AppErrorBoundary moduleName="Gestión de la Salud (3.1.1 - 3.1.7)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <OccupationalHealthModule />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 17B: HIGIENE Y SANEAMIENTO LABORAL (Estándares 3.1.8 y 3.1.9) */}
      {/* ============================================================== */}
      {activeSubTab === 'HYGIENE_SANITATION' && (
        <AppErrorBoundary moduleName="Higiene y Saneamiento Básico (3.1.8 - 3.1.9)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <HygieneSanitation318Module
            initialSection={hygieneInitialSection}
            onBackToSst={() => setActiveSubTab('OVERVIEW')}
            onNavigateToAnnualPlan={() => setActiveSubTab('ANNUAL_PLAN')}
          />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 18: INVESTIGACIÓN DE ATEL (Estándares 3.2.1, 3.2.2 y 3.2.3 - Res. 1401/07) */}
      {/* ============================================================== */}
      {activeSubTab === 'ATEL' && (
        <AppErrorBoundary moduleName="Investigación de ATEL (3.2.1 - 3.2.3)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <AtelInvestigationModule />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 19: VIGILANCIA EPIDEMIOLÓGICA E INDICADORES (Estándares 3.3.1 y 3.3.2 - Res. 0312 Art. 30) */}
      {/* ============================================================== */}
      {activeSubTab === 'EPIDEMIOLOGY' && (
        <AppErrorBoundary moduleName="Vigilancia Epidemiológica e Indicadores (3.3.1 - 3.3.2)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <EpidemiologyIndicatorsModule />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 20: GESTIÓN DE AMENAZAS Y EMERGENCIAS (Estándares 5.1.1 al 5.1.3 - 10.0%) */}
      {/* ============================================================== */}
      {activeSubTab === 'EMERGENCY' && (
        <AppErrorBoundary moduleName="Plan de Emergencias y Vulnerabilidad (5.1.1 - 5.1.3)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <EmergencyManagementModule
            onNavigateToDocumentManagement={() => {
              setActiveTab('documentos');
            }}
            onNavigateToAcpm={() => setActiveTab('acpm')}
            onNavigateToAssets={() => setActiveTab('activos')}
          />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 21: VERIFICACIÓN Y AUDITORÍA DEL SG-SST (Estándares 6.1.1 al 6.1.5 - 5.0%) */}
      {/* ============================================================== */}
      {activeSubTab === 'VERIFICATION' && (
        <AppErrorBoundary moduleName="Verificación y Auditoría (6.1.1 - 6.1.5)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <VerificationAuditModule
            onNavigateToDocumentManagement={() => {
              setActiveTab('documentos');
            }}
            onNavigateToAcpm={() => setActiveTab('acpm')}
          />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB: GESTIÓN DE PERIODOS ANUALES E HISTORIAL SG-SST */}
      {/* ============================================================== */}
      {activeSubTab === 'ANNUAL_PERIODS' && (
        <AppErrorBoundary moduleName="Gestión de Periodos Anuales e Historial SG-SST" onReset={() => setActiveSubTab('OVERVIEW')}>
          <AnnualPeriodsWorkspace />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 22: MEJORAMIENTO DEL SG-SST (Estándares 7.1.1 al 7.1.4 - 10.0%) */}
      {/* ============================================================== */}
      {activeSubTab === 'IMPROVEMENT' && (
        <AppErrorBoundary moduleName="Mejoramiento Continuo (7.1.1 - 7.1.4)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <ContinuousImprovementModule
            onNavigateToDocumentManagement={() => {
              setActiveTab('documentos');
            }}
            onNavigateToAcpm={() => setActiveTab('acpm')}
          />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 23: PLAN ANUAL DE TRABAJO EN SST (Estándar 2.1.4 - 2.0%) */}
      {/* ============================================================== */}
      {activeSubTab === 'ANNUAL_PLAN' && (
        <AppErrorBoundary moduleName="Plan Anual de Trabajo (2.1.4)" onReset={() => setActiveSubTab('OVERVIEW')}>
          <AnnualWorkPlanModule
            onNavigateToDocumentManagement={() => {
              setActiveTab('documentos');
            }}
            onNavigateToModule={(modKey) => {
              if (modKey === 'TRAINING') setActiveTab('capacitacion');
              else if (modKey === 'LEGAL_MATRIX') setActiveSubTab('LEGAL_MATRIX');
              else if (modKey === 'MATRIX') setActiveTab('riesgos');
              else if (modKey === 'INSPECTIONS') setActiveTab('inspecciones');
              else if (modKey === 'COMMITTEES') setActiveSubTab('COMMITTEES');
              else if (modKey === 'HEALTH') setActiveSubTab('HEALTH');
              else if (modKey === 'ATEL') setActiveSubTab('ATEL');
              else if (modKey === 'EPIDEMIOLOGY') setActiveSubTab('EPIDEMIOLOGY');
              else if (modKey === 'EMERGENCY') setActiveSubTab('EMERGENCY');
              else if (modKey === 'VERIFICATION') setActiveTab('indicadores');
              else if (modKey === 'IMPROVEMENT') setActiveTab('acpm');
              else if (modKey === 'DOCUMENTATION') setActiveTab('documentos');
              else if (modKey === 'EVALUATION') setActiveSubTab('EVALUATION');
            }}
          />
        </AppErrorBoundary>
      )}

      {/* ============================================================== */}
      {/* MODALS */}
      {/* ============================================================== */}

      {/* 1. Modal Responsable SG-SST & Carta Oficial */}
      <SstResponsibleModal
        isOpen={isResponsibleModalOpen}
        onClose={() => setIsResponsibleModalOpen(false)}
      />

      {/* 2. Modal Presupuesto Integrado SST + PESV */}
      <SstBudgetModal
        isOpen={isBudgetModalOpen}
        onClose={() => setIsBudgetModalOpen(false)}
      />

      {/* 3. Modal Detalle Legal y Calificación de Estándar */}
      <SstStandardDetailModal
        standard={selectedStandardForModal}
        isOpen={Boolean(selectedStandardForModal)}
        onClose={() => setSelectedStandardForModal(null)}
        onOpenResponsibleModal={() => setIsResponsibleModalOpen(true)}
        onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
        onNavigateToTab={(tab) => setActiveTab(tab)}
        onOpenCopasst={(tab) => {
          setCopasstInitialTab(tab || 'DASHBOARD');
          setActiveSubTab('COMMITTEES');
        }}
        onOpenCcl={(tab) => {
          setCclInitialTab((tab as any) || 'DASHBOARD');
          setActiveSubTab('CCL');
        }}
        onOpenTraining={() => setActiveSubTab('TRAINING')}
        onOpenPolicy={(tab) => {
          setPolicyInitialTab(tab || 'POLICY');
          setActiveSubTab('POLICY');
        }}
        onOpenEvaluation={(tab) => {
          setEvaluationInitialTab(tab || 'CHECKLIST');
          setActiveSubTab('EVALUATION');
        }}
        onOpenDocumentation={() => {
          setSelectedStandardForModal(null);
          setActiveTab('documentos');
        }}
        onOpenAccountability={() => setActiveSubTab('ACCOUNTABILITY')}
        onOpenLegalMatrix={() => setActiveSubTab('LEGAL_MATRIX')}
        onOpenCommunication={() => setActiveSubTab('COMMUNICATION')}
        onOpenProcurement={() => setActiveSubTab('PROCUREMENT')}
        onOpenChangeManagement={() => setActiveSubTab('CHANGE_MANAGEMENT')}
        onOpenHealth={() => {
          const code = selectedStandardForModal?.code;
          if (code === '3.1.8' || code === '3.1.9') {
            setHygieneInitialSection(code === '3.1.9' ? 'WASTE' : 'WATER');
            setActiveSubTab('HYGIENE_SANITATION');
          } else {
            setActiveSubTab('HEALTH');
          }
        }}
        onOpenAtel={() => setActiveSubTab('ATEL')}
        onOpenEpidemiology={() => setActiveSubTab('EPIDEMIOLOGY')}
        onOpenHazards={() => {
          const code = selectedStandardForModal?.code;
          const targetIpevrTab =
            code === '4.1.2'
              ? 'UNSAFE_REPORTS'
              : code === '4.1.3'
                ? 'CHEMICALS_SGA'
                : code === '4.1.4'
                  ? 'HYGIENE'
                  : 'MATRIX';
          try {
            sessionStorage.setItem('agae_ipevr_subtab', targetIpevrTab);
            window.dispatchEvent(new CustomEvent('agae-ipevr-subtab', { detail: targetIpevrTab }));
          } catch {
            // ignore
          }
          setActiveTab('riesgos');
        }}
        onOpenControls={() => {
          const code = selectedStandardForModal?.code;
          if (code === '4.2.1' || code === '4.2.2') {
            try {
              sessionStorage.setItem('agae_ipevr_subtab', 'PREVENTION_CONTROLS');
              window.dispatchEvent(new CustomEvent('agae-ipevr-subtab', { detail: 'PREVENTION_CONTROLS' }));
            } catch {
              // ignore
            }
            setActiveTab('riesgos');
          } else if (code === '4.2.3') {
            setControlsInitialTab('high_risk');
            setActiveSubTab('INSPECTIONS');
          } else if (code === '4.2.4') {
            setActiveTab('inspecciones');
          } else if (code === '4.2.5') {
            setControlsInitialTab('maintenance');
            setActiveSubTab('INSPECTIONS');
          } else if (code === '4.2.6') {
            setControlsInitialTab('epp');
            setActiveSubTab('INSPECTIONS');
          } else {
            setControlsInitialTab('high_risk');
            setActiveSubTab('INSPECTIONS');
          }
        }}
        onOpenEmergency={() => setActiveSubTab('EMERGENCY')}
        onOpenVerification={() => setActiveSubTab('VERIFICATION')}
        onOpenImprovement={() => setActiveSubTab('IMPROVEMENT')}
        onOpenAnnualPlan={() => setActiveSubTab('ANNUAL_PLAN')}
      />

      {/* 4. Modal Add Hazard GTC 45 */}
      {showHazardModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleAddHazard} className="bg-slate-50 border border-slate-300 rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-bold text-slate-900">Identificar Nuevo Peligro (GTC 45)</h2>
              <button type="button" onClick={() => setShowHazardModal(false)} className="text-slate-600 hover:text-slate-900">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Proceso</label>
                  <input
                    type="text"
                    required
                    value={hProcess}
                    onChange={(e) => setHProcess(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Clasificación del Peligro</label>
                  <select
                    value={hClass}
                    onChange={(e) => setHClass(e.target.value as any)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="BIOMECANICO">Biomecánico</option>
                    <option value="CONDICIONES_SEGURIDAD">Condiciones de Seguridad</option>
                    <option value="FISICO">Físico (Ruido, Iluminación)</option>
                    <option value="QUIMICO">Químico</option>
                    <option value="PSICOSOCIAL">Psicosocial</option>
                    <option value="BIOLOGICO">Biológico</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Actividad Específica</label>
                <input
                  type="text"
                  required
                  value={hActivity}
                  onChange={(e) => setHActivity(e.target.value)}
                  placeholder="Ej: Mantenimiento preventivo de motores..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Descripción del Peligro y Fuente</label>
                <textarea
                  rows={2}
                  required
                  value={hDesc}
                  onChange={(e) => setHDesc(e.target.value)}
                  placeholder="Ej: Inhalación de vapores orgánicos..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Deficiencia (ND)</label>
                  <select
                    value={hDef}
                    onChange={(e) => setHDef(Number(e.target.value))}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value={2}>2 (Medio)</option>
                    <option value={6}>6 (Alto)</option>
                    <option value={10}>10 (Muy Alto)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Exposición (NE)</label>
                  <select
                    value={hExp}
                    onChange={(e) => setHExp(Number(e.target.value))}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value={1}>1 (Esporádica)</option>
                    <option value={2}>2 (Ocasional)</option>
                    <option value={3}>3 (Frecuente)</option>
                    <option value={4}>4 (Continua)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Consecuencia (NC)</label>
                  <select
                    value={hSev}
                    onChange={(e) => setHSev(Number(e.target.value))}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value={10}>10 (Leve)</option>
                    <option value={25}>25 (Grave)</option>
                    <option value={60}>60 (Muy Grave)</option>
                    <option value={100}>100 (Mortal)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Control de Ingeniería Propuesto</label>
                <input
                  type="text"
                  value={hEng}
                  onChange={(e) => setHEng(e.target.value)}
                  placeholder="Ej: Extractor focalizado de gases..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowHazardModal(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold"
              >
                Guardar en Matriz GTC 45
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Modal de Espacio de Trabajo por Proceso Integrado */}
      <SstProcessWorkspaceModal
        isOpen={Boolean(selectedProcessForWorkspace)}
        onClose={() => setSelectedProcessForWorkspace(null)}
        process={selectedProcessForWorkspace}
        onOpenTool={(toolKey) => {
          setSelectedProcessForWorkspace(null);
          const openIpevrTab = (tabName: string) => {
            try {
              sessionStorage.setItem('agae_ipevr_subtab', tabName);
              window.dispatchEvent(new CustomEvent('agae-ipevr-subtab', { detail: tabName }));
            } catch {
              // ignore
            }
            setActiveTab('riesgos');
          };

          if (toolKey === 'DOCUMENTATION') {
            setActiveTab('documentos');
          } else if (toolKey === 'IMPROVEMENT') {
            setActiveTab('acpm');
          } else if (toolKey === 'COMMUNICATION') {
            setActiveSubTab('COMMUNICATION');
          } else if (toolKey === 'MATRIX' || toolKey === 'MATRIX_GTC45') {
            openIpevrTab('MATRIX');
          } else if (toolKey === 'MATRIX_REPORTS') {
            openIpevrTab('UNSAFE_REPORTS');
          } else if (toolKey === 'MATRIX_SGA') {
            openIpevrTab('CHEMICALS_SGA');
          } else if (toolKey === 'MATRIX_HYGIENE') {
            openIpevrTab('HYGIENE');
          } else if (toolKey === 'MATRIX_CONTROLS') {
            openIpevrTab('PREVENTION_CONTROLS');
          } else if (toolKey === 'INSPECTIONS') {
            setActiveTab('inspecciones');
          } else if (toolKey === 'CONTROLS_PTS_423') {
            setControlsInitialTab('high_risk');
            setActiveSubTab('INSPECTIONS');
          } else if (toolKey === 'CONTROLS_MAINT_425') {
            setControlsInitialTab('maintenance');
            setActiveSubTab('INSPECTIONS');
          } else if (toolKey === 'CONTROLS_EPP_426') {
            setControlsInitialTab('epp');
            setActiveSubTab('INSPECTIONS');
          } else if (toolKey === 'HYGIENE_SANITATION') {
            setHygieneInitialSection('WATER');
            setActiveSubTab('HYGIENE_SANITATION');
          } else if (toolKey === 'TRAINING') {
            setActiveTab('capacitacion');
          } else if (toolKey === 'INTERNAL_AUDITS') {
            const detail = { sstSub: 'VERIFICATION', subView: 'audit', ts: Date.now() };
            try { sessionStorage.setItem('agae_doc_deeplink', JSON.stringify(detail)); } catch {}
            setActiveSubTab('VERIFICATION');
            setTimeout(() => window.dispatchEvent(new CustomEvent('agae-doc-deeplink', { detail })), 50);
          } else if (toolKey === 'MANAGEMENT_REVIEW') {
            const detail = { sstSub: 'VERIFICATION', subView: 'management_review', ts: Date.now() };
            try { sessionStorage.setItem('agae_doc_deeplink', JSON.stringify(detail)); } catch {}
            setActiveSubTab('VERIFICATION');
            setTimeout(() => window.dispatchEvent(new CustomEvent('agae-doc-deeplink', { detail })), 50);
          } else if (toolKey === 'VERIFICATION') {
            setActiveTab('indicadores');
          } else if (toolKey === 'PILA') {
            setActiveSubTab('PILA');
            setPilaModalType('GENERAL');
            setIsPilaModalOpen(true);
          } else {
            setActiveSubTab(toolKey as any);
          }
        }}
        onSelectStandardForDetail={(std) => {
          setSelectedProcessForWorkspace(null);
          setSelectedStandardForModal(std);
        }}
      />

      {/* Modal de Seguridad Social PILA (Estándares 1.1.4 y 1.1.5) */}
      <PilaSocialSecurityModal
        isOpen={isPilaModalOpen}
        onClose={() => setIsPilaModalOpen(false)}
        defaultPayrollType={pilaModalType}
      />
    </div>
  );
};
