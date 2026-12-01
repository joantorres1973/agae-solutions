// src/components/sst/atel/AtelFiveStageDossier.tsx
'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  AtelRecord,
  AtelInterviewEntry,
  AtelInterviewFactClassification,
  InvestigationActionItem,
  InvestigationEvidenceItem
} from '@/types/atel-investigation';
import { Gtc45HazardItem } from '@/types/hazards-identification';
import {
  PeriodicSafetyInspection,
  MaintenanceWorkOrder,
  EquipmentAssetCard,
  SafeWorkProcedure,
  EppDeliveryRecord
} from '@/types/prevention-controls';
import { TrainingPlanActivity, InductionPackage } from '@/types/training';
import { MasterWorkerDropdown } from '@/components/workers/MasterWorkerDropdown';
import {
  AgaeAntecedentItem,
  discoverAgaeAntecedentsForAtel,
  getAdaptiveInterviewQuestions,
  buildChronologicalReconstruction,
  analyzeReconstructionQuality,
  generateAiInterviewFollowUp,
  generateAiCausalSuggestions
} from '@/lib/atel-ai-interview';
import { buildOfficialAtelInvestigationPdf } from '@/lib/atel-pdf-generator';
import {
  ShieldAlert,
  Users,
  FileText,
  Mic,
  MicOff,
  Play,
  Pause,
  Square,
  Volume2,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Download,
  Trash2,
  PlusCircle,
  Edit3,
  Check,
  X,
  Eye,
  Lock,
  GitCommit,
  Layers,
  ClipboardCheck,
  ArrowRight,
  ArrowLeft,
  Save,
  FileDown,
  PenTool,
  RotateCcw,
  Printer,
  Link2
} from 'lucide-react';

export interface AtelFiveStageDossierProps {
  selectedEvent: AtelRecord;
  allEvents: Array<{ id: string; code: string; workerName: string; eventDate: string }>;
  onSelectEventId: (id: string) => void;
  initialStage?: 1 | 2 | 3 | 4 | 5;
  organization?: { name?: string; nit?: string; logo?: string };
  activeWorkers: Array<{
    id: string;
    firstName: string;
    lastName: string;
    docNumber?: string;
    position?: string;
    area?: string;
    hireDate?: string;
    status?: string;
  }>;
  defaultSstLeader?: string;
  defaultSupervisor?: string;
  defaultCopasstRep?: string;
  hazards: Gtc45HazardItem[];
  inspections: PeriodicSafetyInspection[];
  maintenanceOrders: MaintenanceWorkOrder[];
  equipmentCards: EquipmentAssetCard[];
  procedures: SafeWorkProcedure[];
  trainings: TrainingPlanActivity[];
  inductions: InductionPackage[];
  eppDeliveries: EppDeliveryRecord[];
  acpmActions: Array<{ id: string; code?: string; description?: string; source?: string; status?: string; createdAt?: string; area?: string }>;
  updateAtelRecord: (id: string, patch: Partial<AtelRecord>) => void;
  generateAcpmFromAtel: (
    atelId: string,
    description: string,
    responsible: string,
    dueDate: string,
    hierarchyLevel?: InvestigationActionItem['hierarchyLevel']
  ) => string | undefined;
  showNotification: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

type StageNum = 1 | 2 | 3 | 4 | 5;

const STAGES: Array<{ num: StageNum; title: string; subtitle: string }> = [
  { num: 1, title: '1. Expediente y Evidencias', subtitle: 'Reporte inicial, Equipo 1401 y AGAE' },
  { num: 2, title: '2. Entrevista IA y Hechos', subtitle: 'Voz, transcripción y cronología' },
  { num: 3, title: '3. Análisis de Causas', subtitle: 'Inmediatas, Básicas y 5 Porqués' },
  { num: 4, title: '4. Medidas y ACPM', subtitle: 'Jerarquía de controles y seguimiento' },
  { num: 5, title: '5. Validación y PDF', subtitle: 'Conclusiones, firmas y cierre' }
];

const CLASSIFICATION_OPTIONS: Array<{ value: AtelInterviewFactClassification; label: string; badge: string }> = [
  { value: 'HECHO_COMPROBADO', label: 'Hecho comprobado', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  { value: 'TESTIMONIO', label: 'Testimonio', badge: 'bg-sky-100 text-sky-800 border-sky-300' },
  { value: 'INFORMACION_DOCUMENTAL', label: 'Información documental', badge: 'bg-indigo-100 text-indigo-800 border-indigo-300' },
  { value: 'HIPOTESIS', label: 'Hipótesis pendiente de verificar', badge: 'bg-amber-100 text-amber-800 border-amber-300' }
];

const HIERARCHY_OPTIONS: Array<{ value: InvestigationActionItem['hierarchyLevel']; label: string }> = [
  { value: 'ELIMINACION', label: '1. Eliminación' },
  { value: 'SUSTITUCION', label: '2. Sustitución' },
  { value: 'INGENIERIA', label: '3. Controles de ingeniería' },
  { value: 'ADMINISTRATIVO', label: '4. Controles administrativos' },
  { value: 'EPP', label: '5. Elementos de protección personal (EPP)' }
];

export const AtelFiveStageDossier: React.FC<AtelFiveStageDossierProps> = ({
  selectedEvent,
  allEvents,
  onSelectEventId,
  initialStage = 1,
  organization,
  activeWorkers,
  defaultSstLeader = '',
  defaultSupervisor = '',
  defaultCopasstRep = '',
  hazards,
  inspections,
  maintenanceOrders,
  equipmentCards,
  procedures,
  trainings,
  inductions,
  eppDeliveries,
  acpmActions,
  updateAtelRecord,
  generateAcpmFromAtel,
  showNotification
}) => {
  const [stage, setStage] = useState<StageNum>(initialStage);
  useEffect(() => {
    setStage(initialStage);
  }, [initialStage]);

  // Tablero de firma digital para el equipo investigador
  const [signingMemberModal, setSigningMemberModal] = useState<{
    key: 'sstLeader' | 'immediateSupervisor' | 'copasstRepresentative';
    label: string;
  } | null>(null);
  const [atelSigHasStroke, setAtelSigHasStroke] = useState(false);
  const atelSigCanvasRef = useRef<HTMLCanvasElement>(null);
  const atelSigDrawingRef = useRef(false);

  const clearAtelSigCanvas = () => {
    const canvas = atelSigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setAtelSigHasStroke(false);
  };

  useEffect(() => {
    if (signingMemberModal) {
      setTimeout(clearAtelSigCanvas, 30);
    }
  }, [signingMemberModal]);

  const openAtelSignaturePad = (
    key: 'sstLeader' | 'immediateSupervisor' | 'copasstRepresentative',
    label: string
  ) => {
    setSigningMemberModal({ key, label });
  };

  const getAtelSigPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = atelSigCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const handleAtelSigDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = atelSigCanvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getAtelSigPoint(e);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    atelSigDrawingRef.current = true;
    setAtelSigHasStroke(true);
  };

  const handleAtelSigMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!atelSigDrawingRef.current) return;
    const canvas = atelSigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getAtelSigPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handleAtelSigUp = () => {
    atelSigDrawingRef.current = false;
  };

  const handleConfirmAtelDigitalSignature = () => {
    if (!signingMemberModal || !atelSigHasStroke || !atelSigCanvasRef.current) return;
    const dataUrl = atelSigCanvasRef.current.toDataURL('image/png');
    const signedAt = new Date().toISOString().split('T')[0];
    const targetKey = signingMemberModal.key;
    patchInvestigation(curr => ({
      ...curr,
      team: {
        ...curr.team,
        [targetKey]: {
          ...curr.team[targetKey],
          signatureSigned: true,
          signedAt,
          signatureDataUrl: dataUrl,
          signatureMode: 'DIGITAL_BOARD',
          signatureToken: `ATEL-SIG-${Date.now().toString(36).toUpperCase()}`
        }
      }
    }));
    showNotification(`Firma digital registrada para ${signingMemberModal.label}.`, 'success');
    setSigningMemberModal(null);
  };

  const inv = selectedEvent.investigation;

  // Helper para inicializar/actualizar investigation de manera segura
  const patchInvestigation = (
    updater: (current: NonNullable<AtelRecord['investigation']>) => NonNullable<AtelRecord['investigation']>,
    extraRecordPatch?: Partial<AtelRecord>,
    logAction?: { action: string; details: string }
  ) => {
    const baseInv: NonNullable<AtelRecord['investigation']> = inv || {
      investigationCode: `INV-${selectedEvent.code}`,
      investigationDate: new Date().toISOString().split('T')[0],
      isWithin15CalendarDays: true,
      leadInvestigator: defaultSstLeader,
      team: {
        sstLeader: { name: defaultSstLeader, role: 'Líder SG-SST', documentNumber: '', signatureSigned: false },
        immediateSupervisor: { name: defaultSupervisor, role: 'Jefe Inmediato', documentNumber: '', signatureSigned: false },
        copasstRepresentative: { name: defaultCopasstRep, role: 'Representante COPASST', documentNumber: '', signatureSigned: false }
      },
      methodology: '5_PORQUES',
      chronologicalEventSequence: [],
      evidences: [],
      immediateCauses: { unsafeActs: [], unsafeConditions: [] },
      basicCauses: { personalFactors: [], jobFactors: [] },
      whysAnalysis: [
        { question: '1. ¿Por qué ocurrió el evento?', answer: '' },
        { question: '2. ¿Por qué se presentó esa condición o maniobra?', answer: '' },
        { question: '3. ¿Por qué no funcionaron las barreras preventivas?', answer: '' },
        { question: '4. ¿Por qué no se detectó previamente en el SG-SST?', answer: '' },
        { question: '5. ¿Por qué (Causa Raíz Sistémica)?', answer: '' }
      ],
      rootCauseSummary: '',
      actionPlan: [],
      transmittedToArl: false,
      closureStatus: 'ABIERTA',
      reportVersion: 'V001',
      changeLog: []
    };

    const nextInv = updater(baseInv);
    if (logAction) {
      const prevLogs = nextInv.changeLog || [];
      nextInv.changeLog = [
        {
          id: `log-${Date.now()}`,
          date: new Date().toISOString().slice(0, 16).replace('T', ' '),
          user: nextInv.leadInvestigator || defaultSstLeader || 'Investigador SST',
          action: logAction.action,
          details: logAction.details
        },
        ...prevLogs
      ].slice(0, 30);
    }

    updateAtelRecord(selectedEvent.id, {
      ...extraRecordPatch,
      investigation: nextInv
    });
  };

  // =========================================================================
  // ANTECEDENTES INTELIGENTES AGAE (8 MÓDULOS)
  // =========================================================================
  const antecedents: AgaeAntecedentItem[] = useMemo(() => {
    return discoverAgaeAntecedentsForAtel({
      event: selectedEvent,
      hazards,
      inspections,
      maintenanceOrders,
      equipmentCards,
      procedures,
      trainings,
      inductions,
      workers: activeWorkers.map(w => ({
        id: w.id,
        fullName: `${w.firstName} ${w.lastName}`.trim(),
        documentNumber: w.docNumber,
        position: w.position,
        area: w.area,
        hireDate: w.hireDate,
        status: w.status
      })),
      eppDeliveries,
      acpmActions
    });
  }, [
    selectedEvent,
    hazards,
    inspections,
    maintenanceOrders,
    equipmentCards,
    procedures,
    trainings,
    inductions,
    activeWorkers,
    eppDeliveries,
    acpmActions
  ]);

  // =========================================================================
  // ETAPA 1: EVIDENCIAS Y EQUIPO
  // =========================================================================
  const evidenceFileRef = useRef<HTMLInputElement>(null);
  const [newEvidenceType, setNewEvidenceType] = useState<InvestigationEvidenceItem['type']>('FOTOGRAFIA');
  const [newEvidenceNotes, setNewEvidenceNotes] = useState('');
  const [newEvidenceSource, setNewEvidenceSource] = useState('');

  const handleUploadEvidence = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const item: InvestigationEvidenceItem = {
        id: `ev-${Date.now()}`,
        name: file.name,
        type: newEvidenceType,
        url: dataUrl,
        uploadedAt: new Date().toISOString().split('T')[0],
        uploadedBy: newEvidenceSource.trim() || inv?.leadInvestigator || defaultSstLeader || 'Equipo Investigador',
        fileSize: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        notes: newEvidenceNotes.trim() || 'Soporte vinculado al expediente ATEL.'
      };
      patchInvestigation(
        curr => ({ ...curr, evidences: [...(curr.evidences || []), item] }),
        undefined,
        { action: 'EVIDENCIA_ADJUNTADA', details: `Se adjuntó ${item.type}: ${item.name}` }
      );
      setNewEvidenceNotes('');
      setNewEvidenceSource('');
      if (evidenceFileRef.current) evidenceFileRef.current.value = '';
      showNotification('Evidencia adjuntada al expediente', 'success');
    };
    reader.readAsDataURL(file);
  };

  // =========================================================================
  // ETAPA 2: ENTREVISTA INTELIGENTE POR VOZ Y RECONSTRUCCIÓN
  // =========================================================================
  const [participantRole, setParticipantRole] = useState<'ACCIDENTADO' | 'TESTIGO' | 'JEFE_INMEDIATO' | 'OTRO'>('ACCIDENTADO');
  const [participantName, setParticipantName] = useState(selectedEvent.workerName || '');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [draftTranscript, setDraftTranscript] = useState('');
  const [draftClassification, setDraftClassification] = useState<AtelInterviewFactClassification>('TESTIMONIO');
  const [draftSource, setDraftSource] = useState('');
  const [followUpPrompt, setFollowUpPrompt] = useState('');
  const [isAnalyzingFollowUp, setIsAnalyzingFollowUp] = useState(false);

  // Voice & Audio state
  const [voiceState, setVoiceState] = useState<'IDLE' | 'RECORDING' | 'PAUSED'>('IDLE');
  const [audioAuthorized, setAudioAuthorized] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string>('');
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const entries = inv?.aiInterviewSession?.entries || [];
  const adaptiveQuestions = useMemo(
    () =>
      getAdaptiveInterviewQuestions({
        event: selectedEvent,
        entries,
        antecedents
      }),
    [selectedEvent, entries, antecedents]
  );

  const currentQuestionSpec = adaptiveQuestions[questionIndex] || adaptiveQuestions[0];

  useEffect(() => {
    if (participantRole === 'ACCIDENTADO' && !participantName.trim() && selectedEvent.workerName) {
      setParticipantName(selectedEvent.workerName);
    }
  }, [participantRole, selectedEvent.workerName, participantName]);

  const stopVoiceAndAudio = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch {
      // ignore
    }
    setVoiceState('IDLE');
  };

  const handleStartVoiceInterview = async () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      showNotification(
        'Este navegador no soporta reconocimiento de voz nativo. Puede transcribir o editar la respuesta manualmente.',
        'warning'
      );
    } else {
      try {
        const recognition = new SpeechRec();
        recognition.lang = 'es-CO';
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.onresult = (event: any) => {
          let finalChunk = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            if (event.results[i].isFinal) {
              finalChunk += event.results[i][0].transcript + ' ';
            }
          }
          if (finalChunk.trim()) {
            setDraftTranscript(prev => (prev ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim()));
          }
        };
        recognition.onerror = () => {
          setVoiceState('PAUSED');
        };
        recognition.start();
        recognitionRef.current = recognition;
      } catch {
        showNotification('No fue posible iniciar el micrófono para dictado.', 'warning');
      }
    }

    if (audioAuthorized && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mr = new MediaRecorder(stream);
        audioChunksRef.current = [];
        mr.ondataavailable = ev => {
          if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        mr.onstop = () => {
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const url = URL.createObjectURL(blob);
          setRecordedAudioUrl(url);
          stream.getTracks().forEach(t => t.stop());
        };
        mr.start();
        mediaRecorderRef.current = mr;
      } catch {
        showNotification('No se pudo activar la grabación de audio opcional.', 'warning');
      }
    }

    setVoiceState('RECORDING');
  };

  const handlePauseVoiceInterview = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    try {
      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.pause();
      }
    } catch {
      // ignore
    }
    setVoiceState('PAUSED');
  };

  const handleCheckFollowUpWithAi = async () => {
    if (!draftTranscript.trim()) {
      showNotification('Registre o dicte primero una respuesta para analizar.', 'warning');
      return;
    }
    setIsAnalyzingFollowUp(true);
    try {
      const res = await generateAiInterviewFollowUp({
        event: selectedEvent,
        dimensionLabel: currentQuestionSpec.dimensionLabel,
        questionAsked: followUpPrompt || currentQuestionSpec.question,
        transcript: draftTranscript,
        participantRole,
        antecedents
      });
      setDraftClassification(res.suggestedClassification);
      if (res.needsFollowUp && res.followUpQuestion) {
        setFollowUpPrompt(res.followUpQuestion);
        showNotification('La IA detectó información faltante y formuló una pregunta complementaria.', 'info');
      } else {
        setFollowUpPrompt('');
        showNotification('Respuesta completa y coherente. Puede guardarla en el expediente.', 'success');
      }
    } finally {
      setIsAnalyzingFollowUp(false);
    }
  };

  const handleSaveInterviewEntry = (advanceNext = true) => {
    if (!draftTranscript.trim()) {
      showNotification('Ingrese o dicte la declaración antes de guardar.', 'warning');
      return;
    }
    stopVoiceAndAudio();

    const newEntry: AtelInterviewEntry = {
      id: `int-${Date.now()}`,
      dimension: currentQuestionSpec.dimension,
      dimensionLabel: currentQuestionSpec.dimensionLabel,
      question: followUpPrompt || currentQuestionSpec.question,
      answer: draftTranscript.trim(),
      classification: draftClassification,
      informationSource:
        draftSource.trim() ||
        `Entrevista a ${participantRole} (${participantName.trim() || 'Por precisar'})`,
      validatedByInvestigator: true,
      isTranscriptValidated: true,
      answeredBy: participantName.trim() || participantRole,
      answeredAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      participantRole,
      participantName: participantName.trim() || participantRole,
      audioUrl: recordedAudioUrl || undefined,
      audioAuthorized
    };

    const nextEntries = [...entries, newEntry];
    const rec = buildChronologicalReconstruction({
      event: selectedEvent,
      entries: nextEntries
    });

    patchInvestigation(
      curr => ({
        ...curr,
        aiInterviewSession: {
          startedAt: curr.aiInterviewSession?.startedAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          currentStepIndex: advanceNext ? Math.min(adaptiveQuestions.length - 1, questionIndex + 1) : questionIndex,
          entries: nextEntries,
          chronologicalReconstruction: rec.items,
          consolidatedNarrative: rec.consolidatedNarrative,
          citedAntecedentCodes: antecedents.filter(a => !a.isAlertOrGap).map(a => a.code),
          reconstructionValidated: false
        }
      }),
      { investigationStatus: 'EN_INVESTIGACION' },
      { action: 'ENTREVISTA_REGISTRADA', details: `${newEntry.participantName} (${newEntry.dimensionLabel})` }
    );

    setDraftTranscript('');
    setFollowUpPrompt('');
    setRecordedAudioUrl('');
    if (advanceNext && questionIndex < adaptiveQuestions.length - 1) {
      setQuestionIndex(q => q + 1);
    }
    showNotification('Declaración guardada y añadida a la reconstrucción cronológica única', 'success');
  };

  const reconstruction = useMemo(() => {
    return buildChronologicalReconstruction({
      event: selectedEvent,
      entries
    });
  }, [selectedEvent, entries]);

  const qualityReport = useMemo(() => {
    return analyzeReconstructionQuality({
      event: selectedEvent,
      entries,
      antecedents
    });
  }, [selectedEvent, entries, antecedents]);

  const handleValidateReconstruction = () => {
    patchInvestigation(
      curr => ({
        ...curr,
        chronologicalEventSequence: reconstruction.items.map(r => `${r.timeOrPhase}: ${r.description}`),
        aiInterviewSession: {
          startedAt: curr.aiInterviewSession?.startedAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          currentStepIndex: questionIndex,
          entries,
          chronologicalReconstruction: reconstruction.items,
          consolidatedNarrative: reconstruction.consolidatedNarrative,
          citedAntecedentCodes: antecedents.filter(a => !a.isAlertOrGap).map(a => a.code),
          reconstructionValidated: true,
          validatedBy: curr.leadInvestigator || defaultSstLeader || 'Equipo Investigador',
          validatedAt: new Date().toISOString().slice(0, 16).replace('T', ' ')
        }
      }),
      undefined,
      { action: 'RECONSTRUCCION_VALIDADA', details: `Reconstrucción cronológica validada (${reconstruction.items.length} hitos).` }
    );
    showNotification('Reconstrucción cronológica validada por el equipo investigador', 'success');
  };

  // =========================================================================
  // ETAPA 3: ANÁLISIS DE CAUSAS (INMEDIATAS, BÁSICAS Y 5 PORQUÉS ÚNICAMENTE)
  // =========================================================================
  const [isGeneratingCauses, setIsGeneratingCauses] = useState(false);
  const [newCauseCat, setNewCauseCat] = useState<'ACTO_SUBESTANDAR' | 'CONDICION_SUBESTANDAR' | 'FACTOR_PERSONAL' | 'FACTOR_TRABAJO'>('CONDICION_SUBESTANDAR');
  const [newCauseText, setNewCauseText] = useState('');
  const [editingSugId, setEditingSugId] = useState<string | null>(null);
  const [editingSugText, setEditingSugText] = useState('');

  const handleGenerateCausesWithAi = async () => {
    setIsGeneratingCauses(true);
    try {
      const res = await generateAiCausalSuggestions({
        event: selectedEvent,
        entries,
        antecedents
      });
      patchInvestigation(
        curr => ({
          ...curr,
          methodology: '5_PORQUES',
          causalSuggestions: res.suggestions,
          whysAnalysis: res.whys,
          rootCauseSummary: curr.rootCauseSummary?.trim() ? curr.rootCauseSummary : res.rootCauseSummary
        }),
        undefined,
        {
          action: 'ANALISIS_CAUSAL_IA',
          details: `Generadas ${res.suggestions.length} sugerencias causales y 5 Porqués (${res.usedAi ? 'Gemini IA' : 'Motor determinístico'}).`
        }
      );
      showNotification(
        res.usedAi
          ? 'Sugerencias causales generadas con IA. Revise, edite o acepte cada una.'
          : 'Sugerencias causales generadas desde hechos y antecedentes AGAE.',
        'success'
      );
    } finally {
      setIsGeneratingCauses(false);
    }
  };

  const handleAcceptCauseSuggestion = (sugId: string, editedDesc?: string) => {
    const suggestions = inv?.causalSuggestions || [];
    const target = suggestions.find(s => s.id === sugId);
    if (!target) return;
    const finalDesc = (editedDesc ?? target.description).trim();
    if (!finalDesc) return;

    patchInvestigation(curr => {
      const imm = {
        unsafeActs: [...(curr.immediateCauses?.unsafeActs || [])],
        unsafeConditions: [...(curr.immediateCauses?.unsafeConditions || [])]
      };
      const bas = {
        personalFactors: [...(curr.basicCauses?.personalFactors || [])],
        jobFactors: [...(curr.basicCauses?.jobFactors || [])]
      };

      if (target.category === 'ACTO_SUBESTANDAR' && !imm.unsafeActs.includes(finalDesc)) imm.unsafeActs.push(finalDesc);
      if (target.category === 'CONDICION_SUBESTANDAR' && !imm.unsafeConditions.includes(finalDesc)) imm.unsafeConditions.push(finalDesc);
      if (target.category === 'FACTOR_PERSONAL' && !bas.personalFactors.includes(finalDesc)) bas.personalFactors.push(finalDesc);
      if (target.category === 'FACTOR_TRABAJO' && !bas.jobFactors.includes(finalDesc)) bas.jobFactors.push(finalDesc);

      return {
        ...curr,
        immediateCauses: imm,
        basicCauses: bas,
        causalSuggestions: (curr.causalSuggestions || []).map(s =>
          s.id === sugId
            ? { ...s, description: finalDesc, status: editedDesc ? 'EDITADA' : 'ACEPTADA' }
            : s
        )
      };
    });
    setEditingSugId(null);
    setEditingSugText('');
    showNotification('Causa validada e incorporada al análisis', 'success');
  };

  const handleDiscardCauseSuggestion = (sugId: string) => {
    patchInvestigation(curr => ({
      ...curr,
      causalSuggestions: (curr.causalSuggestions || []).map(s =>
        s.id === sugId ? { ...s, status: 'DESCARTADA' } : s
      )
    }));
  };

  const handleAddManualCause = () => {
    const txt = newCauseText.trim();
    if (!txt) return;
    patchInvestigation(curr => {
      const imm = {
        unsafeActs: [...(curr.immediateCauses?.unsafeActs || [])],
        unsafeConditions: [...(curr.immediateCauses?.unsafeConditions || [])]
      };
      const bas = {
        personalFactors: [...(curr.basicCauses?.personalFactors || [])],
        jobFactors: [...(curr.basicCauses?.jobFactors || [])]
      };
      if (newCauseCat === 'ACTO_SUBESTANDAR') imm.unsafeActs.push(txt);
      if (newCauseCat === 'CONDICION_SUBESTANDAR') imm.unsafeConditions.push(txt);
      if (newCauseCat === 'FACTOR_PERSONAL') bas.personalFactors.push(txt);
      if (newCauseCat === 'FACTOR_TRABAJO') bas.jobFactors.push(txt);
      return { ...curr, immediateCauses: imm, basicCauses: bas };
    });
    setNewCauseText('');
  };

  const handleRemoveValidatedCause = (
    cat: 'unsafeActs' | 'unsafeConditions' | 'personalFactors' | 'jobFactors',
    idx: number
  ) => {
    patchInvestigation(curr => {
      const imm = { ...curr.immediateCauses };
      const bas = { ...curr.basicCauses };
      if (cat === 'unsafeActs') imm.unsafeActs = imm.unsafeActs.filter((_, i) => i !== idx);
      if (cat === 'unsafeConditions') imm.unsafeConditions = imm.unsafeConditions.filter((_, i) => i !== idx);
      if (cat === 'personalFactors') bas.personalFactors = bas.personalFactors.filter((_, i) => i !== idx);
      if (cat === 'jobFactors') bas.jobFactors = bas.jobFactors.filter((_, i) => i !== idx);
      return { ...curr, immediateCauses: imm, basicCauses: bas };
    });
  };

  // =========================================================================
  // ETAPA 4: MEDIDAS DE INTERVENCIÓN Y BOTÓN «CREAR ACCIÓN ACPM VINCULADA»
  // =========================================================================
  const allValidatedCauses = useMemo(() => {
    return [
      ...(inv?.immediateCauses?.unsafeActs || []),
      ...(inv?.immediateCauses?.unsafeConditions || []),
      ...(inv?.basicCauses?.personalFactors || []),
      ...(inv?.basicCauses?.jobFactors || [])
    ];
  }, [inv]);

  const [mHierarchy, setMHierarchy] = useState<InvestigationActionItem['hierarchyLevel']>('INGENIERIA');
  const [mCause, setMCause] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mResp, setMResp] = useState(defaultSstLeader || '');
  const [mDate, setMDate] = useState(new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]);
  const [mResources, setMResources] = useState('');
  const [mEvidenceNote, setMEvidenceNote] = useState('');

  const handleAddInterventionMeasure = (createAcpmNow: boolean) => {
    if (!mDesc.trim()) {
      showNotification('Describa la acción concreta de intervención.', 'warning');
      return;
    }
    const resp = mResp.trim() || inv?.leadInvestigator || defaultSstLeader || 'Responsable SG-SST';

    let linkedAcpmId: string | undefined;
    if (createAcpmNow) {
      linkedAcpmId = generateAcpmFromAtel(selectedEvent.id, mDesc.trim(), resp, mDate, mHierarchy);
    }

    const newItem: InvestigationActionItem = {
      id: linkedAcpmId || `act-${Date.now()}`,
      hierarchyLevel: mHierarchy,
      relatedCause: mCause.trim() || allValidatedCauses[0] || 'Causa raíz identificada',
      measureDescription: mDesc.trim(),
      responsibleName: resp,
      targetDate: mDate,
      resources: mResources.trim() || 'Operativos / SST',
      evidenceNote: mEvidenceNote.trim(),
      status: 'PENDIENTE',
      effectivenessVerified: false,
      linkedAcpmCode: linkedAcpmId
    };

    patchInvestigation(
      curr => ({
        ...curr,
        actionPlan: [...(curr.actionPlan || []), newItem]
      }),
      undefined,
      {
        action: createAcpmNow ? 'ACPM_VINCULADA_CREADA' : 'MEDIDA_AGREGADA',
        details: `${mHierarchy}: ${newItem.measureDescription}`
      }
    );

    setMDesc('');
    setMResources('');
    setMEvidenceNote('');
    showNotification(
      createAcpmNow ? 'Medida guardada y vinculada al módulo ACPM sin duplicar registros' : 'Medida de intervención agregada',
      'success'
    );
  };

  const handleLinkExistingMeasureToAcpm = (act: InvestigationActionItem) => {
    if (act.linkedAcpmCode) return;
    const acpmId = generateAcpmFromAtel(
      selectedEvent.id,
      act.measureDescription,
      act.responsibleName,
      act.targetDate,
      act.hierarchyLevel
    );
    patchInvestigation(
      curr => ({
        ...curr,
        actionPlan: (curr.actionPlan || []).map(item =>
          item.id === act.id ? { ...item, linkedAcpmCode: acpmId || item.id } : item
        )
      }),
      undefined,
      { action: 'ACPM_VINCULADA', details: `Medida vinculada a ACPM: ${act.measureDescription}` }
    );
    showNotification('Acción ACPM creada y vinculada al expediente', 'success');
  };

  // =========================================================================
  // ETAPA 5: VALIDACIÓN, INFORME PDF OFICIAL Y CIERRE BLOQUEANTE
  // =========================================================================
  const [pdfPreviewUri, setPdfPreviewUri] = useState<string | null>(null);
  const [pdfFileName, setPdfFileName] = useState<string>('');
  const socializationInputRef = useRef<HTMLInputElement>(null);

  const closureChecks = useMemo(() => {
    const teamOk =
      Boolean(inv?.team?.sstLeader?.name?.trim()) &&
      Boolean(inv?.team?.immediateSupervisor?.name?.trim()) &&
      Boolean(inv?.team?.copasstRepresentative?.name?.trim());
    const signaturesOk =
      Boolean(inv?.team?.sstLeader?.signatureSigned) &&
      Boolean(inv?.team?.immediateSupervisor?.signatureSigned) &&
      Boolean(inv?.team?.copasstRepresentative?.signatureSigned);
    const reconstructionOk = Boolean(inv?.aiInterviewSession?.reconstructionValidated);
    const causesOk = allValidatedCauses.length > 0;
    const measuresOk = (inv?.actionPlan?.length || 0) > 0;
    const conclusionsOk = Boolean(inv?.conclusions?.trim() || inv?.rootCauseSummary?.trim());
    const lessonOk = Boolean(inv?.workerLearnedLesson?.description?.trim());

    return [
      { label: 'Equipo investigador Res. 1401 completo', ok: teamOk },
      { label: 'Reconstrucción cronológica validada', ok: reconstructionOk },
      { label: 'Al menos una causa inmediata o básica validada', ok: causesOk },
      { label: 'Al menos una medida de intervención formulada', ok: measuresOk },
      { label: 'Conclusiones de la investigación diligenciadas', ok: conclusionsOk },
      { label: 'Lecciones aprendidas registradas', ok: lessonOk },
      { label: 'Firmas de validación del equipo investigador', ok: signaturesOk }
    ];
  }, [inv, allValidatedCauses]);

  const canCloseInvestigation = closureChecks.every(c => c.ok);

  const handleGeneratePdfPreview = () => {
    const result = buildOfficialAtelInvestigationPdf({
      event: selectedEvent,
      organization: organization
        ? { name: organization.name, nit: organization.nit, logo: organization.logo }
        : undefined
    });
    setPdfPreviewUri(result.dataUri);
    setPdfFileName(result.fileName);
  };

  const handleDownloadOfficialPdf = () => {
    const result = buildOfficialAtelInvestigationPdf({
      event: selectedEvent,
      organization: organization
        ? { name: organization.name, nit: organization.nit, logo: organization.logo }
        : undefined
    });
    result.doc.save(result.fileName);
    showNotification(`Informe descargado: ${result.fileName}`, 'success');
  };

  const handleFinalizeAndClose = () => {
    if (!canCloseInvestigation) {
      showNotification('No es posible cerrar el expediente: hay requisitos obligatorios pendientes.', 'error');
      return;
    }
    patchInvestigation(
      curr => ({
        ...curr,
        finalizedAt: new Date().toISOString().split('T')[0],
        closureStatus: 'CERRADA_EFECTIVA',
        reportVersion: curr.reportVersion || 'V001'
      }),
      { investigationStatus: 'INVESTIGACION_FINALIZADA' },
      { action: 'CIERRE_OFICIAL', details: 'Expediente validado y cerrado por el equipo investigador.' }
    );
    showNotification('Investigación finalizada y validada oficialmente', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Barra superior del expediente + Selector */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-black text-rose-600 bg-rose-50 dark:bg-rose-950 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-800">
                {selectedEvent.code}
              </span>
              {selectedEvent.qrReportCode && (
                <span className="text-xs font-bold text-sky-700 bg-sky-50 dark:bg-sky-950/40 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800">
                  Origen Reporte: {selectedEvent.qrReportCode}
                </span>
              )}
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {selectedEvent.eventType} • {selectedEvent.eventDate}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              {selectedEvent.workerName || 'Trabajador por asignar'} — {selectedEvent.position || 'Cargo por precisar'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedEvent.id}
              onChange={e => onSelectEventId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              {allEvents.map(ev => (
                <option key={ev.id} value={ev.id}>
                  {ev.code} — {ev.workerName || 'Sin nombre'} ({ev.eventDate})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleGeneratePdfPreview}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" /> Vista previa PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadOfficialPdf}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <FileDown className="w-3.5 h-3.5" /> Descargar PDF Oficial
            </button>
          </div>
        </div>

        {/* Barra de Progreso de 5 Etapas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 pt-2">
          {STAGES.map(s => {
            const active = stage === s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStage(s.num)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  active
                    ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30 shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-300'
                }`}
              >
                <div className={`text-xs font-black ${active ? 'text-rose-700 dark:text-rose-400' : 'text-slate-800 dark:text-slate-200'}`}>
                  {s.title}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">{s.subtitle}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* ETAPA 1: EXPEDIENTE, EQUIPO INVESTIGADOR Y EVIDENCIAS */}
      {/* =================================================================== */}
      {stage === 1 && (
        <div className="space-y-6">
          {/* Datos recuperados automáticamente del reporte inicial */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-rose-500" />
                  Datos Recuperados Automáticamente del Reporte Inicial
                </h3>
                <p className="text-xs text-slate-500">
                  Información sincronizada desde Reportes / FURAT sin volver a solicitar datos existentes.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Fuente: Reporte Inicial
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <span className="text-slate-400 block">Trabajador y Cargo</span>
                <strong className="text-slate-900 dark:text-white">
                  {selectedEvent.workerName || 'Por seleccionar'} • {selectedEvent.position || 'Cargo'}
                </strong>
                <span className="text-slate-500 block mt-0.5">Doc: {selectedEvent.documentNumber || 'N/D'}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <span className="text-slate-400 block">Fecha, Hora y Lugar</span>
                <strong className="text-slate-900 dark:text-white">
                  {selectedEvent.eventDate} {selectedEvent.furatDetails?.eventDateTime ? `• ${selectedEvent.furatDetails.eventDateTime}` : ''}
                </strong>
                <span className="text-slate-500 block mt-0.5">
                  {selectedEvent.furatDetails?.areaName || selectedEvent.area} ({selectedEvent.siteName || 'Sede Principal'})
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <span className="text-slate-400 block">Tipo, Agente y Lesión</span>
                <strong className="text-slate-900 dark:text-white">
                  {selectedEvent.eventType} ({selectedEvent.severity})
                </strong>
                <span className="text-slate-500 block mt-0.5">
                  {selectedEvent.furatDetails?.accidentAgent || 'Agente por precisar'} — {selectedEvent.furatDetails?.bodyPartAffected || 'Lesión reportada'}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs space-y-1">
              <span className="font-bold text-slate-700 dark:text-slate-300 block">
                Actividad realizada y descripción inicial del reporte:
              </span>
              <p className="text-slate-600 dark:text-slate-300">
                <strong>Actividad:</strong> {selectedEvent.furatDetails?.activityBeingPerformed || 'Operación habitual'} —{' '}
                {selectedEvent.furatDetails?.eventNarrative || 'Sin relato inicial registrado.'}
              </p>
            </div>
          </div>

          {/* Equipo Investigador Res. 1401/2007 */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-500" />
              Equipo Investigador (Resolución 1401 de 2007)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Líder SG-SST / Investigador *</label>
                <MasterWorkerDropdown
                  value={inv?.team?.sstLeader?.name || defaultSstLeader || ''}
                  onChange={name =>
                    patchInvestigation(curr => ({
                      ...curr,
                      leadInvestigator: name,
                      team: { ...curr.team, sstLeader: { ...curr.team.sstLeader, name } }
                    }))
                  }
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Jefe Inmediato *</label>
                <MasterWorkerDropdown
                  value={inv?.team?.immediateSupervisor?.name || defaultSupervisor || ''}
                  onChange={name =>
                    patchInvestigation(curr => ({
                      ...curr,
                      team: { ...curr.team, immediateSupervisor: { ...curr.team.immediateSupervisor, name } }
                    }))
                  }
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Representante COPASST *</label>
                <MasterWorkerDropdown
                  value={inv?.team?.copasstRepresentative?.name || defaultCopasstRep || ''}
                  onChange={name =>
                    patchInvestigation(curr => ({
                      ...curr,
                      team: { ...curr.team, copasstRepresentative: { ...curr.team.copasstRepresentative, name } }
                    }))
                  }
                />
              </div>
            </div>
          </div>

          {/* Evidencias */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-emerald-500" />
              Evidencias Fotográficas, Documentales e Inspecciones
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <select
                value={newEvidenceType}
                onChange={e => setNewEvidenceType(e.target.value as InvestigationEvidenceItem['type'])}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="FOTOGRAFIA">Fotografía</option>
                <option value="DOCUMENTO_PDF">Documento / Registro</option>
                <option value="INSPECCION">Inspección</option>
                <option value="TESTIMONIO">Soporte Testimonio</option>
                <option value="OTRO">Otra evidencia</option>
              </select>
              <input
                type="text"
                value={newEvidenceSource}
                onChange={e => setNewEvidenceSource(e.target.value)}
                placeholder="Fuente (ej. Inspección de área)"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <input
                type="text"
                value={newEvidenceNotes}
                onChange={e => setNewEvidenceNotes(e.target.value)}
                placeholder="Descripción y relación con el evento"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <div>
                <input ref={evidenceFileRef} type="file" onChange={handleUploadEvidence} className="hidden" />
                <button
                  type="button"
                  onClick={() => evidenceFileRef.current?.click()}
                  className="w-full px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" /> Adjuntar Archivo
                </button>
              </div>
            </div>

            {(inv?.evidences || []).length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(inv?.evidences || []).map(ev => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="font-bold text-slate-900 dark:text-white">{ev.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {ev.type} • {ev.uploadedAt} • Fuente: {ev.uploadedBy}
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">{ev.notes}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {ev.url && ev.url !== '#' && (
                        <a
                          href={ev.url}
                          download={ev.name}
                          className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sky-600"
                          title="Descargar"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          patchInvestigation(curr => ({
                            ...curr,
                            evidences: (curr.evidences || []).filter(x => x.id !== ev.id)
                          }))
                        }
                        className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-rose-600"
                        title="Eliminar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Integración Inteligente AGAE (8 módulos) */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-500" />
                  Consulta Inteligente de Antecedentes en Módulos AGAE
                </h3>
                <p className="text-xs text-slate-500">
                  Consulta automática en Trabajadores, IPERV, Activos/Mantenimiento, EPP, Procedimientos, Inspecciones, Capacitación y ACPM (solo fuente de consulta, sin duplicar registros).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {antecedents.map(ant => (
                <div
                  key={ant.id}
                  className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                    ant.isAlertOrGap
                      ? 'border-amber-200 bg-amber-50/50 dark:bg-amber-950/20'
                      : 'border-slate-200 bg-slate-50/60 dark:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-indigo-700 dark:text-indigo-400">{ant.moduleLabel}</span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200">
                      {ant.code}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white">{ant.title}</div>
                  <p className="text-slate-600 dark:text-slate-300">{ant.summary}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setStage(2)}
              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              Continuar a Etapa 2: Entrevista IA <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ETAPA 2: ENTREVISTA INTELIGENTE POR VOZ Y RECONSTRUCCIÓN ÚNICA */}
      {/* =================================================================== */}
      {stage === 2 && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Mic className="w-4 h-4 text-rose-500" />
                  Entrevista Asistida por IA con Reconocimiento de Voz
                </h3>
                <p className="text-xs text-slate-500">
                  La IA formula preguntas una por una. Puede entrevistar por separado al accidentado, testigos u otros participantes y editar la transcripción antes de validar.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <select
                  value={participantRole}
                  onChange={e => setParticipantRole(e.target.value as typeof participantRole)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
                >
                  <option value="ACCIDENTADO">Accidentado</option>
                  <option value="TESTIGO">Testigo</option>
                  <option value="JEFE_INMEDIATO">Jefe Inmediato</option>
                  <option value="OTRO">Otro participante</option>
                </select>
                <input
                  type="text"
                  value={participantName}
                  onChange={e => setParticipantName(e.target.value)}
                  placeholder="Nombre del entrevistado"
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
            </div>

            {/* Selector de pregunta paso a paso */}
            <div className="flex flex-wrap gap-1.5">
              {adaptiveQuestions.map((q, idx) => {
                const answeredCount = entries.filter(e => e.dimension === q.dimension).length;
                return (
                  <button
                    key={q.dimension}
                    type="button"
                    onClick={() => {
                      setQuestionIndex(idx);
                      setFollowUpPrompt('');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      questionIndex === idx
                        ? 'bg-rose-600 text-white border-rose-600'
                        : answeredCount > 0
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    P{q.stepNumber}. {q.dimensionLabel} {answeredCount > 0 ? `(${answeredCount})` : ''}
                  </button>
                );
              })}
            </div>

            {currentQuestionSpec && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="text-[11px] text-indigo-700 dark:text-indigo-300 font-semibold">
                  Dato previo en AGAE: {currentQuestionSpec.knownDataFromAgae}
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {followUpPrompt ? `Pregunta complementaria IA: ${followUpPrompt}` : currentQuestionSpec.question}
                </div>

                {/* Controles visibles de voz y audio opcional */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {voiceState !== 'RECORDING' ? (
                      <button
                        type="button"
                        onClick={handleStartVoiceInterview}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5" /> {voiceState === 'PAUSED' ? 'Reanudar Voz' : 'Iniciar Voz'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handlePauseVoiceInterview}
                        className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Pause className="w-3.5 h-3.5" /> Pausar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={stopVoiceAndAudio}
                      disabled={voiceState === 'IDLE'}
                      className="px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Square className="w-3.5 h-3.5" /> Finalizar
                    </button>
                    <button
                      type="button"
                      onClick={handleCheckFollowUpWithAi}
                      disabled={isAnalyzingFollowUp}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {isAnalyzingFollowUp ? 'Analizando...' : 'Verificar con IA si falta información'}
                    </button>
                  </div>

                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={audioAuthorized}
                      onChange={e => setAudioAuthorized(e.target.checked)}
                    />
                    <Lock className="w-3 h-3 text-amber-600" />
                    Autoriza grabación de audio (evidencia restringida)
                  </label>
                </div>

                {recordedAudioUrl && (
                  <div className="flex items-center gap-2 pt-1">
                    <Volume2 className="w-4 h-4 text-emerald-600" />
                    <audio controls src={recordedAudioUrl} className="h-8" />
                  </div>
                )}

                <textarea
                  rows={4}
                  value={draftTranscript}
                  onChange={e => setDraftTranscript(e.target.value)}
                  placeholder={currentQuestionSpec.placeholder}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100"
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <select
                    value={draftClassification}
                    onChange={e => setDraftClassification(e.target.value as AtelInterviewFactClassification)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                  >
                    {CLASSIFICATION_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={draftSource}
                    onChange={e => setDraftSource(e.target.value)}
                    placeholder={`Fuente (ej. Declaración ${participantRole})`}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveInterviewEntry(true)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" /> Validar y Guardar Respuesta
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Reconstrucción Cronológica Única */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Reconstrucción Cronológica Única de los Hechos
                </h3>
                <p className="text-xs text-slate-500">
                  Consolida reporte inicial, entrevistas y evidencias manteniendo la fuente y clasificación de cada dato.
                </p>
              </div>
              <button
                type="button"
                onClick={handleValidateReconstruction}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                {inv?.aiInterviewSession?.reconstructionValidated ? 'Reconstrucción Validada' : 'Validar Reconstrucción'}
              </button>
            </div>

            {(qualityReport.contradictions.length > 0 || qualityReport.missingInfo.length > 0) && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                {qualityReport.contradictions.map((c, i) => (
                  <div key={i}>• {c}</div>
                ))}
                {qualityReport.missingInfo.slice(0, 3).map((m, i) => (
                  <div key={`m-${i}`}>• {m}</div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              {reconstruction.items.map(item => {
                const cls = CLASSIFICATION_OPTIONS.find(c => c.value === item.classification) || CLASSIFICATION_OPTIONS[1];
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 text-xs space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {item.order}. {item.timeOrPhase}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cls.badge}`}>
                        {cls.label}
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-200">{item.description}</p>
                    <div className="text-[11px] text-slate-500">Fuente: {item.informationSource}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStage(1)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" /> Etapa 1
            </button>
            <button
              type="button"
              onClick={() => setStage(3)}
              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              Continuar a Etapa 3: Análisis de Causas <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ETAPA 3: ANÁLISIS DE CAUSAS (INMEDIATAS, BÁSICAS Y 5 PORQUÉS) */}
      {/* =================================================================== */}
      {stage === 3 && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <GitCommit className="w-4 h-4 text-rose-500" />
                  Análisis Causal: Causas Inmediatas, Básicas y 5 Porqués
                </h3>
                <p className="text-xs text-slate-500">
                  La IA sugiere causas posibles basadas en hechos y evidencias disponibles. El equipo investigador acepta, edita o descarta cada sugerencia.
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateCausesWithAi}
                disabled={isGeneratingCauses}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-4 h-4" />
                {isGeneratingCauses ? 'Analizando expediente...' : 'Sugerir Causas y 5 Porqués con IA'}
              </button>
            </div>

            {/* Sugerencias IA por revisar */}
            {(inv?.causalSuggestions || []).filter(s => s.status === 'PROPUESTA').length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  Sugerencias propuestas por IA (pendientes de validación profesional):
                </div>
                {(inv?.causalSuggestions || [])
                  .filter(s => s.status === 'PROPUESTA')
                  .map(sug => (
                    <div
                      key={sug.id}
                      className="p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/40 dark:bg-indigo-950/20 text-xs space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-indigo-800 dark:text-indigo-300">
                          {sug.category.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[11px] text-slate-500">Evidencia: {sug.linkedEvidence}</span>
                      </div>
                      {editingSugId === sug.id ? (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={editingSugText}
                            onChange={e => setEditingSugText(e.target.value)}
                            className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white dark:bg-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => handleAcceptCauseSuggestion(sug.id, editingSugText)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold"
                          >
                            Guardar
                          </button>
                        </div>
                      ) : (
                        <p className="font-semibold text-slate-900 dark:text-white">{sug.description}</p>
                      )}
                      <p className="text-slate-600 dark:text-slate-300">Justificación: {sug.justification}</p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleAcceptCauseSuggestion(sug.id)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" /> Aceptar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSugId(sug.id);
                            setEditingSugText(sug.description);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-white font-bold inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" /> Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDiscardCauseSuggestion(sug.id)}
                          className="px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold inline-flex items-center gap-1"
                        >
                          <X className="w-3 h-3" /> Descartar
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {/* Causas Inmediatas & Básicas Validadas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {[
                { key: 'unsafeActs' as const, title: 'Causas Inmediatas — Actos Subestándar', items: inv?.immediateCauses?.unsafeActs || [] },
                { key: 'unsafeConditions' as const, title: 'Causas Inmediatas — Condiciones Subestándar', items: inv?.immediateCauses?.unsafeConditions || [] },
                { key: 'personalFactors' as const, title: 'Causas Básicas — Factores Personales', items: inv?.basicCauses?.personalFactors || [] },
                { key: 'jobFactors' as const, title: 'Causas Básicas — Factores del Trabajo', items: inv?.basicCauses?.jobFactors || [] }
              ].map(group => (
                <div key={group.key} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="font-bold text-slate-900 dark:text-white">{group.title}</div>
                  {group.items.length === 0 ? (
                    <p className="text-slate-400">Sin causas validadas en esta categoría.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {group.items.map((c, idx) => (
                        <li key={idx} className="flex items-start justify-between gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                          <span>{c}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveValidatedCause(group.key, idx)}
                            className="text-rose-500 hover:text-rose-700 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            {/* Agregar causa manual */}
            <div className="flex flex-col sm:flex-row gap-2 text-xs">
              <select
                value={newCauseCat}
                onChange={e => setNewCauseCat(e.target.value as typeof newCauseCat)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="ACTO_SUBESTANDAR">Acto Subestándar</option>
                <option value="CONDICION_SUBESTANDAR">Condición Subestándar</option>
                <option value="FACTOR_PERSONAL">Factor Personal</option>
                <option value="FACTOR_TRABAJO">Factor del Trabajo</option>
              </select>
              <input
                type="text"
                value={newCauseText}
                onChange={e => setNewCauseText(e.target.value)}
                placeholder="Agregar causa validada manualmente..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <button
                type="button"
                onClick={handleAddManualCause}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold inline-flex items-center gap-1"
              >
                <PlusCircle className="w-3.5 h-3.5" /> Agregar Causa
              </button>
            </div>

            {/* Metodología 5 Porqués únicamente */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="text-xs font-black text-slate-900 dark:text-white">
                Metodología de los 5 Porqués
              </div>
              {(inv?.whysAnalysis || [
                { question: '1. ¿Por qué ocurrió el evento?', answer: '' },
                { question: '2. ¿Por qué se presentó esa condición o maniobra?', answer: '' },
                { question: '3. ¿Por qué no funcionaron las barreras preventivas?', answer: '' },
                { question: '4. ¿Por qué no se detectó previamente en el SG-SST?', answer: '' },
                { question: '5. ¿Por qué (Causa Raíz Sistémica)?', answer: '' }
              ]).map((w, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-3 gap-2 items-center text-xs">
                  <div className="font-semibold text-slate-700 dark:text-slate-300">{w.question}</div>
                  <input
                    type="text"
                    value={w.answer}
                    onChange={e => {
                      const val = e.target.value;
                      patchInvestigation(curr => {
                        const list = [...(curr.whysAnalysis || [])];
                        while (list.length <= idx) {
                          list.push({ question: `${list.length + 1}. ¿Por qué?`, answer: '' });
                        }
                        list[idx] = { ...list[idx], answer: val };
                        return { ...curr, whysAnalysis: list };
                      });
                    }}
                    placeholder="Respuesta técnica basada en hechos y evidencias..."
                    className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStage(2)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" /> Etapa 2
            </button>
            <button
              type="button"
              onClick={() => setStage(4)}
              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              Continuar a Etapa 4: Medidas e Intervención <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ETAPA 4: MEDIDAS DE INTERVENCIÓN Y SEGUIMIENTO (ACPM) */}
      {/* =================================================================== */}
      {stage === 4 && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-500" />
                Medidas de Intervención (Jerarquía de Controles) y Vínculo ACPM
              </h3>
              <p className="text-xs text-slate-500">
                Formule medidas relacionadas con las causas validadas y cree la acción directamente en el módulo ACPM sin duplicar registros.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Jerarquía de control</label>
                <select
                  value={mHierarchy}
                  onChange={e => setMHierarchy(e.target.value as InvestigationActionItem['hierarchyLevel'])}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {HIERARCHY_OPTIONS.map(h => (
                    <option key={h.value} value={h.value}>
                      {h.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Causa relacionada</label>
                <select
                  value={mCause}
                  onChange={e => setMCause(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="">Seleccionar causa validada...</option>
                  {allValidatedCauses.map((c, i) => (
                    <option key={i} value={c}>
                      {c.slice(0, 80)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Responsable</label>
                <MasterWorkerDropdown value={mResp} onChange={setMResp} />
              </div>
              <div className="md:col-span-2">
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Acción concreta *</label>
                <input
                  type="text"
                  value={mDesc}
                  onChange={e => setMDesc(e.target.value)}
                  placeholder="Ej. Instalar guarda fija interbloqueada en rodillos de laminadora..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Fecha cumplimiento</label>
                <input
                  type="date"
                  value={mDate}
                  onChange={e => setMDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Recursos</label>
                <input
                  type="text"
                  value={mResources}
                  onChange={e => setMResources(e.target.value)}
                  placeholder="Presupuesto / Mantenimiento / SST"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div className="md:col-span-2">
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Evidencia esperada</label>
                <input
                  type="text"
                  value={mEvidenceNote}
                  onChange={e => setMEvidenceNote(e.target.value)}
                  placeholder="Registro fotográfico, acta de entrega o inspección verificada"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div className="md:col-span-3 flex flex-wrap justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleAddInterventionMeasure(false)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-bold"
                >
                  Guardar solo en expediente
                </button>
                <button
                  type="button"
                  onClick={() => handleAddInterventionMeasure(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5"
                >
                  <Link2 className="w-3.5 h-3.5" /> Crear acción ACPM vinculada
                </button>
              </div>
            </div>

            {/* Lista de medidas */}
            <div className="space-y-2.5">
              {(inv?.actionPlan || []).map(act => (
                <div
                  key={act.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold text-[10px]">
                        {HIERARCHY_OPTIONS.find(h => h.value === act.hierarchyLevel)?.label || act.hierarchyLevel}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                        {act.status}
                      </span>
                      {act.linkedAcpmCode && (
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                          ACPM Vinculada: {act.linkedAcpmCode}
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white">{act.measureDescription}</div>
                    <div className="text-slate-500">
                      Causa: {act.relatedCause || 'Causa raíz'} • Responsable: <strong>{act.responsibleName}</strong> • Límite:{' '}
                      <strong>{act.targetDate}</strong> • Recursos: {act.resources || 'SST'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!act.linkedAcpmCode && (
                      <button
                        type="button"
                        onClick={() => handleLinkExistingMeasureToAcpm(act)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1"
                      >
                        <Link2 className="w-3 h-3" /> Crear acción ACPM vinculada
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        patchInvestigation(curr => ({
                          ...curr,
                          actionPlan: curr.actionPlan.map(item =>
                            item.id === act.id
                              ? {
                                  ...item,
                                  status: item.status === 'VERIFICADO' ? 'IMPLEMENTADO' : 'VERIFICADO',
                                  effectivenessVerified: item.status !== 'VERIFICADO'
                                }
                              : item
                          )
                        }))
                      }
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white dark:bg-slate-900 font-semibold"
                    >
                      {act.effectivenessVerified ? 'Eficacia Verificada' : 'Verificar Eficacia'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStage(3)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" /> Etapa 3
            </button>
            <button
              type="button"
              onClick={() => setStage(5)}
              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              Continuar a Etapa 5: Validación y Cierre <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ETAPA 5: VALIDACIÓN, INFORME Y CIERRE */}
      {/* =================================================================== */}
      {stage === 5 && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-rose-500" />
              Consolidación Final, Lecciones Aprendidas y Validación
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Conclusiones de la investigación *
                </label>
                <textarea
                  rows={4}
                  value={inv?.conclusions ?? inv?.rootCauseSummary ?? ''}
                  onChange={e => patchInvestigation(curr => ({ ...curr, conclusions: e.target.value }))}
                  placeholder="Conclusiones técnicas sustentadas en los hechos y causas validadas..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Lecciones aprendidas y compromiso del trabajador *
                </label>
                <textarea
                  rows={4}
                  value={inv?.workerLearnedLesson?.description || ''}
                  onChange={e =>
                    patchInvestigation(curr => ({
                      ...curr,
                      workerLearnedLesson: {
                        ...curr.workerLearnedLesson,
                        description: e.target.value
                      }
                    }))
                  }
                  placeholder="Lección aprendida para divulgar al personal del área..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Participación del trabajador
                </label>
                <input
                  type="text"
                  value={inv?.workerParticipationNote || ''}
                  onChange={e => patchInvestigation(curr => ({ ...curr, workerParticipationNote: e.target.value }))}
                  placeholder="Registro de participación activa del trabajador en la investigación"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Evidencia de socialización
                </label>
                <div className="flex items-center gap-2">
                  <input
                    ref={socializationInputRef}
                    type="file"
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        patchInvestigation(curr => ({
                          ...curr,
                          socializationEvidenceName: file.name,
                          socializationEvidenceUrl: String(reader.result || '')
                        }));
                        showNotification('Evidencia de socialización adjuntada', 'success');
                      };
                      reader.readAsDataURL(file);
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => socializationInputRef.current?.click()}
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 font-semibold inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {inv?.socializationEvidenceName || 'Adjuntar acta de socialización'}
                  </button>
                </div>
              </div>
            </div>

            {/* Firmas requeridas (Tablero Digital y/o Imprimir para Firmar) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-2">
              {[
                { key: 'sstLeader' as const, label: 'Líder SG-SST / Investigador' },
                { key: 'immediateSupervisor' as const, label: 'Jefe Inmediato' },
                { key: 'copasstRepresentative' as const, label: 'Representante COPASST' }
              ].map(sig => {
                const member = inv?.team?.[sig.key];
                const hasDigitalSig = Boolean(member?.signatureDataUrl);
                return (
                  <div key={sig.key} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5 bg-white">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{sig.label}</div>
                      <div className="text-slate-600 font-medium">{member?.name || 'Por asignar en Etapa 1'}</div>
                      {member?.documentNumber && (
                        <div className="text-[10px] text-slate-400">C.C. {member.documentNumber}</div>
                      )}
                    </div>

                    {hasDigitalSig && (
                      <div className="p-2 rounded-lg border border-emerald-200 bg-emerald-50/40 flex flex-col items-center gap-1">
                        <img
                          src={member?.signatureDataUrl}
                          alt={`Firma ${member?.name || sig.label}`}
                          className="h-12 object-contain bg-white rounded border border-slate-200 px-2"
                        />
                        <span className="text-[10px] font-bold text-emerald-700">
                          Firmado en tablero ({member?.signedAt})
                        </span>
                      </div>
                    )}

                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => openAtelSignaturePad(sig.key, sig.label)}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>{hasDigitalSig ? 'Repetir Firma en Tablero' : 'Firmar en Tablero Digital'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          patchInvestigation(curr => ({
                            ...curr,
                            team: {
                              ...curr.team,
                              [sig.key]: {
                                ...curr.team[sig.key],
                                signatureDataUrl: undefined,
                                signatureMode: 'PHYSICAL_PRINT',
                                signatureSigned: false,
                                signedAt: undefined
                              }
                            }
                          }));
                          showNotification(`${sig.label}: espacio dejado listo al final del PDF para imprimir y firmar.`, 'info');
                        }}
                        className={`w-full py-1.5 px-2.5 rounded-lg font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                          member?.signatureMode === 'PHYSICAL_PRINT' && !hasDigitalSig
                            ? 'bg-amber-50 border-amber-300 text-amber-800'
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Dejar para Imprimir y Firmar</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Lista de chequeo obligatoria para cierre */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="text-xs font-black text-slate-900 dark:text-white">
                Requisitos Obligatorios para Cierre del Expediente (La IA no sustituye la validación profesional)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                {closureChecks.map((chk, i) => (
                  <div key={i} className={`flex items-center gap-1.5 ${chk.ok ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {chk.ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
                    <span>{chk.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStage(4)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Etapa 4
              </button>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleGeneratePdfPreview}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Eye className="w-4 h-4" /> Vista Previa Informe PDF
                </button>
                <button
                  type="button"
                  onClick={handleFinalizeAndClose}
                  disabled={!canCloseInvestigation}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Cerrar Investigación Oficialmente
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tablero Digital de Firma para Equipo Investigador */}
      {signingMemberModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-xl overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <PenTool className="w-4 h-4 text-emerald-600" />
                  <span>Tablero Digital de Firma — {signingMemberModal.label}</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Firmante: {inv?.team?.[signingMemberModal.key]?.name || 'Por asignar'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSigningMemberModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">Firme con el mouse, dedo o lápiz digital:</span>
                <button
                  type="button"
                  onClick={clearAtelSigCanvas}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Limpiar
                </button>
              </div>

              <div className="border-2 border-dashed border-slate-300 rounded-xl overflow-hidden bg-white touch-none">
                <canvas
                  ref={atelSigCanvasRef}
                  width={560}
                  height={180}
                  onPointerDown={handleAtelSigDown}
                  onPointerMove={handleAtelSigMove}
                  onPointerUp={handleAtelSigUp}
                  onPointerCancel={handleAtelSigUp}
                  className="w-full h-44 cursor-crosshair block"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSigningMemberModal(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!atelSigHasStroke}
                  onClick={handleConfirmAtelDigitalSignature}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" /> Guardar Firma en Investigación
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Vista Previa PDF */}
      {pdfPreviewUri && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="text-sm font-black text-slate-900 dark:text-white">
                Vista Previa Oficial — {pdfFileName}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadOfficialPdf}
                  className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <FileDown className="w-3.5 h-3.5" /> Descargar PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPdfPreviewUri(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe title="Vista previa PDF ATEL" src={pdfPreviewUri} className="w-full flex-1 bg-slate-100" />
          </div>
        </div>
      )}
    </div>
  );
};
