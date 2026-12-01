// src/components/sst/hazards/HazardsIdentificationModule.tsx
'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useApp, mapQrReportToUnsafeCondition } from '@/lib/store';
import { DocumentEndSignatures } from '@/components/common/DocumentEndSignatures';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import { getPublicQrReports } from '@/lib/qr-reports-storage';
import { uploadEvidenceToServerIfAvailable } from '@/lib/cloud-tenant-sync';
import {
  Gtc45HazardItem,
  HazardClassificationType,
  DeficiencyLevelValue,
  ExposureLevelValue,
  ConsequenceLevelValue,
  UnsafeConditionReport,
  UnsafeReportType,
  UnsafeReportSeverity,
  MatrixRevisionLog,
  MatrixRevisionTriggerType,
  ChemicalSgaProduct,
  SgaHazardPictogram,
  IndustrialHygieneMeasurement,
  HygieneAgentType,
  HygieneRiskLevel,
  ControlImplementationStatus,
  InterventionExecutionStatus,
  ControlEffectivenessEvaluation,
  ExistingControlItemDetail,
  HierarchyInterventionDetail,
  Gtc45ResidualEvaluation
} from '@/types/hazards-identification';
import { AcpmAction } from '@/types';
import {
  calculateGtc45Risk,
  GTC45_DEFICIENCY_TABLE,
  GTC45_EXPOSURE_TABLE,
  GTC45_CONSEQUENCE_TABLE,
  buildAreaSpecificHazardSeed,
  validateIpevrConfigurationReadiness
} from '@/lib/hazards-identification-mock';
import {
  AlertTriangle,
  Shield,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Activity,
  Flame,
  Search,
  Filter,
  Plus,
  Trash2,
  Edit,
  Download,
  Printer,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Users,
  Award,
  Layers,
  BookOpen,
  Calendar,
  Clock,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  Eye,
  Check,
  RotateCcw,
  Building,
  Beaker,
  Volume2,
  Sun,
  Wind,
  Gauge,
  FolderArchive,
  Lock,
  X,
  FileSpreadsheet,
  Upload,
  Camera,
  FileCheck,
  HelpCircle,
  Scale,
  History,
  CheckCircle,
  Sprout,
  MoreVertical,
  ExternalLink,
  Settings
} from 'lucide-react';
import { exportIpevrExcel } from '@/lib/export-ipevr-excel';
import { exportChemicalsExcel } from '@/lib/export-chemicals-excel';
import { SgaPictogramCard, SgaPictogramSelector } from './SgaPictograms';
import { getHazardAiRecommendations } from '@/lib/hazard-ai-rules';
import { askGeminiSst } from '@/lib/gemini-client';

export const HazardsIdentificationModule: React.FC = () => {
  const {
    organization,
    hazardsGlobalState,
    acpmActions,
    createManualAcpm,
    addGtc45Hazard,
    updateGtc45Hazard,
    deleteGtc45Hazard,
    syncSuggestedHazardsWithOrganizationAreas,
    addHazardResidualEvaluation,
    addUnsafeConditionReport,
    updateUnsafeConditionStatus,
    linkUnsafeReportToHazard,
    requestNewHazardFromUnsafeReport,
    recordMatrixUpdateTrigger,
    addChemicalProduct,
    updateChemicalProduct,
    addHygieneMeasurement,
    updateHygieneMeasurement,
    updateHazardsProcedureSection,
    resetHazardsProcedureSectionToDefault,
    approveHazardsProcedure,
    registerHazardsInRepository,
    showNotification,
    communicationState,
    isCleanClientEnvironment,
    characterization,
    sstResponsible,
    setActiveTab: setGlobalActiveTab
  } = useApp();
  const { defaultSstLeader, defaultCopasstRep, defaultSupervisor } = useMasterWorkerDefaults();

  const {
    hazards,
    unsafeReports,
    revisionLogs,
    chemicals,
    hygieneMeasurements,
    procedure
  } = hazardsGlobalState;

  // Reconciliación en tiempo real de reportes QR vinculados a IPEVR (Estándar 4.1.2)
  const [qrReportsTick, setQrReportsTick] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleQrSync = () => {
      setQrReportsTick(t => t + 1);
    };
    window.addEventListener('agae-qr-reports-synced', handleQrSync);
    window.addEventListener('agae-qr-report-submitted', handleQrSync);
    window.addEventListener('agae-qr-report-updated', handleQrSync);
    window.addEventListener('agae-core-state-updated', handleQrSync);
    return () => {
      window.removeEventListener('agae-qr-reports-synced', handleQrSync);
      window.removeEventListener('agae-qr-report-submitted', handleQrSync);
      window.removeEventListener('agae-qr-report-updated', handleQrSync);
      window.removeEventListener('agae-core-state-updated', handleQrSync);
    };
  }, []);

  const allUnsafeReports = useMemo(() => {
    const baseReports = unsafeReports || [];
    const publicReports = getPublicQrReports();
    const commReports = communicationState?.reports || [];
    const allQrCandidates = [...commReports, ...publicReports];

    const seen = new Set<string>();
    const merged: UnsafeConditionReport[] = [];

    // 1. Agregar reportes existentes en hazardsGlobalState
    baseReports.forEach(r => {
      const key = r.consecutive || r.id;
      seen.add(key);
      if (r.id) seen.add(r.id);
      if (r.consecutive) seen.add(r.consecutive);
      if (r.qrReportId) seen.add(r.qrReportId);
      merged.push(r);
    });

    // 2. Buscar cualquier reporte QR que esté marcado como vinculado a IPEVR
    allQrCandidates.forEach(qr => {
      const isIpevrLinked = !!qr.linkedIpevr || !!qr.requiresHazardMatrixReview || !!qr.linkedHazardId || !!qr.linkedHazardCode;
      if (!isIpevrLinked) return;

      const isAlreadyPresent = (qr.id && seen.has(qr.id)) || (qr.consecutive && seen.has(qr.consecutive));
      if (isAlreadyPresent) {
        // Enriquecer datos si faltaba foto o enlace
        const idx = merged.findIndex(m => m.id === qr.id || m.consecutive === qr.consecutive || m.qrReportId === qr.id);
        if (idx >= 0) {
          merged[idx] = {
            ...merged[idx],
            photoUrl: merged[idx].photoUrl || qr.evidencePhotoUrl,
            linkedHazardId: merged[idx].linkedHazardId || qr.linkedHazardId,
            linkedHazardCode: merged[idx].linkedHazardCode || qr.linkedHazardCode,
            linkedHazardDescription: merged[idx].linkedHazardDescription || qr.linkedHazardDescription,
            ipevrActionType: merged[idx].ipevrActionType || (qr.linkedIpevrStatus === 'NUEVO_PELIGRO_SOLICITADO' ? 'NUEVO_PELIGRO_SOLICITADO' : qr.linkedHazardId ? 'VINCULADO_EXISTENTE' : undefined)
          };
        }
        return;
      }

      seen.add(qr.id);
      if (qr.consecutive) seen.add(qr.consecutive);
      merged.push(mapQrReportToUnsafeCondition(qr));
    });

    if (isCleanClientEnvironment) {
      return merged.filter(
        r =>
          r &&
          !['rep-001', 'rep-002', 'rep-003', 'rep-004', 'rep-005'].includes(r.id) &&
          !['REP-2026-001', 'REP-2026-002', 'REP-2026-02-28', 'REP-2026-003', 'REP-2026-004', 'REP-2026-005'].includes(r.consecutive)
      );
    }
    return merged;
  }, [unsafeReports, communicationState?.reports, qrReportsTick]);

  // Active Tab: 1: Matriz GTC 45, 2: Reportes Trabajadores, 3: Actualizaciones, 4: Riesgo Químico SGA, 5: Higiene Ocupacional, 6: Medidas de Prevención y Control (4.2.1/4.2.2), 7: Procedimiento 18 Sec
  const [activeTab, setActiveTab] = useState<'MATRIX' | 'UNSAFE_REPORTS' | 'REVISIONS' | 'CHEMICALS_SGA' | 'HYGIENE' | 'PREVENTION_CONTROLS' | 'PROCEDURE'>('MATRIX');

  const configValidation = useMemo(
    () => validateIpevrConfigurationReadiness(organization, characterization),
    [organization, characterization]
  );

  useEffect(() => {
    const applySubTab = (tabName?: string | null) => {
      const validTabs = ['MATRIX', 'UNSAFE_REPORTS', 'REVISIONS', 'CHEMICALS_SGA', 'HYGIENE', 'PREVENTION_CONTROLS', 'PROCEDURE'];
      if (tabName && validTabs.includes(tabName)) {
        setActiveTab(tabName as any);
      }
    };

    try {
      const savedTab = sessionStorage.getItem('agae_ipevr_subtab');
      if (savedTab) {
        applySubTab(savedTab);
        sessionStorage.removeItem('agae_ipevr_subtab');
      }
    } catch {
      // ignore
    }

    const handleIpevrSubTab = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (typeof detail === 'string') {
        applySubTab(detail);
      } else {
        try {
          const savedTab = sessionStorage.getItem('agae_ipevr_subtab');
          if (savedTab) {
            applySubTab(savedTab);
            sessionStorage.removeItem('agae_ipevr_subtab');
          }
        } catch {
          // ignore
        }
      }
    };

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
        if (data.code === 'PR-SGSST-PEL-008' || (data.targetTab === 'riesgos' && data.subView === 'PROCEDURE')) {
          setActiveTab('PROCEDURE');
        } else if (data.code === 'MT-SGSST-PEL-002' || (data.targetTab === 'riesgos' && data.subView === 'MATRIX')) {
          setActiveTab('MATRIX');
        }
      } catch {
        // ignore
      }
    };
    applyDeepLink();
    const handleDocDeepLink = (e: Event) => applyDeepLink((e as CustomEvent).detail);
    window.addEventListener('agae-doc-deeplink', handleDocDeepLink);
    window.addEventListener('agae-ipevr-subtab', handleIpevrSubTab);
    return () => {
      window.removeEventListener('agae-doc-deeplink', handleDocDeepLink);
      window.removeEventListener('agae-ipevr-subtab', handleIpevrSubTab);
    };
  }, []);

  // Matrix Filter state
  const [selectedProcess, setSelectedProcess] = useState<string>('ALL');
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [selectedRiskLevel, setSelectedRiskLevel] = useState<string>('ALL');
  const [selectedControlStatus, setSelectedControlStatus] = useState<string>('ALL');
  const [matrixSearch, setMatrixSearch] = useState<string>('');

  // Quick View Modal & Dropdown state
  const [viewingHazard, setViewingHazard] = useState<Gtc45HazardItem | null>(null);
  const [openMenuHazardId, setOpenMenuHazardId] = useState<string | null>(null);

  // Hazard Modal (Create / Edit)
  const [isHazardModalOpen, setIsHazardModalOpen] = useState(false);
  const [editingHazardId, setEditingHazardId] = useState<string | null>(null);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  // Modal para vincular reporte de trabajador a peligro existente GTC 45
  const [linkingUnsafeReport, setLinkingUnsafeReport] = useState<UnsafeConditionReport | null>(null);
  const [selectedHazardIdToLink, setSelectedHazardIdToLink] = useState<string>('');
  const [linkingNotes, setLinkingNotes] = useState<string>('');

  // Modal de Cierre Formal con Análisis y Evidencias
  const [closingReport, setClosingReport] = useState<UnsafeConditionReport | null>(null);
  const [closureAnalysis, setClosureAnalysis] = useState<string>('');
  const [closureVerifiedBy, setClosureVerifiedBy] = useState<string>('');
  const [closureActaNumber, setClosureActaNumber] = useState<string>('');
  const [closureDate, setClosureDate] = useState<string>('');
  const [closureEvidenceUrl, setClosureEvidenceUrl] = useState<string>('');
  const [closureEvidenceName, setClosureEvidenceName] = useState<string>('');
  const [previewEvidenceModal, setPreviewEvidenceModal] = useState<{ url: string; title: string } | null>(null);

  // Estados para secciones plegables de reportes de trabajadores
  const [reportExpandedSections, setReportExpandedSections] = useState<Record<string, {
    hazard?: boolean;
    copasst?: boolean;
    closure?: boolean;
  }>>({});

  const toggleReportSection = (reportId: string, section: 'hazard' | 'copasst' | 'closure') => {
    setReportExpandedSections(prev => {
      const current = prev[reportId] || {};
      return {
        ...prev,
        [reportId]: {
          ...current,
          [section]: !current[section]
        }
      };
    });
  };

  const toggleAllReportSections = (reportId: string) => {
    setReportExpandedSections(prev => {
      const current = prev[reportId] || {};
      const allOpen = !!(current.hazard && current.copasst && current.closure);
      return {
        ...prev,
        [reportId]: {
          hazard: !allOpen,
          copasst: !allOpen,
          closure: !allOpen
        }
      };
    });
  };

  // Estados para Modal de Gestión de Acciones y Controles del Peligro
  const [selectedHazardForActions, setSelectedHazardForActions] = useState<Gtc45HazardItem | null>(null);
  const [isActionsModalOpen, setIsActionsModalOpen] = useState(false);
  const [actionsActiveSubTab, setActionsActiveSubTab] = useState<'ACPMS' | 'MEASURES' | 'RESIDUAL'>('ACPMS');

  // Formulario para crear ACPM vinculada
  const [isCreatingAcpm, setIsCreatingAcpm] = useState(false);
  const [newAcpmTitle, setNewAcpmTitle] = useState('');
  const [newAcpmType, setNewAcpmType] = useState<'CORRECTIVA' | 'PREVENTIVA' | 'MEJORA'>('CORRECTIVA');
  const [newAcpmImmediate, setNewAcpmImmediate] = useState('');
  const [newAcpmCorrective, setNewAcpmCorrective] = useState('');
  const [newAcpmResponsible, setNewAcpmResponsible] = useState('Coordinador SG-SST');
  const [newAcpmDueDate, setNewAcpmDueDate] = useState('');
  const [newAcpmPriority, setNewAcpmPriority] = useState<'ALTA' | 'MEDIA' | 'BAJA'>('ALTA');

  // Estados locales editables para las medidas de intervención
  const [editableMeasures, setEditableMeasures] = useState<HierarchyInterventionDetail[]>([]);

  // Helper para calcular dinámicamente el estado de controles de un peligro
  const getHazardControlStatus = (h: Gtc45HazardItem): 'VERIFICADA' | 'IMPLEMENTADA' | 'EN_EJECUCION' => {
    // 1. Si cuenta con revaloración residual GTC 45 formal y evaluada -> VERIFICADA
    if (h.residualEvaluation && (h.residualEvaluation.isEvaluated || (h.residualEvaluation.riskLevel && h.residualEvaluation.riskLevel > 0))) {
      return 'VERIFICADA';
    }
    // 2. Si el controlStatus explícito está marcado como VERIFICADA
    if (h.controlStatus === 'VERIFICADA') {
      return 'VERIFICADA';
    }
    // 3. Si todas las medidas de intervención activas están verificadas en campo
    const measures = h.interventionMeasuresDetails || [];
    const activeMeasures = measures.filter(m =>
      m.proposedMeasure &&
      !(m.proposedMeasure || '').toLowerCase().includes('no aplica') &&
      !(m.proposedMeasure || '').toLowerCase().includes('no técnicamente viable')
    );
    if (activeMeasures.length > 0 && activeMeasures.every(m => m.status === 'VERIFICADO' || m.status === 'IMPLEMENTADA_VERIFICADA')) {
      return 'VERIFICADA';
    }
    // 4. Si el estado es IMPLEMENTADA o CONTROLADO o todas las medidas activas están implementadas
    if (h.controlStatus === 'IMPLEMENTADA' || h.status === 'CONTROLADO') {
      return 'IMPLEMENTADA';
    }
    if (activeMeasures.length > 0 && activeMeasures.every(m => m.status === 'IMPLEMENTADO' || m.status === 'IMPLEMENTADA_VERIFICADA' || m.status === 'VERIFICADO')) {
      return 'IMPLEMENTADA';
    }
    // 5. En cualquier otro caso, está en ejecución
    return 'EN_EJECUCION';
  };

  // Helper para obtener las acciones ACPM vinculadas a un peligro
  const getHazardLinkedAcpms = (h: Gtc45HazardItem): AcpmAction[] => {
    return (acpmActions || []).filter(a =>
      a.originEntityCode === h.code ||
      a.findingCode === h.code ||
      (a.findingCode && a.findingCode.startsWith(h.code)) ||
      a.originEntityId === h.id ||
      a.findingId === h.id ||
      (h.linkedAcpmId && (a.id === h.linkedAcpmId || a.code === h.linkedAcpmId)) ||
      allUnsafeReports.some(rep =>
        (rep.linkedHazardId === h.id || rep.linkedHazardCode === h.code) &&
        (rep.linkedAcpmId === a.id || rep.linkedAcpmId === a.code || a.originEntityCode === rep.consecutive || a.findingCode === rep.consecutive)
      )
    );
  };

  // Helper para calcular el conteo dinámico de acciones (ACPMs vinculadas + medidas de intervención activas)
  const getHazardActionsCount = (h: Gtc45HazardItem): number => {
    const linkedAcpms = getHazardLinkedAcpms(h);
    const activeMeasures = (h.interventionMeasuresDetails || []).filter(m =>
      m.proposedMeasure &&
      !(m.proposedMeasure || '').toLowerCase().includes('no aplica') &&
      !(m.proposedMeasure || '').toLowerCase().includes('no técnicamente viable') &&
      !(m.proposedMeasure || '').toLowerCase().includes('ninguno')
    );

    if (linkedAcpms.length > 0) {
      return linkedAcpms.length + (activeMeasures.length > 0 ? activeMeasures.length : 0);
    }
    if (activeMeasures.length > 0) {
      return activeMeasures.length;
    }
    return h.actionsCount || (h.interventionMeasuresDetails?.length || 1);
  };

  // Listener para navegación directa a 4.1.2 desde Reportes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const target = sessionStorage.getItem('agae_target_hazards_subtab');
    if (target === 'UNSAFE_REPORTS') {
      setActiveTab('UNSAFE_REPORTS');
      sessionStorage.removeItem('agae_target_hazards_subtab');
    }

    const handleSubtabEvent = (e: CustomEvent) => {
      if (e.detail === 'UNSAFE_REPORTS') {
        setActiveTab('UNSAFE_REPORTS');
      }
    };

    window.addEventListener('agae-target-hazards-subtab', handleSubtabEvent as EventListener);
    return () => {
      window.removeEventListener('agae-target-hazards-subtab', handleSubtabEvent as EventListener);
    };
  }, []);

  // Form state for hazard - Identificación y Expuestos
  const [hCode, setHCode] = useState('');
  const [hProcess, setHProcess] = useState('Transporte y Distribución Nacional');
  const [hZone, setHZone] = useState('Patio de Maniobras');
  const [hActivity, setHActivity] = useState('');
  const [hTask, setHTask] = useState('');
  const [hIsRoutine, setHIsRoutine] = useState(true);
  const [hExposedRole, setHExposedRole] = useState('Personal Operativo');
  const [hClass, setHClass] = useState<HazardClassificationType>('CONDICIONES_SEGURIDAD');
  const [hDesc, setHDesc] = useState('');
  const [hEffects, setHEffects] = useState('');
  const [hPlantExp, setHPlantExp] = useState(10);
  const [hContractorExp, setHContractorExp] = useState(2);
  const [hWorstConsequence, setHWorstConsequence] = useState('');
  const [hHasLegalReq, setHHasLegalReq] = useState(true);
  const [hLegalReq, setHLegalReq] = useState('Decreto 1072 de 2015 Art. 2.2.4.6.15');
  const [hEvaluatorName, setHEvaluatorName] = useState('Líder del SG-SST');
  const [hEvaluatorLicense, setHEvaluatorLicense] = useState('Lic. SST 4512-VALLE');
  const [hWorkerParticipation, setHWorkerParticipation] = useState('Consulta directa con trabajadores expuestos y aval en Comité COPASST');
  const [hNextReviewDate, setHNextReviewDate] = useState('2027-01-15');
  const [hRevisionReason, setHRevisionReason] = useState('Identificación inicial de peligro GTC 45');

  // Controles Existentes (Implementados en Fuente, Medio, Individuo)
  const [hSourceControl, setHSourceControl] = useState('');
  const [hSourceStatus, setHSourceStatus] = useState<ControlImplementationStatus>('IMPLEMENTADO_TOTAL');
  const [hSourceEvidence, setHSourceEvidence] = useState('');
  const [hMediumControl, setHMediumControl] = useState('');
  const [hMediumStatus, setHMediumStatus] = useState<ControlImplementationStatus>('IMPLEMENTADO_PARCIAL');
  const [hMediumEvidence, setHMediumEvidence] = useState('');
  const [hWorkerControl, setHWorkerControl] = useState('');
  const [hWorkerStatus, setHWorkerStatus] = useState<ControlImplementationStatus>('IMPLEMENTADO_TOTAL');
  const [hWorkerEvidence, setHWorkerEvidence] = useState('');

  // Evaluación Inicial de Riesgo GTC 45
  const [hDeficiency, setHDeficiency] = useState<DeficiencyLevelValue>(6);
  const [hExposure, setHExposure] = useState<ExposureLevelValue>(3);
  const [hConsequence, setHConsequence] = useState<ConsequenceLevelValue>(25);

  // Medidas de Intervención Propuestas (Jerarquía Dec. 1072 Art. 2.2.4.6.24)
  const [hElimination, setHElimination] = useState('');
  const [hElimResp, setHElimResp] = useState('Gerencia Operativa');
  const [hElimDate, setHElimDate] = useState('');
  const [hElimStatus, setHElimStatus] = useState<InterventionExecutionStatus>('PROPUESTA');
  const [hElimEvidence, setHElimEvidence] = useState('');

  const [hSubstitution, setHSubstitution] = useState('');
  const [hSubstResp, setHSubstResp] = useState('Jefe de Compras y Equipos');
  const [hSubstDate, setHSubstDate] = useState('');
  const [hSubstStatus, setHSubstStatus] = useState<InterventionExecutionStatus>('PROPUESTA');
  const [hSubstEvidence, setHSubstEvidence] = useState('');

  const [hEngineering, setHEngineering] = useState('');
  const [hEngResp, setHEngResp] = useState('Jefe de Mantenimiento / Ingeniería');
  const [hEngDate, setHEngDate] = useState('');
  const [hEngStatus, setHEngStatus] = useState<InterventionExecutionStatus>('PROPUESTA');
  const [hEngEvidence, setHEngEvidence] = useState('');

  const [hAdministrative, setHAdministrative] = useState('');
  const [hAdminResp, setHAdminResp] = useState('Coordinador SG-SST');
  const [hAdminDate, setHAdminDate] = useState('');
  const [hAdminStatus, setHAdminStatus] = useState<InterventionExecutionStatus>('PROPUESTA');
  const [hAdminEvidence, setHAdminEvidence] = useState('');

  const [hEpp, setHEpp] = useState('');
  const [hEppResp, setHEppResp] = useState('Almacén General / SST');
  const [hEppDate, setHEppDate] = useState('');
  const [hEppStatus, setHEppStatus] = useState<InterventionExecutionStatus>('PROPUESTA');
  const [hEppEvidence, setHEppEvidence] = useState('');

  // Modal Tabs & Visibility
  const [hazardModalActiveTab, setHazardModalActiveTab] = useState<'IDENT' | 'CONTROLS' | 'EVAL' | 'MEASURES'>('IDENT');

  // Modal de Valoración y Seguimiento de Riesgo Residual GTC 45
  const [isResidualModalOpen, setIsResidualModalOpen] = useState(false);
  const [selectedHazardForResidual, setSelectedHazardForResidual] = useState<Gtc45HazardItem | null>(null);
  const [resDeficiency, setResDeficiency] = useState<DeficiencyLevelValue>(2);
  const [resExposure, setResExposure] = useState<ExposureLevelValue>(2);
  const [resConsequence, setResConsequence] = useState<ConsequenceLevelValue>(25);
  const [resEvaluatorName, setResEvaluatorName] = useState('Líder del SG-SST');
  const [resEvaluatorLicense, setResEvaluatorLicense] = useState('Lic. SST 4512-VALLE');
  const [resControlsSummary, setResControlsSummary] = useState('');
  const [resJustification, setResJustification] = useState('');
  const [resEffectiveness, setResEffectiveness] = useState<ControlEffectivenessEvaluation>('ALTA_EFICAZ');

  // Modal de Auditoría de Fórmulas y Metodología GTC 45
  const [isMethodologyModalOpen, setIsMethodologyModalOpen] = useState(false);

  // Unsafe Report Modal
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [repWorkerName, setRepWorkerName] = useState('');
  const [repRole, setRepRole] = useState('Conductor de Tractocamión');
  const [repDocId, setRepDocId] = useState('');
  const [repArea, setRepArea] = useState('Bodega Principal');
  const [repType, setRepType] = useState<UnsafeReportType>('CONDICION_INSEGURA');
  const [repClass, setRepClass] = useState<HazardClassificationType>('CONDICIONES_SEGURIDAD');
  const [repDesc, setRepDesc] = useState('');
  const [repConsequence, setRepConsequence] = useState('');
  const [repSeverity, setRepSeverity] = useState<UnsafeReportSeverity>('MEDIA');

  // Trigger Update Modal
  const [isRevisionModalOpen, setIsRevisionModalOpen] = useState(false);
  const [revTriggerType, setRevTriggerType] = useState<MatrixRevisionTriggerType>('ACCIDENTE_GRAVE_MORTAL');
  const [revDesc, setRevDesc] = useState('');
  const [revRef, setRevRef] = useState('');
  const [revAddedCount, setRevAddedCount] = useState(1);
  const [revModifiedCount, setRevModifiedCount] = useState(2);
  const [revActa, setRevActa] = useState('Acta COPASST Extraordinaria No. 02-2026');
  const [revConclusions, setRevConclusions] = useState('');

  // Chemical Modal
  const [isChemicalModalOpen, setIsChemicalModalOpen] = useState(false);
  const [editingChemicalId, setEditingChemicalId] = useState<string | null>(null);
  const [chemName, setChemName] = useState('');
  const [chemChemicalName, setChemChemicalName] = useState('');
  const [chemCas, setChemCas] = useState('');
  const [chemSupplier, setChemSupplier] = useState('');
  const [chemStock, setChemStock] = useState(20);
  const [chemUnit, setChemUnit] = useState<ChemicalSgaProduct['stockUnit']>('GALONES');
  const [chemSignal, setChemSignal] = useState<'PELIGRO' | 'ATENCION'>('PELIGRO');
  const [chemLocation, setChemLocation] = useState('Bodega de Químicos');
  const [chemIarc, setChemIarc] = useState<ChemicalSgaProduct['iarcCategory']>('NO_APLICA');
  const [chemPictograms, setChemPictograms] = useState<SgaHazardPictogram[]>(['GHS02_INFLAMABLE', 'GHS07_IRRITACION_NOCIVO']);
  const [chemFdsFileName, setChemFdsFileName] = useState('');
  const [chemFdsFileSize, setChemFdsFileSize] = useState('');
  const [chemFdsFileData, setChemFdsFileData] = useState('');

  // Hygiene Modal
  const [isHygieneModalOpen, setIsHygieneModalOpen] = useState(false);
  const [hygAgent, setHygAgent] = useState<HygieneAgentType>('RUIDO_DOSIMETRIA');
  const [hygArea, setHygArea] = useState('Taller Central');
  const [hygJob, setHygJob] = useState('Mecánico Diésel');
  const [hygExpCount, setHygExpCount] = useState(8);
  const [hygValue, setHygValue] = useState(87.5);
  const [hygUnit, setHygUnit] = useState('dBA (TWA 8h)');
  const [hygTlv, setHygTlv] = useState(85.0);
  const [hygLab, setHygLab] = useState('Laboratorio de Higiene del Valle (ONAC 19-LAB-042)');
  const [hygInstrument, setHygInstrument] = useState('Dosímetro Cirrus Clase 1');
  const [hygCertificate, setHygCertificate] = useState('CERT-ONAC-2026-901');
  const [hygReportFileName, setHygReportFileName] = useState('');
  const [hygReportFileUrl, setHygReportFileUrl] = useState('');
  const [hygReportFileSize, setHygReportFileSize] = useState('');

  // Procedure Section Edit
  const [editingSectionId, setEditingSectionId] = useState<number | null>(null);
  const [sectionContentDraft, setSectionContentDraft] = useState('');

  // Computed GTC 45 Risk in Modal (Riesgo Inicial)
  const currentRiskCalc = useMemo(() => {
    return calculateGtc45Risk(hDeficiency, hExposure, hConsequence);
  }, [hDeficiency, hExposure, hConsequence]);

  // Computed GTC 45 Residual Risk in Residual Modal (Riesgo Residual)
  const currentResidualCalc = useMemo(() => {
    return calculateGtc45Risk(resDeficiency, resExposure, resConsequence);
  }, [resDeficiency, resExposure, resConsequence]);

  // KPIs
  const kpiStats = useMemo(() => {
    const totalHazards = hazards.length;
    const level1Count = hazards.filter(h => h.riskInterpretation === 'I').length;
    const level2Count = hazards.filter(h => h.riskInterpretation === 'II').length;
    const level3or4Count = hazards.filter(h => h.riskInterpretation === 'III' || h.riskInterpretation === 'IV').length;
    const openReports = allUnsafeReports.filter(r => r.status !== 'CERRADO_EFECTIVO').length;
    const closedReports = allUnsafeReports.filter(r => r.status === 'CERRADO_EFECTIVO').length;
    const carcinogensCount = chemicals.filter(c => c.iarcCategory !== 'NO_APLICA' && c.iarcCategory !== 'GRUPO_3_NO_CLASIFICABLE').length;
    const criticalHygieneCount = hygieneMeasurements.filter(m => m.riskLevel === 'CRITICO_SUPERA_TLV').length;

    return {
      totalHazards,
      level1Count,
      level2Count,
      level3or4Count,
      openReports,
      closedReports,
      carcinogensCount,
      criticalHygieneCount
    };
  }, [hazards, allUnsafeReports, chemicals, hygieneMeasurements]);

  // Filtered Hazards
  const filteredHazards = useMemo(() => {
    return hazards.filter(h => {
      const matchProc = selectedProcess === 'ALL' || (h.process || '').toLowerCase().includes(selectedProcess.toLowerCase()) || selectedProcess.toLowerCase().includes((h.process || '').toLowerCase());
      const matchClass = selectedClass === 'ALL' || h.classification === selectedClass;
      const matchRisk = selectedRiskLevel === 'ALL' || h.riskInterpretation === selectedRiskLevel;
      const matchStatus = selectedControlStatus === 'ALL' || getHazardControlStatus(h) === selectedControlStatus;
      const q = matrixSearch.trim().toLowerCase();
      const matchText = q === '' ||
        (h.code || '').toLowerCase().includes(q) ||
        (h.process || '').toLowerCase().includes(q) ||
        (h.activity || '').toLowerCase().includes(q) ||
        (h.hazardDescription || '').toLowerCase().includes(q) ||
        (h.hazardTitle && (h.hazardTitle || '').toLowerCase().includes(q)) ||
        (h.mainRisk && (h.mainRisk || '').toLowerCase().includes(q)) ||
        (h.classificationLabel && (h.classificationLabel || '').toLowerCase().includes(q)) ||
        (h.zone || '').toLowerCase().includes(q);
      return matchProc && matchClass && matchRisk && matchStatus && matchText;
    });
  }, [hazards, selectedProcess, selectedClass, selectedRiskLevel, selectedControlStatus, matrixSearch, acpmActions]);

  const uniqueProcesses = useMemo(() => {
    const orgAreaNames = (organization.areas || []).map(a => a.trim()).filter(Boolean);
    const orgProcNames = orgAreaNames.length > 0
      ? orgAreaNames
      : (organization.processes || []).map(p => p.name).filter(Boolean);
    return Array.from(new Set([...orgAreaNames, ...orgProcNames, ...hazards.map(h => h.process)].filter(Boolean)));
  }, [hazards, organization.areas, organization.processes]);

  // Sincronizar borrador del peligro con el contexto global del Asistente IA Central
  useEffect(() => {
    if (isHazardModalOpen && typeof window !== 'undefined') {
      (window as any).__agae_active_hazard_draft = {
        classification: hClass,
        activity: hActivity,
        task: hTask,
        description: hDesc,
        process: hProcess,
        zone: hZone
      };
    }
  }, [isHazardModalOpen, hClass, hActivity, hTask, hDesc, hProcess, hZone]);

  // Escuchar sugerencias generadas por el Asistente IA Central (ContextualAiAssistant)
  useEffect(() => {
    const handleAiSuggestionApplied = (e: Event) => {
      const customEvt = e as CustomEvent<any>;
      const s = customEvt.detail;
      if (!s) return;

      if (s.targetField === 'associatedLegalRequirement' || s.category?.includes('NORMATIVA')) {
        const norm = s.structuredDetails?.legalNorm || s.content;
        if (norm) {
          setHLegalReq(norm);
          setHHasLegalReq(true);
          showNotification('✓ Normativa legal sugerida por IA aplicada al peligro', 'success');
        }
      } else if (s.targetField === 'hazardCausesAndEffects' || s.category?.includes('CAUSAS')) {
        if (s.structuredDetails?.effects) {
          setHEffects(s.structuredDetails.effects);
        }
        if (s.structuredDetails?.worstConsequence) {
          setHWorstConsequence(s.structuredDetails.worstConsequence);
        }
        showNotification('✓ Efectos en salud y peor consecuencia sugeridos por IA aplicados', 'success');
      } else if (s.targetField === 'hazardExistingControls') {
        const controls = s.structuredDetails?.existingControls;
        if (controls) {
          if (controls.source) setHSourceControl(controls.source);
          if (controls.medium) setHMediumControl(controls.medium);
          if (controls.worker) setHWorkerControl(controls.worker);
          showNotification('✓ Controles existentes sugeridos por IA aplicados', 'success');
        }
      } else if (s.targetField === 'hazardInterventionMeasures' || s.targetField === 'hierarchyControls') {
        const measures = s.structuredDetails?.measures;
        if (measures) {
          if (measures.elimination) setHElimination(measures.elimination);
          if (measures.substitution) setHSubstitution(measures.substitution);
          if (measures.engineeringControls) setHEngineering(measures.engineeringControls);
          if (measures.administrativeControls) setHAdministrative(measures.administrativeControls);
          if (measures.epp) setHEpp(measures.epp);
          showNotification('✓ Medidas de intervención jerarquizadas aplicadas por IA', 'success');
        }
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('agae-ai-suggestion-applied', handleAiSuggestionApplied);
      return () => window.removeEventListener('agae-ai-suggestion-applied', handleAiSuggestionApplied);
    }
  }, [hDesc, showNotification]);

  // Funciones de sugerencia asistida con el motor normativo del Asistente IA Central
  const handleSuggestLegalNorm = (openAssistant = false) => {
    const rec = getHazardAiRecommendations({
      classification: hClass,
      activity: hActivity || 'Actividad operativa',
      task: hTask || '',
      description: hDesc || 'Peligro identificado en puesto de trabajo',
      zone: hZone,
      process: hProcess
    });

    setHLegalReq(rec.applicableLegalNorm);
    setHHasLegalReq(true);
    showNotification(`✓ Normativa aplicable sugerida: ${rec.applicableLegalNorm.slice(0, 55)}...`, 'success');

    if (openAssistant && typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('agae-open-ai-assistant', {
          detail: {
            targetPrompt: 'hazard_legal_norm',
            hazardContext: {
              classification: hClass,
              activity: hActivity,
              task: hTask,
              description: hDesc,
              zone: hZone,
              process: hProcess
            }
          }
        })
      );
    }
  };

  const handleSuggestCausesAndEffects = (openAssistant = false) => {
    if (!hDesc || !hDesc.trim()) {
      showNotification('Por favor ingrese primero la descripción del peligro para sugerir efectos y peor consecuencia acordes a su identificación', 'warning');
      return;
    }

    const rec = getHazardAiRecommendations({
      classification: hClass,
      activity: hActivity || 'Actividad operativa',
      task: hTask || '',
      description: hDesc.trim(),
      zone: hZone,
      process: hProcess
    });

    // Solo sugerir efectos posibles a la salud y peor consecuencia a partir de la descripción que coloque el profesional
    setHEffects(rec.suggestedEffects);
    setHWorstConsequence(rec.suggestedWorstConsequence);
    showNotification('✓ Efectos en salud y peor consecuencia sugeridos con IA a partir de la descripción', 'success');
  };

  const handleSuggestExistingControls = (openAssistant = false) => {
    const rec = getHazardAiRecommendations({
      classification: hClass,
      activity: hActivity,
      task: hTask,
      description: hDesc,
      zone: hZone,
      process: hProcess
    });

    setHSourceControl(rec.existingControls.source);
    setHMediumControl(rec.existingControls.medium);
    setHWorkerControl(rec.existingControls.worker);
    showNotification('✓ Controles en Fuente, Medio e Individuo sugeridos con IA', 'success');

    if (openAssistant && typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('agae-open-ai-assistant', {
          detail: {
            targetPrompt: 'hazard_existing_controls',
            hazardContext: {
              classification: hClass,
              activity: hActivity,
              task: hTask,
              description: hDesc,
              zone: hZone,
              process: hProcess
            }
          }
        })
      );
    }
  };

  const handleSuggestInterventionMeasures = async (openAssistant = false) => {
    if (!hDesc || !hDesc.trim()) {
      showNotification('Por favor ingrese primero la descripción del peligro en la Pestaña 1 para sugerir medidas específicas', 'warning');
      return;
    }

    const rec = getHazardAiRecommendations({
      classification: hClass,
      activity: hActivity,
      task: hTask,
      description: hDesc.trim(),
      zone: hZone,
      process: hProcess
    });

    // Medidas base acordes al peligro descrito
    setHElimination(rec.hierarchyMeasures.elimination);
    setHSubstitution(rec.hierarchyMeasures.substitution);
    setHEngineering(rec.hierarchyMeasures.engineering);
    setHAdministrative(rec.hierarchyMeasures.administrative);
    setHEpp(rec.hierarchyMeasures.epp);

    // Enriquecer con Gemini API si está configurada
    const gem = await askGeminiSst<{
      elimination?: string;
      substitution?: string;
      engineering?: string;
      administrative?: string;
      epp?: string;
    }>({
      module: 'IPERV',
      expectJson: true,
      prompt: 'Devuelve un JSON con las claves elimination, substitution, engineering, administrative, epp con medidas concretas de intervención GTC 45 para este peligro.',
      context: {
        classification: hClass,
        process: hProcess,
        zone: hZone,
        activity: hActivity,
        task: hTask,
        description: hDesc.trim()
      }
    });

    if (gem.ok && gem.json) {
      if (gem.json.elimination) setHElimination(gem.json.elimination);
      if (gem.json.substitution) setHSubstitution(gem.json.substitution);
      if (gem.json.engineering) setHEngineering(gem.json.engineering);
      if (gem.json.administrative) setHAdministrative(gem.json.administrative);
      if (gem.json.epp) setHEpp(gem.json.epp);
      showNotification('✓ Medidas jerárquicas GTC 45 generadas con Gemini AI', 'success');
    } else {
      showNotification('✓ Medidas propuestas sugeridas con IA acordes al peligro descrito', 'success');
    }
  };

  // Handlers
  const handleExportExcel = async () => {
    setIsExportingExcel(true);
    try {
      const listToExport = filteredHazards.length > 0 ? filteredHazards : hazards;
      await exportIpevrExcel({
        hazards: listToExport,
        organization,
        sstResponsible
      });
      showNotification(`✓ Matriz IPEVR GTC 45 (${listToExport.length} peligros) descargada en Excel formulado (.xlsx)`, 'success');
    } catch (err) {
      console.error('Error al exportar Excel:', err);
      showNotification('Error al generar el archivo Excel formulado de la Matriz IPEVR', 'warning');
    } finally {
      setIsExportingExcel(false);
    }
  };

  const [isExportingChemicals, setIsExportingChemicals] = useState(false);

  const handleExportChemicalsExcel = async () => {
    try {
      setIsExportingChemicals(true);
      await exportChemicalsExcel({
        chemicals,
        organization,
        sstResponsible
      });
      showNotification(`✓ Inventario de Sustancias Químicas SGA (${chemicals.length} productos) descargado en Excel (.xlsx)`, 'success');
    } catch (err) {
      console.error('Error al exportar inventario químico a Excel:', err);
      showNotification('Error al generar el archivo Excel del inventario químico', 'warning');
    } finally {
      setIsExportingChemicals(false);
    }
  };

  const handleApplySuggestedHazardForArea = (targetArea: string, notify = true) => {
    const cleanArea = (targetArea || organization.areas?.[0] || organization.processes?.[0]?.name || 'Administrativo').trim();
    const sedeName = organization.sites?.[0]?.name || characterization?.sites?.[0]?.nombre || 'Sede Principal';
    const rawEcon = organization.economicActivity || characterization?.identification?.actividadEconomicaPrincipal || 'Servicios Empresariales';
    const ciiuCode = (organization.ciiu || characterization?.identification?.codigoCiiu || '').split(' - ')[0].trim();

    const seed = buildAreaSpecificHazardSeed(cleanArea, hazards.length + 1, {
      mainSiteName: sedeName,
      economicActivity: rawEcon,
      ciiuCode
    });

    setHProcess(cleanArea);
    setHZone(seed.zone || `${sedeName} — Área de ${cleanArea}`);
    setHActivity(seed.activity || '');
    setHTask(seed.task || '');
    setHIsRoutine(true);
    setHExposedRole(seed.exposedRole || `Personal de ${cleanArea}`);
    setHClass((seed.classification as HazardClassificationType) || 'BIOMECANICO');
    setHDesc(seed.hazardDescription || '');
    setHEffects(seed.possibleEffects || '');
    setHWorstConsequence(seed.worstConsequence || '');
    setHHasLegalReq(true);
    setHLegalReq(seed.legalReq || 'Decreto 1072 de 2015 Art. 2.2.4.6.15 • Resolución 0312 de 2019 Est. 4.1.1');
    setHSourceControl(seed.sourceControl || '');
    setHMediumControl(seed.mediumControl || '');
    setHWorkerControl(seed.workerControl || '');
    setHDeficiency((seed.nd as DeficiencyLevelValue) || 2);
    setHExposure((seed.ne as ExposureLevelValue) || 3);
    setHConsequence((seed.nc as ConsequenceLevelValue) || 25);
    setHElimination('No técnicamente viable eliminar la operación');
    setHSubstitution('Sustitución gradual por equipos o insumos de menor criticidad');
    setHEngineering(seed.engineeringMeasure || '');
    setHAdministrative(seed.adminMeasure || '');
    setHEpp(seed.eppMeasure || '');

    if (notify) {
      showNotification(`✓ Peligro sugerido para el área "${cleanArea}" según actividad económica (${rawEcon})`, 'info');
    }
  };

  const handleOpenCreateHazard = () => {
    const defaultArea = (organization.areas && organization.areas.length > 0)
      ? organization.areas[0]
      : (organization.processes && organization.processes.length > 0)
        ? organization.processes[0].name
        : 'Administrativo';
    const sedeName = organization.sites?.[0]?.name || characterization?.sites?.[0]?.nombre || 'Sede Principal';

    setEditingHazardId(null);
    setHCode(`PEL-${String(hazards.length + 1).padStart(3, '0')}`);
    setHProcess(defaultArea);
    setHZone(`${sedeName} — Área de ${defaultArea}`);
    setHActivity('');
    setHTask('');
    setHIsRoutine(true);
    setHExposedRole(`Personal de ${defaultArea}`);
    setHClass('CONDICIONES_SEGURIDAD');
    setHDesc('');
    setHEffects('');
    setHPlantExp(Math.max(1, organization.employeeCount || 5));
    setHContractorExp(Math.max(0, organization.contractorCount || 0));
    setHWorstConsequence('');
    setHHasLegalReq(true);
    setHLegalReq('Decreto 1072 de 2015 Art. 2.2.4.6.15 • Resolución 0312 de 2019 Est. 4.1.1');
    setHEvaluatorName(defaultSstLeader || 'Líder del SG-SST');
    setHEvaluatorLicense('Lic. SST Vigente');
    setHWorkerParticipation('Consulta directa con trabajadores expuestos y aval en Comité Paritario COPASST');
    setHNextReviewDate('2027-01-15');
    setHRevisionReason('Identificación inicial de peligro GTC 45');

    // Controles existentes
    setHSourceControl('');
    setHSourceStatus('IMPLEMENTADO_TOTAL');
    setHSourceEvidence('');
    setHMediumControl('');
    setHMediumStatus('IMPLEMENTADO_PARCIAL');
    setHMediumEvidence('');
    setHWorkerControl('');
    setHWorkerStatus('IMPLEMENTADO_TOTAL');
    setHWorkerEvidence('');

    // Evaluación inicial
    setHDeficiency(6);
    setHExposure(3);
    setHConsequence(25);

    // Medidas propuestas (Jerarquía)
    setHElimination('');
    setHElimResp('Gerencia Operativa');
    setHElimDate('');
    setHElimStatus('PROPUESTA');
    setHElimEvidence('');

    setHSubstitution('');
    setHSubstResp('Jefe de Compras y Equipos');
    setHSubstDate('');
    setHSubstStatus('PROPUESTA');
    setHSubstEvidence('');

    setHEngineering('');
    setHEngResp('Jefe de Mantenimiento / Ingeniería');
    setHEngDate('');
    setHEngStatus('PROPUESTA');
    setHEngEvidence('');

    setHAdministrative('');
    setHAdminResp(defaultSstLeader || 'Coordinador SG-SST');
    setHAdminDate('');
    setHAdminStatus('PROPUESTA');
    setHAdminEvidence('');

    setHEpp('');
    setHEppResp('Almacén General / SST');
    setHEppDate('');
    setHEppStatus('PROPUESTA');
    setHEppEvidence('');

    handleApplySuggestedHazardForArea(defaultArea, false);

    setHazardModalActiveTab('IDENT');
    setIsHazardModalOpen(true);
  };

  const handleOpenEditHazard = (h: Gtc45HazardItem) => {
    setEditingHazardId(h.id);
    setHCode(h.code);
    setHProcess(h.process);
    setHZone(h.zone);
    setHActivity(h.activity);
    setHTask(h.task);
    setHIsRoutine(h.isRoutine);
    setHExposedRole(h.exposedRole || 'Personal Operativo');
    setHClass(h.classification);
    setHDesc(h.hazardDescription);
    setHEffects(h.possibleEffects);
    setHPlantExp(h.exposedCount.plant);
    setHContractorExp(h.exposedCount.contractors);
    setHWorstConsequence(h.worstConsequence);
    setHHasLegalReq(h.hasSpecificLegalRequirement ?? true);
    setHLegalReq(h.associatedLegalRequirement);
    setHEvaluatorName(h.evaluatorName || 'Líder del SG-SST');
    setHEvaluatorLicense(h.evaluatorLicense || 'Lic. SST 4512-VALLE');
    setHWorkerParticipation(h.workerParticipation || 'Consulta directa y aval COPASST');
    setHNextReviewDate(h.nextReviewDate || '2027-01-15');
    setHRevisionReason(h.revisionReason || 'Revisión periódica de matriz');

    // Controles existentes
    const srcDetail = h.existingControlsDetails?.find(c => c.type === 'FUENTE');
    setHSourceControl(srcDetail?.description || h.existingControls.source || '');
    setHSourceStatus((srcDetail?.status as ControlImplementationStatus) || 'IMPLEMENTADO_TOTAL');
    setHSourceEvidence(srcDetail?.evidence || '');

    const medDetail = h.existingControlsDetails?.find(c => c.type === 'MEDIO');
    setHMediumControl(medDetail?.description || h.existingControls.medium || '');
    setHMediumStatus((medDetail?.status as ControlImplementationStatus) || 'IMPLEMENTADO_PARCIAL');
    setHMediumEvidence(medDetail?.evidence || '');

    const indDetail = h.existingControlsDetails?.find(c => c.type === 'INDIVIDUO');
    setHWorkerControl(indDetail?.description || h.existingControls.worker || '');
    setHWorkerStatus((indDetail?.status as ControlImplementationStatus) || 'IMPLEMENTADO_TOTAL');
    setHWorkerEvidence(indDetail?.evidence || '');

    // Evaluación inicial GTC 45
    setHDeficiency(h.deficiencyLevel);
    setHExposure(h.exposureLevel);
    setHConsequence(h.consequenceLevel);

    // Medidas propuestas (Jerarquía)
    const elimDetail = h.interventionMeasuresDetails?.find(m => m.hierarchyType === 'ELIMINACION');
    setHElimination(elimDetail?.proposedMeasure || h.interventionMeasures.elimination || '');
    setHElimResp(elimDetail?.responsible || 'Gerencia Operativa');
    setHElimDate(elimDetail?.targetDate || '');
    setHElimStatus((elimDetail?.status as InterventionExecutionStatus) || 'PROPUESTA');
    setHElimEvidence(elimDetail?.evidence || '');

    const substDetail = h.interventionMeasuresDetails?.find(m => m.hierarchyType === 'SUSTITUCION');
    setHSubstitution(substDetail?.proposedMeasure || h.interventionMeasures.substitution || '');
    setHSubstResp(substDetail?.responsible || 'Jefe de Compras y Flota');
    setHSubstDate(substDetail?.targetDate || '');
    setHSubstStatus((substDetail?.status as InterventionExecutionStatus) || 'PROPUESTA');
    setHSubstEvidence(substDetail?.evidence || '');

    const engDetail = h.interventionMeasuresDetails?.find(m => m.hierarchyType === 'CONTROLES_INGENIERIA');
    setHEngineering(engDetail?.proposedMeasure || h.interventionMeasures.engineeringControls || '');
    setHEngResp(engDetail?.responsible || 'Jefe de Mantenimiento / Ingeniería');
    setHEngDate(engDetail?.targetDate || '');
    setHEngStatus((engDetail?.status as InterventionExecutionStatus) || 'PROPUESTA');
    setHEngEvidence(engDetail?.evidence || '');

    const adminDetail = h.interventionMeasuresDetails?.find(m => m.hierarchyType === 'CONTROLES_ADMINISTRATIVOS');
    setHAdministrative(adminDetail?.proposedMeasure || h.interventionMeasures.administrativeControls || '');
    setHAdminResp(adminDetail?.responsible || 'Coordinador SG-SST');
    setHAdminDate(adminDetail?.targetDate || '');
    setHAdminStatus((adminDetail?.status as InterventionExecutionStatus) || 'PROPUESTA');
    setHAdminEvidence(adminDetail?.evidence || '');

    const eppDetail = h.interventionMeasuresDetails?.find(m => m.hierarchyType === 'EPP');
    setHEpp(eppDetail?.proposedMeasure || h.interventionMeasures.epp || '');
    setHEppResp(eppDetail?.responsible || 'Almacén General / SST');
    setHEppDate(eppDetail?.targetDate || '');
    setHEppStatus((eppDetail?.status as InterventionExecutionStatus) || 'PROPUESTA');
    setHEppEvidence(eppDetail?.evidence || '');

    setHazardModalActiveTab('IDENT');
    setIsHazardModalOpen(true);
  };

  const handleSaveHazard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hActivity.trim() || !hDesc.trim()) {
      showNotification('Diligencie al menos la actividad y descripción del peligro', 'warning');
      return;
    }

    const existingControlsDetails: ExistingControlItemDetail[] = [
      {
        type: 'FUENTE',
        description: hSourceControl || 'Ninguno implementado',
        status: hSourceStatus,
        evidence: hSourceEvidence || 'Sin evidencia documentada'
      },
      {
        type: 'MEDIO',
        description: hMediumControl || 'Ninguno implementado',
        status: hMediumStatus,
        evidence: hMediumEvidence || 'Sin evidencia documentada'
      },
      {
        type: 'INDIVIDUO',
        description: hWorkerControl || 'Ninguno implementado',
        status: hWorkerStatus,
        evidence: hWorkerEvidence || 'Sin evidencia documentada'
      }
    ];

    const interventionMeasuresDetails: HierarchyInterventionDetail[] = [
      {
        hierarchyType: 'ELIMINACION',
        proposedMeasure: hElimination || 'No técnicamente viable por objeto social',
        responsible: hElimResp || 'Gerencia Operativa',
        targetDate: hElimDate || '2026-12-31',
        status: hElimStatus,
        evidence: hElimEvidence || 'Acta técnica de viabilidad'
      },
      {
        hierarchyType: 'SUSTITUCION',
        proposedMeasure: hSubstitution || 'No aplica en la fase actual',
        responsible: hSubstResp || 'Compras y Flota',
        targetDate: hSubstDate || '2026-12-31',
        status: hSubstStatus,
        evidence: hSubstEvidence || 'Estudio de alternativas técnicas'
      },
      {
        hierarchyType: 'CONTROLES_INGENIERIA',
        proposedMeasure: hEngineering || 'En evaluación de factibilidad técnica',
        responsible: hEngResp || 'Mantenimiento / Ingeniería',
        targetDate: hEngDate || '2026-06-30',
        status: hEngStatus,
        evidence: hEngEvidence || 'Cotización y orden de trabajo'
      },
      {
        hierarchyType: 'CONTROLES_ADMINISTRATIVOS',
        proposedMeasure: hAdministrative || 'Procedimiento estándar y capacitaciones periódicas',
        responsible: hAdminResp || 'Coordinador SG-SST',
        targetDate: hAdminDate || '2026-04-30',
        status: hAdminStatus,
        evidence: hAdminEvidence || 'Procedimiento POE y registros de asistencia'
      },
      {
        hierarchyType: 'EPP',
        proposedMeasure: hEpp || 'EPP certificado según estándar de la tarea',
        responsible: hEppResp || 'Almacén / SST',
        targetDate: hEppDate || '2026-03-31',
        status: hEppStatus,
        evidence: hEppEvidence || 'Planilla de entrega con registro biométrico'
      }
    ];

    // Preservar evaluación residual previa si se está editando
    const existingHazard = hazards.find(x => x.id === editingHazardId);

    const payload: Partial<Gtc45HazardItem> = {
      code: hCode,
      process: hProcess,
      zone: hZone,
      activity: hActivity,
      task: hTask,
      isRoutine: hIsRoutine,
      exposedRole: hExposedRole,
      classification: hClass,
      hazardDescription: hDesc,
      possibleEffects: hEffects,
      existingControls: {
        source: hSourceControl || 'Ninguno',
        medium: hMediumControl || 'Ninguno',
        worker: hWorkerControl || 'Ninguno'
      },
      existingControlsDetails,
      deficiencyLevel: hDeficiency,
      exposureLevel: hExposure,
      probabilityLevel: currentRiskCalc.np,
      probabilityInterpretation: currentRiskCalc.probInterpretation,
      consequenceLevel: hConsequence,
      riskLevel: currentRiskCalc.nr,
      riskInterpretation: currentRiskCalc.riskInterpretation,
      acceptability: currentRiskCalc.acceptability,
      exposedCount: {
        plant: Number(hPlantExp),
        contractors: Number(hContractorExp),
        temporary: 0,
        total: Number(hPlantExp) + Number(hContractorExp)
      },
      worstConsequence: hWorstConsequence || 'Incapacidad temporal',
      hasSpecificLegalRequirement: hHasLegalReq,
      associatedLegalRequirement: hLegalReq,
      interventionMeasures: {
        elimination: hElimination,
        substitution: hSubstitution,
        engineeringControls: hEngineering,
        administrativeControls: hAdministrative,
        epp: hEpp
      },
      interventionMeasuresDetails,
      evaluatorName: hEvaluatorName || 'Líder del SG-SST',
      evaluatorLicense: hEvaluatorLicense,
      workerParticipation: hWorkerParticipation,
      nextReviewDate: hNextReviewDate,
      revisionReason: hRevisionReason,
      evaluationDate: existingHazard?.evaluationDate || new Date().toISOString().substring(0, 10),
      lastReviewDate: new Date().toISOString().substring(0, 10),
      status: 'CONTROLADO',
      residualEvaluation: existingHazard?.residualEvaluation,
      evaluationHistory: existingHazard?.evaluationHistory
    };

    if (editingHazardId) {
      updateGtc45Hazard(editingHazardId, payload);
      showNotification(`✓ Peligro ${hCode} actualizado correctamente en la Matriz IPEVR`, 'success');
    } else {
      addGtc45Hazard(payload as any);
      showNotification(`✓ Peligro ${hCode} identificado y guardado en la Matriz IPEVR (NR ${currentRiskCalc.nr})`, 'success');
    }
    setIsHazardModalOpen(false);
  };

  // Handlers para Riesgo Residual (Pilar 4)
  const handleOpenResidualModal = (h: Gtc45HazardItem) => {
    setSelectedHazardForResidual(h);
    if (h.residualEvaluation) {
      setResDeficiency(h.residualEvaluation.deficiencyLevel);
      setResExposure(h.residualEvaluation.exposureLevel);
      setResConsequence(h.residualEvaluation.consequenceLevel);
      setResEvaluatorName(h.residualEvaluation.evaluatorName);
      setResEvaluatorLicense(h.residualEvaluation.evaluatorLicense || 'Lic. SST 4512-VALLE');
      setResControlsSummary(h.residualEvaluation.implementedControlsSummary);
      setResJustification(h.residualEvaluation.justification);
      setResEffectiveness(h.residualEvaluation.effectiveness as ControlEffectivenessEvaluation);
    } else {
      // Valores objetivos derivados de controles verificados
      setResDeficiency(2);
      setResExposure(2);
      setResConsequence(h.consequenceLevel);
      setResEvaluatorName(h.evaluatorName || 'Líder del SG-SST');
      setResEvaluatorLicense(h.evaluatorLicense || 'Lic. SST 4512-VALLE');
      const defControl = h.interventionMeasures.engineeringControls || h.interventionMeasures.administrativeControls || 'Controles de ingeniería y administrativos verificados en campo';
      setResControlsSummary(`Verificación técnica e implementación efectiva de: ${defControl}`);
      setResJustification('Se verificó en campo la operatividad y eficacia de las medidas de intervención, reduciendo el nivel de deficiencia y la frecuencia de exposición con base matemática GTC 45.');
      setResEffectiveness('ALTA_EFICAZ');
    }
    setIsResidualModalOpen(true);
  };

  const handleSaveResidualEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHazardForResidual) return;
    if (!resControlsSummary.trim() || !resJustification.trim()) {
      showNotification('Indique los controles implementados y la justificación técnica de la revaloración residual', 'warning');
      return;
    }

    const residualCalc = calculateGtc45Risk(resDeficiency, resExposure, resConsequence);

    const residualPayload: Gtc45ResidualEvaluation = {
      evaluationDate: new Date().toISOString().substring(0, 10),
      evaluatorName: resEvaluatorName || 'Líder del SG-SST',
      evaluatorLicense: resEvaluatorLicense,
      implementedControlsSummary: resControlsSummary,
      deficiencyLevel: resDeficiency,
      exposureLevel: resExposure,
      probabilityLevel: residualCalc.np,
      probabilityInterpretation: residualCalc.probInterpretation,
      consequenceLevel: resConsequence,
      riskLevel: residualCalc.nr,
      riskInterpretation: residualCalc.riskInterpretation,
      acceptability: residualCalc.acceptability,
      effectiveness: resEffectiveness,
      justification: resJustification
    };

    addHazardResidualEvaluation(selectedHazardForResidual.id, residualPayload);
    setIsResidualModalOpen(false);
    showNotification(`✓ Riesgo residual GTC 45 registrado para ${selectedHazardForResidual.code}: NR ${residualCalc.nr} (Nivel ${residualCalc.riskInterpretation})`, 'success');
  };

  const handleOpenHazardActionsModal = (h: Gtc45HazardItem, defaultTab: 'ACPMS' | 'MEASURES' | 'RESIDUAL' = 'ACPMS') => {
    setSelectedHazardForActions(h);
    setActionsActiveSubTab(defaultTab);
    setIsCreatingAcpm(false);
    setNewAcpmTitle(`Acción para control de peligro ${h.code}: ${h.hazardTitle || h.activity}`);
    setNewAcpmType(h.riskInterpretation === 'I' ? 'CORRECTIVA' : 'PREVENTIVA');
    setNewAcpmImmediate(h.interventionMeasures.administrativeControls || 'Verificación inmediata de EPP y divulgación de procedimiento.');
    setNewAcpmCorrective(h.interventionMeasures.engineeringControls || h.interventionMeasures.substitution || 'Implementación y verificación técnica de controles.');
    setNewAcpmResponsible(h.evaluatorName || 'Coordinador SG-SST');
    setNewAcpmDueDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10));
    setNewAcpmPriority(h.riskInterpretation === 'I' ? 'ALTA' : h.riskInterpretation === 'II' ? 'MEDIA' : 'BAJA');

    // Clonar medidas de intervención existentes o inicializar
    const existing = h.interventionMeasuresDetails || [];
    setEditableMeasures(existing.length > 0 ? existing.map(m => ({ ...m })) : [
      { hierarchyType: 'ELIMINACION', proposedMeasure: h.interventionMeasures.elimination || 'No técnicamente viable', responsible: 'Gerencia Operativa', targetDate: '2026-12-31', status: 'PROPUESTA' },
      { hierarchyType: 'SUSTITUCION', proposedMeasure: h.interventionMeasures.substitution || 'No aplica', responsible: 'Compras y Flota', targetDate: '2026-12-31', status: 'PROPUESTA' },
      { hierarchyType: 'CONTROLES_INGENIERIA', proposedMeasure: h.interventionMeasures.engineeringControls || 'En evaluación técnica', responsible: 'Mantenimiento', targetDate: '2026-06-30', status: 'PROPUESTA' },
      { hierarchyType: 'CONTROLES_ADMINISTRATIVOS', proposedMeasure: h.interventionMeasures.administrativeControls || 'Procedimiento estándar', responsible: 'Coordinador SST', targetDate: '2026-04-30', status: 'EN_EJECUCION' },
      { hierarchyType: 'EPP', proposedMeasure: h.interventionMeasures.epp || 'EPP certificado', responsible: 'Almacén / SST', targetDate: '2026-03-31', status: 'IMPLEMENTADO' }
    ]);
    setIsActionsModalOpen(true);
  };

  const handleCreateAcpmForHazard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHazardForActions) return;
    if (!newAcpmTitle.trim() || !newAcpmCorrective.trim()) {
      showNotification('Complete el título y la acción correctiva/preventiva', 'warning');
      return;
    }

    const newAction = {
      title: newAcpmTitle.trim(),
      actionType: newAcpmType,
      findingId: selectedHazardForActions.id,
      findingCode: selectedHazardForActions.code,
      originModule: 'SST' as any,
      originType: 'IPEVR' as any,
      originEntityId: selectedHazardForActions.id,
      originEntityCode: selectedHazardForActions.code,
      originEntityTitle: `${selectedHazardForActions.code} - ${selectedHazardForActions.hazardTitle || selectedHazardForActions.activity}`,
      associatedRequirement: selectedHazardForActions.associatedLegalRequirement || 'Decreto 1072 Art. 2.2.4.6.24 / GTC 45',
      causeAnalysisMethod: '5_WHY' as const,
      rootCauses: [`Causa raíz asociada al peligro ${selectedHazardForActions.code} (${selectedHazardForActions.classificationLabel || selectedHazardForActions.classification})`],
      immediateAction: newAcpmImmediate.trim(),
      correctiveAction: newAcpmCorrective.trim(),
      responsibleName: newAcpmResponsible.trim(),
      responsibleEmail: 'sst@agaeintegral.com',
      dueDate: newAcpmDueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10),
      priority: newAcpmPriority,
      status: 'ABIERTA' as const,
      stage: 'PLAN_ACCION' as const,
      evidences: []
    };

    createManualAcpm(newAction);

    updateGtc45Hazard(selectedHazardForActions.id, {
      controlStatus: selectedHazardForActions.residualEvaluation ? 'VERIFICADA' : 'EN_EJECUCION',
      lastReviewDate: new Date().toISOString().substring(0, 10)
    });

    setIsCreatingAcpm(false);
    showNotification(`✓ Acción ACPM creada y vinculada con éxito al peligro ${selectedHazardForActions.code}`, 'success');
  };

  const handleSaveMeasuresStatus = () => {
    if (!selectedHazardForActions) return;

    const active = editableMeasures.filter(m =>
      m.proposedMeasure &&
      !(m.proposedMeasure || '').toLowerCase().includes('no aplica') &&
      !(m.proposedMeasure || '').toLowerCase().includes('no técnicamente viable')
    );

    let newStatus: 'VERIFICADA' | 'IMPLEMENTADA' | 'EN_EJECUCION' = 'EN_EJECUCION';
    if (selectedHazardForActions.residualEvaluation || (active.length > 0 && active.every(m => m.status === 'VERIFICADO' || m.status === 'IMPLEMENTADA_VERIFICADA'))) {
      newStatus = 'VERIFICADA';
    } else if (active.length > 0 && active.every(m => m.status === 'IMPLEMENTADO' || m.status === 'IMPLEMENTADA_VERIFICADA' || m.status === 'VERIFICADO')) {
      newStatus = 'IMPLEMENTADA';
    }

    updateGtc45Hazard(selectedHazardForActions.id, {
      interventionMeasuresDetails: editableMeasures,
      controlStatus: newStatus,
      status: newStatus === 'EN_EJECUCION' ? 'EN_REVISION' : 'CONTROLADO'
    });

    setSelectedHazardForActions(prev => prev ? {
      ...prev,
      interventionMeasuresDetails: editableMeasures,
      controlStatus: newStatus,
      status: newStatus === 'EN_EJECUCION' ? 'EN_REVISION' : 'CONTROLADO'
    } : null);

    showNotification(`✓ Estados de medidas y controles actualizados para ${selectedHazardForActions.code} (${newStatus})`, 'success');
  };

  const handleQuickVerifyControls = (h: Gtc45HazardItem) => {
    const updatedMeasures = (h.interventionMeasuresDetails || []).map(m => {
      if (m.proposedMeasure && !(m.proposedMeasure || '').toLowerCase().includes('no aplica')) {
        return {
          ...m,
          status: 'VERIFICADO' as InterventionExecutionStatus,
          verificationNotes: 'Controles verificados en campo conforme a GTC 45 y Decreto 1072.'
        };
      }
      return m;
    });

    if (h.residualEvaluation) {
      updateGtc45Hazard(h.id, {
        controlStatus: 'VERIFICADA',
        status: 'CONTROLADO',
        interventionMeasuresDetails: updatedMeasures.length > 0 ? updatedMeasures : h.interventionMeasuresDetails,
        lastReviewDate: new Date().toISOString().substring(0, 10)
      });
      showNotification(`✓ Controles del peligro ${h.code} confirmados como VERIFICADOS en campo.`, 'success');
    } else {
      handleOpenResidualModal(h);
    }
  };

  const handleCreateReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repWorkerName || !repDesc) {
      showNotification('Indique el nombre del trabajador y la descripción del reporte', 'warning');
      return;
    }
    addUnsafeConditionReport({
      reportDate: new Date().toISOString().substring(0, 10),
      reportedBy: repWorkerName,
      reporterRole: repRole,
      reporterDocId: repDocId || 'CC 00.000.000',
      locationArea: repArea,
      reportType: repType,
      hazardClassification: repClass,
      description: repDesc,
      potentialConsequence: repConsequence || 'Riesgo de incidente operacional',
      severity: repSeverity,
      status: 'REGISTRADO'
    });
    setRepWorkerName('');
    setRepDesc('');
    setRepConsequence('');
    setIsReportModalOpen(false);
  };

  const handleCreateRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revDesc) {
      showNotification('Indique el motivo detallado de la actualización', 'warning');
      return;
    }
    recordMatrixUpdateTrigger({
      revisionDate: new Date().toISOString().substring(0, 10),
      triggerType: revTriggerType,
      triggerDescription: revDesc,
      linkedReferenceCode: revRef,
      hazardsAddedCount: Number(revAddedCount),
      hazardsModifiedCount: Number(revModifiedCount),
      participants: {
        sstLeaderName: defaultSstLeader || 'Responsable SG-SST',
        copasstRepresentativeName: defaultCopasstRep || 'Representante COPASST',
        areaManagerName: defaultSupervisor || 'Jefe de Área'
      },
      copasstActaRef: revActa,
      generalConclusions: revConclusions || 'Revisión y ajuste técnico de controles finalizado.',
      approvalStatus: 'APROBADA'
    });
    setIsRevisionModalOpen(false);
  };

  const handleCreateChemical = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chemName.trim()) {
      showNotification('Indique el nombre comercial del producto químico', 'warning');
      return;
    }

    const supplierValue = chemSupplier.trim() || 'Proveedor Autorizado';

    if (editingChemicalId) {
      updateChemicalProduct(editingChemicalId, {
        commercialName: chemName.trim(),
        chemicalName: chemChemicalName.trim() || chemName.trim(),
        casNumber: chemCas.trim() || 'N/A',
        manufacturerOrSupplier: supplierValue,
        storageLocation: chemLocation.trim() || 'Bodega de Químicos',
        currentStock: Number(chemStock),
        stockUnit: chemUnit,
        signalWord: chemSignal,
        pictograms: chemPictograms.length > 0 ? chemPictograms : ['GHS02_INFLAMABLE', 'GHS07_IRRITACION_NOCIVO'],
        iarcCategory: chemIarc,
        ...(chemFdsFileName ? {
          fdsFileName: chemFdsFileName,
          fdsFileSize: chemFdsFileSize,
          fdsFileData: chemFdsFileData,
          fdsUploadedAt: new Date().toISOString().substring(0, 10),
          fdsUploadedBy: 'Líder HSEQ / Registro SGA'
        } : {})
      });
      showNotification(`✓ Producto químico ${chemName} actualizado (Proveedor: ${supplierValue})`, 'success');
      setEditingChemicalId(null);
      setIsChemicalModalOpen(false);
      return;
    }

    const count = chemicals.length + 1;
    addChemicalProduct({
      internalCode: `QUIM-SGA-${String(count).padStart(3, '0')}`,
      commercialName: chemName.trim(),
      chemicalName: chemChemicalName.trim() || chemName.trim(),
      casNumber: chemCas.trim() || 'N/A',
      manufacturerOrSupplier: supplierValue,
      physicalState: 'LIQUIDO',
      storageLocation: chemLocation.trim() || 'Bodega de Químicos',
      currentStock: Number(chemStock),
      stockUnit: chemUnit,
      signalWord: chemSignal,
      pictograms: chemPictograms.length > 0 ? chemPictograms : ['GHS02_INFLAMABLE', 'GHS07_IRRITACION_NOCIVO'],
      hazardStatementsH: ['H226: Líquidos y vapores inflamables', 'H315: Provoca irritación cutánea'],
      precautionaryStatementsP: ['P210: Mantener alejado del calor, chispas y llamas', 'P280: Usar guantes y protección ocular'],
      iarcCategory: chemIarc,
      isMutagenicOrReprotoxic: false,
      isHighAcuteToxicity: false,
      fdsStatus: 'VIGENTE_16_SECCIONES',
      fdsRevisionDate: new Date().toISOString().substring(0, 10),
      fdsExpiryDate: new Date(Date.now() + 5 * 365 * 86400000).toISOString().substring(0, 10),
      fdsFileName: chemFdsFileName || undefined,
      fdsFileSize: chemFdsFileSize || undefined,
      fdsFileData: chemFdsFileData || undefined,
      fdsUploadedAt: chemFdsFileName ? new Date().toISOString().substring(0, 10) : undefined,
      fdsUploadedBy: chemFdsFileName ? 'Líder HSEQ / Registro SGA' : undefined,
      unClass: 'CLASE_3_LIQUIDOS_INFLAMABLES',
      incompatibleClasses: ['CLASE_5_COMBURENTES_PEROXIDOS'],
      requiredEpp: ['Guantes de nitrilo', 'Monogafas químicas', 'Respirador media cara'],
      emergencyFirstAid: 'Lavar con agua abundante por 15 minutos en lavaojos de emergencia.',
      spillControlProtocol: 'Contener con arena y depositar en caneca de RESPEL.',
      status: 'AUTORIZADO_USO'
    });

    showNotification(`✓ Producto químico ${chemName} registrado bajo SGA con proveedor "${supplierValue}"`, 'success');
    setChemName('');
    setChemChemicalName('');
    setChemCas('');
    setChemSupplier('');
    setChemPictograms(['GHS02_INFLAMABLE', 'GHS07_IRRITACION_NOCIVO']);
    setChemFdsFileName('');
    setChemFdsFileSize('');
    setChemFdsFileData('');
    setIsChemicalModalOpen(false);
  };

  const handleUploadFds = (chemicalId: string, file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const sizeStr = file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${(file.size / 1024).toFixed(0)} KB`;

      updateChemicalProduct(chemicalId, {
        fdsFileName: file.name,
        fdsFileSize: sizeStr,
        fdsFileData: dataUrl,
        fdsUploadedAt: new Date().toISOString().substring(0, 10),
        fdsUploadedBy: 'Líder HSEQ / Responsable SST',
        fdsStatus: 'VIGENTE_16_SECCIONES'
      });
      showNotification(`Ficha de Datos de Seguridad (FDS) de ${file.name} archivada exitosamente`, 'success');
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadFds = (chem: ChemicalSgaProduct) => {
    const filename = chem.fdsFileName || `FDS-${chem.internalCode}-${chem.commercialName.replace(/\s+/g, '_')}.pdf`;

    if (chem.fdsFileData) {
      const a = document.createElement('a');
      a.href = chem.fdsFileData;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showNotification(`Descargando FDS de ${chem.commercialName}`, 'info');
      return;
    }

    // Ficha técnica FDS oficial de 16 secciones bajo SGA (Decreto 1496 de 2018)
    const content = `========================================================================
${(organization?.name || 'MI ORGANIZACIÓN').toUpperCase()} (NIT: ${organization?.nit || '900.000.000-1'}) - SISTEMA DE GESTIÓN SST
FICHA DE DATOS DE SEGURIDAD (FDS) - SISTEMA GLOBALMENTE ARMONIZADO (SGA)
Estándar 4.1.3 (Decreto 1496 de 2018 / Resolución 773 de 2021)
========================================================================

CÓDIGO INTERNO: ${chem.internalCode}
PRODUCTO COMERCIAL: ${chem.commercialName}
NOMBRE QUÍMICO / IUPAC: ${chem.chemicalName}
NÚMERO CAS: ${chem.casNumber}
ESTADO FÍSICO: ${chem.physicalState}
PALABRA DE ADVERTENCIA: ${chem.signalWord}
CLASIFICACIÓN ONU: ${chem.unClass}

SECCIÓN 1: IDENTIFICACIÓN DE LA SUSTANCIA Y DEL PROVEEDOR
Fabricante / Distribuidor: ${chem.manufacturerOrSupplier}
Ubicación de Custodia en Planta: ${chem.storageLocation}
Inventario Disponible: ${chem.currentStock} ${chem.stockUnit}

SECCIÓN 2: IDENTIFICACIÓN DE PELIGROS (SGA)
Pictogramas Oficiales: ${chem.pictograms.join(', ')}
Frases H (Indicaciones de Peligro):
${chem.hazardStatementsH.map(h => '  • ' + h).join('\n')}
Frases P (Consejos de Prudencia):
${chem.precautionaryStatementsP.map(p => '  • ' + p).join('\n')}

SECCIÓN 3: COMPOSICIÓN / INFORMACIÓN SOBRE LOS COMPONENTES
Clasificación IARC: ${chem.iarcCategory}
Mutagénico / Reprotóxico: ${chem.isMutagenicOrReprotoxic ? 'SÍ' : 'NO'}
Alta Toxicidad Aguda: ${chem.isHighAcuteToxicity ? 'SÍ' : 'NO'}

SECCIÓN 4: PRIMEROS AUXILIOS
${chem.emergencyFirstAid}

SECCIÓN 5: MEDIDAS DE LUCHA CONTRA INCENDIOS
Incompatibilidades Químicas: ${chem.incompatibleClasses.join(', ')}

SECCIÓN 6: MEDIDAS EN CASO DE VERTIDO ACCIDENTAL
Protocolo de Derrame: ${chem.spillControlProtocol}

SECCIÓN 7: MANIPULACIÓN Y ALMACENAMIENTO SEGURO
Área de Almacenamiento: ${chem.storageLocation}
Estado Operativo: ${chem.status}

SECCIÓN 8: CONTROLES DE EXPOSICIÓN Y EPP OBLIGATORIO
Elementos de Protección Personal: ${chem.requiredEpp.join(', ')}

========================================================================
Estado FDS: ${chem.fdsStatus}
Fecha de Emisión / Revisión: ${chem.fdsRevisionDate}
Vencimiento Quinquenal: ${chem.fdsExpiryDate}
Custodia Legal HSEQ: 20 años conforme a la Resolución 773 de 2021
========================================================================`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.pdf') ? filename.replace('.pdf', '.txt') : `${filename}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showNotification(`Descargando Ficha de Datos de Seguridad de ${chem.commercialName}`, 'info');
  };

  const handleCreateHygiene = (e: React.FormEvent) => {
    e.preventDefault();
    const count = hygieneMeasurements.length + 1;
    const isCritical = hygValue > hygTlv;
    addHygieneMeasurement({
      reportCode: `HIG-2026-${String(count).padStart(2, '0')}`,
      measurementDate: new Date().toISOString().substring(0, 10),
      agentType: hygAgent,
      assessedArea: hygArea,
      assessedJobPosition: hygJob,
      exposedWorkersCount: Number(hygExpCount),
      dailyExposureHours: 8,
      instrumentModel: hygInstrument,
      instrumentSerial: 'SER-99412',
      onacCertificateNumber: hygCertificate,
      calibrationDate: new Date(Date.now() - 90 * 86400000).toISOString().substring(0, 10),
      calibrationValidUntil: new Date(Date.now() + 275 * 86400000).toISOString().substring(0, 10),
      appliedMethodology: 'Norma Técnica Colombiana / MinTrabajo',
      measuredValue: Number(hygValue),
      measurementUnit: hygUnit,
      regulatoryPermissibleLimitTlv: Number(hygTlv),
      riskLevel: isCritical ? 'CRITICO_SUPERA_TLV' : 'BAJO_CONFORME',
      technicalInterpretation: isCritical
        ? `El valor de ${hygValue} ${hygUnit} supera el límite permisible de ${hygTlv} ${hygUnit}. Se requiere control inmediato.`
        : `El valor de ${hygValue} ${hygUnit} se encuentra dentro de los márgenes normativos de seguridad.`,
      engineeringRecommendations: ['Aislamiento y mantenimiento correctivo de la fuente emisora.'],
      administrativeRecommendations: ['Rotación del personal expuesto y audiometría periódica.'],
      recommendedEppAttenuator: 'Protección específica con certificación NRR conforme a la norma.',
      hygienistName: 'Especialista en Higiene Industrial',
      hygienistLicense: 'Licencia SST Vigente',
      accreditedLaboratoryName: hygLab,
      status: isCritical ? 'EN_SEGUIMIENTO_ACPM' : 'EMITIDO_VIGENTE',
      attachedReportFileName: hygReportFileName || `INFORME-OFICIAL-${hygAgent}-${Date.now().toString().slice(-4)}.pdf`,
      attachedReportFileUrl: hygReportFileUrl || '',
      attachedReportFileSize: hygReportFileSize || '2.5 MB',
      attachedReportUploadDate: new Date().toISOString().substring(0, 10)
    });
    setHygReportFileName('');
    setHygReportFileUrl('');
    setHygReportFileSize('');
    setIsHygieneModalOpen(false);
  };

  // Descarga del Informe Técnico Oficial (archivo cargado o generado dinámicamente)
  const handleDownloadHygieneReport = async (m: IndustrialHygieneMeasurement) => {
    // Si el usuario cargó un archivo binario o Data URL directamente
    if (m.attachedReportFileUrl && m.attachedReportFileUrl.startsWith('data:')) {
      const link = document.createElement('a');
      link.href = m.attachedReportFileUrl;
      link.download = m.attachedReportFileName || `Informe_Medicion_${m.reportCode}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showNotification(`Descargando informe técnico archivado: ${m.attachedReportFileName}`, 'success');
      return;
    }

    // Generar PDF técnico oficial normativo con jsPDF
    try {
      const [{ jsPDF }, { default: autoTable }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable')
      ]);

      const doc = new jsPDF({ unit: 'mm', format: 'letter' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const compName = (organization?.name || 'MI ORGANIZACIÓN').toUpperCase();
      const compNit = organization?.nit || '900.000.000-1';

      const loadImgAlpha = (src: string, alpha = 1): Promise<{ data: string; ratio: number } | null> =>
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
        orgLogoSrc ? loadImgAlpha(orgLogoSrc, 1) : Promise.resolve(null),
        loadImgAlpha('/logo-agae-light.png', 0.24)
      ]);

      // Franja de Encabezado Institucional con Logo en esquina superior izquierda encima de la Razón Social
      doc.setFillColor(15, 76, 92); // Deep Teal
      doc.rect(0, 0, pageWidth, 34, 'F');

      let hNameY = 11;
      if (orgLogo) {
        const h = 11;
        const w = Math.min(34, h * orgLogo.ratio);
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(12, 3, w + 4, h + 3, 2, 2, 'F');
        doc.addImage(orgLogo.data, 'PNG', 14, 4.5, w, h);
        hNameY = 21;
      }

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11.5);
      doc.text(`${compName} (NIT: ${compNit})`, 14, hNameY);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text('INFORME OFICIAL DE MONITOREO HIGIÉNICO Y EVALUACIÓN AMBIENTAL OCUPACIONAL', 14, hNameY + 5);
      doc.text('Estándar 4.1.4 (Resolución 0312 de 2019 / Decreto 1072 de 2015 Art. 2.2.4.6.24)', 14, hNameY + 9.5);

      // Código de Radicado y Estado
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(`RADICADO OFICIAL: ${m.reportCode}`, 14, 40);

      const isCritical = m.riskLevel === 'CRITICO_SUPERA_TLV';

      autoTable(doc, {
        startY: 44,
        theme: 'grid',
        headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
        body: [
          ['Fecha de Evaluación:', m.measurementDate, 'Agente Higiénico:', m.agentType.replace(/_/g, ' ')],
          ['Área Evaluada:', m.assessedArea, 'Puesto / Cargo:', m.assessedJobPosition],
          ['Trabajadores Expuestos:', `${m.exposedWorkersCount} personas`, 'Jornada Laboral:', `${m.dailyExposureHours} horas/día`],
          ['Instrumento de Medición:', m.instrumentModel, 'Serial del Equipo:', m.instrumentSerial],
          ['Laboratorio Acreditado:', m.accreditedLaboratoryName, 'Certificado ONAC:', m.onacCertificateNumber],
          ['Vigencia Calibración:', `Hasta ${m.calibrationValidUntil}`, 'Metodología Aplicada:', m.appliedMethodology]
        ],
        styles: { fontSize: 8.5, cellPadding: 2.2 }
      });

      // Tabla de Parámetros Cuantitativos vs TLV
      const finalY1 = (doc as any).lastAutoTable.finalY + 6;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('RESULTADOS CUANTITATIVOS Y COMPARACIÓN NORMATIVA (TLV)', 14, finalY1);

      autoTable(doc, {
        startY: finalY1 + 3,
        head: [['Parámetro Evaluado', 'Valor Medido', 'Límite Normativo (TLV)', 'Evaluación de Conformidad']],
        body: [
          [
            m.agentType.replace(/_/g, ' '),
            `${m.measuredValue} ${m.measurementUnit}`,
            `${m.regulatoryPermissibleLimitTlv} ${m.measurementUnit}`,
            isCritical ? 'CRÍTICO: SUPERA LÍMITE PERMISIBLE (TLV)' : 'CONFORME: DENTRO DEL LÍMITE DE SEGURIDAD'
          ]
        ],
        headStyles: { fillColor: isCritical ? [225, 29, 72] : [13, 148, 136], textColor: [255, 255, 255] },
        styles: { fontSize: 8.5, cellPadding: 2.5 }
      });

      // Concepto Técnico y Recomendaciones
      const finalY2 = (doc as any).lastAutoTable.finalY + 6;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('CONCEPTO TÉCNICO Y MEDIDAS DE CONTROL VINCULANTES', 14, finalY2);

      autoTable(doc, {
        startY: finalY2 + 3,
        body: [
          ['Interpretación Técnica:', m.technicalInterpretation],
          ['Recomendaciones de Ingeniería:', m.engineeringRecommendations.join('\n• ')],
          ['Medidas Administrativas:', m.administrativeRecommendations.join('\n• ')],
          ['Atenuación EPP Exigida:', m.recommendedEppAttenuator]
        ],
        styles: { fontSize: 8, cellPadding: 2.5 }
      });

      // Pie de Página Legal y Custodia 20 Años
      const finalY3 = (doc as any).lastAutoTable.finalY + 8;
      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(100, 116, 139);
      doc.text(`Higienista Responsable: ${m.hygienistName} — ${m.hygienistLicense}`, 14, finalY3);
      doc.text('Custodia Legal Obligatoria: 20 Años según Art. 2.2.4.6.13 del Decreto 1072 de 2015.', 14, finalY3 + 4);
      doc.text(`Archivo controlado en Listado Maestro SG-SST (${compName}) • Código: ${m.reportCode}`, 14, finalY3 + 8);
      if (agaeWm) {
        const wmH = 6.5;
        const wmW = wmH * agaeWm.ratio;
        doc.addImage(agaeWm.data, 'PNG', pageWidth - 14 - wmW, pageHeight - 12, wmW, wmH);
      }

      const filename = m.attachedReportFileName || `INFORME_${m.reportCode}.pdf`;
      doc.save(filename);
      showNotification(`Informe técnico generado y descargado: ${filename}`, 'success');
    } catch (err) {
      console.error(err);
      showNotification('Error al procesar la descarga del informe técnico', 'warning');
    }
  };

  // Subir o actualizar el informe de medición de un registro existente
  const handleUploadFileToMeasurement = (id: string, file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const fileUrl = event.target?.result as string;
      uploadEvidenceToServerIfAvailable(file.name, fileUrl).then((remoteUrl) => {
        if (remoteUrl && remoteUrl !== fileUrl) {
          updateHygieneMeasurement(id, { attachedReportFileUrl: remoteUrl });
        }
      });
      const fileSize = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
      updateHygieneMeasurement(id, {
        attachedReportFileName: file.name,
        attachedReportFileUrl: fileUrl,
        attachedReportFileSize: fileSize,
        attachedReportUploadDate: new Date().toISOString().substring(0, 10)
      });
      showNotification(`Informe ${file.name} archivado con éxito en el monitoreo`, 'success');
    };
    reader.readAsDataURL(file);
  };

  const handleStartEditSection = (id: number, currentContent: string) => {
    setEditingSectionId(id);
    setSectionContentDraft(currentContent);
  };

  const handleSaveSection = (id: number) => {
    updateHazardsProcedureSection(id, sectionContentDraft);
    setEditingSectionId(null);
  };

  return (
    <div className="space-y-6">
      {/* HEADER BANNER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center shrink-0 shadow-xs">
            <Sprout className="w-7 h-7 text-emerald-600" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              Matriz IPEVR
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-500 mt-0.5">
              Metodología: GTC 45 | Decreto 1072 de 2015 | Res. 0312 de 2019
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsMethodologyModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs border border-slate-200 shadow-xs transition-all"
            title="Auditar fórmulas matemáticas y tablas oficiales GTC 45"
          >
            <Scale className="w-3.5 h-3.5 text-slate-500" />
            <span>Auditar fórmulas</span>
          </button>
          <button
            onClick={handleExportExcel}
            disabled={isExportingExcel}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-sm"
            title="Descargar Matriz GTC 45 con fórmulas matemáticas nativas de Excel"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{isExportingExcel ? 'Generando...' : 'Descargar Excel'}</span>
          </button>
          <button
            onClick={registerHazardsInRepository}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition-all shadow-sm"
          >
            <FolderArchive className="w-4 h-4" />
            <span>Archivar 20 Años</span>
          </button>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="border-b border-slate-200">
        <nav className="flex space-x-1 sm:space-x-2 overflow-x-auto pb-1 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('MATRIX')}
            className={`px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${activeTab === 'MATRIX'
              ? 'bg-orange-600 text-white shadow'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>4.1.1 Matriz IPEVR (GTC 45)</span>
          </button>

          <button
            onClick={() => setActiveTab('UNSAFE_REPORTS')}
            className={`px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${activeTab === 'UNSAFE_REPORTS'
              ? 'bg-orange-600 text-white shadow'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>4.1.2 Reportes de Trabajadores ({kpiStats.openReports})</span>
          </button>

          <button
            onClick={() => setActiveTab('REVISIONS')}
            className={`px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${activeTab === 'REVISIONS'
              ? 'bg-orange-600 text-white shadow'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>4.1.2 Actualizaciones Matriz</span>
          </button>

          <button
            onClick={() => setActiveTab('CHEMICALS_SGA')}
            className={`px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${activeTab === 'CHEMICALS_SGA'
              ? 'bg-orange-600 text-white shadow'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
          >
            <Beaker className="w-3.5 h-3.5" />
            <span>4.1.3 Riesgo Químico & SGA ({chemicals.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('HYGIENE')}
            className={`px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${activeTab === 'HYGIENE'
              ? 'bg-orange-600 text-white shadow'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>4.1.4 Higiene Ocupacional ({hygieneMeasurements.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('PREVENTION_CONTROLS')}
            className={`px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${activeTab === 'PREVENTION_CONTROLS'
              ? 'bg-orange-600 text-white shadow'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>4.2.1 / 4.2.2 Medidas de Prevención y Control ({hazards.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('PROCEDURE')}
            className={`px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${activeTab === 'PROCEDURE'
              ? 'bg-orange-600 text-white shadow'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PR-SGSST-PEL-001 (18 Sec)</span>
          </button>
        </nav>
      </div>

      {/* ============================================================== */}
      {/* ============================================================== */}
      {/* TAB 1: MATRIZ IPEVR (GTC 45) - ESTÁNDAR 4.1.1 (REDISEÑO VISUAL TIPO HOJA DE CÁLCULO) */}
      {/* ============================================================== */}
      {activeTab === 'MATRIX' && (
        <div className="space-y-5">
          {/* 4 TARJETAS MÉTRICAS DE NIVEL SUPERIOR */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Peligros identificados */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex items-center gap-4 transition-all hover:shadow-md">
              <div className="w-12 h-12 rounded-2xl bg-cyan-50 border border-cyan-100 flex items-center justify-center shrink-0">
                <FileText className="w-6 h-6 text-cyan-600" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 block">Peligros identificados</span>
                <span className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight block mt-0.5">
                  {hazards.length}
                </span>
              </div>
            </div>

            {/* Card 2: Riesgos altos */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex items-center gap-4 transition-all hover:shadow-md">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-rose-600" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 block">Riesgos altos</span>
                <span className="text-2xl sm:text-3xl font-black text-rose-700 leading-tight block mt-0.5">
                  {hazards.filter(h => h.riskInterpretation === 'I' || h.riskInterpretation === 'II').length}
                </span>
              </div>
            </div>

            {/* Card 3: En intervención */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex items-center gap-4 transition-all hover:shadow-md">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
                <Settings className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 block">En intervención</span>
                <span className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight block mt-0.5">
                  {hazards.filter(h => getHazardControlStatus(h) === 'EN_EJECUCION').length}
                </span>
              </div>
            </div>

            {/* Card 4: Controles verificados / implementados */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex items-center gap-4 transition-all hover:shadow-md">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 block">Controles verificados / impl.</span>
                <span className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight block mt-0.5">
                  {hazards.filter(h => getHazardControlStatus(h) === 'VERIFICADA' || getHazardControlStatus(h) === 'IMPLEMENTADA').length}
                </span>
              </div>
            </div>
          </div>

          {/* BARRA DE BÚSQUEDA Y FILTROS TIPO HOJA DE CÁLCULO */}
          <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative min-w-[240px] flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar código, proceso, actividad o peligro..."
                  value={matrixSearch}
                  onChange={(e) => setMatrixSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-600 focus:border-emerald-600 transition-all"
                />
              </div>

              <select
                value={selectedProcess}
                onChange={(e) => setSelectedProcess(e.target.value)}
                className="py-2 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-600 transition-all cursor-pointer"
              >
                <option value="ALL">Todos los procesos</option>
                {uniqueProcesses.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>

              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="py-2 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-600 transition-all cursor-pointer"
              >
                <option value="ALL">Todas las clases de peligro</option>
                <option value="CONDICIONES_SEGURIDAD">Condiciones de seguridad</option>
                <option value="FISICO">Físico</option>
                <option value="QUIMICO">Químico</option>
                <option value="BIOMECANICO">Biomecánico</option>
                <option value="PSICOSOCIAL">Psicosocial</option>
                <option value="BIOLOGICO">Biológico</option>
                <option value="FENOMENOS_NATURALES">Fenómenos naturales</option>
              </select>

              <select
                value={selectedRiskLevel}
                onChange={(e) => setSelectedRiskLevel(e.target.value)}
                className="py-2 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-600 transition-all cursor-pointer"
              >
                <option value="ALL">Todos los niveles de riesgo</option>
                <option value="I">Alto (Nivel I - No Aceptable)</option>
                <option value="II">Alto (Nivel II - Control Específico)</option>
                <option value="III">Medio (Nivel III - Mejorable)</option>
                <option value="IV">Bajo (Nivel IV - Aceptable)</option>
              </select>

              <select
                value={selectedControlStatus}
                onChange={(e) => setSelectedControlStatus(e.target.value)}
                className="py-2 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-600 transition-all cursor-pointer"
              >
                <option value="ALL">Todos los estados</option>
                <option value="IMPLEMENTADA">Implementada</option>
                <option value="VERIFICADA">Verificada</option>
                <option value="EN_EJECUCION">En ejecución</option>
              </select>
            </div>

            <button
              onClick={handleOpenCreateHazard}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0f6b5c] hover:bg-[#0c594c] text-white font-bold text-xs shadow-xs transition-all shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>+ Registrar peligro</span>
            </button>
          </div>

          {/* AVISO DE CONFIGURACIÓN PENDIENTE (SOLO SI FALTAN DATOS Y YA HAY REGISTROS MANUALES) */}
          {!configValidation.isComplete && hazards.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-amber-900">
                    Complete la configuración de la empresa para sugerir peligros y riesgos automáticos:
                  </span>
                  <span className="text-amber-800 ml-1">
                    Falta {configValidation.missingFields.map(f => f.label).join(', ')}.
                  </span>
                </div>
              </div>
              <button
                onClick={() => setGlobalActiveTab('configuracion')}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-all shrink-0"
              >
                Completar configuración
              </button>
            </div>
          )}

          {/* TABLA CENTRAL TIPO HOJA DE CÁLCULO GTC 45 CON COLUMNAS AGRUPADAS */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  {/* Fila 1 de encabezados agrupados */}
                  <tr className="bg-[#f0f4f9] text-slate-700 border-b border-slate-200 font-semibold text-[11px]">
                    <th rowSpan={2} className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap min-w-[100px]">
                      Código
                    </th>
                    <th rowSpan={2} className="py-3 px-3.5 border-r border-slate-200 min-w-[140px]">
                      Proceso
                    </th>
                    <th rowSpan={2} className="py-3 px-3.5 border-r border-slate-200 min-w-[150px]">
                      Actividad / Tarea
                    </th>
                    <th rowSpan={2} className="py-3 px-3.5 border-r border-slate-200 min-w-[150px]">
                      Peligro<br />
                      <span className="font-normal text-slate-500 text-[10px]">Clase</span>
                    </th>
                    <th rowSpan={2} className="py-3 px-3.5 border-r border-slate-200 min-w-[170px]">
                      Riesgo principal<br />
                      <span className="font-normal text-slate-500 text-[10px]">(Efectos potenciales)</span>
                    </th>

                    {/* Grupo: Evaluación inicial (GTC 45) */}
                    <th colSpan={5} className="py-2 px-3 text-center border-r border-slate-200 bg-[#e9eef6] text-slate-800 font-bold">
                      Evaluación inicial (GTC 45)
                    </th>

                    {/* Grupo: Evaluación residual (GTC 45) */}
                    <th colSpan={5} className="py-2 px-3 text-center border-r border-slate-200 bg-[#e9eef6] text-slate-800 font-bold">
                      Evaluación residual (GTC 45)
                    </th>

                    <th rowSpan={2} className="py-3 px-3.5 text-center border-r border-slate-200 min-w-[130px]">
                      Estado de controles
                    </th>
                    <th rowSpan={2} className="py-3 px-3 text-center border-r border-slate-200 min-w-[70px]">
                      Acciones
                    </th>
                    <th rowSpan={2} className="py-3 px-3 text-center min-w-[80px]">
                      Opciones
                    </th>
                  </tr>

                  {/* Fila 2 de sub-encabezados cuantitativos */}
                  <tr className="bg-[#f5f8fc] text-slate-600 border-b border-slate-200 text-[11px] font-bold">
                    {/* Subcolumnas Evaluación Inicial */}
                    <th className="py-2 px-2 text-center border-r border-slate-200 w-9" title="Nivel de Deficiencia (0, 2, 6, 10)">ND</th>
                    <th className="py-2 px-2 text-center border-r border-slate-200 w-9" title="Nivel de Exposición (1, 2, 3, 4)">NE</th>
                    <th className="py-2 px-2 text-center border-r border-slate-200 w-10" title="Nivel de Probabilidad = ND × NE">NP</th>
                    <th className="py-2 px-2.5 text-center border-r border-slate-200 w-12" title="Nivel de Riesgo = NP × NC">NR</th>
                    <th className="py-2 px-3 text-center border-r border-slate-200 min-w-[90px]" title="Nivel de Riesgo según escala GTC 45">Nivel de riesgo</th>

                    {/* Subcolumnas Evaluación Residual */}
                    <th className="py-2 px-2 text-center border-r border-slate-200 w-9" title="ND Residual">ND</th>
                    <th className="py-2 px-2 text-center border-r border-slate-200 w-9" title="NE Residual">NE</th>
                    <th className="py-2 px-2 text-center border-r border-slate-200 w-10" title="NP Residual = ND × NE">NP</th>
                    <th className="py-2 px-2.5 text-center border-r border-slate-200 w-12" title="NR Residual">NR</th>
                    <th className="py-2 px-3 text-center border-r border-slate-200 min-w-[90px]" title="Nivel de Riesgo Residual">Nivel de riesgo</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200/90 bg-white">
                  {filteredHazards.length === 0 ? (
                    <tr>
                      <td colSpan={18} className="py-10 px-6 text-center text-slate-500">
                        {hazards.length === 0 && !configValidation.isComplete ? (
                          <div className="max-w-2xl mx-auto space-y-4">
                            <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
                              <Settings className="w-5 h-5 text-amber-600" />
                            </div>
                            <div>
                              <span className="font-bold block text-sm text-slate-900">
                                Complete la configuración de la empresa antes de sugerir peligros y riesgos
                              </span>
                              <span className="text-xs text-slate-600 block mt-1">
                                El sistema validará su Código CIIU, Nivel de riesgo (ARL), Actividad económica, Sedes y Áreas y/o departamentos para generar todas las sugerencias técnicas correspondientes.
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center justify-center gap-2 text-[11px]">
                              {[
                                { key: 'ciiu', label: 'Código CIIU' },
                                { key: 'riskLevel', label: 'Nivel de riesgo ARL' },
                                { key: 'economicActivity', label: 'Actividad económica' },
                                { key: 'sites', label: 'Sedes' },
                                { key: 'areas', label: 'Áreas y/o departamentos' }
                              ].map(item => {
                                const isMissing = configValidation.missingFields.some(f => f.key === item.key);
                                return (
                                  <span
                                    key={item.key}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold border ${
                                      isMissing
                                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    }`}
                                  >
                                    {isMissing ? <AlertCircle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                                    {item.label}
                                  </span>
                                );
                              })}
                            </div>
                            <div className="pt-1">
                              <button
                                onClick={() => setGlobalActiveTab('configuracion')}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0f6b5c] hover:bg-[#0c594c] text-white font-bold text-xs shadow-xs transition-all"
                              >
                                <Settings className="w-3.5 h-3.5" />
                                <span>Ir a Configuración (Áreas, CIIU, Sedes)</span>
                              </button>
                            </div>
                          </div>
                        ) : hazards.length === 0 && configValidation.isComplete ? (
                          <div className="max-w-2xl mx-auto space-y-3">
                            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                            <div>
                              <span className="font-bold block text-sm text-slate-900">
                                Configuración validada — Lista para sugerir peligros y riesgos
                              </span>
                              <span className="text-xs text-slate-600 block mt-1">
                                CIIU {configValidation.summary.ciiuCode} · Riesgo ARL {configValidation.summary.riskLevelArl} · {configValidation.summary.sitesCount} sede(s) · {configValidation.summary.areasCount} área(s) ({configValidation.summary.economicActivity})
                              </span>
                            </div>
                            <button
                              onClick={syncSuggestedHazardsWithOrganizationAreas}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0f6b5c] hover:bg-[#0c594c] text-white font-bold text-xs shadow-xs transition-all"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Validar configuración y sugerir peligros</span>
                            </button>
                          </div>
                        ) : (
                          <>
                            <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                            <span className="font-semibold block text-sm">No se encontraron peligros con los filtros actuales</span>
                            <span className="text-xs text-slate-400">Intente modificar la búsqueda o los selectores de proceso, clase y nivel.</span>
                          </>
                        )}
                      </td>
                    </tr>
                  ) : (
                    filteredHazards.map((haz) => {
                      const res = haz.residualEvaluation;

                      // Helper para badge de riesgo inicial
                      const isHighInitial = haz.riskInterpretation === 'I' || haz.riskInterpretation === 'II';
                      const isMedInitial = haz.riskInterpretation === 'III';
                      const initialBadgeClass = isHighInitial
                        ? 'bg-[#ff7b72] text-white'
                        : isMedInitial
                          ? 'bg-[#ffd778] text-[#7d5600]'
                          : 'bg-[#9ae6b4] text-[#1a5d38]';
                      const initialBadgeLabel = isHighInitial ? 'Alto' : isMedInitial ? 'Medio' : 'Bajo';
                      const initialBadgeTitle = `Nivel ${haz.riskInterpretation} (${haz.acceptability.replace(/_/g, ' ')})`;

                      // Helper para badge de riesgo residual
                      let resBadgeClass = '';
                      let resBadgeLabel = '';
                      let resBadgeTitle = '';
                      if (res) {
                        const isHighRes = res.riskInterpretation === 'I';
                        const isMedRes = res.riskInterpretation === 'II' || res.riskInterpretation === 'III';
                        resBadgeClass = isHighRes
                          ? 'bg-[#ff7b72] text-white'
                          : isMedRes
                            ? 'bg-[#ffd778] text-[#7d5600]'
                            : 'bg-[#9ae6b4] text-[#1a5d38]';
                        resBadgeLabel = isHighRes ? 'Alto' : isMedRes ? 'Medio' : 'Bajo';
                        resBadgeTitle = `Nivel ${res.riskInterpretation} (${res.acceptability.replace(/_/g, ' ')})`;
                      }

                      // Estado de controles badge dinámico
                      const controlStatusVal = getHazardControlStatus(haz);

                      // Acciones count dinámico (ACPMs vinculadas + medidas de intervención)
                      const actionsNum = getHazardActionsCount(haz);

                      return (
                        <tr
                          key={haz.id}
                          className="hover:bg-slate-50/90 transition-colors border-b border-slate-200/80 text-[11px]"
                        >
                          {/* Código */}
                          <td className="py-3 px-3.5 border-r border-slate-200 font-semibold text-slate-800 whitespace-nowrap">
                            <span className="block">{haz.code.replace('PEL-SUG-', 'PEL-')}</span>
                          </td>

                          {/* Proceso */}
                          <td className="py-3 px-3.5 border-r border-slate-200 text-slate-700 leading-tight">
                            {haz.process}
                          </td>

                          {/* Actividad / Tarea */}
                          <td className="py-3 px-3.5 border-r border-slate-200 text-slate-800 font-medium leading-tight">
                            {haz.activity}
                          </td>

                          {/* Peligro / Clase */}
                          <td className="py-3 px-3.5 border-r border-slate-200 leading-tight">
                            <span className="font-semibold text-slate-900 block">
                              {haz.hazardTitle || haz.hazardDescription.split(':')[0] || 'Peligro'}
                            </span>
                            <span className="text-[10px] text-slate-500 block mt-0.5">
                              {haz.classificationLabel || haz.classification.replace(/_/g, ' ')}
                            </span>
                          </td>

                          {/* Riesgo principal / Efectos potenciales */}
                          <td className="py-3 px-3.5 border-r border-slate-200 leading-tight">
                            <span className="font-medium text-slate-900 block">
                              {haz.mainRisk || haz.possibleEffects.split(',')[0] || 'Riesgo principal'}
                            </span>
                            <span className="text-[10px] text-slate-500 block mt-0.5">
                              {haz.possibleEffectsShort || (haz.worstConsequence ? `(${haz.worstConsequence.slice(0, 32)}...)` : '')}
                            </span>
                          </td>

                          {/* Evaluación inicial GTC 45 */}
                          <td className="py-3 px-2 text-center border-r border-slate-200 font-mono text-slate-700">
                            {haz.deficiencyLevel}
                          </td>
                          <td className="py-3 px-2 text-center border-r border-slate-200 font-mono text-slate-700">
                            {haz.exposureLevel}
                          </td>
                          <td className="py-3 px-2 text-center border-r border-slate-200 font-mono text-slate-700">
                            {haz.probabilityLevel}
                          </td>
                          <td className="py-3 px-2.5 text-center border-r border-slate-200 font-mono font-bold">
                            <span className={isHighInitial ? 'text-[#d9383a]' : 'text-slate-800'}>
                              {haz.displayNr !== undefined ? haz.displayNr : haz.riskLevel}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center border-r border-slate-200">
                            <span
                              className={`inline-block px-3 py-1 rounded-md text-[11px] font-bold shadow-2xs ${initialBadgeClass}`}
                              title={initialBadgeTitle}
                            >
                              {initialBadgeLabel}
                            </span>
                          </td>

                          {/* Evaluación residual GTC 45 */}
                          {res ? (
                            <>
                              <td className="py-3 px-2 text-center border-r border-slate-200 font-mono text-slate-700">
                                {res.deficiencyLevel}
                              </td>
                              <td className="py-3 px-2 text-center border-r border-slate-200 font-mono text-slate-700">
                                {res.exposureLevel}
                              </td>
                              <td className="py-3 px-2 text-center border-r border-slate-200 font-mono text-slate-700">
                                {res.probabilityLevel}
                              </td>
                              <td className="py-3 px-2.5 text-center border-r border-slate-200 font-mono font-bold text-slate-800">
                                {res.riskLevel}
                              </td>
                              <td className="py-3 px-3 text-center border-r border-slate-200">
                                <span
                                  className={`inline-block px-3 py-1 rounded-md text-[11px] font-bold shadow-2xs ${resBadgeClass}`}
                                  title={resBadgeTitle}
                                >
                                  {resBadgeLabel}
                                </span>
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="py-3 px-2 text-center border-r border-slate-200 text-slate-400 font-mono">-</td>
                              <td className="py-3 px-2 text-center border-r border-slate-200 text-slate-400 font-mono">-</td>
                              <td className="py-3 px-2 text-center border-r border-slate-200 text-slate-400 font-mono">-</td>
                              <td className="py-3 px-2.5 text-center border-r border-slate-200 text-slate-400 font-mono">-</td>
                              <td className="py-3 px-3 text-center border-r border-slate-200">
                                <button
                                  onClick={() => handleOpenResidualModal(haz)}
                                  className="px-2 py-0.5 rounded text-[10px] font-bold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 transition-colors"
                                  title="Registrar valoración de riesgo residual"
                                >
                                  + Evaluar
                                </button>
                              </td>
                            </>
                          )}

                          {/* Estado de controles */}
                          <td className="py-3 px-3.5 text-center border-r border-slate-200 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleOpenHazardActionsModal(haz, 'RESIDUAL')}
                              className="group inline-flex items-center gap-1.5 cursor-pointer transition-transform hover:scale-105"
                              title="Gestionar estado de controles, verificar en campo o registrar valoración residual"
                            >
                              {controlStatusVal === 'VERIFICADA' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#e6f7ef] text-[#166534] border border-[#bbf0d4] group-hover:border-emerald-400 shadow-2xs">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#166534]" />
                                  <span>Verificada</span>
                                </span>
                              )}
                              {controlStatusVal === 'EN_EJECUCION' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#edf5ff] text-[#1e40af] border border-[#bfdbfe] group-hover:border-blue-400 shadow-2xs">
                                  <Activity className="w-3.5 h-3.5 text-[#1e40af]" />
                                  <span>En ejecución</span>
                                </span>
                              )}
                              {controlStatusVal === 'IMPLEMENTADA' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#e6f7ef] text-[#166534] border border-[#bbf0d4] group-hover:border-emerald-400 shadow-2xs">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#166534]" />
                                  <span>Implementada</span>
                                </span>
                              )}
                            </button>
                          </td>

                          {/* Acciones */}
                          <td className="py-3 px-3 text-center border-r border-slate-200">
                            <button
                              type="button"
                              onClick={() => handleOpenHazardActionsModal(haz, 'ACPMS')}
                              className="inline-flex items-center justify-center min-w-[28px] h-7 px-2.5 rounded-full font-bold text-xs bg-slate-100 hover:bg-indigo-100 text-slate-800 hover:text-indigo-800 border border-slate-200 hover:border-indigo-300 transition-all cursor-pointer shadow-2xs group"
                              title={`Ver las ${actionsNum} acciones y medidas vinculadas • Clic para gestionar o crear ACPM`}
                            >
                              <span className="group-hover:scale-110 transition-transform">{actionsNum}</span>
                            </button>
                          </td>

                          {/* Opciones */}
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => setViewingHazard(haz)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                                title="Ver detalle integral y trazabilidad GTC 45"
                              >
                                <Eye className="w-4 h-4" />
                              </button>

                              <div className="relative">
                                <button
                                  onClick={() => setOpenMenuHazardId(openMenuHazardId === haz.id ? null : haz.id)}
                                  className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                                  title="Más opciones"
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>

                                {openMenuHazardId === haz.id && (
                                  <>
                                    <div
                                      className="fixed inset-0 z-20"
                                      onClick={() => setOpenMenuHazardId(null)}
                                    />
                                    <div className="absolute right-0 top-full mt-1 w-52 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-30 text-xs">
                                      <button
                                        onClick={() => {
                                          setViewingHazard(haz);
                                          setOpenMenuHazardId(null);
                                        }}
                                        className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium"
                                      >
                                        <Eye className="w-3.5 h-3.5 text-slate-400" />
                                        <span>Ver detalle completo</span>
                                      </button>
                                      <button
                                        onClick={() => {
                                          handleOpenHazardActionsModal(haz, 'ACPMS');
                                          setOpenMenuHazardId(null);
                                        }}
                                        className="w-full px-3 py-1.5 text-left text-indigo-700 hover:bg-indigo-50 flex items-center gap-2 font-medium"
                                      >
                                        <FolderArchive className="w-3.5 h-3.5 text-indigo-600" />
                                        <span>Gestionar acciones ({actionsNum})</span>
                                      </button>
                                      <button
                                        onClick={() => {
                                          handleOpenHazardActionsModal(haz, 'MEASURES');
                                          setOpenMenuHazardId(null);
                                        }}
                                        className="w-full px-3 py-1.5 text-left text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 font-medium"
                                      >
                                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                        <span>Verificar / editar controles</span>
                                      </button>
                                      <button
                                        onClick={() => {
                                          handleOpenEditHazard(haz);
                                          setOpenMenuHazardId(null);
                                        }}
                                        className="w-full px-3 py-1.5 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium"
                                      >
                                        <Edit className="w-3.5 h-3.5 text-slate-400" />
                                        <span>Editar peligro GTC 45</span>
                                      </button>
                                      <button
                                        onClick={() => {
                                          handleOpenResidualModal(haz);
                                          setOpenMenuHazardId(null);
                                        }}
                                        className="w-full px-3 py-1.5 text-left text-teal-700 hover:bg-teal-50 flex items-center gap-2 font-medium"
                                      >
                                        <Activity className="w-3.5 h-3.5 text-teal-600" />
                                        <span>Valorar riesgo residual</span>
                                      </button>
                                      <button
                                        onClick={() => {
                                          handleQuickVerifyControls(haz);
                                          setOpenMenuHazardId(null);
                                        }}
                                        className="w-full px-3 py-1.5 text-left text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 font-medium"
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                        <span>Verificar controles en campo</span>
                                      </button>
                                      <div className="my-1 border-t border-slate-100" />
                                      <button
                                        onClick={() => {
                                          if (confirm(`¿Confirma eliminar el peligro ${haz.code}?`)) {
                                            deleteGtc45Hazard(haz.id);
                                          }
                                          setOpenMenuHazardId(null);
                                        }}
                                        className="w-full px-3 py-1.5 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-medium"
                                      >
                                        <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                                        <span>Eliminar peligro</span>
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pie de tabla con resumen de registros filtrados */}
            <div className="p-3 bg-slate-50 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Mostrando <strong>{filteredHazards.length}</strong> de <strong>{hazards.length}</strong> peligros identificados bajo metodología GTC 45
              </span>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ff7b72] inline-block" />
                  <span>Riesgo Alto (I y II)</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ffd778] inline-block" />
                  <span>Riesgo Medio (III)</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#9ae6b4] inline-block" />
                  <span>Riesgo Bajo (IV)</span>
                </span>
              </div>
            </div>
          </div>

          {/* MODAL DE DETALLE INTEGRAL Y TRAZABILIDAD COMPLETA GTC 45 (QUICK VIEW) */}
          {viewingHazard && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
              <div className="bg-white rounded-2xl max-w-4xl w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto border border-slate-200">
                {/* Header del Modal */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-black text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                        {viewingHazard.code}
                      </span>
                      <h2 className="text-base sm:text-lg font-bold text-slate-900">
                        {viewingHazard.process} — {viewingHazard.activity}
                      </h2>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${viewingHazard.isRoutine ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-purple-50 text-purple-700 border border-purple-200'
                        }`}>
                        {viewingHazard.isRoutine ? 'Rutinaria' : 'No Rutinaria'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Lugar / Zona: <strong>{viewingHazard.zone}</strong> • Tarea: <strong>{viewingHazard.task}</strong> • Cargo: <strong>{viewingHazard.exposedRole || 'Personal Operativo'}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        const h = viewingHazard;
                        setViewingHazard(null);
                        handleOpenEditHazard(h);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>

                    <button
                      onClick={() => {
                        const h = viewingHazard;
                        setViewingHazard(null);
                        handleOpenResidualModal(h);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0f6b5c] hover:bg-[#0c594c] text-white font-bold text-xs shadow-xs transition-colors"
                    >
                      <Activity className="w-3.5 h-3.5" />
                      <span>{viewingHazard.residualEvaluation ? 'Revaluar Residual' : '+ Valorar Residual'}</span>
                    </button>

                    <button
                      onClick={() => setViewingHazard(null)}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* 1. Descripción del peligro y efectos */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Descripción Técnica del Peligro ({viewingHazard.classificationLabel || viewingHazard.classification.replace(/_/g, ' ')}):</span>
                  </div>
                  <p className="text-slate-800 leading-relaxed font-medium">
                    {viewingHazard.hazardDescription}
                  </p>
                  <div className="pt-1 text-rose-700 font-semibold text-[11px]">
                    Efectos posibles en la salud: <span className="font-normal text-slate-800">{viewingHazard.possibleEffects}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px] text-slate-600">
                    <div>
                      <strong>Peor consecuencia:</strong> {viewingHazard.worstConsequence || 'No especificada'}
                    </div>
                    <div>
                      <strong>Norma / Requisito Legal:</strong> {viewingHazard.associatedLegalRequirement || 'Decreto 1072 Art. 2.2.4.6.15'}
                    </div>
                  </div>
                  <div className="pt-1 text-[11px] text-slate-500">
                    Expuestos: <strong>{viewingHazard.exposedCount?.total || 10}</strong> (Planta: {viewingHazard.exposedCount?.plant || 8} • Contratistas: {viewingHazard.exposedCount?.contractors || 2})
                  </div>
                </div>

                {/* 2. Evaluación Inicial vs Evaluación Residual GTC 45 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {/* Evaluación Inicial */}
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2 shadow-xs">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                      <span className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                        Evaluación Inicial (GTC 45)
                      </span>
                      <span className="text-[10px] font-bold text-slate-500">
                        NP = ND × NE • NR = NP × NC
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 text-center">
                      <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-200">
                        <span className="text-[9px] text-slate-500 block">ND</span>
                        <span className="font-mono font-bold text-slate-800">{viewingHazard.deficiencyLevel}</span>
                      </div>
                      <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-200">
                        <span className="text-[9px] text-slate-500 block">NE</span>
                        <span className="font-mono font-bold text-slate-800">{viewingHazard.exposureLevel}</span>
                      </div>
                      <div className="bg-blue-50/70 p-1.5 rounded-lg border border-blue-200">
                        <span className="text-[9px] text-blue-700 block font-semibold">NP</span>
                        <span className="font-mono font-bold text-blue-900">{viewingHazard.probabilityLevel}</span>
                      </div>
                      <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-200">
                        <span className="text-[9px] text-slate-500 block">NC</span>
                        <span className="font-mono font-bold text-slate-800">{viewingHazard.consequenceLevel}</span>
                      </div>
                      <div className="bg-orange-50 p-1.5 rounded-lg border border-orange-200">
                        <span className="text-[9px] text-orange-700 block font-bold">NR</span>
                        <span className="font-mono font-bold text-orange-900">{viewingHazard.displayNr !== undefined ? viewingHazard.displayNr : viewingHazard.riskLevel}</span>
                      </div>
                    </div>
                    <div className="pt-1 flex items-center justify-between text-[11px]">
                      <span className="text-slate-600">Nivel de Riesgo:</span>
                      <span className={`px-2.5 py-0.5 rounded-md font-bold text-xs ${viewingHazard.riskInterpretation === 'I' || viewingHazard.riskInterpretation === 'II'
                        ? 'bg-[#ff7b72] text-white'
                        : viewingHazard.riskInterpretation === 'III'
                          ? 'bg-[#ffd778] text-[#7d5600]'
                          : 'bg-[#9ae6b4] text-[#1a5d38]'
                        }`}>
                        Nivel {viewingHazard.riskInterpretation} ({viewingHazard.acceptability.replace(/_/g, ' ')})
                      </span>
                    </div>
                  </div>

                  {/* Evaluación Residual */}
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2 shadow-xs">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                      <span className="font-bold text-emerald-800 uppercase tracking-wider text-[10px]">
                        Evaluación Residual (Controles Verificados)
                      </span>
                      <span className="text-[10px] text-emerald-600 font-semibold">
                        {viewingHazard.residualEvaluation ? 'Verificado en campo' : 'Pendiente'}
                      </span>
                    </div>
                    {viewingHazard.residualEvaluation ? (
                      <>
                        <div className="grid grid-cols-5 gap-1.5 text-center">
                          <div className="bg-emerald-50/50 p-1.5 rounded-lg border border-emerald-100">
                            <span className="text-[9px] text-slate-500 block">ND</span>
                            <span className="font-mono font-bold text-slate-800">{viewingHazard.residualEvaluation.deficiencyLevel}</span>
                          </div>
                          <div className="bg-emerald-50/50 p-1.5 rounded-lg border border-emerald-100">
                            <span className="text-[9px] text-slate-500 block">NE</span>
                            <span className="font-mono font-bold text-slate-800">{viewingHazard.residualEvaluation.exposureLevel}</span>
                          </div>
                          <div className="bg-emerald-100/70 p-1.5 rounded-lg border border-emerald-200">
                            <span className="text-[9px] text-emerald-700 block font-semibold">NP</span>
                            <span className="font-mono font-bold text-emerald-900">{viewingHazard.residualEvaluation.probabilityLevel}</span>
                          </div>
                          <div className="bg-emerald-50/50 p-1.5 rounded-lg border border-emerald-100">
                            <span className="text-[9px] text-slate-500 block">NC</span>
                            <span className="font-mono font-bold text-slate-800">{viewingHazard.residualEvaluation.consequenceLevel}</span>
                          </div>
                          <div className="bg-emerald-100 p-1.5 rounded-lg border border-emerald-300">
                            <span className="text-[9px] text-emerald-800 block font-bold">NR</span>
                            <span className="font-mono font-bold text-emerald-950">{viewingHazard.residualEvaluation.riskLevel}</span>
                          </div>
                        </div>
                        <div className="pt-1 flex items-center justify-between text-[11px]">
                          <span className="text-slate-600">Nivel Residual:</span>
                          <span className={`px-2.5 py-0.5 rounded-md font-bold text-xs ${viewingHazard.residualEvaluation.riskInterpretation === 'I'
                            ? 'bg-[#ff7b72] text-white'
                            : viewingHazard.residualEvaluation.riskInterpretation === 'II' || viewingHazard.residualEvaluation.riskInterpretation === 'III'
                              ? 'bg-[#ffd778] text-[#7d5600]'
                              : 'bg-[#9ae6b4] text-[#1a5d38]'
                            }`}>
                            Nivel {viewingHazard.residualEvaluation.riskInterpretation} ({viewingHazard.residualEvaluation.acceptability.replace(/_/g, ' ')})
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 italic mt-1">
                          Justificación: "{viewingHazard.residualEvaluation.justification}"
                        </p>
                      </>
                    ) : (
                      <div className="p-3 text-center text-slate-500 text-xs">
                        <span>Sin valoración residual registrada.</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Controles Existentes Implementados */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-2">
                  <span className="font-bold text-slate-800 block">
                    Controles Existentes (Base de la Evaluación Inicial):
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="font-bold text-slate-700 block text-[10px]">1. FUENTE:</span>
                      <p className="text-slate-800 mt-0.5">
                        {viewingHazard.existingControlsDetails?.find(c => c.type === 'FUENTE')?.description || viewingHazard.existingControls.source || 'Sin controles'}
                      </p>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="font-bold text-slate-700 block text-[10px]">2. MEDIO:</span>
                      <p className="text-slate-800 mt-0.5">
                        {viewingHazard.existingControlsDetails?.find(c => c.type === 'MEDIO')?.description || viewingHazard.existingControls.medium || 'Sin controles'}
                      </p>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="font-bold text-slate-700 block text-[10px]">3. INDIVIDUO:</span>
                      <p className="text-slate-800 mt-0.5">
                        {viewingHazard.existingControlsDetails?.find(c => c.type === 'INDIVIDUO')?.description || viewingHazard.existingControls.worker || 'Sin controles'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4. Medidas de Intervención Propuestas (Jerarquía Dec. 1072 Art. 2.2.4.6.24) */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-2">
                  <span className="font-bold text-slate-800 block">
                    Medidas de Intervención Planificadas (Jerarquía Decreto 1072 Art. 2.2.4.6.24):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-[11px]">
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="font-bold text-rose-700 block text-[10px]">1. Eliminación</span>
                      <p className="text-slate-700 text-[10px] mt-0.5">
                        {viewingHazard.interventionMeasuresDetails?.find(m => m.hierarchyType === 'ELIMINACION')?.proposedMeasure || viewingHazard.interventionMeasures.elimination || 'No técnicamente viable'}
                      </p>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="font-bold text-purple-700 block text-[10px]">2. Sustitución</span>
                      <p className="text-slate-700 text-[10px] mt-0.5">
                        {viewingHazard.interventionMeasuresDetails?.find(m => m.hierarchyType === 'SUSTITUCION')?.proposedMeasure || viewingHazard.interventionMeasures.substitution || 'No aplica'}
                      </p>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="font-bold text-teal-700 block text-[10px]">3. Control Ingeniería</span>
                      <p className="text-slate-700 text-[10px] mt-0.5">
                        {viewingHazard.interventionMeasuresDetails?.find(m => m.hierarchyType === 'CONTROLES_INGENIERIA')?.proposedMeasure || viewingHazard.interventionMeasures.engineeringControls || 'En evaluación técnica'}
                      </p>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="font-bold text-amber-700 block text-[10px]">4. Control Administrativo</span>
                      <p className="text-slate-700 text-[10px] mt-0.5">
                        {viewingHazard.interventionMeasuresDetails?.find(m => m.hierarchyType === 'CONTROLES_ADMINISTRATIVOS')?.proposedMeasure || viewingHazard.interventionMeasures.administrativeControls || 'Procedimiento estándar'}
                      </p>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="font-bold text-emerald-700 block text-[10px]">5. EPP Certificado</span>
                      <p className="text-slate-700 text-[10px] mt-0.5">
                        {viewingHazard.interventionMeasuresDetails?.find(m => m.hierarchyType === 'EPP')?.proposedMeasure || viewingHazard.interventionMeasures.epp || 'EPP normativo según tarea'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Footer Modal */}
                <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
                  <div>
                    Evaluador: <strong>{viewingHazard.evaluatorName}</strong> ({viewingHazard.evaluatorLicense || 'Lic. SST'}) • Fecha: <strong>{viewingHazard.evaluationDate}</strong>
                  </div>
                  <div>
                    Participación: <strong>{viewingHazard.workerParticipation || 'Consulta y aval COPASST'}</strong>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: REPORTES DE TRABAJADORES - ESTÁNDAR 4.1.2 */}
      {/* ============================================================== */}
      {activeTab === 'UNSAFE_REPORTS' && (
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-xl border border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Mecanismos de Participación de los Trabajadores (Estándar 4.1.2)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Decreto 1072 Art. 2.2.4.6.15 Parágrafo 1 • Reportes de actos y condiciones inseguras con revisión vinculante del COPASST.
              </p>
            </div>
            <button
              onClick={() => setIsReportModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Radicar Reporte de Trabajador</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {allUnsafeReports.length === 0 ? (
              <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-slate-200 p-8 space-y-2">
                <Users className="w-10 h-10 text-slate-300 mx-auto" />
                <h3 className="text-sm font-bold text-slate-700">No hay reportes de trabajadores vinculados</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Los reportes de condiciones o actos inseguros vinculados a la Matriz IPEVR (GTC 45) desde el Centro de Reportes QR o radicados manualmente aparecerán aquí.
                </p>
              </div>
            ) : (
              allUnsafeReports.map((rep) => {
                const isClosed = rep.status === 'CERRADO_EFECTIVO';
                const sections = reportExpandedSections[rep.id] || {};
                const isHazardOpen = sections.hazard ?? false;
                const isCopasstOpen = sections.copasst ?? false;
                const isClosureOpen = sections.closure ?? false;
                const allOpen = isHazardOpen && isCopasstOpen && isClosureOpen;

                const statusColor =
                  rep.status === 'CERRADO_EFECTIVO' ? 'bg-emerald-50 text-emerald-800 border-emerald-300' :
                    rep.status === 'EN_INTERVENCION' ? 'bg-blue-50 text-blue-800 border-blue-300' :
                      rep.status === 'EN_REVISION_COPASST' ? 'bg-amber-50 text-amber-800 border-amber-300' :
                        'bg-slate-100 text-slate-700 border-slate-300';

                const severityColor =
                  rep.severity === 'ALTA' ? 'text-rose-700 bg-rose-50 border-rose-300 font-bold' :
                    rep.severity === 'MEDIA' ? 'text-amber-700 bg-amber-50 border-amber-300 font-bold' :
                      'text-slate-700 bg-slate-100 border-slate-300 font-bold';

                return (
                  <div
                    key={rep.id}
                    className="bg-white rounded-2xl p-4 border border-slate-200/90 hover:border-slate-300 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-3"
                  >
                    {/* Card Header: Severidad y Estado destacados */}
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-xs font-black text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {rep.consecutive}
                          </span>
                          {/* Destacar únicamente severidad y estado */}
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wide border shadow-2xs ${severityColor}`}>
                            Severidad {rep.severity}
                          </span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wide border shadow-2xs font-bold ${statusColor}`}>
                            {rep.status.replace(/_/g, ' ')}
                          </span>
                        </div>

                        {rep.linkedAcpmId && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-sky-50 text-sky-700 border border-sky-200 shrink-0">
                            ACPM: {rep.linkedAcpmId}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-slate-500">
                        Reportado el <strong className="text-slate-700">{rep.reportDate}</strong> por <strong className="text-slate-800">{rep.reportedBy}</strong> <span className="text-slate-400">({rep.reporterRole})</span>
                      </div>
                    </div>

                    {/* Descripción Principal y Ubicación */}
                    <div className="space-y-2 text-xs">
                      <p className="text-slate-800 font-medium leading-relaxed bg-slate-50/80 p-2.5 rounded-xl border border-slate-200/70">
                        {rep.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 px-0.5">
                        <span>
                          <strong className="text-slate-700 font-semibold">Ubicación:</strong> {rep.locationArea}
                        </span>
                        <span>•</span>
                        <span>
                          <strong className="text-slate-700 font-semibold">Peligro Potencial:</strong> {rep.potentialConsequence}
                        </span>
                      </div>

                      {/* Soporte fotográfico si proviene de reporte móvil QR */}
                      {rep.photoUrl && (
                        <div className="pt-0.5">
                          <div className="inline-flex items-center gap-2 p-1.5 bg-slate-50 border border-slate-200 rounded-lg">
                            <img
                              src={rep.photoUrl}
                              alt="Foto soporte"
                              className="w-10 h-10 object-cover rounded-md border border-slate-300"
                            />
                            <span className="text-[10px] text-slate-500">
                              Evidencia fotográfica capturada desde canal móvil
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* SECCIONES PLEGABLES (Acordeones limpios y compactos) */}
                    <div className="space-y-2 pt-1 border-t border-slate-100">

                      {/* 1. SECCIÓN PLEGABLE: GESTIÓN DE PELIGRO (GTC 45) */}
                      <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                        <button
                          type="button"
                          onClick={() => toggleReportSection(rep.id, 'hazard')}
                          className={`w-full p-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${isHazardOpen ? 'bg-slate-50 border-b border-slate-200' : 'hover:bg-slate-50/80'
                            }`}
                        >
                          <div className="flex items-center gap-2">
                            <Layers className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                            <span className="font-bold text-xs text-slate-800">
                              Gestión de Peligro (GTC 45)
                            </span>
                            {rep.linkedHazardCode ? (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                ✓ {rep.linkedHazardCode}
                              </span>
                            ) : rep.ipevrActionType === 'NUEVO_PELIGRO_SOLICITADO' ? (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                Nuevo Solicitado
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                Acción Requerida
                              </span>
                            )}
                          </div>
                          {isHazardOpen ? (
                            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </button>

                        {isHazardOpen && (
                          <div className="p-3 text-xs bg-slate-50/40 space-y-2">
                            {rep.linkedHazardCode ? (
                              <div className="bg-emerald-50/80 p-2.5 rounded-lg border border-emerald-200 text-[11px] text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div>
                                  <strong className="text-emerald-800 flex items-center gap-1 font-bold">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    Peligro GTC 45 Asociado: {rep.linkedHazardCode}
                                  </strong>
                                  <span className="text-[11px] text-emerald-700 block mt-0.5">
                                    {rep.linkedHazardDescription || hazards.find(h => h.id === rep.linkedHazardId || h.code === rep.linkedHazardCode)?.hazardDescription || 'Peligro identificado en la Matriz IPEVR'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedProcess('ALL');
                                      setSelectedClass('ALL');
                                      setSelectedRiskLevel('ALL');
                                      setMatrixSearch(rep.linkedHazardCode || '');
                                      setActiveTab('MATRIX');
                                    }}
                                    className="text-[10px] font-bold text-emerald-800 hover:text-emerald-900 bg-emerald-100/70 hover:bg-emerald-200 px-2 py-1 rounded transition-colors whitespace-nowrap cursor-pointer"
                                  >
                                    Ver en Matriz →
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setLinkingUnsafeReport(rep);
                                      setSelectedHazardIdToLink(rep.linkedHazardId || hazards[0]?.id || '');
                                      setLinkingNotes('');
                                    }}
                                    className="text-[10px] font-semibold text-slate-500 hover:text-slate-800 bg-white border border-slate-200 px-2 py-1 rounded transition-colors cursor-pointer"
                                    title="Reasignar a otro peligro existente"
                                  >
                                    Reasignar
                                  </button>
                                </div>
                              </div>
                            ) : rep.ipevrActionType === 'NUEVO_PELIGRO_SOLICITADO' ? (
                              <div className="bg-purple-50 p-2.5 rounded-lg border border-purple-200 text-[11px] text-purple-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <span className="flex items-center gap-1 font-semibold text-purple-800">
                                  <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                                  Solicitud de Identificación de Nuevo Peligro en Trámite
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setHActivity(`Control preventivo derivado de ${rep.consecutive}`);
                                    setHTask(rep.description);
                                    setHDesc(rep.description);
                                    setHZone(rep.locationArea);
                                    setIsHazardModalOpen(true);
                                  }}
                                  className="text-[10px] font-bold text-purple-800 bg-purple-100 hover:bg-purple-200 px-2.5 py-1 rounded transition-colors shrink-0 cursor-pointer"
                                >
                                  + Evaluar en Matriz GTC 45 →
                                </button>
                              </div>
                            ) : (
                              <div className="bg-amber-50/70 p-2.5 rounded-lg border border-amber-200 text-[11px] text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="text-amber-800 font-medium">
                                  <strong className="block text-amber-900">Gestión de Peligro Requerida:</strong>
                                  Definir si corresponde a un peligro existente o requiere identificar uno nuevo en la matriz.
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setLinkingUnsafeReport(rep);
                                      setSelectedHazardIdToLink(hazards[0]?.id || '');
                                      setLinkingNotes('');
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-[11px] font-bold transition-all shadow-sm flex items-center gap-1 cursor-pointer"
                                    title="Vincular este reporte a un peligro ya evaluado en la Matriz GTC 45"
                                  >
                                    <Layers className="w-3 h-3" />
                                    Vincular a Peligro Existente
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      requestNewHazardFromUnsafeReport(rep.id, `Solicitud de nuevo peligro derivada del reporte ${rep.consecutive}: ${rep.description}`);
                                      setHActivity(`Control preventivo derivado de ${rep.consecutive}`);
                                      setHTask(rep.description);
                                      setHDesc(rep.description);
                                      setHZone(rep.locationArea);
                                      setIsHazardModalOpen(true);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-bold transition-all shadow-sm flex items-center gap-1 cursor-pointer"
                                    title="Registrar solicitud de nuevo peligro y abrir formulario de identificación GTC 45"
                                  >
                                    <Plus className="w-3 h-3" />
                                    Solicitar Nuevo Peligro
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* 2. SECCIÓN PLEGABLE: CONCEPTO COPASST Y PLAN DE ACCIÓN */}
                      <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                        <button
                          type="button"
                          onClick={() => toggleReportSection(rep.id, 'copasst')}
                          className={`w-full p-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${isCopasstOpen ? 'bg-slate-50 border-b border-slate-200' : 'hover:bg-slate-50/80'
                            }`}
                        >
                          <div className="flex items-center gap-2">
                            <Users className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                            <span className="font-bold text-xs text-slate-800">
                              Concepto COPASST y Plan de Acción
                            </span>
                            {rep.copasstConcept ? (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                                ✓ Emitido
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-slate-100 text-slate-500">
                                Pendiente
                              </span>
                            )}
                          </div>
                          {isCopasstOpen ? (
                            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </button>

                        {isCopasstOpen && (
                          <div className="p-3 text-xs bg-slate-50/40 space-y-2.5">
                            {rep.copasstConcept ? (
                              <div className="bg-white p-2.5 rounded-lg border border-teal-200 text-[11px] text-slate-700">
                                <strong className="block text-teal-900 font-bold mb-0.5">Concepto del COPASST / Vigía SST:</strong>
                                <p className="leading-relaxed">{rep.copasstConcept}</p>
                              </div>
                            ) : (
                              <p className="text-[11px] text-slate-500 italic">
                                Pendiente revisión y emisión de concepto por el COPASST / Vigía SST.
                              </p>
                            )}

                            {rep.actionPlanDescription ? (
                              <div className="bg-white p-2.5 rounded-lg border border-slate-200 text-[11px] text-slate-700 space-y-1">
                                <strong className="block text-slate-900 font-bold">Plan de Acción:</strong>
                                <p className="leading-relaxed">{rep.actionPlanDescription}</p>
                                <div className="pt-1 text-[10px] text-slate-500 border-t border-slate-100 flex flex-wrap gap-2">
                                  <span>Responsable: <strong className="text-slate-700">{rep.assignedResponsible}</strong></span>
                                  <span>•</span>
                                  <span>Meta: <strong className="text-slate-700">{rep.targetClosureDate}</strong></span>
                                </div>
                              </div>
                            ) : (
                              <p className="text-[11px] text-slate-500 italic">
                                Plan de acción pendiente de formalización.
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* 3. SECCIÓN PLEGABLE: CIERRE EFECTIVO Y EVIDENCIAS */}
                      <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                        <button
                          type="button"
                          onClick={() => toggleReportSection(rep.id, 'closure')}
                          className={`w-full p-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${isClosureOpen ? 'bg-slate-50 border-b border-slate-200' : 'hover:bg-slate-50/80'
                            }`}
                        >
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${isClosed ? 'text-emerald-600' : 'text-slate-400'}`} />
                            <span className="font-bold text-xs text-slate-800">
                              Cierre Efectivo y Evidencias
                            </span>
                            {isClosed ? (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                ✓ Cerrado {rep.closedDate || ''}
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                Pendiente Cierre
                              </span>
                            )}
                          </div>
                          {isClosureOpen ? (
                            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </button>

                        {isClosureOpen && (
                          <div className="p-3 text-xs bg-slate-50/40 space-y-2.5">
                            {isClosed ? (
                              <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-200 text-xs space-y-2 text-emerald-950">
                                <div>
                                  <span className="text-[10px] font-bold text-emerald-900 uppercase tracking-wider block">
                                    Análisis Técnico de Causalidad & Intervención Realizada:
                                  </span>
                                  <p className="text-emerald-900 text-[11px] leading-relaxed font-medium mt-1 bg-white p-2.5 rounded-lg border border-emerald-200">
                                    {rep.closureAnalysis || rep.actionPlanDescription || 'Cierre técnico validado en campo con solución definitiva.'}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-emerald-800 pt-0.5">
                                  <div>
                                    <span className="font-bold">Validado por:</span> {rep.closureVerifiedBy || 'Líder SG-SST y Presidente COPASST'}
                                  </div>
                                  {rep.copasstActaNumber && (
                                    <div>
                                      <span className="font-bold">Acta Soporte:</span> {rep.copasstActaNumber}
                                    </div>
                                  )}
                                </div>

                                {/* Evidencia Fotográfica / Documento Soporte */}
                                {rep.closureEvidenceUrl && (
                                  <div className="pt-1.5 border-t border-emerald-200/70">
                                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block mb-1">
                                      Evidencia de Cierre Cargada:
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setPreviewEvidenceModal({
                                        url: rep.closureEvidenceUrl!,
                                        title: `Evidencia de Cierre - ${rep.consecutive}`
                                      })}
                                      className="inline-flex items-center gap-2.5 p-2 bg-white hover:bg-emerald-100/60 border border-emerald-300 rounded-lg text-emerald-900 transition-all text-left shadow-2xs group cursor-pointer"
                                      title="Haga clic para ampliar la fotografía de evidencia"
                                    >
                                      <img
                                        src={rep.closureEvidenceUrl}
                                        alt="Evidencia de Cierre"
                                        className="w-12 h-12 object-cover rounded-md border border-emerald-400 group-hover:scale-105 transition-transform"
                                      />
                                      <div>
                                        <span className="text-[11px] font-bold block flex items-center gap-1 text-emerald-900">
                                          <Eye className="w-3.5 h-3.5 text-emerald-700" /> Ver Evidencia de Cierre
                                        </span>
                                        <span className="text-[10px] text-slate-500 block">
                                          {rep.closureEvidenceName || 'Fotografía de intervención verificada'}
                                        </span>
                                      </div>
                                    </button>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
                                <p className="text-[11px] text-slate-600">
                                  Este reporte aún no cuenta con cierre formal verificado en campo. Utilice el botón <strong>&ldquo;Cerrar Reporte&rdquo;</strong> en la parte inferior de la tarjeta para registrar el análisis y adjuntar evidencias.
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                    </div>

                    {/* Card Footer: Acciones y expandir/contraer */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => toggleAllReportSections(rep.id)}
                        className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                      >
                        {allOpen ? 'Contraer todo' : 'Expandir todo'}
                      </button>

                      <div>
                        {isClosed ? (
                          <button
                            type="button"
                            onClick={() => {
                              setClosingReport(rep);
                              setClosureAnalysis(rep.closureAnalysis || rep.actionPlanDescription || '');
                              setClosureVerifiedBy(rep.closureVerifiedBy || defaultSstLeader);
                              setClosureActaNumber(rep.copasstActaNumber || '');
                              setClosureDate(rep.closedDate || new Date().toISOString().substring(0, 10));
                              setClosureEvidenceUrl(rep.closureEvidenceUrl || '');
                              setClosureEvidenceName(rep.closureEvidenceName || '');
                            }}
                            className="text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 underline cursor-pointer"
                            title="Actualizar el análisis o cambiar la evidencia del cierre"
                          >
                            Actualizar Cierre / Evidencia
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setClosingReport(rep);
                              setClosureAnalysis('');
                              setClosureVerifiedBy(defaultSstLeader);
                              setClosureActaNumber(rep.copasstActaNumber || `Acta COPASST Ordinaria No. ${new Date().getMonth() + 1}-2026`);
                              setClosureDate(new Date().toISOString().substring(0, 10));
                              setClosureEvidenceUrl('');
                              setClosureEvidenceName('');
                            }}
                            className="px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Cerrar Reporte
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: ACTUALIZACIONES DE LA MATRIZ - ESTÁNDAR 4.1.2 */}
      {/* ============================================================== */}
      {activeTab === 'REVISIONS' && (
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-xl border border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Historial de Actualizaciones Obligatorias de la Matriz (Estándar 4.1.2)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Actualizaciones obligatorias desencadenadas por: Accidentes graves/mortales (Res. 1401), Cambios MOC (2.8.1) o Revisión anual obligatoria.
              </p>
            </div>
            <button
              onClick={() => setIsRevisionModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Registrar Actualización Matriz</span>
            </button>
          </div>

          <div className="space-y-3">
            {revisionLogs.map((rev) => (
              <div key={rev.id} className="glass-card rounded-xl p-4 border border-slate-300 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-300">
                      {rev.revisionCode}
                    </span>
                    <span className="text-xs font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                      {rev.triggerType.replace(/_/g, ' ')}
                    </span>
                    <span className="text-xs text-slate-500">Fecha: {rev.revisionDate}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    ✓ Aprobada con COPASST
                  </span>
                </div>

                <p className="text-xs text-slate-800 leading-relaxed font-medium">
                  {rev.triggerDescription}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px] bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-slate-700">
                  <div>
                    <strong>Peligros Modificados:</strong> +{rev.hazardsAddedCount} nuevos / {rev.hazardsModifiedCount} ajustados
                  </div>
                  <div>
                    <strong>Soporte COPASST:</strong> {rev.copasstActaRef}
                  </div>
                  <div>
                    <strong>Líder SST:</strong> {rev.participants.sstLeaderName}
                  </div>
                </div>

                <div className="text-[11px] text-slate-600 italic">
                  <strong>Conclusiones:</strong> {rev.generalConclusions}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 4: RIESGO QUÍMICO Y SGA - ESTÁNDAR 4.1.3 */}
      {/* ============================================================== */}
      {activeTab === 'CHEMICALS_SGA' && (
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-xl border border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Inventario Químico bajo Sistema Globalmente Armonizado (SGA)
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                  Estándar 4.1.3 (Decreto 1496 de 2018)
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Clasificación de peligros químicos, control estricto de sustancias cancerígenas (IARC), fichas FDS de 16 secciones y compatibilidad ONU.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleExportChemicalsExcel}
                disabled={isExportingChemicals}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs transition-all shadow-sm cursor-pointer disabled:opacity-50"
                title="Descargar inventario oficial de sustancias químicas en Excel formulado (.xlsx)"
              >
                <Download className={`w-3.5 h-3.5 ${isExportingChemicals ? 'animate-bounce' : ''}`} />
                <span>{isExportingChemicals ? 'Generando Excel...' : 'Descargar Inventario Excel'}</span>
              </button>
              <button
                onClick={() => {
                  setEditingChemicalId(null);
                  setChemName('');
                  setChemSupplier('');
                  setChemChemicalName('');
                  setChemCas('');
                  setChemPictograms(['GHS02_INFLAMABLE', 'GHS07_IRRITACION_NOCIVO']);
                  setChemFdsFileName('');
                  setChemFdsFileSize('');
                  setChemFdsFileData('');
                  setIsChemicalModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs transition-all shadow-sm cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Registrar Sustancia SGA</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {chemicals.map((chem) => {
              const isCarcinogen = chem.iarcCategory !== 'NO_APLICA' && chem.iarcCategory !== 'GRUPO_3_NO_CLASIFICABLE';

              return (
                <div key={chem.id} className="glass-card rounded-xl p-4 border border-slate-300 space-y-3">
                  <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                          {chem.internalCode}
                        </span>
                        <h3 className="text-xs font-bold text-slate-900">{chem.commercialName}</h3>
                      </div>
                      <span className="text-[11px] text-slate-500 block mt-0.5">
                        Nombre químico: {chem.chemicalName} • CAS: <strong>{chem.casNumber}</strong>
                      </span>
                      <span className="text-[11px] text-slate-700 block mt-1 flex items-center gap-1.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded bg-orange-50 text-orange-800 font-bold text-[10px] border border-orange-200">
                          Proveedor / Fabricante:
                        </span>
                        <strong className="text-slate-900">{chem.manufacturerOrSupplier || 'No especificado'}</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingChemicalId(chem.id);
                          setChemName(chem.commercialName);
                          setChemSupplier(chem.manufacturerOrSupplier || '');
                          setChemChemicalName(chem.chemicalName);
                          setChemCas(chem.casNumber);
                          setChemStock(chem.currentStock);
                          setChemUnit(chem.stockUnit);
                          setChemSignal(chem.signalWord === 'PELIGRO' ? 'PELIGRO' : 'ATENCION');
                          setChemLocation(chem.storageLocation);
                          setChemIarc(chem.iarcCategory);
                          setChemPictograms(chem.pictograms || ['GHS02_INFLAMABLE']);
                          setChemFdsFileName(chem.fdsFileName || '');
                          setChemFdsFileSize(chem.fdsFileSize || '');
                          setChemFdsFileData(chem.fdsFileData || '');
                          setIsChemicalModalOpen(true);
                        }}
                        className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 font-bold text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                        title="Editar datos del producto químico y proveedor"
                      >
                        <Edit className="w-3 h-3 text-slate-500" />
                        <span>Editar</span>
                      </button>
                      <span className={`px-2 py-0.5 text-[10px] font-black rounded border ${chem.signalWord === 'PELIGRO' ? 'bg-rose-50 text-rose-700 border-rose-300' : 'bg-amber-50 text-amber-700 border-amber-300'
                        }`}>
                        {chem.signalWord}
                      </span>
                    </div>
                  </div>

                  {/* Carcinogen Alert if applicable */}
                  {isCarcinogen && (
                    <div className="bg-rose-50 border border-rose-200 p-2.5 rounded-lg text-xs text-rose-900 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>
                        <strong>Sustancia Cancerígena Prioritaria:</strong> Clasificación IARC {chem.iarcCategory.replace(/_/g, ' ')}. Requiere vigilancia médica y EPP especial.
                      </span>
                    </div>
                  )}

                  {/* Stock & Storage */}
                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-slate-700">
                    <div>
                      <strong>Proveedor:</strong> {chem.manufacturerOrSupplier || 'No especificado'}
                    </div>
                    <div>
                      <strong>Stock Actual:</strong> {chem.currentStock} {chem.stockUnit}
                    </div>
                    <div>
                      <strong>Ubicación:</strong> {chem.storageLocation}
                    </div>
                    <div>
                      <strong>Clase ONU:</strong> {chem.unClass.replace(/_/g, ' ')}
                    </div>
                    <div className="col-span-2">
                      <strong>FDS 16 Sec:</strong> <span className="text-emerald-700 font-bold">Vigente ({chem.fdsRevisionDate})</span>
                    </div>
                  </div>

                  {/* Pictograms SGA Oficiales */}
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                      Pictogramas SGA Oficiales (Resolución 773/2021)
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {chem.pictograms.map(pic => (
                        <SgaPictogramCard key={pic} pictogram={pic} compact />
                      ))}
                    </div>
                  </div>

                  {/* Ficha de Datos de Seguridad (FDS 16 Secciones) */}
                  <div className="p-3 bg-slate-50/90 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-orange-600" />
                        <span>Ficha de Datos de Seguridad (FDS 16 Secciones)</span>
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {chem.fdsStatus === 'VIGENTE_16_SECCIONES' ? 'Vigente (Ciclo 5 Años)' : 'Por Actualizar'}
                      </span>
                    </div>

                    {chem.fdsFileName ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-white border border-slate-200 shadow-2xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200">
                            <FileCheck className="w-4 h-4" />
                          </div>
                          <div className="truncate">
                            <span className="font-bold text-slate-900 block truncate text-xs">{chem.fdsFileName}</span>
                            <span className="text-[10px] text-slate-500 font-medium">
                              {chem.fdsFileSize || 'Documento FDS'} • Rev: {chem.fdsRevisionDate}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDownloadFds(chem)}
                            className="px-2.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                            title="Descargar Ficha de Datos de Seguridad"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Descargar FDS</span>
                          </button>
                          <label className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors" title="Cargar nueva versión del PDF">
                            <Upload className="w-3.5 h-3.5 text-slate-600" />
                            <span>Reemplazar</span>
                            <input
                              type="file"
                              accept=".pdf,.doc,.docx"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleUploadFds(chem.id, f);
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    ) : (
                      <label className="flex items-center justify-between p-3 border-2 border-dashed border-orange-300 hover:border-orange-500 bg-white rounded-xl cursor-pointer transition-all group">
                        <div className="flex items-center gap-2.5">
                          <Upload className="w-5 h-5 text-orange-600 group-hover:scale-110 transition-transform" />
                          <div>
                            <span className="text-xs font-bold text-slate-900 block group-hover:text-orange-700">
                              Cargar FDS del producto químico (PDF)
                            </span>
                            <span className="text-[10px] text-slate-400 block">
                              Formato de 16 secciones obligatorio según Decreto 1496 de 2018
                            </span>
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-orange-700 bg-orange-50 px-2.5 py-1 rounded-lg border border-orange-200 shrink-0">
                          Adjuntar FDS +
                        </span>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadFds(chem.id, f);
                          }}
                        />
                      </label>
                    )}
                  </div>

                  {/* Hazard Statements */}
                  <div className="text-[11px] space-y-1 text-slate-700">
                    <strong className="block text-slate-800">Frases H (Indicaciones de Peligro):</strong>
                    {chem.hazardStatementsH.slice(0, 2).map((h, i) => (
                      <div key={i} className="text-rose-700">• {h}</div>
                    ))}
                  </div>

                  {/* Required PPE */}
                  <div className="text-[11px] text-slate-600 bg-teal-50 p-2 rounded border border-teal-200">
                    <strong className="text-teal-900">EPP Obligatorio:</strong> {chem.requiredEpp.join(', ')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 5: HIGIENE OCUPACIONAL Y MEDICIONES AMBIENTALES - ESTÁNDAR 4.1.4 */}
      {/* ============================================================== */}
      {activeTab === 'HYGIENE' && (
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-xl border border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Monitoreo Ambiental Cuantitativo e Higiene Industrial
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                  Estándar 4.1.4 (Decreto 1072 Art. 2.2.4.6.24)
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Evaluaciones de ruido, iluminación y agentes químicos con calibración ONAC, TLV normativos y conceptos higiénicos vinculantes.
              </p>
            </div>
            <button
              onClick={() => setIsHygieneModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Registrar Monitoreo Higiénico</span>
            </button>
          </div>

          <div className="space-y-4">
            {hygieneMeasurements.map((m) => {
              const isSuperado = m.riskLevel === 'CRITICO_SUPERA_TLV';

              return (
                <div key={m.id} className="glass-card rounded-xl p-4 border border-slate-300 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                          {m.reportCode}
                        </span>
                        <h3 className="text-xs font-bold text-slate-900">{m.agentType.replace(/_/g, ' ')}</h3>
                        <span className="text-xs text-slate-500">({m.measurementDate})</span>
                      </div>
                      <span className="text-[11px] text-slate-600 block mt-0.5">
                        Área: <strong>{m.assessedArea}</strong> • Puesto Evaluado: <strong>{m.assessedJobPosition}</strong> ({m.exposedWorkersCount} trabajadores expuestos)
                      </span>
                    </div>

                    <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${isSuperado ? 'bg-rose-50 text-rose-700 border-rose-300' : 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      }`}>
                      {isSuperado ? '⚠️ SUPERA LÍMITE PERMISIBLE (TLV)' : '✓ CUMPLE LÍMITE PERMISIBLE'}
                    </span>
                  </div>

                  {/* Quantitative Values */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Valor Medido:</span>
                      <span className="font-mono text-base font-black text-slate-900">{m.measuredValue} {m.measurementUnit}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Límite Normativo (TLV):</span>
                      <span className="font-mono text-base font-bold text-slate-700">{m.regulatoryPermissibleLimitTlv} {m.measurementUnit}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Certificado ONAC:</span>
                      <span className="font-mono text-xs font-semibold text-teal-700">{m.onacCertificateNumber}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Laboratorio Acreditado:</span>
                      <span className="text-[11px] text-slate-700 font-medium">{m.accreditedLaboratoryName}</span>
                    </div>
                  </div>

                  {/* Technical Concept */}
                  <div className="text-xs space-y-1.5">
                    <p className="text-slate-800 leading-relaxed font-medium">
                      <strong>Concepto Técnico del Higienista:</strong> {m.technicalInterpretation}
                    </p>

                    {m.engineeringRecommendations.length > 0 && (
                      <div className="text-[11px] text-teal-800 bg-teal-50 p-2.5 rounded-lg border border-teal-200">
                        <strong>Recomendaciones de Ingeniería:</strong>
                        <ul className="list-disc list-inside mt-0.5 space-y-0.5">
                          {m.engineeringRecommendations.map((rec, i) => (
                            <li key={i}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Archived Report / Download Section */}
                  <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 -mx-4 -mb-4 p-3.5 rounded-b-xl">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-orange-100 border border-orange-200 text-orange-700 flex items-center justify-center shrink-0 shadow-2xs">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {m.attachedReportFileName || `INFORME_${m.reportCode}.pdf`}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-white text-slate-700 border border-slate-200 shadow-2xs">
                            {m.attachedReportFileSize || '2.5 MB'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 shadow-2xs">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Archivado para Descarga
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 block truncate mt-0.5">
                          Custodia Obligatoria 20 Años (Dec. 1072 Art. 2.2.4.6.13) • Radicado: <strong className="font-mono text-slate-700">{m.reportCode}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownloadHygieneReport(m)}
                        className="px-3.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer active:scale-95"
                        title="Descargar informe oficial de la medición"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Descargar Informe</span>
                      </button>

                      <label
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold text-xs flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                        title="Cargar o reemplazar el archivo del informe técnico"
                      >
                        <Upload className="w-3.5 h-3.5 text-slate-500" />
                        <span>{m.attachedReportFileUrl ? 'Reemplazar' : 'Cargar'}</span>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx,.xls,.xlsx,image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleUploadFileToMeasurement(m.id, file);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 6: MEDIDAS DE PREVENCIÓN Y CONTROL - ESTÁNDARES 4.2.1 Y 4.2.2 */}
      {/* ============================================================== */}
      {activeTab === 'PREVENTION_CONTROLS' && (
        <div className="space-y-4">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-black text-slate-900">
                  Medidas de Prevención y Control y Verificación de Aplicación (Estándares 4.2.1 y 4.2.2)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-800 border border-orange-200">
                  Decreto 1072 Art. 2.2.4.6.24 • Res. 0312 de 2019
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Jerarquía de controles (Eliminación, Sustitución, Controles de Ingeniería, Controles Administrativos y EPP) vinculada directamente a cada peligro identificado en la Matriz IPEVR y verificación de su aplicación por parte de los trabajadores.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('MATRIX')}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 cursor-pointer"
              >
                Ver Hoja Completa GTC 45
              </button>
              <button
                type="button"
                onClick={() => handleOpenCreateHazard()}
                className="px-3.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Nuevo Peligro y Controles</span>
              </button>
            </div>
          </div>

          {/* KPIs de Jerarquía de Controles (4.2.1) y Verificación en Campo (4.2.2) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Peligros con Controles (4.2.1)</span>
              <div className="text-2xl font-black text-slate-900 mt-0.5">{hazards.length}</div>
              <span className="text-[11px] text-slate-500">En Matriz IPEVR activa</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Verificados en Campo (4.2.2)</span>
              <div className="text-2xl font-black text-emerald-700 mt-0.5">
                {hazards.filter((h) => h.controlStatus === 'VERIFICADA' || !!h.residualEvaluation).length}
              </div>
              <span className="text-[11px] text-emerald-700 font-semibold">Aplicación comprobada</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Controles Implementados</span>
              <div className="text-2xl font-black text-teal-700 mt-0.5">
                {hazards.filter((h) => h.controlStatus === 'IMPLEMENTADA' || h.controlStatus === 'VERIFICADA').length}
              </div>
              <span className="text-[11px] text-slate-500">Fuente, medio e individuo</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">En Ejecución / Pendientes</span>
              <div className="text-2xl font-black text-amber-600 mt-0.5">
                {hazards.filter((h) => h.controlStatus !== 'VERIFICADA').length}
              </div>
              <span className="text-[11px] text-slate-500">Requieren verificación 4.2.2</span>
            </div>
          </div>

          {/* Tabla de Jerarquía de Controles (4.2.1) y Verificación de Aplicación (4.2.2) por Peligro */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase text-[10px]">
                  <tr>
                    <th className="p-3">Código / Proceso</th>
                    <th className="p-3">Peligro Identificado</th>
                    <th className="p-3">Controles Existentes (Fuente / Medio / Individuo)</th>
                    <th className="p-3">Jerarquía de Intervención (Estándar 4.2.1)</th>
                    <th className="p-3">Verificación Trabajadores (Estándar 4.2.2)</th>
                    <th className="p-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {hazards.map((h) => {
                    const isVerified = h.controlStatus === 'VERIFICADA' || !!h.residualEvaluation;
                    return (
                      <tr key={h.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3 align-top">
                          <span className="font-mono font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                            {h.code}
                          </span>
                          <div className="font-bold text-slate-900 mt-1">{h.process}</div>
                          <div className="text-[11px] text-slate-500">{h.zone || h.activity}</div>
                        </td>
                        <td className="p-3 align-top max-w-xs">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                            {h.classificationLabel || h.classification}
                          </span>
                          <div className="font-semibold text-slate-900 mt-1">{h.hazardDescription}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Riesgo Inicial: <strong>Nivel {h.riskInterpretation} ({h.riskLevel})</strong>
                          </div>
                        </td>
                        <td className="p-3 align-top space-y-1 text-[11px] max-w-xs">
                          <div><strong>Fuente:</strong> {h.existingControls.source || 'Ninguno'}</div>
                          <div><strong>Medio:</strong> {h.existingControls.medium || 'Ninguno'}</div>
                          <div><strong>Individuo:</strong> {h.existingControls.worker || 'Ninguno'}</div>
                        </td>
                        <td className="p-3 align-top space-y-1 text-[11px] max-w-sm">
                          {h.interventionMeasures.elimination && h.interventionMeasures.elimination !== 'No aplica' && (
                            <div><span className="font-bold text-rose-700">1. Eliminación:</span> {h.interventionMeasures.elimination}</div>
                          )}
                          {h.interventionMeasures.substitution && h.interventionMeasures.substitution !== 'No aplica' && (
                            <div><span className="font-bold text-purple-700">2. Sustitución:</span> {h.interventionMeasures.substitution}</div>
                          )}
                          <div><span className="font-bold text-teal-700">3. Ingeniería:</span> {h.interventionMeasures.engineeringControls || 'N/A'}</div>
                          <div><span className="font-bold text-amber-700">4. Administrativos:</span> {h.interventionMeasures.administrativeControls || 'N/A'}</div>
                          <div><span className="font-bold text-emerald-700">5. EPP:</span> {h.interventionMeasures.epp || 'N/A'}</div>
                        </td>
                        <td className="p-3 align-top">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                              isVerified
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : h.controlStatus === 'IMPLEMENTADA'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {isVerified ? '✓ Verificado en Campo (4.2.2)' : h.controlStatus === 'IMPLEMENTADA' ? 'Implementado' : 'En Ejecución'}
                          </span>
                          {h.residualEvaluation && (
                            <div className="text-[10px] text-emerald-700 font-semibold mt-1">
                              Riesgo Residual: Nivel {h.residualEvaluation.riskInterpretation} ({h.residualEvaluation.riskLevel})
                            </div>
                          )}
                        </td>
                        <td className="p-3 align-top text-right">
                          <div className="flex flex-col items-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                handleOpenHazardActionsModal(h, 'MEASURES');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 font-bold text-[11px] cursor-pointer"
                            >
                              Gestionar Controles (4.2.1)
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickVerifyControls(h)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] cursor-pointer"
                            >
                              Verificar Aplicación (4.2.2)
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 7: PROCEDIMIENTO OFICIAL PR-SGSST-PEL-001 (18 SECCIONES) */}
      {/* ============================================================== */}
      {activeTab === 'PROCEDURE' && (
        <div className="space-y-4">
          <div className="glass-card p-5 rounded-2xl border border-slate-300 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-bold text-orange-700 uppercase tracking-wider block">
                  Procedimiento Institucional Normativo
                </span>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">
                  {procedure.code}: {procedure.title}
                </h2>
                <span className="text-xs text-slate-500 block mt-0.5">
                  Versión {procedure.version} • Fecha de Aprobación: {procedure.approvalDate} • Conservación Legal: 20 Años (Decreto 1072 Art. 2.2.4.6.13)
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-300"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir</span>
                </button>
                <button
                  onClick={registerHazardsInRepository}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-sm"
                >
                  <FolderArchive className="w-3.5 h-3.5" />
                  <span>{procedure.archivedTo20YearsRepository ? '✓ Archivado a 20 Años' : 'Archivar a 20 Años'}</span>
                </button>
              </div>
            </div>

          </div>

          {/* 18 Sections View & Live Editor */}
          <div className="space-y-3">
            {procedure.sections.map((sec) => {
              const isEditing = editingSectionId === sec.id;

              return (
                <div key={sec.id} className="glass-card rounded-xl p-4 border border-slate-300 space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-bold text-slate-900">{sec.title}</h3>
                      {sec.isCustomized && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          Personalizado
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-teal-700 font-medium">{sec.legalBasis}</span>
                      {isEditing ? (
                        <button
                          onClick={() => handleSaveSection(sec.id)}
                          className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold"
                        >
                          Guardar
                        </button>
                      ) : (
                        <button
                          onClick={() => handleStartEditSection(sec.id, sec.content)}
                          className="p-1 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                          title="Editar texto"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {sec.isCustomized && (
                        <button
                          onClick={() => resetHazardsProcedureSectionToDefault(sec.id)}
                          className="p-1 rounded text-amber-600 hover:text-amber-800 hover:bg-amber-50"
                          title="Restablecer original"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditing ? (
                    <textarea
                      rows={5}
                      value={sectionContentDraft}
                      onChange={(e) => setSectionContentDraft(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300 font-sans focus:outline-none focus:ring-1 focus:ring-orange-500"
                    />
                  ) : (
                    <p className="text-xs text-slate-700 leading-relaxed text-justify">
                      {sec.content}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <DocumentEndSignatures
            documentTitle={procedure.code}
            signers={[
              {
                key: 'emp',
                roleTitle: '1. Representante Legal',
                name: procedure.digitalSignatures.employer.name,
                subtitle: procedure.digitalSignatures.employer.role,
                docKey: `haz_proc_emp_${organization?.nit || 'default'}`,
                onSigned: () => approveHazardsProcedure('employer')
              },
              {
                key: 'sst',
                roleTitle: '2. Responsable del SG-SST',
                name: procedure.digitalSignatures.sstLeader.name,
                subtitle: procedure.digitalSignatures.sstLeader.license,
                docKey: `haz_proc_sst_${organization?.nit || 'default'}`,
                onSigned: () => approveHazardsProcedure('sstLeader')
              },
              {
                key: 'cop',
                roleTitle: '3. Presidente del COPASST',
                name: procedure.digitalSignatures.copasstPresident.name,
                subtitle: procedure.digitalSignatures.copasstPresident.role,
                docKey: `haz_proc_cop_${organization?.nit || 'default'}`,
                onSigned: () => approveHazardsProcedure('copasstPresident')
              }
            ]}
          />
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: IDENTIFICAR / EDITAR PELIGRO GTC 45 (4 PILARES) */}
      {/* ============================================================== */}
      {isHazardModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-5 space-y-4 shadow-2xl max-h-[94vh] overflow-y-auto border border-slate-300">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-orange-600" />
                  {editingHazardId ? `Editar Peligro ${hCode}` : 'Identificar Nuevo Peligro'}
                </h2>
                <span className="text-[11px] text-slate-500">
                  Decreto 1072 de 2015 Art. 2.2.4.6.15 y 2.2.4.6.24 • Resolución 0312 de 2019 Estándar 4.1.1
                </span>
              </div>
              <button
                onClick={() => setIsHazardModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Navigation Tabs */}
            <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setHazardModalActiveTab('IDENT')}
                className={`flex-1 py-1.5 px-2.5 rounded-lg transition-all text-center ${hazardModalActiveTab === 'IDENT' ? 'bg-white text-orange-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                1. Identificación y Expuestos
              </button>
              <button
                type="button"
                onClick={() => setHazardModalActiveTab('CONTROLS')}
                className={`flex-1 py-1.5 px-2.5 rounded-lg transition-all text-center ${hazardModalActiveTab === 'CONTROLS' ? 'bg-white text-orange-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                2. Controles Existentes
              </button>
              <button
                type="button"
                onClick={() => setHazardModalActiveTab('EVAL')}
                className={`flex-1 py-1.5 px-2.5 rounded-lg transition-all text-center ${hazardModalActiveTab === 'EVAL' ? 'bg-white text-orange-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                3. Evaluación Inicial GTC 45
              </button>
              <button
                type="button"
                onClick={() => setHazardModalActiveTab('MEASURES')}
                className={`flex-1 py-1.5 px-2.5 rounded-lg transition-all text-center ${hazardModalActiveTab === 'MEASURES' ? 'bg-white text-orange-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                4. Medidas Propuestas
              </button>
            </div>

            <form onSubmit={handleSaveHazard} className="space-y-4 text-xs">
              {/* TAB 1: DATOS DE IDENTIFICACIÓN Y EXPUESTOS */}
              {hazardModalActiveTab === 'IDENT' && (
                <div className="space-y-3.5">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="font-bold text-slate-800 block text-xs">
                        Localización y Contexto Operativo (Áreas / Procesos de la Organización):
                      </span>
                      <button
                        type="button"
                        onClick={() => handleApplySuggestedHazardForArea(hProcess, true)}
                        className="text-[10px] font-bold text-orange-700 hover:text-orange-800 bg-orange-50 hover:bg-orange-100 border border-orange-200 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all cursor-pointer"
                        title="Sugiere un peligro técnico GTC 45 coherente con el Área/Proceso seleccionado y la Actividad Económica de la organización"
                      >
                        <Sparkles className="w-3 h-3 text-orange-600" />
                        <span>Sugerir Riesgo según Área y Actividad Económica</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Código Peligro:</label>
                        <input
                          type="text"
                          value={hCode}
                          onChange={(e) => setHCode(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 font-mono font-bold"
                          required
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Proceso / Área Definida:</label>
                        <select
                          value={hProcess}
                          onChange={(e) => {
                            const selectedArea = e.target.value;
                            setHProcess(selectedArea);
                            if (!editingHazardId) {
                              handleApplySuggestedHazardForArea(selectedArea, true);
                            } else {
                              const sedeName = organization.sites?.[0]?.name || characterization?.sites?.[0]?.nombre || 'Sede Principal';
                              setHZone(`${sedeName} — Área de ${selectedArea}`);
                            }
                          }}
                          className="w-full p-2 rounded-lg border border-slate-300 font-semibold bg-white"
                          required
                        >
                          {Array.from(
                            new Set([
                              ...(organization.areas || []),
                              ...(organization.processes || []).map(p => p.name),
                              ...(hProcess ? [hProcess] : [])
                            ].map(s => s?.trim()).filter(Boolean))
                          ).map(areaName => (
                            <option key={areaName} value={areaName}>
                              {areaName}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Zona o Lugar:</label>
                        <input
                          type="text"
                          value={hZone}
                          onChange={(e) => setHZone(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300"
                          placeholder="ej: Sede Principal — Área Operativa"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mt-3">
                      <div className="sm:col-span-2">
                        <label className="font-semibold text-slate-700 block mb-1">Actividad:</label>
                        <input
                          type="text"
                          value={hActivity}
                          onChange={(e) => setHActivity(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300"
                          placeholder="ej: Conducción en carretera"
                          required
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Tarea:</label>
                        <input
                          type="text"
                          value={hTask}
                          onChange={(e) => setHTask(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300"
                          placeholder="ej: Maniobra de acople y reversa"
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">¿Es Rutinaria?:</label>
                        <select
                          value={hIsRoutine ? 'SI' : 'NO'}
                          onChange={(e) => setHIsRoutine(e.target.value === 'SI')}
                          className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
                        >
                          <option value="SI">Sí - Rutinaria</option>
                          <option value="NO">No - No Rutinaria</option>
                        </select>
                      </div>
                    </div>

                    <div className="mt-3">
                      <label className="font-semibold text-slate-700 block mb-1">Cargo o Grupo Ocupacional Expuesto:</label>
                      <input
                        type="text"
                        value={hExposedRole}
                        onChange={(e) => setHExposedRole(e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300"
                        placeholder="ej: Conductores de Tractocamión, Mecánicos Diésel, Auxiliares de Bodega"
                      />
                    </div>
                  </div>

                  {/* Peligro, Clasificación y Efectos */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-3">
                    <span className="font-bold text-slate-800 block text-xs">
                      Descripción del Peligro y Efectos en Salud:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Clasificación GTC 45:</label>
                        <select
                          value={hClass}
                          onChange={(e) => setHClass(e.target.value as HazardClassificationType)}
                          className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
                        >
                          <option value="CONDICIONES_SEGURIDAD">Condiciones de Seguridad</option>
                          <option value="FISICO">Físico</option>
                          <option value="QUIMICO">Químico</option>
                          <option value="BIOMECANICO">Biomecánico</option>
                          <option value="PSICOSOCIAL">Psicosocial</option>
                          <option value="BIOLOGICO">Biológico</option>
                          <option value="FENOMENOS_NATURALES">Fenómenos Naturales</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="font-semibold text-slate-700 block mb-1">Descripción del Peligro:</label>
                        <input
                          type="text"
                          value={hDesc}
                          onChange={(e) => setHDesc(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300"
                          placeholder="Fuente generadora y condición peligrosa específica..."
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-semibold text-slate-700 block">Efectos Posibles sobre la Salud:</label>
                          <button
                            type="button"
                            onClick={() => handleSuggestCausesAndEffects(false)}
                            className="text-[10px] font-bold text-orange-700 hover:text-orange-800 bg-orange-50 hover:bg-orange-100 border border-orange-200 px-2 py-0.5 rounded flex items-center gap-1 transition-all cursor-pointer"
                            title="Sugerir efectos posibles sobre la salud y peor consecuencia a partir de la descripción del peligro"
                          >
                            <Sparkles className="w-3 h-3 text-orange-600" />
                            <span>Sugerir Efectos y Peor Consecuencia con IA</span>
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={hEffects}
                          onChange={(e) => setHEffects(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300"
                          placeholder="Lesiones, patologías, fracturas..."
                          required
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Peor Consecuencia Razonablemente Previsible:</label>
                        <textarea
                          rows={2}
                          value={hWorstConsequence}
                          onChange={(e) => setHWorstConsequence(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300"
                          placeholder="Fallecimiento, pérdida de capacidad laboral, amputación..."
                        />
                      </div>
                    </div>
                  </div>

                  {/* Personas Expuestas y Requisitos Legales */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="font-bold text-slate-800 block text-xs mb-2">
                      Población Expuesta y Requisitos Legales:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Trabajadores de Planta:</label>
                        <input
                          type="number"
                          min="0"
                          value={hPlantExp}
                          onChange={(e) => setHPlantExp(Number(e.target.value))}
                          className="w-full p-2 rounded-lg border border-slate-300"
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Contratistas / Temporales:</label>
                        <input
                          type="number"
                          min="0"
                          value={hContractorExp}
                          onChange={(e) => setHContractorExp(Number(e.target.value))}
                          className="w-full p-2 rounded-lg border border-slate-300"
                        />
                      </div>
                      <div className="bg-white p-2 rounded-lg border border-slate-200 flex flex-col justify-center text-center">
                        <span className="text-[10px] text-slate-500 font-semibold block">Total Personas Expuestas</span>
                        <span className="font-mono font-black text-slate-900 text-base">
                          {Number(hPlantExp) + Number(hContractorExp)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-slate-200">
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">¿Requisito Legal Específico?:</label>
                        <select
                          value={hHasLegalReq ? 'SI' : 'NO'}
                          onChange={(e) => setHHasLegalReq(e.target.value === 'SI')}
                          className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
                        >
                          <option value="SI">Sí - Aplica Norma Específica</option>
                          <option value="NO">No - Aplica Marco General</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="font-semibold text-slate-700 block mb-1">Norma o Requisito Legal Relacionado:</label>
                        <input
                          type="text"
                          value={hLegalReq}
                          onChange={(e) => setHLegalReq(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 font-medium text-slate-800 text-xs focus:ring-1 focus:ring-orange-500"
                          placeholder="ej: Ley 1503/11, Res. 40595/22 (PESV), Res. 2400/79"
                        />
                        <span className="text-[10px] text-slate-500 block mt-1">
                          Normativa aplicable según criterio técnico y legal del profesional.
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-slate-200">
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Evaluador y Licencia SST:</label>
                        <input
                          type="text"
                          value={hEvaluatorName}
                          onChange={(e) => setHEvaluatorName(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300"
                          placeholder="Nombre del evaluador"
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Licencia SST:</label>
                        <input
                          type="text"
                          value={hEvaluatorLicense}
                          onChange={(e) => setHEvaluatorLicense(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300"
                          placeholder="Lic. SST 4512-VALLE"
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Próxima Revisión Anual:</label>
                        <input
                          type="date"
                          value={hNextReviewDate}
                          onChange={(e) => setHNextReviewDate(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300"
                        />
                      </div>
                    </div>

                    <div className="mt-3">
                      <label className="font-semibold text-slate-700 block mb-1">Participación de los Trabajadores:</label>
                      <input
                        type="text"
                        value={hWorkerParticipation}
                        onChange={(e) => setHWorkerParticipation(e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300"
                        placeholder="ej: Consulta de campo con operarios y aval en Comité Paritario COPASST"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: CONTROLES EXISTENTES IMPLEMENTADOS (PILAR 3) */}
              {hazardModalActiveTab === 'CONTROLS' && (
                <div className="space-y-3.5">
                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900 flex items-start gap-2">
                    <Shield className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block font-bold">Definición de Controles Existentes:</strong>
                      <span>
                        Son los controles que la empresa <strong>ya tiene implementados en la realidad</strong> en la fuente, en el medio o en el individuo según la verificación directa del profesional. Estos controles determinan el Nivel de Deficiencia (ND) inicial.
                      </span>
                    </div>
                  </div>

                  {/* Control en la Fuente */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block"></span>
                        1. Control Existente en la Fuente:
                      </span>
                      <select
                        value={hSourceStatus}
                        onChange={(e) => setHSourceStatus(e.target.value as ControlImplementationStatus)}
                        className="p-1 rounded border border-slate-300 text-xs font-semibold bg-white"
                      >
                        <option value="IMPLEMENTADO_TOTAL">Implementado Total (100%)</option>
                        <option value="IMPLEMENTADO_PARCIAL">Implementado Parcial</option>
                        <option value="EN_PROCESO">En Proceso</option>
                        <option value="NO_IMPLEMENTADO">No Implementado / Sin Control</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      value={hSourceControl}
                      onChange={(e) => setHSourceControl(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-300"
                      placeholder="Mantenimiento de maquinaria, encapsulamiento, sensores, dispositivos de seguridad..."
                    />
                    <div>
                      <label className="text-[11px] text-slate-600 block mb-0.5">Evidencia Disponible de Implementación:</label>
                      <input
                        type="text"
                        value={hSourceEvidence}
                        onChange={(e) => setHSourceEvidence(e.target.value)}
                        className="w-full p-1.5 rounded-lg border border-slate-300 text-[11px]"
                        placeholder="ej: Hoja de vida de la máquina, orden de servicio No. 4022"
                      />
                    </div>
                  </div>

                  {/* Control en el Medio */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-blue-600 inline-block"></span>
                        2. Control Existente en el Medio:
                      </span>
                      <select
                        value={hMediumStatus}
                        onChange={(e) => setHMediumStatus(e.target.value as ControlImplementationStatus)}
                        className="p-1 rounded border border-slate-300 text-xs font-semibold bg-white"
                      >
                        <option value="IMPLEMENTADO_TOTAL">Implementado Total (100%)</option>
                        <option value="IMPLEMENTADO_PARCIAL">Implementado Parcial</option>
                        <option value="EN_PROCESO">En Proceso</option>
                        <option value="NO_IMPLEMENTADO">No Implementado / Sin Control</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      value={hMediumControl}
                      onChange={(e) => setHMediumControl(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-300"
                      placeholder="Ventilación natural/mecánica, señalización perimetral, pasillos despejados..."
                    />
                    <div>
                      <label className="text-[11px] text-slate-600 block mb-0.5">Evidencia Disponible de Implementación:</label>
                      <input
                        type="text"
                        value={hMediumEvidence}
                        onChange={(e) => setHMediumEvidence(e.target.value)}
                        className="w-full p-1.5 rounded-lg border border-slate-300 text-[11px]"
                        placeholder="ej: Registro fotográfico de señalización, plano de demarcación"
                      />
                    </div>
                  </div>

                  {/* Control en el Individuo */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-purple-600 inline-block"></span>
                        3. Control Existente en el Individuo / Trabajador:
                      </span>
                      <select
                        value={hWorkerStatus}
                        onChange={(e) => setHWorkerStatus(e.target.value as ControlImplementationStatus)}
                        className="p-1 rounded border border-slate-300 text-xs font-semibold bg-white"
                      >
                        <option value="IMPLEMENTADO_TOTAL">Implementado Total (100%)</option>
                        <option value="IMPLEMENTADO_PARCIAL">Implementado Parcial</option>
                        <option value="EN_PROCESO">En Proceso</option>
                        <option value="NO_IMPLEMENTADO">No Implementado / Sin Control</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      value={hWorkerControl}
                      onChange={(e) => setHWorkerControl(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-300"
                      placeholder="Capacitaciones dictadas, procedimientos conocidos, EPP actualmente dotado y usado..."
                    />
                    <div>
                      <label className="text-[11px] text-slate-600 block mb-0.5">Evidencia Disponible de Implementación:</label>
                      <input
                        type="text"
                        value={hWorkerEvidence}
                        onChange={(e) => setHWorkerEvidence(e.target.value)}
                        className="w-full p-1.5 rounded-lg border border-slate-300 text-[11px]"
                        placeholder="ej: Planilla de inducción firmada, registro biométrico de dotación de EPP"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: EVALUACIÓN INICIAL DE RIESGO GTC 45 (PILAR 1) */}
              {hazardModalActiveTab === 'EVAL' && (
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-orange-50/70 border border-orange-200 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-orange-950 block text-xs flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-orange-600" />
                        Motor de Cálculo GTC 45 (Segunda Actualización)
                      </span>
                      <span className="text-[11px] text-orange-800">
                        Fórmulas auditadas: <strong>NP = ND × NE</strong> • <strong>NR = NP × NC</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsMethodologyModalOpen(true)}
                      className="px-2.5 py-1 text-xs font-bold rounded-lg bg-white text-orange-700 hover:bg-orange-100 border border-orange-300 shadow-xs"
                    >
                      Ver Tablas y Escalas GTC 45
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">
                        Nivel de Deficiencia (ND):
                      </label>
                      <select
                        value={hDeficiency}
                        onChange={(e) => setHDeficiency(Number(e.target.value) as DeficiencyLevelValue)}
                        className="w-full p-2 rounded-lg border border-slate-300 bg-white font-medium"
                      >
                        {GTC45_DEFICIENCY_TABLE.map((d) => (
                          <option key={d.value} value={d.value}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                      <span className="text-[10px] text-slate-500 block mt-1 leading-snug">
                        {GTC45_DEFICIENCY_TABLE.find(d => d.value === hDeficiency)?.description}
                      </span>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">
                        Nivel de Exposición (NE):
                      </label>
                      <select
                        value={hExposure}
                        onChange={(e) => setHExposure(Number(e.target.value) as ExposureLevelValue)}
                        className="w-full p-2 rounded-lg border border-slate-300 bg-white font-medium"
                      >
                        {GTC45_EXPOSURE_TABLE.map((e) => (
                          <option key={e.value} value={e.value}>
                            {e.name}
                          </option>
                        ))}
                      </select>
                      <span className="text-[10px] text-slate-500 block mt-1 leading-snug">
                        {GTC45_EXPOSURE_TABLE.find(e => e.value === hExposure)?.description}
                      </span>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">
                        Nivel de Consecuencia (NC):
                      </label>
                      <select
                        value={hConsequence}
                        onChange={(e) => setHConsequence(Number(e.target.value) as ConsequenceLevelValue)}
                        className="w-full p-2 rounded-lg border border-slate-300 bg-white font-medium"
                      >
                        {GTC45_CONSEQUENCE_TABLE.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <span className="text-[10px] text-slate-500 block mt-1 leading-snug">
                        {GTC45_CONSEQUENCE_TABLE.find(c => c.value === hConsequence)?.description}
                      </span>
                    </div>
                  </div>

                  {/* Card de Resultado en Vivo con Fórmulas Explicadas */}
                  <div className="p-4 rounded-xl bg-white border border-orange-300 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">
                          Resultado de la Valoración en Tiempo Real
                        </span>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-xs text-slate-700">
                            {currentRiskCalc.formulaNp} = <strong className="font-mono font-black text-slate-900">{currentRiskCalc.np}</strong> ({currentRiskCalc.probLabel})
                          </span>
                          <span className="text-xs text-slate-700">
                            • {currentRiskCalc.formulaNr} = <strong className="font-mono font-black text-orange-700 text-sm">{currentRiskCalc.nr}</strong>
                          </span>
                        </div>
                      </div>

                      <span className={`px-3 py-1.5 rounded-xl text-xs font-black border shadow-xs ${currentRiskCalc.riskInterpretation === 'I' ? 'bg-rose-50 text-rose-700 border-rose-300' :
                        currentRiskCalc.riskInterpretation === 'II' ? 'bg-amber-50 text-amber-700 border-amber-300' :
                          currentRiskCalc.riskInterpretation === 'III' ? 'bg-yellow-50 text-yellow-700 border-yellow-300' :
                            'bg-emerald-50 text-emerald-700 border-emerald-300'
                        }`}>
                        NIVEL {currentRiskCalc.riskInterpretation} • {currentRiskCalc.acceptabilityLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                        <span className="font-bold text-slate-800 block text-[10px]">Significado de la Probabilidad:</span>
                        <p className="text-slate-600 mt-0.5">{currentRiskCalc.probMeaning}</p>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                        <span className="font-bold text-slate-800 block text-[10px]">Criterio de Intervención:</span>
                        <p className="text-slate-600 mt-0.5">{currentRiskCalc.interventionMeaning}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: MEDIDAS DE INTERVENCIÓN PROPUESTAS (PILAR 3) */}
              {hazardModalActiveTab === 'MEASURES' && (
                <div className="space-y-3.5">
                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <strong className="block font-bold">Regla de Jerarquía y No Reducción Arbitraria:</strong>
                        <span>
                          Decreto 1072 Art. 2.2.4.6.24. Medidas jerarquizadas acordes a la descripción del peligro identificado por el profesional.
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSuggestInterventionMeasures(false)}
                      className="shrink-0 px-2.5 py-1 rounded-lg bg-white hover:bg-amber-50 text-amber-800 border border-amber-300 text-[11px] font-bold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                      title="Sugerir medidas jerarquizadas acordes al peligro descrito por el profesional"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      <span>Sugerir Medidas con IA (según Peligro)</span>
                    </button>
                  </div>

                  {/* 1. Eliminación */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-rose-800 text-xs">1. Medida de Eliminación:</span>
                      <select
                        value={hElimStatus}
                        onChange={(e) => setHElimStatus(e.target.value as InterventionExecutionStatus)}
                        className="p-1 rounded border border-slate-300 text-xs font-semibold bg-white"
                      >
                        <option value="PROPUESTA">Propuesta</option>
                        <option value="EN_EJECUCION">En Ejecución</option>
                        <option value="IMPLEMENTADA_VERIFICADA">Implementada y Verificada</option>
                        <option value="DESCARTADA">Descartada / No Viable</option>
                      </select>
                    </div>
                    <textarea
                      rows={1}
                      value={hElimination}
                      onChange={(e) => setHElimination(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-300"
                      placeholder="Modificar proceso o eliminar el material/sustancia..."
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={hElimResp}
                        onChange={(e) => setHElimResp(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-[11px]"
                        placeholder="Responsable"
                      />
                      <input
                        type="date"
                        value={hElimDate}
                        onChange={(e) => setHElimDate(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-[11px]"
                      />
                      <input
                        type="text"
                        value={hElimEvidence}
                        onChange={(e) => setHElimEvidence(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-[11px]"
                        placeholder="Evidencia de ejecución"
                      />
                    </div>
                  </div>

                  {/* 2. Sustitución */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-purple-800 text-xs">2. Medida de Sustitución:</span>
                      <select
                        value={hSubstStatus}
                        onChange={(e) => setHSubstStatus(e.target.value as InterventionExecutionStatus)}
                        className="p-1 rounded border border-slate-300 text-xs font-semibold bg-white"
                      >
                        <option value="PROPUESTA">Propuesta</option>
                        <option value="EN_EJECUCION">En Ejecución</option>
                        <option value="IMPLEMENTADA_VERIFICADA">Implementada y Verificada</option>
                        <option value="DESCARTADA">Descartada / No Viable</option>
                      </select>
                    </div>
                    <textarea
                      rows={1}
                      value={hSubstitution}
                      onChange={(e) => setHSubstitution(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-300"
                      placeholder="Sustituir por tecnología, producto o insumo menos peligroso..."
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={hSubstResp}
                        onChange={(e) => setHSubstResp(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-[11px]"
                        placeholder="Responsable"
                      />
                      <input
                        type="date"
                        value={hSubstDate}
                        onChange={(e) => setHSubstDate(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-[11px]"
                      />
                      <input
                        type="text"
                        value={hSubstEvidence}
                        onChange={(e) => setHSubstEvidence(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-[11px]"
                        placeholder="Evidencia de ejecución"
                      />
                    </div>
                  </div>

                  {/* 3. Controles de Ingeniería */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-teal-800 text-xs">3. Controles de Ingeniería:</span>
                      <select
                        value={hEngStatus}
                        onChange={(e) => setHEngStatus(e.target.value as InterventionExecutionStatus)}
                        className="p-1 rounded border border-slate-300 text-xs font-semibold bg-white"
                      >
                        <option value="PROPUESTA">Propuesta</option>
                        <option value="EN_EJECUCION">En Ejecución</option>
                        <option value="IMPLEMENTADA_VERIFICADA">Implementada y Verificada</option>
                        <option value="DESCARTADA">Descartada</option>
                      </select>
                    </div>
                    <textarea
                      rows={1}
                      value={hEngineering}
                      onChange={(e) => setHEngineering(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-300"
                      placeholder="Cabinas, extractores, barreras fotoeléctricas, guardas de seguridad, cámaras IA..."
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={hEngResp}
                        onChange={(e) => setHEngResp(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-[11px]"
                        placeholder="Responsable"
                      />
                      <input
                        type="date"
                        value={hEngDate}
                        onChange={(e) => setHEngDate(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-[11px]"
                      />
                      <input
                        type="text"
                        value={hEngEvidence}
                        onChange={(e) => setHEngEvidence(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-[11px]"
                        placeholder="Evidencia de ejecución"
                      />
                    </div>
                  </div>

                  {/* 4. Controles Administrativos */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-800 text-xs">4. Controles Administrativos:</span>
                      <select
                        value={hAdminStatus}
                        onChange={(e) => setHAdminStatus(e.target.value as InterventionExecutionStatus)}
                        className="p-1 rounded border border-slate-300 text-xs font-semibold bg-white"
                      >
                        <option value="PROPUESTA">Propuesta</option>
                        <option value="EN_EJECUCION">En Ejecución</option>
                        <option value="IMPLEMENTADA_VERIFICADA">Implementada y Verificada</option>
                        <option value="DESCARTADA">Descartada</option>
                      </select>
                    </div>
                    <textarea
                      rows={1}
                      value={hAdministrative}
                      onChange={(e) => setHAdministrative(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-300"
                      placeholder="Capacitaciones, rotación, límites de exposición, procedimientos estándar..."
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={hAdminResp}
                        onChange={(e) => setHAdminResp(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-[11px]"
                        placeholder="Responsable"
                      />
                      <input
                        type="date"
                        value={hAdminDate}
                        onChange={(e) => setHAdminDate(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-[11px]"
                      />
                      <input
                        type="text"
                        value={hAdminEvidence}
                        onChange={(e) => setHAdminEvidence(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-[11px]"
                        placeholder="Evidencia de ejecución"
                      />
                    </div>
                  </div>

                  {/* 5. EPP Certificado */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-800 text-xs">5. Equipos y EPP Certificado:</span>
                      <select
                        value={hEppStatus}
                        onChange={(e) => setHEppStatus(e.target.value as InterventionExecutionStatus)}
                        className="p-1 rounded border border-slate-300 text-xs font-semibold bg-white"
                      >
                        <option value="PROPUESTA">Propuesta</option>
                        <option value="EN_EJECUCION">En Ejecución</option>
                        <option value="IMPLEMENTADA_VERIFICADA">Implementada y Verificada</option>
                        <option value="DESCARTADA">Descartada</option>
                      </select>
                    </div>
                    <textarea
                      rows={1}
                      value={hEpp}
                      onChange={(e) => setHEpp(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-300"
                      placeholder="Casco con barbuquejo, guantes dieléctricos, arnés ANSI, respirador..."
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={hEppResp}
                        onChange={(e) => setHEppResp(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-[11px]"
                        placeholder="Responsable"
                      />
                      <input
                        type="date"
                        value={hEppDate}
                        onChange={(e) => setHEppDate(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-[11px]"
                      />
                      <input
                        type="text"
                        value={hEppEvidence}
                        onChange={(e) => setHEppEvidence(e.target.value)}
                        className="p-1.5 rounded-lg border border-slate-300 text-[11px]"
                        placeholder="Evidencia de entrega / ficha técnica"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Buttons & Navigation */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <div className="flex items-center gap-1.5">
                  {hazardModalActiveTab !== 'IDENT' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (hazardModalActiveTab === 'MEASURES') setHazardModalActiveTab('EVAL');
                        else if (hazardModalActiveTab === 'EVAL') setHazardModalActiveTab('CONTROLS');
                        else if (hazardModalActiveTab === 'CONTROLS') setHazardModalActiveTab('IDENT');
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100"
                    >
                      ← Anterior
                    </button>
                  )}
                  {hazardModalActiveTab !== 'MEASURES' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (hazardModalActiveTab === 'IDENT') setHazardModalActiveTab('CONTROLS');
                        else if (hazardModalActiveTab === 'CONTROLS') setHazardModalActiveTab('EVAL');
                        else if (hazardModalActiveTab === 'EVAL') setHazardModalActiveTab('MEASURES');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 text-white font-semibold hover:bg-slate-700"
                    >
                      Siguiente →
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsHazardModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold shadow-md shadow-orange-600/20"
                  >
                    {editingHazardId ? 'Actualizar Peligro en Matriz' : 'Guardar Peligro en Matriz IPEVR'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: VALORACIÓN Y SEGUIMIENTO DE RIESGO RESIDUAL (PILAR 4) */}
      {/* ============================================================== */}
      {isResidualModalOpen && selectedHazardForResidual && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-5 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto border border-teal-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-teal-600" />
                  Valoración de Riesgo Residual GTC 45: {selectedHazardForResidual.code}
                </h2>
                <span className="text-[11px] text-slate-500">
                  Evaluación posterior basada en la verificación objetiva de controles en campo • Decreto 1072 Art. 2.2.4.6.15
                </span>
              </div>
              <button
                onClick={() => setIsResidualModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contexto del Peligro y Riesgo Inicial */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Peligro Evaluado</span>
                <p className="font-bold text-slate-900">{selectedHazardForResidual.activity}</p>
                <p className="text-slate-600 text-[11px] mt-0.5">{selectedHazardForResidual.hazardDescription}</p>
              </div>

              <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex flex-col justify-between">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Riesgo Inicial Registrado</span>
                <div className="flex items-center justify-between mt-1">
                  <span className="font-mono text-xs">
                    ND {selectedHazardForResidual.deficiencyLevel} × NE {selectedHazardForResidual.exposureLevel} = NP {selectedHazardForResidual.probabilityLevel}
                  </span>
                  <span className="font-mono font-black text-rose-700 text-sm">
                    NR {selectedHazardForResidual.riskLevel}
                  </span>
                </div>
                <span className="text-[10px] font-bold text-rose-700 block mt-0.5">
                  Nivel {selectedHazardForResidual.riskInterpretation} ({selectedHazardForResidual.acceptability.replace(/_/g, ' ')})
                </span>
              </div>
            </div>

            <form onSubmit={handleSaveResidualEvaluation} className="space-y-4 text-xs">
              {/* Evaluador, Licencia y Controles Verificados */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Evaluador Técnico Residual:</label>
                    <input
                      type="text"
                      value={resEvaluatorName}
                      onChange={(e) => setResEvaluatorName(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-300"
                      required
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Licencia SST del Evaluador:</label>
                    <input
                      type="text"
                      value={resEvaluatorLicense}
                      onChange={(e) => setResEvaluatorLicense(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-300"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Controles Efectivamente Implementados y Verificados en Campo:
                  </label>
                  <textarea
                    rows={2}
                    value={resControlsSummary}
                    onChange={(e) => setResControlsSummary(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    placeholder="Detalle los controles de ingeniería, procedimientos, relevos o EPP que fueron instalados y comprobados con evidencia..."
                    required
                  />
                </div>
              </div>

              {/* Variables de Cálculo Residual GTC 45 */}
              <div className="bg-teal-50/60 p-4 rounded-xl border border-teal-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                  <span className="font-bold text-teal-950 block text-xs flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-teal-600" />
                    Variables de la Metodología GTC 45 para el Riesgo Residual (Sin Descuentos Arbitrarios)
                  </span>
                  <span className="text-[10px] text-teal-700 font-semibold bg-teal-100/70 border border-teal-300 px-2 py-0.5 rounded-full">
                    Verificación en Campo
                  </span>
                </div>

                {/* Breve contexto orientativo */}
                <div className="bg-white/80 p-2.5 rounded-lg border border-teal-200/80 text-[11px] text-slate-700 leading-relaxed">
                  <strong className="text-teal-900">¿Qué evalúa el Riesgo Residual?:</strong> Al implementar controles reales en campo, se califica técnicamente si los controles mitigaron las causas de falla (<strong className="text-slate-900">ND</strong>), si redujeron el tiempo de exposición de los trabajadores (<strong className="text-slate-900">NE</strong>) o si disminuyeron la severidad de una eventual consecuencia (<strong className="text-slate-900">NC</strong>).
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-semibold text-slate-800 block text-xs mb-0.5">
                      ND Residual:
                    </label>
                    <span className="text-[10px] text-teal-800 font-medium block mb-1">
                      Eficacia de controles implementados
                    </span>
                    <select
                      value={resDeficiency}
                      onChange={(e) => setResDeficiency(Number(e.target.value) as DeficiencyLevelValue)}
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white font-medium text-xs"
                    >
                      {GTC45_DEFICIENCY_TABLE.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <span className="text-[10px] text-slate-500 block mt-1 leading-snug">
                      {GTC45_DEFICIENCY_TABLE.find(d => d.value === resDeficiency)?.description}
                    </span>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-800 block text-xs mb-0.5">
                      NE Residual:
                    </label>
                    <span className="text-[10px] text-teal-800 font-medium block mb-1">
                      Frecuencia y tiempo de contacto
                    </span>
                    <select
                      value={resExposure}
                      onChange={(e) => setResExposure(Number(e.target.value) as ExposureLevelValue)}
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white font-medium text-xs"
                    >
                      {GTC45_EXPOSURE_TABLE.map((e) => (
                        <option key={e.value} value={e.value}>
                          {e.name}
                        </option>
                      ))}
                    </select>
                    <span className="text-[10px] text-slate-500 block mt-1 leading-snug">
                      {GTC45_EXPOSURE_TABLE.find(e => e.value === resExposure)?.description}
                    </span>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-800 block text-xs mb-0.5">
                      NC Residual:
                    </label>
                    <span className="text-[10px] text-teal-800 font-medium block mb-1">
                      Gravedad máxima si falla el control
                    </span>
                    <select
                      value={resConsequence}
                      onChange={(e) => setResConsequence(Number(e.target.value) as ConsequenceLevelValue)}
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white font-medium text-xs"
                    >
                      {GTC45_CONSEQUENCE_TABLE.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <span className="text-[10px] text-slate-500 block mt-1 leading-snug">
                      {GTC45_CONSEQUENCE_TABLE.find(c => c.value === resConsequence)?.description}
                    </span>
                  </div>
                </div>

                {/* Live Residual Calculation Badge */}
                <div className="p-3 bg-white rounded-lg border border-teal-300 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                  <div>
                    <span className="text-[11px] text-slate-600 block">
                      Probabilidad Residual: <strong>NP = {currentResidualCalc.np}</strong> ({currentResidualCalc.probInterpretation})
                    </span>
                    <span className="text-xs font-bold text-slate-900 block mt-0.5">
                      Nivel de Riesgo Residual: <strong>NR = {currentResidualCalc.nr}</strong> (Nivel {currentResidualCalc.riskInterpretation})
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-lg text-xs font-black border ${currentResidualCalc.riskInterpretation === 'I' ? 'bg-rose-50 text-rose-700 border-rose-300' :
                      currentResidualCalc.riskInterpretation === 'II' ? 'bg-amber-50 text-amber-700 border-amber-300' :
                        currentResidualCalc.riskInterpretation === 'III' ? 'bg-yellow-50 text-yellow-700 border-yellow-300' :
                          'bg-emerald-50 text-emerald-700 border-emerald-300'
                      }`}>
                      {currentResidualCalc.acceptabilityLabel}
                    </span>
                  </div>
                </div>

                {/* Comparativa Delta Antes vs Después */}
                <div className="p-2.5 rounded-lg bg-teal-100/60 border border-teal-200 flex items-center justify-between text-[11px] text-teal-950">
                  <span>
                    Comparativa de Impacto: <strong>NR Inicial {selectedHazardForResidual.riskLevel}</strong> (Nivel {selectedHazardForResidual.riskInterpretation}) ➔ <strong>NR Residual {currentResidualCalc.nr}</strong> (Nivel {currentResidualCalc.riskInterpretation})
                  </span>
                  <span className="font-bold text-emerald-800">
                    {selectedHazardForResidual.riskLevel > currentResidualCalc.nr ? '✓ Riesgo Mitigado Objetivamente' : '↔ Sin Variación de Nivel'}
                  </span>
                </div>
              </div>

              {/* Eficacia y Justificación Técnica */}
              <div className="space-y-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Calificación de la Eficacia de los Controles:
                  </label>
                  <select
                    value={resEffectiveness}
                    onChange={(e) => setResEffectiveness(e.target.value as ControlEffectivenessEvaluation)}
                    className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
                  >
                    <option value="ALTA_EFICAZ">Alta / Eficaz (Elimina la condición o reduce drásticamente deficiencia/exposición)</option>
                    <option value="MEDIA_PARCIAL">Media / Parcial (Controla parcialmente, requiere supervisión continua)</option>
                    <option value="BAJA_DEFICIENTE">Baja / Deficiente (Control insuficiente, requiere rediseño urgente)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Justificación Técnica y Normativa de la Modificación de Variables:
                  </label>
                  <textarea
                    rows={2}
                    value={resJustification}
                    onChange={(e) => setResJustification(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    placeholder="Explique por qué se reduce el ND o el NE según los controles técnicos instalados y la metodología GTC 45..."
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsResidualModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold shadow-md shadow-teal-600/20"
                >
                  Guardar Evaluación de Riesgo Residual
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: AUDITORÍA DE FÓRMULAS Y METODOLOGÍA GTC 45 (PILAR 1) */}
      {/* ============================================================== */}
      {isMethodologyModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-5 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto border border-orange-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <Scale className="w-5 h-5 text-orange-600" />
                  Auditoría Metodológica: Tablas y Fórmulas GTC 45 (Segunda Actualización)
                </h2>
                <span className="text-[11px] text-slate-500">
                  Norma Técnica Colombiana ICONTEC • Decreto 1072 Art. 2.2.4.6.15 • Reglas de no reducción arbitraria
                </span>
              </div>
              <button
                onClick={() => setIsMethodologyModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Tabla 1: ND */}
              <div className="space-y-1.5">
                <span className="font-bold text-slate-900 block text-xs">
                  1. Escala Oficial de Nivel de Deficiencia (ND):
                </span>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse border border-slate-200">
                    <thead className="bg-slate-100 text-[10px] text-slate-700 font-bold uppercase">
                      <tr>
                        <th className="p-2 border border-slate-200">Nivel</th>
                        <th className="p-2 border border-slate-200">Valor ND</th>
                        <th className="p-2 border border-slate-200">Significado Normativo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-[11px]">
                      {GTC45_DEFICIENCY_TABLE.map((d) => (
                        <tr key={d.value} className="hover:bg-slate-50">
                          <td className="p-2 border border-slate-200 font-bold">{d.code}</td>
                          <td className="p-2 border border-slate-200 font-mono font-black text-orange-700">{d.value}</td>
                          <td className="p-2 border border-slate-200 text-slate-700">{d.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tabla 2: NE */}
              <div className="space-y-1.5">
                <span className="font-bold text-slate-900 block text-xs">
                  2. Escala Oficial de Nivel de Exposición (NE):
                </span>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse border border-slate-200">
                    <thead className="bg-slate-100 text-[10px] text-slate-700 font-bold uppercase">
                      <tr>
                        <th className="p-2 border border-slate-200">Nivel</th>
                        <th className="p-2 border border-slate-200">Valor NE</th>
                        <th className="p-2 border border-slate-200">Frecuencia de Exposición</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-[11px]">
                      {GTC45_EXPOSURE_TABLE.map((e) => (
                        <tr key={e.value} className="hover:bg-slate-50">
                          <td className="p-2 border border-slate-200 font-bold">{e.code}</td>
                          <td className="p-2 border border-slate-200 font-mono font-black text-blue-700">{e.value}</td>
                          <td className="p-2 border border-slate-200 text-slate-700">{e.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tabla 3: NP = ND x NE */}
              <div className="space-y-1.5">
                <span className="font-bold text-slate-900 block text-xs">
                  3. Determinación del Nivel de Probabilidad (NP = ND × NE):
                </span>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-2 text-center text-[11px]">
                  <div className="bg-white p-2 rounded border border-rose-200">
                    <span className="font-bold text-rose-700 block">Muy Alto (MA)</span>
                    <span className="font-mono font-bold text-slate-900">Entre 40 y 24</span>
                  </div>
                  <div className="bg-white p-2 rounded border border-amber-200">
                    <span className="font-bold text-amber-700 block">Alto (A)</span>
                    <span className="font-mono font-bold text-slate-900">Entre 20 y 10</span>
                  </div>
                  <div className="bg-white p-2 rounded border border-yellow-200">
                    <span className="font-bold text-yellow-700 block">Medio (M)</span>
                    <span className="font-mono font-bold text-slate-900">Entre 8 y 6</span>
                  </div>
                  <div className="bg-white p-2 rounded border border-emerald-200">
                    <span className="font-bold text-emerald-700 block">Bajo (B)</span>
                    <span className="font-mono font-bold text-slate-900">Entre 4 y 2</span>
                  </div>
                </div>
              </div>

              {/* Tabla 4: NC */}
              <div className="space-y-1.5">
                <span className="font-bold text-slate-900 block text-xs">
                  4. Escala Oficial de Nivel de Consecuencia (NC):
                </span>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse border border-slate-200">
                    <thead className="bg-slate-100 text-[10px] text-slate-700 font-bold uppercase">
                      <tr>
                        <th className="p-2 border border-slate-200">Nivel</th>
                        <th className="p-2 border border-slate-200">Valor NC</th>
                        <th className="p-2 border border-slate-200">Daño Personal / Incapacidad</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-[11px]">
                      {GTC45_CONSEQUENCE_TABLE.map((c) => (
                        <tr key={c.value} className="hover:bg-slate-50">
                          <td className="p-2 border border-slate-200 font-bold">{c.code}</td>
                          <td className="p-2 border border-slate-200 font-mono font-black text-rose-700">{c.value}</td>
                          <td className="p-2 border border-slate-200 text-slate-700">{c.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tabla 5: Nivel de Riesgo (NR = NP x NC) y Aceptabilidad */}
              <div className="space-y-1.5">
                <span className="font-bold text-slate-900 block text-xs">
                  5. Nivel de Riesgo (NR = NP × NC) y Criterios de Aceptabilidad:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="bg-rose-50 p-2.5 rounded-lg border border-rose-200">
                    <span className="font-black text-rose-800 block text-xs">NIVEL I (4000 - 600) • NO ACEPTABLE</span>
                    <p className="text-rose-900 mt-1">
                      Situación crítica. Suspender actividades inmediatamente hasta que el riesgo esté bajo control. Intervención urgente obligatoria.
                    </p>
                  </div>
                  <div className="bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                    <span className="font-black text-amber-800 block text-xs">NIVEL II (500 - 150) • NO ACEPTABLE O ACEPTABLE CON CONTROL ESPECÍFICO</span>
                    <p className="text-amber-900 mt-1">
                      Corregir y adoptar medidas de control de inmediato. Si el NC es 60 o 100, se considera NO ACEPTABLE sin excepción.
                    </p>
                  </div>
                  <div className="bg-yellow-50 p-2.5 rounded-lg border border-yellow-200">
                    <span className="font-black text-yellow-800 block text-xs">NIVEL III (120 - 40) • MEJORABLE</span>
                    <p className="text-yellow-900 mt-1">
                      Mejorar si es posible. Sería conveniente justificar la intervención y su rentabilidad económica y preventiva.
                    </p>
                  </div>
                  <div className="bg-emerald-50 p-2.5 rounded-lg border border-emerald-200">
                    <span className="font-black text-emerald-800 block text-xs">NIVEL IV (20) • ACEPTABLE</span>
                    <p className="text-emerald-900 mt-1">
                      Mantener las medidas de control existentes. Se deben hacer comprobaciones periódicas para asegurar que el riesgo sigue bajo control.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setIsMethodologyModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-white font-bold text-xs hover:bg-slate-700"
              >
                Cerrar Guía
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: RADICAR REPORTE TRABAJADOR */}
      {/* ============================================================== */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Radicar Reporte de Trabajador</h2>
                <span className="text-[11px] text-slate-500">Resolución 0312 de 2019 Estándar 4.1.2</span>
              </div>
              <button onClick={() => setIsReportModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateReport} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Nombre Trabajador:</label>
                  <input
                    type="text"
                    value={repWorkerName}
                    onChange={(e) => setRepWorkerName(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    placeholder="ej: Andrés Montoya"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Cargo:</label>
                  <input
                    type="text"
                    value={repRole}
                    onChange={(e) => setRepRole(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tipo de Reporte:</label>
                  <select
                    value={repType}
                    onChange={(e) => setRepType(e.target.value as UnsafeReportType)}
                    className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
                  >
                    <option value="CONDICION_INSEGURA">Condición Insegura</option>
                    <option value="ACTO_INSEGURO">Acto Inseguro</option>
                    <option value="INCIDENTE_SIN_LESION">Incidente Sin Lesión</option>
                    <option value="SUGERENCIA_PREVENTIVA">Sugerencia Preventiva</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Severidad Estimada:</label>
                  <select
                    value={repSeverity}
                    onChange={(e) => setRepSeverity(e.target.value as UnsafeReportSeverity)}
                    className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
                  >
                    <option value="ALTA">Alta (Riesgo Crítico)</option>
                    <option value="MEDIA">Media</option>
                    <option value="BAJA">Baja</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Ubicación / Área Exacta:</label>
                <input
                  type="text"
                  value={repArea}
                  onChange={(e) => setRepArea(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300"
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Descripción del Hallazgo:</label>
                <textarea
                  rows={3}
                  value={repDesc}
                  onChange={(e) => setRepDesc(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300"
                  placeholder="Detalle exactamente lo observado..."
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsReportModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold"
                >
                  Radicar Reporte
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: REGISTRAR ACTUALIZACIÓN MATRIZ */}
      {/* ============================================================== */}
      {isRevisionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Registrar Actualización de Matriz</h2>
                <span className="text-[11px] text-slate-500">Decreto 1072 de 2015 Art. 2.2.4.6.15 Parágrafo 2</span>
              </div>
              <button onClick={() => setIsRevisionModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRevision} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Gatillador Normativo:</label>
                <select
                  value={revTriggerType}
                  onChange={(e) => setRevTriggerType(e.target.value as MatrixRevisionTriggerType)}
                  className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
                >
                  <option value="ACCIDENTE_GRAVE_MORTAL">Accidente Grave o Mortal (Res. 1401/07)</option>
                  <option value="CAMBIO_PROCESO_INSTALACIONES_MOC">Gestión del Cambio en Procesos MOC (Estándar 2.8.1)</option>
                  <option value="RESULTADO_MEDICION_AMBIENTAL">Resultado Higiénico que supera TLV (Estándar 4.1.4)</option>
                  <option value="REVISION_ANUAL_OBLIGATORIA">Revisión Periódica Anual Obligatoria (Dec. 1072)</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Descripción del Evento Desencadenante:</label>
                <textarea
                  rows={3}
                  value={revDesc}
                  onChange={(e) => setRevDesc(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300"
                  placeholder="Detalle el accidente, cambio o hallazgo..."
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Peligros Agregados:</label>
                  <input
                    type="number"
                    value={revAddedCount}
                    onChange={(e) => setRevAddedCount(Number(e.target.value))}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Peligros Modificados:</label>
                  <input
                    type="number"
                    value={revModifiedCount}
                    onChange={(e) => setRevModifiedCount(Number(e.target.value))}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Referencia Acta COPASST:</label>
                <input
                  type="text"
                  value={revActa}
                  onChange={(e) => setRevActa(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsRevisionModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold"
                >
                  Guardar Actualización
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: REGISTRAR SUSTANCIA SGA */}
      {/* ============================================================== */}
      {isChemicalModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl border border-slate-300 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Beaker className="w-4 h-4 text-orange-600" />
                  <span>{editingChemicalId ? 'Editar Producto Químico' : 'Registrar Producto Químico'}</span>
                </h2>
                <p className="text-[11px] text-slate-500">Decreto 1496 de 2018 • Resolución 773 de 2021 (SGA)</p>
              </div>
              <button onClick={() => setIsChemicalModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateChemical} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Nombre Comercial del Producto *
                  </label>
                  <input
                    type="text"
                    value={chemName}
                    onChange={(e) => setChemName(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:outline-none focus:border-orange-500 font-medium"
                    placeholder="ej: Solvente Desengrasante Dieléctrico Safety-Clean"
                    required
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1 flex items-center justify-between">
                    <span>Nombre del Proveedor / Fabricante *</span>
                    <span className="text-[10px] text-orange-600 font-normal">SGA / Compras</span>
                  </label>
                  <input
                    type="text"
                    value={chemSupplier}
                    onChange={(e) => setChemSupplier(e.target.value)}
                    list="chem-suppliers-list"
                    className="w-full p-2 rounded-lg border border-slate-300 focus:outline-none focus:border-orange-500 font-medium"
                    placeholder="ej: Químicos Industriales Andinos S.A.S. / Brenntag / Terpel"
                    required
                  />
                  <datalist id="chem-suppliers-list">
                    <option value="Químicos Industriales Andinos S.A.S." />
                    <option value="Brenntag Colombia S.A." />
                    <option value="3M Colombia S.A." />
                    <option value="Terpel S.A." />
                    <option value="Ecolab Colombia S.A.S." />
                    <option value="Distribuidora de Químicos y Solventes del Valle S.A.S." />
                    <option value="Basf Química Colombia S.A." />
                    <option value="Andercol S.A.S." />
                    <option value="Merk Colombia S.A.S." />
                    <option value="Safety-Kleen Colombia" />
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Nombre Químico / IUPAC:</label>
                  <input
                    type="text"
                    value={chemChemicalName}
                    onChange={(e) => setChemChemicalName(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    placeholder="ej: Hidrocarburos alifáticos"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Número CAS:</label>
                  <input
                    type="text"
                    value={chemCas}
                    onChange={(e) => setChemCas(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    placeholder="ej: 64742-47-8"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Palabra de Advertencia SGA:</label>
                  <select
                    value={chemSignal}
                    onChange={(e) => setChemSignal(e.target.value as any)}
                    className="w-full p-2 rounded-lg border border-slate-300 font-bold"
                  >
                    <option value="PELIGRO">PELIGRO (Riesgo Grave / Severo)</option>
                    <option value="ATENCION">ATENCIÓN (Riesgo Moderado)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Categoría Cancerígena IARC:</label>
                  <select
                    value={chemIarc}
                    onChange={(e) => setChemIarc(e.target.value as any)}
                    className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
                  >
                    <option value="NO_APLICA">No clasificado / No aplica</option>
                    <option value="GRUPO_1_CARCINOGENO_HUMANO">Grupo 1 (Carcinógeno humano comprobado)</option>
                    <option value="GRUPO_2A_PROBABLE_CARCINOGENO">Grupo 2A (Probable carcinógeno)</option>
                    <option value="GRUPO_2B_POSIBLE_CARCINOGENO">Grupo 2B (Posible carcinógeno)</option>
                    <option value="GRUPO_3_NO_CLASIFICABLE">Grupo 3 (No clasificable)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Stock Actual:</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={chemStock}
                      onChange={(e) => setChemStock(Number(e.target.value))}
                      className="w-full p-2 rounded-lg border border-slate-300"
                      min="0"
                    />
                    <select
                      value={chemUnit}
                      onChange={(e) => setChemUnit(e.target.value as any)}
                      className="p-2 rounded-lg border border-slate-300 font-semibold text-[11px]"
                    >
                      <option value="GALONES">GALONES</option>
                      <option value="LITROS">LITROS</option>
                      <option value="KILOGRAMOS">KILOGRAMOS</option>
                      <option value="CILINDROS">CILINDROS</option>
                      <option value="CANECAS">CANECAS</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Ubicación en Bodega / Planta:</label>
                  <input
                    type="text"
                    value={chemLocation}
                    onChange={(e) => setChemLocation(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    placeholder="ej: Bodega Químicos - Estante 2"
                  />
                </div>
              </div>

              {/* Selector interactivo de Pictogramas SGA */}
              <div className="p-3 bg-slate-50/90 rounded-xl border border-slate-200">
                <SgaPictogramSelector selected={chemPictograms} onChange={setChemPictograms} />
              </div>

              {/* Cargar Ficha de Datos de Seguridad (FDS 16 Secciones - PDF) */}
              <div className="p-3 bg-slate-50/90 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-orange-600" />
                    <span>Ficha de Datos de Seguridad (FDS 16 Secciones - PDF):</span>
                  </label>
                  <span className="text-[10px] text-orange-700 font-bold bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                    Obligatoria SGA
                  </span>
                </div>

                {chemFdsFileName ? (
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-emerald-300 shadow-2xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200">
                        <FileCheck className="w-4 h-4" />
                      </div>
                      <div className="truncate">
                        <span className="font-bold text-slate-900 block truncate">{chemFdsFileName}</span>
                        <span className="text-[10px] text-emerald-700 font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          {chemFdsFileSize || 'FDS lista para archivo'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setChemFdsFileName('');
                        setChemFdsFileSize('');
                        setChemFdsFileData('');
                      }}
                      className="text-rose-600 hover:text-rose-800 hover:bg-rose-50 px-2 py-1 rounded text-xs font-bold transition-colors cursor-pointer"
                    >
                      Quitar
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center p-3.5 border-2 border-dashed border-slate-300 hover:border-orange-400 bg-white rounded-xl cursor-pointer transition-colors group">
                    <Upload className="w-5 h-5 text-slate-400 group-hover:text-orange-600 transition-colors" />
                    <span className="text-xs font-bold text-slate-700 mt-1 group-hover:text-orange-950">
                      Seleccionar o arrastrar FDS (PDF o documento)
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Ficha con las 16 secciones reglamentarias del Decreto 1496 de 2018
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            setChemFdsFileData(event.target?.result as string);
                            setChemFdsFileName(file.name);
                            setChemFdsFileSize(
                              file.size > 1024 * 1024
                                ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
                                : `${(file.size / 1024).toFixed(0)} KB`
                            );
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsChemicalModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold cursor-pointer transition-colors"
                >
                  {editingChemicalId ? 'Guardar Cambios del Producto' : 'Guardar Sustancia SGA'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: REGISTRAR MONITOREO HIGIÉNICO */}
      {/* ============================================================== */}
      {isHygieneModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Registrar Monitoreo Higiénico</h2>
                <span className="text-[11px] text-slate-500">Resolución 0312 de 2019 Estándar 4.1.4</span>
              </div>
              <button onClick={() => setIsHygieneModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateHygiene} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Tipo de Agente Físico/Químico:</label>
                <select
                  value={hygAgent}
                  onChange={(e) => setHygAgent(e.target.value as any)}
                  className="w-full p-2 rounded-lg border border-slate-300 font-bold"
                >
                  <option value="RUIDO_DOSIMETRIA">Ruido Ocupacional (Dosimetría)</option>
                  <option value="RUIDO_SONOMETRIA">Ruido Ambiental (Sonometría)</option>
                  <option value="ILUMINACION_LUXOMETRIA">Iluminación en Puestos (Luxometría)</option>
                  <option value="MATERIAL_PARTICULADO_PM10_PM25">Material Particulado (PM10 / PM2.5)</option>
                  <option value="GASES_VAPORES_COMBUSTION">Monóxido de Carbono / Vapores</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Área Evaluada:</label>
                  <input
                    type="text"
                    value={hygArea}
                    onChange={(e) => setHygArea(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Puesto / Cargo:</label>
                  <input
                    type="text"
                    value={hygJob}
                    onChange={(e) => setHygJob(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Valor Medido Obtenido:</label>
                  <input
                    type="number"
                    step="0.1"
                    value={hygValue}
                    onChange={(e) => setHygValue(Number(e.target.value))}
                    className="w-full p-2 rounded-lg border border-slate-300 font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Límite Normativo (TLV):</label>
                  <input
                    type="number"
                    step="0.1"
                    value={hygTlv}
                    onChange={(e) => setHygTlv(Number(e.target.value))}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Certificado Calibración ONAC:</label>
                <input
                  type="text"
                  value={hygCertificate}
                  onChange={(e) => setHygCertificate(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 font-mono"
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Laboratorio Acreditado:</label>
                <input
                  type="text"
                  value={hygLab}
                  onChange={(e) => setHygLab(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300"
                  required
                />
              </div>

              {/* Cargar Informe de la Medición (PDF / Documento del Laboratorio) */}
              <div className="p-3 bg-slate-50/90 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-orange-600" />
                    <span>Informe Técnico de la Medición (PDF / Documento):</span>
                  </label>
                  <span className="text-[10px] text-orange-700 font-bold bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                    Archivado para descarga
                  </span>
                </div>

                {hygReportFileName ? (
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-emerald-300 shadow-2xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200">
                        <FileCheck className="w-4 h-4" />
                      </div>
                      <div className="truncate">
                        <span className="font-bold text-slate-900 block truncate">{hygReportFileName}</span>
                        <span className="text-[10px] text-emerald-700 font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          {hygReportFileSize || 'Archivo preparado para custodia'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setHygReportFileName('');
                        setHygReportFileUrl('');
                        setHygReportFileSize('');
                      }}
                      className="text-rose-600 hover:text-rose-800 hover:bg-rose-50 px-2 py-1 rounded text-xs font-bold transition-colors cursor-pointer"
                    >
                      Quitar
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <label className="flex flex-col items-center justify-center p-3.5 border-2 border-dashed border-slate-300 hover:border-orange-400 bg-white rounded-xl cursor-pointer transition-colors group">
                      <Upload className="w-5 h-5 text-slate-400 group-hover:text-orange-600 transition-colors" />
                      <span className="text-xs font-bold text-slate-700 mt-1 group-hover:text-orange-950">
                        Selecciona o arrastra el informe de la medición
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Archivos PDF, DOCX, XLSX o imagen escaneada del informe con firmas
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.xls,.xlsx,image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              setHygReportFileUrl(event.target?.result as string);
                              setHygReportFileName(file.name);
                              setHygReportFileSize(`${(file.size / (1024 * 1024)).toFixed(1)} MB`);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>

                    {/* Prellenar ejemplo */}
                    <div className="flex items-center justify-between text-[10px] text-slate-500 px-1 pt-0.5">
                      <span>¿Quieres adjuntar un PDF de prueba?</span>
                      <button
                        type="button"
                        onClick={() => {
                          setHygReportFileName(`INFORME-OFICIAL-${hygAgent}-ONAC-2026.pdf`);
                          setHygReportFileSize('2.6 MB');
                        }}
                        className="text-orange-700 hover:underline font-bold cursor-pointer"
                      >
                        + Cargar PDF de ejemplo oficial
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsHygieneModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold"
                >
                  Guardar Monitoreo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VINCULAR REPORTE A PELIGRO GTC 45 EXISTENTE */}
      {linkingUnsafeReport && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-orange-100 text-orange-700 border border-orange-200">
                  <Layers className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Vincular Reporte a Peligro GTC 45 Existente
                  </h3>
                  <p className="text-xs text-slate-500">
                    Estándar 4.1.2 • Reporte: <strong className="font-mono text-orange-700">{linkingUnsafeReport.consecutive}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setLinkingUnsafeReport(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Resumen del reporte */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1">
              <div><strong className="text-slate-700">Descripción:</strong> {linkingUnsafeReport.description}</div>
              <div className="text-slate-500">
                <strong>Ubicación:</strong> {linkingUnsafeReport.locationArea} • <strong>Reportante:</strong> {linkingUnsafeReport.reportedBy} ({linkingUnsafeReport.reportDate})
              </div>
            </div>

            {/* Selector de peligro existente */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Seleccione el Peligro de la Matriz IPEVR (GTC 45):
              </label>
              <select
                value={selectedHazardIdToLink}
                onChange={(e) => setSelectedHazardIdToLink(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-300 text-xs font-medium focus:ring-2 focus:ring-orange-500 focus:outline-none"
              >
                {hazards.map((h) => (
                  <option key={h.id} value={h.id}>
                    [{h.code}] {h.process} — {h.activity} ({h.hazardDescription.slice(0, 50)}...) • Nivel {h.riskInterpretation}
                  </option>
                ))}
              </select>
            </div>

            {/* Observaciones técnicas */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Concepto Técnico de la Vinculación:
              </label>
              <textarea
                rows={2}
                value={linkingNotes}
                onChange={(e) => setLinkingNotes(e.target.value)}
                placeholder="Indique cómo se relaciona el reporte con las medidas de control del peligro seleccionado..."
                className="w-full p-2.5 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
            </div>

            {/* Criterio Normativo */}
            <div className="bg-blue-50 p-3 rounded-lg border border-blue-200 text-[11px] text-blue-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <span>
                <strong>Criterio Normativo:</strong> Conforme al Decreto 1072 de 2015 Art. 2.2.4.6.15 y la metodología GTC 45, la vinculación asocia el reporte como evidencia técnica <strong>sin alterar automáticamente la valoración cuantitativa del riesgo</strong>.
              </span>
            </div>

            {/* Acciones */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setLinkingUnsafeReport(null)}
                className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 text-xs font-bold transition-all"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetHazard = hazards.find(h => h.id === selectedHazardIdToLink) || hazards[0];
                  if (!targetHazard) {
                    showNotification('Seleccione un peligro válido.', 'warning');
                    return;
                  }
                  linkUnsafeReportToHazard(
                    linkingUnsafeReport.id,
                    targetHazard.id,
                    targetHazard.code,
                    linkingNotes
                  );
                  setLinkingUnsafeReport(null);
                }}
                className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition-all shadow-sm"
              >
                Confirmar Vinculación
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CIERRE FORMAL CON ANÁLISIS Y EVIDENCIAS */}
      {closingReport && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-300">
                  <FileCheck className="w-5 h-5 text-emerald-700" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Cierre Formal de Reporte — Análisis y Evidencias
                  </h3>
                  <p className="text-xs text-slate-500">
                    Estándar 4.1.2 • Reporte: <strong className="font-mono text-emerald-800">{closingReport.consecutive}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setClosingReport(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Resumen del reporte a cerrar */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1">
              <div><strong className="text-slate-700">Condición Reportada:</strong> {closingReport.description}</div>
              <div className="text-slate-500">
                <strong>Ubicación:</strong> {closingReport.locationArea} • <strong>Reportado por:</strong> {closingReport.reportedBy} ({closingReport.reportDate})
              </div>
            </div>

            {/* Formulario de Cierre Formal */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!closureAnalysis.trim()) {
                  showNotification('El análisis técnico de causalidad y solución es obligatorio.', 'warning');
                  return;
                }
                if (!closureVerifiedBy.trim()) {
                  showNotification('Debe indicar quién valida y verifica el cierre.', 'warning');
                  return;
                }

                updateUnsafeConditionStatus(
                  closingReport.id,
                  'CERRADO_EFECTIVO',
                  closingReport.copasstConcept,
                  closingReport.linkedAcpmId,
                  {
                    closureAnalysis: closureAnalysis.trim(),
                    closureEvidenceUrl: closureEvidenceUrl || undefined,
                    closureEvidenceName: closureEvidenceName || 'evidencia-cierre.jpg',
                    closureVerifiedBy: closureVerifiedBy.trim(),
                    copasstActaNumber: closureActaNumber.trim() || undefined,
                    closedDate: closureDate || new Date().toISOString().substring(0, 10)
                  }
                );

                setClosingReport(null);
              }}
              className="space-y-3.5 text-xs"
            >
              {/* Análisis de Causalidad y Solución (OBLIGATORIO) */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  1. Análisis Técnico de Causalidad y Solución Implementada <span className="text-rose-600">*</span>:
                </label>
                <textarea
                  rows={3}
                  required
                  value={closureAnalysis}
                  onChange={(e) => setClosureAnalysis(e.target.value)}
                  placeholder="Detalle el análisis de la causa raíz, la intervención correctiva ejecutada y la verificación técnica en campo que sustenta que el riesgo fue mitigado de forma efectiva..."
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  Obligatorio: Sustente técnicamente el motivo del cierre (no cerrar por cerrar).
                </span>
              </div>

              {/* Responsable de Validación y Acta COPASST */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    2. Validado y Verificado por <span className="text-rose-600">*</span>:
                  </label>
                  <MasterWorkerDropdown
                    value={closureVerifiedBy}
                    onChange={val => setClosureVerifiedBy(val)}
                    required
                    placeholder="Seleccione responsable verificador de la base de trabajadores..."
                    className="w-full p-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    3. Acta / Soporte COPASST:
                  </label>
                  <input
                    type="text"
                    value={closureActaNumber}
                    onChange={(e) => setClosureActaNumber(e.target.value)}
                    placeholder="Ej: Acta Ordinaria No. 04-2026"
                    className="w-full p-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Fecha de Cierre */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  4. Fecha Efectiva del Cierre:
                </label>
                <input
                  type="date"
                  required
                  value={closureDate}
                  onChange={(e) => setClosureDate(e.target.value)}
                  className="w-full sm:w-1/2 p-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              {/* Carga de Evidencia Fotográfica / Documento */}
              <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <label className="block text-xs font-bold text-slate-800">
                  5. Evidencia de Cierre (Fotografía o Soporte de Intervención):
                </label>

                {/* Subir archivo local o tomar foto */}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:border-emerald-500 rounded-lg text-slate-700 text-xs font-semibold shadow-sm transition-all">
                    <Upload className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Subir Foto / Archivo</span>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            setClosureEvidenceUrl(event.target?.result as string);
                            setClosureEvidenceName(file.name);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>

                  {/* Ejemplos predefinidos para demostración rápida */}
                  <span className="text-[10px] text-slate-500">o cargar ejemplo:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setClosureEvidenceUrl('https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=600&q=80');
                      setClosureEvidenceName('foto-reparacion-en-campo.jpg');
                    }}
                    className="text-[10px] text-emerald-700 hover:text-emerald-900 bg-emerald-50 px-2 py-1 rounded border border-emerald-200 font-medium"
                  >
                    Foto Reparación
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setClosureEvidenceUrl('https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=600&q=80');
                      setClosureEvidenceName('inspeccion-verificacion-copasst.jpg');
                    }}
                    className="text-[10px] text-emerald-700 hover:text-emerald-900 bg-emerald-50 px-2 py-1 rounded border border-emerald-200 font-medium"
                  >
                    Foto Mantenimiento
                  </button>
                </div>

                {/* Vista previa de la evidencia */}
                {closureEvidenceUrl && (
                  <div className="pt-2 flex items-center gap-3">
                    <img
                      src={closureEvidenceUrl}
                      alt="Vista previa evidencia"
                      className="w-14 h-14 object-cover rounded-lg border border-emerald-300 shadow-sm"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-slate-800 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5 text-emerald-600" /> {closureEvidenceName || 'Evidencia cargada exitosamente'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setClosureEvidenceUrl('');
                          setClosureEvidenceName('');
                        }}
                        className="text-[10px] text-rose-600 hover:underline block mt-0.5"
                      >
                        Quitar evidencia
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Mensaje de auditoría */}
              <div className="bg-amber-50 p-2.5 rounded-lg border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Control de Calidad SG-SST:</strong> Al guardar, este reporte pasará a estado <strong>CERRADO EFECTIVO</strong> y registrará trazabilidad inmodificable para auditorías del Ministerio de Trabajo y la ARL.
                </span>
              </div>

              {/* Botones de acción */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setClosingReport(null)}
                  className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 text-xs font-bold transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Guardar Cierre con Análisis & Evidencias
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ZOOM DE EVIDENCIA DE CIERRE */}
      {previewEvidenceModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-4 shadow-2xl border border-slate-300 space-y-3 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-emerald-600" />
                {previewEvidenceModal.title}
              </span>
              <button
                onClick={() => setPreviewEvidenceModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex justify-center bg-slate-950 rounded-xl overflow-hidden max-h-[70vh]">
              <img
                src={previewEvidenceModal.url}
                alt="Evidencia ampliada"
                className="object-contain max-h-[70vh] w-auto"
              />
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: GESTIÓN INTEGRAL DE ACCIONES Y CONTROLES DEL PELIGRO */}
      {/* ============================================================== */}
      {isActionsModalOpen && selectedHazardForActions && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-200 pb-3 gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md font-mono font-bold text-xs bg-slate-900 text-white">
                    {selectedHazardForActions.code}
                  </span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">
                    Acciones y Verificación de Controles
                  </h2>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${getHazardControlStatus(selectedHazardForActions) === 'VERIFICADA'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : getHazardControlStatus(selectedHazardForActions) === 'IMPLEMENTADA'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}>
                    {getHazardControlStatus(selectedHazardForActions) === 'VERIFICADA' && '✓ Controles Verificados'}
                    {getHazardControlStatus(selectedHazardForActions) === 'IMPLEMENTADA' && '✓ Controles Implementados'}
                    {getHazardControlStatus(selectedHazardForActions) === 'EN_EJECUCION' && '∿ Controles en Ejecución'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  <strong>Proceso:</strong> {selectedHazardForActions.process} • <strong>Actividad:</strong> {selectedHazardForActions.activity} • <strong>Peligro:</strong> {selectedHazardForActions.hazardTitle || selectedHazardForActions.hazardDescription.split(':')[0]}
                </p>
              </div>

              <button
                onClick={() => setIsActionsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sub-Tabs de Navegación del Modal */}
            <div className="flex border-b border-slate-200 gap-2">
              <button
                onClick={() => setActionsActiveSubTab('ACPMS')}
                className={`py-2 px-3.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all cursor-pointer ${actionsActiveSubTab === 'ACPMS'
                  ? 'border-indigo-600 text-indigo-700 bg-indigo-50/50 rounded-t-lg'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
              >
                <FolderArchive className="w-3.5 h-3.5" />
                <span>Acciones ACPM ({getHazardLinkedAcpms(selectedHazardForActions).length})</span>
              </button>

              <button
                onClick={() => setActionsActiveSubTab('MEASURES')}
                className={`py-2 px-3.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all cursor-pointer ${actionsActiveSubTab === 'MEASURES'
                  ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50 rounded-t-lg'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Medidas por Jerarquía (5 Niveles)</span>
              </button>

              <button
                onClick={() => setActionsActiveSubTab('RESIDUAL')}
                className={`py-2 px-3.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all cursor-pointer ${actionsActiveSubTab === 'RESIDUAL'
                  ? 'border-teal-600 text-teal-700 bg-teal-50/50 rounded-t-lg'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Verificación & Riesgo Residual GTC 45</span>
              </button>
            </div>

            {/* TAB 1: ACCIONES ACPM VINCULADAS */}
            {actionsActiveSubTab === 'ACPMS' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Acciones Correctivas, Preventivas y de Mejora vinculadas a {selectedHazardForActions.code}:
                  </span>
                  {!isCreatingAcpm && (
                    <button
                      onClick={() => setIsCreatingAcpm(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-all shadow-xs cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Crear Acción ACPM Vinculada</span>
                    </button>
                  )}
                </div>

                {/* Formulario para Crear Acción ACPM */}
                {isCreatingAcpm && (
                  <form onSubmit={handleCreateAcpmForHazard} className="bg-indigo-50/60 p-4 rounded-xl border border-indigo-200 space-y-3 animate-in fade-in duration-150 text-xs">
                    <div className="flex items-center justify-between pb-1 border-b border-indigo-200/80">
                      <span className="font-bold text-indigo-900 flex items-center gap-1.5">
                        <FolderArchive className="w-4 h-4 text-indigo-600" />
                        Nueva Acción ACPM para {selectedHazardForActions.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsCreatingAcpm(false)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="font-semibold text-slate-700 block mb-1">Título de la Acción:</label>
                        <input
                          type="text"
                          value={newAcpmTitle}
                          onChange={(e) => setNewAcpmTitle(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                          required
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Tipo de Acción:</label>
                        <select
                          value={newAcpmType}
                          onChange={(e) => setNewAcpmType(e.target.value as any)}
                          className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                        >
                          <option value="CORRECTIVA">Acción Correctiva</option>
                          <option value="PREVENTIVA">Acción Preventiva</option>
                          <option value="MEJORA">Acción de Mejora</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Responsable:</label>
                        <input
                          type="text"
                          value={newAcpmResponsible}
                          onChange={(e) => setNewAcpmResponsible(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                          required
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Fecha Compromiso:</label>
                        <input
                          type="date"
                          value={newAcpmDueDate}
                          onChange={(e) => setNewAcpmDueDate(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                          required
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Prioridad:</label>
                        <select
                          value={newAcpmPriority}
                          onChange={(e) => setNewAcpmPriority(e.target.value as any)}
                          className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                        >
                          <option value="ALTA">Alta</option>
                          <option value="MEDIA">Media</option>
                          <option value="BAJA">Baja</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Acción Inmediata (Corrección):</label>
                      <input
                        type="text"
                        value={newAcpmImmediate}
                        onChange={(e) => setNewAcpmImmediate(e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                        placeholder="ej: Señalización preventiva inmediata y restricción temporal de tarea"
                      />
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Acción de Fondo (Plan Correctivo / Preventivo):</label>
                      <textarea
                        value={newAcpmCorrective}
                        onChange={(e) => setNewAcpmCorrective(e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs"
                        rows={2}
                        placeholder="Describa el plan de intervención técnica o administrativa para eliminar la causa raíz..."
                        required
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsCreatingAcpm(false)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-all shadow-xs cursor-pointer"
                      >
                        Guardar y Vincular Acción ACPM
                      </button>
                    </div>
                  </form>
                )}

                {/* Lista de ACPMs vinculadas */}
                {(() => {
                  const linked = getHazardLinkedAcpms(selectedHazardForActions);
                  if (linked.length === 0) {
                    return (
                      <div className="p-6 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center space-y-2">
                        <FolderArchive className="w-8 h-8 text-slate-400 mx-auto" />
                        <p className="text-xs font-bold text-slate-700">No hay acciones ACPM formalmente registradas para este peligro.</p>
                        <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                          Al hacer clic en "+ Crear Acción ACPM Vinculada", se generará automáticamente una acción en el módulo ACPM con trazabilidad completa a este peligro.
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-2.5">
                      {linked.map(acpm => (
                        <div key={acpm.id} className="p-3 bg-white rounded-xl border border-slate-200 hover:border-indigo-300 transition-all shadow-2xs space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                                {acpm.code}
                              </span>
                              <span className="font-bold text-slate-900 text-xs">{acpm.title}</span>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${acpm.actionType === 'CORRECTIVA' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                                acpm.actionType === 'PREVENTIVA' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                                  'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                }`}>
                                {acpm.actionType}
                              </span>
                            </div>

                            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${acpm.status === 'CERRADA' ? 'bg-emerald-100 text-emerald-800' :
                              acpm.status === 'EN_EJECUCION' ? 'bg-blue-100 text-blue-800' :
                                acpm.status === 'PENDIENTE_VERIFICACION' ? 'bg-purple-100 text-purple-800' :
                                  'bg-amber-100 text-amber-800'
                              }`}>
                              {acpm.status.replace(/_/g, ' ')}
                            </span>
                          </div>

                          <p className="text-slate-600 text-[11px] leading-relaxed">
                            <strong>Plan correctivo:</strong> {acpm.correctiveAction || acpm.immediateAction || 'Sin descripción detallada.'}
                          </p>

                          <div className="flex flex-wrap items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                            <span>Responsable: <strong>{acpm.responsibleName}</strong></span>
                            <span>Vencimiento: <strong>{acpm.dueDate}</strong></span>
                            <span>Etapa: <strong>{acpm.stage || 'EJECUCION'}</strong></span>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* TAB 2: MEDIDAS DE INTERVENCIÓN POR JERARQUÍA */}
            {actionsActiveSubTab === 'MEASURES' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">
                      Jerarquía de Medidas de Intervención (Decreto 1072 Art. 2.2.4.6.24)
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Actualice el estado de ejecución de cada control para sincronizar el estado global del peligro en tiempo real.
                    </span>
                  </div>
                  <button
                    onClick={handleSaveMeasuresStatus}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Guardar Estados de Medidas</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {editableMeasures.map((measure, idx) => {
                    const hierarchyNames: Record<string, { label: string; color: string; desc: string }> = {
                      ELIMINACION: { label: '1. Eliminación', color: 'border-l-rose-500 bg-rose-50/30 text-rose-800', desc: 'Modificar diseño o proceso para suprimir el peligro por completo.' },
                      SUSTITUCION: { label: '2. Sustitución', color: 'border-l-purple-500 bg-purple-50/30 text-purple-800', desc: 'Reemplazar el elemento o químico peligroso por uno de menor riesgo.' },
                      CONTROLES_INGENIERIA: { label: '3. Controles de Ingeniería', color: 'border-l-teal-500 bg-teal-50/30 text-teal-800', desc: 'Aislamiento, guardas, extractores, sensores o dispositivos de seguridad.' },
                      CONTROLES_ADMINISTRATIVOS: { label: '4. Controles Administrativos', color: 'border-l-amber-500 bg-amber-50/30 text-amber-800', desc: 'Procedimientos, señalización, inspecciones y capacitación obligatoria.' },
                      EPP: { label: '5. EPP Certificado', color: 'border-l-emerald-500 bg-emerald-50/30 text-emerald-800', desc: 'Equipos y elementos de protección personal normativos.' }
                    };

                    const info = hierarchyNames[measure.hierarchyType || ''] || { label: measure.hierarchyType || 'Medida', color: 'border-l-slate-400 bg-slate-50 text-slate-800', desc: '' };

                    return (
                      <div key={idx} className={`p-3 rounded-xl border border-slate-200 border-l-4 ${info.color} space-y-2 bg-white shadow-2xs`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-xs text-slate-900">{info.label}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-500 font-semibold">Estado de la Medida:</span>
                            <select
                              value={measure.status}
                              onChange={(e) => {
                                const newSt = e.target.value as InterventionExecutionStatus;
                                setEditableMeasures(prev => prev.map((m, i) => i === idx ? { ...m, status: newSt } : m));
                              }}
                              className={`text-xs font-bold py-1 px-2.5 rounded-lg border cursor-pointer ${measure.status === 'VERIFICADO' || measure.status === 'IMPLEMENTADA_VERIFICADA' ? 'bg-emerald-50 text-emerald-800 border-emerald-300' :
                                measure.status === 'IMPLEMENTADO' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                  measure.status === 'EN_EJECUCION' ? 'bg-blue-50 text-blue-800 border-blue-200' :
                                    'bg-slate-50 text-slate-700 border-slate-300'
                                }`}
                            >
                              <option value="PROPUESTA">Propuesta / Planificada</option>
                              <option value="EN_EJECUCION">En Ejecución Activa</option>
                              <option value="IMPLEMENTADO">Implementada en Campo</option>
                              <option value="VERIFICADO">Verificada & Eficaz</option>
                              <option value="DESCARTADA">No Viable / Descartada</option>
                            </select>
                          </div>
                        </div>

                        <p className="text-slate-800 text-xs font-medium">
                          {measure.proposedMeasure || 'Medida no formulada'}
                        </p>

                        <div className="flex flex-wrap items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                          <span>Responsable: <strong>{measure.responsible || 'No asignado'}</strong></span>
                          <span>Fecha estimada: <strong>{measure.targetDate || 'No definida'}</strong></span>
                          <span>Evidencia: <strong>{measure.evidence || 'Acta / Registro'}</strong></span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 3: VERIFICACIÓN Y RIESGO RESIDUAL GTC 45 */}
            {actionsActiveSubTab === 'RESIDUAL' && (
              <div className="space-y-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-teal-600" />
                        Revaloración de Riesgo Residual GTC 45
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Permite verificar cuantitativamente cómo los controles implementados redujeron el nivel de deficiencia y la probabilidad.
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        setIsActionsModalOpen(false);
                        handleOpenResidualModal(selectedHazardForActions);
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{selectedHazardForActions.residualEvaluation ? 'Actualizar Valoración Residual' : 'Registrar Valoración Residual'}</span>
                    </button>
                  </div>

                  {selectedHazardForActions.residualEvaluation ? (
                    <div className="p-3 bg-white rounded-lg border border-teal-200 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                        <span className="font-bold text-teal-900">
                          ✓ Evaluación Residual Registrada ({selectedHazardForActions.residualEvaluation.evaluationDate})
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full font-bold text-xs bg-emerald-100 text-emerald-800">
                          Nivel Residual {selectedHazardForActions.residualEvaluation.riskInterpretation} (NR {selectedHazardForActions.residualEvaluation.riskLevel})
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px]">
                        <div className="bg-slate-50 p-2 rounded">
                          <span className="text-slate-500 block text-[10px]">Deficiencia (ND)</span>
                          <span className="font-mono font-bold text-slate-800">{selectedHazardForActions.residualEvaluation.deficiencyLevel}</span>
                        </div>
                        <div className="bg-slate-50 p-2 rounded">
                          <span className="text-slate-500 block text-[10px]">Exposición (NE)</span>
                          <span className="font-mono font-bold text-slate-800">{selectedHazardForActions.residualEvaluation.exposureLevel}</span>
                        </div>
                        <div className="bg-slate-50 p-2 rounded">
                          <span className="text-slate-500 block text-[10px]">Probabilidad (NP)</span>
                          <span className="font-mono font-bold text-slate-800">{selectedHazardForActions.residualEvaluation.probabilityLevel}</span>
                        </div>
                        <div className="bg-slate-50 p-2 rounded">
                          <span className="text-slate-500 block text-[10px]">Consecuencia (NC)</span>
                          <span className="font-mono font-bold text-slate-800">{selectedHazardForActions.residualEvaluation.consequenceLevel}</span>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-700 bg-slate-50 p-2.5 rounded">
                        <strong>Controles implementados y verificados:</strong> {selectedHazardForActions.residualEvaluation.implementedControlsSummary}
                      </div>

                      <div className="text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded">
                        <strong>Justificación técnica:</strong> {selectedHazardForActions.residualEvaluation.justification}
                      </div>
                    </div>
                  ) : (
                    <div className="p-5 bg-white rounded-lg border border-dashed border-slate-300 text-center space-y-2">
                      <ShieldAlert className="w-8 h-8 text-amber-500 mx-auto" />
                      <p className="text-xs font-bold text-slate-800">Este peligro no cuenta aún con revaloración residual formal.</p>
                      <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                        Al verificar los controles en campo, la deficiencia se reduce y el riesgo residual desciende normativamente.
                      </p>
                      <button
                        onClick={() => {
                          handleQuickVerifyControls(selectedHazardForActions);
                          setIsActionsModalOpen(false);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-all shadow-xs cursor-pointer mt-1"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Verificar Controles en Campo Ahora</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setIsActionsModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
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
