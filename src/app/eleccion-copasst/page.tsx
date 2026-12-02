'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Vote,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Lock,
  UserCheck,
  KeyRound,
  AlertTriangle,
  Loader2,
  Building2,
  ThumbsUp,
  ThumbsDown
} from 'lucide-react';

interface PublicCandidate {
  id: string;
  workerId: string;
  workerName: string;
  role: string;
  area: string;
  photoUrl?: string;
  proposalBrief?: string;
}

interface PendingNomination {
  candidateId: string;
  workerName: string;
  role: string;
  area: string;
  photoUrl?: string;
  nominationModality: string;
  nominatedByName: string;
  workflowStatus: string;
  acceptanceToken: string;
}

function EleccionCopasstContent() {
  const searchParams = useSearchParams();
  const nit = searchParams.get('nit') || '';
  const token = searchParams.get('token') || '';
  const aceptarToken = searchParams.get('aceptar') || '';
  const faseParam = searchParams.get('fase') || '';
  const comiteParam = (searchParams.get('comite') || '').toLowerCase();

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [committeeType, setCommitteeType] = useState<'COPASST' | 'CCL'>(
    comiteParam === 'ccl' || comiteParam === 'cocola' ? 'CCL' : 'COPASST'
  );
  const [isVotingOpen, setIsVotingOpen] = useState(false);
  const [isClosed, setIsClosed] = useState(false);
  const [nominationsClosed, setNominationsClosed] = useState(false);
  const [convocation, setConvocation] = useState<any>(null);
  const [candidates, setCandidates] = useState<PublicCandidate[]>([]);
  const [pendingNomination, setPendingNomination] = useState<PendingNomination | null>(null);
  const [proposalInput, setProposalInput] = useState('');
  const [nominationSuccessMsg, setNominationSuccessMsg] = useState('');

  // Flujo de votación: cédula → código enviado al correo registrado → tarjetón + código → voto
  const [step, setStep] = useState<'DOC' | 'BALLOT' | 'DONE'>('DOC');
  const [docNumber, setDocNumber] = useState('');
  const [workerName, setWorkerName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [maskedContact, setMaskedContact] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [selectedCandidateId, setSelectedCandidateId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [receiptCode, setReceiptCode] = useState('');
  const [votedAt, setVotedAt] = useState('');

  // Aceptación / rechazo de postulación
  const [nominationResult, setNominationResult] = useState<{ decision: string; message: string } | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    if (!nit || !token) {
      setErrorMsg('Enlace electoral incompleto. Escanee nuevamente el código QR oficial de su empresa.');
      setLoading(false);
      return;
    }

    const loadState = async () => {
      try {
        const qs = new URLSearchParams({ accion: 'get_public_state', nit, token });
        if (aceptarToken) qs.set('aceptar', aceptarToken);
        const resp = await fetch(`/api/copasst.php?${qs.toString()}`);
        const data = await resp.json();
        if (!resp.ok || !data.ok) {
          setErrorMsg(data.error || 'No se pudo cargar la jornada electoral.');
        } else {
          setCompanyName(data.companyName || 'Empresa');
          if (data.committeeType === 'CCL' || comiteParam === 'ccl' || comiteParam === 'cocola') {
            setCommitteeType('CCL');
          }
          setIsVotingOpen(Boolean(data.isVotingOpen));
          setIsClosed(Boolean(data.isClosed));
          setNominationsClosed(Boolean(data.nominationsClosed));
          setConvocation(data.convocation || null);
          setCandidates(data.candidates || []);
          setPendingNomination(data.pendingNomination || null);
        }
      } catch {
        setErrorMsg('Error de conexión con el servidor electoral.');
      } finally {
        setLoading(false);
      }
    };
    loadState();
  }, [nit, token, aceptarToken, comiteParam]);

  // Solicita el código de 6 dígitos que el servidor envía al correo registrado del trabajador
  const requestVoteCode = async (): Promise<boolean> => {
    setErrorMsg('');
    setInfoMsg('');
    setSubmitting(true);
    try {
      const resp = await fetch(`/api/copasst.php?accion=request_otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nit, token, docNumber })
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        setErrorMsg(data.error || 'No fue posible enviar tu código de votación.');
        return false;
      }
      setWorkerName(data.workerName || '');
      setMaskedContact(data.maskedContact || '');
      setInfoMsg(data.message || 'Te enviamos un código a tu correo registrado.');
      return true;
    } catch {
      setErrorMsg('Error de conexión al solicitar tu código.');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleValidateVoter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await requestVoteCode()) {
      setOtpCode('');
      setStep('BALLOT');
    }
  };

  const handleConfirmVote = async () => {
    if (!selectedCandidateId) {
      setErrorMsg('Selecciona un candidato o Voto en Blanco para continuar.');
      return;
    }
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setErrorMsg('Escribe el código de 6 dígitos que llegó a tu correo.');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    try {
      const resp = await fetch(`/api/copasst.php?accion=verify_otp_and_vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nit,
          token,
          docNumber,
          otp: otpCode.trim(),
          candidateId: selectedCandidateId
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        setErrorMsg(data.error || 'No se pudo registrar el voto.');
      } else {
        setReceiptCode(data.receiptCode || 'CONFIRMADO');
        setVotedAt(data.votedAt || '');
        setStep('DONE');
      }
    } catch {
      setErrorMsg('Error de red al enviar tu voto.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRespondNomination = async (decision: 'ACEPTADO' | 'RECHAZADO') => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      const resp = await fetch(`/api/copasst.php?accion=respond_nomination`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nit,
          token,
          acceptanceToken: aceptarToken,
          decision,
          rejectionReason
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        setErrorMsg(data.error || 'No se pudo registrar tu respuesta.');
      } else {
        setNominationResult({ decision: data.decision, message: data.message });
      }
    } catch {
      setErrorMsg('Error de red al enviar tu respuesta.');
    } finally {
      setSubmitting(false);
    }
  };

  const committeeShort = committeeType === 'CCL' ? 'COCOLA (CCL)' : 'COPASST';
  const committeeFull =
    committeeType === 'CCL'
      ? 'Comité de Convivencia Laboral (COCOLA)'
      : 'Comité Paritario de Seguridad y Salud en el Trabajo (COPASST)';
  const isNominationPhase = !aceptarToken && (faseParam === 'postulacion' || (!isVotingOpen && !nominationsClosed && !isClosed));

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 flex items-center justify-center p-4">
        <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl px-6 py-4 flex items-center gap-3 text-sm font-bold text-white shadow-xl">
          <Loader2 className="w-5 h-5 animate-spin text-teal-300" />
          <span>Cargando jornada electoral {committeeShort}...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-4 sm:p-6 flex items-center justify-center">
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden">
        {/* Cabecera Corporativa */}
        <div className="bg-gradient-to-r from-teal-900 via-teal-800 to-emerald-800 text-white p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11px] font-bold text-teal-100 uppercase tracking-wider">
              <Building2 className="w-4 h-4 text-emerald-300" />
              <span>{companyName || 'AGAE SOLUTIONS'} • NIT {nit || '—'}</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-extrabold uppercase tracking-wider text-white">
              {committeeShort}
            </span>
          </div>

          <div>
            <h1 className="text-xl font-black tracking-tight leading-snug">
              {aceptarToken
                ? `Confirmación de Postulación — ${committeeShort}`
                : isNominationPhase
                ? `Postulación de Candidatos ${committeeShort}`
                : `Urna Electoral Secreta ${committeeShort}`}
            </h1>
            <p className="text-xs text-teal-100/90 mt-1">
              {committeeFull}
            </p>
            {convocation && (
              <p className="text-[11px] text-emerald-200 font-semibold mt-1">
                Periodo {convocation.periodStart} – {convocation.periodEnd}
              </p>
            )}
          </div>

          {!aceptarToken && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div
                className={`px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-2 border ${
                  isNominationPhase
                    ? 'bg-white text-teal-900 border-white shadow-sm'
                    : 'bg-white/10 text-teal-100 border-white/15'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-[10px] flex items-center justify-center font-black">
                  1
                </span>
                <span>Postulación</span>
              </div>
              <div
                className={`px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-2 border ${
                  !isNominationPhase && isVotingOpen
                    ? 'bg-white text-teal-900 border-white shadow-sm'
                    : 'bg-white/10 text-teal-100 border-white/15'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-black">
                  2
                </span>
                <span>Votación Secreta</span>
              </div>
            </div>
          )}
        </div>

        <div className="p-5 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* MODO ACEPTACIÓN / RECHAZO DE POSTULACIÓN */}
          {aceptarToken && pendingNomination && !nominationResult && (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="font-bold text-slate-900 text-sm">{pendingNomination.workerName}</div>
                <div className="text-slate-600">
                  {pendingNomination.role} • {pendingNomination.area}
                </div>
                <div className="text-slate-700 pt-1">
                  Has sido postulado(a) al COPASST bajo la modalidad{' '}
                  <strong>{pendingNomination.nominationModality}</strong> por{' '}
                  <strong>{pendingNomination.nominatedByName}</strong>.
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Motivo (solo si rechazas la postulación):
                </label>
                <input
                  type="text"
                  value={rejectionReason}
                  onChange={e => setRejectionReason(e.target.value)}
                  placeholder="Opcional..."
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleRespondNomination('RECHAZADO')}
                  className="py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ThumbsDown className="w-4 h-4" />
                  <span>Rechazar</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleRespondNomination('ACEPTADO')}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ThumbsUp className="w-4 h-4" />
                  <span>Aceptar Postulación</span>
                </button>
              </div>
            </div>
          )}

          {nominationResult && (
            <div className="p-5 text-center space-y-3">
              {nominationResult.decision === 'ACEPTADO' ? (
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              ) : (
                <XCircle className="w-12 h-12 text-rose-600 mx-auto" />
              )}
              <div className="font-extrabold text-slate-900 text-base">
                {nominationResult.decision === 'ACEPTADO' ? 'Postulación Aceptada' : 'Postulación Rechazada'}
              </div>
              <p className="text-xs text-slate-600">{nominationResult.message}</p>
            </div>
          )}

          {/* FASE 1: POSTULACIÓN VOLUNTARIA DE CANDIDATOS */}
          {!aceptarToken && !errorMsg && (faseParam === 'postulacion' || (!isVotingOpen && !isClosed && !nominationsClosed)) && (
            <div className="space-y-4">
              {nominationsClosed || isClosed ? (
                <div className="p-5 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-1.5">
                  <Lock className="w-8 h-8 text-amber-600 mx-auto" />
                  <div className="font-bold text-slate-900 text-sm">Postulaciones cerradas formalmente</div>
                  <p className="text-xs text-slate-600">
                    El listado definitivo de candidatos ya fue consolidado. No se admiten nuevas inscripciones.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={async e => {
                    e.preventDefault();
                    setErrorMsg('');
                    setNominationSuccessMsg('');
                    setSubmitting(true);
                    try {
                      const resp = await fetch(`/api/copasst.php?accion=register_candidate_public`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ nit, token, docNumber, proposalBrief: proposalInput })
                      });
                      const data = await resp.json();
                      if (!resp.ok || !data.ok) {
                        setErrorMsg(data.error || 'No fue posible registrar la postulación.');
                      } else {
                        setNominationSuccessMsg('Tu postulación voluntaria fue registrada correctamente.');
                        setDocNumber('');
                        setProposalInput('');
                        if (data.candidate) {
                          setCandidates(prev => [...prev, data.candidate]);
                        }
                      }
                    } catch {
                      setErrorMsg('Error de conexión al registrar la postulación.');
                    } finally {
                      setSubmitting(false);
                    }
                  }}
                  className="space-y-3"
                >
                  <div className="text-xs text-slate-700 bg-teal-50/70 p-3.5 rounded-xl border border-teal-200/80 leading-relaxed">
                    Ingresa tu número de cédula para validar que perteneces a la empresa y postularte voluntariamente como representante de los trabajadores ante el <strong>{committeeShort}</strong>.
                  </div>
                  {nominationSuccessMsg && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{nominationSuccessMsg}</span>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Número de Cédula *</label>
                    <input
                      type="text"
                      required
                      value={docNumber}
                      onChange={e => setDocNumber(e.target.value)}
                      placeholder="Ej: 1023935665"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Propuesta breve o motivación (opcional)</label>
                    <input
                      type="text"
                      value={proposalInput}
                      onChange={e => setProposalInput(e.target.value)}
                      placeholder="Ej: Fortalecer inspecciones preventivas y reporte oportuno..."
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs cursor-pointer"
                  >
                    {submitting ? 'Validando y registrando...' : 'Postularme Voluntariamente'}
                  </button>
                </form>
              )}

              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                    Candidatos postulados ({candidates.length})
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                    Censo Activo
                  </span>
                </div>
                {candidates.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                    Aún no hay candidatos postulados. ¡Sé el primero en postularte!
                  </div>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {candidates.map(c => (
                      <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-teal-700 text-white font-black text-xs flex items-center justify-center shrink-0 overflow-hidden">
                          {c.photoUrl ? (
                            <img src={c.photoUrl} alt={c.workerName} className="w-full h-full object-cover" />
                          ) : (
                            (c.workerName || 'C').slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-slate-900 truncate">{c.workerName}</div>
                          <div className="text-[11px] text-slate-500 truncate">{c.role} • {c.area}</div>
                          {c.proposalBrief && (
                            <div className="text-[11px] text-slate-600 italic truncate mt-0.5">
                              "{c.proposalBrief}"
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MODO VOTACIÓN PÚBLICA SIN CONTRASEÑA */}
          {!aceptarToken && !errorMsg && faseParam !== 'postulacion' && (!isVotingOpen || isClosed) && nominationsClosed && (
            <div className="p-6 text-center space-y-2">
              <Lock className="w-10 h-10 text-amber-500 mx-auto" />
              <div className="font-bold text-slate-900 text-sm">
                {isClosed ? 'La elección COPASST ha finalizado' : 'La urna electoral aún no está abierta'}
              </div>
              <p className="text-xs text-slate-500">
                Consulta con el área de Seguridad y Salud en el Trabajo de {companyName}.
              </p>
            </div>
          )}

          {!aceptarToken && isVotingOpen && !isClosed && (
            <>
              {step === 'DOC' && (
                <form onSubmit={handleValidateVoter} className="space-y-4">
                  <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                    <span>
                      Ingresa tu número de cédula. Te enviaremos un código de 6 dígitos a tu correo registrado en la empresa para confirmar que eres tú quien vota.
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Número de Cédula / Documento *
                    </label>
                    <input
                      type="text"
                      required
                      value={docNumber}
                      onChange={e => setDocNumber(e.target.value)}
                      placeholder="Ej: 1023935665"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>{submitting ? 'Enviando código...' : 'Recibir código y votar'}</span>
                  </button>
                </form>
              )}

              {step === 'BALLOT' && (
                <div className="space-y-3">
                  {workerName && (
                    <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900 flex items-center justify-between">
                      <span><strong>Votante:</strong> {workerName}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setStep('DOC');
                          setErrorMsg('');
                        }}
                        className="text-[11px] font-bold text-teal-700 underline cursor-pointer"
                      >
                        Cambiar
                      </button>
                    </div>
                  )}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="text-xs text-slate-700 flex items-start gap-2">
                      <KeyRound className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                      <span>
                        {infoMsg || 'Te enviamos un código a tu correo registrado.'}
                        {maskedContact ? <> (<strong>{maskedContact}</strong>)</> : null} Vence en 10 minutos.
                      </span>
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={otpCode}
                      onChange={e => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="Código de 6 dígitos"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-center text-lg tracking-[0.4em] font-mono font-bold"
                    />
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => { void requestVoteCode(); }}
                      className="text-[11px] font-bold text-teal-700 underline cursor-pointer disabled:opacity-50"
                    >
                      ¿No llegó? Enviar un código nuevo
                    </button>
                  </div>

                  <div className="text-xs font-bold text-slate-800">
                    Selecciona 1 candidato o Voto en Blanco (tu voto es 100% secreto):
                  </div>

                  <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                    {candidates.map(cand => {
                      const selected = selectedCandidateId === cand.id;
                      return (
                        <button
                          key={cand.id}
                          type="button"
                          onClick={() => setSelectedCandidateId(cand.id)}
                          className={`w-full text-left p-3 rounded-xl border-2 flex items-center gap-3 transition cursor-pointer ${
                            selected
                              ? 'border-teal-600 bg-teal-50/70'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center font-black text-slate-500">
                            {cand.photoUrl ? (
                              <img src={cand.photoUrl} alt={cand.workerName} className="w-full h-full object-cover" />
                            ) : (
                              (cand.workerName || 'C').slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-extrabold text-slate-900 text-sm truncate">
                              {cand.workerName}
                            </div>
                            <div className="text-[11px] text-slate-600 truncate">
                              {cand.role} • {cand.area}
                            </div>
                            {cand.proposalBrief && (
                              <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                                {cand.proposalBrief}
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => setSelectedCandidateId('VOTO_EN_BLANCO')}
                      className={`w-full text-left p-3 rounded-xl border-2 font-bold text-xs transition cursor-pointer ${
                        selectedCandidateId === 'VOTO_EN_BLANCO'
                          ? 'border-teal-600 bg-teal-50/70 text-teal-900'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      Voto en Blanco
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={submitting || !selectedCandidateId || otpCode.length !== 6}
                    onClick={handleConfirmVote}
                    className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Vote className="w-4 h-4" />
                    <span>{submitting ? 'Registrando voto secreto...' : 'Confirmar Voto Secreto'}</span>
                  </button>
                </div>
              )}

              {step === 'DONE' && (
                <div className="p-5 text-center space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                  <h2 className="text-base font-extrabold text-slate-900">
                    ¡Participación Confirmada!
                  </h2>
                  <p className="text-xs text-slate-600">
                    Tu voto fue depositado de forma secreta y desvinculado de tu identidad.
                  </p>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs text-slate-800 space-y-1">
                    <div>
                      <strong>Comprobante:</strong> {receiptCode}
                    </div>
                    <div>
                      <strong>Fecha y Hora:</strong> {votedAt}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          <div className="pt-3 border-t border-slate-100 text-center text-[10px] text-slate-400 font-medium">
            Proceso democrático respaldado por AGAE SOLUTIONS • Voto secreto y trazable
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EleccionCopasstPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs font-bold text-slate-600">
          Cargando urna electoral...
        </div>
      }
    >
      <EleccionCopasstContent />
    </Suspense>
  );
}
