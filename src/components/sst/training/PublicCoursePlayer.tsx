'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { normalizeNitKey } from '@/lib/characterization-draft';
import { submitPublicAulaResult } from '@/lib/cloud-tenant-sync';
import {
  GraduationCap,
  Video,
  Play,
  CheckCircle2,
  AlertTriangle,
  Award,
  Clock,
  Printer,
  ChevronRight,
  RotateCcw,
  QrCode,
  Building,
  User,
  ArrowLeft,
  ShieldCheck,
  X
} from 'lucide-react';
import { VirtualCourse, VirtualCertificate, QuizQuestion } from '@/types/training';
import { TrainingParticipationDocument } from './TrainingParticipationDocument';

interface PublicCoursePlayerProps {
  courseCode?: string;
  onClose?: () => void;
}

export const PublicCoursePlayer: React.FC<PublicCoursePlayerProps> = ({
  courseCode,
  onClose
}) => {
  const {
    organization,
    workers,
    trainingState,
    adminVirtualCourses,
    completeVirtualCourseForWorker,
    showNotification
  } = useApp();
  const { user } = useAuth();
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  // Find course by code, token or id; fallback to first published course
  const allCourses = useMemo(() => {
    const ids = new Set(trainingState.virtualCourses.map(c => c.id));
    return [...trainingState.virtualCourses, ...adminVirtualCourses.filter(c => !ids.has(c.id))];
  }, [trainingState.virtualCourses, adminVirtualCourses]);

  const selectedCourse = useMemo(() => {
    if (!courseCode) return allCourses[0] || null;
    const clean = courseCode.trim().toLowerCase();
    const found = allCourses.find(
      c => (c.code || '').toLowerCase() === clean || (c.id || '').toLowerCase() === clean || (c.publicEnrollmentUrlToken || '').toLowerCase() === clean
    );
    return found || allCourses[0] || null;
  }, [courseCode, allCourses]);

  const [activeCourse, setActiveCourse] = useState<VirtualCourse | null>(selectedCourse);

  // Stepper: 1. REGISTRATION -> 2. VIDEO -> 3. QUIZ -> 4. RESULT
  const [step, setStep] = useState<'REGISTRATION' | 'VIDEO' | 'QUIZ' | 'RESULT'>('REGISTRATION');

  // Registration data
  const [docNumber, setDocNumber] = useState('');
  const [workerName, setWorkerName] = useState('');
  const [workerPosition, setWorkerPosition] = useState('');

  // Video playback data
  const [videoWatched, setVideoWatched] = useState(false);
  const [videoProgressPercent, setVideoProgressPercent] = useState(0);
  const [videoLoadError, setVideoLoadError] = useState(false);

  const resolvePlayableVideoUrl = (rawUrl?: string) => {
    const u = (rawUrl || '').trim();
    if (!u) return '/videos/induccion-sst.mp4';
    if (u.includes('commondatastorage.googleapis.com/gtv-videos-bucket/sample')) {
      if (u.includes('ForBiggerBlazes')) return '/videos/emergencias-sst.mp4';
      if (u.includes('ElephantsDream') || u.includes('WeAreGoingOnBullrun')) return '/videos/riesgos-industriales.mp4';
      return '/videos/induccion-sst.mp4';
    }
    return u;
  };

  // Quiz data
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<{
    score: number;
    passed: boolean;
    certificate?: VirtualCertificate;
  } | null>(null);

  const [urlIndId, setUrlIndId] = useState<string>('');
  const [urlNit, setUrlNit] = useState<string>('');
  const [lookingUpWorker, setLookingUpWorker] = useState<boolean>(false);
  const [workerVerifiedFromDb, setWorkerVerifiedFromDb] = useState<boolean>(false);
  const lookupTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const normalizeDoc = (d?: string) => String(d || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

  const resolveLookupTenant = () => {
    const raw =
      urlNit ||
      (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('nit') || '' : '') ||
      organization?.nit ||
      '';
    return raw.replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase();
  };

  const lookupWorkerOnServer = (cleanDoc: string) => {
    const tenantClean = resolveLookupTenant();
    if (!tenantClean || cleanDoc.length < 4) return;
    if (lookupTimerRef.current) clearTimeout(lookupTimerRef.current);
    lookupTimerRef.current = setTimeout(async () => {
      setLookingUpWorker(true);
      try {
        const res = await fetch(
          `/api/estado-empresa.php?accion=aula_buscar_trabajador&tenant=${encodeURIComponent(tenantClean)}&doc=${encodeURIComponent(cleanDoc)}`,
          { cache: 'no-store' }
        );
        if (!res.ok) return;
        const data = await res.json().catch(() => null);
        if (data?.ok && data.found && data.worker) {
          setWorkerName(data.worker.name || '');
          setWorkerPosition(data.worker.position || 'Colaborador');
          setWorkerVerifiedFromDb(true);
        } else {
          setWorkerVerifiedFromDb(false);
        }
      } catch {
        // ignore network error
      } finally {
        setLookingUpWorker(false);
      }
    }, 300);
  };

  // Worker lookup by Cédula (local o servidor público de la empresa)
  const handleDocChange = (val: string) => {
    setDocNumber(val);
    setWorkerVerifiedFromDb(false);
    const clean = normalizeDoc(val);
    if (!clean) return;
    const matched = workers.find(w => normalizeDoc(w.docNumber) === clean);
    if (matched) {
      setWorkerName(`${matched.firstName} ${matched.lastName}`.trim());
      setWorkerPosition(matched.position || 'Colaborador');
      setWorkerVerifiedFromDb(true);
      return;
    }
    if (clean.length >= 4) {
      lookupWorkerOnServer(clean);
    }
  };

  // Pre-fill worker data if provided in URL (e.g. ?aula=CUR-IND-001&doc=1023935665&ind=...&nit=...)
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const urlDoc = params.get('doc') || params.get('cedula');
      const indParam = params.get('ind');
      const nitParam = params.get('nit');
      if (indParam) setUrlIndId(indParam);
      if (nitParam) setUrlNit(nitParam);
      if (urlDoc) {
        setDocNumber(urlDoc);
        const clean = normalizeDoc(urlDoc);
        const matched = workers.find(w => normalizeDoc(w.docNumber) === clean);
        if (matched) {
          setWorkerName(`${matched.firstName} ${matched.lastName}`.trim());
          setWorkerPosition(matched.position || 'Colaborador');
          setWorkerVerifiedFromDb(true);
        } else if (clean.length >= 4) {
          lookupWorkerOnServer(clean);
        }
      }
    } catch { }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workers]);

  // Convert YouTube / Vimeo URL to Embed URL
  const getEmbedVideoUrl = (url: string) => {
    if (!url) return '';
    if (url.includes('youtube.com/watch') || url.includes('youtu.be/')) {
      const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
      if (match && match[1]) {
        return `https://www.youtube.com/embed/${match[1]}?autoplay=1`;
      }
    }
    if (url.includes('vimeo.com/')) {
      const match = url.match(/vimeo\.com\/(\d+)/);
      if (match && match[1]) {
        return `https://player.vimeo.com/video/${match[1]}?autoplay=1`;
      }
    }
    return url;
  };

  // Submit Quiz
  const handleSubmitQuiz = async () => {
    if (!activeCourse || submittingQuiz) return;

    // Sin sesión (enlace público en cualquier dispositivo): el servidor califica y guarda el resultado
    // en la empresa. Antes se calificaba aquí y el resultado no llegaba al servidor.
    if (!user) {
      const tenantKey = normalizeNitKey(urlNit || organization.nit || '');
      setSubmittingQuiz(true);
      const res = await submitPublicAulaResult(tenantKey, {
        courseId: activeCourse.id,
        docNumber,
        workerName: workerName.trim(),
        answers: quizAnswers,
        inductionId: urlIndId || undefined
      });
      setSubmittingQuiz(false);
      if (!res.ok) {
        showNotification(res.error || 'No se pudo registrar la evaluación. Intenta de nuevo.', 'warning');
        return;
      }
      setQuizResult({
        score: res.scorePercentage ?? 0,
        passed: Boolean(res.passed),
        certificate: (res.certificate as unknown as VirtualCertificate | null) || undefined
      });
      setStep('RESULT');
      return;
    }

    let correctCount = 0;
    activeCourse.questions.forEach((q: QuizQuestion) => {
      if (quizAnswers[q.id] === q.correctAnswerIndex) {
        correctCount++;
      }
    });

    const totalQ = activeCourse.questions.length || 1;
    const score = Math.round((correctCount / totalQ) * 100);
    const passed = score >= activeCourse.minPassingPercentage;

    const result = completeVirtualCourseForWorker({
      courseId: activeCourse.id,
      workerDocNumber: docNumber,
      workerName: workerName || 'Participante Aula Virtual',
      scorePercentage: score,
      answers: quizAnswers,
      inductionId: urlIndId || undefined,
      tenantNit: urlNit || organization.nit || undefined
    });

    setQuizResult({
      score,
      passed,
      certificate: result.certificate
    });

    setStep('RESULT');
  };

  // Print Certificate safely: ensures ONLY the certificate is printed and downloaded
  const handlePrintCertificate = () => {
    document.body.classList.add('printing-certificate-mode');
    window.print?.();
    setTimeout(() => {
      document.body.classList.remove('printing-certificate-mode');
    }, 1500);
  };

  if (!activeCourse) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
        <div className="max-w-md w-full bg-white p-6 rounded-2xl border border-slate-200 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="text-base font-bold text-slate-900">Curso No Encontrado</h2>
          <p className="text-xs text-slate-600">
            El enlace de la capacitación no corresponde a un curso activo en el Aula Virtual.
          </p>
          {onClose && (
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
            >
              Cerrar
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] text-slate-800 flex flex-col justify-between">

      {/* Top Header - Branded for the Student / Worker */}
      <header className="bg-white/90 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 px-4 py-3 shadow-xs print:hidden cert-hide-on-print">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-indigo-600 text-white shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-slate-900 text-sm tracking-tight">
                  AGAE SOLUTIONS • Aula Virtual
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase">
                  Acceso Público Abierto
                </span>
              </div>
              <span className="text-[11px] text-slate-500 font-semibold block">
                {organization.name} • NIT {organization.nit}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onClose && (
              <button
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                <X className="w-4 h-4" />
                <span>Salir</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-4xl w-full mx-auto p-4 sm:p-6 my-auto flex-1">

        {/* Banner of the current course */}
        <div className="course-banner mb-6 p-4 rounded-2xl bg-white border border-indigo-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden cert-hide-on-print">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-indigo-700 font-bold mb-0.5">
              <span>{activeCourse.code}</span>
              <span>•</span>
              <span>{activeCourse.category.replace(/_/g, ' ')}</span>
            </div>
            <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              {activeCourse.title}
            </h1>
            <p className="text-xs text-slate-600 mt-0.5 max-w-2xl line-clamp-2">
              {activeCourse.description}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 text-xs">
            <div className="text-right">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Intensidad</span>
              <span className="font-mono font-bold text-slate-800 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-indigo-600" />
                {activeCourse.durationMinutes} min
              </span>
            </div>
            <div className="text-right border-l border-slate-200 pl-3">
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Aprobación</span>
              <span className="font-mono font-bold text-emerald-700">
                Mínimo {activeCourse.minPassingPercentage}%
              </span>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* STEP 1: REGISTRO / IDENTIFICACIÓN DEL TRABAJADOR */}
        {/* ============================================================== */}
        {step === 'REGISTRATION' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-lg space-y-6 max-w-lg mx-auto print:hidden animate-fadeIn">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 mx-auto flex items-center justify-center shadow-inner">
                <User className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">
                Identificación del Colaborador
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Esta capacitación <strong>no requiere usuario ni contraseña</strong>. Ingrese su cédula y nombre completo para emitir su certificado oficial y registrar su asistencia en el sistema de la empresa.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Número de Cédula o Documento de Identidad *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: 1018456789"
                  value={docNumber}
                  onChange={(e) => handleDocChange(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all bg-slate-50/50"
                />
                <span className={`text-[10px] mt-1 block font-medium ${workerVerifiedFromDb ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {lookingUpWorker
                    ? 'Verificando cédula en la base maestra de trabajadores...'
                    : workerVerifiedFromDb
                    ? '✓ Trabajador verificado en la empresa. Nombre y cargo completados.'
                    : 'Si ya está registrado en la empresa, sus datos se completarán automáticamente.'}
                </span>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Nombre Completo del Trabajador *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Nombres y Apellidos tal como aparecen en su cédula"
                  value={workerName}
                  onChange={(e) => setWorkerName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm font-bold text-slate-900 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Cargo / Área (Opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ej: Conductor / Operario / Auxiliar"
                  value={workerPosition}
                  onChange={(e) => setWorkerPosition(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:border-indigo-600 bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Empresa
                </label>
                <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700">
                  <Building className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>{organization.name}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={!docNumber.trim() || !workerName.trim()}
              onClick={() => setStep('VIDEO')}
              className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold text-sm shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-2 hover:scale-[1.01]"
            >
              <span>Comenzar Capacitación</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ============================================================== */}
        {/* STEP 2: VIDEO INTERACTIVO */}
        {/* ============================================================== */}
        {step === 'VIDEO' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-lg space-y-6 print:hidden animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 block">
                  Paso 1 de 2: Video de Formación
                </span>
                <h3 className="text-lg font-black text-slate-900 tracking-tight">
                  Visualice el contenido audiovisual de la capacitación
                </h3>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className="font-semibold text-slate-900">Participante:</span>
                <span className="font-bold text-indigo-700">{workerName}</span>
              </div>
            </div>

            {/* Video Player */}
            {(() => {
              const playableUrl = resolvePlayableVideoUrl(activeCourse.videoUrl);
              const isIframeVideo =
                playableUrl.includes('youtube.com') ||
                playableUrl.includes('youtu.be') ||
                playableUrl.includes('vimeo.com');
              const isDirectVideo =
                !videoLoadError &&
                (playableUrl.startsWith('/videos/') ||
                  /\.(mp4|webm|mov)(\?.*)?$/i.test(playableUrl) ||
                  playableUrl.startsWith('data:video/'));

              return (
                <div className="rounded-2xl border-2 border-slate-300 bg-slate-950 overflow-hidden shadow-xl aspect-video relative flex items-center justify-center">
                  {isIframeVideo ? (
                    <iframe
                      src={getEmbedVideoUrl(playableUrl)}
                      title={activeCourse.title}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : isDirectVideo ? (
                    <video
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-contain"
                      src={playableUrl}
                      poster={activeCourse.videoThumbnailUrl}
                      onError={() => setVideoLoadError(true)}
                      onEnded={() => {
                        setVideoWatched(true);
                        setVideoProgressPercent(100);
                      }}
                    >
                      Tu navegador no soporta video HTML5.
                    </video>
                  ) : (
                    <div className="text-center p-6 text-white space-y-3">
                      <Play className="w-12 h-12 mx-auto text-indigo-400" />
                      <p className="text-sm font-bold">{activeCourse.title}</p>
                      <p className="text-xs text-slate-300 max-w-md mx-auto">{activeCourse.description}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoWatched(true);
                          setVideoProgressPercent(100);
                        }}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Marcar Video como Visto
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Controls & Advance to Quiz */}
            <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs text-indigo-950 space-y-0.5">
                <span className="font-bold block">Instrucción para continuar:</span>
                <p className="text-indigo-800">
                  Una vez haya comprendido el video, haga clic en el botón para presentar la evaluación de <strong>{activeCourse.questions.length} preguntas</strong>.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setStep('QUIZ')}
                  className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-1.5"
                >
                  <span>Presentar Evaluación ({activeCourse.questions.length} Preguntas)</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* STEP 3: EVALUACIÓN INTERACTIVA */}
        {/* ============================================================== */}
        {step === 'QUIZ' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-lg space-y-6 print:hidden animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 block">
                  Paso 2 de 2: Evaluación de Conocimientos
                </span>
                <h3 className="text-lg font-black text-slate-900 tracking-tight">
                  Responda las {activeCourse.questions.length} preguntas del cuestionario
                </h3>
              </div>

              <div className="text-xs text-slate-600 font-medium">
                Puntaje mínimo de aprobación: <strong className="text-emerald-700 font-bold">{activeCourse.minPassingPercentage}%</strong>
              </div>
            </div>

            {/* Questions List */}
            <div className="space-y-5">
              {activeCourse.questions.map((q: QuizQuestion, qIndex: number) => (
                <div key={q.id || qIndex} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {qIndex + 1}
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm leading-snug">
                      {q.question}
                    </h4>
                  </div>

                  <div className="space-y-2 pl-9">
                    {q.options.map((opt: string, optIndex: number) => {
                      const isSelected = quizAnswers[q.id] === optIndex;
                      return (
                        <label
                          key={optIndex}
                          className={`flex items-center gap-3 p-3 rounded-xl border text-xs cursor-pointer transition-all ${isSelected
                              ? 'bg-indigo-50 border-indigo-500 font-bold text-indigo-950 shadow-xs'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/80'
                            }`}
                        >
                          <input
                            type="radio"
                            name={`quiz-${q.id}`}
                            checked={isSelected}
                            onChange={() => setQuizAnswers(prev => ({ ...prev, [q.id]: optIndex }))}
                            className="w-4 h-4 text-indigo-600 focus:ring-indigo-500"
                          />
                          <span className="flex-1">{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Footer Quiz */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <span className="text-xs text-slate-600">
                Preguntas respondidas: <strong>{Object.keys(quizAnswers).length}</strong> de <strong>{activeCourse.questions.length}</strong>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep('VIDEO')}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100"
                >
                  Repasar Video
                </button>

                <button
                  type="button"
                  disabled={submittingQuiz || Object.keys(quizAnswers).length < activeCourse.questions.length}
                  onClick={handleSubmitQuiz}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs shadow-lg shadow-emerald-600/20 transition-all flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{submittingQuiz ? 'Enviando evaluación…' : 'Finalizar y Calificar Evaluación'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* STEP 4: RESULTADO Y CERTIFICADO OFICIAL */}
        {/* ============================================================== */}
        {step === 'RESULT' && quizResult && (
          <div className="space-y-6 animate-fadeIn">

            {/* Header del resultado (oculto al imprimir) */}
            <div className="result-congrats-card bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-lg text-center space-y-4 print:hidden cert-hide-on-print">
              {quizResult.passed ? (
                <div className="space-y-3">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center shadow-md">
                    <Award className="w-9 h-9" />
                  </div>
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    ¡Felicitaciones, {workerName}! Has Aprobado
                  </h2>
                  <p className="text-xs text-slate-600">
                    Tu calificación fue de <strong className="text-emerald-700 text-base">{quizResult.score}%</strong> (Mínimo requerido: {activeCourse.minPassingPercentage}%). Tu asistencia y certificación quedaron registradas en el SG-SST de {organization.name}.
                  </p>
                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handlePrintCertificate}
                      className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-lg flex items-center gap-2 transition-transform hover:scale-[1.02]"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Descargar / Imprimir Certificado en PDF</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-700 mx-auto flex items-center justify-center shadow-md">
                    <AlertTriangle className="w-9 h-9" />
                  </div>
                  <h2 className="text-xl font-black text-slate-900 tracking-tight">
                    Evaluación No Aprobada ({quizResult.score}%)
                  </h2>
                  <p className="text-xs text-slate-600">
                    Se requería un mínimo de <strong>{activeCourse.minPassingPercentage}%</strong> para obtener la certificación. Puedes repasar el video y reintentar la evaluación.
                  </p>
                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setQuizAnswers({});
                        setStep('QUIZ');
                      }}
                      className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Reintentar Evaluación</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep('VIDEO')}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100"
                    >
                      Repasar Video
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* ============================================================== */}
            {/* CONSTANCIA DE PARTICIPACIÓN Y FINALIZACIÓN (#printable-certificate) */}
            {/* ============================================================== */}
            {quizResult.passed && quizResult.certificate && (
              <TrainingParticipationDocument
                id="printable-certificate"
                className="mx-auto"
                code={quizResult.certificate.code}
                workerName={quizResult.certificate.workerName}
                workerDocNumber={quizResult.certificate.workerDocNumber}
                courseTitle={quizResult.certificate.courseTitle}
                hours={quizResult.certificate.hours}
                scorePercentage={quizResult.certificate.scorePercentage}
                companyName={quizResult.certificate.companyName || organization.name}
                companyNit={organization.nit}
                companyLogoUrl={organization.logoUrl}
                completionDate={quizResult.certificate.issueDate}
                issueDate={quizResult.certificate.issueDate}
                facilitatorName={quizResult.certificate.facilitatorName}
              />
            )}

            {/* Estilos estrictos para garantizar que SOLO se descargue / imprima el certificado */}
            <style dangerouslySetInnerHTML={{
              __html: `
              @media print {
                @page {
                  size: letter portrait;
                  margin: 8mm;
                }
                body, html, main {
                  background: #ffffff !important;
                  margin: 0 !important;
                  padding: 0 !important;
                  width: 100% !important;
                  min-height: auto !important;
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                }
                header,
                footer,
                nav,
                aside,
                button,
                .course-banner,
                .result-congrats-card,
                .cert-hide-on-print,
                .print\\:hidden,
                [data-print="hidden"] {
                  display: none !important;
                  visibility: hidden !important;
                  height: 0 !important;
                  margin: 0 !important;
                  padding: 0 !important;
                }
                #printable-certificate {
                  display: block !important;
                  position: relative !important;
                  width: 100% !important;
                  max-width: 100% !important;
                  margin: 0 auto !important;
                  padding: 28px !important;
                  border: 5px solid #047857 !important;
                  border-radius: 16px !important;
                  box-shadow: none !important;
                  page-break-inside: avoid !important;
                  break-inside: avoid !important;
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                }
              }
            `}} />
          </div>
        )}
      </main>

      {/* Footer (oculto en impresión) */}
      <footer className="bg-white border-t border-slate-200 py-3 px-4 text-center text-xs text-slate-500 print:hidden cert-hide-on-print">
        AGAE SOLUTIONS • Plataforma Tecnológica para la Gestión de Riesgos Laborales e HSEQ
      </footer>
    </div>
  );
};
