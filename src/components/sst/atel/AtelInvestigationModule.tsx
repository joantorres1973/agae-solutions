// src/components/sst/atel/AtelInvestigationModule.tsx
'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useApp } from '@/lib/store';
import { MasterWorkerDropdown, useMasterWorkerDefaults, isLegacyDemoWorkerName } from '@/components/workers/MasterWorkerDropdown';
import { CompanyDocumentHeader } from '@/components/common/CompanyDocumentHeader';
import { AtelFiveStageDossier } from '@/components/sst/atel/AtelFiveStageDossier';
import {
  AtelEventType,
  AtelSeverity,
  AtelRecord,
  AtelInvestigationStatus,
  InvestigationRes1401Details,
  InvestigationEvidenceItem,
  InvestigationWitnessStatement,
  InvestigationInspectionItem,
  InvestigationChangeLogItem,
  AtelInterviewEntry,
  AtelInterviewFactClassification,
  AtelInterviewDimension,
  AtelInterviewReconstructionItem,
  AtelAiInterviewSession
} from '@/types/atel-investigation';
import {
  discoverAgaeAntecedentsForAtel,
  getAdaptiveInterviewQuestions,
  buildChronologicalReconstruction,
  analyzeReconstructionQuality,
  deriveCandidateCausesFromValidatedReconstruction,
  AgaeAntecedentItem
} from '@/lib/atel-ai-interview';
import { SstQrReport } from '@/types/communication';
import { getPublicQrReports } from '@/lib/qr-reports-storage';
import {
  ShieldAlert,
  AlertTriangle,
  FileText,
  Activity,
  Users,
  Send,
  Building2,
  FolderArchive,
  Search,
  Filter,
  PlusCircle,
  CheckCircle2,
  Clock,
  ChevronRight,
  TrendingUp,
  FileCheck2,
  AlertCircle,
  Eye,
  Award,
  Zap,
  Check,
  X,
  Stethoscope,
  Sparkles,
  RefreshCw,
  GitCommit,
  Layers,
  ArrowRight,
  Upload,
  Download,
  Trash2,
  Paperclip,
  Printer,
  ExternalLink,
  Info,
  Calendar,
  UserCheck,
  FileDown,
  BadgeAlert,
  FileSearch,
  HelpCircle,
  Share2,
  CheckSquare,
  BookOpen,
  Lightbulb
} from 'lucide-react';

const DEMO_DOC_OR_LIC_SET = new Set([
  '79.654.120',
  '1.020.784.952',
  '80.124.589',
  '19.824.110',
  'CC 1.020.334.890',
  '1.020.334.890',
  'LIC-SST-2023-08941'
]);

const isDemoDocOrLicense = (val?: string | null): boolean => {
  if (!val) return false;
  return DEMO_DOC_OR_LIC_SET.has(val.trim());
};

export const AtelInvestigationModule: React.FC = () => {
  const {
    atelGlobalState,
    updateAtelRecord,
    addInvestigationToAtel,
    transmitInvestigationToArl,
    generateAcpmFromAtel,
    updateAtelProcedureSection,
    resetAtelProcedureSectionToDefault,
    approveAtelProcedure,
    registerAtelInRepository,
    communicationState,
    promoteQrReportToAtel,
    acpmActions,
    sstResponsible,
    showNotification,
    hazardsGlobalState,
    preventionControlsGlobalState,
    trainingState,
    organization
  } = useApp();
  const { activeWorkers, defaultSstLeader, defaultSupervisor, defaultCopasstRep, defaultLegalRep, sanitizeResponsible } = useMasterWorkerDefaults();

  const resolveWorkerDoc = (name?: string | null, fallbackDoc?: string | null): string => {
    const cleanName = (name || '').split('(')[0].split('—')[0].trim().toLowerCase();
    if (cleanName) {
      const matched = activeWorkers.find(
        w => `${w.firstName} ${w.lastName}`.trim().toLowerCase() === cleanName ||
             cleanName.includes(`${w.firstName} ${w.lastName}`.trim().toLowerCase())
      );
      if (matched?.docNumber) return matched.docNumber;
    }
    if (fallbackDoc && !isDemoDocOrLicense(fallbackDoc)) return fallbackDoc;
    return '';
  };

  const resolveLeadLicense = (savedLic?: string | null): string => {
    if (savedLic && !isDemoDocOrLicense(savedLic)) return savedLic;
    if (sstResponsible?.licenseNumber && !isDemoDocOrLicense(sstResponsible.licenseNumber)) {
      return sstResponsible.licenseNumber;
    }
    return '';
  };

  // Limpiar automáticamente registros heredados que tengan el responsable del demo o el reportante autollenado con cargo genérico
  useEffect(() => {
    atelGlobalState.records.forEach(r => {
      const inv = r.investigation;
      const hasDemoLead = isLegacyDemoWorkerName(inv?.leadInvestigator) || isLegacyDemoWorkerName(inv?.team?.sstLeader?.name);
      const hasDemoSup = isLegacyDemoWorkerName(inv?.team?.immediateSupervisor?.name);
      const hasDemoCop = isLegacyDemoWorkerName(inv?.team?.copasstRepresentative?.name);
      const hasDemoDocsOrLic =
        isDemoDocOrLicense(inv?.team?.sstLeader?.licenseNumber) ||
        isDemoDocOrLicense(inv?.team?.sstLeader?.documentNumber) ||
        isDemoDocOrLicense(inv?.team?.immediateSupervisor?.documentNumber) ||
        isDemoDocOrLicense(inv?.team?.copasstRepresentative?.documentNumber);
      const hasLegacyReporterFallback =
        isDemoDocOrLicense(r.documentNumber) ||
        (r.workerName?.includes('(Responsable del SG-SST') &&
          (r.position === 'Operario de Planta y Logística' || r.position === 'Operario de Planta'));

      if (hasDemoLead || hasDemoSup || hasDemoCop || hasDemoDocsOrLic || hasLegacyReporterFallback) {
        const cleanedLead = hasDemoLead ? (defaultSstLeader || '') : (inv?.leadInvestigator || '');
        const cleanedSup = hasDemoSup ? (defaultSupervisor || '') : (inv?.team?.immediateSupervisor?.name || '');
        const cleanedCop = hasDemoCop ? (defaultCopasstRep || '') : (inv?.team?.copasstRepresentative?.name || '');

        updateAtelRecord(r.id, {
          ...(hasLegacyReporterFallback ? {
            workerName: '',
            position: '',
            documentNumber: ''
          } : {}),
          ...(inv ? {
            investigation: {
              ...inv,
              leadInvestigator: cleanedLead,
              team: {
                ...inv.team,
                sstLeader: {
                  ...inv.team.sstLeader,
                  name: cleanedLead,
                  documentNumber: resolveWorkerDoc(cleanedLead, inv.team.sstLeader?.documentNumber),
                  licenseNumber: resolveLeadLicense(inv.team.sstLeader?.licenseNumber)
                },
                immediateSupervisor: {
                  ...inv.team.immediateSupervisor,
                  name: cleanedSup,
                  documentNumber: resolveWorkerDoc(cleanedSup, inv.team.immediateSupervisor?.documentNumber)
                },
                copasstRepresentative: {
                  ...inv.team.copasstRepresentative,
                  name: cleanedCop,
                  documentNumber: resolveWorkerDoc(cleanedCop, inv.team.copasstRepresentative?.documentNumber)
                }
              }
            }
          } : {})
        });
      }
    });
  }, [atelGlobalState.records, defaultSstLeader, defaultSupervisor, defaultCopasstRep, activeWorkers, sstResponsible]);

  type TabKey =
    | 'DASHBOARD'
    | 'EVENTS_TRAY'
    | 'INVESTIGATION_DOSSIER'
    | 'ROOT_CAUSE_ANALYSIS'
    | 'ACTION_PLAN_ACPM'
    | 'PROCEDURE';

  // Helper to map incoming tab requests to valid internal TabKeys
  const resolveAtelTab = (tabStr: string | null | undefined): TabKey => {
    if (!tabStr) return 'INVESTIGATION_DOSSIER';
    if (tabStr === 'EVENTS_FURAT' || tabStr === 'EVENTS_TRAY') return 'EVENTS_TRAY';
    if (tabStr === 'INVESTIGATION_RES1401' || tabStr === 'INVESTIGATION_DOSSIER') return 'INVESTIGATION_DOSSIER';
    if (tabStr === 'ROOT_CAUSE_ANALYSIS') return 'ROOT_CAUSE_ANALYSIS';
    if (tabStr === 'ACTION_PLAN_ACPM') return 'ACTION_PLAN_ACPM';
    if (tabStr === 'PROCEDURE') return 'PROCEDURE';
    if (tabStr === 'DASHBOARD') return 'DASHBOARD';
    return 'INVESTIGATION_DOSSIER';
  };

  const [activeTab, setActiveTab] = useState<TabKey>(() => {
    if (typeof window !== 'undefined') {
      try {
        const storedTab = sessionStorage.getItem('agae_target_atel_tab');
        if (storedTab) return resolveAtelTab(storedTab);
      } catch {
        // ignore
      }
    }
    return 'DASHBOARD';
  });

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
        if (data.code === 'PR-SGSST-ACC-007' || (data.sstSub === 'ATEL' && data.subView === 'PROCEDURE')) {
          setActiveTab('PROCEDURE');
        } else if (data.sstSub === 'ATEL' && data.subView) {
          setActiveTab(resolveAtelTab(data.subView));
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

  // Search & Filter for events in tray
  const [eventSearch, setEventSearch] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState<'TODOS' | AtelEventType>('TODOS');
  const [severityFilter, setSeverityFilter] = useState<'TODOS' | AtelSeverity>('TODOS');
  const [investigationStatusFilter, setInvestigationStatusFilter] = useState<string>('TODOS');
  const [arlStatusFilter, setArlStatusFilter] = useState<'TODOS' | 'RADICADO' | 'PENDIENTE'>('TODOS');

  // Dashboard Filters
  const [dashYearFilter, setDashYearFilter] = useState<string>('2026');
  const [dashMonthFilter, setDashMonthFilter] = useState<string>('TODOS');
  const [dashSiteFilter, setDashSiteFilter] = useState<string>('TODAS');
  const [dashAreaFilter, setDashAreaFilter] = useState<string>('TODAS');

  // Selected event for dossier
  const [selectedEventId, setSelectedEventId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      try {
        const storedId = sessionStorage.getItem('agae_target_atel_id');
        if (storedId) {
          const match = atelGlobalState.records.find(
            r => r.id === storedId || r.code === storedId || r.qrReportId === storedId || r.qrReportCode === storedId
          );
          if (match) return match.id;
        }
      } catch {
        // ignore
      }
    }
    return atelGlobalState.records[0]?.id || '';
  });

  const selectedEvent = useMemo(() => {
    return atelGlobalState.records.find(r => r.id === selectedEventId) || atelGlobalState.records[0];
  }, [atelGlobalState.records, selectedEventId]);

  // Deep-linking / Target navigation from ReportsMasterModule or other modules
  useEffect(() => {
    const checkTarget = () => {
      try {
        const targetId = sessionStorage.getItem('agae_target_atel_id');
        const targetTab = sessionStorage.getItem('agae_target_atel_tab');
        if (targetId) {
          const match = atelGlobalState.records.find(
            r => r.id === targetId || r.code === targetId || r.qrReportId === targetId || r.qrReportCode === targetId
          );
          if (match) {
            setSelectedEventId(match.id);
          }
          sessionStorage.removeItem('agae_target_atel_id');
        }
        if (targetTab) {
          setActiveTab(resolveAtelTab(targetTab));
          sessionStorage.removeItem('agae_target_atel_tab');
        }
      } catch {
        // ignore
      }
    };
    checkTarget();

    const handleCustomTarget = (e: any) => {
      if (e.detail?.id) {
        const match = atelGlobalState.records.find(
          r => r.id === e.detail.id || r.code === e.detail.id || r.qrReportId === e.detail.id || r.qrReportCode === e.detail.id
        );
        if (match) {
          setSelectedEventId(match.id);
        }
      }
      if (e.detail?.tab) {
        setActiveTab(resolveAtelTab(e.detail.tab));
      }
    };
    window.addEventListener('agae-target-atel', handleCustomTarget);
    return () => window.removeEventListener('agae-target-atel', handleCustomTarget);
  }, [atelGlobalState.records]);

  // Modals & Drawers state
  const [isConsultExpedientesOpen, setIsConsultExpedientesOpen] = useState(false);
  const [isArlFilingModalOpen, setIsArlFilingModalOpen] = useState(false);
  const [targetEventForArl, setTargetEventForArl] = useState<AtelRecord | null>(null);
  const [arlFormFilingNumber, setArlFormFilingNumber] = useState('');
  const [arlFormDate, setArlFormDate] = useState(new Date().toISOString().substring(0, 10));
  const [arlFormSupportFileName, setArlFormSupportFileName] = useState('');
  const [arlFormSupportDataUrl, setArlFormSupportDataUrl] = useState('');

  // Indicator KPI support records drill-down modal
  const [kpiModalTitle, setKpiModalTitle] = useState<string | null>(null);
  const [kpiModalRecords, setKpiModalRecords] = useState<AtelRecord[]>([]);

  // Validation alert modal for finishing investigation
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isValidationAlertOpen, setIsValidationAlertOpen] = useState(false);

  // Official Report Print / Download Modal
  const [isReportViewerOpen, setIsReportViewerOpen] = useState(false);

  // ACPM vinculation modal
  const [isAcpmModalOpen, setIsAcpmModalOpen] = useState(false);
  const [acpmActionDescription, setAcpmActionDescription] = useState('');
  const [acpmAssociatedCause, setAcpmAssociatedCause] = useState('');
  const [acpmHierarchy, setAcpmHierarchy] = useState<'ELIMINACION' | 'SUSTITUCION' | 'INGENIERIA' | 'ADMINISTRATIVO' | 'EPP'>('INGENIERIA');
  const [acpmResponsible, setAcpmResponsible] = useState(defaultSstLeader);
  const [acpmDueDate, setAcpmDueDate] = useState('2026-04-15');
  const [acpmResources, setAcpmResources] = useState('Presupuesto de mantenimiento preventivo y tiempo del personal');

  // Dossier inline editing temporary state
  const [tempWorkerName, setTempWorkerName] = useState('');
  const [tempWorkerPosition, setTempWorkerPosition] = useState('');
  const [tempWorkerDocument, setTempWorkerDocument] = useState('');
  const [tempExpandedNarrative, setTempExpandedNarrative] = useState('');
  const [tempLeadInvestigator, setTempLeadInvestigator] = useState('');
  const [tempLeadLicense, setTempLeadLicense] = useState('');
  const [tempSupervisorName, setTempSupervisorName] = useState('');
  const [tempCopasstName, setTempCopasstName] = useState('');
  const [tempSpecialistName, setTempSpecialistName] = useState('');
  const [tempInterviewsDate, setTempInterviewsDate] = useState('');
  const [tempInvestigatorNotes, setTempInvestigatorNotes] = useState('');
  const [tempRootCauseSummary, setTempRootCauseSummary] = useState('');
  const [tempConclusions, setTempConclusions] = useState('');
  const [tempValidatorName, setTempValidatorName] = useState('');

  // Lección aprendida del trabajador
  const [tempLearnedLessonDesc, setTempLearnedLessonDesc] = useState('');
  const [tempLearnedLessonCommitment, setTempLearnedLessonCommitment] = useState('');
  const [tempLearnedLessonDate, setTempLearnedLessonDate] = useState('');
  const [tempLearnedLessonFileUrl, setTempLearnedLessonFileUrl] = useState('');
  const [tempLearnedLessonFileName, setTempLearnedLessonFileName] = useState('');
  const [tempLearnedLessonFileSize, setTempLearnedLessonFileSize] = useState('');

  // Interactive causes inputs
  const [newUnsafeAct, setNewUnsafeAct] = useState('');
  const [newUnsafeCondition, setNewUnsafeCondition] = useState('');
  const [newPersonalFactor, setNewPersonalFactor] = useState('');
  const [newJobFactor, setNewJobFactor] = useState('');
  const [newControlFailure, setNewControlFailure] = useState('');

  // Interactive 5 whys local state
  const [whysList, setWhysList] = useState<{ question: string; answer: string }[]>([]);

  // Interactive ishikawa local state
  const [ishikawaState, setIshikawaState] = useState<{
    manpower: string[];
    machinery: string[];
    methods: string[];
    materials: string[];
    environment: string[];
    measurement: string[];
  }>({
    manpower: [],
    machinery: [],
    methods: [],
    materials: [],
    environment: [],
    measurement: []
  });
  const [newIshikawaInput, setNewIshikawaInput] = useState<{ [key: string]: string }>({});

  // =========================================================================
  // ESTADOS: ENTREVISTA INTELIGENTE DE INVESTIGACIÓN CON IA (RECONSTRUCCIÓN)
  // =========================================================================
  const [interviewEntries, setInterviewEntries] = useState<AtelInterviewEntry[]>([]);
  const [activeInterviewStepIndex, setActiveInterviewStepIndex] = useState<number>(0);
  const [currentAnswerDraft, setCurrentAnswerDraft] = useState<string>('');
  const [currentClassificationDraft, setCurrentClassificationDraft] = useState<AtelInterviewFactClassification>('HECHO_COMPROBADO');
  const [currentSourceDraft, setCurrentSourceDraft] = useState<string>('');
  const [currentValidatedDraft, setCurrentValidatedDraft] = useState<boolean>(true);
  const [citedAntecedents, setCitedAntecedents] = useState<string[]>([]);
  const [reconstructionItems, setReconstructionItems] = useState<AtelInterviewReconstructionItem[]>([]);
  const [isReconstructionValidated, setIsReconstructionValidated] = useState<boolean>(false);
  const [reconstructionValidatorName, setReconstructionValidatorName] = useState<string>('');
  const [reconstructionValidatedAt, setReconstructionValidatedAt] = useState<string>('');
  const [showAntecedentsPanel, setShowAntecedentsPanel] = useState<boolean>(true);

  // Registro rápido de testimonio dentro de la entrevista / expediente
  const [newWitnessName, setNewWitnessName] = useState<string>('');
  const [newWitnessPosition, setNewWitnessPosition] = useState<string>('');
  const [newWitnessStatement, setNewWitnessStatement] = useState<string>('');
  const [showAddWitnessForm, setShowAddWitnessForm] = useState<boolean>(false);

  // Consulta automática de antecedentes en IPERV, Inspecciones, Mantenimiento, Procedimientos y Capacitación
  const agaeAntecedents = useMemo<AgaeAntecedentItem[]>(() => {
    if (!selectedEvent) return [];
    return discoverAgaeAntecedentsForAtel({
      event: selectedEvent,
      narrativeOverride: tempExpandedNarrative,
      workerNameOverride: tempWorkerName,
      workerPositionOverride: tempWorkerPosition,
      hazards: hazardsGlobalState?.hazards || [],
      inspections: preventionControlsGlobalState?.safetyInspections || [],
      maintenanceOrders: preventionControlsGlobalState?.maintenanceOrders || [],
      equipmentCards: preventionControlsGlobalState?.equipmentCards || [],
      procedures: preventionControlsGlobalState?.safeWorkProcedures || [],
      trainings: trainingState?.planActivities || [],
      inductions: trainingState?.inductions || []
    });
  }, [
    selectedEvent,
    tempExpandedNarrative,
    tempWorkerName,
    tempWorkerPosition,
    hazardsGlobalState?.hazards,
    preventionControlsGlobalState?.safetyInspections,
    preventionControlsGlobalState?.maintenanceOrders,
    preventionControlsGlobalState?.equipmentCards,
    preventionControlsGlobalState?.safeWorkProcedures,
    trainingState?.planActivities,
    trainingState?.inductions
  ]);

  // Preguntas adaptativas dinámicas según el relato y las respuestas registradas
  const adaptiveQuestions = useMemo(() => {
    if (!selectedEvent) return [];
    return getAdaptiveInterviewQuestions({
      event: selectedEvent,
      narrativeOverride: tempExpandedNarrative,
      workerNameOverride: tempWorkerName,
      workerPositionOverride: tempWorkerPosition,
      entries: interviewEntries,
      antecedents: agaeAntecedents
    });
  }, [selectedEvent, tempExpandedNarrative, tempWorkerName, tempWorkerPosition, interviewEntries, agaeAntecedents]);

  const activeQuestionSpec = adaptiveQuestions[activeInterviewStepIndex] || adaptiveQuestions[0];

  // Sincronizar el borrador de la pregunta activa cuando el investigador cambia de paso
  useEffect(() => {
    if (!activeQuestionSpec) return;
    const saved = interviewEntries.find(e => e.dimension === activeQuestionSpec.dimension);
    if (saved) {
      setCurrentAnswerDraft(saved.answer);
      setCurrentClassificationDraft(saved.classification);
      setCurrentSourceDraft(saved.informationSource);
      setCurrentValidatedDraft(saved.validatedByInvestigator);
    } else {
      setCurrentAnswerDraft('');
      setCurrentClassificationDraft(activeQuestionSpec.recommendedClassification);
      setCurrentSourceDraft(activeQuestionSpec.recommendedSource);
      setCurrentValidatedDraft(true);
    }
  }, [activeInterviewStepIndex, activeQuestionSpec?.dimension]);

  // Diagnóstico en tiempo real: información faltante, contradicciones y pendientes de verificar
  const qualityReport = useMemo(() => {
    if (!selectedEvent) {
      return { missingInfo: [], contradictions: [], pendingVerifications: [], isReadyForValidation: false };
    }
    return analyzeReconstructionQuality({
      event: selectedEvent,
      workerNameOverride: tempWorkerName,
      workerPositionOverride: tempWorkerPosition,
      entries: interviewEntries,
      antecedents: agaeAntecedents
    });
  }, [selectedEvent, tempWorkerName, tempWorkerPosition, interviewEntries, agaeAntecedents]);

  // Sync state whenever selectedEvent changes
  useEffect(() => {
    if (!selectedEvent) return;
    const inv = selectedEvent.investigation;
    const isReporterFallback =
      isDemoDocOrLicense(selectedEvent.documentNumber) ||
      (selectedEvent.workerName?.includes('(Responsable del SG-SST') &&
        (selectedEvent.position === 'Operario de Planta y Logística' || selectedEvent.position === 'Operario de Planta'));
    const cleanWorker = (isLegacyDemoWorkerName(selectedEvent.workerName) || isReporterFallback) ? '' : (selectedEvent.workerName || '');
    setTempWorkerName(cleanWorker);
    setTempWorkerPosition(isReporterFallback ? '' : (selectedEvent.position || ''));
    setTempWorkerDocument(resolveWorkerDoc(cleanWorker, selectedEvent.documentNumber));
    setTempExpandedNarrative(inv?.expandedNarrative || selectedEvent.furatDetails?.eventNarrative || '');
    setTempLeadInvestigator(sanitizeResponsible(inv?.leadInvestigator || inv?.team?.sstLeader?.name, 'SST'));
    setTempLeadLicense(resolveLeadLicense(inv?.team?.sstLeader?.licenseNumber));
    setTempSupervisorName(sanitizeResponsible(inv?.team?.immediateSupervisor?.name, defaultSupervisor || 'EMPTY'));
    setTempCopasstName(sanitizeResponsible(inv?.team?.copasstRepresentative?.name, 'COPASST'));
    setTempSpecialistName(isLegacyDemoWorkerName(inv?.team?.guestSpecialist?.name) ? '' : (inv?.team?.guestSpecialist?.name || ''));
    setTempInterviewsDate(inv?.investigationDate || selectedEvent.eventDate.substring(0, 10));
    setTempInvestigatorNotes(inv?.investigatorNotes || '');
    setTempRootCauseSummary(inv?.rootCauseSummary || '');
    setTempConclusions(inv?.conclusions || '');
    setTempValidatorName(sanitizeResponsible(inv?.validatorName, 'LEGAL'));

    const wll = inv?.workerLearnedLesson;
    setTempLearnedLessonDesc(wll?.description || '');
    setTempLearnedLessonCommitment(wll?.workerCommitment || '');
    setTempLearnedLessonDate(wll?.completionDate || selectedEvent.eventDate.substring(0, 10));
    setTempLearnedLessonFileUrl(wll?.evidenceUrl || '');
    setTempLearnedLessonFileName(wll?.evidenceFileName || '');
    setTempLearnedLessonFileSize(wll?.evidenceFileSize || '');

    // Cargar sesión de Entrevista Inteligente con IA si existe en el expediente
    const savedSession = inv?.aiInterviewSession;
    if (savedSession) {
      setInterviewEntries(savedSession.entries || []);
      setCitedAntecedents(savedSession.citedAntecedentCodes || []);
      setReconstructionItems(savedSession.chronologicalReconstruction || []);
      setIsReconstructionValidated(Boolean(savedSession.reconstructionValidated));
      setReconstructionValidatorName(savedSession.validatedBy || '');
      setReconstructionValidatedAt(savedSession.validatedAt || '');
      setActiveInterviewStepIndex(0);
    } else {
      setInterviewEntries([]);
      setCitedAntecedents([]);
      const initialRec = buildChronologicalReconstruction({
        event: selectedEvent,
        narrativeOverride: inv?.expandedNarrative || selectedEvent.furatDetails?.eventNarrative,
        workerNameOverride: cleanWorker,
        workerPositionOverride: isReporterFallback ? '' : (selectedEvent.position || ''),
        entries: []
      });
      setReconstructionItems(initialRec.items);
      setIsReconstructionValidated(false);
      setReconstructionValidatorName('');
      setReconstructionValidatedAt('');
      setActiveInterviewStepIndex(0);
    }

    if (inv?.whysAnalysis && inv.whysAnalysis.length > 0) {
      setWhysList(inv.whysAnalysis);
    } else {
      setWhysList([
        { question: '1. ¿Por qué ocurrió la lesión o evento adverso?', answer: selectedEvent.furatDetails?.bodyPartAffected ? `Hubo contacto o exposición lesiva: ${selectedEvent.furatDetails.bodyPartAffected}` : 'Hubo contacto imprevisto con mecanismo de riesgo' },
        { question: '2. ¿Por qué se presentó esa condición de contacto?', answer: 'La persona se encontraba en la trayectoria de peligro sin bloqueo efectivo' },
        { question: '3. ¿Por qué no operó la barrera de protección preventiva?', answer: 'Guarda o procedimiento no aseguraron el aislamiento total de la fuente' },
        { question: '4. ¿Por qué no se corrigió oportunamente en la inspección?', answer: 'Falta de verificación preoperacional estricta en el puesto' },
        { question: '5. ¿Por qué (Causa Raíz Sistémica del SG-SST)?', answer: 'Ausencia de estandarización LOTO y supervisión de tareas de alto riesgo' }
      ]);
    }

    if (inv?.ishikawaAnalysis) {
      setIshikawaState(inv.ishikawaAnalysis);
    } else {
      setIshikawaState({
        manpower: ['Falta de reinducción específica en estándar seguro de operación'],
        machinery: ['Mecanismo sin guarda de enclavamiento redundante'],
        methods: ['Procedimiento no detalla bloqueo de energía en la secuencia'],
        materials: ['Herramienta auxiliar sin tope de carrera'],
        environment: ['Nivel de iluminación focal por debajo de rangos RETILAP'],
        measurement: ['Lista de chequeo no incluía validación de resguardo']
      });
    }
  }, [selectedEvent?.id]);

  // File upload ref for evidence
  const photoInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);
  const arlSupportInputRef = useRef<HTMLInputElement>(null);
  const learnedLessonInputRef = useRef<HTMLInputElement>(null);

  // Helper to normalize investigation status
  const getNormalizedStatus = (status: AtelInvestigationStatus | string): string => {
    switch (status) {
      case 'PENDIENTE':
      case 'PENDIENTE_INVESTIGACION':
        return 'PENDIENTE_INVESTIGACION';
      case 'EN_CURSO':
      case 'EN_INVESTIGACION':
        return 'EN_INVESTIGACION';
      case 'INVESTIGADO_CERRADO':
      case 'INVESTIGACION_FINALIZADA':
        return 'INVESTIGACION_FINALIZADA';
      case 'ACCIONES_PENDIENTES':
        return 'ACCIONES_PENDIENTES';
      case 'EN_VERIFICACION_EFICACIA':
        return 'EN_VERIFICACION_EFICACIA';
      case 'CASO_CERRADO':
        return 'CASO_CERRADO';
      default:
        return 'PENDIENTE_INVESTIGACION';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDIENTE_INVESTIGACION':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Clock className="w-3 h-3 text-amber-500" /> Pendiente de Investigación
          </span>
        );
      case 'EN_INVESTIGACION':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
            <Activity className="w-3 h-3 text-sky-500" /> En Investigación
          </span>
        );
      case 'INVESTIGACION_FINALIZADA':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Investigación Finalizada
          </span>
        );
      case 'ACCIONES_PENDIENTES':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
            <Layers className="w-3 h-3 text-indigo-500" /> Acciones Pendientes
          </span>
        );
      case 'EN_VERIFICACION_EFICACIA':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
            <TrendingUp className="w-3 h-3 text-purple-500" /> En Verificación de Eficacia
          </span>
        );
      case 'CASO_CERRADO':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700">
            <Check className="w-3 h-3 text-slate-500" /> Caso Cerrado
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  // Merge events for tray: ATEL records + unpromoted reports from communicationState
  const allEventsForTray = useMemo(() => {
    const list: Array<{
      id: string;
      code: string;
      reportNumber: string;
      eventDate: string;
      workerName: string;
      documentNumber: string;
      position: string;
      eventType: AtelEventType;
      severity: AtelSeverity;
      area: string;
      siteName: string;
      arlFilingStatus: 'RADICADO' | 'PENDIENTE';
      arlFilingNumber?: string;
      arlFilingDate?: string;
      investigationStatus: string;
      leadInvestigator: string;
      isWithinDeadline: boolean;
      daysRemaining: number;
      pendingActionsCount: number;
      isAtelRecord: boolean;
      sourceReportId?: string;
      record?: AtelRecord;
    }> = [];

    // 1. Add all ATEL records
    atelGlobalState.records.forEach(r => {
      // Calculate 15 calendar days deadline from event date
      const eventD = new Date(r.eventDate.substring(0, 10));
      const deadline = new Date(eventD.getTime() + 15 * 24 * 60 * 60 * 1000);
      const now = new Date();
      const diffDays = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      const normStatus = getNormalizedStatus(r.investigationStatus);
      const isFinished = ['INVESTIGACION_FINALIZADA', 'ACCIONES_PENDIENTES', 'EN_VERIFICACION_EFICACIA', 'CASO_CERRADO'].includes(normStatus);

      // Pending actions in ACPM or investigation
      const pendingActions = (r.investigation?.actionPlan || []).filter(a => a.status === 'PENDIENTE' || a.status === 'EN_EJECUCION').length;

      const isRadicado = !!r.arlFilingNumber || r.reportStatus === 'RADICADO_A_TIEMPO' || r.reportStatus === 'RADICADO_EXTEMPORANEO';

      const rawLead = r.investigation?.leadInvestigator || r.investigation?.team?.sstLeader?.name || '';
      const cleanLead = isLegacyDemoWorkerName(rawLead) ? (defaultSstLeader || '') : rawLead;
      const isLegacyReporterFallback =
        r.documentNumber === 'CC 1.020.334.890' &&
        (r.position === 'Operario de Planta y Logística' || r.position === 'Operario de Planta');

      list.push({
        id: r.id,
        code: r.code,
        reportNumber: r.qrReportCode || r.furatNumber || r.code,
        eventDate: r.eventDate,
        workerName: isLegacyReporterFallback ? '' : (r.workerName || ''),
        documentNumber: isLegacyReporterFallback ? '' : (r.documentNumber || ''),
        position: isLegacyReporterFallback ? '' : (r.position || ''),
        eventType: r.eventType,
        severity: r.severity,
        area: r.area,
        siteName: r.siteName || 'Sede Principal',
        arlFilingStatus: isRadicado ? 'RADICADO' : 'PENDIENTE',
        arlFilingNumber: r.arlFilingNumber || (r.reportStatus !== 'PENDIENTE_RADICAR' ? r.furatNumber : undefined),
        arlFilingDate: r.arlFilingDate || r.furatDetails?.reportDateTime?.substring(0, 10),
        investigationStatus: normStatus,
        leadInvestigator: cleanLead,
        isWithinDeadline: isFinished ? (r.investigation?.isWithin15CalendarDays ?? true) : diffDays >= 0,
        daysRemaining: diffDays,
        pendingActionsCount: pendingActions,
        isAtelRecord: true,
        sourceReportId: r.qrReportId,
        record: r
      });
    });

    // 2. Add unpromoted reports from communicationState.reports and local/public QR reports
    const storeReports = communicationState?.reports || [];
    const publicReports = typeof window !== 'undefined' ? getPublicQrReports() : [];
    const candidateReports: SstQrReport[] = [...storeReports];
    publicReports.forEach(pub => {
      if (!candidateReports.some(r => r.id === pub.id || (r.consecutive && r.consecutive === pub.consecutive))) {
        candidateReports.push(pub);
      }
    });

    const eligibleTypes: string[] = ['ACCIDENTE_TRABAJO', 'INCIDENTE_TRABAJO', 'ENFERMEDAD_LABORAL'];
    candidateReports.forEach(rep => {
      const isEligible =
        eligibleTypes.includes(rep.reportType) ||
        !!rep.requiresFormalInvestigation ||
        rep.priority === 'CRITICA_INMEDIATA' ||
        !!rep.isGraveOrImminentRisk ||
        !!rep.linkedAtelId ||
        !!rep.linkedAtelCode;

      if (!isEligible) return;

      const alreadyLinked = atelGlobalState.records.some(
        r => r.qrReportId === rep.id ||
             r.qrReportCode === rep.consecutive ||
             (rep.linkedAtelId && r.id === rep.linkedAtelId) ||
             (rep.linkedAtelCode && r.code === rep.linkedAtelCode)
      );
      if (alreadyLinked) return;

      const eventD = new Date(rep.reportDate?.substring(0, 10) || new Date().toISOString().substring(0, 10));
      const deadline = new Date(eventD.getTime() + 15 * 24 * 60 * 60 * 1000);
      const now = new Date();
      const diffDays = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      let mappedType: AtelEventType = 'INCIDENTE_CASI_ACCIDENTE';
      if (rep.reportType === 'ACCIDENTE_TRABAJO') mappedType = 'ACCIDENTE_TRABAJO';
      else if (rep.reportType === 'ENFERMEDAD_LABORAL') mappedType = 'ENFERMEDAD_LABORAL';
      else if (rep.reportType === 'INCIDENTE_TRABAJO') mappedType = 'INCIDENTE_CASI_ACCIDENTE';

      list.push({
        id: `unpromoted-${rep.id}`,
        code: rep.consecutive,
        reportNumber: rep.consecutive,
        eventDate: rep.reportDate || new Date().toISOString().substring(0, 10),
        workerName: rep.affectedPeople || '',
        documentNumber: '',
        position: rep.affectedPeople ? 'Trabajador involucrado' : '',
        eventType: mappedType,
        severity: rep.priority === 'CRITICA_INMEDIATA' ? 'GRAVE' : 'LEVE',
        area: rep.location || rep.siteName || 'Área de Planta',
        siteName: rep.siteName || 'Sede Principal',
        arlFilingStatus: 'PENDIENTE',
        investigationStatus: 'PENDIENTE_INVESTIGACION',
        leadInvestigator: defaultSstLeader || '',
        isWithinDeadline: diffDays >= 0,
        daysRemaining: diffDays,
        pendingActionsCount: 0,
        isAtelRecord: false,
        sourceReportId: rep.id
      });
    });

    return list;
  }, [atelGlobalState.records, communicationState?.reports, defaultSstLeader]);

  // Filtered events tray
  const filteredEventsTray = useMemo(() => {
    return allEventsForTray.filter(item => {
      const q = eventSearch.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (item.reportNumber || '').toLowerCase().includes(q) ||
        (item.code || '').toLowerCase().includes(q) ||
        (item.workerName || '').toLowerCase().includes(q) ||
        (item.area || '').toLowerCase().includes(q) ||
        (item.position || '').toLowerCase().includes(q);

      const matchesType = eventTypeFilter === 'TODOS' || item.eventType === eventTypeFilter;
      const matchesSeverity = severityFilter === 'TODOS' || item.severity === severityFilter;
      const matchesStatus = investigationStatusFilter === 'TODOS' || item.investigationStatus === investigationStatusFilter;
      const matchesArl = arlStatusFilter === 'TODOS' || item.arlFilingStatus === arlStatusFilter;

      return matchesSearch && matchesType && matchesSeverity && matchesStatus && matchesArl;
    });
  }, [allEventsForTray, eventSearch, eventTypeFilter, severityFilter, investigationStatusFilter, arlStatusFilter]);

  // Filtered records for Dashboard calculations
  const dashboardRecords = useMemo(() => {
    return atelGlobalState.records.filter(r => {
      const dateStr = r.eventDate || '';
      const year = dateStr.substring(0, 4);
      const month = dateStr.substring(5, 7);
      const site = r.siteName || 'Sede Principal';
      const area = r.area || '';

      if (dashYearFilter !== 'TODOS' && year !== dashYearFilter) return false;
      if (dashMonthFilter !== 'TODOS' && month !== dashMonthFilter) return false;
      if (dashSiteFilter !== 'TODAS' && site !== dashSiteFilter) return false;
      if (dashAreaFilter !== 'TODAS' && !area.toLowerCase().includes(dashAreaFilter.toLowerCase())) return false;
      return true;
    });
  }, [atelGlobalState.records, dashYearFilter, dashMonthFilter, dashSiteFilter, dashAreaFilter]);

  // Dashboard dynamic KPI calculations
  const dashboardKpi = useMemo(() => {
    const totalRecords = dashboardRecords.length;
    const accidents = dashboardRecords.filter(r => r.eventType === 'ACCIDENTE_TRABAJO');
    const incidents = dashboardRecords.filter(r => r.eventType === 'INCIDENTE_CASI_ACCIDENTE');
    const diseases = dashboardRecords.filter(r => r.eventType === 'ENFERMEDAD_LABORAL');
    const severeAndMortal = dashboardRecords.filter(r => r.severity === 'GRAVE' || r.severity === 'MORTAL');
    const totalDisabilityDays = accidents.reduce((acc, curr) => acc + (curr.daysOfDisability || 0), 0);

    const pendingInvest = dashboardRecords.filter(r => getNormalizedStatus(r.investigationStatus) === 'PENDIENTE_INVESTIGACION');
    const inProgressInvest = dashboardRecords.filter(r => getNormalizedStatus(r.investigationStatus) === 'EN_INVESTIGACION');
    const finishedInvest = dashboardRecords.filter(r =>
      ['INVESTIGACION_FINALIZADA', 'ACCIONES_PENDIENTES', 'EN_VERIFICACION_EFICACIA', 'CASO_CERRADO'].includes(getNormalizedStatus(r.investigationStatus))
    );

    const finishedOnTimeCount = finishedInvest.filter(r => r.investigation?.isWithin15CalendarDays ?? true).length;
    const onTimePercent = finishedInvest.length > 0 ? Math.round((finishedOnTimeCount / finishedInvest.length) * 100) : 100;

    // ACPM linked actions
    const atelIds = new Set(dashboardRecords.map(r => r.id));
    const linkedAcpm = acpmActions.filter(a => (a.findingId && atelIds.has(a.findingId)) || a.associatedRequirement?.includes('Res. 1401') || a.code.includes('ACPM-INV'));
    const pendingAcpm = linkedAcpm.filter(a => a.status === 'ABIERTA' || a.status === 'EN_ANALISIS' || a.status === 'EN_EJECUCION' || a.status === 'PENDIENTE_EVIDENCIA' || a.status === 'PENDIENTE_VERIFICACION');
    const overdueAcpm = pendingAcpm.filter(a => {
      if (!a.dueDate) return false;
      return new Date(a.dueDate).getTime() < new Date().getTime();
    });

    // Horas Hombre Trabajadas (HHT) for the period
    let hht = 0;
    atelGlobalState.monthlyStats.forEach(stat => {
      const statYear = stat.month.substring(0, 4);
      const statMonth = stat.month.substring(5, 7);
      if (dashYearFilter !== 'TODOS' && statYear !== dashYearFilter) return;
      if (dashMonthFilter !== 'TODOS' && statMonth !== dashMonthFilter) return;
      hht += stat.workedHoursMan || 0;
    });

    // Official formulas
    let ifResult: number | null = null;
    let isResult: number | null = null;
    let iliResult: number | null = null;
    let hasInsufficientHht = false;

    if (hht > 0) {
      ifResult = Number(((accidents.length / hht) * 240000).toFixed(2));
      isResult = Number(((totalDisabilityDays / hht) * 240000).toFixed(2));
      iliResult = Number(((ifResult * isResult) / 1000).toFixed(2));
    } else {
      hasInsufficientHht = true;
    }

    return {
      totalRecords,
      accidentsCount: accidents.length,
      accidentsList: accidents,
      incidentsCount: incidents.length,
      incidentsList: incidents,
      diseasesCount: diseases.length,
      diseasesList: diseases,
      severeAndMortalCount: severeAndMortal.length,
      severeAndMortalList: severeAndMortal,
      totalDisabilityDays,
      pendingInvestCount: pendingInvest.length,
      pendingInvestList: pendingInvest,
      inProgressInvestCount: inProgressInvest.length,
      inProgressInvestList: inProgressInvest,
      finishedInvestCount: finishedInvest.length,
      finishedInvestList: finishedInvest,
      onTimePercent,
      linkedAcpmCount: linkedAcpm.length,
      pendingAcpmCount: pendingAcpm.length,
      overdueAcpmCount: overdueAcpm.length,
      hht,
      ifResult,
      isResult,
      iliResult,
      hasInsufficientHht
    };
  }, [dashboardRecords, atelGlobalState.monthlyStats, acpmActions, dashYearFilter, dashMonthFilter]);

  // Open KPI support modal
  const handleOpenKpiSupport = (title: string, records: AtelRecord[]) => {
    setKpiModalTitle(title);
    setKpiModalRecords(records);
  };

  // Handle "Iniciar investigación"
  const handleStartInvestigation = (item: typeof allEventsForTray[0]) => {
    if (item.isAtelRecord && item.record) {
      setSelectedEventId(item.record.id);
      if (item.record.investigationStatus === 'PENDIENTE' || item.record.investigationStatus === 'PENDIENTE_INVESTIGACION') {
        updateAtelRecord(item.record.id, { investigationStatus: 'EN_INVESTIGACION' });
      }
      setActiveTab('INVESTIGATION_DOSSIER');
      showNotification(`Expediente ${item.record.code} abierto para investigación`, 'info');
    } else if (item.sourceReportId) {
      const newAtelId = promoteQrReportToAtel(item.sourceReportId, item.eventType);
      if (newAtelId) {
        setSelectedEventId(newAtelId);
        updateAtelRecord(newAtelId, { investigationStatus: 'EN_INVESTIGACION' });
        setActiveTab('INVESTIGATION_DOSSIER');
        showNotification(`Investigación iniciada formalmente con datos precargados del reporte ${item.reportNumber}`, 'success');
      }
    }
  };

  // Asignar / cambiar el trabajador accidentado desde la Bandeja de Eventos o el Expediente
  const handleQuickAssignInjuredWorker = (
    item: typeof allEventsForTray[0],
    newWorkerVal: string,
    matchedWorker?: any
  ) => {
    const cleanName = newWorkerVal.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const workerMatch =
      matchedWorker ||
      activeWorkers.find(
        w =>
          `${w.firstName} ${w.lastName}`.trim().toLowerCase() === cleanName.toLowerCase() ||
          `${w.firstName} ${w.lastName}`.trim().toLowerCase() === newWorkerVal.trim().toLowerCase()
      );

    let targetRecordId = item.isAtelRecord ? item.id : '';
    if (!item.isAtelRecord && item.sourceReportId) {
      targetRecordId = promoteQrReportToAtel(item.sourceReportId, item.eventType);
    }
    if (!targetRecordId) return;

    const nextName = workerMatch ? `${workerMatch.firstName} ${workerMatch.lastName}`.trim() : newWorkerVal;
    const nextPosition = workerMatch ? workerMatch.position : (item.position || '');
    const nextDoc = workerMatch ? workerMatch.docNumber : (item.documentNumber || '');
    const nextArea = workerMatch?.area || item.area;

    updateAtelRecord(targetRecordId, {
      workerId: workerMatch?.id || item.record?.workerId || 'worker-manual',
      workerName: nextName,
      position: nextPosition,
      documentNumber: nextDoc,
      area: nextArea
    });

    if (selectedEvent?.id === targetRecordId) {
      setTempWorkerName(nextName);
      setTempWorkerPosition(nextPosition);
      setTempWorkerDocument(nextDoc);
    }
  };

  // Determinar / cambiar el responsable de la investigación desde la Bandeja de Eventos
  const handleQuickAssignResponsible = (
    item: typeof allEventsForTray[0],
    newResponsibleVal: string
  ) => {
    let targetRecordId = item.isAtelRecord ? item.id : '';
    if (!item.isAtelRecord && item.sourceReportId) {
      targetRecordId = promoteQrReportToAtel(item.sourceReportId, item.eventType);
    }
    if (!targetRecordId) return;

    const targetRec = atelGlobalState.records.find(r => r.id === targetRecordId) || item.record;
    const currentInv = targetRec?.investigation;
    const nowIso = new Date().toISOString().substring(0, 10);

    if (currentInv) {
      updateAtelRecord(targetRecordId, {
        investigation: {
          ...currentInv,
          leadInvestigator: newResponsibleVal,
          team: {
            ...currentInv.team,
            sstLeader: {
              ...currentInv.team.sstLeader,
              name: newResponsibleVal
            }
          }
        }
      });
    } else {
      updateAtelRecord(targetRecordId, {
        investigation: {
          investigationCode: `INV-1401-2026-${item.code.slice(-3)}`,
          investigationDate: nowIso,
          startDate: nowIso,
          isWithin15CalendarDays: true,
          leadInvestigator: newResponsibleVal,
          team: {
            immediateSupervisor: {
              name: defaultSupervisor || '',
              role: 'Jefe Inmediato / Supervisor',
              documentNumber: '',
              signatureSigned: false
            },
            sstLeader: {
              name: newResponsibleVal,
              role: 'Responsable SG-SST',
              documentNumber: '',
              licenseNumber: '',
              signatureSigned: true,
              signedAt: nowIso
            },
            copasstRepresentative: {
              name: defaultCopasstRep || '',
              role: 'Representante COPASST',
              documentNumber: '',
              signatureSigned: false
            }
          },
          methodology: 'ISHIKAWA_ESPINA_PESCADO',
          chronologicalEventSequence: [],
          expandedNarrative: '',
          immediateCauses: { unsafeActs: [], unsafeConditions: [] },
          basicCauses: { personalFactors: [], jobFactors: [] },
          managementControlFailures: [],
          rootCauseSummary: '',
          conclusions: '',
          actionPlan: [],
          transmittedToArl: false,
          closureStatus: 'ABIERTA'
        }
      });
    }

    if (selectedEvent?.id === targetRecordId) {
      setTempLeadInvestigator(newResponsibleVal);
    }
  };

  // Handle "Continuar investigación" or "Consultar expediente"
  const handleOpenDossier = (recordId: string) => {
    setSelectedEventId(recordId);
    setActiveTab('INVESTIGATION_DOSSIER');
  };

  // Helper to build the AI interview session payload and sync with ATEL record
  const buildCurrentAiInterviewSession = (
    overrideEntries?: AtelInterviewEntry[],
    overrideReconstruction?: AtelInterviewReconstructionItem[],
    overrideValidated?: boolean,
    overrideCited?: string[],
    overrideValidatedBy?: string,
    overrideValidatedAt?: string
  ): AtelAiInterviewSession => {
    const entriesToUse = overrideEntries ?? interviewEntries;
    const recToUse = overrideReconstruction ?? reconstructionItems;
    const citedToUse = overrideCited ?? citedAntecedents;
    const valToUse = overrideValidated ?? isReconstructionValidated;
    const nowIso = new Date().toISOString().substring(0, 16).replace('T', ' ');
    return {
      startedAt: selectedEvent?.investigation?.aiInterviewSession?.startedAt || nowIso,
      updatedAt: nowIso,
      entries: entriesToUse,
      chronologicalReconstruction: recToUse,
      consolidatedNarrative: tempExpandedNarrative,
      citedAntecedentCodes: citedToUse,
      reconstructionValidated: valToUse,
      validatedBy: overrideValidatedBy ?? reconstructionValidatorName,
      validatedAt: overrideValidatedAt ?? reconstructionValidatedAt
    };
  };

  // Save current adaptive interview step (one-by-one)
  const handleSaveInterviewStep = (advanceNext = true) => {
    if (!selectedEvent || !activeQuestionSpec) return;
    if (!currentAnswerDraft.trim()) {
      showNotification('Escriba la respuesta o hallazgo para esta pregunta antes de guardar.', 'warning');
      return;
    }
    const nowIso = new Date().toISOString().substring(0, 16).replace('T', ' ');
    const newEntry: AtelInterviewEntry = {
      id: `ai-step-${activeQuestionSpec.dimension}`,
      dimension: activeQuestionSpec.dimension,
      dimensionLabel: activeQuestionSpec.dimensionLabel,
      question: activeQuestionSpec.question,
      adaptiveContextHint: activeQuestionSpec.adaptiveFollowUpHint,
      answer: currentAnswerDraft.trim(),
      classification: currentClassificationDraft,
      informationSource: currentSourceDraft.trim() || 'Entrevista del equipo investigador',
      validatedByInvestigator: currentValidatedDraft,
      answeredBy: tempLeadInvestigator || defaultSstLeader || 'Equipo Investigador',
      answeredAt: nowIso
    };

    const existingIdx = interviewEntries.findIndex(e => e.dimension === activeQuestionSpec.dimension);
    const nextEntries =
      existingIdx >= 0
        ? interviewEntries.map((e, i) => (i === existingIdx ? newEntry : e))
        : [...interviewEntries, newEntry];

    setInterviewEntries(nextEntries);

    const rebuilt = buildChronologicalReconstruction({
      event: selectedEvent,
      narrativeOverride: tempExpandedNarrative,
      workerNameOverride: tempWorkerName,
      workerPositionOverride: tempWorkerPosition,
      entries: nextEntries
    });
    setReconstructionItems(rebuilt.items);
    setTempExpandedNarrative(rebuilt.consolidatedNarrative);

    const nextSession = buildCurrentAiInterviewSession(nextEntries, rebuilt.items);
    const nextChronoStrings = rebuilt.items.map(
      it => `${it.timeOrPhase} [${it.classification === 'HECHO_COMPROBADO' ? 'HECHO COMPROBADO' : it.classification === 'TESTIMONIO' ? 'TESTIMONIO' : 'HIPÓTESIS'}] — ${it.description} (Fuente: ${it.informationSource})`
    );

    if (selectedEvent.investigation) {
      updateAtelRecord(selectedEvent.id, {
        investigation: {
          ...selectedEvent.investigation,
          expandedNarrative: rebuilt.consolidatedNarrative,
          chronologicalEventSequence: nextChronoStrings,
          aiInterviewSession: nextSession
        }
      });
    }

    if (advanceNext && activeInterviewStepIndex < adaptiveQuestions.length - 1) {
      const nextIdx = activeInterviewStepIndex + 1;
      setActiveInterviewStepIndex(nextIdx);
      const nextSpec = adaptiveQuestions[nextIdx];
      const existingNext = nextEntries.find(e => e.dimension === nextSpec?.dimension);
      setCurrentAnswerDraft(existingNext?.answer || '');
      setCurrentClassificationDraft(existingNext?.classification || nextSpec?.recommendedClassification || 'TESTIMONIO');
      setCurrentSourceDraft(existingNext?.informationSource || nextSpec?.recommendedSource || '');
      setCurrentValidatedDraft(existingNext?.validatedByInvestigator ?? true);
      showNotification(`Respuesta registrada (${activeQuestionSpec.stepNumber}/${adaptiveQuestions.length}). Avanzando a la siguiente pregunta.`, 'success');
    } else {
      showNotification(`Respuesta guardada en "${activeQuestionSpec.dimensionLabel}". Reconstrucción cronológica actualizada.`, 'success');
    }
  };

  // Select a specific adaptive question step
  const handleSelectInterviewStep = (idx: number) => {
    setActiveInterviewStepIndex(idx);
    const spec = adaptiveQuestions[idx];
    if (!spec) return;
    const existing = interviewEntries.find(e => e.dimension === spec.dimension);
    setCurrentAnswerDraft(existing?.answer || '');
    setCurrentClassificationDraft(existing?.classification || spec.recommendedClassification || 'TESTIMONIO');
    setCurrentSourceDraft(existing?.informationSource || spec.recommendedSource || '');
    setCurrentValidatedDraft(existing?.validatedByInvestigator ?? true);
  };

  // Cite an AGAE antecedent directly into the active question draft without inventing data
  const handleCiteAntecedentInDraft = (ant: AgaeAntecedentItem) => {
    const citationLine = `[Antecedente ${ant.moduleLabel} - ${ant.code}]: ${ant.title}. ${ant.summary}`;
    const updatedDraft = currentAnswerDraft.trim()
      ? `${currentAnswerDraft.trim()}\n${citationLine}`
      : citationLine;
    setCurrentAnswerDraft(updatedDraft);
    setCurrentClassificationDraft('HECHO_COMPROBADO');
    setCurrentSourceDraft(`${ant.moduleLabel} (${ant.code})`);
    setCurrentValidatedDraft(true);
    if (!citedAntecedents.includes(ant.id)) {
      setCitedAntecedents(prev => [...prev, ant.id]);
    }
    showNotification(`Antecedente "${ant.code}" incorporado como Hecho Comprobado con su fuente.`, 'info');
  };

  // Register a witness testimony directly from the interview assistant
  const handleAddWitnessStatement = () => {
    if (!selectedEvent) return;
    if (!newWitnessName.trim() || !newWitnessStatement.trim()) {
      showNotification('Ingrese el nombre del testigo y su relato textual.', 'warning');
      return;
    }
    const existingWitnesses = selectedEvent.investigation?.witnessStatements || [];
    const nextWitnesses: InvestigationWitnessStatement[] = [
      ...existingWitnesses,
      {
        id: `ws-${Date.now()}`,
        witnessName: newWitnessName.trim(),
        position: newWitnessPosition.trim() || 'Colaborador / Testigo Presencial',
        statement: newWitnessStatement.trim(),
        interviewDate: new Date().toISOString().substring(0, 10)
      }
    ];

    const updatedEventWithWitnesses: AtelRecord = {
      ...selectedEvent,
      investigation: selectedEvent.investigation
        ? { ...selectedEvent.investigation, witnessStatements: nextWitnesses }
        : undefined
    };

    const rebuilt = buildChronologicalReconstruction({
      event: updatedEventWithWitnesses,
      narrativeOverride: tempExpandedNarrative,
      workerNameOverride: tempWorkerName,
      workerPositionOverride: tempWorkerPosition,
      entries: interviewEntries
    });
    setReconstructionItems(rebuilt.items);
    setTempExpandedNarrative(rebuilt.consolidatedNarrative);

    const nextSession = buildCurrentAiInterviewSession(interviewEntries, rebuilt.items);
    const nextChronoStrings = rebuilt.items.map(
      it => `${it.timeOrPhase} [${it.classification === 'HECHO_COMPROBADO' ? 'HECHO COMPROBADO' : it.classification === 'TESTIMONIO' ? 'TESTIMONIO' : 'HIPÓTESIS'}] — ${it.description} (Fuente: ${it.informationSource})`
    );

    if (selectedEvent.investigation) {
      updateAtelRecord(selectedEvent.id, {
        investigation: {
          ...selectedEvent.investigation,
          witnessStatements: nextWitnesses,
          expandedNarrative: rebuilt.consolidatedNarrative,
          chronologicalEventSequence: nextChronoStrings,
          aiInterviewSession: nextSession
        }
      });
    }

    setNewWitnessName('');
    setNewWitnessPosition('');
    setNewWitnessStatement('');
    setShowAddWitnessForm(false);
    showNotification('Testimonio registrado y vinculado a la reconstrucción cronológica con su fuente.', 'success');
  };

  const handleRemoveWitnessStatement = (idxToRemove: number) => {
    if (!selectedEvent || !selectedEvent.investigation) return;
    const nextWitnesses = (selectedEvent.investigation.witnessStatements || []).filter((_, i) => i !== idxToRemove);
    const updatedEventWithWitnesses: AtelRecord = {
      ...selectedEvent,
      investigation: { ...selectedEvent.investigation, witnessStatements: nextWitnesses }
    };
    const rebuilt = buildChronologicalReconstruction({
      event: updatedEventWithWitnesses,
      narrativeOverride: tempExpandedNarrative,
      workerNameOverride: tempWorkerName,
      workerPositionOverride: tempWorkerPosition,
      entries: interviewEntries
    });
    setReconstructionItems(rebuilt.items);
    setTempExpandedNarrative(rebuilt.consolidatedNarrative);
    updateAtelRecord(selectedEvent.id, {
      investigation: {
        ...selectedEvent.investigation,
        witnessStatements: nextWitnesses,
        expandedNarrative: rebuilt.consolidatedNarrative,
        aiInterviewSession: buildCurrentAiInterviewSession(interviewEntries, rebuilt.items)
      }
    });
  };

  // Edit an item in the chronological reconstruction
  const handleUpdateReconstructionItem = (
    itemId: string,
    patch: Partial<AtelInterviewReconstructionItem>
  ) => {
    const nextItems = reconstructionItems.map(it => (it.id === itemId ? { ...it, ...patch } : it));
    setReconstructionItems(nextItems);
    if (selectedEvent?.investigation) {
      const nextChronoStrings = nextItems.map(
        it => `${it.timeOrPhase} [${it.classification === 'HECHO_COMPROBADO' ? 'HECHO COMPROBADO' : it.classification === 'TESTIMONIO' ? 'TESTIMONIO' : 'HIPÓTESIS'}] — ${it.description} (Fuente: ${it.informationSource})`
      );
      updateAtelRecord(selectedEvent.id, {
        investigation: {
          ...selectedEvent.investigation,
          chronologicalEventSequence: nextChronoStrings,
          aiInterviewSession: buildCurrentAiInterviewSession(interviewEntries, nextItems)
        }
      });
    }
  };

  // Validate chronological reconstruction and unlock Stage 2 (Ishikawa 6M & 5 Whys)
  const handleValidateReconstruction = () => {
    if (!selectedEvent) return;
    const validator =
      tempLeadInvestigator ||
      defaultSstLeader ||
      tempSupervisorName ||
      'Equipo Investigador Tripartito';
    const nowStamp = new Date().toISOString().substring(0, 16).replace('T', ' ');
    const validatedItems = reconstructionItems.map(it => ({ ...it, verified: true }));

    setReconstructionItems(validatedItems);
    setIsReconstructionValidated(true);
    setReconstructionValidatorName(validator);
    setReconstructionValidatedAt(nowStamp);

    const nextChronoStrings = validatedItems.map(
      it => `${it.timeOrPhase} [${it.classification === 'HECHO_COMPROBADO' ? 'HECHO COMPROBADO' : it.classification === 'TESTIMONIO' ? 'TESTIMONIO' : 'HIPÓTESIS'}] — ${it.description} (Fuente: ${it.informationSource})`
    );
    const nextSession = buildCurrentAiInterviewSession(
      interviewEntries,
      validatedItems,
      true,
      citedAntecedents,
      validator,
      nowStamp
    );

    if (selectedEvent.investigation) {
      updateAtelRecord(selectedEvent.id, {
        investigation: {
          ...selectedEvent.investigation,
          expandedNarrative: tempExpandedNarrative,
          chronologicalEventSequence: nextChronoStrings,
          aiInterviewSession: nextSession
        }
      });
    }

    showNotification(
      'Reconstrucción de los hechos validada por el equipo investigador. Etapa de Análisis Causal (Ishikawa 6M y 5 Porqués) habilitada.',
      'success'
    );
  };

  // Preload candidate causes derived strictly from validated facts & AGAE antecedents (for team validation)
  const handleDeriveCandidateCausesFromInterview = () => {
    if (!selectedEvent) return;
    if (!isReconstructionValidated) {
      showNotification('Primero valide la reconstrucción cronológica de los hechos para habilitar la derivación causal.', 'warning');
      return;
    }
    const derived = deriveCandidateCausesFromValidatedReconstruction({
      event: selectedEvent,
      entries: interviewEntries,
      antecedents: agaeAntecedents
    });

    const currentInv = selectedEvent.investigation;
    const mergedUnsafeActs = Array.from(
      new Set([...(currentInv?.immediateCauses?.unsafeActs || []), ...derived.unsafeActs])
    );
    const mergedUnsafeConditions = Array.from(
      new Set([...(currentInv?.immediateCauses?.unsafeConditions || []), ...derived.unsafeConditions])
    );
    const mergedPersonalFactors = Array.from(
      new Set([...(currentInv?.basicCauses?.personalFactors || []), ...derived.personalFactors])
    );
    const mergedJobFactors = Array.from(
      new Set([...(currentInv?.basicCauses?.jobFactors || []), ...derived.jobFactors])
    );

    setIshikawaState(derived.ishikawa);
    setWhysList(derived.whys);
    if (!tempRootCauseSummary.trim()) {
      setTempRootCauseSummary(derived.rootCauseSummary);
    }
    if (!tempConclusions.trim()) {
      setTempConclusions(derived.rootCauseSummary);
    }

    if (currentInv) {
      updateAtelRecord(selectedEvent.id, {
        investigation: {
          ...currentInv,
          immediateCauses: {
            unsafeActs: mergedUnsafeActs,
            unsafeConditions: mergedUnsafeConditions
          },
          basicCauses: {
            personalFactors: mergedPersonalFactors,
            jobFactors: mergedJobFactors
          },
          ishikawaAnalysis: derived.ishikawa,
          whysAnalysis: derived.whys,
          rootCauseSummary: tempRootCauseSummary.trim() || derived.rootCauseSummary,
          conclusions: tempConclusions.trim() || derived.rootCauseSummary
        }
      });
    }

    showNotification(
      'Propuesta técnica de causas inmediatas, básicas, Ishikawa (6M) y 5 Porqués cargada desde los hechos validados para revisión del equipo.',
      'success'
    );
  };

  // Save changes to dossier
  const handleSaveDossierProgress = () => {
    if (!selectedEvent) return;
    const currentInv = selectedEvent.investigation;
    const nowIso = new Date().toISOString().substring(0, 10);

    const nextChronoStrings =
      reconstructionItems.length > 0
        ? reconstructionItems.map(
            it => `${it.timeOrPhase} [${it.classification === 'HECHO_COMPROBADO' ? 'HECHO COMPROBADO' : it.classification === 'TESTIMONIO' ? 'TESTIMONIO' : 'HIPÓTESIS'}] — ${it.description} (Fuente: ${it.informationSource})`
          )
        : currentInv?.chronologicalEventSequence || [
            `${selectedEvent.eventDate} - Ocurrencia del evento en ${selectedEvent.area}.`,
            `${selectedEvent.eventDate} - Notificación inmediata al supervisor y primeros auxilios.`
          ];

    const updatedInvestigation: InvestigationRes1401Details = {
      investigationCode: currentInv?.investigationCode || `INV-1401-2026-${selectedEvent.code.slice(-3)}`,
      investigationDate: tempInterviewsDate || nowIso,
      startDate: currentInv?.startDate || nowIso,
      isWithin15CalendarDays: currentInv?.isWithin15CalendarDays ?? true,
      leadInvestigator: tempLeadInvestigator,
      team: {
        immediateSupervisor: {
          name: tempSupervisorName,
          role: 'Jefe Inmediato / Supervisor',
          documentNumber: resolveWorkerDoc(tempSupervisorName, currentInv?.team?.immediateSupervisor?.documentNumber),
          signatureSigned: currentInv?.team?.immediateSupervisor?.signatureSigned ?? true,
          signedAt: currentInv?.team?.immediateSupervisor?.signedAt || nowIso
        },
        sstLeader: {
          name: tempLeadInvestigator,
          role: 'Responsable SG-SST',
          documentNumber: resolveWorkerDoc(tempLeadInvestigator, currentInv?.team?.sstLeader?.documentNumber),
          licenseNumber: resolveLeadLicense(tempLeadLicense),
          signatureSigned: true,
          signedAt: nowIso
        },
        copasstRepresentative: {
          name: tempCopasstName,
          role: 'Representante COPASST',
          documentNumber: resolveWorkerDoc(tempCopasstName, currentInv?.team?.copasstRepresentative?.documentNumber),
          signatureSigned: currentInv?.team?.copasstRepresentative?.signatureSigned ?? true,
          signedAt: nowIso
        },
        guestSpecialist: tempSpecialistName ? {
          name: tempSpecialistName,
          role: 'Especialista / Asesor Técnico en Seguridad',
          documentNumber: resolveWorkerDoc(tempSpecialistName, currentInv?.team?.guestSpecialist?.documentNumber),
          signatureSigned: true,
          signedAt: nowIso
        } : undefined
      },
      methodology: currentInv?.methodology || 'ISHIKAWA_ESPINA_PESCADO',
      chronologicalEventSequence: nextChronoStrings,
      expandedNarrative: tempExpandedNarrative,
      aiInterviewSession: buildCurrentAiInterviewSession(),
      witnessStatements: currentInv?.witnessStatements || [],
      inspections: currentInv?.inspections || [],
      evidences: currentInv?.evidences || [],
      investigatorNotes: tempInvestigatorNotes,
      immediateCauses: currentInv?.immediateCauses || { unsafeActs: [], unsafeConditions: [] },
      basicCauses: currentInv?.basicCauses || { personalFactors: [], jobFactors: [] },
      managementControlFailures: currentInv?.managementControlFailures || [],
      ishikawaAnalysis: ishikawaState,
      whysAnalysis: whysList,
      rootCauseSummary: tempRootCauseSummary,
      conclusions: tempConclusions,
      workerLearnedLesson: {
        description: tempLearnedLessonDesc,
        workerCommitment: tempLearnedLessonCommitment,
        completionDate: tempLearnedLessonDate,
        evidenceUrl: tempLearnedLessonFileUrl || undefined,
        evidenceFileName: tempLearnedLessonFileName || undefined,
        evidenceFileSize: tempLearnedLessonFileSize || undefined
      },
      actionPlan: currentInv?.actionPlan || [],
      transmittedToArl: currentInv?.transmittedToArl || false,
      validatorName: tempValidatorName,
      validatorRole: 'Gerente Técnico / Operaciones',
      changeLog: [
        ...(currentInv?.changeLog || []),
        {
          id: `log-${Date.now()}`,
          date: new Date().toISOString().substring(0, 16).replace('T', ' '),
          user: tempLeadInvestigator || defaultSstLeader || 'Responsable SG-SST',
          action: 'EDICION_EXPEDIENTE',
          details: 'Actualización y guardado de avances del expediente de investigación.'
        }
      ],
      closureStatus: currentInv?.closureStatus || 'ABIERTA'
    };

    updateAtelRecord(selectedEvent.id, {
      workerName: tempWorkerName || selectedEvent.workerName,
      position: tempWorkerPosition || selectedEvent.position,
      documentNumber: tempWorkerDocument || selectedEvent.documentNumber,
      investigation: updatedInvestigation,
      investigationStatus: selectedEvent.investigationStatus === 'PENDIENTE_INVESTIGACION' ? 'EN_INVESTIGACION' : selectedEvent.investigationStatus
    });

    showNotification('Expediente de investigación guardado exitosamente', 'success');
  };

  // Strict validation for completing investigation
  const handleCompleteInvestigation = () => {
    if (!selectedEvent) return;
    const inv = selectedEvent.investigation;
    const errors: string[] = [];

    if (!tempWorkerName || tempWorkerName.trim().length < 3) {
      errors.push('Falta seleccionar o registrar el Trabajador Accidentado / Involucrado.');
    }
    if (!tempLeadInvestigator || tempLeadInvestigator.trim().length < 5) {
      errors.push('Falta definir el Investigador Responsable con nombre completo.');
    }
    if (!tempLeadLicense || tempLeadLicense.trim().length < 4) {
      errors.push('Falta el Número de Licencia en SST del líder investigador.');
    }
    if (!tempSupervisorName || tempSupervisorName.trim().length < 3) {
      errors.push('Falta el Jefe Inmediato / Supervisor del área en el equipo tripartito.');
    }
    if (!tempCopasstName || tempCopasstName.trim().length < 3) {
      errors.push('Falta el Representante del COPASST en el equipo tripartito.');
    }
    const hasImmediate =
      (inv?.immediateCauses?.unsafeActs && inv.immediateCauses.unsafeActs.length > 0) ||
      (inv?.immediateCauses?.unsafeConditions && inv.immediateCauses.unsafeConditions.length > 0);
    if (!hasImmediate) {
      errors.push('Debe registrar al menos una causa inmediata (acto o condición subestándar).');
    }
    const hasBasic =
      (inv?.basicCauses?.personalFactors && inv.basicCauses.personalFactors.length > 0) ||
      (inv?.basicCauses?.jobFactors && inv.basicCauses.jobFactors.length > 0);
    if (!hasBasic) {
      errors.push('Debe registrar al menos una causa básica (factor personal o factor del trabajo).');
    }
    if (!tempConclusions || tempConclusions.trim().length < 15) {
      errors.push('Las conclusiones de la investigación deben estar redactadas (mínimo 15 caracteres).');
    }
    if (!inv?.actionPlan || inv.actionPlan.length === 0) {
      errors.push('Debe definir al menos una medida de intervención en el plan de acción.');
    }

    if (errors.length > 0) {
      setValidationErrors(errors);
      setIsValidationAlertOpen(true);
      return;
    }

    // Save and finalize
    const nowIso = new Date().toISOString().substring(0, 10);
    const nextChronoStrings =
      reconstructionItems.length > 0
        ? reconstructionItems.map(
            it => `${it.timeOrPhase} [${it.classification === 'HECHO_COMPROBADO' ? 'HECHO COMPROBADO' : it.classification === 'TESTIMONIO' ? 'TESTIMONIO' : 'HIPÓTESIS'}] — ${it.description} (Fuente: ${it.informationSource})`
          )
        : selectedEvent.investigation?.chronologicalEventSequence || [];

    const updatedInv: InvestigationRes1401Details = {
      ...(selectedEvent.investigation as InvestigationRes1401Details),
      expandedNarrative: tempExpandedNarrative,
      chronologicalEventSequence: nextChronoStrings,
      aiInterviewSession: buildCurrentAiInterviewSession(),
      leadInvestigator: tempLeadInvestigator,
      rootCauseSummary: tempRootCauseSummary,
      conclusions: tempConclusions,
      workerLearnedLesson: {
        description: tempLearnedLessonDesc,
        workerCommitment: tempLearnedLessonCommitment,
        completionDate: tempLearnedLessonDate,
        evidenceUrl: tempLearnedLessonFileUrl || undefined,
        evidenceFileName: tempLearnedLessonFileName || undefined,
        evidenceFileSize: tempLearnedLessonFileSize || undefined
      },
      validatorName: tempValidatorName,
      finalizedAt: nowIso,
      closureStatus: 'EN_IMPLEMENTACION',
      changeLog: [
        ...(selectedEvent.investigation?.changeLog || []),
        {
          id: `log-${Date.now()}`,
          date: new Date().toISOString().substring(0, 16).replace('T', ' '),
          user: tempLeadInvestigator || defaultSstLeader || 'Responsable SG-SST',
          action: 'INVESTIGACION_FINALIZADA',
          details: 'Investigación oficial concluida y validada por el equipo tripartito (Res. 1401/2007).'
        }
      ]
    };

    updateAtelRecord(selectedEvent.id, {
      workerName: tempWorkerName || selectedEvent.workerName,
      position: tempWorkerPosition || selectedEvent.position,
      documentNumber: tempWorkerDocument || selectedEvent.documentNumber,
      investigation: updatedInv,
      investigationStatus: 'INVESTIGACION_FINALIZADA'
    });

    addInvestigationToAtel(selectedEvent.id, updatedInv);
    showNotification(`Investigación ${selectedEvent.code} formalmente finalizada bajo Resolución 1401`, 'success');
  };

  // Close case (only allowed if investigation finalized and ACPM actions verified)
  const handleCloseCase = () => {
    if (!selectedEvent) return;
    const norm = getNormalizedStatus(selectedEvent.investigationStatus);
    if (norm === 'PENDIENTE_INVESTIGACION' || norm === 'EN_INVESTIGACION') {
      showNotification('No se puede cerrar el caso: la investigación debe estar finalizada primero.', 'warning');
      return;
    }

    const pendingActions = (selectedEvent.investigation?.actionPlan || []).filter(a => a.status === 'PENDIENTE' || a.status === 'EN_EJECUCION');
    if (pendingActions.length > 0) {
      showNotification(`No se puede cerrar el caso: aún existen ${pendingActions.length} medidas de intervención pendientes de ejecución o verificación.`, 'warning');
      return;
    }

    updateAtelRecord(selectedEvent.id, {
      investigationStatus: 'CASO_CERRADO',
      investigation: selectedEvent.investigation ? {
        ...selectedEvent.investigation,
        closureStatus: 'CERRADA_EFECTIVA',
        changeLog: [
          ...(selectedEvent.investigation.changeLog || []),
          {
            id: `log-${Date.now()}`,
            date: new Date().toISOString().substring(0, 16).replace('T', ' '),
            user: 'Líder SST',
            action: 'CASO_CERRADO',
            details: 'Cierre total del caso tras verificación de eficacia de todas las medidas correctivas.'
          }
        ]
      } : undefined
    });
    showNotification(`Caso ${selectedEvent.code} cerrado exitosamente tras verificación de eficacia`, 'success');
  };

  // Photo upload handler
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0] || !selectedEvent) return;
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = event => {
      const dataUrl = event.target?.result as string;
      const newEvidence: InvestigationEvidenceItem = {
        id: `evi-photo-${Date.now()}`,
        name: file.name,
        type: 'FOTOGRAFIA',
        url: dataUrl,
        uploadedAt: new Date().toISOString().substring(0, 10),
        uploadedBy: 'Líder SST',
        fileSize: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
        notes: 'Registro fotográfico incorporado al expediente de investigación.'
      };

      const updatedEvidences = [...(selectedEvent.investigation?.evidences || []), newEvidence];
      const updatedInv: InvestigationRes1401Details = {
        ...(selectedEvent.investigation as InvestigationRes1401Details),
        evidences: updatedEvidences
      };
      updateAtelRecord(selectedEvent.id, { investigation: updatedInv });
      showNotification(`Fotografía ${file.name} adjuntada exitosamente al expediente`, 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Document PDF upload handler
  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0] || !selectedEvent) return;
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = event => {
      const dataUrl = event.target?.result as string;
      const newEvidence: InvestigationEvidenceItem = {
        id: `evi-doc-${Date.now()}`,
        name: file.name,
        type: 'DOCUMENTO_PDF',
        url: dataUrl,
        uploadedAt: new Date().toISOString().substring(0, 10),
        uploadedBy: 'Líder SST',
        fileSize: `${(file.size / 1024).toFixed(1)} KB`,
        notes: 'Documento o soporte técnico anexo al expediente de investigación.'
      };

      const updatedEvidences = [...(selectedEvent.investigation?.evidences || []), newEvidence];
      const updatedInv: InvestigationRes1401Details = {
        ...(selectedEvent.investigation as InvestigationRes1401Details),
        evidences: updatedEvidences
      };
      updateAtelRecord(selectedEvent.id, { investigation: updatedInv });
      showNotification(`Documento ${file.name} vinculado al expediente`, 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Remove evidence
  const handleRemoveEvidence = (evidenceId: string) => {
    if (!selectedEvent) return;
    const updatedEvidences = (selectedEvent.investigation?.evidences || []).filter(e => e.id !== evidenceId);
    const updatedInv: InvestigationRes1401Details = {
      ...(selectedEvent.investigation as InvestigationRes1401Details),
      evidences: updatedEvidences
    };
    updateAtelRecord(selectedEvent.id, { investigation: updatedInv });
    showNotification('Evidencia eliminada del expediente con trazabilidad', 'info');
  };

  // Download evidence helper
  const handleDownloadFileUrl = (url: string, fileName: string) => {
    if (!url) return;
    try {
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || 'soporte-documental';
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showNotification(`Descargando ${fileName || 'documento'}...`, 'info');
    } catch {
      window.open(url, '_blank');
    }
  };

  const handleDownloadEvidence = (evi: InvestigationEvidenceItem) => {
    handleDownloadFileUrl(evi.url, evi.name);
  };

  // Handler for uploading worker learned lesson evidence file
  const handleLearnedLessonFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = event => {
      const dataUrl = event.target?.result as string;
      const sizeStr = file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${(file.size / 1024).toFixed(1)} KB`;
      setTempLearnedLessonFileUrl(dataUrl);
      setTempLearnedLessonFileName(file.name);
      setTempLearnedLessonFileSize(sizeStr);
      showNotification(`Evidencia de lección aprendida "${file.name}" cargada`, 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveLearnedLessonFile = () => {
    setTempLearnedLessonFileUrl('');
    setTempLearnedLessonFileName('');
    setTempLearnedLessonFileSize('');
    showNotification('Evidencia de lección aprendida removida', 'info');
  };

  // Add Cause tag helper
  const handleAddCause = (type: 'UNSAFE_ACT' | 'UNSAFE_COND' | 'PERS_FACTOR' | 'JOB_FACTOR' | 'CONTROL_FAIL') => {
    if (!selectedEvent) return;
    const inv = selectedEvent.investigation;
    if (!inv) return;

    if (type === 'UNSAFE_ACT' && newUnsafeAct.trim()) {
      const acts = [...(inv.immediateCauses?.unsafeActs || []), newUnsafeAct.trim()];
      updateAtelRecord(selectedEvent.id, {
        investigation: { ...inv, immediateCauses: { ...inv.immediateCauses, unsafeActs: acts } }
      });
      setNewUnsafeAct('');
    } else if (type === 'UNSAFE_COND' && newUnsafeCondition.trim()) {
      const conds = [...(inv.immediateCauses?.unsafeConditions || []), newUnsafeCondition.trim()];
      updateAtelRecord(selectedEvent.id, {
        investigation: { ...inv, immediateCauses: { ...inv.immediateCauses, unsafeConditions: conds } }
      });
      setNewUnsafeCondition('');
    } else if (type === 'PERS_FACTOR' && newPersonalFactor.trim()) {
      const pers = [...(inv.basicCauses?.personalFactors || []), newPersonalFactor.trim()];
      updateAtelRecord(selectedEvent.id, {
        investigation: { ...inv, basicCauses: { ...inv.basicCauses, personalFactors: pers } }
      });
      setNewPersonalFactor('');
    } else if (type === 'JOB_FACTOR' && newJobFactor.trim()) {
      const jobs = [...(inv.basicCauses?.jobFactors || []), newJobFactor.trim()];
      updateAtelRecord(selectedEvent.id, {
        investigation: { ...inv, basicCauses: { ...inv.basicCauses, jobFactors: jobs } }
      });
      setNewJobFactor('');
    } else if (type === 'CONTROL_FAIL' && newControlFailure.trim()) {
      const fails = [...(inv.managementControlFailures || []), newControlFailure.trim()];
      updateAtelRecord(selectedEvent.id, {
        investigation: { ...inv, managementControlFailures: fails }
      });
      setNewControlFailure('');
    }
  };

  const handleRemoveCause = (type: string, index: number) => {
    if (!selectedEvent || !selectedEvent.investigation) return;
    const inv = selectedEvent.investigation;

    if (type === 'UNSAFE_ACT') {
      const acts = (inv.immediateCauses?.unsafeActs || []).filter((_, i) => i !== index);
      updateAtelRecord(selectedEvent.id, { investigation: { ...inv, immediateCauses: { ...inv.immediateCauses, unsafeActs: acts } } });
    } else if (type === 'UNSAFE_COND') {
      const conds = (inv.immediateCauses?.unsafeConditions || []).filter((_, i) => i !== index);
      updateAtelRecord(selectedEvent.id, { investigation: { ...inv, immediateCauses: { ...inv.immediateCauses, unsafeConditions: conds } } });
    } else if (type === 'PERS_FACTOR') {
      const pers = (inv.basicCauses?.personalFactors || []).filter((_, i) => i !== index);
      updateAtelRecord(selectedEvent.id, { investigation: { ...inv, basicCauses: { ...inv.basicCauses, personalFactors: pers } } });
    } else if (type === 'JOB_FACTOR') {
      const jobs = (inv.basicCauses?.jobFactors || []).filter((_, i) => i !== index);
      updateAtelRecord(selectedEvent.id, { investigation: { ...inv, basicCauses: { ...inv.basicCauses, jobFactors: jobs } } });
    } else if (type === 'CONTROL_FAIL') {
      const fails = (inv.managementControlFailures || []).filter((_, i) => i !== index);
      updateAtelRecord(selectedEvent.id, { investigation: { ...inv, managementControlFailures: fails } });
    }
  };

  // Add Ishikawa cause item
  const handleAddIshikawaItem = (category: string) => {
    const val = (newIshikawaInput[category] || '').trim();
    if (!val) return;
    setIshikawaState(prev => ({
      ...prev,
      [category]: [...(prev[category as keyof typeof prev] || []), val]
    }));
    setNewIshikawaInput(prev => ({ ...prev, [category]: '' }));
  };

  const handleRemoveIshikawaItem = (category: string, index: number) => {
    setIshikawaState(prev => ({
      ...prev,
      [category]: (prev[category as keyof typeof prev] || []).filter((_, i) => i !== index)
    }));
  };

  // Save ARL/EPS Filing info
  const handleOpenArlModal = (event: AtelRecord) => {
    setTargetEventForArl(event);
    setArlFormFilingNumber(event.arlFilingNumber || event.furatDetails?.filingNumber || '');
    setArlFormDate(event.arlFilingDate || new Date().toISOString().substring(0, 10));
    setArlFormSupportFileName(event.arlSupportFileName || '');
    setArlFormSupportDataUrl(event.arlSupportFileUrl || '');
    setIsArlFilingModalOpen(true);
  };

  const handleSaveArlFiling = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetEventForArl) return;
    if (!arlFormFilingNumber.trim()) {
      showNotification('Debe ingresar el número de radicado ante la ARL/EPS', 'warning');
      return;
    }

    updateAtelRecord(targetEventForArl.id, {
      reportStatus: 'RADICADO_A_TIEMPO',
      arlFilingNumber: arlFormFilingNumber.trim(),
      arlFilingDate: arlFormDate,
      arlSupportFileName: arlFormSupportFileName || undefined,
      arlSupportFileUrl: arlFormSupportDataUrl || undefined,
      furatNumber: arlFormFilingNumber.trim(),
      furatDetails: {
        ...targetEventForArl.furatDetails,
        filingNumber: arlFormFilingNumber.trim(),
        reportDateTime: `${arlFormDate} 09:00`
      }
    });

    setIsArlFilingModalOpen(false);
    showNotification(`Radicación ante ARL/EPS registrada exitosamente (Rad. ${arlFormFilingNumber})`, 'success');
  };

  // Create ACPM Action linked to investigation
  const handleCreateAcpmAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    if (!acpmActionDescription.trim()) {
      showNotification('Ingrese la descripción de la acción correctiva o preventiva', 'warning');
      return;
    }

    const newActionId = generateAcpmFromAtel(
      selectedEvent.id,
      acpmActionDescription.trim(),
      acpmResponsible,
      acpmDueDate
    );

    if (newActionId) {
      setIsAcpmModalOpen(false);
      setAcpmActionDescription('');
      showNotification('Acción ACPM generada y vinculada exitosamente con identificador compartido', 'success');
    }
  };

  // Print official report with isolated print mode so only the formal document + corporate header prints
  const handlePrintReport = () => {
    document.body.classList.add('printing-isolated-report');
    const cleanup = () => {
      document.body.classList.remove('printing-isolated-report');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 1500);
    }, 80);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Oficial del Módulo ATEL (Diseño limpio unificado con los demás estándares) */}
      <div className="glass-card p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 shadow-sm backdrop-blur-md print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="p-3 rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-900 shadow-xs shrink-0">
              <ShieldAlert className="w-7 h-7" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  Investigación de Incidentes, Accidentes y Enfermedades Laborales (ATEL)
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-800 uppercase tracking-wide">
                  Estándares 3.2.1, 3.2.2 y 3.2.3
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  Res. 1401 de 2007 • Res. 0312 de 2019
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-4xl leading-relaxed">
                Gestiona las investigaciones con equipo tripartito (15 días), análisis de causa raíz (Ishikawa 6M y 5 Porqués), lecciones aprendidas realizadas por el trabajador con su respectiva evidencia, plan de medidas ACPM y custodia a 20 años.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => {
                setActiveTab('EVENTS_TRAY');
                setInvestigationStatusFilter('PENDIENTE_INVESTIGACION');
                showNotification('Mostrando eventos pendientes de investigación en la bandeja', 'info');
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-colors"
              title="Filtrar eventos reportados sin investigación iniciada"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Reportes pendientes</span>
            </button>
            <button
              onClick={() => setIsConsultExpedientesOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 font-bold text-xs border border-slate-300 dark:border-slate-700 transition-colors"
              title="Buscar y consultar investigaciones finalizadas y custodia documental a 20 años"
            >
              <FileSearch className="w-3.5 h-3.5 text-rose-500" />
              <span>Consultar expedientes</span>
            </button>
          </div>
        </div>

        {/* Notificación ágil ARL / EPS y plazos normativos en tarjeta limpia */}
        <div className="mt-4 pt-4 border-t border-slate-200/80 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
            <BadgeAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>
              <strong>Recordatorio legal:</strong> Radica el evento ante tu ARL y EPS dentro de los <strong>2 días hábiles</strong> siguientes a la ocurrencia (Res. 156/05).
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => {
                if (selectedEvent) {
                  handleOpenArlModal(selectedEvent);
                } else {
                  setActiveTab('EVENTS_TRAY');
                  setArlStatusFilter('PENDIENTE');
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-colors shadow-xs"
            >
              Registrar Radicación ARL / EPS
            </button>
          </div>
        </div>

        {/* Resumen de plazos legales */}
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-rose-500" />
            <span>Reporte ARL/EPS: <strong>Máx. 2 días hábiles (Res. 156/05)</strong></span>
          </div>
          <div className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700 hidden sm:block" />
          <div className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-amber-500" />
            <span>Investigación: <strong>Equipo Tripartito en 15 días (Res. 1401/07)</strong></span>
          </div>
          <div className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700 hidden sm:block" />
          <div className="flex items-center gap-1.5">
            <FolderArchive className="w-3.5 h-3.5 text-indigo-500" />
            <span>Custodia SG-SST: <strong>20 años (Dec. 1072 Art. 2.2.4.6.13)</strong></span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 overflow-x-auto no-scrollbar gap-2 pb-1 print:hidden">
        {[
          { key: 'DASHBOARD', label: '1. Tablero de Estadísticas & KPIs', icon: Activity },
          { key: 'EVENTS_TRAY', label: '2. Bandeja de Eventos', icon: FileText, badge: allEventsForTray.length },
          { key: 'INVESTIGATION_DOSSIER', label: '3. Expediente de Investigación (5 Etapas)', icon: ShieldAlert },
          { key: 'PROCEDURE', label: '4. Procedimiento Oficial PR-SGSST-INV-001 (18 Sec)', icon: FileCheck2 }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as TabKey)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all ${
                isActive
                  ? 'border-rose-600 text-rose-600 dark:text-rose-400 dark:border-rose-400 font-semibold bg-rose-50/50 dark:bg-rose-950/20 rounded-t-lg'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:border-slate-300'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'}`} />
              {tab.label}
              {tab.badge !== undefined && (
                <span className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                  isActive ? 'bg-rose-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ========================================================= */}
      {/* TAB 1: DASHBOARD DE INDICADORES AUTOMÁTICOS */}
      {/* ========================================================= */}
      {activeTab === 'DASHBOARD' && (
        <div className="space-y-6">
          {/* Dashboard Filters Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
              <Filter className="w-4 h-4 text-rose-500" />
              <span>Filtros de Indicadores:</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-500">Año:</span>
                <select
                  value={dashYearFilter}
                  onChange={e => setDashYearFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none"
                >
                  <option value="2026">2026</option>
                  <option value="2025">2025</option>
                  <option value="TODOS">Todos los Años</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-500">Mes:</span>
                <select
                  value={dashMonthFilter}
                  onChange={e => setDashMonthFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none"
                >
                  <option value="TODOS">Todos los Meses</option>
                  <option value="01">Enero</option>
                  <option value="02">Febrero</option>
                  <option value="03">Marzo</option>
                  <option value="04">Abril</option>
                  <option value="05">Mayo</option>
                  <option value="06">Junio</option>
                  <option value="07">Julio</option>
                  <option value="08">Agosto</option>
                  <option value="09">Septiembre</option>
                  <option value="10">Octubre</option>
                  <option value="11">Noviembre</option>
                  <option value="12">Diciembre</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-500">Sede:</span>
                <select
                  value={dashSiteFilter}
                  onChange={e => setDashSiteFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none"
                >
                  <option value="TODAS">Todas las Sedes</option>
                  <option value="Sede Principal">Sede Principal</option>
                  <option value="Planta Norte">Planta Norte</option>
                  <option value="Centro de Distribución">Centro de Distribución</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-500">Área:</span>
                <select
                  value={dashAreaFilter}
                  onChange={e => setDashAreaFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none"
                >
                  <option value="TODAS">Todas las Áreas</option>
                  <option value="Mecanizado">Mecanizado</option>
                  <option value="Ensamble">Ensamble</option>
                  <option value="Logística">Logística / Bodega</option>
                  <option value="Mantenimiento">Mantenimiento</option>
                  <option value="Administrativa">Administrativa</option>
                </select>
              </div>
            </div>
          </div>

          {/* 10 Tarjetas Obligatorias de Indicadores Reales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* 1. Total Accidentes de Trabajo */}
            <div
              onClick={() => handleOpenKpiSupport('Accidentes de Trabajo Registrados', dashboardKpi.accidentsList)}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-rose-400 cursor-pointer transition-all hover:shadow-md group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Accidentes (AT)</span>
                <span className="p-1.5 rounded-lg bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition-colors">
                  <ShieldAlert className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
                {dashboardKpi.accidentsCount}
              </div>
              <p className="mt-1 text-[11px] text-rose-600 flex items-center gap-1">
                <Eye className="w-3 h-3" /> Clic para consultar sustento
              </p>
            </div>

            {/* 2. Total Incidentes */}
            <div
              onClick={() => handleOpenKpiSupport('Incidentes y Casi-Accidentes', dashboardKpi.incidentsList)}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-sky-400 cursor-pointer transition-all hover:shadow-md group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Incidentes</span>
                <span className="p-1.5 rounded-lg bg-sky-50 text-sky-600 group-hover:bg-sky-600 group-hover:text-white transition-colors">
                  <AlertCircle className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
                {dashboardKpi.incidentsCount}
              </div>
              <p className="mt-1 text-[11px] text-sky-600 flex items-center gap-1">
                <Eye className="w-3 h-3" /> Clic para consultar sustento
              </p>
            </div>

            {/* 3. Casos de Enfermedad Laboral */}
            <div
              onClick={() => handleOpenKpiSupport('Casos de Enfermedad Laboral Calificada', dashboardKpi.diseasesList)}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-purple-400 cursor-pointer transition-all hover:shadow-md group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Enf. Laborales</span>
                <span className="p-1.5 rounded-lg bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                  <Stethoscope className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
                {dashboardKpi.diseasesCount}
              </div>
              <p className="mt-1 text-[11px] text-purple-600 flex items-center gap-1">
                <Eye className="w-3 h-3" /> Tratamiento diferenciado
              </p>
            </div>

            {/* 4. Accidentes Graves y Mortales */}
            <div
              onClick={() => handleOpenKpiSupport('Accidentes Graves y Mortales (Res. 1401)', dashboardKpi.severeAndMortalList)}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-amber-400 cursor-pointer transition-all hover:shadow-md group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Graves / Mortales</span>
                <span className="p-1.5 rounded-lg bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                  <AlertTriangle className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-black text-amber-600">
                {dashboardKpi.severeAndMortalCount}
              </div>
              <p className="mt-1 text-[11px] text-amber-600 flex items-center gap-1">
                <Send className="w-3 h-3" /> Remisión obligatoria ARL
              </p>
            </div>

            {/* 5. Días de Incapacidad */}
            <div
              onClick={() => handleOpenKpiSupport('Accidentes con Días de Incapacidad', dashboardKpi.accidentsList)}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-indigo-400 cursor-pointer transition-all hover:shadow-md group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Días Incapacidad</span>
                <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                  <Clock className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-black text-indigo-600">
                {dashboardKpi.totalDisabilityDays}
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Días acumulados perdidos
              </p>
            </div>

            {/* 6. Investigaciones Pendientes */}
            <div
              onClick={() => handleOpenKpiSupport('Eventos con Investigación Pendiente', dashboardKpi.pendingInvestList)}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-amber-400 cursor-pointer transition-all hover:shadow-md group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Inv. Pendientes</span>
                <span className="p-1.5 rounded-lg bg-amber-50 text-amber-600">
                  <Clock className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-black text-amber-600">
                {dashboardKpi.pendingInvestCount}
              </div>
              <p className="mt-1 text-[11px] text-amber-600">Por iniciar equipo tripartito</p>
            </div>

            {/* 7. Investigaciones en Curso */}
            <div
              onClick={() => handleOpenKpiSupport('Investigaciones en Curso', dashboardKpi.inProgressInvestList)}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-sky-400 cursor-pointer transition-all hover:shadow-md group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Inv. en Curso</span>
                <span className="p-1.5 rounded-lg bg-sky-50 text-sky-600">
                  <Activity className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-black text-sky-600">
                {dashboardKpi.inProgressInvestCount}
              </div>
              <p className="mt-1 text-[11px] text-sky-600">En análisis causal / 15 días</p>
            </div>

            {/* 8. Investigaciones Finalizadas */}
            <div
              onClick={() => handleOpenKpiSupport('Investigaciones Concluidas Formalmente', dashboardKpi.finishedInvestList)}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-emerald-400 cursor-pointer transition-all hover:shadow-md group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Inv. Finalizadas</span>
                <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-black text-emerald-600">
                {dashboardKpi.finishedInvestCount}
              </div>
              <p className="mt-1 text-[11px] text-emerald-600">Con actas oficiales firmadas</p>
            </div>

            {/* 9. % Finalizadas dentro del plazo legal (15 días) */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">% en Plazo (15d)</span>
                <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                  <Award className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-black text-emerald-600">
                {dashboardKpi.onTimePercent}%
              </div>
              <p className="mt-1 text-[11px] text-slate-500">Meta legal: 100% (Res. 1401)</p>
            </div>

            {/* 10. Acciones ACPM pendientes y vencidas */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">ACPM Derivadas</span>
                <span className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
                  <CheckSquare className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900 dark:text-white">
                  {dashboardKpi.pendingAcpmCount}
                </span>
                <span className="text-xs text-slate-500">pendientes</span>
              </div>
              <p className="mt-1 text-[11px] font-semibold text-rose-600">
                {dashboardKpi.overdueAcpmCount} vencidas de {dashboardKpi.linkedAcpmCount} totales
              </p>
            </div>
          </div>

          {/* Fórmulas Oficiales: Frecuencia (IF) y Severidad (IS) con HHT */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-rose-500" />
                  Indicadores Oficiales de Frecuencia (IF), Severidad (IS) y Lesión Incapacitante (ILI)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cálculo normativo según Resolución 0312 de 2019 Artículo 30. Constante estándar K = 240.000 Horas Hombre Trabajadas.
                </p>
              </div>
              <div className="text-xs font-mono font-bold px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                HHT Período: {dashboardKpi.hht > 0 ? `${dashboardKpi.hht.toLocaleString()} HHT` : 'Sin registro HHT'}
              </div>
            </div>

            {dashboardKpi.hasInsufficientHht ? (
              <div className="p-6 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-center space-y-2">
                <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto" />
                <h4 className="text-sm font-extrabold text-amber-900 dark:text-amber-200">
                  Información insuficiente para calcular
                </h4>
                <p className="text-xs text-amber-800 dark:text-amber-300 max-w-xl mx-auto">
                  No se registran Horas Hombre Trabajadas (HHT) para el período y filtros seleccionados (Año {dashYearFilter}, Mes {dashMonthFilter}). Para dar estricto cumplimiento a la Resolución 0312 de 2019, ingrese las HHT en el módulo de Estadísticas para visualizar los índices oficiales en lugar de cifras ficticias.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                  <div className="flex justify-between items-center text-xs text-slate-500 mb-1">
                    <span>Índice de Frecuencia (IF)</span>
                    <span className="font-mono text-[10px]">(Nº AT / HHT) * 240.000</span>
                  </div>
                  <div className="text-2xl font-black text-rose-600 font-mono">
                    {dashboardKpi.ifResult?.toFixed(2)}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Representa el número de accidentes de trabajo por cada 100 trabajadores de tiempo completo al año.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                  <div className="flex justify-between items-center text-xs text-slate-500 mb-1">
                    <span>Índice de Severidad (IS)</span>
                    <span className="font-mono text-[10px]">(Días Inc. / HHT) * 240.000</span>
                  </div>
                  <div className="text-2xl font-black text-amber-600 font-mono">
                    {dashboardKpi.isResult?.toFixed(2)}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Indica los días de trabajo perdidos por incapacidad por cada 100 trabajadores.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                  <div className="flex justify-between items-center text-xs text-slate-500 mb-1">
                    <span>Índice de Lesión Incapacitante (ILI)</span>
                    <span className="font-mono text-[10px]">(IF * IS) / 1.000</span>
                  </div>
                  <div className="text-2xl font-black text-purple-600 font-mono">
                    {dashboardKpi.iliResult?.toFixed(2)}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Ponderación global entre la frecuencia de los eventos y la gravedad de las consecuencias.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: BANDEJA DE EVENTOS */}
      {/* ========================================================= */}
      {activeTab === 'EVENTS_TRAY' && (
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col lg:flex-row gap-4 justify-between items-center">
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por código, trabajador o área..."
                value={eventSearch}
                onChange={e => setEventSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
              <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <Filter className="w-3.5 h-3.5" />
                <span>Tipo:</span>
                <select
                  value={eventTypeFilter}
                  onChange={e => setEventTypeFilter(e.target.value as any)}
                  className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="TODOS">Todos los Tipos</option>
                  <option value="ACCIDENTE_TRABAJO">Accidente de Trabajo</option>
                  <option value="INCIDENTE_CASI_ACCIDENTE">Incidente / Casi-Accidente</option>
                  <option value="ENFERMEDAD_LABORAL">Enfermedad Laboral</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <span>Estado Investigación:</span>
                <select
                  value={investigationStatusFilter}
                  onChange={e => setInvestigationStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="TODOS">Todos los Estados</option>
                  <option value="PENDIENTE_INVESTIGACION">Pendiente de Investigación</option>
                  <option value="EN_INVESTIGACION">En Investigación</option>
                  <option value="INVESTIGACION_FINALIZADA">Investigación Finalizada</option>
                  <option value="ACCIONES_PENDIENTES">Acciones Pendientes</option>
                  <option value="EN_VERIFICACION_EFICACIA">En Verificación de Eficacia</option>
                  <option value="CASO_CERRADO">Caso Cerrado</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <span>Radicación ARL:</span>
                <select
                  value={arlStatusFilter}
                  onChange={e => setArlStatusFilter(e.target.value as any)}
                  className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="TODOS">Todas</option>
                  <option value="RADICADO">Radicadas</option>
                  <option value="PENDIENTE">Pendientes de Radicar</option>
                </select>
              </div>
            </div>
          </div>

          {/* Bandeja de Eventos Tabla Completa */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-semibold">
                    <th className="py-3.5 px-4">Nº Reporte / Código</th>
                    <th className="py-3.5 px-4">Fecha Evento</th>
                    <th className="py-3.5 px-4 min-w-[230px]">Trabajador Accidentado</th>
                    <th className="py-3.5 px-4">Tipo Evento</th>
                    <th className="py-3.5 px-4">Área / Sede</th>
                    <th className="py-3.5 px-4">Radicación ARL/EPS</th>
                    <th className="py-3.5 px-4">Estado Investigación</th>
                    <th className="py-3.5 px-4 min-w-[230px]">Responsable</th>
                    <th className="py-3.5 px-4">Plazo Legal (15d)</th>
                    <th className="py-3.5 px-4">Acciones</th>
                    <th className="py-3.5 px-4 text-right">Gestión Expediente</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredEventsTray.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-10 text-center text-slate-400">
                        No se encontraron eventos con los filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    filteredEventsTray.map(item => {
                      const isInvestFinished = ['INVESTIGACION_FINALIZADA', 'ACCIONES_PENDIENTES', 'EN_VERIFICACION_EFICACIA', 'CASO_CERRADO'].includes(item.investigationStatus);
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          {/* Número del reporte */}
                          <td className="py-3.5 px-4">
                            <span className="font-mono font-bold text-rose-600 block">
                              {item.code}
                            </span>
                            {item.reportNumber !== item.code && (
                              <span className="text-[10px] text-slate-400 font-mono">
                                Orig: {item.reportNumber}
                              </span>
                            )}
                          </td>

                          {/* Fecha del evento */}
                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {item.eventDate}
                          </td>

                          {/* Trabajador Accidentado (Seleccionable / Editable) */}
                          <td className="py-3.5 px-4 min-w-[230px]">
                            <MasterWorkerDropdown
                              value={item.workerName}
                              onChange={(val, matched) => handleQuickAssignInjuredWorker(item, val, matched)}
                              valueFormat="NAME_ONLY"
                              placeholder="-- Seleccionar trabajador accidentado --"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-rose-500"
                            />
                            <span className="text-[11px] text-slate-500 block mt-1 truncate">
                              {item.position || 'Seleccione trabajador accidentado'}
                            </span>
                          </td>

                          {/* Tipo de evento */}
                          <td className="py-3.5 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              item.eventType === 'ACCIDENTE_TRABAJO'
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                : item.eventType === 'ENFERMEDAD_LABORAL'
                                ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                                : 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                            }`}>
                              {item.eventType === 'ACCIDENTE_TRABAJO' ? 'Accidente' : item.eventType === 'ENFERMEDAD_LABORAL' ? 'Enf. Laboral' : 'Incidente'}
                            </span>
                          </td>

                          {/* Área o sede */}
                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                            <span className="block font-medium">{item.area}</span>
                            <span className="text-[10px] text-slate-400">{item.siteName}</span>
                          </td>

                          {/* Estado ante ARL/EPS */}
                          <td className="py-3.5 px-4">
                            {item.arlFilingStatus === 'RADICADO' ? (
                              <div className="flex flex-col items-start gap-1">
                                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-semibold font-mono" title={`Radicado: ${item.arlFilingNumber}`}>
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Radicado ({item.arlFilingNumber || 'ARL'})
                                </span>
                                {(item.record?.arlSupportFileUrl || item.record?.epsSupportFileUrl) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDownloadFileUrl(
                                        item.record?.arlSupportFileUrl || item.record?.epsSupportFileUrl || '',
                                        item.record?.arlSupportFileName || `Soporte_${item.arlFilingNumber || item.code}.pdf`
                                      )
                                    }
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 px-2 py-0.5 rounded-md border border-teal-200 transition-colors cursor-pointer"
                                    title={`Descargar ${item.record?.arlSupportFileName || 'soporte cargado'}`}
                                  >
                                    <Download className="w-3 h-3" />
                                    <span className="truncate max-w-[130px]">
                                      {item.record?.arlSupportFileName || 'Descargar soporte'}
                                    </span>
                                  </button>
                                )}
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  if (item.record) {
                                    handleOpenArlModal(item.record);
                                  } else {
                                    showNotification('Inicie la investigación primero para registrar la radicación del reporte original', 'info');
                                  }
                                }}
                                className="inline-flex items-center gap-1 text-[11px] text-amber-700 bg-amber-50 hover:bg-amber-100 px-2 py-0.5 rounded-lg border border-amber-200 transition-colors font-semibold"
                              >
                                <Clock className="w-3 h-3" /> Registrar Radicado
                              </button>
                            )}
                          </td>

                          {/* Estado de la investigación */}
                          <td className="py-3.5 px-4">
                            {getStatusBadge(item.investigationStatus)}
                          </td>

                          {/* Responsable de la investigación (Determinable / Seleccionable) */}
                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 min-w-[230px]">
                            <MasterWorkerDropdown
                              value={item.leadInvestigator}
                              onChange={val => handleQuickAssignResponsible(item, val)}
                              placeholder="-- Determinar responsable --"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-medium focus:outline-none focus:border-rose-500"
                            />
                          </td>

                          {/* Fecha límite de investigación */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {isInvestFinished ? (
                              <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" /> En Plazo
                              </span>
                            ) : item.daysRemaining >= 0 ? (
                              <span className="text-[11px] text-amber-600 font-semibold">
                                {item.daysRemaining} días restantes
                              </span>
                            ) : (
                              <span className="text-[11px] text-rose-600 font-bold">
                                Vencido ({Math.abs(item.daysRemaining)}d)
                              </span>
                            )}
                          </td>

                          {/* Acciones pendientes */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {item.pendingActionsCount > 0 ? (
                              <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold text-[10px]">
                                {item.pendingActionsCount} ACPM pendientes
                              </span>
                            ) : (
                              <span className="text-slate-400 text-[11px]">Al día</span>
                            )}
                          </td>

                          {/* Botones funcionales */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-2">
                              {!item.isAtelRecord ? (
                                <button
                                  onClick={() => handleStartInvestigation(item)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-colors shadow-xs"
                                  title="Crear investigación asociada con datos del reporte inicial"
                                >
                                  <ShieldAlert className="w-3.5 h-3.5" />
                                  Iniciar investigación
                                </button>
                              ) : item.investigationStatus === 'PENDIENTE_INVESTIGACION' || item.investigationStatus === 'EN_INVESTIGACION' ? (
                                <button
                                  onClick={() => handleStartInvestigation(item)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs transition-colors shadow-xs"
                                  title="Continuar investigación en curso"
                                >
                                  <Activity className="w-3.5 h-3.5" />
                                  Continuar investigación
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleOpenDossier(item.id)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs transition-colors"
                                  title="Consultar expediente completo"
                                >
                                  <Eye className="w-3.5 h-3.5 text-rose-500" />
                                  Consultar expediente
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
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* EXPEDIENTE UNIFICADO EN 5 ETAPAS (RES. 1401) */}
      {/* ========================================================= */}
      {(activeTab === 'INVESTIGATION_DOSSIER' || activeTab === 'ROOT_CAUSE_ANALYSIS' || activeTab === 'ACTION_PLAN_ACPM') && selectedEvent && (
        <AtelFiveStageDossier
          selectedEvent={selectedEvent}
          allEvents={allEventsForTray.map(ev => ({
            id: ev.id,
            code: ev.code,
            workerName: ev.workerName,
            eventDate: ev.eventDate
          }))}
          onSelectEventId={setSelectedEventId}
          initialStage={activeTab === 'ROOT_CAUSE_ANALYSIS' ? 3 : activeTab === 'ACTION_PLAN_ACPM' ? 4 : 1}
          organization={organization}
          activeWorkers={activeWorkers}
          defaultSstLeader={defaultSstLeader}
          defaultSupervisor={defaultSupervisor}
          defaultCopasstRep={defaultCopasstRep}
          hazards={hazardsGlobalState.hazards}
          inspections={preventionControlsGlobalState.safetyInspections}
          maintenanceOrders={preventionControlsGlobalState.maintenanceOrders}
          equipmentCards={preventionControlsGlobalState.equipmentCards}
          procedures={preventionControlsGlobalState.safeWorkProcedures}
          trainings={trainingState.planActivities}
          inductions={trainingState.inductions}
          eppDeliveries={preventionControlsGlobalState.eppDeliveries}
          acpmActions={acpmActions}
          updateAtelRecord={updateAtelRecord}
          generateAcpmFromAtel={generateAcpmFromAtel}
          showNotification={(msg, type) => showNotification(msg, type === 'error' ? 'warning' : type)}
        />
      )}

      {false && activeTab === 'INVESTIGATION_DOSSIER' && selectedEvent && selectedEvent.investigation && (
        <div className="space-y-6">
          {/* Header del Expediente Seleccionado */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <CompanyDocumentHeader
              variant="print-only"
              title="INFORME OFICIAL DE INVESTIGACIÓN DE INCIDENTES Y ACCIDENTES DE TRABAJO (RES. 1401 DE 2007)"
              code={selectedEvent.investigation?.investigationCode || selectedEvent.code || 'FOR-SGSST-INV-001'}
              version="V001"
              date={selectedEvent.investigation?.investigationDate || selectedEvent.eventDate}
              status={
                selectedEvent.investigationStatus === 'INVESTIGACION_FINALIZADA' ||
                selectedEvent.investigationStatus === 'CASO_CERRADO'
                  ? 'APROBADO'
                  : 'EN REVISIÓN'
              }
              responsible={sanitizeResponsible(
                tempLeadInvestigator || selectedEvent.investigation?.leadInvestigator || defaultSstLeader,
                'SST'
              )}
            />
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-black text-rose-600 bg-rose-50 dark:bg-rose-950 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-800">
                    Expediente: {selectedEvent.code}
                  </span>
                  {selectedEvent.qrReportCode && (
                    <span className="text-xs font-bold text-sky-700 bg-sky-50 dark:bg-sky-950/40 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800">
                      🔗 Vinculado a Reporte Inicial {selectedEvent.qrReportCode}
                    </span>
                  )}
                  {getStatusBadge(getNormalizedStatus(selectedEvent.investigationStatus))}
                  <span className="text-xs text-slate-500">
                    Ocurrencia: <strong>{selectedEvent.eventDate}</strong>
                  </span>
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white pt-1">
                  {tempWorkerName || selectedEvent.workerName || 'Trabajador accidentado por seleccionar'}{' '}
                  {(tempWorkerPosition || selectedEvent.position) ? `— ${tempWorkerPosition || selectedEvent.position}` : ''}
                </h2>
                <p className="text-xs text-slate-500">
                  Documento: C.C. {tempWorkerDocument || selectedEvent.documentNumber || 'Por registrar'} • Ubicación: {selectedEvent.furatDetails?.areaName || selectedEvent.area} • Sede: {selectedEvent.siteName || 'Sede Principal'}
                </p>
                <div className="flex items-center gap-2 pt-2">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Expediente activo:</label>
                  <select
                    value={selectedEvent.id}
                    onChange={e => setSelectedEventId(e.target.value)}
                    className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                  >
                    {atelGlobalState.records.map(r => (
                      <option key={r.id} value={r.id}>
                        {r.code} — {r.workerName || 'Por asignar trabajador'} ({r.eventType.replace(/_/g, ' ')})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Botones de acción del expediente */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleSaveDossierProgress}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Guardar Avance
                </button>
                <button
                  onClick={() => setIsReportViewerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-colors shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5 text-rose-400" /> Generar Informe Res. 1401
                </button>
                {getNormalizedStatus(selectedEvent.investigationStatus) !== 'INVESTIGACION_FINALIZADA' &&
                 getNormalizedStatus(selectedEvent.investigationStatus) !== 'CASO_CERRADO' && (
                  <button
                    onClick={handleCompleteInvestigation}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors shadow-md"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Finalizar Investigación
                  </button>
                )}
                {getNormalizedStatus(selectedEvent.investigationStatus) === 'INVESTIGACION_FINALIZADA' && (
                  <button
                    onClick={handleCloseCase}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors shadow-md"
                  >
                    <Check className="w-3.5 h-3.5" /> Cerrar Caso Formalmente
                  </button>
                )}
              </div>
            </div>

            {/* SECCIÓN A: INFORMACIÓN DE LA INVESTIGACIÓN */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <Users className="w-4 h-4 text-rose-500" />
                  A. Información General y Equipo Investigador Tripartito (Res. 1401 Art. 4)
                </h3>
                <span className="text-[11px] text-slate-500">Datos del trabajador accidentado y responsables</span>
              </div>

              {/* Bloque para seleccionar / colocar el Trabajador Accidentado */}
              <div className="p-4 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/50 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="font-bold text-rose-900 dark:text-rose-200">
                    Trabajador Accidentado / Involucrado:
                  </label>
                  <MasterWorkerDropdown
                    value={tempWorkerName}
                    valueFormat="NAME_ONLY"
                    onChange={(val, matched) => {
                      const nextName = matched ? `${matched.firstName} ${matched.lastName}`.trim() : val;
                      const nextPos = matched ? matched.position : tempWorkerPosition;
                      const nextDoc = matched ? matched.docNumber : tempWorkerDocument;
                      setTempWorkerName(nextName);
                      if (matched) {
                        setTempWorkerPosition(nextPos);
                        setTempWorkerDocument(nextDoc);
                      }
                      updateAtelRecord(selectedEvent.id, {
                        workerId: matched?.id || selectedEvent.workerId,
                        workerName: nextName,
                        position: nextPos,
                        documentNumber: nextDoc,
                        ...(matched?.area ? { area: matched.area } : {})
                      });
                    }}
                    placeholder="Seleccione el trabajador accidentado o escriba..."
                    className="w-full mt-1 p-2.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="font-bold text-rose-900 dark:text-rose-200">
                    Cargo del Trabajador Accidentado:
                  </label>
                  <input
                    type="text"
                    value={tempWorkerPosition}
                    onChange={e => {
                      setTempWorkerPosition(e.target.value);
                      updateAtelRecord(selectedEvent.id, { position: e.target.value });
                    }}
                    placeholder="Cargo u oficio del trabajador..."
                    className="w-full mt-1 p-2.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-rose-900 dark:text-rose-200">
                    Documento de Identidad (C.C.):
                  </label>
                  <input
                    type="text"
                    value={tempWorkerDocument}
                    onChange={e => {
                      setTempWorkerDocument(e.target.value);
                      updateAtelRecord(selectedEvent.id, { documentNumber: e.target.value });
                    }}
                    placeholder="Número de identificación..."
                    className="w-full mt-1 p-2.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Fecha de Inicio de Investigación:</label>
                  <input
                    type="date"
                    value={tempInterviewsDate}
                    onChange={e => setTempInterviewsDate(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Investigador Responsable (Líder SST):</label>
                  <MasterWorkerDropdown
                    value={tempLeadInvestigator}
                    onChange={val => {
                      setTempLeadInvestigator(val);
                      if (selectedEvent.investigation) {
                        updateAtelRecord(selectedEvent.id, {
                          investigation: {
                            ...selectedEvent.investigation,
                            leadInvestigator: val,
                            team: {
                              ...selectedEvent.investigation.team,
                              sstLeader: {
                                ...selectedEvent.investigation.team.sstLeader,
                                name: val
                              }
                            }
                          }
                        });
                      }
                    }}
                    placeholder="Seleccione investigador responsable de la base de trabajadores..."
                    className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Licencia en SST Vigente:</label>
                  <input
                    type="text"
                    value={tempLeadLicense}
                    onChange={e => setTempLeadLicense(e.target.value)}
                    placeholder="Ej. LIC-SST-2023-08941"
                    className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Jefe Inmediato / Supervisor del Área:</label>
                  <MasterWorkerDropdown
                    value={tempSupervisorName}
                    onChange={val => setTempSupervisorName(val)}
                    placeholder="Seleccione jefe inmediato de la base de trabajadores..."
                    className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Representante COPASST o Vigía:</label>
                  <MasterWorkerDropdown
                    value={tempCopasstName}
                    onChange={val => setTempCopasstName(val)}
                    placeholder="Seleccione representante COPASST de la base de trabajadores..."
                    className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Especialista Invitado (Opcional):</label>
                  <input
                    type="text"
                    value={tempSpecialistName}
                    onChange={e => setTempSpecialistName(e.target.value)}
                    placeholder="Ej. Asesor de ARL Positiva"
                    className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* ASISTENTE DE ENTREVISTA INTELIGENTE CON IA & RECONSTRUCCIÓN DE LOS HECHOS */}
              <div className="pt-4 mt-2 border-t border-slate-100 dark:border-slate-800 space-y-5">
                <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50 via-violet-50/70 to-rose-50/60 dark:from-indigo-950/30 dark:via-slate-900 dark:to-rose-950/20 border border-indigo-200/80 dark:border-indigo-900/50 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-xs shrink-0">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                            Entrevista Inteligente de Investigación con IA y Reconstrucción de los Hechos
                          </h4>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200">
                            Preguntas Adaptativas 1 a 1 • Sin Duplicar Datos AGAE
                          </span>
                          {isReconstructionValidated ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 border border-emerald-300">
                              <CheckCircle2 className="w-3 h-3" /> Reconstrucción Validada ({reconstructionValidatorName || 'Equipo Investigador'})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 border border-amber-300">
                              <Clock className="w-3 h-3" /> Etapa 1: Pendiente Validar Reconstrucción para Análisis Causal
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                          La IA recupera los datos del reporte inicial y cruza IPERV, inspecciones, mantenimiento, procedimientos y capacitación. Diferencia hechos comprobados, testimonios e hipótesis registrando la fuente técnica.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowAntecedentsPanel(prev => !prev)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-50 transition-colors"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Antecedentes AGAE ({agaeAntecedents.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddWitnessForm(prev => !prev)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 transition-colors"
                      >
                        <Users className="w-3.5 h-3.5 text-rose-500" />
                        <span>+ Registrar Testigo ({(selectedEvent.investigation?.witnessStatements || []).length})</span>
                      </button>
                    </div>
                  </div>

                  {/* 1. Datos recuperados automáticamente del reporte inicial (No se vuelven a preguntar) */}
                  <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 text-[11px] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider text-[10px]">
                        Datos Recuperados Automáticamente del Reporte Inicial (Excluidos de preguntas redundantes)
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        Fuente: Reporte Inicial {selectedEvent.qrReportCode || selectedEvent.code}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-slate-700 dark:text-slate-300">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Trabajador:</span>
                        <strong className="truncate block">{tempWorkerName || selectedEvent.workerName || 'Por asignar'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Cargo:</span>
                        <strong className="truncate block">{tempWorkerPosition || selectedEvent.position || 'Por definir'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Área / Sede:</span>
                        <strong className="truncate block">{selectedEvent.area} ({selectedEvent.siteName || 'Principal'})</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Fecha / Actividad:</span>
                        <strong className="truncate block">{selectedEvent.eventDate} • {selectedEvent.furatDetails?.activityBeingPerformed || 'Labor operativa'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Agente / Mecanismo:</span>
                        <strong className="truncate block">{selectedEvent.furatDetails?.accidentAgent || 'Por precisar'} / {selectedEvent.furatDetails?.accidentMechanism || 'Por precisar'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Lesión / Parte Cuerpo:</span>
                        <strong className="truncate block">{selectedEvent.furatDetails?.injuryType || selectedEvent.eventType} ({selectedEvent.furatDetails?.bodyPartAffected || 'General'})</strong>
                      </div>
                    </div>
                    <div className="pt-1 border-t border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                      <strong className="text-slate-800 dark:text-slate-200">Relato inicial reportado: </strong>
                      “{selectedEvent.furatDetails?.eventNarrative || 'Sin relato inicial detallado'}”
                    </div>
                  </div>

                  {/* 2. Panel de Antecedentes Cruzados en AGAE (IPERV, Inspecciones, Mantenimiento, Procedimientos, Capacitación) */}
                  {showAntecedentsPanel && (
                    <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900/60 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <Layers className="w-4 h-4 text-indigo-600" />
                          Consulta Automática de Antecedentes en Módulos de AGAE ({selectedEvent.area} • {tempWorkerPosition || selectedEvent.position})
                        </span>
                        <span className="text-[10px] text-slate-500">
                          Haga clic en “Citar como Hecho Comprobado” para incorporar el antecedente con su fuente en la pregunta activa
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {agaeAntecedents.map(ant => (
                          <div
                            key={ant.id}
                            className={`p-2.5 rounded-xl border text-[11px] flex flex-col justify-between gap-2 ${
                              ant.isAlertOrGap
                                ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/70'
                                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200">
                                  {ant.moduleLabel}
                                </span>
                                <span className={`text-[10px] font-bold ${ant.isAlertOrGap ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                                  {ant.statusLabel}
                                </span>
                              </div>
                              <p className="font-bold text-slate-800 dark:text-slate-100 leading-snug">
                                {ant.code} — {ant.title}
                              </p>
                              <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-[10px]">
                                {ant.summary}
                              </p>
                            </div>
                            <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                              <span className="text-[9px] font-mono text-slate-400">
                                {citedAntecedents.includes(ant.id) ? '✓ Citado en expediente' : 'Disponible'}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCiteAntecedentInDraft(ant)}
                                className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] transition-colors"
                              >
                                + Citar como Hecho Comprobado
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Formulario rápido para registrar testimonio presencial o versión de testigo */}
                  {showAddWitnessForm && (
                    <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <Users className="w-4 h-4 text-rose-600" />
                          Registrar Declaración de Testigo / Versión Presencial (Se clasifica como TESTIMONIO con fuente nominal)
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAddWitnessForm(false)}
                          className="text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Nombre del Testigo / Declarante:</label>
                          <MasterWorkerDropdown
                            value={newWitnessName}
                            onChange={val => setNewWitnessName(val)}
                            placeholder="Seleccione o escriba testigo..."
                            className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Cargo / Rol en el Evento:</label>
                          <input
                            type="text"
                            value={newWitnessPosition}
                            onChange={e => setNewWitnessPosition(e.target.value)}
                            placeholder="Ej. Compañero de línea / Testigo presencial"
                            className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                          />
                        </div>
                        <div className="flex items-end">
                          <button
                            type="button"
                            onClick={handleAddWitnessStatement}
                            className="w-full py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors"
                          >
                            Guardar Testimonio en Expediente
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Relato Textual del Testigo (Sin alteraciones):</label>
                        <textarea
                          rows={2}
                          value={newWitnessStatement}
                          onChange={e => setNewWitnessStatement(e.target.value)}
                          placeholder="Transcriba qué observó o escuchó el testigo antes, durante y después del evento..."
                          className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                        />
                      </div>
                      {(selectedEvent.investigation?.witnessStatements || []).length > 0 && (
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                          <span className="text-[10px] font-bold uppercase text-slate-500 block">Testimonios Registrados en el Expediente:</span>
                          {(selectedEvent.investigation?.witnessStatements || []).map((w, idx) => (
                            <div key={idx} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-start justify-between gap-2 text-[11px]">
                              <div>
                                <strong>{w.witnessName}</strong> ({w.position}) — <span className="font-mono text-[10px] text-slate-400">{w.interviewDate}</span>: “{w.statement}”
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveWitnessStatement(idx)}
                                className="text-slate-400 hover:text-rose-600 shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 3. Barra de Progreso de las 7 Preguntas Dinámicas (Navegación Una a Una) */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        Secuencia de Entrevista Guiada ({interviewEntries.filter(e => e.answer.trim().length > 0).length} de {adaptiveQuestions.length} dimensiones respondidas)
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Seleccione cualquier paso para editar o validar su respuesta
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                      {adaptiveQuestions.map((q, idx) => {
                        const savedEntry = interviewEntries.find(e => e.dimension === q.dimension && e.answer.trim().length > 0);
                        const isCurrent = idx === activeInterviewStepIndex;
                        return (
                          <button
                            key={q.dimension}
                            type="button"
                            onClick={() => handleSelectInterviewStep(idx)}
                            className={`p-2 rounded-xl border text-left transition-all ${
                              isCurrent
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                : savedEntry
                                ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-slate-800 dark:text-slate-200'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-indigo-300'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10px] font-bold">
                              <span>Paso {q.stepNumber}</span>
                              {savedEntry && (
                                <span className={`px-1.5 py-0.2 rounded text-[9px] ${isCurrent ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'}`}>
                                  {savedEntry.classification === 'HECHO_COMPROBADO' ? 'Hecho' : savedEntry.classification === 'TESTIMONIO' ? 'Testimonio' : 'Hipótesis'}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-bold truncate mt-0.5">{q.dimensionLabel}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4. Tarjeta Activa de Pregunta Adaptativa (Una a una) */}
                  {activeQuestionSpec && (
                    <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-indigo-500/70 dark:border-indigo-500/50 shadow-xs space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block">
                            Pregunta Adaptativa {activeQuestionSpec.stepNumber} de {adaptiveQuestions.length} • {activeQuestionSpec.dimensionLabel}
                          </span>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {activeQuestionSpec.knownDataFromAgae}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={activeInterviewStepIndex === 0}
                            onClick={() => handleSelectInterviewStep(Math.max(0, activeInterviewStepIndex - 1))}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40"
                          >
                            ← Anterior
                          </button>
                          <button
                            type="button"
                            disabled={activeInterviewStepIndex >= adaptiveQuestions.length - 1}
                            onClick={() => handleSelectInterviewStep(Math.min(adaptiveQuestions.length - 1, activeInterviewStepIndex + 1))}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40"
                          >
                            Siguiente →
                          </button>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 space-y-1">
                        <p className="text-xs font-bold text-slate-900 dark:text-white leading-relaxed">
                          {activeQuestionSpec.question}
                        </p>
                        <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                          💡 Guía técnica: {activeQuestionSpec.adaptiveFollowUpHint}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        {/* Clasificación epistemológica obligatoria */}
                        <div>
                          <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                            Clasificación de la Información:
                          </label>
                          <select
                            value={currentClassificationDraft}
                            onChange={e => setCurrentClassificationDraft(e.target.value as AtelInterviewFactClassification)}
                            className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                          >
                            <option value="HECHO_COMPROBADO">✓ HECHO COMPROBADO (Evidencia física / documental / registro)</option>
                            <option value="TESTIMONIO">🗣 TESTIMONIO (Versión del trabajador o testigo presencial)</option>
                            <option value="HIPOTESIS">? HIPÓTESIS POR VERIFICAR (Supuesto pendiente de prueba)</option>
                          </select>
                        </div>

                        {/* Fuente de la información */}
                        <div className="md:col-span-2">
                          <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                            Fuente de esta Información (Trazabilidad obligatoria):
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={currentSourceDraft}
                              onChange={e => setCurrentSourceDraft(e.target.value)}
                              placeholder="Ej. Declaración del trabajador, Inspección ocular en sitio, OT Mantenimiento..."
                              className="flex-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                            />
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {[
                              activeQuestionSpec.recommendedSource,
                              `Declaración de ${tempWorkerName || selectedEvent.workerName || 'trabajador afectado'}`,
                              'Inspección ocular del equipo investigador en sitio',
                              'Cotejo documental en módulos AGAE'
                            ].map((src: string, sIdx: number) => (
                              <button
                                key={sIdx}
                                type="button"
                                onClick={() => setCurrentSourceDraft(src)}
                                className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-indigo-100 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300 transition-colors"
                              >
                                Usar: {src}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="font-bold text-slate-700 dark:text-slate-300 text-xs block mb-1">
                          Respuesta / Hallazgo Registrado por el Equipo Investigador:
                        </label>
                        <textarea
                          rows={3}
                          value={currentAnswerDraft}
                          onChange={e => setCurrentAnswerDraft(e.target.value)}
                          placeholder={activeQuestionSpec.placeholder || 'Escriba los hechos verificados, declaraciones o hallazgos específicos para esta dimensión...'}
                          className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={currentValidatedDraft}
                              onChange={e => setCurrentValidatedDraft(e.target.checked)}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span>Respuesta validada técnicamente por el investigador</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => photoInputRef.current?.click()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-[11px] font-bold border border-rose-200"
                          >
                            <Upload className="w-3 h-3" /> Adjuntar Foto Evidencia
                          </button>
                          <button
                            type="button"
                            onClick={() => docInputRef.current?.click()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-[11px] font-bold"
                          >
                            <Paperclip className="w-3 h-3" /> Adjuntar Soportes
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveInterviewStep(false)}
                            className="px-3 py-1.5 rounded-xl border border-indigo-300 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-50 transition-colors"
                          >
                            Guardar Paso
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveInterviewStep(true)}
                            className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors shadow-xs"
                          >
                            Guardar y Siguiente Pregunta →
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 5. Panel de Alertas de Calidad: Información Faltante, Contradicciones y Pendientes de Verificar */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
                    <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/50 space-y-1.5">
                      <div className="font-bold text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>Información Faltante ({qualityReport.missingInfo.length})</span>
                      </div>
                      {qualityReport.missingInfo.length === 0 ? (
                        <p className="text-emerald-700 dark:text-emerald-400 text-[10px]">
                          ✓ Todas las dimensiones clave de la entrevista cuentan con registro.
                        </p>
                      ) : (
                        <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-400 text-[10px]">
                          {qualityReport.missingInfo.map((m, i) => (
                            <li key={i}>{m}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 space-y-1.5">
                      <div className="font-bold text-rose-800 dark:text-rose-400 flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        <span>Contradicciones / Brechas AGAE ({qualityReport.contradictions.length})</span>
                      </div>
                      {qualityReport.contradictions.length === 0 ? (
                        <p className="text-emerald-700 dark:text-emerald-400 text-[10px]">
                          ✓ Sin contradicciones detectadas entre el relato y los registros de AGAE.
                        </p>
                      ) : (
                        <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-400 text-[10px]">
                          {qualityReport.contradictions.map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900/50 space-y-1.5">
                      <div className="font-bold text-indigo-800 dark:text-indigo-400 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>Pendientes de Verificar ({qualityReport.pendingVerifications.length})</span>
                      </div>
                      {qualityReport.pendingVerifications.length === 0 ? (
                        <p className="text-emerald-700 dark:text-emerald-400 text-[10px]">
                          ✓ Sin hipótesis abiertas ni verificaciones pendientes.
                        </p>
                      ) : (
                        <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-400 text-[10px]">
                          {qualityReport.pendingVerifications.map((p, i) => (
                            <li key={i}>{p}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* 6. Reconstrucción Cronológica de los Hechos (Editable y Validable por el Investigador) */}
                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h5 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          Reconstrucción Cronológica de los Hechos (Revisión, Edición y Validación Técnica)
                        </h5>
                        <p className="text-[11px] text-slate-500">
                          Cada hito distingue si es Hecho Comprobado, Testimonio o Hipótesis y conserva su fuente documental o testimonial.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleValidateReconstruction}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors shadow-xs"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            {isReconstructionValidated
                              ? 'Actualizar Validación de Reconstrucción'
                              : 'Validar Reconstrucción y Habilitar Ishikawa 6M / 5 Porqués'}
                          </span>
                        </button>
                        {isReconstructionValidated && (
                          <button
                            type="button"
                            onClick={handleDeriveCandidateCausesFromInterview}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors shadow-xs"
                          >
                            <Sparkles className="w-4 h-4" />
                            <span>Sugerir Causas (Ishikawa 6M y 5P) desde Hechos Validados</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {reconstructionItems.length > 0 && (
                      <div className="space-y-2">
                        {reconstructionItems.map((item, idx) => (
                          <div
                            key={item.id}
                            className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 grid grid-cols-1 md:grid-cols-12 gap-2 items-center text-xs"
                          >
                            <div className="md:col-span-2 flex items-center gap-1.5">
                              <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[10px] flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <input
                                type="text"
                                value={item.timeOrPhase}
                                onChange={e => handleUpdateReconstructionItem(item.id, { timeOrPhase: e.target.value })}
                                className="w-full p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-mono"
                              />
                            </div>
                            <div className="md:col-span-5">
                              <input
                                type="text"
                                value={item.description}
                                onChange={e => handleUpdateReconstructionItem(item.id, { description: e.target.value })}
                                className="w-full p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                              />
                            </div>
                            <div className="md:col-span-2">
                              <select
                                value={item.classification}
                                onChange={e =>
                                  handleUpdateReconstructionItem(item.id, {
                                    classification: e.target.value as AtelInterviewFactClassification
                                  })
                                }
                                className={`w-full p-1.5 rounded-lg border text-[10px] font-bold ${
                                  item.classification === 'HECHO_COMPROBADO'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                    : item.classification === 'TESTIMONIO'
                                    ? 'bg-sky-50 text-sky-800 border-sky-300'
                                    : 'bg-amber-50 text-amber-800 border-amber-300'
                                }`}
                              >
                                <option value="HECHO_COMPROBADO">HECHO COMPROBADO</option>
                                <option value="TESTIMONIO">TESTIMONIO</option>
                                <option value="HIPOTESIS">HIPÓTESIS</option>
                              </select>
                            </div>
                            <div className="md:col-span-3">
                              <input
                                type="text"
                                value={item.informationSource}
                                onChange={e => handleUpdateReconstructionItem(item.id, { informationSource: e.target.value })}
                                placeholder="Fuente..."
                                className="w-full p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] text-slate-600 dark:text-slate-300"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Consolidado narrativo editable que alimenta el informe oficial */}
                    <div className="pt-2">
                      <label className="font-semibold text-slate-700 dark:text-slate-300 text-xs block mb-1">
                        Relato Consolidado de la Reconstrucción de los Hechos (Editable por el Equipo Investigador):
                      </label>
                      <textarea
                        rows={4}
                        value={tempExpandedNarrative}
                        onChange={e => setTempExpandedNarrative(e.target.value)}
                        placeholder="Detalle exactamente la secuencia cronológica de las acciones, movimientos, herramientas utilizadas y respuesta de emergencia..."
                        className="w-full p-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-rose-500 leading-relaxed"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* SECCIÓN B: RECOPILACIÓN DE EVIDENCIAS */}
            <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-rose-500" />
                  B. Recopilación de Evidencias, Fotografías y Soportes Documentales
                </h3>
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    ref={photoInputRef}
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 text-xs font-bold transition-colors border border-rose-200 dark:border-rose-800"
                  >
                    <Upload className="w-3.5 h-3.5" /> Subir Fotografía
                  </button>

                  <input
                    type="file"
                    ref={docInputRef}
                    accept=".pdf,.doc,.docx,.xls,.xlsx"
                    onChange={handleDocUpload}
                    className="hidden"
                  />
                  <button
                    onClick={() => docInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 text-xs font-bold transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" /> Adjuntar PDF / Documento
                  </button>
                </div>
              </div>

              {/* Galería de Evidencias Guardadas */}
              {(!selectedEvent.investigation?.evidences || (selectedEvent.investigation?.evidences?.length || 0) === 0) ? (
                <div className="p-8 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                  No hay evidencias fotográficas o documentales adjuntas al expediente. Haga clic en los botones superiores para cargar soportes reales.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {(selectedEvent.investigation?.evidences || []).map(evi => (
                    <div
                      key={evi.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-2 relative group"
                    >
                      {evi.type === 'FOTOGRAFIA' ? (
                        <div className="h-36 w-full rounded-lg overflow-hidden bg-slate-900 relative">
                          <img
                            src={evi.url}
                            alt={evi.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold bg-black/70 text-white">
                            Fotografía
                          </span>
                        </div>
                      ) : (
                        <div className="h-36 w-full rounded-lg bg-rose-50 dark:bg-rose-950/20 border border-rose-200/50 flex flex-col items-center justify-center p-3 text-center">
                          <FileText className="w-10 h-10 text-rose-500 mb-1" />
                          <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 line-clamp-1">
                            {evi.name}
                          </span>
                          <span className="text-[10px] text-slate-400">{evi.fileSize || 'Documento'}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-slate-500 text-[10px]">{evi.uploadedAt}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleDownloadEvidence(evi)}
                            className="p-1 text-slate-500 hover:text-sky-600 transition-colors"
                            title="Descargar archivo"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleRemoveEvidence(evi.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                            title="Eliminar evidencia"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* SECCIÓN C: ANÁLISIS DE CAUSAS (RES. 1401) */}
            <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                    <GitCommit className="w-4 h-4 text-rose-500" />
                    C. Etapa 2: Análisis de Causas Inmediatas, Básicas y Metodologías Causales (Ishikawa 6M y 5 Porqués)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    El equipo investigador conserva la responsabilidad técnica de las conclusiones. Valide primero la reconstrucción cronológica para habilitar sugerencias causales basadas en hechos comprobados.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!isReconstructionValidated ? (
                    <button
                      type="button"
                      onClick={handleValidateReconstruction}
                      className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold border border-amber-300 transition-colors"
                    >
                      Validar Reconstrucción para Habilitar Etapa Causal
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleDeriveCandidateCausesFromInterview}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Pre-cargar Causas desde Hechos Validados
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('ROOT_CAUSE_ANALYSIS')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors"
                      >
                        <GitCommit className="w-3.5 h-3.5" /> Abrir Ishikawa (6M) y 5 Porqués →
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Causas Inmediatas y Básicas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* Actos Subestándar */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800 dark:text-slate-200">Actos Subestándar (Causa Inmediata):</span>
                    <span className="text-[10px] text-rose-600 font-bold">Comportamiento</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Añadir acto inseguro..."
                      value={newUnsafeAct}
                      onChange={e => setNewUnsafeAct(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleAddCause('UNSAFE_ACT')}
                      className="flex-1 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                    <button
                      onClick={() => handleAddCause('UNSAFE_ACT')}
                      className="px-3 py-1 bg-rose-600 text-white rounded-lg font-semibold"
                    >
                      +
                    </button>
                  </div>
                  <ul className="space-y-1.5 pt-1">
                    {(selectedEvent.investigation?.immediateCauses?.unsafeActs || []).map((act, i) => (
                      <li key={i} className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        <span>{act}</span>
                        <button onClick={() => handleRemoveCause('UNSAFE_ACT', i)} className="text-slate-400 hover:text-rose-600">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Condiciones Subestándar */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800 dark:text-slate-200">Condiciones Subestándar (Causa Inmediata):</span>
                    <span className="text-[10px] text-amber-600 font-bold">Entorno / Máquina</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Añadir condición insegura..."
                      value={newUnsafeCondition}
                      onChange={e => setNewUnsafeCondition(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleAddCause('UNSAFE_COND')}
                      className="flex-1 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                    <button
                      onClick={() => handleAddCause('UNSAFE_COND')}
                      className="px-3 py-1 bg-amber-600 text-white rounded-lg font-semibold"
                    >
                      +
                    </button>
                  </div>
                  <ul className="space-y-1.5 pt-1">
                    {(selectedEvent.investigation?.immediateCauses?.unsafeConditions || []).map((cond, i) => (
                      <li key={i} className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        <span>{cond}</span>
                        <button onClick={() => handleRemoveCause('UNSAFE_COND', i)} className="text-slate-400 hover:text-rose-600">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Factores Personales */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800 dark:text-slate-200">Factores Personales (Causa Básica):</span>
                    <span className="text-[10px] text-indigo-600 font-bold">Capacidad / Habilidad</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Añadir factor personal..."
                      value={newPersonalFactor}
                      onChange={e => setNewPersonalFactor(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleAddCause('PERS_FACTOR')}
                      className="flex-1 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                    <button
                      onClick={() => handleAddCause('PERS_FACTOR')}
                      className="px-3 py-1 bg-indigo-600 text-white rounded-lg font-semibold"
                    >
                      +
                    </button>
                  </div>
                  <ul className="space-y-1.5 pt-1">
                    {(selectedEvent.investigation?.basicCauses?.personalFactors || []).map((f, i) => (
                      <li key={i} className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        <span>{f}</span>
                        <button onClick={() => handleRemoveCause('PERS_FACTOR', i)} className="text-slate-400 hover:text-rose-600">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Factores del Trabajo */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800 dark:text-slate-200">Factores del Trabajo (Causa Básica):</span>
                    <span className="text-[10px] text-purple-600 font-bold">Liderazgo / Procesos</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Añadir factor del trabajo..."
                      value={newJobFactor}
                      onChange={e => setNewJobFactor(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleAddCause('JOB_FACTOR')}
                      className="flex-1 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                    <button
                      onClick={() => handleAddCause('JOB_FACTOR')}
                      className="px-3 py-1 bg-purple-600 text-white rounded-lg font-semibold"
                    >
                      +
                    </button>
                  </div>
                  <ul className="space-y-1.5 pt-1">
                    {(selectedEvent.investigation?.basicCauses?.jobFactors || []).map((f, i) => (
                      <li key={i} className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        <span>{f}</span>
                        <button onClick={() => handleRemoveCause('JOB_FACTOR', i)} className="text-slate-400 hover:text-rose-600">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Botón directo para trabajar en Ishikawa y 5 Porqués */}
              <div className="p-4 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <div>
                  <strong className="text-rose-900 dark:text-rose-200 block font-bold">
                    Metodologías Causales Específicas: Diagrama de Ishikawa (6M) y 5 Porqués
                  </strong>
                  <span className="text-slate-600 dark:text-slate-400">
                    Interactúe con la espina de pescado y el encadenamiento causal para determinar la causa raíz del evento.
                  </span>
                </div>
                <button
                  onClick={() => setActiveTab('ROOT_CAUSE_ANALYSIS')}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shrink-0 transition-colors"
                >
                  Abrir Análisis Ishikawa & 5 Porqués &rarr;
                </button>
              </div>
            </div>

            {/* SECCIÓN D: CIERRE DE INVESTIGACIÓN Y PLAN DE ACCIÓN */}
            <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  D. Conclusiones, Medidas de Intervención y Validación Tripartita
                </h3>
                <button
                  onClick={() => setIsAcpmModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors shadow-xs"
                >
                  <PlusCircle className="w-3.5 h-3.5" /> Crear Acción ACPM Vinculada
                </button>
              </div>

              {/* Conclusiones de la Investigación */}
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 text-xs block mb-1">
                  Conclusiones de la Investigación Oficial (Resolución 1401 de 2007):
                </label>
                <textarea
                  rows={3}
                  value={tempConclusions}
                  onChange={e => setTempConclusions(e.target.value)}
                  placeholder="Sintetice los hallazgos principales, la falla en las barreras preventivas y la determinación oficial de la causa raíz..."
                  className="w-full p-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-rose-500 leading-relaxed"
                />
              </div>

              {/* Lista de Medidas de Intervención por Jerarquía de Controles */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Medidas de Intervención Propuestas (Jerarquía de Controles):
                </h4>
                {(!selectedEvent.investigation?.actionPlan || (selectedEvent.investigation?.actionPlan?.length || 0) === 0) ? (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                    No se han registrado medidas de intervención. Haga clic en "Crear Acción ACPM Vinculada" para establecer controles obligatorios.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(selectedEvent.investigation?.actionPlan || []).map(act => (
                      <div
                        key={act.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 uppercase">
                              {act.hierarchyLevel}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              act.status === 'VERIFICADO' || act.status === 'IMPLEMENTADO' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {act.status}
                            </span>
                          </div>
                          <p className="font-semibold text-slate-900 dark:text-white">{act.measureDescription}</p>
                          <p className="text-slate-500 text-[11px]">
                            Responsable: <strong>{act.responsibleName}</strong> • Compromiso: <strong>{act.targetDate}</strong>
                          </p>
                        </div>
                        <span className="text-[11px] font-mono text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800 shrink-0">
                          ACPM Sincronizada
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* SECCIÓN E: LECCIÓN APRENDIDA DEL TRABAJADOR Y EVIDENCIA */}
              <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400">
                      <BookOpen className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                        E. Lección Aprendida Realizada por el Trabajador y Evidencia
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Registro formal de aprendizaje individual, compromiso preventivo y evidencia documental firmada para el informe oficial.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="file"
                      ref={learnedLessonInputRef}
                      accept=".pdf,image/*,.doc,.docx"
                      onChange={handleLearnedLessonFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => learnedLessonInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-bold transition-colors border border-amber-200 dark:border-amber-800"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{tempLearnedLessonFileName ? 'Cambiar Evidencia' : 'Adjuntar Evidencia Firmada'}</span>
                    </button>
                  </div>
                </div>

                {/* Banner contextual del trabajador */}
                <div className="p-3.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="text-slate-700 dark:text-slate-300">
                      Trabajador: <strong className="text-slate-900 dark:text-white">{selectedEvent.workerName}</strong> • C.C. <strong>{selectedEvent.documentNumber}</strong> • Cargo: <strong>{selectedEvent.position}</strong>
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-200">
                    Participación del Trabajador (Dec. 1072 Art. 2.2.4.6.10)
                  </span>
                </div>

                {/* Formulario de Lección Aprendida y Compromiso */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2 space-y-3">
                    <div>
                      <label className="font-semibold text-slate-700 dark:text-slate-300 text-xs block mb-1">
                        Lección Aprendida declarada por el Trabajador (¿Qué lecciones extrae del evento para su labor?):
                      </label>
                      <textarea
                        rows={3}
                        value={tempLearnedLessonDesc}
                        onChange={e => setTempLearnedLessonDesc(e.target.value)}
                        placeholder="Describa el aprendizaje técnico y preventivo manifestado por el colaborador durante la investigación y socialización..."
                        className="w-full p-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-amber-500 leading-relaxed"
                      />
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 dark:text-slate-300 text-xs block mb-1">
                        Compromiso Personal y Prácticas Preventivas Adquiridas:
                      </label>
                      <textarea
                        rows={2}
                        value={tempLearnedLessonCommitment}
                        onChange={e => setTempLearnedLessonCommitment(e.target.value)}
                        placeholder="Ej. Realizar verificación preoperacional, abstenerse de anular resguardos y reportar inmediatamente cualquier fallo..."
                        className="w-full p-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-amber-500 leading-relaxed"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="font-semibold text-slate-700 dark:text-slate-300 text-xs block mb-1">
                        Fecha de Realización / Socialización:
                      </label>
                      <input
                        type="date"
                        value={tempLearnedLessonDate}
                        onChange={e => setTempLearnedLessonDate(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none"
                      />
                    </div>

                    {/* Estado de Evidencia Adjunta */}
                    <div>
                      <label className="font-semibold text-slate-700 dark:text-slate-300 text-xs block mb-1">
                        Soporte Documental Anexo:
                      </label>
                      {tempLearnedLessonFileName ? (
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 shadow-xs space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 overflow-hidden">
                              <FileCheck2 className="w-5 h-5 text-emerald-600 shrink-0" />
                              <div className="truncate">
                                <span className="block text-xs font-bold text-slate-800 dark:text-slate-100 truncate" title={tempLearnedLessonFileName}>
                                  {tempLearnedLessonFileName}
                                </span>
                                <span className="text-[10px] text-slate-500">{tempLearnedLessonFileSize || 'Soporte digital'}</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={handleRemoveLearnedLessonFile}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                              title="Eliminar soporte"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-[11px]">
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                              <CheckCircle2 className="w-3 h-3" /> Evidencia lista para informe
                            </span>
                            {tempLearnedLessonFileUrl && tempLearnedLessonFileUrl !== '#' && (
                              <a
                                href={tempLearnedLessonFileUrl}
                                download={tempLearnedLessonFileName}
                                className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium"
                              >
                                <Download className="w-3 h-3" /> Descargar
                              </a>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => learnedLessonInputRef.current?.click()}
                          className="p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                        >
                          <Upload className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                          <span className="text-xs font-medium text-slate-600 dark:text-slate-400 block">
                            Sin archivo adjunto
                          </span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            Clic para subir formato firmado (PDF / JPG / PNG)
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Historial de cambios */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                <span className="font-bold text-slate-700 dark:text-slate-300 block mb-2">Historial de Cambios y Trazabilidad del Expediente:</span>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-2">
                  {(selectedEvent.investigation?.changeLog || [
                    { id: '1', date: `${selectedEvent.eventDate} 10:00`, user: tempLeadInvestigator || defaultSstLeader || 'Responsable SG-SST', action: 'APERTURA', details: 'Expediente formalizado con equipo tripartito.' }
                  ]).map(log => (
                    <div key={log.id} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 text-[11px] flex justify-between gap-4">
                      <span><strong>{log.action}</strong>: {log.details}</span>
                      <span className="text-slate-400 font-mono shrink-0">{log.date} ({sanitizeResponsible(log.user, 'SST')})</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: ANÁLISIS DE CAUSA RAÍZ (ISHIKAWA & 5P) */}
      {/* ========================================================= */}
      {false && activeTab === 'ROOT_CAUSE_ANALYSIS' && selectedEvent && selectedEvent.investigation && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <GitCommit className="w-5 h-5 text-rose-500" />
                    Diagrama de Ishikawa (6M) y Análisis Causal: {selectedEvent.code}
                  </h2>
                  {isReconstructionValidated ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      <CheckCircle2 className="w-3 h-3" /> Etapa 2 Habilitada (Reconstrucción Validada)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                      <AlertTriangle className="w-3 h-3" /> Reconstrucción pendiente de validar en Expediente
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Agregue o modifique las causas identificadas en cada una de las 6 ramas y la cadena de los 5 porqués. El equipo investigador conserva la responsabilidad técnica de las conclusiones.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!isReconstructionValidated ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab('INVESTIGATION_DOSSIER')}
                    className="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs border border-amber-300 transition-colors"
                  >
                    ← Ir a Validar Reconstrucción de los Hechos
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleDeriveCandidateCausesFromInterview}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-colors shadow-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Sugerir / Cargar desde Hechos Validados
                  </button>
                )}
                <button
                  onClick={handleSaveDossierProgress}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors shadow-xs"
                >
                  Guardar Análisis Causal
                </button>
              </div>
            </div>

            {/* Ishikawa 6M Interactive Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { key: 'manpower', label: '1. MANO DE OBRA', desc: 'Competencias, fatiga, entrenamiento' },
                { key: 'machinery', label: '2. MAQUINARIA', desc: 'Guardas, sensores, mantenimiento' },
                { key: 'methods', label: '3. MÉTODOS', desc: 'Procedimientos, instrucciones de trabajo' },
                { key: 'materials', label: '4. MATERIALES', desc: 'Materia prima, herramientas auxiliares' },
                { key: 'environment', label: '5. MEDIO AMBIENTE', desc: 'Iluminación, ruido, orden y aseo' },
                { key: 'measurement', label: '6. MEDIDA', desc: 'Inspecciones, calibración, monitoreo' }
              ].map(branch => (
                <div
                  key={branch.key}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3"
                >
                  <div>
                    <span className="font-extrabold text-xs text-rose-600 dark:text-rose-400 block uppercase">
                      {branch.label}
                    </span>
                    <span className="text-[10px] text-slate-400">{branch.desc}</span>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Nueva causa..."
                      value={newIshikawaInput[branch.key] || ''}
                      onChange={e => setNewIshikawaInput(prev => ({ ...prev, [branch.key]: e.target.value }))}
                      onKeyDown={e => e.key === 'Enter' && handleAddIshikawaItem(branch.key)}
                      className="flex-1 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                    <button
                      onClick={() => handleAddIshikawaItem(branch.key)}
                      className="px-2.5 py-1 bg-rose-600 text-white rounded-lg font-bold text-xs"
                    >
                      +
                    </button>
                  </div>

                  <ul className="space-y-1.5 pt-1">
                    {(ishikawaState[branch.key as keyof typeof ishikawaState] || []).map((cause, cIdx) => (
                      <li
                        key={cIdx}
                        className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                      >
                        <span className="pr-2">&rarr; {cause}</span>
                        <button
                          onClick={() => handleRemoveIshikawaItem(branch.key, cIdx)}
                          className="text-slate-400 hover:text-rose-600 shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* 5 Porqués */}
            <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-rose-500" />
                Cadena Causal de los 5 Porqués (5-Why Analysis)
              </h3>
              <div className="space-y-3">
                {whysList.map((why, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2 md:w-1/3">
                      <span className="w-6 h-6 rounded-full bg-rose-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        value={why.question}
                        onChange={e => {
                          const updated = [...whysList];
                          updated[idx].question = e.target.value;
                          setWhysList(updated);
                        }}
                        className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                      />
                    </div>
                    <div className="flex-1">
                      <input
                        type="text"
                        placeholder="Respuesta causal..."
                        value={why.answer}
                        onChange={e => {
                          const updated = [...whysList];
                          updated[idx].answer = e.target.value;
                          setWhysList(updated);
                        }}
                        className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 5: PLAN DE MEDIDAS & ACPM VINCULADAS */}
      {/* ========================================================= */}
      {false && activeTab === 'ACTION_PLAN_ACPM' && selectedEvent && selectedEvent.investigation && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  Plan de Medidas de Intervención & Integración ACPM ({selectedEvent.code})
                </h2>
                <p className="text-xs text-slate-500">
                  Las acciones registradas aquí comparten el mismo registro e identificador con el módulo central de Acciones Correctivas (Dec. 1072 Art. 2.2.4.6.33).
                </p>
              </div>
              <button
                onClick={() => setIsAcpmModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors shadow-xs flex items-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" /> Generar Acción ACPM Oficial
              </button>
            </div>

            {/* List of actions */}
            <div className="space-y-3">
              {(!selectedEvent.investigation?.actionPlan || (selectedEvent.investigation?.actionPlan?.length || 0) === 0) ? (
                <div className="p-8 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                  No se registran medidas aún. Genere una acción para vincular controles de ingeniería o administrativos al caso.
                </div>
              ) : (
                (selectedEvent.investigation?.actionPlan || []).map(act => (
                  <div
                    key={act.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                          {act.hierarchyLevel}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          act.status === 'VERIFICADO' || act.status === 'IMPLEMENTADO' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {act.status}
                        </span>
                        <span className="font-mono text-slate-400 text-[10px]">ID: {act.id}</span>
                      </div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">{act.measureDescription}</h4>
                      <p className="text-slate-500">
                        Responsable: <strong>{act.responsibleName}</strong> • Fecha Compromiso: <strong>{act.targetDate}</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                        <Check className="w-4 h-4" /> Medida en Seguimiento ACPM
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 6: PROCEDIMIENTO OFICIAL PR-SGSST-INV-001 (18 SECCIONES) */}
      {/* ========================================================= */}
      {activeTab === 'PROCEDURE' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
            <CompanyDocumentHeader
              variant="print-only"
              title={atelGlobalState.procedure.title}
              code={atelGlobalState.procedure.code}
              version={atelGlobalState.procedure.version}
              date={atelGlobalState.procedure.effectiveDate}
              status="VIGENTE"
              responsible={sanitizeResponsible(atelGlobalState.procedure.approvals.sstLeader.name, 'SST')}
            />
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-rose-600 bg-rose-50 dark:bg-rose-950 px-2.5 py-0.5 rounded-lg border border-rose-200 dark:border-rose-800">
                    {atelGlobalState.procedure.code}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    Versión {atelGlobalState.procedure.version} • {atelGlobalState.procedure.effectiveDate}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                  {atelGlobalState.procedure.title}
                </h2>
                <p className="text-xs text-slate-500">
                  Procedimiento normativo de 18 secciones conforme a Resolución 1401 de 2007, Resolución 156 de 2005 y Decreto 1072/15 Art. 2.2.4.6.32.
                </p>
              </div>

              <button
                onClick={() => registerAtelInRepository()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
              >
                <FolderArchive className="w-4 h-4 text-rose-500" />
                Archivar Procedimiento a 20 Años
              </button>
            </div>

            {/* Tripartite Approvals */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                Firmas y Aprobaciones Tripartitas Oficiales del Procedimiento
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-slate-700 dark:text-slate-300">Gerencia General</span>
                    {atelGlobalState.procedure.approvals.manager.signed ? (
                      <span className="text-emerald-600 font-bold flex items-center gap-0.5">
                        <Check className="w-3.5 h-3.5" /> Aprobado
                      </span>
                    ) : (
                      <button
                        onClick={() => approveAtelProcedure('MANAGER')}
                        className="px-2 py-0.5 bg-rose-600 text-white rounded font-semibold text-[10px]"
                      >
                        Firmar
                      </button>
                    )}
                  </div>
                  <p className="text-slate-500 text-[11px]">{sanitizeResponsible(atelGlobalState.procedure.approvals.manager.name, 'LEGAL')}</p>
                </div>

                <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-slate-700 dark:text-slate-300">Líder de SG-SST</span>
                    {atelGlobalState.procedure.approvals.sstLeader.signed ? (
                      <span className="text-emerald-600 font-bold flex items-center gap-0.5">
                        <Check className="w-3.5 h-3.5" /> Aprobado
                      </span>
                    ) : (
                      <button
                        onClick={() => approveAtelProcedure('SST_LEADER')}
                        className="px-2 py-0.5 bg-rose-600 text-white rounded font-semibold text-[10px]"
                      >
                        Firmar
                      </button>
                    )}
                  </div>
                  <p className="text-slate-500 text-[11px]">{sanitizeResponsible(atelGlobalState.procedure.approvals.sstLeader.name, 'SST')}</p>
                </div>

                <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-slate-700 dark:text-slate-300">Presidente COPASST</span>
                    {atelGlobalState.procedure.approvals.copasst.signed ? (
                      <span className="text-emerald-600 font-bold flex items-center gap-0.5">
                        <Check className="w-3.5 h-3.5" /> Aprobado
                      </span>
                    ) : (
                      <button
                        onClick={() => approveAtelProcedure('COPASST')}
                        className="px-2 py-0.5 bg-rose-600 text-white rounded font-semibold text-[10px]"
                      >
                        Firmar
                      </button>
                    )}
                  </div>
                  <p className="text-slate-500 text-[11px]">{sanitizeResponsible(atelGlobalState.procedure.approvals.copasst.presidentName, 'COPASST')}</p>
                </div>
              </div>
            </div>

            {/* 18 Secciones */}
            <div className="space-y-4">
              {atelGlobalState.procedure.sections.map(section => (
                <div
                  key={section.number}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 font-bold flex items-center justify-center text-xs">
                        {section.number}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {section.title}
                      </h3>
                    </div>

                    <button
                      onClick={() => resetAtelProcedureSectionToDefault(section.number)}
                      className="text-[11px] text-slate-400 hover:text-rose-600 flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" /> Restablecer
                    </button>
                  </div>

                  <textarea
                    rows={4}
                    value={section.content}
                    onChange={e => updateAtelProcedureSection(section.number, e.target.value)}
                    className="w-full p-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-rose-500 font-sans leading-relaxed"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: RADICAR ANTE ARL / EPS */}
      {/* ========================================================= */}
      {isArlFilingModalOpen && targetEventForArl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-lg w-full shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Send className="w-5 h-5 text-rose-500" />
                Registrar Radicación ante ARL y EPS
              </h3>
              <button onClick={() => setIsArlFilingModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveArlFiling} className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-1">
                <span className="font-bold text-slate-800 dark:text-slate-200 block">Evento: {targetEventForArl.code}</span>
                <p className="text-slate-500">{targetEventForArl.workerName} ({targetEventForArl.position})</p>
                <p className="text-slate-500">Fecha del evento: {targetEventForArl.eventDate}</p>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Número de Radicado Oficial ARL / EPS:</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. FURAT-POS-2026-99382"
                  value={arlFormFilingNumber}
                  onChange={e => setArlFormFilingNumber(e.target.value)}
                  className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Fecha de Radicación Efectiva:</label>
                <input
                  type="date"
                  required
                  value={arlFormDate}
                  onChange={e => setArlFormDate(e.target.value)}
                  className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Soporte Documental o Comprobante (PDF / Imagen):</label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="file"
                    ref={arlSupportInputRef}
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={e => {
                      if (!e.target.files || !e.target.files[0]) return;
                      const file = e.target.files[0];
                      setArlFormSupportFileName(file.name);
                      const reader = new FileReader();
                      reader.onload = ev => {
                        setArlFormSupportDataUrl(ev.target?.result as string);
                      };
                      reader.readAsDataURL(file);
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => arlSupportInputRef.current?.click()}
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold"
                  >
                    Seleccionar Archivo
                  </button>
                  <span className="text-slate-500 font-mono text-[11px] truncate flex-1">
                    {arlFormSupportFileName || 'Ningún archivo seleccionado'}
                  </span>
                  {arlFormSupportDataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        handleDownloadFileUrl(
                          arlFormSupportDataUrl,
                          arlFormSupportFileName || `Soporte_${arlFormFilingNumber || 'ARL'}.pdf`
                        )
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer"
                      title="Descargar documento cargado"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Descargar</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsArlFilingModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold"
                >
                  Guardar Radicación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: CONSULTAR EXPEDIENTES (REPOSITORIO 20 AÑOS) */}
      {/* ========================================================= */}
      {isConsultExpedientesOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-4xl w-full shadow-2xl space-y-4 my-8 max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FolderArchive className="w-5 h-5 text-rose-500" />
                  Archivo y Custodia de Expedientes ATEL (Retención Obligatoria 20 Años)
                </h3>
                <p className="text-xs text-slate-500">
                  Decreto 1072 de 2015 Artículo 2.2.4.6.13 y Resolución 1401 de 2007.
                </p>
              </div>
              <button onClick={() => setIsConsultExpedientesOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 space-y-3 pr-1 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {atelGlobalState.records.map(r => (
                  <div
                    key={r.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-rose-600">{r.code}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                        Custodia 20 Años
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 dark:text-white">{r.workerName}</h4>
                    <p className="text-slate-500">{r.position} • {r.area}</p>
                    <p className="text-slate-500">Fecha del evento: {r.eventDate}</p>
                    <p className="text-slate-500 font-mono">Radicado ARL: {r.arlFilingNumber || r.furatNumber}</p>
                    <div className="pt-2 flex justify-between items-center border-t border-slate-200 dark:border-slate-700">
                      <span className="text-[11px] text-slate-400">
                        {r.investigation?.evidences?.length || 0} evidencias adjuntas
                      </span>
                      <button
                        onClick={() => {
                          setSelectedEventId(r.id);
                          setIsConsultExpedientesOpen(false);
                          setActiveTab('INVESTIGATION_DOSSIER');
                        }}
                        className="text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1"
                      >
                        Abrir Expediente &rarr;
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800 shrink-0">
              <button
                onClick={() => setIsConsultExpedientesOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs"
              >
                Cerrar Consulta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: SUSTENTO DE INDICADOR KPI */}
      {/* ========================================================= */}
      {kpiModalTitle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-3xl w-full shadow-2xl space-y-4 my-8 max-h-[85vh] flex flex-col">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Activity className="w-5 h-5 text-rose-500" />
                  Sustento de Indicador: {kpiModalTitle}
                </h3>
                <p className="text-xs text-slate-500">
                  Total de registros que sustentan esta cifra: {kpiModalRecords.length}
                </p>
              </div>
              <button onClick={() => setKpiModalTitle(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 space-y-2 pr-1 text-xs">
              {kpiModalRecords.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  No hay registros asociados a este indicador para los filtros actuales.
                </div>
              ) : (
                kpiModalRecords.map(r => (
                  <div
                    key={r.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-4"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-rose-600">{r.code}</span>
                        <span className="font-semibold text-slate-900 dark:text-white">{r.workerName}</span>
                        <span className="text-[10px] text-slate-400">({r.position})</span>
                      </div>
                      <p className="text-slate-500">
                        {r.eventDate} • {r.area} • Días Incapacidad: {r.daysOfDisability} • Estado: {r.investigationStatus}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedEventId(r.id);
                        setKpiModalTitle(null);
                        setActiveTab('INVESTIGATION_DOSSIER');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs shrink-0"
                    >
                      Ver Caso
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800 shrink-0">
              <button
                onClick={() => setKpiModalTitle(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: ALERTA DE VALIDACIÓN AL FINALIZAR INVESTIGACIÓN */}
      {/* ========================================================= */}
      {isValidationAlertOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-300 dark:border-rose-900 p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2 rounded-full bg-rose-100 dark:bg-rose-950">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Campos Obligatorios Pendientes
                </h3>
                <p className="text-xs text-rose-600 font-medium">
                  Resolución 1401 de 2007
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300">
              No es posible marcar la investigación como finalizada porque aún no se han completado los siguientes requisitos obligatorios:
            </p>

            <ul className="space-y-1.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200">
              {validationErrors.map((err, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="font-bold">•</span>
                  <span>{err}</span>
                </li>
              ))}
            </ul>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsValidationAlertOpen(false)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs"
              >
                Entendido, Continuar Diligenciando
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: VINCULAR ACCIÓN CORRECTIVA ACPM */}
      {/* ========================================================= */}
      {isAcpmModalOpen && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                Vincular Acción ACPM a la Investigación ({selectedEvent.code})
              </h3>
              <button onClick={() => setIsAcpmModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAcpmAction} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Descripción de la Acción de Intervención:</label>
                <textarea
                  required
                  rows={3}
                  value={acpmActionDescription}
                  onChange={e => setAcpmActionDescription(e.target.value)}
                  placeholder="Detalle el control preventivo, de ingeniería o administrativo para evitar la repetición..."
                  className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Jerarquía de Controles:</label>
                  <select
                    value={acpmHierarchy}
                    onChange={e => setAcpmHierarchy(e.target.value as any)}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="ELIMINACION">1. Eliminación</option>
                    <option value="SUSTITUCION">2. Sustitución</option>
                    <option value="INGENIERIA">3. Control de Ingeniería</option>
                    <option value="ADMINISTRATIVO">4. Control Administrativo</option>
                    <option value="EPP">5. Equipos de Protección (EPP)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Fecha de Compromiso:</label>
                  <input
                    type="date"
                    required
                    value={acpmDueDate}
                    onChange={e => setAcpmDueDate(e.target.value)}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Responsable de Ejecución:</label>
                <MasterWorkerDropdown
                  value={acpmResponsible}
                  onChange={val => setAcpmResponsible(val)}
                  required
                  placeholder="Seleccione responsable de la base de trabajadores..."
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Recursos Requeridos:</label>
                <input
                  type="text"
                  value={acpmResources}
                  onChange={e => setAcpmResources(e.target.value)}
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
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                >
                  Vincular y Guardar en ACPM
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: INFORME OFICIAL DESCARGABLE RES. 1401 DE 2007 */}
      {/* ========================================================= */}
      {isReportViewerOpen && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto print:static print:bg-transparent print:p-0">
          <div
            id="printable-isolated-document"
            className="bg-white text-slate-900 rounded-2xl p-6 md:p-8 max-w-4xl w-full shadow-2xl space-y-6 my-8 max-h-[92vh] flex flex-col print:max-h-none print:my-0 print:p-0 print:shadow-none print:rounded-none"
          >
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 shrink-0 print:hidden">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-rose-600 text-white font-black text-sm">
                  AGAE
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Informe Oficial de Investigación de Accidente / Incidente
                  </h3>
                  <p className="text-xs text-slate-500">
                    Resolución 1401 de 2007 — Ministerio de la Protección Social de Colombia
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrintReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" /> Imprimir / PDF
                </button>
                <button onClick={() => setIsReportViewerOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Body for print & review */}
            <div className="overflow-y-auto flex-1 space-y-5 text-xs text-slate-800 pr-2 print:overflow-visible print:pr-0">
              {/* Encabezado Corporativo Unificado (Idéntico en todos los documentos de la plataforma) */}
              <CompanyDocumentHeader
                variant="both"
                title="INFORME OFICIAL DE INVESTIGACIÓN DE INCIDENTES Y ACCIDENTES DE TRABAJO (RES. 1401 DE 2007)"
                code={selectedEvent.investigation?.investigationCode || selectedEvent.code || 'FOR-SGSST-INV-001'}
                version="V001"
                date={selectedEvent.investigation?.investigationDate || selectedEvent.eventDate}
                status={
                  selectedEvent.investigationStatus === 'INVESTIGACION_FINALIZADA' ||
                  selectedEvent.investigationStatus === 'CASO_CERRADO'
                    ? 'APROBADO'
                    : 'EN REVISIÓN'
                }
                responsible={sanitizeResponsible(
                  tempLeadInvestigator ||
                    selectedEvent.investigation?.leadInvestigator ||
                    selectedEvent.investigation?.team?.sstLeader?.name ||
                    defaultSstLeader,
                  'SST'
                )}
              />

              {/* Encabezado y Datos del Caso */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Código Investigación</span>
                  <strong className="font-mono text-rose-700">{selectedEvent.investigation?.investigationCode || selectedEvent.code}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Fecha del Evento</span>
                  <strong>{selectedEvent.eventDate}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Radicado ARL/FURAT</span>
                  <strong className="font-mono text-slate-700">{selectedEvent.arlFilingNumber || selectedEvent.furatNumber || 'Por radicar'}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Severidad Legal</span>
                  <strong className="text-rose-700">{selectedEvent.severity}</strong>
                </div>
              </div>

              {/* Datos del Trabajador */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <h4 className="font-bold text-slate-900 border-b pb-1 text-xs uppercase tracking-wider">
                  1. Identificación del Trabajador Afectado
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div>
                    <span className="text-slate-500 block">Nombre:</span>
                    <strong>
                      {tempWorkerName ||
                        (!isLegacyDemoWorkerName(selectedEvent.workerName) ? selectedEvent.workerName : '') ||
                        'Por asignar'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Identificación:</span>
                    <strong>
                      C.C.{' '}
                      {resolveWorkerDoc(
                        tempWorkerName || selectedEvent.workerName,
                        tempWorkerDocument || selectedEvent.documentNumber
                      ) || 'Por registrar'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Cargo:</span>
                    <strong>{tempWorkerPosition || selectedEvent.position || 'Por registrar'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Área / Proceso:</span>
                    <strong>{selectedEvent.area}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Sede:</span>
                    <strong>{selectedEvent.siteName || 'Sede Principal'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Días de Incapacidad:</span>
                    <strong>{selectedEvent.daysOfDisability} días</strong>
                  </div>
                </div>
              </div>

              {/* Relato de los Hechos y Reconstrucción Cronológica */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between border-b pb-1">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                    2. Relato de los Hechos, Reconstrucción Cronológica y Descripción de la Lesión
                  </h4>
                  {isReconstructionValidated && (
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                      Reconstrucción Validada ({reconstructionValidatorName || 'Equipo Investigador'})
                    </span>
                  )}
                </div>
                <p className="leading-relaxed whitespace-pre-line">
                  {tempExpandedNarrative || selectedEvent.investigation?.expandedNarrative || selectedEvent.furatDetails?.eventNarrative}
                </p>

                {reconstructionItems.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 space-y-1.5">
                    <span className="font-bold text-slate-800 text-[11px] block">
                      Secuencia Cronológica Verificada (Diferenciación de Hechos, Testimonios e Hipótesis):
                    </span>
                    <div className="space-y-1 text-[11px]">
                      {reconstructionItems.map((it, idx) => (
                        <div key={it.id} className="p-1.5 rounded bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <strong className="font-mono text-slate-700">{idx + 1}. {it.timeOrPhase}: </strong>
                            <span>{it.description}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 text-[10px]">
                            <span
                              className={`px-1.5 py-0.5 rounded font-bold ${
                                it.classification === 'HECHO_COMPROBADO'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : it.classification === 'TESTIMONIO'
                                  ? 'bg-sky-100 text-sky-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {it.classification === 'HECHO_COMPROBADO'
                                ? 'HECHO COMPROBADO'
                                : it.classification === 'TESTIMONIO'
                                ? 'TESTIMONIO'
                                : 'HIPÓTESIS'}
                            </span>
                            <span className="text-slate-500 font-mono">Fuente: {it.informationSource}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(selectedEvent.investigation?.witnessStatements || []).length > 0 && (
                  <div className="pt-2 border-t border-slate-200 space-y-1">
                    <span className="font-bold text-slate-800 text-[11px] block">Testimonios Registrados:</span>
                    {(selectedEvent.investigation?.witnessStatements || []).map((w, i) => (
                      <div key={i} className="text-[11px] text-slate-700">
                        • <strong>{w.witnessName}</strong> ({w.position} — {w.interviewDate}): “{w.statement}”
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 pt-2 text-[11px] text-slate-600">
                  <div>
                    <span className="font-semibold text-slate-700">Parte del cuerpo afectada: </span>
                    {selectedEvent.furatDetails?.bodyPartAffected}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">Mecanismo del accidente: </span>
                    {selectedEvent.furatDetails?.accidentMechanism}
                  </div>
                </div>
              </div>

              {/* Análisis de Causas */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <h4 className="font-bold text-slate-900 border-b pb-1 text-xs uppercase tracking-wider">
                  3. Análisis Causal Oficial (Resolución 1401 de 2007)
                </h4>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <strong className="text-rose-700 block mb-1">Causas Inmediatas:</strong>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {(selectedEvent.investigation?.immediateCauses?.unsafeActs || []).map((a, i) => (
                        <li key={i}>Acto: {a}</li>
                      ))}
                      {(selectedEvent.investigation?.immediateCauses?.unsafeConditions || []).map((c, i) => (
                        <li key={i}>Condición: {c}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <strong className="text-indigo-700 block mb-1">Causas Básicas:</strong>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {(selectedEvent.investigation?.basicCauses?.personalFactors || []).map((p, i) => (
                        <li key={i}>Factor Personal: {p}</li>
                      ))}
                      {(selectedEvent.investigation?.basicCauses?.jobFactors || []).map((j, i) => (
                        <li key={i}>Factor del Trabajo: {j}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-2 border-t text-xs">
                  <span className="font-bold text-slate-800 block">Conclusiones de Causa Raíz:</span>
                  <p className="mt-0.5 text-slate-700">
                    {tempConclusions || selectedEvent.investigation?.conclusions || tempRootCauseSummary || selectedEvent.investigation?.rootCauseSummary || 'Causas derivadas de controles de ingeniería y procedimiento operativo estandarizado.'}
                  </p>
                </div>
              </div>

              {/* Medidas de Intervención */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <h4 className="font-bold text-slate-900 border-b pb-1 text-xs uppercase tracking-wider">
                  4. Medidas de Intervención Adoptadas (ACPM)
                </h4>
                <table className="w-full text-left text-[11px] border-collapse">
                  <thead>
                    <tr className="border-b font-semibold text-slate-700">
                      <th className="py-1">Nivel Jerarquía</th>
                      <th className="py-1">Medida Correctiva</th>
                      <th className="py-1">Responsable</th>
                      <th className="py-1">Fecha Compromiso</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(selectedEvent.investigation?.actionPlan || []).map(act => (
                      <tr key={act.id}>
                        <td className="py-1 font-bold text-indigo-700">{act.hierarchyLevel}</td>
                        <td className="py-1">{act.measureDescription}</td>
                        <td className="py-1">{sanitizeResponsible(act.responsibleName, 'SST')}</td>
                        <td className="py-1 font-mono">{act.targetDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* 5. Lección Aprendida del Trabajador y Evidencia de Socialización */}
              <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-200 space-y-3">
                <div className="flex items-center justify-between border-b border-amber-200 pb-1.5">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
                    <BookOpen className="w-3.5 h-3.5 text-amber-700" />
                    5. Lección Aprendida Realizada por el Trabajador y Evidencia
                  </h4>
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                    Aceptación & Socialización
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="font-bold text-slate-800 text-[11px] block">
                      Lección aprendida declarada por el trabajador ({tempWorkerName || (!isLegacyDemoWorkerName(selectedEvent.workerName) ? selectedEvent.workerName : '') || 'Trabajador'}):
                    </span>
                    <p className="text-slate-700 leading-relaxed bg-white p-2.5 rounded-lg border border-amber-100 text-xs">
                      {tempLearnedLessonDesc || selectedEvent.investigation?.workerLearnedLesson?.description || 'El colaborador participó en la investigación, reconoció las causas inmediatas y los factores que originaron el evento, asimilando las medidas preventivas para su labor diaria.'}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="font-bold text-slate-800 text-[11px] block">
                      Compromiso individual y prácticas seguras adquiridas:
                    </span>
                    <p className="text-slate-700 leading-relaxed bg-white p-2.5 rounded-lg border border-amber-100 text-xs">
                      {tempLearnedLessonCommitment || selectedEvent.investigation?.workerLearnedLesson?.workerCommitment || 'Cumplir rigurosamente las normas de seguridad, uso de EPP certificados, verificación preoperacional y suspender la tarea si las condiciones no son seguras.'}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-amber-200/80 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-700">
                  <div>
                    <span className="text-slate-500">Fecha de realización / socialización: </span>
                    <strong className="font-mono">
                      {tempLearnedLessonDate || selectedEvent.investigation?.workerLearnedLesson?.completionDate || selectedEvent.eventDate.substring(0, 10)}
                    </strong>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">Soporte documental anexo: </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-amber-300 font-mono text-[11px] text-amber-900 font-bold">
                      <Paperclip className="w-3 h-3 text-amber-700" />
                      {tempLearnedLessonFileName || selectedEvent.investigation?.workerLearnedLesson?.evidenceFileName || 'Formato_Leccion_Aprendida_Firmado.pdf'}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      Evidencia Vinculada
                    </span>
                  </div>
                </div>
              </div>

              {/* 6. Firmas y Validaciones del Equipo Investigador Tripartito y Trabajador */}
              <div data-print-footer="true" className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
                <h4 className="font-bold text-slate-900 border-b pb-1 text-xs uppercase tracking-wider">
                  6. Firmas y Validaciones del Equipo Investigador Tripartito y Trabajador (Res. 1401 Art. 4)
                </h4>
                {(() => {
                  const leaderFull = sanitizeResponsible(
                    tempLeadInvestigator ||
                      selectedEvent.investigation?.team?.sstLeader?.name ||
                      selectedEvent.investigation?.leadInvestigator,
                    'SST'
                  ) || defaultSstLeader || 'Por asignar';
                  const leaderCleanName = leaderFull.split('(')[0].split('—')[0].trim();
                  const leaderDoc = resolveWorkerDoc(leaderFull, selectedEvent.investigation?.team?.sstLeader?.documentNumber);
                  const leaderLic = resolveLeadLicense(tempLeadLicense || selectedEvent.investigation?.team?.sstLeader?.licenseNumber);

                  const supFull = sanitizeResponsible(
                    tempSupervisorName || selectedEvent.investigation?.team?.immediateSupervisor?.name,
                    defaultSupervisor || 'EMPTY'
                  ) || defaultSupervisor || 'Por asignar';
                  const supCleanName = supFull.split('(')[0].split('—')[0].trim();
                  const supDoc = resolveWorkerDoc(supFull, selectedEvent.investigation?.team?.immediateSupervisor?.documentNumber);

                  const copFull = sanitizeResponsible(
                    tempCopasstName || selectedEvent.investigation?.team?.copasstRepresentative?.name,
                    'COPASST'
                  ) || defaultCopasstRep || 'Por asignar';
                  const copCleanName = copFull.split('(')[0].split('—')[0].trim();
                  const copDoc = resolveWorkerDoc(copFull, selectedEvent.investigation?.team?.copasstRepresentative?.documentNumber);

                  const workerFull =
                    tempWorkerName ||
                    (!isLegacyDemoWorkerName(selectedEvent.workerName) ? selectedEvent.workerName : '') ||
                    'Por asignar';
                  const workerCleanName = workerFull.split('(')[0].split('—')[0].trim();
                  const workerDoc = resolveWorkerDoc(workerFull, tempWorkerDocument || selectedEvent.documentNumber);

                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-6">
                      <div className="text-center space-y-1">
                        <div className="border-t border-slate-400 pt-2">
                          <strong className="block text-xs">{leaderCleanName || 'Por asignar'}</strong>
                          <span className="text-[10px] text-slate-500 block">Responsable SG-SST</span>
                          <span className="text-[9px] font-mono text-slate-500 block">
                            {leaderDoc ? `C.C. ${leaderDoc}` : ''}
                            {leaderDoc && leaderLic ? ' • ' : ''}
                            {leaderLic ? `Lic. ${leaderLic}` : !leaderDoc ? 'Por registrar' : ''}
                          </span>
                        </div>
                      </div>

                      <div className="text-center space-y-1">
                        <div className="border-t border-slate-400 pt-2">
                          <strong className="block text-xs">{supCleanName || 'Por asignar'}</strong>
                          <span className="text-[10px] text-slate-500 block">Jefe Inmediato / Supervisor</span>
                          <span className="text-[9px] font-mono text-slate-500 block">
                            {supDoc ? `C.C. ${supDoc}` : 'Por registrar'}
                          </span>
                        </div>
                      </div>

                      <div className="text-center space-y-1">
                        <div className="border-t border-slate-400 pt-2">
                          <strong className="block text-xs">{copCleanName || 'Por asignar'}</strong>
                          <span className="text-[10px] text-slate-500 block">Representante COPASST / Vigía</span>
                          <span className="text-[9px] font-mono text-slate-500 block">
                            {copDoc ? `C.C. ${copDoc}` : 'Por registrar'}
                          </span>
                        </div>
                      </div>

                      <div className="text-center space-y-1">
                        <div className="border-t border-slate-400 pt-2">
                          <strong className="block text-xs">{workerCleanName || 'Por asignar'}</strong>
                          <span className="text-[10px] text-slate-500 block">Trabajador (Aceptación Lección)</span>
                          <span className="text-[9px] font-mono text-slate-500 block">
                            {workerDoc ? `C.C. ${workerDoc}` : 'Por registrar'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 shrink-0 print:hidden">
              <button
                onClick={() => setIsReportViewerOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs"
              >
                Cerrar Visor
              </button>
              <button
                onClick={handlePrintReport}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs"
              >
                Imprimir Documento
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
