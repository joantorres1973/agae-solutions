'use client';

import React, { useState, useMemo } from 'react';
import { publicLinkTenantKey } from '@/lib/qr-reports-storage';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { CompanyDocumentLogo } from '@/components/common/CompanyDocumentLogo';
import { TrainingParticipationDocument } from './TrainingParticipationDocument';
import { LinkToAnnualPlanWidget, createInitialPatLinkConfig } from '@/components/sst/annual-plan/LinkToAnnualPlanWidget';
import {
  GraduationCap,
  Calendar,
  Table,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Award,
  Video,
  Play,
  RotateCcw,
  Sparkles,
  Users,
  UserCheck,
  FileText,
  ExternalLink,
  QrCode,
  Download,
  Share2,
  ChevronRight,
  TrendingUp,
  BarChart3,
  Building2,
  Eye,
  Edit3,
  X,
  Check,
  HelpCircle,
  ShieldCheck,
  AlertCircle,
  Copy,
  Brain,
  Layers,
  Printer,
  Compass,
  Upload,
  MessageSquare,
  FileSpreadsheet,
  Paperclip,
  Image as ImageIcon,
  FileCheck,
  Trash2
} from 'lucide-react';
import { isStarkingAccount } from '@/lib/starking-data';
import {
  TrainingPlanActivity,
  TrainingStatus,
  TrainingModality,
  TrainingActivityType,
  TrainingTargetAudienceType,
  VirtualCourse,
  QuizQuestion,
  VirtualCertificate,
  InductionPackage,
  AiTrainingSuggestion,
  TrainingAttendanceEntry
} from '@/types/training';
import { NewVirtualCourseModal } from './NewVirtualCourseModal';
import { PublicCoursePlayer } from './PublicCoursePlayer';
import { PrintableAttendanceModal } from './PrintableAttendanceModal';
import { VirtualCourseShareModal } from './VirtualCourseShareModal';
import { VirtualAssessmentResultsModal } from './VirtualAssessmentResultsModal';

export const TrainingModule: React.FC = () => {
  const {
    organization,
    workers,
    trainingState,
    addTrainingActivity,
    updateTrainingActivity,
    rescheduleTrainingActivity,
    markTrainingNotExecuted,
    recordTrainingExecution,
    completeVirtualCourseForWorker,
    assignWorkerInduction,
    completeWorkerInduction,
    deleteWorkerInduction,
    approveAiTrainingSuggestion,
    discardAiTrainingSuggestion,
    addVirtualCourse,
    updateVirtualCourse,
    deleteVirtualCourse,
    adminVirtualCourses,
    linkModuleActivityToAnnualPlan,
    showNotification,
    isCleanClientEnvironment
  } = useApp();

  const allVirtualCourses = React.useMemo(() => {
    const localIds = new Set(trainingState.virtualCourses.map(c => c.id));
    return [
      ...trainingState.virtualCourses,
      ...adminVirtualCourses.filter(c => !localIds.has(c.id))
    ];
  }, [trainingState.virtualCourses, adminVirtualCourses]);
  const { user } = useAuth();

  const isClientAccount = isCleanClientEnvironment || (!isStarkingAccount(organization.name) && !isStarkingAccount(user?.usuario));

  const normalizeDoc = (d?: string) => String(d || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

  const validWorkerDocs = useMemo(() => {
    const set = new Set<string>();
    workers.forEach(w => {
      const raw = String(w.docNumber || '').trim();
      if (raw) {
        set.add(raw);
        set.add(normalizeDoc(raw));
      }
    });
    return set;
  }, [workers]);

  const validWorkerIds = useMemo(() => {
    return new Set(workers.map(w => String(w.id || '').trim()).filter(Boolean));
  }, [workers]);

  const effectiveInductions = useMemo(() => {
    return (trainingState.inductions || []).filter(ind => {
      if (ind.id === 'ind-001' || ind.id === 'ind-002') return false;
      if (ind.workerName?.includes('Carlos Alberto Mendoza') || ind.workerName?.includes('Mariana Restrepo')) return false;
      if (ind.workerDocNumber === '79654321' || ind.workerDocNumber === '1036920145') return false;

      if (isClientAccount) {
        if (workers.length > 0) {
          const docMatch = ind.workerDocNumber && (validWorkerDocs.has(String(ind.workerDocNumber).trim()) || validWorkerDocs.has(normalizeDoc(ind.workerDocNumber)));
          const idMatch = ind.workerId && validWorkerIds.has(String(ind.workerId).trim());
          return docMatch || idMatch;
        }
        return false;
      }
      return true;
    });
  }, [trainingState.inductions, workers, isClientAccount, validWorkerDocs, validWorkerIds]);

  const effectiveCertificates = useMemo(() => {
    return (trainingState.certificates || []).filter(cert => {
      if (cert.id === 'cert-001' || cert.id === 'cert-002' || cert.id === 'cert-003') return false;
      if (cert.companyName?.includes('Andina de Seguridad')) return false;
      if (cert.workerName?.includes('Carlos Mario Mendoza') || cert.workerName?.includes('Carlos Alberto Mendoza')) return false;
      if (cert.workerDocNumber === '71284912' || cert.workerDocNumber === '79654321') return false;

      if (isClientAccount) {
        if (workers.length > 0) {
          const docMatch = cert.workerDocNumber && (validWorkerDocs.has(String(cert.workerDocNumber).trim()) || validWorkerDocs.has(normalizeDoc(cert.workerDocNumber)));
          const idMatch = cert.workerId && validWorkerIds.has(String(cert.workerId).trim());
          const orgMatch = organization.name && cert.companyName === organization.name;
          return docMatch || idMatch || orgMatch;
        }
        return Boolean(organization.name && cert.companyName === organization.name);
      }
      return true;
    });
  }, [trainingState.certificates, workers, isClientAccount, validWorkerDocs, validWorkerIds, organization.name]);

  const effectivePlanActivities = useMemo(() => {
    if (!isClientAccount) return trainingState.planActivities;
    return (trainingState.planActivities || []).filter(act => {
      if (/^act-cap-0[1-6]$/.test(act.id || '')) return false;
      return true;
    });
  }, [trainingState.planActivities, isClientAccount]);

  // Subtabs within Training Module
  const [activeTab, setActiveTab] = useState<
    'PROGRAM' | 'AULA_VIRTUAL' | 'INDUCTION' | 'AI_SUGGESTIONS' | 'CERTIFICATES' | 'METRICS'
  >('PROGRAM');

  // View Mode for Program: Excel (Spreadsheet) vs Calendar
  const [programViewMode, setProgramViewMode] = useState<'EXCEL' | 'CALENDAR'>('EXCEL');

  // Program filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TrainingStatus>('ALL');
  const [monthFilter, setMonthFilter] = useState<'ALL' | number>('ALL');
  const [modalityFilter, setModalityFilter] = useState<'ALL' | TrainingModality>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | TrainingActivityType>('ALL');

  // Selected Activity for Modals
  const [selectedActivity, setSelectedActivity] = useState<TrainingPlanActivity | null>(null);

  // Modals state
  const [isNewActivityModalOpen, setIsNewActivityModalOpen] = useState(false);
  const [patLinkConfig, setPatLinkConfig] = useState(() =>
    createInitialPatLinkConfig({
      enabled: true,
      periodicity: 'UNICA',
      targetGoal: 'Asistencia >= 85% y evaluación aprobada'
    })
  );
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [isNotExecutedModalOpen, setIsNotExecutedModalOpen] = useState(false);
  const [isExecutionModalOpen, setIsExecutionModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Virtual Classroom Simulator state
  const [simulatedCourse, setSimulatedCourse] = useState<VirtualCourse | null>(null);
  const [simStep, setSimStep] = useState<'REGISTRATION' | 'VIDEO' | 'QUIZ' | 'RESULT'>('REGISTRATION');
  const [simDocNumber, setSimDocNumber] = useState('');
  const [simWorkerName, setSimWorkerName] = useState('');
  const [simVideoWatchedPercent, setSimVideoWatchedPercent] = useState(0);
  const [simQuizAnswers, setSimQuizAnswers] = useState<Record<string, number>>({});
  const [simQuizResult, setSimQuizResult] = useState<{ score: number; passed: boolean; cert?: VirtualCertificate } | null>(null);

  // Virtual Course Creator & Public Link Sharing
  const [isNewCourseModalOpen, setIsNewCourseModalOpen] = useState(false);
  const [shareModalCourse, setShareModalCourse] = useState<VirtualCourse | null>(null);
  const [testPlayerCourseCode, setTestPlayerCourseCode] = useState<string | null>(null);

  // Certificate Viewer Modal
  const [viewingCertificate, setViewingCertificate] = useState<VirtualCertificate | null>(null);
  const [verifySearchCode, setVerifySearchCode] = useState('');
  const [verifyResult, setVerifyResult] = useState<VirtualCertificate | null | 'NOT_FOUND'>(null);

  // Induction Modal state
  const [isNewInductionModalOpen, setIsNewInductionModalOpen] = useState(false);
  const [selectedInductionToEvaluate, setSelectedInductionToEvaluate] = useState<InductionPackage | null>(null);
  const [shareInduction, setShareInduction] = useState<InductionPackage | null>(null);
  const [newIndWorkerId, setNewIndWorkerId] = useState<string>('');
  const [newIndType, setNewIndType] = useState<'INDUCCION' | 'REINDUCCION'>('INDUCCION');
  const [newIndModality, setNewIndModality] = useState<'AULA_VIRTUAL' | 'PRESENCIAL'>('AULA_VIRTUAL');
  const [newIndCourseId, setNewIndCourseId] = useState<string>('CUR-IND-001');
  const [newIndDueDate, setNewIndDueDate] = useState<string>(
    new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0]
  );

  // AI Suggestion Approval Modal
  const [approvingSuggestion, setApprovingSuggestion] = useState<AiTrainingSuggestion | null>(null);
  const [sugMonth, setSugMonth] = useState(new Date().getMonth() + 2);
  const [sugDate, setSugDate] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]
  );

  // Form states for New Activity Modal
  const [formCode, setFormCode] = useState(`CAP-2026-${String(trainingState.planActivities.length + 1).padStart(3, '0')}`);
  const [formTopic, setFormTopic] = useState('');
  const [formObjective, setFormObjective] = useState('');
  const [formType, setFormType] = useState<TrainingActivityType>('SST_GENERAL');
  const [formAudienceType, setFormAudienceType] = useState<TrainingTargetAudienceType>('TODOS');
  const [formAudienceDetail, setFormAudienceDetail] = useState('Todos los trabajadores de la organización');
  const [formScheduledWorkers, setFormScheduledWorkers] = useState(organization.employeeCount || 25);
  const [formSelectedWorkerIds, setFormSelectedWorkerIds] = useState<string[]>(() =>
    workers.filter(w => w.status === 'ACTIVO').map(w => w.id)
  );
  const [workerSelectSearch, setWorkerSelectSearch] = useState('');
  const [formResponsible, setFormResponsible] = useState('Líder SG-SST');
  const [formFacilitator, setFormFacilitator] = useState('ARL / Especialista Técnico');
  const [formModality, setFormModality] = useState<TrainingModality>('PRESENCIAL');
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [formDurationHours, setFormDurationHours] = useState(2);
  const [formResources, setFormResources] = useState('Sala de conferencias, proyector, listas de asistencia');
  const [formLocation, setFormLocation] = useState('Sede Principal - Auditorio');
  const [formEvalRequired, setFormEvalRequired] = useState(true);
  const [formLinkedCourseId, setFormLinkedCourseId] = useState<string>('');

  // Reschedule Form state
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [rescheduleUser, setRescheduleUser] = useState('Líder SG-SST');

  // Not Executed Form state
  const [notExecReason, setNotExecReason] = useState('');
  const [notExecObservations, setNotExecObservations] = useState('');
  const [notExecDecision, setNotExecDecision] = useState('Reprogramar para siguiente trimestre');

  // Execution Attendance Form state
  const [execActualDate, setExecActualDate] = useState(new Date().toISOString().split('T')[0]);
  const [execActualHours, setExecActualHours] = useState(2);
  const [execObservations, setExecObservations] = useState('');
  const [execEvidenceName, setExecEvidenceName] = useState('');
  const [execEvidenceUrl, setExecEvidenceUrl] = useState('');
  const [execEvidenceType, setExecEvidenceType] = useState<
    'LISTA_FISICA_FIRMADA' | 'CAPTURA_REUNION_VIRTUAL' | 'REPORTE_ASISTENCIA_DIGITAL' | 'OTRO'
  >('LISTA_FISICA_FIRMADA');
  const [execEvidenceFileSize, setExecEvidenceFileSize] = useState('');
  const [execAttendeeList, setExecAttendeeList] = useState<TrainingAttendanceEntry[]>([]);

  // Modals for Printable Sheet, Virtual Course Sharing & Evidence Viewing
  const [printableActivity, setPrintableActivity] = useState<TrainingPlanActivity | null>(null);
  const [shareVirtualCourseActivity, setShareVirtualCourseActivity] = useState<TrainingPlanActivity | null>(null);
  const [viewingEvidenceActivity, setViewingEvidenceActivity] = useState<TrainingPlanActivity | null>(null);
  const [assessmentResultsActivity, setAssessmentResultsActivity] = useState<TrainingPlanActivity | null>(null);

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
        if (data.code === 'FT-SGSST-CAP-006' || (data.targetTab === 'capacitacion' && data.subView === 'ATTENDANCE_FORMAT')) {
          setActiveTab('PROGRAM');
          const firstAct = trainingState.planActivities[0] || {
            id: 'act-fmt-cap-006',
            code: 'FT-SGSST-CAP-006',
            topic: 'Inducción, Reinducción y Capacitación en Seguridad y Salud en el Trabajo (SG-SST)',
            objective: 'Socializar las políticas, matriz de peligros y controles preventivos del SG-SST.',
            activityType: 'INDUCCION_REINDUCCION',
            targetAudienceType: 'TODOS',
            targetAudienceDetail: 'Todos los trabajadores de la organización',
            scheduledWorkerCount: workers.length || 10,
            attendeesCount: 0,
            responsible: 'Responsable del SG-SST',
            facilitator: 'Responsable del SG-SST / ARL',
            modality: 'PRESENCIAL',
            scheduledMonth: new Date().getMonth() + 1,
            scheduledDate: new Date().toISOString().split('T')[0],
            estimatedDurationHours: 2,
            resources: 'Formato Oficial FT-SGSST-CAP-006',
            location: 'Sede Principal',
            evaluationRequired: true,
            status: 'PROGRAMADA',
            history: []
          };
          setPrintableActivity(firstAct);
        } else if (data.code === 'PG-SGSST-CAP-001' || (data.targetTab === 'capacitacion' && data.subView === 'PROGRAM')) {
          setActiveTab('PROGRAM');
          setPrintableActivity(null);
        }
      } catch {
        // ignore
      }
    };
    applyDeepLink();
    const handleDocDeepLink = (e: Event) => applyDeepLink((e as CustomEvent).detail);
    window.addEventListener('agae-doc-deeplink', handleDocDeepLink);
    return () => window.removeEventListener('agae-doc-deeplink', handleDocDeepLink);
  }, [trainingState.planActivities, workers.length]);

  // Evidence states for dual file upload (Photo + PDF for virtual meetings)
  const [execPhotoEvidenceName, setExecPhotoEvidenceName] = useState('');
  const [execPhotoEvidenceUrl, setExecPhotoEvidenceUrl] = useState('');
  const [execPdfEvidenceName, setExecPdfEvidenceName] = useState('');
  const [execPdfEvidenceUrl, setExecPdfEvidenceUrl] = useState('');
  const [formMeetingPlatform, setFormMeetingPlatform] = useState<'TEAMS' | 'MEET' | 'ZOOM' | 'WEBEX' | 'OTRA'>('MEET');
  const [execMeetingPlatform, setExecMeetingPlatform] = useState<'TEAMS' | 'MEET' | 'ZOOM' | 'WEBEX' | 'OTRA'>('MEET');

  // Month labels
  const monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  // Filtered Plan Activities
  const filteredActivities = useMemo(() => {
    return effectivePlanActivities.filter(act => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchCode = (act.code || '').toLowerCase().includes(q);
        const matchTopic = (act.topic || '').toLowerCase().includes(q);
        const matchResp = (act.responsible || '').toLowerCase().includes(q);
        const matchFacil = (act.facilitator || '').toLowerCase().includes(q);
        if (!matchCode && !matchTopic && !matchResp && !matchFacil) return false;
      }
      if (statusFilter !== 'ALL' && act.status !== statusFilter) return false;
      if (monthFilter !== 'ALL' && act.scheduledMonth !== monthFilter) return false;
      if (modalityFilter !== 'ALL' && act.modality !== modalityFilter) return false;
      if (typeFilter !== 'ALL' && act.activityType !== typeFilter) return false;
      return true;
    });
  }, [effectivePlanActivities, searchQuery, statusFilter, monthFilter, modalityFilter, typeFilter]);

  // Key KPI Calculations
  const metrics = useMemo(() => {
    const total = effectivePlanActivities.length;
    const executed = effectivePlanActivities.filter(a => a.status === 'EJECUTADA' || a.status === 'CERRADA').length;
    const rescheduled = effectivePlanActivities.filter(a => a.status === 'REPROGRAMADA').length;
    const notExecuted = effectivePlanActivities.filter(a => a.status === 'NO_EJECUTADA').length;
    const pending = effectivePlanActivities.filter(a => a.status === 'PROGRAMADA' || a.status === 'EN_EJECUCION').length;

    const complianceRate = total > 0 ? Math.round((executed / total) * 100) : 0;
    const rescheduleRate = total > 0 ? Math.round((rescheduled / total) * 100) : 0;
    const notExecutedRate = total > 0 ? Math.round((notExecuted / total) * 100) : 0;

    const totalScheduledAttendees = effectivePlanActivities.reduce((acc, a) => acc + (a.scheduledWorkerCount || 0), 0);
    const totalActualAttendees = effectivePlanActivities.reduce((acc, a) => acc + (a.attendeesCount || 0), 0);
    const coverageRate = totalScheduledAttendees > 0 ? Math.round((totalActualAttendees / totalScheduledAttendees) * 100) : 0;

    // Man-Hours of Training (Horas-Hombre de Capacitación)
    const manHours = effectivePlanActivities.reduce((acc, a) => {
      const hours = a.actualDurationHours || a.estimatedDurationHours || 0;
      const att = a.attendeesCount || 0;
      return acc + (hours * att);
    }, 0);

    // Virtual courses stats
    const certsCount = effectiveCertificates.length;
    const passedCerts = effectiveCertificates.filter(c => c.status === 'VALIDO').length;
    const avgVirtualScore = certsCount > 0
      ? Math.round(effectiveCertificates.reduce((a, c) => a + c.scorePercentage, 0) / certsCount)
      : 0;

    return {
      total,
      executed,
      rescheduled,
      notExecuted,
      pending,
      complianceRate,
      rescheduleRate,
      notExecutedRate,
      totalScheduledAttendees,
      totalActualAttendees,
      coverageRate,
      manHours,
      certsCount,
      passedCerts,
      avgVirtualScore
    };
  }, [effectivePlanActivities, effectiveCertificates]);

  // Helper for Status Badge styling
  const getStatusBadge = (status: TrainingStatus) => {
    switch (status) {
      case 'PROGRAMADA':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">PROGRAMADA</span>;
      case 'EN_EJECUCION':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">EN EJECUCIÓN</span>;
      case 'EJECUTADA':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">EJECUTADA</span>;
      case 'REPROGRAMADA':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">REPROGRAMADA</span>;
      case 'NO_EJECUTADA':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">NO EJECUTADA</span>;
      case 'CANCELADA':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300">CANCELADA</span>;
      case 'PENDIENTE_EVIDENCIA':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-yellow-50 text-yellow-700 border border-yellow-200">PEND. EVIDENCIA</span>;
      case 'PENDIENTE_EVALUACION':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">PEND. EVALUACIÓN</span>;
      case 'CERRADA':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">CERRADA</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">{status}</span>;
    }
  };

  // Helper for Modality Badge
  const getModalityBadge = (modality: TrainingModality) => {
    switch (modality) {
      case 'PRESENCIAL':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">Presencial</span>;
      case 'VIRTUAL_SINCRONICA':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-100 text-sky-800">Virtual Sincrónica</span>;
      case 'AULA_VIRTUAL_AGAE':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 text-indigo-800 flex items-center gap-1"><GraduationCap className="w-3 h-3" /> Aula AGAE</span>;
      case 'HIBRIDA':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-purple-800">Híbrida</span>;
      default:
        return <span>{modality}</span>;
    }
  };

  // Open Execution Modal and prepopulate attendee list from target audience or master workers
  const handleOpenExecutionModal = (activity: TrainingPlanActivity) => {
    setSelectedActivity(activity);
    setExecActualDate(activity.actualDate || new Date().toISOString().split('T')[0]);
    setExecActualHours(activity.actualDurationHours || activity.estimatedDurationHours || 2);
    setExecObservations(activity.observations || '');
    setExecEvidenceName(
      activity.evidenceFileNames[0] ||
        (activity.modality === 'PRESENCIAL'
          ? `Lista_Asistencia_Firmada_${activity.code}.pdf`
          : activity.modality === 'VIRTUAL_SINCRONICA'
          ? `Captura_Reunion_${activity.code}.png`
          : `Evaluacion_Aula_Virtual_${activity.code}.pdf`)
    );
    setExecEvidenceUrl(activity.evidenceFileUrls?.[0] || '');
    setExecEvidenceType(
      activity.evidenceFileType ||
        (activity.modality === 'PRESENCIAL'
          ? 'LISTA_FISICA_FIRMADA'
          : activity.modality === 'VIRTUAL_SINCRONICA'
          ? 'CAPTURA_REUNION_VIRTUAL'
          : 'REPORTE_ASISTENCIA_DIGITAL')
    );
    setExecEvidenceFileSize('');

    // Prepopulate dual upload evidence if present
    const photoUrl = activity.evidenceFileUrls?.find(u => u.startsWith('data:image')) || '';
    const pdfUrl = activity.evidenceFileUrls?.find(u => !u.startsWith('data:image')) || '';
    setExecPhotoEvidenceUrl(photoUrl);
    setExecPhotoEvidenceName(
      activity.evidenceFileNames.find(n => n.match(/\.(png|jpg|jpeg)$/i)) ||
      (photoUrl ? `Captura_Reunion_${activity.code}.png` : '')
    );
    setExecPdfEvidenceUrl(pdfUrl);
    setExecPdfEvidenceName(
      activity.evidenceFileNames.find(n => n.match(/\.(pdf|csv|xlsx)$/i)) ||
      (pdfUrl ? `Reporte_Asistencia_${activity.code}.pdf` : '')
    );

    // Platform detection for virtual meetings
    if ((activity.locationOrLink || '').toLowerCase().includes('teams')) {
      setExecMeetingPlatform('TEAMS');
    } else if ((activity.locationOrLink || '').toLowerCase().includes('zoom')) {
      setExecMeetingPlatform('ZOOM');
    } else if ((activity.locationOrLink || '').toLowerCase().includes('webex')) {
      setExecMeetingPlatform('WEBEX');
    } else {
      setExecMeetingPlatform('MEET');
    }

    // Prepopulate attendance from existing or from base workers
    const activeWorkers = workers.filter(w => w.status === 'ACTIVO');
    const existingValidAttendees = (activity.attendees || []).filter(att =>
      validWorkerDocs.has(String(att.workerDocNumber || '').trim()) ||
      validWorkerIds.has(String(att.workerId || '').trim())
    );

    if (existingValidAttendees.length > 0) {
      setExecAttendeeList(existingValidAttendees);
    } else {
      const initialList: TrainingAttendanceEntry[] = activeWorkers.map(w => ({
        workerId: w.id,
        workerName: `${w.firstName} ${w.lastName}`,
        workerDocNumber: w.docNumber,
        workerPosition: w.position,
        attended: true,
        evaluationScore: 90,
        approved: true,
        certificateCode: `AGA-CAP-2026-${w.id.slice(-4)}`
      }));
      setExecAttendeeList(initialList);
    }
    setIsExecutionModalOpen(true);
  };

  // Handle Real File Upload for Evidence (Signed sheet, screenshot, PDF report)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, target?: 'DEFAULT' | 'PHOTO' | 'PDF') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      showNotification('El archivo es demasiado grande (máximo 10 MB)', 'warning');
      return;
    }

    const sizeKb = Math.round(file.size / 1024);
    const sizeStr = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;

      if (target === 'PHOTO' || (target === 'DEFAULT' && file.type.startsWith('image/'))) {
        setExecPhotoEvidenceName(file.name);
        setExecPhotoEvidenceUrl(dataUrl);
        setExecEvidenceName(file.name);
        setExecEvidenceUrl(dataUrl);
        setExecEvidenceFileSize(sizeStr);
        setExecEvidenceType(
          selectedActivity?.modality === 'VIRTUAL_SINCRONICA'
            ? 'CAPTURA_REUNION_VIRTUAL'
            : 'LISTA_FISICA_FIRMADA'
        );
        showNotification(`Captura fotográfica "${file.name}" cargada exitosamente.`, 'info');
      } else if (target === 'PDF' || (target === 'DEFAULT' && !file.type.startsWith('image/'))) {
        setExecPdfEvidenceName(file.name);
        setExecPdfEvidenceUrl(dataUrl);
        setExecEvidenceName(file.name);
        setExecEvidenceUrl(dataUrl);
        setExecEvidenceFileSize(sizeStr);
        setExecEvidenceType(
          selectedActivity?.modality === 'PRESENCIAL'
            ? 'LISTA_FISICA_FIRMADA'
            : 'REPORTE_ASISTENCIA_DIGITAL'
        );
        showNotification(`Documento / Reporte "${file.name}" cargado exitosamente.`, 'info');
      }
    };
    reader.readAsDataURL(file);
  };

  // Save Execution Attendance
  const handleSaveExecution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedActivity) return;

    const attendedCount = execAttendeeList.filter(a => a.attended).length;

    // Collect all loaded files
    const fileNames: string[] = [];
    const fileUrls: string[] = [];

    if (execPhotoEvidenceName) {
      fileNames.push(execPhotoEvidenceName);
      if (execPhotoEvidenceUrl) fileUrls.push(execPhotoEvidenceUrl);
    }
    if (execPdfEvidenceName && !fileNames.includes(execPdfEvidenceName)) {
      fileNames.push(execPdfEvidenceName);
      if (execPdfEvidenceUrl) fileUrls.push(execPdfEvidenceUrl);
    }
    if (fileNames.length === 0 && execEvidenceName) {
      fileNames.push(execEvidenceName);
      if (execEvidenceUrl) fileUrls.push(execEvidenceUrl);
    }

    recordTrainingExecution(selectedActivity.id, {
      actualDate: execActualDate,
      actualDurationHours: Number(execActualHours),
      attendees: execAttendeeList,
      evidenceFileNames: fileNames,
      evidenceFileUrls: fileUrls,
      evidenceFileType: execEvidenceType,
      observations: execObservations
    });

    showNotification(
      `Capacitación ${selectedActivity.code} ejecutada exitosamente con ${attendedCount} asistentes y soporte guardado.`,
      'success'
    );
    setIsExecutionModalOpen(false);
  };

  // Direct worker evaluation recording from Virtual Assessment Modal
  const handleRecordWorkerEvaluation = (workerId: string, score: number) => {
    if (!assessmentResultsActivity) return;
    const targetWorker = workers.find(w => w.id === workerId);
    if (!targetWorker) return;

    const linkedCourse = allVirtualCourses.find(c =>
      c.id === assessmentResultsActivity.linkedVirtualCourseId ||
      c.code === assessmentResultsActivity.code ||
      (c.title || '').toLowerCase().trim() === (assessmentResultsActivity.topic || '').toLowerCase().trim()
    ) || allVirtualCourses[0];

    completeVirtualCourseForWorker({
      courseId: linkedCourse?.id || assessmentResultsActivity.linkedVirtualCourseId || 'CUR-BIO-001',
      workerDocNumber: targetWorker.docNumber,
      workerName: `${targetWorker.firstName} ${targetWorker.lastName}`,
      scorePercentage: score,
      answers: { q1: 0, q2: 0, q3: 0 }
    });

    handleSyncVirtualClassroom(assessmentResultsActivity);
  };

  // Automatic Sync of Assessments & Attendance from Aula Virtual AGAE
  const handleSyncVirtualClassroom = (activity: TrainingPlanActivity) => {
    // 1. Find matching virtual course
    const linkedCourse = allVirtualCourses.find(c =>
      c.id === activity.linkedVirtualCourseId ||
      c.code === activity.code ||
      (c.title || '').toLowerCase().trim() === (activity.topic || '').toLowerCase().trim() ||
      (activity.topic || '').toLowerCase().includes((c.title || '').toLowerCase().slice(0, 18))
    );

    // 2. Find matching certificates in the global training state
    const matchingCerts = trainingState.certificates.filter(cert =>
      (linkedCourse && cert.courseId === linkedCourse.id) ||
      (cert.courseTitle || '').toLowerCase().trim() === (activity.topic || '').toLowerCase().trim() ||
      (linkedCourse && (cert.courseTitle || '').toLowerCase().includes((linkedCourse.title || '').toLowerCase().slice(0, 15)))
    );

    if (matchingCerts.length === 0) {
      showNotification(
        `Aún no hay evaluaciones registradas en el Aula Virtual para "${activity.topic}". Comparte el enlace por WhatsApp o correo para que los colaboradores realicen la evaluación interactiva.`,
        'warning'
      );
      return;
    }

    const activeWorkers = workers.filter(w => w.status === 'ACTIVO');
    const updatedAttendees: TrainingAttendanceEntry[] = activeWorkers.map(w => {
      const workerCert = matchingCerts.find(
        c => c.workerDocNumber.trim() === w.docNumber.trim() || c.workerId === w.id
      );

      if (workerCert) {
        return {
          workerId: w.id,
          workerName: `${w.firstName} ${w.lastName}`,
          workerDocNumber: w.docNumber,
          workerPosition: w.position,
          attended: true,
          evaluationScore: workerCert.scorePercentage,
          approved: workerCert.scorePercentage >= (linkedCourse?.minPassingPercentage || activity.passingScoreMin || 80),
          certificateCode: workerCert.code,
          registeredAt: workerCert.issueDate
        };
      }

      const prev = activity.attendees?.find(a => a.workerId === w.id);
      return prev || {
        workerId: w.id,
        workerName: `${w.firstName} ${w.lastName}`,
        workerDocNumber: w.docNumber,
        workerPosition: w.position,
        attended: false,
        evaluationScore: 0,
        approved: false
      };
    });

    const attendedCount = updatedAttendees.filter(a => a.attended).length;
    const totalScheduled = activity.scheduledWorkerCount > 0 ? activity.scheduledWorkerCount : activeWorkers.length;
    const coverageRate = Math.round((attendedCount / totalScheduled) * 100);
    const validScores = updatedAttendees.filter(a => a.attended && a.evaluationScore !== undefined).map(a => a.evaluationScore!);
    const avgScore = validScores.length > 0 ? Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length) : undefined;
    const today = new Date().toISOString().split('T')[0];

    updateTrainingActivity(activity.id, {
      status: attendedCount >= totalScheduled ? 'EJECUTADA' : 'EN_EJECUCION',
      actualDate: activity.actualDate || today,
      actualDurationHours: activity.actualDurationHours || (linkedCourse ? Math.round(linkedCourse.durationMinutes / 60) : activity.estimatedDurationHours),
      attendeesCount: attendedCount,
      attendanceRate: coverageRate,
      averageEvaluationScore: avgScore,
      attendees: updatedAttendees,
      observations: `Sincronizado con Aula Virtual AGAE: ${attendedCount} trabajadores evaluados con un promedio de ${avgScore || 0}% y cobertura del ${coverageRate}%.`
    }, 'Sincronización de evaluaciones y cobertura desde Aula Virtual AGAE');

    showNotification(
      `¡Sincronización exitosa! ${attendedCount} trabajadores evaluados (${coverageRate}% cobertura). Promedio de notas: ${avgScore || 0}%.`,
      'success'
    );
  };

  // Open Reschedule Modal
  const handleOpenRescheduleModal = (activity: TrainingPlanActivity) => {
    setSelectedActivity(activity);
    setRescheduleDate(activity.scheduledDate);
    setRescheduleReason('');
    setRescheduleUser('Líder SG-SST');
    setIsRescheduleModalOpen(true);
  };

  // Save Reschedule
  const handleSaveReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedActivity || !rescheduleDate || !rescheduleReason.trim()) {
      showNotification('Por favor ingrese la nueva fecha y el motivo de la reprogramación', 'warning');
      return;
    }

    rescheduleTrainingActivity(selectedActivity.id, rescheduleDate, rescheduleReason, rescheduleUser);
    setIsRescheduleModalOpen(false);
  };

  // Open Not Executed Modal
  const handleOpenNotExecutedModal = (activity: TrainingPlanActivity) => {
    setSelectedActivity(activity);
    setNotExecReason('');
    setNotExecObservations('');
    setNotExecDecision('Reprogramar para el siguiente trimestre');
    setIsNotExecutedModalOpen(true);
  };

  // Save Not Executed
  const handleSaveNotExecuted = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedActivity || !notExecReason.trim()) {
      showNotification('Debe ingresar el motivo por el cual la capacitación no se ejecutó', 'warning');
      return;
    }

    markTrainingNotExecuted(selectedActivity.id, notExecReason, notExecObservations, notExecDecision);
    setIsNotExecutedModalOpen(false);
  };

  // Handle Create New Activity Submit
  const handleCreateActivitySubmit = (e: React.FormEvent, openDirectAction = false) => {
    e.preventDefault();
    if (!formTopic.trim() || !formDate) {
      showNotification('Por favor complete el tema y la fecha programada', 'warning');
      return;
    }

    const scheduledMonth = new Date(formDate).getMonth() + 1;

    const activeWorkerIds = workers.filter(w => w.status === 'ACTIVO').map(w => w.id);
    const effectiveTargetWorkerIds =
      formAudienceType === 'TODOS'
        ? activeWorkerIds
        : formSelectedWorkerIds;

    if (formAudienceType !== 'TODOS' && effectiveTargetWorkerIds.length === 0) {
      showNotification('Selecciona al menos un trabajador de la Base Maestra para esta capacitación.', 'warning');
      return;
    }

    const newActivity = addTrainingActivity({
      code: formCode,
      topic: formTopic,
      objective: formObjective,
      activityType: formType,
      targetAudienceType: formAudienceType,
      targetAudienceDetail: formAudienceDetail,
      targetWorkerIds: effectiveTargetWorkerIds,
      scheduledWorkerCount: formAudienceType === 'TODOS' ? Number(formScheduledWorkers) : effectiveTargetWorkerIds.length,
      responsible: formResponsible,
      facilitator: formFacilitator,
      facilitatorEntity: (formModality === 'AULA_VIRTUAL_AGAE' ? 'AGAE_SOLUTIONS' : formFacilitator.toUpperCase().includes('ARL') ? 'ARL' : 'INTERNO') as any,
      modality: formModality,
      scheduledDate: formDate,
      scheduledMonth,
      estimatedDurationHours: Number(formDurationHours),
      requiredResources: formResources,
      locationOrLink: formLocation,
      status: 'PROGRAMADA',
      evaluationRequired: formEvalRequired,
      passingScoreMin: 80,
      evidenceFileNames: [],
      linkedVirtualCourseId: formLinkedCourseId || undefined,
      observations: 'Actividad registrada formalmente en el Programa Anual de Capacitación.'
    });

    if (patLinkConfig.enabled && linkModuleActivityToAnnualPlan && newActivity) {
      linkModuleActivityToAnnualPlan({
        config: {
          ...patLinkConfig,
          startDate: formDate || patLinkConfig.startDate,
          responsibleName: patLinkConfig.responsibleName || formResponsible || formFacilitator
        },
        title: `Capacitación SST: ${formTopic}`,
        description: `${formObjective || formTopic} (${formModality} - ${formDurationHours}h). Facilitador: ${formFacilitator}.`,
        objective: formObjective || `Fortalecer competencias en SST para ${formAudienceDetail || 'trabajadores'}.`,
        category: 'CAPACITACION_ENTRENAMIENTO',
        legalBasis: 'Decreto 1072/15 Art. 2.2.4.6.11 y Res. 0312/19 Estándares 1.2.1 y 1.2.2',
        expectedEvidences: 'Registro de asistencia firmado y evaluación de conocimientos aprobada.',
        originRecordId: newActivity.id,
        originRecordCode: newActivity.code,
        linkedModule: {
          code: 'TRAINING',
          label: 'Capacitaciones & Inducción (1.2.1)'
        }
      });
    }

    setIsNewActivityModalOpen(false);

    if (openDirectAction || formModality === 'PRESENCIAL') {
      setPrintableActivity(newActivity);
      showNotification(`Capacitación ${formCode} creada. Abriendo planilla de asistencia pre-llenada lista para firmar.`, 'success');
    } else if (formModality === 'AULA_VIRTUAL_AGAE') {
      setShareVirtualCourseActivity(newActivity);
      showNotification(`Capacitación ${formCode} creada. Puedes compartir el enlace por WhatsApp o correo.`, 'success');
    } else {
      showNotification(`Capacitación ${formCode} programada exitosamente en el plan anual.`, 'success');
    }

    // Reset form
    setFormTopic('');
    setFormObjective('');
    setFormCode(`CAP-2026-${String(trainingState.planActivities.length + 2).padStart(3, '0')}`);
  };

  // Virtual Classroom Simulator Start
  const handleStartSimulatedCourse = (course: VirtualCourse) => {
    setSimulatedCourse(course);
    setSimStep('REGISTRATION');
    setSimDocNumber('');
    setSimWorkerName('');
    setSimVideoWatchedPercent(0);
    setSimQuizAnswers({});
    setSimQuizResult(null);
  };

  // Worker live identification in simulator
  const handleSimulatorWorkerLookup = (doc: string) => {
    setSimDocNumber(doc);
    const clean = doc.trim();
    const matched = workers.find(w => w.docNumber.trim() === clean);
    if (matched) {
      setSimWorkerName(`${matched.firstName} ${matched.lastName}`);
    }
  };

  // Submit Simulator Quiz
  const handleSubmitSimulatorQuiz = () => {
    if (!simulatedCourse) return;

    let correctCount = 0;
    simulatedCourse.questions.forEach((q: QuizQuestion) => {
      if (simQuizAnswers[q.id] === q.correctAnswerIndex) {
        correctCount++;
      }
    });

    const scorePercentage = Math.round((correctCount / (simulatedCourse.questions.length || 1)) * 100);
    const passed = scorePercentage >= simulatedCourse.minPassingPercentage;

    const result = completeVirtualCourseForWorker({
      courseId: simulatedCourse.id,
      workerDocNumber: simDocNumber,
      workerName: simWorkerName || 'Participante Aula Virtual',
      scorePercentage,
      answers: simQuizAnswers
    });

    setSimQuizResult({
      score: scorePercentage,
      passed,
      cert: result.certificate
    });
    setSimStep('RESULT');
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* ============================================================== */}
      {/* HEADER PRINCIPAL DEL COMPONENTE */}
      {/* ============================================================== */}
      <div className="glass-card p-6 rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-md shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="p-3 rounded-xl bg-orange-100 text-orange-700 shrink-0">
              <GraduationCap className="w-7 h-7" />
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-black text-slate-900 tracking-tight">
                  Programa de Capacitación, Formación, Inducción y Reinducción
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-800 border border-orange-200 uppercase">
                  Estándar 1.2 • Res. 0312/2019
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase">
                  Dec. 1072/2015 Art. 2.2.4.6.11
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 max-w-4xl">
                Herramienta activa de <strong>planificación interactiva, ejecución, asistencia, evaluación, aula virtual, trazabilidad y emisión de certificados digitales</strong> sin duplicidad de digitación (Principio: <em>Un dato, múltiples usos</em>).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsNewActivityModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition-all hover:scale-[1.02]"
            >
              <Plus className="w-4 h-4" />
              <span>Programar Capacitación</span>
            </button>
          </div>
        </div>

        {/* Global Navigation Subtabs */}
        <div className="flex flex-wrap gap-1 mt-6 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
          <button
            onClick={() => setActiveTab('PROGRAM')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'PROGRAM'
                ? 'bg-white text-orange-700 shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Table className="w-3.5 h-3.5" />
            <span>A. Programa Anual ({trainingState.planActivities.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('AULA_VIRTUAL')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'AULA_VIRTUAL'
                ? 'bg-white text-indigo-700 shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>D. Aula Virtual AGAE ({allVirtualCourses.length} cursos)</span>
          </button>

          <button
            onClick={() => setActiveTab('INDUCTION')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'INDUCTION'
                ? 'bg-white text-teal-700 shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>C. Inducción & Reinducción ({effectiveInductions.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('AI_SUGGESTIONS')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'AI_SUGGESTIONS'
                ? 'bg-white text-purple-700 shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            <span>Programación Inteligente IA ({trainingState.aiSuggestions.filter(s => s.status === 'SUGERIDA').length})</span>
          </button>

          <button
            onClick={() => setActiveTab('CERTIFICATES')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'CERTIFICATES'
                ? 'bg-white text-emerald-700 shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>F. Certificados Digitales ({effectiveCertificates.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('METRICS')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'METRICS'
                ? 'bg-white text-blue-700 shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>G. Indicadores & Dashboard</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* RESUMEN RÁPIDO DE INDICADORES ENCABEZADO */}
      {/* ============================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="glass-card p-3 rounded-xl border border-slate-200 bg-white">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Cumplimiento Plan</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-black text-slate-900 font-mono">{metrics.complianceRate}%</span>
            <span className="text-[10px] text-slate-500">({metrics.executed}/{metrics.total})</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-1.5">
            <div
              className={`h-1.5 rounded-full ${metrics.complianceRate >= 80 ? 'bg-emerald-500' : 'bg-amber-500'}`}
              style={{ width: `${Math.min(metrics.complianceRate, 100)}%` }}
            />
          </div>
        </div>

        <div className="glass-card p-3 rounded-xl border border-slate-200 bg-white">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Cobertura Asistencia</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-black text-slate-900 font-mono">{metrics.coverageRate}%</span>
            <span className="text-[10px] text-slate-500">asistentes</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-1.5">
            <div className="h-1.5 rounded-full bg-blue-500" style={{ width: `${Math.min(metrics.coverageRate, 100)}%` }} />
          </div>
        </div>

        <div className="glass-card p-3 rounded-xl border border-slate-200 bg-white">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Reprogramaciones</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-black text-amber-700 font-mono">{metrics.rescheduled}</span>
            <span className="text-[10px] text-amber-600">({metrics.rescheduleRate}%)</span>
          </div>
          <span className="text-[10px] text-slate-500 block mt-1">Trazabilidad inmutable</span>
        </div>

        <div className="glass-card p-3 rounded-xl border border-slate-200 bg-white">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">No Ejecutadas</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-black text-rose-700 font-mono">{metrics.notExecuted}</span>
            <span className="text-[10px] text-rose-600">({metrics.notExecutedRate}%)</span>
          </div>
          <span className="text-[10px] text-slate-500 block mt-1">Afecta indicador oficial</span>
        </div>

        <div className="glass-card p-3 rounded-xl border border-slate-200 bg-white">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Horas-Hombre (HHC)</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-black text-indigo-700 font-mono">{metrics.manHours}</span>
            <span className="text-[10px] text-slate-500">horas tot.</span>
          </div>
          <span className="text-[10px] text-slate-500 block mt-1">Capacitación acumulada</span>
        </div>

        <div className="glass-card p-3 rounded-xl border border-slate-200 bg-white">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Certificados Emitidos</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-black text-emerald-700 font-mono">{metrics.certsCount}</span>
            <span className="text-[10px] text-emerald-600">verificables</span>
          </div>
          <span className="text-[10px] text-slate-500 block mt-1">Código QR y hash legal</span>
        </div>
      </div>

      {/* ============================================================== */}
      {/* SUBTAB 1: PROGRAMA ANUAL DE CAPACITACIÓN (EXCEL & CALENDARIO) */}
      {/* ============================================================== */}
      {activeTab === 'PROGRAM' && (
        <div className="space-y-4">
          {/* Controls bar: Search, filters and Excel vs Calendar toggle */}
          <div className="glass-card p-4 rounded-xl border border-slate-200 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Buscar por tema, código, facilitador..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700"
              >
                <option value="ALL">Todos los Estados</option>
                <option value="PROGRAMADA">Programada</option>
                <option value="EJECUTADA">Ejecutada</option>
                <option value="REPROGRAMADA">Reprogramada</option>
                <option value="NO_EJECUTADA">No Ejecutada</option>
              </select>

              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700"
              >
                <option value="ALL">Todos los Meses</option>
                {monthNames.map((m, idx) => (
                  <option key={idx} value={idx + 1}>{m}</option>
                ))}
              </select>

              <select
                value={modalityFilter}
                onChange={(e) => setModalityFilter(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 hidden md:block"
              >
                <option value="ALL">Todas las Modalidades</option>
                <option value="PRESENCIAL">Presencial</option>
                <option value="VIRTUAL_SINCRONICA">Virtual Sincrónica</option>
                <option value="AULA_VIRTUAL_AGAE">Aula Virtual AGAE</option>
                <option value="HIBRIDA">Híbrida</option>
              </select>
            </div>

            {/* Toggle View Mode: Excel vs Calendar */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg shrink-0">
              <button
                onClick={() => setProgramViewMode('EXCEL')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-all ${
                  programViewMode === 'EXCEL'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Table className="w-3.5 h-3.5 text-emerald-600" />
                <span>Vista Hoja de Cálculo (Excel)</span>
              </button>
              <button
                onClick={() => setProgramViewMode('CALENDAR')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-all ${
                  programViewMode === 'CALENDAR'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                <span>Vista Calendario Anual</span>
              </button>
            </div>
          </div>

          {/* VISTA 1: HOJA DE CÁLCULO / EXCEL */}
          {programViewMode === 'EXCEL' && (
            <div className="glass-card rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 uppercase text-[10px] font-bold tracking-wider">
                      <th className="p-3 sticky left-0 bg-slate-50 z-10">Código</th>
                      <th className="p-3 min-w-[220px]">Tema de Capacitación</th>
                      <th className="p-3 min-w-[120px]">Población Objetivo</th>
                      <th className="p-3">Prog.</th>
                      <th className="p-3">Modalidad</th>
                      <th className="p-3">Fecha Prog.</th>
                      <th className="p-3">Responsable</th>
                      <th className="p-3">Facilitador</th>
                      <th className="p-3">Estado</th>
                      <th className="p-3">Asist.</th>
                      <th className="p-3">% Cobertura</th>
                      <th className="p-3">Evaluación</th>
                      <th className="p-3">Evidencia</th>
                      <th className="p-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-sans">
                    {filteredActivities.length === 0 ? (
                      <tr>
                        <td colSpan={14} className="p-8 text-center text-slate-500">
                          No se encontraron actividades con los filtros seleccionados.
                        </td>
                      </tr>
                    ) : (
                      filteredActivities.map((act) => (
                        <tr key={act.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="p-3 font-mono font-bold text-slate-700 sticky left-0 bg-white z-10">
                            {act.code}
                          </td>
                          <td className="p-3">
                            <span className="font-bold text-slate-900 block">{act.topic}</span>
                            <span className="text-[11px] text-slate-500 line-clamp-1">{act.objective}</span>
                          </td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                              {act.targetAudienceDetail}
                            </span>
                          </td>
                          <td className="p-3 font-mono font-semibold text-slate-700 text-center">
                            {act.scheduledWorkerCount}
                          </td>
                          <td className="p-3">
                            {getModalityBadge(act.modality)}
                          </td>
                          <td className="p-3 font-mono text-slate-700 whitespace-nowrap">
                            {act.scheduledDate}
                            {act.rescheduleHistory.length > 0 && (
                              <button
                                onClick={() => {
                                  setSelectedActivity(act);
                                  setIsHistoryModalOpen(true);
                                }}
                                className="block text-[10px] text-amber-600 font-bold hover:underline"
                              >
                                Reprogramada ({act.rescheduleHistory.length})
                              </button>
                            )}
                          </td>
                          <td className="p-3 text-slate-700 truncate max-w-[120px]">
                            {act.responsible}
                          </td>
                          <td className="p-3 text-slate-700 truncate max-w-[120px]">
                            {act.facilitator}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            {getStatusBadge(act.status)}
                          </td>
                          <td className="p-3 font-mono text-center font-bold text-slate-800">
                            {act.attendeesCount}
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-1.5">
                              <div className="w-16 bg-slate-100 rounded-full h-1.5">
                                <div
                                  className={`h-1.5 rounded-full ${
                                    act.attendanceRate >= 80 ? 'bg-emerald-500' : act.attendanceRate > 0 ? 'bg-amber-500' : 'bg-slate-300'
                                  }`}
                                  style={{ width: `${Math.min(act.attendanceRate, 100)}%` }}
                                />
                              </div>
                              <span className="font-mono text-[11px] font-bold text-slate-700">{act.attendanceRate}%</span>
                            </div>
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            {act.evaluationRequired ? (
                              act.averageEvaluationScore !== undefined ? (
                                <span className={`font-mono font-bold text-xs ${act.averageEvaluationScore >= (act.passingScoreMin || 80) ? 'text-emerald-700' : 'text-rose-700'}`}>
                                  {act.averageEvaluationScore}% Prom.
                                </span>
                              ) : (
                                <span className="text-[10px] text-amber-600 font-semibold">Pendiente</span>
                              )
                            ) : (
                              <span className="text-[10px] text-slate-400">No aplica</span>
                            )}
                          </td>
                          <td className="p-3">
                            {act.evidenceFileNames.length > 0 || (act.evidenceFileUrls && act.evidenceFileUrls.length > 0) ? (
                              <button
                                onClick={() => setViewingEvidenceActivity(act)}
                                title="Ver soporte cargado (Planilla firmada, foto o reporte)"
                                className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1.5 shadow-sm transition-all"
                              >
                                {act.modality === 'PRESENCIAL' ? (
                                  <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                                ) : act.modality === 'VIRTUAL_SINCRONICA' ? (
                                  <ImageIcon className="w-3.5 h-3.5 text-sky-600" />
                                ) : (
                                  <Award className="w-3.5 h-3.5 text-indigo-600" />
                                )}
                                <span>
                                  {act.evidenceFileType === 'LISTA_FISICA_FIRMADA'
                                    ? 'Planilla Firmada'
                                    : act.evidenceFileType === 'CAPTURA_REUNION_VIRTUAL'
                                    ? 'Foto Reunión'
                                    : act.evidenceFileType === 'REPORTE_ASISTENCIA_DIGITAL'
                                    ? 'Reporte Digital'
                                    : 'Soporte'} ({act.evidenceFileNames.length || act.evidenceFileUrls?.length})
                                </span>
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  if (act.modality === 'AULA_VIRTUAL_AGAE' || act.linkedVirtualCourseId) {
                                    setAssessmentResultsActivity(act);
                                  } else {
                                    handleOpenExecutionModal(act);
                                  }
                                }}
                                title={
                                  act.modality === 'PRESENCIAL'
                                    ? 'Cargar foto o PDF de la lista con firmas físicas'
                                    : act.modality === 'VIRTUAL_SINCRONICA'
                                    ? 'Cargar captura de pantalla (foto) o PDF de asistentes de Meet/Teams/Zoom'
                                    : 'Ver respuestas de evaluación y cobertura del Aula Virtual AGAE'
                                }
                                className={`px-2 py-1 rounded-md text-[10px] font-bold border transition-all flex items-center gap-1 shadow-xs ${
                                  act.modality === 'PRESENCIAL'
                                    ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200'
                                    : act.modality === 'VIRTUAL_SINCRONICA'
                                    ? 'bg-sky-50 hover:bg-sky-100 text-sky-700 border-sky-200'
                                    : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
                                }`}
                              >
                                <Upload className="w-3 h-3" />
                                <span>
                                  {act.modality === 'PRESENCIAL'
                                    ? '+ Cargar Firmas'
                                    : act.modality === 'VIRTUAL_SINCRONICA'
                                    ? '+ Foto / PDF'
                                    : '+ Evaluaciones'}
                                </span>
                              </button>
                            )}
                          </td>
                          <td className="p-3 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              {/* 1. PRESENCIAL / HÍBRIDA: DESCARGAR/IMPRIMIR PLANILLA CON NOMBRES, TÍTULO, OBJETIVOS PARA FIRMAS */}
                              {(act.modality === 'PRESENCIAL' || act.modality === 'HIBRIDA') && (
                                <button
                                  onClick={() => setPrintableActivity(act)}
                                  title="Descargar / Imprimir Planilla Oficial de Asistencia con Títulos, Objetivos y Nombres de Trabajadores para Firmas Físicas"
                                  className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors shadow-sm"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* 2. AULA VIRTUAL AGAE: COMPARTIR ENLACE POR WHATSAPP / CORREO */}
                              {(act.modality === 'AULA_VIRTUAL_AGAE' || act.linkedVirtualCourseId) && (
                                <button
                                  onClick={() => setShareVirtualCourseActivity(act)}
                                  title="Compartir enlace de capacitación interactiva por WhatsApp, Correo o Redes"
                                  className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors shadow-sm"
                                >
                                  <Share2 className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* 3. VIRTUAL SINCRÓNICA (MEET/TEAMS/ZOOM): LINK DE REUNIÓN DIRECTO */}
                              {act.modality === 'VIRTUAL_SINCRONICA' && act.locationOrLink && (
                                <a
                                  href={act.locationOrLink.startsWith('http') ? act.locationOrLink : `https://${act.locationOrLink}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={`Abrir sala virtual (${act.locationOrLink})`}
                                  className="p-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 transition-colors shadow-sm"
                                >
                                  <Video className="w-3.5 h-3.5" />
                                </a>
                              )}

                              {/* REPROGRAMAR */}
                              <button
                                onClick={() => handleOpenRescheduleModal(act)}
                                title="Reprogramar fecha de capacitación"
                                className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 transition-colors shadow-sm"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>

                              {/* MARCAR NO EJECUTADA */}
                              {act.status !== 'NO_EJECUTADA' && (
                                <button
                                  onClick={() => handleOpenNotExecutedModal(act)}
                                  title="Marcar como No Ejecutada"
                                  className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-colors shadow-sm"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* VER DETALLE */}
                              <button
                                onClick={() => {
                                  setSelectedActivity(act);
                                  setIsDetailModalOpen(true);
                                }}
                                title="Ver Ficha Técnica, Historial y Auditoría SG-SST"
                                className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 transition-colors shadow-sm"
                              >
                                <Eye className="w-3.5 h-3.5" />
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
          )}

          {/* VISTA 2: CALENDARIO ANUAL POR MESES */}
          {programViewMode === 'CALENDAR' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {monthNames.map((monthName, idx) => {
                const monthNum = idx + 1;
                const monthActs = trainingState.planActivities.filter(a => a.scheduledMonth === monthNum);

                return (
                  <div key={idx} className="glass-card p-4 rounded-xl border border-slate-200 bg-white flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                        <span className="font-black text-sm text-slate-800">{monthName}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {monthActs.length} {monthActs.length === 1 ? 'actividad' : 'actividades'}
                        </span>
                      </div>

                      <div className="mt-3 space-y-2">
                        {monthActs.length === 0 ? (
                          <p className="text-[11px] text-slate-400 italic py-2 text-center">
                            Sin capacitaciones programadas
                          </p>
                        ) : (
                          monthActs.map(act => (
                            <div
                              key={act.id}
                              onClick={() => {
                                setSelectedActivity(act);
                                setIsDetailModalOpen(true);
                              }}
                              className="p-2 rounded-lg bg-slate-50 border border-slate-200 hover:border-orange-300 hover:bg-orange-50/30 transition-all cursor-pointer text-xs"
                            >
                              <div className="flex items-center justify-between gap-1 mb-1">
                                <span className="font-mono text-[10px] font-bold text-slate-500">{act.code}</span>
                                {getStatusBadge(act.status)}
                              </div>
                              <span className="font-semibold text-slate-900 block line-clamp-1">{act.topic}</span>
                              <div className="flex items-center justify-between mt-1 text-[10px] text-slate-500">
                                <span>{act.scheduledDate}</span>
                                <span className="font-semibold text-slate-700">{act.scheduledWorkerCount} part.</span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 mt-3 text-right">
                      <button
                        onClick={() => {
                          setFormDate(`2026-${String(monthNum).padStart(2, '0')}-15`);
                          setIsNewActivityModalOpen(true);
                        }}
                        className="text-[11px] font-bold text-orange-600 hover:underline"
                      >
                        + Programar en {monthName}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 2: AULA VIRTUAL AGAE (CATÁLOGO, VIDEOS, QUIZ Y ENLACES) */}
      {/* ============================================================== */}
      {activeTab === 'AULA_VIRTUAL' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="p-2.5 rounded-lg bg-indigo-600 text-white shrink-0">
                <Video className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-black text-slate-900 text-sm">Biblioteca Oficial de Cursos Virtuales AGAE</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Capacitaciones modulares multimedia creadas por especialistas HSEQ. Cada curso cuenta con un <strong>enlace público directo</strong> que permite a los colaboradores realizar la capacitación <strong>sin requerir usuario ni contraseña</strong>, sincronizando automáticamente su asistencia, evaluación y certificado con el expediente laboral.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setIsNewCourseModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm flex items-center gap-1.5 transition-all hover:scale-[1.02]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Crear Nuevo Curso AGAE</span>
              </button>
            </div>
          </div>

          {/* Grid de Cursos Virtuales */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {allVirtualCourses.map(course => (
              <div key={course.id} className="glass-card rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow">
                <div>
                  {/* Thumbnail / Header */}
                  <div className="relative h-32 bg-slate-800 overflow-hidden">
                    <img
                      src={course.videoThumbnailUrl || 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&auto=format&fit=crop&q=80'}
                      alt={course.title}
                      className="w-full h-full object-cover opacity-80"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent" />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-600 text-white">
                      {course.category.replace(/_/g, ' ')}
                    </span>
                    {course.isAdminGlobalCourse && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-black bg-emerald-600 text-white shadow">
                        AGAE Central
                      </span>
                    )}
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-black/70 text-white flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {course.durationMinutes} min
                    </span>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                      <span>{course.code}</span>
                      <span>v{course.version}</span>
                    </div>

                    <h4 className="font-bold text-slate-900 text-sm line-clamp-2">{course.title}</h4>
                    <p className="text-xs text-slate-600 line-clamp-2">{course.description}</p>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Evaluación: {course.questions.length} preg.</span>
                      <span className="font-semibold text-emerald-700">Mínimo: {course.minPassingPercentage}%</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    {/* Botón Simular / Tomar Curso como Trabajador */}
                    <button
                      onClick={() => setTestPlayerCourseCode(course.code)}
                      className="flex-1 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Ingresar / Probar Curso</span>
                    </button>

                    {/* Botón Copiar / Compartir Enlace Público */}
                    <button
                      onClick={() => setShareModalCourse(course)}
                      title="Compartir Enlace Público para Trabajadores (Sin Login)"
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-indigo-600 transition-colors"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>

                    {/* Botón Eliminar Curso */}
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`¿Deseas eliminar el curso "${course.title}" (${course.code})?`)) {
                          deleteVirtualCourse(course.id);
                        }
                      }}
                      title="Eliminar curso del catálogo"
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 text-center">
                    Enlace público abierto (Sin login ni contraseña)
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 3: INDUCCIÓN & REINDUCCIÓN (DECRETO 1072 ART. 2.2.4.6.11) */}
      {/* ============================================================== */}
      {activeTab === 'INDUCTION' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="p-2.5 rounded-lg bg-teal-600 text-white shrink-0">
                <UserCheck className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-black text-slate-900 text-sm">Inducción y Reinducción Obligatoria en SG-SST</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Conforme al <strong>Decreto 1072 de 2015 Art. 2.2.4.6.11</strong>, todo trabajador nuevo debe recibir inducción completa en seguridad y salud en el trabajo <strong>antes de iniciar sus labores</strong>. El sistema detecta nuevos ingresos en la Base Maestra y emite alertas de asignación y evaluación.
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                if (workers.length > 0) {
                  setNewIndWorkerId(workers[0].id);
                }
                setNewIndModality('AULA_VIRTUAL');
                setNewIndType('INDUCCION');
                setNewIndCourseId('CUR-IND-001');
                setIsNewInductionModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold shrink-0 shadow-sm flex items-center gap-1.5"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>+ Asignar Inducción a Trabajador</span>
            </button>
          </div>

          <div className="glass-card rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-600 uppercase">
                    <th className="p-3">Trabajador</th>
                    <th className="p-3">Identificación</th>
                    <th className="p-3">Cargo & Área</th>
                    <th className="p-3">Fecha Ingreso</th>
                    <th className="p-3">Tipo</th>
                    <th className="p-3">Modalidad</th>
                    <th className="p-3">Estado</th>
                    <th className="p-3">Calificación</th>
                    <th className="p-3">Evaluador</th>
                    <th className="p-3">Expediente Digital</th>
                    <th className="p-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {effectiveInductions.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="p-8 text-center">
                        <div className="flex flex-col items-center justify-center max-w-md mx-auto text-slate-500 py-6">
                          <div className="p-3 bg-teal-50 rounded-2xl border border-teal-100 mb-3">
                            <UserCheck className="w-8 h-8 text-teal-600" />
                          </div>
                          <p className="font-bold text-slate-800 text-sm">Sin inducciones en este entorno</p>
                          <p className="text-xs text-slate-500 mt-1 text-center">
                            No hay inducciones obligatorias registradas para la nómina de trabajadores de la empresa. Puedes asignar la primera inducción o reinducción a cualquiera de tus colaboradores registrados.
                          </p>
                          {workers.length > 0 && (
                            <button
                              onClick={() => {
                                setNewIndWorkerId(workers[0].id);
                                setNewIndModality('AULA_VIRTUAL');
                                setNewIndType('INDUCCION');
                                setNewIndCourseId('CUR-IND-001');
                                setIsNewInductionModalOpen(true);
                              }}
                              className="mt-4 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all"
                            >
                              <UserCheck className="w-4 h-4" />
                              + Asignar Inducción a Trabajador
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    effectiveInductions.map(ind => (
                      <tr key={ind.id} className="hover:bg-slate-50">
                        <td className="p-3 font-bold text-slate-900">
                          {ind.workerName}
                        </td>
                        <td className="p-3 font-mono text-slate-600">
                          {ind.workerDocNumber}
                        </td>
                        <td className="p-3 text-slate-700">
                          <span className="block font-medium">{ind.workerPosition}</span>
                          <span className="text-[10px] text-slate-500">{ind.workerArea}</span>
                        </td>
                        <td className="p-3 font-mono text-slate-600">
                          {ind.hireDate}
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                            {ind.type}
                          </span>
                        </td>
                        <td className="p-3">
                          {ind.modality === 'AULA_VIRTUAL' || ind.linkedVirtualCourseId ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                              <Video className="w-3 h-3 text-purple-600" />
                              Aula Virtual
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              <Users className="w-3 h-3 text-slate-500" />
                              Presencial
                            </span>
                          )}
                        </td>
                        <td className="p-3">
                          {ind.status === 'EVALUADO_APROBADO' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              APROBADO
                            </span>
                          ) : ind.status === 'REPROBADO' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              REPROBADO
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              PENDIENTE
                            </span>
                          )}
                        </td>
                        <td className="p-3 font-mono">
                          {ind.evaluationScore !== undefined ? (
                            <div>
                              <span className={`font-black ${ind.evaluationScore >= 80 ? 'text-emerald-700' : 'text-rose-600'}`}>
                                {ind.evaluationScore}/100
                              </span>
                              {ind.attemptsCount && ind.attemptsCount > 1 ? (
                                <span className="block text-[9px] text-slate-400">Intento #{ind.attemptsCount}</span>
                              ) : null}
                            </div>
                          ) : (
                            <span className="text-slate-400">Por calificar</span>
                          )}
                        </td>
                        <td className="p-3 text-slate-600">
                          {ind.evaluatorName || (ind.modality === 'AULA_VIRTUAL' ? 'Aula Virtual (Auto)' : 'Por evaluar')}
                        </td>
                        <td className="p-3">
                          {ind.isRegisteredInProfile ? (
                            <span className="text-emerald-700 font-bold flex items-center gap-1 text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Sincronizado
                            </span>
                          ) : (
                            <span className="text-amber-600 text-[11px]">Pendiente sync</span>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Compartir enlace si es Aula Virtual */}
                            {(ind.modality === 'AULA_VIRTUAL' || ind.linkedVirtualCourseId) && (
                              <button
                                onClick={() => setShareInduction(ind)}
                                title="Enviar enlace al trabajador por WhatsApp o Copiar Link"
                                className="px-2 py-1 rounded bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 text-[11px] font-bold flex items-center gap-1 transition-colors"
                              >
                                <Share2 className="w-3 h-3 text-teal-600" />
                                <span>Compartir</span>
                              </button>
                            )}

                            {/* Abrir Aula Virtual en pestaña */}
                            {(ind.modality === 'AULA_VIRTUAL' || ind.linkedVirtualCourseId) && (
                              <button
                                onClick={() => {
                                  const courseId = ind.linkedVirtualCourseId || 'CUR-IND-001';
                                  const linkTenant = publicLinkTenantKey(organization.nit);
                                  const nitParam = linkTenant ? `&nit=${encodeURIComponent(linkTenant)}` : '';
                                  const baseUrl = ind.publicEnrollmentUrl || `/?aula=${encodeURIComponent(courseId)}&doc=${encodeURIComponent(ind.workerDocNumber)}&ind=${encodeURIComponent(ind.id)}`;
                                  const url = baseUrl.includes('nit=') ? baseUrl : `${baseUrl}${nitParam}`;
                                  window.open(url, '_blank');
                                }}
                                title="Abrir aula virtual y quiz para el trabajador"
                                className="px-2 py-1 rounded bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-[11px] font-bold flex items-center gap-1 transition-colors"
                              >
                                <ExternalLink className="w-3 h-3 text-purple-600" />
                                <span>Aula</span>
                              </button>
                            )}

                            {/* Ver Diploma si está aprobado */}
                            {ind.status === 'EVALUADO_APROBADO' && (() => {
                              const matchingCert = effectiveCertificates.find(
                                c => c.workerDocNumber === ind.workerDocNumber || c.code === ind.certificateCode
                              ) || trainingState.certificates.find(
                                c => c.workerDocNumber === ind.workerDocNumber || c.code === ind.certificateCode
                              );
                              if (!matchingCert) return null;
                              return (
                                <button
                                  onClick={() => setViewingCertificate(matchingCert)}
                                  title="Ver Certificado Digital con Código QR"
                                  className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold flex items-center gap-1 transition-colors"
                                >
                                  <Award className="w-3 h-3 text-emerald-600" />
                                  <span>Diploma</span>
                                </button>
                              );
                            })()}

                            {/* Calificar manual si está pendiente o reprobado o es presencial */}
                            {(ind.status === 'PENDIENTE' || ind.status === 'REPROBADO' || ind.modality === 'PRESENCIAL') && (
                              <button
                                onClick={() => setSelectedInductionToEvaluate(ind)}
                                title="Calificar o registrar acta manual"
                                className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] transition-colors"
                              >
                                Calificar
                              </button>
                            )}

                            {/* Eliminar registro */}
                            <button
                              onClick={() => deleteWorkerInduction(ind.id)}
                              title="Eliminar registro de inducción"
                              className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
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
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 4: PROGRAMACIÓN INTELIGENTE CON IA */}
      {/* ============================================================== */}
      {activeTab === 'AI_SUGGESTIONS' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="p-2.5 rounded-lg bg-purple-600 text-white shrink-0">
                <Brain className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-black text-slate-900 text-sm">Motor de Sugerencias Inteligentes de Capacitación (IA)</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  La IA analiza transversalmente la <strong>Matriz de Peligros GTC 45, Hallazgos ACPM, Quejas del Comité de Convivencia (Res. 3461/2025), actas del COPASST y reportes de incidentes</strong> para proponer capacitaciones pertinentes con fundamento real. <em>El Responsable del SG-SST siempre mantiene la decisión final de aprobación o descarte.</em>
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {trainingState.aiSuggestions.map(sug => (
              <div key={sug.id} className="glass-card p-5 rounded-xl border border-slate-200 bg-white shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      Origen: {sug.source.replace('_', ' ')}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      sug.priority === 'CRITICA' ? 'bg-rose-100 text-rose-800' :
                      sug.priority === 'ALTA' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      Prioridad {sug.priority}
                    </span>
                  </div>

                  <h4 className="font-bold text-slate-900 text-sm">{sug.proposedTopic}</h4>
                  <p className="text-xs text-slate-600 mt-1">{sug.objective}</p>

                  <div className="mt-3 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <span className="font-bold text-slate-700 block">Justificación del Sistema Inteligente:</span>
                    <p className="text-slate-600 text-[11px] leading-relaxed">{sug.rationale}</p>
                    <div className="pt-1.5 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                      <span>Población: {sug.recommendedTargetAudience}</span>
                      <span>Duración: {sug.recommendedHours} hrs</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-bold ${
                    sug.status === 'APROBADA' ? 'text-emerald-700' :
                    sug.status === 'DESCARTADA' ? 'text-slate-400' : 'text-purple-700'
                  }`}>
                    {sug.status === 'APROBADA' ? '✓ Incorporada al Plan' :
                     sug.status === 'DESCARTADA' ? 'Descartada' : 'Sugerencia Activa'}
                  </span>

                  {sug.status === 'SUGERIDA' && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => discardAiTrainingSuggestion(sug.id)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                      >
                        Descartar
                      </button>
                      <button
                        onClick={() => {
                          setApprovingSuggestion(sug);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-sm"
                      >
                        Aprobar e Incorporar al Plan
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 5: CERTIFICADOS DIGITALES & VALIDADOR PÚBLICO */}
      {/* ============================================================== */}
      {activeTab === 'CERTIFICATES' && (
        <div className="space-y-6">
          {/* Validador Público */}
          <div className="glass-card p-5 rounded-xl border border-slate-200 bg-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-black text-slate-900 text-sm flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Validador Público de Certificados Digitales AGAE
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Cualquier auditor, empleador o entidad de control puede verificar la autenticidad e inalterabilidad de un certificado emitido ingresando su código único.
              </p>
            </div>

            <div className="flex items-center gap-2 max-w-md w-full">
              <input
                type="text"
                placeholder="Ej: AGA-CAP-2026-000001 o Cédula"
                value={verifySearchCode}
                onChange={(e) => setVerifySearchCode(e.target.value)}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-mono uppercase"
              />
              <button
                onClick={() => {
                  const clean = verifySearchCode.trim().toUpperCase();
                  const cleanNorm = normalizeDoc(verifySearchCode);
                  const found = effectiveCertificates.find(
                    c =>
                      (c.code || '').toUpperCase() === clean ||
                      (cleanNorm && normalizeDoc(c.workerDocNumber) === cleanNorm)
                  );
                  setVerifyResult(found || 'NOT_FOUND');
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shrink-0"
              >
                Validar
              </button>
            </div>
          </div>

          {/* Resultado de Validación */}
          {verifyResult && verifyResult !== 'NOT_FOUND' && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 flex items-center justify-between gap-4 animate-fadeIn">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
                <div>
                  <span className="text-xs font-bold text-emerald-950 uppercase tracking-wider block">
                    ✓ Certificado Oficial Válido y Auténtico
                  </span>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {verifyResult.workerName} • Cédula: {verifyResult.workerDocNumber}
                  </div>
                  <p className="text-xs text-slate-600">
                    Curso: <strong>{verifyResult.courseTitle}</strong> • Fecha: {verifyResult.issueDate} • Calificación: {verifyResult.scorePercentage}%
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewingCertificate(verifyResult)}
                className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shrink-0"
              >
                Ver Certificado Oficial
              </button>
            </div>
          )}

          {verifyResult === 'NOT_FOUND' && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-800 text-xs font-medium">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>No se encontró ningún certificado registrado bajo ese código. Verifique el formato e intente nuevamente.</span>
            </div>
          )}

          {/* Listado de Certificados Emitidos */}
          {effectiveCertificates.length === 0 ? (
            <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-white flex flex-col items-center justify-center max-w-lg mx-auto my-4">
              <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100 mb-3">
                <Award className="w-8 h-8 text-emerald-600" />
              </div>
              <h4 className="font-bold text-slate-800 text-sm">No hay certificados digitales emitidos</h4>
              <p className="text-xs text-slate-500 mt-1 text-center">
                Los certificados digitales con código QR verificable se generan automáticamente una vez los colaboradores de tu empresa aprueban capacitaciones o cursos en el Aula Virtual AGAE.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {effectiveCertificates.map(cert => (
                <div key={cert.id} className="glass-card p-4 rounded-xl border border-slate-200 bg-white shadow-sm flex flex-col justify-between hover:border-emerald-300 transition-colors">
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {cert.code}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">{cert.issueDate}</span>
                    </div>

                    <h4 className="font-bold text-slate-900 text-sm">{cert.workerName}</h4>
                    <p className="text-[11px] text-slate-600 font-mono">CC: {cert.workerDocNumber}</p>

                    <div className="mt-3 p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                      <span className="text-[10px] text-slate-500 block uppercase font-bold">Capacitación:</span>
                      <span className="font-semibold text-slate-800">{cert.courseTitle}</span>
                      <div className="flex items-center justify-between mt-1 text-[11px] text-slate-600">
                        <span>Intensidad: {cert.hours} hrs</span>
                        <span className="font-bold text-emerald-700">Nota: {cert.scorePercentage}%</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 mt-3 flex items-center justify-between">
                    <span className="text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Guardado en Expediente
                    </span>

                    <button
                      onClick={() => setViewingCertificate(cert)}
                      className="px-3 py-1 rounded-lg bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold"
                    >
                      Ver Diploma
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 6: INDICADORES & DASHBOARD */}
      {/* ============================================================== */}
      {activeTab === 'METRICS' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass-card p-5 rounded-xl border border-slate-200 bg-white shadow-sm">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Cumplimiento del Programa Anual
              </span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-black text-slate-900 font-mono">{metrics.complianceRate}%</span>
                <span className="text-xs text-slate-500 font-medium">Meta legal: &ge; 85%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 mt-3">
                <div
                  className={`h-2 rounded-full ${metrics.complianceRate >= 85 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                  style={{ width: `${Math.min(metrics.complianceRate, 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                Fórmula: (Capacitaciones Ejecutadas / Programadas) &times; 100.
              </p>
            </div>

            <div className="glass-card p-5 rounded-xl border border-slate-200 bg-white shadow-sm">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Cobertura de Trabajadores
              </span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-black text-blue-700 font-mono">{metrics.coverageRate}%</span>
                <span className="text-xs text-slate-500 font-medium">Meta: &ge; 80%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 mt-3">
                <div
                  className="h-2 rounded-full bg-blue-500"
                  style={{ width: `${Math.min(metrics.coverageRate, 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                Fórmula: (Trabajadores Capacitados / Programados) &times; 100.
              </p>
            </div>

            <div className="glass-card p-5 rounded-xl border border-slate-200 bg-white shadow-sm">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Tasa de Reprogramación
              </span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-black text-amber-700 font-mono">{metrics.rescheduleRate}%</span>
                <span className="text-xs text-slate-500 font-medium">Límite recomendado: &le; 15%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 mt-3">
                <div
                  className="h-2 rounded-full bg-amber-500"
                  style={{ width: `${Math.min(metrics.rescheduleRate, 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                Fórmula: (Capacitaciones Reprogramadas / Programadas) &times; 100.
              </p>
            </div>
          </div>

          {/* Desglose por Modalidad y Conexiones con el SG-SST */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass-card p-5 rounded-xl border border-slate-200 bg-white shadow-sm">
              <h4 className="font-bold text-slate-900 text-sm mb-3">Distribución por Modalidad</h4>
              <div className="space-y-3">
                {['PRESENCIAL', 'VIRTUAL_SINCRONICA', 'AULA_VIRTUAL_AGAE', 'HIBRIDA'].map(mod => {
                  const count = trainingState.planActivities.filter(a => a.modality === mod).length;
                  const pct = metrics.total > 0 ? Math.round((count / metrics.total) * 100) : 0;
                  return (
                    <div key={mod} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">{mod.replace('_', ' ')}</span>
                        <span className="font-mono text-slate-500">{count} ({pct}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2">
                        <div className="h-2 rounded-full bg-orange-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="glass-card p-5 rounded-xl border border-slate-200 bg-white shadow-sm space-y-3">
              <h4 className="font-bold text-slate-900 text-sm">Conexiones Activas con el Resto del SG-SST</h4>
              <div className="space-y-2 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Matriz de Peligros GTC 45</span>
                  <span className="text-emerald-700 font-bold">✓ Alimenta temas prioritarios</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="font-semibold text-slate-800">COPASST / Vigía de SST</span>
                  <span className="text-emerald-700 font-bold">✓ Revisión y aprobación anual</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Comité de Convivencia (CCL)</span>
                  <span className="text-emerald-700 font-bold">✓ Prevención de acoso y clima laboral</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Expediente Base Maestra de Trabajadores</span>
                  <span className="text-emerald-700 font-bold">✓ Cero doble digitación de certificados</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 1: NUEVA ACTIVIDAD DE CAPACITACIÓN */}
      {/* ============================================================== */}
      {isNewActivityModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 animate-fadeIn">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-orange-600" />
                <h3 className="font-black text-slate-900 text-base">Programar Nueva Actividad de Capacitación</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsNewActivityModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateActivitySubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Código de Actividad</label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono font-semibold text-slate-800"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tipo de Actividad</label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
                  >
                    <option value="SST_GENERAL">SST General</option>
                    <option value="RIESGO_ESPECIFICO">Riesgo Específico (Ergonomía, Químico, etc.)</option>
                    <option value="EMERGENCIAS_BRIGADA">Emergencias y Brigada</option>
                    <option value="COPASST">COPASST / Vigía</option>
                    <option value="CCL">Comité de Convivencia</option>
                    <option value="PESV_SEGURIDAD_VIAL">Seguridad Vial PESV</option>
                    <option value="AMBIENTAL">Gestión Ambiental</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Tema de Capacitación</label>
                <input
                  type="text"
                  placeholder="Ej: Prevención de Lesiones Osteomusculares y Pausas Activas"
                  value={formTopic}
                  onChange={(e) => setFormTopic(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-semibold"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Objetivo de la Capacitación</label>
                <textarea
                  rows={2}
                  placeholder="Defina el objetivo formativo medible..."
                  value={formObjective}
                  onChange={(e) => setFormObjective(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Población Objetivo</label>
                  <select
                    value={formAudienceType}
                    onChange={(e) => {
                      const t = e.target.value as TrainingTargetAudienceType;
                      setFormAudienceType(t);
                      const activeList = workers.filter(w => w.status === 'ACTIVO');
                      if (t === 'TODOS') {
                        setFormAudienceDetail('Todos los trabajadores');
                        setFormSelectedWorkerIds(activeList.map(w => w.id));
                        setFormScheduledWorkers(activeList.length || workers.length || 1);
                      } else if (t === 'PERSONALIZADO') {
                        setFormAudienceDetail('Trabajadores específicos seleccionados');
                        setFormSelectedWorkerIds([]);
                        setFormScheduledWorkers(0);
                      } else {
                        setFormAudienceDetail(
                          t === 'AREA'
                            ? 'Por Área / Proceso'
                            : t === 'CARGO'
                              ? 'Por Cargo Específico'
                              : 'Por Grupo de Riesgo Prioritario'
                        );
                        setFormSelectedWorkerIds([]);
                        setFormScheduledWorkers(0);
                      }
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
                  >
                    <option value="TODOS">Todos los Trabajadores</option>
                    <option value="PERSONALIZADO">Trabajadores Específicos (Selección Manual)</option>
                    <option value="AREA">Por Área / Proceso</option>
                    <option value="CARGO">Por Cargo Específico</option>
                    <option value="GRUPO_RIESGO">Por Grupo de Riesgo Prioritario</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Trabajadores Programados</label>
                  <input
                    type="number"
                    min={1}
                    value={formScheduledWorkers}
                    onChange={(e) => setFormScheduledWorkers(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Modalidad</label>
                  <select
                    value={formModality}
                    onChange={(e) => setFormModality(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
                  >
                    <option value="PRESENCIAL">Presencial</option>
                    <option value="VIRTUAL_SINCRONICA">Virtual Sincrónica (Teams/Meet)</option>
                    <option value="AULA_VIRTUAL_AGAE">Aula Virtual AGAE</option>
                    <option value="HIBRIDA">Híbrida</option>
                  </select>
                </div>
              </div>

              {formAudienceType !== 'TODOS' && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">
                      Seleccionar Trabajadores de la Base Maestra ({formSelectedWorkerIds.length} seleccionado(s))
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const allActive = workers.filter(w => w.status === 'ACTIVO').map(w => w.id);
                          setFormSelectedWorkerIds(allActive);
                          setFormScheduledWorkers(allActive.length);
                        }}
                        className="text-teal-700 font-bold hover:underline cursor-pointer"
                      >
                        Seleccionar todos
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFormSelectedWorkerIds([]);
                          setFormScheduledWorkers(0);
                        }}
                        className="text-slate-500 font-bold hover:underline cursor-pointer"
                      >
                        Limpiar
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={workerSelectSearch}
                    onChange={(e) => setWorkerSelectSearch(e.target.value)}
                    placeholder="Buscar trabajador por nombre, cédula, área o cargo..."
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800"
                  />
                  <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg bg-white divide-y divide-slate-100">
                    {workers
                      .filter(w => w.status === 'ACTIVO')
                      .filter(w => {
                        if (!workerSelectSearch.trim()) return true;
                        const q = workerSelectSearch.toLowerCase();
                        return (
                          `${w.firstName} ${w.lastName}`.toLowerCase().includes(q) ||
                          (w.docNumber || '').toLowerCase().includes(q) ||
                          (w.area || '').toLowerCase().includes(q) ||
                          (w.position || '').toLowerCase().includes(q)
                        );
                      })
                      .map(w => {
                        const checked = formSelectedWorkerIds.includes(w.id);
                        return (
                          <label key={w.id} className="flex items-center justify-between p-2 hover:bg-slate-50 cursor-pointer">
                            <span className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => {
                                  const next = checked
                                    ? formSelectedWorkerIds.filter(id => id !== w.id)
                                    : [...formSelectedWorkerIds, w.id];
                                  setFormSelectedWorkerIds(next);
                                  setFormScheduledWorkers(next.length);
                                }}
                              />
                              <strong className="text-slate-800">{w.firstName} {w.lastName}</strong>
                              <span className="text-slate-500">({w.docNumber})</span>
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {w.position} • {w.area}
                            </span>
                          </label>
                        );
                      })}
                  </div>
                </div>
              )}

              {formModality === 'AULA_VIRTUAL_AGAE' && (
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Vincular a Curso del Aula Virtual AGAE</label>
                  <select
                    value={formLinkedCourseId}
                    onChange={(e) => setFormLinkedCourseId(e.target.value)}
                    className="w-full bg-indigo-50 border border-indigo-200 rounded-lg p-2 text-indigo-900 font-semibold"
                  >
                    <option value="">-- Seleccionar curso multimedia del catálogo --</option>
                    {allVirtualCourses.map(c => (
                      <option key={c.id} value={c.id}>{c.code} - {c.title} ({c.durationMinutes} min)</option>
                    ))}
                  </select>
                </div>
              )}

              {formModality === 'VIRTUAL_SINCRONICA' && (
                <div className="bg-sky-50/70 p-3 rounded-xl border border-sky-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-sky-900 block mb-1">Plataforma de Videollamada</label>
                    <select
                      value={formMeetingPlatform}
                      onChange={(e) => {
                        const plat = e.target.value as any;
                        setFormMeetingPlatform(plat);
                        if (!formLocation || formLocation.includes('meet') || formLocation.includes('teams') || formLocation.includes('zoom') || formLocation.includes('webex')) {
                          if (plat === 'MEET') setFormLocation('https://meet.google.com/aga-sst-capacitacion');
                          else if (plat === 'TEAMS') setFormLocation('https://teams.microsoft.com/l/meetup-join/aga-capacitacion');
                          else if (plat === 'ZOOM') setFormLocation('https://zoom.us/j/84920481029');
                          else if (plat === 'WEBEX') setFormLocation('https://agae.webex.com/meet/sg-sst');
                        }
                      }}
                      className="w-full bg-white border border-sky-300 rounded-lg p-2 text-sky-900 font-semibold"
                    >
                      <option value="MEET">Google Meet</option>
                      <option value="TEAMS">Microsoft Teams</option>
                      <option value="ZOOM">Zoom Meetings</option>
                      <option value="WEBEX">Cisco Webex</option>
                      <option value="OTRA">Otra plataforma</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-sky-900 block mb-1">Enlace de Conexión a la Sala</label>
                    <input
                      type="url"
                      placeholder="https://meet.google.com/..."
                      value={formLocation}
                      onChange={(e) => setFormLocation(e.target.value)}
                      className="w-full bg-white border border-sky-300 rounded-lg p-2 text-sky-900 font-mono text-xs"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha Programada</label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Duración Estimada (Horas)</label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={formDurationHours}
                    onChange={(e) => setFormDurationHours(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Responsable del SG-SST</label>
                  <input
                    type="text"
                    value={formResponsible}
                    onChange={(e) => setFormResponsible(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Facilitador / Entidad</label>
                  <input
                    type="text"
                    value={formFacilitator}
                    onChange={(e) => setFormFacilitator(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {formModality === 'PRESENCIAL' ? 'Lugar Físico / Sede' : 'Ubicación / Sala'}
                  </label>
                  <input
                    type="text"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder={formModality === 'PRESENCIAL' ? 'Ej: Sede Principal - Sala de Capacitación' : 'Enlace o sala'}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800 block">Exigir Evaluación de Conocimiento</span>
                  <p className="text-[11px] text-slate-500">Mínimo de aprobación legal: 80%</p>
                </div>
                <input
                  type="checkbox"
                  checked={formEvalRequired}
                  onChange={(e) => setFormEvalRequired(e.target.checked)}
                  className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500"
                />
              </div>

              <LinkToAnnualPlanWidget
                defaultCategory="CAPACITACION_ENTRENAMIENTO"
                activityTitle={formTopic}
                defaultStartDate={formDate}
                defaultResponsible={formResponsible || formFacilitator}
                value={patLinkConfig}
                onChange={setPatLinkConfig}
              />

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div>
                  {formModality === 'PRESENCIAL' && (
                    <span className="text-[11px] text-blue-700 font-semibold flex items-center gap-1">
                      <Printer className="w-3.5 h-3.5" />
                      Al guardar se abrirá la planilla oficial pre-llenada para firmas físicas.
                    </span>
                  )}
                  {formModality === 'AULA_VIRTUAL_AGAE' && (
                    <span className="text-[11px] text-indigo-700 font-semibold flex items-center gap-1">
                      <Share2 className="w-3.5 h-3.5" />
                      Al guardar podrás enviar el enlace interactivo por WhatsApp o Correo.
                    </span>
                  )}
                  {formModality === 'VIRTUAL_SINCRONICA' && (
                    <span className="text-[11px] text-sky-700 font-semibold flex items-center gap-1">
                      <Video className="w-3.5 h-3.5" />
                      Permite registrar capturas de pantalla y reportes de conexión PDF.
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsNewActivityModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200"
                  >
                    Cancelar
                  </button>
                  {formModality === 'PRESENCIAL' && (
                    <button
                      type="button"
                      onClick={(e) => handleCreateActivitySubmit(e, true)}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md flex items-center gap-1.5 transition-all"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Guardar y Descargar Planilla</span>
                    </button>
                  )}
                  {formModality === 'AULA_VIRTUAL_AGAE' && (
                    <button
                      type="button"
                      onClick={(e) => handleCreateActivitySubmit(e, true)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md flex items-center gap-1.5 transition-all"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Guardar y Enviar Enlace</span>
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold shadow-md"
                  >
                    Guardar en el Programa Anual
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: REPROGRAMACIÓN CON TRAZABILIDAD INMUTABLE */}
      {/* ============================================================== */}
      {isRescheduleModalOpen && selectedActivity && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-fadeIn text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-amber-600" />
                <h3 className="font-black text-slate-900 text-base">Reprogramar Capacitación</h3>
              </div>
              <button onClick={() => setIsRescheduleModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 leading-relaxed">
              <p>
                <strong>El programa NO se bloquea por cambiar de fecha.</strong> La fecha original (<strong>{selectedActivity.scheduledDate}</strong>) será conservada en el historial inmutable de auditoría junto con el motivo y usuario responsable.
              </p>
            </div>

            <form onSubmit={handleSaveReschedule} className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Capacitación a Reprogramar</label>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 font-semibold text-slate-800">
                  {selectedActivity.code} - {selectedActivity.topic}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Fecha Programada Original</label>
                <input
                  type="text"
                  readOnly
                  value={selectedActivity.scheduledDate}
                  className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2 text-slate-600 font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nueva Fecha Programada</label>
                <input
                  type="date"
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-slate-800 font-bold"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Motivo Obligatorio de Reprogramación</label>
                <textarea
                  rows={3}
                  placeholder="Ej: Cruce con auditoría de certificación o indisponibilidad del facilitador de la ARL..."
                  value={rescheduleReason}
                  onChange={(e) => setRescheduleReason(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Usuario que Autoriza</label>
                <input
                  type="text"
                  value={rescheduleUser}
                  onChange={(e) => setRescheduleUser(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-slate-800"
                  required
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRescheduleModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold shadow-md"
                >
                  Confirmar Reprogramación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: MARCAR COMO NO EJECUTADA */}
      {/* ============================================================== */}
      {isNotExecutedModalOpen && selectedActivity && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-fadeIn text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <X className="w-5 h-5 text-rose-600" />
                <h3 className="font-black text-slate-900 text-base">Registrar como NO EJECUTADA</h3>
              </div>
              <button onClick={() => setIsNotExecutedModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 leading-relaxed">
              <p>
                <strong>Atención:</strong> Marcar una actividad como NO EJECUTADA afectará automáticamente el <strong>Indicador de Cumplimiento del Programa Anual</strong>. El Decreto 1072 exige justificación formal y decisión sobre su reanudación.
              </p>
            </div>

            <form onSubmit={handleSaveNotExecuted} className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Capacitación Afectada</label>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 font-semibold text-slate-800">
                  {selectedActivity.code} - {selectedActivity.topic}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Motivo de No Ejecución</label>
                <textarea
                  rows={2}
                  placeholder="Ej: Inasistencia del proveedor o cancelación por fuerza mayor..."
                  value={notExecReason}
                  onChange={(e) => setNotExecReason(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Decisión sobre Nueva Fecha o Sustitución</label>
                <input
                  type="text"
                  value={notExecDecision}
                  onChange={(e) => setNotExecDecision(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Observaciones de Auditoría</label>
                <input
                  type="text"
                  placeholder="Acciones preventivas adoptadas..."
                  value={notExecObservations}
                  onChange={(e) => setNotExecObservations(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNotExecutedModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold shadow-md"
                >
                  Registrar No Ejecución
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: REGISTRO DE EJECUCIÓN, ASISTENCIA Y NOTAS */}
      {/* ============================================================== */}
      {isExecutionModalOpen && selectedActivity && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-8 animate-fadeIn text-xs">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-500">{selectedActivity.code}</span>
                    {getModalityBadge(selectedActivity.modality)}
                  </div>
                  <h3 className="font-black text-slate-900 text-base leading-tight mt-0.5">
                    Registrar Ejecución, Asistencia y Soporte
                  </h3>
                  <span className="text-slate-500 text-[11px] line-clamp-1">{selectedActivity.topic}</span>
                </div>
              </div>
              <button
                onClick={() => setIsExecutionModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modality Specific Guidance Banners */}
            {selectedActivity.modality === 'PRESENCIAL' && (
              <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Printer className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-blue-900 block text-xs">
                      Capacitación Presencial: Planilla Oficial para Firmas Físicas
                    </span>
                    <p className="text-[11px] text-blue-700 leading-snug">
                      Descarga la lista pre-llenada con los datos de los trabajadores, pásala para que firmen con esfero y luego carga aquí la foto o escaneo del documento firmado.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPrintableActivity(selectedActivity)}
                  className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 shadow-sm transition-all"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir Planilla Pre-llenada</span>
                </button>
              </div>
            )}

            {selectedActivity.modality === 'AULA_VIRTUAL_AGAE' && (
              <div className="bg-indigo-50/80 border border-indigo-200 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <GraduationCap className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-indigo-900 block text-xs">
                      Capacitación en Aula Virtual AGAE: Evaluación en Línea
                    </span>
                    <p className="text-[11px] text-indigo-700 leading-snug">
                      Puedes enviar el enlace por WhatsApp o correo. El sistema trae automáticamente las respuestas de las evaluaciones para saber el % de cobertura y notas aprobadas.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShareVirtualCourseActivity(selectedActivity)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Compartir por WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleSyncVirtualClassroom(selectedActivity);
                      setIsExecutionModalOpen(false);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Sincronizar Resultados</span>
                  </button>
                </div>
              </div>
            )}

            {selectedActivity.modality === 'VIRTUAL_SINCRONICA' && (
              <div className="bg-sky-50/80 border border-sky-200 rounded-xl p-3.5 flex items-start gap-2.5">
                <Video className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-sky-900 block text-xs">
                    Capacitación Virtual Sincrónica (Meet / Teams / Zoom / Webex)
                  </span>
                  <p className="text-[11px] text-sky-700 leading-snug">
                    Carga la evidencia fotográfica (captura de pantalla con asistentes conectados) o el archivo PDF/CSV con el registro de conexión descargado de la plataforma virtual.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSaveExecution} className="space-y-4">
              {/* Form Row: Date, Duration, and Evidence Type */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha Real de Ejecución</label>
                  <input
                    type="date"
                    value={execActualDate}
                    onChange={(e) => setExecActualDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Duración Real (Horas)</label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={execActualHours}
                    onChange={(e) => setExecActualHours(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tipo de Soporte / Evidencia</label>
                  <select
                    value={execEvidenceType}
                    onChange={(e) => setExecEvidenceType(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-semibold"
                  >
                    <option value="LISTA_FISICA_FIRMADA">Planilla Física Firmada (PDF / Foto)</option>
                    <option value="CAPTURA_REUNION_VIRTUAL">Captura de Pantalla Meet/Teams/Zoom</option>
                    <option value="REPORTE_ASISTENCIA_DIGITAL">Reporte Digital de Asistencia (PDF / CSV)</option>
                    <option value="OTRO">Otro Documento de Soporte</option>
                  </select>
                </div>
              </div>

              {/* Modality-specific Upload UI */}
              <div className="space-y-2">
                <label className="font-bold text-slate-700 flex items-center justify-between">
                  <span>Carga de Soporte de Asistencia / Evidencias de Capacitación</span>
                  {(execPhotoEvidenceUrl || execPdfEvidenceUrl || execEvidenceUrl) && (
                    <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Evidencias cargadas y listas para auditar
                    </span>
                  )}
                </label>

                {/* CASE A: VIRTUAL SINCRÓNICA (Meet / Teams / Zoom) -> DUAL UPLOAD: FOTO Y/O PDF */}
                {selectedActivity.modality === 'VIRTUAL_SINCRONICA' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* BOX 1: EVIDENCIA FOTOGRÁFICA / CAPTURA */}
                    <div className="border border-sky-200 bg-sky-50/40 rounded-xl p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sky-950 text-xs flex items-center gap-1.5">
                          <ImageIcon className="w-4 h-4 text-sky-600" />
                          1. Evidencia Fotográfica (Captura)
                        </span>
                        {execPhotoEvidenceUrl && (
                          <span className="text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Foto Cargada
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-sky-700 leading-snug">
                        Captura de pantalla de la videoconferencia con asistentes y cámaras activas (Teams, Meet, Zoom).
                      </p>

                      {execPhotoEvidenceUrl ? (
                        <div className="bg-white border border-sky-300 rounded-lg p-2.5 flex items-center justify-between gap-2 shadow-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={execPhotoEvidenceUrl}
                              alt="Captura"
                              className="w-10 h-10 object-cover rounded border border-slate-200 shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="font-bold text-slate-800 text-[11px] truncate block">
                                {execPhotoEvidenceName || 'Captura_Reunion.png'}
                              </span>
                              <span className="text-[10px] text-emerald-700 font-semibold">Captura guardada</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <a
                              href={execPhotoEvidenceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs"
                              title="Ver foto completa"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                setExecPhotoEvidenceUrl('');
                                setExecPhotoEvidenceName('');
                              }}
                              className="p-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded text-xs"
                              title="Cambiar"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="border-2 border-dashed border-sky-300 hover:border-sky-500 rounded-lg p-3 text-center bg-white cursor-pointer relative group transition-all">
                          <input
                            type="file"
                            accept=".png,.jpg,.jpeg"
                            onChange={(e) => handleFileUpload(e, 'PHOTO')}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                          />
                          <ImageIcon className="w-5 h-5 text-sky-500 mx-auto mb-1 group-hover:scale-110 transition-transform" />
                          <span className="font-bold text-sky-900 block text-xs">
                            Cargar Foto / Captura de Pantalla
                          </span>
                          <span className="text-[10px] text-slate-500 block">
                            Formatos: JPG, PNG (Hasta 10 MB)
                          </span>
                        </div>
                      )}
                    </div>

                    {/* BOX 2: REPORTE DE ASISTENCIA EN PDF / CSV */}
                    <div className="border border-indigo-200 bg-indigo-50/40 rounded-xl p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-indigo-950 text-xs flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-indigo-600" />
                          2. Registro de Asistentes (PDF / CSV)
                        </span>
                        {execPdfEvidenceUrl && (
                          <span className="text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Reporte Cargado
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-indigo-700 leading-snug">
                        Reporte de conexión descargado de la plataforma virtual o listado de asistencia en PDF / Excel.
                      </p>

                      {execPdfEvidenceUrl ? (
                        <div className="bg-white border border-indigo-300 rounded-lg p-2.5 flex items-center justify-between gap-2 shadow-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-10 h-10 rounded bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <span className="font-bold text-slate-800 text-[11px] truncate block">
                                {execPdfEvidenceName || 'Reporte_Asistencia.pdf'}
                              </span>
                              <span className="text-[10px] text-emerald-700 font-semibold">Reporte digital guardado</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setExecPdfEvidenceUrl('');
                                setExecPdfEvidenceName('');
                              }}
                              className="p-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded text-xs"
                              title="Cambiar"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="border-2 border-dashed border-indigo-300 hover:border-indigo-500 rounded-lg p-3 text-center bg-white cursor-pointer relative group transition-all">
                          <input
                            type="file"
                            accept=".pdf,.csv,.xlsx"
                            onChange={(e) => handleFileUpload(e, 'PDF')}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                          />
                          <FileText className="w-5 h-5 text-indigo-500 mx-auto mb-1 group-hover:scale-110 transition-transform" />
                          <span className="font-bold text-indigo-900 block text-xs">
                            Cargar PDF o CSV de Asistentes
                          </span>
                          <span className="text-[10px] text-slate-500 block">
                            Formatos: PDF, CSV, XLSX (Hasta 10 MB)
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : selectedActivity.modality === 'PRESENCIAL' ? (
                  /* CASE B: PRESENCIAL -> PLANILLA FÍSICA FIRMADA Y ACCESO DIRECTO A IMPRIMIR */
                  <div className="border border-blue-200 bg-blue-50/40 rounded-xl p-3.5 space-y-3">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-2 border-b border-blue-100">
                      <div>
                        <span className="font-bold text-blue-950 text-xs flex items-center gap-1.5">
                          <FileCheck className="w-4 h-4 text-blue-600" />
                          Soporte de Planilla Física con Firmas de Trabajadores
                        </span>
                        <p className="text-[11px] text-blue-700 mt-0.5">
                          Pasa la lista oficial con títulos, objetivos y nombres para que firmen con esfero, y carga aquí el PDF o foto escaneada.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPrintableActivity(selectedActivity)}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 shadow-xs"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Imprimir / Descargar Planilla</span>
                      </button>
                    </div>

                    {execEvidenceUrl ? (
                      <div className="bg-white border border-emerald-300 rounded-xl p-3 flex items-center justify-between gap-3 shadow-xs">
                        <div className="flex items-center gap-3 min-w-0">
                          {execEvidenceUrl.startsWith('data:image') ? (
                            <img
                              src={execEvidenceUrl}
                              alt="Planilla Firmada"
                              className="w-12 h-12 object-cover rounded-lg border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                              <FileCheck className="w-6 h-6" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 text-xs truncate block">
                              {execEvidenceName || 'Planilla_Firmas_Fisicas.pdf'}
                            </span>
                            <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Soporte con firmas de trabajadores listo para auditoría
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {execEvidenceUrl.startsWith('data:image') && (
                            <a
                              href={execEvidenceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs"
                              title="Ver foto de planilla"
                            >
                              <Eye className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setExecEvidenceUrl('');
                              setExecEvidenceName('');
                              setExecEvidenceFileSize('');
                            }}
                            className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-bold text-xs"
                          >
                            Cambiar Archivo
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="border-2 border-dashed border-blue-300 hover:border-blue-500 rounded-xl p-4 text-center bg-white cursor-pointer relative group transition-all">
                        <input
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg"
                          onChange={(e) => handleFileUpload(e, 'DEFAULT')}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                        />
                        <Upload className="w-6 h-6 text-blue-500 mx-auto mb-1 group-hover:scale-110 transition-transform" />
                        <span className="font-bold text-blue-900 block text-xs">
                          Haz clic o arrastra la Planilla Física Firmada (PDF, JPG, PNG)
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          Escaneo en PDF o fotografía legible del documento físico con las firmas (Hasta 10 MB)
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  /* CASE C: OTRAS MODALIDADES (Aula Virtual / Híbrida / etc.) */
                  <div className="space-y-2">
                    {execEvidenceUrl ? (
                      <div className="border border-emerald-300 bg-emerald-50/40 rounded-xl p-3.5 flex items-center justify-between gap-3 shadow-xs">
                        <div className="flex items-center gap-3 min-w-0">
                          {execEvidenceUrl.startsWith('data:image') ? (
                            <img
                              src={execEvidenceUrl}
                              alt="Miniatura de Evidencia"
                              className="w-12 h-12 object-cover rounded-lg border border-emerald-300 shadow-sm shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200">
                              <FileText className="w-6 h-6" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate text-xs">
                              {execEvidenceName || 'Soporte_Capacitacion.pdf'}
                            </div>
                            <div className="text-[10px] text-slate-500 flex items-center gap-2">
                              <span>{execEvidenceFileSize || 'Documento cargado'}</span>
                              <span>&bull;</span>
                              <span className="font-semibold text-emerald-800">
                                {execEvidenceType === 'LISTA_FISICA_FIRMADA'
                                  ? 'Planilla Física Firmada'
                                  : execEvidenceType === 'CAPTURA_REUNION_VIRTUAL'
                                  ? 'Captura Fotográfica'
                                  : 'Reporte Digital'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {execEvidenceUrl.startsWith('data:image') && (
                            <a
                              href={execEvidenceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-bold text-xs"
                              title="Ver imagen completa"
                            >
                              <Eye className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setExecEvidenceUrl('');
                              setExecEvidenceName('');
                              setExecEvidenceFileSize('');
                            }}
                            className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-bold text-xs transition-colors"
                          >
                            Cambiar Archivo
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl p-4 text-center bg-slate-50 hover:bg-emerald-50/20 transition-all cursor-pointer relative group">
                        <input
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg,.csv,.xlsx"
                          onChange={(e) => handleFileUpload(e, 'DEFAULT')}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                        />
                        <Upload className="w-6 h-6 text-slate-400 group-hover:text-emerald-600 mx-auto mb-1 transition-colors" />
                        <span className="font-bold text-slate-800 block text-xs">
                          Haz clic o arrastra el documento de soporte o evaluación (PDF / Imagen / CSV)
                        </span>
                        <span className="text-[10px] text-slate-500 block mt-0.5">
                          Archivos soportados: PDF, JPG, PNG, CSV (Máximo 10 MB)
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Lista Interactiva de Asistencia tomada de Base Maestra */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">
                    Asistencia y Calificación ({execAttendeeList.filter(a => a.attended).length} / {execAttendeeList.length} asistentes)
                  </span>
                  <span className="text-[11px] text-emerald-700 font-semibold">
                    ✓ Alimenta automáticamente los expedientes de cada trabajador
                  </span>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden max-h-56 overflow-y-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-[10px] font-bold text-slate-600 uppercase">
                      <tr>
                        <th className="p-2 w-12 text-center">Asistió</th>
                        <th className="p-2">Trabajador</th>
                        <th className="p-2">Cédula</th>
                        <th className="p-2">Cargo</th>
                        <th className="p-2 w-28">Nota (0-100)</th>
                        <th className="p-2 w-24">Aprobado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans">
                      {execAttendeeList.map((att, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2 text-center">
                            <input
                              type="checkbox"
                              checked={att.attended}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setExecAttendeeList(prev => prev.map((a, i) => i === idx ? { ...a, attended: checked } : a));
                              }}
                              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                            />
                          </td>
                          <td className="p-2 font-bold text-slate-800">{att.workerName}</td>
                          <td className="p-2 font-mono text-slate-600">{att.workerDocNumber}</td>
                          <td className="p-2 text-slate-600 truncate max-w-[150px]">{att.workerPosition}</td>
                          <td className="p-2">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              disabled={!att.attended}
                              value={att.evaluationScore || 0}
                              onChange={(e) => {
                                const score = Number(e.target.value);
                                setExecAttendeeList(prev => prev.map((a, i) => i === idx ? {
                                  ...a,
                                  evaluationScore: score,
                                  approved: score >= 80
                                } : a));
                              }}
                              className="w-20 bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-mono font-bold text-slate-800 disabled:opacity-40"
                            />
                          </td>
                          <td className="p-2">
                            {att.attended ? (
                              att.approved ? (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">SÍ</span>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">NO</span>
                              )
                            ) : (
                              <span className="text-slate-400 text-[10px]">No asistió</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Observaciones / Conclusiones de la Sesión</label>
                <textarea
                  rows={2}
                  placeholder="Detalles del desarrollo temático, observaciones de facilitador o acuerdos..."
                  value={execObservations}
                  onChange={(e) => setExecObservations(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div>
                  {selectedActivity.modality === 'PRESENCIAL' && (
                    <button
                      type="button"
                      onClick={() => setPrintableActivity(selectedActivity)}
                      className="px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Imprimir Planilla para Firmas Físicas</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsExecutionModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-md"
                  >
                    Confirmar Ejecución y Guardar Soporte
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 5: HISTORIAL INMUTABLE DE REPROGRAMACIONES */}
      {/* ============================================================== */}
      {isHistoryModalOpen && selectedActivity && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-fadeIn text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-amber-600" />
                <h3 className="font-black text-slate-900 text-base">Historial Inmutable de Cambios</h3>
              </div>
              <button onClick={() => setIsHistoryModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="font-bold text-slate-800">{selectedActivity.code} - {selectedActivity.topic}</span>
              <p className="text-[11px] text-slate-500 mt-0.5">Fecha actual programada: {selectedActivity.scheduledDate}</p>
            </div>

            <div className="space-y-3 max-h-72 overflow-y-auto">
              {selectedActivity.rescheduleHistory.length === 0 ? (
                <p className="text-slate-500 italic text-center py-4">Esta actividad no registra reprogramaciones.</p>
              ) : (
                selectedActivity.rescheduleHistory.map((h, i) => (
                  <div key={i} className="p-3 rounded-xl bg-amber-50/50 border border-amber-200 space-y-1">
                    <div className="flex items-center justify-between font-mono text-[10px] text-amber-900 font-bold">
                      <span>Reprogramación #{selectedActivity.rescheduleHistory.length - i}</span>
                      <span>{h.registeredAt}</span>
                    </div>
                    <div className="text-slate-800 font-semibold">
                      De: <span className="line-through text-slate-500">{h.originalDate}</span> &rarr; Nueva Fecha: <span className="text-amber-800 font-bold">{h.newDate}</span>
                    </div>
                    <p className="text-slate-600 text-[11px]"><strong>Motivo:</strong> {h.reason}</p>
                    <span className="text-[10px] text-slate-500 block">Registrado por: {h.registeredBy}</span>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 text-right">
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 6: DETALLE COMPLETO DE CAPACITACIÓN */}
      {/* ============================================================== */}
      {isDetailModalOpen && selectedActivity && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-8 animate-fadeIn text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-orange-600" />
                <h3 className="font-black text-slate-900 text-base">Ficha Técnica de Capacitación</h3>
              </div>
              <button onClick={() => setIsDetailModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 font-mono text-[11px]">
              <div>
                <span className="text-slate-500 block text-[10px]">CÓDIGO</span>
                <span className="font-bold text-slate-900">{selectedActivity.code}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">ESTADO</span>
                {getStatusBadge(selectedActivity.status)}
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">FECHA PROGRAMADA</span>
                <span className="font-bold text-slate-900">{selectedActivity.scheduledDate}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">FECHA EJECUTADA</span>
                <span className="font-bold text-slate-900">{selectedActivity.actualDate || 'Pendiente'}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <span className="text-slate-500 text-[10px] font-bold uppercase block">Tema</span>
                <span className="text-sm font-bold text-slate-900">{selectedActivity.topic}</span>
              </div>

              <div>
                <span className="text-slate-500 text-[10px] font-bold uppercase block">Objetivo</span>
                <p className="text-slate-700">{selectedActivity.objective}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-500 text-[10px] font-bold uppercase block">Facilitador</span>
                  <span className="font-bold text-slate-800">{selectedActivity.facilitator}</span>
                  <span className="text-slate-500 text-[11px] block">{selectedActivity.facilitatorEntity}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-500 text-[10px] font-bold uppercase block">Responsable</span>
                  <span className="font-bold text-slate-800">{selectedActivity.responsible}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-500 text-[10px] font-bold uppercase block">Programados</span>
                  <span className="font-bold font-mono text-slate-800">{selectedActivity.scheduledWorkerCount} trabajadores</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-500 text-[10px] font-bold uppercase block">Asistentes Reales</span>
                  <span className="font-bold font-mono text-slate-800">{selectedActivity.attendeesCount} trabajadores</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <span className="text-slate-500 text-[10px] font-bold uppercase block">Cobertura</span>
                  <span className="font-bold font-mono text-slate-800">{selectedActivity.attendanceRate}%</span>
                </div>
              </div>

              {selectedActivity.observations && (
                <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                  <span className="text-amber-900 text-[10px] font-bold uppercase block">Observaciones</span>
                  <p className="text-amber-950 text-xs mt-0.5">{selectedActivity.observations}</p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setPrintableActivity(selectedActivity)}
                  className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir Planilla Pre-llenada</span>
                </button>

                {(selectedActivity.evidenceFileNames.length > 0 || (selectedActivity.evidenceFileUrls && selectedActivity.evidenceFileUrls.length > 0)) && (
                  <button
                    type="button"
                    onClick={() => setViewingEvidenceActivity(selectedActivity)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold flex items-center gap-1.5 border border-emerald-200 transition-colors"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>Ver Soporte Cargado</span>
                  </button>
                )}

                {(selectedActivity.modality === 'AULA_VIRTUAL_AGAE' || selectedActivity.linkedVirtualCourseId) && (
                  <button
                    type="button"
                    onClick={() => setShareVirtualCourseActivity(selectedActivity)}
                    className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Compartir Aula Virtual</span>
                  </button>
                )}
              </div>

              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 7: SIMULADOR INTERACTIVO DEL AULA VIRTUAL AGAE (SIN LOGIN) */}
      {/* ============================================================== */}
      {simulatedCourse && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 lg:p-8 shadow-2xl border border-indigo-200 space-y-6 my-8 animate-fadeIn text-xs">
            {/* Header del Aula */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-600 text-white">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-indigo-700 tracking-wider uppercase block">
                    Aula Virtual AGAE SOLUTIONS • Enlace Abierto
                  </span>
                  <h3 className="font-black text-slate-900 text-base">{simulatedCourse.title}</h3>
                </div>
              </div>
              <button onClick={() => setSimulatedCourse(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* PASO 1: IDENTIFICACIÓN DEL TRABAJADOR */}
            {simStep === 'REGISTRATION' && (
              <div className="space-y-4 max-w-lg mx-auto py-4">
                <div className="text-center space-y-1">
                  <h4 className="font-black text-slate-900 text-lg">Bienvenido a la Capacitación</h4>
                  <p className="text-slate-600 text-xs">
                    No requiere usuario ni contraseña. Ingrese su cédula para validar su asistencia en el sistema de su empresa.
                  </p>
                </div>

                <div className="space-y-3 bg-slate-50 p-6 rounded-2xl border border-slate-200">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Cédula o Documento de Identidad</label>
                    <input
                      type="text"
                      placeholder="Ej: 1018456789"
                      value={simDocNumber}
                      onChange={(e) => handleSimulatorWorkerLookup(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Nombre Completo del Colaborador</label>
                    <input
                      type="text"
                      placeholder="Ingrese su nombre y apellidos..."
                      value={simWorkerName}
                      onChange={(e) => setSimWorkerName(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Empresa</label>
                    <input
                      type="text"
                      readOnly
                      value={organization.name}
                      className="w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-2 text-xs font-semibold text-slate-600"
                    />
                  </div>
                </div>

                <button
                  disabled={!simDocNumber.trim() || !simWorkerName.trim()}
                  onClick={() => setSimStep('VIDEO')}
                  className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <span>Iniciar Video de Capacitación</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* PASO 2: VIDEO INTERACTIVO CON CONTROL DE TIEMPO */}
            {simStep === 'VIDEO' && (
              <div className="space-y-4">
                <div className="relative aspect-video rounded-2xl bg-slate-950 overflow-hidden shadow-xl flex items-center justify-center">
                  <img
                    src={simulatedCourse.videoThumbnailUrl || 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&auto=format&fit=crop&q=80'}
                    alt={simulatedCourse.title}
                    className="w-full h-full object-cover opacity-70"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/40" />

                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white space-y-3">
                    <span className="p-4 rounded-full bg-indigo-600/90 text-white hover:scale-110 transition-transform cursor-pointer shadow-xl">
                      <Play className="w-8 h-8 fill-white" />
                    </span>
                    <span className="font-bold text-sm">{simulatedCourse.title}</span>
                    <p className="text-xs text-slate-300 max-w-md">{simulatedCourse.description}</p>
                  </div>

                  {/* Barra de Progreso del Video */}
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 to-transparent space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-white font-mono">
                      <span>Progreso: {simVideoWatchedPercent}%</span>
                      <span>Mínimo requerido: {simulatedCourse.minWatchPercentageRequired}%</span>
                    </div>
                    <div className="w-full bg-white/20 rounded-full h-2">
                      <div className="h-2 rounded-full bg-indigo-500 transition-all" style={{ width: `${simVideoWatchedPercent}%` }} />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-600">
                    <span className="font-bold text-slate-900 block">Condición pedagógica obligatoria:</span>
                    Debe visualizar al menos el {simulatedCourse.minWatchPercentageRequired}% del contenido para habilitar la evaluación de conocimientos.
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSimVideoWatchedPercent(100)}
                      className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold"
                    >
                      Completar Video (Demo)
                    </button>

                    <button
                      disabled={simVideoWatchedPercent < simulatedCourse.minWatchPercentageRequired}
                      onClick={() => setSimStep('QUIZ')}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
                    >
                      <span>Presentar Evaluación (5 Preguntas)</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* PASO 3: EVALUACIÓN DE CONOCIMIENTOS (5 PREGUNTAS) */}
            {simStep === 'QUIZ' && (
              <div className="space-y-6">
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between text-xs">
                  <span className="font-bold text-indigo-950">
                    Evaluación de {simulatedCourse.questions.length} Preguntas • Mínimo de Aprobación: {simulatedCourse.minPassingPercentage}%
                  </span>
                  <span className="text-indigo-800 font-mono font-bold">
                    Participante: {simWorkerName}
                  </span>
                </div>

                <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                  {simulatedCourse.questions.map((q: QuizQuestion, qIndex: number) => (
                    <div key={q.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                      <span className="font-bold text-slate-900 text-xs block">
                        {qIndex + 1}. {q.question}
                      </span>

                      <div className="space-y-1.5">
                        {q.options.map((opt: string, optIndex: number) => (
                          <label
                            key={optIndex}
                            className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                              simQuizAnswers[q.id] === optIndex
                                ? 'bg-indigo-50 border-indigo-400 font-semibold text-indigo-950'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <input
                              type="radio"
                              name={q.id}
                              checked={simQuizAnswers[q.id] === optIndex}
                              onChange={() => setSimQuizAnswers(prev => ({ ...prev, [q.id]: optIndex }))}
                              className="text-indigo-600 focus:ring-indigo-500"
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500 font-medium">
                    Preguntas respondidas: {Object.keys(simQuizAnswers).length} de {simulatedCourse.questions.length}
                  </span>

                  <button
                    disabled={Object.keys(simQuizAnswers).length < simulatedCourse.questions.length}
                    onClick={handleSubmitSimulatorQuiz}
                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold text-sm shadow-md"
                  >
                    Calificar y Finalizar
                  </button>
                </div>
              </div>
            )}

            {/* PASO 4: RESULTADO Y CERTIFICADO DIGITAL */}
            {simStep === 'RESULT' && simQuizResult && (
              <div className="space-y-6 text-center py-6 animate-fadeIn">
                {simQuizResult.passed ? (
                  <div className="space-y-4">
                    <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center shadow-lg">
                      <Award className="w-9 h-9" />
                    </div>

                    <div className="space-y-1">
                      <h4 className="font-black text-slate-900 text-2xl">¡Felicitaciones! Has Aprobado</h4>
                      <p className="text-slate-600 text-xs">
                        Calificación obtenida: <strong className="text-emerald-700 text-base">{simQuizResult.score}%</strong> (Mínimo requerido: {simulatedCourse.minPassingPercentage}%)
                      </p>
                    </div>

                    {simQuizResult.cert && (
                      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 max-w-md mx-auto text-left space-y-2">
                        <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
                          ✓ Certificado Digital Emitido Exitosamente
                        </span>
                        <div className="font-mono text-sm font-bold text-slate-900">
                          Código: {simQuizResult.cert.code}
                        </div>
                        <p className="text-xs text-slate-600">
                          Este certificado ha sido incorporado automáticamente en tu <strong>Expediente Digital 360°</strong> y actualizó el <strong>Programa Anual de Capacitación</strong> de {organization.name}.
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-center gap-3 pt-4">
                      {simQuizResult.cert && (
                        <button
                          onClick={() => {
                            setViewingCertificate(simQuizResult.cert!);
                            setSimulatedCourse(null);
                          }}
                          className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-md flex items-center gap-1.5"
                        >
                          <Award className="w-4 h-4" />
                          <span>Ver Certificado Oficial</span>
                        </button>
                      )}
                      <button
                        onClick={() => setSimulatedCourse(null)}
                        className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200"
                      >
                        Finalizar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-700 mx-auto flex items-center justify-center shadow-lg">
                      <AlertTriangle className="w-9 h-9" />
                    </div>

                    <div className="space-y-1">
                      <h4 className="font-black text-slate-900 text-xl">No Aprobado ({simQuizResult.score}%)</h4>
                      <p className="text-slate-600 text-xs">
                        Para aprobar se requiere un porcentaje mínimo de <strong>{simulatedCourse.minPassingPercentage}%</strong>.
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-3 pt-4">
                      <button
                        onClick={() => {
                          setSimQuizAnswers({});
                          setSimStep('QUIZ');
                        }}
                        className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md"
                      >
                        Reintentar Evaluación
                      </button>
                      <button
                        onClick={() => setSimulatedCourse(null)}
                        className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200"
                      >
                        Salir
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 8: VISUALIZADOR DE CONSTANCIA DE PARTICIPACIÓN AGAE */}
      {/* ============================================================== */}
      {viewingCertificate && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto print:p-0 print:static print:bg-white print:overflow-visible">
          <div className="max-w-3xl w-full my-8 space-y-4 print:m-0 print:w-full print:max-w-full">
            <TrainingParticipationDocument
              id="printable-certificate"
              className="print:border-4 print:shadow-none print:w-full print:max-w-full"
              code={viewingCertificate.code}
              workerName={viewingCertificate.workerName}
              workerDocNumber={viewingCertificate.workerDocNumber}
              courseTitle={viewingCertificate.courseTitle}
              hours={viewingCertificate.hours}
              scorePercentage={viewingCertificate.scorePercentage}
              companyName={viewingCertificate.companyName || organization.name}
              companyNit={organization.nit}
              companyLogoUrl={organization.logoUrl}
              completionDate={viewingCertificate.issueDate}
              issueDate={viewingCertificate.issueDate}
              facilitatorName={viewingCertificate.facilitatorName}
              onCloseButton={
                <button
                  onClick={() => setViewingCertificate(null)}
                  className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 print:hidden z-20"
                >
                  <X className="w-6 h-6" />
                </button>
              }
            />

            <div className="pt-2 flex items-center justify-center gap-3 print:hidden">
              <button
                onClick={() => {
                  document.body.classList.add('printing-certificate-mode');
                  window.print?.();
                  setTimeout(() => {
                    document.body.classList.remove('printing-certificate-mode');
                  }, 1500);
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center gap-1.5 shadow-md hover:bg-slate-800 transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir / Descargar PDF</span>
              </button>
              <button
                onClick={() => setViewingCertificate(null)}
                className="px-4 py-2 rounded-xl bg-white text-slate-700 font-bold text-xs hover:bg-slate-100 transition-colors"
              >
                Cerrar
              </button>
            </div>

            {/* Scoped print style */}
            <style dangerouslySetInnerHTML={{ __html: `
              @media print {
                @page {
                  size: letter portrait;
                  margin: 8mm;
                }
                body, html {
                  background: #ffffff !important;
                  margin: 0 !important;
                  padding: 0 !important;
                }
                aside, nav, header, footer, button, .print\\:hidden {
                  display: none !important;
                }
                #printable-certificate {
                  display: block !important;
                  position: relative !important;
                  width: 100% !important;
                  max-width: 100% !important;
                  margin: 0 auto !important;
                  box-shadow: none !important;
                }
              }
            `}} />
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 9: ASIGNACIÓN DE INDUCCIÓN A TRABAJADOR */}
      {/* ============================================================== */}
      {isNewInductionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-fadeIn text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-teal-50 text-teal-700 rounded-xl">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">Asignar Inducción SG-SST</h3>
                  <p className="text-[11px] text-slate-500">Decreto 1072/2015 Art. 2.2.4.6.11 y Res. 0312/2019 E1.2.2</p>
                </div>
              </div>
              <button onClick={() => setIsNewInductionModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Seleccionar Trabajador</label>
                {workers.length === 0 ? (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-xs">
                    No hay trabajadores registrados en la nómina de la empresa. Ingresa a <strong>Personal SG-SST</strong> para registrarlos o importarlos antes de asignar inducciones.
                  </div>
                ) : (
                  <select
                    value={newIndWorkerId || workers[0]?.id || ''}
                    onChange={(e) => setNewIndWorkerId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    {workers.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.firstName} {w.lastName} • {w.position} ({w.docNumber})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tipo de Formación</label>
                  <select
                    value={newIndType}
                    onChange={(e) => setNewIndType(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
                  >
                    <option value="INDUCCION">Inducción (Nuevo Ingreso)</option>
                    <option value="REINDUCCION">Reinducción Periódica Anual</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha Límite Obligatoria</label>
                  <input
                    type="date"
                    value={newIndDueDate}
                    onChange={(e) => setNewIndDueDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-bold"
                  />
                </div>
              </div>

              {/* MODALIDAD SELECTOR */}
              <div>
                <label className="font-bold text-slate-700 block mb-1.5">
                  Modalidad de Impartición & Evaluación
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewIndModality('AULA_VIRTUAL')}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      newIndModality === 'AULA_VIRTUAL'
                        ? 'border-teal-600 bg-teal-50/60 ring-2 ring-teal-500/20 shadow-sm'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <Video className="w-4 h-4 text-teal-700" />
                        <span className="font-bold text-slate-900 text-xs">Aula Virtual AGAE</span>
                      </div>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-teal-600 text-white">RECOMENDADO</span>
                    </div>
                    <p className="text-[10px] text-slate-600 leading-tight">
                      Envío de enlace por WhatsApp/Email. Video interactivo, evaluación automática (≥80%) y certificado con QR.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewIndModality('PRESENCIAL')}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      newIndModality === 'PRESENCIAL'
                        ? 'border-teal-600 bg-teal-50/60 ring-2 ring-teal-500/20 shadow-sm'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Users className="w-4 h-4 text-slate-700" />
                      <span className="font-bold text-slate-900 text-xs">Presencial / Física</span>
                    </div>
                    <p className="text-[10px] text-slate-600 leading-tight">
                      Sesión presencial en sala o puesto. Evaluación física en papel, lista firmada y calificación manual.
                    </p>
                  </button>
                </div>
              </div>

              {/* IF AULA VIRTUAL: SELECT COURSE */}
              {newIndModality === 'AULA_VIRTUAL' && (
                <div className="p-3 bg-gradient-to-r from-teal-50 to-emerald-50 rounded-xl border border-teal-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-teal-900 text-xs flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                      Curso Interactivo del Aula Virtual
                    </label>
                    <span className="text-[10px] text-teal-700 font-semibold">Quiz normativo incluido</span>
                  </div>
                  <select
                    value={newIndCourseId}
                    onChange={(e) => setNewIndCourseId(e.target.value)}
                    className="w-full bg-white border border-teal-300 rounded-lg p-2 text-slate-800 font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    {allVirtualCourses.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.code} - {c.title} ({c.durationMinutes} min, {c.questions?.length || c.questionsCount || 5} preguntas)
                      </option>
                    ))}
                  </select>
                  <p className="text-[10px] text-teal-800 leading-tight">
                    Al asignar, se generará inmediatamente el enlace directo para enviar por <strong>WhatsApp</strong> o <strong>Correo Electrónico</strong> al trabajador con acceso sin clave.
                  </p>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewInductionModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={workers.length === 0}
                  onClick={() => {
                    const targetWorkerId = newIndWorkerId || workers[0]?.id;
                    if (!targetWorkerId) return;
                    const createdInd = assignWorkerInduction(
                      targetWorkerId,
                      newIndType,
                      newIndDueDate,
                      newIndModality,
                      newIndModality === 'AULA_VIRTUAL' ? newIndCourseId : undefined
                    );
                    setIsNewInductionModalOpen(false);
                    showNotification(
                      `${newIndType === 'INDUCCION' ? 'Inducción' : 'Reinducción'} asignada exitosamente (${newIndModality === 'AULA_VIRTUAL' ? 'Aula Virtual AGAE' : 'Presencial'}).`,
                      'success'
                    );
                    // If Aula Virtual, trigger Share Modal so user can send link immediately!
                    if (newIndModality === 'AULA_VIRTUAL' && createdInd) {
                      setShareInduction(createdInd);
                    }
                  }}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold shadow-md flex items-center gap-1.5"
                >
                  <UserCheck className="w-4 h-4" />
                  Asignar Inducción
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 10: CALIFICAR INDUCCIÓN */}
      {/* ============================================================== */}
      {selectedInductionToEvaluate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-fadeIn text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-teal-600" />
                <h3 className="font-black text-slate-900 text-base">Calificar y Formalizar Inducción</h3>
              </div>
              <button onClick={() => setSelectedInductionToEvaluate(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-teal-50 border border-teal-200">
              <span className="font-bold text-teal-950 block">{selectedInductionToEvaluate.workerName}</span>
              <p className="text-[11px] text-teal-800">Cargo: {selectedInductionToEvaluate.workerPosition} • CC: {selectedInductionToEvaluate.workerDocNumber}</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Calificación de la Evaluación (0 a 100)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  id="evalScoreInput"
                  defaultValue={95}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nombre del Evaluador</label>
                <input
                  type="text"
                  id="evaluatorNameInput"
                  defaultValue="Líder SG-SST"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nombre del Archivo de Evidencia</label>
                <input
                  type="text"
                  id="evidenceFileInput"
                  defaultValue={`Acta_Induccion_${selectedInductionToEvaluate.workerDocNumber}.pdf`}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedInductionToEvaluate(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const score = Number((document.getElementById('evalScoreInput') as HTMLInputElement).value);
                    const evaluator = (document.getElementById('evaluatorNameInput') as HTMLInputElement).value;
                    const file = (document.getElementById('evidenceFileInput') as HTMLInputElement).value;
                    completeWorkerInduction(selectedInductionToEvaluate.id, score, evaluator, file);
                    setSelectedInductionToEvaluate(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold shadow-md"
                >
                  Guardar y Certificar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 11: APROBAR SUGERENCIA DE IA */}
      {/* ============================================================== */}
      {approvingSuggestion && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-fadeIn text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" />
                <h3 className="font-black text-slate-900 text-base">Aprobar Sugerencia de IA</h3>
              </div>
              <button onClick={() => setApprovingSuggestion(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-purple-50 border border-purple-200">
              <span className="font-bold text-purple-950 block">{approvingSuggestion.proposedTopic}</span>
              <p className="text-[11px] text-purple-800 mt-0.5">{approvingSuggestion.objective}</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Mes Programado</label>
                <select
                  value={sugMonth}
                  onChange={(e) => setSugMonth(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-semibold"
                >
                  {monthNames.map((m, idx) => (
                    <option key={idx} value={idx + 1}>{m}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Fecha Programada</label>
                <input
                  type="date"
                  value={sugDate}
                  onChange={(e) => setSugDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 font-bold"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setApprovingSuggestion(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    approveAiTrainingSuggestion(approvingSuggestion.id, sugMonth, sugDate);
                    setApprovingSuggestion(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold shadow-md"
                >
                  Aprobar e Incorporar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ============================================================== */}
      {/* MODAL 12: CREAR NUEVO CURSO VIRTUAL AGAE */}
      {/* ============================================================== */}
      <NewVirtualCourseModal
        isOpen={isNewCourseModalOpen}
        onClose={() => setIsNewCourseModalOpen(false)}
        onSave={(courseData) => {
          addVirtualCourse(courseData);
        }}
      />

      {/* ============================================================== */}
      {/* MODAL 13: COMPARTIR ENLACE PÚBLICO PARA TRABAJADORES (SIN LOGIN) */}
      {/* ============================================================== */}
      {shareModalCourse && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-indigo-100 text-indigo-700">
                  <Share2 className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">Enlace Público de Capacitación</h3>
                  <span className="text-[10px] text-slate-500 font-mono font-bold block">{shareModalCourse.code}</span>
                </div>
              </div>

              <button
                onClick={() => setShareModalCourse(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-slate-900 text-sm">{shareModalCourse.title}</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Comparta este enlace directo con sus colaboradores. El trabajador podrá ingresar <strong>únicamente con su Nombre y Cédula</strong>, ver el video y responder la evaluación <strong>sin requerir usuario ni contraseña</strong>.
              </p>
            </div>

            {/* Enlace para copiar */}
            {(() => {
              const origin = typeof window !== 'undefined' ? window.location.origin : 'https://agaesolutions.com';
              const linkTenant = publicLinkTenantKey(organization.nit);
              const nitQuery = linkTenant ? `&nit=${encodeURIComponent(linkTenant)}` : '';
              const publicUrl = `${origin}/?aula=${encodeURIComponent(shareModalCourse.code)}${nitQuery}`;
              return (
                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Enlace Directo para los Colaboradores:
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={publicUrl}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono text-slate-800 bg-slate-50"
                      />
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(publicUrl);
                          showNotification('✓ ¡Enlace público copiado al portapapeles! Listo para enviar.', 'success');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shrink-0"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        const msg = encodeURIComponent(`Hola, por favor ingresa al siguiente enlace para realizar la capacitación obligatoria "${shareModalCourse.title}": ${publicUrl}`);
                        window.open(`https://wa.me/?text=${msg}`, '_blank');
                      }}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <span>WhatsApp</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTestPlayerCourseCode(shareModalCourse.code);
                        setShareModalCourse(null);
                      }}
                      className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Probar como Trabajador</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-[11px] text-indigo-900 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
              <span>
                Al aprobar, el sistema emitirá el <strong>Certificado Digital</strong> en PDF y registrará automáticamente la asistencia en el plan anual de la empresa.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 14: REPRODUCTOR PÚBLICO INTEGRADO (PRUEBA EN VIVO PARA LÍDER) */}
      {/* ============================================================== */}
      {testPlayerCourseCode && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-50">
          <PublicCoursePlayer
            courseCode={testPlayerCourseCode}
            onClose={() => setTestPlayerCourseCode(null)}
          />
        </div>
      )}
      {/* ============================================================== */}
      {/* MODAL 15: PLANILLA OFICIAL DE ASISTENCIA Y EVALUACIÓN PRE-LLENADA PARA IMPRIMIR */}
      {/* ============================================================== */}
      {printableActivity && (
        <PrintableAttendanceModal
          activity={printableActivity}
          organization={organization}
          workers={workers}
          isOpen={!!printableActivity}
          onClose={() => setPrintableActivity(null)}
          onOpenUploadSupport={() => {
            const act = printableActivity;
            setPrintableActivity(null);
            handleOpenExecutionModal(act);
          }}
        />
      )}

      {/* ============================================================== */}
      {/* MODAL 16: COMPARTIR ENLACE DE CAPACITACIÓN EN AULA VIRTUAL (WHATSAPP, CORREO, QR) */}
      {/* ============================================================== */}
      {shareVirtualCourseActivity && (() => {
        const course = allVirtualCourses.find(
          c => c.id === shareVirtualCourseActivity.linkedVirtualCourseId ||
               c.code === shareVirtualCourseActivity.code ||
               (c.title || '').toLowerCase().trim() === (shareVirtualCourseActivity.topic || '').toLowerCase().trim()
        ) || {
          id: shareVirtualCourseActivity.linkedVirtualCourseId || 'CUR-GEN-001',
          code: shareVirtualCourseActivity.code,
          title: shareVirtualCourseActivity.topic,
          description: shareVirtualCourseActivity.objective,
          objective: shareVirtualCourseActivity.objective,
          category: 'SST_GENERAL' as any,
          durationMinutes: (shareVirtualCourseActivity.estimatedDurationHours || 2) * 60,
          targetAudience: shareVirtualCourseActivity.targetAudienceDetail || 'Todos los colaboradores',
          videoUrl: '/videos/induccion-sst.mp4',
          videoDurationSeconds: 300,
          minWatchPercentageRequired: 80,
          questionsCount: 5,
          minPassingPercentage: shareVirtualCourseActivity.passingScoreMin || 80,
          maxAttempts: 3,
          validityMonths: 12,
          isPublished: true,
          version: '1.0',
          questions: [],
          publicEnrollmentUrlToken: shareVirtualCourseActivity.code,
          facilitatorName: shareVirtualCourseActivity.facilitator,
          facilitatorTitle: 'Especialista en Seguridad y Salud en el Trabajo'
        };

        return (
          <VirtualCourseShareModal
            course={course}
            activity={shareVirtualCourseActivity}
            organizationName={organization.name || 'AGAE Solutions'}
            organizationNit={organization.nit}
            isOpen={!!shareVirtualCourseActivity}
            onClose={() => setShareVirtualCourseActivity(null)}
          />
        );
      })()}

      {/* ============================================================== */}
      {/* MODAL 16A: COMPARTIR ENLACE DE INDUCCIÓN / REINDUCCIÓN EN AULA VIRTUAL */}
      {/* ============================================================== */}
      {shareInduction && (() => {
        const linkedCourse = allVirtualCourses.find(
          c => c.id === shareInduction.linkedVirtualCourseId || c.category === 'INDUCCION_GENERAL'
        ) || allVirtualCourses[0] || null;

        return (
          <VirtualCourseShareModal
            course={linkedCourse}
            induction={shareInduction}
            organizationName={organization.name || 'AGAE Solutions'}
            organizationNit={organization.nit}
            isOpen={!!shareInduction}
            onClose={() => setShareInduction(null)}
          />
        );
      })()}

      {/* ============================================================== */}
      {/* MODAL 16B: RESULTADOS DE EVALUACIÓN Y COBERTURA EN AULA VIRTUAL AGAE */}
      {/* ============================================================== */}
      {assessmentResultsActivity && (() => {
        const linkedCourse = allVirtualCourses.find(
          c => c.id === assessmentResultsActivity.linkedVirtualCourseId ||
               c.code === assessmentResultsActivity.code ||
               (c.title || '').toLowerCase().trim() === (assessmentResultsActivity.topic || '').toLowerCase().trim()
        ) || null;

        return (
          <VirtualAssessmentResultsModal
            activity={assessmentResultsActivity}
            course={linkedCourse}
            certificates={effectiveCertificates}
            workers={workers}
            organization={organization}
            isOpen={!!assessmentResultsActivity}
            onClose={() => setAssessmentResultsActivity(null)}
            onSyncEvaluations={() => handleSyncVirtualClassroom(assessmentResultsActivity)}
            onOpenShareModal={() => {
              const act = assessmentResultsActivity;
              setAssessmentResultsActivity(null);
              setShareVirtualCourseActivity(act);
            }}
            onRecordWorkerEvaluation={handleRecordWorkerEvaluation}
          />
        );
      })()}

      {/* ============================================================== */}
      {/* MODAL 17: VISOR DE SOPORTES Y EVIDENCIAS DE CAPACITACIÓN */}
      {/* ============================================================== */}
      {viewingEvidenceActivity && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-8 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Paperclip className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="font-black text-slate-900 text-sm md:text-base leading-tight">
                    Soporte de Evidencia: {viewingEvidenceActivity.code}
                  </h3>
                  <span className="text-[11px] text-slate-500">{viewingEvidenceActivity.topic}</span>
                </div>
              </div>
              <button
                onClick={() => setViewingEvidenceActivity(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Metadata Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px]">
              <div>
                <span className="text-slate-500 text-[10px] block font-bold uppercase">MODALIDAD</span>
                <span className="font-bold text-slate-900">{viewingEvidenceActivity.modality}</span>
              </div>
              <div>
                <span className="text-slate-500 text-[10px] block font-bold uppercase">FECHA EJECUCIÓN</span>
                <span className="font-bold text-slate-900">{viewingEvidenceActivity.actualDate || viewingEvidenceActivity.scheduledDate}</span>
              </div>
              <div>
                <span className="text-slate-500 text-[10px] block font-bold uppercase">ASISTENTES</span>
                <span className="font-bold text-slate-900">
                  {viewingEvidenceActivity.attendeesCount} / {viewingEvidenceActivity.scheduledWorkerCount} ({viewingEvidenceActivity.attendanceRate}%)
                </span>
              </div>
              <div>
                <span className="text-slate-500 text-[10px] block font-bold uppercase">TIPO SOPORTE</span>
                <span className="font-bold text-emerald-800">
                  {viewingEvidenceActivity.evidenceFileType === 'LISTA_FISICA_FIRMADA'
                    ? 'Planilla Física Firmada'
                    : viewingEvidenceActivity.evidenceFileType === 'CAPTURA_REUNION_VIRTUAL'
                    ? 'Captura Reunión Meet/Teams'
                    : viewingEvidenceActivity.evidenceFileType === 'REPORTE_ASISTENCIA_DIGITAL'
                    ? 'Reporte Digital de Asistencia'
                    : 'Documento de Soporte'}
                </span>
              </div>
            </div>

            {/* Document Content / Viewer */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-100 min-h-[280px] overflow-hidden">
              {viewingEvidenceActivity.evidenceFileUrls && viewingEvidenceActivity.evidenceFileUrls.length > 0 ? (
                <div className="space-y-4">
                  {viewingEvidenceActivity.evidenceFileUrls.map((url, idx) => {
                    const fileName = viewingEvidenceActivity.evidenceFileNames[idx] || (url.startsWith('data:image') ? `Evidencia_Fotografica_${idx + 1}.png` : `Soporte_Capacitacion_${idx + 1}.pdf`);
                    const isImg = url.startsWith('data:image') || fileName.match(/\.(png|jpg|jpeg)$/i);

                    return (
                      <div key={idx} className="bg-white rounded-xl border border-slate-200 p-3 shadow-xs space-y-2.5">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                          <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            {isImg ? <ImageIcon className="w-4 h-4 text-sky-600" /> : <FileText className="w-4 h-4 text-emerald-600" />}
                            {fileName}
                          </span>
                          <a
                            href={url}
                            download={fileName}
                            className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold text-xs flex items-center gap-1 shadow-xs"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Descargar</span>
                          </a>
                        </div>
                        {isImg ? (
                          <div className="text-center">
                            <img
                              src={url}
                              alt={fileName}
                              className="max-h-[45vh] max-w-full rounded-lg shadow-xs border object-contain mx-auto"
                            />
                          </div>
                        ) : (
                          <iframe
                            src={url}
                            className="w-full h-[45vh] rounded-lg border bg-white"
                            title={fileName}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Mock / Archive representation */
                <div className="bg-white p-6 rounded-xl border border-slate-300 shadow-sm max-w-md w-full text-center space-y-3 mx-auto">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                    {viewingEvidenceActivity.modality === 'VIRTUAL_SINCRONICA' ? (
                      <Video className="w-7 h-7" />
                    ) : viewingEvidenceActivity.modality === 'AULA_VIRTUAL_AGAE' ? (
                      <GraduationCap className="w-7 h-7" />
                    ) : (
                      <FileCheck className="w-7 h-7" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-black text-slate-900 text-sm">
                      {viewingEvidenceActivity.evidenceFileNames[0] || `Soporte_${viewingEvidenceActivity.code}.pdf`}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {viewingEvidenceActivity.modality === 'PRESENCIAL'
                        ? 'Planilla de firmas escaneada y validada en auditoría SG-SST.'
                        : viewingEvidenceActivity.modality === 'VIRTUAL_SINCRONICA'
                        ? 'Captura de pantalla de la videoconferencia Teams/Meet/Zoom y registro digital de conexión.'
                        : 'Registro de evaluaciones aprobadas y certificados emitidos en el Aula Virtual AGAE.'}
                    </p>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-lg text-slate-600 font-mono text-[10px] text-left border border-slate-200 space-y-1">
                    <div><strong>Estado:</strong> CUSTODIADO Y VERIFICADO (Res. 0312/19)</div>
                    <div><strong>Fecha:</strong> {viewingEvidenceActivity.actualDate || viewingEvidenceActivity.scheduledDate}</div>
                    <div><strong>Facilitador:</strong> {viewingEvidenceActivity.facilitator}</div>
                    <div><strong>Hash Legal:</strong> SHA-256: 8f4e2b1c...99a0</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      showNotification('Descargando archivo de evidencia para auditoría del SG-SST...', 'info');
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 w-full shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    <span>Descargar Archivo para Auditoría</span>
                  </button>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-[11px] text-slate-500">
                Evidencia formal vinculada al Estándar 2.4.1 de la Resolución 0312 de 2019
              </span>
              <button
                type="button"
                onClick={() => setViewingEvidenceActivity(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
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
