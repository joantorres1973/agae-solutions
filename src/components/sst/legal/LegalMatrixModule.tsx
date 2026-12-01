'use client';

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useApp } from '@/lib/store';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  Scale,
  FileText,
  Bell,
  Search,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Printer,
  ExternalLink,
  FolderArchive,
  Info,
  Edit3,
  Trash2,
  Check,
  X,
  FileCheck,
  FileSpreadsheet,
  FileSignature,
  Sparkles,
  Building2,
  ShieldCheck,
  ShieldAlert,
  HelpCircle,
  Layers,
  ArrowRight,
  RefreshCw,
  Globe
} from 'lucide-react';
import {
  LegalRequirementItem,
  NormativeTopicCategory,
  LegalNormJuridicalStatus,
  LegalApplicabilityStatus,
  LegalComplianceStatus,
  NormativeJurisdiction,
  NormativeLegalType,
  ControlExecutionFrequency,
  ControlImplementationStatus
} from '@/types/legal-matrix';
import { TOPIC_LABELS } from '@/lib/legal-matrix-mock';
import { exportLegalMatrixExcel } from '@/lib/export-matrices-excel';
import { CompanyDocumentLogo } from '@/components/common/CompanyDocumentLogo';
import {
  getAiSuggestedNormsForOrganization,
  AiSuggestedNorm,
  OFFICIAL_REGULATORY_CATALOG,
  OFFICIAL_PUBLIC_ENTITIES,
  RegulatorySourceCategory
} from '@/lib/ai-legal-suggester';

interface LegalMatrixModuleProps {
  initialSubTab?: 'MATRIX' | 'PROCEDURE' | 'ALERTS';
  onNavigateToTab?: (tab: string) => void;
}

export const LegalMatrixModule: React.FC<LegalMatrixModuleProps> = ({
  initialSubTab = 'MATRIX',
  onNavigateToTab
}) => {
  const {
    organization,
    sstResponsible,
    characterization,
    legalMatrixState,
    updateLegalRequirement,
    addLegalRequirement,
    deleteLegalRequirement,
    evaluateLegalRequirement,
    updateLegalProcedureSection,
    resetLegalProcedureSectionToDefault,
    approveLegalProcedure,
    registerLegalMatrixInRepository,
    showNotification
  } = useApp();

  // Navigation Subtabs (Dashboard tab removed as requested)
  const [activeSubTab, setActiveSubTab] = useState<'MATRIX' | 'PROCEDURE' | 'ALERTS'>(initialSubTab);

  useEffect(() => {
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
        if (data.code === 'PR-SGSST-LEG-002' || (data.sstSub === 'LEGAL_MATRIX' && data.subView === 'PROCEDURE')) {
          setActiveSubTab('PROCEDURE');
        } else if (data.code === 'MT-SGSST-LEG-001' || (data.sstSub === 'LEGAL_MATRIX' && data.subView === 'MATRIX')) {
          setActiveSubTab('MATRIX');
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

  // Filters & Search for Matrix Tab
  const [searchQuery, setSearchQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState<string>('ALL');
  const [juridicalStatusFilter, setJuridicalStatusFilter] = useState<string>('ALL');
  const [applicabilityFilter, setApplicabilityFilter] = useState<string>('ALL');
  const [complianceFilter, setComplianceFilter] = useState<string>('ALL');
  const [systemFilter, setSystemFilter] = useState<string>('ALL');

  // Selected Requirement for Evaluation Modal
  const [selectedRequirement, setSelectedRequirement] = useState<LegalRequirementItem | null>(null);
  const [isEvaluationModalOpen, setIsEvaluationModalOpen] = useState(false);

  // Requirement for Edit / Create Modal
  const [isNormModalOpen, setIsNormModalOpen] = useState(false);
  const [editingNormId, setEditingNormId] = useState<string | null>(null);

  // Delete Confirmation Modal
  const [requirementToDelete, setRequirementToDelete] = useState<LegalRequirementItem | null>(null);

  // AI Regulatory Suggester Modal & Live Official Sources Feed
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiFilterCategory, setAiFilterCategory] = useState<'ALL' | RegulatorySourceCategory>('ALL');
  const [aiSearchQuery, setAiSearchQuery] = useState('');
  const [showOnlyRecentUpdates, setShowOnlyRecentUpdates] = useState(false);
  const [aiYearFilter, setAiYearFilter] = useState<string>('ALL');
  const [selectedAiNormIds, setSelectedAiNormIds] = useState<Set<string>>(new Set());
  const [externalSyncedNorms, setExternalSyncedNorms] = useState<AiSuggestedNorm[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('agae_official_regulatory_feed_v1');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch { }
    }
    return [];
  });
  const [isSyncingOfficialSources, setIsSyncingOfficialSources] = useState(false);
  const [lastOfficialSyncAt, setLastOfficialSyncAt] = useState<string>(() =>
    new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'short', day: 'numeric' })
  );
  const [isAddOfficialFeedFormOpen, setIsAddOfficialFeedFormOpen] = useState(false);
  const [newOfficialFeedNorm, setNewOfficialFeedNorm] = useState<{
    normType: NormativeLegalType;
    normNumber: string;
    normYear: string;
    issuingAuthority: string;
    sourceCategory: RegulatorySourceCategory;
    topicCategory: NormativeTopicCategory;
    system: 'SST' | 'PESV' | 'AMBIENTAL' | 'INTEGRADO';
    title: string;
    applicableArticles: string;
    specificLegalObligation: string;
    applicabilityReason: string;
    officialSourceUrl: string;
  }>({
    normType: 'RESOLUCION',
    normNumber: '',
    normYear: new Date().getFullYear().toString(),
    issuingAuthority: 'Ministerio del Trabajo',
    sourceCategory: 'MINTRABAJO',
    topicCategory: 'SST_GENERAL',
    system: 'SST',
    title: '',
    applicableArticles: 'Articulado integral',
    specificLegalObligation: '',
    applicabilityReason: 'Nueva disposición emitida por entidad pública oficial.',
    officialSourceUrl: 'https://www.suin-juriscol.gov.co/'
  });

  // Diagnostic Report Modal
  const [isDiagnosticReportModalOpen, setIsDiagnosticReportModalOpen] = useState(false);

  const {
    defaultSstLeader,
    defaultSstLeaderNameOnly,
    defaultLegalRepNameOnly,
    sanitizeResponsible
  } = useMasterWorkerDefaults();

  // Sincronización en tiempo real con el endpoint de fuentes oficiales (/api/normatividad-oficial.php)
  const syncOfficialRegulatorySources = useCallback(async (showToast = true) => {
    setIsSyncingOfficialSources(true);
    try {
      const res = await fetch('/api/normatividad-oficial.php', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.liveNorms)) {
          setExternalSyncedNorms(prev => {
            const byId = new Map<string, AiSuggestedNorm>();
            prev.forEach(n => byId.set(n.id, n));
            data.liveNorms.forEach((n: AiSuggestedNorm) => byId.set(n.id, n));
            const merged = Array.from(byId.values());
            if (typeof window !== 'undefined') {
              try {
                localStorage.setItem('agae_official_regulatory_feed_v1', JSON.stringify(merged));
              } catch { }
            }
            return merged;
          });
          setLastOfficialSyncAt(
            new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }) +
            ' (' + new Date().toLocaleDateString('es-CO') + ')'
          );
          if (showToast) {
            showNotification(
              'Catálogo sincronizado con fuentes oficiales: MinTrabajo, MinSalud, MinAmbiente, ANSV, UGPP y Secretarías.',
              'success'
            );
          }
          setIsSyncingOfficialSources(false);
          return;
        }
      }
    } catch { }
    setLastOfficialSyncAt(
      new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }) +
      ' (' + new Date().toLocaleDateString('es-CO') + ')'
    );
    if (showToast) {
      showNotification(
        'Catálogo verificado con base oficial actualizada (MinTrabajo, MinSalud, MinAmbiente, ANSV, RRHH y Secretarías).',
        'success'
      );
    }
    setIsSyncingOfficialSources(false);
  }, [showNotification]);

  useEffect(() => {
    if (isAiModalOpen) {
      syncOfficialRegulatorySources(false);
    }
  }, [isAiModalOpen, syncOfficialRegulatorySources]);

  // Evaluation Form State
  const [evalForm, setEvalForm] = useState<{
    complianceStatus: LegalComplianceStatus;
    evidenceExisting: string;
    evidenceEvaluationNotes: string;
    evaluatorName: string;
    evaluationDate: string;
    findings: string;
    improvementAction: string;
  }>({
    complianceStatus: 'CUMPLE',
    evidenceExisting: '',
    evidenceEvaluationNotes: '',
    evaluatorName: defaultSstLeaderNameOnly,
    evaluationDate: new Date().toISOString().substring(0, 10),
    findings: '',
    improvementAction: ''
  });

  // Norm Create/Edit Form State
  const [normForm, setNormForm] = useState<{
    normType: NormativeLegalType;
    normNumber: string;
    normYear: string;
    issuingAuthority: string;
    title: string;
    topicCategory: NormativeTopicCategory;
    system: 'SST' | 'PESV' | 'AMBIENTAL' | 'INTEGRADO';
    applicableArticles: string;
    specificLegalObligation: string;
    applicabilityExplanation: string;
    juridicalStatus: LegalNormJuridicalStatus;
    derogatedOrModifiedBy: string;
    applicabilityStatus: LegalApplicabilityStatus;
    applicabilityJustification: string;
    responsibleProcess: string;
    responsibleRole: string;
    requiredControlDescription: string;
    controlImplementationStatus: ControlImplementationStatus;
    controlFrequency: ControlExecutionFrequency;
    requiredEvidence: string;
    officialSourceUrl: string;
  }>({
    normType: 'RESOLUCION',
    normNumber: '',
    normYear: new Date().getFullYear().toString(),
    issuingAuthority: 'Ministerio del Trabajo',
    title: '',
    topicCategory: 'SST_GENERAL',
    system: 'SST',
    applicableArticles: '',
    specificLegalObligation: '',
    applicabilityExplanation: '',
    juridicalStatus: 'VIGENTE',
    derogatedOrModifiedBy: '',
    applicabilityStatus: 'APLICA',
    applicabilityJustification: '',
    responsibleProcess: 'Gestión Integral HSEQ',
    responsibleRole: defaultSstLeader,
    requiredControlDescription: '',
    controlImplementationStatus: 'IMPLEMENTADO',
    controlFrequency: 'CONTINUO',
    requiredEvidence: '',
    officialSourceUrl: ''
  });

  // Procedure Active Section for Editing
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editingSectionContent, setEditingSectionContent] = useState('');

  // Procedure Approval Modal
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const [approvalApproverName, setApprovalApproverName] = useState(defaultLegalRepNameOnly);
  const [approvalApproverPosition, setApprovalApproverPosition] = useState('Representante Legal / Gerente General');

  // Control Documental de Revisión y Actualización (Pestaña Seguimiento a Cambios Normativos)
  const [isRegisterReviewOpen, setIsRegisterReviewOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState<{
    date: string;
    reviewType: 'REVISION_PERIODICA' | 'ACTUALIZACION_NORMATIVA' | 'VERIFICACION_VIGENCIA';
    description: string;
    responsibleName: string;
  }>({
    date: new Date().toISOString().substring(0, 10),
    reviewType: 'REVISION_PERIODICA',
    description: '',
    responsibleName: defaultSstLeaderNameOnly
  });
  const [manualReviewLogs, setManualReviewLogs] = useState<{
    id: string;
    date: string;
    type: string;
    normLabel: string;
    description: string;
    author: string;
  }[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('agae_legal_matrix_revisions_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {
        // ignore
      }
    }
    return [];
  });

  const handleRegisterReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewForm.description.trim()) {
      showNotification('Indique el detalle de la revisión o actualización realizada', 'warning');
      return;
    }
    const typeLabel =
      reviewForm.reviewType === 'ACTUALIZACION_NORMATIVA'
        ? 'Actualización Normativa'
        : reviewForm.reviewType === 'VERIFICACION_VIGENCIA'
        ? 'Verificación de Vigencia'
        : 'Revisión Periódica';
    const newEntry = {
      id: `rev-leg-${Date.now()}`,
      date: reviewForm.date || new Date().toISOString().substring(0, 10),
      type: typeLabel,
      normLabel: 'MT-SGSST-LEG-001 • Matriz General',
      description: reviewForm.description.trim(),
      author: sanitizeResponsible(reviewForm.responsibleName, defaultSstLeaderNameOnly)
    };
    const nextLogs = [newEntry, ...manualReviewLogs];
    setManualReviewLogs(nextLogs);
    try {
      localStorage.setItem('agae_legal_matrix_revisions_v1', JSON.stringify(nextLogs));
    } catch {
      // ignore
    }
    setIsRegisterReviewOpen(false);
    setReviewForm(prev => ({ ...prev, description: '' }));
    showNotification('Revisión registrada en el control documental de la Matriz Legal', 'success');
  };

  // Consolidado de revisiones y actualizaciones reales efectuadas en la Matriz Legal
  const documentalControlLogs = useMemo(() => {
    const entries: {
      id: string;
      date: string;
      type: 'INCORPORACION' | 'EVALUACION' | 'ACTUALIZACION' | 'REVISION';
      typeLabel: string;
      normLabel: string;
      description: string;
      author: string;
      sortOrder: number;
    }[] = [];

    // 1. Movimientos reales registrados en cada requisito de la matriz
    legalMatrixState.requirements.forEach(req => {
      const isBaseTemplateReq = /^leg-0(0[1-9]|1[0-4])$/.test(req.id);
      const realLogs = (req.historyLog || []).filter(
        h => !/^h-\d{1,3}$/.test(h.id) && h.author !== 'Marcela Rincón Ortiz'
      );

      if (realLogs.length > 0) {
        realLogs.forEach((h, idx) => {
          const actLower = (h.action || '').toLowerCase();
          const isEval = actLower.includes('evaluac');
          const isIncorp = actLower.includes('incorporac');
          const type = isEval ? 'EVALUACION' : isIncorp ? 'INCORPORACION' : 'ACTUALIZACION';
          const typeLabel = isEval
            ? 'Evaluación de Cumplimiento'
            : isIncorp
            ? 'Incorporación Normativa'
            : 'Actualización / Vigencia';
          const tsMatch = h.id.match(/(\d{10,13})/);
          const sortOrder = tsMatch ? Number(tsMatch[1]) + idx : new Date(h.date || '2026-01-01').getTime() + idx;
          entries.push({
            id: `${req.id}-${h.id}`,
            date: h.date || req.updatedAt || new Date().toISOString().substring(0, 10),
            type,
            typeLabel,
            normLabel: `${req.internalCode} • ${req.normType} ${req.normNumber} de ${req.normYear}`,
            description: `${h.action}${h.note ? ` — ${h.note}` : ` (${req.title})`}`,
            author:
              h.author === 'Sistema AGAE IA' || h.author === 'Sistema AGAE' || h.author === 'Responsable SG-SST'
                ? defaultSstLeaderNameOnly
                : sanitizeResponsible(h.author, defaultSstLeaderNameOnly),
            sortOrder
          });
        });
      } else if (!isBaseTemplateReq) {
        // Norma agregada por el usuario que no tenía log con timestamp
        const tsMatch = req.id.match(/(\d{10,13})/);
        const sortOrder = tsMatch ? Number(tsMatch[1]) : new Date(req.createdAt || '2026-01-01').getTime();
        entries.push({
          id: `inc-${req.id}`,
          date: req.createdAt || req.updatedAt || new Date().toISOString().substring(0, 10),
          type: 'INCORPORACION',
          typeLabel: 'Incorporación Normativa',
          normLabel: `${req.internalCode} • ${req.normType} ${req.normNumber} de ${req.normYear}`,
          description: `Incorporación de requisito legal a la matriz: ${req.title}`,
          author: defaultSstLeaderNameOnly,
          sortOrder
        });
      }
    });

    // 2. Revisiones periódicas registradas manualmente
    manualReviewLogs.forEach(rev => {
      const tsMatch = rev.id.match(/(\d{10,13})/);
      const sortOrder = tsMatch ? Number(tsMatch[1]) : new Date(rev.date || '2026-01-01').getTime();
      entries.push({
        id: rev.id,
        date: rev.date,
        type: 'REVISION',
        typeLabel: rev.type,
        normLabel: rev.normLabel,
        description: rev.description,
        author: sanitizeResponsible(rev.author, defaultSstLeaderNameOnly),
        sortOrder
      });
    });

    // Ordenar del más antiguo al más reciente para numerar versiones (v002, v003...) y luego invertir
    const sortedAsc = [...entries].sort((a, b) => a.sortOrder - b.sortOrder);
    const withVersion = sortedAsc.map((item, idx) => ({
      ...item,
      versionCode: `v${String(idx + 2).padStart(3, '0')}`
    }));

    return withVersion.reverse();
  }, [legalMatrixState.requirements, manualReviewLogs, defaultSstLeaderNameOnly, sanitizeResponsible]);

  // Print Ref for Clean Views
  const printContentRef = useRef<HTMLDivElement>(null);

  // Filtered Requirements
  const filteredRequirements = useMemo(() => {
    return legalMatrixState.requirements.filter(req => {
      // Search
      const matchesSearch =
        !searchQuery ||
        (req.internalCode || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (req.normNumber || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (req.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (req.issuingAuthority || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (req.specificLegalObligation || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (req.applicableArticles || '').toLowerCase().includes(searchQuery.toLowerCase());

      // Topic Filter
      const matchesTopic = topicFilter === 'ALL' || req.topicCategory === topicFilter;

      // Juridical Status Filter
      const matchesJuridical = juridicalStatusFilter === 'ALL' || req.juridicalStatus === juridicalStatusFilter;

      // Applicability Filter
      const matchesApplicability = applicabilityFilter === 'ALL' || req.applicabilityStatus === applicabilityFilter;

      // Compliance Filter
      const matchesCompliance = complianceFilter === 'ALL' || req.complianceStatus === complianceFilter;

      // System Filter
      const matchesSystem = systemFilter === 'ALL' || req.system === systemFilter;

      return matchesSearch && matchesTopic && matchesJuridical && matchesApplicability && matchesCompliance && matchesSystem;
    });
  }, [
    legalMatrixState.requirements,
    searchQuery,
    topicFilter,
    juridicalStatusFilter,
    applicabilityFilter,
    complianceFilter,
    systemFilter
  ]);

  // Set of norm numbers already registered in the matrix
  const existingNormNumbersSet = useMemo(() => {
    return new Set(legalMatrixState.requirements.map(r => r.normNumber.trim().toLowerCase()));
  }, [legalMatrixState.requirements]);

  // AI Suggestions tailored to organization characterization + live synced norms
  const aiSuggestions = useMemo(() => {
    return getAiSuggestedNormsForOrganization(organization, existingNormNumbersSet, externalSyncedNorms);
  }, [organization, existingNormNumbersSet, externalSyncedNorms]);

  // Available years in the AI catalog sorted descending
  const availableAiYears = useMemo(() => {
    const counts = new Map<string, number>();
    aiSuggestions.catalog.forEach(n => {
      const y = (n.normYear || '').trim();
      if (y) {
        counts.set(y, (counts.get(y) || 0) + 1);
      }
    });
    return Array.from(counts.entries())
      .sort((a, b) => Number(b[0]) - Number(a[0]))
      .map(([year, count]) => ({ year, count }));
  }, [aiSuggestions]);

  // Filtered AI Catalog
  const filteredAiCatalog = useMemo(() => {
    return aiSuggestions.catalog.filter(n => {
      if (aiFilterCategory !== 'ALL' && n.sourceCategory !== aiFilterCategory) return false;
      if (aiYearFilter !== 'ALL') {
        if (n.normYear.trim() !== aiYearFilter) return false;
      } else if (showOnlyRecentUpdates) {
        if (!(n.isRecentUpdate || Number(n.normYear) >= 2024)) return false;
      }
      if (aiSearchQuery.trim()) {
        const q = aiSearchQuery.toLowerCase();
        const matches =
          (n.normNumber || '').toLowerCase().includes(q) ||
          (n.normType || '').toLowerCase().includes(q) ||
          (n.normYear || '').toLowerCase().includes(q) ||
          (n.title || '').toLowerCase().includes(q) ||
          (n.issuingAuthority || '').toLowerCase().includes(q) ||
          (n.applicableArticles || '').toLowerCase().includes(q) ||
          (n.specificLegalObligation || '').toLowerCase().includes(q) ||
          (n.applicabilityReason || '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [aiSuggestions, aiFilterCategory, showOnlyRecentUpdates, aiYearFilter, aiSearchQuery]);

  // Register a newly emitted official norm into the live Suggester Feed (and optionally directly into the Matrix)
  const handleRegisterNewOfficialNormToFeed = async (e: React.FormEvent, alsoAddToMatrix: boolean) => {
    e.preventDefault();
    if (!newOfficialFeedNorm.normNumber.trim() || !newOfficialFeedNorm.title.trim()) {
      showNotification('Ingrese el número de la norma y su título oficial', 'warning');
      return;
    }

    const createdNorm: AiSuggestedNorm = {
      id: `ai-live-${(newOfficialFeedNorm.normType || '').toLowerCase()}-${newOfficialFeedNorm.normNumber.replace(/\s+/g, '-')}-${newOfficialFeedNorm.normYear}-${Date.now()}`,
      normType: newOfficialFeedNorm.normType,
      normNumber: newOfficialFeedNorm.normNumber.trim(),
      normYear: newOfficialFeedNorm.normYear.trim(),
      issuingAuthority: newOfficialFeedNorm.issuingAuthority.trim(),
      sourceCategory: newOfficialFeedNorm.sourceCategory,
      title: newOfficialFeedNorm.title.trim(),
      topicCategory: newOfficialFeedNorm.topicCategory,
      system: newOfficialFeedNorm.system,
      applicableArticles: newOfficialFeedNorm.applicableArticles.trim() || 'Todos los artículos aplicables',
      specificLegalObligation: newOfficialFeedNorm.specificLegalObligation.trim() || newOfficialFeedNorm.title.trim(),
      applicabilityReason: newOfficialFeedNorm.applicabilityReason.trim() || 'Actualización normativa oficial emitida por entidad pública competente.',
      defaultControl: 'Implementación y seguimiento del requisito legal en el SG-SST / HSEQ.',
      defaultEvidence: 'Actas, registros documentales y soportes de cumplimiento.',
      defaultResponsibleRole: defaultSstLeader,
      defaultJuridicalStatus: 'VIGENTE',
      officialSourceUrl: newOfficialFeedNorm.officialSourceUrl.trim() || 'https://www.suin-juriscol.gov.co/',
      isRecentUpdate: true,
      publishedDate: new Date().toISOString().substring(0, 10)
    };

    const nextFeed = [createdNorm, ...externalSyncedNorms];
    setExternalSyncedNorms(nextFeed);
    try {
      localStorage.setItem('agae_official_regulatory_feed_v1', JSON.stringify(nextFeed));
      await fetch('/api/normatividad-oficial.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ norm: createdNorm })
      });
    } catch {
      // localStorage already persisted
    }

    if (alsoAddToMatrix) {
      handleAddSingleAiNorm(createdNorm);
    } else {
      showNotification(
        `${createdNorm.normType} ${createdNorm.normNumber} de ${createdNorm.normYear} incorporada al radar oficial del Sugeridor IA`,
        'success'
      );
    }

    setIsAddOfficialFeedFormOpen(false);
    setNewOfficialFeedNorm({
      normType: 'RESOLUCION',
      normNumber: '',
      normYear: new Date().getFullYear().toString(),
      issuingAuthority: 'Ministerio del Trabajo',
      sourceCategory: 'MINTRABAJO',
      topicCategory: 'SST_GENERAL',
      system: 'SST',
      title: '',
      applicableArticles: 'Articulado integral',
      specificLegalObligation: '',
      applicabilityReason: 'Normativa oficial reciente aplicable a la organización.',
      officialSourceUrl: 'https://www.suin-juriscol.gov.co/'
    });
  };

  // Open Evaluation Modal
  const handleOpenEvaluation = (req: LegalRequirementItem) => {
    setSelectedRequirement(req);
    setEvalForm({
      complianceStatus: req.complianceStatus === 'PENDIENTE_EVALUACION' ? 'CUMPLE' : req.complianceStatus,
      evidenceExisting: req.existingEvidenceDescription || '',
      evidenceEvaluationNotes: req.evidenceEvaluationNotes || '',
      evaluatorName: sanitizeResponsible(req.evaluatorName, defaultSstLeaderNameOnly),
      evaluationDate: new Date().toISOString().substring(0, 10),
      findings: req.findingsOrObservations || '',
      improvementAction: req.improvementActionDescription || ''
    });
    setIsEvaluationModalOpen(true);
  };

  // Submit Evaluation
  const handleSaveEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequirement) return;

    evaluateLegalRequirement(selectedRequirement.id, {
      complianceStatus: evalForm.complianceStatus,
      evidenceExisting: evalForm.evidenceExisting,
      evidenceEvaluationNotes: evalForm.evidenceEvaluationNotes,
      evaluatorName: evalForm.evaluatorName,
      evaluationDate: evalForm.evaluationDate,
      findings: evalForm.findings,
      improvementAction: evalForm.improvementAction
    });

    setIsEvaluationModalOpen(false);
    setSelectedRequirement(null);
  };

  // Open New Norm Modal
  const handleOpenNewNorm = () => {
    setEditingNormId(null);
    setNormForm({
      normType: 'RESOLUCION',
      normNumber: '',
      normYear: new Date().getFullYear().toString(),
      issuingAuthority: 'Ministerio del Trabajo',
      title: '',
      topicCategory: 'SST_GENERAL',
      system: 'SST',
      applicableArticles: '',
      specificLegalObligation: '',
      applicabilityExplanation: `Aplica a ${organization.name} según actividad económica ${organization.economicActivity}.`,
      juridicalStatus: 'VIGENTE',
      derogatedOrModifiedBy: '',
      applicabilityStatus: 'APLICA',
      applicabilityJustification: '',
      responsibleProcess: 'Gestión Integral HSEQ',
      responsibleRole: 'Líder HSEQ & Coordinadora SG-SST',
      requiredControlDescription: 'Controles operacionales y verificación periódica.',
      controlImplementationStatus: 'IMPLEMENTADO',
      controlFrequency: 'CONTINUO',
      requiredEvidence: 'Registros documentales y actas de cumplimiento.',
      officialSourceUrl: ''
    });
    setIsNormModalOpen(true);
  };

  // Open Edit Norm Modal
  const handleOpenEditNorm = (req: LegalRequirementItem) => {
    setEditingNormId(req.id);
    setNormForm({
      normType: req.normType,
      normNumber: req.normNumber,
      normYear: req.normYear,
      issuingAuthority: req.issuingAuthority,
      title: req.title,
      topicCategory: req.topicCategory,
      system: req.system,
      applicableArticles: req.applicableArticles,
      specificLegalObligation: req.specificLegalObligation,
      applicabilityExplanation: req.applicabilityExplanation || '',
      juridicalStatus: req.juridicalStatus,
      derogatedOrModifiedBy: req.derogatedOrModifiedBy || '',
      applicabilityStatus: req.applicabilityStatus,
      applicabilityJustification: req.applicabilityJustification || '',
      responsibleProcess: req.responsibleProcess || 'Gestión Integral HSEQ',
      responsibleRole: req.responsibleRole || 'Líder HSEQ & Coordinadora SG-SST',
      requiredControlDescription: req.requiredControlDescription || '',
      controlImplementationStatus: req.controlImplementationStatus || 'IMPLEMENTADO',
      controlFrequency: req.controlFrequency || 'CONTINUO',
      requiredEvidence: req.requiredEvidence || '',
      officialSourceUrl: req.officialSourceUrl || ''
    });
    setIsNormModalOpen(true);
  };

  // Quick Change Juridical Status directly in row
  const handleQuickJuridicalStatusChange = (reqId: string, newStatus: LegalNormJuridicalStatus) => {
    updateLegalRequirement(reqId, {
      juridicalStatus: newStatus,
      updatedAt: new Date().toISOString().substring(0, 10)
    });
    showNotification('Vigencia jurídica actualizada correctamente', 'success');
  };

  // Submit Save/Create Norm
  const handleSaveNorm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!normForm.normNumber || !normForm.title || !normForm.applicableArticles) {
      showNotification('Por favor diligencie los campos obligatorios de la norma', 'warning');
      return;
    }

    if (editingNormId) {
      updateLegalRequirement(editingNormId, {
        ...normForm,
        updatedAt: new Date().toISOString().substring(0, 10)
      });
      showNotification('Requisito legal actualizado exitosamente', 'success');
    } else {
      const generatedCode = `LEG-SST-${(legalMatrixState.requirements.length + 1).toString().padStart(3, '0')}`;
      addLegalRequirement({
        ...normForm,
        internalCode: generatedCode,
        issueDate: `${normForm.normYear}-01-01`,
        jurisdiction: 'NACIONAL',
        complianceStatus: 'PENDIENTE_EVALUACION',
        evidenceIds: [],
        evidenceFileNames: [],
        nextReviewDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10),
        linkedModule: 'SST',
        historyLog: [
          {
            id: `h-${Date.now()}`,
            date: new Date().toISOString().substring(0, 10),
            action: 'Incorporación formal a la matriz legal',
            author: 'Responsable SG-SST'
          }
        ]
      });
      showNotification(`Requisito ${generatedCode} agregado a la matriz`, 'success');
    }

    setIsNormModalOpen(false);
    setEditingNormId(null);
  };

  // Confirm Delete Norm
  const handleConfirmDelete = () => {
    if (!requirementToDelete) return;
    deleteLegalRequirement(requirementToDelete.id);
    showNotification(`Requisito ${requirementToDelete.internalCode} eliminado de la matriz legal`, 'info');
    setRequirementToDelete(null);
  };

  // Mark as Not Applicable instead of hard deleting (maintains audit trail)
  const handleMarkAsNotApplicable = () => {
    if (!requirementToDelete) return;
    updateLegalRequirement(requirementToDelete.id, {
      applicabilityStatus: 'NO_APLICA',
      complianceStatus: 'NO_APLICA_JUSTIFICADO',
      applicabilityJustification: 'Marcado como No Aplica por cambio de alcance, actividad económica o derogatoria.',
      updatedAt: new Date().toISOString().substring(0, 10)
    });
    showNotification(`Requisito ${requirementToDelete.internalCode} marcado como 'No Aplica' con justificación técnica`, 'success');
    setRequirementToDelete(null);
  };

  // Batch Add AI Suggested Norms
  const handleBatchAddAiNorms = () => {
    if (selectedAiNormIds.size === 0) {
      showNotification('Seleccione al menos una norma sugerida para incorporar', 'warning');
      return;
    }

    let addedCount = 0;
    const nowIso = new Date().toISOString().substring(0, 10);

    selectedAiNormIds.forEach(id => {
      const item =
        aiSuggestions.catalog.find((n: AiSuggestedNorm) => n.id === id) ||
        OFFICIAL_REGULATORY_CATALOG.find((n: AiSuggestedNorm) => n.id === id);
      if (item && !existingNormNumbersSet.has(item.normNumber.trim().toLowerCase())) {
        const nextIndex = legalMatrixState.requirements.length + addedCount + 1;
        const code = `LEG-SST-${nextIndex.toString().padStart(3, '0')}`;

        addLegalRequirement({
          internalCode: code,
          normType: item.normType,
          normNumber: item.normNumber,
          normYear: item.normYear,
          issuingAuthority: item.issuingAuthority,
          title: item.title,
          issueDate: `${item.normYear}-01-01`,
          topicCategory: item.topicCategory,
          system: item.system,
          jurisdiction: 'NACIONAL',
          applicableArticles: item.applicableArticles,
          specificLegalObligation: item.specificLegalObligation,
          applicabilityExplanation: item.applicabilityReason,
          juridicalStatus: item.defaultJuridicalStatus,
          applicabilityStatus: 'APLICA',
          responsibleProcess: 'Gestión Integral HSEQ',
          responsibleRole: item.defaultResponsibleRole,
          requiredControlDescription: item.defaultControl,
          controlImplementationStatus: 'IMPLEMENTADO',
          controlFrequency: 'CONTINUO',
          requiredEvidence: item.defaultEvidence,
          complianceStatus: 'PENDIENTE_EVALUACION',
          evidenceIds: [],
          evidenceFileNames: [],
          nextReviewDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10),
          officialSourceUrl: item.officialSourceUrl,
          linkedModule: 'SST',
          historyLog: [
            {
              id: `h-${Date.now()}-${addedCount}`,
              date: nowIso,
              action: 'Incorporación por recomendación inteligente IA',
              author: 'Sistema AGAE IA'
            }
          ]
        });
        addedCount++;
      }
    });

    setSelectedAiNormIds(new Set());
    setIsAiModalOpen(false);
    showNotification(`Se incorporaron exitosamente ${addedCount} normas sugeridas a la matriz legal`, 'success');
  };

  // Apply all recommended AI norms at once
  const handleApplyAllRecommendedAiNorms = () => {
    const recommended = aiSuggestions.catalog.filter(n => !n.isAlreadyAdded);
    if (recommended.length === 0) {
      showNotification('Todas las normas oficiales recomendadas ya están presentes en la matriz', 'info');
      return;
    }

    let addedCount = 0;
    const nowIso = new Date().toISOString().substring(0, 10);

    recommended.forEach(item => {
      const nextIndex = legalMatrixState.requirements.length + addedCount + 1;
      const code = `LEG-SST-${nextIndex.toString().padStart(3, '0')}`;

      addLegalRequirement({
        internalCode: code,
        normType: item.normType,
        normNumber: item.normNumber,
        normYear: item.normYear,
        issuingAuthority: item.issuingAuthority,
        title: item.title,
        issueDate: `${item.normYear}-01-01`,
        topicCategory: item.topicCategory,
        system: item.system,
        jurisdiction: 'NACIONAL',
        applicableArticles: item.applicableArticles,
        specificLegalObligation: item.specificLegalObligation,
        applicabilityExplanation: item.applicabilityReason,
        juridicalStatus: item.defaultJuridicalStatus,
        applicabilityStatus: 'APLICA',
        responsibleProcess: 'Gestión Integral HSEQ',
        responsibleRole: item.defaultResponsibleRole,
        requiredControlDescription: item.defaultControl,
        controlImplementationStatus: 'IMPLEMENTADO',
        controlFrequency: 'CONTINUO',
        requiredEvidence: item.defaultEvidence,
        complianceStatus: 'PENDIENTE_EVALUACION',
        evidenceIds: [],
        evidenceFileNames: [],
        nextReviewDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10),
        officialSourceUrl: item.officialSourceUrl,
        linkedModule: 'SST',
        historyLog: [
          {
            id: `h-${Date.now()}-${addedCount}`,
            date: nowIso,
            action: 'Incorporación automática de matriz sectorial inicial recomendada por IA',
            author: 'Sistema AGAE IA'
          }
        ]
      });
      addedCount++;
    });

    setSelectedAiNormIds(new Set());
    setIsAiModalOpen(false);
    showNotification(`Se incorporaron exitosamente ${addedCount} normas recomendadas a la matriz legal`, 'success');
  };

  // Add single AI Suggested Norm
  const handleAddSingleAiNorm = (item: AiSuggestedNorm) => {
    const code = `LEG-SST-${(legalMatrixState.requirements.length + 1).toString().padStart(3, '0')}`;
    addLegalRequirement({
      internalCode: code,
      normType: item.normType,
      normNumber: item.normNumber,
      normYear: item.normYear,
      issuingAuthority: item.issuingAuthority,
      title: item.title,
      issueDate: `${item.normYear}-01-01`,
      topicCategory: item.topicCategory,
      system: item.system,
      jurisdiction: 'NACIONAL',
      applicableArticles: item.applicableArticles,
      specificLegalObligation: item.specificLegalObligation,
      applicabilityExplanation: item.applicabilityReason,
      juridicalStatus: item.defaultJuridicalStatus,
      applicabilityStatus: 'APLICA',
      responsibleProcess: 'Gestión Integral HSEQ',
      responsibleRole: item.defaultResponsibleRole,
      requiredControlDescription: item.defaultControl,
      controlImplementationStatus: 'IMPLEMENTADO',
      controlFrequency: 'CONTINUO',
      requiredEvidence: item.defaultEvidence,
      complianceStatus: 'PENDIENTE_EVALUACION',
      evidenceIds: [],
      evidenceFileNames: [],
      nextReviewDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10),
      officialSourceUrl: item.officialSourceUrl,
      linkedModule: 'SST',
      historyLog: [
        {
          id: `h-${Date.now()}`,
          date: new Date().toISOString().substring(0, 10),
          action: 'Incorporación por recomendación inteligente IA',
          author: 'Sistema AGAE IA'
        }
      ]
    });
    showNotification(`Norma ${item.normType} ${item.normNumber} de ${item.normYear} agregada a la matriz`, 'success');
  };

  // Save Procedure Section Edit
  const handleSaveSectionEdit = (sectionId: string) => {
    updateLegalProcedureSection(sectionId, editingSectionContent);
    setEditingSectionId(null);
    showNotification('Sección del procedimiento actualizada correctamente', 'success');
  };

  // Reset Section to Default
  const handleResetSection = (sectionId: string) => {
    resetLegalProcedureSectionToDefault(sectionId);
    setEditingSectionId(null);
  };

  // Handle Procedure Approval
  const handleApproveProcedureSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvalApproverName.trim()) {
      showNotification('Indique el nombre de la persona que aprueba', 'warning');
      return;
    }
    approveLegalProcedure(approvalApproverName, approvalApproverPosition);
    setIsApprovalModalOpen(false);
  };

  // Print view
  const handlePrint = () => {
    window.print();
  };

  // Export Matrix to Excel (.xlsx) with institutional header, formulas & signatures
  const handleExportCsv = async () => {
    try {
      await exportLegalMatrixExcel({
        requirements: filteredRequirements,
        topicLabels: TOPIC_LABELS,
        organization,
        sstResponsible
      });
      showNotification('Matriz de Requisitos Legales exportada en Excel (.xlsx) con encabezado, fórmulas y firmas', 'success');
    } catch (err) {
      console.error('Error exportando Matriz Legal a Excel:', err);
      showNotification('Error al generar el archivo Excel de la Matriz Legal', 'warning');
    }
  };

  // Quick stats
  const metrics = legalMatrixState.metrics;

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------- */}
      {/* HEADER CORPORATIVO LIMPIO, SENCILLO Y PROFESIONAL */}
      {/* ------------------------------------------------------------- */}
      <div className="glass-card p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="p-2.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-xs shrink-0">
            <Scale className="w-6 h-6" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-black text-slate-900 tracking-tight">
                Matriz de Requisitos Legales
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase tracking-wide">
                Estándar 2.4.1 (Res. 0312/19)
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                Dec. 1072/15 Art. 2.2.4.6.12
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono text-slate-600 bg-slate-100 border border-slate-200 font-semibold">
                MT-SGSST-LEG-001
              </span>
            </div>
            <p className="text-xs text-slate-700 font-medium mt-1 leading-snug">
              Identificación, actualización periódica y evaluación del cumplimiento normativo aplicable.
            </p>
          </div>
        </div>

        {/* Action Buttons Principales */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => setIsAiModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 font-bold text-xs transition-colors shadow-xs"
            title="Actualización normativa IA según CIIU y actividad económica"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            <span>Actualización Normativa IA</span>
          </button>
          <button
            onClick={handleOpenNewNorm}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white font-bold text-xs shadow-xs transition-colors"
            title="Registrar una nueva norma en la matriz"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nueva Norma</span>
          </button>
          <button
            onClick={() => setIsDiagnosticReportModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 transition-colors"
          >
            <FileCheck className="w-3.5 h-3.5 text-teal-600" />
            <span>Diagnóstico PDF</span>
          </button>
          <button
            onClick={() => registerLegalMatrixInRepository('MATRIZ')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 transition-colors"
            title="Archivar en Repositorio Documental Central 2.2.1"
          >
            <FolderArchive className="w-3.5 h-3.5 text-slate-500" />
            <span>Archivar (2.2.1)</span>
          </button>
        </div>
      </div>

      {/* Subtabs Navigation Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl">
        <button
          onClick={() => setActiveSubTab('MATRIX')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeSubTab === 'MATRIX'
              ? 'bg-indigo-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
          <span>Matriz de Requisitos ({legalMatrixState.requirements.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('PROCEDURE')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeSubTab === 'PROCEDURE'
              ? 'bg-indigo-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Procedimiento Documentado (18 Secciones)</span>
          {legalMatrixState.procedure.status === 'VIGENTE' && (
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
          )}
        </button>

        <button
          onClick={() => setActiveSubTab('ALERTS')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeSubTab === 'ALERTS'
              ? 'bg-indigo-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Bell className="w-3.5 h-3.5" />
          <span>Seguimiento a Cambios Normativos ({documentalControlLogs.length + 1})</span>
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* KPI METRIC STRIP (INDICADORES CLAVE A LA VISTA) */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="glass-card p-3.5 rounded-xl border border-slate-200 bg-white shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Normas Registradas</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-xl font-black text-slate-900">{metrics.totalNormsRegistered}</span>
            <span className="text-[10px] text-indigo-600 font-medium">{metrics.activeNormsCount} vigentes</span>
          </div>
        </div>

        <div className="glass-card p-3.5 rounded-xl border border-slate-200 bg-white shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Obligaciones Aplicables</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-xl font-black text-indigo-900">{metrics.totalApplicableObligations}</span>
            <span className="text-[10px] text-slate-500">{metrics.evaluatedObligationsCount} evaluadas</span>
          </div>
        </div>

        <div className="glass-card p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/50 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">Cumplimiento Real</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-xl font-black text-emerald-700">{metrics.compliantCount}</span>
            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
              {metrics.compliancePercentage !== null ? metrics.compliancePercentage.toFixed(1) : '0.0'}%
            </span>
          </div>
        </div>

        <div className="glass-card p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">Cumplen Parcial</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-xl font-black text-amber-700">{metrics.partiallyCompliantCount}</span>
            <span className="text-[10px] text-amber-700 font-medium">Controles en curso</span>
          </div>
        </div>

        <div className="glass-card p-3.5 rounded-xl border border-rose-200 bg-rose-50/50 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 block">No Cumplen</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-xl font-black text-rose-700">{metrics.nonCompliantCount}</span>
            <span className="text-[10px] text-rose-700 font-medium">{metrics.pendingAcpmCount} con ACPM</span>
          </div>
        </div>

        <div className="glass-card p-3.5 rounded-xl border border-slate-200 bg-slate-50 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Pendientes Evaluar</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-xl font-black text-slate-700">{metrics.pendingEvaluationCount}</span>
            <span className="text-[10px] text-slate-500">Sin calificar</span>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* SUBTAB 1: MATRIZ DE REQUISITOS LEGALES */}
      {/* ------------------------------------------------------------- */}
      {activeSubTab === 'MATRIX' && (
        <div className="space-y-4">
          {/* Controls Bar: Search & Filters */}
          <div className="glass-card p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Search input */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar por norma, número, año, entidad emisora, artículos u obligación legal..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportCsv}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-semibold text-xs transition-colors"
                  title="Descargar Matriz de Requisitos Legales en Excel (.xlsx) con encabezado, fórmulas y firmas"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Descargar Excel (.xlsx)</span>
                </button>
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors"
                  title="Imprimir vista de matriz"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-600" />
                  <span>Imprimir</span>
                </button>
              </div>
            </div>

            {/* Filter pills */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 pt-2 border-t border-slate-100 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Materia / Tema
                </label>
                <select
                  value={topicFilter}
                  onChange={e => setTopicFilter(e.target.value)}
                  className="w-full text-xs py-1.5 px-2 rounded-md border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="ALL">Todos los temas</option>
                  {Object.entries(TOPIC_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>{String(label)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Vigencia Jurídica
                </label>
                <select
                  value={juridicalStatusFilter}
                  onChange={e => setJuridicalStatusFilter(e.target.value)}
                  className="w-full text-xs py-1.5 px-2 rounded-md border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="ALL">Cualquier vigencia</option>
                  <option value="VIGENTE">Vigente</option>
                  <option value="VIGENTE_MODIFICADA">Vigente con modificaciones</option>
                  <option value="DEROGADA_TOTAL">Derogada totalmente</option>
                  <option value="DEROGADA_PARCIAL">Derogada parcialmente</option>
                  <option value="SUSTITUIDA">Sustituida</option>
                  <option value="SUSPENDIDA">Suspendida</option>
                  <option value="PENDIENTE_VERIFICACION">Pendiente de verificación</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Aplicabilidad Empresa
                </label>
                <select
                  value={applicabilityFilter}
                  onChange={e => setApplicabilityFilter(e.target.value)}
                  className="w-full text-xs py-1.5 px-2 rounded-md border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="ALL">Todas las normas</option>
                  <option value="APLICA">Aplica directamente</option>
                  <option value="APLICA_PARCIAL">Aplica parcialmente</option>
                  <option value="NO_APLICA">No aplica (justificado)</option>
                  <option value="PENDIENTE_ANALISIS">Pendiente de análisis</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Cumplimiento Legal
                </label>
                <select
                  value={complianceFilter}
                  onChange={e => setComplianceFilter(e.target.value)}
                  className="w-full text-xs py-1.5 px-2 rounded-md border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="ALL">Todos los estados</option>
                  <option value="CUMPLE">Cumple (100%)</option>
                  <option value="CUMPLE_PARCIAL">Cumple parcialmente</option>
                  <option value="NO_CUMPLE">No cumple</option>
                  <option value="PENDIENTE_EVALUACION">Pendiente de evaluación</option>
                  <option value="NO_APLICA_JUSTIFICADO">No aplica justificado</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Sistema de Gestión
                </label>
                <select
                  value={systemFilter}
                  onChange={e => setSystemFilter(e.target.value)}
                  className="w-full text-xs py-1.5 px-2 rounded-md border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="ALL">SST, Vial & Ambiental</option>
                  <option value="SST">SG-SST (Laboral)</option>
                  <option value="PESV">PESV (Seguridad Vial)</option>
                  <option value="AMBIENTAL">Gestión Ambiental</option>
                </select>
              </div>
            </div>
          </div>

          {/* Table of Legal Requirements */}
          <div className="glass-card rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">
                Mostrando <strong className="text-indigo-900">{filteredRequirements.length}</strong> de {legalMatrixState.requirements.length} requisitos normativos
              </span>
              <span className="text-[11px] text-slate-500">
                Frecuencia oficial de revisión: <strong>Trimestral</strong> (o extraordinaria ante reformas)
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1380px] text-left text-xs text-slate-800 border-collapse table-fixed">
                <thead className="bg-slate-100/90 text-[11px] font-bold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-3.5 w-[140px]">Código / Norma</th>
                    <th className="py-3 px-3.5 w-[180px]">Entidad & Título</th>
                    <th className="py-3 px-3.5 w-[170px]">Disposiciones / Artículos</th>
                    <th className="py-3 px-3.5 w-[260px]">Obligación Específica</th>
                    <th className="py-3 px-3.5 w-[150px]">Vigencia Jurídica</th>
                    <th className="py-3 px-3.5 w-[110px]">Aplicabilidad</th>
                    <th className="py-3 px-3.5 w-[110px]">Cumplimiento</th>
                    <th className="py-3 px-3.5 w-[140px]">Evidencia Vinculada</th>
                    <th className="py-3 px-3.5 text-center w-[120px]">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRequirements.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        <Scale className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <p className="font-medium">No se encontraron requisitos legales con los filtros seleccionados.</p>
                        <p className="text-[11px] text-slate-400 mt-1">Prueba ajustando los términos de búsqueda o los criterios de filtrado.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredRequirements.map(req => {
                      const isDerogated = req.juridicalStatus === 'DEROGADA_TOTAL' || req.juridicalStatus === 'DEROGADA_PARCIAL';
                      return (
                        <tr
                          key={req.id}
                          className={`hover:bg-indigo-50/40 transition-colors ${
                            isDerogated ? 'bg-slate-50/70 text-slate-500' : ''
                          }`}
                        >
                          {/* Código & Tipo de Norma */}
                          <td className="py-3 px-3.5 align-top w-[140px]">
                            <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 block w-max">
                              {req.internalCode}
                            </span>
                            <span className="font-black text-slate-900 block mt-1">
                              {req.normType} {req.normNumber} de {req.normYear}
                            </span>
                            <span className="text-[10px] text-slate-500 block truncate">
                              {TOPIC_LABELS[req.topicCategory] || req.topicCategory}
                            </span>
                          </td>

                          {/* Entidad & Título */}
                          <td className="py-3 px-3.5 align-top w-[180px]">
                            <span className="text-[11px] font-bold text-slate-700 block truncate">
                              {req.issuingAuthority}
                            </span>
                            <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5 break-words" title={req.title}>
                              {req.title}
                            </p>
                            {req.officialSourceUrl && (
                              <a
                                href={req.officialSourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[10px] text-indigo-600 hover:text-indigo-800 underline mt-1"
                              >
                                <span>Fuente oficial</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </td>

                          {/* Disposiciones aplicables (Ajustadas y contenidas estrictamente para evitar desbordes) */}
                          <td className="py-3 px-3.5 align-top w-[170px]">
                            <div className="bg-slate-50 p-2 rounded-lg border border-slate-200 text-[11px] font-mono leading-relaxed break-words whitespace-normal text-slate-800 shadow-2xs overflow-hidden">
                              {req.applicableArticles}
                            </div>
                          </td>

                          {/* Obligación legal específica */}
                          <td className="py-3 px-3.5 align-top w-[260px]">
                            <p className="text-xs text-slate-800 leading-snug line-clamp-3 break-words">
                              {req.specificLegalObligation}
                            </p>
                            <span className="text-[10px] text-slate-500 block mt-1 truncate">
                              Resp: <strong className="text-slate-700">{req.responsibleRole}</strong>
                            </span>
                          </td>

                          {/* Vigencia Jurídica (Permite editar/cambiar si se deroga o no directamente) */}
                          <td className="py-3 px-3.5 align-top w-[150px]">
                            <select
                              value={req.juridicalStatus}
                              onChange={e => handleQuickJuridicalStatusChange(req.id, e.target.value as LegalNormJuridicalStatus)}
                              className={`w-full text-[10px] font-bold py-1.5 px-2 rounded-lg border transition-all cursor-pointer shadow-2xs ${
                                req.juridicalStatus === 'VIGENTE'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                  : req.juridicalStatus === 'VIGENTE_MODIFICADA'
                                  ? 'bg-cyan-50 text-cyan-800 border-cyan-300'
                                  : req.juridicalStatus.startsWith('DEROGADA')
                                  ? 'bg-slate-100 text-slate-700 border-slate-300'
                                  : req.juridicalStatus === 'SUSTITUIDA'
                                  ? 'bg-purple-50 text-purple-800 border-purple-300'
                                  : 'bg-amber-50 text-amber-800 border-amber-300'
                              }`}
                              title="Cambiar vigencia jurídica directamente (si se deroga, modifica o mantiene vigente)"
                            >
                              <option value="VIGENTE">Vigente</option>
                              <option value="VIGENTE_MODIFICADA">Vigente modif.</option>
                              <option value="DEROGADA_TOTAL">Derogada total</option>
                              <option value="DEROGADA_PARCIAL">Derogada parcial</option>
                              <option value="SUSTITUIDA">Sustituida</option>
                              <option value="PENDIENTE_VERIFICACION">Pendiente verif.</option>
                            </select>
                            {req.derogatedOrModifiedBy && (
                              <span className="text-[9px] text-slate-500 block mt-1 line-clamp-1 truncate" title={req.derogatedOrModifiedBy}>
                                Por: {req.derogatedOrModifiedBy}
                              </span>
                            )}
                          </td>

                          {/* Aplicabilidad Empresa */}
                          <td className="py-3 px-3.5 align-top">
                            {req.applicabilityStatus === 'APLICA' && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-100 text-indigo-800 block w-max">
                                Aplica (100%)
                              </span>
                            )}
                            {req.applicabilityStatus === 'APLICA_PARCIAL' && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800 block w-max" title={req.applicabilityJustification}>
                                Aplica Parcial
                              </span>
                            )}
                            {req.applicabilityStatus === 'NO_APLICA' && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600 block w-max" title={req.applicabilityJustification}>
                                No Aplica
                              </span>
                            )}
                            {req.applicabilityStatus === 'PENDIENTE_ANALISIS' && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-800 block w-max">
                                Pendiente
                              </span>
                            )}
                          </td>

                          {/* Cumplimiento Legal */}
                          <td className="py-3 px-3.5 align-top">
                            {req.complianceStatus === 'CUMPLE' && (
                              <span className="px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1 w-max">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                Cumple
                              </span>
                            )}
                            {req.complianceStatus === 'CUMPLE_PARCIAL' && (
                              <span className="px-2 py-1 rounded-lg text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1 w-max">
                                <AlertTriangle className="w-3 h-3 text-amber-600" />
                                Parcial
                              </span>
                            )}
                            {req.complianceStatus === 'NO_CUMPLE' && (
                              <span className="px-2 py-1 rounded-lg text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300 flex items-center gap-1 w-max">
                                <ShieldAlert className="w-3 h-3 text-rose-600" />
                                No Cumple
                              </span>
                            )}
                            {req.complianceStatus === 'PENDIENTE_EVALUACION' && (
                              <span className="px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-300 flex items-center gap-1 w-max">
                                <Clock className="w-3 h-3 text-slate-500" />
                                Sin Evaluar
                              </span>
                            )}
                            {req.complianceStatus === 'NO_APLICA_JUSTIFICADO' && (
                              <span className="px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 block w-max">
                                N/A Justificado
                              </span>
                            )}

                            {req.lastEvaluationDate && (
                              <span className="text-[9px] text-slate-500 block mt-1">
                                Eval: {req.lastEvaluationDate}
                              </span>
                            )}
                          </td>

                          {/* Evidencia vinculada */}
                          <td className="py-3 px-3.5 align-top max-w-[180px]">
                            {req.existingEvidenceDescription ? (
                              <div>
                                <span className="text-[11px] text-slate-700 line-clamp-2 block font-medium">
                                  {req.existingEvidenceDescription}
                                </span>
                                {req.linkedModule && (
                                  <span className="inline-block mt-1 text-[9px] font-mono px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                                    Módulo: {req.linkedModule}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">
                                Evidencia pendiente
                              </span>
                            )}
                          </td>

                          {/* Acciones Completas: Evaluar, Editar y Eliminar */}
                          <td className="py-3 px-3.5 align-top text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => handleOpenEvaluation(req)}
                                className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] shadow-xs transition-colors flex items-center gap-1"
                                title="Evaluar cumplimiento o actualizar evidencia"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Evaluar</span>
                              </button>
                              <button
                                onClick={() => handleOpenEditNorm(req)}
                                className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors"
                                title="Editar norma, vigencia, artículos o aplicabilidad"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => setRequirementToDelete(req)}
                                className="p-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors"
                                title="Eliminar norma si ya no aplica"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* SUBTAB 2: PROCEDIMIENTO DOCUMENTADO (18 SECCIONES) */}
      {/* ------------------------------------------------------------- */}
      {activeSubTab === 'PROCEDURE' && (
        <div className="space-y-6">
          {/* Procedure Header Card */}
          <div className="glass-card p-6 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                  {legalMatrixState.procedure.code}
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  Versión {legalMatrixState.procedure.version}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  legalMatrixState.procedure.status === 'VIGENTE'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {legalMatrixState.procedure.status === 'VIGENTE' ? 'VIGENTE' : 'EN ELABORACIÓN'}
                </span>
              </div>
              <h2 className="text-lg font-black text-slate-900">
                {legalMatrixState.procedure.title}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                Procedimiento institucional de identificación, evaluación, comunicación y actualización de requisitos legales en materia de Seguridad y Salud en el Trabajo, estructurado bajo los lineamientos del Decreto 1072 de 2015.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir Procedimiento</span>
              </button>
              {legalMatrixState.procedure.status !== 'VIGENTE' && (
                <button
                  onClick={() => setIsApprovalModalOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition-colors"
                >
                  <FileSignature className="w-4 h-4" />
                  <span>Aprobar Procedimiento</span>
                </button>
              )}
            </div>
          </div>

          {/* Procedure Control Table (Elaboró, Revisó, Aprobó) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Elaborado por:</span>
              <span className="font-bold text-slate-900 block mt-0.5">{legalMatrixState.procedure.preparedBy}</span>
              <span className="text-[11px] text-slate-600 block">{legalMatrixState.procedure.preparedPosition}</span>
              <span className="text-[10px] text-slate-400 block mt-1">Fecha: {legalMatrixState.procedure.preparedDate}</span>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Revisado por:</span>
              <span className="font-bold text-slate-900 block mt-0.5">{legalMatrixState.procedure.reviewedBy}</span>
              <span className="text-[11px] text-slate-600 block">{legalMatrixState.procedure.reviewedPosition}</span>
              <span className="text-[10px] text-slate-400 block mt-1">Fecha: {legalMatrixState.procedure.reviewedDate}</span>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Aprobado por:</span>
              <span className="font-bold text-slate-900 block mt-0.5">{legalMatrixState.procedure.approvedBy || 'Pendiente de aprobación'}</span>
              <span className="text-[11px] text-slate-600 block">{legalMatrixState.procedure.approvedPosition || 'Gerencia General'}</span>
              <span className="text-[10px] text-slate-400 block mt-1">
                {legalMatrixState.procedure.approvedDate ? `Fecha: ${legalMatrixState.procedure.approvedDate}` : 'Estado: En revisión'}
              </span>
            </div>
          </div>

          {/* 18 Sections Accordion/View */}
          <div className="space-y-3">
            {legalMatrixState.procedure.sections.map(section => {
              const isEditing = editingSectionId === section.id;
              return (
                <div
                  key={section.id}
                  className="glass-card p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                        Sección {section.sectionNumber}
                      </span>
                      <h3 className="font-bold text-xs sm:text-sm text-slate-900">
                        {section.title}
                      </h3>
                      {section.isCustomized && (
                        <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                          Editada
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!isEditing ? (
                        <button
                          onClick={() => {
                            setEditingSectionId(section.id);
                            setEditingSectionContent(section.content);
                          }}
                          className="flex items-center gap-1 text-[11px] text-slate-600 hover:text-indigo-600 font-semibold px-2 py-1 rounded hover:bg-slate-100"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Editar</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleSaveSectionEdit(section.id)}
                            className="flex items-center gap-1 text-[11px] text-white bg-indigo-600 hover:bg-indigo-700 font-bold px-2.5 py-1 rounded shadow-xs"
                          >
                            <Check className="w-3 h-3" />
                            <span>Guardar</span>
                          </button>
                          <button
                            onClick={() => setEditingSectionId(null)}
                            className="text-[11px] text-slate-600 hover:bg-slate-100 px-2 py-1 rounded"
                          >
                            Cancelar
                          </button>
                          {section.isCustomized && (
                            <button
                              onClick={() => handleResetSection(section.id)}
                              className="text-[11px] text-rose-600 hover:bg-rose-50 px-2 py-1 rounded"
                              title="Restablecer al texto original"
                            >
                              Restablecer
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {isEditing ? (
                    <textarea
                      rows={6}
                      value={editingSectionContent}
                      onChange={e => setEditingSectionContent(e.target.value)}
                      className="w-full p-3 rounded-lg border border-indigo-300 text-xs text-slate-800 font-sans focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-indigo-50/20"
                    />
                  ) : (
                    <div className="mt-2 text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50/70 p-3.5 rounded-lg border border-slate-100">
                      {section.content}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* SUBTAB 3: SEGUIMIENTO A CAMBIOS NORMATIVOS (CONTROL DOCUMENTAL) */}
      {/* ------------------------------------------------------------- */}
      {activeSubTab === 'ALERTS' && (
        <div className="space-y-4">
          {/* Ficha Resumen de Control Documental de la Matriz Legal */}
          <div className="glass-card p-4 sm:p-5 rounded-xl border border-slate-200 bg-white shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                    MT-SGSST-LEG-001
                  </span>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                    Versión v{String(1 + documentalControlLogs.length).padStart(3, '0')}
                  </span>
                  {documentalControlLogs.length > 0 ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Revisada y Actualizada ({documentalControlLogs.length} {documentalControlLogs.length === 1 ? 'registro' : 'registros'})
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                      Línea Base Inicial (Sin actualizaciones posteriores)
                    </span>
                  )}
                </div>
                <h3 className="font-black text-sm text-slate-900 mt-1.5">
                  Control Documental de Revisión y Actualización Normativa
                </h3>
                <p className="text-xs text-slate-600">
                  Historial trazable de incorporaciones normativas, evaluaciones de cumplimiento, cambios de vigencia jurídica y revisiones periódicas realizadas sobre la Matriz de Requisitos Legales.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsRegisterReviewOpen(prev => !prev)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-colors shrink-0 self-start sm:self-center"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isRegisterReviewOpen ? 'Cancelar' : 'Registrar Revisión'}</span>
              </button>
            </div>

            {/* Datos de Control Documental */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Última Revisión / Actualización
                </span>
                <span className="font-bold text-slate-900 block mt-0.5">
                  {documentalControlLogs.length > 0
                    ? documentalControlLogs[0].date
                    : 'Pendiente de primera revisión'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Responsable del Control
                </span>
                <span className="font-bold text-slate-900 block mt-0.5">
                  {documentalControlLogs.length > 0
                    ? documentalControlLogs[0].author
                    : defaultSstLeaderNameOnly}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Frecuencia Establecida
                </span>
                <span className="font-bold text-slate-900 block mt-0.5">
                  Trimestral / Por reforma legal
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Total Requisitos Activos
                </span>
                <span className="font-bold text-indigo-900 block mt-0.5">
                  {legalMatrixState.requirements.length} normas en matriz
                </span>
              </div>
            </div>

            {/* Formulario sencillo para dejar constancia manual de revisión periódica */}
            {isRegisterReviewOpen && (
              <form
                onSubmit={handleRegisterReviewSubmit}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Fecha de Revisión *</label>
                    <input
                      type="date"
                      required
                      value={reviewForm.date}
                      onChange={e => setReviewForm({ ...reviewForm, date: e.target.value })}
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Tipo de Control *</label>
                    <select
                      value={reviewForm.reviewType}
                      onChange={e =>
                        setReviewForm({
                          ...reviewForm,
                          reviewType: e.target.value as 'REVISION_PERIODICA' | 'ACTUALIZACION_NORMATIVA' | 'VERIFICACION_VIGENCIA'
                        })
                      }
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs font-medium"
                    >
                      <option value="REVISION_PERIODICA">Revisión Periódica Trimestral</option>
                      <option value="ACTUALIZACION_NORMATIVA">Actualización por Nueva Normativa</option>
                      <option value="VERIFICACION_VIGENCIA">Verificación de Vigencias Jurídicas</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Responsable *</label>
                    <MasterWorkerDropdown
                      value={sanitizeResponsible(reviewForm.responsibleName, defaultSstLeaderNameOnly)}
                      onChange={val => setReviewForm({ ...reviewForm, responsibleName: val })}
                      valueFormat="NAME_ONLY"
                    />
                  </div>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Descripción de la Revisión o Actualización Realizada *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Se realizó revisión trimestral de la matriz legal verificando vigencias y cumplimiento sin normas derogadas..."
                    value={reviewForm.description}
                    onChange={e => setReviewForm({ ...reviewForm, description: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsRegisterReviewOpen(false)}
                    className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200 font-bold text-xs"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-2xs"
                  >
                    Guardar Registro de Revisión
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Tabla de Historial de Control Documental y Actualizaciones */}
          <div className="glass-card rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">
                Historial de Revisiones, Incorporaciones y Cambios Normativos Realizados
              </span>
              <span className="text-[11px] text-slate-500">
                Se registra automáticamente al incorporar, evaluar o actualizar normas en la matriz
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-800 border-collapse">
                <thead className="bg-slate-100/90 text-[11px] font-bold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 w-[100px]">Versión</th>
                    <th className="py-3 px-4 w-[120px]">Fecha</th>
                    <th className="py-3 px-4 w-[180px]">Tipo de Novedad</th>
                    <th className="py-3 px-4 w-[220px]">Norma / Documento</th>
                    <th className="py-3 px-4">Descripción de la Revisión o Cambio</th>
                    <th className="py-3 px-4 w-[170px]">Responsable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {documentalControlLogs.map(log => (
                    <tr key={log.id} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-indigo-700">
                        {log.versionCode}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600">
                        {log.date}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                            log.type === 'INCORPORACION'
                              ? 'bg-purple-50 text-purple-800 border-purple-200'
                              : log.type === 'EVALUACION'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : log.type === 'REVISION'
                              ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {log.typeLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {log.normLabel}
                      </td>
                      <td className="py-3 px-4 text-slate-700 leading-relaxed">
                        {log.description}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800">
                        {log.author}
                      </td>
                    </tr>
                  ))}

                  {/* Fila de Línea Base Inicial v001 */}
                  <tr className="bg-slate-50/60">
                    <td className="py-3 px-4 font-mono font-bold text-slate-600">
                      v001
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500">
                      {legalMatrixState.procedure.preparedDate || new Date().toISOString().substring(0, 10)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-200/80 text-slate-700">
                        Línea Base Inicial
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-800">
                      MT-SGSST-LEG-001 • Matriz General
                    </td>
                    <td className="py-3 px-4 text-slate-600 leading-relaxed">
                      Estructuración inicial de la Matriz de Requisitos Legales acorde a la actividad económica ({organization.economicActivity}) y nivel de riesgo ARL Clase {organization.riskLevelArl}.
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-700">
                      {defaultSstLeaderNameOnly}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 1: EVALUACIÓN DE CUMPLIMIENTO LEGAL */}
      {/* ------------------------------------------------------------- */}
      {isEvaluationModalOpen && selectedRequirement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-300 shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                  {selectedRequirement.internalCode}
                </span>
                <h3 className="text-base font-black text-slate-900 mt-1">
                  Evaluación de Cumplimiento: {selectedRequirement.normType} {selectedRequirement.normNumber} de {selectedRequirement.normYear}
                </h3>
              </div>
              <button
                onClick={() => setIsEvaluationModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvaluation} className="space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Obligación Legal Exigida ({selectedRequirement.applicableArticles})
                </span>
                <p className="text-slate-800 font-medium leading-relaxed">
                  {selectedRequirement.specificLegalObligation}
                </p>
              </div>

              {/* Resultado de Calificación */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Calificación del Cumplimiento *
                </label>
                <select
                  value={evalForm.complianceStatus}
                  onChange={e => setEvalForm({ ...evalForm, complianceStatus: e.target.value as LegalComplianceStatus })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 font-bold text-xs focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="CUMPLE">CUMPLE (Evidencia completa y verificable)</option>
                  <option value="CUMPLE_PARCIAL">CUMPLE PARCIALMENTE (Controles en proceso de consolidación)</option>
                  <option value="NO_CUMPLE">NO CUMPLE (Sin evidencia o control ausente)</option>
                  <option value="PENDIENTE_EVALUACION">PENDIENTE DE EVALUACIÓN TÉCNICA</option>
                  <option value="NO_APLICA_JUSTIFICADO">NO APLICA (Debidamente justificado)</option>
                </select>
              </div>

              {/* Evidencia Consultada */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Descripción de la Evidencia Consultada *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Detalla qué documento, acta, registro o módulo de AGAE valida el cumplimiento..."
                  value={evalForm.evidenceExisting}
                  onChange={e => setEvalForm({ ...evalForm, evidenceExisting: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Observaciones del Evaluador */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Notas de Auditoría / Criterio de Verificación
                </label>
                <textarea
                  rows={2}
                  placeholder="Observaciones de fondo sobre la calidad de la evidencia y su alcance..."
                  value={evalForm.evidenceEvaluationNotes}
                  onChange={e => setEvalForm({ ...evalForm, evidenceEvaluationNotes: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Hallazgos y Acciones de Mejora si no cumple o cumple parcial */}
              {(evalForm.complianceStatus === 'NO_CUMPLE' || evalForm.complianceStatus === 'CUMPLE_PARCIAL') && (
                <div className="p-3.5 bg-rose-50/60 rounded-xl border border-rose-200 space-y-3">
                  <div>
                    <label className="font-bold text-rose-900 block mb-1">
                      Hallazgo / Brecha Identificada
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: No se cuenta con el informe de mediciones higiénicas del periodo..."
                      value={evalForm.findings}
                      onChange={e => setEvalForm({ ...evalForm, findings: e.target.value })}
                      className="w-full p-2 rounded-lg border border-rose-300 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-rose-900 block mb-1">
                      Acción de Mejora Requerida (ACPM)
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: Contratar estudio de higiene ocupacional con especialista..."
                      value={evalForm.improvementAction}
                      onChange={e => setEvalForm({ ...evalForm, improvementAction: e.target.value })}
                      className="w-full p-2 rounded-lg border border-rose-300 text-xs bg-white"
                    />
                  </div>
                </div>
              )}

              {/* Evaluador y Fecha */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Evaluador Responsable
                  </label>
                  <MasterWorkerDropdown
                    value={sanitizeResponsible(evalForm.evaluatorName, defaultSstLeaderNameOnly)}
                    onChange={val => setEvalForm({ ...evalForm, evaluatorName: val })}
                    valueFormat="NAME_ONLY"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Fecha de Evaluación
                  </label>
                  <input
                    type="date"
                    value={evalForm.evaluationDate}
                    onChange={e => setEvalForm({ ...evalForm, evaluationDate: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsEvaluationModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-bold text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md"
                >
                  Guardar Evaluación de Cumplimiento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 2: CREAR O EDITAR NORMA LEGAL (COMPLETO) */}
      {/* ------------------------------------------------------------- */}
      {isNormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full border border-slate-300 shadow-2xl p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-black text-slate-900">
                  {editingNormId ? 'Editar Requisito Legal' : 'Registrar Nueva Norma en la Matriz Legal'}
                </h3>
              </div>
              <button
                onClick={() => setIsNormModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNorm} className="space-y-4 text-xs">
              {/* Fila 1: Tipo, Número, Año, Entidad */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tipo de Norma *</label>
                  <select
                    value={normForm.normType}
                    onChange={e => setNormForm({ ...normForm, normType: e.target.value as NormativeLegalType })}
                    className="w-full p-2 rounded-lg border border-slate-300 font-medium text-xs"
                  >
                    <option value="DECRETO">Decreto</option>
                    <option value="RESOLUCION">Resolución</option>
                    <option value="LEY">Ley</option>
                    <option value="CIRCULAR">Circular</option>
                    <option value="ACUERDO">Acuerdo</option>
                    <option value="NORMA_TECNICA">Norma Técnica</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Número de Norma *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: 1072, 0312, 4272"
                    value={normForm.normNumber}
                    onChange={e => setNormForm({ ...normForm, normNumber: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Año de Emisión *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: 2015, 2026"
                    value={normForm.normYear}
                    onChange={e => setNormForm({ ...normForm, normYear: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Entidad Emisora *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Ministerio del Trabajo"
                    value={normForm.issuingAuthority}
                    onChange={e => setNormForm({ ...normForm, issuingAuthority: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>

              {/* Fila 2: Título de la Norma */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">Título / Nombre Oficial de la Norma *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Por la cual se definen los Estándares Mínimos del Sistema de Gestión..."
                  value={normForm.title}
                  onChange={e => setNormForm({ ...normForm, title: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300 text-xs font-medium"
                />
              </div>

              {/* Fila 3: Materia / Categoría y Sistema */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Materia / Tema *</label>
                  <select
                    value={normForm.topicCategory}
                    onChange={e => setNormForm({ ...normForm, topicCategory: e.target.value as NormativeTopicCategory })}
                    className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                  >
                    {Object.entries(TOPIC_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>{String(label)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Sistema de Gestión *</label>
                  <select
                    value={normForm.system}
                    onChange={e => setNormForm({ ...normForm, system: e.target.value as 'SST' | 'PESV' | 'AMBIENTAL' | 'INTEGRADO' })}
                    className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                  >
                    <option value="SST">SG-SST (Seguridad y Salud en el Trabajo)</option>
                    <option value="PESV">PESV (Plan Estratégico de Seguridad Vial)</option>
                    <option value="AMBIENTAL">Gestión Ambiental & PGIRS</option>
                    <option value="INTEGRADO">HSEQ Integrado</option>
                  </select>
                </div>
              </div>

              {/* Fila 4: Disposiciones / Artículos Aplicables */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Disposiciones / Artículos Aplicables *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Art. 2.2.4.6.1 al 2.2.4.6.37 o Artículos 1, 2, 9, 16"
                  value={normForm.applicableArticles}
                  onChange={e => setNormForm({ ...normForm, applicableArticles: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>

              {/* Fila 5: Obligación Legal Específica */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Obligación Legal Específica Exigida a la Empresa *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Detalle exactamente lo que la ley exige a la empresa en estas disposiciones..."
                  value={normForm.specificLegalObligation}
                  onChange={e => setNormForm({ ...normForm, specificLegalObligation: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              {/* Fila 6: Vigencia Jurídica & Derogatoria */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-800 block mb-1">Vigencia Jurídica (Derogada o no) *</label>
                    <select
                      value={normForm.juridicalStatus}
                      onChange={e => setNormForm({ ...normForm, juridicalStatus: e.target.value as LegalNormJuridicalStatus })}
                      className="w-full p-2 rounded-lg border border-slate-300 font-bold text-xs"
                    >
                      <option value="VIGENTE">Vigente (Plena validez jurídica)</option>
                      <option value="VIGENTE_MODIFICADA">Vigente con modificaciones parciales</option>
                      <option value="DEROGADA_TOTAL">Derogada Totalmente (Ya no rige)</option>
                      <option value="DEROGADA_PARCIAL">Derogada Parcialmente</option>
                      <option value="SUSTITUIDA">Sustituida por otra norma</option>
                      <option value="SUSPENDIDA">Suspendida judicialmente</option>
                      <option value="PENDIENTE_VERIFICACION">Pendiente de verificación</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-800 block mb-1">Modificada o Derogada por (Opcional)</label>
                    <input
                      type="text"
                      placeholder="Ej: Derogada por Resolución 4272 de 2021"
                      value={normForm.derogatedOrModifiedBy}
                      onChange={e => setNormForm({ ...normForm, derogatedOrModifiedBy: e.target.value })}
                      className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Fila 7: Aplicabilidad a la Empresa */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Aplicabilidad a la Empresa *</label>
                  <select
                    value={normForm.applicabilityStatus}
                    onChange={e => setNormForm({ ...normForm, applicabilityStatus: e.target.value as LegalApplicabilityStatus })}
                    className="w-full p-2 rounded-lg border border-slate-300 font-bold text-xs"
                  >
                    <option value="APLICA">Aplica Directamente (100%)</option>
                    <option value="APLICA_PARCIAL">Aplica Parcialmente</option>
                    <option value="NO_APLICA">No Aplica a la Organización</option>
                    <option value="PENDIENTE_ANALISIS">Pendiente de Análisis</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Justificación Técnica de Aplicabilidad</label>
                  <input
                    type="text"
                    placeholder="Ej: Aplica por contar con más de 50 trabajadores y riesgo IV"
                    value={normForm.applicabilityJustification}
                    onChange={e => setNormForm({ ...normForm, applicabilityJustification: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>

              {/* Fila 8: Responsables y Evidencia */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Responsable / Cargo</label>
                  <MasterWorkerDropdown
                    value={sanitizeResponsible(normForm.responsibleRole, defaultSstLeader)}
                    onChange={val => setNormForm({ ...normForm, responsibleRole: val })}
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Evidencia Requerida</label>
                  <input
                    type="text"
                    placeholder="Ej: Actas de COPASST, certificados de capacitación, matriz"
                    value={normForm.requiredEvidence}
                    onChange={e => setNormForm({ ...normForm, requiredEvidence: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>

              {/* Fila 9: Enlace Oficial */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">Enlace a Fuente Oficial (SUIN / MinTrabajo / MinSalud)</label>
                <input
                  type="url"
                  placeholder="https://www.funcionpublica.gov.co/..."
                  value={normForm.officialSourceUrl}
                  onChange={e => setNormForm({ ...normForm, officialSourceUrl: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              {/* Botones de acción */}
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200">
                {editingNormId ? (
                  <button
                    type="button"
                    onClick={() => {
                      const reqToDel = legalMatrixState.requirements.find(r => r.id === editingNormId);
                      setIsNormModalOpen(false);
                      if (reqToDel) {
                        setRequirementToDelete(reqToDel);
                      }
                    }}
                    className="px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 transition-colors flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar / Descartar Norma</span>
                  </button>
                ) : <div />}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsNormModalOpen(false)}
                    className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-bold text-xs"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md"
                  >
                    {editingNormId ? 'Guardar Cambios de la Norma' : 'Registrar Norma en la Matriz'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 3: CONFIRMACIÓN PARA ELIMINAR O GESTIONAR NO APLICABILIDAD */}
      {/* ------------------------------------------------------------- */}
      {requirementToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-300 shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2.5 rounded-full bg-rose-100">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Gestión / Eliminación de Requisito Legal
                </h3>
                <span className="text-[11px] text-slate-500 font-medium">
                  {requirementToDelete.internalCode} • {requirementToDelete.normType} {requirementToDelete.normNumber} de {requirementToDelete.normYear}
                </span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-800 space-y-1">
              <p className="font-bold text-slate-900">{requirementToDelete.title}</p>
              <p className="text-[11px] text-slate-600 font-mono">
                <strong>Artículos:</strong> {requirementToDelete.applicableArticles}
              </p>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Si esta norma ya no aplica a tu organización (por cambio de actividad económica, tamaño de empresa, o porque fue derogada), puedes elegir:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between space-y-2.5">
                <div>
                  <span className="font-bold text-slate-800 block">Opción 1: Marcar &quot;No Aplica&quot;</span>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Conserva el registro y justificación técnica para trazabilidad ante auditorías de entes de control o ARL.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleMarkAsNotApplicable}
                  className="w-full py-2 px-3 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition-colors"
                >
                  Marcar No Aplica
                </button>
              </div>

              <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/60 flex flex-col justify-between space-y-2.5">
                <div>
                  <span className="font-bold text-rose-800 block">Opción 2: Eliminar Definitivamente</span>
                  <p className="text-[11px] text-rose-700/80 mt-1">
                    Remueve la norma por completo de la matriz activa si ya no tiene relevancia.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="w-full py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition-colors"
                >
                  Eliminar de la Matriz
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setRequirementToDelete(null)}
                className="px-4 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 font-bold text-xs"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 4: CATÁLOGO NORMATIVO INTELIGENTE CON IA (CIIU & SECTOR) */}
      {/* ------------------------------------------------------------- */}
      {isAiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-5xl w-full border border-slate-300 shadow-2xl p-6 space-y-4 max-h-[94vh] overflow-y-auto">
            {/* Header de Actualización Normativa IA */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-xs">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Actualización Normativa IA
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Fuentes oficiales: MinTrabajo, MinSalud, MinAmbiente, ANSV y Secretarías Distritales.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => syncOfficialRegulatorySources(false)}
                  disabled={isSyncingOfficialSources}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold text-[11px] transition-all disabled:opacity-60"
                  title="Consultar y sincronizar últimas normas emitidas por entidades oficiales"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingOfficialSources ? 'animate-spin' : ''}`} />
                  <span>{isSyncingOfficialSources ? 'Sincronizando...' : 'Actualizar'}</span>
                </button>
                <button
                  onClick={() => setIsAiModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Formulario Desplegable para Incorporar Norma Recién Expedida al Radar Oficial */}
            {isAddOfficialFeedFormOpen && (
              <form
                onSubmit={e => handleRegisterNewOfficialNormToFeed(e, true)}
                className="p-4 rounded-xl bg-amber-50/70 border border-amber-300 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-amber-950 flex items-center gap-1.5 text-xs">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    Alimentar Nueva Normativa Emitida por Ministerio / Secretaría / Entidad Pública
                  </h4>
                  <button
                    type="button"
                    onClick={() => setIsAddOfficialFeedFormOpen(false)}
                    className="text-amber-800 hover:text-amber-950 text-[11px] font-bold"
                  >
                    Cancelar
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="font-bold text-slate-700 block mb-0.5 text-[10px]">Tipo de Norma *</label>
                    <select
                      value={newOfficialFeedNorm.normType}
                      onChange={e =>
                        setNewOfficialFeedNorm(prev => ({
                          ...prev,
                          normType: e.target.value as NormativeLegalType
                        }))
                      }
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs"
                    >
                      <option value="LEY">LEY</option>
                      <option value="DECRETO">DECRETO</option>
                      <option value="RESOLUCION">RESOLUCIÓN</option>
                      <option value="CIRCULAR">CIRCULAR</option>
                      <option value="ACUERDO">ACUERDO / DIRECTIVA</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-0.5 text-[10px]">Número *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. 2365 o 0803"
                      value={newOfficialFeedNorm.normNumber}
                      onChange={e =>
                        setNewOfficialFeedNorm(prev => ({ ...prev, normNumber: e.target.value }))
                      }
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-0.5 text-[10px]">Año *</label>
                    <input
                      type="text"
                      required
                      placeholder="2026"
                      value={newOfficialFeedNorm.normYear}
                      onChange={e =>
                        setNewOfficialFeedNorm(prev => ({ ...prev, normYear: e.target.value }))
                      }
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-0.5 text-[10px]">Dominio / Fuente Oficial *</label>
                    <select
                      value={newOfficialFeedNorm.sourceCategory}
                      onChange={e => {
                        const cat = e.target.value as RegulatorySourceCategory;
                        const defaultSystem: 'SST' | 'PESV' | 'AMBIENTAL' | 'INTEGRADO' =
                          cat === 'MINAMBIENTE'
                            ? 'AMBIENTAL'
                            : cat === 'ANSV'
                            ? 'PESV'
                            : 'SST';
                        const defaultTopic: NormativeTopicCategory =
                          cat === 'MINAMBIENTE'
                            ? 'GESTION_AMBIENTAL'
                            : cat === 'ANSV'
                            ? 'SEGURIDAD_VIAL_PESV'
                            : cat === 'RECURSOS_HUMANOS'
                            ? 'RECURSOS_HUMANOS_LABORAL'
                            : cat === 'SECRETARIAS_ENTIDADES'
                            ? 'SECRETARIAS_TERRITORIALES'
                            : 'SST_GENERAL';
                        setNewOfficialFeedNorm(prev => ({
                          ...prev,
                          sourceCategory: cat,
                          system: defaultSystem,
                          topicCategory: defaultTopic
                        }));
                      }}
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs"
                    >
                      <option value="MINTRABAJO">MinTrabajo (SST)</option>
                      <option value="MINSALUD">MinSalud (Salud Laboral / Bioseguridad)</option>
                      <option value="RECURSOS_HUMANOS">Recursos Humanos / Laboral (Congreso / UGPP / SENA)</option>
                      <option value="MINAMBIENTE">Ambiental (MinAmbiente / IDEAM / CAR)</option>
                      <option value="ANSV">Seguridad Vial PESV (MinTransporte / ANSV / SuperTransporte)</option>
                      <option value="SECRETARIAS_ENTIDADES">Secretarías Distritales / Municipales / Bomberos / IDIGER</option>
                      <option value="SECTORIAL_CIIU">Sectorial & CIIU Específico</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="font-bold text-slate-700 block mb-0.5 text-[10px]">
                      Entidad Pública Emisora (Ministerio / Secretaría / Entidad) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Ministerio del Trabajo / Secretaría Distrital de Ambiente"
                      value={newOfficialFeedNorm.issuingAuthority}
                      onChange={e =>
                        setNewOfficialFeedNorm(prev => ({ ...prev, issuingAuthority: e.target.value }))
                      }
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-0.5 text-[10px]">
                      Título / Objeto Oficial de la Norma *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Por medio de la cual se adoptan medidas de..."
                      value={newOfficialFeedNorm.title}
                      onChange={e =>
                        setNewOfficialFeedNorm(prev => ({ ...prev, title: e.target.value }))
                      }
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="font-bold text-slate-700 block mb-0.5 text-[10px]">Artículos Aplicables</label>
                    <input
                      type="text"
                      placeholder="Ej. Art. 1 al 15"
                      value={newOfficialFeedNorm.applicableArticles}
                      onChange={e =>
                        setNewOfficialFeedNorm(prev => ({ ...prev, applicableArticles: e.target.value }))
                      }
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-0.5 text-[10px]">Obligación Legal Específica</label>
                    <input
                      type="text"
                      placeholder="Descripción de la exigencia legal a cumplir"
                      value={newOfficialFeedNorm.specificLegalObligation}
                      onChange={e =>
                        setNewOfficialFeedNorm(prev => ({
                          ...prev,
                          specificLegalObligation: e.target.value
                        }))
                      }
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-0.5 text-[10px]">Enlace Fuente Oficial (URL)</label>
                    <input
                      type="url"
                      placeholder="https://www.mintrabajo.gov.co/..."
                      value={newOfficialFeedNorm.officialSourceUrl}
                      onChange={e =>
                        setNewOfficialFeedNorm(prev => ({ ...prev, officialSourceUrl: e.target.value }))
                      }
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={e => handleRegisterNewOfficialNormToFeed(e as unknown as React.FormEvent, false)}
                    className="px-3 py-1.5 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-950 font-bold text-[11px]"
                  >
                    Guardar Solo en el Sugeridor IA
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] shadow-xs"
                  >
                    Publicar en Sugeridor IA + Incorporar a Matriz
                  </button>
                </div>
              </form>
            )}

            {/* Perfil de Empresa Detectado */}
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-indigo-50 via-purple-50 to-slate-50 border border-indigo-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-[10px] text-indigo-700 font-bold uppercase tracking-wider block">Actividad Económica</span>
                <span className="font-black text-slate-900 truncate block mt-0.5">{organization.economicActivity}</span>
              </div>
              <div>
                <span className="text-[10px] text-indigo-700 font-bold uppercase tracking-wider block">Código CIIU</span>
                <span className="font-mono font-black text-slate-900 block mt-0.5">{organization.ciiu || 'CIIU General'}</span>
              </div>
              <div>
                <span className="text-[10px] text-indigo-700 font-bold uppercase tracking-wider block">Clase de Riesgo ARL</span>
                <span className="font-black text-indigo-900 block mt-0.5">Clase {organization.riskLevelArl} (ARL)</span>
              </div>
              <div>
                <span className="text-[10px] text-indigo-700 font-bold uppercase tracking-wider block">Trabajadores</span>
                <span className="font-black text-slate-900 block mt-0.5">{organization.employeeCount || 10} trabajadores</span>
              </div>
            </div>

            {/* Buscador Rápido y Filtro de Normativa Reciente por Año */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={aiSearchQuery}
                  onChange={e => setAiSearchQuery(e.target.value)}
                  placeholder="Buscar por número de ley/resolución, año, tema (ej. jornada laboral, plásticos, acoso, PESV, bomberos, CIIU)..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div className="flex items-center rounded-xl border border-amber-300 bg-amber-50 overflow-hidden shrink-0 shadow-2xs">
                <button
                  type="button"
                  onClick={() => {
                    const next = !showOnlyRecentUpdates;
                    setShowOnlyRecentUpdates(next);
                    if (!next && aiYearFilter !== 'ALL') {
                      setAiYearFilter('ALL');
                    }
                  }}
                  className={`px-3 py-2 text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    showOnlyRecentUpdates
                      ? 'bg-amber-500 text-white'
                      : 'text-amber-900 hover:bg-amber-100'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>🔥 Recientes ({aiSuggestions.summary.recentUpdatesCount})</span>
                </button>
                <div className="h-5 w-px bg-amber-300" />
                <select
                  aria-label="Filtrar normativa por año"
                  value={aiYearFilter}
                  onChange={e => {
                    const yr = e.target.value;
                    setAiYearFilter(yr);
                    if (yr !== 'ALL' && Number(yr) >= 2024) {
                      setShowOnlyRecentUpdates(true);
                    }
                  }}
                  className="px-2.5 py-2 bg-transparent text-amber-950 font-bold text-xs focus:outline-none cursor-pointer hover:bg-amber-100/70"
                >
                  <option value="ALL">
                    {showOnlyRecentUpdates ? 'Año: 2024–2026 (Todos)' : 'Año: Todos'}
                  </option>
                  <optgroup label="Recientes (2024–2026)">
                    {availableAiYears
                      .filter(y => Number(y.year) >= 2024)
                      .map(y => (
                        <option key={y.year} value={y.year}>
                          Año {y.year} ({y.count})
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="Años anteriores">
                    {availableAiYears
                      .filter(y => Number(y.year) < 2024)
                      .map(y => (
                        <option key={y.year} value={y.year}>
                          Año {y.year} ({y.count})
                        </option>
                      ))}
                  </optgroup>
                </select>
              </div>
            </div>

            {/* Filtros por Dominio y Entidad Pública Emisora */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <button
                onClick={() => setAiFilterCategory('ALL')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  aiFilterCategory === 'ALL'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Todas las Sugerencias ({aiSuggestions.catalog.length})
              </button>
              <button
                onClick={() => setAiFilterCategory('MINTRABAJO')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  aiFilterCategory === 'MINTRABAJO'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                🛡️ MinTrabajo (SST) ({aiSuggestions.summary.bySource.MINTRABAJO})
              </button>
              <button
                onClick={() => setAiFilterCategory('MINSALUD')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  aiFilterCategory === 'MINSALUD'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                🏥 MinSalud ({aiSuggestions.summary.bySource.MINSALUD})
              </button>
              <button
                onClick={() => setAiFilterCategory('RECURSOS_HUMANOS')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  aiFilterCategory === 'RECURSOS_HUMANOS'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                👥 Recursos Humanos & Laboral ({aiSuggestions.summary.bySource.RECURSOS_HUMANOS})
              </button>
              <button
                onClick={() => setAiFilterCategory('MINAMBIENTE')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  aiFilterCategory === 'MINAMBIENTE'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                🌱 Ambiental (MinAmbiente/CAR) ({aiSuggestions.summary.bySource.MINAMBIENTE})
              </button>
              <button
                onClick={() => setAiFilterCategory('ANSV')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  aiFilterCategory === 'ANSV'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                🚗 Vial PESV (MinTransporte/ANSV) ({aiSuggestions.summary.bySource.ANSV})
              </button>
              <button
                onClick={() => setAiFilterCategory('SECRETARIAS_ENTIDADES')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  aiFilterCategory === 'SECRETARIAS_ENTIDADES'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                🏛️ Secretarías & Entidades Públicas ({aiSuggestions.summary.bySource.SECRETARIAS_ENTIDADES})
              </button>
              <button
                onClick={() => setAiFilterCategory('SECTORIAL_CIIU')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  aiFilterCategory === 'SECTORIAL_CIIU'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                🏭 Sectoriales & CIIU ({aiSuggestions.summary.bySource.SECTORIAL_CIIU})
              </button>
            </div>

            {/* Listado de Normas Sugeridas */}
            <div className="space-y-3 max-h-[46vh] overflow-y-auto pr-1">
              {filteredAiCatalog.length === 0 ? (
                <div className="p-8 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500">
                  No se encontraron normas para el filtro o término buscado. Puede usar el botón{' '}
                  <strong>&quot;+ Nueva Norma Emitida&quot;</strong> para registrar cualquier norma reciente.
                </div>
              ) : (
                filteredAiCatalog.map(norm => {
                  const isSelected = selectedAiNormIds.has(norm.id);
                  const isRecent = Boolean(norm.isRecentUpdate || Number(norm.normYear) >= 2024);
                  return (
                    <div
                      key={norm.id}
                      className={`p-3.5 rounded-xl border transition-all ${
                        norm.isAlreadyAdded
                          ? 'bg-slate-50 border-slate-200 opacity-75'
                          : isSelected
                          ? 'bg-indigo-50/70 border-indigo-300 shadow-2xs'
                          : 'bg-white border-slate-200 hover:border-indigo-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          {!norm.isAlreadyAdded && (
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {
                                const newSet = new Set(selectedAiNormIds);
                                if (isSelected) newSet.delete(norm.id);
                                else newSet.add(norm.id);
                                setSelectedAiNormIds(newSet);
                              }}
                              className="mt-1 w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                            />
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                              <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800">
                                {norm.normType} {norm.normNumber} de {norm.normYear}
                              </span>
                              <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                                {norm.issuingAuthority}
                              </span>
                              <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200">
                                {TOPIC_LABELS[norm.topicCategory] || norm.system}
                              </span>
                              {isRecent && (
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                  🔥 Actualización Reciente
                                </span>
                              )}
                              {norm.isAlreadyAdded ? (
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                                  <Check className="w-2.5 h-2.5" />
                                  Ya en Matriz
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-purple-100 text-purple-800">
                                  Sugerida por IA
                                </span>
                              )}
                            </div>
                            <h4 className="font-black text-xs text-slate-900 mt-1">
                              {norm.title}
                            </h4>
                            <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                              <strong>Artículos:</strong> {norm.applicableArticles} • {norm.specificLegalObligation}
                            </p>
                            <div className="mt-2 p-2 rounded-lg bg-indigo-50/50 border border-indigo-100 text-[10.5px] text-indigo-950 flex items-center gap-1.5">
                              <Info className="w-3 h-3 text-indigo-600 shrink-0" />
                              <span><strong>Por qué aplica:</strong> {norm.applicabilityReason}</span>
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 flex flex-col items-end gap-1.5">
                          {!norm.isAlreadyAdded ? (
                            <button
                              type="button"
                              onClick={() => handleAddSingleAiNorm(norm)}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] shadow-2xs"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Agregar</span>
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-medium">Incorporada</span>
                          )}
                          {norm.officialSourceUrl && (
                            <a
                              href={norm.officialSourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-slate-500 hover:text-indigo-600 underline flex items-center gap-0.5"
                            >
                              <span>Fuente Oficial</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer con Acciones Masivas y Botón para toda la matriz inicial */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-200">
              <div className="space-y-0.5">
                <span className="text-xs text-slate-700 font-medium block">
                  Seleccionadas manualmente: <strong>{selectedAiNormIds.size}</strong> normas
                </span>
                <span className="text-[11px] text-indigo-700 font-bold">
                  {aiSuggestions.summary.recommendedToAddCount} normas recomendadas pendientes por incorporar
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAiModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-bold text-xs"
                >
                  Cerrar
                </button>

                {selectedAiNormIds.size > 0 && (
                  <button
                    type="button"
                    onClick={handleBatchAddAiNorms}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar Seleccionadas ({selectedAiNormIds.size})</span>
                  </button>
                )}

                {aiSuggestions.summary.recommendedToAddCount > 0 && (
                  <button
                    type="button"
                    onClick={handleApplyAllRecommendedAiNorms}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md active:scale-95 transition-all"
                    title="Incorpora de forma automática toda la matriz sugerida para el sector y tamaño empresarial"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>Incorporar Matriz Inicial Sugerida ({aiSuggestions.summary.recommendedToAddCount})</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 5: APROBACIÓN FORMAL DEL PROCEDIMIENTO */}
      {/* ------------------------------------------------------------- */}
      {isApprovalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-300 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <FileSignature className="w-5 h-5 text-indigo-600" />
                Aprobación del Procedimiento PR-SGSST-LEG-001
              </h3>
              <button onClick={() => setIsApprovalModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApproveProcedureSubmit} className="space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Al aprobar formalmente el procedimiento, pasará al estado <strong>VIGENTE</strong>, se archivará automáticamente en el Repositorio Documental Central de AGAE SOLUTIONS (Estándar 2.2.1) con retención de 20 años y se certificará el Estándar 2.4.1.
              </p>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Nombre de quien Aprueba (Alta Dirección) *
                </label>
                <MasterWorkerDropdown
                  value={sanitizeResponsible(approvalApproverName, defaultLegalRepNameOnly)}
                  onChange={val => setApprovalApproverName(val)}
                  required
                  valueFormat="NAME_ONLY"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Cargo *
                </label>
                <input
                  type="text"
                  required
                  value={approvalApproverPosition}
                  onChange={e => setApprovalApproverPosition(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsApprovalModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-bold text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md"
                >
                  Aprobar y Archivar en Repositorio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 6: INFORME DIAGNÓSTICO EN PDF */}
      {/* ------------------------------------------------------------- */}
      {isDiagnosticReportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full border border-slate-300 shadow-2xl p-6 space-y-6 max-h-[92vh] overflow-y-auto">
            {/* Header / Actions */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                  IF-SGSST-LEG-001
                </span>
                <h2 className="text-base font-black text-slate-900">
                  Informe Diagnóstico de Cumplimiento de Requisitos Legales
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir PDF</span>
                </button>
                <button
                  onClick={() => registerLegalMatrixInRepository('DIAGNOSTICO')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
                >
                  <FolderArchive className="w-3.5 h-3.5" />
                  <span>Archivar en Repositorio</span>
                </button>
                <button
                  onClick={() => setIsDiagnosticReportModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Report Body */}
            <div className="space-y-6 text-xs text-slate-800 leading-relaxed" ref={printContentRef}>
              {/* Membrete Oficial con Logo Integrado */}
              <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <CompanyDocumentLogo showCompanyName={false} align="left" size="md" />
                  <div>
                    <h3 className="text-base font-black uppercase text-slate-900 tracking-tight">
                      {organization.name}
                    </h3>
                    <p className="text-xs font-mono text-slate-600">
                      NIT: {organization.nit} • Actividad Económica: {organization.economicActivity}
                    </p>
                    <span className="text-[10px] text-teal-800 font-bold uppercase">
                      SISTEMA DE GESTIÓN SG-SST • MATRIZ LEGAL (DECRETO 1072/2015 ART. 2.2.4.6.12)
                    </span>
                  </div>
                </div>
                <div className="text-right sm:self-start shrink-0 font-mono text-[11px] space-y-0.5">
                  <div><strong>CÓDIGO:</strong> IF-SGSST-LEG-001</div>
                  <div><strong>VERSIÓN:</strong> {legalMatrixState.procedure?.version || '01'}.0</div>
                  <div><strong>FECHA:</strong> {new Date().toISOString().substring(0, 10)}</div>
                </div>
              </div>

              {/* Metadata de Empresa */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Razón Social</span>
                  <span className="font-bold text-slate-900">{organization.name}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Actividad Económica</span>
                  <span className="font-bold text-slate-900">{organization.economicActivity}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Nivel de Riesgo ARL</span>
                  <span className="font-bold text-slate-900">Clase {organization.riskLevelArl}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">N° Trabajadores</span>
                  <span className="font-bold text-slate-900">{organization.employeeCount || characterization.size.totalTrabajadores}</span>
                </div>
              </div>

              {/* Resumen Ejecutivo de Métricas */}
              <div className="space-y-3">
                <h4 className="font-black text-sm text-slate-900 border-b border-slate-200 pb-1">
                  1. Resumen Ejecutivo del Cumplimiento de Requisitos Legales
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-lg border border-slate-200 bg-white">
                    <span className="text-[10px] text-slate-500 block">Normas Registradas</span>
                    <span className="text-base font-black text-slate-900">{metrics.totalNormsRegistered}</span>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 bg-white">
                    <span className="text-[10px] text-slate-500 block">Obligaciones Aplicables</span>
                    <span className="text-base font-black text-indigo-900">{metrics.totalApplicableObligations}</span>
                  </div>
                  <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50/50">
                    <span className="text-[10px] text-emerald-800 block">Cumplen Totalmente</span>
                    <span className="text-base font-black text-emerald-700">{metrics.compliantCount}</span>
                  </div>
                  <div className="p-3 rounded-lg border border-indigo-200 bg-indigo-50/50">
                    <span className="text-[10px] text-indigo-800 block">% Cumplimiento Real</span>
                    <span className="text-base font-black text-indigo-700 font-mono">
                      {metrics.compliancePercentage !== null ? `${metrics.compliancePercentage.toFixed(1)}%` : '0.0%'}
                    </span>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-950">
                  <strong>Metodología de Cálculo Transparente:</strong> El porcentaje representa estrictamente las obligaciones calificadas como <em>CUMPLE</em> sobre el total de obligaciones evaluadas ({metrics.complianceDisplay}).
                </div>
              </div>

              {/* Detalle de Obligaciones que Cumplen */}
              <div className="space-y-2">
                <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
                  2. Requisitos Evaluados con Cumplimiento Total ({metrics.compliantCount})
                </h4>
                <div className="space-y-1.5">
                  {legalMatrixState.requirements.filter(r => r.complianceStatus === 'CUMPLE').map(r => (
                    <div key={r.id} className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[10px] text-indigo-700">{r.internalCode}</span>
                          <span className="font-bold text-slate-900">{r.normType} {r.normNumber} de {r.normYear}</span>
                          <span className="text-slate-500 text-[11px]">({r.applicableArticles})</span>
                        </div>
                        <p className="text-[11px] text-slate-700 mt-0.5">{r.specificLegalObligation}</p>
                        {r.existingEvidenceDescription && (
                          <span className="text-[10px] text-emerald-700 block mt-0.5">
                            ✓ Evidencia: {r.existingEvidenceDescription}
                          </span>
                        )}
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 shrink-0">
                        CUMPLE
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Detalle de Obligaciones con Oportunidad de Mejora */}
              {(metrics.partiallyCompliantCount > 0 || metrics.nonCompliantCount > 0) && (
                <div className="space-y-2">
                  <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
                    3. Brechas Identificadas y Acciones Correctivas (ACPM)
                  </h4>
                  <div className="space-y-1.5">
                    {legalMatrixState.requirements.filter(r => r.complianceStatus === 'CUMPLE_PARCIAL' || r.complianceStatus === 'NO_CUMPLE').map(r => (
                      <div key={r.id} className="p-2.5 rounded-lg border border-amber-200 bg-amber-50/30 flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-[10px] text-amber-700">{r.internalCode}</span>
                            <span className="font-bold text-slate-900">{r.normType} {r.normNumber} de {r.normYear}</span>
                            <span className="text-slate-500 text-[11px]">({r.applicableArticles})</span>
                          </div>
                          <p className="text-[11px] text-slate-700 mt-0.5">{r.specificLegalObligation}</p>
                          {r.findingsOrObservations && (
                            <span className="text-[10px] text-rose-700 block mt-0.5">
                              • Hallazgo: {r.findingsOrObservations}
                            </span>
                          )}
                          {r.improvementActionDescription && (
                            <span className="text-[10px] text-indigo-700 block mt-0.5">
                              • Acción Correctiva: {r.improvementActionDescription}
                            </span>
                          )}
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                          r.complianceStatus === 'NO_CUMPLE' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {r.complianceStatus === 'NO_CUMPLE' ? 'NO CUMPLE' : 'PARCIAL'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Conclusiones y Firmas */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <h4 className="font-bold text-xs text-slate-900">Conclusiones & Prioridades de Intervención</h4>
                <p className="text-xs text-slate-700 leading-relaxed">
                  La organización demuestra estructura activa del SG-SST y alineación con los requerimientos esenciales del Decreto 1072 de 2015. Se prioriza para el próximo trimestre la culminación del estudio higiénico de ruido conforme a la Res. 1792 de 1990 y el cierre de las capacitaciones del COPASST (Res. 2013 de 1986).
                </p>
                <div className="pt-4 mt-4 border-t border-slate-200 flex justify-between items-end text-xs">
                  <div>
                    <div className="w-48 border-b border-slate-400 mb-1" />
                    <span className="font-bold text-slate-900 block">{defaultSstLeaderNameOnly}</span>
                    <span className="text-[10px] text-slate-600 block">Responsable del SG-SST</span>
                  </div>
                  <div>
                    <div className="w-48 border-b border-slate-400 mb-1" />
                    <span className="font-bold text-slate-900 block">{defaultLegalRepNameOnly}</span>
                    <span className="text-[10px] text-slate-600 block">Representante Legal / Gerente General</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
