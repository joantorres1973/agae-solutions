'use client';
import { authHeaders } from '@/lib/auth-token';
import { publicLinkTenantKey } from '@/lib/qr-reports-storage';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import { CopasstTouchSignatureModal } from '@/components/sst/copasst/CopasstTouchSignatureModal';
import { CopasstDocumentEditorModal } from '@/components/sst/copasst/CopasstDocumentEditorModal';
import { CopasstHybridDocumentModal } from '@/components/sst/copasst/CopasstHybridDocumentModal';
import { buildCopasstStructuredDraft, buildHybridDocumentPdf, buildRealDraftSections, exportHybridDocumentToWord, getTemplatesForMechanism } from '@/lib/copasst-word-export';
import { UniversalSignTrigger } from '@/components/common/UniversalSignatureModal';
import { CopasstFunctioningPanel } from '@/components/sst/copasst/CopasstFunctioningPanel';
import { buildCopasstOfficialPdf, CopasstOfficialDocType, getCopasstDocKey } from '@/lib/copasst-pdf-generator';
import {
  CopasstMechanismType,
  CopasstMember,
  CopasstCandidate,
  CopasstMeeting,
  CopasstMeetingCommitment,
  CopasstFindingItem,
  CopasstTrainingCourse,
  VigiaActuation,
  CopasstHybridDocument
} from '@/types/copasst';
import {
  Users,
  Shield,
  ShieldCheck,
  FileText,
  Calendar,
  CheckCircle,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Vote,
  Sparkles,
  Plus,
  Trash2,
  Download,
  Printer,
  Eye,
  Pencil,
  Database,
  Copy,
  Share2,
  Check,
  X,
  ExternalLink,
  PenTool,
  Lock,
  Search,
  Filter,
  ArrowRight,
  TrendingUp,
  Award,
  BookOpen,
  Briefcase,
  AlertCircle,
  ChevronRight,
  UserCheck,
  Send,
  Building,
  RefreshCw,
  Edit3,
  Upload,
  Save,
  CheckSquare,
  Square,
  GraduationCap,
  Paperclip,
  FileCheck
} from 'lucide-react';
import { CompanyDocumentLogo } from '@/components/common/CompanyDocumentLogo';
import { CopasstWorkflowCenter } from './CopasstWorkflowCenter';

// Orden del Día Oficial y Estatutario predeterminado según Decreto 1072/2015 y Resolución 2013/1986
export const STATUTORY_AGENDA_ITEMS = [
  {
    pointNumber: 1,
    title: '1. Verificación del quórum reglamentario y llamado a lista',
    defaultNotes: 'Se constata la asistencia paritaria requerida para deliberar y decidir válidamente conforme a la Resolución 2013 de 1986 y el Decreto 1072 de 2015. Quórum verificado y completo con presencia de delegados de ambas partes.'
  },
  {
    pointNumber: 2,
    title: '2. Lectura, revisión y aprobación del acta anterior',
    defaultNotes: 'Se da lectura al acta de la reunión ordinaria anterior, la cual es aprobada formalmente y sin objeciones por la totalidad de los comisionados.'
  },
  {
    pointNumber: 3,
    title: '3. Seguimiento a compromisos pendientes y plan de trabajo anual',
    defaultNotes: 'Revisión y balance de ejecución de las tareas y compromisos asignados en la sesión previa. Se constata cumplimiento de actividades programadas según el cronograma.'
  },
  {
    pointNumber: 4,
    title: '4. Análisis de estadísticas de accidentalidad, incidentes e incapacidades del periodo',
    defaultNotes: 'La coordinación de SST presenta el consolidado mensual de eventos de salud, primeros auxilios, incidentes de trabajo y tasa de ausentismo del mes anterior.'
  },
  {
    pointNumber: 5,
    title: '5. Informes de inspecciones de seguridad, condiciones inseguras y gestión de EPP',
    defaultNotes: 'Socialización de resultados de las inspecciones planeadas de puestos de trabajo, áreas locativas, equipos contra incendios y uso adecuado de EPP.'
  },
  {
    pointNumber: 6,
    title: '6. Solicitudes de los trabajadores, sugerencias de prevención y nuevos riesgos',
    defaultNotes: 'Revisión de inquietudes formuladas por los trabajadores y evaluación de condiciones de trabajo seguras reportadas en los canales de comunicación interna.'
  },
  {
    pointNumber: 7,
    title: '7. Proposiciones y varios',
    defaultNotes: 'Espacio para temas varios propuestos por los delegados del empleador o de los trabajadores para el fortalecimiento del SG-SST.'
  },
  {
    pointNumber: 8,
    title: '8. Conclusiones, asignación de compromisos y fecha de la próxima sesión ordinaria',
    defaultNotes: 'Asignación formal de compromisos específicos con responsable y fecha límite, y fijación concertada de la fecha y hora de la siguiente reunión ordinaria.'
  }
];

interface CopasstVigiaModuleProps {
  initialTab?: 'DASHBOARD' | 'VIGIA' | 'ELECTION' | 'CONFORMATION' | 'MEETINGS' | 'FINDINGS' | 'TRAININGS' | 'DOCUMENTS';
}

export const CopasstVigiaModule: React.FC<CopasstVigiaModuleProps> = ({ initialTab }) => {
  const {
    organization,
    workers,
    copasstState,
    copasstSyncStatus,
    updateCopasstProcessConfig,
    registerCopasstCandidateFromServer,
    saveCopasstHybridDocument,
    deleteCopasstHybridDocument,
    addCopasstUploadedDocument,
    removeCopasstUploadedDocument,
    setCopasstMechanism,
    updateVigiaProfile,
    addVigiaActuation,
    registerCopasstCandidate,
    castCopasstVote,
    closeCopasstElection,
    reopenCopasstNominations,
    syncCopasstVotesFromServer,
    setEmployerRepresentatives,
    saveCopasstConformationAct,
    saveCopasstInstallationAct,
    addCopasstMeeting,
    updateCopasstMeeting,
    signMeetingMember,
    signMeetingAllMembers,
    uploadScannedMeetingAct,
    updateCopasstDocumentNotes,
    updateCopasstDocumentContent,
    saveCopasstDocumentSignature,
    removeCopasstDocumentSignature,
    toggleCopasstCommitmentStatus,
    createCopasstFinding,
    addCopasstTraining,
    showNotification,
    setActiveTab: setGlobalActiveTab,
    trainingState,
    preventionControlsGlobalState,
    acpmActions
  } = useApp();

  const { defaultSstLeaderNameOnly, defaultLegalRepNameOnly, defaultCopasstRepNameOnly } = useMasterWorkerDefaults();
  const copasstPresidentName = useMemo(() => {
    const pres = copasstState.members.find(m => m.role === 'PRESIDENTE' || m.party === 'EMPLEADOR');
    const w = pres ? workers.find(wk => wk.id === pres.workerId) : undefined;
    return w ? `${w.firstName} ${w.lastName}`.trim() : defaultSstLeaderNameOnly;
  }, [copasstState.members, workers, defaultSstLeaderNameOnly]);
  const copasstSecretaryName = useMemo(() => {
    const sec = copasstState.members.find(m => m.role === 'SECRETARIO' || m.party === 'TRABAJADORES');
    const w = sec ? workers.find(wk => wk.id === sec.workerId) : undefined;
    return w ? `${w.firstName} ${w.lastName}`.trim() : defaultCopasstRepNameOnly;
  }, [copasstState.members, workers, defaultCopasstRepNameOnly]);

  // Subpestañas del módulo (simplificadas)
  const [activeTab, setActiveTab] = useState<
    'DASHBOARD' | 'VIGIA' | 'ELECTION' | 'CONFORMATION' | 'MEETINGS' | 'FINDINGS' | 'TRAININGS' | 'FUNCTIONING' | 'DOCUMENTS'
  >(initialTab || (copasstState.mechanismType === 'VIGIA_SST' ? 'VIGIA' : 'ELECTION'));

  const [touchSigMeetingId, setTouchSigMeetingId] = useState<string | null>(null);
  const [pdfPreviewModal, setPdfPreviewModal] = useState<{ uri: string; fileName: string } | null>(null);
  const [localNominationsClosed, setLocalNominationsClosed] = useState<boolean>(
    Boolean(copasstState.election.nominationsClosed)
  );

  const electionToken = copasstState.election.publicVotingUrlToken || `COPASST-${organization.nit || 'EMP'}`;

  // Solo considerar candidatos que existan en la Base Maestra actual (evita residuos demo)
  const validCandidates = useMemo(() => {
    const workerIds = new Set(workers.map(w => w.id));
    return (copasstState.election.candidates || []).filter(c => workerIds.has(c.workerId));
  }, [copasstState.election.candidates, workers]);

  // Si no hay representantes de los trabajadores elegidos ni candidatos válidos, asegurar que el proceso no quede cerrado
  React.useEffect(() => {
    const hasWorkerReps = copasstState.members.some(m => m.party === 'TRABAJADORES');
    if (!hasWorkerReps && validCandidates.length === 0 && copasstState.election.isClosed) {
      reopenCopasstNominations();
      setLocalNominationsClosed(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workers.length, copasstState.members.length, validCandidates.length, copasstState.election.isClosed]);

  const getNominationUrl = () => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/eleccion-copasst/?nit=${encodeURIComponent(publicLinkTenantKey(organization.nit))}&token=${encodeURIComponent(electionToken)}&comite=copasst&fase=postulacion`;
  };

  const getVotingUrl = () => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/eleccion-copasst/?nit=${encodeURIComponent(publicLinkTenantKey(organization.nit))}&token=${encodeURIComponent(electionToken)}&comite=copasst&fase=votacion`;
  };

  const syncElectionToServer = async (overrides?: { nominationsClosed?: boolean; isVotingOpen?: boolean; isClosed?: boolean }) => {
    if (!organization.nit) return;
    const nomClosed = overrides?.nominationsClosed ?? Boolean(copasstState.election.nominationsClosed ?? localNominationsClosed);
    const closedFlag = overrides?.isClosed ?? Boolean(copasstState.election.isClosed);
    const votingOpen = overrides?.isVotingOpen ?? Boolean(copasstState.election.isVotingOpen || (nomClosed && !closedFlag));
    try {
      const voterCensus = (workers || [])
        .filter(w => w.status === 'ACTIVO')
        .map(w => ({
          id: w.id,
          docNumber: w.docNumber,
          name: `${w.firstName} ${w.lastName}`.trim(),
          role: w.position,
          area: w.area,
          email: w.email || '',
          phone: w.phone || '',
          photoUrl: w.photoUrl || ''
        }));

      const candidatesPayload = validCandidates.map(c => {
        const w = workers.find(wk => wk.id === c.workerId);
        return {
          ...c,
          workerName: w ? `${w.firstName} ${w.lastName}`.trim() : (c.workerName || c.workerId),
          role: w?.position || '',
          area: w?.area || c.area || '',
          photoUrl: w?.photoUrl || ''
        };
      });

      const resp = await fetch('/api/copasst.php?accion=sync_election', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          nit: publicLinkTenantKey(organization.nit),
          token: electionToken,
          committeeType: 'COPASST',
          companyName: organization.name || 'Empresa',
          isVotingOpen: votingOpen,
          isClosed: closedFlag,
          nominationsClosed: nomClosed,
          convocation: {
            periodStart: copasstState.periodStart,
            periodEnd: copasstState.periodEnd,
            convocationDate: copasstState.election.convocationDate,
            nominationStartDate: copasstState.election.nominationStartDate,
            nominationEndDate: copasstState.election.nominationEndDate,
            votingStartDate: copasstState.election.votingStartDate,
            votingEndDate: copasstState.election.votingEndDate
          },
          candidates: candidatesPayload,
          voterCensus
        })
      });
      const data = await resp.json().catch(() => null);
      if (resp.ok && data?.ok && Array.isArray(data.publicNominations)) {
        data.publicNominations.forEach((pub: any) => registerCopasstCandidateFromServer(pub));
      }
    } catch {
      // Silencioso en modo offline
    }
  };

  const pullPublicNominationsFromServer = async (showToast = true) => {
    if (!organization.nit) return;
    try {
      const resp = await fetch(
        `/api/copasst.php?accion=get_admin_sync&nit=${encodeURIComponent(publicLinkTenantKey(organization.nit))}&token=${encodeURIComponent(electionToken)}`,
        { headers: authHeaders() }
      );
      const data = await resp.json();
      if (resp.ok && data.ok && Array.isArray(data.publicNominations)) {
        let added = 0;
        const existingWorkerIds = new Set((copasstState.election.candidates || []).map(c => c.workerId));
        data.publicNominations.forEach((pub: any) => {
          let resolvedWorkerId = pub.workerId;
          if (!resolvedWorkerId && pub.docNumber) {
            const cleanDoc = String(pub.docNumber).replace(/\D/g, '');
            const foundW = workers.find(w => String(w.docNumber || '').replace(/\D/g, '') === cleanDoc);
            if (foundW) resolvedWorkerId = foundW.id;
          }
          if (resolvedWorkerId && !existingWorkerIds.has(resolvedWorkerId)) {
            registerCopasstCandidateFromServer({ ...pub, workerId: resolvedWorkerId });
            existingWorkerIds.add(resolvedWorkerId);
            added++;
          }
        });
        syncCopasstVotesFromServer({
          voteCounts: data.voteCounts,
          voteCountsByWorkerId: data.voteCountsByWorkerId,
          voterAuditLog: data.voterAuditLog
        });
        if (showToast) {
          const totalVotes = (data.voterAuditLog || []).length;
          showNotification(
            added > 0
              ? `Se sincronizaron ${added} nueva(s) postulación(es) y ${totalVotes} voto(s) del servidor.`
              : `Postulaciones y ${totalVotes} voto(s) sincronizados con el servidor.`,
            'success'
          );
        }
      }
    } catch {
      if (showToast) showNotification('No se pudo consultar el servidor electoral.', 'warning');
    }
  };

  const shareCopasstLinkWhatsApp = async (fase: 'postulacion' | 'votacion') => {
    if (fase === 'postulacion') {
      reopenCopasstNominations();
      setLocalNominationsClosed(false);
    } else {
      updateCopasstProcessConfig({ nominationsClosed: true, isVotingOpen: true });
      setLocalNominationsClosed(true);
    }
    await syncElectionToServer(
      fase === 'votacion'
        ? { nominationsClosed: true, isVotingOpen: true, isClosed: false }
        : { nominationsClosed: false, isVotingOpen: false, isClosed: false }
    );
    const url = fase === 'postulacion' ? getNominationUrl() : getVotingUrl();
    const msg =
      fase === 'postulacion'
        ? `Hola equipo de ${organization.name || 'la empresa'}. Ya están abiertas las postulaciones para elegir a los Representantes de los Trabajadores ante el COPASST. Ingresa al siguiente enlace y postúlate con tu número de cédula:\n${url}`
        : `Hola equipo de ${organization.name || 'la empresa'}. Ya están abiertas las votaciones para elegir a los Representantes de los Trabajadores ante el COPASST. Ingresa al enlace con tu número de cédula para votar:\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  React.useEffect(() => {
    if (activeTab === 'ELECTION' || activeTab === 'CONFORMATION') {
      (async () => {
        await pullPublicNominationsFromServer(false);
        await syncElectionToServer();
      })();
      const interval = setInterval(() => {
        pullPublicNominationsFromServer(false);
      }, 8000);
      const onFocus = () => pullPublicNominationsFromServer(false);
      window.addEventListener('focus', onFocus);
      return () => {
        clearInterval(interval);
        window.removeEventListener('focus', onFocus);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, organization.nit, workers.length]);

  // En Vigía SST nunca mostrar pestañas electorales
  React.useEffect(() => {
    if (copasstState.mechanismType === 'VIGIA_SST' && (activeTab === 'ELECTION' || activeTab === 'CONFORMATION')) {
      setActiveTab('VIGIA');
    }
  }, [copasstState.mechanismType, activeTab]);

  // Sincronizar subpestaña si viene desde fuera (ej: Estándar 1.1.7 hacia TRAININGS)
  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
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
        if (data.code === 'FT-SGSST-COP-004' || (data.sstSub === 'COMMITTEES' && data.subView === 'CONFORMATION')) {
          setActiveTab('CONFORMATION');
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

  // Estados de modales y formularios
  const [isCandidateModalOpen, setIsCandidateModalOpen] = useState(false);
  const [isVoteModalOpen, setIsVoteModalOpen] = useState(false);
  const [isMeetingModalOpen, setIsMeetingModalOpen] = useState(false);
  const [isFindingModalOpen, setIsFindingModalOpen] = useState(false);
  const [isTrainingModalOpen, setIsTrainingModalOpen] = useState(false);
  const [isActuationModalOpen, setIsActuationModalOpen] = useState(false);
  const [isEmployerModalOpen, setIsEmployerModalOpen] = useState(false);

  // Vista de documento a imprimir/previsualizar
  const [selectedDocumentToView, setSelectedDocumentToView] = useState<
    'CONFORMATION' | 'INSTALLATION' | 'ELECTION_RESULTS' | 'VIGIA_DESIGNATION' | 'MEETING_ACT' | null
  >(null);
  const [selectedMeetingForDoc, setSelectedMeetingForDoc] = useState<CopasstMeeting | null>(null);
  const [hybridModalDoc, setHybridModalDoc] = useState<CopasstHybridDocument | null>(null);
  const [isProcessConfigOpen, setIsProcessConfigOpen] = useState(false);
  const [linkMode, setLinkMode] = useState<'postulacion' | 'votacion'>('postulacion');
  const [cfgPeriodStart, setCfgPeriodStart] = useState(copasstState.periodStart || '');
  const [cfgPeriodEnd, setCfgPeriodEnd] = useState(copasstState.periodEnd || '');
  const [cfgConvDate, setCfgConvDate] = useState(copasstState.election.convocationDate || '');
  const [cfgNomStart, setCfgNomStart] = useState(copasstState.election.nominationStartDate || '');
  const [cfgNomEnd, setCfgNomEnd] = useState(copasstState.election.nominationEndDate || '');
  const [cfgVoteStart, setCfgVoteStart] = useState(copasstState.election.votingStartDate || '');
  const [cfgVoteEnd, setCfgVoteEnd] = useState(copasstState.election.votingEndDate || '');
  const [cfgScrutinyDate, setCfgScrutinyDate] = useState(copasstState.election.scrutinyDate || '');
  const processFileInputRef = React.useRef<HTMLInputElement>(null);
  const [editingDocModal, setEditingDocModal] = useState<{
    docType: CopasstOfficialDocType;
    meeting?: CopasstMeeting | null;
  } | null>(null);

  // Modo edición de actas y documentos oficiales (Requisito legal: totalmente editable)
  const [isEditingDoc, setIsEditingDoc] = useState(false);
  const [editableDocText, setEditableDocText] = useState('');
  const [editableMeetingDiscussion, setEditableMeetingDiscussion] = useState('');
  const [editableMeetingCustomObs, setEditableMeetingCustomObs] = useState('');
  const [editableMeetingRecommendations, setEditableMeetingRecommendations] = useState('');
  const [editableMeetingDecisions, setEditableMeetingDecisions] = useState('');

  // Formulario de votación pública secreta
  const [voterDocInput, setVoterDocInput] = useState('');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>('');

  // Formulario de nuevo candidato
  const [newCandidateWorkerId, setNewCandidateWorkerId] = useState('');
  const [newCandidateProposal, setNewCandidateProposal] = useState('');

  // Formulario de representantes del empleador
  const [employerPrincipalId, setEmployerPrincipalId] = useState(copasstState.members.find(m => m.party === 'EMPLEADOR' && m.role === 'PRESIDENTE')?.workerId || '');
  const [employerSuplenteId, setEmployerSuplenteId] = useState(copasstState.members.find(m => m.party === 'EMPLEADOR' && m.role === 'SUPLENTE')?.workerId || '');

  // Formulario de nueva reunión ordinaria con Orden del Día Predeterminado y Estructurado
  const [newMeetingDate, setNewMeetingDate] = useState(new Date().toISOString().substring(0, 10));
  const [newMeetingTime, setNewMeetingTime] = useState('09:00 AM');
  const [newMeetingModality, setNewMeetingModality] = useState<'PRESENCIAL' | 'VIRTUAL' | 'HIBRIDA'>('PRESENCIAL');
  const [newMeetingLocation, setNewMeetingLocation] = useState('Sala de Juntas Principal Fontibón');
  const [newMeetingDiscussion, setNewMeetingDiscussion] = useState('');
  const [newMeetingAttendees, setNewMeetingAttendees] = useState<string[]>(copasstState.members.map(m => m.workerId));
  const [newMeetingAbsenteesJustified, setNewMeetingAbsenteesJustified] = useState('');
  const [meetingAgendaItems, setMeetingAgendaItems] = useState(STATUTORY_AGENDA_ITEMS.map(item => ({
    pointNumber: item.pointNumber,
    title: item.title,
    notes: item.defaultNotes
  })));
  const [activeAgendaPoint, setActiveAgendaPoint] = useState(1);
  const [newMeetingCustomObservations, setNewMeetingCustomObservations] = useState('');
  const [newMeetingRecommendations, setNewMeetingRecommendations] = useState('');
  const [newMeetingDecisions, setNewMeetingDecisions] = useState('');

  // Compromisos temporales para la reunión
  const [newCommitmentDesc, setNewCommitmentDesc] = useState('');
  const [newCommitmentRespId, setNewCommitmentRespId] = useState('');
  const [newCommitmentDueDate, setNewCommitmentDueDate] = useState('');
  const [tempCommitments, setTempCommitments] = useState<{ desc: string; respId: string; respName: string; dueDate: string }[]>([]);

  // Formulario de hallazgo
  const [newFindingDesc, setNewFindingDesc] = useState('');
  const [newFindingClass, setNewFindingClass] = useState<CopasstFindingItem['classification']>('CONDICION_INSEGURA');
  const [newFindingArea, setNewFindingArea] = useState('Almacenamiento y Bodega');
  const [newFindingHazard, setNewFindingHazard] = useState('Condiciones de Seguridad / Locativo');
  const [newFindingAction, setNewFindingAction] = useState('');
  const [sendFindingToAcpm, setSendFindingToAcpm] = useState(true);

  // Formulario de capacitación con carga real de evidencia (Estándar 1.1.7)
  const [newTrainingTopic, setNewTrainingTopic] = useState('Investigación de Accidentes de Trabajo según Resolución 1401 de 2007');
  const [newTrainingEntity, setNewTrainingEntity] = useState('ARL Sura Consultoría Especializada');
  const [newTrainingDate, setNewTrainingDate] = useState(new Date().toISOString().substring(0, 10));
  const [newTrainingHours, setNewTrainingHours] = useState(4);
  const [newTrainingAttendees, setNewTrainingAttendees] = useState<string[]>(copasstState.members.map(m => m.workerId));
  const [newTrainingNotes, setNewTrainingNotes] = useState('');
  const [newTrainingEvidenceFile, setNewTrainingEvidenceFile] = useState<{
    name: string;
    size: string;
    base64: string;
    type: string;
  } | null>(null);
  const trainingFileInputRef = React.useRef<HTMLInputElement>(null);

  // Custodia de acta física escaneada
  const scannedActFileInputRef = React.useRef<HTMLInputElement>(null);
  const [scannedActTargetMeetingId, setScannedActTargetMeetingId] = useState<string | null>(null);

  // Formulario de actuación del vigía
  const [newActuationType, setNewActuationType] = useState<VigiaActuation['type']>('INSPECCION');
  const [newActuationDesc, setNewActuationDesc] = useState('');
  const [newActuationFinding, setNewActuationFinding] = useState('');
  const [sendActuationToAcpm, setSendActuationToAcpm] = useState(true);

  // Asistente IA
  const [aiPromptLoading, setAiPromptLoading] = useState(false);
  const [aiGeneratedText, setAiGeneratedText] = useState<string | null>(null);

  // Determinación automática del mecanismo normativo
  const activeWorkersCount = workers.filter(w => w.status !== 'INACTIVO').length;
  const effectiveWorkerCount = activeWorkersCount > 0 ? activeWorkersCount : (organization.employeeCount || 0);
  const isVigiaRecommended = effectiveWorkerCount < 10;
  const isCurrentVigia = copasstState.mechanismType === 'VIGIA_SST';
  const legalQuotaLabel =
    effectiveWorkerCount < 10
      ? 'Vigía SST (1 integrante, < 10 trabajadores)'
      : effectiveWorkerCount <= 49
        ? 'COPASST 1 principal + 1 suplente por parte (4 integrantes, 10–49 trabajadores)'
        : effectiveWorkerCount <= 499
          ? 'COPASST 2 principales + 2 suplentes por parte (8 integrantes, 50–499 trabajadores)'
          : effectiveWorkerCount <= 999
            ? 'COPASST 3 principales + 3 suplentes por parte (12 integrantes, 500–999 trabajadores)'
            : 'COPASST 4 principales + 4 suplentes por parte (16 integrantes, ≥ 1000 trabajadores)';

  const buildPdfForDoc = (
    docType: CopasstOfficialDocType,
    meeting?: CopasstMeeting | null,
    signatureMode: 'DIGITAL_BOARD' | 'MANUAL_PRINT' = 'DIGITAL_BOARD'
  ) => {
    const copasstTrainings = (trainingState?.planActivities || []).filter(t =>
      /copasst|vigia|vigía|comite|comité|1\.1\.7|paritario/i.test(t.topic || '')
    );
    const copasstAcpm = (acpmActions || [])
      .map(a => ({
        id: a.id,
        code: a.code,
        description: a.correctiveAction || a.originEntityTitle || '',
        source: a.originModule || '',
        responsibleName: a.responsibleName,
        status: a.status,
        dueDate: a.dueDate
      }))
      .filter(a => /copasst|vigia|vigía|comite|comité|inspeccion|inspección/i.test(`${a.source} ${a.description}`));
    return buildCopasstOfficialPdf({
      docType,
      organization: { name: organization.name, nit: organization.nit, logo: organization.logoUrl },
      copasstState,
      workers,
      meeting,
      signatureMode,
      annualData: {
        trainings: copasstTrainings,
        inspections: preventionControlsGlobalState?.safetyInspections || [],
        acpmActions: copasstAcpm
      }
    });
  };

  const handlePreviewOfficialPdf = (
    docType: CopasstOfficialDocType,
    meeting?: CopasstMeeting | null,
    signatureMode: 'DIGITAL_BOARD' | 'MANUAL_PRINT' = 'DIGITAL_BOARD'
  ) => {
    const res = buildPdfForDoc(docType, meeting, signatureMode);
    setPdfPreviewModal({ uri: res.dataUri, fileName: res.fileName });
  };

  const handleDownloadOfficialPdf = (
    docType: CopasstOfficialDocType,
    meeting?: CopasstMeeting | null,
    signatureMode: 'DIGITAL_BOARD' | 'MANUAL_PRINT' = 'DIGITAL_BOARD'
  ) => {
    const res = buildPdfForDoc(docType, meeting, signatureMode);
    res.doc.save(res.fileName);
    showNotification(`Documento generado: ${res.fileName}`, 'success');
  };

  // Cálculos de indicadores para el dashboard
  const stats = useMemo(() => {
    const totalCommitments = copasstState.commitments.length;
    const closedCommitments = copasstState.commitments.filter(c => c.status === 'CUMPLIDO').length;
    const pendingCommitments = copasstState.commitments.filter(c => c.status === 'PENDIENTE' || c.status === 'EN_PROCESO').length;
    const overdueCommitments = copasstState.commitments.filter(c => c.status === 'VENCIDO').length;
    const commitmentCompliance = totalCommitments > 0 ? Math.round((closedCommitments / totalCommitments) * 100) : 100;

    const meetingsCount = copasstState.meetings.length;
    const trainingsCount = copasstState.trainings.length;
    const findingsCount = copasstState.findings.length;
    const acpmLinkedCount = copasstState.findings.filter(f => f.sentToAcpm).length;

    return {
      totalCommitments,
      closedCommitments,
      pendingCommitments,
      overdueCommitments,
      commitmentCompliance,
      meetingsCount,
      trainingsCount,
      findingsCount,
      acpmLinkedCount
    };
  }, [copasstState]);

  // Manejador del voto
  const handleCastVote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voterDocInput.trim()) {
      showNotification('Ingrese su número de documento de identidad', 'warning');
      return;
    }
    if (!selectedCandidateId) {
      showNotification('Seleccione un candidato por el cual votar', 'warning');
      return;
    }

    const result = castCopasstVote(voterDocInput.trim(), selectedCandidateId);
    if (result.success) {
      showNotification(result.message, 'success');
      setVoterDocInput('');
      setSelectedCandidateId('');
      setIsVoteModalOpen(false);
    } else {
      showNotification(result.message, 'warning');
    }
  };

  // Manejador de agregar candidato
  const handleAddCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCandidateWorkerId) {
      showNotification('Seleccione un trabajador de la Base Maestra', 'warning');
      return;
    }
    registerCopasstCandidate(newCandidateWorkerId, newCandidateProposal);
    setNewCandidateWorkerId('');
    setNewCandidateProposal('');
    setIsCandidateModalOpen(false);
  };

  // Manejador de guardar representantes del empleador
  const handleSaveEmployerReps = (e: React.FormEvent) => {
    e.preventDefault();
    if (!employerPrincipalId) {
      showNotification('Seleccione al representante principal del empleador (Presidente)', 'warning');
      return;
    }
    setEmployerRepresentatives(employerPrincipalId, employerSuplenteId || undefined);
    setIsEmployerModalOpen(false);
  };

  // Asistente IA para sugerir compromisos de reunión
  const handleGenerateAiCommitments = () => {
    setAiPromptLoading(true);
    setTimeout(() => {
      const suggestions = [
        '1. Gestionar con mantenimiento la instalación de señalización fotoluminiscente en salidas de emergencia.',
        '2. Coordinar con la ARL la fecha del taller de prevención de riesgo psicosocial y pausas activas.',
        '3. Revisar el estado de carga de extintores del área de almacenamiento y actualizar la tarjeta de inspección.',
        '4. Socializar con conductores el protocolo seguro de cargue y amarre de mercancías pesadas.'
      ].join('\n');
      setAiGeneratedText(suggestions);
      setAiPromptLoading(false);
      showNotification('Sugerencias de compromisos generadas por el Asistente IA de AGAE', 'info');
    }, 800);
  };

  // Sincronizar estados de edición cuando cambia el documento seleccionado
  React.useEffect(() => {
    if (selectedMeetingForDoc) {
      setEditableMeetingDiscussion(selectedMeetingForDoc.discussionSummary || '');
      setEditableMeetingCustomObs(selectedMeetingForDoc.customObservations || '');
      setEditableMeetingRecommendations((selectedMeetingForDoc.recommendations || []).join('\n'));
      setEditableMeetingDecisions((selectedMeetingForDoc.decisions || []).join('\n'));
    }
  }, [selectedMeetingForDoc]);

  React.useEffect(() => {
    if (selectedDocumentToView === 'CONFORMATION') {
      setEditableDocText(copasstState.conformationActNotes || '');
    } else if (selectedDocumentToView === 'INSTALLATION') {
      setEditableDocText(copasstState.installationActNotes || '');
    } else if (selectedDocumentToView === 'ELECTION_RESULTS') {
      setEditableDocText(copasstState.electionActNotes || '');
    } else if (selectedDocumentToView === 'VIGIA_DESIGNATION') {
      setEditableDocText(copasstState.vigiaDesignationNotes || '');
    }
  }, [selectedDocumentToView, copasstState]);

  // Manejador de nueva reunión ordinaria con Orden del Día Predeterminado y Firmas de Todo el COPASST
  const handleSaveMeeting = (e: React.FormEvent) => {
    e.preventDefault();

    const meetingCommitments: Omit<CopasstMeetingCommitment, 'id' | 'meetingId'>[] = tempCommitments.map(c => ({
      description: c.desc,
      responsibleWorkerId: c.respId,
      responsibleName: c.respName,
      dueDate: c.dueDate,
      status: 'PENDIENTE'
    }));

    // Inicializar firmas para TODOS los miembros del comité
    const allMembersSignatures = copasstState.members.map(member => {
      const w = workers.find(wrk => wrk.id === member.workerId);
      const isPresident = member.role === 'PRESIDENTE';
      return {
        workerId: member.workerId,
        memberName: w ? `${w.firstName} ${w.lastName}` : 'Miembro COPASST',
        role: member.role,
        party: member.party,
        docNumber: w ? `${w.docType} ${w.docNumber}` : undefined,
        signed: isPresident,
        signedAt: isPresident ? new Date().toISOString().replace('T', ' ').substring(0, 19) : undefined,
        signatureToken: isPresident ? `SIG-COP-${member.workerId.slice(-4)}-${Date.now().toString(36).toUpperCase()}` : undefined
      };
    });

    const parsedRecommendations = newMeetingRecommendations.trim()
      ? newMeetingRecommendations.split('\n').filter(r => r.trim().length > 0)
      : [
        'Mantener actualizadas las listas de chequeo de inspecciones locativas.',
        'Hacer seguimiento al cierre de las acciones correctivas pendientes en la Matriz ACPM.'
      ];

    const parsedDecisions = newMeetingDecisions.trim()
      ? newMeetingDecisions.split('\n').filter(d => d.trim().length > 0)
      : [
        'Aprobar el informe de actividades y programar la siguiente sesión ordinaria para dentro de 30 días.'
      ];

    // Síntesis del desarrollo: si se ingresó texto general, se usa; de lo contrario, se concatenan los 8 puntos
    const finalDiscussion = newMeetingDiscussion.trim()
      ? newMeetingDiscussion
      : meetingAgendaItems.map(item => `[${item.title}]\n${item.notes}`).join('\n\n');

    const createdMeeting = addCopasstMeeting({
      meetingNumber: copasstState.meetings.length + 1,
      date: newMeetingDate,
      time: newMeetingTime,
      modality: newMeetingModality,
      locationOrLink: newMeetingLocation,
      attendeesWorkerIds: newMeetingAttendees,
      absenteesWorkerIds: copasstState.members.filter(m => !newMeetingAttendees.includes(m.workerId)).map(m => m.workerId),
      agendaTopics: meetingAgendaItems.map(item => item.title),
      agendaDetails: meetingAgendaItems.map(item => ({
        pointNumber: item.pointNumber,
        title: item.title,
        discussionNotes: item.notes
      })),
      discussionSummary: finalDiscussion,
      recommendations: parsedRecommendations,
      decisions: parsedDecisions,
      customObservations: newMeetingCustomObservations || undefined,
      commitments: meetingCommitments as any,
      membersSignatures: allMembersSignatures,
      signedByPresident: true,
      signedBySecretary: false,
      isClosed: false,
      evidenceIds: []
    });

    const selectedAttendeesList = newMeetingAttendees
      .map(id => workers.find(w => w.id === id))
      .filter((w): w is NonNullable<typeof w> => Boolean(w));

    const recipientsWithEmail = selectedAttendeesList
      .filter(w => Boolean(w.email && w.email.trim()))
      .map(w => ({
        name: `${w.firstName} ${w.lastName}`.trim(),
        email: w.email!.trim()
      }));

    const missingEmailCount = selectedAttendeesList.length - recipientsWithEmail.length;

    if (recipientsWithEmail.length > 0) {
      void fetch('/api/auth-email.php?accion=notificar_reunion_copasst', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          companyName: organization?.name || 'AGAE Solutions',
          date: newMeetingDate,
          time: newMeetingTime,
          modality: newMeetingModality,
          locationOrLink: newMeetingLocation,
          recipients: recipientsWithEmail
        })
      })
        .then(async (res) => {
          const data = await res.json().catch(() => null);
          if (res.ok && data?.ok) {
            const sentCount = Number(data.sentCount ?? recipientsWithEmail.length);
            const extra = missingEmailCount > 0
              ? ` (${missingEmailCount} sin correo en Base Maestra)`
              : '';
            if (sentCount > 0) {
              showNotification(
                `Reunión guardada y recordatorio enviado por correo a ${sentCount} asistente(s)${extra}.`,
                'success'
              );
            } else {
              showNotification(
                `Reunión guardada, pero no se pudo enviar el correo a los asistentes.`,
                'warning'
              );
            }
          } else {
            showNotification(
              data?.error || 'Reunión guardada, pero ocurrió un error al enviar los correos de citación.',
              'warning'
            );
          }
        })
        .catch(() => {
          showNotification(
            'Reunión guardada, pero no fue posible conectar con el servidor de correo.',
            'warning'
          );
        });
    } else if (newMeetingAttendees.length > 0) {
      showNotification(
        'Reunión guardada. Los asistentes seleccionados no tienen correo registrado en la Base Maestra.',
        'info'
      );
    }

    setTempCommitments([]);
    setNewMeetingDiscussion('');
    setNewMeetingCustomObservations('');
    setNewMeetingRecommendations('');
    setNewMeetingDecisions('');
    setIsMeetingModalOpen(false);
  };

  // Manejador de carga de archivo real de evidencia para capacitaciones
  const handleTrainingFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const sizeInKb = (file.size / 1024).toFixed(1);
    const sizeStr = file.size > 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : `${sizeInKb} KB`;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setNewTrainingEvidenceFile({
        name: file.name,
        size: sizeStr,
        base64,
        type: file.type.includes('pdf') ? 'PDF' : file.type.includes('image') ? 'IMAGEN' : 'DOCUMENTO'
      });
      showNotification(`Evidencia "${file.name}" cargada para la capacitación`, 'success');
    };
    reader.readAsDataURL(file);
  };

  // Manejador de carga de acta física escaneada firmada (Custodia Digital)
  const handleScannedActUpload = (meetingId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const sizeInKb = (file.size / 1024).toFixed(1);
    const sizeStr = file.size > 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : `${sizeInKb} KB`;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      uploadScannedMeetingAct(meetingId, {
        fileName: file.name,
        fileBase64: base64,
        fileSize: sizeStr
      });
      if (selectedMeetingForDoc && selectedMeetingForDoc.id === meetingId) {
        setSelectedMeetingForDoc(prev => prev ? {
          ...prev,
          scannedSignedActFileName: file.name,
          scannedSignedActUrl: base64,
          scannedSignedActFileSize: sizeStr,
          scannedSignedActUploadedAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
          isClosed: true
        } : null);
      }
    };
    reader.readAsDataURL(file);
  };

  // Guardar cambios editados en las actas (Líder SST / COPASST)
  const handleSaveDocEdits = () => {
    if (selectedDocumentToView === 'MEETING_ACT' && selectedMeetingForDoc) {
      const recs = editableMeetingRecommendations.split('\n').filter(r => r.trim().length > 0);
      const decs = editableMeetingDecisions.split('\n').filter(d => d.trim().length > 0);
      updateCopasstMeeting(selectedMeetingForDoc.id, {
        discussionSummary: editableMeetingDiscussion,
        customObservations: editableMeetingCustomObs,
        recommendations: recs.length > 0 ? recs : selectedMeetingForDoc.recommendations,
        decisions: decs.length > 0 ? decs : selectedMeetingForDoc.decisions
      });
      setSelectedMeetingForDoc(prev => prev ? {
        ...prev,
        discussionSummary: editableMeetingDiscussion,
        customObservations: editableMeetingCustomObs,
        recommendations: recs.length > 0 ? recs : prev.recommendations,
        decisions: decs.length > 0 ? decs : prev.decisions
      } : null);
      setIsEditingDoc(false);
      showNotification('Modificaciones del acta de reunión guardadas exitosamente', 'success');
    } else if (selectedDocumentToView === 'CONFORMATION') {
      updateCopasstDocumentNotes('CONFORMATION', editableDocText);
      setIsEditingDoc(false);
    } else if (selectedDocumentToView === 'INSTALLATION') {
      updateCopasstDocumentNotes('INSTALLATION', editableDocText);
      setIsEditingDoc(false);
    } else if (selectedDocumentToView === 'ELECTION_RESULTS') {
      updateCopasstDocumentNotes('ELECTION', editableDocText);
      setIsEditingDoc(false);
    } else if (selectedDocumentToView === 'VIGIA_DESIGNATION') {
      updateCopasstDocumentNotes('VIGIA', editableDocText);
      setIsEditingDoc(false);
    }
  };

  // Manejador de nuevo hallazgo
  const handleSaveFinding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFindingDesc.trim()) {
      showNotification('Ingrese la descripción del hallazgo', 'warning');
      return;
    }

    createCopasstFinding({
      sourceType: isCurrentVigia ? 'VIGIA_ACTUACION' : 'COPASST_REUNION',
      sourceRef: isCurrentVigia ? 'Actuación de Vigilancia SST' : `Sesión Ordinaria COPASST (${new Date().toLocaleDateString('es-CO')})`,
      date: new Date().toISOString().substring(0, 10),
      classification: newFindingClass,
      description: newFindingDesc,
      processName: 'Operaciones y Logística',
      areaName: newFindingArea,
      legalRequirementRef: 'Decreto 1072 de 2015 Art. 2.2.4.6.15',
      hazardRiskRef: newFindingHazard,
      proposedAction: newFindingAction || 'Implementar control correctivo inmediato y verificar eficacia.'
    }, sendFindingToAcpm);

    setNewFindingDesc('');
    setNewFindingAction('');
    setIsFindingModalOpen(false);
  };

  // Manejador de nueva capacitación con soporte digital real
  const handleSaveTraining = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrainingTopic.trim()) {
      showNotification('Ingrese el tema de la capacitación', 'warning');
      return;
    }

    addCopasstTraining({
      topic: newTrainingTopic,
      entityOrTrainer: newTrainingEntity,
      date: newTrainingDate,
      durationHours: newTrainingHours,
      attendedWorkerIds: newTrainingAttendees,
      evidenceFileName: newTrainingEvidenceFile?.name,
      evidenceFileBase64: newTrainingEvidenceFile?.base64,
      evidenceFileSize: newTrainingEvidenceFile?.size,
      evidenceFileType: newTrainingEvidenceFile?.type,
      notes: newTrainingNotes || undefined,
      status: 'EJECUTADA'
    });

    setNewTrainingEvidenceFile(null);
    setNewTrainingNotes('');
    setIsTrainingModalOpen(false);
  };

  // Manejador de actuación del vigía
  const handleSaveActuation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActuationDesc.trim()) {
      showNotification('Ingrese la descripción de la actuación', 'warning');
      return;
    }

    addVigiaActuation({
      date: new Date().toISOString().substring(0, 10),
      type: newActuationType,
      description: newActuationDesc,
      findingAssociated: newActuationFinding || undefined,
      status: 'EN_PROCESO',
      sentToAcpm: sendActuationToAcpm && !!newActuationFinding
    });

    setNewActuationDesc('');
    setNewActuationFinding('');
    setIsActuationModalOpen(false);
  };

  return (
    <div className="space-y-4 animate-in fade-in">

      {/* 1. Encabezado Corporativo AGAE — COPASST / Vigía SST */}
      <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">
              {isCurrentVigia ? 'Vigía de Seguridad y Salud en el Trabajo (Vigía SST)' : 'Comité Paritario de SST (COPASST)'}
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Gestión del mecanismo de participación de los trabajadores en Seguridad y Salud en el Trabajo.
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px]">
              <span className="px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                Estándares 1.1.6 y 1.1.7 • Res. 0312 de 2019
              </span>
              <span className="px-2 py-0.5 rounded-full font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                Período {copasstState.periodStart.substring(0, 4)} – {copasstState.periodEnd.substring(0, 4)} ({copasstState.periodYears || 2} años)
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
            <Users className="w-5 h-5 text-emerald-700" />
            <div>
              <div className="text-[10px] font-bold text-slate-500 uppercase">Trabajadores activos</div>
              <div className="text-lg font-black text-slate-900 leading-none">{effectiveWorkerCount}</div>
            </div>
          </div>

          <div className="px-4 py-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1">
            <div className="text-[10px] font-bold text-slate-600 uppercase">Mecanismo aplicado</div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCopasstMechanism('VIGIA_SST');
                  setActiveTab('VIGIA');
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${isCurrentVigia ? 'bg-emerald-700 text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200'}`}
              >
                Vigía SST {isCurrentVigia ? '✓' : ''}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCopasstMechanism('COPASST');
                  if (activeTab === 'VIGIA') setActiveTab('ELECTION');
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${!isCurrentVigia ? 'bg-emerald-700 text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200'}`}
              >
                COPASST {!isCurrentVigia ? '✓' : ''}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Navegación por Etapas */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-1.5 flex items-center gap-1.5 overflow-x-auto text-xs font-semibold">
        {isCurrentVigia ? (
          <button
            type="button"
            onClick={() => setActiveTab('VIGIA')}
            className={`px-4 py-2 rounded-lg flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${activeTab === 'VIGIA'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Designación y Actuaciones del Vigía</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('ELECTION')}
              className={`px-4 py-2 rounded-lg flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${activeTab === 'ELECTION'
                ? 'bg-indigo-950 text-white font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
            >
              <Vote className="w-3.5 h-3.5" />
              <span>Proceso Electoral</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20 font-bold">
                {validCandidates.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('CONFORMATION')}
              className={`px-4 py-2 rounded-lg flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${activeTab === 'CONFORMATION'
                ? 'bg-indigo-950 text-white font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Conformación</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20 font-bold">
                {copasstState.members.length}
              </span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => setActiveTab('MEETINGS')}
          className={`px-4 py-2 rounded-lg flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${activeTab === 'MEETINGS'
            ? 'bg-indigo-950 text-white font-bold shadow-xs'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Reuniones y Actas</span>
          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20 font-bold">
            {copasstState.meetings.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('FUNCTIONING')}
          className={`px-4 py-2 rounded-lg flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${activeTab === 'FUNCTIONING'
            ? 'bg-indigo-950 text-white font-bold shadow-xs'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Funcionamiento</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('DOCUMENTS')}
          className={`px-4 py-2 rounded-lg flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${activeTab === 'DOCUMENTS'
            ? 'bg-indigo-950 text-white font-bold shadow-xs'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Documentos</span>
        </button>
      </div>

      {activeTab === 'FUNCTIONING' && (
        <CopasstFunctioningPanel
          copasstState={copasstState}
          workers={workers}
          trainings={trainingState?.planActivities || []}
          inspectionsCount={(preventionControlsGlobalState?.safetyInspections || []).length}
          acpmActions={(acpmActions || []).map(a => ({
            id: a.id,
            code: a.code,
            description: a.correctiveAction || a.originEntityTitle || '',
            source: a.originModule || '',
            responsibleName: a.responsibleName,
            status: a.status
          }))}
          onOpenTrainingsModule={() => setGlobalActiveTab('training')}
          onOpenAcpmModule={() => setGlobalActiveTab('acpm')}
          onPreviewAnnualReport={() => handlePreviewOfficialPdf('ANNUAL_REPORT')}
          onDownloadAnnualReport={() => handleDownloadOfficialPdf('ANNUAL_REPORT')}
        />
      )}

      {/* ============================================================== */}
      {/* PESTAÑA 1: DASHBOARD 360° & INDICADORES DE GESTIÓN */}
      {/* ============================================================== */}
      {activeTab === 'DASHBOARD' && (
        <div className="space-y-4">

          {/* Tarjetas de Métricas Clave */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs space-y-1">
              <div className="text-[10px] uppercase font-bold text-slate-500 flex items-center justify-between">
                <span>Sesiones Realizadas</span>
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
              </div>
              <div className="text-xl sm:text-2xl font-bold text-slate-900">
                {stats.meetingsCount} <span className="text-xs font-normal text-slate-500">ordinarias</span>
              </div>
              <div className="text-[10px] text-emerald-700 font-medium">
                Periodicidad: Mensual obligatoria
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs space-y-1">
              <div className="text-[10px] uppercase font-bold text-slate-500 flex items-center justify-between">
                <span>Eficacia Compromisos</span>
                <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
              </div>
              <div className="text-xl sm:text-2xl font-bold text-slate-900">
                {stats.commitmentCompliance}%
              </div>
              <div className="text-[10px] text-slate-600">
                {stats.closedCommitments} cerrados de {stats.totalCommitments} totales
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs space-y-1">
              <div className="text-[10px] uppercase font-bold text-slate-500 flex items-center justify-between">
                <span>Hallazgos a ACPM</span>
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              </div>
              <div className="text-xl sm:text-2xl font-bold text-slate-900">
                {stats.acpmLinkedCount} <span className="text-xs font-normal text-slate-500">acciones</span>
              </div>
              <div className="text-[10px] text-amber-700 font-medium">
                Trazabilidad 100% articulada
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs space-y-1">
              <div className="text-[10px] uppercase font-bold text-slate-500 flex items-center justify-between">
                <span>Capacitación Comité</span>
                <Award className="w-3.5 h-3.5 text-purple-600" />
              </div>
              <div className="text-xl sm:text-2xl font-bold text-slate-900">
                {stats.trainingsCount} <span className="text-xs font-normal text-slate-500">cursos</span>
              </div>
              <div className="text-[10px] text-purple-700 font-medium">
                Estándar 1.1.7 al día
              </div>
            </div>
          </div>

          {/* Estado de conformación y miembros activos */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

            {/* Columna Izquierda: Integrantes Actuales */}
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-emerald-600" />
                    {isCurrentVigia ? 'Vigía de SST Designado' : 'Integrantes Activos del COPASST'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Consumido directamente de la Base Maestra de Trabajadores sin doble digitación.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab(isCurrentVigia ? 'VIGIA' : 'CONFORMATION')}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                >
                  <span>Gestionar</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>

              {isCurrentVigia ? (
                // Vista de integrante Vigía
                (() => {
                  const vigiaWorker = workers.find(w => w.id === copasstState.vigiaProfile?.workerId);
                  if (!vigiaWorker) return null;
                  return (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={vigiaWorker.photoUrl || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80'}
                          alt={vigiaWorker.firstName}
                          className="w-12 h-12 rounded-xl object-cover border-2 border-emerald-400"
                        />
                        <div>
                          <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                            {vigiaWorker.firstName} {vigiaWorker.lastName}
                            <span className="text-[10px] px-2 py-0.2 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-300">
                              Vigía SST Titular
                            </span>
                          </div>
                          <div className="text-xs text-slate-600">
                            {vigiaWorker.docType} {vigiaWorker.docNumber} • {vigiaWorker.position} • {vigiaWorker.area}
                          </div>
                          <div className="text-[10px] text-slate-500 pt-0.5">
                            Designado el {copasstState.vigiaProfile?.appointmentDate} • Firma digital registrada
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDocumentToView('VIGIA_DESIGNATION');
                          setActiveTab('DOCUMENTS');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-emerald-800 text-xs font-bold border border-slate-300 shadow-2xs flex items-center gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Ver Carta de Designación</span>
                      </button>
                    </div>
                  );
                })()
              ) : (
                // Grid de integrantes COPASST
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {copasstState.members.map(member => {
                    const worker = workers.find(w => w.id === member.workerId);
                    if (!worker) return null;
                    const isPresident = member.role === 'PRESIDENTE';
                    const isSecretary = member.role === 'SECRETARIO';
                    const isEmployer = member.party === 'EMPLEADOR';

                    return (
                      <div
                        key={member.id}
                        className="p-3 rounded-xl bg-slate-50/80 border border-slate-200 flex items-center gap-3 hover:bg-white transition-colors"
                      >
                        <img
                          src={worker.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'}
                          alt={worker.firstName}
                          className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-300"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-slate-900 text-xs truncate">
                              {worker.firstName} {worker.lastName}
                            </span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${isEmployer
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}>
                              {isEmployer ? 'Empleador' : 'Trabajadores'}
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-600 truncate">
                            {worker.position}
                          </div>

                          <div className="flex items-center gap-2 pt-0.5">
                            <span className={`text-[10px] font-bold ${isPresident ? 'text-amber-700' : isSecretary ? 'text-teal-700' : 'text-slate-600'
                              }`}>
                              {member.role}
                            </span>
                            <span className="text-[10px] text-slate-400">• Activo</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Columna Derecha: Alertas & ¿Qué tengo pendiente? */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
              <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                  Alertas y Compromisos Clave
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold border border-amber-200">
                  {stats.pendingCommitments} activos
                </span>
              </div>

              <div className="space-y-2 text-xs">
                {copasstState.commitments.filter(c => c.status !== 'CUMPLIDO').slice(0, 4).map(c => (
                  <div key={c.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-slate-800 line-clamp-2">
                        {c.description}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleCopasstCommitmentStatus(c.id, 'CUMPLIDO')}
                        className="p-1 rounded hover:bg-emerald-100 text-slate-400 hover:text-emerald-700 shrink-0"
                        title="Marcar como cumplido"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                      <span>Resp: <strong>{c.responsibleName}</strong></span>
                      <span className="font-mono text-amber-700 font-bold">Límite: {c.dueDate}</span>
                    </div>
                  </div>
                ))}

                {stats.pendingCommitments === 0 && (
                  <div className="p-4 text-center text-slate-500 text-xs">
                    <CheckCircle className="w-6 h-6 text-emerald-600 mx-auto mb-1" />
                    ¡Todos los compromisos del comité están cumplidos al 100%!
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveTab('MEETINGS')}
                  className="w-full py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center gap-1.5 border border-emerald-200 transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Programar Próxima Reunión Ordinaria</span>
                </button>
              </div>
            </div>

          </div>

          {/* Historial Reciente de Reuniones y Acciones */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-teal-600" />
                Historial de Sesiones Ordinarias y Extraordinarias
              </h3>
              <span className="text-xs text-slate-500">
                {copasstState.meetings.length} actas en custodia
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {copasstState.meetings.map(m => (
                <div key={m.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        {m.actaCode}
                      </span>
                      <span className="font-semibold text-slate-800">
                        Sesión Ordinaria No. {m.meetingNumber}
                      </span>
                      <span className="text-[10px] text-slate-500 bg-emerald-50 text-emerald-800 px-2 py-0.2 rounded font-semibold border border-emerald-200">
                        {m.modality}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Fecha: <strong>{m.date}</strong> • Asistentes: {m.attendeesWorkerIds.length} miembros • {m.commitments.length} compromisos asignados
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMeetingForDoc(m);
                      setSelectedDocumentToView('MEETING_ACT');
                      setActiveTab('DOCUMENTS');
                    }}
                    className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs flex items-center gap-1.5 self-start sm:self-center border border-slate-300 transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-teal-600" />
                    <span>Ver Acta Oficial</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* ============================================================== */}
      {/* PESTAÑA 2: GESTIÓN DEL VIGÍA SST (< 10 TRABAJADORES) */}
      {/* ============================================================== */}
      {activeTab === 'VIGIA' && isCurrentVigia && (
        <div className="space-y-4">

          {/* Tarjeta de Designación Oficial del Vigía */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-emerald-600" />
                  Designación y Expediente del Vigía de Seguridad y Salud en el Trabajo
                </h3>
                <p className="text-[11px] text-slate-500">
                  Decreto 1072 de 2015 Art. 2.2.4.6.8 Parágrafo 2. El empleador designa directamente al Vigía por un periodo legal de 2 años.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedDocumentToView('VIGIA_DESIGNATION');
                  setActiveTab('DOCUMENTS');
                }}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Generar Carta Oficial de Designación</span>
              </button>
            </div>

            {/* Selector de trabajador de la Base Maestra */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Seleccionar Trabajador Designado como Vigía (Base Maestra):
                  </label>
                  <select
                    value={copasstState.vigiaProfile?.workerId || ''}
                    onChange={(e) => updateVigiaProfile({ workerId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-emerald-500"
                  >
                    {workers.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.firstName} {w.lastName} ({w.docType} {w.docNumber}) - {w.position} ({w.area})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Perfil del trabajador seleccionado */}
                {(() => {
                  const currentWorker = workers.find(w => w.id === copasstState.vigiaProfile?.workerId);
                  if (!currentWorker) return null;
                  return (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center gap-4">
                      <img
                        src={currentWorker.photoUrl || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80'}
                        alt={currentWorker.firstName}
                        className="w-16 h-16 rounded-xl object-cover border-2 border-emerald-400 shrink-0"
                      />
                      <div className="space-y-1 text-xs">
                        <div className="font-bold text-slate-900 text-sm">
                          {currentWorker.firstName} {currentWorker.lastName}
                        </div>
                        <div className="text-slate-600">
                          {currentWorker.docType} {currentWorker.docNumber} • {currentWorker.position}
                        </div>
                        <div className="text-slate-500 text-[11px]">
                          Área: {currentWorker.area} • Proceso: {currentWorker.processName} • Fecha de Ingreso: {currentWorker.hireDate}
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold border border-emerald-300">
                            Estado: {currentWorker.status}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold border border-blue-300">
                            Funciones Aceptadas
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Parámetros legales del periodo y firmas */}
              <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-3 text-xs">
                <div className="font-bold text-emerald-900 border-b border-emerald-200 pb-1">
                  Datos de Vigencia Legal
                </div>

                <div>
                  <div className="text-[10px] text-slate-500 font-semibold uppercase">Fecha de Designación:</div>
                  <div className="font-bold text-slate-900">{copasstState.vigiaProfile?.appointmentDate}</div>
                </div>

                <div>
                  <div className="text-[10px] text-slate-500 font-semibold uppercase">Periodo Legal:</div>
                  <div className="font-bold text-slate-900">2 Años (Vence {copasstState.vigiaProfile?.termEndDate})</div>
                </div>

                <div>
                  <div className="text-[10px] text-slate-500 font-semibold uppercase">Representante Empleador que Asigna:</div>
                  <div className="font-bold text-slate-900">{copasstState.vigiaProfile?.employerName} ({copasstState.vigiaProfile?.employerDoc})</div>
                </div>

                <div className="pt-2 border-t border-emerald-200 flex items-center gap-2 text-emerald-800 font-semibold text-[11px]">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Firmas electrónicas del Empleador y del Vigía registradas válidamente.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bitácora de Actuaciones del Vigía */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5 text-teal-600" />
                  Bitácora de Actuaciones y Vigilancia en Campo ({copasstState.vigiaActuations.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Registro de inspecciones, condiciones inseguras reportadas, recomendaciones y seguimiento con conexión directa a ACPM.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsActuationModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 transition-all self-start sm:self-center"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Registrar Actuación</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              {copasstState.vigiaActuations.map(act => (
                <div key={act.id} className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.2 rounded bg-teal-100 text-teal-800 border border-teal-200">
                        {act.type}
                      </span>
                      <span className="font-semibold text-slate-900">
                        Fecha: {act.date}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.2 rounded ${act.status === 'CERRADO' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                        {act.status}
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">
                      {act.description}
                    </p>
                    {act.findingAssociated && (
                      <div className="text-[11px] text-slate-600 font-medium">
                        Hallazgo asociado: <strong>{act.findingAssociated}</strong>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {act.sentToAcpm && (
                      <span className="text-[10px] px-2 py-1 rounded bg-rose-50 text-rose-700 font-bold border border-rose-200 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Enlazado a ACPM</span>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* ============================================================== */}
      {/* PESTAÑA 3: PROCESO ELECTORAL COPASST (≥ 10 TRABAJADORES) */}
      {/* ============================================================== */}
      {activeTab === 'ELECTION' && !isCurrentVigia && (() => {
        const eligibleCount = Math.max(effectiveWorkerCount, 0);
        const votesSubmitted = (copasstState.election.voterAuditLog || []).length;
        const pendingVoters = Math.max(eligibleCount - votesSubmitted, 0);
        const participationPct = eligibleCount > 0 ? Math.min(100, Math.round((votesSubmitted / eligibleCount) * 100)) : 0;
        const isClosed = Boolean(copasstState.election.isClosed);
        const isVotingOpen = Boolean(copasstState.election.isVotingOpen || (localNominationsClosed && !isClosed));
        const hasConformation = copasstState.members.some(m => m.party === 'TRABAJADORES') && Boolean(copasstState.conformationActDate);

        const currentStageIndex = hasConformation
          ? 5
          : isClosed
            ? 4
            : isVotingOpen
              ? 2
              : validCandidates.length > 0 || copasstState.election.nominationStartDate
                ? 1
                : 0;

        const stages = [
          { label: 'Convocatoria', date: copasstState.election.convocationDate || 'Por definir' },
          {
            label: 'Postulación',
            date: copasstState.election.nominationStartDate
              ? `${copasstState.election.nominationStartDate}${copasstState.election.nominationEndDate ? ' – ' + copasstState.election.nominationEndDate : ''}`
              : 'Abierta'
          },
          {
            label: 'Votación',
            date: copasstState.election.votingStartDate
              ? `${copasstState.election.votingStartDate}${copasstState.election.votingEndDate ? ' – ' + copasstState.election.votingEndDate : ''}`
              : 'Por iniciar'
          },
          { label: 'Escrutinio', date: copasstState.election.scrutinyDate || (isClosed ? copasstState.election.closedAt?.slice(0, 10) || 'Realizado' : 'Pendiente') },
          { label: 'Resultados', date: copasstState.election.resultsPublished ? 'Publicados' : 'Pendiente' },
          { label: 'Conformación', date: copasstState.conformationActDate || 'Pendiente' }
        ];

        const activeUrl = linkMode === 'postulacion' ? getNominationUrl() : getVotingUrl();

        return (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            {/* Columna Izquierda (2/3): Línea de progreso, Participación, Link y Candidatos */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <Vote className="w-4 h-4 text-indigo-700" />
                    <span>Proceso Electoral - Representantes de los Trabajadores</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => pullPublicNominationsFromServer(true)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Sincronizar postulaciones y votos</span>
                  </button>
                </div>

                {/* Línea de Progreso de 6 Etapas */}
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-1">
                  {stages.map((st, idx) => {
                    const done = idx < currentStageIndex || (idx === 5 && hasConformation);
                    const current = idx === currentStageIndex && !(idx === 5 && hasConformation);
                    return (
                      <div key={st.label} className="flex flex-col items-center text-center relative">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-black border-2 transition-all ${done
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : current
                              ? 'bg-indigo-700 border-indigo-200 text-white ring-4 ring-indigo-100'
                              : 'bg-slate-100 border-slate-200 text-slate-400'
                            }`}
                        >
                          {done ? <Check className="w-4 h-4" /> : idx + 1}
                        </div>
                        <div className="text-[11px] font-bold text-slate-900 mt-1.5">{st.label}</div>
                        <div className="text-[10px] text-slate-500 truncate max-w-full">{st.date}</div>
                      </div>
                    );
                  })}
                </div>

                {/* Banner Fase Actual + Acciones de Avance */}
                <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-black text-indigo-950">
                      Fase actual: {stages[currentStageIndex]?.label}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      {isClosed
                        ? 'La votación fue cerrada y el escrutinio quedó registrado en el sistema.'
                        : isVotingOpen
                          ? `El proceso de votación está activo.${copasstState.election.votingEndDate ? ' Fecha límite: ' + copasstState.election.votingEndDate : ''}`
                          : 'Etapa de postulación activa. Comparte el enlace para que los trabajadores se inscriban.'}
                    </div>
                    {!isClosed && (() => {
                      // Votar exige el código enviado al correo: avisar cuántos trabajadores activos no podrán recibirlo
                      const sinCorreo = (workers || []).filter(
                        w => w.status === 'ACTIVO' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((w.email || '').trim())
                      ).length;
                      return sinCorreo > 0 ? (
                        <div className="text-[11px] font-semibold text-amber-800 mt-1">
                          ⚠ {sinCorreo} trabajador(es) activo(s) sin correo registrado no podrán recibir el código para votar. Actualízalo en la Base de Trabajadores.
                        </div>
                      ) : null;
                    })()}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${isClosed
                        ? 'bg-slate-200 text-slate-800'
                        : 'bg-emerald-100 text-emerald-800'
                        }`}
                    >
                      {isClosed ? 'Finalizado' : '● En curso'}
                    </span>
                    {!isClosed && !isVotingOpen && (
                      <button
                        type="button"
                        onClick={async () => {
                          setLocalNominationsClosed(true);
                          updateCopasstProcessConfig({ nominationsClosed: true, isVotingOpen: true });
                          await syncElectionToServer({ nominationsClosed: true, isVotingOpen: true, isClosed: false });
                          setLinkMode('votacion');
                          showNotification('Postulaciones cerradas y urna de votación abierta.', 'success');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Abrir Votación
                      </button>
                    )}
                    {!isClosed && isVotingOpen && (
                      <button
                        type="button"
                        onClick={async () => {
                          closeCopasstElection();
                          await syncElectionToServer({ nominationsClosed: true, isVotingOpen: false, isClosed: true });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                      >
                        Cerrar y Escrutar
                      </button>
                    )}
                    {isClosed && (
                      <button
                        type="button"
                        onClick={async () => {
                          reopenCopasstNominations();
                          setLocalNominationsClosed(false);
                          await syncElectionToServer({ nominationsClosed: false, isVotingOpen: false, isClosed: false });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        Nuevo Proceso / Reabrir
                      </button>
                    )}
                  </div>
                </div>

                {/* Participación + Link de Postulación / Votación */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                    <div className="text-xs font-black text-slate-900">Participación</div>
                    <div className="flex items-center gap-4">
                      <div className="relative w-20 h-20 shrink-0">
                        <svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90">
                          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e2e8f0" strokeWidth="3.2" />
                          <circle
                            cx="18"
                            cy="18"
                            r="15.9"
                            fill="none"
                            stroke="#059669"
                            strokeWidth="3.2"
                            strokeDasharray={`${participationPct}, 100`}
                            strokeLinecap="round"
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center text-sm font-black text-slate-900">
                          {participationPct}%
                        </div>
                      </div>
                      <div className="flex-1 space-y-1.5 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-600">Votantes habilitados</span>
                          <span className="font-black text-slate-900">{eligibleCount}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-emerald-700 font-semibold">Votos emitidos</span>
                          <span className="font-black text-emerald-700">{votesSubmitted}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-600">Pendientes por votar</span>
                          <span className="font-black text-slate-900">{pendingVoters}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-black text-slate-900">
                        {linkMode === 'postulacion' ? 'Link de postulación' : 'Link de votación'}
                      </div>
                      <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setLinkMode('postulacion')}
                          className={`px-2 py-0.5 rounded font-bold cursor-pointer ${linkMode === 'postulacion' ? 'bg-indigo-950 text-white' : 'text-slate-600'}`}
                        >
                          Postulación
                        </button>
                        <button
                          type="button"
                          onClick={() => setLinkMode('votacion')}
                          className={`px-2 py-0.5 rounded font-bold cursor-pointer ${linkMode === 'votacion' ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}
                        >
                          Votación
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        readOnly
                        value={activeUrl}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-mono text-slate-700"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await syncElectionToServer(
                            linkMode === 'votacion'
                              ? { nominationsClosed: true, isVotingOpen: true, isClosed: false }
                              : { nominationsClosed: false, isVotingOpen: false, isClosed: false }
                          );
                          navigator.clipboard?.writeText(activeUrl);
                          showNotification('Enlace copiado y sincronizado con el servidor.', 'success');
                        }}
                        className="px-3 py-2 rounded-lg bg-indigo-950 hover:bg-indigo-900 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar enlace</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => shareCopasstLinkWhatsApp(linkMode)}
                        className="px-3 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Enviar por WhatsApp</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Tabla de Candidatos Postulados */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-black text-slate-900">
                      Candidatos postulados ({validCandidates.length})
                    </h3>
                    <div className="flex items-center gap-2">
                      {!isClosed && (
                        <button
                          type="button"
                          onClick={() => setIsVoteModalOpen(true)}
                          className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold cursor-pointer"
                        >
                          Votar en Urna Local
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsCandidateModalOpen(true)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Registrar postulación</span>
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3">Candidato</th>
                          <th className="py-2.5 px-3">Cargo</th>
                          <th className="py-2.5 px-3">Área</th>
                          <th className="py-2.5 px-3 text-center">Votos</th>
                          <th className="py-2.5 px-3 text-right">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {validCandidates.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-6 px-4 text-center text-slate-500">
                              No hay candidatos postulados aún. Comparte el enlace de postulación o registra un candidato desde Base Maestra.
                            </td>
                          </tr>
                        ) : (
                          validCandidates.map(c => {
                            const w = workers.find(wk => wk.id === c.workerId);
                            const name = w ? `${w.firstName} ${w.lastName}`.trim() : (c.workerName || c.workerId);
                            return (
                              <tr key={c.id} className="hover:bg-slate-50/70">
                                <td className="py-2.5 px-3 font-bold text-slate-900">{name}</td>
                                <td className="py-2.5 px-3 text-slate-600">{w?.position || 'Por definir'}</td>
                                <td className="py-2.5 px-3 text-slate-600">{w?.area || c.area || 'General'}</td>
                                <td className="py-2.5 px-3 text-center font-black text-slate-900">{c.votesCount || 0}</td>
                                <td className="py-2.5 px-3 text-right">
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${c.isElected
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-emerald-100 text-emerald-800'
                                      }`}
                                  >
                                    {c.isElected ? `Elegido (${c.electedRole || 'REP'})` : '✓ Postulado'}
                                  </span>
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
            </div>

            {/* Columna Derecha (1/3): Información del Proceso, Documentos y Guardado Real en BD */}
            <div className="space-y-4">
              {/* Información del Proceso */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-indigo-700" />
                    <span>Información del Proceso</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setCfgPeriodStart(copasstState.periodStart || '');
                      setCfgPeriodEnd(copasstState.periodEnd || '');
                      setCfgConvDate(copasstState.election.convocationDate || '');
                      setCfgNomStart(copasstState.election.nominationStartDate || '');
                      setCfgNomEnd(copasstState.election.nominationEndDate || '');
                      setCfgVoteStart(copasstState.election.votingStartDate || '');
                      setCfgVoteEnd(copasstState.election.votingEndDate || '');
                      setCfgScrutinyDate(copasstState.election.scrutinyDate || '');
                      setIsProcessConfigOpen(!isProcessConfigOpen);
                    }}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                    title="Editar fechas y período"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>

                {isProcessConfigOpen ? (
                  <div className="space-y-2 text-xs pt-1">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-600">Inicio Período</label>
                        <input type="date" value={cfgPeriodStart} onChange={e => setCfgPeriodStart(e.target.value)} className="w-full px-2 py-1 border rounded-lg" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600">Fin Período</label>
                        <input type="date" value={cfgPeriodEnd} onChange={e => setCfgPeriodEnd(e.target.value)} className="w-full px-2 py-1 border rounded-lg" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600">Convocatoria</label>
                        <input type="date" value={cfgConvDate} onChange={e => setCfgConvDate(e.target.value)} className="w-full px-2 py-1 border rounded-lg" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600">Escrutinio</label>
                        <input type="date" value={cfgScrutinyDate} onChange={e => setCfgScrutinyDate(e.target.value)} className="w-full px-2 py-1 border rounded-lg" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600">Inicio Postulación</label>
                        <input type="date" value={cfgNomStart} onChange={e => setCfgNomStart(e.target.value)} className="w-full px-2 py-1 border rounded-lg" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600">Cierre Postulación</label>
                        <input type="date" value={cfgNomEnd} onChange={e => setCfgNomEnd(e.target.value)} className="w-full px-2 py-1 border rounded-lg" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600">Inicio Votación</label>
                        <input type="date" value={cfgVoteStart} onChange={e => setCfgVoteStart(e.target.value)} className="w-full px-2 py-1 border rounded-lg" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600">Cierre Votación</label>
                        <input type="date" value={cfgVoteEnd} onChange={e => setCfgVoteEnd(e.target.value)} className="w-full px-2 py-1 border rounded-lg" />
                      </div>
                    </div>
                    <div className="flex justify-end gap-1.5 pt-1">
                      <button type="button" onClick={() => setIsProcessConfigOpen(false)} className="px-2.5 py-1 rounded border text-slate-600">Cancelar</button>
                      <button
                        type="button"
                        onClick={() => {
                          updateCopasstProcessConfig({
                            periodStart: cfgPeriodStart,
                            periodEnd: cfgPeriodEnd,
                            convocationDate: cfgConvDate,
                            nominationStartDate: cfgNomStart,
                            nominationEndDate: cfgNomEnd,
                            votingStartDate: cfgVoteStart,
                            votingEndDate: cfgVoteEnd,
                            scrutinyDate: cfgScrutinyDate
                          });
                          setIsProcessConfigOpen(false);
                        }}
                        className="px-3 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer"
                      >
                        Guardar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-600">Período del comité</span>
                      <span className="font-bold text-slate-900">
                        {copasstState.periodStart.slice(0, 4)} – {copasstState.periodEnd.slice(0, 4)} ({copasstState.periodYears || 2} años)
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-600">Fecha de convocatoria</span>
                      <span className="font-bold text-slate-900">{copasstState.election.convocationDate || 'Por definir'}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-600">Cierre de postulaciones</span>
                      <span className="font-bold text-slate-900">{copasstState.election.nominationEndDate || 'Por definir'}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-600">Votación</span>
                      <span className="font-bold text-slate-900">
                        {copasstState.election.votingStartDate
                          ? `${copasstState.election.votingStartDate}${copasstState.election.votingEndDate ? ' – ' + copasstState.election.votingEndDate : ''}`
                          : 'Por definir'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Documentos del Proceso */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-indigo-700" />
                    <span>Documentos del Proceso</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('DOCUMENTS')}
                    className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                  >
                    Ver expediente
                  </button>
                </div>

                <div className="space-y-2 text-xs">
                  {(copasstState.hybridDocuments || []).slice(0, 3).map(hdoc => (
                    <div key={hdoc.id} className="p-2 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 truncate">{hdoc.title}</div>
                        <div className="text-[10px] text-slate-500">{hdoc.code} • {hdoc.version} • {hdoc.status}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setHybridModalDoc(hdoc)}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer shrink-0"
                          title="Abrir / Exportar"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`¿Eliminar el documento "${hdoc.title}" (${hdoc.code} • ${hdoc.version}) del expediente?`)) {
                              deleteCopasstHybridDocument(hdoc.id);
                              showNotification(`Documento "${hdoc.title}" eliminado del expediente.`, 'info');
                            }
                          }}
                          className="p-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer shrink-0"
                          title="Eliminar documento"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {(copasstState.uploadedDocuments || []).slice(0, 3).map(udoc => (
                    <div key={udoc.id} className="p-2 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 truncate">{udoc.name}</div>
                        <div className="text-[10px] text-slate-500">{udoc.date} • {udoc.fileSize || 'Archivo'}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <a
                          href={udoc.dataUrl}
                          download={udoc.name}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 shrink-0"
                          title="Descargar"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`¿Eliminar el archivo adjunto "${udoc.name}"?`)) {
                              removeCopasstUploadedDocument(udoc.id);
                              showNotification(`Archivo "${udoc.name}" eliminado.`, 'info');
                            }
                          }}
                          className="p-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer shrink-0"
                          title="Eliminar archivo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {(copasstState.hybridDocuments || []).length === 0 && (copasstState.uploadedDocuments || []).length === 0 && (
                    <div className="text-[11px] text-slate-500 py-2 text-center border border-dashed border-slate-200 rounded-xl">
                      Sin documentos adjuntos aún en este período.
                    </div>
                  )}
                </div>

                <input
                  ref={processFileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  className="hidden"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      addCopasstUploadedDocument({
                        id: `updoc-${Date.now()}`,
                        name: file.name,
                        category: 'PROCESO_ELECTORAL',
                        date: new Date().toISOString().slice(0, 10),
                        periodStart: copasstState.periodStart,
                        periodEnd: copasstState.periodEnd,
                        fileType: file.type || 'application/octet-stream',
                        fileSize: `${Math.max(1, Math.round(file.size / 1024))} KB`,
                        dataUrl: String(reader.result || '')
                      });
                    };
                    reader.readAsDataURL(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => processFileInputRef.current?.click()}
                  className="w-full py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Cargar documento</span>
                </button>
              </div>

              {/* Estado Real de Persistencia en Base de Datos */}
              <div
                className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${copasstSyncStatus.status === 'ERROR'
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : copasstSyncStatus.status === 'SAVING'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  }`}
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <div className="font-black">
                      {copasstSyncStatus.status === 'ERROR'
                        ? 'Error al guardar en base de datos'
                        : copasstSyncStatus.status === 'SAVING'
                          ? 'Guardando en base de datos...'
                          : 'Información guardada'}
                    </div>
                    <div className="text-[11px] opacity-90 mt-0.5">
                      {copasstSyncStatus.status === 'ERROR'
                        ? copasstSyncStatus.error || 'No se pudo confirmar la operación en el servidor.'
                        : `El proceso y los registros se mantienen en la base de datos, incluso si recargas la página.${copasstSyncStatus.lastSavedAt ? ' (' + copasstSyncStatus.lastSavedAt + ')' : ''}`}
                    </div>
                  </div>
                </div>
                <Database className="w-5 h-5 shrink-0 opacity-70" />
              </div>
            </div>
          </div>
        );
      })()}

      {/* ============================================================== */}
      {/* PESTAÑA 4: INTEGRANTES & CONFORMACIÓN COPASST */}
      {/* ============================================================== */}
      {activeTab === 'CONFORMATION' && !isCurrentVigia && (
        <div className="space-y-4">

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Building className="w-4 h-4 text-emerald-600" />
                  Acta de Conformación Oficial del COPASST (Documento Obligatorio)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Resolución 2013 de 1986 y Decreto 1072 de 2015 Art. 2.2.4.6.8 Numeral 9. Paridad estricta entre Empleador y Trabajadores.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEmployerModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-xs border border-blue-200 transition-colors"
                >
                  + Asignar Representantes Empleador
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedDocumentToView('CONFORMATION');
                    setActiveTab('DOCUMENTS');
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Ver Acta de Conformación</span>
                </button>
              </div>
            </div>

            {/* Cuadro de Integrantes Paritarios */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {/* Representantes del Empleador */}
              <div className="p-4 rounded-xl bg-blue-50/40 border border-blue-200 space-y-3">
                <div className="flex items-center justify-between border-b border-blue-200 pb-1.5">
                  <h4 className="text-xs font-bold text-blue-900 uppercase flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-blue-700" />
                    Representantes del Empleador (Designados por Gerencia)
                  </h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                    {copasstState.members.filter(m => m.party === 'EMPLEADOR').length} miembros
                  </span>
                </div>

                <div className="space-y-2">
                  {copasstState.members.filter(m => m.party === 'EMPLEADOR').map(member => {
                    const worker = workers.find(w => w.id === member.workerId);
                    if (!worker) return null;
                    return (
                      <div key={member.id} className="p-2.5 rounded-lg bg-white border border-blue-200 flex items-center gap-3">
                        <img
                          src={worker.photoUrl || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80'}
                          alt={worker.firstName}
                          className="w-10 h-10 rounded-full object-cover shrink-0 border border-blue-300"
                        />
                        <div className="min-w-0 flex-1 text-xs">
                          <div className="font-bold text-slate-900 truncate">
                            {worker.firstName} {worker.lastName}
                          </div>
                          <div className="text-[11px] text-slate-600 truncate">
                            {worker.position} • {worker.docNumber}
                          </div>
                          <div className="text-[10px] font-bold text-blue-700 pt-0.5">
                            Rol: {member.role} {member.role === 'PRESIDENTE' && '(Designado Presidente por Empleador)'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Representantes de los Trabajadores */}
              <div className="p-4 rounded-xl bg-emerald-50/40 border border-emerald-200 space-y-3">
                <div className="flex items-center justify-between border-b border-emerald-200 pb-1.5">
                  <h4 className="text-xs font-bold text-emerald-900 uppercase flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-700" />
                    Representantes de los Trabajadores (Elegidos por Votación)
                  </h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    {copasstState.members.filter(m => m.party === 'TRABAJADORES').length} miembros
                  </span>
                </div>

                {/* Enlace público por WhatsApp para postulación con cédula y posterior votación */}
                <div className="p-3 rounded-lg bg-white border border-emerald-200 space-y-2">
                  <div className="text-[11px] text-slate-700">
                    Comparte el enlace público por <strong>WhatsApp</strong> para que los trabajadores se postulen ingresando su <strong>cédula</strong> y luego participen en la votación:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => shareCopasstLinkWhatsApp('postulacion')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Enviar Postulación por WhatsApp</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        reopenCopasstNominations();
                        setLocalNominationsClosed(false);
                        await syncElectionToServer({ nominationsClosed: false, isVotingOpen: false, isClosed: false });
                        navigator.clipboard?.writeText(getNominationUrl());
                        showNotification('Enlace de postulación copiado al portapapeles', 'success');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Copiar Enlace Postulación</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        reopenCopasstNominations();
                        setLocalNominationsClosed(false);
                        setIsCandidateModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Postular Candidato</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('ELECTION')}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Vote className="w-3.5 h-3.5" />
                      <span>Ir a Proceso Electoral ({validCandidates.length})</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {copasstState.members.filter(m => m.party === 'TRABAJADORES').map(member => {
                    const worker = workers.find(w => w.id === member.workerId);
                    if (!worker) return null;
                    return (
                      <div key={member.id} className="p-2.5 rounded-lg bg-white border border-emerald-200 flex items-center gap-3">
                        <img
                          src={worker.photoUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80'}
                          alt={worker.firstName}
                          className="w-10 h-10 rounded-full object-cover shrink-0 border border-emerald-300"
                        />
                        <div className="min-w-0 flex-1 text-xs">
                          <div className="font-bold text-slate-900 truncate">
                            {worker.firstName} {worker.lastName}
                          </div>
                          <div className="text-[11px] text-slate-600 truncate">
                            {worker.position} • {worker.docNumber}
                          </div>
                          <div className="text-[10px] font-bold text-emerald-700 pt-0.5">
                            Rol: {member.role} {member.role === 'SECRETARIO' && '(Elegido Secretario por el Comité)'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* Parámetros del Acta */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-3">
              <div>
                <strong>Acta de Conformación No:</strong> {copasstState.conformationActNumber || 'ACTA-CONF-COP-2025-01'} • <strong>Fecha:</strong> {copasstState.conformationActDate || '2025-03-01'}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDocumentToView('INSTALLATION');
                    setActiveTab('DOCUMENTS');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 font-bold border border-slate-300 flex items-center gap-1"
                >
                  <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Ver Acta de Instalación</span>
                </button>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ============================================================== */}
      {/* PESTAÑA 5: REUNIONES MENSUALES & COMPROMISOS */}
      {/* ============================================================== */}
      {activeTab === 'MEETINGS' && (
        <div className="space-y-4">

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-600" />
                Gestión de Reuniones Mensuales y Seguimiento de Compromisos
              </h3>
              <p className="text-[11px] text-slate-500">
                Decreto 1072 de 2015 Art. 2.2.4.6.8. Los compromisos se sincronizan automáticamente con el centro general "¿Qué tengo pendiente?".
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsMeetingModalOpen(true)}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all self-start sm:self-center"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Registrar Nueva Reunión Mensual</span>
            </button>
          </div>

          {/* Listado de Actas de Reunión */}
          <div className="space-y-4">
            {copasstState.meetings.map(meeting => {
              const allSigs = meeting.membersSignatures || [];
              const signedCount = allSigs.filter(s => s.signed).length;
              const totalSigs = allSigs.length;
              const isAllSigned = totalSigs > 0 && signedCount === totalSigs;

              return (
                <div key={meeting.id} className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="p-3.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-white text-slate-900 border border-slate-300">
                        {meeting.actaCode}
                      </span>
                      <span className="font-bold text-slate-900 text-xs">
                        Reunión Ordinaria No. {meeting.meetingNumber}
                      </span>
                      <span className="text-[10px] px-2 py-0.2 rounded font-semibold bg-emerald-100 text-emerald-800">
                        {meeting.date}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Modalidad: {meeting.modality} ({meeting.locationOrLink})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTouchSigMeetingId(meeting.id)}
                        className="px-2.5 py-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <PenTool className="w-3 h-3" />
                        <span>Firma Táctil ({signedCount}/{totalSigs})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadOfficialPdf('MEETING_ACT', meeting, 'DIGITAL_BOARD')}
                        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-all cursor-pointer"
                        title="Descargar PDF con firmas registradas en el tablero"
                      >
                        <Download className="w-3 h-3" />
                        <span>PDF Digital</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadOfficialPdf('MEETING_ACT', meeting, 'MANUAL_PRINT')}
                        className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                        title="Descargar PDF con espacios para imprimir y firmar a mano"
                      >
                        <Printer className="w-3 h-3" />
                        <span>PDF Manual</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMeetingForDoc(meeting);
                          setSelectedDocumentToView('MEETING_ACT');
                          setIsEditingDoc(false);
                          setActiveTab('DOCUMENTS');
                        }}
                        className="px-2.5 py-1 rounded bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <FileText className="w-3 h-3" />
                        <span>Ver / Imprimir Acta</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-4 space-y-3.5 text-xs">
                    {/* Resumen del desarrollo */}
                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-500 mb-0.5">Desarrollo y Síntesis de la Sesión:</div>
                      <p className="text-slate-700 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100 whitespace-pre-line">
                        {meeting.discussionSummary}
                      </p>
                    </div>

                    {/* Observaciones o Cláusulas adicionales si las hay */}
                    {meeting.customObservations && (
                      <div className="p-2.5 rounded-lg bg-teal-50/50 border border-teal-200/60 text-slate-700">
                        <div className="text-[10px] font-bold text-teal-800 uppercase flex items-center gap-1 mb-0.5">
                          <Check className="w-3 h-3 text-teal-600" />
                          <span>Adición / Cláusula Especial del Líder SST o COPASST:</span>
                        </div>
                        <p className="text-[11px] italic">{meeting.customObservations}</p>
                      </div>
                    )}

                    {/* Soporte Digital de Acta Física Escaneada */}
                    <div className="p-3 rounded-xl bg-blue-50/40 border border-blue-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <FileCheck className="w-4 h-4 text-blue-700 shrink-0" />
                        <div>
                          <div className="font-bold text-blue-950 text-[11px]">
                            Custodia Legal de Acta Física Escaneada:
                          </div>
                          <div className="text-[10px] text-slate-600">
                            {meeting.scannedSignedActFileName ? (
                              <span>
                                Archivo cargado: <strong>{meeting.scannedSignedActFileName}</strong> ({meeting.scannedSignedActFileSize || 'PDF'}) • {meeting.scannedSignedActUploadedAt}
                              </span>
                            ) : (
                              <span>Sin archivo físico escaneado cargado aún. Si el comité firmó en papel, digitalice y cargue el acta.</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {meeting.scannedSignedActUrl && (
                          <a
                            href={meeting.scannedSignedActUrl}
                            download={meeting.scannedSignedActFileName || 'Acta_COPASST_Firmada.pdf'}
                            className="px-2.5 py-1 rounded bg-white hover:bg-blue-50 text-blue-700 border border-blue-300 font-bold text-[11px] flex items-center gap-1 shadow-2xs"
                          >
                            <Eye className="w-3 h-3" /> Ver / Descargar
                          </a>
                        )}

                        <label className="cursor-pointer px-2.5 py-1 rounded bg-blue-700 hover:bg-blue-600 text-white font-bold text-[11px] flex items-center gap-1 shadow-xs transition-all">
                          <Upload className="w-3 h-3" />
                          <span>{meeting.scannedSignedActFileName ? 'Reemplazar Archivo' : 'Cargar Acta Firmada (PDF/Foto)'}</span>
                          <input
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg"
                            onChange={(e) => handleScannedActUpload(meeting.id, e)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Compromisos de esta reunión */}
                    {meeting.commitments.length > 0 && (
                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-500 mb-1 flex items-center gap-1">
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          <span>Compromisos Registrados ({meeting.commitments.length}):</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {meeting.commitments.map(com => (
                            <div key={com.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="font-semibold text-slate-800 truncate">
                                  {com.description}
                                </div>
                                <div className="text-[10px] text-slate-500">
                                  Resp: {com.responsibleName} • Límite: <strong>{com.dueDate}</strong>
                                </div>
                              </div>

                              <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${com.status === 'CUMPLIDO'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                                }`}>
                                {com.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      )}

      {/* ============================================================== */}
      {/* PESTAÑA 6: HALLAZGOS & CONEXIÓN AUTOMÁTICA CON ACPM */}
      {/* ============================================================== */}
      {activeTab === 'FINDINGS' && (
        <div className="space-y-4">

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                Hallazgos Identificados por COPASST / Vigía & Enlace Directo ACPM
              </h3>
              <p className="text-[11px] text-slate-500">
                Principio: "NO MÁS DOBLE DIGITACIÓN". Al confirmar que requiere acción, viaja automáticamente a la Matriz ACPM Central.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsFindingModalOpen(true)}
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all self-start sm:self-center"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Generar Nuevo Hallazgo</span>
            </button>
          </div>

          <div className="space-y-3">
            {copasstState.findings.map(finding => (
              <div key={finding.id} className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200">
                      {finding.classification}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Fuente: {finding.sourceRef}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Fecha: {finding.date}
                    </span>
                  </div>

                  {finding.sentToAcpm && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-300 flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      <span>Articulado en Matriz Central ACPM</span>
                    </span>
                  )}
                </div>

                <p className="text-slate-800 font-medium leading-relaxed">
                  {finding.description}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                  <span>Área: <strong>{finding.areaName}</strong></span>
                  {finding.legalRequirementRef && (
                    <span>Requisito Legal: <strong>{finding.legalRequirementRef}</strong></span>
                  )}
                  {finding.hazardRiskRef && (
                    <span>Peligro GTC 45: <strong>{finding.hazardRiskRef}</strong></span>
                  )}
                </div>

                {finding.proposedAction && (
                  <div className="p-2 rounded bg-slate-50 border border-slate-100 text-[11px] text-slate-700">
                    <strong>Acción Propuesta:</strong> {finding.proposedAction}
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      )}

      {/* ============================================================== */}
      {/* PESTAÑA 7: CAPACITACIONES DEL COPASST (ESTÁNDAR 1.1.7) */}
      {/* ============================================================== */}
      {activeTab === 'TRAININGS' && (
        <div className="space-y-4">

          {/* Banner de Interconexión Normativa sin Duplicidad */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-50 via-amber-100/40 to-slate-50 border border-amber-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-start gap-2.5">
              <GraduationCap className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-amber-950 block text-[11px] uppercase tracking-wide">
                  Interconexión Legal sin Duplicidad (Resolución 0312 de 2019 - Estándar 1.1.7)
                </span>
                <span className="text-[11px] text-slate-700 leading-relaxed">
                  Las capacitaciones registradas en este componente acreditan automáticamente el <strong>Estándar 1.1.7</strong> ante el Ministerio del Trabajo y la ARL, alimentan la matriz general de inducción y entrenamiento, y sincronizan el expediente de cada trabajador en la Base Maestra sin necesidad de duplicar registros.
                </span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] border border-emerald-300 inline-flex items-center gap-1">
                <Check className="w-3 h-3" /> Estándar 1.1.7 Conectado ✓
              </span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-600" />
                Programa de Capacitación de Integrantes del COPASST o Vigía (Estándar 1.1.7)
              </h3>
              <p className="text-[11px] text-slate-500">
                Decreto 1072/2015 Art. 2.2.4.6.11. Cursos en investigación de accidentes (Res. 1401), inspecciones planeadas y rol legal.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsTrainingModalOpen(true)}
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all self-start sm:self-center"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Registrar Capacitación</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {copasstState.trainings.map(t => (
              <div key={t.id} className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 text-xs">
                    {t.topic}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-amber-100 text-amber-800 shrink-0">
                    {t.durationHours} Horas
                  </span>
                </div>

                <div className="text-[11px] text-slate-600">
                  Entidad capacitadora: <strong>{t.entityOrTrainer}</strong>
                </div>

                <div className="text-[10px] text-slate-500">
                  Fecha de ejecución: <strong>{t.date}</strong> • {t.attendedWorkerIds.length} integrantes certificados
                </div>

                {/* Integrantes que asistieron */}
                <div className="pt-1.5 border-t border-slate-100">
                  <div className="text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Integrantes Certificados:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {t.attendedWorkerIds.map(wId => {
                      const wrk = workers.find(w => w.id === wId);
                      if (!wrk) return null;
                      return (
                        <span key={wId} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium border border-slate-200 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          {wrk.firstName} {wrk.lastName}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Notas adicionales si existen */}
                {t.notes && (
                  <p className="p-2 rounded bg-slate-50 text-[11px] text-slate-600 italic border border-slate-100">
                    {t.notes}
                  </p>
                )}

                {/* Soporte Digital o Evidencia */}
                {(t.evidenceFileName || t.certificateUrl || t.evidenceFileBase64) && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-600 flex items-center gap-1 truncate max-w-[200px]">
                      <FileText className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      <span className="truncate">{t.evidenceFileName || 'Soporte_Capacitacion.pdf'}</span>
                      {t.evidenceFileSize && <span className="text-slate-400">({t.evidenceFileSize})</span>}
                    </span>

                    <a
                      href={t.evidenceFileBase64 || t.certificateUrl || '#'}
                      target={t.evidenceFileBase64 ? '_self' : '_blank'}
                      download={t.evidenceFileName || 'Certificado_Capacitacion.pdf'}
                      rel="noreferrer"
                      className="px-2.5 py-1 rounded bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-[10px] border border-teal-200 flex items-center gap-1 transition-all"
                    >
                      <Eye className="w-3 h-3 text-teal-600" />
                      <span>Ver / Descargar Soporte</span>
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      )}

      {/* ============================================================== */}
      {/* PESTAÑA 8: CENTRO DOCUMENTAL HÍBRIDO (AGAE + WORD + PDF + FIRMA) */}
      {/* ============================================================== */}
      {activeTab === 'DOCUMENTS' && (() => {
        const availableTemplates = getTemplatesForMechanism(copasstState.mechanismType);
        const periodDocs = (copasstState.hybridDocuments || []).filter(
          d => d.periodStart === copasstState.periodStart && d.periodEnd === copasstState.periodEnd
        );

        const openTemplateBuilder = (tplDocType: string, tplCode: string, tplTitle: string) => {
          const targetMeeting =
            tplDocType === 'MEETING_ACT' || tplDocType === 'ATTENDANCE_RECORD'
              ? selectedMeetingForDoc || copasstState.meetings[0] || null
              : null;

          if ((tplDocType === 'MEETING_ACT' || tplDocType === 'ATTENDANCE_RECORD') && !targetMeeting) {
            showNotification('No existen reuniones registradas. Registra una reunión real antes de generar su acta.', 'warning');
            return;
          }

          const existing = periodDocs.find(
            d => d.docType === tplDocType && (!targetMeeting || d.meetingId === targetMeeting.id)
          );
          if (existing) {
            setHybridModalDoc(existing);
            return;
          }

          const now = new Date().toISOString();
          const structuredDraft = buildCopasstStructuredDraft({
            docType: tplDocType,
            organization,
            copasstState,
            workers,
            meeting: targetMeeting
          });
          const newDoc: CopasstHybridDocument = {
            id: `hdoc-${tplDocType}-${targetMeeting?.id || 'general'}-${Date.now()}`,
            docType: tplDocType,
            committeeType: copasstState.mechanismType,
            code: tplDocType === 'MEETING_ACT' && targetMeeting?.actaCode ? targetMeeting.actaCode : tplCode,
            version: 'V001',
            versionNumber: 1,
            status: 'BORRADOR',
            periodStart: copasstState.periodStart,
            periodEnd: copasstState.periodEnd,
            meetingId: targetMeeting?.id,
            title: targetMeeting && (tplDocType === 'MEETING_ACT' || tplDocType === 'ATTENDANCE_RECORD')
              ? `${tplTitle} — ${targetMeeting.actaCode}`
              : tplTitle,
            date: targetMeeting?.date || new Date().toISOString().slice(0, 10),
            sections: structuredDraft.sections,
            structuredSections: structuredDraft.structuredSections,
            signatures: [],
            previousVersions: [],
            createdAt: now,
            updatedAt: now
          };
          saveCopasstHybridDocument(newDoc);
          setHybridModalDoc(newDoc);
        };

        return (
          <div className="space-y-4">
            {/* Expediente del Período */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-black text-slate-900">
                    Expediente Documental Híbrido — {isCurrentVigia ? 'Vigía SST' : 'COPASST'} ({copasstState.periodStart.slice(0, 4)} – {copasstState.periodEnd.slice(0, 4)})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Construye borradores con datos reales del proceso, edítalos en AGAE, fírmalos electrónicamente (con bloqueo de versión) o expórtalos a Word editable y PDF final.
                  </p>
                </div>
                {copasstState.meetings.length > 0 && !isCurrentVigia && (
                  <div className="flex items-center gap-2 text-xs shrink-0">
                    <span className="font-bold text-slate-600">Reunión:</span>
                    <select
                      value={(selectedMeetingForDoc || copasstState.meetings[0])?.id || ''}
                      onChange={e => setSelectedMeetingForDoc(copasstState.meetings.find(m => m.id === e.target.value) || null)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 font-semibold"
                    >
                      {copasstState.meetings.map(m => (
                        <option key={m.id} value={m.id}>{m.actaCode} ({m.date})</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {periodDocs.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-black text-slate-800">Documentos guardados en el expediente ({periodDocs.length})</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                    {periodDocs.map(d => (
                      <div key={d.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">{d.title}</div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px]">
                            <span className="px-1.5 py-0.5 rounded bg-slate-200 font-bold text-slate-800">{d.code} • {d.version}</span>
                            <span className={`px-1.5 py-0.5 rounded font-bold ${d.status === 'FIRMADO' ? 'bg-emerald-100 text-emerald-800' : d.status === 'APROBADO' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'}`}>
                              {d.status}
                            </span>
                            {d.signatures.length > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                                {d.signatures.length} firma{d.signatures.length === 1 ? '' : 's'}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setHybridModalDoc(d)}
                            className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-amber-50 text-slate-700 cursor-pointer"
                            title="Editar / Firmar"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => exportHybridDocumentToWord({ doc: d, organization })}
                            className="px-2 py-1 rounded-lg bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-800 font-bold text-[10px] cursor-pointer"
                            title="Exportar Word"
                          >
                            Word
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = buildHybridDocumentPdf({ doc: d, organization });
                              setPdfPreviewModal({ uri: res.dataUri, fileName: res.fileName });
                            }}
                            className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                            title="Vista previa PDF"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = buildHybridDocumentPdf({ doc: d, organization });
                              res.pdf.save(res.fileName);
                            }}
                            className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                            title="Descargar PDF"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`¿Eliminar el documento "${d.title}" (${d.code} • ${d.version}) del expediente?`)) {
                                deleteCopasstHybridDocument(d.id);
                                showNotification(`Documento "${d.title}" eliminado del expediente.`, 'info');
                              }
                            }}
                            className="p-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                            title="Eliminar documento"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Plantillas disponibles según mecanismo (COPASST vs Vigía SST) */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="text-xs font-black text-slate-800">
                  Plantillas Institucionales ({isCurrentVigia ? 'Vigía SST' : 'COPASST'})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  {availableTemplates.map(tpl => {
                    const missingMeeting = tpl.requiresMeeting && copasstState.meetings.length === 0;
                    return (
                      <div key={tpl.docType} className="p-3 rounded-xl border border-slate-200 bg-white flex flex-col justify-between gap-2.5">
                        <div>
                          <div className="text-[10px] font-mono font-bold text-emerald-700">{tpl.code}</div>
                          <div className="font-bold text-slate-900 mt-0.5">{tpl.title}</div>
                          <div className="text-[10px] text-slate-500 mt-1">{tpl.normativeBasis}</div>
                        </div>
                        <button
                          type="button"
                          disabled={missingMeeting}
                          onClick={() => openTemplateBuilder(tpl.docType, tpl.code, tpl.title)}
                          className="w-full py-1.5 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-500 text-white font-bold text-[11px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>{missingMeeting ? 'Requiere registrar reunión' : 'Construir / Abrir Documento'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ============================================================== */}
      {/* MODAL 1: URNA DE VOTACIÓN ELECTRÓNICA SEGURA */}
      {/* ============================================================== */}
      {isVoteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Vote className="w-4 h-4 text-emerald-600" />
                Urna Electrónica de Votación COPASST
              </h3>
              <button onClick={() => setIsVoteModalOpen(false)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleCastVote} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Ingrese su Número de Cédula o Documento de Identidad:
                </label>
                <input
                  type="text"
                  placeholder="Ej: 1020784952 o 79654120"
                  value={voterDocInput}
                  onChange={(e) => setVoterDocInput(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-mono text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                />
                <span className="text-[10px] text-slate-500 block mt-1">
                  * Solo para control de voto único. Su elección permanece 100% secreta.
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Seleccione al Candidato por quien desea Votar:
                </label>
                {validCandidates.length === 0 ? (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-2">
                    <p className="text-xs font-semibold text-amber-900">
                      Aún no hay candidatos postulados para esta elección.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setIsVoteModalOpen(false);
                        setIsCandidateModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Postular Candidato Ahora</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto p-1">
                    {validCandidates.map(candidate => {
                      const worker = workers.find(w => w.id === candidate.workerId);
                      if (!worker) return null;
                      const isSelected = selectedCandidateId === candidate.id;
                      const initials = `${worker.firstName?.[0] || ''}${worker.lastName?.[0] || ''}`.toUpperCase() || 'C';

                      return (
                        <div
                          key={candidate.id}
                          onClick={() => setSelectedCandidateId(candidate.id)}
                          className={`p-3 rounded-xl border-2 flex items-center gap-3 cursor-pointer transition-all ${isSelected
                            ? 'bg-emerald-50 border-emerald-500 shadow-xs'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                          <input
                            type="radio"
                            name="candidateRadio"
                            checked={isSelected}
                            onChange={() => setSelectedCandidateId(candidate.id)}
                            className="w-4 h-4 text-emerald-600 shrink-0"
                          />
                          {worker.photoUrl ? (
                            <img
                              src={worker.photoUrl}
                              alt={`${worker.firstName} ${worker.lastName}`}
                              className="w-12 h-12 rounded-xl object-cover border-2 border-emerald-400 shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-teal-700 text-white font-black text-sm flex items-center justify-center border-2 border-emerald-300 shrink-0">
                              {initials}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-slate-900 text-xs truncate">
                              {worker.firstName} {worker.lastName}
                            </div>
                            <div className="text-[11px] text-slate-600 truncate">
                              {worker.position} • {worker.area}
                            </div>
                            {candidate.proposalBrief && (
                              <div className="text-[10px] text-slate-500 italic truncate mt-0.5">
                                "{candidate.proposalBrief}"
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    <div
                      onClick={() => setSelectedCandidateId('VOTO_EN_BLANCO')}
                      className={`p-3 rounded-xl border-2 flex items-center gap-3 cursor-pointer transition-all ${selectedCandidateId === 'VOTO_EN_BLANCO'
                        ? 'bg-emerald-50 border-emerald-500 shadow-xs'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                        }`}
                    >
                      <input
                        type="radio"
                        name="candidateRadio"
                        checked={selectedCandidateId === 'VOTO_EN_BLANCO'}
                        onChange={() => setSelectedCandidateId('VOTO_EN_BLANCO')}
                        className="w-4 h-4 text-emerald-600 shrink-0"
                      />
                      <div className="font-bold text-slate-700 text-xs">Voto en Blanco</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsVoteModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-sm"
                >
                  Depositar Voto Secreto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: POSTULAR NUEVO CANDIDATO */}
      {/* ============================================================== */}
      {isCandidateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Plus className="w-4 h-4 text-teal-600" />
                Postular Candidato de la Base Maestra
              </h3>
              <button onClick={() => setIsCandidateModalOpen(false)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleAddCandidate} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Trabajador de la Base Maestra:
                </label>
                <select
                  value={newCandidateWorkerId}
                  onChange={(e) => setNewCandidateWorkerId(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900"
                >
                  <option value="">-- Seleccionar Trabajador --</option>
                  {workers
                    .filter(w => !copasstState.election.candidates.some(c => c.workerId === w.id))
                    .map(w => (
                      <option key={w.id} value={w.id}>
                        {w.firstName} {w.lastName} - {w.position} ({w.area})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Propuesta o Motivo de Postulación:
                </label>
                <textarea
                  rows={3}
                  placeholder="Ej: Fomentar el uso de EPP y mejorar las condiciones ergonómicas en puestos de trabajo..."
                  value={newCandidateProposal}
                  onChange={(e) => setNewCandidateProposal(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCandidateModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-teal-600 text-white font-bold"
                >
                  Confirmar Postulación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: REPRESENTANTES DEL EMPLEADOR */}
      {/* ============================================================== */}
      {isEmployerModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Building className="w-4 h-4 text-blue-600" />
                Designar Representantes del Empleador
              </h3>
              <button onClick={() => setIsEmployerModalOpen(false)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleSaveEmployerReps} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Representante Principal (Presidente del COPASST):
                </label>
                <select
                  value={employerPrincipalId}
                  onChange={(e) => setEmployerPrincipalId(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900"
                >
                  <option value="">-- Seleccionar Trabajador --</option>
                  {workers.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.firstName} {w.lastName} - {w.position}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Representante Suplente del Empleador:
                </label>
                <select
                  value={employerSuplenteId}
                  onChange={(e) => setEmployerSuplenteId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900"
                >
                  <option value="">-- Opcional / Seleccionar Suplente --</option>
                  {workers.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.firstName} {w.lastName} - {w.position}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEmployerModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-blue-600 text-white font-bold"
                >
                  Guardar Designación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: REGISTRAR REUNIÓN MENSUAL */}
      {/* ============================================================== */}
      {isMeetingModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-5 space-y-4 shadow-2xl max-h-[92vh] flex flex-col animate-in fade-in">
            <div className="flex items-center justify-between border-b pb-2 shrink-0">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-emerald-600" />
                  Registrar Sesión Ordinaria del COPASST
                </h3>
                <p className="text-[10px] text-slate-500">
                  Orden del día reglamentario (Decreto 1072 de 2015 & Res. 2013 de 1986). Diligencie o ajuste cada punto predeterminado.
                </p>
              </div>
              <button onClick={() => setIsMeetingModalOpen(false)}>
                <X className="w-4 h-4 text-slate-500 hover:text-slate-700" />
              </button>
            </div>

            <form onSubmit={handleSaveMeeting} className="space-y-4 text-xs overflow-y-auto flex-1 pr-1.5">
              {/* Metadatos Generales */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha de la Reunión:</label>
                  <input
                    type="date"
                    value={newMeetingDate}
                    onChange={(e) => setNewMeetingDate(e.target.value)}
                    required
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hora de Inicio:</label>
                  <input
                    type="text"
                    value={newMeetingTime}
                    onChange={(e) => setNewMeetingTime(e.target.value)}
                    placeholder="Ej: 09:00 AM"
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Modalidad:</label>
                  <select
                    value={newMeetingModality}
                    onChange={(e) => setNewMeetingModality(e.target.value as any)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium"
                  >
                    <option value="PRESENCIAL">Presencial</option>
                    <option value="VIRTUAL">Virtual</option>
                    <option value="HIBRIDA">Híbrida</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Lugar o Enlace:</label>
                  <input
                    type="text"
                    value={newMeetingLocation}
                    onChange={(e) => setNewMeetingLocation(e.target.value)}
                    placeholder="Sala de juntas o Enlace Meet/Teams"
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium"
                  />
                </div>
              </div>

              {/* Asistencia de los Integrantes del COPASST */}
              <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-emerald-700" />
                    <span>Verificación de Asistencia de Integrantes del COPASST:</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const allIds = copasstState.members.map(m => m.workerId);
                      setNewMeetingAttendees(allIds);
                    }}
                    className="text-[10px] font-bold text-emerald-700 hover:text-emerald-900 underline"
                  >
                    Marcar Todos Asistentes
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {copasstState.members.map(m => {
                    const w = workers.find(wrk => wrk.id === m.workerId);
                    const isChecked = newMeetingAttendees.includes(m.workerId);
                    return (
                      <label
                        key={m.id}
                        className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all ${isChecked
                          ? 'bg-white border-emerald-400 shadow-2xs'
                          : 'bg-white/60 border-slate-200 text-slate-500'
                          }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewMeetingAttendees(prev => [...prev, m.workerId]);
                            } else {
                              setNewMeetingAttendees(prev => prev.filter(id => id !== m.workerId));
                            }
                          }}
                          className="w-3.5 h-3.5 text-emerald-600 rounded"
                        />
                        <div className="truncate">
                          <span className="font-bold text-slate-800">{w ? `${w.firstName} ${w.lastName}` : 'Miembro'}</span>
                          <span className="text-[10px] text-slate-500 ml-1">({m.role} - {m.party})</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Orden del Día Pre-configurado y Editable */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between border-b pb-1.5">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Orden del Día Reglamentario (8 Puntos Pre-establecidos):</span>
                  </div>
                  <span className="text-[10px] text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full font-semibold">
                    Editable punto a punto
                  </span>
                </div>

                <div className="space-y-2.5">
                  {meetingAgendaItems.map((item, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1">
                      <div className="font-bold text-slate-800 flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center text-[10px] shrink-0 font-mono">
                          {idx + 1}
                        </span>
                        <span>{item.title}</span>
                      </div>
                      <input
                        type="text"
                        value={item.notes}
                        onChange={(e) => {
                          const val = e.target.value;
                          setMeetingAgendaItems(prev =>
                            prev.map((it, i) => i === idx ? { ...it, notes: val } : it)
                          );
                        }}
                        placeholder={`Detalle del desarrollo para: ${item.title}`}
                        className="w-full bg-slate-50 border border-slate-200 rounded p-1.5 text-[11px] text-slate-800"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Desarrollo General y Conclusiones */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">Desarrollo Integral y Conclusiones Generales del Acta:</label>
                  <button
                    type="button"
                    onClick={handleGenerateAiCommitments}
                    disabled={aiPromptLoading}
                    className="text-[10px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3 text-emerald-600" />
                    <span>Asistente IA Sugerir Conclusiones y Tareas</span>
                  </button>
                </div>
                <textarea
                  rows={4}
                  placeholder="Redacte las conclusiones consolidadas de la reunión, temas debatidos y determinaciones paritarias..."
                  value={newMeetingDiscussion}
                  onChange={(e) => setNewMeetingDiscussion(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-slate-800 text-xs"
                />
              </div>

              {aiGeneratedText && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-slate-700 space-y-1 animate-in fade-in">
                  <div className="font-bold text-emerald-800 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Sugerencia de Compromisos por Asistente IA:
                  </div>
                  <pre className="whitespace-pre-line font-sans">{aiGeneratedText}</pre>
                </div>
              )}

              {/* Observaciones o Temas Extraordinarios (Editable) */}
              <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200 space-y-1">
                <label className="font-bold text-amber-950 block">
                  Observaciones o Temas Extraordinarios del COPASST / Líder SST (Editable):
                </label>
                <textarea
                  rows={2}
                  value={newMeetingCustomObservations}
                  onChange={(e) => setNewMeetingCustomObservations(e.target.value)}
                  placeholder="Espacio para registrar cualquier solicitud especial de trabajadores, notas del líder SST o consideraciones no contempladas en los 8 puntos..."
                  className="w-full bg-white border border-amber-300 rounded-lg p-2 text-slate-800 text-xs"
                />
              </div>

              {/* Registro de compromisos */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="font-bold text-slate-800 text-[11px]">Matriz de Tareas y Compromisos Acordados:</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Descripción del compromiso..."
                    value={newCommitmentDesc}
                    onChange={(e) => setNewCommitmentDesc(e.target.value)}
                    className="sm:col-span-3 bg-white border border-slate-200 rounded p-1.5 text-xs"
                  />
                  <select
                    value={newCommitmentRespId}
                    onChange={(e) => setNewCommitmentRespId(e.target.value)}
                    className="bg-white border border-slate-200 rounded p-1.5 text-xs"
                  >
                    <option value="">-- Responsable --</option>
                    {workers.map(w => (
                      <option key={w.id} value={w.id}>{w.firstName} {w.lastName}</option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={newCommitmentDueDate}
                    onChange={(e) => setNewCommitmentDueDate(e.target.value)}
                    className="bg-white border border-slate-200 rounded p-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCommitmentDesc || !newCommitmentRespId || !newCommitmentDueDate) {
                        showNotification('Complete los campos del compromiso', 'warning');
                        return;
                      }
                      const respWorker = workers.find(w => w.id === newCommitmentRespId);
                      setTempCommitments(prev => [
                        ...prev,
                        {
                          desc: newCommitmentDesc,
                          respId: newCommitmentRespId,
                          respName: respWorker ? `${respWorker.firstName} ${respWorker.lastName}` : 'Responsable',
                          dueDate: newCommitmentDueDate
                        }
                      ]);
                      setNewCommitmentDesc('');
                      setNewCommitmentDueDate('');
                    }}
                    className="bg-emerald-600 text-white font-bold rounded p-1.5 text-xs hover:bg-emerald-500"
                  >
                    + Añadir
                  </button>
                </div>

                {tempCommitments.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {tempCommitments.map((c, idx) => (
                      <div key={idx} className="p-1.5 rounded bg-white border border-slate-200 flex justify-between items-center text-[11px]">
                        <span>• {c.desc} (Resp: {c.respName} - {c.dueDate})</span>
                        <button
                          type="button"
                          onClick={() => setTempCommitments(prev => prev.filter((_, i) => i !== idx))}
                          className="text-rose-500 hover:text-rose-700"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 shrink-0 border-t">
                <button
                  type="button"
                  onClick={() => setIsMeetingModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-sm"
                >
                  Guardar Acta de Sesión
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 5: REGISTRAR HALLAZGO & ENVIAR A ACPM */}
      {/* ============================================================== */}
      {isFindingModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                Registrar Hallazgo del COPASST / Vigía
              </h3>
              <button onClick={() => setIsFindingModalOpen(false)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleSaveFinding} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Clasificación:</label>
                  <select
                    value={newFindingClass}
                    onChange={(e) => setNewFindingClass(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                  >
                    <option value="CONDICION_INSEGURA">Condición Insegura</option>
                    <option value="NO_CONFORMIDAD">No Conformidad</option>
                    <option value="OPORTUNIDAD_MEJORA">Oportunidad de Mejora</option>
                    <option value="OBSERVACION">Observación</option>
                    <option value="INCUMPLIMIENTO">Incumplimiento Legal</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Área o Lugar:</label>
                  <input
                    type="text"
                    value={newFindingArea}
                    onChange={(e) => setNewFindingArea(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Peligro Asociado (GTC 45):</label>
                <input
                  type="text"
                  value={newFindingHazard}
                  onChange={(e) => setNewFindingHazard(e.target.value)}
                  placeholder="Ej: Físico - Iluminación o Biomecánico - Posturas"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Descripción del Hallazgo:</label>
                <textarea
                  rows={3}
                  value={newFindingDesc}
                  onChange={(e) => setNewFindingDesc(e.target.value)}
                  required
                  placeholder="Describa con precisión la situación observada..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Acción Propuesta Inmediata:</label>
                <input
                  type="text"
                  value={newFindingAction}
                  onChange={(e) => setNewFindingAction(e.target.value)}
                  placeholder="Ej: Reemplazo de equipos o demarcación de área..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="chkSendAcpm"
                  checked={sendFindingToAcpm}
                  onChange={(e) => setSendFindingToAcpm(e.target.checked)}
                  className="w-4 h-4 text-rose-600 rounded"
                />
                <label htmlFor="chkSendAcpm" className="text-rose-900 font-semibold cursor-pointer">
                  Enviar automáticamente a la Matriz ACPM Central (Sin duplicar digitación)
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsFindingModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-rose-600 text-white font-bold"
                >
                  Registrar Hallazgo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 6: REGISTRAR CAPACITACIÓN */}
      {/* ============================================================== */}
      {isTrainingModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl max-h-[92vh] flex flex-col animate-in fade-in">
            <div className="flex items-center justify-between border-b pb-2 shrink-0">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-600" />
                  Registrar Capacitación del COPASST / Vigía
                </h3>
                <p className="text-[10px] text-slate-500">
                  Estándar 1.1.7 Resolución 0312 de 2019 • Soporte digital sin duplicidad de datos
                </p>
              </div>
              <button onClick={() => setIsTrainingModalOpen(false)}>
                <X className="w-4 h-4 text-slate-500 hover:text-slate-700" />
              </button>
            </div>

            <form onSubmit={handleSaveTraining} className="space-y-3.5 text-xs overflow-y-auto flex-1 pr-1">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Tema del Curso o Taller:</label>
                <input
                  type="text"
                  placeholder="Ej: Funciones y responsabilidades legales del COPASST e investigación de AT"
                  value={newTrainingTopic}
                  onChange={(e) => setNewTrainingTopic(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Entidad Capacitadora o Instructor:</label>
                <input
                  type="text"
                  placeholder="Ej: ARL Positiva / Asesor SST Especialista"
                  value={newTrainingEntity}
                  onChange={(e) => setNewTrainingEntity(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha de Ejecución:</label>
                  <input
                    type="date"
                    value={newTrainingDate}
                    onChange={(e) => setNewTrainingDate(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Duración (Horas):</label>
                  <input
                    type="number"
                    value={newTrainingHours}
                    onChange={(e) => setNewTrainingHours(parseInt(e.target.value) || 1)}
                    min={1}
                    required
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                  />
                </div>
              </div>

              {/* Asistencia de Integrantes */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Integrantes Asistentes a la Capacitación:</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const ids = isCurrentVigia
                        ? (copasstState.vigiaProfile?.workerId ? [copasstState.vigiaProfile.workerId] : [])
                        : copasstState.members.map(m => m.workerId);
                      setNewTrainingAttendees(ids);
                    }}
                    className="text-[10px] font-bold text-emerald-700 hover:text-emerald-900 underline"
                  >
                    Marcar Todos
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {(isCurrentVigia
                    ? (copasstState.vigiaProfile?.workerId ? [workers.find(w => w.id === copasstState.vigiaProfile?.workerId)].filter(Boolean) : workers.slice(0, 4))
                    : copasstState.members.map(m => workers.find(w => w.id === m.workerId)).filter(Boolean)
                  ).map((w: any) => {
                    const isChecked = newTrainingAttendees.includes(w.id);
                    return (
                      <label
                        key={w.id}
                        className={`flex items-center gap-2 p-1.5 rounded-lg border cursor-pointer transition-all ${isChecked
                          ? 'bg-white border-emerald-400 font-bold text-slate-900 shadow-2xs'
                          : 'bg-white/60 border-slate-200 text-slate-600'
                          }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewTrainingAttendees(prev => [...prev, w.id]);
                            } else {
                              setNewTrainingAttendees(prev => prev.filter(id => id !== w.id));
                            }
                          }}
                          className="w-3.5 h-3.5 text-emerald-600 rounded"
                        />
                        <span className="truncate">{w.firstName} {w.lastName}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Carga Real de Archivo de Evidencia */}
              <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200 space-y-2">
                <label className="font-bold text-amber-950 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-amber-700" />
                  <span>Soporte Digital de la Capacitación (Foto, PDF o Registro):</span>
                </label>

                <input
                  type="file"
                  ref={trainingFileInputRef}
                  onChange={handleTrainingFileUpload}
                  accept=".pdf,image/*,.docx,.xlsx"
                  className="hidden"
                />

                {newTrainingEvidenceFile ? (
                  <div className="p-2.5 bg-white rounded-lg border border-emerald-300 flex items-center justify-between shadow-2xs">
                    <div className="flex items-center gap-2 truncate">
                      <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div className="truncate">
                        <div className="font-bold text-slate-900 truncate">{newTrainingEvidenceFile.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{newTrainingEvidenceFile.size}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => trainingFileInputRef.current?.click()}
                        className="text-[10px] text-blue-700 hover:text-blue-900 font-bold underline"
                      >
                        Cambiar
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewTrainingEvidenceFile(null)}
                        className="text-[10px] text-rose-600 hover:text-rose-800 font-bold underline ml-1"
                      >
                        Quitar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => trainingFileInputRef.current?.click()}
                    className="w-full py-2.5 px-3 border-2 border-dashed border-amber-300 hover:border-amber-400 bg-white rounded-xl text-center flex flex-col items-center justify-center gap-1 text-slate-600 hover:text-slate-900 transition-all"
                  >
                    <Upload className="w-5 h-5 text-amber-600" />
                    <span className="font-bold text-xs text-amber-900">
                      Haga clic para subir Foto, Certificado o Lista de Asistencia (PDF / Imagen)
                    </span>
                    <span className="text-[10px] text-slate-500">Formatos permitidos: PDF, JPG, PNG, DOCX</span>
                  </button>
                )}
              </div>

              {/* Observaciones o Notas */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Notas u Observaciones del Taller:</label>
                <textarea
                  rows={2}
                  value={newTrainingNotes}
                  onChange={(e) => setNewTrainingNotes(e.target.value)}
                  placeholder="Observaciones sobre evaluación de eficacia, retroalimentación o compromisos post-capacitación..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 text-xs"
                />
              </div>

              {/* Banner de Cero Duplicidad */}
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[10px] text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  <strong>Cero duplicidad (1.1.7):</strong> Este registro alimenta directamente el Estándar 1.1.7 y anexa la constancia al expediente digital de cada trabajador asistente.
                </span>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 shrink-0 border-t">
                <button
                  type="button"
                  onClick={() => setIsTrainingModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold shadow-sm"
                >
                  Guardar Capacitación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 7: REGISTRAR ACTUACIÓN DEL VIGÍA */}
      {/* ============================================================== */}
      {isActuationModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Plus className="w-4 h-4 text-teal-600" />
                Registrar Actuación de Vigilancia en Campo
              </h3>
              <button onClick={() => setIsActuationModalOpen(false)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleSaveActuation} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Tipo de Actuación:</label>
                <select
                  value={newActuationType}
                  onChange={(e) => setNewActuationType(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                >
                  <option value="INSPECCION">Inspección de Puestos o Instalaciones</option>
                  <option value="CONDICION_INSEGURA">Reporte de Condición Insegura</option>
                  <option value="RECOMENDACION">Recomendación de Seguridad</option>
                  <option value="CAPACITACION">Participación en Capacitación</option>
                  <option value="INVESTIGACION_ACCIDENTE">Investigación de Accidente de Trabajo</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Descripción de la Actuación:</label>
                <textarea
                  rows={3}
                  value={newActuationDesc}
                  onChange={(e) => setNewActuationDesc(e.target.value)}
                  required
                  placeholder="Detalle la actividad desarrollada y hallazgos encontrados..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Hallazgo Asociado (Opcional):</label>
                <input
                  type="text"
                  value={newActuationFinding}
                  onChange={(e) => setNewActuationFinding(e.target.value)}
                  placeholder="Ej: Cableado defectuoso en estación de corte..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div className="p-2.5 rounded-lg bg-teal-50 border border-teal-200 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="chkActuationAcpm"
                  checked={sendActuationToAcpm}
                  onChange={(e) => setSendActuationToAcpm(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded"
                />
                <label htmlFor="chkActuationAcpm" className="text-teal-900 font-semibold cursor-pointer">
                  Enviar hallazgo a la Matriz ACPM Central
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsActuationModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-teal-600 text-white font-bold"
                >
                  Guardar Actuación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tablero de Firma Táctil para Participantes de Reunión */}
      {touchSigMeetingId && (() => {
        const targetMeeting = copasstState.meetings.find(m => m.id === touchSigMeetingId);
        if (!targetMeeting) return null;
        return (
          <CopasstTouchSignatureModal
            meeting={targetMeeting}
            onClose={() => setTouchSigMeetingId(null)}
            onSaveSignature={(workerId, dataUrl) => {
              signMeetingMember(targetMeeting.id, workerId, dataUrl);
              showNotification('Firma manuscrita digitalizada guardada con trazabilidad en el acta', 'success');
            }}
          />
        );
      })()}

      {/* Modal Constructor Documental Híbrido (AGAE + Word + PDF + Firma) */}
      {hybridModalDoc && (
        <CopasstHybridDocumentModal
          initialDoc={hybridModalDoc}
          copasstState={copasstState}
          organization={organization}
          workers={workers}
          onClose={() => setHybridModalDoc(null)}
          onSaveDoc={updated => {
            saveCopasstHybridDocument(updated);
            setHybridModalDoc(updated);
          }}
          onPreviewPdf={(uri, fileName) => setPdfPreviewModal({ uri, fileName })}
        />
      )}

      {/* Modal de Edición y Firma de Actas Oficiales */}
      {editingDocModal && (
        <CopasstDocumentEditorModal
          docType={editingDocModal.docType}
          meeting={editingDocModal.meeting}
          copasstState={copasstState}
          workers={workers}
          onClose={() => setEditingDocModal(null)}
          onSaveContent={updateCopasstDocumentContent}
          onUpdateMeeting={(meetingId, updatedData) => {
            updateCopasstMeeting(meetingId, updatedData);
            setEditingDocModal(prev =>
              prev && prev.meeting?.id === meetingId
                ? { ...prev, meeting: { ...prev.meeting, ...updatedData } }
                : prev
            );
          }}
          onSaveSignature={saveCopasstDocumentSignature}
          onSyncMeetingSignature={signMeetingMember}
          onRemoveSignature={removeCopasstDocumentSignature}
          onPreviewPdf={() =>
            handlePreviewOfficialPdf(editingDocModal.docType, editingDocModal.meeting)
          }
          onDownloadPdf={() =>
            handleDownloadOfficialPdf(editingDocModal.docType, editingDocModal.meeting)
          }
        />
      )}

      {/* Modal de Vista Previa de Documento Oficial PDF */}
      {pdfPreviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="text-sm font-black text-slate-900">
                Vista Previa Oficial — {pdfPreviewModal.fileName}
              </div>
              <button
                type="button"
                onClick={() => setPdfPreviewModal(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <iframe title="Vista previa PDF COPASST" src={pdfPreviewModal.uri} className="w-full flex-1 bg-slate-100" />
          </div>
        </div>
      )}

    </div>
  );
};
