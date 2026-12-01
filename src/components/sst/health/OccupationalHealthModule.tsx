// src/components/sst/health/OccupationalHealthModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import { LinkToAnnualPlanWidget, createInitialPatLinkConfig } from '@/components/sst/annual-plan/LinkToAnnualPlanWidget';
import { AbsenteeismIncapacitiesSection } from './AbsenteeismIncapacitiesSection';
import {
  MedicalExamType,
  MedicalAptitudeConcept,
  OccupationalMedicalExamRecord,
  ProfesiogramItem,
  MedicalRestrictionCase,
  PreventiveHealthActivity,
  RecommendationLetterVersion
} from '@/types/occupational-health';
import {
  getExamTypeLabel,
  getAptitudeLabel,
  printRecommendationLetterPdf,
  printHealthProcedurePdf
} from './occupationalHealthPdfHelper';
import {
  getStoredSociodemographicResponses,
  computeSociodemographicMetrics,
  printSociodemographicProfilePdf
} from '@/lib/sociodemographic-storage';
import {
  HeartPulse,
  Activity,
  UserCheck,
  FileCheck2,
  Stethoscope,
  ShieldAlert,
  Droplets,
  FileText,
  Search,
  PlusCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Building2,
  FolderArchive,
  Download,
  Users,
  ClipboardList,
  Eye,
  Check,
  X,
  Lock,
  Unlock,
  Upload,
  BookOpen,
  ArrowLeft,
  Printer,
  GraduationCap,
  Leaf,
  History,
  ExternalLink,
  Paperclip,
  Calendar
} from 'lucide-react';

export const OccupationalHealthModule: React.FC = () => {
  const {
    organization,
    occupationalHealthState,
    addOccupationalExam,
    updateOccupationalExam,
    updateHealthDiagnostic,
    updateHealthCustody,
    addProfesiogramItem,
    updateProfesiogramItem,
    transmitProfesiogramToIps,
    updateMedicalRestriction,
    generateAcpmFromRestriction,
    addHealthPromotionSession,
    addPreventiveHealthActivity,
    updatePreventiveHealthActivity,
    addHygieneInspection,
    updateHealthProcedureSection,
    resetHealthProcedureSectionToDefault,
    approveHealthProcedure,
    registerHealthInRepository,
    linkModuleActivityToAnnualPlan,
    syncModuleExecutionToAnnualPlan,
    documentManagementState,
    showNotification,
    workers,
    hazardsGlobalState,
    trainingState,
    pgirsRecords,
    setActiveTab,
    sstResponsible,
    epidemiologyGlobalState,
    addAbsenteeismRecord,
    updateAbsenteeismRecord
  } = useApp();

  const sociodemoSummary = useMemo(() => {
    const stored = getStoredSociodemographicResponses(organization.nit);
    return computeSociodemographicMetrics(workers, stored);
  }, [workers, organization.nit]);

  const openWorkersSociodemographicTab = () => {
    try {
      sessionStorage.setItem('agae_workers_subtab', 'SOCIODEMOGRAPHIC');
      window.dispatchEvent(new Event('agae-workers-subtab'));
    } catch {
      // ignore
    }
    setActiveTab('workers');
  };

  const { defaultSstLeader, defaultSupervisor } = useMasterWorkerDefaults();

  // 5 Secciones Principales + vista de Procedimiento desde el encabezado
  type MainSectionKey = 'WORKERS_HEALTH' | 'EXAMS' | 'RECOMMENDATIONS' | 'PROMOTION' | 'INCAPACITIES';
  const [activeSection, setActiveSection] = useState<MainSectionKey>('WORKERS_HEALTH');
  const [showProcedureView, setShowProcedureView] = useState(false);

  // Acceso restringido a soportes médicos confidenciales (Res. 1843 de 2025 / Res. 1918 de 2009)
  const [confidentialAccessUnlocked, setConfidentialAccessUnlocked] = useState(false);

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
        if (data.code === 'PR-SGSST-MED-006' || (data.sstSub === 'HEALTH' && data.subView === 'PROCEDURE')) {
          setShowProcedureView(true);
        } else if (data.code === 'FT-SGSST-MED-007' || (data.sstSub === 'HEALTH' && data.subView === 'EXAMS')) {
          setShowProcedureView(false);
          setActiveSection('EXAMS');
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

  const activeWorkers = useMemo(
    () => (workers || []).filter((w) => w.status !== 'INACTIVO'),
    [workers]
  );

  // --- PESTAÑA 1: SALUD DE LOS TRABAJADORES ---
  const [workerSearch, setWorkerSearch] = useState('');
  const [isEditingDiagnostic, setIsEditingDiagnostic] = useState(false);
  const diagnostic = occupationalHealthState.diagnostic;
  const [diagPeriod, setDiagPeriod] = useState(diagnostic.period || '2026');
  const [diagIps, setDiagIps] = useState(diagnostic.ipsName || '');
  const [diagDoctor, setDiagDoctor] = useState(diagnostic.evaluatingDoctor || '');
  const [diagLicense, setDiagLicense] = useState(diagnostic.medicalLicense || '');
  const [diagSummary, setDiagSummary] = useState(diagnostic.executiveSummary || '');
  const [diagNeeds, setDiagNeeds] = useState(
    diagnostic.generalInterventionNeeds ||
    (diagnostic.conclusions || []).join('\n') ||
    'Fortalecer pausas activas osteomusculares, higiene visual y prevención de riesgo cardiovascular.'
  );
  const [diagPdfFile, setDiagPdfFile] = useState(
    diagnostic.consolidatedPdfFileName || 'Informe_Diagnostico_Condiciones_Salud_2026.pdf'
  );

  const handleSaveDiagnostic = (e: React.FormEvent) => {
    e.preventDefault();
    updateHealthDiagnostic({
      period: diagPeriod,
      ipsName: diagIps,
      evaluatingDoctor: diagDoctor,
      medicalLicense: diagLicense,
      executiveSummary: diagSummary,
      generalInterventionNeeds: diagNeeds,
      consolidatedPdfFileName: diagPdfFile
    });
    setIsEditingDiagnostic(false);
  };

  // Relación de trabajadores de la base maestra con su última evaluación médica
  const workersHealthRows = useMemo(() => {
    return activeWorkers
      .map((w) => {
        const fullName = `${w.firstName} ${w.lastName}`.trim();
        const matchingExams = occupationalHealthState.exams.filter(
          (ex) =>
            ex.workerId === w.id ||
            (ex.documentNumber && ex.documentNumber.replace(/\D/g, '') === w.docNumber.replace(/\D/g, ''))
        );
        const latestExam = matchingExams[0];
        return {
          worker: w,
          fullName,
          latestExam,
          evaluated: Boolean(latestExam || (w.occupationalExams && w.occupationalExams.length > 0))
        };
      })
      .filter(
        (r) =>
          !workerSearch ||
          (r.fullName || '').toLowerCase().includes(workerSearch.toLowerCase()) ||
          r.worker.docNumber.includes(workerSearch) ||
          (r.worker?.position || '').toLowerCase().includes(workerSearch.toLowerCase()) ||
          (r.worker?.area || '').toLowerCase().includes(workerSearch.toLowerCase())
      );
  }, [activeWorkers, occupationalHealthState.exams, workerSearch]);

  // --- PESTAÑA 2: EXÁMENES MÉDICOS OCUPACIONALES + PROFESIOGRAMA + CUSTODIA ---
  const [examSearch, setExamSearch] = useState('');
  const [examTypeFilter, setExamTypeFilter] = useState<'TODOS' | MedicalExamType>('TODOS');
  const [examStatusFilter, setExamStatusFilter] = useState<'TODOS' | 'VIGENTE' | 'POR_VENCER' | 'VENCIDO'>('TODOS');

  // Modal: + REGISTRAR EXAMEN MÉDICO
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [examType, setExamType] = useState<MedicalExamType>('PERIODICO');
  const [examDate, setExamDate] = useState(new Date().toISOString().substring(0, 10));
  const [examIps, setExamIps] = useState(
    occupationalHealthState.custody?.ipsName || 'IPS Salud Laboral & Prevención Integral S.A.S.'
  );
  const [examDoctor, setExamDoctor] = useState(
    occupationalHealthState.custody?.custodianDoctor || 'Dra. Carolina Villa Restrepo'
  );
  const [examAptitude, setExamAptitude] = useState<MedicalAptitudeConcept>('APTO_CON_RECOMENDACIONES');
  const [examRecommendations, setExamRecommendations] = useState('');
  const [examHasRestrictions, setExamHasRestrictions] = useState(false);
  const [examRestrictions, setExamRestrictions] = useState('');
  const [examValidity, setExamValidity] = useState('6 meses / Control periódico');
  const [examNextDate, setExamNextDate] = useState(
    new Date(Date.now() + 365 * 86400000).toISOString().substring(0, 10)
  );
  const [examConceptPdf, setExamConceptPdf] = useState('');
  const [examComplementaryFiles, setExamComplementaryFiles] = useState<string[]>([]);

  const selectedWorkerObj = useMemo(
    () => activeWorkers.find((w) => w.id === selectedWorkerId),
    [activeWorkers, selectedWorkerId]
  );

  // Modal: Vista previa y generación de CARTA DE RECOMENDACIONES PDF
  const [letterPreviewExamId, setLetterPreviewExamId] = useState<string | null>(null);
  const letterPreviewExam = useMemo(
    () => occupationalHealthState.exams.find((e) => e.id === letterPreviewExamId) || null,
    [occupationalHealthState.exams, letterPreviewExamId]
  );
  const [letterCommunicatedBy, setLetterCommunicatedBy] = useState(defaultSstLeader || 'Responsable SG-SST');
  const [letterCommunicatedRole, setLetterCommunicatedRole] = useState('Responsable del SG-SST');
  const [letterAdminInstructions, setLetterAdminInstructions] = useState(
    '1. Cumplir estrictamente las recomendaciones médicas transcritas en el presente documento durante su jornada laboral.\n2. Informar oportunamente al área de Seguridad y Salud en el Trabajo (SG-SST) y a su jefe inmediato cualquier novedad o dificultad en su aplicación.\n3. Asistir a los controles periódicos y actividades de promoción y prevención programadas por la empresa.'
  );

  // Sub-panel desplegable en Pestaña 2: Profesiograma y Custodia Documental
  const [examsSubPanel, setExamsSubPanel] = useState<'NONE' | 'PROFESIOGRAMA' | 'CUSTODIA'>('NONE');

  // Formulario Profesiograma (validado por médico del trabajo)
  const [isProfModalOpen, setIsProfModalOpen] = useState(false);
  const [profPositionTitle, setProfPositionTitle] = useState('');
  const [profArea, setProfArea] = useState('Operaciones');
  const [profRiskArl, setProfRiskArl] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [profHazards, setProfHazards] = useState('Biomecánico, Psicosocial, Locativo');
  const [profExamsDefined, setProfExamsDefined] = useState(
    'Evaluación médica ocupacional con énfasis osteomuscular, Visiometría, Audiometría'
  );
  const [profContraindications, setProfContraindications] = useState(
    'Restricciones definidas según criterio del médico especialista en medicina del trabajo'
  );
  const [profVersion, setProfVersion] = useState('v001');
  const [profUpdatedDate, setProfUpdatedDate] = useState(new Date().toISOString().substring(0, 10));
  const [profValidatedDoctor, setProfValidatedDoctor] = useState(
    occupationalHealthState.custody?.custodianDoctor || 'Dra. Carolina Villa Restrepo'
  );
  const [profDoctorLicense, setProfDoctorLicense] = useState(
    occupationalHealthState.custody?.ipsSstLicense || 'LIC-MED-SST-2021-0412'
  );
  const [profApprovedFile, setProfApprovedFile] = useState('Profesiograma_Aprobado_Medicina_Laboral.pdf');

  // Cargos de la empresa pendientes de incluir o actualizar en el profesiograma
  const missingProfesiogramPositions = useMemo(() => {
    const workerPositions = Array.from(new Set(activeWorkers.map((w) => w.position).filter(Boolean)));
    const coveredPositions = new Set(
      occupationalHealthState.profesiograms.map((p) => (p.positionTitle || '').toLowerCase().trim())
    );
    return workerPositions.filter((pos) => !coveredPositions.has(pos.toLowerCase().trim()));
  }, [activeWorkers, occupationalHealthState.profesiograms]);

  // Formulario Custodia de Historias Clínicas
  const custody = occupationalHealthState.custody;
  const [custIpsName, setCustIpsName] = useState(custody.ipsName);
  const [custIpsNit, setCustIpsNit] = useState(custody.ipsNit);
  const [custLicense, setCustLicense] = useState(custody.ipsSstLicense);
  const [custDoctor, setCustDoctor] = useState(custody.custodianDoctor);
  const [custAgreementDate, setCustAgreementDate] = useState(custody.agreementDate);
  const [custValidUntil, setCustValidUntil] = useState(custody.validUntil);
  const [custContractFile, setCustContractFile] = useState(
    custody.contractFileName || 'Convenio_Custodia_Historias_Clinicas_IPS.pdf'
  );
  const [custContractFileUrl, setCustContractFileUrl] = useState<string | undefined>(
    custody.contractFileUrl
  );
  const [custSearch, setCustSearch] = useState('');
  const [custYearFilter, setCustYearFilter] = useState<string>('TODOS');
  const [custStatusFilter, setCustStatusFilter] = useState<string>('TODOS');
  const [examYearFilter, setExamYearFilter] = useState<string>('TODOS');

  const custodyArchiveList = useMemo(() => {
    const history = Array.isArray(occupationalHealthState.custodyHistory)
      ? occupationalHealthState.custodyHistory
      : [];
    const baseList =
      history.length > 0
        ? history
        : occupationalHealthState.custody?.ipsName
          ? [
            {
              ...occupationalHealthState.custody,
              id: occupationalHealthState.custody.id || 'cust-current',
              year:
                occupationalHealthState.custody.year ||
                Number(String(occupationalHealthState.custody.agreementDate || '2026').slice(0, 4)) ||
                new Date().getFullYear(),
              registeredAt:
                occupationalHealthState.custody.registeredAt ||
                occupationalHealthState.custody.agreementDate ||
                new Date().toISOString().substring(0, 10),
              documentCode: occupationalHealthState.custody.documentCode || 'CON-SGSST-MED-003'
            }
          ]
          : [];
    return baseList;
  }, [occupationalHealthState.custodyHistory, occupationalHealthState.custody]);

  const availableCustodyYears = useMemo(() => {
    const years = new Set<string>();
    custodyArchiveList.forEach(c => {
      const y = String(c.year || String(c.registeredAt || c.agreementDate || '').slice(0, 4));
      if (y && /^\d{4}$/.test(y)) years.add(y);
    });
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [custodyArchiveList]);

  const filteredCustodyArchive = useMemo(() => {
    const q = (custSearch || '').toLowerCase().trim();
    return custodyArchiveList.filter(item => {
      const itemYear = String(item.year || String(item.registeredAt || item.agreementDate || '').slice(0, 4));
      const matchYear = custYearFilter === 'TODOS' || itemYear === custYearFilter;
      const matchStatus = custStatusFilter === 'TODOS' || item.verifiedStatus === custStatusFilter;
      const matchText =
        !q ||
        (item.ipsName || '').toLowerCase().includes(q) ||
        (item.ipsNit || '').toLowerCase().includes(q) ||
        (item.custodianDoctor || '').toLowerCase().includes(q) ||
        (item.ipsSstLicense || '').toLowerCase().includes(q) ||
        (item.contractFileName || '').toLowerCase().includes(q) ||
        (item.documentCode || '').toLowerCase().includes(q);
      return matchYear && matchStatus && matchText;
    });
  }, [custodyArchiveList, custSearch, custYearFilter, custStatusFilter]);

  const custodyDocInRepository = useMemo(() => {
    return (documentManagementState?.documents || []).find(d => d.code === 'CON-SGSST-MED-003') || null;
  }, [documentManagementState?.documents]);

  const availableExamYears = useMemo(() => {
    const years = new Set<string>();
    (occupationalHealthState.exams || []).forEach(ex => {
      const y = String(ex.examDate || '').slice(0, 4);
      if (y && /^\d{4}$/.test(y)) years.add(y);
    });
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [occupationalHealthState.exams]);

  // --- PESTAÑA 3: RECOMENDACIONES Y RESTRICCIONES (ALIMENTADA AUTOMÁTICAMENTE) ---
  const [recSearch, setRecSearch] = useState('');
  const [recStatusFilter, setRecStatusFilter] = useState<string>('TODOS');
  const [selectedFollowUpItem, setSelectedFollowUpItem] = useState<{
    kind: 'EXAM' | 'RESTRICTION';
    exam?: OccupationalMedicalExamRecord;
    restriction?: MedicalRestrictionCase;
  } | null>(null);
  const [historyPreviewItem, setHistoryPreviewItem] = useState<{
    kind: 'EXAM' | 'RESTRICTION';
    exam?: OccupationalMedicalExamRecord;
    restriction?: MedicalRestrictionCase;
    workerName: string;
    role: string;
  } | null>(null);

  const [followUpMeasures, setFollowUpMeasures] = useState('');
  const [followUpResponsible, setFollowUpResponsible] = useState(defaultSstLeader || 'Responsable SG-SST');
  const [followUpNextDate, setFollowUpNextDate] = useState(
    new Date(Date.now() + 60 * 86400000).toISOString().substring(0, 10)
  );
  const [followUpState, setFollowUpState] = useState<'PENDIENTE' | 'EN_SEGUIMIENTO' | 'CUMPLIDO' | 'CERRADO'>(
    'EN_SEGUIMIENTO'
  );
  const [followUpEvidence, setFollowUpEvidence] = useState('');
  const [followUpEvidenceUrl, setFollowUpEvidenceUrl] = useState('');
  const [followUpWorkerComm, setFollowUpWorkerComm] = useState(true);
  const [acpmNoteFromFollowUp, setAcpmNoteFromFollowUp] = useState('');

  // Unificar recomendaciones provenientes de exámenes médicos + casos de restricciones sin duplicar
  const unifiedRecommendations = useMemo(() => {
    const rows: Array<{
      id: string;
      kind: 'EXAM' | 'RESTRICTION';
      workerName: string;
      documentNumber: string;
      position: string;
      area: string;
      examDate: string;
      typeLabel: string;
      medicalText: string;
      restrictionsText?: string;
      validity: string;
      responsible: string;
      status: 'PENDIENTE' | 'EN_SEGUIMIENTO' | 'CUMPLIDO' | 'CERRADO';
      nextReviewDate: string;
      examRef?: OccupationalMedicalExamRecord;
      restrictionRef?: MedicalRestrictionCase;
      linkedAcpmId?: string;
    }> = [];

    const linkedExamIds = new Set<string>();

    occupationalHealthState.restrictions.forEach((r) => {
      if (r.sourceExamId) linkedExamIds.add(r.sourceExamId);
      const linkedExam = r.sourceExamId
        ? occupationalHealthState.exams.find((e) => e.id === r.sourceExamId)
        : occupationalHealthState.exams.find(
          (e) => (e.workerName || '').toLowerCase() === (r.workerName || '').toLowerCase()
        );

      const normStatus: 'PENDIENTE' | 'EN_SEGUIMIENTO' | 'CUMPLIDO' | 'CERRADO' =
        r.followUpStatus === 'PENDIENTE'
          ? 'PENDIENTE'
          : r.followUpStatus === 'CUMPLIDO' || r.followUpStatus === 'REUBICADO_ADAPTADO'
            ? 'CUMPLIDO'
            : r.followUpStatus === 'CERRADO' || r.followUpStatus === 'SUBSANADO_ALTA'
              ? 'CERRADO'
              : 'EN_SEGUIMIENTO';

      rows.push({
        id: r.id,
        kind: 'RESTRICTION',
        workerName: r.workerName,
        documentNumber: linkedExam?.documentNumber || '',
        position: r.position,
        area: r.area,
        examDate: r.examDate || r.startDate,
        typeLabel:
          r.recommendationType === 'RECOMENDACION_MEDICA'
            ? 'Recomendación médica'
            : r.recommendationType === 'AMBAS'
              ? 'Recomendación y Restricción'
              : `Restricción (${r.restrictionType})`,
        medicalText: r.detailedRestrictions,
        restrictionsText: linkedExam?.restrictionsSummary,
        validity: r.validityPeriod || `Revisión: ${r.reviewDate}`,
        responsible: r.supervisorName || defaultSstLeader || 'Responsable SG-SST',
        status: normStatus,
        nextReviewDate: r.reviewDate,
        examRef: linkedExam,
        restrictionRef: r,
        linkedAcpmId: r.linkedAcpmId
      });
    });

    occupationalHealthState.exams.forEach((ex) => {
      if (linkedExamIds.has(ex.id)) return;
      const hasRecOrRest =
        Boolean(ex.generalRecommendations?.trim()) ||
        Boolean(ex.hasRestrictions && ex.restrictionsSummary?.trim());
      if (!hasRecOrRest) return;

      rows.push({
        id: ex.id,
        kind: 'EXAM',
        workerName: ex.workerName,
        documentNumber: ex.documentNumber,
        position: ex.position,
        area: ex.area,
        examDate: ex.examDate,
        typeLabel: ex.hasRestrictions ? 'Recomendación y Restricción' : 'Recomendación médica',
        medicalText: ex.generalRecommendations,
        restrictionsText: ex.restrictionsSummary,
        validity: ex.recommendationsValidity || `Hasta ${ex.nextDueDate}`,
        responsible: ex.followUpResponsible || defaultSstLeader || 'Responsable SG-SST',
        status: ex.followUpStatus || 'PENDIENTE',
        nextReviewDate: ex.nextReviewDate || ex.nextDueDate,
        examRef: ex,
        linkedAcpmId: ex.linkedAcpmId
      });
    });

    return rows.filter((row) => {
      const matchQ =
        !recSearch ||
        (row.workerName || '').toLowerCase().includes(recSearch.toLowerCase()) ||
        (row.position || '').toLowerCase().includes(recSearch.toLowerCase()) ||
        (row.medicalText || '').toLowerCase().includes(recSearch.toLowerCase());
      const matchSt = recStatusFilter === 'TODOS' || row.status === recStatusFilter;
      return matchQ && matchSt;
    });
  }, [occupationalHealthState.restrictions, occupationalHealthState.exams, recSearch, recStatusFilter, defaultSstLeader]);

  // --- PESTAÑA 4: PROMOCIÓN Y PREVENCIÓN ---
  const [isAddActivityModalOpen, setIsAddActivityModalOpen] = useState(false);
  const [actName, setActName] = useState('');
  const [actType, setActType] = useState<PreventiveHealthActivity['activityType']>('ESTILOS_VIDA_SALUDABLE');
  const [actObjective, setActObjective] = useState('');
  const [actDate, setActDate] = useState(new Date().toISOString().substring(0, 10));
  const [actResponsible, setActResponsible] = useState(defaultSstLeader || 'Responsable SG-SST');
  const [actTargetPop, setActTargetPop] = useState('Todos los trabajadores de la organización');
  const [actStatus, setActStatus] = useState<PreventiveHealthActivity['executionStatus']>('PROGRAMADA');
  const [actEvidence, setActEvidence] = useState('');
  const [actEvidenceUrl, setActEvidenceUrl] = useState('');
  const [actObservations, setActObservations] = useState('');
  const [actLinkedTrainingId, setActLinkedTrainingId] = useState('');
  const [healthPatLinkConfig, setHealthPatLinkConfig] = useState(() =>
    createInitialPatLinkConfig({
      enabled: true,
      periodicity: 'SEMESTRAL',
      targetGoal: '100% de ejecución con registro de participación y evidencia'
    })
  );

  // Modal para pasar una actividad de Programada -> Ejecutada y cargar su evidencia en ese momento
  const [executingActivity, setExecutingActivity] = useState<PreventiveHealthActivity | null>(null);
  const [execDate, setExecDate] = useState(new Date().toISOString().substring(0, 10));
  const [execEvidenceFile, setExecEvidenceFile] = useState('');
  const [execEvidenceUrl, setExecEvidenceUrl] = useState('');
  const [execObservations, setExecObservations] = useState('');

  const openExecuteActivityModal = (act: PreventiveHealthActivity) => {
    setExecutingActivity(act);
    setExecDate(act.executedDate || new Date().toISOString().substring(0, 10));
    setExecEvidenceFile(act.executionStatus === 'EJECUTADA' ? act.evidenceFileName || '' : '');
    setExecEvidenceUrl(act.executionStatus === 'EJECUTADA' ? act.evidenceUrl || '' : '');
    setExecObservations(act.observations || '');
  };

  const handleConfirmExecuteActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!executingActivity) return;
    if (!execEvidenceFile.trim()) {
      showNotification('Por favor adjunte la evidencia de ejecución de la actividad.', 'warning');
      return;
    }
    updatePreventiveHealthActivity(executingActivity.id, {
      executionStatus: 'EJECUTADA',
      executedDate: execDate,
      evidenceFileName: execEvidenceFile.trim(),
      evidenceUrl: execEvidenceUrl || undefined,
      observations: execObservations.trim() || executingActivity.observations
    });
    setExecutingActivity(null);
    setExecEvidenceFile('');
    setExecEvidenceUrl('');
    setExecObservations('');
  };

  const preventiveActivitiesList = useMemo<PreventiveHealthActivity[]>(() => {
    const custom = occupationalHealthState.preventiveActivities || [];
    const customIds = new Set(custom.map((c) => c.id));
    const fromPrograms: PreventiveHealthActivity[] = occupationalHealthState.promotions
      .filter((p) => !customIds.has(p.id))
      .map((p) => ({
        id: p.id,
        name: p.name,
        activityType: 'ESTILOS_VIDA_SALUDABLE',
        objective: `Programa preventivo (${p.category}) • Cobertura actual: ${p.coveragePercentage}%`,
        scheduledDate: '2026-03-15',
        responsible: p.responsible,
        targetPopulation: `${p.targetWorkers} trabajadores convocados (${p.participantsCount} asistentes)`,
        executionStatus:
          p.status === 'COMPLETADO'
            ? 'EJECUTADA'
            : p.status === 'EN_EJECUCION'
              ? 'EN_EJECUCION'
              : 'PROGRAMADA',
        observations: `${p.executedSessions} sesiones ejecutadas`
      }));
    const fromHygiene: PreventiveHealthActivity[] = occupationalHealthState.hygiene
      .filter((h) => !customIds.has(h.id))
      .map((h) => ({
        id: h.id,
        name: `Inspección de Higiene, Saneamiento y Agua Potable (${h.siteName})`,
        activityType: 'CONTROL_AGUA_POTABLE',
        objective: `Verificación sanitaria de baterías de baños, comedor y potabilidad del agua (IRCA: ${h.waterQualityTest.ircaScore}%)`,
        scheduledDate: h.inspectionDate,
        responsible: h.inspector,
        targetPopulation: h.siteName,
        executionStatus: 'EJECUTADA',
        evidenceFileName: h.waterQualityTest.reportDocRef,
        observations: `Condición: ${h.hygieneCondition} • Cloro residual: ${h.waterQualityTest.chlorineResidualPpm} ppm`
      }));
    return [...custom, ...fromPrograms, ...fromHygiene];
  }, [
    occupationalHealthState.preventiveActivities,
    occupationalHealthState.promotions,
    occupationalHealthState.hygiene
  ]);

  // Edición de secciones del Procedimiento
  const [editingSectionNumber, setEditingSectionNumber] = useState<number | null>(null);
  const [editedSectionContent, setEditedSectionContent] = useState('');

  // --- 6. TABLERO DE CONTROL (8 INDICADORES AUTOMÁTICOS CON REGISTROS REALES) ---
  const dashboardMetrics = useMemo(() => {
    const evaluatedCount = Math.max(
      workersHealthRows.filter((r) => r.evaluated).length,
      occupationalHealthState.exams.length
    );
    const totalWorkers = Math.max(activeWorkers.length, evaluatedCount, 1);
    const coveragePct = Math.min(100, Math.round((evaluatedCount / totalWorkers) * 100));

    const pendingOrUpcomingExams =
      occupationalHealthState.exams.filter((e) => e.status === 'POR_VENCER' || e.status === 'VENCIDO')
        .length + Math.max(0, activeWorkers.length - evaluatedCount);

    const registeredConcepts = occupationalHealthState.exams.length;

    const generatedLettersCount = occupationalHealthState.exams.reduce(
      (acc, ex) => acc + (ex.letterHistory && ex.letterHistory.length > 0 ? 1 : 0),
      0
    );

    const pendingRecommendations = unifiedRecommendations.filter(
      (r) => r.status === 'PENDIENTE' || r.status === 'EN_SEGUIMIENTO'
    ).length;

    const activeRestrictions =
      occupationalHealthState.restrictions.filter(
        (r) => r.followUpStatus !== 'CERRADO' && r.followUpStatus !== 'SUBSANADO_ALTA'
      ).length +
      occupationalHealthState.exams.filter((e) => e.hasRestrictions && e.followUpStatus !== 'CERRADO').length;

    const executedPyPCount = preventiveActivitiesList.filter(
      (a) => a.executionStatus === 'EJECUTADA'
    ).length;

    return {
      evaluatedCount,
      totalWorkers,
      coveragePct,
      pendingOrUpcomingExams,
      registeredConcepts,
      generatedLettersCount,
      pendingRecommendations,
      activeRestrictions,
      executedPyPCount
    };
  }, [
    workersHealthRows,
    occupationalHealthState.exams,
    occupationalHealthState.restrictions,
    activeWorkers.length,
    unifiedRecommendations,
    preventiveActivitiesList
  ]);

  // Exámenes filtrados en Pestaña 2
  const filteredExams = useMemo(() => {
    return occupationalHealthState.exams.filter((exam) => {
      const q = (examSearch || '').toLowerCase().trim();
      const matchSearch =
        !q ||
        (exam.workerName || '').toLowerCase().includes(q) ||
        String(exam.documentNumber || '').includes(q) ||
        (exam.position || '').toLowerCase().includes(q) ||
        (exam.area || '').toLowerCase().includes(q) ||
        (exam.medicalIpsName || '').toLowerCase().includes(q) ||
        (exam.doctorName || '').toLowerCase().includes(q);
      const matchType = examTypeFilter === 'TODOS' || exam.examType === examTypeFilter;
      const matchStatus = examStatusFilter === 'TODOS' || exam.status === examStatusFilter;
      const examYear = String(exam.examDate || '').slice(0, 4);
      const matchYear = examYearFilter === 'TODOS' || examYear === examYearFilter;
      return matchSearch && matchType && matchStatus && matchYear;
    });
  }, [occupationalHealthState.exams, examSearch, examTypeFilter, examStatusFilter, examYearFilter]);

  // Guardar nuevo Examen Médico Ocupacional
  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorkerObj) {
      showNotification('Seleccione al trabajador desde la base de datos existente.', 'warning');
      return;
    }

    const fullName = `${selectedWorkerObj.firstName} ${selectedWorkerObj.lastName}`.trim();
    const created = addOccupationalExam({
      workerId: selectedWorkerObj.id,
      workerName: fullName,
      documentNumber: selectedWorkerObj.docNumber,
      position: selectedWorkerObj.position,
      area: selectedWorkerObj.area,
      site: selectedWorkerObj.siteId || organization?.sites?.[0]?.name || 'Sede Principal',
      examType,
      examDate,
      nextDueDate: examNextDate,
      medicalIpsName: examIps.trim(),
      medicalLicenseNumber: occupationalHealthState.custody?.ipsSstLicense || 'LIC-SST-VIGENTE',
      doctorName: examDoctor.trim(),
      aptitudeConcept: examAptitude,
      generalRecommendations: examRecommendations.trim(),
      hasRestrictions: examHasRestrictions,
      restrictionsSummary: examHasRestrictions ? examRestrictions.trim() : undefined,
      recommendationsValidity: examValidity.trim(),
      certificateFileUrl: examConceptPdf || `Concepto_Medico_${selectedWorkerObj.docNumber}_${examDate}.pdf`,
      complementaryFiles: examComplementaryFiles,
      followUpResponsible: defaultSstLeader || 'Responsable SG-SST',
      followUpStatus: 'PENDIENTE',
      nextReviewDate: examNextDate,
      paraclinicalTests: []
    });

    setIsExamModalOpen(false);
    setSelectedWorkerId('');
    setExamRecommendations('');
    setExamRestrictions('');
    setExamHasRestrictions(false);
    setExamConceptPdf('');
    setExamComplementaryFiles([]);

    // Si tiene recomendaciones o restricciones, abrir directamente la vista previa de la Carta de Recomendaciones
    if (created.generalRecommendations || created.hasRestrictions) {
      setLetterPreviewExamId(created.id);
    }
  };

  // Emitir y Descargar Carta de Recomendaciones PDF (con historial de versiones)
  const handleGenerateAndPrintLetter = () => {
    if (!letterPreviewExam) return;
    const today = new Date().toISOString().substring(0, 10);
    const prevVersions = letterPreviewExam.letterHistory || [];
    const nextVersionNumber = prevVersions.length + 1;

    const newVersion: RecommendationLetterVersion = {
      id: `letter-v${nextVersionNumber}-${Date.now()}`,
      versionNumber: nextVersionNumber,
      issuedDate: today,
      communicatedBy: letterCommunicatedBy,
      communicatedRole: letterCommunicatedRole,
      administrativeInstructions: letterAdminInstructions
    };

    updateOccupationalExam(letterPreviewExam.id, {
      letterHistory: [newVersion, ...prevVersions],
      administrativeMeasures: letterAdminInstructions,
      workerCommunicated: true,
      workerCommunicationDate: today
    });

    printRecommendationLetterPdf(
      letterPreviewExam,
      {
        name: organization?.name || 'ORGANIZACIÓN SG-SST',
        nit: organization?.nit || '900.000.000-1',
        logoUrl: organization?.logoUrl
      },
      {
        issuedDate: today,
        versionNumber: nextVersionNumber,
        communicatedBy: letterCommunicatedBy,
        communicatedRole: letterCommunicatedRole,
        administrativeInstructions: letterAdminInstructions
      }
    );
  };

  // Guardar Cargo en Profesiograma
  const handleSaveProfesiogram = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profPositionTitle.trim() || !profValidatedDoctor.trim()) {
      showNotification(
        'Indique el cargo y el médico especialista en medicina del trabajo que validó el profesiograma.',
        'warning'
      );
      return;
    }

    addProfesiogramItem({
      positionCode: `CARGO-${occupationalHealthState.profesiograms.length + 1}`,
      positionTitle: profPositionTitle.trim(),
      area: profArea,
      riskLevelArl: profRiskArl,
      primaryHazards: profHazards
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      requiredParaclinicals: [
        {
          type: 'OSTEOMUSCULAR',
          periodicity: 'INGRESO_Y_PERIODICO_ANUAL',
          specificEmphasis: profExamsDefined.trim()
        }
      ],
      medicalContraindications: profContraindications
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      ppeRequired: [],
      formalTransmissionDate: profUpdatedDate,
      ipsAcknowledgementReceived: true,
      version: profVersion,
      lastUpdatedDate: profUpdatedDate,
      validatedByDoctor: profValidatedDoctor.trim(),
      doctorLicense: profDoctorLicense.trim(),
      approvedDocumentFile: profApprovedFile
    });

    setIsProfModalOpen(false);
    setProfPositionTitle('');
  };

  // Guardar Seguimiento en Pestaña 3 (sin alterar las recomendaciones médicas originales)
  const handleSaveFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFollowUpItem) return;
    const today = new Date().toISOString().substring(0, 10);

    const historyEntry = {
      id: `fh-${Date.now()}`,
      date: today,
      author: followUpResponsible,
      status: followUpState,
      note: followUpMeasures || 'Seguimiento administrativo registrado.',
      evidenceFile: followUpEvidence || undefined,
      evidenceFileUrl: followUpEvidenceUrl || undefined
    };

    if (selectedFollowUpItem.kind === 'RESTRICTION' && selectedFollowUpItem.restriction) {
      const r = selectedFollowUpItem.restriction;
      updateMedicalRestriction(r.id, {
        adaptationsImplemented: followUpMeasures,
        supervisorName: followUpResponsible,
        reviewDate: followUpNextDate,
        followUpStatus: followUpState,
        workerAcknowledged: followUpWorkerComm,
        communicationDate: followUpWorkerComm ? today : r.communicationDate,
        evidenceFileName: followUpEvidence || r.evidenceFileName,
        followUpHistory: [historyEntry, ...(r.followUpHistory || [])]
      });
    } else if (selectedFollowUpItem.exam) {
      const ex = selectedFollowUpItem.exam;
      updateOccupationalExam(ex.id, {
        administrativeMeasures: followUpMeasures,
        followUpResponsible,
        nextReviewDate: followUpNextDate,
        followUpStatus: followUpState,
        workerCommunicated: followUpWorkerComm,
        workerCommunicationDate: followUpWorkerComm ? today : ex.workerCommunicationDate,
        communicationEvidenceFile: followUpEvidence || ex.communicationEvidenceFile,
        followUpHistory: [historyEntry, ...(ex.followUpHistory || [])]
      });
    }

    setFollowUpEvidence('');
    setFollowUpEvidenceUrl('');
    setSelectedFollowUpItem(null);
  };

  // Guardar nueva Actividad de Promoción y Prevención en Pestaña 4
  const handleCreatePreventiveActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actName.trim() || !actObjective.trim()) {
      showNotification('Complete el nombre y el objetivo de la actividad.', 'warning');
      return;
    }
    if (actStatus === 'EJECUTADA' && !actEvidence.trim()) {
      showNotification('Para registrar la actividad directamente en estado Ejecutada debe adjuntar la evidencia.', 'warning');
      return;
    }
    const originId = `pyp-${Date.now()}`;
    addPreventiveHealthActivity({
      name: actName.trim(),
      activityType: actType,
      objective: actObjective.trim(),
      scheduledDate: actDate,
      executedDate: actStatus === 'EJECUTADA' ? actDate : undefined,
      responsible: actResponsible,
      targetPopulation: actTargetPop.trim(),
      executionStatus: actStatus,
      evidenceFileName: actStatus === 'EJECUTADA' ? actEvidence || undefined : undefined,
      evidenceUrl: actStatus === 'EJECUTADA' ? actEvidenceUrl || undefined : undefined,
      observations: actObservations.trim() || undefined,
      linkedTrainingId: actLinkedTrainingId || undefined
    });
    if (healthPatLinkConfig.enabled && linkModuleActivityToAnnualPlan) {
      linkModuleActivityToAnnualPlan({
        config: {
          ...healthPatLinkConfig,
          startDate: actDate || healthPatLinkConfig.startDate,
          responsibleName: healthPatLinkConfig.responsibleName || actResponsible
        },
        title: `Promoción y Prevención: ${actName.trim()}`,
        description: `${actObjective.trim()} (Población: ${actTargetPop.trim()}).`,
        objective: actObjective.trim(),
        category: 'MEDICINA_SALUD_PREVENCION',
        legalBasis: 'Decreto 1072/15 Art. 2.2.4.6.24 y Res. 0312/19 Estándar 3.1.7',
        expectedEvidences: 'Registro de participación y soporte de actividad de medicina preventiva.',
        originRecordId: originId,
        originRecordCode: 'PYP-SALUD',
        linkedModule: {
          code: 'HEALTH',
          label: 'Gestión de la Salud / Promoción y Prevención (3.1.7)'
        }
      });
      if (actStatus === 'EJECUTADA' && actEvidence.trim() && syncModuleExecutionToAnnualPlan) {
        syncModuleExecutionToAnnualPlan({
          originId,
          originCode: 'PYP-SALUD',
          category: 'MEDICINA_SALUD_PREVENCION',
          moduleCode: 'HEALTH',
          executionDate: actDate,
          responsibleName: actResponsible,
          evidenceFileName: actEvidence,
          evidenceUrl: actEvidenceUrl || undefined,
          description: `Actividad PyP ejecutada: ${actName.trim()}`
        });
      }
    }
    setActName('');
    setActObjective('');
    setActStatus('PROGRAMADA');
    setActEvidence('');
    setActEvidenceUrl('');
    setActObservations('');
    setIsAddActivityModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* ENCABEZADO CORPORATIVO LIMPIO CON ACCESO A PROCEDIMIENTO Y DOCUMENTOS MAESTROS */}
      <div className="glass-card p-5 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="p-3 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs shrink-0">
            <HeartPulse className="w-6 h-6" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Gestión de la Salud en el Trabajo
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase">
                Dec. 1072 de 2015 • Res. 0312 de 2019 • Res. 1843 de 2025
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Condiciones de salud, evaluaciones médicas ocupacionales, generación automática de cartas de recomendaciones, seguimiento y medicina preventiva.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {showProcedureView ? (
            <button
              type="button"
              onClick={() => setShowProcedureView(false)}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver al Módulo de Salud</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setShowProcedureView(false);
                  setActiveSection('EXAMS');
                  setIsExamModalOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>+ Registrar Examen Médico</span>
              </button>

              <button
                type="button"
                onClick={() => setShowProcedureView(true)}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
                <span>Procedimiento</span>
              </button>

              <button
                type="button"
                onClick={() => registerHealthInRepository('PROCEDIMIENTO')}
                className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs border border-slate-300 flex items-center gap-1.5 cursor-pointer"
                title="Archivar documentos maestros de salud en el Listado Maestro (2.2.1)"
              >
                <FolderArchive className="w-3.5 h-3.5 text-emerald-700" />
                <span>Documentos Maestros (2.2.1)</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* VISTA DEL PROCEDIMIENTO DESDE EL ENCABEZADO */}
      {showProcedureView ? (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono text-xs font-bold">
                  {occupationalHealthState.procedure.code}
                </span>
                <h2 className="text-base font-black text-slate-900 mt-1">
                  {occupationalHealthState.procedure.title}
                </h2>
                <p className="text-xs text-slate-500">
                  Versión: {occupationalHealthState.procedure.version} • Vigencia: {occupationalHealthState.procedure.effectiveDate}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    printHealthProcedurePdf(occupationalHealthState.procedure, {
                      name: organization?.name || 'ORGANIZACIÓN SG-SST',
                      nit: organization?.nit || '900.000.000-1',
                      logoUrl: organization?.logoUrl
                    })
                  }
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Descargar PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => registerHealthInRepository('DIAGNOSTICO')}
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 cursor-pointer"
                >
                  Archivar Diagnóstico 3.1.1
                </button>
                <button
                  type="button"
                  onClick={() => registerHealthInRepository('PROFESIOGRAMA')}
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 cursor-pointer"
                >
                  Archivar Profesiograma 3.1.3
                </button>
                <button
                  type="button"
                  onClick={() => registerHealthInRepository('CONVENIO_CUSTODIA')}
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 cursor-pointer"
                >
                  Archivar Custodia 3.1.6
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Gerencia General</span>
                <div className="font-bold text-slate-800 mt-0.5">
                  {occupationalHealthState.procedure.approvals.manager.name}
                </div>
                {occupationalHealthState.procedure.approvals.manager.signed ? (
                  <span className="text-[11px] text-emerald-700 font-bold">
                    ✓ Firmado ({occupationalHealthState.procedure.approvals.manager.signedAt})
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => approveHealthProcedure('MANAGER')}
                    className="mt-1.5 px-2.5 py-1 rounded bg-emerald-600 text-white font-bold text-[11px] cursor-pointer"
                  >
                    Firmar
                  </button>
                )}
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Responsable SG-SST</span>
                <div className="font-bold text-slate-800 mt-0.5">
                  {occupationalHealthState.procedure.approvals.sstLeader.name}
                </div>
                {occupationalHealthState.procedure.approvals.sstLeader.signed ? (
                  <span className="text-[11px] text-emerald-700 font-bold">
                    ✓ Firmado ({occupationalHealthState.procedure.approvals.sstLeader.signedAt})
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => approveHealthProcedure('SST_LEADER')}
                    className="mt-1.5 px-2.5 py-1 rounded bg-emerald-600 text-white font-bold text-[11px] cursor-pointer"
                  >
                    Firmar
                  </button>
                )}
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <span className="text-[10px] font-bold text-slate-500 uppercase">COPASST / Vigía</span>
                <div className="font-bold text-slate-800 mt-0.5">
                  {occupationalHealthState.procedure.approvals.copasst.presidentName}
                </div>
                {occupationalHealthState.procedure.approvals.copasst.signed ? (
                  <span className="text-[11px] text-emerald-700 font-bold">
                    ✓ Avalado ({occupationalHealthState.procedure.approvals.copasst.signedAt})
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => approveHealthProcedure('COPASST')}
                    className="mt-1.5 px-2.5 py-1 rounded bg-emerald-600 text-white font-bold text-[11px] cursor-pointer"
                  >
                    Avalar
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {occupationalHealthState.procedure.sections.map((sec) => (
              <div key={sec.number} className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-xs uppercase">
                    {sec.number}. {sec.title}
                  </h4>
                  {editingSectionNumber === sec.number ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          updateHealthProcedureSection(sec.number, editedSectionContent);
                          setEditingSectionNumber(null);
                        }}
                        className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold text-[11px] cursor-pointer"
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingSectionNumber(null)}
                        className="px-2.5 py-1 rounded border border-slate-300 text-slate-600 text-[11px] cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSectionNumber(sec.number);
                          setEditedSectionContent(sec.content);
                        }}
                        className="text-xs font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => resetHealthProcedureSectionToDefault(sec.number)}
                        className="text-[11px] text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        Restablecer
                      </button>
                    </div>
                  )}
                </div>
                {editingSectionNumber === sec.number ? (
                  <textarea
                    rows={4}
                    value={editedSectionContent}
                    onChange={(e) => setEditedSectionContent(e.target.value)}
                    className="w-full rounded-lg border border-emerald-300 p-2.5 text-xs"
                  />
                ) : (
                  <p className="text-xs text-slate-700 whitespace-pre-line">{sec.content}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* 6. TABLERO DE CONTROL (8 INDICADORES AUTOMÁTICOS SIN INFORMACIÓN CLÍNICA SENSIBLE) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            <button
              type="button"
              onClick={() => setActiveSection('WORKERS_HEALTH')}
              className="p-3 rounded-xl border border-slate-200 bg-white hover:border-emerald-300 text-left transition-colors cursor-pointer"
            >
              <span className="text-[10px] font-bold text-slate-500 uppercase block truncate">
                Trabajadores evaluados
              </span>
              <div className="text-lg font-black text-slate-900 mt-0.5">
                {dashboardMetrics.evaluatedCount}
                <span className="text-xs font-semibold text-slate-400">/{dashboardMetrics.totalWorkers}</span>
              </div>
              <span className="text-[10px] text-emerald-700 font-semibold">Base de trabajadores</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('WORKERS_HEALTH')}
              className="p-3 rounded-xl border border-slate-200 bg-white hover:border-emerald-300 text-left transition-colors cursor-pointer"
            >
              <span className="text-[10px] font-bold text-slate-500 uppercase block truncate">
                Cobertura médica
              </span>
              <div className="text-lg font-black text-emerald-700 mt-0.5">
                {dashboardMetrics.coveragePct}%
              </div>
              <span className="text-[10px] text-slate-500">Evaluaciones vigentes</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveSection('EXAMS');
                setExamStatusFilter('POR_VENCER');
              }}
              className="p-3 rounded-xl border border-slate-200 bg-white hover:border-amber-300 text-left transition-colors cursor-pointer"
            >
              <span className="text-[10px] font-bold text-slate-500 uppercase block truncate">
                Exámenes pendientes
              </span>
              <div className="text-lg font-black text-amber-600 mt-0.5">
                {dashboardMetrics.pendingOrUpcomingExams}
              </div>
              <span className="text-[10px] text-slate-500">Próximos o por programar</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveSection('EXAMS');
                setExamStatusFilter('TODOS');
              }}
              className="p-3 rounded-xl border border-slate-200 bg-white hover:border-emerald-300 text-left transition-colors cursor-pointer"
            >
              <span className="text-[10px] font-bold text-slate-500 uppercase block truncate">
                Conceptos registrados
              </span>
              <div className="text-lg font-black text-slate-900 mt-0.5">
                {dashboardMetrics.registeredConcepts}
              </div>
              <span className="text-[10px] text-slate-500">Certificados de aptitud</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('EXAMS')}
              className="p-3 rounded-xl border border-slate-200 bg-white hover:border-teal-300 text-left transition-colors cursor-pointer"
            >
              <span className="text-[10px] font-bold text-slate-500 uppercase block truncate">
                Cartas generadas
              </span>
              <div className="text-lg font-black text-teal-700 mt-0.5">
                {dashboardMetrics.generatedLettersCount}
              </div>
              <span className="text-[10px] text-slate-500">Cartas PDF emitidas</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveSection('RECOMMENDATIONS');
                setRecStatusFilter('TODOS');
              }}
              className="p-3 rounded-xl border border-slate-200 bg-white hover:border-amber-300 text-left transition-colors cursor-pointer"
            >
              <span className="text-[10px] font-bold text-slate-500 uppercase block truncate">
                Recom. pendientes
              </span>
              <div className="text-lg font-black text-amber-600 mt-0.5">
                {dashboardMetrics.pendingRecommendations}
              </div>
              <span className="text-[10px] text-slate-500">En gestión administrativa</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('RECOMMENDATIONS')}
              className="p-3 rounded-xl border border-slate-200 bg-white hover:border-rose-300 text-left transition-colors cursor-pointer"
            >
              <span className="text-[10px] font-bold text-slate-500 uppercase block truncate">
                Restricciones activas
              </span>
              <div className="text-lg font-black text-rose-600 mt-0.5">
                {dashboardMetrics.activeRestrictions}
              </div>
              <span className="text-[10px] text-slate-500">Con seguimiento activo</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('PROMOTION')}
              className="p-3 rounded-xl border border-slate-200 bg-white hover:border-emerald-300 text-left transition-colors cursor-pointer"
            >
              <span className="text-[10px] font-bold text-slate-500 uppercase block truncate">
                Promoción y Prev.
              </span>
              <div className="text-lg font-black text-emerald-700 mt-0.5">
                {dashboardMetrics.executedPyPCount}
              </div>
              <span className="text-[10px] text-slate-500">Actividades ejecutadas</span>
            </button>
          </div>

          {/* 1. ESTRUCTURA PRINCIPAL: 4 PESTAÑAS CLARAS Y UNIFICADAS */}
          <div className="bg-white rounded-2xl border border-slate-200 p-1.5 flex flex-wrap gap-1.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveSection('WORKERS_HEALTH')}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer ${activeSection === 'WORKERS_HEALTH'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
                }`}
            >
              <Users className="w-4 h-4" />
              <span>1. Salud de los trabajadores</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('EXAMS')}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer ${activeSection === 'EXAMS'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
                }`}
            >
              <Stethoscope className="w-4 h-4" />
              <span>2. Exámenes médicos ocupacionales</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('RECOMMENDATIONS')}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer ${activeSection === 'RECOMMENDATIONS'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
                }`}
            >
              <ClipboardList className="w-4 h-4" />
              <span>3. Recomendaciones y restricciones ({unifiedRecommendations.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('PROMOTION')}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer ${activeSection === 'PROMOTION'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
                }`}
            >
              <Activity className="w-4 h-4" />
              <span>4. Promoción y prevención</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('INCAPACITIES')}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer ${activeSection === 'INCAPACITIES'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
                }`}
            >
              <Calendar className="w-4 h-4" />
              <span>5. Incapacidades y Ausentismo ({(epidemiologyGlobalState?.absenteeismRecords || []).filter(r => r.recordStatus !== 'ANULADA').length})</span>
            </button>
          </div>

          {/* ===================================================================== */}
          {/* PESTAÑA 1: SALUD DE LOS TRABAJADORES                                  */}
          {/* ===================================================================== */}
          {activeSection === 'WORKERS_HEALTH' && (
            <div className="space-y-4">
              {/* Diagnóstico general de condiciones de salud entregado por la IPS */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-black text-slate-900">
                        Diagnóstico General de Condiciones de Salud (Consolidado IPS)
                      </h2>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Periodo {diagnostic.period}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Información epidemiológica general entregada por la IPS o médico ocupacional. No incluye diagnósticos clínicos individuales ni historias clínicas.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={openWorkersSociodemographicTab}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs"
                      title="Abrir enlace tipo Google Forms y consolidado del Perfil Sociodemográfico en el Módulo de Trabajadores"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>
                        Perfil Sociodemográfico en Trabajadores ({sociodemoSummary.surveyedWorkers}/{sociodemoSummary.totalWorkers})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        printSociodemographicProfilePdf({
                          org: {
                            name: organization.name,
                            nit: organization.nit,
                            logoUrl: organization.logoUrl
                          },
                          metrics: sociodemoSummary,
                          workers,
                          responses: getStoredSociodemographicResponses(organization.nit),
                          responsibleName: sstResponsible?.fullName || defaultSstLeader
                        })
                      }
                      className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-emerald-700" />
                      <span>PDF Sociodemográfico</span>
                    </button>

                    <label className="px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Adjuntar Informe Consolidado PDF</span>
                      <input
                        type="file"
                        accept=".pdf"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setDiagPdfFile(file.name);
                            updateHealthDiagnostic({ consolidatedPdfFileName: file.name });
                          }
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => setIsEditingDiagnostic(!isEditingDiagnostic)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs cursor-pointer"
                    >
                      {isEditingDiagnostic ? 'Cancelar edición' : 'Actualizar Diagnóstico General'}
                    </button>
                  </div>
                </div>

                {isEditingDiagnostic ? (
                  <form onSubmit={handleSaveDiagnostic} className="space-y-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Periodo</label>
                        <input
                          type="text"
                          value={diagPeriod}
                          onChange={(e) => setDiagPeriod(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">IPS / Prestador responsable</label>
                        <input
                          type="text"
                          value={diagIps}
                          onChange={(e) => setDiagIps(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Profesional competente</label>
                        <input
                          type="text"
                          value={diagDoctor}
                          onChange={(e) => setDiagDoctor(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Licencia SST del médico</label>
                        <input
                          type="text"
                          value={diagLicense}
                          onChange={(e) => setDiagLicense(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Diagnóstico general de condiciones de salud (entregado por la IPS)
                        </label>
                        <textarea
                          rows={3}
                          value={diagSummary}
                          onChange={(e) => setDiagSummary(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Necesidades generales de intervención y promoción de la salud
                        </label>
                        <textarea
                          rows={3}
                          value={diagNeeds}
                          onChange={(e) => setDiagNeeds(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
                      >
                        Guardar Diagnóstico Consolidado
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                    <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Prestador y Cobertura</span>
                      <div className="font-bold text-slate-900">{diagnostic.ipsName}</div>
                      <div className="text-slate-600">
                        Profesional: {diagnostic.evaluatingDoctor} ({diagnostic.medicalLicense})
                      </div>
                      <div className="pt-1 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Trabajadores evaluados:</span>
                        <span className="font-bold text-emerald-700">
                          {dashboardMetrics.evaluatedCount} de {dashboardMetrics.totalWorkers} ({dashboardMetrics.coveragePct}%)
                        </span>
                      </div>
                      <div className="pt-1 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Informe PDF adjunto:</span>
                        <span className="font-semibold text-teal-700 truncate max-w-[180px]">
                          {diagnostic.consolidatedPdfFileName || diagPdfFile}
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">
                        Resumen del Diagnóstico General de Salud
                      </span>
                      <p className="text-slate-700 leading-relaxed">{diagnostic.executiveSummary}</p>
                    </div>

                    <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-1">
                      <span className="text-[10px] font-bold text-emerald-800 uppercase">
                        Necesidades Generales de Intervención y Promoción
                      </span>
                      <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                        {diagnostic.generalInterventionNeeds || diagNeeds}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Base de datos existente de trabajadores y cobertura de evaluaciones médicas */}
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <div className="p-4 border-b border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-extrabold text-slate-900 uppercase">
                      Cobertura de Evaluaciones Médicas en la Base de Datos de Trabajadores ({workersHealthRows.length})
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Datos sincronizados automáticamente con el módulo de Trabajadores sin doble digitación.
                    </p>
                  </div>

                  <div className="relative w-full sm:w-72">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={workerSearch}
                      onChange={(e) => setWorkerSearch(e.target.value)}
                      placeholder="Buscar trabajador, cédula, cargo o área..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                        <th className="py-2.5 px-4">Trabajador</th>
                        <th className="py-2.5 px-4">Identificación</th>
                        <th className="py-2.5 px-4">Cargo / Área</th>
                        <th className="py-2.5 px-4">Último Examen Médico</th>
                        <th className="py-2.5 px-4">Próxima Evaluación</th>
                        <th className="py-2.5 px-4">Estado Cobertura</th>
                        <th className="py-2.5 px-4 text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {workersHealthRows.map(({ worker, fullName, latestExam, evaluated }) => (
                        <tr key={worker.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-bold text-slate-900">{fullName}</td>
                          <td className="py-2.5 px-4 text-slate-600 font-mono">
                            {worker.docType} {worker.docNumber}
                          </td>
                          <td className="py-2.5 px-4 text-slate-700">
                            <div className="font-semibold">{worker.position}</div>
                            <div className="text-[11px] text-slate-500">{worker.area}</div>
                          </td>
                          <td className="py-2.5 px-4 text-slate-700">
                            {latestExam
                              ? `${latestExam.examDate} (${getExamTypeLabel(latestExam.examType)})`
                              : worker.occupationalExams?.[0]?.date || 'Sin registro reciente'}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">
                            {latestExam?.nextDueDate || worker.occupationalExams?.[0]?.nextExamDate || 'Por programar'}
                          </td>
                          <td className="py-2.5 px-4">
                            {evaluated ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                Evaluado
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                Pendiente evaluación
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedWorkerId(worker.id);
                                setActiveSection('EXAMS');
                                setIsExamModalOpen(true);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[11px] cursor-pointer"
                            >
                              Registrar examen
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* PESTAÑA 2: EXÁMENES MÉDICOS OCUPACIONALES (+ PROFESIOGRAMA + CUSTODIA) */}
          {/* ===================================================================== */}
          {activeSection === 'EXAMS' && (
            <div className="space-y-4">
              {/* Barra superior de acciones de Exámenes Médicos, Profesiograma y Custodia */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsExamModalOpen(true)}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>+ REGISTRAR EXAMEN MÉDICO</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setExamsSubPanel(examsSubPanel === 'PROFESIOGRAMA' ? 'NONE' : 'PROFESIOGRAMA')
                    }
                    className={`px-3.5 py-2 rounded-xl font-bold text-xs border flex items-center gap-1.5 cursor-pointer ${examsSubPanel === 'PROFESIOGRAMA'
                      ? 'bg-teal-50 border-teal-300 text-teal-800'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                  >
                    <FileCheck2 className="w-3.5 h-3.5 text-teal-600" />
                    <span>Profesiograma por Cargo ({occupationalHealthState.profesiograms.length})</span>
                    {missingProfesiogramPositions.length > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 text-[10px]">
                        {missingProfesiogramPositions.length} pend.
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setExamsSubPanel(examsSubPanel === 'CUSTODIA' ? 'NONE' : 'CUSTODIA')}
                    className={`px-3.5 py-2 rounded-xl font-bold text-xs border flex items-center gap-1.5 cursor-pointer ${examsSubPanel === 'CUSTODIA'
                      ? 'bg-cyan-50 border-cyan-300 text-cyan-800'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                  >
                    <Building2 className="w-3.5 h-3.5 text-cyan-600" />
                    <span>Custodia de Historias Clínicas ({custody.ipsName.substring(0, 22)}...)</span>
                  </button>
                </div>

                {/* Control de acceso restringido a documentos médicos confidenciales */}
                <button
                  type="button"
                  onClick={() => setConfidentialAccessUnlocked(!confidentialAccessUnlocked)}
                  className={`px-3 py-1.5 rounded-xl font-bold text-[11px] border flex items-center gap-1.5 cursor-pointer ${confidentialAccessUnlocked
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-slate-100 border-slate-300 text-slate-700'
                    }`}
                >
                  {confidentialAccessUnlocked ? (
                    <>
                      <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Acceso a soportes médicos habilitado (Confidencial)</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5 text-slate-500" />
                      <span>Habilitar visualización de soportes médicos (Acceso restringido)</span>
                    </>
                  )}
                </button>
              </div>

              {/* SUBPANEL INTEGRADO C: PROFESIOGRAMA */}
              {examsSubPanel === 'PROFESIOGRAMA' && (
                <div className="p-5 rounded-2xl border border-teal-200 bg-white space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-sm font-black text-slate-900">
                        Profesiograma Institucional por Cargo (Documento Técnico de Referencia)
                      </h3>
                      <p className="text-xs text-slate-600">
                        El profesiograma debe ser elaborado o validado por profesional competente en medicina del trabajo. AGAE no determina exámenes sin criterio médico.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsProfModalOpen(true)}
                        className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs cursor-pointer"
                      >
                        + Cargar / Relacionar Cargo en Profesiograma
                      </button>
                    </div>
                  </div>

                  {missingProfesiogramPositions.length > 0 && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <strong>Cargos pendientes de actualizar en el profesiograma:</strong>{' '}
                        {missingProfesiogramPositions.join(', ')}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setProfPositionTitle(missingProfesiogramPositions[0]);
                          setIsProfModalOpen(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold text-[11px] cursor-pointer"
                      >
                        Relacionar cargo ahora
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {occupationalHealthState.profesiograms.map((prof) => (
                      <div key={prof.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-bold text-slate-900 text-xs">{prof.positionTitle}</span>
                            <span className="ml-2 text-[11px] text-slate-500">({prof.area})</span>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-800 font-bold text-[10px]">
                            {prof.version || 'v001'} • {prof.lastUpdatedDate || prof.formalTransmissionDate || 'Vigente'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600">
                          <strong>Peligros relacionados (Matriz IPEVR):</strong> {prof.primaryHazards.join(', ')}
                        </div>
                        <div className="text-[11px] text-slate-600">
                          <strong>Exámenes ocupacionales definidos por cargo:</strong>{' '}
                          {prof.requiredParaclinicals.map((p) => `${p.type} (${p.specificEmphasis})`).join(' • ')}
                        </div>
                        <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500 border-t border-slate-200/80">
                          <span>
                            Validado por: <strong>{prof.validatedByDoctor || diagnostic.evaluatingDoctor}</strong>
                          </span>
                          {!prof.ipsAcknowledgementReceived ? (
                            <button
                              type="button"
                              onClick={() => transmitProfesiogramToIps(prof.id)}
                              className="text-teal-700 font-bold hover:underline cursor-pointer"
                            >
                              Registrar envío a IPS
                            </button>
                          ) : (
                            <span className="text-emerald-700 font-bold">✓ Remitido a IPS</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SUBPANEL INTEGRADO E: CUSTODIA DE HISTORIAS CLÍNICAS */}
              {examsSubPanel === 'CUSTODIA' && (
                <div className="p-5 rounded-2xl border border-cyan-200 bg-white space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div>
                      <h3 className="text-sm font-black text-slate-900">
                        Control Documental y Custodia de Historias Clínicas Ocupacionales
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        AGAE no almacena historias clínicas completas ni resultados clínicos innecesarios. La custodia clínica reposa exclusivamente en la IPS licenciada (Res. 1843 de 2025 / Res. 1918 de 2009).
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">IPS / Prestador responsable de custodia</label>
                      <input
                        type="text"
                        value={custIpsName}
                        onChange={(e) => setCustIpsName(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 p-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">NIT IPS</label>
                      <input
                        type="text"
                        value={custIpsNit}
                        onChange={(e) => setCustIpsNit(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 p-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Licencia SST IPS</label>
                      <input
                        type="text"
                        value={custLicense}
                        onChange={(e) => setCustLicense(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 p-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Médico custodio</label>
                      <input
                        type="text"
                        value={custDoctor}
                        onChange={(e) => setCustDoctor(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 p-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Vigencia convenio</label>
                      <input
                        type="date"
                        value={custValidUntil}
                        onChange={(e) => setCustValidUntil(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 p-2"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <div className="flex items-center gap-2">
                      <label className="px-3 py-1.5 rounded-lg border border-cyan-300 bg-cyan-50 text-cyan-900 font-bold cursor-pointer flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Adjuntar soporte contractual de custodia</span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              setCustContractFile(f.name);
                              const reader = new FileReader();
                              reader.onload = (ev) => {
                                if (typeof ev.target?.result === 'string') {
                                  setCustContractFileUrl(ev.target.result);
                                }
                              };
                              reader.readAsDataURL(f);
                            }
                          }}
                        />
                      </label>
                      <span className="text-[11px] text-slate-600 font-semibold">
                        Soporte: {custContractFile}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateHealthCustody({
                          ipsName: custIpsName,
                          ipsNit: custIpsNit,
                          ipsSstLicense: custLicense,
                          custodianDoctor: custDoctor,
                          agreementDate: custAgreementDate,
                          validUntil: custValidUntil,
                          contractFileName: custContractFile,
                          contractFileUrl: custContractFileUrl
                        })
                      }
                      className="px-4 py-1.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-bold cursor-pointer"
                    >
                      Guardar Custodia de Historias Clínicas
                    </button>
                  </div>

                  {/* ARCHIVO HISTÓRICO Y CONTROL DOCUMENTAL DE CUSTODIAS (RETENCIÓN 20 AÑOS) */}
                  <div className="mt-4 pt-4 border-t border-cyan-100 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                          <History className="w-3.5 h-3.5 text-cyan-700" />
                          <span>Archivo Histórico y Control Documental de Custodias (Retención 20 Años)</span>
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          {custodyDocInRepository
                            ? `Archivado en Control Documental bajo código ${custodyDocInRepository.code} (v${custodyDocInRepository.currentVersion || '001'}) • Última actualización: ${custodyDocInRepository.lastUpdatedDate || custodyDocInRepository.createdDate}`
                            : 'Al guardar, el convenio se archiva automáticamente en Control Documental (código CON-SGSST-MED-003) con trazabilidad histórica por año.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('documentos')}
                        className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Ver en Listado Maestro (Control Documental)</span>
                      </button>
                    </div>

                    {/* Filtros de búsqueda histórica de custodias */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                        <input
                          type="text"
                          value={custSearch}
                          onChange={(e) => setCustSearch(e.target.value)}
                          placeholder="Buscar por IPS, NIT, médico custodio, licencia o soporte..."
                          className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs"
                        />
                      </div>
                      <select
                        value={custYearFilter}
                        onChange={(e) => setCustYearFilter(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 bg-slate-50 text-xs"
                      >
                        <option value="TODOS">Todos los años de custodia</option>
                        {availableCustodyYears.map((yr) => (
                          <option key={yr} value={yr}>
                            Año {yr}
                          </option>
                        ))}
                      </select>
                      <select
                        value={custStatusFilter}
                        onChange={(e) => setCustStatusFilter(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 bg-slate-50 text-xs"
                      >
                        <option value="TODOS">Todos los estados de custodia</option>
                        <option value="VIGENTE">Vigente</option>
                        <option value="HISTORICO">Histórico (Años anteriores)</option>
                        <option value="POR_RENOVAR">Por renovar / Vencido</option>
                      </select>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full text-left border-collapse text-[11px]">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-600 uppercase">
                            <th className="py-2 px-3">Código Control Doc.</th>
                            <th className="py-2 px-3">Año / Registro</th>
                            <th className="py-2 px-3">IPS Custodia / NIT</th>
                            <th className="py-2 px-3">Médico Custodio / Licencia</th>
                            <th className="py-2 px-3">Vigencia / Estado</th>
                            <th className="py-2 px-3 text-right">Soporte Contractual</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredCustodyArchive.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-4 text-center text-slate-400">
                                No se encontraron registros de custodia con los filtros seleccionados.
                              </td>
                            </tr>
                          ) : (
                            filteredCustodyArchive.map((item, idx) => (
                              <tr key={item.id || `cust-row-${idx}`} className="hover:bg-slate-50">
                                <td className="py-2 px-3 font-mono font-bold text-cyan-800">
                                  {item.documentCode || 'CON-SGSST-MED-003'}
                                </td>
                                <td className="py-2 px-3">
                                  <span className="font-bold text-slate-800">
                                    {item.year || String(item.registeredAt || item.agreementDate || '').slice(0, 4)}
                                  </span>
                                  <div className="text-[10px] text-slate-500">
                                    {item.registeredAt || item.agreementDate}
                                  </div>
                                </td>
                                <td className="py-2 px-3">
                                  <div className="font-bold text-slate-900">{item.ipsName}</div>
                                  <div className="text-[10px] text-slate-500 font-mono">NIT {item.ipsNit}</div>
                                </td>
                                <td className="py-2 px-3">
                                  <div className="font-semibold text-slate-800">{item.custodianDoctor}</div>
                                  <div className="text-[10px] text-slate-500">{item.ipsSstLicense}</div>
                                </td>
                                <td className="py-2 px-3">
                                  <span
                                    className={`px-2 py-0.5 rounded font-bold text-[10px] border ${item.verifiedStatus === 'VIGENTE'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : item.verifiedStatus === 'HISTORICO'
                                        ? 'bg-slate-100 text-slate-600 border-slate-200'
                                        : 'bg-amber-50 text-amber-700 border-amber-200'
                                      }`}
                                  >
                                    {item.verifiedStatus || 'VIGENTE'}
                                  </span>
                                  <div className="text-[10px] text-slate-500 mt-0.5">Hasta: {item.validUntil}</div>
                                </td>
                                <td className="py-2 px-3 text-right">
                                  {item.contractFileUrl ? (
                                    <a
                                      href={item.contractFileUrl}
                                      download={item.contractFileName || 'Soporte_Custodia.pdf'}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 font-bold"
                                    >
                                      <Download className="w-3 h-3" />
                                      <span>{item.contractFileName || 'Descargar'}</span>
                                    </a>
                                  ) : (
                                    <span className="text-slate-600 font-medium">
                                      {item.contractFileName || 'Sin archivo'}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Tabla de Exámenes Médicos Ocupacionales y Generación de Carta de Recomendaciones */}
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <div className="p-4 border-b border-slate-200 bg-slate-50/50 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={examSearch}
                      onChange={(e) => setExamSearch(e.target.value)}
                      placeholder="Buscar por trabajador, cédula, cargo, área o IPS..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 bg-white"
                    />
                  </div>

                  <select
                    value={examYearFilter}
                    onChange={(e) => setExamYearFilter(e.target.value)}
                    className="rounded-xl border border-slate-300 px-3 py-2 bg-white"
                  >
                    <option value="TODOS">Todos los años (Archivo 20 años)</option>
                    {availableExamYears.map((yr) => (
                      <option key={yr} value={yr}>
                        Año {yr}
                      </option>
                    ))}
                  </select>

                  <select
                    value={examTypeFilter}
                    onChange={(e) => setExamTypeFilter(e.target.value as 'TODOS' | MedicalExamType)}
                    className="rounded-xl border border-slate-300 px-3 py-2 bg-white"
                  >
                    <option value="TODOS">Todos los tipos de evaluación</option>
                    <option value="INGRESO">Ingreso / Preocupacional</option>
                    <option value="PERIODICO">Periódica</option>
                    <option value="EGRESO">Egreso</option>
                    <option value="POST_INCAPACIDAD">Post-incapacidad</option>
                    <option value="CAMBIO_CARGO">Cambio de ocupación</option>
                    <option value="OTRA">Otra aplicable</option>
                  </select>

                  <select
                    value={examStatusFilter}
                    onChange={(e) =>
                      setExamStatusFilter(e.target.value as 'TODOS' | 'VIGENTE' | 'POR_VENCER' | 'VENCIDO')
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 bg-white"
                  >
                    <option value="TODOS">Todos los estados de vigencia</option>
                    <option value="VIGENTE">Vigente</option>
                    <option value="POR_VENCER">Próximo a vencer</option>
                    <option value="VENCIDO">Vencido</option>
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                        <th className="py-3 px-4">Trabajador</th>
                        <th className="py-3 px-4">Cargo / Área</th>
                        <th className="py-3 px-4">Tipo y Fecha</th>
                        <th className="py-3 px-4">IPS / Prestador</th>
                        <th className="py-3 px-4">Concepto y Recomendaciones</th>
                        <th className="py-3 px-4">Soporte Concepto</th>
                        <th className="py-3 px-4 text-right">Carta de Recomendaciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredExams.map((exam) => (
                        <tr key={exam.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900">{exam.workerName}</div>
                            <div className="text-[11px] text-slate-500 font-mono">CC {exam.documentNumber}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800">{exam.position}</div>
                            <div className="text-[11px] text-slate-500">{exam.area}</div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[10px]">
                              {exam.examType}
                            </span>
                            <div className="text-[11px] text-slate-600 mt-0.5">Realizado: {exam.examDate}</div>
                            <div className="text-[10px] text-slate-400">Próx: {exam.nextDueDate}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-800 line-clamp-1">{exam.medicalIpsName}</div>
                            <div className="text-[11px] text-slate-500">{exam.doctorName}</div>
                          </td>
                          <td className="py-3 px-4 max-w-xs">
                            <div className="font-bold text-slate-800 text-[11px]">
                              {getAptitudeLabel(exam.aptitudeConcept)}
                            </div>
                            <div className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                              {exam.generalRecommendations}
                            </div>
                            {exam.hasRestrictions && exam.restrictionsSummary && (
                              <div className="text-[11px] text-rose-700 font-semibold line-clamp-1 mt-0.5">
                                Restricción: {exam.restrictionsSummary}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {confidentialAccessUnlocked ? (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 text-slate-700 font-mono text-[10px]">
                                <FileText className="w-3 h-3 text-emerald-600" />
                                {exam.certificateFileUrl || 'Concepto_Aptitud.pdf'}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                                <Lock className="w-3 h-3" />
                                Reserva médica
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex flex-col items-end gap-1">
                              <button
                                type="button"
                                onClick={() => setLetterPreviewExamId(exam.id)}
                                className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] flex items-center gap-1.5 shadow-2xs cursor-pointer"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>GENERAR CARTA DE RECOMENDACIONES PDF</span>
                              </button>
                              {exam.letterHistory && exam.letterHistory.length > 0 && (
                                <span className="text-[10px] font-bold text-emerald-700">
                                  ✓ {exam.letterHistory.length} versión(es) emitida(s) • Últ:{' '}
                                  {exam.letterHistory[0].issuedDate}
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* PESTAÑA 3: RECOMENDACIONES Y RESTRICCIONES (AUTOMÁTICA)               */}
          {/* ===================================================================== */}
          {activeSection === 'RECOMMENDATIONS' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <h3 className="font-extrabold text-slate-900 uppercase">
                      Seguimiento de Recomendaciones Médicas y Restricciones Laborales
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Alimentado automáticamente desde los exámenes médicos ocupacionales. Las recomendaciones médicas originales son inmodificables.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={recSearch}
                        onChange={(e) => setRecSearch(e.target.value)}
                        placeholder="Buscar trabajador o cargo..."
                        className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 bg-white"
                      />
                    </div>
                    <select
                      value={recStatusFilter}
                      onChange={(e) => setRecStatusFilter(e.target.value)}
                      className="rounded-xl border border-slate-300 px-3 py-1.5 bg-white"
                    >
                      <option value="TODOS">Todos los estados</option>
                      <option value="PENDIENTE">Pendiente</option>
                      <option value="EN_SEGUIMIENTO">En seguimiento</option>
                      <option value="CUMPLIDO">Cumplido</option>
                      <option value="CERRADO">Cerrado</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                        <th className="py-3 px-4">Trabajador</th>
                        <th className="py-3 px-4">Cargo</th>
                        <th className="py-3 px-4">Fecha del examen</th>
                        <th className="py-3 px-4">Tipo de recomendación</th>
                        <th className="py-3 px-4">Vigencia</th>
                        <th className="py-3 px-4">Responsable seguimiento</th>
                        <th className="py-3 px-4">Estado</th>
                        <th className="py-3 px-4">Próxima revisión</th>
                        <th className="py-3 px-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {unifiedRecommendations.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-8 text-center text-slate-400">
                            No hay recomendaciones o restricciones registradas para los filtros seleccionados.
                          </td>
                        </tr>
                      ) : (
                        unifiedRecommendations.map((row) => (
                          <tr key={row.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4 font-bold text-slate-900">{row.workerName}</td>
                            <td className="py-3 px-4 text-slate-700">{row.position}</td>
                            <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{row.examDate}</td>
                            <td className="py-3 px-4 max-w-xs">
                              <span className="font-bold text-teal-800 block">{row.typeLabel}</span>
                              <span className="text-[11px] text-slate-600 line-clamp-2">{row.medicalText}</span>
                            </td>
                            <td className="py-3 px-4 text-slate-600">{row.validity}</td>
                            <td className="py-3 px-4 text-slate-700">{row.responsible}</td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${row.status === 'PENDIENTE'
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : row.status === 'EN_SEGUIMIENTO'
                                    ? 'bg-blue-50 text-blue-800 border-blue-200'
                                    : row.status === 'CUMPLIDO'
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : 'bg-slate-100 text-slate-700 border-slate-300'
                                  }`}
                              >
                                {row.status === 'PENDIENTE'
                                  ? 'Pendiente'
                                  : row.status === 'EN_SEGUIMIENTO'
                                    ? 'En seguimiento'
                                    : row.status === 'CUMPLIDO'
                                      ? 'Cumplido'
                                      : 'Cerrado'}
                              </span>
                              {(() => {
                                const histCount =
                                  row.restrictionRef?.followUpHistory?.length ||
                                  row.examRef?.followUpHistory?.length ||
                                  0;
                                if (histCount === 0) return null;
                                return (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setHistoryPreviewItem({
                                        kind: row.kind,
                                        exam: row.examRef,
                                        restriction: row.restrictionRef,
                                        workerName: row.workerName,
                                        role: row.position
                                      })
                                    }
                                    className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 hover:bg-teal-100 text-[10px] font-bold text-teal-800 border border-teal-200 underline decoration-teal-400 cursor-pointer transition"
                                    title="Clic para ver historial y evidencias de los seguimientos"
                                  >
                                    <History className="w-3 h-3" />
                                    <span>
                                      Ver {histCount} seguimiento{histCount > 1 ? 's' : ''}
                                    </span>
                                  </button>
                                );
                              })()}
                            </td>
                            <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{row.nextReviewDate}</td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {row.examRef && (
                                  <button
                                    type="button"
                                    onClick={() => setLetterPreviewExamId(row.examRef!.id)}
                                    className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-[11px] cursor-pointer"
                                  >
                                    Ver Carta PDF
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedFollowUpItem({
                                      kind: row.kind,
                                      exam: row.examRef,
                                      restriction: row.restrictionRef
                                    });
                                    setFollowUpMeasures('');
                                    setFollowUpResponsible(row.responsible);
                                    setFollowUpNextDate(row.nextReviewDate);
                                    setFollowUpState(row.status);
                                    setFollowUpEvidence('');
                                    setFollowUpEvidenceUrl('');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                                >
                                  Gestionar seguimiento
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
            </div>
          )}

          {/* ===================================================================== */}
          {/* PESTAÑA 4: PROMOCIÓN Y PREVENCIÓN                                     */}
          {/* ===================================================================== */}
          {activeSection === 'PROMOTION' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Actividades de Medicina Preventiva, Promoción de la Salud, Higiene y Agua Potable
                  </h3>
                  <p className="text-xs text-slate-500">
                    Programas de estilos de vida saludable, campañas de prevención, higiene/agua potable e intervenciones del diagnóstico de salud.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddActivityModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>+ Registrar Actividad de Promoción y Prevención</span>
                </button>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                        <th className="py-3 px-4">Actividad / Programa</th>
                        <th className="py-3 px-4">Objetivo</th>
                        <th className="py-3 px-4">Fecha programada</th>
                        <th className="py-3 px-4">Responsable</th>
                        <th className="py-3 px-4">Población objetivo</th>
                        <th className="py-3 px-4">Estado</th>
                        <th className="py-3 px-4">Evidencia / Observaciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {preventiveActivitiesList.map((act) => (
                        <tr key={act.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900">{act.name}</div>
                            <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-bold">
                              {act.activityType.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-700 max-w-xs">{act.objective}</td>
                          <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{act.scheduledDate}</td>
                          <td className="py-3 px-4 text-slate-700">{act.responsible}</td>
                          <td className="py-3 px-4 text-slate-600">{act.targetPopulation}</td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <select
                              value={act.executionStatus}
                              onChange={(e) => {
                                const nextStatus = e.target.value as PreventiveHealthActivity['executionStatus'];
                                if (nextStatus === 'EJECUTADA') {
                                  openExecuteActivityModal(act);
                                } else if (nextStatus === 'PROGRAMADA') {
                                  updatePreventiveHealthActivity(act.id, {
                                    executionStatus: 'PROGRAMADA',
                                    evidenceFileName: undefined,
                                    evidenceUrl: undefined,
                                    executedDate: undefined
                                  });
                                } else {
                                  updatePreventiveHealthActivity(act.id, {
                                    executionStatus: 'EN_EJECUCION'
                                  });
                                }
                              }}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer outline-hidden ${act.executionStatus === 'EJECUTADA'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : act.executionStatus === 'EN_EJECUCION'
                                  ? 'bg-blue-50 text-blue-800 border-blue-300'
                                  : 'bg-amber-50 text-amber-800 border-amber-300'
                                }`}
                            >
                              <option value="PROGRAMADA">Programada</option>
                              <option value="EN_EJECUCION">En ejecución</option>
                              <option value="EJECUTADA">Ejecutada</option>
                            </select>
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {act.executionStatus === 'EJECUTADA' ? (
                              <div className="space-y-1">
                                {act.evidenceFileName ? (
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center gap-1 font-semibold text-teal-700 text-[11px]">
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                      Soporte: {act.evidenceFileName}
                                    </span>
                                    {act.evidenceUrl && (
                                      <a
                                        href={act.evidenceUrl}
                                        download={act.evidenceFileName}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-[10px] font-bold text-emerald-700 underline"
                                      >
                                        Ver / Descargar
                                      </a>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => openExecuteActivityModal(act)}
                                      className="text-[10px] font-bold text-slate-500 hover:text-emerald-700 underline cursor-pointer"
                                    >
                                      Cambiar evidencia
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => openExecuteActivityModal(act)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Upload className="w-3 h-3" />
                                    <span>Cargar evidencia de ejecución</span>
                                  </button>
                                )}
                                {act.executedDate && (
                                  <div className="text-[10px] font-semibold text-emerald-700">
                                    Fecha de ejecución: {act.executedDate}
                                  </div>
                                )}
                                {act.observations && (
                                  <div className="text-[11px] text-slate-500">{act.observations}</div>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-1.5">
                                <div className="text-[11px] text-amber-700 font-medium">
                                  Pendiente por ejecutar (la evidencia se adjunta al pasar a Ejecutada)
                                </div>
                                {act.observations && (
                                  <div className="text-[11px] text-slate-500">{act.observations}</div>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openExecuteActivityModal(act)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Pasar a Ejecutada y Cargar Evidencia</span>
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Acceso directo a la Herramienta de Higiene y Saneamiento Básico Laboral (3.1.8 y 3.1.9) */}
              <div className="p-4 rounded-2xl border border-teal-200 bg-teal-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-start gap-3">
                  <Droplets className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-slate-900">
                      Herramienta de Higiene y Saneamiento Laboral (Estándares 3.1.8 y 3.1.9)
                    </h4>
                    <p className="text-slate-600 mt-0.5">
                      Verifique condiciones de <strong>Agua Potable</strong>, <strong>Servicios Sanitarios</strong> y{' '}
                      <strong>Manejo Básico de Residuos</strong> con listas de chequeo, fotos y acciones correctivas.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(
                      new CustomEvent('agae-target-sst-subtab', {
                        detail: { subtab: 'HYGIENE_SANITATION' }
                      })
                    );
                  }}
                  className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs shrink-0 flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Abrir Higiene y Saneamiento (3.1.8 / 3.1.9)</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* PESTAÑA 5: INCAPACIDADES Y AUSENTISMO                                 */}
          {/* ===================================================================== */}
          {activeSection === 'INCAPACITIES' && (
            <AbsenteeismIncapacitiesSection
              records={epidemiologyGlobalState?.absenteeismRecords || []}
              activeWorkers={activeWorkers}
              confidentialAccessUnlocked={confidentialAccessUnlocked}
              onToggleConfidentialAccess={() => setConfidentialAccessUnlocked(prev => !prev)}
              addAbsenteeismRecord={addAbsenteeismRecord}
              updateAbsenteeismRecord={updateAbsenteeismRecord}
              onNavigateToIndicators={() => setActiveTab('indicators')}
              showNotification={(msg, type) => showNotification(msg, type)}
            />
          )}
        </>
      )}

      {/* ===================================================================== */}
      {/* MODAL: + REGISTRAR EXAMEN MÉDICO OCUPACIONAL                          */}
      {/* ===================================================================== */}
      {isExamModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-black text-slate-900">Registrar Examen Médico Ocupacional</h2>
                <p className="text-xs text-slate-500">
                  Seleccione al trabajador desde la base de datos. Sus datos de identificación, cargo y área se cargan automáticamente.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsExamModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateExam} className="space-y-3.5 text-xs">
              {/* A. Selección del trabajador desde la base de datos existente */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <label className="block font-bold text-slate-800">
                  Trabajador (Base de Datos Maestra) *
                </label>
                <select
                  required
                  value={selectedWorkerId}
                  onChange={(e) => setSelectedWorkerId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 bg-white font-semibold"
                >
                  <option value="">-- Seleccione un trabajador de la base de datos --</option>
                  {activeWorkers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.firstName} {w.lastName} — {w.docType} {w.docNumber} ({w.position})
                    </option>
                  ))}
                </select>

                {selectedWorkerObj && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <span className="text-slate-400 block uppercase text-[10px] font-bold">Identificación</span>
                      <span className="font-bold text-slate-800">
                        {selectedWorkerObj.docType} {selectedWorkerObj.docNumber}
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <span className="text-slate-400 block uppercase text-[10px] font-bold">Cargo</span>
                      <span className="font-bold text-slate-800">{selectedWorkerObj.position}</span>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <span className="text-slate-400 block uppercase text-[10px] font-bold">Área</span>
                      <span className="font-bold text-slate-800">{selectedWorkerObj.area}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* B. Formulario del examen */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tipo de evaluación *</label>
                  <select
                    value={examType}
                    onChange={(e) => setExamType(e.target.value as MedicalExamType)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  >
                    <option value="INGRESO">Ingreso / Preocupacional</option>
                    <option value="PERIODICO">Periódica</option>
                    <option value="EGRESO">Egreso</option>
                    <option value="POST_INCAPACIDAD">Post-incapacidad</option>
                    <option value="CAMBIO_CARGO">Cambio de ocupación</option>
                    <option value="OTRA">Otra aplicable</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha de realización *</label>
                  <input
                    type="date"
                    required
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha próxima evaluación</label>
                  <input
                    type="date"
                    value={examNextDate}
                    onChange={(e) => setExamNextDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">IPS o prestador responsable *</label>
                  <input
                    type="text"
                    required
                    value={examIps}
                    onChange={(e) => setExamIps(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Médico responsable (cuando corresponda)</label>
                  <input
                    type="text"
                    value={examDoctor}
                    onChange={(e) => setExamDoctor(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Concepto de aptitud (según documento del profesional) *
                  </label>
                  <select
                    value={examAptitude}
                    onChange={(e) => setExamAptitude(e.target.value as MedicalAptitudeConcept)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  >
                    <option value="APTO">Sin restricciones laborales para el cargo</option>
                    <option value="APTO_CON_RECOMENDACIONES">Con recomendaciones médicas</option>
                    <option value="APTO_CON_RESTRICCIONES_TEMPORALES">Con restricciones laborales temporales</option>
                    <option value="APTO_CON_RESTRICCIONES_PERMANENTES">Con restricciones laborales permanentes</option>
                    <option value="NO_APTO">Requiere reubicación / valoración especializada</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Temporalidad o vigencia de las recomendaciones
                  </label>
                  <input
                    type="text"
                    value={examValidity}
                    onChange={(e) => setExamValidity(e.target.value)}
                    placeholder="Ej. 6 meses, temporal por 3 meses, permanente..."
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Recomendaciones médicas (transcribir fielmente del concepto médico)
                </label>
                <textarea
                  rows={2}
                  value={examRecommendations}
                  onChange={(e) => setExamRecommendations(e.target.value)}
                  placeholder="Transcriba literalmente las recomendaciones emitidas por el médico ocupacional..."
                  className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={examHasRestrictions}
                    onChange={(e) => setExamHasRestrictions(e.target.checked)}
                    className="rounded text-emerald-600"
                  />
                  <span>El concepto médico incluye restricciones laborales</span>
                </label>

                {examHasRestrictions && (
                  <textarea
                    rows={2}
                    required
                    value={examRestrictions}
                    onChange={(e) => setExamRestrictions(e.target.value)}
                    placeholder="Transcriba fielmente las restricciones laborales emitidas por el profesional competente..."
                    className="w-full rounded-xl border border-rose-300 p-2 bg-white"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Archivo PDF del concepto médico ocupacional
                  </label>
                  <label className="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold flex items-center justify-between cursor-pointer">
                    <span className="truncate">{examConceptPdf || 'Seleccionar archivo PDF...'}</span>
                    <Upload className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <input
                      type="file"
                      accept=".pdf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setExamConceptPdf(f.name);
                      }}
                    />
                  </label>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Documentos complementarios (opcional)
                  </label>
                  <label className="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold flex items-center justify-between cursor-pointer">
                    <span className="truncate">
                      {examComplementaryFiles.length > 0
                        ? `${examComplementaryFiles.length} adjunto(s)`
                        : 'Adjuntar soporte complementario...'}
                    </span>
                    <Upload className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []).map((f) => f.name);
                        if (files.length > 0) setExamComplementaryFiles(files);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsExamModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold shadow-xs cursor-pointer"
                >
                  Guardar Examen Médico
                </button>
              </div>
            </form>
          </div>
        </div>
      )}



      {/* ===================================================================== */}
      {/* MODAL D: VISTA PREVIA Y GENERACIÓN DE CARTA DE RECOMENDACIONES PDF     */}
      {/* ===================================================================== */}
      {letterPreviewExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-teal-900 text-white flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-sm font-black uppercase tracking-wide">
                  Vista Previa y Generación de Carta de Recomendaciones Médicas
                </h2>
                <p className="text-[11px] text-teal-100">
                  Revise el contenido antes de generar el PDF. Los datos del trabajador y las recomendaciones médicas se toman automáticamente del registro del examen.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLetterPreviewExamId(null)}
                className="p-1 rounded-lg text-teal-200 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* Vista previa del encabezado corporativo de la empresa */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-black text-slate-900 text-sm uppercase">
                    {organization?.name || 'ORGANIZACIÓN SG-SST'}
                  </div>
                  <div className="text-[11px] text-teal-700 font-bold">
                    NIT: {organization?.nit || '900.000.000-1'} • Sistema de Gestión de Seguridad y Salud en el Trabajo
                  </div>
                </div>
                <div className="text-right text-[11px] text-slate-600">
                  <div>
                    <strong>Trabajador:</strong> {letterPreviewExam.workerName} (CC {letterPreviewExam.documentNumber})
                  </div>
                  <div>
                    <strong>Cargo / Área:</strong> {letterPreviewExam.position} • {letterPreviewExam.area}
                  </div>
                  <div>
                    <strong>Examen de referencia:</strong> {getExamTypeLabel(letterPreviewExam.examType)} ({letterPreviewExam.examDate})
                  </div>
                </div>
              </div>

              {/* Recomendaciones médicas (transcripción fiel, solo lectura para evitar alteraciones) */}
              <div className="p-4 rounded-xl border border-teal-200 bg-teal-50/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-teal-950 uppercase text-[11px]">
                    1. Recomendaciones Médicas Emitidas por el Profesional (Transcripción Fiel)
                  </span>
                  <span className="text-[10px] font-bold text-teal-700">
                    Vigencia: {letterPreviewExam.recommendationsValidity || `Hasta ${letterPreviewExam.nextDueDate}`}
                  </span>
                </div>
                <p className="p-3 rounded-lg bg-white border border-teal-200 text-slate-800 whitespace-pre-line">
                  {letterPreviewExam.generalRecommendations || 'Sin recomendaciones específicas registradas.'}
                </p>

                {letterPreviewExam.hasRestrictions && letterPreviewExam.restrictionsSummary && (
                  <div className="pt-2">
                    <span className="font-extrabold text-rose-900 uppercase text-[11px] block mb-1">
                      Restricciones Laborales Emitidas en el Concepto Médico
                    </span>
                    <p className="p-3 rounded-lg bg-white border border-rose-200 text-rose-900 whitespace-pre-line">
                      {letterPreviewExam.restrictionsSummary}
                    </p>
                  </div>
                )}
              </div>

              {/* Indicaciones administrativas de la empresa (diferenciadas de las recomendaciones médicas) */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                <label className="block font-extrabold text-slate-900 uppercase text-[11px]">
                  2. Indicaciones Administrativas para el Seguimiento por Parte de la Empresa
                </label>
                <textarea
                  rows={3}
                  value={letterAdminInstructions}
                  onChange={(e) => setLetterAdminInstructions(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2.5"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Responsable de comunicación (Firma empresa)
                    </label>
                    <MasterWorkerDropdown
                      value={letterCommunicatedBy}
                      onChange={setLetterCommunicatedBy}
                      valueFormat="NAME_ONLY"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Cargo del responsable</label>
                    <input
                      type="text"
                      value={letterCommunicatedRole}
                      onChange={(e) => setLetterCommunicatedRole(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 p-2"
                    />
                  </div>
                </div>
              </div>

              {/* Historial de versiones de la carta */}
              {letterPreviewExam.letterHistory && letterPreviewExam.letterHistory.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="font-bold text-slate-700 flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-teal-600" />
                    <span>Historial de versiones de la carta generada</span>
                  </div>
                  <div className="divide-y divide-slate-200 text-[11px]">
                    {letterPreviewExam.letterHistory.map((ver) => (
                      <div key={ver.id} className="py-1 flex items-center justify-between">
                        <span>
                          <strong>Versión v{ver.versionNumber}.0</strong> • Expedida el {ver.issuedDate} por{' '}
                          {ver.communicatedBy}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            printRecommendationLetterPdf(
                              letterPreviewExam,
                              {
                                name: organization?.name || 'ORGANIZACIÓN SG-SST',
                                nit: organization?.nit || '900.000.000-1',
                                logoUrl: organization?.logoUrl
                              },
                              {
                                issuedDate: ver.issuedDate,
                                versionNumber: ver.versionNumber,
                                communicatedBy: ver.communicatedBy,
                                communicatedRole: ver.communicatedRole,
                                administrativeInstructions: ver.administrativeInstructions
                              }
                            )
                          }
                          className="text-teal-700 font-bold hover:underline cursor-pointer"
                        >
                          Descargar nuevamente
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <span className="text-[11px] text-slate-500">
                  La carta generada no sustituye el concepto médico ocupacional ni se presenta como documento firmado por el médico.
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setLetterPreviewExamId(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold cursor-pointer"
                  >
                    Cerrar
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateAndPrintLetter}
                    className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>GENERAR CARTA DE RECOMENDACIONES PDF</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: CARGAR / ACTUALIZAR CARGO EN PROFESIOGRAMA                     */}
      {/* ===================================================================== */}
      {isProfModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  Relacionar Cargo en el Profesiograma Aprobado
                </h2>
                <p className="text-xs text-slate-500">
                  Registre los exámenes ocupacionales según los criterios establecidos por el médico del trabajo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsProfModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfesiogram} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Cargo existente *</label>
                  <input
                    type="text"
                    required
                    value={profPositionTitle}
                    onChange={(e) => setProfPositionTitle(e.target.value)}
                    placeholder="Nombre del cargo..."
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Área</label>
                  <input
                    type="text"
                    value={profArea}
                    onChange={(e) => setProfArea(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Peligros y exposiciones laborales asociadas al cargo (Matriz de Riesgos)
                </label>
                <input
                  type="text"
                  value={profHazards}
                  onChange={(e) => setProfHazards(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Exámenes ocupacionales definidos en el profesiograma (Ingreso, Periódico, Egreso) *
                </label>
                <textarea
                  rows={2}
                  required
                  value={profExamsDefined}
                  onChange={(e) => setProfExamsDefined(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Profesional en medicina del trabajo que elaboró/validó *
                  </label>
                  <input
                    type="text"
                    required
                    value={profValidatedDoctor}
                    onChange={(e) => setProfValidatedDoctor(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Versión y fecha de actualización</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={profVersion}
                      onChange={(e) => setProfVersion(e.target.value)}
                      className="w-20 rounded-xl border border-slate-300 p-2"
                    />
                    <input
                      type="date"
                      value={profUpdatedDate}
                      onChange={(e) => setProfUpdatedDate(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-300 p-2"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsProfModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
                >
                  Guardar en Profesiograma
                </button>
              </div>
            </form>
          </div>
        </div>
      )}



      {/* ===================================================================== */}
      {/* MODAL PESTAÑA 3: GESTIONAR SEGUIMIENTO DE RECOMENDACIÓN / RESTRICCIÓN */}
      {/* ===================================================================== */}
      {selectedFollowUpItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  Seguimiento Administrativo de Recomendaciones y Restricciones
                </h2>
                <p className="text-xs text-slate-500">
                  Trabajador:{' '}
                  <strong>
                    {selectedFollowUpItem.restriction?.workerName || selectedFollowUpItem.exam?.workerName}
                  </strong>{' '}
                  • Las recomendaciones médicas originales se conservan intactas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFollowUpItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFollowUp} className="space-y-3.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">
                  Recomendación / Restricción médica original (Inmodificable)
                </span>
                <p className="text-slate-800 font-medium mt-1">
                  {selectedFollowUpItem.restriction?.detailedRestrictions ||
                    selectedFollowUpItem.exam?.generalRecommendations}
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Medidas administrativas implementadas por la empresa *
                </label>
                <textarea
                  rows={2}
                  required
                  value={followUpMeasures}
                  onChange={(e) => setFollowUpMeasures(e.target.value)}
                  placeholder="Describa las adecuaciones de puesto, pausas, reasignación de tareas o controles implementados..."
                  className="w-full rounded-xl border border-slate-300 p-2.5"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Responsable de seguimiento</label>
                  <MasterWorkerDropdown
                    value={followUpResponsible}
                    onChange={setFollowUpResponsible}
                    valueFormat="NAME_ONLY"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estado</label>
                  <select
                    value={followUpState}
                    onChange={(e) =>
                      setFollowUpState(
                        e.target.value as 'PENDIENTE' | 'EN_SEGUIMIENTO' | 'CUMPLIDO' | 'CERRADO'
                      )
                    }
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  >
                    <option value="PENDIENTE">Pendiente</option>
                    <option value="EN_SEGUIMIENTO">En seguimiento</option>
                    <option value="CUMPLIDO">Cumplido</option>
                    <option value="CERRADO">Cerrado</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Próxima fecha de revisión</label>
                  <input
                    type="date"
                    value={followUpNextDate}
                    onChange={(e) => setFollowUpNextDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={followUpWorkerComm}
                    onChange={(e) => setFollowUpWorkerComm(e.target.checked)}
                    className="rounded text-emerald-600"
                  />
                  <span>Recomendaciones comunicadas formalmente al trabajador</span>
                </label>

                <label className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold cursor-pointer flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{followUpEvidence || 'Adjuntar evidencia de cumplimiento'}</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setFollowUpEvidence(f.name);
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          if (typeof ev.target?.result === 'string') {
                            setFollowUpEvidenceUrl(ev.target.result);
                          }
                        };
                        reader.readAsDataURL(f);
                      }
                    }}
                  />
                </label>
              </div>

              {/* Historial completo de seguimientos realizados al trabajador con su evidencia */}
              {(() => {
                const liveExam = selectedFollowUpItem.exam
                  ? occupationalHealthState.exams.find(ex => ex.id === selectedFollowUpItem.exam!.id) || selectedFollowUpItem.exam
                  : undefined;
                const liveRest = selectedFollowUpItem.restriction
                  ? occupationalHealthState.restrictions.find(r => r.id === selectedFollowUpItem.restriction!.id) || selectedFollowUpItem.restriction
                  : undefined;
                const historyItems = liveRest?.followUpHistory || liveExam?.followUpHistory || [];

                return (
                  <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-slate-800 flex items-center gap-1.5">
                        <History className="w-3.5 h-3.5 text-teal-700" />
                        <span>Historial de Seguimientos Realizados ({historyItems.length})</span>
                      </span>
                      <span className="text-[10px] text-slate-500">Cada registro conserva su evidencia</span>
                    </div>
                    {historyItems.length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic">
                        Aún no se han registrado seguimientos previos para este trabajador.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                        {historyItems.map((h, idx) => (
                          <div key={h.id || `fh-${idx}`} className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-slate-800 text-[11px]">{h.date}</span>
                                <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-bold">
                                  {h.status}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-500 font-medium">
                                Resp: {h.author || 'SG-SST'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-700">{h.note}</p>
                            {h.evidenceFile && (
                              <div className="pt-1">
                                {h.evidenceFileUrl ? (
                                  <a
                                    href={h.evidenceFileUrl}
                                    download={h.evidenceFile}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold"
                                  >
                                    <Download className="w-3 h-3" />
                                    <span>Evidencia: {h.evidenceFile}</span>
                                  </a>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium">
                                    <Paperclip className="w-3 h-3" />
                                    <span>Evidencia: {h.evidenceFile}</span>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Relación con ACPM cuando se identifiquen incumplimientos o necesidades de mejora */}
              {selectedFollowUpItem.restriction && (
                <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                  <input
                    type="text"
                    value={acpmNoteFromFollowUp}
                    onChange={(e) => setAcpmNoteFromFollowUp(e.target.value)}
                    placeholder="Si identifica incumplimiento o necesidad de mejora, describa la acción para ACPM..."
                    className="flex-1 rounded-lg border border-amber-300 p-1.5 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      generateAcpmFromRestriction(
                        selectedFollowUpItem.restriction!.id,
                        acpmNoteFromFollowUp || followUpMeasures,
                        followUpResponsible,
                        followUpNextDate
                      );
                      setAcpmNoteFromFollowUp('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] shrink-0 cursor-pointer"
                  >
                    Generar Acción en ACPM
                  </button>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedFollowUpItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold cursor-pointer"
                >
                  Guardar Seguimiento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}



      {/* ===================================================================== */}
      {/* MODAL: HISTORIAL EVIDENCIABLE DE SEGUIMIENTOS MÉDICOS                 */}
      {/* ===================================================================== */}
      {historyPreviewItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50 shrink-0">
              <div>
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <History className="w-4 h-4 text-teal-700" />
                  <span>Historial y Evidencias de Seguimientos</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Trabajador: <strong>{historyPreviewItem.workerName}</strong> ({historyPreviewItem.role})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryPreviewItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 overflow-y-auto flex-1 text-xs">
              {(() => {
                const liveExam = historyPreviewItem.exam
                  ? occupationalHealthState.exams.find(ex => ex.id === historyPreviewItem.exam!.id) || historyPreviewItem.exam
                  : undefined;
                const liveRest = historyPreviewItem.restriction
                  ? occupationalHealthState.restrictions.find(r => r.id === historyPreviewItem.restriction!.id) || historyPreviewItem.restriction
                  : undefined;
                const historyItems = liveRest?.followUpHistory || liveExam?.followUpHistory || [];

                if (historyItems.length === 0) {
                  return (
                    <div className="p-6 text-center text-slate-400">
                      No hay seguimientos registrados todavía.
                    </div>
                  );
                }

                return historyItems.map((h, idx) => (
                  <div key={h.id || `hist-view-${idx}`} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-white font-mono font-bold text-[10px]">
                          Seguimiento #{idx + 1}
                        </span>
                        <span className="font-mono font-bold text-slate-800">{h.date}</span>
                        <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-bold">
                          {h.status}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-600 font-semibold">
                        Responsable: {h.author || 'SG-SST'}
                      </span>
                    </div>

                    <p className="text-slate-800 leading-relaxed">{h.note}</p>

                    {h.evidenceFile ? (
                      <div className="pt-1 space-y-2">
                        {h.evidenceFileUrl && h.evidenceFileUrl.startsWith('data:image/') && (
                          <div className="rounded-lg border border-slate-200 overflow-hidden bg-white p-1.5 max-w-xs">
                            <img
                              src={h.evidenceFileUrl}
                              alt={h.evidenceFile}
                              className="w-full h-auto rounded object-contain max-h-40"
                            />
                          </div>
                        )}
                        {h.evidenceFileUrl ? (
                          <a
                            href={h.evidenceFileUrl}
                            download={h.evidenceFile}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Descargar Evidencia: {h.evidenceFile}</span>
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-semibold">
                            <Paperclip className="w-3.5 h-3.5" />
                            <span>Archivo registrado: {h.evidenceFile}</span>
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="text-[10px] text-slate-400 italic">
                        Sin archivo adjunto en este seguimiento.
                      </div>
                    )}
                  </div>
                ));
              })()}
            </div>

            <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => {
                  const item = historyPreviewItem;
                  setHistoryPreviewItem(null);
                  setSelectedFollowUpItem({
                    kind: item.kind,
                    exam: item.exam,
                    restriction: item.restriction
                  });
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
              >
                + Registrar Nuevo Seguimiento
              </button>
              <button
                type="button"
                onClick={() => setHistoryPreviewItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL PESTAÑA 4: + REGISTRAR ACTIVIDAD DE PROMOCIÓN Y PREVENCIÓN      */}
      {/* ===================================================================== */}
      {isAddActivityModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 shrink-0 bg-white">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  Registrar Actividad de Promoción y Prevención
                </h2>
                <p className="text-xs text-slate-500">
                  Medicina preventiva, estilos de vida saludable, campañas, higiene y agua potable.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddActivityModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form id="pyp-activity-form" onSubmit={handleCreatePreventiveActivity} className="flex-1 overflow-y-auto p-6 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nombre de la actividad *</label>
                  <input
                    type="text"
                    required
                    value={actName}
                    onChange={(e) => setActName(e.target.value)}
                    placeholder="Ej. Jornada de riesgo cardiovascular y estilos saludables"
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Línea de acción *</label>
                  <select
                    value={actType}
                    onChange={(e) =>
                      setActType(e.target.value as PreventiveHealthActivity['activityType'])
                    }
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  >
                    <option value="ESTILOS_VIDA_SALUDABLE">Programa de estilos de vida saludable</option>
                    <option value="PROMOCION_Y_PREVENCION">Actividad de promoción y prevención</option>
                    <option value="CAMPANA_PREVENCION">Campaña de prevención de enfermedades</option>
                    <option value="HIGIENE_Y_SANEAMIENTO">Higiene y saneamiento básico</option>
                    <option value="CONTROL_AGUA_POTABLE">Control de agua potable</option>
                    <option value="INTERVENCION_DIAGNOSTICO_SALUD">
                      Intervención derivada del diagnóstico de salud
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Objetivo *</label>
                <textarea
                  rows={2}
                  required
                  value={actObjective}
                  onChange={(e) => setActObjective(e.target.value)}
                  placeholder="Objetivo preventivo o de promoción de la salud..."
                  className="w-full rounded-xl border border-slate-300 p-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha programada *</label>
                  <input
                    type="date"
                    required
                    value={actDate}
                    onChange={(e) => setActDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Responsable *</label>
                  <MasterWorkerDropdown
                    value={actResponsible}
                    onChange={setActResponsible}
                    valueFormat="NAME_ONLY"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estado de ejecución</label>
                  <select
                    value={actStatus}
                    onChange={(e) => {
                      const next = e.target.value as PreventiveHealthActivity['executionStatus'];
                      setActStatus(next);
                      if (next !== 'EJECUTADA') {
                        setActEvidence('');
                        setActEvidenceUrl('');
                      }
                    }}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  >
                    <option value="PROGRAMADA">Programada</option>
                    <option value="EN_EJECUCION">En ejecución</option>
                    <option value="EJECUTADA">Ejecutada</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Población objetivo</label>
                  <input
                    type="text"
                    value={actTargetPop}
                    onChange={(e) => setActTargetPop(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Relacionar con Capacitación (opcional)
                  </label>
                  <select
                    value={actLinkedTrainingId}
                    onChange={(e) => setActLinkedTrainingId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  >
                    <option value="">-- Sin vincular --</option>
                    {(trainingState?.planActivities || []).slice(0, 15).map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.topic}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {actStatus === 'EJECUTADA' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Evidencia fotográfica o documental de ejecución *
                    </label>
                    <label className="px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 text-slate-700 font-semibold flex items-center justify-between cursor-pointer">
                      <span className="truncate">{actEvidence || 'Adjuntar evidencia de ejecución...'}</span>
                      <Upload className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          setActEvidence(f.name);
                          if (f.size <= 3 * 1024 * 1024) {
                            const reader = new FileReader();
                            reader.onload = () => setActEvidenceUrl(String(reader.result || ''));
                            reader.readAsDataURL(f);
                          }
                        }}
                      />
                    </label>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Observaciones de ejecución</label>
                    <input
                      type="text"
                      value={actObservations}
                      onChange={(e) => setActObservations(e.target.value)}
                      placeholder="Asistencia, resultados o hallazgos..."
                      className="w-full rounded-xl border border-slate-300 p-2"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Actividad en estado {actStatus === 'PROGRAMADA' ? 'Programada' : 'En ejecución'}:</strong> aún no se solicita adjuntar evidencia. Cuando la actividad se realice, podrá pasarla a estado <strong>Ejecutada</strong> directamente desde la tabla y cargar su soporte o evidencia.
                    </span>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Observaciones de programación (opcional)</label>
                    <input
                      type="text"
                      value={actObservations}
                      onChange={(e) => setActObservations(e.target.value)}
                      placeholder="Notas logísticas o detalles previos..."
                      className="w-full rounded-xl border border-slate-300 p-2"
                    />
                  </div>
                </div>
              )}

              <LinkToAnnualPlanWidget
                defaultCategory="MEDICINA_SALUD_PREVENCION"
                activityTitle={actName}
                defaultStartDate={actDate}
                defaultResponsible={actResponsible}
                value={healthPatLinkConfig}
                onChange={setHealthPatLinkConfig}
              />
            </form>

            <div className="flex justify-end gap-2 px-6 py-3.5 border-t border-slate-200 bg-slate-50/80 shrink-0 text-xs">
              <button
                type="button"
                onClick={() => setIsAddActivityModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="pyp-activity-form"
                className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold cursor-pointer shadow-sm"
              >
                Guardar Actividad
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL PESTAÑA 4: PASAR A EJECUTADA Y CARGAR EVIDENCIA                 */}
      {/* ===================================================================== */}
      {executingActivity && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  Marcar Actividad como Ejecutada y Cargar Evidencia
                </h2>
                <p className="text-xs text-slate-500">
                  Actividad: <strong>{executingActivity.name}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExecutingActivity(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmExecuteActivity} className="space-y-3.5 text-xs">
              <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 text-[11px] text-slate-700 space-y-1">
                <div>
                  <span className="font-bold text-slate-900">Objetivo:</span> {executingActivity.objective}
                </div>
                <div>
                  <span className="font-bold text-slate-900">Fecha programada:</span> {executingActivity.scheduledDate} •{' '}
                  <span className="font-bold text-slate-900">Responsable:</span> {executingActivity.responsible}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Fecha real de ejecución *</label>
                <input
                  type="date"
                  required
                  value={execDate}
                  onChange={(e) => setExecDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Evidencia fotográfica o documental de ejecución (PDF, Imagen, Acta) *
                </label>
                <label className="px-3.5 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100/70 text-emerald-900 font-bold flex items-center justify-between cursor-pointer">
                  <span className="truncate">
                    {execEvidenceFile ? `✓ ${execEvidenceFile}` : 'Seleccionar archivo de evidencia...'}
                  </span>
                  <Upload className="w-4 h-4 text-emerald-700 shrink-0" />
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setExecEvidenceFile(f.name);
                      if (f.size <= 3 * 1024 * 1024) {
                        const reader = new FileReader();
                        reader.onload = () => setExecEvidenceUrl(String(reader.result || ''));
                        reader.readAsDataURL(f);
                      }
                    }}
                  />
                </label>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Observaciones / Resultados de la ejecución
                </label>
                <textarea
                  rows={2}
                  value={execObservations}
                  onChange={(e) => setExecObservations(e.target.value)}
                  placeholder="Indique número de asistentes, desarrollo de la jornada o conclusiones..."
                  className="w-full rounded-xl border border-slate-300 p-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setExecutingActivity(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Pasar a Ejecutada y Guardar Evidencia</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


    </div>
  );
};
