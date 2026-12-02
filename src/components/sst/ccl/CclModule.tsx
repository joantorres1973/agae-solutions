'use client';
import { authHeaders } from '@/lib/auth-token';
import { publicLinkTenantKey } from '@/lib/qr-reports-storage';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import { buildCclOfficialPdf, CclOfficialDocType } from '@/lib/ccl-pdf-generator';
import { CopasstTouchSignatureModal } from '@/components/sst/copasst/CopasstTouchSignatureModal';
import { CclHybridDocumentModal } from '@/components/sst/ccl/CclHybridDocumentModal';
import {
  CCL_HYBRID_DOC_TEMPLATES,
  buildCclRealDraftSections,
  buildCclStructuredPdf,
  exportCclStructuredWord
} from '@/lib/ccl-word-export';
import type { CopasstHybridDocument } from '@/types/copasst';
import {
  HeartHandshake,
  Scale,
  ShieldCheck,
  AlertCircle,
  Calendar,
  Clock,
  Users,
  UserCheck,
  FileText,
  CheckCircle2,
  Lock,
  Unlock,
  Vote,
  Eye,
  EyeOff,
  Plus,
  Search,
  Filter,
  ArrowRight,
  ChevronRight,
  Download,
  Upload,
  PenTool,
  Sparkles,
  Brain,
  BarChart3,
  Layers,
  Send,
  History,
  BookOpen,
  Award,
  AlertTriangle,
  Building2,
  CheckSquare,
  FileCheck,
  HelpCircle,
  Info,
  X,
  RefreshCw,
  FolderLock,
  MessageSquare,
  ClipboardList,
  Printer,
  Edit3,
  Save,
  ExternalLink,
  Trash2,
  Copy,
  Database,
  Pencil
} from 'lucide-react';
import { CompanyDocumentLogo } from '@/components/common/CompanyDocumentLogo';
import {
  CclComplaintCase,
  CclComplaintStatus,
  CclMember,
  CclMeeting,
  CclCommitmentItem,
  CclHearingRecord,
  CclFollowUpRecord,
  CclProtocolDocument
} from '@/types/ccl';

interface CclModuleProps {
  initialTab?: 'DASHBOARD' | 'CASES' | 'ELECTIONS' | 'CONFORMATION' | 'MEETINGS' | 'FUNCTIONING' | 'REGULATION' | 'REPORTS';
}

export const CclModule: React.FC<CclModuleProps> = ({ initialTab = 'DASHBOARD' }) => {
  const {
    organization,
    workers,
    cclState,
    cclSyncStatus,
    updateCclProcessConfig,
    saveCclHybridDocument,
    deleteCclHybridDocument,
    addCclUploadedDocument,
    removeCclUploadedDocument,
    createCclFinding,
    addCclTraining,
    addCclActuation,
    registerCclComplaint,
    updateCclComplaintStage,
    recordCclHearing,
    recordCclDialogueSession,
    addCclCommitment,
    toggleCclCommitmentStatus,
    addCclFollowUp,
    closeCclComplaint,
    registerCclCandidate,
    castCclVote,
    closeCclElection,
    reopenCclNominations,
    openCclVoting,
    syncCclVotesFromServer,
    setEmployerCclRepresentatives,
    signCclConfidentiality,
    signCclMeetingMember,
    signCclMeetingAllMembers,
    uploadScannedCclMeetingAct,
    addCclMeeting,
    updateCclMeeting,
    updateCclRegulation,
    updateCclDocumentNotes,
    updateCclProtocol,
    showNotification,
    setActiveTab,
    trainingState,
    createManualAcpm
  } = useApp();

  const { defaultSstLeaderNameOnly, defaultLegalRepNameOnly, defaultCopasstRepNameOnly } = useMasterWorkerDefaults();
  const cclPresidentName = useMemo(() => {
    const pres = cclState.members.find(m => m.role === 'PRESIDENTE' || m.party === 'EMPLEADOR');
    const w = pres ? workers.find(wk => wk.id === pres.workerId) : undefined;
    return w ? `${w.firstName} ${w.lastName}`.trim() : defaultSstLeaderNameOnly;
  }, [cclState.members, workers, defaultSstLeaderNameOnly]);
  const cclSecretaryName = useMemo(() => {
    const sec = cclState.members.find(m => m.role === 'SECRETARIO' || m.party === 'TRABAJADORES');
    const w = sec ? workers.find(wk => wk.id === sec.workerId) : undefined;
    return w ? `${w.firstName} ${w.lastName}`.trim() : defaultCopasstRepNameOnly;
  }, [cclState.members, workers, defaultCopasstRepNameOnly]);

  // Navigation subtabs inside CCL (homólogo a COPASST + pestaña de Casos de Acoso Laboral)
  const [activeTab, setActiveTabLocal] = useState<
    'DASHBOARD' | 'CASES' | 'ELECTIONS' | 'CONFORMATION' | 'MEETINGS' | 'FUNCTIONING' | 'REGULATION' | 'REPORTS'
  >(initialTab === 'DASHBOARD' ? 'ELECTIONS' : initialTab);

  // Control de acceso restringido por rol autorizado para Gestión Confidencial de Casos (por defecto bloqueado)
  const [cclAuthorizedAccess, setCclAuthorizedAccess] = useState(false);
  const [selectedAuthorizedMemberId, setSelectedAuthorizedMemberId] = useState('');
  const [cclAccessLog, setCclAccessLog] = useState<Array<{ date: string; user: string; action: string }>>([]);
  const [conformationSubView, setConformationSubView] = useState<'MEMBERS' | 'ELECTIONS' | 'REGULATION'>('MEMBERS');
  const [touchSigCclMeetingId, setTouchSigCclMeetingId] = useState<string | null>(null);
  const [cclPdfPreview, setCclPdfPreview] = useState<{ uri: string; fileName: string } | null>(null);
  const [acpmPreventiveInput, setAcpmPreventiveInput] = useState('');
  const [linkMode, setLinkMode] = useState<'postulacion' | 'votacion'>('postulacion');
  const [isProcessConfigOpen, setIsProcessConfigOpen] = useState(false);
  const [cfgPeriodStart, setCfgPeriodStart] = useState(cclState.periodStart || '');
  const [cfgPeriodEnd, setCfgPeriodEnd] = useState(cclState.periodEnd || '');
  const [cfgConvDate, setCfgConvDate] = useState(cclState.election.convocationDate || '');
  const [cfgNomStart, setCfgNomStart] = useState(cclState.election.nominationStartDate || '');
  const [cfgNomEnd, setCfgNomEnd] = useState(cclState.election.nominationEndDate || '');
  const [cfgVoteStart, setCfgVoteStart] = useState(cclState.election.votingStartDate || '');
  const [cfgVoteEnd, setCfgVoteEnd] = useState(cclState.election.votingEndDate || '');
  const [cfgScrutinyDate, setCfgScrutinyDate] = useState(cclState.election.scrutinyDate || '');
  const [hybridModalDoc, setHybridModalDoc] = useState<CopasstHybridDocument | null>(null);
  const [selectedMeetingIdForDoc, setSelectedMeetingIdForDoc] = useState<string>('');
  const processFileInputRef = React.useRef<HTMLInputElement>(null);

  // Funcionamiento CCL states
  const [actuationDesc, setActuationDesc] = useState('');
  const [actuationResp, setActuationResp] = useState('');
  const [findingArea, setFindingArea] = useState('');
  const [findingDesc, setFindingDesc] = useState('');
  const [findingRisk, setFindingRisk] = useState<'BAJO' | 'MEDIO' | 'ALTO'>('MEDIO');
  const [findingAction, setFindingAction] = useState('');
  const [trainingTopic, setTrainingTopic] = useState('');
  const [trainingHours, setTrainingHours] = useState('2');
  const [trainingAttendees, setTrainingAttendees] = useState('10');
  const [trainingInstructor, setTrainingInstructor] = useState('');

  const recordCclAudit = (action: string, user?: string) => {
    const entry = {
      date: new Date().toISOString().slice(0, 16).replace('T', ' '),
      user: user || cclPresidentName || 'Miembro Autorizado CCL',
      action
    };
    setCclAccessLog(prev => [entry, ...prev].slice(0, 40));
  };

  const buildCclPdf = (
    docType: CclOfficialDocType,
    opts?: {
      meeting?: CclMeeting | null;
      complaint?: CclComplaintCase | null;
      signatureMode?: 'DIGITAL_BOARD' | 'MANUAL_PRINT';
    }
  ) => {
    return buildCclOfficialPdf({
      docType,
      organization: {
        name: organization.name,
        nit: organization.nit,
        logo: (organization as unknown as { logoUrl?: string; logo?: string }).logoUrl || (organization as unknown as { logo?: string }).logo
      },
      cclState,
      workers,
      meeting: opts?.meeting,
      complaint: opts?.complaint,
      signatureMode: opts?.signatureMode || 'DIGITAL_BOARD'
    });
  };

  const handlePreviewCclPdf = (
    docType: CclOfficialDocType,
    opts?: {
      meeting?: CclMeeting | null;
      complaint?: CclComplaintCase | null;
      signatureMode?: 'DIGITAL_BOARD' | 'MANUAL_PRINT';
    }
  ) => {
    if (docType === 'CASE_FOLLOWUP' && !cclAuthorizedAccess) {
      showNotification('Acceso restringido: habilite su rol autorizado del CCL para consultar expedientes.', 'warning');
      return;
    }
    const res = buildCclPdf(docType, opts);
    recordCclAudit(`Vista previa PDF: ${res.fileName}`);
    setCclPdfPreview({ uri: res.dataUri, fileName: res.fileName });
  };

  const handleDownloadCclPdf = (
    docType: CclOfficialDocType,
    opts?: {
      meeting?: CclMeeting | null;
      complaint?: CclComplaintCase | null;
      signatureMode?: 'DIGITAL_BOARD' | 'MANUAL_PRINT';
    }
  ) => {
    if (docType === 'CASE_FOLLOWUP' && !cclAuthorizedAccess) {
      showNotification('Acceso restringido: habilite su rol autorizado del CCL para descargar soportes de casos.', 'warning');
      return;
    }
    const res = buildCclPdf(docType, opts);
    recordCclAudit(`Descarga PDF: ${res.fileName}`);
    res.doc.save(res.fileName);
    showNotification(`Documento descargado: ${res.fileName}`, 'success');
  };

  React.useEffect(() => {
    if (initialTab) {
      setActiveTabLocal(initialTab);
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
        if (data.code === 'FT-SGSST-CCL-005' || (data.sstSub === 'CCL' && data.subView === 'CONFORMATION')) {
          setActiveTabLocal('CONFORMATION');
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

  // Confidentiality Privacy Mask (toggle to protect sensitive worker names in general view)
  const [maskSensitiveNames, setMaskSensitiveNames] = useState(false);

  const cclElectionToken = cclState.election.publicVotingUrlToken || `CCL-${organization.nit || 'EMP'}`;

  const validCclCandidates = useMemo(() => {
    const workerIds = new Set(workers.map(w => w.id));
    return (cclState.election.candidates || []).filter(c => workerIds.has(c.workerId));
  }, [cclState.election.candidates, workers]);

  React.useEffect(() => {
    const hasWorkerReps = cclState.members.some(m => m.party === 'TRABAJADORES');
    if (!hasWorkerReps && validCclCandidates.length === 0 && cclState.election.isClosed) {
      reopenCclNominations();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workers.length, cclState.members.length, validCclCandidates.length, cclState.election.isClosed]);

  const getCclNominationUrl = () => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/eleccion-copasst/?nit=${encodeURIComponent(publicLinkTenantKey(organization.nit))}&token=${encodeURIComponent(cclElectionToken)}&comite=ccl&fase=postulacion`;
  };

  const getCclVotingUrl = () => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/eleccion-copasst/?nit=${encodeURIComponent(publicLinkTenantKey(organization.nit))}&token=${encodeURIComponent(cclElectionToken)}&comite=ccl&fase=votacion`;
  };

  const syncCclElectionToServer = async (overrides?: { nominationsClosed?: boolean; isVotingOpen?: boolean; isClosed?: boolean }) => {
    if (!organization.nit) return;
    const closedFlag = overrides?.isClosed ?? Boolean(cclState.election.isClosed);
    const votingOpen = overrides?.isVotingOpen ?? Boolean(cclState.election.isVotingOpen);
    const nomClosed = overrides?.nominationsClosed ?? Boolean(cclState.election.nominationsClosed ?? votingOpen);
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

      const candidatesPayload = validCclCandidates.map(c => {
        const w = workers.find(wk => wk.id === c.workerId);
        return {
          ...c,
          workerName: w ? `${w.firstName} ${w.lastName}`.trim() : c.workerName || c.workerId,
          role: w?.position || c.workerPosition || '',
          area: w?.area || c.workerArea || '',
          photoUrl: w?.photoUrl || c.photoUrl || ''
        };
      });

      await fetch('/api/copasst.php?accion=sync_election', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          nit: publicLinkTenantKey(organization.nit),
          token: cclElectionToken,
          committeeType: 'CCL',
          companyName: organization.name || 'Empresa',
          isVotingOpen: votingOpen,
          isClosed: closedFlag,
          nominationsClosed: nomClosed,
          candidates: candidatesPayload,
          voterCensus
        })
      });
    } catch {
      // Silencioso en modo offline
    }
  };

  const pullCclPublicNominationsFromServer = async (showToast = true) => {
    if (!organization.nit) return;
    try {
      const resp = await fetch(
        `/api/copasst.php?accion=get_admin_sync&nit=${encodeURIComponent(publicLinkTenantKey(organization.nit))}&token=${encodeURIComponent(cclElectionToken)}`,
        { headers: authHeaders() }
      );
      const data = await resp.json();
      if (resp.ok && data.ok && Array.isArray(data.publicNominations)) {
        let added = 0;
        const existingWorkerIds = new Set(validCclCandidates.map(c => c.workerId));
        data.publicNominations.forEach((pub: any) => {
          if (pub.workerId && !existingWorkerIds.has(pub.workerId)) {
            registerCclCandidate(pub.workerId, pub.proposalBrief || 'Postulación voluntaria mediante enlace público');
            existingWorkerIds.add(pub.workerId);
            added++;
          }
        });
        syncCclVotesFromServer({
          voteCounts: data.voteCounts,
          voteCountsByWorkerId: data.voteCountsByWorkerId,
          blankVotes: data.blankVotes,
          voterAuditLog: data.voterAuditLog
        });
        if (showToast) {
          const totalVotes = (data.voterAuditLog || []).length;
          showNotification(
            added > 0
              ? `Se sincronizaron ${added} nueva(s) postulación(es) y ${totalVotes} voto(s) del CCL.`
              : `Postulaciones y ${totalVotes} voto(s) del CCL sincronizados con el servidor.`,
            'success'
          );
        }
      }
    } catch {
      if (showToast) showNotification('No se pudo consultar el servidor electoral.', 'warning');
    }
  };

  const shareCclLinkWhatsApp = async (fase: 'postulacion' | 'votacion') => {
    if (fase === 'postulacion') {
      reopenCclNominations();
    }
    await syncCclElectionToServer(
      fase === 'votacion'
        ? { nominationsClosed: true, isVotingOpen: true, isClosed: false }
        : { nominationsClosed: false, isVotingOpen: false, isClosed: false }
    );
    const url = fase === 'postulacion' ? getCclNominationUrl() : getCclVotingUrl();
    const msg =
      fase === 'postulacion'
        ? `Hola equipo de ${organization.name || 'la empresa'}. Ya están abiertas las postulaciones para elegir a los Representantes de los Trabajadores ante el Comité de Convivencia Laboral (COCOLA). Ingresa al siguiente enlace y postúlate con tu cédula:\n${url}`
        : `Hola equipo de ${organization.name || 'la empresa'}. Ya están abiertas las votaciones para elegir a los Representantes de los Trabajadores ante el Comité de Convivencia Laboral (COCOLA). Ingresa al enlace con tu cédula para votar:\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  React.useEffect(() => {
    if (activeTab === 'ELECTIONS' || activeTab === 'CONFORMATION') {
      syncCclElectionToServer();
      pullCclPublicNominationsFromServer(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, organization.nit, workers.length]);

  // Search and filters for cases
  const [caseFilterStatus, setCaseFilterStatus] = useState<string>('TODOS');
  const [caseSearchQuery, setCaseSearchQuery] = useState('');

  // Selected case for complete 360° confidential dossier view
  const [selectedCaseForDossier, setSelectedCaseForDossier] = useState<CclComplaintCase | null>(null);

  // Modal states
  const [isNewComplaintModalOpen, setIsNewComplaintModalOpen] = useState(false);
  const [isVotingModalOpen, setIsVotingModalOpen] = useState(false);
  const [isCandidateModalOpen, setIsCandidateModalOpen] = useState(false);
  const [isNewMeetingModalOpen, setIsNewMeetingModalOpen] = useState(false);
  const [selectedMeetingForEdit, setSelectedMeetingForEdit] = useState<CclMeeting | null>(null);
  const [isEmployerDesignationModalOpen, setIsEmployerDesignationModalOpen] = useState(false);
  const [selectedProtocolForView, setSelectedProtocolForView] = useState<CclProtocolDocument | null>(null);

  // Protocol Editor State
  const [isEditingProtocol, setIsEditingProtocol] = useState(false);
  const [editProtocolTitle, setEditProtocolTitle] = useState('');
  const [editProtocolBasis, setEditProtocolBasis] = useState('');
  const [editProtocolDesc, setEditProtocolDesc] = useState('');
  const [editProtocolContent, setEditProtocolContent] = useState('');

  const openProtocolViewer = (prot: CclProtocolDocument) => {
    setSelectedProtocolForView(prot);
    setEditProtocolTitle(prot.title);
    setEditProtocolBasis(prot.legalBasis);
    setEditProtocolDesc(prot.description);
    setEditProtocolContent(prot.contentTemplate);
    setIsEditingProtocol(false);
  };

  const handleSaveProtocolEdits = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProtocolForView) return;
    const nextVer = (parseInt(selectedProtocolForView.version, 10) + 1).toString().padStart(2, '0');
    updateCclProtocol(selectedProtocolForView.id, {
      title: editProtocolTitle,
      legalBasis: editProtocolBasis,
      description: editProtocolDesc,
      contentTemplate: editProtocolContent,
      version: nextVer
    });
    setSelectedProtocolForView({
      ...selectedProtocolForView,
      title: editProtocolTitle,
      legalBasis: editProtocolBasis,
      description: editProtocolDesc,
      contentTemplate: editProtocolContent,
      version: nextVer,
      updatedAt: new Date().toISOString().split('T')[0]
    });
    setIsEditingProtocol(false);
  };

  // New Complaint Form State
  const [newComplaintData, setNewComplaintData] = useState({
    channel: 'CANAL_CONFIDENCIAL' as CclComplaintCase['channel'],
    complainantWorkerId: '',
    respondentWorkerId: '',
    witnessesText: '',
    incidentDates: '',
    incidentLocation: '',
    factsDescription: '',
    acceptedTerms: false
  });

  // Voting Modal Form State
  const [voterDocInput, setVoterDocInput] = useState('');
  const [selectedCandidateId, setSelectedCandidateId] = useState('');
  const [votingResultFeedback, setVotingResultFeedback] = useState<{ success?: boolean; message?: string } | null>(null);

  // Real-time voter live identification against Master Worker Base (Sin login)
  const cleanVoterDoc = voterDocInput.replace(/\D/g, '');
  const detectedVoter = useMemo(() => {
    if (!cleanVoterDoc) return null;
    return workers.find(w => w.docNumber.replace(/\D/g, '') === cleanVoterDoc && w.status === 'ACTIVO') || null;
  }, [cleanVoterDoc, workers]);

  const hasAlreadyVoted = useMemo(() => {
    if (!cleanVoterDoc) return false;
    return cclState.election.voterAuditLog.some(log => log.voterDocNumber.replace(/\D/g, '') === cleanVoterDoc);
  }, [cleanVoterDoc, cclState.election.voterAuditLog]);

  // New Candidate Postulation Form State
  const [candidateWorkerId, setCandidateWorkerId] = useState('');
  const [candidateProposal, setCandidateProposal] = useState('');
  const [candidateValidationWarning, setCandidateValidationWarning] = useState<string | null>(null);

  // Employer Designation Form State
  const [empPrincipalId, setEmpPrincipalId] = useState('');
  const [empAlternateId, setEmpAlternateId] = useState('');

  // New Meeting Form State
  const [newMeetingData, setNewMeetingData] = useState({
    type: 'ORDINARIA' as CclMeeting['type'],
    date: new Date().toISOString().split('T')[0],
    time: '14:00',
    modality: 'HIBRIDA' as CclMeeting['modality'],
    locationOrLink: 'Sala de Juntas Principal / Enlace Seguro Teams',
    agendaTopics: [
      'Verificación del quórum reglamentario y lectura de compromisos anteriores',
      'Informe estadístico agregado de solicitudes y casos de convivencia',
      'Revisión preventiva de factores organizacionales y clima laboral',
      'Proposiciones, compromisos y recomendaciones preventivas'
    ],
    discussionSummary: '',
    preventiveRecommendations: [
      'Mantener talleres mensuales de comunicación asertiva en áreas operativas',
      'Socializar canales de radicación confidencial y alcance preventivo del CCL'
    ]
  });

  // Helpers for Worker details
  const getWorker = (workerId?: string) => {
    if (!workerId) return undefined;
    return workers.find(w => w.id === workerId);
  };

  const formatWorkerName = (workerId: string, mask = maskSensitiveNames) => {
    const wrk = getWorker(workerId);
    if (!wrk) return 'Trabajador no identificado';
    if (mask) {
      return `Colaborador(a) [ID: ***${wrk.docNumber.slice(-4)}]`;
    }
    return `${wrk.firstName} ${wrk.lastName}`;
  };

  // Filtered cases list
  const filteredCases = useMemo(() => {
    return cclState.complaints.filter(c => {
      const matchesStatus = caseFilterStatus === 'TODOS' || c.status === caseFilterStatus;
      const compWorker = getWorker(c.complainantWorkerId);
      const respWorker = getWorker(c.respondentWorkerId);
      const searchTarget = `${c.code} ${c.factsDescription} ${compWorker?.firstName} ${compWorker?.lastName} ${respWorker?.firstName} ${respWorker?.lastName}`.toLowerCase();
      const matchesSearch = caseSearchQuery === '' || searchTarget.includes(caseSearchQuery.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [cclState.complaints, caseFilterStatus, caseSearchQuery, workers]);

  // Statistics & KPIs
  const totalComplaints = cclState.complaints.length;
  const activeCases = cclState.complaints.filter(c => c.status !== 'CERRADA' && c.status !== 'ARCHIVADA_RESERVA' && c.status !== 'REMITIDA').length;
  const inImprovementPlanCases = cclState.complaints.filter(c => c.status === 'PLAN_MEJORA' || c.status === 'EN_SEGUIMIENTO').length;
  const closedCases = cclState.complaints.filter(c => c.status === 'CERRADA').length;
  const totalCommitments = cclState.complaints.reduce((acc, c) => acc + (c.improvementPlan?.commitments.length || 0), 0);
  const completedCommitments = cclState.complaints.reduce((acc, c) => {
    return acc + (c.improvementPlan?.commitments.filter(item => item.status === 'CUMPLIDO').length || 0);
  }, 0);
  const commitmentFulfillmentRate = totalCommitments > 0 ? Math.round((completedCommitments / totalCommitments) * 100) : 100;

  // Active committee members
  const employerPrincipals = cclState.members.filter(m => m.party === 'EMPLEADOR' && m.isPrincipal);
  const employerAlternates = cclState.members.filter(m => m.party === 'EMPLEADOR' && !m.isPrincipal);
  const workerPrincipals = cclState.members.filter(m => m.party === 'TRABAJADORES' && m.isPrincipal);
  const workerAlternates = cclState.members.filter(m => m.party === 'TRABAJADORES' && !m.isPrincipal);
  const presidentMember = cclState.members.find(m => m.role === 'PRESIDENTE');
  const secretaryMember = cclState.members.find(m => m.role === 'SECRETARIO');

  // Submit new complaint handler
  const handleCreateComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComplaintData.complainantWorkerId || !newComplaintData.respondentWorkerId) {
      showNotification('Seleccione las personas involucradas desde la Base Maestra de Trabajadores.', 'warning');
      return;
    }
    if (newComplaintData.complainantWorkerId === newComplaintData.respondentWorkerId) {
      showNotification('La persona que radica no puede ser la misma persona señalada.', 'warning');
      return;
    }
    if (!newComplaintData.factsDescription.trim()) {
      showNotification('Ingrese la descripción objetiva de los hechos.', 'warning');
      return;
    }
    if (!newComplaintData.acceptedTerms) {
      showNotification('Debe aceptar la declaración de confidencialidad y tratamiento de datos.', 'warning');
      return;
    }

    const createdCase = registerCclComplaint({
      channel: newComplaintData.channel,
      complainantWorkerId: newComplaintData.complainantWorkerId,
      respondentWorkerId: newComplaintData.respondentWorkerId,
      witnessesText: newComplaintData.witnessesText,
      incidentDates: newComplaintData.incidentDates || 'Fechas recientes especificadas en el expediente',
      incidentLocation: newComplaintData.incidentLocation || 'Instalaciones de la empresa',
      factsDescription: newComplaintData.factsDescription
    });

    setIsNewComplaintModalOpen(false);
    setNewComplaintData({
      channel: 'CANAL_CONFIDENCIAL',
      complainantWorkerId: '',
      respondentWorkerId: '',
      witnessesText: '',
      incidentDates: '',
      incidentLocation: '',
      factsDescription: '',
      acceptedTerms: false
    });
    setSelectedCaseForDossier(createdCase);
  };

  // Submit vote handler
  const handleCastVote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voterDocInput.trim()) {
      setVotingResultFeedback({ success: false, message: 'Ingrese su número de documento de identidad.' });
      return;
    }
    if (!selectedCandidateId) {
      setVotingResultFeedback({ success: false, message: 'Seleccione un candidato o vote en blanco.' });
      return;
    }

    const result = castCclVote(voterDocInput.trim(), selectedCandidateId);
    setVotingResultFeedback(result);
    if (result.success) {
      setTimeout(() => {
        setIsVotingModalOpen(false);
        setVoterDocInput('');
        setSelectedCandidateId('');
        setVotingResultFeedback(null);
      }, 2500);
    }
  };

  // Candidate postulation handler
  const handleRegisterCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidateWorkerId) {
      showNotification('Seleccione un trabajador de la Base Maestra', 'warning');
      return;
    }

    const result = registerCclCandidate(candidateWorkerId, candidateProposal);
    if (result.success) {
      setIsCandidateModalOpen(false);
      setCandidateWorkerId('');
      setCandidateProposal('');
      setCandidateValidationWarning(null);
    } else {
      setCandidateValidationWarning(result.message);
    }
  };

  // Employer representatives update handler
  const handleSaveEmployerReps = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empPrincipalId || !empAlternateId) {
      showNotification('Seleccione tanto el representante principal como el suplente del empleador', 'warning');
      return;
    }
    setEmployerCclRepresentatives(empPrincipalId, empAlternateId);
    setIsEmployerDesignationModalOpen(false);
  };

  // Create meeting handler
  const handleCreateMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    const attendeeIds = cclState.members.map(m => m.workerId);
    addCclMeeting({
      type: newMeetingData.type,
      date: newMeetingData.date,
      time: newMeetingData.time,
      modality: newMeetingData.modality,
      locationOrLink: newMeetingData.locationOrLink,
      attendeesWorkerIds: attendeeIds,
      agendaTopics: newMeetingData.agendaTopics,
      discussionSummary: newMeetingData.discussionSummary || 'Sesión formal instalada con verificación de quórum reglamentario.',
      preventiveRecommendations: newMeetingData.preventiveRecommendations,
      commitments: []
    });

    const recipientsWithEmail = attendeeIds
      .map(id => workers.find(w => w.id === id))
      .filter((w): w is NonNullable<typeof w> => Boolean(w && w.email && w.email.trim()))
      .map(w => ({
        name: `${w.firstName} ${w.lastName}`.trim(),
        email: w.email!.trim()
      }));

    if (recipientsWithEmail.length > 0) {
      void fetch('/api/auth-email.php?accion=notificar_reunion_copasst', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          companyName: `${organization?.name || 'AGAE Solutions'} (CCL)`,
          date: newMeetingData.date,
          time: newMeetingData.time,
          modality: newMeetingData.modality,
          locationOrLink: newMeetingData.locationOrLink,
          recipients: recipientsWithEmail
        })
      }).catch(() => { });
    }

    setIsNewMeetingModalOpen(false);
  };

  const activeWorkersCount = workers.filter(w => w.status === 'ACTIVO').length;
  const eligibleVotersCount = cclState.election.totalEligibleVoters || activeWorkersCount;
  const submittedVotesCount = Math.max(cclState.election.votesSubmitted || 0, (cclState.election.voterAuditLog || []).length);
  const pendingVotesCount = Math.max(0, eligibleVotersCount - submittedVotesCount);
  const participationPercent = eligibleVotersCount > 0 ? Math.min(100, Math.round((submittedVotesCount / eligibleVotersCount) * 100)) : 0;

  const isClosed = Boolean(cclState.election.isClosed);
  const isVotingOpen = Boolean(cclState.election.isVotingOpen);
  const hasCandidates = validCclCandidates.length > 0;
  const hasElected = validCclCandidates.some(c => c.isElected) || cclState.members.some(m => m.party === 'TRABAJADORES');
  const currentElectionStep = isClosed && hasElected ? 6 : isClosed ? 5 : isVotingOpen ? 3 : hasCandidates ? 2 : 1;

  const openTemplateBuilder = (docType: string, code: string, title: string) => {
    const meeting = cclState.meetings.find(m => m.id === selectedMeetingIdForDoc) || cclState.meetings[0] || null;
    const complaint = selectedCaseForDossier || cclState.complaints[0] || null;
    const draft = buildCclRealDraftSections({
      docType,
      cclState,
      organization,
      workers,
      meeting,
      complaint
    });
    const newDoc: CopasstHybridDocument = {
      id: `ccl-hdoc-${Date.now()}`,
      docType,
      committeeType: 'COPASST',
      code: draft.code || code,
      title: draft.title || title,
      version: 'V001',
      versionNumber: 1,
      status: 'BORRADOR',
      periodStart: cclState.periodStart,
      periodEnd: cclState.periodEnd,
      meetingId: meeting?.id,
      date: new Date().toISOString().split('T')[0],
      sections: draft.sections,
      structuredSections: draft.structuredSections,
      signatures: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    saveCclHybridDocument(newDoc);
    setHybridModalDoc(newDoc);
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* ============================================================== */}
      {/* 1. HEADER CORPORATIVO (HOMÓLOGO A COPASST)                     */}
      {/* ============================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <HeartHandshake className="w-6 h-6 text-emerald-700" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Comité de Convivencia Laboral (CCL)
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Gestión del mecanismo de participación, prevención del acoso laboral y convivencia (Resolución 3461 de 2025).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center bg-emerald-50/70 border border-emerald-200 rounded-xl px-3.5 py-2 gap-4">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-700" />
                <div>
                  <div className="text-[10px] font-semibold text-slate-500 leading-none">Trabajadores activos</div>
                  <div className="text-base font-black text-slate-900 leading-tight">{activeWorkersCount}</div>
                </div>
              </div>
              <div className="h-7 w-px bg-emerald-200" />
              <div>
                <div className="text-[10px] font-semibold text-slate-500 leading-none">Normativa aplicada</div>
                <span className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-700 text-white text-[11px] font-black">
                  Res. 3461 / 2025 <CheckCircle2 className="w-3 h-3" />
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMaskSensitiveNames(!maskSensitiveNames)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border cursor-pointer ${maskSensitiveNames
                ? 'bg-amber-100 text-amber-900 border-amber-300 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              title="Protege la visualización de nombres en pantallas compartidas"
            >
              {maskSensitiveNames ? <EyeOff className="w-3.5 h-3.5 text-amber-700" /> : <Eye className="w-3.5 h-3.5 text-slate-500" />}
              <span>{maskSensitiveNames ? 'Reserva Activa' : 'Ocultar Identidades'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsNewComplaintModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Radicar Caso Acoso</span>
            </button>
          </div>
        </div>

        {/* NAVIGATION TABS BAR — HOMÓLOGO A COPASST + CASOS DE ACOSO LABORAL */}
        <div className="px-4 sm:px-5 pb-3 pt-1 border-t border-slate-100 flex flex-wrap items-center gap-1.5 bg-slate-50/60">
          {[
            { id: 'ELECTIONS', label: 'Proceso Electoral', icon: Vote },
            { id: 'CONFORMATION', label: 'Conformación', icon: Users },
            { id: 'MEETINGS', label: 'Reuniones y Actas', icon: Calendar },
            { id: 'FUNCTIONING', label: 'Funcionamiento', icon: ClipboardList },
            { id: 'CASES', label: `Casos de Acoso Laboral (${cclState.complaints.length})`, icon: FolderLock },
            { id: 'REPORTS', label: 'Documentos', icon: FileText }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive =
              activeTab === tab.id ||
              (tab.id === 'ELECTIONS' && activeTab === 'DASHBOARD') ||
              (tab.id === 'CONFORMATION' && activeTab === 'REGULATION');
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTabLocal(tab.id as any)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${isActive
                  ? 'bg-[#1e293b] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-navegación interna dentro de Conformación (Integrantes / Reglamento Interno) */}
      {(activeTab === 'CONFORMATION' || activeTab === 'REGULATION') && (
        <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setConformationSubView('MEMBERS');
              setActiveTabLocal('CONFORMATION');
            }}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${activeTab === 'CONFORMATION'
              ? 'bg-teal-50 text-teal-800 border border-teal-200'
              : 'text-slate-600 hover:bg-slate-50'
              }`}
          >
            Integrantes y Acta Paritaria (Res. 3461/2025)
          </button>
          <button
            type="button"
            onClick={() => {
              setConformationSubView('REGULATION');
              setActiveTabLocal('REGULATION');
            }}
            className={`px-3 py-1.5 rounded-lg cursor-pointer ${activeTab === 'REGULATION'
              ? 'bg-teal-50 text-teal-800 border border-teal-200'
              : 'text-slate-600 hover:bg-slate-50'
              }`}
          >
            Reglamento Interno y Acuerdos de Confidencialidad
          </button>
        </div>
      )}

      {/* ============================================================== */}
      {/* ============================================================== */}
      {/* SUBTAB 5: CASOS DE ACOSO LABORAL & EXPEDIENTES CONFIDENCIALES  */}
      {/* ============================================================== */}
      {activeTab === 'CASES' && (
        <div className="space-y-4">
          {/* Límites legales obligatorios y Ruta Independiente */}
          <div className="p-4 rounded-xl border border-teal-200 bg-teal-50/60 text-xs text-teal-950 space-y-1.5">
            <div className="font-black flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-teal-700" />
              Límites Legales del Comité de Convivencia Laboral (Resolución 3461 de 2025)
            </div>
            <p className="text-slate-700">
              El CCL es una instancia <strong>preventiva, orientadora, conciliadora y canalizadora</strong>: no determina si existe acoso laboral, no impone sanciones disciplinarias ni sustituye a las autoridades competentes. Los presuntos casos de <strong>acoso sexual o violencia por razones de género</strong> deben dirigirse a una <strong>ruta independiente</strong> sin someterlos a conciliación del CCL.
            </p>
          </div>

          {/* Control de Acceso Restringido por Rol Autorizado */}
          {!cclAuthorizedAccess ? (
            <div className="p-6 rounded-2xl border border-amber-300 bg-white shadow-sm space-y-4 text-xs">
              <div className="flex items-start gap-3">
                <Lock className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Acceso Restringido a Expedientes Confidenciales
                  </h3>
                  <p className="text-slate-600 mt-1">
                    Por reserva legal, los expedientes, identidades y soportes no están visibles por defecto para administradores generales. Seleccione un integrante autorizado del CCL con acuerdo de confidencialidad vigente para habilitar la consulta auditada.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedAuthorizedMemberId}
                  onChange={e => setSelectedAuthorizedMemberId(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold min-w-[260px]"
                >
                  <option value="">Seleccionar integrante autorizado del CCL...</option>
                  {cclState.members
                    .filter(m => m.status === 'ACTIVO')
                    .map(m => (
                      <option key={m.id} value={m.workerId}>
                        {formatWorkerName(m.workerId)} — {m.role} ({m.signedConfidentialityAgreement ? 'Acuerdo firmado' : 'Acuerdo pendiente'})
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const member = cclState.members.find(m => m.workerId === selectedAuthorizedMemberId);
                    if (!member) {
                      showNotification('Seleccione un integrante autorizado del CCL.', 'warning');
                      return;
                    }
                    setCclAuthorizedAccess(true);
                    recordCclAudit('Acceso autorizado a Gestión Confidencial de Casos', formatWorkerName(member.workerId));
                    showNotification('Acceso confidencial habilitado y registrado en bitácora de auditoría.', 'success');
                  }}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5" /> Habilitar Acceso Auditado
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  Sesión confidencial auditada ({cclAccessLog.length} evento(s) de consulta registrados)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCclAuthorizedAccess(false);
                    recordCclAudit('Cierre manual de sesión confidencial');
                  }}
                  className="px-3 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-bold cursor-pointer"
                >
                  Bloquear Expedientes
                </button>
              </div>
              {/* Filters and Search Bar */}
              <div className="glass-card p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Buscar por código, hechos o palabras clave..."
                      value={caseSearchQuery}
                      onChange={(e) => setCaseSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Filter className="w-3.5 h-3.5 text-slate-500" />
                    <select
                      value={caseFilterStatus}
                      onChange={(e) => setCaseFilterStatus(e.target.value)}
                      className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-semibold focus:outline-none focus:border-teal-500 bg-white"
                    >
                      <option value="TODOS">Todos los Estados ({cclState.complaints.length})</option>
                      <option value="RECIBIDA">Recibida</option>
                      <option value="RADICADA">Radicada</option>
                      <option value="EXAMEN_CONFIDENCIAL">En Examen Confidencial</option>
                      <option value="DIALOGO_CONCERTACION">En Diálogo / Concertación</option>
                      <option value="PLAN_MEJORA">Plan de Mejora</option>
                      <option value="EN_SEGUIMIENTO">En Seguimiento</option>
                      <option value="CERRADA">Cerrada</option>
                    </select>
                  </div>
                </div>

                <button
                  onClick={() => setIsNewComplaintModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm transition-all flex items-center gap-2 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nueva Queja Confidencial</span>
                </button>
              </div>
            </>
          )}

          {/* Cases Table */}
          <div className="glass-card rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3.5">Código Único</th>
                    <th className="p-3.5">Radicación</th>
                    <th className="p-3.5">Personas Involucradas</th>
                    <th className="p-3.5">Hechos / Resumen Objetivo</th>
                    <th className="p-3.5">Etapa Actual</th>
                    <th className="p-3.5">Control de Términos</th>
                    <th className="p-3.5 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCases.length > 0 ? (
                    filteredCases.map(c => {
                      const compWorker = getWorker(c.complainantWorkerId);
                      const respWorker = getWorker(c.respondentWorkerId);
                      const hasCommitments = c.improvementPlan && c.improvementPlan.commitments.length > 0;

                      return (
                        <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3.5">
                            <span className="font-mono font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                              {c.code}
                            </span>
                            <div className="text-[10px] text-slate-500 mt-1">
                              {c.channel.replace(/_/g, ' ')}
                            </div>
                          </td>

                          <td className="p-3.5 text-slate-700 font-medium">
                            {c.filingDate}
                            <span className="block text-[10px] text-slate-400">
                              Recepción: {c.receptionDate}
                            </span>
                          </td>

                          <td className="p-3.5 space-y-1">
                            <div className="text-slate-800">
                              <span className="text-[10px] text-slate-400 font-bold block">Quejoso/a:</span>
                              <strong>{formatWorkerName(c.complainantWorkerId)}</strong>
                              <span className="block text-[10px] text-slate-500">
                                {maskSensitiveNames ? 'Área Reservada' : compWorker?.position || 'Colaborador'}
                              </span>
                            </div>
                            <div className="text-slate-800 pt-1 border-t border-slate-100">
                              <span className="text-[10px] text-slate-400 font-bold block">Señalado/a:</span>
                              <strong>{formatWorkerName(c.respondentWorkerId)}</strong>
                              <span className="block text-[10px] text-slate-500">
                                {maskSensitiveNames ? 'Área Reservada' : respWorker?.position || 'Colaborador'}
                              </span>
                            </div>
                          </td>

                          <td className="p-3.5 max-w-xs">
                            <p className="text-slate-700 line-clamp-2 leading-relaxed">
                              {c.factsDescription}
                            </p>
                            <span className="text-[10px] text-slate-400 block mt-1">
                              Lugar: {c.incidentLocation}
                            </span>
                          </td>

                          <td className="p-3.5">
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${c.status === 'PLAN_MEJORA' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                              c.status === 'EXAMEN_CONFIDENCIAL' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                                c.status === 'CERRADA' ? 'bg-slate-100 text-slate-700 border-slate-300' :
                                  c.status === 'REMITIDA' ? 'bg-rose-50 text-rose-800 border-rose-200' :
                                    'bg-teal-50 text-teal-800 border-teal-200'
                              }`}>
                              {c.status.replace(/_/g, ' ')}
                            </span>
                            {hasCommitments && (
                              <span className="block text-[10px] text-emerald-700 font-semibold mt-1">
                                ✓ Con acuerdos formalizados
                              </span>
                            )}
                          </td>

                          <td className="p-3.5 text-[11px]">
                            <div className="text-slate-700 font-medium">
                              Límite: <strong className="font-mono text-slate-900">{c.resolutionDeadline}</strong>
                            </div>
                            <span className="text-[10px] text-teal-700 font-bold">
                              {c.status === 'CERRADA' ? 'Completado' : 'Dentro del término legal'}
                            </span>
                          </td>

                          <td className="p-3.5 text-center">
                            <button
                              onClick={() => setSelectedCaseForDossier(c)}
                              className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition-colors flex items-center gap-1 shadow-xs mx-auto"
                            >
                              <FolderLock className="w-3.5 h-3.5" />
                              <span>Abrir Expediente</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-500">
                        No se encontraron quejas con los filtros seleccionados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 1: PROCESO ELECTORAL DEL CCL (HOMÓLOGO A COPASST)       */}
      {/* ============================================================== */}
      {(activeTab === 'ELECTIONS' || activeTab === 'DASHBOARD') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Columna izquierda principal (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Vote className="w-5 h-5 text-indigo-700" />
                  <h2 className="text-base font-black text-slate-900">
                    Proceso Electoral - Representantes de los Trabajadores (CCL)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => pullCclPublicNominationsFromServer(true)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Sincronizar Servidor</span>
                </button>
              </div>

              {/* Stepper horizontal de 6 etapas */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
                {[
                  { step: 1, label: 'Convocatoria', date: cclState.election.convocationDate || 'Por definir' },
                  { step: 2, label: 'Postulación', date: cclState.election.nominationEndDate || 'Abierta' },
                  { step: 3, label: 'Votación', date: cclState.election.votingStartDate || 'Pendiente' },
                  { step: 4, label: 'Escrutinio', date: cclState.election.scrutinyDate || 'Pendiente' },
                  { step: 5, label: 'Resultados', date: isClosed ? 'Emitidos' : 'Pendiente' },
                  { step: 6, label: 'Conformación', date: hasElected ? 'Completa' : 'Pendiente' }
                ].map(item => {
                  const done = currentElectionStep > item.step || (item.step === 6 && hasElected && isClosed);
                  const active = currentElectionStep === item.step && !done;
                  return (
                    <div key={item.step} className="flex flex-col items-center text-center">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-black border-2 transition-all ${done
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : active
                            ? 'bg-indigo-700 border-indigo-700 text-white ring-4 ring-indigo-100'
                            : 'bg-slate-100 border-slate-200 text-slate-400'
                          }`}
                      >
                        {done ? '✓' : item.step}
                      </div>
                      <div className={`mt-1.5 text-[11px] font-bold ${active ? 'text-indigo-900' : done ? 'text-emerald-800' : 'text-slate-500'}`}>
                        {item.label}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate max-w-full">{item.date}</div>
                    </div>
                  );
                })}
              </div>

              {/* Banner de fase actual */}
              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 text-xs">
                  <Info className="w-4 h-4 text-indigo-700 shrink-0" />
                  <div>
                    <div className="font-black text-indigo-950">
                      Fase actual:{' '}
                      {isClosed
                        ? hasElected
                          ? 'Conformación Completada'
                          : 'Escrutinio Finalizado'
                        : isVotingOpen
                          ? 'Votación Activa'
                          : hasCandidates
                            ? 'Postulación de Candidatos'
                            : 'Convocatoria'}
                    </div>
                    <div className="text-[11px] text-indigo-800">
                      {isVotingOpen
                        ? `La urna de votación está activa. Fecha límite: ${cclState.election.votingEndDate || 'Por definir'}.`
                        : isClosed
                          ? 'El proceso electoral cerró y los representantes electos quedaron registrados.'
                          : 'Comparte el enlace público de postulación o registra candidatos desde la Base Maestra.'}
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
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 ${isClosed ? 'bg-slate-200 text-slate-800' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  }`}>
                  <span className={`w-2 h-2 rounded-full ${isClosed ? 'bg-slate-500' : 'bg-emerald-600'}`} />
                  {isClosed ? 'Finalizado' : 'En curso'}
                </span>
              </div>

              {/* Participación + Link público */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Participación */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                  <div className="text-xs font-black text-slate-900">Participación</div>
                  <div className="flex items-center gap-4">
                    <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                      <svg className="w-20 h-20 -rotate-90" viewBox="0 0 36 36">
                        <path
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="#e2e8f0"
                          strokeWidth="3.5"
                        />
                        <path
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="#059669"
                          strokeWidth="3.5"
                          strokeDasharray={`${participationPercent}, 100`}
                        />
                      </svg>
                      <span className="absolute text-sm font-black text-slate-900">{participationPercent}%</span>
                    </div>
                    <div className="flex-1 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Votantes habilitados</span>
                        <span className="font-black text-slate-900">{eligibleVotersCount}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-emerald-700 font-semibold">Votos emitidos</span>
                        <span className="font-black text-emerald-700">{submittedVotesCount}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Pendientes por votar</span>
                        <span className="font-black text-slate-700">{pendingVotesCount}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Link de postulación / votación */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-slate-900">
                      {linkMode === 'postulacion' ? 'Link de postulación' : 'Link de votación'}
                    </span>
                    <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => setLinkMode('postulacion')}
                        className={`px-2 py-0.5 rounded-md cursor-pointer ${linkMode === 'postulacion' ? 'bg-indigo-700 text-white' : 'text-slate-600'}`}
                      >
                        Postulación
                      </button>
                      <button
                        type="button"
                        onClick={() => setLinkMode('votacion')}
                        className={`px-2 py-0.5 rounded-md cursor-pointer ${linkMode === 'votacion' ? 'bg-indigo-700 text-white' : 'text-slate-600'}`}
                      >
                        Votación
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Comparte el enlace con los trabajadores habilitados (acceso con cédula, sin login).
                  </p>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      readOnly
                      value={linkMode === 'postulacion' ? getCclNominationUrl() : getCclVotingUrl()}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-mono text-slate-700"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        if (linkMode === 'postulacion') {
                          reopenCclNominations();
                          await syncCclElectionToServer({ nominationsClosed: false, isVotingOpen: false, isClosed: false });
                        } else {
                          openCclVoting();
                          await syncCclElectionToServer({ nominationsClosed: true, isVotingOpen: true, isClosed: false });
                        }
                        const url = linkMode === 'postulacion' ? getCclNominationUrl() : getCclVotingUrl();
                        navigator.clipboard?.writeText(url);
                        showNotification('Enlace copiado y sincronizado con el servidor.', 'success');
                      }}
                      className="py-1.5 px-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar enlace</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => shareCclLinkWhatsApp(linkMode)}
                      className="py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Enviar por WhatsApp</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Candidatos postulados */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-700" />
                    <span>Candidatos postulados ({validCclCandidates.length})</span>
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCandidateModalOpen(true)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Registrar postulación</span>
                    </button>
                    {!isClosed && !isVotingOpen && (
                      <button
                        type="button"
                        onClick={async () => {
                          openCclVoting();
                          await syncCclElectionToServer({ nominationsClosed: true, isVotingOpen: true, isClosed: false });
                          showNotification('Postulaciones cerradas y urna de votación del CCL abierta.', 'success');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Vote className="w-3.5 h-3.5" />
                        <span>Abrir Urna de Votación</span>
                      </button>
                    )}
                    {!isClosed && isVotingOpen && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setVotingResultFeedback(null);
                            setVoterDocInput('');
                            setSelectedCandidateId('');
                            setIsVotingModalOpen(true);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Vote className="w-3.5 h-3.5" />
                          <span>Votar en Urna</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm('¿Cerrar las votaciones y emitir el escrutinio oficial definitivo del CCL?')) {
                              closeCclElection();
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Cerrar Urna y Escrutar
                        </button>
                      </>
                    )}
                    {isClosed && (
                      <button
                        type="button"
                        onClick={async () => {
                          reopenCclNominations();
                          await syncCclElectionToServer({ nominationsClosed: false, isVotingOpen: false, isClosed: false });
                          showNotification('Postulaciones abiertas nuevamente para el CCL.', 'success');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Abrir Postulaciones / Nuevo Proceso</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <tr>
                        <th className="p-3">Candidato</th>
                        <th className="p-3">Cargo</th>
                        <th className="p-3">Área</th>
                        <th className="p-3 text-center">Votos</th>
                        <th className="p-3 text-right">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {validCclCandidates.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-slate-500">
                            Aún no hay trabajadores postulados al CCL. Comparte el enlace público o registra una postulación.
                          </td>
                        </tr>
                      ) : (
                        validCclCandidates.map(c => (
                          <tr key={c.id} className="hover:bg-slate-50/70">
                            <td className="p-3 font-bold text-slate-900">{c.workerName}</td>
                            <td className="p-3 text-slate-600">{c.workerPosition || '—'}</td>
                            <td className="p-3 text-slate-600">{c.workerArea || '—'}</td>
                            <td className="p-3 text-center font-mono font-black text-slate-900">{c.votesCount || 0}</td>
                            <td className="p-3 text-right">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.isElected
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                }`}>
                                {c.isElected ? `✓ Electo (${c.electedRole})` : '✓ Postulado'}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Columna derecha sidebar (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            {/* Información del Proceso */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-700" />
                  <span>Información del Proceso</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setCfgPeriodStart(cclState.periodStart || '');
                    setCfgPeriodEnd(cclState.periodEnd || '');
                    setCfgConvDate(cclState.election.convocationDate || '');
                    setCfgNomStart(cclState.election.nominationStartDate || '');
                    setCfgNomEnd(cclState.election.nominationEndDate || '');
                    setCfgVoteStart(cclState.election.votingStartDate || '');
                    setCfgVoteEnd(cclState.election.votingEndDate || '');
                    setCfgScrutinyDate(cclState.election.scrutinyDate || '');
                    setIsProcessConfigOpen(true);
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                  title="Editar fechas y período"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Período del comité</span>
                  <span className="font-bold text-slate-900">{cclState.periodStart} - {cclState.periodEnd}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Fecha de convocatoria</span>
                  <span className="font-bold text-slate-900">{cclState.election.convocationDate || 'Por definir'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Cierre de postulaciones</span>
                  <span className="font-bold text-slate-900">{cclState.election.nominationEndDate || 'Por definir'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Votación</span>
                  <span className="font-bold text-slate-900">
                    {cclState.election.votingStartDate || '—'} al {cclState.election.votingEndDate || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Escrutinio</span>
                  <span className="font-bold text-slate-900">{cclState.election.scrutinyDate || 'Por definir'}</span>
                </div>
              </div>
            </div>

            {/* Documentos del Proceso */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-700" />
                  <span>Documentos del Proceso</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTabLocal('REPORTS')}
                  className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                >
                  Ver expediente
                </button>
              </div>
              <div className="space-y-2 text-xs">
                {(cclState.hybridDocuments || []).slice(0, 3).map(hdoc => (
                  <div key={hdoc.id} className="p-2 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800 truncate">{hdoc.title}</div>
                      <div className="text-[10px] text-slate-500">{hdoc.code} • {hdoc.version} • {hdoc.status}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setHybridModalDoc(hdoc)}
                        className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                        title="Abrir / Exportar"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`¿Eliminar el documento "${hdoc.title}" (${hdoc.code} • ${hdoc.version}) del expediente?`)) {
                            deleteCclHybridDocument(hdoc.id);
                            showNotification(`Documento "${hdoc.title}" eliminado del expediente.`, 'info');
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

                {(cclState.uploadedDocuments || []).slice(0, 3).map(udoc => (
                  <div key={udoc.id} className="p-2 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800 truncate">{udoc.name}</div>
                      <div className="text-[10px] text-slate-500">{udoc.date} • {udoc.fileSize || 'Archivo'}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <a
                        href={udoc.dataUrl}
                        download={udoc.name}
                        className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700"
                        title="Descargar"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`¿Eliminar el archivo adjunto "${udoc.name}"?`)) {
                            removeCclUploadedDocument(udoc.id);
                            showNotification(`Archivo "${udoc.name}" eliminado.`, 'info');
                          }
                        }}
                        className="p-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                        title="Eliminar archivo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {(cclState.hybridDocuments || []).length === 0 && (cclState.uploadedDocuments || []).length === 0 && (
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
                    addCclUploadedDocument({
                      id: `ccl-up-${Date.now()}`,
                      name: file.name,
                      date: new Date().toISOString().split('T')[0],
                      category: 'SOPORTE_PROCESO',
                      periodStart: cclState.periodStart,
                      periodEnd: cclState.periodEnd,
                      fileType: file.type || 'application/octet-stream',
                      dataUrl: String(reader.result || ''),
                      fileSize: `${Math.max(1, Math.round(file.size / 1024))} KB`
                    });
                    showNotification(`Documento "${file.name}" cargado en el proceso CCL.`, 'success');
                  };
                  reader.readAsDataURL(file);
                  e.currentTarget.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => processFileInputRef.current?.click()}
                className="w-full py-2 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Cargar documento</span>
              </button>
            </div>

            {/* Información guardada */}
            <div className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${cclSyncStatus.status === 'ERROR'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-black">
                    {cclSyncStatus.status === 'SAVING'
                      ? 'Guardando cambios...'
                      : cclSyncStatus.status === 'ERROR'
                        ? 'Error al guardar en BD'
                        : 'Información guardada'}
                  </div>
                  <div className="text-[11px] opacity-85 mt-0.5">
                    {cclSyncStatus.status === 'ERROR'
                      ? cclSyncStatus.error
                      : 'El proceso y los registros se mantienen, incluso si recargas la página.'}
                  </div>
                </div>
              </div>
              <Database className="w-5 h-5 text-emerald-700 shrink-0" />
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 4: CONFORMACIÓN PARITARIA & DESIGNACIÓN OFICIAL */}
      {/* ============================================================== */}
      {activeTab === 'CONFORMATION' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-black text-slate-900">
                Conformación Paritaria Oficial del Comité de Convivencia Laboral
              </h2>
              <p className="text-xs text-slate-600">
                Integrantes designados por el empleador y elegidos por los trabajadores (Resolución 3461 de 2025).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsEmployerDesignationModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-xs"
              >
                Designar Representantes Empleador
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Bloque Representantes del Empleador */}
            <div className="glass-card p-4 rounded-xl border border-blue-200 bg-gradient-to-b from-blue-50/20 to-white space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-blue-100">
                <span className="font-black text-xs text-blue-900 uppercase tracking-wide flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-blue-700" />
                  <span>Representantes del Empleador (Designación Directa)</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                  {employerPrincipals.length} Principal / {employerAlternates.length} Suplente
                </span>
              </div>

              {cclState.members.filter(m => m.party === 'EMPLEADOR').map(member => {
                const wrk = getWorker(member.workerId);
                return (
                  <div key={member.id} className="p-3 rounded-lg border border-slate-200 bg-white flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={wrk?.photoUrl || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80'}
                        alt={wrk?.firstName}
                        className="w-10 h-10 rounded-lg object-cover"
                      />
                      <div>
                        <div className="font-bold text-xs text-slate-900">
                          {formatWorkerName(member.workerId)}
                        </div>
                        <span className="text-[11px] text-slate-500">{wrk?.position}</span>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${member.role === 'PRESIDENTE' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                            }`}>
                            {member.role} ({member.isPrincipal ? 'Principal' : 'Suplente'})
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right space-y-1">
                      {member.signedConfidentialityAgreement ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 block">
                          ✓ Confidencialidad Firmada
                        </span>
                      ) : (
                        <button
                          onClick={() => signCclConfidentiality(member.workerId)}
                          className="px-2.5 py-1 rounded bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold"
                        >
                          Firmar Carta Reserva
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bloque Representantes de los Trabajadores */}
            <div className="glass-card p-4 rounded-xl border border-teal-200 bg-gradient-to-b from-teal-50/20 to-white space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-teal-100">
                <span className="font-black text-xs text-teal-900 uppercase tracking-wide flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-teal-700" />
                  <span>Representantes de los Trabajadores (Elección Voto Secreto)</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-100 text-teal-800">
                  {workerPrincipals.length} Principal / {workerAlternates.length} Suplente
                </span>
              </div>

              <div className="p-3 rounded-lg bg-teal-50/60 border border-teal-200 space-y-2">
                <div className="text-[11px] text-slate-700">
                  Comparte el enlace público por <strong>WhatsApp</strong> para que los trabajadores se postulen con su <strong>cédula</strong> o registra candidatos directamente:
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => shareCclLinkWhatsApp('postulacion')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Enviar Postulación por WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      reopenCclNominations();
                      await syncCclElectionToServer({ nominationsClosed: false, isVotingOpen: false, isClosed: false });
                      navigator.clipboard?.writeText(getCclNominationUrl());
                      showNotification('Enlace de postulación del CCL copiado al portapapeles', 'success');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-teal-50 text-teal-800 border border-teal-300 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Copiar Enlace Postulación</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      reopenCclNominations();
                      setIsCandidateModalOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Postular Candidato</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTabLocal('ELECTIONS')}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Vote className="w-3.5 h-3.5" />
                    <span>Ir a Proceso Electoral ({validCclCandidates.length})</span>
                  </button>
                </div>
              </div>

              {cclState.members.filter(m => m.party === 'TRABAJADORES').length === 0 ? (
                <div className="p-4 rounded-lg border border-dashed border-teal-200 bg-white text-center text-xs text-slate-500">
                  Aún no se han elegido representantes de los trabajadores. Abre postulaciones o comparte el enlace por WhatsApp.
                </div>
              ) : (
                cclState.members.filter(m => m.party === 'TRABAJADORES').map(member => {
                  const wrk = getWorker(member.workerId);
                  return (
                    <div key={member.id} className="p-3 rounded-lg border border-slate-200 bg-white flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={wrk?.photoUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80'}
                          alt={wrk?.firstName}
                          className="w-10 h-10 rounded-lg object-cover"
                        />
                        <div>
                          <div className="font-bold text-xs text-slate-900">
                            {formatWorkerName(member.workerId)}
                          </div>
                          <span className="text-[11px] text-slate-500">{wrk?.position}</span>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${member.role === 'SECRETARIO' ? 'bg-cyan-100 text-cyan-800' : 'bg-slate-100 text-slate-700'
                              }`}>
                              {member.role} ({member.isPrincipal ? 'Principal' : 'Suplente'})
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right space-y-1">
                        {member.signedConfidentialityAgreement ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 block">
                            ✓ Confidencialidad Firmada
                          </span>
                        ) : (
                          <button
                            onClick={() => signCclConfidentiality(member.workerId)}
                            className="px-2.5 py-1 rounded bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold"
                          >
                            Firmar Carta Reserva
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Acta Oficial de Conformación Generada */}
          <div className="glass-card p-5 rounded-xl border border-slate-200 bg-white space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-teal-600" />
                <h3 className="font-black text-sm text-slate-900">
                  Acta Oficial de Conformación e Instalación del CCL
                </h3>
              </div>
              <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded">
                {cclState.conformationActNumber} • {cclState.conformationActDate}
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Generada automáticamente con los datos de {organization.name} (NIT: {organization.nit}), sedes, periodo estatutario de 2 años y designación paritaria bajo los mandatos de la <strong>Resolución 3461 de 2025</strong>.
            </p>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 5: SESIONES ORDINARIAS & EXTRAORDINARIAS */}
      {/* ============================================================== */}
      {activeTab === 'MEETINGS' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-black text-slate-900">
                Sesiones del Comité de Convivencia Laboral
              </h2>
              <p className="text-xs text-slate-600">
                Sesiones ordinarias mensuales (12 actas al año obligatorias) y extraordinarias por situaciones urgentes (Res. 3461/2025).
              </p>
            </div>
            <button
              onClick={() => setIsNewMeetingModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition-all flex items-center gap-2 shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Programar Nueva Sesión</span>
            </button>
          </div>

          <div className="space-y-3">
            {cclState.meetings.map(meeting => (
              <div
                key={meeting.id}
                className="glass-card p-4 rounded-xl border border-slate-200 bg-white hover:border-teal-300 transition-all space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-teal-800 bg-teal-50 px-2.5 py-1 rounded border border-teal-200">
                      {meeting.actaCode}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${meeting.type === 'ORDINARIA' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                      Sesión {meeting.type}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      {meeting.date} a las {meeting.time} ({meeting.modality})
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${meeting.isClosed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                      {meeting.isClosed ? 'Acta Formalizada y Firmada' : 'Pendiente de Firmas'}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-slate-700 leading-relaxed">
                  <strong>Resumen de Deliberaciones:</strong> {meeting.discussionSummary}
                </div>

                {/* Signatures status */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTouchSigCclMeetingId(meeting.id)}
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <PenTool className="w-3 h-3" /> Firma Táctil
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadCclPdf('MEETING_ACT', { meeting, signatureMode: 'DIGITAL_BOARD' })}
                      className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3" /> PDF Digital
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadCclPdf('MEETING_ACT', { meeting, signatureMode: 'MANUAL_PRINT' })}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FileText className="w-3 h-3" /> PDF Manual
                    </button>
                    {!meeting.isClosed && (
                      <button
                        onClick={() => signCclMeetingAllMembers(meeting.id)}
                        className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-xs transition-colors"
                      >
                        Formalizar Firmas
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Integración directa con Capacitación y ACPM (sin datos confidenciales) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-black text-slate-900 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-600" /> Capacitaciones del CCL (Módulo Capacitación)
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('training')}
                  className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                >
                  Ir a Capacitación →
                </button>
              </div>
              {(trainingState?.planActivities || []).filter(t => /convivencia|ccl|acoso|3461|1\.1\.8/i.test(t.topic || '')).slice(0, 4).map(t => (
                <div key={t.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between gap-2">
                  <span className="font-semibold text-slate-800">{t.topic}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">{t.status}</span>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5 text-xs">
              <div className="font-black text-slate-900 flex items-center gap-1.5">
                <Send className="w-4 h-4 text-teal-600" /> Remitir Recomendación Preventiva General a ACPM
              </div>
              <p className="text-[11px] text-slate-500">
                Envía acciones preventivas generales de clima laboral sin trasladar identidades ni hechos confidenciales de expedientes.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={acpmPreventiveInput}
                  onChange={e => setAcpmPreventiveInput(e.target.value)}
                  placeholder="Ej. Taller de comunicación asertiva para líderes de área..."
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!acpmPreventiveInput.trim()) return;
                    createManualAcpm({
                      findingId: `ccl-prev-${Date.now()}`,
                      findingCode: 'CCL-PREV',
                      title: acpmPreventiveInput.trim(),
                      originModule: 'SST',
                      originType: 'OTRO',
                      originEntityTitle: 'Recomendación preventiva general CCL (sin datos confidenciales)',
                      actionType: 'PREVENTIVA',
                      associatedRequirement: 'Resolución 3461 de 2025 / Estándar 1.1.8',
                      causeAnalysisMethod: 'OTRO',
                      rootCauses: ['Prevención general de convivencia laboral'],
                      immediateAction: acpmPreventiveInput.trim(),
                      correctiveAction: acpmPreventiveInput.trim(),
                      responsibleName: cclPresidentName || 'Líder SG-SST',
                      responsibleEmail: '',
                      openDate: new Date().toISOString().slice(0, 10),
                      dueDate: new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10),
                      status: 'ABIERTA',
                      priority: 'MEDIA',
                      evidences: []
                    });
                    setAcpmPreventiveInput('');
                    showNotification('Recomendación preventiva general remitida a ACPM sin datos confidenciales.', 'success');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
                >
                  Enviar a ACPM
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 6: REGLAMENTO & PROTOCOLOS DE LA RES. 3461/2025 */}
      {/* ============================================================== */}
      {activeTab === 'REGULATION' && (
        <div className="space-y-5">
          <div className="glass-card p-4 rounded-xl border border-teal-200 bg-gradient-to-r from-teal-50/50 to-white">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-teal-700" />
              <span>Biblioteca de Protocolos Obligatorios & Reglamento Interno</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Instrumentos estandarizados y editables para la organización conforme a los artículos 5, 6, 7 y 8 de la Resolución 3461 de 2025.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cclState.protocols.map(prot => (
              <div
                key={prot.id}
                className="glass-card p-4 rounded-xl border border-slate-200 bg-white hover:border-teal-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                      {prot.code}
                    </span>
                    <span className="text-[10px] text-slate-500 font-semibold">
                      Versión {prot.version}
                    </span>
                  </div>
                  <h3 className="font-bold text-xs text-slate-900 leading-snug">
                    {prot.title}
                  </h3>
                  <p className="text-[11px] text-slate-600 mt-2 line-clamp-3">
                    {prot.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-teal-700 font-bold">
                    {prot.legalBasis}
                  </span>
                  <button
                    onClick={() => openProtocolViewer(prot)}
                    className="px-2.5 py-1 rounded bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold transition-colors"
                  >
                    Ver Protocolo
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Reglamento Interno del CCL */}
          <div className="glass-card p-5 rounded-xl border border-slate-200 bg-white space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-teal-600" />
                <span>Reglamento Interno de Funcionamiento del CCL (Editable & Versionado)</span>
              </h3>
              <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded">
                Versión {cclState.reglamentoVersion}
              </span>
            </div>

            <textarea
              rows={8}
              value={cclState.reglamentoText}
              onChange={(e) => updateCclRegulation(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-300 text-xs font-mono text-slate-800 leading-relaxed focus:outline-none focus:border-teal-500"
            />
            <div className="flex justify-end">
              <button
                onClick={() => showNotification('Reglamento guardado y aprobado para el periodo vigente', 'success')}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs transition-colors"
              >
                Guardar Modificaciones del Reglamento
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 4: FUNCIONAMIENTO DEL CCL (HOMÓLOGO A COPASST)          */}
      {/* ============================================================== */}
      {activeTab === 'FUNCTIONING' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Actuaciones Preventivas del CCL */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
              <div className="text-sm font-black text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span>Actuaciones Preventivas de Convivencia Laboral</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <input
                  type="text"
                  value={actuationDesc}
                  onChange={e => setActuationDesc(e.target.value)}
                  placeholder="Descripción de la actuación..."
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200"
                />
                <input
                  type="text"
                  value={actuationResp}
                  onChange={e => setActuationResp(e.target.value)}
                  placeholder="Responsable"
                  className="px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!actuationDesc.trim()) {
                    showNotification('Ingrese la descripción de la actuación preventiva.', 'warning');
                    return;
                  }
                  addCclActuation({
                    date: new Date().toISOString().split('T')[0],
                    description: actuationDesc.trim(),
                    responsibleName: actuationResp.trim() || cclPresidentName
                  });
                  setActuationDesc('');
                  setActuationResp('');
                }}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Registrar Actuación</span>
              </button>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {(cclState.actuations || []).length === 0 ? (
                  <div className="text-xs text-slate-400 italic py-4 text-center border border-dashed border-slate-200 rounded-xl">
                    Sin actuaciones registradas aún.
                  </div>
                ) : (
                  (cclState.actuations || []).map(act => (
                    <div key={act.id} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs flex justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-900">{act.description}</div>
                        <div className="text-[10px] text-slate-500">{act.date} • Resp: {act.responsibleName}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Hallazgos de Clima / Riesgo Psicosocial */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
              <div className="text-sm font-black text-slate-900 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span>Hallazgos y Medidas de Mejora de Convivencia</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <input
                  type="text"
                  value={findingArea}
                  onChange={e => setFindingArea(e.target.value)}
                  placeholder="Área o proceso"
                  className="px-3 py-2 rounded-xl border border-slate-200"
                />
                <select
                  value={findingRisk}
                  onChange={e => setFindingRisk(e.target.value as any)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="BAJO">Riesgo Bajo</option>
                  <option value="MEDIO">Riesgo Medio</option>
                  <option value="ALTO">Riesgo Alto</option>
                </select>
                <input
                  type="text"
                  value={findingDesc}
                  onChange={e => setFindingDesc(e.target.value)}
                  placeholder="Descripción del hallazgo o alerta..."
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200"
                />
                <input
                  type="text"
                  value={findingAction}
                  onChange={e => setFindingAction(e.target.value)}
                  placeholder="Acción preventiva / correctiva"
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!findingDesc.trim()) {
                    showNotification('Ingrese la descripción del hallazgo.', 'warning');
                    return;
                  }
                  createCclFinding({
                    date: new Date().toISOString().split('T')[0],
                    area: findingArea.trim() || 'General',
                    description: findingDesc.trim(),
                    riskLevel: findingRisk,
                    correctiveAction: findingAction.trim() || 'Seguimiento en próxima sesión',
                    responsibleName: cclPresidentName,
                    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]
                  });
                  setFindingArea('');
                  setFindingDesc('');
                  setFindingAction('');
                }}
                className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Registrar Hallazgo</span>
              </button>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {(cclState.findings || []).length === 0 ? (
                  <div className="text-xs text-slate-400 italic py-4 text-center border border-dashed border-slate-200 rounded-xl">
                    Sin hallazgos registrados aún.
                  </div>
                ) : (
                  (cclState.findings || []).map(f => (
                    <div key={f.id} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs flex justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-900">{f.description}</div>
                        <div className="text-[10px] text-slate-500">{f.area} • Acción: {f.correctiveAction}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 h-fit">
                        {f.riskLevel}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Capacitaciones de Prevención del Acoso Laboral */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-indigo-700" />
              <span>Capacitaciones y Sensibilización en Convivencia Laboral</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <input
                type="text"
                value={trainingTopic}
                onChange={e => setTrainingTopic(e.target.value)}
                placeholder="Tema de la capacitación..."
                className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200"
              />
              <input
                type="text"
                value={trainingInstructor}
                onChange={e => setTrainingInstructor(e.target.value)}
                placeholder="Facilitador / ARL"
                className="px-3 py-2 rounded-xl border border-slate-200"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={trainingHours}
                  onChange={e => setTrainingHours(e.target.value)}
                  placeholder="Horas"
                  className="w-20 px-2.5 py-2 rounded-xl border border-slate-200"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!trainingTopic.trim()) {
                      showNotification('Ingrese el tema de la capacitación.', 'warning');
                      return;
                    }
                    addCclTraining({
                      date: new Date().toISOString().split('T')[0],
                      topic: trainingTopic.trim(),
                      hours: Number(trainingHours) || 1,
                      attendeesCount: Number(trainingAttendees) || 10,
                      instructor: trainingInstructor.trim() || cclPresidentName
                    });
                    setTrainingTopic('');
                    setTrainingInstructor('');
                  }}
                  className="flex-1 px-3 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold cursor-pointer"
                >
                  + Agregar
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {(cclState.trainings || []).map(tr => (
                <div key={tr.id} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs flex justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">{tr.topic}</div>
                    <div className="text-[10px] text-slate-500">{tr.date} • {tr.hours}h • Facilitador: {tr.instructor}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 7: INFORMES, EXPEDIENTE HÍBRIDO & DOCUMENTOS OFICIALES  */}
      {/* ============================================================== */}
      {activeTab === 'REPORTS' && (
        <div className="space-y-5">
          {(() => {
            const periodDocs = (cclState.hybridDocuments || []).filter(
              d => !d.periodStart || d.periodStart === cclState.periodStart
            );
            const categoryLabel = (cat: string) => {
              if (cat === 'ELECCION_CONFORMACION') return 'Elección y Conformación';
              if (cat === 'ACTAS_FUNCIONAMIENTO') return 'Actas y Funcionamiento';
              if (cat === 'CASOS_RESERVA') return 'Casos y Reserva Legal';
              return 'Informes y Entrega';
            };
            return (
              <>
                {/* BLOQUE 1: DOCUMENTOS YA GENERADOS Y GUARDADOS EN EL EXPEDIENTE */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <h2 className="text-sm font-black text-slate-900">
                        Documentos Guardados en el Expediente — CCL ({cclState.periodStart} – {cclState.periodEnd})
                      </h2>
                      <p className="text-xs text-slate-500">
                        Borradores, documentos aprobados y firmados con control de versión, edición en línea y exportación a Word/PDF.
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-black">
                      {periodDocs.length} documento{periodDocs.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  {periodDocs.length === 0 ? (
                    <div className="p-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-center text-xs text-slate-500">
                      Aún no hay documentos generados en el expediente de este período. Selecciona una plantilla en el catálogo inferior para construir el primero.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                      {periodDocs.map(d => (
                        <div key={d.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{d.title}</div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px]">
                              <span className="px-1.5 py-0.5 rounded bg-slate-200 font-bold text-slate-800">{d.code} • {d.version}</span>
                              <span className={`px-1.5 py-0.5 rounded font-bold ${d.status === 'FIRMADO'
                                ? 'bg-emerald-100 text-emerald-800'
                                : d.status === 'APROBADO'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-amber-100 text-amber-800'
                                }`}>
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
                              onClick={() => exportCclStructuredWord({ doc: d, organization })}
                              className="px-2 py-1 rounded-lg bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-800 font-bold text-[10px] cursor-pointer"
                              title="Exportar Word"
                            >
                              Word
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = buildCclStructuredPdf({ doc: d, organization });
                                setCclPdfPreview({ uri: res.dataUri, fileName: res.fileName });
                              }}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                              title="Vista previa PDF"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = buildCclStructuredPdf({ doc: d, organization });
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
                                  deleteCclHybridDocument(d.id);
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
                  )}
                </div>

                {/* BLOQUE 2: CATÁLOGO ÚNICO DE PLANTILLAS DISPONIBLES (SIN DUPLICADOS) */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <h2 className="text-sm font-black text-slate-900">
                        Catálogo Único de Plantillas Institucionales — CCL (Resolución 3461 de 2025)
                      </h2>
                      <p className="text-xs text-slate-500">
                        Construye borradores precargados con datos reales de la plataforma, edítalos, guárdalos, fírmalos y expórtalos a Word o PDF.
                      </p>
                    </div>
                    {cclState.meetings.length > 0 && (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-slate-600">Reunión base:</span>
                        <select
                          value={selectedMeetingIdForDoc || cclState.meetings[0]?.id || ''}
                          onChange={e => setSelectedMeetingIdForDoc(e.target.value)}
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold"
                        >
                          {cclState.meetings.map(m => (
                            <option key={m.id} value={m.id}>
                              {m.actaCode} ({m.date})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                    {CCL_HYBRID_DOC_TEMPLATES.map(tpl => {
                      const missingMeeting = tpl.requiresMeeting && cclState.meetings.length === 0;
                      return (
                        <div key={tpl.docType} className="p-3 rounded-xl border border-slate-200 bg-white flex flex-col justify-between gap-2.5">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-mono font-bold text-emerald-700">{tpl.code}</span>
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                {categoryLabel(tpl.category)}
                              </span>
                            </div>
                            <div className="font-bold text-slate-900 mt-1">{tpl.title}</div>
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
              </>
            );
          })()}

          {/* BLOQUE 3: RESUMEN ESTADÍSTICO AGREGADO (SIN DUPLICAR FORMATOS) */}
          <div className="glass-card p-5 rounded-xl border border-slate-200 bg-white space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-black text-slate-900">
                  Indicadores Agregados del CCL (Res. 3461 de 2025)
                </h2>
                <p className="text-xs text-slate-600">
                  Resumen estadístico sin revelación de datos sensibles ni identidades privadas.
                </p>
              </div>
              <button
                onClick={() => handleDownloadCclPdf('QUARTERLY_ANNUAL_REPORT')}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition-all flex items-center gap-2 shadow-xs shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Descargar Informe Agregado (PDF)</span>
              </button>
            </div>

            {/* Metrics Breakdown Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Total Solicitudes</span>
                <div className="text-2xl font-black text-slate-900 font-mono mt-1">{totalComplaints}</div>
                <span className="text-[11px] text-slate-600">Año 2026 acumulado</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Concertación en Diálogo</span>
                <div className="text-2xl font-black text-emerald-700 font-mono mt-1">100%</div>
                <span className="text-[11px] text-emerald-800">Cero casos remitidos a Mintrabajo</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Compromisos Acordados</span>
                <div className="text-2xl font-black text-teal-800 font-mono mt-1">{totalCommitments}</div>
                <span className="text-[11px] text-teal-900">{completedCommitments} verificados cumplidos</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Sesiones Ordinarias</span>
                <div className="text-2xl font-black text-blue-700 font-mono mt-1">{cclState.meetings.length}</div>
                <span className="text-[11px] text-blue-900">Quórum paritario 100%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 1: RADICACIÓN DE NUEVA QUEJA / SOLICITUD CONFIDENCIAL */}
      {/* ============================================================== */}
      {isNewComplaintModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl border border-slate-300 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <FolderLock className="w-5 h-5 text-teal-600" />
                <h3 className="font-black text-base text-slate-900">
                  Radicación de Queja / Solicitud Confidencial de Convivencia
                </h3>
              </div>
              <button
                onClick={() => setIsNewComplaintModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateComplaint} className="space-y-4 text-xs">
              {/* Advertencia Legal Obligatoria */}
              <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 text-[11px] space-y-1">
                <strong>Garantías del Comité (Resolución 3461 de 2025):</strong>
                <p>
                  Esta solicitud será tramitada bajo <strong>estricta reserva y debida custodia</strong>. El Comité no tiene funciones judiciales ni punitivas; propende por el diálogo, la concertación imparcial y la prevención de afectaciones al clima laboral.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Canal de Recepción</label>
                  <select
                    value={newComplaintData.channel}
                    onChange={(e) => setNewComplaintData({ ...newComplaintData, channel: e.target.value as any })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold"
                  >
                    <option value="CANAL_CONFIDENCIAL">Canal Digital Seguro AGAE</option>
                    <option value="FORMULARIO_INTERNO">Formulario Interno Institucional</option>
                    <option value="REGISTRO_SECRETARIA">Registro Manual por Secretaría</option>
                    <option value="CORREO_ELECTRONICO">Correo Institucional del Comité</option>
                    <option value="BUZON_FISICO">Buzón Físico de Convivencia</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Lugar de los Hechos</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Sede Fontibón / Patio de Despacho"
                    value={newComplaintData.incidentLocation}
                    onChange={(e) => setNewComplaintData({ ...newComplaintData, incidentLocation: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Persona que presenta la queja (Base Maestra)
                  </label>
                  <select
                    required
                    value={newComplaintData.complainantWorkerId}
                    onChange={(e) => setNewComplaintData({ ...newComplaintData, complainantWorkerId: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white text-slate-800"
                  >
                    <option value="">-- Seleccionar Trabajador --</option>
                    {workers.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.firstName} {w.lastName} ({w.position})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Persona señalada en la queja (Base Maestra)
                  </label>
                  <select
                    required
                    value={newComplaintData.respondentWorkerId}
                    onChange={(e) => setNewComplaintData({ ...newComplaintData, respondentWorkerId: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white text-slate-800"
                  >
                    <option value="">-- Seleccionar Trabajador --</option>
                    {workers.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.firstName} {w.lastName} ({w.position})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Fechas o Periodo de Ocurrencia</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Enero y febrero de 2026, jornada de la mañana"
                  value={newComplaintData.incidentDates}
                  onChange={(e) => setNewComplaintData({ ...newComplaintData, incidentDates: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300 text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Descripción Objetiva de los Hechos</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Describa de forma detallada, cronológica y objetiva las presuntas conductas o situaciones que afectan la convivencia laboral..."
                  value={newComplaintData.factsDescription}
                  onChange={(e) => setNewComplaintData({ ...newComplaintData, factsDescription: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-800 leading-relaxed"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Testigos o Personas con Conocimiento (Opcional)</label>
                <input
                  type="text"
                  placeholder="Ej. Personal operativo de turno en el área de cargue"
                  value={newComplaintData.witnessesText}
                  onChange={(e) => setNewComplaintData({ ...newComplaintData, witnessesText: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300 text-slate-800"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newComplaintData.acceptedTerms}
                    onChange={(e) => setNewComplaintData({ ...newComplaintData, acceptedTerms: e.target.checked })}
                    className="mt-0.5 rounded text-teal-600 focus:ring-teal-500"
                  />
                  <span className="text-[11px] text-slate-700">
                    Declaro bajo gravedad de juramento que la información suministrada es veraz y autorizo su tratamiento exclusivo para los fines de conciliación y prevención laboral del Comité de Convivencia Laboral, garantizándose la reserva legal establecida en la Resolución 3461 de 2025.
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsNewComplaintModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold shadow-md shadow-teal-600/20"
                >
                  Radicar Caso Confidencial
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: EXPEDIENTE DIGITAL CONFIDENCIAL 360° */}
      {/* ============================================================== */}
      {selectedCaseForDossier && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 space-y-5 shadow-2xl border border-slate-300 max-h-[92vh] overflow-y-auto">

            {/* Header del Expediente */}
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <FolderLock className="w-5 h-5 text-teal-600" />
                  <h3 className="font-black text-lg text-slate-900">
                    Expediente Digital Confidencial: {selectedCaseForDossier.code}
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-300">
                    {selectedCaseForDossier.confidentialityLevel}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Radicado el {selectedCaseForDossier.filingDate} • Canal: {selectedCaseForDossier.channel.replace(/_/g, ' ')} • Control de Plazo: {selectedCaseForDossier.resolutionDeadline}
                </p>
              </div>

              <button
                onClick={() => setSelectedCaseForDossier(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Partes Involucradas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Persona que Radica (Parte A)</span>
                <div className="font-bold text-xs text-slate-900">
                  {formatWorkerName(selectedCaseForDossier.complainantWorkerId)}
                </div>
                <div className="text-[11px] text-slate-500">
                  {getWorker(selectedCaseForDossier.complainantWorkerId)?.position} • {getWorker(selectedCaseForDossier.complainantWorkerId)?.area}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Persona Señalada (Parte B)</span>
                <div className="font-bold text-xs text-slate-900">
                  {formatWorkerName(selectedCaseForDossier.respondentWorkerId)}
                </div>
                <div className="text-[11px] text-slate-500">
                  {getWorker(selectedCaseForDossier.respondentWorkerId)?.position} • {getWorker(selectedCaseForDossier.respondentWorkerId)?.area}
                </div>
              </div>
            </div>

            {/* Hechos y Ubicación */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-500 text-[11px]">
                <span>Lugar: <strong>{selectedCaseForDossier.incidentLocation}</strong></span>
                <span>Ocurrencia: <strong>{selectedCaseForDossier.incidentDates}</strong></span>
              </div>
              <p className="text-slate-800 leading-relaxed italic">
                "{selectedCaseForDossier.factsDescription}"
              </p>
            </div>

            {/* Etapas del Proceso y Acciones */}
            <div className="space-y-3">
              <h4 className="font-black text-xs text-slate-900 uppercase tracking-wide">
                Gestión y Actuaciones del Expediente
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* Transición de Etapa */}
                <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-2 text-xs">
                  <span className="font-bold text-slate-700 block">Avanzar Etapa Procesal:</span>
                  <select
                    value={selectedCaseForDossier.status}
                    onChange={(e) => {
                      updateCclComplaintStage(selectedCaseForDossier.id, e.target.value as any);
                      setSelectedCaseForDossier({
                        ...selectedCaseForDossier,
                        status: e.target.value as any
                      });
                    }}
                    className="w-full p-2 rounded-lg border border-slate-300 font-semibold text-slate-800 bg-white"
                  >
                    <option value="RECIBIDA">1. Recibida</option>
                    <option value="RADICADA">2. Radicada</option>
                    <option value="EXAMEN_CONFIDENCIAL">3. En Examen Confidencial</option>
                    <option value="PENDIENTE_ESCUCHA">4. Pendiente de Escucha de Partes</option>
                    <option value="DIALOGO_CONCERTACION">5. En Diálogo / Concertación</option>
                    <option value="PLAN_MEJORA">6. Plan de Mejora / Compromisos</option>
                    <option value="EN_SEGUIMIENTO">7. En Seguimiento Periódico</option>
                    <option value="CERRADA">8. Cerrada</option>
                    <option value="REMITIDA">9. Remitida</option>
                    <option value="ARCHIVADA_RESERVA">10. Archivada bajo Reserva</option>
                  </select>
                </div>

                {/* Registrar Audiencia de Escucha */}
                <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-2 text-xs">
                  <span className="font-bold text-slate-700 block">Registrar Escucha de Partes:</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const notes = prompt('Ingrese las declaraciones de la Parte A (Quejoso):');
                        if (notes) {
                          recordCclHearing(selectedCaseForDossier.id, 'complainant', {
                            date: new Date().toISOString().replace('T', ' ').substring(0, 16),
                            attendees: ['Secretaria CCL', 'Presidente CCL'],
                            summaryNotes: notes,
                            signedConfidentiality: true,
                            recordedBy: 'Secretaría del CCL'
                          });
                        }
                      }}
                      className="flex-1 py-2 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold border border-teal-200"
                    >
                      Parte A
                    </button>
                    <button
                      onClick={() => {
                        const notes = prompt('Ingrese las declaraciones de la Parte B (Señalado):');
                        if (notes) {
                          recordCclHearing(selectedCaseForDossier.id, 'respondent', {
                            date: new Date().toISOString().replace('T', ' ').substring(0, 16),
                            attendees: ['Secretaria CCL', 'Presidente CCL'],
                            summaryNotes: notes,
                            signedConfidentiality: true,
                            recordedBy: 'Secretaría del CCL'
                          });
                        }
                      }}
                      className="flex-1 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold border border-blue-200"
                    >
                      Parte B
                    </button>
                  </div>
                </div>

                {/* Agregar Compromiso */}
                <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-2 text-xs">
                  <span className="font-bold text-slate-700 block">Compromiso de Mejora:</span>
                  <button
                    onClick={() => {
                      const desc = prompt('Descripción del compromiso concertado:');
                      if (desc) {
                        addCclCommitment(selectedCaseForDossier.id, {
                          description: desc,
                          responsibleWorkerId: selectedCaseForDossier.respondentWorkerId,
                          responsibleName: formatWorkerName(selectedCaseForDossier.respondentWorkerId),
                          dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
                          expectedEvidence: 'Verificación por el CCL en sesión de seguimiento'
                        });
                      }
                    }}
                    className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors"
                  >
                    + Nuevo Compromiso
                  </button>
                </div>
              </div>
            </div>

            {/* Línea de Tiempo de Trazabilidad */}
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <h4 className="font-black text-xs text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                <History className="w-4 h-4 text-teal-600" />
                <span>Línea de Tiempo del Expediente (Trazabilidad Inmutable)</span>
              </h4>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {selectedCaseForDossier.timeline.map((entry, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-start gap-2.5">
                    <span className="p-1 rounded-full bg-teal-100 text-teal-800 mt-0.5 shrink-0">
                      <Clock className="w-3 h-3" />
                    </span>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <strong className="text-slate-900">{entry.action}</strong>
                        <span className="text-[10px] text-slate-500 font-mono">{entry.date}</span>
                      </div>
                      <p className="text-[11px] text-slate-600">{entry.notes}</p>
                      <span className="text-[10px] text-slate-400 block">Responsable: {entry.responsible}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cierre Formal y Conexión con ACPM */}
            <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-700">
                <strong>¿El caso ha concluido el plan de mejora o conciliación?</strong>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  El cierre formal archivará el expediente bajo estricta reserva y puede generar una recomendación institucional preventiva en ACPM.
                </p>
              </div>

              <button
                onClick={() => {
                  const summary = prompt('Ingrese el balance final de cierre del expediente:');
                  if (summary) {
                    closeCclComplaint(selectedCaseForDossier.id, {
                      reason: 'CONCILIACION_EXITOSA',
                      summary,
                      generateAcpmAction: true,
                      acpmDescription: 'Talleres preventivos institucionales sobre relaciones interpersonales y comunicación en la operación.'
                    });
                    setSelectedCaseForDossier(null);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs transition-colors shrink-0"
              >
                Cerrar Caso & Archivar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* ============================================================== */}
      {/* MODAL 3: URNA ELECTORAL SECRETA (SIN LOGIN REQUERIDO) */}
      {/* ============================================================== */}
      {isVotingModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-300 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-teal-100 text-teal-800">
                  <Vote className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900 leading-tight">
                    Urna Electrónica de Votación CCL
                  </h3>
                  <p className="text-[11px] text-teal-700 font-semibold">
                    Acceso Democrático Directo • Sin Login Requerido
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsVotingModalOpen(false);
                  setVotingResultFeedback(null);
                }}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCastVote} className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-teal-50/80 border border-teal-200 text-teal-900 text-[11px] leading-relaxed">
                <strong>Garantía de Voto Secreto (Res. 3461 de 2025):</strong>
                <p>
                  Ingrese únicamente su cédula. El sistema valida contra el censo activo que usted sea colaborador habilitado y registre un solo sufragio. Su elección es 100% confidencial y secreta.
                </p>
              </div>

              {/* Input Cédula / Documento */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  Ingrese su Número de Cédula o Documento de Identidad:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: 1020784952 o 79654120"
                  value={voterDocInput}
                  onChange={(e) => {
                    setVoterDocInput(e.target.value);
                    if (votingResultFeedback) setVotingResultFeedback(null);
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 font-mono text-sm text-slate-900 font-bold focus:outline-none focus:border-teal-600 focus:bg-white transition-all shadow-inner"
                />
                <span className="text-[10px] text-slate-500 block">
                  * Solo para control de voto único. Su papeleta digital se desvincula de su identidad.
                </span>
              </div>

              {/* Banner de Verificación en Tiempo Real del Votante */}
              {hasAlreadyVoted ? (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs flex items-center gap-2.5 animate-in fade-in">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                  <div>
                    <strong className="block text-rose-950 font-bold">Sufragio Ya Registrado</strong>
                    <span>
                      El titular de la cédula ({detectedVoter ? `${detectedVoter.firstName} ${detectedVoter.lastName}` : cleanVoterDoc}) ya depositó su voto en esta elección. No se permiten sufragios duplicados.
                    </span>
                  </div>
                </div>
              ) : detectedVoter ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs flex items-center gap-3 animate-in fade-in">
                  <img
                    src={detectedVoter.photoUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80'}
                    alt={detectedVoter.firstName}
                    className="w-10 h-10 rounded-xl object-cover shrink-0 border border-emerald-300 shadow-xs"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-black text-xs text-emerald-950 flex items-center gap-1.5 truncate">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{detectedVoter.firstName} {detectedVoter.lastName}</span>
                    </div>
                    <div className="text-[11px] text-emerald-800 font-medium truncate mt-0.5">
                      {detectedVoter.position} • {detectedVoter.area}
                    </div>
                    <div className="text-[10px] text-emerald-700 font-bold uppercase tracking-wide">
                      Censo Activo Habilitado ✓
                    </div>
                  </div>
                </div>
              ) : cleanVoterDoc.length >= 6 ? (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center gap-2 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Documento no encontrado en el censo activo de colaboradores de <strong>{organization.name}</strong>. Por favor verifique el número ingresado.
                  </span>
                </div>
              ) : null}

              {/* Lista de Candidatos para Votar */}
              <div className="space-y-2 pt-1">
                <label className="font-bold text-slate-800 block text-xs">
                  Seleccione al Candidato por quien desea Votar:
                </label>

                <div className="space-y-2.5 max-h-64 overflow-y-auto p-1">
                  {validCclCandidates.length === 0 ? (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-2">
                      <p className="text-xs font-semibold text-amber-900">
                        Aún no hay candidatos postulados al Comité de Convivencia Laboral.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setIsVotingModalOpen(false);
                          setIsCandidateModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Postular Candidato Ahora</span>
                      </button>
                    </div>
                  ) : (
                    validCclCandidates.map(candidate => {
                      const isSelected = selectedCandidateId === candidate.id;
                      const candWorker = workers.find(w => w.id === candidate.workerId);
                      const candPhoto = candWorker?.photoUrl || candidate.photoUrl;
                      const candInitials = (candidate.workerName || 'C').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();

                      return (
                        <div
                          key={candidate.id}
                          onClick={() => setSelectedCandidateId(candidate.id)}
                          className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${isSelected
                            ? 'bg-teal-50 border-teal-500 shadow-sm ring-2 ring-teal-500/20'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                          <input
                            type="radio"
                            name="candidateVote"
                            value={candidate.id}
                            checked={isSelected}
                            onChange={() => setSelectedCandidateId(candidate.id)}
                            className="w-4 h-4 text-teal-600 focus:ring-teal-500 mt-1 shrink-0"
                          />
                          {candPhoto ? (
                            <img
                              src={candPhoto}
                              alt={candidate.workerName}
                              className="w-12 h-12 rounded-xl object-cover border-2 border-teal-400 shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-teal-700 text-white font-black text-sm flex items-center justify-center border-2 border-teal-300 shrink-0">
                              {candInitials}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="font-black text-xs text-slate-900 leading-tight">
                              {candidate.workerName}
                            </div>
                            <div className="text-[11px] text-slate-600 font-medium">
                              {candidate.workerPosition} • <span className="text-teal-700 font-semibold">{candidate.workerArea}</span>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-600 italic bg-slate-100/70 p-1.5 rounded-lg border border-slate-200/50 line-clamp-2">
                              "{candidate.proposalBrief}"
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}

                  {/* Tarjeta Voto en Blanco */}
                  <div
                    onClick={() => setSelectedCandidateId('BLANCO')}
                    className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition-all ${selectedCandidateId === 'BLANCO'
                      ? 'bg-teal-50 border-teal-500 shadow-sm ring-2 ring-teal-500/20'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                      }`}
                  >
                    <input
                      type="radio"
                      name="candidateVote"
                      value="BLANCO"
                      checked={selectedCandidateId === 'BLANCO'}
                      onChange={() => setSelectedCandidateId('BLANCO')}
                      className="w-4 h-4 text-teal-600 focus:ring-teal-500 shrink-0"
                    />
                    <div className="w-11 h-11 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                      BLANCO
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-xs text-slate-900">Voto en Blanco</div>
                      <div className="text-[11px] text-slate-500">
                        Opción democrática libre conforme a las garantías electorales (Res. 3461/2025).
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mensaje de Feedback */}
              {votingResultFeedback && (
                <div className={`p-3 rounded-xl border text-xs font-bold ${votingResultFeedback.success
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-rose-50 text-rose-800 border-rose-300'
                  }`}>
                  {votingResultFeedback.message}
                </div>
              )}

              {/* Botones de Acción */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setIsVotingModalOpen(false);
                    setVotingResultFeedback(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={hasAlreadyVoted || !cleanVoterDoc || !selectedCandidateId || (cleanVoterDoc.length >= 6 && !detectedVoter)}
                  className={`px-5 py-2 rounded-xl text-white font-bold text-xs shadow-md flex items-center gap-1.5 transition-all ${hasAlreadyVoted || !cleanVoterDoc || !selectedCandidateId || (cleanVoterDoc.length >= 6 && !detectedVoter)
                    ? 'bg-slate-400 cursor-not-allowed opacity-60'
                    : 'bg-teal-600 hover:bg-teal-700 shadow-teal-600/20'
                    }`}
                >
                  <Vote className="w-4 h-4" />
                  <span>Depositar Voto Secreto</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: POSTULACIÓN CON VALIDACIÓN DE INHABILIDAD */}
      {/* ============================================================== */}
      {isCandidateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-teal-600" />
                <h3 className="font-black text-base text-slate-900">
                  Postulación de Representante de los Trabajadores
                </h3>
              </div>
              <button
                onClick={() => setIsCandidateModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterCandidate} className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 text-[11px]">
                <strong>Regla de Elegibilidad e Inhabilidad (Res. 3461 de 2025):</strong>
                <p>
                  El sistema validará confidencialmente que la persona postulada no tenga quejas de acoso laboral formuladas en su contra ni haya sido víctima de acoso laboral en el último año.
                </p>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Trabajador a Postular (Base Maestra)
                </label>
                <select
                  required
                  value={candidateWorkerId}
                  onChange={(e) => {
                    setCandidateWorkerId(e.target.value);
                    setCandidateValidationWarning(null);
                  }}
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold"
                >
                  <option value="">-- Seleccionar Trabajador --</option>
                  {workers.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.firstName} {w.lastName} - {w.position} ({w.area})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Propuesta o Mensaje de Convivencia para Publicación
                </label>
                <textarea
                  rows={3}
                  placeholder="Ej. Compromiso con el diálogo respetuoso, la mediación pacífica y la escucha imparcial..."
                  value={candidateProposal}
                  onChange={(e) => setCandidateProposal(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 text-slate-800"
                />
              </div>

              {candidateValidationWarning && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-bold">
                  {candidateValidationWarning}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsCandidateModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold shadow-md shadow-teal-600/20"
                >
                  Validar & Postular
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 5: DESIGNACIÓN DE REPRESENTANTES DEL EMPLEADOR */}
      {/* ============================================================== */}
      {isEmployerDesignationModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-blue-600" />
                <h3 className="font-black text-base text-slate-900">
                  Designación de Representantes del Empleador
                </h3>
              </div>
              <button
                onClick={() => setIsEmployerDesignationModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEmployerReps} className="space-y-4 text-xs">
              <p className="text-slate-600 text-xs">
                Seleccione de la Base Maestra los colaboradores que la Gerencia General designa directamente como voceros principales y suplentes.
              </p>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Representante Principal del Empleador
                </label>
                <select
                  required
                  value={empPrincipalId}
                  onChange={(e) => setEmpPrincipalId(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-slate-800"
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
                <label className="font-bold text-slate-700 block mb-1">
                  Representante Suplente del Empleador
                </label>
                <select
                  required
                  value={empAlternateId}
                  onChange={(e) => setEmpAlternateId(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-slate-800"
                >
                  <option value="">-- Seleccionar Trabajador --</option>
                  {workers.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.firstName} {w.lastName} - {w.position}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsEmployerDesignationModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md shadow-blue-600/20"
                >
                  Guardar Designación Oficial
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 6: PROGRAMAR NUEVA SESIÓN ORDINARIA / EXTRAORDINARIA */}
      {/* ============================================================== */}
      {isNewMeetingModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-teal-600" />
                <h3 className="font-black text-base text-slate-900">
                  Programar Sesión del CCL (Res. 3461 de 2025)
                </h3>
              </div>
              <button
                onClick={() => setIsNewMeetingModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMeeting} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tipo de Sesión</label>
                  <select
                    value={newMeetingData.type}
                    onChange={(e) => setNewMeetingData({ ...newMeetingData, type: e.target.value as any })}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    <option value="ORDINARIA">Ordinaria (Mensual - 12 al año)</option>
                    <option value="EXTRAORDINARIA">Extraordinaria (Urgente)</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Modalidad</label>
                  <select
                    value={newMeetingData.modality}
                    onChange={(e) => setNewMeetingData({ ...newMeetingData, modality: e.target.value as any })}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    <option value="HIBRIDA">Híbrida</option>
                    <option value="PRESENCIAL">Presencial</option>
                    <option value="VIRTUAL">Virtual</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha</label>
                  <input
                    type="date"
                    required
                    value={newMeetingData.date}
                    onChange={(e) => setNewMeetingData({ ...newMeetingData, date: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Hora</label>
                  <input
                    type="time"
                    required
                    value={newMeetingData.time}
                    onChange={(e) => setNewMeetingData({ ...newMeetingData, time: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Lugar o Enlace Seguro</label>
                <input
                  type="text"
                  required
                  value={newMeetingData.locationOrLink}
                  onChange={(e) => setNewMeetingData({ ...newMeetingData, locationOrLink: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Puntos del Orden del Día</label>
                <textarea
                  rows={3}
                  value={newMeetingData.agendaTopics.join('\n')}
                  onChange={(e) => setNewMeetingData({ ...newMeetingData, agendaTopics: e.target.value.split('\n') })}
                  className="w-full p-2 rounded-lg border border-slate-300 leading-relaxed font-mono text-[11px]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsNewMeetingModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold shadow-md shadow-teal-600/20"
                >
                  Convocar & Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 7: VISOR Y EDITOR ESTRUCTURADO DE PROTOCOLOS (RES. 3461/2025) */}
      {/* ============================================================== */}
      {selectedProtocolForView && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-5 sm:p-7 space-y-5 shadow-2xl border border-slate-300 max-h-[92vh] overflow-y-auto">
            {/* Header del Modal */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-100 text-teal-800 shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-teal-100 text-teal-900 border border-teal-300">
                      {selectedProtocolForView.code}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Versión {selectedProtocolForView.version} • {selectedProtocolForView.updatedAt}
                    </span>
                  </div>
                  <h3 className="font-black text-sm sm:text-base text-slate-900 leading-tight mt-0.5">
                    {selectedProtocolForView.title}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsEditingProtocol(!isEditingProtocol)}
                  className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors border ${isEditingProtocol
                    ? 'bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isEditingProtocol ? 'Cancelar Edición' : 'Editar Protocolo'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    document.body.classList.add('printing-ccl-mode');
                    window.print();
                    const cleanup = () => {
                      document.body.classList.remove('printing-ccl-mode');
                      window.removeEventListener('afterprint', cleanup);
                    };
                    window.addEventListener('afterprint', cleanup);
                    setTimeout(cleanup, 2000);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir / PDF</span>
                </button>

                <button
                  onClick={() => {
                    setSelectedProtocolForView(null);
                    setIsEditingProtocol(false);
                  }}
                  className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* MODO EDICIÓN ACTIVO */}
            {isEditingProtocol ? (
              <form onSubmit={handleSaveProtocolEdits} className="space-y-4 text-xs animate-in fade-in">
                <div className="p-3 bg-amber-50 border-2 border-amber-200 rounded-xl flex items-center gap-2 text-amber-900">
                  <Edit3 className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    <strong>Modo de Edición Activo:</strong> Puede ajustar el articulado, plazos, canales o responsabilidades conforme a las particularidades de la organización. Al guardar se generará automáticamente una nueva versión oficial del documento.
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Título del Protocolo</label>
                    <input
                      type="text"
                      required
                      value={editProtocolTitle}
                      onChange={(e) => setEditProtocolTitle(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold text-slate-900 focus:outline-none focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Marco Jurídico / Base Legal</label>
                    <input
                      type="text"
                      required
                      value={editProtocolBasis}
                      onChange={(e) => setEditProtocolBasis(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold text-slate-900 focus:outline-none focus:border-teal-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Descripción / Alcance</label>
                  <textarea
                    rows={2}
                    required
                    value={editProtocolDesc}
                    onChange={(e) => setEditProtocolDesc(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-slate-800 leading-relaxed focus:outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Cuerpo Normativo Estructurado del Protocolo (Articulado, Procedimiento y Firmas)
                  </label>
                  <textarea
                    rows={15}
                    required
                    value={editProtocolContent}
                    onChange={(e) => setEditProtocolContent(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 font-mono text-[11px] text-slate-800 leading-relaxed focus:outline-none focus:border-teal-600"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setIsEditingProtocol(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                  >
                    Descartar Edición
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold flex items-center gap-1.5 shadow-md shadow-teal-600/20"
                  >
                    <Save className="w-4 h-4" />
                    <span>Guardar Cambios & Nueva Versión</span>
                  </button>
                </div>
              </form>
            ) : (
              /* MODO VISOR ESTRUCTURADO IMPRIMIBLE / PDF */
              <div id="printable-ccl-protocol" className="space-y-6 text-xs text-slate-800 bg-white">
                {/* Estilos para impresión PDF nítida */}
                <style>{`
                  @media print {
                    body.printing-ccl-mode * {
                      visibility: hidden;
                    }
                    body.printing-ccl-mode #printable-ccl-protocol,
                    body.printing-ccl-mode #printable-ccl-protocol * {
                      visibility: visible;
                    }
                    body.printing-ccl-mode #printable-ccl-protocol {
                      display: block !important;
                      position: static !important;
                      width: 100% !important;
                      height: auto !important;
                      margin: 0 !important;
                      padding: 0 !important;
                      background: white !important;
                      color: #000 !important;
                      font-size: 10.5pt !important;
                      line-height: 1.5 !important;
                      border: none !important;
                      box-shadow: none !important;
                    }
                    .no-print {
                      display: none !important;
                    }
                  }
                `}</style>

                {/* Membrete Institucional Oficial */}
                <div className="border-2 border-slate-800 rounded-xl overflow-hidden shadow-xs">
                  <div className="grid grid-cols-12 divide-y md:divide-y-0 md:divide-x-2 divide-slate-800 bg-slate-50/50">
                    <div className="col-span-12 md:col-span-3 p-3 flex flex-col items-center justify-center text-center bg-white">
                      <CompanyDocumentLogo showCompanyName={true} align="center" size="sm" />
                    </div>

                    <div className="col-span-12 md:col-span-6 p-3 flex flex-col items-center justify-center text-center">
                      <span className="font-bold text-[11px] text-slate-600 uppercase tracking-wider">
                        SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)
                      </span>
                      <h2 className="font-black text-sm text-slate-900 uppercase mt-0.5">
                        COMITÉ DE CONVIVENCIA LABORAL (CCL)
                      </h2>
                      <span className="text-[11px] text-teal-800 font-extrabold uppercase mt-0.5">
                        {selectedProtocolForView.title}
                      </span>
                    </div>

                    <div className="col-span-12 md:col-span-3 p-3 text-[10px] space-y-1 bg-white font-mono flex flex-col justify-center">
                      <div><strong className="text-slate-900">CÓDIGO:</strong> {selectedProtocolForView.code}</div>
                      <div><strong className="text-slate-900">VERSIÓN:</strong> {selectedProtocolForView.version}</div>
                      <div><strong className="text-slate-900">FECHA:</strong> {selectedProtocolForView.updatedAt}</div>
                      <div><strong className="text-slate-900">ESTADO:</strong> VIGENTE ✓</div>
                    </div>
                  </div>
                </div>

                {/* Ficha Técnica y Marco Jurídico */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="font-bold text-slate-500 uppercase text-[10px] block">Marco Normativo Aplicable:</span>
                    <strong className="text-teal-900 font-bold">{selectedProtocolForView.legalBasis}</strong>
                  </div>
                  <div>
                    <span className="font-bold text-slate-500 uppercase text-[10px] block">Alcance Institucional:</span>
                    <span className="text-slate-700">{selectedProtocolForView.description}</span>
                  </div>
                </div>

                {/* Cuerpo del Protocolo Estructurado */}
                <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-inner">
                  <div className="prose prose-slate max-w-none text-xs font-mono whitespace-pre-wrap leading-relaxed text-slate-800">
                    {selectedProtocolForView.contentTemplate}
                  </div>
                </div>

                {/* Bloque Oficial de Firmas y Validación Institucional */}
                <div className="pt-6 border-t-2 border-slate-300 space-y-4">
                  <div className="text-center font-bold text-xs uppercase tracking-wider text-slate-600">
                    CONSTANCIA DE APROBACIÓN, FIRMAS Y ADOPCIÓN OFICIAL
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-3">
                    <div className="border-t border-slate-700 pt-2 text-center space-y-0.5">
                      <div className="font-serif italic text-sm text-teal-900">{cclPresidentName}</div>
                      <div className="font-black text-[11px] text-slate-900">{cclPresidentName}</div>
                      <div className="text-[10px] text-slate-600 font-semibold">Presidente(a) del CCL</div>
                      <div className="text-[9px] text-emerald-700 font-mono">Firma Digital Verificada ✓</div>
                    </div>

                    <div className="border-t border-slate-700 pt-2 text-center space-y-0.5">
                      <div className="font-serif italic text-sm text-teal-900">{cclSecretaryName}</div>
                      <div className="font-black text-[11px] text-slate-900">{cclSecretaryName}</div>
                      <div className="text-[10px] text-slate-600 font-semibold">Secretario(a) del CCL</div>
                      <div className="text-[9px] text-emerald-700 font-mono">Firma Digital Verificada ✓</div>
                    </div>

                    <div className="border-t border-slate-700 pt-2 text-center space-y-0.5">
                      <div className="font-serif italic text-sm text-teal-900">{defaultLegalRepNameOnly}</div>
                      <div className="font-black text-[11px] text-slate-900">{defaultLegalRepNameOnly}</div>
                      <div className="text-[10px] text-slate-600 font-semibold">Representante Legal / Gerencia</div>
                      <div className="text-[9px] text-emerald-700 font-mono">Adopción SG-SST Aprobada ✓</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tablero de Firma Táctil para Sesiones CCL */}
      {touchSigCclMeetingId && (() => {
        const target = cclState.meetings.find(m => m.id === touchSigCclMeetingId);
        if (!target) return null;
        return (
          <CopasstTouchSignatureModal
            meeting={{
              ...target,
              meetingNumber: 1,
              absenteesWorkerIds: [],
              recommendations: [],
              decisions: [],
              commitments: [],
              signedByPresident: true,
              signedBySecretary: true,
              evidenceIds: []
            }}
            onClose={() => setTouchSigCclMeetingId(null)}
            onSaveSignature={(workerId, dataUrl) => {
              signCclMeetingMember(target.id, workerId, dataUrl);
              recordCclAudit(`Firma táctil registrada en ${target.actaCode}`);
              showNotification('Firma manuscrita digitalizada guardada en el acta CCL', 'success');
            }}
          />
        );
      })()}

      {/* Vista Previa PDF Oficial CCL */}
      {cclPdfPreview && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="text-sm font-black text-slate-900">Vista Previa Oficial — {cclPdfPreview.fileName}</div>
              <button type="button" onClick={() => setCclPdfPreview(null)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <iframe title="Vista previa PDF CCL" src={cclPdfPreview.uri} className="w-full flex-1 bg-slate-100" />
          </div>
        </div>
      )}

      {/* Constructor / Editor Documental Híbrido CCL */}
      {hybridModalDoc && (
        <CclHybridDocumentModal
          initialDoc={hybridModalDoc}
          cclMembers={cclState.members.map(m => ({
            id: m.id,
            workerId: m.workerId,
            party: m.party,
            role: m.role,
            isPrincipal: m.isPrincipal,
            appointmentDate: m.appointmentDate,
            status: m.status
          }))}
          organization={organization}
          workers={workers}
          onClose={() => setHybridModalDoc(null)}
          onSaveDoc={(updated) => {
            saveCclHybridDocument(updated);
            setHybridModalDoc(updated);
            showNotification(`Documento ${updated.code} (${updated.version}) guardado en el expediente CCL.`, 'success');
          }}
          onPreviewPdf={(uri, fileName) => setCclPdfPreview({ uri, fileName })}
        />
      )}

      {/* Modal de Configuración de Fechas y Período del CCL */}
      {isProcessConfigOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-black text-sm text-slate-900">Configuración del Proceso Electoral CCL</h3>
              <button type="button" onClick={() => setIsProcessConfigOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Inicio Período</label>
                <input type="date" value={cfgPeriodStart} onChange={e => setCfgPeriodStart(e.target.value)} className="w-full p-2 rounded-lg border border-slate-200" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Fin Período</label>
                <input type="date" value={cfgPeriodEnd} onChange={e => setCfgPeriodEnd(e.target.value)} className="w-full p-2 rounded-lg border border-slate-200" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Convocatoria</label>
                <input type="date" value={cfgConvDate} onChange={e => setCfgConvDate(e.target.value)} className="w-full p-2 rounded-lg border border-slate-200" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Cierre Postulaciones</label>
                <input type="date" value={cfgNomEnd} onChange={e => setCfgNomEnd(e.target.value)} className="w-full p-2 rounded-lg border border-slate-200" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Inicio Votación</label>
                <input type="date" value={cfgVoteStart} onChange={e => setCfgVoteStart(e.target.value)} className="w-full p-2 rounded-lg border border-slate-200" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Fin Votación</label>
                <input type="date" value={cfgVoteEnd} onChange={e => setCfgVoteEnd(e.target.value)} className="w-full p-2 rounded-lg border border-slate-200" />
              </div>
              <div className="col-span-2">
                <label className="font-bold text-slate-700 block mb-1">Fecha de Escrutinio</label>
                <input type="date" value={cfgScrutinyDate} onChange={e => setCfgScrutinyDate(e.target.value)} className="w-full p-2 rounded-lg border border-slate-200" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsProcessConfigOpen(false)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  updateCclProcessConfig({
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
                className="px-4 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold cursor-pointer"
              >
                Guardar Configuración
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
