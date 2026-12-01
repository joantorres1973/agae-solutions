'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  FileText,
  Target,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Calendar,
  Clock,
  UserCheck,
  Building,
  Award,
  TrendingUp,
  TrendingDown,
  Layers,
  ArrowRight,
  ExternalLink,
  Plus,
  Edit3,
  Save,
  Trash2,
  Printer,
  Download,
  Share2,
  History,
  Activity,
  BarChart3,
  Filter,
  Search,
  SlidersHorizontal,
  X,
  FileCheck,
  HelpCircle,
  Link as LinkIcon,
  RefreshCw,
  Sparkles,
  Eye,
  Pencil,
  User,
  Users,
  ChevronLeft,
  ChevronRight,
  MinusCircle,
  Info,
  Code2
} from 'lucide-react';
import { CompanyDocumentLogo } from '@/components/common/CompanyDocumentLogo';
import { UniversalSignatureModal } from '@/components/common/UniversalSignatureModal';
import { SstObjectivesLibrary, resolveObjectiveLifecycle } from './SstObjectivesLibrary';
import {
  SstPolicyDocument,
  SstPolicyCommitment,
  SstPolicyRevisionRecord,
  SstObjectiveItem,
  SstObjectiveFollowUp,
  SstObjectiveDeviationAction,
  SstObjectiveTargetCriteria,
  SstObjectiveFrequency,
  SstObjectiveStatus,
  AdditionalOrganizationalPolicy
} from '@/types/policy-objectives';
import { INITIAL_SST_OBJECTIVES, ADDITIONAL_POLICY_TEMPLATES } from '@/lib/policy-objectives-mock';

interface SstPolicyObjectivesModuleProps {
  initialTab?: 'POLICY' | 'OBJECTIVES';
  onNavigateToModule?: (tab: string, sstSub?: string) => void;
}

export const SstPolicyObjectivesModule: React.FC<SstPolicyObjectivesModuleProps> = ({
  initialTab = 'POLICY',
  onNavigateToModule
}) => {
  const {
    organization,
    workers,
    policyObjectivesState,
    updateSstPolicy,
    signSstPolicyLegalRep,
    addSstPolicyRevision,
    addSstObjective,
    updateSstObjective,
    updateObjectivesDocMeta,
    deleteSstObjective,
    addSstObjectiveFollowUp,
    addSstObjectiveDeviation,
    addFinding,
    showNotification,
    setActiveTab,
    setSstTargetSubTab,
    setSelectedIndicatorObjectiveCode
  } = useApp();

  const [activeTab, setActiveTabLocal] = useState<'POLICY' | 'OBJECTIVES'>(
    initialTab === 'OBJECTIVES' ? 'OBJECTIVES' : 'POLICY'
  );
  const [isInternalTraceabilityOpen, setIsInternalTraceabilityOpen] = useState(false);
  const [isPolicySignModalOpen, setIsPolicySignModalOpen] = useState(false);

  // Policy View/Edit states
  const [isEditingPolicy, setIsEditingPolicy] = useState(false);
  const [editedPolicy, setEditedPolicy] = useState<SstPolicyDocument>(policyObjectivesState.policy);
  const [isRevisionModalOpen, setIsRevisionModalOpen] = useState(false);
  const [revisionSummaryInput, setRevisionSummaryInput] = useState('');
  const [revisionConcept, setRevisionConcept] = useState<'RATIFICADA_SIN_CAMBIOS' | 'ACTUALIZADA_CON_CAMBIOS'>('RATIFICADA_SIN_CAMBIOS');

  // Additional Organizational Policy Modal states
  const [selectedPolicyViewId, setSelectedPolicyViewId] = useState<'MAIN' | 'ALL' | string>('ALL');
  const [isAdditionalPolicyModalOpen, setIsAdditionalPolicyModalOpen] = useState(false);

  React.useEffect(() => {
    if (initialTab === 'OBJECTIVES') {
      setActiveTabLocal('OBJECTIVES');
    } else if (initialTab === 'POLICY') {
      setActiveTabLocal('POLICY');
    }
  }, [initialTab]);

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

        if (data.code === 'PL-SGSST-IND-003' || data.subView === 'OBJECTIVES') {
          setActiveTabLocal('OBJECTIVES');
          return;
        }

        if (data.code === 'PO-SGSST-GEN-001' || data.subView === 'POLICY_MAIN') {
          setActiveTabLocal('POLICY');
          setIsEditingPolicy(false);
          setSelectedPolicyViewId('MAIN');
          return;
        }

        if (data.code === 'PO-SGSST-GEN-002' || data.subView === 'POLICY_SPA') {
          setActiveTabLocal('POLICY');
          setIsEditingPolicy(false);
          const currentAdd = policyObjectivesState.policy.additionalPolicies || [];
          const existingSpa = currentAdd.find(
            p =>
              p.code === 'PO-SGSST-GEN-002' ||
              p.code === 'POL-SPA-01' ||
              p.id === 'pol-add-spa-01' ||
              (p.title || '').toLowerCase().includes('alcohol')
          );
          if (existingSpa) {
            setSelectedPolicyViewId(existingSpa.id);
          } else {
            const spaPol: AdditionalOrganizationalPolicy = {
              ...ADDITIONAL_POLICY_TEMPLATES[0],
              id: 'pol-add-spa-01',
              code: 'PO-SGSST-GEN-002',
              issuedDate: policyObjectivesState.policy.issuedDate || new Date().toISOString().split('T')[0],
              signedByLegalRep: Boolean(policyObjectivesState.policy.signedByLegalRep),
              signedAt: policyObjectivesState.policy.signedAt || ''
            };
            const updatedAdd = [spaPol, ...currentAdd];
            setEditedPolicy(prev => ({ ...prev, additionalPolicies: updatedAdd }));
            updateSstPolicy({ additionalPolicies: updatedAdd });
            setSelectedPolicyViewId('pol-add-spa-01');
          }
          return;
        }

        if (data.subView === 'POLICY_CUSTOM' || (data.code && data.code.startsWith('PO-'))) {
          setActiveTabLocal('POLICY');
          setIsEditingPolicy(false);
          const currentAdd = policyObjectivesState.policy.additionalPolicies || [];
          const matched = currentAdd.find(
            p => p.id === data.policyId || p.code === data.code || p.title === data.title
          );
          if (matched) {
            setSelectedPolicyViewId(matched.id);
          }
        }
      } catch {
        // ignore
      }
    };

    applyDeepLink();

    const handleDocDeepLink = (e: Event) => {
      const custom = e as CustomEvent<any>;
      applyDeepLink(custom.detail);
    };
    window.addEventListener('agae-doc-deeplink', handleDocDeepLink);
    return () => window.removeEventListener('agae-doc-deeplink', handleDocDeepLink);
  }, [policyObjectivesState.policy.additionalPolicies]);
  const [editingAdditionalPolicyId, setEditingAdditionalPolicyId] = useState<string | null>(null);
  const [additionalPolicyForm, setAdditionalPolicyForm] = useState<{
    code: string;
    title: string;
    category: string;
    introduction: string;
    scope: string;
    declaration: string;
    commitments: SstPolicyCommitment[];
    closingStatement: string;
    legalReference: string;
    version: string;
    issuedDate: string;
    isActive: boolean;
  }>({
    code: 'POL-SST-02',
    title: '',
    category: 'Personalizada',
    introduction: 'En nuestra organización, la Gerencia General asume el liderazgo y compromiso formal para implementar y cumplir la presente directriz en todos sus procesos y centros de trabajo.',
    scope: 'Esta política aplica a todos los centros de trabajo de la compañía, sedes operativas, trabajadores directos, contratistas y visitantes sin excepción.',
    declaration: '',
    commitments: [
      {
        id: 'add-comp-01',
        code: 'COMP-01',
        title: 'Prevención y Control Operativo',
        description: 'Establecer y mantener controles preventivos eficaces en todos los procesos y niveles de la organización para garantizar el cumplimiento de esta política.',
        isMandatoryLegal: true,
        legalArticle: 'Decreto 1072 de 2015 y directriz organizacional',
        isActive: true
      },
      {
        id: 'add-comp-02',
        code: 'COMP-02',
        title: 'Cumplimiento Normativo y Mejora Continua',
        description: 'Cumplir con la legislación nacional vigente aplicable y promover la sensibilización, participación y mejora continua de todos los colaboradores.',
        isMandatoryLegal: false,
        legalArticle: 'Decreto 1072 de 2015 y Resolución 0312 de 2019',
        isActive: true
      }
    ],
    closingStatement: 'Para el cumplimiento de esta Política, la Gerencia General se compromete a destinar los recursos financieros, humanos, técnicos y físicos necesarios. Así mismo, será comunicada al COPASST / Vigía, divulgada a todos los trabajadores y revisada anualmente.',
    legalReference: 'DECRETO 1072 DE 2015 • RESOLUCIÓN 0312 DE 2019 • DIRECTRIZ ORGANIZACIONAL',
    version: '01',
    issuedDate: new Date().toISOString().split('T')[0],
    isActive: true
  });

  const handleOpenAddAdditionalPolicyModal = () => {
    const currentList = (isEditingPolicy ? editedPolicy.additionalPolicies : policyObjectivesState.policy.additionalPolicies) || [];
    const nextNum = String(currentList.length + 2).padStart(2, '0');
    setEditingAdditionalPolicyId(null);
    setAdditionalPolicyForm({
      code: `POL-SST-${nextNum}`,
      title: '',
      category: 'Personalizada',
      introduction: 'En nuestra organización, la Gerencia General asume el liderazgo y compromiso formal para implementar y cumplir la presente directriz en todos sus procesos y centros de trabajo.',
      scope: policyObjectivesState.policy.scope || 'Esta política aplica a todos los centros de trabajo de la compañía, sedes operativas, trabajadores directos, contratistas y visitantes sin excepción.',
      declaration: '',
      commitments: [
        {
          id: `add-comp-${Date.now()}-1`,
          code: 'COMP-01',
          title: 'Implementación y Control de Lineamientos',
          description: 'Adoptar y ejecutar las medidas preventivas y operativas necesarias para asegurar el cumplimiento estricto de esta política en todas las áreas.',
          isMandatoryLegal: true,
          legalArticle: 'Decreto 1072 de 2015 y directriz organizacional',
          isActive: true
        },
        {
          id: `add-comp-${Date.now()}-2`,
          code: 'COMP-02',
          title: 'Participación, Divulgación y Mejora Continua',
          description: 'Socializar y promover el cumplimiento de la presente política entre todos los trabajadores, contratistas y partes interesadas.',
          isMandatoryLegal: false,
          legalArticle: 'Decreto 1072 de 2015 Art. 2.2.4.6.5',
          isActive: true
        }
      ],
      closingStatement: policyObjectivesState.policy.closingStatement || 'Para el cumplimiento de esta Política, la Gerencia General se compromete a destinar los recursos financieros, humanos, técnicos y físicos necesarios. Así mismo, será comunicada al COPASST / Vigía y divulgada a todos los trabajadores.',
      legalReference: 'DECRETO 1072 DE 2015 • RESOLUCIÓN 0312 DE 2019 • DIRECTRIZ CORPORATIVA',
      version: '01',
      issuedDate: new Date().toISOString().split('T')[0],
      isActive: true
    });
    setIsAdditionalPolicyModalOpen(true);
  };

  const handleOpenEditAdditionalPolicyModal = (pol: AdditionalOrganizationalPolicy) => {
    setEditingAdditionalPolicyId(pol.id);
    const fallbackCommitments: SstPolicyCommitment[] =
      Array.isArray(pol.commitments) && pol.commitments.length > 0
        ? pol.commitments
        : [
          {
            id: `comp-${pol.id}-1`,
            code: 'COMP-01',
            title: pol.title,
            description: pol.declaration || 'Cumplir e implementar los lineamientos definidos en la presente política.',
            isMandatoryLegal: true,
            legalArticle: pol.legalReference || 'Decreto 1072 de 2015',
            isActive: true
          }
        ];
    setAdditionalPolicyForm({
      code: pol.code,
      title: pol.title,
      category: pol.category,
      introduction: pol.introduction || pol.declaration || policyObjectivesState.policy.introduction,
      scope: pol.scope,
      declaration: pol.declaration || pol.introduction || '',
      commitments: fallbackCommitments,
      closingStatement: pol.closingStatement || policyObjectivesState.policy.closingStatement,
      legalReference: pol.legalReference,
      version: pol.version,
      issuedDate: pol.issuedDate,
      isActive: pol.isActive
    });
    setIsAdditionalPolicyModalOpen(true);
  };

  const handleApplyAdditionalPolicyTemplate = (templateIndex: number) => {
    const tpl = ADDITIONAL_POLICY_TEMPLATES[templateIndex];
    if (!tpl) return;
    setAdditionalPolicyForm(prev => ({
      ...prev,
      code: tpl.code,
      title: tpl.title,
      category: tpl.category,
      introduction: tpl.introduction,
      scope: tpl.scope,
      declaration: tpl.declaration,
      commitments: tpl.commitments.map(c => ({ ...c, id: `${c.id}-${Date.now()}` })),
      closingStatement: tpl.closingStatement,
      legalReference: tpl.legalReference,
      version: tpl.version
    }));
  };

  const handleSaveAdditionalPolicyModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!additionalPolicyForm.title.trim() || !additionalPolicyForm.introduction.trim()) {
      showNotification('Complete el título y la introducción de la política adicional', 'warning');
      return;
    }
    const basePolicy = isEditingPolicy ? editedPolicy : policyObjectivesState.policy;
    const currentAdditional = basePolicy.additionalPolicies || [];
    const today = new Date().toISOString().split('T')[0];

    let updatedAdditional: AdditionalOrganizationalPolicy[];
    if (editingAdditionalPolicyId) {
      updatedAdditional = currentAdditional.map(p =>
        p.id === editingAdditionalPolicyId
          ? {
            ...p,
            code: additionalPolicyForm.code.trim(),
            title: additionalPolicyForm.title.trim(),
            category: additionalPolicyForm.category,
            introduction: additionalPolicyForm.introduction.trim(),
            scope: additionalPolicyForm.scope.trim(),
            declaration: additionalPolicyForm.introduction.trim(),
            commitments: additionalPolicyForm.commitments,
            closingStatement: additionalPolicyForm.closingStatement.trim(),
            legalReference: additionalPolicyForm.legalReference.trim(),
            version: additionalPolicyForm.version.trim() || '01',
            issuedDate: additionalPolicyForm.issuedDate,
            isActive: additionalPolicyForm.isActive
          }
          : p
      );
    } else {
      const newPol: AdditionalOrganizationalPolicy = {
        id: `add-pol-${Date.now()}`,
        code: additionalPolicyForm.code.trim() || `POL-SST-0${currentAdditional.length + 2}`,
        title: additionalPolicyForm.title.trim(),
        category: additionalPolicyForm.category,
        introduction: additionalPolicyForm.introduction.trim(),
        scope: additionalPolicyForm.scope.trim(),
        declaration: additionalPolicyForm.introduction.trim(),
        commitments: additionalPolicyForm.commitments,
        closingStatement: additionalPolicyForm.closingStatement.trim(),
        legalReference: additionalPolicyForm.legalReference.trim(),
        version: additionalPolicyForm.version.trim() || '01',
        issuedDate: additionalPolicyForm.issuedDate,
        lastRevisionDate: additionalPolicyForm.issuedDate || today,
        isActive: additionalPolicyForm.isActive,
        signedByLegalRep: basePolicy.signedByLegalRep,
        signedAt: basePolicy.signedByLegalRep ? basePolicy.signedAt || today : undefined,
        revisionHistory: [
          {
            id: `rev-add-${Date.now()}`,
            revisionNumber: additionalPolicyForm.version.trim() || '01',
            revisionDate: additionalPolicyForm.issuedDate || today,
            reviewedBy: `${basePolicy.legalRepName} & ${basePolicy.leaderSstName}`,
            role: 'Dirección & SST',
            changesSummary: `Emisión formal de la ${additionalPolicyForm.title.trim()} conforme al SG-SST.`,
            status: 'ACTUALIZADA_CON_CAMBIOS'
          }
        ]
      };
      updatedAdditional = [...currentAdditional, newPol];
    }

    const updatedPolicyDoc: SstPolicyDocument = {
      ...basePolicy,
      additionalPolicies: updatedAdditional
    };

    setEditedPolicy(updatedPolicyDoc);
    updateSstPolicy({ additionalPolicies: updatedAdditional });
    setIsAdditionalPolicyModalOpen(false);
    showNotification(
      editingAdditionalPolicyId
        ? 'Política adicional actualizada exitosamente'
        : 'Nueva política organizacional agregada exitosamente con formato institucional',
      'success'
    );
  };

  const handleDeleteAdditionalPolicy = (policyId: string) => {
    const basePolicy = isEditingPolicy ? editedPolicy : policyObjectivesState.policy;
    const updatedAdditional = (basePolicy.additionalPolicies || []).filter(p => p.id !== policyId);
    setEditedPolicy({ ...basePolicy, additionalPolicies: updatedAdditional });
    updateSstPolicy({ additionalPolicies: updatedAdditional });
    showNotification('Política adicional eliminada', 'info');
  };

  const handleSignSingleAdditionalPolicy = (policyId: string) => {
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const basePolicy = isEditingPolicy ? editedPolicy : policyObjectivesState.policy;
    const updatedAdditional = (basePolicy.additionalPolicies || []).map(p =>
      p.id === policyId ? { ...p, signedByLegalRep: true, signedAt: now } : p
    );
    setEditedPolicy({ ...basePolicy, additionalPolicies: updatedAdditional });
    updateSstPolicy({ additionalPolicies: updatedAdditional });
    showNotification('Política adicional firmada por el Representante Legal', 'success');
  };

  const handleAddCustomCommitment = () => {
    const nextNum = String(editedPolicy.commitments.length + 1).padStart(2, '0');
    const newComp: SstPolicyCommitment = {
      id: `comp-custom-${Date.now()}`,
      code: `COMP-${nextNum}`,
      title: 'Nueva Directriz / Política Específica a Cumplir',
      description: 'Describa el compromiso o política específica que la organización desea implementar y cumplir dentro del SG-SST...',
      isMandatoryLegal: false,
      legalArticle: 'Directriz voluntaria organizacional / Decreto 1072 de 2015',
      isActive: true
    };
    setEditedPolicy({
      ...editedPolicy,
      commitments: [...editedPolicy.commitments, newComp]
    });
    showNotification(`Compromiso ${newComp.code} agregado al configurador`, 'info');
  };

  const handleRemoveCustomCommitment = (compId: string) => {
    setEditedPolicy({
      ...editedPolicy,
      commitments: editedPolicy.commitments.filter(c => c.id !== compId)
    });
  };

  // Objectives Filters & Search
  const [objSearchQuery, setObjSearchQuery] = useState('');
  const [objCommitmentFilter, setObjCommitmentFilter] = useState('ALL');
  const [objStatusFilter, setObjStatusFilter] = useState('ALL');
  const [objFrequencyFilter, setObjFrequencyFilter] = useState('ALL');
  const [objResponsibleFilter, setObjResponsibleFilter] = useState('ALL');
  const [showInfoAlert, setShowInfoAlert] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [viewingObjectiveDetail, setViewingObjectiveDetail] = useState<SstObjectiveItem | null>(null);

  // Objectives Modals
  const [isNewObjectiveModalOpen, setIsNewObjectiveModalOpen] = useState(false);
  const [editingObjective, setEditingObjective] = useState<SstObjectiveItem | null>(null);
  const [selectedObjectiveForFollowUp, setSelectedObjectiveForFollowUp] = useState<SstObjectiveItem | null>(null);
  const [selectedObjectiveForDeviation, setSelectedObjectiveForDeviation] = useState<SstObjectiveItem | null>(null);
  const [selectedObjectiveForHistory, setSelectedObjectiveForHistory] = useState<SstObjectiveItem | null>(null);

  // Navegación fluida a módulo fuente
  const handleNavigateToSource = (moduleKey: string) => {
    const sstSubMap: Record<string, string> = {
      ATEL: 'ATEL',
      TRAINING: 'TRAINING',
      LEGAL_MATRIX: 'LEGAL_MATRIX',
      IMPROVEMENT: 'IMPROVEMENT',
      ANNUAL_PLAN: 'ANNUAL_PLAN',
      CCL: 'CCL',
      INSPECTIONS: 'INSPECTIONS',
      VERIFICATION: 'VERIFICATION',
      INDICATORS: 'VERIFICATION',
      COMMITTEES: 'COMMITTEES',
      MATRIX: 'MATRIX',
      HEALTH: 'HEALTH',
      EMERGENCY: 'EMERGENCY',
      DOCUMENTATION: 'DOCUMENTATION'
    };

    const targetSub = sstSubMap[moduleKey];
    if (targetSub) {
      if (onNavigateToModule) {
        onNavigateToModule('sst', targetSub);
      } else {
        setSstTargetSubTab(targetSub);
        setActiveTab('sst');
      }
      showNotification(`Navegando a módulo fuente: ${moduleKey}`);
    } else if (moduleKey === 'acpm' || moduleKey === 'IMPROVEMENT') {
      if (onNavigateToModule) onNavigateToModule('acpm');
      else setActiveTab('acpm');
    }
  };

  // Sincronización instantánea de métrica
  const handleSyncObjective = (obj: SstObjectiveItem) => {
    if (!obj.sourceModule) return;
    showNotification(`Sincronizando métrica en tiempo real desde ${obj.sourceModule.moduleName}...`, 'info');
    setTimeout(() => {
      showNotification(`✓ Métrica sincronizada exitosamente: ${obj.sourceModule?.metricName} (${obj.sourceModule?.lastSyncValue ?? obj.targetValue} ${obj.targetUnit})`, 'success');
    }, 350);
  };

  const { defaultSstLeader, defaultSstLeaderNameOnly, sanitizeResponsible } = useMasterWorkerDefaults();

  // Form State: New / Edit Objective
  const [objectiveFormData, setObjectiveFormData] = useState<{
    code: string;
    name: string;
    description: string;
    targetDescription?: string;
    policyCommitmentId: string;
    responsible: string;
    period: string;
    baseline: string;
    targetValue: number;
    targetUnit: string;
    targetDeadline: string;
    targetCriteria: SstObjectiveTargetCriteria;
    rangeMin: number;
    rangeMax: number;
    frequency: SstObjectiveFrequency;
    observations: string;
    relatedPrograms: string[];
    indicatorName: string;
    indicatorType: 'ESTRUCTURA' | 'PROCESO' | 'RESULTADO';
    indicatorFormula: string;
    indicatorTarget: string;
    sourceModuleKey: string;
  }>({
    code: `OBJ-0${policyObjectivesState.objectives.length + 1}`,
    name: '',
    description: '',
    targetDescription: '',
    policyCommitmentId: policyObjectivesState.policy.commitments[0]?.id || 'comp-01',
    responsible: defaultSstLeader,
    period: '2026',
    baseline: '',
    targetValue: 90,
    targetUnit: '%',
    targetDeadline: '2026-12-31',
    targetCriteria: 'SUPERAR_VALOR',
    rangeMin: 80,
    rangeMax: 100,
    frequency: 'TRIMESTRAL',
    observations: '',
    relatedPrograms: ['Plan Anual de Trabajo', 'Capacitación SST'],
    indicatorName: '',
    indicatorType: 'PROCESO',
    indicatorFormula: '',
    indicatorTarget: '',
    sourceModuleKey: 'ANNUAL_PLAN'
  });

  // Form State: Follow-Up
  const [followUpFormData, setFollowUpFormData] = useState({
    periodEvaluated: 'Q1 2026 (Ene - Mar)',
    evaluatedAt: new Date().toISOString().split('T')[0],
    actualValue: 0,
    observations: '',
    evidenceTitle: '',
    responsibleName: defaultSstLeaderNameOnly
  });

  // Form State: Deviation
  const [deviationFormData, setDeviationFormData] = useState({
    period: 'Q1 2026',
    deviationAnalysis: '',
    rootCause: '',
    requiredAction: '',
    responsible: defaultSstLeader,
    deadline: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    sendToAcpm: true
  });

  // Calculate annual review status
  const annualReviewStatus = useMemo(() => {
    const lastRev = new Date(policyObjectivesState.policy.lastRevisionDate);
    const deadline = new Date(policyObjectivesState.policy.nextRevisionDeadline);
    const today = new Date();
    const diffDays = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 3600 * 24));

    return {
      isExpired: diffDays < 0,
      isNearExpiry: diffDays >= 0 && diffDays <= 45,
      daysRemaining: diffDays,
      deadlineFormatted: policyObjectivesState.policy.nextRevisionDeadline
    };
  }, [policyObjectivesState.policy.lastRevisionDate, policyObjectivesState.policy.nextRevisionDeadline]);

  // Mandatory commitments validation (Dec 1072 Art. 2.2.4.6.6)
  const mandatoryCommitmentsCheck = useMemo(() => {
    const mandatory = policyObjectivesState.policy.commitments.filter(c => c.isMandatoryLegal);
    const hasPeligros = mandatory.some(c => c.id === 'comp-01' && c.isActive);
    const hasProteccion = mandatory.some(c => c.id === 'comp-02' && c.isActive);
    const hasNorma = mandatory.some(c => c.id === 'comp-03' && c.isActive);
    return {
      hasPeligros,
      hasProteccion,
      hasNorma,
      allMet: hasPeligros && hasProteccion && hasNorma
    };
  }, [policyObjectivesState.policy.commitments]);

  // Statistics & KPIs of Objectives
  const stats = useMemo(() => {
    const total = policyObjectivesState.objectives.length;
    const fulfilled = policyObjectivesState.objectives.filter(o => o.status === 'CUMPLIDO' || o.status === 'EN_CUMPLIMIENTO').length;
    const atRisk = policyObjectivesState.objectives.filter(o => o.status === 'EN_RIESGO').length;
    const failed = policyObjectivesState.objectives.filter(o => o.status === 'INCUMPLIDO').length;

    // Average progress
    let sumProgress = 0;
    let countWithFollowUp = 0;
    policyObjectivesState.objectives.forEach(o => {
      if (o.followUps.length > 0) {
        sumProgress += o.followUps[0].progressPercentage;
        countWithFollowUp++;
      }
    });
    const avgProgress = countWithFollowUp > 0 ? Math.round(sumProgress / countWithFollowUp) : 0;

    // Policy commitments coverage
    const coveredCommitments = new Set(policyObjectivesState.objectives.map(o => o.policyCommitmentId)).size;
    const totalActiveCommitments = policyObjectivesState.policy.commitments.filter(c => c.isActive).length;

    return {
      total,
      fulfilled,
      atRisk,
      failed,
      avgProgress,
      coveredCommitments,
      totalActiveCommitments,
      coverageRate: totalActiveCommitments > 0 ? Math.round((coveredCommitments / totalActiveCommitments) * 100) : 100
    };
  }, [policyObjectivesState.objectives, policyObjectivesState.policy.commitments]);

  // Distinct responsibles for filtering
  const availableResponsibles = useMemo(() => {
    const set = new Set<string>();
    policyObjectivesState.objectives.forEach(o => {
      if (o.responsible && o.responsible.trim()) {
        set.add(o.responsible.trim());
      }
    });
    return Array.from(set);
  }, [policyObjectivesState.objectives]);

  // Filtered Objectives List
  const filteredObjectives = useMemo(() => {
    return policyObjectivesState.objectives.filter(obj => {
      const matchCommitment = objCommitmentFilter === 'ALL' || obj.policyCommitmentId === objCommitmentFilter;
      const matchStatus = objStatusFilter === 'ALL' || obj.status === objStatusFilter;
      const matchFrequency = objFrequencyFilter === 'ALL' || obj.frequency === objFrequencyFilter;
      const matchResponsible = objResponsibleFilter === 'ALL' || obj.responsible === objResponsibleFilter;
      const query = objSearchQuery.trim().toLowerCase();
      const matchSearch = query === '' ||
        (obj.code || '').toLowerCase().includes(query) ||
        (obj.name || '').toLowerCase().includes(query) ||
        (obj.description || '').toLowerCase().includes(query) ||
        (obj.responsible || '').toLowerCase().includes(query) ||
        (obj.targetDescription && (obj.targetDescription || '').toLowerCase().includes(query));
      return matchCommitment && matchStatus && matchFrequency && matchResponsible && matchSearch;
    });
  }, [policyObjectivesState.objectives, objCommitmentFilter, objStatusFilter, objFrequencyFilter, objResponsibleFilter, objSearchQuery]);

  const totalPages = Math.ceil(filteredObjectives.length / pageSize) || 1;
  const paginatedObjectives = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredObjectives.slice(startIndex, startIndex + pageSize);
  }, [filteredObjectives, currentPage, pageSize]);

  // Visual badge helpers matching reference design
  const getCodeBadgeClass = (code: string, index: number) => {
    const normalized = code.toUpperCase();
    if (normalized.includes('01')) return 'bg-teal-50 text-teal-700 border-teal-200';
    if (normalized.includes('02')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (normalized.includes('03')) return 'bg-amber-50 text-amber-700 border-amber-200';
    if (normalized.includes('04')) return 'bg-sky-50 text-sky-700 border-sky-200';
    if (normalized.includes('05')) return 'bg-purple-50 text-purple-700 border-purple-200';
    const fallbackPalette = [
      'bg-teal-50 text-teal-700 border-teal-200',
      'bg-emerald-50 text-emerald-700 border-emerald-200',
      'bg-amber-50 text-amber-700 border-amber-200',
      'bg-sky-50 text-sky-700 border-sky-200',
      'bg-purple-50 text-purple-700 border-purple-200'
    ];
    return fallbackPalette[index % fallbackPalette.length];
  };

  const renderStatusBadge = (status: SstObjectiveStatus) => {
    switch (status) {
      case 'EN_AVANCE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 fill-emerald-100" />
            En avance
          </span>
        );
      case 'CUMPLIDO':
      case 'EN_CUMPLIMIENTO':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 fill-emerald-100" />
            Cumplido
          </span>
        );
      case 'EN_PROCESO':
      case 'ACTIVO':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            En proceso
          </span>
        );
      case 'EN_RIESGO':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            En riesgo
          </span>
        );
      case 'SIN_INICIAR':
      case 'INCUMPLIDO':
      case 'SIN_SEGUIMIENTO':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <MinusCircle className="w-3.5 h-3.5 text-slate-500" />
            Sin iniciar
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <MinusCircle className="w-3.5 h-3.5 text-slate-500" />
            {status}
          </span>
        );
    }
  };

  const isTeamResponsible = (resp: string) => {
    const lower = resp.toLowerCase();
    return lower.includes('comité') || lower.includes('copasst') || lower.includes('equipo') || lower.includes('área');
  };

  // Open modal to create objective
  const handleOpenCreateObjective = () => {
    setEditingObjective(null);
    setObjectiveFormData({
      code: `OBJ-0${policyObjectivesState.objectives.length + 1}`,
      name: '',
      description: '',
      targetDescription: '',
      policyCommitmentId: policyObjectivesState.policy.commitments[0]?.id || 'comp-01',
      responsible: 'Líder SG-SST',
      period: '2026',
      baseline: '',
      targetValue: 90,
      targetUnit: '%',
      targetDeadline: '2026-12-31',
      targetCriteria: 'SUPERAR_VALOR',
      rangeMin: 80,
      rangeMax: 100,
      frequency: 'TRIMESTRAL',
      observations: '',
      relatedPrograms: ['Plan Anual de Trabajo', 'Capacitación SST'],
      indicatorName: '',
      indicatorType: 'PROCESO',
      indicatorFormula: '',
      indicatorTarget: '',
      sourceModuleKey: 'ANNUAL_PLAN'
    });
    setIsNewObjectiveModalOpen(true);
  };

  // Open modal to edit objective
  const handleOpenEditObjective = (obj: SstObjectiveItem) => {
    setEditingObjective(obj);
    setObjectiveFormData({
      code: obj.code,
      name: obj.name,
      description: obj.description,
      targetDescription: obj.targetDescription || '',
      policyCommitmentId: obj.policyCommitmentId,
      responsible: obj.responsible,
      period: obj.period,
      baseline: obj.baseline,
      targetValue: obj.targetValue,
      targetUnit: obj.targetUnit,
      targetDeadline: obj.targetDeadline,
      targetCriteria: obj.targetCriteria,
      rangeMin: obj.rangeMin ?? 80,
      rangeMax: obj.rangeMax ?? 100,
      frequency: obj.frequency,
      observations: obj.observations,
      relatedPrograms: obj.relatedPrograms,
      indicatorName: obj.indicators[0]?.name || '',
      indicatorType: obj.indicators[0]?.type || 'PROCESO',
      indicatorFormula: obj.indicators[0]?.formula || '',
      indicatorTarget: obj.indicators[0]?.target || '',
      sourceModuleKey: obj.sourceModule?.moduleKey || 'NONE'
    });
    setIsNewObjectiveModalOpen(true);
  };

  // Save objective (Create or Update)
  const handleSaveObjective = (e: React.FormEvent) => {
    e.preventDefault();
    const commitment = policyObjectivesState.policy.commitments.find(c => c.id === objectiveFormData.policyCommitmentId);
    const additionalPol = (policyObjectivesState.policy.additionalPolicies || []).find(p => p.id === objectiveFormData.policyCommitmentId);
    const commitmentTitle = commitment
      ? `${commitment.title} (${commitment.code})`
      : additionalPol
        ? `${additionalPol.title} (${additionalPol.code})`
        : 'Compromiso de Política';

    const SOURCE_CATALOG: Record<string, { moduleName: string; metricName: string; defaultUnit: string }> = {
      ANNUAL_PLAN: { moduleName: 'Plan Anual de Trabajo en SST (Estándar 2.1.4)', metricName: 'Porcentaje de Ejecución del Cronograma PAT', defaultUnit: '%' },
      ATEL: { moduleName: 'Módulo ATEL & Estadísticas (Estándar 3.2.1)', metricName: 'Tasa de Accidentalidad Consolidada (IF)', defaultUnit: 'Tasa' },
      TRAINING: { moduleName: 'Módulo de Capacitación y Aula Virtual (Estándar 1.2.1)', metricName: 'Porcentaje de Cobertura y Asistencia Acumulada', defaultUnit: '%' },
      LEGAL_MATRIX: { moduleName: 'Matriz de Requisitos Legales (Estándar 2.7.1)', metricName: 'Porcentaje de Cumplimiento Normativo', defaultUnit: '%' },
      IMPROVEMENT: { moduleName: 'Módulo de Mejora Continna & ACPM (Estándar 7.1.1)', metricName: 'Porcentaje de Cierre Oportuno de Acciones ACPM', defaultUnit: '%' },
      CCL: { moduleName: 'Comité de Convivencia Laboral (Res. 3461/2025)', metricName: 'Porcentaje de Casos Gestionados en Términos', defaultUnit: '%' },
      INSPECTIONS: { moduleName: 'Inspecciones y Verificaciones (Estándar 4.1.1)', metricName: 'Porcentaje de Inspecciones Planeadas Ejecutadas', defaultUnit: '%' }
    };

    let sourceModuleObj = undefined;
    if (objectiveFormData.sourceModuleKey && objectiveFormData.sourceModuleKey !== 'NONE') {
      const meta = SOURCE_CATALOG[objectiveFormData.sourceModuleKey];
      if (meta) {
        sourceModuleObj = {
          moduleKey: objectiveFormData.sourceModuleKey,
          moduleName: meta.moduleName,
          metricName: meta.metricName,
          autoFed: true,
          lastSyncValue: Number(objectiveFormData.targetValue),
          syncNote: `Métrica sincronizada automáticamente desde ${meta.moduleName} para evitar duplicidad con la batería de indicadores.`
        };
      }
    }

    const indicators = objectiveFormData.indicatorName.trim() ? [
      {
        id: `ind-${Date.now()}`,
        name: objectiveFormData.indicatorName.trim(),
        type: objectiveFormData.indicatorType,
        formula: objectiveFormData.indicatorFormula.trim() || 'Calculado periódicamente según ficha técnica',
        target: objectiveFormData.indicatorTarget.trim() || `${objectiveFormData.targetValue} ${objectiveFormData.targetUnit}`
      }
    ] : [];

    if (editingObjective) {
      updateSstObjective(editingObjective.id, {
        code: objectiveFormData.code,
        name: objectiveFormData.name,
        description: objectiveFormData.description,
        targetDescription: objectiveFormData.targetDescription || undefined,
        policyCommitmentId: objectiveFormData.policyCommitmentId,
        policyCommitmentTitle: commitmentTitle,
        responsible: objectiveFormData.responsible,
        period: objectiveFormData.period,
        baseline: objectiveFormData.baseline,
        targetValue: Number(objectiveFormData.targetValue),
        targetUnit: objectiveFormData.targetUnit,
        targetDeadline: objectiveFormData.targetDeadline,
        targetCriteria: objectiveFormData.targetCriteria,
        rangeMin: Number(objectiveFormData.rangeMin),
        rangeMax: Number(objectiveFormData.rangeMax),
        frequency: objectiveFormData.frequency,
        observations: objectiveFormData.observations,
        relatedPrograms: objectiveFormData.relatedPrograms,
        sourceModule: sourceModuleObj ?? editingObjective.sourceModule,
        indicators: indicators.length > 0 ? indicators : editingObjective.indicators
      });
    } else {
      addSstObjective({
        code: objectiveFormData.code,
        name: objectiveFormData.name,
        description: objectiveFormData.description,
        targetDescription: objectiveFormData.targetDescription || undefined,
        policyCommitmentId: objectiveFormData.policyCommitmentId,
        policyCommitmentTitle: commitmentTitle,
        responsible: objectiveFormData.responsible,
        period: objectiveFormData.period,
        baseline: objectiveFormData.baseline,
        targetValue: Number(objectiveFormData.targetValue),
        targetUnit: objectiveFormData.targetUnit,
        targetDeadline: objectiveFormData.targetDeadline,
        targetCriteria: objectiveFormData.targetCriteria,
        rangeMin: Number(objectiveFormData.rangeMin),
        rangeMax: Number(objectiveFormData.rangeMax),
        frequency: objectiveFormData.frequency,
        status: 'ACTIVO',
        observations: objectiveFormData.observations,
        sourceModule: sourceModuleObj,
        indicators: indicators.length > 0 ? indicators : [
          {
            id: `ind-${Date.now()}`,
            name: `Índice de cumplimiento de ${objectiveFormData.name}`,
            type: 'PROCESO',
            formula: '(Resultado obtenido / Meta esperada) * 100',
            target: `${objectiveFormData.targetValue} ${objectiveFormData.targetUnit}`
          }
        ],
        relatedPrograms: objectiveFormData.relatedPrograms
      });
    }

    setIsNewObjectiveModalOpen(false);
  };

  // Submit Follow-Up
  const handleSubmitFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedObjectiveForFollowUp) return;

    const actual = Number(followUpFormData.actualValue);
    const target = selectedObjectiveForFollowUp.targetValue;
    let progress = 0;

    if (selectedObjectiveForFollowUp.targetCriteria === 'SUPERAR_VALOR') {
      progress = target > 0 ? Math.round((actual / target) * 100) : 100;
    } else if (selectedObjectiveForFollowUp.targetCriteria === 'MANTENER_DEBAJO') {
      progress = actual <= target ? 100 : Math.max(0, Math.round((target / actual) * 100));
    } else {
      progress = 90;
    }

    let calculatedStatus: SstObjectiveStatus = 'EN_CUMPLIMIENTO';
    if (progress >= 100) calculatedStatus = 'CUMPLIDO';
    else if (progress >= 80) calculatedStatus = 'EN_CUMPLIMIENTO';
    else calculatedStatus = 'EN_RIESGO';

    addSstObjectiveFollowUp(selectedObjectiveForFollowUp.id, {
      periodEvaluated: followUpFormData.periodEvaluated,
      evaluatedAt: followUpFormData.evaluatedAt,
      actualValue: actual,
      targetExpected: target,
      progressPercentage: progress,
      calculatedStatus,
      observations: followUpFormData.observations,
      evidenceTitle: followUpFormData.evidenceTitle || 'Reporte de Seguimiento Periódico',
      responsibleName: followUpFormData.responsibleName
    });

    setSelectedObjectiveForFollowUp(null);
  };

  // Submit Deviation & ACPM
  const handleSubmitDeviation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedObjectiveForDeviation) return;

    addSstObjectiveDeviation(
      selectedObjectiveForDeviation.id,
      {
        period: deviationFormData.period,
        deviationAnalysis: deviationFormData.deviationAnalysis,
        rootCause: deviationFormData.rootCause,
        requiredAction: deviationFormData.requiredAction,
        responsible: deviationFormData.responsible,
        deadline: deviationFormData.deadline,
        sentToAcpm: deviationFormData.sendToAcpm
      },
      deviationFormData.sendToAcpm
    );

    setSelectedObjectiveForDeviation(null);
  };

  // Save Policy edits
  const handleSavePolicyEdits = (e: React.FormEvent) => {
    e.preventDefault();
    updateSstPolicy(editedPolicy);
    setIsEditingPolicy(false);
    showNotification('Política de SST actualizada exitosamente', 'success');
  };

  // Submit annual review registration
  const handleSubmitRevision = (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().split('T')[0];
    const nextVer = (parseInt(policyObjectivesState.policy.version, 10) + 1).toString().padStart(2, '0');

    addSstPolicyRevision({
      revisionNumber: nextVer,
      revisionDate: today,
      reviewedBy: policyObjectivesState.policy.legalRepName,
      role: 'Representante Legal / Gerencia General',
      changesSummary: revisionSummaryInput || 'Revisión anual obligatoria reglamentaria ratificada conforme al Decreto 1072 de 2015.',
      status: revisionConcept
    });

    setIsRevisionModalOpen(false);
    setRevisionSummaryInput('');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">

      {/* ============================================================== */}
      {/* 1. HEADER DEL MÓDULO & MARCO NORMATIVO 2.1.1 Y 2.1.2 */}
      {/* ============================================================== */}
      <div className="glass-card p-5 rounded-2xl flex flex-col gap-4 border border-teal-200/80 bg-gradient-to-br from-white via-teal-50/20 to-slate-50">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="p-3 rounded-2xl bg-teal-700 text-white shadow-md shadow-teal-700/20 shrink-0">
              <Target className="w-7 h-7" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-black text-slate-900 tracking-tight">
                  Política y Objetivos del SG-SST
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200 uppercase tracking-wide">
                  Estándares 2.1.1 y 2.1.2
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Gestión, firma gerencial y seguimiento anual de la política y objetivos del SG-SST.
              </p>
            </div>
          </div>

          {/* Selector de Pestañas del Módulo (Estándares oficiales para el cliente) */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl shrink-0 self-start lg:self-center">
            <button
              onClick={() => setActiveTabLocal('POLICY')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${activeTab === 'POLICY'
                ? 'bg-teal-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>2.1.1 Política de SST (Directriz & Firmas)</span>
            </button>

            <button
              onClick={() => setActiveTabLocal('OBJECTIVES')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${activeTab === 'OBJECTIVES'
                ? 'bg-teal-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>2.1.2 Objetivos del SG-SST ({policyObjectivesState.objectives.filter(o => resolveObjectiveLifecycle(o) !== 'INACTIVO').length})</span>
            </button>

            {/* Herramienta interna de software para auditoría de arquitectura relacional (No visible como pestaña cliente) */}
            <button
              type="button"
              onClick={() => setIsInternalTraceabilityOpen(true)}
              className="p-1.5 text-slate-400 hover:text-teal-700 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
              title="Herramienta de software: Ver matriz de trazabilidad técnica interna (Dec. 1072)"
            >
              <Code2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Banner de Validación Normativa y Revisión Anual */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-teal-100 text-xs">
          {/* Card 1: Estado de la Política */}
          <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Estado Política 2.1.1:</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`w-2 h-2 rounded-full ${policyObjectivesState.policy.signedByLegalRep ? 'bg-emerald-500' : 'bg-amber-500'
                  }`} />
                <span className="font-black text-slate-900">
                  {policyObjectivesState.policy.signedByLegalRep ? 'Aprobada & Firmada' : 'En Revisión'} (v{policyObjectivesState.policy.version})
                </span>
              </div>
            </div>
            <span className="text-[10px] text-slate-500 font-mono">
              Firmada: {policyObjectivesState.policy.signedAt?.split(' ')[0] || 'Pendiente'}
            </span>
          </div>

          {/* Card 2: Revisión Anual Obligatoria (Dec 1072 Art 2.2.4.6.7) */}
          <div className={`p-3 rounded-xl border flex items-center justify-between ${annualReviewStatus.isExpired
            ? 'bg-rose-50 border-rose-300 text-rose-900'
            : annualReviewStatus.isNearExpiry
              ? 'bg-amber-50 border-amber-300 text-amber-900'
              : 'bg-emerald-50/50 border-emerald-200 text-emerald-950'
            }`}>
            <div>
              <span className="text-[10px] font-bold uppercase block">Revisión Anual Obligatoria:</span>
              <span className="font-black block mt-0.5">
                {annualReviewStatus.isExpired
                  ? 'Vencida (> 1 año)'
                  : `Vigente (${annualReviewStatus.daysRemaining} días restantes)`}
              </span>
            </div>
            <span className="text-[10px] font-mono font-bold">
              Plazo: {annualReviewStatus.deadlineFormatted}
            </span>
          </div>

          {/* Card 3: Objetivos Estratégicos 2.1.2 */}
          <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Objetivos del SG-SST (2.1.2):</span>
              <span className="font-black text-slate-900 block mt-0.5">
                {policyObjectivesState.objectives.filter(o => resolveObjectiveLifecycle(o) === 'VIGENTE').length} objetivos vigentes • Vigencia {policyObjectivesState.objectivesDocMeta?.vigencia || new Date().getFullYear()}
              </span>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-black bg-teal-100 text-teal-800 border border-teal-200">
              Alineados a Política
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* PESTAÑA 1: POLÍTICA DEL SG-SST (ESTÁNDAR 2.1.1) */}
      {/* ============================================================== */}
      {activeTab === 'POLICY' && (
        <div className="space-y-6">
          {/* Barra de Acciones de la Política */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-lg bg-teal-100 text-teal-800">
                <FileCheck className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-black text-xs text-slate-900 uppercase">
                  Gestión y Gobernanza de la Política de SST
                </h3>
                <p className="text-[11px] text-slate-500">
                  Flujo de creación por Líder SST, firma del Representante Legal e historial de revisiones anuales.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleOpenAddAdditionalPolicyModal}
                className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Otra Política</span>
              </button>

              <button
                onClick={() => {
                  setEditedPolicy(policyObjectivesState.policy);
                  setIsEditingPolicy(!isEditingPolicy);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 border cursor-pointer ${isEditingPolicy
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                  }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isEditingPolicy ? 'Cancelar Edición' : 'Editar Parámetros & Compromisos'}</span>
              </button>

              <button
                onClick={() => setIsRevisionModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold border border-slate-300 transition-all flex items-center gap-1.5"
              >
                <History className="w-3.5 h-3.5 text-teal-700" />
                <span>Registrar Revisión Anual</span>
              </button>

              {!policyObjectivesState.policy.signedByLegalRep && (
                <>
                  <button
                    onClick={() => setIsPolicySignModalOpen(true)}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Firmar como Representante Legal</span>
                  </button>
                  <UniversalSignatureModal
                    isOpen={isPolicySignModalOpen}
                    title="Firma de Política de SST (Estándar 2.1.1)"
                    signerName={policyObjectivesState.policy.legalRepName || 'Representante Legal'}
                    signerRole="Representante Legal / Alta Dirección"
                    docKey={`policy_${organization?.nit || 'default'}_v${policyObjectivesState.policy.version}`}
                    onClose={() => setIsPolicySignModalOpen(false)}
                    onConfirmDigital={() => signSstPolicyLegalRep()}
                    onDownloadForPhysical={() => {
                      document.body.classList.add('printing-policy-mode');
                      window.print();
                      setTimeout(() => document.body.classList.remove('printing-policy-mode'), 500);
                    }}
                    onConfirmPhysical={() => signSstPolicyLegalRep()}
                  />
                </>
              )}

              <button
                onClick={() => {
                  document.body.classList.add('printing-policy-mode');
                  window.print();
                  const cleanup = () => {
                    document.body.classList.remove('printing-policy-mode');
                    window.removeEventListener('afterprint', cleanup);
                  };
                  window.addEventListener('afterprint', cleanup);
                  setTimeout(cleanup, 2000);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir / Guardar PDF</span>
              </button>
            </div>
          </div>

          {/* MODO EDITOR DE PARÁMETROS DE LA POLÍTICA */}
          {isEditingPolicy ? (
            <form onSubmit={handleSavePolicyEdits} className="glass-card p-6 rounded-2xl border border-amber-300 bg-amber-50/20 space-y-5 text-xs animate-in fade-in">
              <div className="flex items-center gap-2 p-3 bg-amber-100/70 border border-amber-300 rounded-xl text-amber-950">
                <Edit3 className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  <strong>Configurador Interactivo de la Política:</strong> Permite personalizar la declaración institucional, centros de trabajo y compromisos organizacionales. El sistema le recuerda los 3 compromisos mínimos obligatorios fijados por el Decreto 1072 de 2015.
                </span>
              </div>

              {/* Razón Social y Centros */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Empresa / Razón Social</label>
                  <input
                    type="text"
                    required
                    value={editedPolicy.companyName}
                    onChange={(e) => setEditedPolicy({ ...editedPolicy, companyName: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">NIT</label>
                  <input
                    type="text"
                    required
                    value={editedPolicy.nit}
                    onChange={(e) => setEditedPolicy({ ...editedPolicy, nit: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 bg-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Alcance y Centros de Trabajo Cubiertos</label>
                <textarea
                  rows={2}
                  required
                  value={editedPolicy.scope}
                  onChange={(e) => setEditedPolicy({ ...editedPolicy, scope: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Introducción Institucional</label>
                <textarea
                  rows={3}
                  required
                  value={editedPolicy.introduction}
                  onChange={(e) => setEditedPolicy({ ...editedPolicy, introduction: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white leading-relaxed"
                />
              </div>

              {/* Los 3 Compromisos Mínimos Legales Obligatorios + Compromisos Adicionales */}
              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <h4 className="font-black text-xs text-slate-900 uppercase flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Compromisos y Directrices de la Política (Art. 2.2.4.6.6 Dec. 1072)</span>
                  </h4>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${mandatoryCommitmentsCheck.allMet
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-rose-100 text-rose-800 border border-rose-300'
                      }`}>
                      {mandatoryCommitmentsCheck.allMet ? '3 Mínimos Legales Presentes ✓' : 'Faltan Requisitos Legales ⚠️'}
                    </span>
                    <button
                      type="button"
                      onClick={handleAddCustomCommitment}
                      className="px-2.5 py-1 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-[11px] font-bold flex items-center gap-1 shadow-2xs cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agregar Compromiso / Directriz</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {editedPolicy.commitments.map((comp) => (
                    <div
                      key={comp.id}
                      className={`p-3.5 rounded-xl border flex flex-col gap-2 ${comp.isMandatoryLegal
                        ? 'bg-white border-teal-300 shadow-xs'
                        : 'bg-slate-50 border-slate-200'
                        }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-teal-100 text-teal-900 border border-teal-300 shrink-0">
                            {comp.code}
                          </span>
                          {comp.isMandatoryLegal ? (
                            <span className="font-black text-xs text-slate-900">
                              {comp.title}
                            </span>
                          ) : (
                            <input
                              type="text"
                              value={comp.title}
                              onChange={(e) => {
                                const next = editedPolicy.commitments.map(c =>
                                  c.id === comp.id ? { ...c, title: e.target.value } : c
                                );
                                setEditedPolicy({ ...editedPolicy, commitments: next });
                              }}
                              placeholder="Título del compromiso o directriz..."
                              className="flex-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-black text-xs text-slate-900"
                            />
                          )}
                          {comp.isMandatoryLegal && (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.2 rounded border border-emerald-200 shrink-0">
                              Exigencia Legal Obligatoria
                            </span>
                          )}
                        </div>

                        {!comp.isMandatoryLegal && (
                          <div className="flex items-center gap-3">
                            <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={comp.isActive}
                                onChange={(e) => {
                                  const next = editedPolicy.commitments.map(c =>
                                    c.id === comp.id ? { ...c, isActive: e.target.checked } : c
                                  );
                                  setEditedPolicy({ ...editedPolicy, commitments: next });
                                }}
                                className="rounded text-teal-600"
                              />
                              <span>Activo</span>
                            </label>
                            {!['comp-04', 'comp-05'].includes(comp.id) && (
                              <button
                                type="button"
                                onClick={() => handleRemoveCustomCommitment(comp.id)}
                                className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
                                title="Eliminar compromiso personalizado"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <textarea
                        rows={2}
                        value={comp.description}
                        onChange={(e) => {
                          const next = editedPolicy.commitments.map(c =>
                            c.id === comp.id ? { ...c, description: e.target.value } : c
                          );
                          setEditedPolicy({ ...editedPolicy, commitments: next });
                        }}
                        className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs leading-relaxed"
                      />
                      {comp.isMandatoryLegal ? (
                        <span className="text-[10px] text-slate-500 italic">
                          Norma: {comp.legalArticle}
                        </span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-500 font-semibold shrink-0">Referencia / Norma:</span>
                          <input
                            type="text"
                            value={comp.legalArticle}
                            onChange={(e) => {
                              const next = editedPolicy.commitments.map(c =>
                                c.id === comp.id ? { ...c, legalArticle: e.target.value } : c
                              );
                              setEditedPolicy({ ...editedPolicy, commitments: next });
                            }}
                            className="flex-1 px-2 py-1 rounded border border-slate-200 bg-white text-[10px] text-slate-600 italic"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Políticas Adicionales que la Organización Desea Cumplir y/o Implementar */}
              <div className="space-y-3 pt-3 border-t border-amber-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-black text-xs text-slate-900 uppercase flex items-center gap-2">
                      <FileText className="w-4 h-4 text-teal-700" />
                      <span>Políticas Adicionales que la Organización Desea Cumplir y/o Implementar ({(editedPolicy.additionalPolicies || []).length})</span>
                    </h4>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Políticas complementarias adoptadas por la organización (ej. Alcohol y Sustancias Psicoactivas, Seguridad Vial, Prevención de Acoso Laboral, Desconexión Laboral o Ambiental).
                    </p>
                  </div>
                </div>

                {(editedPolicy.additionalPolicies || []).length === 0 ? (
                  <div className="p-4 rounded-xl bg-white/80 border border-dashed border-slate-300 text-center text-slate-500 text-xs">
                    No se han registrado políticas adicionales aún. Use el botón superior <strong>&ldquo;Agregar Otra Política&rdquo;</strong> si la organización desea adoptar e implementar otra política complementaria.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(editedPolicy.additionalPolicies || []).map((addPol) => (
                      <div key={addPol.id} className="p-3.5 rounded-xl bg-white border border-teal-200 shadow-2xs space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-teal-100 text-teal-900 border border-teal-300">
                              {addPol.code}
                            </span>
                            <span className="font-black text-xs text-slate-900">{addPol.title}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                              {addPol.category}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEditAdditionalPolicyModal(addPol)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Editar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAdditionalPolicy(addPol.id)}
                              className="p-1 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                              title="Eliminar política adicional"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">{addPol.declaration}</p>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                          <span><strong>Alcance:</strong> {addPol.scope}</span>
                          <span className="italic"><strong>Norma:</strong> {addPol.legalReference}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Cláusula de Cierre y Destinación de Recursos</label>
                <textarea
                  rows={2}
                  required
                  value={editedPolicy.closingStatement}
                  onChange={(e) => setEditedPolicy({ ...editedPolicy, closingStatement: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsEditingPolicy(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Descartar Cambios
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold flex items-center gap-2 shadow-md shadow-teal-700/20"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar Parámetros de la Política</span>
                </button>
              </div>
            </form>
          ) : (
            /* ========================================================== */
            /* DOCUMENTO OFICIAL INSTITUCIONAL DE LA POLÍTICA (PRINT / PDF) */
            /* ========================================================== */
            <div className="space-y-4">
              {/* Selector de Políticas cuando existen Políticas Adicionales */}
              {((policyObjectivesState.policy.additionalPolicies || []).filter(p => p.isActive).length > 0) && (
                <div className="no-print flex flex-wrap items-center justify-between gap-2 p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-500 uppercase mr-1">
                      Visualizar Documento:
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedPolicyViewId('ALL')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${selectedPolicyViewId === 'ALL'
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                    >
                      Todas las Políticas ({1 + (policyObjectivesState.policy.additionalPolicies || []).filter(p => p.isActive).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPolicyViewId('MAIN')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${selectedPolicyViewId === 'MAIN'
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                    >
                      POL-SST-01: Política de SST
                    </button>
                    {(policyObjectivesState.policy.additionalPolicies || [])
                      .filter(p => p.isActive)
                      .map(addPol => (
                        <button
                          key={addPol.id}
                          type="button"
                          onClick={() => setSelectedPolicyViewId(addPol.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${selectedPolicyViewId === addPol.id
                            ? 'bg-teal-700 text-white shadow-xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                            }`}
                        >
                          {addPol.code}: {addPol.title.length > 34 ? `${addPol.title.slice(0, 34)}...` : addPol.title}
                        </button>
                      ))}
                  </div>
                </div>
              )}

              <div id="printable-sst-policy" className="space-y-8 text-slate-800">
                {/* Estilos para exportación PDF limpia */}
                <style>{`
                  @media print {
                    body.printing-policy-mode * {
                      visibility: hidden;
                    }
                    body.printing-policy-mode #printable-sst-policy,
                    body.printing-policy-mode #printable-sst-policy * {
                      visibility: visible;
                    }
                    body.printing-policy-mode #printable-sst-policy {
                      display: block !important;
                      position: static !important;
                      width: 100% !important;
                      height: auto !important;
                      margin: 0 !important;
                      padding: 0 !important;
                      background: white !important;
                      color: black !important;
                      font-size: 11pt !important;
                      line-height: 1.5 !important;
                      border: none !important;
                      box-shadow: none !important;
                    }
                    .policy-page-break {
                      page-break-before: always;
                      break-before: page;
                    }
                    .no-print {
                      display: none !important;
                    }
                  }
                `}</style>

                {/* ========================================================== */}
                {/* 1. POLÍTICA PRINCIPAL DEL SG-SST (POL-SST-01) */}
                {/* ========================================================== */}
                {(selectedPolicyViewId === 'ALL' || selectedPolicyViewId === 'MAIN') && (
                  <div className="space-y-6 bg-white p-6 sm:p-10 rounded-2xl border border-slate-300 shadow-sm">
                    {/* Membrete Oficial */}
                    <div className="border-2 border-slate-900 rounded-xl overflow-hidden shadow-xs">
                      <div className="grid grid-cols-12 divide-y md:divide-y-0 md:divide-x-2 divide-slate-900 bg-slate-50/60">
                        <div className="col-span-12 md:col-span-3 p-4 flex flex-col items-center justify-center text-center bg-white">
                          <CompanyDocumentLogo showCompanyName={true} align="center" size="md" />
                        </div>

                        <div className="col-span-12 md:col-span-6 p-4 flex flex-col items-center justify-center text-center">
                          <span className="font-bold text-[11px] text-slate-600 uppercase tracking-wider">
                            SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)
                          </span>
                          <h2 className="font-black text-sm md:text-base text-slate-900 uppercase mt-0.5 tracking-tight">
                            POLÍTICA DE SEGURIDAD Y SALUD EN EL TRABAJO
                          </h2>
                          <span className="text-[10px] text-teal-800 font-extrabold uppercase mt-0.5">
                            DECRETO 1072 DE 2015 ARTS. 2.2.4.6.5 AL 2.2.4.6.7 • RESOLUCIÓN 0312 DE 2019 ESTÁNDAR 2.1.1
                          </span>
                        </div>

                        <div className="col-span-12 md:col-span-3 p-4 text-[10px] space-y-1 bg-white font-mono flex flex-col justify-center">
                          <div><strong className="text-slate-900">CÓDIGO:</strong> POL-SST-01</div>
                          <div><strong className="text-slate-900">VERSIÓN:</strong> {policyObjectivesState.policy.version}</div>
                          <div><strong className="text-slate-900">EMISIÓN:</strong> {policyObjectivesState.policy.issuedDate}</div>
                          <div><strong className="text-slate-900">ESTADO:</strong> {policyObjectivesState.policy.signedByLegalRep ? 'VIGENTE ✓' : 'EN TRÁMITE'}</div>
                        </div>
                      </div>
                    </div>

                    {/* Texto de Introducción y Alcance */}
                    <div className="space-y-3 text-xs leading-relaxed text-slate-800">
                      <p className="text-justify font-sans">
                        {policyObjectivesState.policy.introduction}
                      </p>
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                        <strong className="text-slate-900 block mb-0.5">Alcance de Aplicación:</strong>
                        <p className="text-slate-700">{policyObjectivesState.policy.scope}</p>
                      </div>
                    </div>

                    {/* Compromisos Numerados de la Política */}
                    <div className="space-y-4">
                      <div className="text-xs font-black text-slate-900 uppercase tracking-wide border-b border-slate-300 pb-1 flex items-center justify-between">
                        <span>COMPROMISOS INSTITUCIONALES DEL SG-SST</span>
                        <span className="text-[10px] font-semibold text-slate-500 font-mono">
                          Art. 2.2.4.6.6 Decreto 1072 de 2015
                        </span>
                      </div>

                      <div className="space-y-3 text-xs leading-relaxed">
                        {policyObjectivesState.policy.commitments.filter(c => c.isActive).map((comp, idx) => (
                          <div key={comp.id} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/70 border border-slate-200">
                            <div className="w-7 h-7 rounded-lg bg-teal-700 text-white flex items-center justify-center font-black text-xs shrink-0 mt-0.5 shadow-xs">
                              {idx + 1}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <strong className="text-slate-950 font-bold block text-[13px]">
                                  {comp.title}
                                </strong>
                                <span className="text-[10px] text-teal-800 font-mono font-bold">
                                  {comp.code}
                                </span>
                              </div>
                              <p className="text-slate-700 mt-1 text-justify">
                                {comp.description}
                              </p>
                              <span className="text-[10px] text-slate-500 italic block mt-1">
                                Base Jurídica: {comp.legalArticle}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Declaración de Recursos y Cierre */}
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-justify leading-relaxed text-slate-700">
                      <p>{policyObjectivesState.policy.closingStatement}</p>
                    </div>

                    {/* Bloque Oficial de Firmas y Validación Institucional */}
                    <div className="pt-6 border-t-2 border-slate-300 space-y-4">
                      <div className="text-center font-bold text-xs uppercase tracking-wider text-slate-600">
                        FORMALIZACIÓN, FIRMAS DIGITALES Y APROBACIÓN DE LA POLÍTICA
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-4">
                        {/* Firma Representante Legal */}
                        <div className="border-t border-slate-700 pt-2 text-center space-y-1">
                          <div className="font-serif italic text-base text-teal-900">
                            {policyObjectivesState.policy.legalRepName}
                          </div>
                          <div className="font-black text-xs text-slate-900 uppercase">
                            {policyObjectivesState.policy.legalRepName}
                          </div>
                          <div className="text-[11px] text-slate-600">
                            Representante Legal / Gerencia General
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            C.C. {policyObjectivesState.policy.legalRepDoc}
                          </div>
                          <div className="text-[10px] text-emerald-700 font-bold font-mono">
                            {policyObjectivesState.policy.signedByLegalRep
                              ? `Firma Electrónica Verificada (${policyObjectivesState.policy.signedAt}) ✓`
                              : 'Pendiente de Firma'}
                          </div>
                        </div>

                        {/* Aval Técnico Líder SST */}
                        <div className="border-t border-slate-700 pt-2 text-center space-y-1">
                          <div className="font-serif italic text-base text-teal-900">
                            {policyObjectivesState.policy.leaderSstName}
                          </div>
                          <div className="font-black text-xs text-slate-900 uppercase">
                            {policyObjectivesState.policy.leaderSstName}
                          </div>
                          <div className="text-[11px] text-slate-600">
                            Responsable del SG-SST (Diseño y Ejecución)
                          </div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            Licencia SST: {policyObjectivesState.policy.leaderSstLicense}
                          </div>
                          <div className="text-[10px] text-emerald-700 font-bold font-mono">
                            Aval Técnico Aprobado ✓
                          </div>
                        </div>
                      </div>

                      {/* Historial de Revisiones Anuales */}
                      <div className="pt-4 border-t border-slate-200">
                        <span className="font-bold text-[11px] text-slate-700 uppercase tracking-wide block mb-2">
                          Historial Inmutable de Revisiones Anuales (Decreto 1072 Art. 2.2.4.6.7):
                        </span>
                        <div className="overflow-x-auto border border-slate-200 rounded-lg">
                          <table className="w-full text-[11px] text-left">
                            <thead className="bg-slate-100 font-bold text-slate-700">
                              <tr>
                                <th className="p-2">Versión</th>
                                <th className="p-2">Fecha Revisión</th>
                                <th className="p-2">Revisado Por</th>
                                <th className="p-2">Concepto</th>
                                <th className="p-2">Justificación / Ajustes</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-mono text-[10px]">
                              {policyObjectivesState.policy.revisionHistory.map((rev) => (
                                <tr key={rev.id}>
                                  <td className="p-2 font-bold text-teal-800">v{rev.revisionNumber}</td>
                                  <td className="p-2">{rev.revisionDate}</td>
                                  <td className="p-2 font-sans font-semibold text-slate-800">{rev.reviewedBy} ({rev.role})</td>
                                  <td className="p-2 font-sans">
                                    <span className={`px-2 py-0.5 rounded font-bold ${rev.status === 'RATIFICADA_SIN_CAMBIOS'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-blue-100 text-blue-800'
                                      }`}>
                                      {rev.status.replace(/_/g, ' ')}
                                    </span>
                                  </td>
                                  <td className="p-2 font-sans text-slate-600">{rev.changesSummary}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ========================================================== */}
                {/* 2. POLÍTICAS ADICIONALES CON EL MISMO FORMATO VISUAL OFICIAL */}
                {/* ========================================================== */}
                {(policyObjectivesState.policy.additionalPolicies || [])
                  .filter(p => p.isActive && (selectedPolicyViewId === 'ALL' || selectedPolicyViewId === p.id))
                  .map((addPol) => {
                    const effectiveCommitments: SstPolicyCommitment[] =
                      Array.isArray(addPol.commitments) && addPol.commitments.length > 0
                        ? addPol.commitments.filter(c => c.isActive)
                        : [
                          {
                            id: `fallback-${addPol.id}`,
                            code: 'COMP-01',
                            title: addPol.title,
                            description: addPol.declaration || 'Cumplir e implementar las directrices de la presente política en todos los niveles de la organización.',
                            isMandatoryLegal: true,
                            legalArticle: addPol.legalReference || 'Decreto 1072 de 2015',
                            isActive: true
                          }
                        ];
                    const effectiveRevisions: SstPolicyRevisionRecord[] =
                      Array.isArray(addPol.revisionHistory) && addPol.revisionHistory.length > 0
                        ? addPol.revisionHistory
                        : [
                          {
                            id: `rev-fallback-${addPol.id}`,
                            revisionNumber: addPol.version || '01',
                            revisionDate: addPol.issuedDate,
                            reviewedBy: `${policyObjectivesState.policy.legalRepName} & ${policyObjectivesState.policy.leaderSstName}`,
                            role: 'Dirección & SST',
                            changesSummary: `Emisión y adopción formal de la ${addPol.title}.`,
                            status: 'ACTUALIZADA_CON_CAMBIOS'
                          }
                        ];

                    return (
                      <div
                        key={addPol.id}
                        className={`space-y-6 bg-white p-6 sm:p-10 rounded-2xl border border-slate-300 shadow-sm ${selectedPolicyViewId === 'ALL' ? 'policy-page-break' : ''
                          }`}
                      >
                        {/* Barra de gestión rápida de la política adicional (No aparece en PDF) */}
                        <div className="no-print flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200 uppercase">
                              Política Organizacional Complementaria • {addPol.category}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {!addPol.signedByLegalRep && (
                              <button
                                type="button"
                                onClick={() => handleSignSingleAdditionalPolicy(addPol.id)}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Firmar como Representante Legal</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleOpenEditAdditionalPolicyModal(addPol)}
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Editar Parámetros & Compromisos</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`¿Desea eliminar la política "${addPol.title}"?`)) {
                                  handleDeleteAdditionalPolicy(addPol.id);
                                  if (selectedPolicyViewId === addPol.id) setSelectedPolicyViewId('ALL');
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 hover:border-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                              title="Eliminar política adicional"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Eliminar</span>
                            </button>
                          </div>
                        </div>

                        {/* Membrete Oficial Idéntico al de la Política Integral */}
                        <div className="border-2 border-slate-900 rounded-xl overflow-hidden shadow-xs">
                          <div className="grid grid-cols-12 divide-y md:divide-y-0 md:divide-x-2 divide-slate-900 bg-slate-50/60">
                            <div className="col-span-12 md:col-span-3 p-4 flex flex-col items-center justify-center text-center bg-white">
                              <CompanyDocumentLogo showCompanyName={true} align="center" size="md" />
                            </div>

                            <div className="col-span-12 md:col-span-6 p-4 flex flex-col items-center justify-center text-center">
                              <span className="font-bold text-[11px] text-slate-600 uppercase tracking-wider">
                                SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)
                              </span>
                              <h2 className="font-black text-sm md:text-base text-slate-900 uppercase mt-0.5 tracking-tight">
                                {addPol.title}
                              </h2>
                              <span className="text-[10px] text-teal-800 font-extrabold uppercase mt-0.5">
                                {addPol.legalReference || 'DECRETO 1072 DE 2015 • RESOLUCIÓN 0312 DE 2019'}
                              </span>
                            </div>

                            <div className="col-span-12 md:col-span-3 p-4 text-[10px] space-y-1 bg-white font-mono flex flex-col justify-center">
                              <div><strong className="text-slate-900">CÓDIGO:</strong> {addPol.code}</div>
                              <div><strong className="text-slate-900">VERSIÓN:</strong> {addPol.version}</div>
                              <div><strong className="text-slate-900">EMISIÓN:</strong> {addPol.issuedDate}</div>
                              <div><strong className="text-slate-900">ESTADO:</strong> {addPol.signedByLegalRep ? 'VIGENTE ✓' : 'EN TRÁMITE'}</div>
                            </div>
                          </div>
                        </div>

                        {/* Texto de Introducción y Alcance */}
                        <div className="space-y-3 text-xs leading-relaxed text-slate-800">
                          <p className="text-justify font-sans">
                            {addPol.introduction || addPol.declaration}
                          </p>
                          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                            <strong className="text-slate-900 block mb-0.5">Alcance de Aplicación:</strong>
                            <p className="text-slate-700">{addPol.scope}</p>
                          </div>
                        </div>

                        {/* Compromisos Numerados de la Política (Mismo formato visual 1, 2, 3...) */}
                        <div className="space-y-4">
                          <div className="text-xs font-black text-slate-900 uppercase tracking-wide border-b border-slate-300 pb-1 flex items-center justify-between">
                            <span>COMPROMISOS INSTITUCIONALES DE LA POLÍTICA</span>
                            <span className="text-[10px] font-semibold text-slate-500 font-mono">
                              {addPol.legalReference}
                            </span>
                          </div>

                          <div className="space-y-3 text-xs leading-relaxed">
                            {effectiveCommitments.map((comp, idx) => (
                              <div key={comp.id} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/70 border border-slate-200">
                                <div className="w-7 h-7 rounded-lg bg-teal-700 text-white flex items-center justify-center font-black text-xs shrink-0 mt-0.5 shadow-xs">
                                  {idx + 1}
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center justify-between">
                                    <strong className="text-slate-950 font-bold block text-[13px]">
                                      {comp.title}
                                    </strong>
                                    <span className="text-[10px] text-teal-800 font-mono font-bold">
                                      {comp.code}
                                    </span>
                                  </div>
                                  <p className="text-slate-700 mt-1 text-justify">
                                    {comp.description}
                                  </p>
                                  <span className="text-[10px] text-slate-500 italic block mt-1">
                                    Base Jurídica: {comp.legalArticle}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Declaración de Recursos y Cierre */}
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-justify leading-relaxed text-slate-700">
                          <p>
                            {addPol.closingStatement || policyObjectivesState.policy.closingStatement}
                          </p>
                        </div>

                        {/* Bloque Oficial de Firmas y Validación Institucional */}
                        <div className="pt-6 border-t-2 border-slate-300 space-y-4">
                          <div className="text-center font-bold text-xs uppercase tracking-wider text-slate-600">
                            FORMALIZACIÓN, FIRMAS DIGITALES Y APROBACIÓN DE LA POLÍTICA
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-4">
                            {/* Firma Representante Legal */}
                            <div className="border-t border-slate-700 pt-2 text-center space-y-1">
                              <div className="font-serif italic text-base text-teal-900">
                                {policyObjectivesState.policy.legalRepName}
                              </div>
                              <div className="font-black text-xs text-slate-900 uppercase">
                                {policyObjectivesState.policy.legalRepName}
                              </div>
                              <div className="text-[11px] text-slate-600">
                                Representante Legal / Gerencia General
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono">
                                C.C. {policyObjectivesState.policy.legalRepDoc}
                              </div>
                              <div className="text-[10px] text-emerald-700 font-bold font-mono">
                                {addPol.signedByLegalRep
                                  ? `Firma Electrónica Verificada (${addPol.signedAt || addPol.issuedDate}) ✓`
                                  : 'Pendiente de Firma'}
                              </div>
                            </div>

                            {/* Aval Técnico Líder SST */}
                            <div className="border-t border-slate-700 pt-2 text-center space-y-1">
                              <div className="font-serif italic text-base text-teal-900">
                                {policyObjectivesState.policy.leaderSstName}
                              </div>
                              <div className="font-black text-xs text-slate-900 uppercase">
                                {policyObjectivesState.policy.leaderSstName}
                              </div>
                              <div className="text-[11px] text-slate-600">
                                Responsable del SG-SST (Diseño y Ejecución)
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono">
                                Licencia SST: {policyObjectivesState.policy.leaderSstLicense}
                              </div>
                              <div className="text-[10px] text-emerald-700 font-bold font-mono">
                                Aval Técnico Aprobado ✓
                              </div>
                            </div>
                          </div>

                          {/* Historial de Revisiones Anuales */}
                          <div className="pt-4 border-t border-slate-200">
                            <span className="font-bold text-[11px] text-slate-700 uppercase tracking-wide block mb-2">
                              Historial Inmutable de Revisiones Anuales (Decreto 1072 Art. 2.2.4.6.7):
                            </span>
                            <div className="overflow-x-auto border border-slate-200 rounded-lg">
                              <table className="w-full text-[11px] text-left">
                                <thead className="bg-slate-100 font-bold text-slate-700">
                                  <tr>
                                    <th className="p-2">Versión</th>
                                    <th className="p-2">Fecha Revisión</th>
                                    <th className="p-2">Revisado Por</th>
                                    <th className="p-2">Concepto</th>
                                    <th className="p-2">Justificación / Ajustes</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-mono text-[10px]">
                                  {effectiveRevisions.map((rev) => (
                                    <tr key={rev.id}>
                                      <td className="p-2 font-bold text-teal-800">v{rev.revisionNumber}</td>
                                      <td className="p-2">{rev.revisionDate}</td>
                                      <td className="p-2 font-sans font-semibold text-slate-800">{rev.reviewedBy} ({rev.role})</td>
                                      <td className="p-2 font-sans">
                                        <span className={`px-2 py-0.5 rounded font-bold ${rev.status === 'RATIFICADA_SIN_CAMBIOS'
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : 'bg-blue-100 text-blue-800'
                                          }`}>
                                          {rev.status.replace(/_/g, ' ')}
                                        </span>
                                      </td>
                                      <td className="p-2 font-sans text-slate-600">{rev.changesSummary}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* PESTAÑA 2: OBJETIVOS DEL SG-SST (ESTÁNDAR 2.1.2 - FICHAS ESTRATÉGICAS) */}
      {/* ============================================================== */}
      {activeTab === 'OBJECTIVES' && (
        <SstObjectivesLibrary
          policy={policyObjectivesState.policy}
          objectives={policyObjectivesState.objectives}
          docMeta={policyObjectivesState.objectivesDocMeta}
          onAddObjective={addSstObjective}
          onUpdateObjective={updateSstObjective}
          onUpdateDocMeta={updateObjectivesDocMeta}
          onNavigateToModule={onNavigateToModule}
          showNotification={showNotification}
        />
      )}

      {(activeTab as string) === 'OBJECTIVES_LEGACY' && (
        <div className="space-y-4">
          {/* Banner Informativo Superior */}
          {showInfoAlert && (
            <div className="flex items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/80 text-blue-900 transition-all">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 font-bold shadow-xs">
                  <Info className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                    Objetivos del SG-SST
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Definen qué se quiere lograr en el sistema. Su seguimiento se realiza desde el módulo de Indicadores y se ejecutan a través del Plan Anual de Trabajo.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInfoAlert(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-blue-100 transition-colors shrink-0 cursor-pointer"
                title="Cerrar aviso"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Barra de Búsqueda, Filtros y Nuevo Objetivo */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Buscador */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={objSearchQuery}
                  onChange={(e) => {
                    setObjSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Buscar por código, objetivo o responsable..."
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-2xs"
                />
              </div>

              {/* Filtro: Estados */}
              <select
                value={objStatusFilter}
                onChange={(e) => {
                  setObjStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-200 bg-white text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-2xs cursor-pointer"
              >
                <option value="ALL">Todos los estados</option>
                <option value="EN_AVANCE">En avance</option>
                <option value="CUMPLIDO">Cumplido</option>
                <option value="EN_PROCESO">En proceso</option>
                <option value="EN_RIESGO">En riesgo</option>
                <option value="SIN_INICIAR">Sin iniciar</option>
              </select>

              {/* Filtro: Responsables */}
              <select
                value={objResponsibleFilter}
                onChange={(e) => {
                  setObjResponsibleFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-200 bg-white text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-2xs cursor-pointer"
              >
                <option value="ALL">Todos los responsables</option>
                {availableResponsibles.map((resp) => (
                  <option key={resp} value={resp}>
                    {resp}
                  </option>
                ))}
              </select>
            </div>

            {/* Botón: + Nuevo Objetivo */}
            <button
              type="button"
              onClick={handleOpenCreateObjective}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold rounded-lg shadow-xs transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Objetivo</span>
            </button>
          </div>

          {/* Tabla de Objetivos del SG-SST */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold text-slate-500 tracking-wider uppercase">
                    <th className="py-3.5 px-4 w-24">CÓDIGO</th>
                    <th className="py-3.5 px-4 min-w-[240px]">OBJETIVO</th>
                    <th className="py-3.5 px-4 min-w-[200px]">META</th>
                    <th className="py-3.5 px-4 min-w-[170px]">RESPONSABLE</th>
                    <th className="py-3.5 px-4 w-32">PLAZO</th>
                    <th className="py-3.5 px-4 w-36">ESTADO</th>
                    <th className="py-3.5 px-4 w-28 text-center">ACCIONES</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedObjectives.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        No se encontraron objetivos con los filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    paginatedObjectives.map((obj, idx) => (
                      <tr key={obj.id} className="hover:bg-slate-50/60 transition-colors">
                        {/* CÓDIGO */}
                        <td className="py-3.5 px-4 align-top">
                          <span className={`inline-block px-2.5 py-1 rounded-md text-xs font-bold border ${getCodeBadgeClass(obj.code, idx)}`}>
                            {obj.code}
                          </span>
                        </td>

                        {/* OBJETIVO */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-bold text-slate-900 leading-tight">
                            {obj.name}
                          </div>
                          <div className="text-xs text-slate-500 mt-1 leading-normal">
                            {obj.description}
                          </div>
                        </td>

                        {/* META */}
                        <td className="py-3.5 px-4 align-top text-xs text-slate-700 leading-snug">
                          {obj.targetDescription || (
                            `${obj.targetCriteria === 'SUPERAR_VALOR' ? 'Alcanzar o superar' : obj.targetCriteria === 'MANTENER_DEBAJO' ? 'Mantener por debajo de' : 'Rango de'} ${obj.targetValue} ${obj.targetUnit}`
                          )}
                        </td>

                        {/* RESPONSABLE */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="inline-flex items-center gap-2 text-xs text-slate-700">
                            {isTeamResponsible(obj.responsible) ? (
                              <Users className="w-4 h-4 text-slate-400 shrink-0" />
                            ) : (
                              <User className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <span>{obj.responsible}</span>
                          </div>
                        </td>

                        {/* PLAZO */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                            <span>{obj.targetDeadline}</span>
                          </div>
                        </td>

                        {/* ESTADO */}
                        <td className="py-3.5 px-4 align-top">
                          {renderStatusBadge(obj.status)}
                        </td>

                        {/* ACCIONES */}
                        <td className="py-3.5 px-4 align-top text-center">
                          <div className="inline-flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setViewingObjectiveDetail(obj)}
                              title="Consultar Objetivo"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors shadow-2xs cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenEditObjective(obj)}
                              title="Editar Objetivo"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors shadow-2xs cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`¿Está seguro de eliminar el objetivo ${obj.code}: ${obj.name}?`)) {
                                  deleteSstObjective(obj.id);
                                }
                              }}
                              title="Eliminar Objetivo"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-rose-500 hover:text-rose-700 hover:border-rose-200 transition-colors shadow-2xs cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Paginación Inferior */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 px-1 pt-1">
            <div>
              Mostrando {filteredObjectives.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} {filteredObjectives.length > 1 ? `a ${Math.min(currentPage * pageSize, filteredObjectives.length)}` : ''} de {filteredObjectives.length} objetivos
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                title="Página anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`w-7 h-7 rounded-lg text-xs font-semibold transition-all cursor-pointer ${currentPage === page
                    ? 'border border-rose-300 bg-rose-50/50 text-rose-600 font-bold'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                title="Página siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span>Registros por página</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          {/* Modal de Consulta de Objetivo */}
          {viewingObjectiveDetail && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl border border-slate-200 animate-in fade-in-50 zoom-in-95">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-black text-sm px-2.5 py-1 rounded bg-teal-800 text-white">
                      {viewingObjectiveDetail.code}
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {viewingObjectiveDetail.name}
                      </h3>
                      <span className="text-xs text-slate-500">
                        Compromiso SG-SST • Estándar 2.1.2
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingObjectiveDetail(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Body */}
                <div className="space-y-4 text-xs sm:text-sm">
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                      Descripción del Objetivo
                    </span>
                    <p className="text-slate-800 leading-relaxed">
                      {viewingObjectiveDetail.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                        Meta Esperada
                      </span>
                      <p className="text-slate-900 font-semibold mt-0.5">
                        {viewingObjectiveDetail.targetDescription || `${viewingObjectiveDetail.targetValue} ${viewingObjectiveDetail.targetUnit}`}
                      </p>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                        Estado Actual
                      </span>
                      <div className="mt-1">
                        {renderStatusBadge(viewingObjectiveDetail.status)}
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                        Responsable Asignado
                      </span>
                      <div className="flex items-center gap-1.5 text-slate-900 font-semibold mt-0.5">
                        {isTeamResponsible(viewingObjectiveDetail.responsible) ? (
                          <Users className="w-4 h-4 text-slate-400 shrink-0" />
                        ) : (
                          <User className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span>{viewingObjectiveDetail.responsible}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                        Plazo / Fecha Límite
                      </span>
                      <div className="flex items-center gap-1.5 text-slate-900 font-semibold mt-0.5">
                        <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>{viewingObjectiveDetail.targetDeadline}</span>
                      </div>
                    </div>
                  </div>

                  {/* Articulación con Política */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                      Compromiso de Política Articulado
                    </span>
                    <p className="text-slate-800 font-medium mt-0.5">
                      {viewingObjectiveDetail.policyCommitmentTitle || 'Compromiso Legal Decreto 1072/2015'}
                    </p>
                  </div>

                  {/* Conexión con Indicadores (No Duplicidad) */}
                  <div className="p-4 rounded-xl bg-gradient-to-r from-teal-50 via-emerald-50/40 to-blue-50/50 border border-teal-200 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <BarChart3 className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-bold text-teal-900 text-xs sm:text-sm">
                          Medición y Seguimiento en Módulo de Indicadores
                        </h4>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Para evitar duplicidad y mantener coherencia normativa (Decreto 1072/15 y Res. 0312/19), las mediciones de fichas técnicas, fórmulas y resultados de este objetivo se gestionan centralizadamente en la Batería de Indicadores.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedIndicatorObjectiveCode(viewingObjectiveDetail.code);
                          setActiveTab('indicadores');
                          setViewingObjectiveDetail(null);
                        }}
                        className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        <span>Medir en Módulo de Indicadores</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      {viewingObjectiveDetail.sourceModule && (
                        <button
                          type="button"
                          onClick={() => {
                            handleNavigateToSource(viewingObjectiveDetail.sourceModule!.moduleKey);
                            setViewingObjectiveDetail(null);
                          }}
                          className="px-3.5 py-2 rounded-lg bg-white border border-teal-300 hover:bg-teal-50 text-teal-800 font-semibold text-xs shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-teal-600" />
                          <span>Ver Módulo Operativo ({viewingObjectiveDetail.sourceModule.moduleName})</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      const obj = viewingObjectiveDetail;
                      setViewingObjectiveDetail(null);
                      handleOpenEditObjective(obj);
                    }}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Editar Objetivo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewingObjectiveDetail(null)}
                    className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL / HERRAMIENTA INTERNA DE SOFTWARE: MATRIZ DE TRAZABILIDAD TÉCNICA 360° */}
      {/* (No habilitada como pestaña cliente, disponible como herramienta de arquitectura interna del software) */}
      {/* ============================================================== */}
      {isInternalTraceabilityOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-5xl w-full p-6 space-y-5 shadow-2xl border border-slate-300 max-h-[92vh] overflow-y-auto">
            {/* Header Modal Interno */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-teal-100 text-teal-800 shrink-0">
                  <Code2 className="w-5 h-5" />
                </span>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-black text-base text-slate-900">
                      Matriz de Trazabilidad Técnica del Software
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                      Arquitectura Interna • No expuesta al cliente
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Cadena relacional del sistema: <strong>POLÍTICA → COMPROMISO → OBJETIVO → META → INDICADOR → ACPM</strong> (Decreto 1072 de 2015).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsInternalTraceabilityOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                title="Cerrar vista técnica"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Banner explicativo de arquitectura */}
            <div className="glass-card p-4 rounded-xl border border-teal-200 bg-gradient-to-r from-teal-50/50 to-white text-xs text-slate-600">
              <p>
                Esta matriz técnica documenta y valida la correspondencia sistemática entre los <strong>compromisos de la política</strong> (Art. 2.2.4.6.6), los <strong>objetivos formulados</strong> (Estándar 2.1.2), sus metas cuantificables y las fuentes de medición de indicadores en el SG-SST.
              </p>
            </div>

            <div className="space-y-4">
              {policyObjectivesState.policy.commitments.filter(c => c.isActive).map(comp => {
                const relatedObjs = policyObjectivesState.objectives.filter(o => o.policyCommitmentId === comp.id);

                return (
                  <div key={comp.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                    {/* Encabezado del Compromiso */}
                    <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-teal-700 text-white">
                          {comp.code}
                        </span>
                        <div>
                          <h3 className="font-black text-xs text-slate-900">{comp.title}</h3>
                          <span className="text-[11px] text-slate-500 italic">{comp.legalArticle}</span>
                        </div>
                      </div>

                      <span className="text-[11px] font-bold text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shrink-0">
                        {relatedObjs.length} {relatedObjs.length === 1 ? 'Objetivo vinculado' : 'Objetivos vinculados'}
                      </span>
                    </div>

                    {/* Cuerpo: Objetivos que desarrollan el compromiso */}
                    <div className="p-4 divide-y divide-slate-100">
                      {relatedObjs.length === 0 ? (
                        <div className="py-3 text-center text-xs text-slate-400 italic">
                          No hay objetivos asociados a este compromiso.
                        </div>
                      ) : (
                        relatedObjs.map(obj => {
                          const latest = obj.followUps[0];
                          return (
                            <div key={obj.id} className="py-2.5 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                              <div className="space-y-0.5 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-teal-800">{obj.code}</span>
                                  <span className="font-bold text-slate-900">{obj.name}</span>
                                </div>
                                <p className="text-[11px] text-slate-600">{obj.description}</p>
                                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-0.5">
                                  <span>Meta: <strong>{obj.targetValue} {obj.targetUnit}</strong></span>
                                  <span>•</span>
                                  <span>Línea Base: <strong>{obj.baseline || 'N/A'}</strong></span>
                                  <span>•</span>
                                  <span>Responsable: <strong>{obj.responsible}</strong></span>
                                </div>
                              </div>

                              {/* Cadena de Indicador y ACPM */}
                              <div className="flex items-center gap-3 shrink-0">
                                <div className="text-right">
                                  <span className="text-[10px] text-slate-500 font-bold block uppercase">Avance:</span>
                                  <span className="font-black font-mono text-teal-800 text-xs">
                                    {latest ? `${latest.progressPercentage}%` : '0%'}
                                  </span>
                                </div>

                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${obj.status === 'CUMPLIDO'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : obj.status === 'EN_CUMPLIMIENTO'
                                    ? 'bg-teal-100 text-teal-800'
                                    : obj.status === 'EN_RIESGO'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-rose-100 text-rose-800'
                                  }`}>
                                  {obj.status.replace(/_/g, ' ')}
                                </span>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsInternalTraceabilityOpen(false);
                                    setSelectedIndicatorObjectiveCode(obj.code);
                                    setActiveTab('indicadores');
                                  }}
                                  className="px-2 py-1 rounded bg-teal-50 text-teal-800 text-[10px] font-bold border border-teal-200 hover:bg-teal-100 transition-colors flex items-center gap-1 cursor-pointer"
                                  title="Ver indicadores asociados en Batería Central"
                                >
                                  <BarChart3 className="w-3 h-3 text-teal-700" />
                                  <span>Ver Indicadores</span>
                                </button>

                                {obj.deviations.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsInternalTraceabilityOpen(false);
                                      setActiveTab('acpm');
                                    }}
                                    className="px-2 py-1 rounded bg-rose-50 text-rose-700 text-[10px] font-bold border border-rose-200 hover:bg-rose-100 transition-colors flex items-center gap-1 cursor-pointer"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    <span>Ver ACPM</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsInternalTraceabilityOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                Cerrar Visor Técnico
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 1: CREAR O EDITAR OBJETIVO DEL SG-SST */}
      {/* ============================================================== */}
      {isNewObjectiveModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-7 space-y-4 shadow-2xl border border-slate-300 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-teal-700" />
                <h3 className="font-black text-base text-slate-900">
                  {editingObjective ? `Editar Objetivo ${editingObjective.code}` : 'Crear Nuevo Objetivo del SG-SST'}
                </h3>
              </div>
              <button
                onClick={() => setIsNewObjectiveModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveObjective} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Código del Objetivo *</label>
                  <input
                    type="text"
                    required
                    value={objectiveFormData.code}
                    onChange={(e) => setObjectiveFormData({ ...objectiveFormData, code: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 font-mono font-bold text-slate-900"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">Nombre del Objetivo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Reducción de la Tasa de Accidentalidad"
                    value={objectiveFormData.name}
                    onChange={(e) => setObjectiveFormData({ ...objectiveFormData, name: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 font-bold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Descripción / Qué se quiere alcanzar *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Detalle el alcance y propósito preventivo del objetivo..."
                  value={objectiveFormData.description}
                  onChange={(e) => setObjectiveFormData({ ...objectiveFormData, description: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 leading-relaxed text-slate-800"
                />
              </div>

              {/* Vinculación con Compromiso de la Política */}
              <div className="p-3 bg-teal-50/70 border border-teal-200 rounded-xl space-y-1">
                <label className="font-black text-teal-950 block">
                  Articulación con la Política del SG-SST (Compromiso Asociado) *
                </label>
                <select
                  value={objectiveFormData.policyCommitmentId}
                  onChange={(e) => setObjectiveFormData({ ...objectiveFormData, policyCommitmentId: e.target.value })}
                  className="w-full p-2 rounded-lg border border-teal-300 bg-white font-bold text-teal-900 text-xs"
                >
                  <optgroup label="Compromisos de la Política SST (Art. 2.2.4.6.6)">
                    {policyObjectivesState.policy.commitments.filter(c => c.isActive).map(c => (
                      <option key={c.id} value={c.id}>{c.code}: {c.title}</option>
                    ))}
                  </optgroup>
                  {(policyObjectivesState.policy.additionalPolicies || []).filter(p => p.isActive).length > 0 && (
                    <optgroup label="Políticas Adicionales de la Organización">
                      {(policyObjectivesState.policy.additionalPolicies || []).filter(p => p.isActive).map(p => (
                        <option key={p.id} value={p.id}>{p.code}: {p.title}</option>
                      ))}
                    </optgroup>
                  )}
                </select>
                <span className="text-[10px] text-teal-800 block">
                  Garantiza la trazabilidad: Política → Compromiso → Objetivo → Meta → Indicador.
                </span>
              </div>

              {/* Responsable, Periodo y Línea Base */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Responsable *</label>
                  <MasterWorkerDropdown
                    value={sanitizeResponsible(objectiveFormData.responsible, defaultSstLeader)}
                    onChange={(val) => setObjectiveFormData({ ...objectiveFormData, responsible: val })}
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Periodo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Anual 2026"
                    value={objectiveFormData.period}
                    onChange={(e) => setObjectiveFormData({ ...objectiveFormData, period: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Línea Base (Cuando aplique)</label>
                  <input
                    type="text"
                    placeholder="Ej: Tasa 3.8 en 2025"
                    value={objectiveFormData.baseline}
                    onChange={(e) => setObjectiveFormData({ ...objectiveFormData, baseline: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>
              </div>

              {/* Metas y Criterio de Cumplimiento */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <label className="font-black text-slate-900 block">
                  Definición de Metas y Criterio de Cumplimiento
                </label>

                <div>
                  <label className="font-semibold text-slate-600 block mb-1">
                    Meta Esperada (Descripción)
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Reducir en un 20% la tasa de accidentalidad con respecto al año anterior."
                    value={objectiveFormData.targetDescription || ''}
                    onChange={(e) => setObjectiveFormData({ ...objectiveFormData, targetDescription: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="font-semibold text-slate-600 block mb-1">Valor Meta *</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={objectiveFormData.targetValue}
                      onChange={(e) => setObjectiveFormData({ ...objectiveFormData, targetValue: Number(e.target.value) })}
                      className="w-full p-2 rounded-lg border border-slate-300 font-mono font-bold text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-600 block mb-1">Unidad *</label>
                    <input
                      type="text"
                      required
                      placeholder="%, Tasa, Casos, Puntos"
                      value={objectiveFormData.targetUnit}
                      onChange={(e) => setObjectiveFormData({ ...objectiveFormData, targetUnit: e.target.value })}
                      className="w-full p-2 rounded-lg border border-slate-300 font-semibold text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-600 block mb-1">Criterio de Éxito *</label>
                    <select
                      value={objectiveFormData.targetCriteria}
                      onChange={(e) => setObjectiveFormData({ ...objectiveFormData, targetCriteria: e.target.value as any })}
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                    >
                      <option value="SUPERAR_VALOR">Alcanzar o Superar (&gt;=)</option>
                      <option value="MANTENER_DEBAJO">Mantener por debajo (&lt;=)</option>
                      <option value="RANGO">Encontrarse en Rango</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-600 block mb-1">Frecuencia *</label>
                    <select
                      value={objectiveFormData.frequency}
                      onChange={(e) => setObjectiveFormData({ ...objectiveFormData, frequency: e.target.value as any })}
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                    >
                      <option value="MENSUAL">Mensual</option>
                      <option value="TRIMESTRAL">Trimestral</option>
                      <option value="SEMESTRAL">Semestral</option>
                      <option value="ANUAL">Anual</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Fecha Límite *</label>
                  <input
                    type="date"
                    required
                    value={objectiveFormData.targetDeadline}
                    onChange={(e) => setObjectiveFormData({ ...objectiveFormData, targetDeadline: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>
              </div>

              {/* Indicador de Relación Sugerido */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <label className="font-black text-slate-900 block">
                  Estructura de Relación con Indicadores (Dec. 1072)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      placeholder="Nombre del indicador (ej: Índice de Frecuencia de Accidentes)"
                      value={objectiveFormData.indicatorName}
                      onChange={(e) => setObjectiveFormData({ ...objectiveFormData, indicatorName: e.target.value })}
                      className="w-full p-2 rounded-lg border border-slate-300 text-slate-900"
                    />
                  </div>
                  <div>
                    <select
                      value={objectiveFormData.indicatorType}
                      onChange={(e) => setObjectiveFormData({ ...objectiveFormData, indicatorType: e.target.value as any })}
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white text-slate-900 font-semibold"
                    >
                      <option value="RESULTADO">Resultado</option>
                      <option value="PROCESO">Proceso</option>
                      <option value="ESTRUCTURA">Estructura</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Conexión con Módulo Fuente en Tiempo Real (Evita duplicidad) */}
              <div className="p-3.5 bg-teal-50/70 border border-teal-300 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-black text-teal-950 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-teal-700" />
                    <span>Módulo Fuente de Alimentación Automática (No Duplicidad)</span>
                  </label>
                  <span className="text-[10px] font-bold text-teal-700 bg-teal-100 px-2 py-0.5 rounded border border-teal-300">
                    Optimización de Procesos
                  </span>
                </div>
                <select
                  value={objectiveFormData.sourceModuleKey}
                  onChange={(e) => {
                    const key = e.target.value;
                    const defaultUnitMap: Record<string, string> = {
                      ATEL: 'Tasa',
                      TRAINING: '%',
                      LEGAL_MATRIX: '%',
                      IMPROVEMENT: '%',
                      ANNUAL_PLAN: '%',
                      CCL: '%',
                      INSPECTIONS: '%'
                    };
                    setObjectiveFormData({
                      ...objectiveFormData,
                      sourceModuleKey: key,
                      targetUnit: defaultUnitMap[key] || objectiveFormData.targetUnit
                    });
                  }}
                  className="w-full p-2.5 rounded-lg border border-teal-300 bg-white font-bold text-teal-900 text-xs"
                >
                  <option value="NONE">Ninguno (Medición manual / Registro local)</option>
                  <option value="ANNUAL_PLAN">Plan Anual de Trabajo en SST (Estándar 2.1.4)</option>
                  <option value="ATEL">Módulo ATEL & Siniestralidad (Estándar 3.2.1)</option>
                  <option value="TRAINING">Capacitación y Aula Virtual (Estándar 1.2.1)</option>
                  <option value="LEGAL_MATRIX">Matriz de Requisitos Legales (Estándar 2.7.1)</option>
                  <option value="IMPROVEMENT">Mejora Continua & ACPM (Estándar 7.1.1)</option>
                  <option value="CCL">Comité de Convivencia Laboral (Res. 3461/2025)</option>
                  <option value="INSPECTIONS">Inspecciones Planeadas (Estándar 4.1.1)</option>
                </select>
                <p className="text-[10px] text-teal-800 leading-relaxed">
                  Al vincular un módulo del sistema, la métrica de avance se actualiza en tiempo real de forma automatizada, garantizando que los datos no se tengan que duplicar manualmente en la batería de indicadores.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsNewObjectiveModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold flex items-center gap-1.5 shadow-md shadow-teal-700/20"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingObjective ? 'Guardar Cambios' : 'Crear Objetivo'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: REGISTRO DE SEGUIMIENTO PERIÓDICO */}
      {/* ============================================================== */}
      {selectedObjectiveForFollowUp && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-teal-700" />
                <h3 className="font-black text-base text-slate-900">
                  Registrar Seguimiento - {selectedObjectiveForFollowUp.code}
                </h3>
              </div>
              <button
                onClick={() => setSelectedObjectiveForFollowUp(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitFollowUp} className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">{selectedObjectiveForFollowUp.name}</div>
                <div className="text-slate-600">
                  Meta: <strong>{selectedObjectiveForFollowUp.targetValue} {selectedObjectiveForFollowUp.targetUnit}</strong> • Criterio: {selectedObjectiveForFollowUp.targetCriteria}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Periodo Evaluado *</label>
                  <input
                    type="text"
                    required
                    value={followUpFormData.periodEvaluated}
                    onChange={(e) => setFollowUpFormData({ ...followUpFormData, periodEvaluated: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha de Medición *</label>
                  <input
                    type="date"
                    required
                    value={followUpFormData.evaluatedAt}
                    onChange={(e) => setFollowUpFormData({ ...followUpFormData, evaluatedAt: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Resultado / Valor Obtenido en el Periodo ({selectedObjectiveForFollowUp.targetUnit}) *
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={followUpFormData.actualValue}
                  onChange={(e) => setFollowUpFormData({ ...followUpFormData, actualValue: Number(e.target.value) })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 font-mono text-sm font-bold text-teal-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Observaciones / Conclusiones del Avance *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Detalle los factores que influyeron en el resultado y medidas complementarias..."
                  value={followUpFormData.observations}
                  onChange={(e) => setFollowUpFormData({ ...followUpFormData, observations: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 leading-relaxed text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Título de Evidencia Soporte</label>
                  <input
                    type="text"
                    placeholder="Ej: Reporte Siniestralidad ARL Q1"
                    value={followUpFormData.evidenceTitle}
                    onChange={(e) => setFollowUpFormData({ ...followUpFormData, evidenceTitle: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Responsable del Registro</label>
                  <MasterWorkerDropdown
                    value={sanitizeResponsible(followUpFormData.responsibleName, defaultSstLeaderNameOnly)}
                    onChange={(val) => setFollowUpFormData({ ...followUpFormData, responsibleName: val })}
                    required
                    valueFormat="NAME_ONLY"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedObjectiveForFollowUp(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold flex items-center gap-1.5 shadow-md shadow-teal-700/20"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar Seguimiento</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: GESTIÓN DE DESVIACIONES Y TRANSFERENCIA DIRECTA A ACPM */}
      {/* ============================================================== */}
      {selectedObjectiveForDeviation && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <h3 className="font-black text-base text-slate-900">
                  Desviación de Objetivo - {selectedObjectiveForDeviation.code}
                </h3>
              </div>
              <button
                onClick={() => setSelectedObjectiveForDeviation(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitDeviation} className="space-y-4 text-xs">
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-amber-950 space-y-1">
                <strong>Análisis de Causa y Acción Requerida (Art. 2.2.4.6.17):</strong>
                <p>
                  Cuando un objetivo presente desviaciones respecto a la meta, se debe documentar el análisis, causa raíz y acción requerida, pudiendo transferirse directamente a la Matriz ACPM del SG-SST sin volver a digitar.
                </p>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Análisis de la Desviación Detectada *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Describa cuantitativa y cualitativamente el desvío frente a la meta..."
                  value={deviationFormData.deviationAnalysis}
                  onChange={(e) => setDeviationFormData({ ...deviationFormData, deviationAnalysis: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Causa Raíz Identificada *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Ej: Falla en suministro de repuestos, falta de escalamiento formal a gerencia..."
                  value={deviationFormData.rootCause}
                  onChange={(e) => setDeviationFormData({ ...deviationFormData, rootCause: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Acción Correctiva o Preventiva Requerida *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Detalle la medida de intervención que subsanará el desvío..."
                  value={deviationFormData.requiredAction}
                  onChange={(e) => setDeviationFormData({ ...deviationFormData, requiredAction: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Responsable de Ejecución *</label>
                  <MasterWorkerDropdown
                    value={sanitizeResponsible(deviationFormData.responsible, defaultSstLeader)}
                    onChange={(val) => setDeviationFormData({ ...deviationFormData, responsible: val })}
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha Límite de Cierre *</label>
                  <input
                    type="date"
                    required
                    value={deviationFormData.deadline}
                    onChange={(e) => setDeviationFormData({ ...deviationFormData, deadline: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900 block">Enviar Directamente a Matriz ACPM</span>
                  <span className="text-[11px] text-slate-500">Crea la no conformidad y plan de acción sin reescribir.</span>
                </div>
                <input
                  type="checkbox"
                  checked={deviationFormData.sendToAcpm}
                  onChange={(e) => setDeviationFormData({ ...deviationFormData, sendToAcpm: e.target.checked })}
                  className="w-4 h-4 text-amber-600 rounded"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedObjectiveForDeviation(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold flex items-center gap-1.5 shadow-md shadow-amber-600/20"
                >
                  <Save className="w-4 h-4" />
                  <span>Registrar Desviación</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: HISTORIAL 360° INMUTABLE DEL OBJETIVO */}
      {/* ============================================================== */}
      {selectedObjectiveForHistory && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-7 space-y-4 shadow-2xl border border-slate-300 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-teal-700" />
                <h3 className="font-black text-base text-slate-900">
                  Historial 360° - {selectedObjectiveForHistory.code}: {selectedObjectiveForHistory.name}
                </h3>
              </div>
              <button
                onClick={() => setSelectedObjectiveForHistory(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block uppercase">Meta:</span>
                  <strong className="text-slate-900 font-mono">
                    {selectedObjectiveForHistory.targetValue} {selectedObjectiveForHistory.targetUnit} ({selectedObjectiveForHistory.targetCriteria})
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block uppercase">Línea Base:</span>
                  <span className="text-slate-800">{selectedObjectiveForHistory.baseline || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block uppercase">Estado Actual:</span>
                  <span className="font-bold text-teal-800">{selectedObjectiveForHistory.status}</span>
                </div>
              </div>

              {/* Lista de Seguimientos Históricos */}
              <div className="space-y-2">
                <h4 className="font-black text-slate-900 uppercase text-[11px] flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-teal-700" />
                  <span>Seguimientos Periódicos Registrados ({selectedObjectiveForHistory.followUps.length}):</span>
                </h4>

                {selectedObjectiveForHistory.followUps.length === 0 ? (
                  <div className="p-4 text-center text-slate-400 italic bg-slate-50 rounded-xl">
                    No se han registrado seguimientos para este objetivo aún.
                  </div>
                ) : (
                  selectedObjectiveForHistory.followUps.map((fu, idx) => (
                    <div key={fu.id} className="p-3 rounded-xl border border-slate-200 bg-white space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-black text-slate-900 font-mono">{fu.periodEvaluated}</span>
                        <span className="text-[10px] font-mono text-slate-500">Fecha: {fu.evaluatedAt}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-teal-800 font-mono">
                          Resultado: {fu.actualValue} {selectedObjectiveForHistory.targetUnit} ({fu.progressPercentage}% avance)
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700">
                          {fu.calculatedStatus}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1">{fu.observations}</p>
                      <div className="text-[10px] text-slate-400 pt-1 flex items-center justify-between">
                        <span>Responsable: {fu.responsibleName}</span>
                        {fu.evidenceTitle && <span>Evidencia: {fu.evidenceTitle}</span>}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desviaciones y Acciones ACPM */}
              {selectedObjectiveForHistory.deviations.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <h4 className="font-black text-slate-900 uppercase text-[11px] flex items-center gap-1.5 text-amber-900">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span>Desviaciones y Acciones Correctivas ({selectedObjectiveForHistory.deviations.length}):</span>
                  </h4>
                  {selectedObjectiveForHistory.deviations.map(dev => (
                    <div key={dev.id} className="p-3 rounded-xl border border-amber-300 bg-amber-50/40 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-amber-950">Periodo: {dev.period} ({dev.registeredAt})</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">
                          {dev.sentToAcpm ? 'Transferido a Matriz ACPM ✓' : 'Interno'}
                        </span>
                      </div>
                      <div className="text-slate-800 font-semibold">{dev.deviationAnalysis}</div>
                      <div className="text-[11px] text-slate-600"><strong>Causa Raíz:</strong> {dev.rootCause}</div>
                      <div className="text-[11px] text-slate-600"><strong>Acción:</strong> {dev.requiredAction}</div>
                      <div className="text-[10px] text-slate-500 pt-1">Responsable: {dev.responsible} • Plazo: {dev.deadline}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-200">
              <button
                onClick={() => setSelectedObjectiveForHistory(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
              >
                Cerrar Historial
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 5: REGISTRO DE REVISIÓN ANUAL OBLIGATORIA */}
      {/* ============================================================== */}
      {isRevisionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl border border-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-teal-700" />
                <h3 className="font-black text-sm text-slate-900">
                  Registrar Revisión Anual de la Política
                </h3>
              </div>
              <button
                onClick={() => setIsRevisionModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitRevision} className="space-y-4 text-xs">
              <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-teal-900 leading-relaxed">
                <strong>Decreto 1072 de 2015 Artículo 2.2.4.6.7:</strong>
                <p className="mt-0.5">
                  La política de SST debe ser revisada como mínimo una (1) vez al año y, de ser necesario, actualizada conforme a los cambios en el SG-SST o la normatividad.
                </p>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Concepto de la Revisión *</label>
                <select
                  value={revisionConcept}
                  onChange={(e) => setRevisionConcept(e.target.value as any)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white font-bold text-slate-900"
                >
                  <option value="RATIFICADA_SIN_CAMBIOS">Ratificada sin Cambios (Sigue Vigente)</option>
                  <option value="ACTUALIZADA_CON_CAMBIOS">Actualizada con Ajustes Normativos/Operativos</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Justificación o Resumen de la Revisión *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Ej: Se realizó la revisión anual con participación del COPASST y se ratificaron los compromisos..."
                  value={revisionSummaryInput}
                  onChange={(e) => setRevisionSummaryInput(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-800 leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsRevisionModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold flex items-center gap-1.5 shadow-md shadow-teal-700/20"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar Registro Oficial</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 6: AGREGAR O EDITAR POLÍTICA ADICIONAL DE LA ORGANIZACIÓN */}
      {/* ============================================================== */}
      {isAdditionalPolicyModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-300 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-teal-100 text-teal-800">
                  <FileText className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-black text-sm sm:text-base text-slate-900">
                    {editingAdditionalPolicyId
                      ? 'Editar Política Adicional de la Organización'
                      : 'Agregar Nueva Política que la Organización Desee Cumplir e Implementar'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Se integrará al documento oficial de Políticas del SG-SST con control de versión, firma gerencial y exportación PDF.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAdditionalPolicyModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAdditionalPolicyModal} className="space-y-4 text-xs">
              {/* Plantillas sugeridas */}
              {!editingAdditionalPolicyId && (
                <div className="p-3 bg-teal-50/70 border border-teal-200 rounded-xl space-y-1.5">
                  <label className="font-black text-teal-950 block">
                    Cargar Plantilla Sugerida (Opcional — o redacte su propia política abajo)
                  </label>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val !== '') handleApplyAdditionalPolicyTemplate(Number(val));
                    }}
                    className="w-full p-2 rounded-lg border border-teal-300 bg-white font-semibold text-teal-900"
                  >
                    <option value="">-- Seleccionar plantilla rápida o redactar personalizada --</option>
                    {ADDITIONAL_POLICY_TEMPLATES.map((tpl, idx) => (
                      <option key={tpl.code} value={idx}>
                        {tpl.code} — {tpl.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Código *</label>
                  <input
                    type="text"
                    required
                    value={additionalPolicyForm.code}
                    onChange={(e) => setAdditionalPolicyForm({ ...additionalPolicyForm, code: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 font-mono font-bold text-slate-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">Categoría / Tema *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Prevención Alcohol y SPA, Seguridad Vial, Ambiental..."
                    value={additionalPolicyForm.category}
                    onChange={(e) => setAdditionalPolicyForm({ ...additionalPolicyForm, category: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 font-semibold text-slate-900"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Versión *</label>
                  <input
                    type="text"
                    required
                    value={additionalPolicyForm.version}
                    onChange={(e) => setAdditionalPolicyForm({ ...additionalPolicyForm, version: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 font-mono text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nombre / Título de la Política *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Política de Prevención de Consumo de Alcohol, Tabaco y Sustancias Psicoactivas"
                  value={additionalPolicyForm.title}
                  onChange={(e) => setAdditionalPolicyForm({ ...additionalPolicyForm, title: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Alcance y Centros de Trabajo Cubiertos *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Indique a qué sedes, procesos, trabajadores, contratistas o visitantes aplica esta política..."
                  value={additionalPolicyForm.scope}
                  onChange={(e) => setAdditionalPolicyForm({ ...additionalPolicyForm, scope: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Introducción Institucional *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Redacte la declaración introductoria de la Gerencia General para esta política..."
                  value={additionalPolicyForm.introduction}
                  onChange={(e) => setAdditionalPolicyForm({ ...additionalPolicyForm, introduction: e.target.value, declaration: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-800 leading-relaxed"
                />
              </div>

              {/* Compromisos Numerados de la Política Adicional */}
              <div className="space-y-2.5 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <label className="font-black text-slate-900 uppercase text-[11px] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-teal-700" />
                    <span>Compromisos Institucionales de la Política ({additionalPolicyForm.commitments.length})</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = String(additionalPolicyForm.commitments.length + 1).padStart(2, '0');
                      setAdditionalPolicyForm({
                        ...additionalPolicyForm,
                        commitments: [
                          ...additionalPolicyForm.commitments,
                          {
                            id: `add-comp-${Date.now()}`,
                            code: `COMP-${nextIdx}`,
                            title: 'Nuevo Compromiso de la Política',
                            description: 'Describa el compromiso específico que la organización asume...',
                            isMandatoryLegal: false,
                            legalArticle: additionalPolicyForm.legalReference || 'Decreto 1072 de 2015',
                            isActive: true
                          }
                        ]
                      });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Agregar Compromiso</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {additionalPolicyForm.commitments.map((comp, idx) => (
                    <div key={comp.id} className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1">
                          <span className="w-6 h-6 rounded-md bg-teal-700 text-white flex items-center justify-center font-black text-[11px] shrink-0">
                            {idx + 1}
                          </span>
                          <input
                            type="text"
                            value={comp.code}
                            onChange={(e) => {
                              const next = additionalPolicyForm.commitments.map(c =>
                                c.id === comp.id ? { ...c, code: e.target.value } : c
                              );
                              setAdditionalPolicyForm({ ...additionalPolicyForm, commitments: next });
                            }}
                            className="w-24 px-2 py-1 rounded border border-slate-300 font-mono text-[10px] font-bold text-teal-900 bg-teal-50"
                          />
                          <input
                            type="text"
                            value={comp.title}
                            onChange={(e) => {
                              const next = additionalPolicyForm.commitments.map(c =>
                                c.id === comp.id ? { ...c, title: e.target.value } : c
                              );
                              setAdditionalPolicyForm({ ...additionalPolicyForm, commitments: next });
                            }}
                            placeholder="Título del compromiso..."
                            className="flex-1 px-2.5 py-1 rounded border border-slate-300 font-bold text-xs text-slate-900"
                          />
                        </div>
                        {additionalPolicyForm.commitments.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              setAdditionalPolicyForm({
                                ...additionalPolicyForm,
                                commitments: additionalPolicyForm.commitments.filter(c => c.id !== comp.id)
                              });
                            }}
                            className="p-1 rounded text-rose-500 hover:bg-rose-50 cursor-pointer"
                            title="Eliminar compromiso"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={2}
                        value={comp.description}
                        onChange={(e) => {
                          const next = additionalPolicyForm.commitments.map(c =>
                            c.id === comp.id ? { ...c, description: e.target.value } : c
                          );
                          setAdditionalPolicyForm({ ...additionalPolicyForm, commitments: next });
                        }}
                        placeholder="Descripción detallada del compromiso..."
                        className="w-full p-2 rounded-lg border border-slate-300 text-xs text-slate-800"
                      />
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-500 font-semibold shrink-0">Base Jurídica:</span>
                        <input
                          type="text"
                          value={comp.legalArticle}
                          onChange={(e) => {
                            const next = additionalPolicyForm.commitments.map(c =>
                              c.id === comp.id ? { ...c, legalArticle: e.target.value } : c
                            );
                            setAdditionalPolicyForm({ ...additionalPolicyForm, commitments: next });
                          }}
                          className="flex-1 px-2 py-1 rounded border border-slate-200 text-[10px] text-slate-600 italic"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Cláusula de Cierre y Destinación de Recursos *
                </label>
                <textarea
                  rows={2}
                  required
                  value={additionalPolicyForm.closingStatement}
                  onChange={(e) => setAdditionalPolicyForm({ ...additionalPolicyForm, closingStatement: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">Marco Normativo / Referencia</label>
                  <input
                    type="text"
                    placeholder="Ej: Resolución 1075 de 1992, Decreto 1072 de 2015..."
                    value={additionalPolicyForm.legalReference}
                    onChange={(e) => setAdditionalPolicyForm({ ...additionalPolicyForm, legalReference: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha de Emisión *</label>
                  <input
                    type="date"
                    required
                    value={additionalPolicyForm.issuedDate}
                    onChange={(e) => setAdditionalPolicyForm({ ...additionalPolicyForm, issuedDate: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={additionalPolicyForm.isActive}
                    onChange={(e) => setAdditionalPolicyForm({ ...additionalPolicyForm, isActive: e.target.checked })}
                    className="rounded text-teal-700 w-4 h-4"
                  />
                  <span>Política activa y visible en el documento institucional</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAdditionalPolicyModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold flex items-center gap-1.5 shadow-md shadow-teal-700/20 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{editingAdditionalPolicyId ? 'Guardar Cambios' : 'Guardar Política Adicional'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
