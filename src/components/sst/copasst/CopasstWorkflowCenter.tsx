'use client';
import { authHeaders } from '@/lib/auth-token';
import { publicLinkTenantKey } from '@/lib/qr-reports-storage';

import React, { useState, useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import { useApp } from '@/lib/store';
import {
  CopasstCandidateWorkflowStatus,
  CopasstConvocationConfig,
  CopasstNominationModality,
  CopasstProcessHistoryItem
} from '@/types/copasst';
import {
  Users,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Vote,
  FileText,
  Calendar,
  ShieldCheck,
  QrCode,
  Copy,
  RefreshCw,
  Send,
  Plus,
  Lock,
  ExternalLink,
  Award,
  History,
  Bell,
  ChevronRight,
  ClipboardCheck,
  ThumbsUp,
  ThumbsDown
} from 'lucide-react';

interface CopasstWorkflowCenterProps {
  onNavigateTab: (
    tab: 'DASHBOARD' | 'VIGIA' | 'ELECTION' | 'CONFORMATION' | 'MEETINGS' | 'FINDINGS' | 'TRAININGS' | 'DOCUMENTS'
  ) => void;
  onOpenDocument: (doc: 'CONFORMATION' | 'INSTALLATION' | 'ELECTION_RESULTS' | 'VIGIA_DESIGNATION') => void;
}

interface WorkflowExtras {
  activeStage: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  convocation: CopasstConvocationConfig;
  candidateMeta: Record<
    string,
    {
      nominationModality: CopasstNominationModality;
      nominatedByWorkerId?: string;
      nominatedByName?: string;
      workflowStatus: CopasstCandidateWorkflowStatus;
      acceptanceDate?: string;
      rejectionReason?: string;
      requirementsVerified: boolean;
      documentsNotes: string;
      notificationSentAt?: string;
      acceptanceToken: string;
    }
  >;
  syncedVotes: Record<string, number>;
  syncedBlankVotes: number;
  syncedAuditLog: { voterDocNumber: string; votedAt: string; receiptCode?: string }[];
  history: CopasstProcessHistoryItem[];
}

export const CopasstWorkflowCenter: React.FC<CopasstWorkflowCenterProps> = ({
  onNavigateTab,
  onOpenDocument
}) => {
  const {
    organization,
    workers,
    copasstState,
    setCopasstMechanism,
    registerCopasstCandidate,
    closeCopasstElection,
    setEmployerRepresentatives,
    saveCopasstConformationAct,
    updateVigiaProfile,
    addControlledDocument,
    showNotification
  } = useApp();

  const activeWorkers = useMemo(
    () => (workers || []).filter(w => w.status === 'ACTIVO'),
    [workers]
  );

  // Determinación normativa automática según tamaño de empresa (Res. 2013/1986)
  const recommendedMechanism = activeWorkers.length < 10 ? 'VIGIA_SST' : 'COPASST';
  const recommendedComposition = useMemo(() => {
    const n = activeWorkers.length;
    if (n < 10) return { principals: 0, substitutes: 0, label: 'Vigía de SST (< 10 trabajadores)' };
    if (n < 50) return { principals: 1, substitutes: 1, label: '10 a 49 trabajadores: 1 Principal y 1 Suplente por parte' };
    if (n < 500) return { principals: 2, substitutes: 2, label: '50 a 499 trabajadores: 2 Principales y 2 Suplentes por parte' };
    if (n < 1000) return { principals: 3, substitutes: 3, label: '500 a 999 trabajadores: 3 Principales y 3 Suplentes por parte' };
    return { principals: 4, substitutes: 4, label: '1.000 o más trabajadores: 4 Principales y 4 Suplentes por parte' };
  }, [activeWorkers.length]);

  const storageKey = `agae_copasst_workflow_${(organization?.nit || organization?.id || 'default').replace(/[^0-9a-zA-Z]/g, '')}`;

  const [extras, setExtras] = useState<WorkflowExtras>(() => {
    const today = new Date().toISOString().substring(0, 10);
    const in15Days = new Date(Date.now() + 15 * 86400000).toISOString().substring(0, 10);
    const defaults: WorkflowExtras = {
      activeStage: 1,
      convocation: {
        id: `CONV-${new Date().getFullYear()}`,
        title: `Convocatoria Conformación ${recommendedMechanism === 'VIGIA_SST' ? 'Vigía SST' : 'COPASST'}`,
        openDate: today,
        closeDate: in15Days,
        periodStart: copasstState.periodStart || today,
        periodEnd: copasstState.periodEnd || `${new Date().getFullYear() + 2}${today.slice(4)}`,
        requirements: 'Contrato laboral vigente, asistencia a inducción SG-SST y compromiso de participación mensual.',
        principalsCount: recommendedComposition.principals || 1,
        substitutesCount: recommendedComposition.substitutes || 1,
        isPublished: false
      },
      candidateMeta: {},
      syncedVotes: {},
      syncedBlankVotes: 0,
      syncedAuditLog: [],
      history: []
    };
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) return { ...defaults, ...JSON.parse(raw) };
      } catch {
        // ignore
      }
    }
    return defaults;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(storageKey, JSON.stringify(extras));
      } catch {
        // ignore
      }
    }
  }, [extras, storageKey]);

  const isVigia = copasstState.mechanismType === 'VIGIA_SST';

  // Formularios locales de cada etapa
  const [nomModality, setNomModality] = useState<CopasstNominationModality>('AUTOPOSTULACION');
  const [nomWorkerId, setNomWorkerId] = useState('');
  const [nominatorWorkerId, setNominatorWorkerId] = useState('');
  const [nomProposal, setNomProposal] = useState('');

  const [empPrincipalId, setEmpPrincipalId] = useState('');
  const [empSuplenteId, setEmpSuplenteId] = useState('');
  const [actNumberInput, setActNumberInput] = useState(`ACTA-CONF-${new Date().getFullYear()}-001`);
  const [actDateInput, setActDateInput] = useState(new Date().toISOString().substring(0, 10));

  // Vigía Etapa 6
  const [vigiaWorkerId, setVigiaWorkerId] = useState(copasstState.vigiaProfile?.workerId || '');
  const [vigiaAccepted, setVigiaAccepted] = useState(Boolean(copasstState.vigiaProfile?.functionsAccepted));

  // QR Code Data URL
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [syncingApi, setSyncingApi] = useState(false);

  const orgNit = organization?.nit || organization?.id || '7418528963';
  // Llave de la empresa en el servidor (en cuentas sin NIT no es el NIT de la organización)
  const electionTenant = publicLinkTenantKey(organization?.nit) || orgNit;
  const electionToken = copasstState.election.publicVotingUrlToken || `copasst-${orgNit}-${new Date().getFullYear()}`;
  const publicBaseUrl =
    typeof window !== 'undefined' && window.location.origin.includes('localhost')
      ? window.location.origin
      : 'https://agaesolutions.com';
  const publicElectionUrl = `${publicBaseUrl}/eleccion-copasst/?nit=${encodeURIComponent(electionTenant)}&token=${encodeURIComponent(electionToken)}`;

  useEffect(() => {
    QRCode.toDataURL(publicElectionUrl, { width: 220, margin: 1 })
      .then(url => setQrDataUrl(url))
      .catch(() => {});
  }, [publicElectionUrl]);

  // Enriquecer candidatos con meta del flujo
  const enrichedCandidates = useMemo(() => {
    return copasstState.election.candidates.map(c => {
      const worker = workers.find(w => w.id === c.workerId);
      const meta = extras.candidateMeta[c.id] || {
        nominationModality: c.nominationModality || 'AUTOPOSTULACION',
        workflowStatus:
          c.workflowStatus ||
          (c.status === 'ACEPTADO' ? 'CANDIDATO_HABILITADO' : 'POSTULADO'),
        requirementsVerified: c.status === 'ACEPTADO',
        documentsNotes: '',
        acceptanceToken: `ACC-${c.id}`
      };
      const liveVotes = Math.max(c.votesCount || 0, extras.syncedVotes[c.id] || 0);
      return {
        ...c,
        worker,
        ...meta,
        liveVotes
      };
    });
  }, [copasstState.election.candidates, workers, extras.candidateMeta, extras.syncedVotes]);

  const enabledCandidates = enrichedCandidates.filter(c => c.workflowStatus === 'CANDIDATO_HABILITADO');
  const totalAuditCount = Math.max(
    copasstState.election.voterAuditLog.length,
    extras.syncedAuditLog.length
  );
  const mergedAuditLog =
    extras.syncedAuditLog.length >= copasstState.election.voterAuditLog.length
      ? extras.syncedAuditLog
      : copasstState.election.voterAuditLog;

  const isCommitteeConformed = isVigia
    ? Boolean(copasstState.vigiaProfile?.workerId && copasstState.vigiaProfile?.functionsAccepted)
    : copasstState.members.length >= 2 && Boolean(copasstState.conformationActNumber);

  // Días restantes del periodo (Alerta de vencimiento)
  const daysToPeriodEnd = useMemo(() => {
    const end = new Date(extras.convocation.periodEnd || copasstState.periodEnd);
    const diff = Math.ceil((end.getTime() - Date.now()) / 86400000);
    return Number.isFinite(diff) ? diff : 730;
  }, [extras.convocation.periodEnd, copasstState.periodEnd]);

  // Sincronizar estado electoral y padrón con /api/copasst.php
  const syncElectionToServer = async (isOpenOverride?: boolean, isClosedOverride?: boolean) => {
    setSyncingApi(true);
    try {
      const payload = {
        companyName: organization?.name || 'Empresa',
        nit: electionTenant,
        token: electionToken,
        isVotingOpen: isOpenOverride ?? (extras.convocation.isPublished && !copasstState.election.isClosed),
        isClosed: isClosedOverride ?? copasstState.election.isClosed,
        convocation: extras.convocation,
        candidates: enrichedCandidates.map(c => ({
          id: c.id,
          workerId: c.workerId,
          workerName: c.worker ? `${c.worker.firstName} ${c.worker.lastName}` : c.workerName || '',
          role: c.worker?.position || 'Trabajador',
          area: c.worker?.area || c.area || 'General',
          photoUrl: c.worker?.photoUrl || '',
          proposalBrief: c.proposalBrief || '',
          nominationModality: c.nominationModality,
          nominatedByName: c.nominatedByName || 'Autopostulación',
          workflowStatus: c.workflowStatus,
          acceptanceToken: c.acceptanceToken
        })),
        voterCensus: activeWorkers.map(w => ({
          id: w.id,
          docNumber: w.docNumber,
          fullName: `${w.firstName} ${w.lastName}`.trim(),
          email: w.email || '',
          phone: w.phone || ''
        }))
      };

      await fetch('/api/copasst.php?accion=sync_election', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify(payload)
      });
    } catch {
      // Silencioso en local si no hay PHP
    } finally {
      setSyncingApi(false);
    }
  };

  // Consultar votos móviles y respuestas de aceptación desde /api/copasst.php
  const pullMobileSyncFromServer = async () => {
    setSyncingApi(true);
    try {
      const qs = new URLSearchParams({
        accion: 'get_admin_sync',
        nit: electionTenant,
        token: electionToken
      });
      const resp = await fetch(`/api/copasst.php?${qs.toString()}`, { headers: authHeaders() });
      const data = await resp.json();
      if (resp.ok && data.ok && data.exists) {
        setExtras(prev => {
          const updatedMeta = { ...prev.candidateMeta };
          Object.entries(updatedMeta).forEach(([cid, m]) => {
            const respNom = data.nominationResponses?.[m.acceptanceToken];
            if (respNom) {
              updatedMeta[cid] = {
                ...m,
                workflowStatus: respNom.decision,
                acceptanceDate: respNom.respondedAt,
                rejectionReason: respNom.rejectionReason
              };
            }
          });
          return {
            ...prev,
            candidateMeta: updatedMeta,
            syncedVotes: data.voteCounts || {},
            syncedBlankVotes: data.blankVotes || 0,
            syncedAuditLog: data.voterAuditLog || []
          };
        });
        showNotification(
          `Sincronizado: ${(data.voterAuditLog || []).length} participaciones móviles registradas.`,
          'success'
        );
      } else {
        showNotification('No hay nuevos votos móviles pendientes por sincronizar.', 'info');
      }
    } catch {
      showNotification('No fue posible conectar con el servidor electoral.', 'info');
    } finally {
      setSyncingApi(false);
    }
  };

  // Etapa 1: Confirmar mecanismo (sin procesos simultáneos)
  const handleConfirmMechanism = (mech: 'VIGIA_SST' | 'COPASST') => {
    const hasOngoingCopasst =
      copasstState.mechanismType === 'COPASST' &&
      (copasstState.election.candidates.length > 0 || copasstState.members.length > 0) &&
      !copasstState.election.isClosed;
    const hasOngoingVigia =
      copasstState.mechanismType === 'VIGIA_SST' && Boolean(copasstState.vigiaProfile?.workerId);

    if ((mech === 'VIGIA_SST' && hasOngoingCopasst) || (mech === 'COPASST' && hasOngoingVigia)) {
      showNotification(
        'No se permiten procesos simultáneos de COPASST y Vigía en el mismo periodo. Cierre o archive el proceso actual primero.',
        'warning'
      );
      return;
    }

    setCopasstMechanism(mech);
    setExtras(prev => ({
      ...prev,
      activeStage: mech === 'VIGIA_SST' ? 6 : 2
    }));
  };

  // Etapa 2: Registrar postulación según modalidad
  const handleSubmitNomination = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomWorkerId) return;

    const alreadyExists = copasstState.election.candidates.some(c => c.workerId === nomWorkerId);
    if (alreadyExists) {
      showNotification('Este trabajador ya se encuentra postulado en el proceso actual.', 'warning');
      return;
    }

    const nominator = workers.find(w => w.id === nominatorWorkerId);
    const isSelf = nomModality === 'AUTOPOSTULACION';
    const initialWorkflow: CopasstCandidateWorkflowStatus = isSelf ? 'ACEPTADO' : 'PENDIENTE_ACEPTACION';
    const acceptanceToken = `ACC-${Date.now().toString(36).toUpperCase()}`;

    registerCopasstCandidate(nomWorkerId, nomProposal || 'Compromiso con la prevención y el SG-SST.');

    // Vincular metadata en el siguiente tick usando el workerId (se asocia por workerId o último candidato)
    setTimeout(() => {
      const targetCand =
        copasstState.election.candidates.find(c => c.workerId === nomWorkerId) ||
        { id: `cand-temp-${nomWorkerId}` };

      setExtras(prev => ({
        ...prev,
        candidateMeta: {
          ...prev.candidateMeta,
          [targetCand.id]: {
            nominationModality: nomModality,
            nominatedByWorkerId: nominatorWorkerId || undefined,
            nominatedByName: isSelf
              ? 'Autopostulación voluntaria'
              : nomModality === 'ADMINISTRATIVA'
              ? 'Administración SG-SST'
              : nominator
              ? `${nominator.firstName} ${nominator.lastName}`
              : 'Compañero de trabajo',
            workflowStatus: initialWorkflow,
            acceptanceDate: isSelf ? new Date().toISOString().substring(0, 10) : undefined,
            requirementsVerified: false,
            documentsNotes: '',
            notificationSentAt: !isSelf ? new Date().toISOString().substring(0, 10) : undefined,
            acceptanceToken
          }
        }
      }));
    }, 50);

    setNomWorkerId('');
    setNomProposal('');
    showNotification(
      isSelf
        ? 'Autopostulación registrada y aceptada.'
        : 'Postulación registrada como "Pendiente de aceptación". Envíe la notificación al trabajador para su consentimiento.',
      'success'
    );
  };

  // Asegurar metadata cuando `registerCopasstCandidate` crea un ID nuevo
  useEffect(() => {
    const tempEntries = Object.entries(extras.candidateMeta).filter(([k]) => k.startsWith('cand-temp-'));
    if (tempEntries.length === 0) return;
    let changed = false;
    const nextMeta = { ...extras.candidateMeta };
    tempEntries.forEach(([tempKey, metaVal]) => {
      const wId = tempKey.replace('cand-temp-', '');
      const realCand = copasstState.election.candidates.find(c => c.workerId === wId);
      if (realCand) {
        nextMeta[realCand.id] = metaVal;
        delete nextMeta[tempKey];
        changed = true;
      }
    });
    if (changed) {
      setExtras(prev => ({ ...prev, candidateMeta: nextMeta }));
    }
  }, [copasstState.election.candidates, extras.candidateMeta]);

  // Archivar acta en Control Documental
  const archiveCopasstDocument = (title: string, docType: 'ACTA' | 'REGISTRO') => {
    const today = new Date().toISOString().substring(0, 10);
    addControlledDocument({
      title,
      description: `Documento oficial generado desde el Centro de Gestión COPASST / Vigía SST (${extras.convocation.periodStart} - ${extras.convocation.periodEnd}).`,
      system: 'SGSST',
      processCode: 'COP',
      processName: 'COPASST / Vigía SST',
      typeCode: docType === 'ACTA' ? 'AC' : 'RG',
      typeName: docType === 'ACTA' ? 'Acta' : 'Registro',
      originModule: '1.1.6 COPASST',
      responsibleRole: 'Líder SG-SST',
      authorName: organization?.name || 'Responsable SG-SST',
      createdDate: today,
      approvedDate: today,
      lastUpdatedDate: today,
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13',
      retentionStartEvent: 'FECHA_EMISION',
      confidentiality: 'INTERNO',
      isControlledDocument: true
    });
  };

  const stages = isVigia
    ? [
        { num: 1 as const, label: '1. Mecanismo', done: true },
        { num: 6 as const, label: '6. Vigía SST', done: isCommitteeConformed },
        { num: 7 as const, label: '7. Funcionamiento', done: isCommitteeConformed }
      ]
    : [
        { num: 1 as const, label: '1. Mecanismo', done: true },
        { num: 2 as const, label: '2. Convocatoria', done: copasstState.election.candidates.length > 0 },
        { num: 3 as const, label: '3. Validación', done: extras.convocation.isPublished },
        { num: 4 as const, label: '4. Elección', done: copasstState.election.isClosed },
        { num: 5 as const, label: '5. Escrutinio y Conformación', done: isCommitteeConformed },
        { num: 7 as const, label: '7. Funcionamiento', done: isCommitteeConformed }
      ];

  return (
    <div className="space-y-4">
      {/* Alerta de vencimiento del periodo */}
      {daysToPeriodEnd <= 60 && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold">
            <Bell className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              Alerta de vigencia: el periodo actual ({extras.convocation.periodStart} – {extras.convocation.periodEnd}) vence en {Math.max(0, daysToPeriodEnd)} día(s).
            </span>
          </div>
          <button
            type="button"
            onClick={() => setExtras(prev => ({ ...prev, activeStage: 1 }))}
            className="px-3 py-1 rounded-lg bg-amber-700 text-white font-bold text-[11px] cursor-pointer"
          >
            Renovar Periodo
          </button>
        </div>
      )}

      {/* Stepper Visual por Etapas */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2.5 flex flex-wrap items-center gap-2">
        {stages.map(st => {
          const active = extras.activeStage === st.num;
          return (
            <button
              key={st.num}
              type="button"
              onClick={() => {
                // No permitir saltar etapas obligatorias en COPASST
                if (!isVigia) {
                  if (st.num === 4 && !extras.convocation.isPublished) {
                    showNotification('Debe validar y publicar al menos un candidato habilitado en la Etapa 3 antes de abrir la elección.', 'warning');
                    return;
                  }
                  if (st.num === 5 && !copasstState.election.isClosed) {
                    showNotification('Debe cerrar la elección en la Etapa 4 para realizar el escrutinio y conformación.', 'warning');
                    return;
                  }
                  if (st.num === 7 && !isCommitteeConformed) {
                    showNotification('Debe completar la conformación y guardar el Acta de Conformación en la Etapa 5.', 'warning');
                    return;
                  }
                } else if (st.num === 7 && !isCommitteeConformed) {
                  showNotification('Debe designar y registrar la aceptación del Vigía de SST en la Etapa 6.', 'warning');
                  return;
                }
                setExtras(prev => ({ ...prev, activeStage: st.num }));
              }}
              className={`flex-1 min-w-[130px] px-3 py-2 rounded-xl border text-left text-xs font-bold flex items-center justify-between gap-2 transition cursor-pointer ${
                active
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                  : st.done
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span className="truncate">{st.label}</span>
              {st.done && !active && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* ================================================================== */}
      {/* ETAPA 1: DETERMINACIÓN DEL MECANISMO                               */}
      {/* ================================================================== */}
      {extras.activeStage === 1 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Etapa 1. Determinación Automática del Mecanismo (Trabajadores Activos: {activeWorkers.length})
              </h3>
              <p className="text-slate-500">
                Regla normativa (Res. 2013/1986 y Dec. 1072/2015): &lt; 10 trabajadores → Vigía SST | ≥ 10 trabajadores → COPASST. No se permiten procesos simultáneos.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 font-bold border border-emerald-200">
              Sugerido por Base Maestra: {recommendedMechanism === 'VIGIA_SST' ? 'Vigía de SST' : 'COPASST'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`p-4 rounded-xl border-2 space-y-2 ${isVigia ? 'border-emerald-500 bg-emerald-50/40' : 'border-slate-200'}`}>
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-emerald-700" />
                  Vigía de Seguridad y Salud en el Trabajo
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">&lt; 10 trabajadores</span>
              </div>
              <p className="text-slate-600">Designación directa de un trabajador por el empleador con aceptación expresa. Sin urna ni votación.</p>
              <button
                type="button"
                onClick={() => handleConfirmMechanism('VIGIA_SST')}
                className="w-full py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer"
              >
                {isVigia ? 'Continuar con Vigía SST →' : 'Activar Vigía SST'}
              </button>
            </div>

            <div className={`p-4 rounded-xl border-2 space-y-2 ${!isVigia ? 'border-emerald-500 bg-emerald-50/40' : 'border-slate-200'}`}>
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-700" />
                  Comité Paritario de SST (COPASST)
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">≥ 10 trabajadores</span>
              </div>
              <p className="text-slate-600">{recommendedComposition.label}</p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5">Principales por parte:</label>
                  <input
                    type="number"
                    min={1}
                    max={4}
                    value={extras.convocation.principalsCount}
                    onChange={e =>
                      setExtras(prev => ({
                        ...prev,
                        convocation: { ...prev.convocation, principalsCount: Math.max(1, Number(e.target.value) || 1) }
                      }))
                    }
                    className="w-full border border-slate-300 rounded-lg p-1.5 font-bold bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5">Suplentes por parte:</label>
                  <input
                    type="number"
                    min={1}
                    max={4}
                    value={extras.convocation.substitutesCount}
                    onChange={e =>
                      setExtras(prev => ({
                        ...prev,
                        convocation: { ...prev.convocation, substitutesCount: Math.max(1, Number(e.target.value) || 1) }
                      }))
                    }
                    className="w-full border border-slate-300 rounded-lg p-1.5 font-bold bg-white"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleConfirmMechanism('COPASST')}
                className="w-full py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer"
              >
                {!isVigia ? 'Continuar con COPASST →' : 'Activar COPASST'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* ETAPA 2: CONVOCATORIA Y POSTULACIONES (3 MODALIDADES)              */}
      {/* ================================================================== */}
      {extras.activeStage === 2 && !isVigia && (
        <div className="space-y-4 text-xs">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900">
              Etapa 2. Convocatoria Oficial y Postulaciones (3 Modalidades)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Apertura Convocatoria</label>
                <input
                  type="date"
                  value={extras.convocation.openDate}
                  onChange={e =>
                    setExtras(prev => ({ ...prev, convocation: { ...prev.convocation, openDate: e.target.value } }))
                  }
                  className="w-full border border-slate-300 rounded-lg p-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Cierre Postulaciones</label>
                <input
                  type="date"
                  value={extras.convocation.closeDate}
                  onChange={e =>
                    setExtras(prev => ({ ...prev, convocation: { ...prev.convocation, closeDate: e.target.value } }))
                  }
                  className="w-full border border-slate-300 rounded-lg p-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Inicio Periodo</label>
                <input
                  type="date"
                  value={extras.convocation.periodStart}
                  onChange={e =>
                    setExtras(prev => ({ ...prev, convocation: { ...prev.convocation, periodStart: e.target.value } }))
                  }
                  className="w-full border border-slate-300 rounded-lg p-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Fin Periodo (2 Años)</label>
                <input
                  type="date"
                  value={extras.convocation.periodEnd}
                  onChange={e =>
                    setExtras(prev => ({ ...prev, convocation: { ...prev.convocation, periodEnd: e.target.value } }))
                  }
                  className="w-full border border-slate-300 rounded-lg p-2"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Requisitos de Participación</label>
              <input
                type="text"
                value={extras.convocation.requirements}
                onChange={e =>
                  setExtras(prev => ({ ...prev, convocation: { ...prev.convocation, requirements: e.target.value } }))
                }
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  archiveCopasstDocument(`Convocatoria Oficial COPASST (${extras.convocation.periodStart})`, 'REGISTRO');
                  showNotification('Convocatoria guardada y archivada en Control Documental.', 'success');
                }}
                className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer"
              >
                Archivar Convocatoria en Control Documental
              </button>
            </div>
          </div>

          {/* Formulario de Postulación con 3 Modalidades */}
          <form onSubmit={handleSubmitNomination} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h4 className="font-extrabold text-slate-900 text-sm">Registrar Postulación desde Base de Trabajadores</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Modalidad *</label>
                <select
                  value={nomModality}
                  onChange={e => setNomModality(e.target.value as CopasstNominationModality)}
                  className="w-full border border-slate-300 rounded-lg p-2 bg-white font-semibold"
                >
                  <option value="AUTOPOSTULACION">1. Autopostulación (Voluntaria)</option>
                  <option value="COMPANERO">2. Postulación por Compañero</option>
                  <option value="ADMINISTRATIVA">3. Postulación Administrativa</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Trabajador Postulado *</label>
                <select
                  required
                  value={nomWorkerId}
                  onChange={e => setNomWorkerId(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2 bg-white font-semibold"
                >
                  <option value="">-- Seleccionar de Trabajadores --</option>
                  {activeWorkers.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.firstName} {w.lastName} — {w.position} ({w.area})
                    </option>
                  ))}
                </select>
              </div>

              {nomModality === 'COMPANERO' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Compañero que Propone *</label>
                  <select
                    required
                    value={nominatorWorkerId}
                    onChange={e => setNominatorWorkerId(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 bg-white"
                  >
                    <option value="">-- Quién postula --</option>
                    {activeWorkers
                      .filter(w => w.id !== nomWorkerId)
                      .map(w => (
                        <option key={w.id} value={w.id}>
                          {w.firstName} {w.lastName}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Propuesta / Motivación</label>
              <input
                type="text"
                value={nomProposal}
                onChange={e => setNomProposal(e.target.value)}
                placeholder="Ej: Promover inspecciones preventivas y reportes oportunos..."
                className="w-full border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <span className="text-[11px] text-amber-800">
                {nomModality !== 'AUTOPOSTULACION'
                  ? 'Al ser postulado por un tercero, quedará "Pendiente de aceptación" hasta que el trabajador acepte.'
                  : 'La autopostulación registra consentimiento directo.'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer"
                >
                  + Registrar Postulación
                </button>
                <button
                  type="button"
                  onClick={() => setExtras(prev => ({ ...prev, activeStage: 3 }))}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white font-bold cursor-pointer"
                >
                  Ir a Etapa 3: Validación ({enrichedCandidates.length}) →
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ================================================================== */}
      {/* ETAPA 3: VALIDACIÓN Y PUBLICACIÓN DE CANDIDATOS                    */}
      {/* ================================================================== */}
      {extras.activeStage === 3 && !isVigia && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Etapa 3. Validación y Publicación Oficial de Candidatos ({enrichedCandidates.length})
              </h3>
              <p className="text-slate-500">
                No se puede habilitar ni publicar ningún candidato sin aceptación explícita y verificación de requisitos.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={pullMobileSyncFromServer}
                disabled={syncingApi}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingApi ? 'animate-spin' : ''}`} />
                <span>Sincronizar Aceptaciones</span>
              </button>
              <button
                type="button"
                disabled={enabledCandidates.length === 0}
                onClick={async () => {
                  setExtras(prev => ({
                    ...prev,
                    convocation: { ...prev.convocation, isPublished: true, publishedAt: new Date().toISOString().substring(0, 10) },
                    activeStage: 4
                  }));
                  await syncElectionToServer(true, false);
                  showNotification(`Candidaturas publicadas (${enabledCandidates.length} habilitados). Urna abierta.`, 'success');
                }}
                className="px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold cursor-pointer"
              >
                Publicar Candidatos y Abrir Elección ({enabledCandidates.length}) →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {enrichedCandidates.map(cand => {
              const acceptLink = `${publicElectionUrl}&aceptar=${encodeURIComponent(cand.acceptanceToken)}`;
              return (
                <div key={cand.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center font-black text-slate-600">
                      {cand.worker?.photoUrl ? (
                        <img src={cand.worker.photoUrl} alt={cand.worker.firstName} className="w-full h-full object-cover" />
                      ) : (
                        (cand.worker?.firstName || 'C').slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-extrabold text-slate-900 truncate">
                        {cand.worker ? `${cand.worker.firstName} ${cand.worker.lastName}` : cand.workerName}
                      </div>
                      <div className="text-[11px] text-slate-600 truncate">
                        {cand.worker?.position} • {cand.worker?.area}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Modalidad: <strong>{cand.nominationModality}</strong> ({cand.nominatedByName})
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        cand.workflowStatus === 'CANDIDATO_HABILITADO'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : cand.workflowStatus === 'ACEPTADO'
                          ? 'bg-sky-100 text-sky-800 border-sky-300'
                          : cand.workflowStatus === 'RECHAZADO'
                          ? 'bg-rose-100 text-rose-800 border-rose-300'
                          : 'bg-amber-100 text-amber-800 border-amber-300'
                      }`}
                    >
                      {cand.workflowStatus.replace(/_/g, ' ')}
                    </span>
                  </div>

                  {cand.workflowStatus === 'PENDIENTE_ACEPTACION' && (
                    <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-amber-900">Pendiente de aceptación del trabajador.</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await syncElectionToServer();
                            navigator.clipboard?.writeText(acceptLink);
                            showNotification('Enlace de aceptación copiado y sincronizado para enviar al trabajador.', 'success');
                          }}
                          className="px-2 py-1 rounded bg-white border border-amber-300 font-bold text-amber-900 cursor-pointer"
                        >
                          Copiar Enlace Notificación
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setExtras(prev => ({
                              ...prev,
                              candidateMeta: {
                                ...prev.candidateMeta,
                                [cand.id]: { ...cand, workflowStatus: 'ACEPTADO', acceptanceDate: new Date().toISOString().substring(0, 10) }
                              }
                            }))
                          }
                          className="px-2 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer"
                        >
                          Registrar Aceptación
                        </button>
                      </div>
                    </div>
                  )}

                  {cand.workflowStatus === 'ACEPTADO' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200">
                      <label className="flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cand.requirementsVerified}
                          onChange={e =>
                            setExtras(prev => ({
                              ...prev,
                              candidateMeta: {
                                ...prev.candidateMeta,
                                [cand.id]: { ...cand, requirementsVerified: e.target.checked }
                              }
                            }))
                          }
                        />
                        <span>Requisitos y documentos verificados</span>
                      </label>
                      <button
                        type="button"
                        disabled={!cand.requirementsVerified}
                        onClick={() =>
                          setExtras(prev => ({
                            ...prev,
                            candidateMeta: {
                              ...prev.candidateMeta,
                              [cand.id]: { ...cand, workflowStatus: 'CANDIDATO_HABILITADO' }
                            }
                          }))
                        }
                        className="px-3 py-1 rounded-lg bg-emerald-700 disabled:opacity-40 text-white font-bold cursor-pointer"
                      >
                        Habilitar Candidato
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* ETAPA 4: ELECCIÓN COPASST (ENLACE PÚBLICO + QR + OTP + SECRETO)    */}
      {/* ================================================================== */}
      {extras.activeStage === 4 && !isVigia && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-5 bg-slate-900 text-white rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-emerald-400 font-extrabold text-sm">
              <QrCode className="w-5 h-5" />
              <span>Urna Móvil Pública (Cédula + OTP)</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Los trabajadores escanean el QR o abren el enlace desde su celular sin usuario ni contraseña. Valida identidad en el censo + OTP y separa el secreto del voto.
            </p>
            {qrDataUrl && (
              <div className="bg-white p-3 rounded-xl w-fit mx-auto">
                <img src={qrDataUrl} alt="QR Elección COPASST" className="w-40 h-40" />
              </div>
            )}
            <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 font-mono text-[11px] text-emerald-300 break-all">
              {publicElectionUrl}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(publicElectionUrl);
                  showNotification('Enlace electoral copiado.', 'success');
                }}
                className="flex-1 py-2 px-3 rounded-lg bg-white/10 hover:bg-white/20 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar Enlace</span>
              </button>
              <a
                href={publicElectionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-bold flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Abrir Urna</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Control de Participación ({totalAuditCount} de {activeWorkers.length} trabajadores)
                </h3>
                <p className="text-slate-500">Registro separado del voto secreto. Garantiza 1 voto por trabajador.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={pullMobileSyncFromServer}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingApi ? 'animate-spin' : ''}`} />
                  <span>Sincronizar Votos</span>
                </button>
                {!copasstState.election.isClosed ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await pullMobileSyncFromServer();
                      closeCopasstElection();
                      await syncElectionToServer(false, true);
                      setExtras(prev => ({ ...prev, activeStage: 5 }));
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                  >
                    Cerrar Elección e Ir a Escrutinio →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setExtras(prev => ({ ...prev, activeStage: 5 }))}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white font-bold cursor-pointer"
                  >
                    Ir a Escrutinio →
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
              {mergedAuditLog.length === 0 ? (
                <div className="p-6 text-center text-slate-400">Aún no se han registrado votos en la urna.</div>
              ) : (
                mergedAuditLog.map((log, i) => (
                  <div key={i} className="py-2 flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-800">
                      Cédula: {String(log.voterDocNumber || '').replace(/(\d{3})\d+(\d{3})/, '$1***$2')}
                    </span>
                    <span className="text-slate-500">{log.votedAt}</span>
                    <span className="text-emerald-700 font-bold">Participó (Voto Secreto) ✓</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* ETAPA 5: ESCRUTINIO Y CONFORMACIÓN                                 */}
      {/* ================================================================== */}
      {extras.activeStage === 5 && !isVigia && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Etapa 5. Escrutinio Automático y Conformación Paritaria del COPASST
              </h3>
              <p className="text-slate-500">
                Resultados contabilizados para {extras.convocation.principalsCount} principal(es) y {extras.convocation.substitutesCount} suplente(s) por parte.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onOpenDocument('ELECTION_RESULTS');
                onNavigateTab('DOCUMENTS');
              }}
              className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-700" />
              <span>Generar Acta de Escrutinio</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-xl p-3.5 space-y-2">
              <div className="font-extrabold text-slate-900">Resultados de los Trabajadores</div>
              {[...enabledCandidates]
                .sort((a, b) => b.liveVotes - a.liveVotes)
                .map((c, idx) => {
                  const roleAssigned =
                    idx < extras.convocation.principalsCount
                      ? 'PRINCIPAL'
                      : idx < extras.convocation.principalsCount + extras.convocation.substitutesCount
                      ? 'SUPLENTE'
                      : 'NO ELECTO';
                  return (
                    <div key={c.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200">
                      <div>
                        <div className="font-bold text-slate-900">
                          {c.worker ? `${c.worker.firstName} ${c.worker.lastName}` : c.workerName}
                        </div>
                        <div className="text-[10px] text-slate-500">{c.worker?.position}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-black text-slate-900">{c.liveVotes} votos</div>
                        <span className="text-[10px] font-bold text-emerald-700">{roleAssigned}</span>
                      </div>
                    </div>
                  );
                })}
            </div>

            <div className="border border-slate-200 rounded-xl p-3.5 space-y-3">
              <div className="font-extrabold text-slate-900">Designación de Representantes del Empleador</div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Principal Empleador (Presidente) *</label>
                <select
                  value={empPrincipalId}
                  onChange={e => setEmpPrincipalId(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2 bg-white"
                >
                  <option value="">-- Seleccionar trabajador --</option>
                  {activeWorkers.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.firstName} {w.lastName} — {w.position}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Suplente Empleador</label>
                <select
                  value={empSuplenteId}
                  onChange={e => setEmpSuplenteId(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2 bg-white"
                >
                  <option value="">-- Opcional --</option>
                  {activeWorkers
                    .filter(w => w.id !== empPrincipalId)
                    .map(w => (
                      <option key={w.id} value={w.id}>
                        {w.firstName} {w.lastName} — {w.position}
                      </option>
                    ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">N° Acta Conformación</label>
                  <input
                    type="text"
                    value={actNumberInput}
                    onChange={e => setActNumberInput(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha Conformación</label>
                  <input
                    type="date"
                    value={actDateInput}
                    onChange={e => setActDateInput(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={!empPrincipalId}
                onClick={() => {
                  setEmployerRepresentatives(empPrincipalId, empSuplenteId || undefined);
                  saveCopasstConformationAct(actNumberInput, actDateInput);
                  archiveCopasstDocument(`Acta de Conformación COPASST ${actNumberInput}`, 'ACTA');
                  setExtras(prev => ({ ...prev, activeStage: 7 }));
                  showNotification('COPASST conformado, Acta archivada y comité habilitado.', 'success');
                }}
                className="w-full py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold cursor-pointer"
              >
                Guardar Conformación y Generar Acta →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* ETAPA 6: VIGÍA DE SST (< 10 TRABAJADORES, SIN URNA)                */}
      {/* ================================================================== */}
      {extras.activeStage === 6 && isVigia && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Etapa 6. Designación del Vigía de SST (Sin Urna Electoral)
              </h3>
              <p className="text-slate-500">
                Aplica para empresas con menos de 10 trabajadores activos. Seleccione un trabajador existente y registre su aceptación.
              </p>
            </div>
            {copasstState.vigiaProfile?.workerId && (
              <button
                type="button"
                onClick={() => {
                  onOpenDocument('VIGIA_DESIGNATION');
                  onNavigateTab('DOCUMENTS');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-700" />
                <span>Generar Acta de Designación</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Trabajador Designado como Vigía *</label>
              <select
                value={vigiaWorkerId}
                onChange={e => setVigiaWorkerId(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2.5 bg-white font-semibold"
              >
                <option value="">-- Seleccionar de Trabajadores --</option>
                {activeWorkers.map(w => (
                  <option key={w.id} value={w.id}>
                    {w.firstName} {w.lastName} — {w.position} ({w.area})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 font-semibold text-emerald-900 w-full cursor-pointer">
                <input
                  type="checkbox"
                  checked={vigiaAccepted}
                  onChange={e => setVigiaAccepted(e.target.checked)}
                />
                <span>El trabajador aceptó expresamente la designación y funciones</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={!vigiaWorkerId || !vigiaAccepted}
              onClick={() => {
                updateVigiaProfile({
                  workerId: vigiaWorkerId,
                  appointmentDate: extras.convocation.periodStart,
                  termEndDate: extras.convocation.periodEnd,
                  functionsAccepted: true,
                  isSigned: true,
                  vigiaSignatureDate: new Date().toISOString().substring(0, 10)
                });
                archiveCopasstDocument(`Designación Vigía SST (${extras.convocation.periodStart})`, 'ACTA');
                setExtras(prev => ({ ...prev, activeStage: 7 }));
                showNotification('Vigía SST designado y documento archivado en Control Documental.', 'success');
              }}
              className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold cursor-pointer"
            >
              Guardar Designación y Habilitar Seguimiento →
            </button>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* ETAPA 7: FUNCIONAMIENTO DEL COMITÉ E HISTORIAL                     */}
      {/* ================================================================== */}
      {extras.activeStage === 7 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Etapa 7. Funcionamiento Activo ({isVigia ? 'Vigía de SST' : 'COPASST'})
              </h3>
              <p className="text-slate-500">
                Periodo {extras.convocation.periodStart} a {extras.convocation.periodEnd} • Integrado con Trabajadores, Mi Agenda, Capacitación, ACPM y Control Documental.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onNavigateTab(isVigia ? 'VIGIA' : 'CONFORMATION')}
              className="p-3.5 rounded-xl border border-slate-200 hover:border-emerald-400 text-left space-y-1 cursor-pointer"
            >
              <div className="font-bold text-slate-900">{isVigia ? 'Perfil y Actuaciones Vigía' : 'Integrantes y Suplentes'}</div>
              <div className="text-[11px] text-slate-500">
                {isVigia ? `${copasstState.vigiaActuations.length} actuaciones` : `${copasstState.members.length} integrantes activos`}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('MEETINGS')}
              className="p-3.5 rounded-xl border border-slate-200 hover:border-emerald-400 text-left space-y-1 cursor-pointer"
            >
              <div className="font-bold text-slate-900">Reuniones, Actas y Compromisos</div>
              <div className="text-[11px] text-slate-500">{copasstState.meetings.length} actas registradas</div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('FINDINGS')}
              className="p-3.5 rounded-xl border border-slate-200 hover:border-emerald-400 text-left space-y-1 cursor-pointer"
            >
              <div className="font-bold text-slate-900">Hallazgos y ACPM</div>
              <div className="text-[11px] text-slate-500">{copasstState.findings.length} hallazgos trazables</div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('TRAININGS')}
              className="p-3.5 rounded-xl border border-slate-200 hover:border-emerald-400 text-left space-y-1 cursor-pointer"
            >
              <div className="font-bold text-slate-900">Capacitaciones (Estándar 1.1.7)</div>
              <div className="text-[11px] text-slate-500">{copasstState.trainings.length} jornadas registradas</div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('DOCUMENTS')}
              className="p-3.5 rounded-xl border border-slate-200 hover:border-emerald-400 text-left space-y-1 cursor-pointer"
            >
              <div className="font-bold text-slate-900">Actas y Control Documental</div>
              <div className="text-[11px] text-slate-500">Escrutinio, Conformación e Instalación</div>
            </button>

            <button
              type="button"
              onClick={() => {
                const entry: CopasstProcessHistoryItem = {
                  id: `HIST-${Date.now()}`,
                  mechanismType: copasstState.mechanismType,
                  periodStart: extras.convocation.periodStart,
                  periodEnd: extras.convocation.periodEnd,
                  conformedAt: copasstState.conformationActDate || new Date().toISOString().substring(0, 10),
                  actCode: copasstState.conformationActNumber || 'VIGIA-SST',
                  summary: `${copasstState.mechanismType} (${copasstState.members.length} integrantes / ${copasstState.meetings.length} reuniones)`,
                  membersSummary: copasstState.members.map(m => m.role)
                };
                setExtras(prev => ({ ...prev, history: [entry, ...prev.history] }));
                showNotification('Conformación guardada en el historial.', 'success');
              }}
              className="p-3.5 rounded-xl border border-slate-200 hover:border-emerald-400 text-left space-y-1 cursor-pointer"
            >
              <div className="font-bold text-slate-900 flex items-center gap-1">
                <History className="w-3.5 h-3.5 text-emerald-700" />
                <span>Guardar en Historial ({extras.history.length})</span>
              </div>
              <div className="text-[11px] text-slate-500">Registrar cierre o corte de periodo</div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
