'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useApp } from '@/lib/store';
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

interface CommunicationModuleProps {
  initialSubTab?: 'DASHBOARD' | 'MATRIX' | 'QR_CENTER' | 'INBOX' | 'STAKEHOLDERS' | 'PROCEDURE' | 'EFFECTIVENESS';
  onNavigateToTab?: (tab: string) => void;
}

export const CommunicationModule: React.FC<CommunicationModuleProps> = ({
  initialSubTab = 'DASHBOARD',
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
  const [activeSubTab, setActiveSubTab] = useState<
    'DASHBOARD' | 'MATRIX' | 'QR_CENTER' | 'INBOX' | 'STAKEHOLDERS' | 'PROCEDURE' | 'EFFECTIVENESS'
  >(initialSubTab);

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

  // ACPM Generation Modal
  const [isAcpmModalOpen, setIsAcpmModalOpen] = useState(false);
  const [acpmReportTarget, setAcpmReportTarget] = useState<SstQrReport | null>(null);
  const [acpmFormData, setAcpmFormData] = useState({
    title: '',
    immediateAction: '',
    correctiveAction: '',
    responsibleName: 'Ing. Marcela Rincón Ortiz',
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
  const [approverName, setApproverName] = useState('Lic. Fernando Ortiz Salazar');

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
    responsibleName: 'Ing. Marcela Rincón Ortiz',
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
        item.topic.toLowerCase().includes(matrixSearch.toLowerCase()) ||
        item.code.toLowerCase().includes(matrixSearch.toLowerCase()) ||
        item.targetAudience.toLowerCase().includes(matrixSearch.toLowerCase()) ||
        item.senderResponsible.toLowerCase().includes(matrixSearch.toLowerCase());
      const matchesType = matrixTypeFilter === 'ALL' || item.type === matrixTypeFilter;
      const matchesStatus = matrixStatusFilter === 'ALL' || item.status === matrixStatusFilter;
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [communicationState.matrix, matrixSearch, matrixTypeFilter, matrixStatusFilter]);

  // Filtered Inbox Reports
  const filteredReports = useMemo(() => {
    return communicationState.reports.filter(r => {
      const matchesSearch =
        r.consecutive.toLowerCase().includes(inboxSearch.toLowerCase()) ||
        r.description.toLowerCase().includes(inboxSearch.toLowerCase()) ||
        r.location.toLowerCase().includes(inboxSearch.toLowerCase()) ||
        (r.reporterName && r.reporterName.toLowerCase().includes(inboxSearch.toLowerCase()));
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
      assignedResponsible: 'Ing. Marcela Rincón (SST)',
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
      responsibleName: report.assignedResponsible || 'Ing. Marcela Rincón Ortiz',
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
      <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-teal-950 text-white p-5 sm:p-6 rounded-2xl shadow-xl border border-teal-800/40 relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-teal-500/20 text-teal-300 border border-teal-400/30 flex items-center gap-1.5">
                <MessageSquareShare className="w-3.5 h-3.5" />
                Estándar 2.5.1 • Decreto 1072 de 2015 Art. 2.2.4.6.14
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white/10 text-slate-200 border border-white/15">
                Resolución 0312 de 2019
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Estado: CUMPLE
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2.5">
              <span>Mecanismos de Comunicación Interna y Externa en SST</span>
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm max-w-3xl leading-relaxed">
              Matriz integral de partes interesadas, canales oficiales de divulgación, Centro de Reportes Móviles mediante Código QR y articulación bidireccional con la Matriz Central de ACPM.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            <button
              onClick={() => setActiveSubTab('QR_CENTER')}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition-all shadow-md active:scale-95"
            >
              <QrCode className="w-4 h-4" />
              <span>Ver Código QR Público</span>
            </button>
            <button
              onClick={() => registerCommunicationInRepository('MATRIZ')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs border border-white/20 transition-all"
              title="Registrar matriz en Repositorio Central (2.2.1)"
            >
              <BookmarkCheck className="w-4 h-4 text-teal-300" />
              <span>Archivar en Repositorio</span>
            </button>
          </div>
        </div>

        {/* Barra de Subpestañas Principales */}
        <div className="mt-6 pt-4 border-t border-teal-800/40 flex flex-wrap gap-2">
          {[
            { id: 'DASHBOARD', label: 'Panel de Control', icon: BarChart3, badge: null },
            { id: 'MATRIX', label: 'Matriz de Comunicaciones', icon: Layers, badge: communicationState.matrix.length },
            { id: 'QR_CENTER', label: 'Centro de Reportes QR', icon: QrCode, badge: 'Móvil' },
            { id: 'INBOX', label: 'Bandeja de Reportes', icon: ShieldAlert, badge: communicationState.reports.filter(r => r.status === 'RECIBIDO' || r.status === 'REQUIERE_ATENCION_INMEDIATA').length || null },
            { id: 'STAKEHOLDERS', label: 'Partes Interesadas & Canales', icon: Users, badge: null },
            { id: 'PROCEDURE', label: 'Procedimiento PR-SGSST-COM-001', icon: FileText, badge: '18 Secc.' },
            { id: 'EFFECTIVENESS', label: 'Evaluación de Eficacia & Informes', icon: Activity, badge: `${metrics.overallEffectivenessScore}%` }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-white text-teal-950 shadow-md font-black'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-teal-700' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {tab.badge !== null && (
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                    isActive ? 'bg-teal-100 text-teal-900' : 'bg-white/10 text-slate-300'
                  }`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          SUBTAB 1: PANEL DE CONTROL E INDICADORES (DASHBOARD)
      ========================================================================= */}
      {activeSubTab === 'DASHBOARD' && (
        <div className="space-y-6">
          {/* Tarjetas de Indicadores Principales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Card 1: Eficacia Global */}
            <div className="glass-card p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Eficacia de Canales</span>
                <span className="p-2 rounded-lg bg-teal-50 text-teal-700"><Activity className="w-4 h-4" /></span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">{metrics.overallEffectivenessScore}%</span>
                <span className="text-xs font-bold text-emerald-600">Conforme Dec. 1072</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Basado en {communicationState.evaluations.length} evaluaciones a trabajadores</p>
            </div>

            {/* Card 2: Ejecución de la Matriz */}
            <div className="glass-card p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Matriz Ejecutada</span>
                <span className="p-2 rounded-lg bg-blue-50 text-blue-700"><Layers className="w-4 h-4" /></span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">{metrics.totalExecuted}/{metrics.totalScheduled}</span>
                <span className="text-xs font-bold text-blue-600">({metrics.executionRate}%)</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">{metrics.totalOverdue} comunicaciones vencidas</p>
            </div>

            {/* Card 3: Reportes Móviles QR */}
            <div className="glass-card p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Reportes QR Recibidos</span>
                <span className="p-2 rounded-lg bg-purple-50 text-purple-700"><QrCode className="w-4 h-4" /></span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">{metrics.totalReports}</span>
                <span className="text-xs font-bold text-amber-600">{metrics.reportsPendingReview} por revisar</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">{metrics.reportsImmediateAttention} requieren atención inmediata</p>
            </div>

            {/* Card 4: Articulación con ACPM */}
            <div className="glass-card p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Articulación ACPM</span>
                <span className="p-2 rounded-lg bg-rose-50 text-rose-700"><ShieldAlert className="w-4 h-4" /></span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">{metrics.reportsLinkedToAcpm}</span>
                <span className="text-xs font-bold text-purple-700">Acciones Centrales</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Trazabilidad en tiempo real con matriz única</p>
            </div>
          </div>

          {/* Gráfico / Distribución por Tipo de Reporte & Tiempos de Respuesta */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Desglose por Tipo de Reporte */}
            <div className="lg:col-span-2 glass-card p-5 rounded-xl border border-slate-200 bg-white shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Distribución de Reportes Recibidos vía QR</h3>
                  <p className="text-xs text-slate-500">Mecanismo ágil de reporte de actos, condiciones, peligros y oportunidades</p>
                </div>
                <button
                  onClick={() => setActiveSubTab('INBOX')}
                  className="text-xs font-bold text-teal-700 hover:text-teal-800 flex items-center gap-1"
                >
                  <span>Ir a Bandeja</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { type: 'CONDICION_INSEGURA', label: 'Condiciones Inseguras', count: metrics.reportsByType.CONDICION_INSEGURA, color: 'border-l-amber-500 bg-amber-50/50' },
                  { type: 'ACTO_INSEGURO', label: 'Actos Inseguros', count: metrics.reportsByType.ACTO_INSEGURO, color: 'border-l-rose-500 bg-rose-50/50' },
                  { type: 'PELIGRO_IDENTIFICADO', label: 'Peligros Identificados', count: metrics.reportsByType.PELIGRO_IDENTIFICADO, color: 'border-l-orange-500 bg-orange-50/50' },
                  { type: 'INCIDENTE_TRABAJO', label: 'Incidentes de Trabajo', count: metrics.reportsByType.INCIDENTE_TRABAJO, color: 'border-l-blue-500 bg-blue-50/50' },
                  { type: 'ACCIDENTE_TRABAJO', label: 'Accidentes de Trabajo', count: metrics.reportsByType.ACCIDENTE_TRABAJO, color: 'border-l-red-600 bg-red-50/50' },
                  { type: 'PROPUESTA_MEJORA', label: 'Propuestas de Mejora', count: metrics.reportsByType.PROPUESTA_MEJORA, color: 'border-l-emerald-500 bg-emerald-50/50' }
                ].map(item => (
                  <div key={item.type} className={`p-3 rounded-lg border border-slate-200 border-l-4 ${item.color}`}>
                    <span className="text-xs font-bold text-slate-600 block">{item.label}</span>
                    <span className="text-xl font-black text-slate-900 mt-1 block">{item.count}</span>
                  </div>
                ))}
              </div>

              {/* Barra de progreso de cumplimiento de atención */}
              <div className="pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                  <span>Tasa de Oportunidad de Respuesta ({metrics.onTimeAttentionPercent}%)</span>
                  <span className="text-slate-500">Tiempo promedio: {metrics.averageAttentionHours} horas</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-teal-600 rounded-full transition-all duration-500"
                    style={{ width: `${metrics.onTimeAttentionPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Accesos Rápidos y Cumplimiento Normativo Decreto 1072 */}
            <div className="glass-card p-5 rounded-xl border border-slate-200 bg-white shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Requisitos Art. 2.2.4.6.14</span>
              </h3>
              
              <ul className="space-y-2.5 text-xs text-slate-600">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Mecanismos para recibir y documentar:</strong> Bandeja central de reportes y catálogo de canales oficiales.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Comunicación interna eficaz:</strong> Matriz con emisor, destinatario, medio y frecuencia.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Mecanismo para reporte de actos/condiciones:</strong> Código QR sin barreras de autenticación.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Derivación a ACPM:</strong> Transmisión directa a la matriz única de acciones preventivas y correctivas.</span>
                </li>
              </ul>

              <div className="p-3 rounded-lg bg-teal-50 border border-teal-200">
                <span className="text-[11px] font-bold text-teal-900 block">Sede Activa para Código QR</span>
                <select
                  value={selectedSite}
                  onChange={e => setSelectedSite(e.target.value)}
                  className="mt-1 w-full text-xs font-medium border border-teal-300 rounded-md p-1.5 bg-white text-slate-800"
                >
                  {(organization.sites || [{ name: 'Sede Principal Bogotá' }, { name: 'Planta de Operaciones Funza' }]).map((s: any) => (
                    <option key={s.name} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUBTAB 2: MATRIZ DE COMUNICACIONES DEL SG-SST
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
          SUBTAB 3: CENTRO DE REPORTES SST MEDIANTE CÓDIGO QR
      ========================================================================= */}
      {activeSubTab === 'QR_CENTER' && (
        <div className="space-y-6">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Panel Izquierdo: Visualización y Descarga del QR Físico */}
            <div className="lg:col-span-5 space-y-4">
              <div className="glass-card p-6 rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col items-center text-center space-y-4">
                
                <div className="w-full flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-xs font-bold text-slate-500 uppercase">Cartelera de Reporte</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 font-bold">Sin Login</span>
                </div>

                {/* Código QR Ilustrativo y Funcional */}
                <div className="p-4 bg-white rounded-2xl border-2 border-teal-600 shadow-md flex flex-col items-center">
                  <div className="w-48 h-48 bg-slate-900 rounded-xl p-3 flex flex-col items-center justify-center text-white relative">
                    <QrCode className="w-36 h-36 text-white" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-10 h-10 bg-white rounded-lg p-1 shadow flex items-center justify-center">
                        <MessageSquareShare className="w-6 h-6 text-teal-700" />
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-700 mt-2">
                    {organization.name}
                  </span>
                  <span className="text-[11px] text-teal-700 font-bold">
                    {selectedSite}
                  </span>
                </div>

                <div className="space-y-1 max-w-xs">
                  <h4 className="text-sm font-bold text-slate-900">Escanee para Reportar</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Abra la cámara de su teléfono móvil para registrar actos inseguros, condiciones o incidentes al instante.
                  </p>
                </div>

                {/* Botones de Acción para el QR */}
                <div className="w-full flex flex-col sm:flex-row gap-2 pt-2">
                  <button
                    onClick={handleCopyQrLink}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-all"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar Enlace</span>
                  </button>
                  <button
                    onClick={() => {
                      window.print();
                      showNotification('Descargando/Imprimiendo afiche con código QR para carteleras', 'success');
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs transition-all shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar Afiche (PDF)</span>
                  </button>
                </div>

                {/* Advertencia de Emergencias */}
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-left text-xs text-rose-900 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="text-[11px] leading-relaxed">
                    <strong>AVISO DE SEGURIDAD:</strong> En caso de <em>riesgo grave o inminente</em>, suspenda de inmediato la labor y active la brigada telefónicamente (Línea interna 123 o al supervisor).
                  </div>
                </div>
              </div>
            </div>

            {/* Panel Derecho: Simulador del Formulario Público Responsive */}
            <div className="lg:col-span-7">
              <div className="glass-card rounded-2xl border border-slate-300 bg-slate-100 shadow-md overflow-hidden max-w-lg mx-auto">
                
                {/* Marco de Simulación Móvil */}
                <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-teal-400" />
                    <span className="font-bold">Vista Móvil del Reportante</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">Sin clave requerida</span>
                </div>

                <div className="p-5 bg-white space-y-4 max-h-[640px] overflow-y-auto">
                  
                  {simulatorSuccessTicket ? (
                    <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                      <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                        <Check className="w-6 h-6 stroke-[3]" />
                      </div>
                      <h3 className="text-base font-black text-slate-900">¡Reporte Recibido con Éxito!</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Su reporte ha sido recibido por el área de Seguridad y Salud en el Trabajo de <strong>{organization.name}</strong>.
                      </p>
                      <div className="p-3 bg-white rounded-xl border border-emerald-200 inline-block font-mono font-bold text-emerald-900 text-sm">
                        Radicado: {simulatorSuccessTicket}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Agradecemos su compromiso con la prevención y el cuidado de todos.
                      </p>
                      <button
                        onClick={() => setSimulatorSuccessTicket(null)}
                        className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold hover:bg-teal-600 transition-all"
                      >
                        Realizar otro reporte
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSimulatorSubmit} className="space-y-4">
                      
                      <div className="border-b border-slate-100 pb-3">
                        <span className="text-[10px] font-bold uppercase text-teal-700 tracking-wider block">
                          Formulario de Reporte de SST
                        </span>
                        <h3 className="text-base font-black text-slate-900">{organization.name}</h3>
                        <span className="text-xs text-slate-500">Sede: {selectedSite}</span>
                      </div>

                      {/* Tipo de Reporte */}
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          ¿Qué situación desea reportar? *
                        </label>
                        <select
                          value={simulatorReportType}
                          onChange={e => setSimulatorReportType(e.target.value as QrReportType)}
                          className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800 font-medium"
                          required
                        >
                          <option value="CONDICION_INSEGURA">⚠️ Condición Insegura (Infraestructura, cables, pisos, equipos)</option>
                          <option value="ACTO_INSEGURO">👤 Acto Inseguro (Comportamiento sin protección)</option>
                          <option value="PELIGRO_IDENTIFICADO">🔥 Peligro Identificado (Riesgo químico, mecánico, eléctrico)</option>
                          <option value="INCIDENTE_TRABAJO">⚡ Incidente de Trabajo (Casi-accidente sin lesión)</option>
                          <option value="ACCIDENTE_TRABAJO">🚑 Accidente de Trabajo (Lesión ocurrida)</option>
                          <option value="PROPUESTA_MEJORA">💡 Propuesta de Mejora en SST</option>
                          <option value="OTRO_SST">📌 Otro Asunto de SST</option>
                        </select>
                      </div>

                      {/* Ubicación / Lugar */}
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Lugar exacto o área donde ocurre *
                        </label>
                        <input
                          type="text"
                          placeholder="Ej: Pasillo de empaque, escaleras torre B, taller..."
                          value={simulatorLocation}
                          onChange={e => setSimulatorLocation(e.target.value)}
                          className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                          required
                        />
                      </div>

                      {/* Nivel de Riesgo Estimado */}
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Nivel de riesgo estimado
                        </label>
                        <div className="grid grid-cols-4 gap-1.5 text-center">
                          {[
                            { id: 'BAJO', label: 'Bajo', color: 'border-slate-300' },
                            { id: 'MEDIO', label: 'Medio', color: 'border-amber-400' },
                            { id: 'ALTO', label: 'Alto', color: 'border-orange-500' },
                            { id: 'GRAVE_INMINENTE', label: 'Grave/Inminente', color: 'border-rose-600' }
                          ].map(r => (
                            <button
                              type="button"
                              key={r.id}
                              onClick={() => setSimulatorRisk(r.id as any)}
                              className={`p-1.5 rounded-lg border text-[11px] font-bold transition-all ${
                                simulatorRisk === r.id
                                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                                  : 'bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              {r.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Descripción */}
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Descripción detallada de lo sucedido o detectado *
                        </label>
                        <textarea
                          rows={3}
                          placeholder="Describa con claridad qué ocurre, herramientas involucradas o causas visibles..."
                          value={simulatorDescription}
                          onChange={e => setSimulatorDescription(e.target.value)}
                          className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                          required
                        />
                      </div>

                      {/* Medida inmediata */}
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Medida inmediata adoptada (si aplicó alguna)
                        </label>
                        <input
                          type="text"
                          placeholder="Ej: Se acordonó el área, se detuvo la labor..."
                          value={simulatorImmediateAction}
                          onChange={e => setSimulatorImmediateAction(e.target.value)}
                          className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                        />
                      </div>

                      {/* Foto / Adjunto Opcional */}
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Fotografía de la situación (Opcional)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="URL de fotografía o soporte..."
                            value={simulatorPhotoUrl}
                            onChange={e => setSimulatorPhotoUrl(e.target.value)}
                            className="flex-1 p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() => setSimulatorPhotoUrl('https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&q=80')}
                            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1"
                            title="Insertar foto de prueba"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>Ejemplo</span>
                          </button>
                        </div>
                      </div>

                      {/* Anónimo vs Datos de Contacto */}
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={simulatorIsAnonymous}
                            onChange={e => setSimulatorIsAnonymous(e.target.checked)}
                            className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 w-4 h-4"
                          />
                          <span className="text-xs font-bold text-slate-800">
                            Deseo enviar este reporte de forma anónima
                          </span>
                        </label>

                        {!simulatorIsAnonymous && (
                          <div className="pt-2 space-y-2 animate-in fade-in">
                            <input
                              type="text"
                              placeholder="Nombre completo"
                              value={simulatorReporterName}
                              onChange={e => setSimulatorReporterName(e.target.value)}
                              className="w-full p-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-800"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                placeholder="Teléfono"
                                value={simulatorReporterPhone}
                                onChange={e => setSimulatorReporterPhone(e.target.value)}
                                className="w-full p-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-800"
                              />
                              <input
                                type="email"
                                placeholder="Correo"
                                value={simulatorReporterEmail}
                                onChange={e => setSimulatorReporterEmail(e.target.value)}
                                className="w-full p-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-800"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Botón de Envío */}
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all active:scale-98"
                      >
                        <Send className="w-4 h-4" />
                        <span>Enviar Reporte a SST</span>
                      </button>

                      <p className="text-[10px] text-center text-slate-400">
                        Protegido por la Ley 1581 de 2012 de Protección de Datos Personales.
                      </p>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUBTAB 4: BANDEJA DE GESTIÓN INTERNA DE REPORTES
      ========================================================================= */}
      {activeSubTab === 'INBOX' && (
        <div className="space-y-4">
          
          {/* Barra de Filtros de la Bandeja */}
          <div className="glass-card p-4 rounded-xl border border-slate-200 bg-white shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por radicado, descripción, lugar..."
                  value={inboxSearch}
                  onChange={e => setInboxSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <select
                value={inboxTypeFilter}
                onChange={e => setInboxTypeFilter(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700"
              >
                <option value="ALL">Todos los tipos</option>
                <option value="CONDICION_INSEGURA">Condición Insegura</option>
                <option value="ACTO_INSEGURO">Acto Inseguro</option>
                <option value="PELIGRO_IDENTIFICADO">Peligro Identificado</option>
                <option value="INCIDENTE_TRABAJO">Incidente</option>
                <option value="ACCIDENTE_TRABAJO">Accidente</option>
                <option value="PROPUESTA_MEJORA">Mejora</option>
              </select>

              <select
                value={inboxPriorityFilter}
                onChange={e => setInboxPriorityFilter(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700"
              >
                <option value="ALL">Todas las prioridades</option>
                <option value="CRITICA_INMEDIATA">Crítica Inmediata</option>
                <option value="ALTA">Alta</option>
                <option value="MEDIA">Media</option>
                <option value="BAJA">Baja</option>
              </select>

              <select
                value={inboxStatusFilter}
                onChange={e => setInboxStatusFilter(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700"
              >
                <option value="ALL">Todos los estados</option>
                <option value="RECIBIDO">Recibido</option>
                <option value="REQUIERE_ATENCION_INMEDIATA">Requiere Atención</option>
                <option value="EN_GESTION">En Gestión</option>
                <option value="VINCULADO_ACPM">Con ACPM</option>
                <option value="ATENDIDO_PENDIENTE_VERIFICACION">Atendido</option>
                <option value="CERRADO">Cerrado</option>
                <option value="NO_PROCEDE">No Procede</option>
              </select>
            </div>

            <span className="text-xs font-bold text-slate-500">
              Total: {filteredReports.length} reportes
            </span>
          </div>

          {/* Tabla de la Bandeja */}
          <div className="glass-card rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3">Radicado</th>
                    <th className="p-3">Fecha</th>
                    <th className="p-3">Sede & Lugar</th>
                    <th className="p-3">Tipo de Reporte</th>
                    <th className="p-3">Descripción</th>
                    <th className="p-3">Prioridad</th>
                    <th className="p-3">Responsable</th>
                    <th className="p-3">Estado</th>
                    <th className="p-3">ACPM Vinculada</th>
                    <th className="p-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {filteredReports.map(report => (
                    <tr key={report.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 font-mono font-bold text-teal-800">{report.consecutive}</td>
                      <td className="p-3 text-slate-600 whitespace-nowrap">{report.reportDate}</td>
                      <td className="p-3 max-w-[160px]">
                        <span className="font-bold text-slate-900 block truncate">{report.siteName}</span>
                        <span className="text-[11px] text-slate-500 truncate block">{report.location}</span>
                      </td>
                      <td className="p-3">
                        <span className="font-semibold text-slate-800">
                          {getReportTypeLabel(report.reportType)}
                        </span>
                      </td>
                      <td className="p-3 max-w-[240px]">
                        <p className="line-clamp-2 text-slate-700">{report.description}</p>
                      </td>
                      <td className="p-3">{getPriorityBadge(report.priority)}</td>
                      <td className="p-3 text-[11px] text-slate-600">
                        {report.assignedResponsible || 'Sin asignar'}
                      </td>
                      <td className="p-3">{getStatusBadge(report.status)}</td>
                      <td className="p-3">
                        {report.linkedAcpmCode ? (
                          <span className="inline-flex items-center gap-1 font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                            <ShieldAlert className="w-3 h-3" />
                            {report.linkedAcpmCode}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Ninguna</span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedReportDetail(report)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                            title="Ver detalle y gestionar"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {!report.linkedAcpmId && (
                            <button
                              onClick={() => handleOpenAcpmFromReport(report)}
                              className="px-2 py-1 rounded-lg bg-purple-700 hover:bg-purple-600 text-white font-bold text-[11px] flex items-center gap-1 shadow-xs"
                              title="Generar acción en la Matriz Central ACPM"
                            >
                              <Plus className="w-3 h-3" />
                              <span>ACPM</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredReports.length === 0 && (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-slate-400">
                        No hay reportes en la bandeja que coincidan con los criterios seleccionados.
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
          SUBTAB 5: PARTES INTERESADAS Y CANALES OFICIALES
      ========================================================================= */}
      {activeSubTab === 'STAKEHOLDERS' && (
        <div className="space-y-6">
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Partes Interesadas Internas y Externas */}
            <div className="glass-card p-5 rounded-xl border border-slate-200 bg-white shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Users className="w-4 h-4 text-teal-700" />
                    <span>Catálogo de Partes Interesadas</span>
                  </h3>
                  <p className="text-xs text-slate-500">Actores identificados para el flujo de comunicación interna y externa</p>
                </div>
                <button
                  onClick={() => {
                    const name = prompt('Nombre de la parte interesada:');
                    if (name) {
                      addCommunicationStakeholder({
                        name,
                        type: 'INTERNA',
                        category: 'Comité / Área',
                        isActive: true,
                        description: 'Registrada por el responsable de SST'
                      });
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar</span>
                </button>
              </div>

              <div className="space-y-2.5 max-h-[500px] overflow-y-auto">
                {communicationState.stakeholders.map(stk => (
                  <div key={stk.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.2 rounded text-[10px] font-bold ${
                          stk.type === 'INTERNA' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                        }`}>
                          {stk.type}
                        </span>
                        <span className="text-xs font-bold text-slate-900">{stk.name}</span>
                      </div>
                      <p className="text-[11px] text-slate-600">{stk.description}</p>
                      {stk.contactPerson && (
                        <span className="text-[10px] text-slate-500 block">
                          Contacto: {stk.contactPerson} {stk.email ? `• ${stk.email}` : ''}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-200 shrink-0">
                      {stk.category}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Catálogo Oficial de Canales */}
            <div className="glass-card p-5 rounded-xl border border-slate-200 bg-white shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Radio className="w-4 h-4 text-teal-700" />
                    <span>Canales y Medios de Comunicación</span>
                  </h3>
                  <p className="text-xs text-slate-500">Mecanismos autorizados para divulgación y reporte</p>
                </div>
                <button
                  onClick={() => {
                    const name = prompt('Nombre del nuevo canal:');
                    if (name) {
                      addCommunicationChannel({
                        name,
                        type: 'DIGITAL',
                        description: 'Canal configurado en la plataforma',
                        isActive: true,
                        supportsEvidence: true
                      });
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar</span>
                </button>
              </div>

              <div className="space-y-2.5 max-h-[500px] overflow-y-auto">
                {communicationState.channels.map(chn => (
                  <div key={chn.id} className="p-3 rounded-lg border border-slate-200 bg-white flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.2 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                          {chn.type}
                        </span>
                        <span className="text-xs font-bold text-slate-900">{chn.name}</span>
                      </div>
                      <p className="text-[11px] text-slate-600">{chn.description}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {chn.supportsEvidence && (
                        <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                          Guarda Evidencia
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUBTAB 6: PROCEDIMIENTO DOCUMENTADO (PR-SGSST-COM-001)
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
      {activeSubTab === 'EFFECTIVENESS' && (
        <div className="space-y-6">
          
          {/* Header de Eficacia */}
          <div className="glass-card p-5 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-teal-700" />
                <span>Evaluación de Eficacia de los Canales de Comunicación</span>
              </h3>
              <p className="text-xs text-slate-500">
                Verificación periódica del nivel de conocimiento, uso y satisfacción de los mecanismos por parte de los trabajadores.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsEvalModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs shadow-sm transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Registrar Evaluación</span>
              </button>
              <button
                onClick={() => registerCommunicationInRepository('INFORME_DIAGNOSTICO')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-all"
              >
                <BookmarkCheck className="w-3.5 h-3.5 text-teal-700" />
                <span>Generar Informe Oficial (IF-001)</span>
              </button>
            </div>
          </div>

          {/* Listado de Evaluaciones Realizadas */}
          <div className="space-y-3">
            {communicationState.evaluations.map(evaluation => (
              <div key={evaluation.id} className="glass-card p-5 rounded-xl border border-slate-200 bg-white shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-slate-500">{evaluation.date}</span>
                    <h4 className="text-xs font-bold text-slate-900">{evaluation.mechanismEvaluated}</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-500">Muestra: {evaluation.sampleSize} personas</span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Puntaje: {evaluation.scorePercent}%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700">
                  <div>
                    <strong className="text-slate-900 block mb-0.5">Método de Evaluación:</strong>
                    <p className="text-slate-600">{evaluation.evaluationMethod}</p>

                    <strong className="text-slate-900 block mt-2 mb-0.5">Dificultades Identificadas:</strong>
                    <p className="text-slate-600">{evaluation.identifiedDifficulties}</p>
                  </div>
                  <div>
                    <strong className="text-slate-900 block mb-0.5">Retroalimentación de los Trabajadores:</strong>
                    <p className="text-slate-600">{evaluation.workerFeedback}</p>

                    <strong className="text-slate-900 block mt-2 mb-0.5">Acciones Derivadas de Mejora:</strong>
                    <p className="text-slate-600">{evaluation.derivedActions}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                  <span>Evaluador: {evaluation.responsibleName}</span>
                  <span>Próximo seguimiento: {evaluation.followUpDate}</span>
                </div>
              </div>
            ))}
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
                  <input
                    type="text"
                    value={acpmFormData.responsibleName}
                    onChange={e => setAcpmFormData(prev => ({ ...prev, responsibleName: e.target.value }))}
                    className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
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
                  <input
                    type="text"
                    value={matrixFormData.senderResponsible || 'Responsable SG-SST'}
                    onChange={e => setMatrixFormData(prev => ({ ...prev, senderResponsible: e.target.value }))}
                    className="w-full p-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"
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

    </div>
  );
};
