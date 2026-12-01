'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useApp } from '@/lib/store';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  MessageSquareShare,
  QrCode,
  Share2,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Printer,
  Download,
  Search,
  Filter,
  Plus,
  ChevronRight,
  ShieldAlert,
  Building2,
  Sparkles,
  Eye,
  Edit3,
  Trash2,
  RefreshCw,
  Check,
  X,
  FileCheck,
  Award,
  ArrowRight,
  BookmarkCheck,
  FileSpreadsheet,
  AlertCircle,
  Phone,
  Mail,
  ExternalLink,
  Copy,
  Smartphone,
  Send,
  Camera,
  Paperclip,
  ShieldCheck,
  Layers,
  Activity,
  BarChart3,
  Users,
  Radio,
  SlidersHorizontal,
  ChevronDown,
  Info
} from 'lucide-react';
import {
  CommunicationMatrixItem,
  CommunicationStakeholder,
  CommunicationChannel,
  SstQrReport,
  CommunicationProcedureSection,
  CommunicationEffectivenessEvaluation,
  QrReportType,
  QrReportPriority,
  QrReportStatus,
  CommunicationType,
  CommunicationFrequency,
  CommunicationStatus
} from '@/types/communication';
import { calculateCommunicationMetrics } from '@/lib/communication-mock';
import { CompanyDocumentLogo } from '@/components/common/CompanyDocumentLogo';
import QRCode from 'qrcode';
import {
  SurveyQuestionItem,
  WorkerSurveyAnswerItem,
  DEFAULT_SURVEY_QUESTIONS,
  INITIAL_DEMO_SURVEY_RESPONSES,
  pushSurveyResponseToServer,
  syncSurveysWithServer,
  clearSurveyResponsesOnServer,
  saveLocalSurveyResponses,
  saveLocalSurveyQuestions,
  getStoredSurveyResponses,
  getStoredSurveyQuestions
} from '@/lib/survey-storage';

interface CommunicationModuleProps {
  initialSubTab?: 'MATRIX' | 'PROCEDURE' | 'EFFECTIVENESS';
  onNavigateToTab?: (tab: string) => void;
}

export const CommunicationModule: React.FC<CommunicationModuleProps> = ({
  initialSubTab = 'MATRIX',
  onNavigateToTab
}) => {
  const {
    organization,
    workers,
    acpmActions,
    communicationState,
    addCommunicationItem,
    updateCommunicationItem,
    deleteCommunicationItem,
    addCommunicationStakeholder,
    updateCommunicationStakeholder,
    addCommunicationChannel,
    updateCommunicationChannel,
    createQrReport,
    updateQrReport,
    addQrReportInternalNote,
    generateAcpmFromQrReport,
    updateCommunicationProcedureSection,
    resetCommunicationProcedureSectionToDefault,
    approveCommunicationProcedure,
    addCommunicationEffectivenessEvaluation,
    registerCommunicationInRepository,
    showNotification
  } = useApp();

  // Navigation Subtabs
  // Subpestañas del Estándar 2.5.1 (Solo Matriz, Procedimiento y Evaluación de Eficacia)
  const [activeSubTab, setActiveSubTab] = useState<'MATRIX' | 'PROCEDURE' | 'EFFECTIVENESS'>(
    initialSubTab === 'MATRIX' || initialSubTab === 'PROCEDURE' || initialSubTab === 'EFFECTIVENESS' ? initialSubTab : 'MATRIX'
  );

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
        if (data.code === 'PR-SGSST-COM-003' || (data.sstSub === 'COMMUNICATION' && data.subView === 'PROCEDURE')) {
          setActiveSubTab('PROCEDURE');
        } else if (data.sstSub === 'COMMUNICATION' && data.subView === 'MATRIX') {
          setActiveSubTab('MATRIX');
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


  // =========================================================================
  // ESTADO Y LÓGICA DE ENCUESTA BREVE Y FICHA CONSOLIDADA DE EFICACIA (2.5.1)
  // =========================================================================
  const [surveyQuestions, setSurveyQuestions] = useState<SurveyQuestionItem[]>(() => {
    return getStoredSurveyQuestions();
  });

  const [surveyResponses, setSurveyResponses] = useState<WorkerSurveyAnswerItem[]>(() => {
    if (typeof window !== 'undefined') {
      const stored = getStoredSurveyResponses();
      if (stored.length > 0) return stored;
      // Presembrar muestra inicial en localStorage para coherencia inmediata
      saveLocalSurveyResponses(INITIAL_DEMO_SURVEY_RESPONSES);
    }
    return INITIAL_DEMO_SURVEY_RESPONSES;
  });

  const [isSurveyConfigModalOpen, setIsSurveyConfigModalOpen] = useState(false);
  const [isWorkerSurveyModalOpen, setIsWorkerSurveyModalOpen] = useState(false);
  const [isQrPosterModalOpen, setIsQrPosterModalOpen] = useState(false);
  const [isShareSurveyModalOpen, setIsShareSurveyModalOpen] = useState(false);
  const [surveyLinkCopied, setSurveyLinkCopied] = useState(false);
  const [showAllSurveyResponses, setShowAllSurveyResponses] = useState(false);

  // Estado de Sincronización en Tiempo Real de Encuestas
  const [isSyncingSurveys, setIsSyncingSurveys] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [surveyQrCodeUrl, setSurveyQrCodeUrl] = useState<string>('');

  // Generar código QR escaneable real para la encuesta pública
  useEffect(() => {
    const surveyUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/encuesta-eficacia`
      : 'https://agaesolutions.com/encuesta-eficacia';

    QRCode.toDataURL(surveyUrl, {
      width: 280,
      margin: 2,
      color: {
        dark: '#0f766e', // teal-700 institucional
        light: '#ffffff'
      }
    })
      .then(url => setSurveyQrCodeUrl(url))
      .catch(err => console.warn('Error generando QR de encuesta:', err));
  }, []);

  // Función para sincronizar encuestas del servidor y cloud relay
  const handleSyncSurveys = async (showToast = true) => {
    setIsSyncingSurveys(true);
    try {
      const res = await syncSurveysWithServer();
      if (res.updated) {
        setSurveyResponses(res.responses);
        if (showToast) showNotification(`✓ Se sincronizaron ${res.total} respuestas de encuestas en tiempo real`, 'success');
      } else {
        const stored = getStoredSurveyResponses();
        setSurveyResponses(stored);
        if (showToast) showNotification(`Consolidado sincronizado (${stored.length} respuestas registradas)`, 'info');
      }
      setLastSyncTime(new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (e) {
      if (showToast) showNotification('No se pudo contactar el servidor remoto', 'warning');
    } finally {
      setIsSyncingSurveys(false);
    }
  };

  // Escuchar respuestas de trabajadores enviadas desde la página pública /encuesta-eficacia o celular
  useEffect(() => {
    // Sincronizar inmediatamente al montar
    handleSyncSurveys(false);

    const handleSurveyUpdate = () => {
      const stored = getStoredSurveyResponses();
      setSurveyResponses(stored);
    };

    window.addEventListener('agae-survey-submitted', handleSurveyUpdate);
    window.addEventListener('agae-survey-updated', handleSurveyUpdate);
    window.addEventListener('storage', handleSurveyUpdate);

    // Polling ligero automático cada 8 segundos mientras está en la subpestaña de Eficacia
    const interval = setInterval(() => {
      if (activeSubTab === 'EFFECTIVENESS') {
        syncSurveysWithServer().then(res => {
          if (res.updated) {
            setSurveyResponses(res.responses);
            setLastSyncTime(new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
            showNotification(`¡Nueva encuesta recibida! Se actualizó el consolidado de eficacia.`, 'success');
          }
        }).catch(() => {});
      }
    }, 8000);

    return () => {
      window.removeEventListener('agae-survey-submitted', handleSurveyUpdate);
      window.removeEventListener('agae-survey-updated', handleSurveyUpdate);
      window.removeEventListener('storage', handleSurveyUpdate);
      clearInterval(interval);
    };
  }, [activeSubTab]);

  const handleAddQuestion = () => {
    const nextNum = surveyQuestions.length + 1;
    const newQ: SurveyQuestionItem = {
      id: `Q${Date.now()}`,
      number: nextNum,
      text: 'Nueva pregunta para evaluar la claridad y efectividad de los canales de SST...',
      dimension: 'Canales de Información y Consulta'
    };
    const updated = [...surveyQuestions, newQ];
    setSurveyQuestions(updated);
    saveLocalSurveyQuestions(updated);
    showNotification('Nueva pregunta agregada a la encuesta', 'info');
  };

  const handleDeleteQuestion = (id: string) => {
    if (surveyQuestions.length <= 1) {
      showNotification('Debe haber al menos 1 pregunta en la encuesta', 'warning');
      return;
    }
    const updated = surveyQuestions.filter(q => q.id !== id).map((q, idx) => ({ ...q, number: idx + 1 }));
    setSurveyQuestions(updated);
    saveLocalSurveyQuestions(updated);
    showNotification('Pregunta eliminada de la encuesta', 'info');
  };

  const handleDeleteSurveyResponse = (respId: string) => {
    const updated = surveyResponses.filter(r => r.id !== respId);
    setSurveyResponses(updated);
    saveLocalSurveyResponses(updated);
    showNotification('Respuesta de trabajador eliminada del consolidado', 'info');
  };

  const handleResetSurveyResponses = () => {
    if (confirm('¿Desea restablecer las respuestas de la encuesta a la muestra de demostración (6 trabajadores)?')) {
      setSurveyResponses(INITIAL_DEMO_SURVEY_RESPONSES);
      saveLocalSurveyResponses(INITIAL_DEMO_SURVEY_RESPONSES);
      showNotification('Muestra de prueba restablecida con éxito', 'info');
    }
  };

  const handleClearDemoResponses = async () => {
    if (confirm('¿Desea limpiar las respuestas de prueba para comenzar a recibir únicamente encuestas reales de sus trabajadores?')) {
      await clearSurveyResponsesOnServer();
      setSurveyResponses([]);
      showNotification('Muestra de prueba eliminada. Ahora el cuadro se alimentará con las encuestas reales.', 'info');
    }
  };

  // Formulario rápido para el trabajador (Solo CC y Nombre)
  const [workerDocInput, setWorkerDocInput] = useState('');
  const [workerNameInput, setWorkerNameInput] = useState('');
  const [workerAnswersInput, setWorkerAnswersInput] = useState<Record<string, 'SI' | 'PARCIAL' | 'NO'>>({
    Q1: 'SI',
    Q2: 'SI',
    Q3: 'SI',
    Q4: 'SI',
    Q5: 'SI'
  });

  // Autocompletar nombre si la cédula coincide con la base de trabajadores
  const handleWorkerDocChange = (doc: string) => {
    setWorkerDocInput(doc);
    if (!doc.trim()) return;
    const match = workers.find(w => w.docNumber === doc.trim() || w.id === doc.trim());
    if (match) {
      setWorkerNameInput(`${match.firstName} ${match.lastName}`);
    }
  };

  // Enviar respuesta del trabajador
  const handleSubmitWorkerSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workerDocInput.trim() || !workerNameInput.trim()) {
      showNotification('Por favor ingrese su número de cédula y nombre completo', 'warning');
      return;
    }

    const newResponse: WorkerSurveyAnswerItem = {
      id: `R-${Date.now()}`,
      workerDocument: workerDocInput.trim(),
      workerName: workerNameInput.trim(),
      submittedAt: new Date().toISOString().substring(0, 10),
      answers: { ...workerAnswersInput }
    };

    const updated = [newResponse, ...surveyResponses.filter(r => r.id !== newResponse.id)];
    setSurveyResponses(updated);
    saveLocalSurveyResponses(updated);

    try {
      await pushSurveyResponseToServer(newResponse);
    } catch (err) {
      console.warn('Error al transmitir respuesta al servidor:', err);
    }

    setWorkerDocInput('');
    setWorkerNameInput('');
    setWorkerAnswersInput({ Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' });
    setIsWorkerSurveyModalOpen(false);
    showNotification('¡Encuesta registrada con éxito! El consolidado de eficacia se actualizó.', 'success');
  };

  // Cálculo consolidado de eficacia (NO saturado, cálculo transparente y resumido)
  const consolidatedMetrics = useMemo(() => {
    const total = surveyResponses.length;
    if (total === 0) {
      return {
        total: 0,
        overallScore: 0,
        dimensionStats: surveyQuestions.map(q => ({
          question: q,
          siCount: 0,
          parcialCount: 0,
          noCount: 0,
          siPct: 0,
          parcialPct: 0,
          noPct: 0,
          scorePct: 0
        })),
        levelLabel: 'Sin Datos',
        levelBadgeClass: 'bg-slate-100 text-slate-700'
      };
    }

    const dimensionStats = surveyQuestions.map(q => {
      const siCount = surveyResponses.filter(r => r.answers[q.id] === 'SI').length;
      const parcialCount = surveyResponses.filter(r => r.answers[q.id] === 'PARCIAL').length;
      const noCount = surveyResponses.filter(r => r.answers[q.id] === 'NO').length;
      const scorePct = Math.round(((siCount * 1.0 + parcialCount * 0.5) / total) * 100);
      return {
        question: q,
        siCount,
        parcialCount,
        noCount,
        siPct: Math.round((siCount / total) * 100),
        parcialPct: Math.round((parcialCount / total) * 100),
        noPct: Math.round((noCount / total) * 100),
        scorePct
      };
    });

    const overallScore = Math.round(
      dimensionStats.reduce((sum, d) => sum + d.scorePct, 0) / (dimensionStats.length || 1)
    );

    let levelLabel = 'NIVEL EFICAZ (≥ 80% • CUMPLE REQUISITO LEGAL)';
    let levelBadgeClass = 'bg-emerald-100 text-emerald-800 border-emerald-300';
    if (overallScore < 60) {
      levelLabel = 'NO EFICAZ (< 60% • REQUIERE PLAN DE ACCIÓN INMEDIATO)';
      levelBadgeClass = 'bg-rose-100 text-rose-800 border-rose-300';
    } else if (overallScore < 80) {
      levelLabel = 'ACEPTABLE (60% - 79% • REQUIERE ACCIONES PREVENTIVAS)';
      levelBadgeClass = 'bg-amber-100 text-amber-800 border-amber-300';
    }

    return {
      total,
      overallScore,
      dimensionStats,
      levelLabel,
      levelBadgeClass
    };
  }, [surveyResponses, surveyQuestions]);

  // Selected site for QR / Reports
  const [selectedSite, setSelectedSite] = useState<string>(
    organization.sites?.[0]?.name || 'Sede Principal Bogotá'
  );

  // Matrix Tab Filters
  const [matrixSearch, setMatrixSearch] = useState('');
  const [matrixTypeFilter, setMatrixTypeFilter] = useState<string>('ALL');
  const [matrixStatusFilter, setMatrixStatusFilter] = useState<string>('ALL');

  // Matrix Modals
  const [isMatrixModalOpen, setIsMatrixModalOpen] = useState(false);
  const [editingMatrixItem, setEditingMatrixItem] = useState<CommunicationMatrixItem | null>(null);
  const [matrixFormData, setMatrixFormData] = useState<Partial<CommunicationMatrixItem>>({
    type: 'INTERNA',
    frequency: 'MENSUAL',
    status: 'PROGRAMADA',
    isActive: true
  });

  // Inbox Tab Filters
  const [inboxSearch, setInboxSearch] = useState('');
  const [inboxTypeFilter, setInboxTypeFilter] = useState<string>('ALL');
  const [inboxPriorityFilter, setInboxPriorityFilter] = useState<string>('ALL');
  const [inboxStatusFilter, setInboxStatusFilter] = useState<string>('ALL');
  const [selectedReportDetail, setSelectedReportDetail] = useState<SstQrReport | null>(null);
  const [newInternalNote, setNewInternalNote] = useState('');

  const {
    defaultSstLeader,
    defaultSstLeaderNameOnly,
    defaultLegalRepNameOnly,
    sanitizeResponsible
  } = useMasterWorkerDefaults();

  // ACPM Generation Modal
  const [isAcpmModalOpen, setIsAcpmModalOpen] = useState(false);
  const [acpmReportTarget, setAcpmReportTarget] = useState<SstQrReport | null>(null);
  const [acpmFormData, setAcpmFormData] = useState({
    title: '',
    immediateAction: '',
    correctiveAction: '',
    responsibleName: defaultSstLeaderNameOnly,
    responsibleEmail: 'sst@agaesolutions.com',
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
    priority: 'ALTA' as 'ALTA' | 'MEDIA' | 'BAJA',
    rootCauses: 'Falta de inspección preventiva periódica y reporte tardío de anomalías locativas.'
  });

  // QR Simulator Public Form State
  const [simulatorReportType, setSimulatorReportType] = useState<QrReportType>('CONDICION_INSEGURA');
  const [simulatorLocation, setSimulatorLocation] = useState('');
  const [simulatorDescription, setSimulatorDescription] = useState('');
  const [simulatorImmediateAction, setSimulatorImmediateAction] = useState('');
  const [simulatorRisk, setSimulatorRisk] = useState<'ALTO' | 'MEDIO' | 'BAJO' | 'GRAVE_INMINENTE'>('ALTO');
  const [simulatorIsAnonymous, setSimulatorIsAnonymous] = useState(true);
  const [simulatorReporterName, setSimulatorReporterName] = useState('');
  const [simulatorReporterPhone, setSimulatorReporterPhone] = useState('');
  const [simulatorReporterEmail, setSimulatorReporterEmail] = useState('');
  const [simulatorPhotoUrl, setSimulatorPhotoUrl] = useState('');
  const [simulatorSuccessTicket, setSimulatorSuccessTicket] = useState<string | null>(null);

  // Procedure Tab State
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editedSectionContent, setEditedSectionContent] = useState('');
  const [approverName, setApproverName] = useState(defaultLegalRepNameOnly);

  // Effectiveness Evaluation Form State
  const [isEvalModalOpen, setIsEvalModalOpen] = useState(false);
  const [evalFormData, setEvalFormData] = useState({
    mechanismEvaluated: 'Código QR de Reportes Móviles y Carteleras Informativas',
    consultedPopulation: 'Colaboradores operativos y contratistas',
    sampleSize: 50,
    evaluationMethod: 'Encuesta breve de satisfacción y prueba práctica de escaneo móvil',
    scorePercent: 92,
    identifiedDifficulties: 'Ubicación de afiches en zonas de poca iluminación.',
    workerFeedback: 'Muy buena recepción por rapidez y anonimato.',
    opportunitiesForImprovement: 'Entregar adhesivo de QR en casilleros de colaboradores.',
    derivedActions: 'Reubicación de 3 puntos de carteleras e inclusión en inducción.',
    responsibleName: defaultSstLeaderNameOnly,
    followUpDate: new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0]
  });

  // Calculate Metrics
  const metrics = useMemo(() => {
    return calculateCommunicationMetrics(communicationState);
  }, [communicationState]);

  // Filtered Matrix Items
  const filteredMatrix = useMemo(() => {
    return communicationState.matrix.filter(item => {
      if (!item.isActive) return false;
      const matchesSearch =
        (item.topic || '').toLowerCase().includes(matrixSearch.toLowerCase()) ||
        (item.code || '').toLowerCase().includes(matrixSearch.toLowerCase()) ||
        (item.targetAudience || '').toLowerCase().includes(matrixSearch.toLowerCase()) ||
        (item.senderResponsible || '').toLowerCase().includes(matrixSearch.toLowerCase());
      const matchesType = matrixTypeFilter === 'ALL' || item.type === matrixTypeFilter;
      const matchesStatus = matrixStatusFilter === 'ALL' || item.status === matrixStatusFilter;
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [communicationState.matrix, matrixSearch, matrixTypeFilter, matrixStatusFilter]);

  // Filtered Inbox Reports
  const filteredReports = useMemo(() => {
    return communicationState.reports.filter(r => {
      const matchesSearch =
        (r.consecutive || '').toLowerCase().includes(inboxSearch.toLowerCase()) ||
        (r.description || '').toLowerCase().includes(inboxSearch.toLowerCase()) ||
        (r.location || '').toLowerCase().includes(inboxSearch.toLowerCase()) ||
        (r.reporterName && (r.reporterName || '').toLowerCase().includes(inboxSearch.toLowerCase()));
      const matchesType = inboxTypeFilter === 'ALL' || r.reportType === inboxTypeFilter;
      const matchesPriority = inboxPriorityFilter === 'ALL' || r.priority === inboxPriorityFilter;
      const matchesStatus = inboxStatusFilter === 'ALL' || r.status === inboxStatusFilter;
      return matchesSearch && matchesType && matchesPriority && matchesStatus;
    });
  }, [communicationState.reports, inboxSearch, inboxTypeFilter, inboxPriorityFilter, inboxStatusFilter]);

  // Handle Public QR Simulator Submit
  const handleSimulatorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!simulatorDescription.trim()) {
      showNotification('Por favor ingrese la descripción de la situación', 'warning');
      return;
    }

    const priority: QrReportPriority =
      simulatorRisk === 'GRAVE_INMINENTE'
        ? 'CRITICA_INMEDIATA'
        : simulatorRisk === 'ALTO'
        ? 'ALTA'
        : simulatorRisk === 'MEDIO'
        ? 'MEDIA'
        : 'BAJA';

    const newReport = createQrReport({
      companyId: organization.id,
      companyName: organization.name,
      siteId: 'site-selected',
      siteName: selectedSite,
      reportDate: new Date().toISOString().substring(0, 16).replace('T', ' '),
      reportType: simulatorReportType,
      location: simulatorLocation || 'Área general de trabajo',
      description: simulatorDescription,
      affectedPeople: 'Personal del área',
      estimatedRisk: simulatorRisk,
      immediateActionTaken: simulatorImmediateAction || undefined,
      evidencePhotoUrl: simulatorPhotoUrl || undefined,
      isAnonymous: simulatorIsAnonymous,
      reporterName: simulatorIsAnonymous ? undefined : simulatorReporterName,
      reporterPhone: simulatorIsAnonymous ? undefined : simulatorReporterPhone,
      reporterEmail: simulatorIsAnonymous ? undefined : simulatorReporterEmail,
      reporterRole: simulatorIsAnonymous ? undefined : 'Colaborador',
      priority,
      status: simulatorRisk === 'GRAVE_INMINENTE' ? 'REQUIERE_ATENCION_INMEDIATA' : 'RECIBIDO',
      assignedResponsible: defaultSstLeader,
      isGraveOrImminentRisk: simulatorRisk === 'GRAVE_INMINENTE',
      requiresImmediateCorrection: Boolean(simulatorImmediateAction),
      requiresInspection: true,
      requiresHazardMatrixReview: false,
      requiresFormalInvestigation: simulatorReportType === 'ACCIDENTE_TRABAJO' || simulatorReportType === 'INCIDENTE_TRABAJO',
      requiresAcpm: false
    });

    setSimulatorSuccessTicket(newReport.consecutive);
    // Reset form
    setSimulatorLocation('');
    setSimulatorDescription('');
    setSimulatorImmediateAction('');
    setSimulatorPhotoUrl('');
    setSimulatorReporterName('');
    setSimulatorReporterPhone('');
    setSimulatorReporterEmail('');
  };

  // Open ACPM Modal from report
  const handleOpenAcpmFromReport = (report: SstQrReport) => {
    setAcpmReportTarget(report);
    setAcpmFormData({
      title: `Tratamiento de ${report.reportType.replace('_', ' ')} en ${report.location} (Radicado ${report.consecutive})`,
      immediateAction: report.immediateActionTaken || 'Aislamiento preventivo y señalización de la zona.',
      correctiveAction: `Eliminar la causa raíz asociada a "${report.description}". Adecuar condiciones locativas y realizar reinducción al personal involucrado.`,
      responsibleName: sanitizeResponsible(report.assignedResponsible, defaultSstLeaderNameOnly),
      responsibleEmail: 'sst@agaesolutions.com',
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
      priority: report.priority === 'CRITICA_INMEDIATA' ? 'ALTA' : report.priority === 'ALTA' ? 'ALTA' : report.priority === 'MEDIA' ? 'MEDIA' : 'BAJA',
      rootCauses: `Hallazgo detectado por reporte ciudadano en ${report.siteName} (${report.location}). Causa probable: falla en controles operacionales o desgaste preventivo.`
    });
    setIsAcpmModalOpen(true);
  };

  // Submit ACPM Generation
  const handleConfirmGenerateAcpm = () => {
    if (!acpmReportTarget) return;
    generateAcpmFromQrReport(acpmReportTarget.id, {
      title: acpmFormData.title,
      immediateAction: acpmFormData.immediateAction,
      correctiveAction: acpmFormData.correctiveAction,
      responsibleName: acpmFormData.responsibleName,
      responsibleEmail: acpmFormData.responsibleEmail,
      dueDate: acpmFormData.dueDate,
      priority: acpmFormData.priority,
      rootCauses: [acpmFormData.rootCauses]
    });
    setIsAcpmModalOpen(false);
    setAcpmReportTarget(null);
    if (selectedReportDetail && selectedReportDetail.id === acpmReportTarget.id) {
      setSelectedReportDetail(prev => prev ? { ...prev, status: 'VINCULADO_ACPM', linkedAcpmCode: `ACPM-${new Date().getFullYear()}-XXX` } : null);
    }
  };

  // Matrix Add/Edit Submit
  const handleSaveMatrixItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matrixFormData.topic || !matrixFormData.targetAudience) {
      showNotification('Complete los campos obligatorios del registro', 'warning');
      return;
    }

    if (editingMatrixItem) {
      updateCommunicationItem(editingMatrixItem.id, matrixFormData);
    } else {
      const nextCode = `COM-${matrixFormData.type === 'EXTERNA' ? 'EXT' : 'INT'}-${String(communicationState.matrix.length + 1).padStart(3, '0')}`;
      addCommunicationItem({
        code: nextCode,
        type: matrixFormData.type || 'INTERNA',
        stakeholderId: matrixFormData.stakeholderId || 'stk-int-03',
        stakeholderName: matrixFormData.stakeholderName || 'Trabajadores Directos',
        targetAudience: matrixFormData.targetAudience || 'Todos los colaboradores',
        topic: matrixFormData.topic || '',
        objective: matrixFormData.objective || 'Informar directrices del SG-SST',
        senderResponsible: matrixFormData.senderResponsible || 'Responsable SG-SST',
        recipient: matrixFormData.recipient || 'Personal de la organización',
        channelId: matrixFormData.channelId || 'chn-01',
        channelName: matrixFormData.channelName || 'Código QR / Carteleras',
        frequency: matrixFormData.frequency || 'MENSUAL',
        scheduledDate: matrixFormData.scheduledDate,
        executionDate: matrixFormData.executionDate,
        executorResponsible: matrixFormData.executorResponsible || 'Responsable SG-SST',
        evidenceCustodianResponsible: matrixFormData.evidenceCustodianResponsible || 'Responsable SG-SST',
        expectedEvidence: matrixFormData.expectedEvidence || 'Listados de asistencia o publicaciones.',
        relatedAgaeModule: matrixFormData.relatedAgaeModule || 'SST',
        status: matrixFormData.status || 'PROGRAMADA',
        observations: matrixFormData.observations,
        isActive: true
      });
    }

    setIsMatrixModalOpen(false);
    setEditingMatrixItem(null);
  };

  // Copy QR URL to Clipboard
  const handleCopyQrLink = () => {
    const fakeUrl = `https://app.agaesolutions.com/reportes-sst?empresa=${organization.id}&sede=${encodeURIComponent(selectedSite)}`;
    navigator.clipboard.writeText(fakeUrl);
    showNotification('✓ Enlace seguro del formulario móvil copiado al portapapeles', 'success');
  };

  // Helper Labels & Badges
  const getStatusBadge = (status: QrReportStatus) => {
    switch (status) {
      case 'RECIBIDO':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">Recibido</span>;
      case 'REQUIERE_ATENCION_INMEDIATA':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300 animate-pulse">¡Atención Inmediata!</span>;
      case 'EN_GESTION':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">En Gestión</span>;
      case 'VINCULADO_ACPM':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">Vinculado a ACPM</span>;
      case 'ATENDIDO_PENDIENTE_VERIFICACION':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200">Atendido / Por Verificar</span>;
      case 'CERRADO':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">Cerrado</span>;
      case 'NO_PROCEDE':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700 border border-slate-300">No Procede</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">{status}</span>;
    }
  };

  const getPriorityBadge = (priority: QrReportPriority) => {
    switch (priority) {
      case 'CRITICA_INMEDIATA':
        return <span className="px-2 py-0.5 rounded text-[10px] font-black bg-rose-600 text-white shadow-xs">CRÍTICA</span>;
      case 'ALTA':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-500 text-white">ALTA</span>;
      case 'MEDIA':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-400 text-slate-900">MEDIA</span>;
      case 'BAJA':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700">BAJA</span>;
    }
  };

  const getReportTypeLabel = (type: QrReportType) => {
    switch (type) {
      case 'ACTO_INSEGURO': return 'Acto Inseguro';
      case 'CONDICION_INSEGURA': return 'Condición Insegura';
      case 'PELIGRO_IDENTIFICADO': return 'Peligro Identificado';
      case 'INCIDENTE_TRABAJO': return 'Incidente de Trabajo';
      case 'ACCIDENTE_TRABAJO': return 'Accidente de Trabajo';
      case 'PROPUESTA_MEJORA': return 'Propuesta de Mejora';
      case 'OTRO_SST': return 'Otro Asunto SST';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* =========================================================================
          HEADER DEL MÓDULO (IDENTIDAD CORPORATIVA AGAE SOLUTIONS)
      ========================================================================= */}
      {/* 1. Header Oficial del Estándar 2.5.1 */}
      <div className="glass-card p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-md shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="p-3 rounded-2xl bg-teal-50 text-teal-700 border border-teal-200 shadow-xs shrink-0">
            <MessageSquareShare className="w-7 h-7" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Mecanismos de Comunicación en SST
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200 uppercase tracking-wide">
                Estándar 2.5.1 • Res. 0312 de 2019
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                Dec. 1072 de 2015 Art. 2.2.4.6.14
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Estado: CUMPLE
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1 max-w-4xl leading-relaxed">
              Mecanismos de comunicación interna y externa, participación de partes interesadas, canal móvil QR de autorreporte de condiciones y actos inseguros.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => setIsQrPosterModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs transition-colors shadow-xs"
          >
            <QrCode className="w-4 h-4" />
            <span>Código QR Público</span>
          </button>
          <button
            onClick={() => registerCommunicationInRepository('MATRIZ')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 transition-colors"
            title="Registrar matriz en Repositorio Central (2.2.1)"
          >
            <BookmarkCheck className="w-3.5 h-3.5 text-teal-600" />
            <span>Archivar (2.2.1)</span>
          </button>
        </div>
      </div>

      {/* Barra de Subpestañas Principales (Solo 3 Pestañas Solicitadas: Matriz, Procedimiento y Evaluación de Eficacia) */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl">
        {[
          { id: 'MATRIX', label: 'Matriz de Comunicaciones', icon: Layers, badge: communicationState.matrix.length },
          { id: 'PROCEDURE', label: 'Procedimiento (PR-SGSST-COM-001)', icon: FileText, badge: '18 Secc.' },
          { id: 'EFFECTIVENESS', label: 'Evaluación de Eficacia', icon: Activity, badge: `${consolidatedMetrics.overallScore}%` }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                isActive
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.badge !== null && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                  isActive ? 'bg-teal-800 text-teal-100' : 'bg-slate-200 text-slate-700'
                }`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* =========================================================================
          SUBTAB 1: MATRIZ DE COMUNICACIONES DEL SG-SST
      ========================================================================= */}
      {activeSubTab === 'MATRIX' && (
        <div className="space-y-4">
          
          {/* Barra de Filtros y Búsqueda */}
          <div className="glass-card p-4 rounded-xl border border-slate-200 bg-white shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por tema, código, emisor o destinatario..."
                  value={matrixSearch}
                  onChange={e => setMatrixSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <select
                value={matrixTypeFilter}
                onChange={e => setMatrixTypeFilter(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700"
              >
                <option value="ALL">Todos los tipos</option>
                <option value="INTERNA">Interna</option>
                <option value="EXTERNA">Externa</option>
              </select>

              <select
                value={matrixStatusFilter}
                onChange={e => setMatrixStatusFilter(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700"
              >
                <option value="ALL">Todos los estados</option>
                <option value="EJECUTADA">Ejecutada</option>
                <option value="PROGRAMADA">Programada</option>
                <option value="PENDIENTE">Pendiente</option>
                <option value="VENCIDA">Vencida</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setEditingMatrixItem(null);
                  setMatrixFormData({
                    type: 'INTERNA',
                    frequency: 'MENSUAL',
                    status: 'PROGRAMADA',
                    isActive: true,
                    senderResponsible: 'Responsable SG-SST',
                    executorResponsible: 'Responsable SG-SST',
                    evidenceCustodianResponsible: 'Responsable SG-SST (Archivo 20 años)'
                  });
                  setIsMatrixModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs transition-all shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva Comunicación</span>
              </button>

              <button
                onClick={() => window.print()}
                className="p-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-600 text-xs"
                title="Imprimir Matriz"
              >
                <Printer className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Tabla Dinámica de la Matriz de Comunicaciones */}
          <div className="glass-card rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3">Código</th>
                    <th className="p-3">Tipo</th>
                    <th className="p-3">Tema / Información a Comunicar</th>
                    <th className="p-3">Destinatario / Grupo</th>
                    <th className="p-3">Canal Oficial</th>
                    <th className="p-3">Frecuencia</th>
                    <th className="p-3">Responsables</th>
                    <th className="p-3">Evidencia Esperada</th>
                    <th className="p-3">Estado</th>
                    <th className="p-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {filteredMatrix.map(item => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 font-mono font-bold text-teal-800">{item.code}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.type === 'INTERNA' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                        }`}>
                          {item.type}
                        </span>
                      </td>
                      <td className="p-3 max-w-[240px]">
                        <span className="font-bold text-slate-900 block">{item.topic}</span>
                        <span className="text-[11px] text-slate-500 line-clamp-1">{item.objective}</span>
                      </td>
                      <td className="p-3 max-w-[180px]">
                        <span className="font-medium text-slate-800 block">{item.stakeholderName}</span>
                        <span className="text-[10px] text-slate-500 line-clamp-1">{item.targetAudience}</span>
                      </td>
                      <td className="p-3 text-slate-700">{item.channelName}</td>
                      <td className="p-3">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700">
                          {item.frequency}
                        </span>
                      </td>
                      <td className="p-3 text-[11px]">
                        <div><strong className="text-slate-600">Comunica:</strong> {item.senderResponsible}</div>
                        <div><strong className="text-slate-600">Custodia:</strong> {item.evidenceCustodianResponsible}</div>
                      </td>
                      <td className="p-3 text-[11px] max-w-[180px] text-slate-600 truncate" title={item.expectedEvidence}>
                        {item.expectedEvidence}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.status === 'EJECUTADA' ? 'bg-emerald-100 text-emerald-800' :
                          item.status === 'PROGRAMADA' ? 'bg-blue-100 text-blue-800' :
                          item.status === 'VENCIDA' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => {
                              setEditingMatrixItem(item);
                              setMatrixFormData({ ...item });
                              setIsMatrixModalOpen(true);
                            }}
                            className="p-1 rounded hover:bg-slate-200 text-slate-600"
                            title="Editar comunicación"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => deleteCommunicationItem(item.id)}
                            className="p-1 rounded hover:bg-rose-100 text-rose-600"
                            title="Inactivar registro"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredMatrix.length === 0 && (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-slate-400">
                        No se encontraron registros de comunicación con los filtros aplicados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUBTAB 2: PROCEDIMIENTO DOCUMENTADO (PR-SGSST-COM-001)
      ========================================================================= */}
      {activeSubTab === 'PROCEDURE' && (
        <div className="space-y-5">
          
          {/* Encabezado del Procedimiento */}
          <div className="glass-card p-5 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-teal-100 text-teal-800">
                  {communicationState.procedure.code} (Versión {communicationState.procedure.version})
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  Estado: {communicationState.procedure.status}
                </span>
              </div>
              <h3 className="text-base font-black text-slate-900">
                {communicationState.procedure.title}
              </h3>
              <p className="text-xs text-slate-500">
                Aprobado formalmente el {communicationState.procedure.approvalDate || '2026-01-15'} por {communicationState.procedure.approvedBy}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => approveCommunicationProcedure(approverName)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs transition-all shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Ratificar Aprobación</span>
              </button>
              <button
                onClick={() => registerCommunicationInRepository('PROCEDIMIENTO')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-all"
              >
                <BookmarkCheck className="w-4 h-4 text-teal-700" />
                <span>Vincular al Repositorio (2.2.1)</span>
              </button>
              <button
                onClick={() => window.print()}
                className="p-1.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700"
                title="Imprimir documento"
              >
                <Printer className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 18 Secciones Estructuradas del Procedimiento */}
          <div className="space-y-3">
            {communicationState.procedure.sections.map(section => (
              <div key={section.id} className="glass-card p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-900 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-800 font-mono text-[11px] flex items-center justify-center font-bold">
                      {section.number}
                    </span>
                    <span>{section.title}</span>
                  </h4>
                  
                  <div className="flex items-center gap-1.5">
                    {section.isEdited && (
                      <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        Editado
                      </span>
                    )}
                    {editingSectionId === section.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            updateCommunicationProcedureSection(section.id, editedSectionContent);
                            setEditingSectionId(null);
                          }}
                          className="px-2 py-1 rounded bg-teal-700 hover:bg-teal-600 text-white text-[11px] font-bold flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" />
                          <span>Guardar</span>
                        </button>
                        <button
                          onClick={() => setEditingSectionId(null)}
                          className="px-2 py-1 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 text-[11px] font-bold"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditingSectionId(section.id);
                            setEditedSectionContent(section.content);
                          }}
                          className="p-1 text-slate-500 hover:text-slate-800 rounded hover:bg-slate-100"
                          title="Editar sección"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {section.isEdited && (
                          <button
                            onClick={() => resetCommunicationProcedureSectionToDefault(section.id)}
                            className="p-1 text-amber-600 hover:text-amber-800 rounded hover:bg-amber-50"
                            title="Restablecer texto original"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {editingSectionId === section.id ? (
                  <textarea
                    rows={6}
                    value={editedSectionContent}
                    onChange={e => setEditedSectionContent(e.target.value)}
                    className="w-full p-2.5 text-xs rounded-lg border border-slate-300 font-sans leading-relaxed text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50"
                  />
                ) : (
                  <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed pl-8">
                    {section.content}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          SUBTAB 7: EVALUACIÓN DE EFICACIA & INFORMES EJECUTIVOS
      ========================================================================= */}
      {/* =========================================================================
          SUBTAB 3: EVALUACIÓN DE EFICACIA & FICHA CONSOLIDADA (Dec. 1072/15)
      ========================================================================= */}
      {activeSubTab === 'EFFECTIVENESS' && (
        <div className="space-y-6">
          
          {/* Header Operativo de Eficacia con Acciones Principales */}
          <div className="glass-card p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-teal-700" />
                  <span>Evaluación de Eficacia de Mecanismos de Comunicación</span>
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200">
                  Estándar 2.5.1
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                  Dec. 1072/15 Art. 2.2.4.6.14
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 max-w-3xl leading-snug">
                Verificación periódica del nivel de conocimiento, uso y satisfacción de los mecanismos de comunicación interna y externa mediante encuesta breve y ficha consolidada de resultados.
              </p>
            </div>

            {/* Botones de Accion para el Lider SST y el Trabajador */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleSyncSurveys(true)}
                disabled={isSyncingSurveys}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-xs border border-teal-200 transition-colors shadow-2xs cursor-pointer"
                title="Sincronizar respuestas recibidas desde celulares u otros dispositivos"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingSurveys ? 'animate-spin text-teal-700' : 'text-teal-700'}`} />
                <span>{isSyncingSurveys ? 'Sincronizando...' : 'Sincronizar Encuestas'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsShareSurveyModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-800 hover:bg-teal-700 text-white font-bold text-xs transition-colors shadow-sm cursor-pointer"
                title="Compartir enlace publico o codigo QR con los trabajadores para que respondan con su CC y Nombre"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Compartir Enlace Encuesta</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSurveyConfigModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors shadow-2xs cursor-pointer"
                title="Editar, agregar o eliminar preguntas del formulario de eficacia"
              >
                <Edit3 className="w-3.5 h-3.5 text-purple-600" />
                <span>Editar Formulario (Lider SST)</span>
              </button>

              <button
                type="button"
                onClick={() => setIsWorkerSurveyModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs transition-colors shadow-2xs cursor-pointer"
                title="Registrar respuesta manualmente con C.C. y Nombre"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Registrar Respuesta Trabajador</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors cursor-pointer"
                title="Imprimir Ficha Consolidada Oficial en PDF"
              >
                <Printer className="w-3.5 h-3.5 text-slate-600" />
                <span>Imprimir Ficha</span>
              </button>

              <button
                type="button"
                onClick={() => registerCommunicationInRepository('INFORME_DIAGNOSTICO')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors cursor-pointer"
                title="Archivar en Repositorio Central (2.2.1)"
              >
                <BookmarkCheck className="w-3.5 h-3.5 text-teal-600" />
                <span>Archivar (2.2.1)</span>
              </button>
            </div>
          </div>

          {/* =========================================================================
              FICHA CONSOLIDADA EJECUTIVA OFICIAL (NO SATURADA - FORMATO FT-SGSST-COM-002)
          ========================================================================= */}
          <div className="glass-card p-6 sm:p-8 rounded-2xl border-2 border-slate-300 bg-white shadow-md space-y-6 print:m-0 print:p-4 print:border-none print:shadow-none">
            
            {/* 1. Membrete Institucional Oficial de la Ficha (FT-SGSST-COM-002) - Alineado y Sin Superposiciones */}
            <div className="pb-5 border-b-2 border-slate-200 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                {/* Contenedor del Logo con showCompanyName={false} estricto */}
                <div className="p-1.5 bg-white rounded-2xl border border-slate-200 shadow-2xs shrink-0 flex items-center justify-center">
                  <CompanyDocumentLogo
                    showCompanyName={false}
                    align="left"
                    size="md"
                    allowQuickUpload={false}
                    className="shrink-0"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-teal-900 uppercase tracking-wider bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-lg">
                      {organization.name}
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-500">
                      {organization.nit ? `NIT: ${organization.nit}` : 'NIT: Sin registrar'}
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg lg:text-xl font-black text-slate-900 tracking-tight leading-snug">
                    FICHA CONSOLIDADA DE EVALUACIÓN DE EFICACIA DE COMUNICACIONES EN SST
                  </h2>
                  <p className="text-xs text-slate-600 font-medium flex items-center gap-1.5 flex-wrap">
                    <span>Sistema de Gestión de la Seguridad y Salud en el Trabajo</span>
                    <span>•</span>
                    <span className="font-bold text-teal-700">Estándar 2.5.1</span>
                    <span>•</span>
                    <span className="text-slate-500">Decreto 1072 de 2015 (Art. 2.2.4.6.14)</span>
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs font-mono space-y-1 self-stretch lg:self-auto flex flex-col justify-center">
                <div className="flex justify-between lg:justify-end gap-3"><span className="text-slate-500 font-bold">CÓDIGO:</span> <span className="font-black text-slate-900">FT-SGSST-COM-002</span></div>
                <div className="flex justify-between lg:justify-end gap-3"><span className="text-slate-500 font-bold">VERSIÓN:</span> <span className="font-bold text-slate-900">2.0</span></div>
                <div className="flex justify-between lg:justify-end gap-3"><span className="text-slate-500 font-bold">FECHA DE CORTE:</span> <span className="font-bold text-teal-800">{new Date().toISOString().substring(0, 10)}</span></div>
              </div>
            </div>

            {/* 2. Resumen de Población y Muestra Evaluada (C.C. y Nombre Registrados) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Población / Muestra</span>
                <span className="font-black text-slate-900 text-sm">{consolidatedMetrics.total} Trabajadores</span>
                <span className="text-[10px] text-teal-700 block">C.C. y Nombre registrados</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Método Utilizado</span>
                <span className="font-bold text-slate-800 block">Encuesta Breve de Percepción</span>
                <span className="text-[10px] text-slate-500 block">5 Preguntas Estratégicas</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Periodicidad</span>
                <span className="font-bold text-slate-800 block">Semestral / Anual</span>
                <span className="text-[10px] text-slate-500 block">Vigencia 2026</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Evaluador Oficial</span>
                <span className="font-bold text-slate-900 block">{defaultSstLeaderNameOnly}</span>
                <span className="text-[10px] text-slate-600 block">Responsable del SG-SST</span>
              </div>
            </div>

            {/* 3. Indicador de Eficacia Global Consolidada */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-teal-50 via-emerald-50 to-white border border-teal-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-teal-700" />
                  <h4 className="font-black text-sm text-teal-950 uppercase tracking-wide">
                    Resultado Global de Eficacia de Canales de Comunicación
                  </h4>
                </div>
                <p className="text-xs text-slate-700 max-w-xl leading-relaxed">
                  Conforme al <strong>Decreto 1072 de 2015 (Art. 2.2.4.6.14)</strong>, los mecanismos son calificados como eficaces cuando el nivel de apropiación, conocimiento de canales de reporte y retroalimentación iguala o supera el <strong>80%</strong>.
                </p>
              </div>

              <div className="text-center md:text-right shrink-0 bg-white p-4 rounded-xl border border-teal-300 shadow-xs">
                <span className="text-3xl font-black text-teal-800 font-mono block">
                  {consolidatedMetrics.overallScore}%
                </span>
                <span className={`inline-block mt-1 px-3 py-0.5 rounded-full text-[11px] font-black border ${consolidatedMetrics.levelBadgeClass}`}>
                  {consolidatedMetrics.levelLabel}
                </span>
              </div>
            </div>

            {/* 4. TABLA CONSOLIDADA POR PREGUNTA / DIMENSIÓN (ALIMENTADA EN TIEMPO REAL CON ENCUESTAS) */}
            <div className="space-y-3 pt-2">
              <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-900 via-teal-800 to-slate-900 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                      <FileCheck className="w-4 h-4 text-emerald-400" />
                      <span>Consolidado Cuantitativo por Dimensión Evaluada</span>
                    </h4>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      <span>Alimentado con {consolidatedMetrics.total} Encuestas</span>
                    </span>
                  </div>
                  <p className="text-[11px] text-teal-100 max-w-2xl leading-tight">
                    Este cuadro se calcula en tiempo real a partir de las respuestas registradas por los colaboradores mediante celular, código QR o registro manual.
                  </p>
                </div>

                {/* Botones de acción directa para alimentar y sincronizar el cuadro */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsWorkerSurveyModalOpen(true)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-colors shadow-sm cursor-pointer"
                    title="Diligenciar una nueva encuesta para alimentar inmediatamente este cuadro"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[3]" />
                    <span>+ Diligenciar Encuesta</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsShareSurveyModalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-colors cursor-pointer"
                    title="Compartir enlace o código QR para que los trabajadores respondan desde sus celulares"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Compartir QR / Enlace</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSyncSurveys(true)}
                    disabled={isSyncingSurveys}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-colors cursor-pointer"
                    title="Sincronizar encuestas recibidas desde celulares u otros dispositivos"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncingSurveys ? 'animate-spin text-emerald-400' : ''}`} />
                    <span>{isSyncingSurveys ? 'Sincronizando...' : 'Sincronizar'}</span>
                  </button>
                </div>
              </div>

              {consolidatedMetrics.total === 0 ? (
                <div className="p-8 text-center rounded-2xl border-2 border-dashed border-teal-300 bg-teal-50/50 space-y-3">
                  <div className="w-14 h-14 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center mx-auto shadow-inner">
                    <MessageSquareShare className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h5 className="font-bold text-slate-900 text-base">Esperando respuestas de los colaboradores</h5>
                    <p className="text-xs text-slate-600 max-w-lg mx-auto">
                      Aún no hay encuestas registradas en el sistema. Utilice el botón <strong>&quot;+ Diligenciar Encuesta&quot;</strong> para registrar la primera respuesta o comparta el <strong>código QR</strong> con los colaboradores. El cuadro calculará automáticamente los porcentajes con cada encuesta recibida.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsWorkerSurveyModalOpen(true)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Diligenciar Primera Encuesta</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsShareSurveyModalOpen(true)}
                      className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Compartir Formulario QR</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetSurveyResponses}
                      className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs cursor-pointer"
                    >
                      Cargar Muestra de Demostración (6)
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 text-[11px]">
                        <th className="py-2.5 px-3 w-10 text-center">#</th>
                        <th className="py-2.5 px-3 min-w-[220px]">Dimensión y Pregunta Evaluada</th>
                        <th className="py-2.5 px-3 w-28 text-center bg-emerald-50/70 text-emerald-900">Sí (100%)</th>
                        <th className="py-2.5 px-3 w-28 text-center bg-amber-50/70 text-amber-900">Parcial (50%)</th>
                        <th className="py-2.5 px-3 w-28 text-center bg-rose-50/70 text-rose-900">No (0%)</th>
                        <th className="py-2.5 px-3 w-28 text-center font-black">% Eficacia</th>
                        <th className="py-2.5 px-3 w-36 text-center">Desempeño Visual</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {consolidatedMetrics.dimensionStats.map(stat => (
                        <tr key={stat.question.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-3 text-center font-bold text-slate-400 font-mono">
                            {stat.question.number}
                          </td>
                          <td className="py-3 px-3 leading-snug">
                            <span className="font-bold text-slate-900 block text-xs">
                              {stat.question.dimension}
                            </span>
                            <span className="text-[11px] text-slate-600 block mt-0.5">
                              {stat.question.text}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center font-semibold text-emerald-800 bg-emerald-50/30">
                            <span className="font-bold text-sm">{stat.siCount}</span>
                            <span className="text-[10px] text-emerald-600 block">({stat.siPct}%)</span>
                          </td>
                          <td className="py-3 px-3 text-center font-semibold text-amber-800 bg-amber-50/30">
                            <span className="font-bold text-sm">{stat.parcialCount}</span>
                            <span className="text-[10px] text-amber-600 block">({stat.parcialPct}%)</span>
                          </td>
                          <td className="py-3 px-3 text-center font-semibold text-rose-800 bg-rose-50/30">
                            <span className="font-bold text-sm">{stat.noCount}</span>
                            <span className="text-[10px] text-rose-600 block">({stat.noPct}%)</span>
                          </td>
                          <td className="py-3 px-3 text-center font-mono font-black text-sm text-slate-900">
                            {stat.scorePct}%
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  stat.scorePct >= 80 ? 'bg-emerald-600' : stat.scorePct >= 60 ? 'bg-amber-500' : 'bg-rose-500'
                                }`}
                                style={{ width: `${stat.scorePct}%` }}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* 4.1 REGISTRO DETALLADO DE RESPUESTAS INDIVIDUALES (FUENTE DEL CUADRO CONSOLIDADO) */}
            <div className="space-y-2.5 pt-3 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
                <div>
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-teal-700" />
                    <span>Registro Individual de Encuestas ({surveyResponses.length} colaboradores)</span>
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Cada encuesta registrada alimenta de forma inmediata las dimensiones y el porcentaje global del cuadro superior.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {surveyResponses.length > 8 && (
                    <button
                      type="button"
                      onClick={() => setShowAllSurveyResponses(!showAllSurveyResponses)}
                      className="text-[11px] font-bold text-teal-700 hover:text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    >
                      {showAllSurveyResponses ? `Ver Menos (Mostrar 8)` : `Ver Todos (${surveyResponses.length})`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleClearDemoResponses}
                    className="text-[10px] font-semibold text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded border border-rose-200 transition-colors cursor-pointer"
                    title="Limpiar todas las encuestas para comenzar con datos limpios de los trabajadores"
                  >
                    Limpiar Datos (0)
                  </button>
                  <button
                    type="button"
                    onClick={handleResetSurveyResponses}
                    className="text-[10px] font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded border border-slate-200 transition-colors cursor-pointer"
                    title="Cargar la muestra demostrativa de 6 colaboradores"
                  >
                    Restablecer Muestra (6)
                  </button>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 text-[11px]">
                      <th className="py-2 px-3 w-10 text-center">#</th>
                      <th className="py-2 px-3 w-28 font-mono">Fecha</th>
                      <th className="py-2 px-3 w-32 font-mono">Cedula (C.C.)</th>
                      <th className="py-2 px-3">Nombre del Colaborador</th>
                      <th className="py-2 px-3 w-28 text-center font-bold">Puntaje</th>
                      <th className="py-2 px-3 w-16 text-center print:hidden">Accion</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {surveyResponses.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 px-3 text-center text-slate-400">
                          <p className="text-xs font-semibold text-slate-600">No hay encuestas registradas actualmente.</p>
                          <p className="text-[11px] text-slate-500 mt-1">
                            Las respuestas enviadas por los trabajadores mediante el celular o formulario web aparecerán aquí automáticamente.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      (showAllSurveyResponses ? surveyResponses : surveyResponses.slice(0, 8)).map((resp, idx) => {
                        const totalQ = Object.keys(resp.answers).length || 1;
                        let scoreSum = 0;
                        Object.values(resp.answers).forEach(val => {
                          if (val === 'SI') scoreSum += 100;
                          else if (val === 'PARCIAL') scoreSum += 50;
                        });
                        const individualScore = Math.round(scoreSum / totalQ);

                        return (
                          <tr key={resp.id} className="hover:bg-slate-50/70 transition-colors text-[11px]">
                            <td className="py-2 px-3 text-center text-slate-400 font-mono font-semibold">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-3 font-mono text-slate-600">
                              {resp.submittedAt}
                            </td>
                            <td className="py-2 px-3 font-mono font-bold text-slate-900">
                              {resp.workerDocument}
                            </td>
                            <td className="py-2 px-3 font-semibold text-slate-800">
                              {resp.workerName}
                            </td>
                            <td className="py-2 px-3 text-center">
                              <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-mono font-black ${
                                individualScore >= 80 ? 'bg-emerald-100 text-emerald-800' :
                                individualScore >= 60 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                              }`}>
                                {individualScore}%
                              </span>
                            </td>
                            <td className="py-2 px-3 text-center print:hidden">
                              <button
                                type="button"
                                onClick={() => handleDeleteSurveyResponse(resp.id)}
                                className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Eliminar registro"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 5. Síntesis Cualitativa y Hallazgos Consolidados */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              
              {/* Fortalezas Consolidadas */}
              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-2">
                <h5 className="font-bold text-emerald-950 uppercase tracking-wide flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>Fortalezas Consolidadas de la Comunicación</span>
                </h5>
                <ul className="space-y-1.5 text-slate-700 text-[11px] leading-relaxed list-disc list-inside">
                  <li>
                    <strong>Canales de Reporte (QR y Carteleras):</strong> El {consolidatedMetrics.dimensionStats[0]?.scorePct || 92}% de los colaboradores encuestados conoce cómo emitir autorreportes de actos y condiciones inseguras.
                  </li>
                  <li>
                    <strong>Claridad del Mensaje:</strong> Las charlas de seguridad de 5 minutos y los boletines mensuales son calificados como claros, útiles y comprensibles por el {consolidatedMetrics.dimensionStats[3]?.scorePct || 90}% del personal.
                  </li>
                </ul>
              </div>

              {/* Oportunidades de Mejora Consolidadas */}
              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 space-y-2">
                <h5 className="font-bold text-amber-950 uppercase tracking-wide flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-700" />
                  <span>Oportunidades de Mejora Detectadas</span>
                </h5>
                <ul className="space-y-1.5 text-slate-700 text-[11px] leading-relaxed list-disc list-inside">
                  <li>
                    <strong>Visibilidad del COPASST / Vigía:</strong> Un {consolidatedMetrics.dimensionStats[2]?.parcialPct + consolidatedMetrics.dimensionStats[2]?.noPct || 14}% de los trabajadores en frentes operativos o turnos rotativos requiere mayor difusión del directorio de sus representantes.
                  </li>
                  <li>
                    <strong>Cierre de Retroalimentación:</strong> Reforzar la notificación directa al colaborador informando cuando su reporte ha sido intervenido o cerrado con éxito.
                  </li>
                </ul>
              </div>
            </div>

            {/* 6. Plan de Acción Derivado & Compromiso del Líder SST */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <h5 className="font-bold text-slate-900 uppercase tracking-wide">
                  Plan de Acción y Compromiso de Mejora (ACPM Derivada)
                </h5>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Seguimiento Trimestral
                </span>
              </div>
              <p className="text-slate-700 text-[11px] leading-relaxed">
                <strong>Acción Concreta:</strong> Instalar afiches actualizados con fotografías y canales de contacto del COPASST en comedores y zonas de descanso, e implementar respuesta por correo o cartelera mensual con el estado de avance de los reportes recibidos.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200 text-[11px] text-slate-600">
                <div><span className="font-bold text-slate-800">Responsable:</span> Líder HSEQ & Coordinación SG-SST</div>
                <div><span className="font-bold text-slate-800">Fecha Límite:</span> 2026-11-30</div>
                <div><span className="font-bold text-slate-800">Evidencia:</span> Registro fotográfico y actas COPASST</div>
              </div>
            </div>

            {/* 7. Firmas Institucionales de Aprobación */}
            <div className="pt-6 border-t-2 border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs">
              <div>
                <div className="w-56 border-b-2 border-slate-400 mb-1.5" />
                <span className="font-bold text-slate-900 block">{defaultSstLeaderNameOnly}</span>
                <span className="text-[11px] text-slate-600 block">Responsable del SG-SST</span>
                <span className="text-[10px] text-teal-700 block font-mono">Firma digital certificada</span>
              </div>

              <div>
                <div className="w-56 border-b-2 border-slate-400 mb-1.5" />
                <span className="font-bold text-slate-900 block">{defaultLegalRepNameOnly}</span>
                <span className="text-[11px] text-slate-600 block">Representante Legal / Gerente General</span>
                <span className="text-[10px] text-teal-700 block font-mono">Aprobación Institucional</span>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* =========================================================================
          MODAL DETALLE DE REPORTE Y GESTIÓN INTERNA
      ========================================================================= */}
      {selectedReportDetail && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95">
            
            {/* Header del Modal */}
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-teal-100 text-teal-800">
                  <ShieldAlert className="w-5 h-5" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-teal-900 text-sm">
                      {selectedReportDetail.consecutive}
                    </span>
                    {getStatusBadge(selectedReportDetail.status)}
                    {getPriorityBadge(selectedReportDetail.priority)}
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {selectedReportDetail.reportDate} • {selectedReportDetail.siteName}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedReportDetail(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contenido del Modal */}
            <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs text-slate-800">
              
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Tipo de Reporte</span>
                  <span className="font-bold text-slate-900">{getReportTypeLabel(selectedReportDetail.reportType)}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Ubicación / Área</span>
                  <span className="font-bold text-slate-900">{selectedReportDetail.location}</span>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Descripción del Hallazgo</span>
                <p className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 leading-relaxed">
                  {selectedReportDetail.description}
                </p>
              </div>

              {selectedReportDetail.immediateActionTaken && (
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Medida Inmediata Adoptada</span>
                  <p className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 font-medium">
                    {selectedReportDetail.immediateActionTaken}
                  </p>
                </div>
              )}

              {selectedReportDetail.evidencePhotoUrl && (
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Registro Fotográfico Adjunto</span>
                  <img
                    src={selectedReportDetail.evidencePhotoUrl}
                    alt="Evidencia reporte"
                    className="w-full h-48 object-cover rounded-xl border border-slate-200 shadow-xs"
                  />
                </div>
              )}

              {/* Datos del reportante */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Reportante</span>
                {selectedReportDetail.isAnonymous ? (
                  <span className="text-slate-600 italic">Reporte anónimo (sin datos de contacto solicitados)</span>
                ) : (
                  <div className="space-y-0.5">
                    <span className="font-bold text-slate-900 block">{selectedReportDetail.reporterName}</span>
                    <span className="text-slate-600 block">Tel: {selectedReportDetail.reporterPhone || 'N/A'} • Email: {selectedReportDetail.reporterEmail || 'N/A'}</span>
                  </div>
                )}
              </div>

              {/* ACPM Vinculada */}
              {selectedReportDetail.linkedAcpmCode && (
                <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-bold uppercase text-purple-700 block">Acción Central ACPM Vinculada</span>
                    <span className="font-mono font-bold text-purple-900">{selectedReportDetail.linkedAcpmCode}</span>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedReportDetail(null);
                      if (onNavigateToTab) onNavigateToTab('acpm');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-purple-700 hover:bg-purple-600 text-white font-bold text-[11px]"
                  >
                    Ver en Matriz ACPM
                  </button>
                </div>
              )}

              {/* Historial de Notas Internas */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase text-slate-500 block">Notas y Trazabilidad Interna</span>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {selectedReportDetail.internalNotes.map(n => (
                    <div key={n.id} className="p-2 rounded-lg bg-slate-100 text-[11px] text-slate-700 space-y-0.5">
                      <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold">
                        <span>{n.author}</span>
                        <span>{n.date}</span>
                      </div>
                      <p>{n.comment}</p>
                    </div>
                  ))}
                </div>

                {/* Agregar Nota */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Agregar comentario interno o instrucción..."
                    value={newInternalNote}
                    onChange={e => setNewInternalNote(e.target.value)}
                    className="flex-1 p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                  />
                  <button
                    onClick={() => {
                      if (newInternalNote.trim()) {
                        addQrReportInternalNote(selectedReportDetail.id, newInternalNote);
                        setNewInternalNote('');
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold"
                  >
                    Agregar
                  </button>
                </div>
              </div>

              {/* Cambiar Estado del Reporte */}
              <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-700 text-xs">Cambiar Estado de Gestión:</span>
                <div className="flex flex-wrap gap-1">
                  {(['EN_GESTION', 'ATENDIDO_PENDIENTE_VERIFICACION', 'CERRADO', 'NO_PROCEDE'] as QrReportStatus[]).map(st => (
                    <button
                      key={st}
                      onClick={() => {
                        updateQrReport(selectedReportDetail.id, { status: st });
                        setSelectedReportDetail(prev => prev ? { ...prev, status: st } : null);
                      }}
                      className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${
                        selectedReportDetail.status === st
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-300'
                      }`}
                    >
                      {st.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer del Modal */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              {!selectedReportDetail.linkedAcpmId ? (
                <button
                  onClick={() => {
                    handleOpenAcpmFromReport(selectedReportDetail);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Generar Acción en Matriz Central ACPM</span>
                </button>
              ) : (
                <span className="text-xs text-purple-700 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  Acción ACPM articulada con trazabilidad
                </span>
              )}

              <button
                onClick={() => setSelectedReportDetail(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: GENERACIÓN DE ACCIÓN EN MATRIZ CENTRAL ACPM
      ========================================================================= */}
      {isAcpmModalOpen && acpmReportTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-4 border-b border-purple-200 bg-purple-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-purple-200 text-purple-900">
                  <ShieldAlert className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-black text-purple-950">
                    Articulación con la Matriz Central de ACPM
                  </h3>
                  <span className="text-[11px] text-purple-700">
                    Derivación del reporte {acpmReportTarget.consecutive} ({acpmReportTarget.siteName})
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsAcpmModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="p-3 rounded-xl bg-purple-50/50 border border-purple-200 text-purple-900 text-[11px]">
                ℹ️ <strong>Única Matriz Central:</strong> Esta acción no crea una matriz paralela. Se registrará directamente en el motor central de ACPM de AGAE SOLUTIONS conservando el vínculo bidireccional y las evidencias.
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Título de la Acción *</label>
                <input
                  type="text"
                  value={acpmFormData.title}
                  onChange={e => setAcpmFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Análisis Preliminar de Causa Raíz</label>
                <textarea
                  rows={2}
                  value={acpmFormData.rootCauses}
                  onChange={e => setAcpmFormData(prev => ({ ...prev, rootCauses: e.target.value }))}
                  className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Acción Inmediata / Corrección</label>
                <input
                  type="text"
                  value={acpmFormData.immediateAction}
                  onChange={e => setAcpmFormData(prev => ({ ...prev, immediateAction: e.target.value }))}
                  className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Plan de Acción Correctivo Definitivo *</label>
                <textarea
                  rows={3}
                  value={acpmFormData.correctiveAction}
                  onChange={e => setAcpmFormData(prev => ({ ...prev, correctiveAction: e.target.value }))}
                  className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Responsable Asignado</label>
                  <MasterWorkerDropdown
                    value={sanitizeResponsible(acpmFormData.responsibleName, defaultSstLeaderNameOnly)}
                    onChange={val => setAcpmFormData(prev => ({ ...prev, responsibleName: val }))}
                    valueFormat="NAME_ONLY"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Fecha de Compromiso *</label>
                  <input
                    type="date"
                    value={acpmFormData.dueDate}
                    onChange={e => setAcpmFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                    className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800 font-medium"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAcpmModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmGenerateAcpm}
                className="px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-md"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Crear Acción en Matriz Central</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: NUEVA / EDITAR COMUNICACIÓN EN LA MATRIZ
      ========================================================================= */}
      {isMatrixModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editingMatrixItem ? `Editar Comunicación ${editingMatrixItem.code}` : 'Nueva Comunicación en la Matriz'}
              </h3>
              <button
                onClick={() => setIsMatrixModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMatrixItem} className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Comunicación *</label>
                  <select
                    value={matrixFormData.type}
                    onChange={e => setMatrixFormData(prev => ({ ...prev, type: e.target.value as CommunicationType }))}
                    className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                  >
                    <option value="INTERNA">Interna</option>
                    <option value="EXTERNA">Externa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Frecuencia *</label>
                  <select
                    value={matrixFormData.frequency}
                    onChange={e => setMatrixFormData(prev => ({ ...prev, frequency: e.target.value as CommunicationFrequency }))}
                    className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                  >
                    <option value="ANUAL">Anual</option>
                    <option value="SEMESTRAL">Semestral</option>
                    <option value="TRIMESTRAL">Trimestral</option>
                    <option value="MENSUAL">Mensual</option>
                    <option value="PERMANENTE">Permanente</option>
                    <option value="CUANDO_OCURRA">Cuando Ocurra</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tema / Información a Comunicar *</label>
                <input
                  type="text"
                  placeholder="Ej: Política de SST, Resultados de Investigaciones, Evacuación..."
                  value={matrixFormData.topic || ''}
                  onChange={e => setMatrixFormData(prev => ({ ...prev, topic: e.target.value }))}
                  className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Objetivo de la Comunicación *</label>
                <textarea
                  rows={2}
                  placeholder="Finalidad preventiva o legal de divulgar esta información..."
                  value={matrixFormData.objective || ''}
                  onChange={e => setMatrixFormData(prev => ({ ...prev, objective: e.target.value }))}
                  className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Parte Interesada</label>
                  <select
                    value={matrixFormData.stakeholderName}
                    onChange={e => setMatrixFormData(prev => ({ ...prev, stakeholderName: e.target.value }))}
                    className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                  >
                    {communicationState.stakeholders.map(s => (
                      <option key={s.id} value={s.name}>{s.name} ({s.type})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Población / Destinatario *</label>
                  <input
                    type="text"
                    placeholder="Ej: 100% de los trabajadores, contratistas en sede..."
                    value={matrixFormData.targetAudience || ''}
                    onChange={e => setMatrixFormData(prev => ({ ...prev, targetAudience: e.target.value }))}
                    className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Canal Oficial</label>
                  <select
                    value={matrixFormData.channelName}
                    onChange={e => setMatrixFormData(prev => ({ ...prev, channelName: e.target.value }))}
                    className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                  >
                    {communicationState.channels.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Estado</label>
                  <select
                    value={matrixFormData.status}
                    onChange={e => setMatrixFormData(prev => ({ ...prev, status: e.target.value as CommunicationStatus }))}
                    className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                  >
                    <option value="PROGRAMADA">Programada</option>
                    <option value="EJECUTADA">Ejecutada</option>
                    <option value="PENDIENTE">Pendiente</option>
                    <option value="VENCIDA">Vencida</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Responsable de Comunicar</label>
                  <MasterWorkerDropdown
                    value={sanitizeResponsible(matrixFormData.senderResponsible, defaultSstLeader)}
                    onChange={val => setMatrixFormData(prev => ({ ...prev, senderResponsible: val }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Custodia de la Evidencia (20 años)</label>
                  <input
                    type="text"
                    value={matrixFormData.evidenceCustodianResponsible || 'Responsable SG-SST (Archivo Central)'}
                    onChange={e => setMatrixFormData(prev => ({ ...prev, evidenceCustodianResponsible: e.target.value }))}
                    className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Evidencia Esperada</label>
                <input
                  type="text"
                  placeholder="Ej: Registro de asistencia firmado, foto de cartelera, acta de comité..."
                  value={matrixFormData.expectedEvidence || ''}
                  onChange={e => setMatrixFormData(prev => ({ ...prev, expectedEvidence: e.target.value }))}
                  className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                />
              </div>

              <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2 -mx-5 -mb-5">
                <button
                  type="button"
                  onClick={() => setIsMatrixModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs"
                >
                  Guardar en Matriz
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: REGISTRAR EVALUACIÓN DE EFICACIA
      ========================================================================= */}
      {isEvalModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Registrar Evaluación de Eficacia</h3>
              <button
                onClick={() => setIsEvalModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mecanismo o Canal Evaluado *</label>
                <input
                  type="text"
                  value={evalFormData.mechanismEvaluated}
                  onChange={e => setEvalFormData(prev => ({ ...prev, mechanismEvaluated: e.target.value }))}
                  className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Población Consultada</label>
                  <input
                    type="text"
                    value={evalFormData.consultedPopulation}
                    onChange={e => setEvalFormData(prev => ({ ...prev, consultedPopulation: e.target.value }))}
                    className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Puntaje / Calificación (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={evalFormData.scorePercent}
                    onChange={e => setEvalFormData(prev => ({ ...prev, scorePercent: Number(e.target.value) }))}
                    className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Retroalimentación / Percepción de Trabajadores</label>
                <textarea
                  rows={2}
                  value={evalFormData.workerFeedback}
                  onChange={e => setEvalFormData(prev => ({ ...prev, workerFeedback: e.target.value }))}
                  className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Acciones Derivadas de Mejora</label>
                <textarea
                  rows={2}
                  value={evalFormData.derivedActions}
                  onChange={e => setEvalFormData(prev => ({ ...prev, derivedActions: e.target.value }))}
                  className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                />
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                onClick={() => setIsEvalModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  addCommunicationEffectivenessEvaluation({
                    date: new Date().toISOString().substring(0, 10),
                    ...evalFormData
                  });
                  setIsEvalModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs"
              >
                Guardar Evaluación
              </button>
            </div>
          </div>
        </div>
      )}


      {/* =========================================================================
          MODAL: RESPONDER ENCUESTA BREVE DE EFICACIA (TRABAJADOR - SOLO CC Y NOMBRE)
      ========================================================================= */}
      {isWorkerSurveyModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-teal-700 to-teal-800 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  <span>Encuesta de Percepción de Comunicaciones SST</span>
                </h3>
                <p className="text-[11px] text-teal-100">
                  Por favor ingrese su C.C., Nombre y responda las 5 preguntas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsWorkerSurveyModalOpen(false)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitWorkerSurvey} className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
              
              {/* Datos del Trabajador: Selector de base o ingreso manual */}
              <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200 space-y-3">
                {workers && workers.length > 0 && (
                  <div>
                    <label className="block text-[11px] font-bold text-teal-950 mb-1">
                      Cargar Datos de Trabajador Registrado (Opcional):
                    </label>
                    <select
                      onChange={e => {
                        const sel = workers.find(w => w.id === e.target.value || w.docNumber === e.target.value);
                        if (sel) {
                          setWorkerDocInput(sel.docNumber);
                          setWorkerNameInput(`${sel.firstName} ${sel.lastName}`);
                        }
                      }}
                      defaultValue=""
                      className="w-full p-2 text-xs rounded-lg border border-slate-300 bg-white font-medium text-slate-800 focus:ring-2 focus:ring-teal-500 cursor-pointer"
                    >
                      <option value="">-- Seleccionar trabajador de la lista o digitar abajo --</option>
                      {workers.map(w => (
                        <option key={w.id} value={w.id}>
                          {w.firstName} {w.lastName} (C.C. {w.docNumber}) - {w.position}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Cédula de Ciudadanía (C.C.) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej: 1014285741"
                      value={workerDocInput}
                      onChange={e => handleWorkerDocChange(e.target.value)}
                      className="w-full p-2 text-xs rounded-lg border border-slate-300 bg-white font-mono font-bold text-slate-900 focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Nombre y Apellidos *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej: Juan Carlos Pérez"
                      value={workerNameInput}
                      onChange={e => setWorkerNameInput(e.target.value)}
                      className="w-full p-2 text-xs rounded-lg border border-slate-300 bg-white font-bold text-slate-900 focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>
              </div>

              {/* Las 5 Preguntas Sugeridas */}
              <div className="space-y-3 pt-1">
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                  Preguntas de Percepción (Marque una opción por pregunta):
                </span>

                {surveyQuestions.map(q => (
                  <div key={q.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-start gap-2">
                      <span className="w-5 h-5 rounded-full bg-teal-700 text-white font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        {q.number}
                      </span>
                      <p className="font-bold text-slate-800 text-xs leading-snug">
                        {q.text}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setWorkerAnswersInput(prev => ({ ...prev, [q.id]: 'SI' }))}
                        className={`py-1.5 px-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-1 ${
                          workerAnswersInput[q.id] === 'SI'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Sí (100%)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setWorkerAnswersInput(prev => ({ ...prev, [q.id]: 'PARCIAL' }))}
                        className={`py-1.5 px-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-1 ${
                          workerAnswersInput[q.id] === 'PARCIAL'
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        <span>Parcial (50%)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setWorkerAnswersInput(prev => ({ ...prev, [q.id]: 'NO' }))}
                        className={`py-1.5 px-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-1 ${
                          workerAnswersInput[q.id] === 'NO'
                            ? 'bg-rose-600 text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>No (0%)</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsWorkerSurveyModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs shadow-md"
                >
                  Registrar Encuesta del Trabajador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: CONFIGURAR ENCUESTA SUGERIDA (LÍDER SST)
      ========================================================================= */}
      {isSurveyConfigModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  <span>Configuración de Encuesta Editable (Líder SST)</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Agregue, edite o elimine las preguntas que medirán la eficacia de las comunicaciones.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSurveyConfigModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-xs leading-relaxed">
                💡 <strong>Orientación SG-SST:</strong> Las preguntas evalúan los canales de reporte, divulgación de riesgos, comités (COPASST/Vigía), claridad de mensajes y retroalimentación oportuna (Dec. 1072/15 Art. 2.2.4.6.14).
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="font-bold text-slate-800 text-xs">
                  Banco de Preguntas ({surveyQuestions.length} formuladas):
                </span>
                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="px-2.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-bold text-[11px] flex items-center gap-1 shadow-2xs cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Pregunta</span>
                </button>
              </div>

              {surveyQuestions.map(q => (
                <div key={q.id} className="space-y-2 p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded bg-teal-700 text-white text-[10px] font-black flex items-center justify-center">
                        {q.number}
                      </span>
                      <input
                        type="text"
                        value={q.dimension}
                        onChange={e => {
                          const newDim = e.target.value;
                          setSurveyQuestions(prev => prev.map(item => item.id === q.id ? { ...item, dimension: newDim } : item));
                        }}
                        placeholder="Nombre de la Dimensión (ej: Canales Oficiales)"
                        className="font-bold text-slate-900 border-b border-transparent hover:border-slate-300 focus:border-teal-600 bg-transparent px-1 py-0.5 outline-hidden text-xs"
                      />
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Eliminar esta pregunta"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={q.text}
                    onChange={e => {
                      const newText = e.target.value;
                      setSurveyQuestions(prev => prev.map(item => item.id === q.id ? { ...item, text: newText } : item));
                    }}
                    placeholder="Redacte la pregunta para el trabajador..."
                    className="w-full p-2 text-xs rounded-lg border border-slate-300 bg-white font-medium text-slate-800 focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              ))}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setSurveyQuestions(DEFAULT_SURVEY_QUESTIONS);
                    showNotification('Preguntas sugeridas restauradas', 'info');
                  }}
                  className="text-xs text-purple-700 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Restaurar Preguntas Sugeridas por IA</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsSurveyConfigModalOpen(false)}
                    className="px-3 py-2 rounded-xl text-slate-600 hover:text-slate-800 text-xs font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      saveLocalSurveyQuestions(surveyQuestions);
                      try {
                        await fetch('/api/encuestas.php?accion=guardar_preguntas', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ questions: surveyQuestions })
                        });
                      } catch (e) {}
                      setIsSurveyConfigModalOpen(false);
                      showNotification('✓ Formulario editable de encuesta guardado y sincronizado con éxito', 'success');
                    }}
                    className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs shadow-xs cursor-pointer"
                  >
                    Guardar Formulario
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: COMPARTIR ENLACE DE ENCUESTA CON TRABAJADORES (ENLACE / WHATSAPP / QR)
      ========================================================================= */}
      {isShareSurveyModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden animate-in zoom-in-95 border border-slate-200">
            <div className="p-5 bg-gradient-to-r from-teal-800 to-emerald-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2.5 rounded-xl bg-white/10 backdrop-blur-xs">
                  <Share2 className="w-5 h-5 text-teal-200" />
                </span>
                <div>
                  <h3 className="text-sm font-bold">Compartir Encuesta de Eficacia</h3>
                  <span className="text-[11px] text-teal-100">Enlace directo para trabajadores • Estándar 2.5.1</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsShareSurveyModalOpen(false)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs text-slate-800">
              <div className="p-3.5 rounded-2xl bg-teal-50 border border-teal-200 text-teal-950 space-y-1">
                <span className="font-bold block text-xs">📋 Instrucciones para el Líder SG-SST:</span>
                <p className="text-[11px] text-slate-700 leading-relaxed">
                  Envíe este enlace a sus trabajadores mediante WhatsApp, correo corporativo o publique el código QR en las carteleras informativas. Al ingresar, el trabajador <strong>solo registrará su C.C. y Nombre</strong> y responderá las preguntas configuradas.
                </p>
              </div>

              {/* Caja de Enlace Web Directo */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block text-xs">
                  Enlace Web de la Encuesta Móvil / PC:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={typeof window !== 'undefined' ? `${window.location.origin}/encuesta-eficacia` : 'https://agaesolutions.com/encuesta-eficacia'}
                    className="flex-1 p-2.5 rounded-xl border border-slate-300 font-mono text-xs bg-slate-50 text-slate-700 select-all"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const url = typeof window !== 'undefined' ? `${window.location.origin}/encuesta-eficacia` : 'https://agaesolutions.com/encuesta-eficacia';
                      navigator.clipboard.writeText(url);
                      setSurveyLinkCopied(true);
                      showNotification('✓ Enlace copiado al portapapeles', 'success');
                      setTimeout(() => setSurveyLinkCopied(false), 2500);
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 transition-colors shadow-xs cursor-pointer"
                  >
                    {surveyLinkCopied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                    <span>{surveyLinkCopied ? '¡Copiado!' : 'Copiar'}</span>
                  </button>
                </div>
              </div>

              {/* Botón WhatsApp */}
              <div>
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                    `Hola estimado colaborador, por favor apóyanos respondiendo esta breve encuesta de 2 minutos sobre la eficacia de los canales de comunicación de SST: ${
                      typeof window !== 'undefined' ? `${window.location.origin}/encuesta-eficacia` : 'https://agaesolutions.com/encuesta-eficacia'
                    }`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>Enviar por WhatsApp a los Trabajadores</span>
                </a>
              </div>

              {/* Visualizador de Código QR */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
                <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                  Escanear con Cámara de Teléfono Celular
                </span>
                <div className="flex justify-center">
                  <div className="p-3 bg-white rounded-2xl border-2 border-slate-300 shadow-sm inline-block">
                    {surveyQrCodeUrl ? (
                      <img
                        src={surveyQrCodeUrl}
                        alt="Código QR de Encuesta de Eficacia"
                        className="w-36 h-36 object-contain rounded-lg"
                      />
                    ) : (
                      <div className="w-36 h-36 flex items-center justify-center text-slate-400 text-xs">
                        Generando QR...
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-500 block">
                    Apunta la cámara de cualquier celular para abrir la encuesta al instante
                  </span>
                  {surveyQrCodeUrl && (
                    <a
                      href={surveyQrCodeUrl}
                      download={`QR-Encuesta-Eficacia-${organization.name.replace(/\s+/g, '_')}.png`}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-3 py-1 rounded-lg transition-colors cursor-pointer mt-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Descargar Afiche / Imagen QR</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setIsShareSurveyModalOpen(false)}
                  className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: CÓDIGO QR PÚBLICO Y AFICHE PARA CARTELERA
      ========================================================================= */}
      {isQrPosterModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-4 border-b border-slate-200 bg-teal-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5" />
                <h3 className="text-sm font-bold">Código QR de Reportes Móviles</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsQrPosterModalOpen(false)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 flex flex-col items-center text-center space-y-4">
              <div className="p-4 bg-white rounded-2xl border-2 border-teal-600 shadow-md flex flex-col items-center">
                <div className="w-48 h-48 bg-slate-900 rounded-xl p-3 flex flex-col items-center justify-center text-white relative">
                  <QrCode className="w-36 h-36 text-white" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-10 h-10 bg-white rounded-lg p-1 shadow flex items-center justify-center">
                      <MessageSquareShare className="w-6 h-6 text-teal-700" />
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-slate-800 mt-2">
                  {organization.name}
                </span>
                <span className="text-[11px] text-teal-700 font-bold">
                  Canal Público Sin Autenticación
                </span>
              </div>

              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Afiche para Carteleras de SST</h4>
                <p className="text-xs text-slate-500">
                  Escanee desde cualquier celular para reportar actos, condiciones inseguras o emergencias.
                </p>
              </div>

              <div className="w-full flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleCopyQrLink}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar Enlace</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    window.print();
                    showNotification('Abriendo diálogo de impresión para el afiche QR', 'info');
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs transition-colors shadow-xs flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir Afiche</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
