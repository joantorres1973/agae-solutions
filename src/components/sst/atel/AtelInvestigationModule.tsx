// src/components/sst/atel/AtelInvestigationModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import {
  AtelEventType,
  AtelSeverity,
  AtelRecord,
  InvestigationRes1401Details
} from '@/types/atel-investigation';
import {
  ShieldAlert,
  AlertTriangle,
  FileText,
  Activity,
  Users,
  Send,
  Building2,
  FolderArchive,
  Search,
  Filter,
  PlusCircle,
  CheckCircle2,
  Clock,
  ChevronRight,
  TrendingUp,
  FileCheck2,
  AlertCircle,
  Eye,
  Award,
  Zap,
  Check,
  X,
  Stethoscope,
  Sparkles,
  RefreshCw,
  GitCommit,
  Layers,
  ArrowRight
} from 'lucide-react';

export const AtelInvestigationModule: React.FC = () => {
  const {
    atelGlobalState,
    addAtelRecord,
    updateAtelRecord,
    addInvestigationToAtel,
    transmitInvestigationToArl,
    generateAcpmFromAtel,
    updateAtelProcedureSection,
    resetAtelProcedureSectionToDefault,
    approveAtelProcedure,
    registerAtelInRepository,
    showNotification
  } = useApp();

  type TabKey =
    | 'DASHBOARD'
    | 'EVENTS_FURAT'
    | 'INVESTIGATION_RES1401'
    | 'ROOT_CAUSE_ANALYSIS'
    | 'ACTION_PLAN_ACPM'
    | 'ARL_TRANSMISSION'
    | 'PROCEDURE';

  const [activeTab, setActiveTab] = useState<TabKey>('DASHBOARD');

  // Search & Filter for events
  const [eventSearch, setEventSearch] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState<'TODOS' | AtelEventType>('TODOS');
  const [severityFilter, setSeverityFilter] = useState<'TODOS' | AtelSeverity>('TODOS');
  const [investigationStatusFilter, setInvestigationStatusFilter] = useState<'TODOS' | 'PENDIENTE' | 'INVESTIGADO_CERRADO'>('TODOS');

  // Selected event for detailed investigation modal or drawer
  const [selectedEventId, setSelectedEventId] = useState<string>(atelGlobalState.records[0]?.id || '');
  const selectedEvent = useMemo(() => {
    return atelGlobalState.records.find(r => r.id === selectedEventId) || atelGlobalState.records[0];
  }, [atelGlobalState.records, selectedEventId]);

  // Modal: New ATEL event registration
  const [isNewEventModalOpen, setIsNewEventModalOpen] = useState(false);
  const [newEventWorkerName, setNewEventWorkerName] = useState('');
  const [newEventDocNumber, setNewEventDocNumber] = useState('');
  const [newEventPosition, setNewEventPosition] = useState('Operario de Ensamble y Mecanizado');
  const [newEventArea, setNewEventArea] = useState('Planta Principal - Mecanizado');
  const [newEventType, setNewEventType] = useState<AtelEventType>('ACCIDENTE_TRABAJO');
  const [newEventSeverity, setNewEventSeverity] = useState<AtelSeverity>('LEVE');
  const [newEventDate, setNewEventDate] = useState('2026-03-15');
  const [newEventTime, setNewEventTime] = useState('10:30');
  const [newEventDescription, setNewEventDescription] = useState('');
  const [newEventInjuryType, setNewEventInjuryType] = useState('Herida lacerante / contusión');
  const [newEventBodyPart, setNewEventBodyPart] = useState('Mano y Dedos (Miembro superior)');
  const [newEventDaysDisability, setNewEventDaysDisability] = useState<number>(3);
  const [newEventArlFiling, setNewEventArlFiling] = useState('');

  // Modal: Quick Investigation Res. 1401
  const [isInvestigationModalOpen, setIsInvestigationModalOpen] = useState(false);
  const [investSummary, setInvestSummary] = useState('');
  const [investCausesSummary, setInvestCausesSummary] = useState('');
  const [investMethod, setInvestMethod] = useState<'ISHIKAWA_ESPINA_PESCADO' | 'ARBOL_DE_CAUSAS' | '5_PORQUES'>('ISHIKAWA_ESPINA_PESCADO');
  const [investLeadName, setInvestLeadName] = useState('Ing. Marcela Rincón Ortiz');
  const [investLeadLicense, setInvestLeadLicense] = useState('Lic. SST Res. 45892-2023 SDS Vigente');

  // Modal: ARL Transmission
  const [isArlTransModalOpen, setIsArlTransModalOpen] = useState(false);
  const [arlTransmissionFilingRef, setArlTransmissionFilingRef] = useState('');

  // Modal: Generate ACPM
  const [isAcpmModalOpen, setIsAcpmModalOpen] = useState(false);
  const [acpmDescription, setAcpmDescription] = useState('');
  const [acpmResponsible, setAcpmResponsible] = useState('Ing. Marcela Rincón Ortiz (Líder SST)');
  const [acpmDueDate, setAcpmDueDate] = useState('2026-04-15');

  // Filtered Events
  const filteredEvents = useMemo(() => {
    return atelGlobalState.records.filter(r => {
      const matchSearch =
        r.workerName.toLowerCase().includes(eventSearch.toLowerCase()) ||
        r.documentNumber.includes(eventSearch) ||
        r.code.toLowerCase().includes(eventSearch.toLowerCase()) ||
        r.furatDetails.injuryType.toLowerCase().includes(eventSearch.toLowerCase()) ||
        r.furatDetails.bodyPartAffected.toLowerCase().includes(eventSearch.toLowerCase());

      const matchType = eventTypeFilter === 'TODOS' || r.eventType === eventTypeFilter;
      const matchSeverity = severityFilter === 'TODOS' || r.severity === severityFilter;
      const matchInvest =
        investigationStatusFilter === 'TODOS' || r.investigationStatus === investigationStatusFilter;

      return matchSearch && matchType && matchSeverity && matchInvest;
    });
  }, [atelGlobalState.records, eventSearch, eventTypeFilter, severityFilter, investigationStatusFilter]);

  // KPIs
  const kpiData = useMemo(() => {
    const totalRecords = atelGlobalState.records.length;
    const accidents = atelGlobalState.records.filter(r => r.eventType === 'ACCIDENTE_TRABAJO').length;
    const severeAccidents = atelGlobalState.records.filter(r => r.severity === 'GRAVE' || r.severity === 'MORTAL').length;
    const incidents = atelGlobalState.records.filter(r => r.eventType === 'INCIDENTE_CASI_ACCIDENTE').length;
    const diseases = atelGlobalState.records.filter(r => r.eventType === 'ENFERMEDAD_LABORAL').length;
    const investigated = atelGlobalState.records.filter(r => r.investigationStatus === 'INVESTIGADO_CERRADO').length;
    const totalDisabilityDays = atelGlobalState.records.reduce((acc, curr) => acc + curr.daysOfDisability, 0);

    // Latest monthly statistics
    const latestMonth = atelGlobalState.monthlyStats[atelGlobalState.monthlyStats.length - 1];
    const avgIf = latestMonth ? latestMonth.frequencyIndexIf : 0;
    const avgIs = latestMonth ? latestMonth.severityIndexIs : 0;
    const avgIli = latestMonth ? latestMonth.iliIndex : 0;

    return {
      totalRecords,
      accidents,
      severeAccidents,
      incidents,
      diseases,
      investigated,
      investigationPercentage: totalRecords > 0 ? Math.round((investigated / totalRecords) * 100) : 100,
      totalDisabilityDays,
      avgIf,
      avgIs,
      avgIli
    };
  }, [atelGlobalState.records, atelGlobalState.monthlyStats]);

  // Handle Event Creation
  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventWorkerName.trim() || !newEventDocNumber.trim() || !newEventDescription.trim()) {
      showNotification('Por favor complete los campos obligatorios del evento', 'warning');
      return;
    }

    const todayStr = new Date().toISOString().substring(0, 10);
    const radArl = newEventArlFiling.trim() || `FURAT-ARL-2026-${Date.now().toString().slice(-4)}`;

    addAtelRecord({
      eventType: newEventType,
      severity: newEventSeverity,
      workerId: `W-${Date.now().toString().slice(-4)}`,
      workerName: newEventWorkerName,
      documentNumber: newEventDocNumber,
      position: newEventPosition,
      area: newEventArea,
      eventDate: `${newEventDate} ${newEventTime}`,
      furatNumber: radArl,
      daysOfDisability: newEventDaysDisability,
      furatDetails: {
        filingNumber: radArl,
        eventDateTime: `${newEventDate} ${newEventTime}`,
        reportDateTime: `${todayStr} 08:30`,
        isReportWithin2BusinessDays: true,
        arlName: 'ARL Positiva Compañía de Seguros S.A.',
        epsName: 'EPS Sanitas',
        afpName: 'Porvenir',
        accidentSite: 'DENTRO_EMPRESA',
        siteZone: 'URBANA',
        areaName: newEventArea,
        activityBeingPerformed: 'Operación regular en puesto de trabajo',
        wasRegularTask: true,
        accidentType: 'PROPIO_TRABAJO',
        bodyPartAffected: newEventBodyPart,
        injuryType: newEventInjuryType,
        accidentAgent: 'Herramienta de Planta / Maquinaria',
        accidentMechanism: 'Atrapamiento o golpe en punto de operación',
        eventNarrative: newEventDescription,
        witnesses: [
          {
            name: 'Carlos Andrés Méndez',
            position: 'Técnico de Mantenimiento',
            contactPhone: '312-5550192'
          }
        ]
      }
    });

    setIsNewEventModalOpen(false);
    setNewEventWorkerName('');
    setNewEventDocNumber('');
    setNewEventDescription('');
  };

  // Handle Investigation Creation
  const handleSaveInvestigation = () => {
    if (!selectedEvent) return;

    const todayStr = new Date().toISOString().substring(0, 10);

    const investigationDetails: InvestigationRes1401Details = {
      investigationCode: `INV-1401-2026-${String(selectedEvent.id).slice(-3)}`,
      investigationDate: todayStr,
      isWithin15CalendarDays: true,
      team: {
        immediateSupervisor: {
          name: 'Ing. Rodrigo Cárdenas',
          role: 'Jefe Inmediato / Supervisor de Producción',
          documentNumber: '79.654.120',
          signatureSigned: true,
          signedAt: `${todayStr} 10:00`,
          signatureToken: `SIG-SUP-INV-${Date.now()}`
        },
        sstLeader: {
          name: investLeadName,
          role: 'Responsable SG-SST',
          documentNumber: '1.020.784.952',
          licenseNumber: investLeadLicense,
          signatureSigned: true,
          signedAt: `${todayStr} 10:15`,
          signatureToken: `SIG-SST-INV-${Date.now()}`
        },
        copasstRepresentative: {
          name: 'Sandra Patricia Rojas',
          role: 'Presidente del COPASST',
          documentNumber: '80.124.589',
          signatureSigned: true,
          signedAt: `${todayStr} 10:30`,
          signatureToken: `SIG-COP-INV-${Date.now()}`
        }
      },
      methodology: investMethod,
      chronologicalEventSequence: [
        `${selectedEvent.eventDate} - Inicio de actividades operativas en ${selectedEvent.area}.`,
        `${selectedEvent.eventDate} - El colaborador realiza maniobras en puesto de trabajo.`,
        `${selectedEvent.eventDate} - Ocurre el evento no deseado: ${selectedEvent.furatDetails.bodyPartAffected}.`,
        `${selectedEvent.eventDate} - Parada de emergencia y primeros auxilios en sitio.`
      ],
      immediateCauses: {
        unsafeActs: [
          'Manipulación de mecanismo en movimiento sin bloqueo de energía previa.',
          'Intervención manual de componentes sin verificar desenergización LOTO.'
        ],
        unsafeConditions: [
          'Guardas perimetrales desajustadas en punto de operación.',
          'Pedal o interruptor sin cubierta protectora contra pisadas accidentales.'
        ]
      },
      basicCauses: {
        personalFactors: [
          'Exceso de confianza en tarea repetitiva rutinaria.',
          'Prisa operativa en alistamiento de máquina.'
        ],
        jobFactors: [
          'Mantenimiento preventivo de barreras mecánicas y sensores con frecuencia insuficiente.',
          'Procedimiento operativo sin paso obligatorio de bloqueo desenergizado.'
        ]
      },
      ishikawaAnalysis: {
        manpower: ['Capacitación en LOTO vencida hace 3 meses', 'Falta de reinducción específica'],
        machinery: ['Sensor de corte con holgura', 'Pedal sin resguardo basculante'],
        methods: ['Procedimiento seguro no incluye paso explícito de desenergización'],
        materials: ['Pieza metálica con vibración irregular'],
        environment: ['Nivel de iluminación en cabina por debajo de 300 Lux'],
        measurement: ['Inspección preoperacional sin chequeo de microswitch de seguridad']
      },
      whysAnalysis: [
        { question: '¿Por qué ocurrió la lesión?', answer: 'El operario tuvo contacto directo con parte móvil.' },
        { question: '¿Por qué hubo contacto con la parte móvil?', answer: 'La guarda retráctil estaba abierta durante el ajuste.' },
        { question: '¿Por qué estaba abierta la guarda?', answer: 'Para poder observar la alineación milimétrica de la pieza.' },
        { question: '¿Por qué no se detuvo el motor al abrir la guarda?', answer: 'El enclavamiento de seguridad estaba desajustado.' },
        { question: '¿Por qué estaba desajustado el enclavamiento?', answer: 'Causa Raíz: Ausencia de procedimiento de bloqueo LOTO y verificación preoperacional estricta.' }
      ],
      rootCauseSummary: investCausesSummary || 'Ausencia de resguardo mecánico interbloqueado y falta de aplicación estricta del procedimiento de bloqueo LOTO.',
      actionPlan: [
        {
          id: `act-${Date.now()}-1`,
          hierarchyLevel: 'INGENIERIA',
          measureDescription: 'Instalar microswitch de seguridad con enclavamiento magnético redundante en cabina.',
          responsibleName: 'Ing. Rodrigo Cárdenas (Mantenimiento)',
          targetDate: '2026-03-30',
          status: 'EN_EJECUCION'
        },
        {
          id: `act-${Date.now()}-2`,
          hierarchyLevel: 'ADMINISTRATIVO',
          measureDescription: 'Actualizar procedimiento operativo estandarizado POE-PROD-014 e impartir entrenamiento LOTO.',
          responsibleName: 'Ing. Marcela Rincón (SST)',
          targetDate: '2026-04-10',
          status: 'PENDIENTE'
        }
      ],
      transmittedToArl: selectedEvent.severity === 'LEVE',
      arlTransmissionDate: selectedEvent.severity === 'LEVE' ? todayStr : undefined,
      arlFilingReference: selectedEvent.severity === 'LEVE' ? `POS-RAD-INV-2026-${Date.now().toString().slice(-5)}` : undefined,
      closureStatus: 'EN_IMPLEMENTACION'
    };

    addInvestigationToAtel(selectedEvent.id, investigationDetails);
    setIsInvestigationModalOpen(false);
  };

  // Handle Transmit to ARL
  const handleTransmitArl = () => {
    if (!selectedEvent) return;
    const ref = arlTransmissionFilingRef.trim() || `POS-RAD-INV-2026-${Date.now().toString().slice(-5)}`;
    transmitInvestigationToArl(selectedEvent.id, ref);
    setIsArlTransModalOpen(false);
  };

  // Handle ACPM Generation
  const handleGenerateAcpm = () => {
    if (!selectedEvent) return;
    generateAcpmFromAtel(selectedEvent.id, acpmDescription, acpmResponsible, acpmDueDate);
    setIsAcpmModalOpen(false);
    setAcpmDescription('');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-rose-950 to-slate-900 p-6 md:p-8 border border-rose-800/40 shadow-2xl text-white">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold uppercase tracking-wider">
              <ShieldAlert className="w-3.5 h-3.5" />
              Estándares 3.2.1, 3.2.2 y 3.2.3 • Resolución 0312 de 2019
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
              Investigación de Incidentes, Accidentes y Enfermedades Laborales (ATEL)
            </h1>
            <p className="text-slate-300 text-sm max-w-3xl leading-relaxed">
              Gestión integral bajo <strong className="text-white">Resolución 1401 de 2007</strong>, reporte <strong className="text-white">FURAT / FUREL</strong> en 2 días hábiles (Res. 156/2005), investigación oficial con equipo tripartito en 15 días calendario, metodologías causales (Ishikawa 6M y 5 Porqués), vinculación directa con <strong className="text-white">ACPM</strong> y archivo obligatorio a 20 años en el SG-SST (Dec. 1072/15 Art. 2.2.4.6.13).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => setIsNewEventModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white font-medium text-sm shadow-lg shadow-rose-900/40 transition-all border border-rose-500/30"
            >
              <PlusCircle className="w-4 h-4" />
              Notificar Evento / FURAT
            </button>
            <button
              onClick={() => registerAtelInRepository()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 font-medium text-sm border border-slate-700 transition-all shadow-md"
            >
              <FolderArchive className="w-4 h-4 text-rose-400" />
              Archivar en Repositorio 20 Años
            </button>
          </div>
        </div>

        {/* Top Badges Bar */}
        <div className="mt-6 pt-5 border-t border-rose-900/50 flex flex-wrap items-center gap-4 text-xs text-slate-300">
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-rose-400" />
            <span>Reporte ARL/EPS: <strong>Máx. 2 días hábiles (Res. 156/05)</strong></span>
          </div>
          <div className="w-1.5 h-1.5 rounded-full bg-rose-500/60 hidden sm:block" />
          <div className="flex items-center gap-1.5">
            <Users className="w-4 h-4 text-amber-400" />
            <span>Investigación: <strong>Equipo Tripartito en 15 días (Res. 1401/07)</strong></span>
          </div>
          <div className="w-1.5 h-1.5 rounded-full bg-rose-500/60 hidden sm:block" />
          <div className="flex items-center gap-1.5">
            <Send className="w-4 h-4 text-sky-400" />
            <span>Remisión ARL Graves/Mortales: <strong>Obligatoria dentro de los 15 días</strong></span>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 overflow-x-auto no-scrollbar gap-2 pb-1">
        {[
          { key: 'DASHBOARD', label: '1. Tablero de Estadísticas & KPIs', icon: Activity },
          { key: 'EVENTS_FURAT', label: '2. Bandeja de Eventos & FURAT / FUREL', icon: FileText },
          { key: 'INVESTIGATION_RES1401', label: '3. Expediente de Investigación Res. 1401', icon: ShieldAlert },
          { key: 'ROOT_CAUSE_ANALYSIS', label: '4. Análisis de Causa Raíz (Ishikawa & 5P)', icon: GitCommit },
          { key: 'ACTION_PLAN_ACPM', label: '5. Plan de Medidas & ACPM Vinculadas', icon: CheckCircle2 },
          { key: 'ARL_TRANSMISSION', label: '6. Remisión Oficial a la ARL', icon: Send },
          { key: 'PROCEDURE', label: '7. Procedimiento Oficial PR-SGSST-INV-001 (18 Sec)', icon: FileCheck2 }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as TabKey)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all ${
                isActive
                  ? 'border-rose-600 text-rose-600 dark:text-rose-400 dark:border-rose-400 font-semibold bg-rose-50/50 dark:bg-rose-950/20 rounded-t-lg'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:border-slate-300'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'}`} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: DASHBOARD */}
      {activeTab === 'DASHBOARD' && (
        <div className="space-y-6">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Total Eventos Registrados
                </span>
                <span className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400">
                  <ShieldAlert className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  {kpiData.totalRecords}
                </span>
                <span className="text-xs text-rose-600 font-medium">Año 2026</span>
              </div>
              <div className="mt-2 text-xs text-slate-500 flex items-center justify-between">
                <span>Accidentes: <strong>{kpiData.accidents}</strong></span>
                <span>Incidentes: <strong>{kpiData.incidents}</strong></span>
                <span>Laborales: <strong>{kpiData.diseases}</strong></span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Accidentes Graves (Res. 1401)
                </span>
                <span className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-amber-600 dark:text-amber-400">
                  {kpiData.severeAccidents}
                </span>
                <span className="text-xs text-amber-600 font-medium">Remisión Oblig. ARL</span>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                1 fractura en huesos largos atendida con éxito. 0 fatalidades.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Investigaciones Concluidas
                </span>
                <span className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  {kpiData.investigationPercentage}%
                </span>
                <span className="text-xs text-emerald-600 font-medium">Meta: 100% en 15 días</span>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {kpiData.investigated} de {kpiData.totalRecords} eventos investigados con equipo tripartito.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Días de Incapacidad
                </span>
                <span className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
                  <Clock className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                  {kpiData.totalDisabilityDays}
                </span>
                <span className="text-xs text-indigo-600 font-medium">Días Perdidos</span>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Índice de Severidad (IS): <strong>{kpiData.avgIs}</strong>
              </p>
            </div>
          </div>

          {/* Official Monthly Indicators Table (Res. 0312 Art. 30) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-rose-500" />
                  Indicadores Mínimos de Accidentalidad Mensual (Resolución 0312 de 2019 Art. 30)
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Cálculo oficial con constante K = 240.000 HHT (Horas Hombre Trabajadas). Frecuencia (IF), Severidad (IS) e ILI.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                  Constante K = 240.000 HHT
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 font-semibold">
                    <th className="py-3 px-4">Mes / Periodo</th>
                    <th className="py-3 px-4">HHT Trabajadas</th>
                    <th className="py-3 px-4">Accidentes (AT)</th>
                    <th className="py-3 px-4">Incidentes</th>
                    <th className="py-3 px-4">Enf. Laborales</th>
                    <th className="py-3 px-4">Días Incapacidad</th>
                    <th className="py-3 px-4 text-rose-600">Índice Frecuencia (IF)</th>
                    <th className="py-3 px-4 text-amber-600">Índice Severidad (IS)</th>
                    <th className="py-3 px-4 text-purple-600">Índice ILI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {atelGlobalState.monthlyStats.map(stat => (
                    <tr key={stat.month} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                        {stat.month}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 font-mono">
                        {stat.workedHoursMan.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full font-semibold ${
                          stat.accidentsCount > 0 ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' : 'text-slate-500'
                        }`}>
                          {stat.accidentsCount}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {stat.incidentsCount}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {stat.occupationalDiseasesCount}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-800 dark:text-slate-200">
                        {stat.disabilityDaysLost} días
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-rose-600">
                        {stat.frequencyIndexIf.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-amber-600">
                        {stat.severityIndexIs.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-purple-600">
                        {stat.iliIndex.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Graphical Distributions (Severidad, Mecanismo, Partes del cuerpo) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500" />
                Distribución por Severidad
              </h3>
              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1">
                    <span>Leves (Sin secuelas)</span>
                    <span className="font-bold text-emerald-600">1 evento (25%)</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: '25%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1">
                    <span>Graves (Fractura - Res. 1401 Art. 3)</span>
                    <span className="font-bold text-amber-600">1 evento (25%)</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-amber-500 h-full rounded-full" style={{ width: '25%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1">
                    <span>Casi-Accidentes / Incidentes</span>
                    <span className="font-bold text-sky-600">1 evento (25%)</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-sky-500 h-full rounded-full" style={{ width: '25%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1">
                    <span>Enfermedad Laboral Calificada</span>
                    <span className="font-bold text-purple-600">1 evento (25%)</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-purple-500 h-full rounded-full" style={{ width: '25%' }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-indigo-500" />
                Partes del Cuerpo Afectadas
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Miembro superior (Dedos y Mano)</span>
                  <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 font-bold">50%</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Miembro inferior (Pierna y Tibia)</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 font-bold">25%</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Muñeca bilateral (Túnel Carpiano)</span>
                  <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 font-bold">25%</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-emerald-500" />
                Cumplimiento Legal de Radicación
              </h3>
              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>100% de FURAT radicados dentro de 2 días hábiles</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Equipo Tripartito constituido con Licencia en SST</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Remisión a ARL Positiva con radicado electrónico</span>
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => setActiveTab('PROCEDURE')}
                    className="w-full py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 font-medium text-center transition-colors"
                  >
                    Ver Procedimiento Oficial de 18 Secciones &rarr;
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: EVENTS_FURAT */}
      {activeTab === 'EVENTS_FURAT' && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por código, trabajador o lesión..."
                value={eventSearch}
                onChange={e => setEventSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <Filter className="w-3.5 h-3.5" />
                <span>Tipo:</span>
                <select
                  value={eventTypeFilter}
                  onChange={e => setEventTypeFilter(e.target.value as any)}
                  className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="TODOS">Todos</option>
                  <option value="ACCIDENTE_TRABAJO">Accidente de Trabajo</option>
                  <option value="INCIDENTE_CASI_ACCIDENTE">Incidente / Casi-Accidente</option>
                  <option value="ENFERMEDAD_LABORAL">Enfermedad Laboral</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <span>Severidad:</span>
                <select
                  value={severityFilter}
                  onChange={e => setSeverityFilter(e.target.value as any)}
                  className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="TODOS">Todas</option>
                  <option value="LEVE">Leve</option>
                  <option value="GRAVE">Grave (Res. 1401)</option>
                  <option value="MORTAL">Mortal</option>
                </select>
              </div>

              <button
                onClick={() => setIsNewEventModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition-colors ml-auto md:ml-0"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Nuevo Registro FURAT
              </button>
            </div>
          </div>

          {/* Events Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredEvents.map(event => {
              const isSelected = selectedEvent?.id === event.id;
              return (
                <div
                  key={event.id}
                  onClick={() => setSelectedEventId(event.id)}
                  className={`p-5 rounded-2xl bg-white dark:bg-slate-900 border transition-all cursor-pointer relative shadow-sm ${
                    isSelected
                      ? 'border-rose-500 ring-2 ring-rose-500/20 shadow-md'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <span className="font-mono text-xs font-extrabold text-rose-600 dark:text-rose-400">
                        {event.code}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 line-clamp-1">
                        {event.workerName}
                      </h3>
                      <p className="text-xs text-slate-500">{event.position}</p>
                    </div>

                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      event.severity === 'GRAVE'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300'
                        : event.severity === 'LEVE'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                    }`}>
                      {event.severity}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mb-3">
                    {event.furatDetails.eventNarrative}
                  </p>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs text-slate-500">
                    <div className="flex justify-between">
                      <span>Fecha del Evento:</span>
                      <strong className="text-slate-700 dark:text-slate-300">{event.eventDate}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Parte del Cuerpo:</span>
                      <strong className="text-slate-700 dark:text-slate-300">{event.furatDetails.bodyPartAffected}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Radicado FURAT:</span>
                      <strong className="text-emerald-600 font-mono">{event.furatDetails.filingNumber}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Investigación Res. 1401:</span>
                      <span className={`font-semibold ${
                        event.investigationStatus === 'INVESTIGADO_CERRADO' ? 'text-emerald-600' : 'text-amber-600'
                      }`}>
                        {event.investigationStatus === 'INVESTIGADO_CERRADO' ? 'Concluida (15d)' : 'Pendiente'}
                      </span>
                    </div>
                  </div>

                  {/* Actions Bar inside card */}
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        setSelectedEventId(event.id);
                        setActiveTab('INVESTIGATION_RES1401');
                      }}
                      className="text-xs font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400 flex items-center gap-1"
                    >
                      Ver Expediente Res. 1401 <ChevronRight className="w-3.5 h-3.5" />
                    </button>

                    {event.linkedAcpmId ? (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold border border-emerald-200">
                        ACPM Vinculada
                      </span>
                    ) : (
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          setSelectedEventId(event.id);
                          setIsAcpmModalOpen(true);
                        }}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium transition-colors"
                      >
                        Crear ACPM
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: INVESTIGATION_RES1401 */}
      {activeTab === 'INVESTIGATION_RES1401' && (
        <div className="space-y-6">
          {/* Selected Event Details Banner */}
          {selectedEvent && (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-0.5 rounded-lg border border-rose-200 dark:border-rose-800">
                      {selectedEvent.code}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      Ocurrencia: {selectedEvent.eventDate}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      selectedEvent.severity === 'GRAVE' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {selectedEvent.severity}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Expediente de Investigación: {selectedEvent.workerName} ({selectedEvent.position})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Lugar exacto: {selectedEvent.furatDetails.areaName} • {selectedEvent.area}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setIsInvestigationModalOpen(true)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition-colors"
                  >
                    <ShieldAlert className="w-4 h-4" />
                    Editar / Formalizar Acta Res. 1401
                  </button>
                  <button
                    onClick={() => registerAtelInRepository(selectedEvent.id)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                  >
                    <FolderArchive className="w-4 h-4 text-rose-500" />
                    Archivar Expediente (20 Años)
                  </button>
                </div>
              </div>

              {/* Investigation Status & Deadlines */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-6">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                  <span className="text-xs text-slate-500">Plazo Legal de 15 Días Calendario:</span>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-rose-500" />
                    {selectedEvent.investigation?.isWithin15CalendarDays ? 'Investigado en Término Legal' : 'En Plazo'}
                  </div>
                  <span className="text-[11px] text-emerald-600 font-medium">Cumple Resolución 1401 de 2007</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                  <span className="text-xs text-slate-500">Estado de Investigación:</span>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    {selectedEvent.investigationStatus}
                  </div>
                  <span className="text-[11px] text-slate-500">Acta firmada tripartitamente</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                  <span className="text-xs text-slate-500">Remisión a ARL Positiva:</span>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                    <Send className="w-4 h-4 text-sky-500" />
                    {selectedEvent.investigation?.transmittedToArl ? 'Radicado Exitoso' : 'Pendiente de Enlace'}
                  </div>
                  <span className="text-[11px] text-sky-600 font-mono font-medium">
                    {selectedEvent.investigation?.arlFilingReference || 'N/A'}
                  </span>
                </div>
              </div>

              {/* Tripartite Investigation Team (Res. 1401 Art. 4) */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-rose-500" />
                  Equipo Investigador Tripartito Oficial (Resolución 1401 de 2007 Art. 4)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {selectedEvent.investigation?.team && (
                    <>
                      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/60 shadow-xs">
                        <div className="flex items-center justify-between mb-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                            Jefe Inmediato
                          </span>
                          {selectedEvent.investigation.team.immediateSupervisor.signatureSigned && (
                            <span className="flex items-center gap-1 text-[11px] text-emerald-600 font-semibold">
                              <Check className="w-3.5 h-3.5" /> Firmado
                            </span>
                          )}
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">{selectedEvent.investigation.team.immediateSupervisor.name}</h4>
                        <p className="text-[11px] text-slate-500">{selectedEvent.investigation.team.immediateSupervisor.role}</p>
                        <p className="text-[10px] font-mono text-slate-400 mt-1">C.C. {selectedEvent.investigation.team.immediateSupervisor.documentNumber}</p>
                      </div>

                      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/60 shadow-xs">
                        <div className="flex items-center justify-between mb-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                            Responsable SG-SST
                          </span>
                          {selectedEvent.investigation.team.sstLeader.signatureSigned && (
                            <span className="flex items-center gap-1 text-[11px] text-emerald-600 font-semibold">
                              <Check className="w-3.5 h-3.5" /> Firmado
                            </span>
                          )}
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">{selectedEvent.investigation.team.sstLeader.name}</h4>
                        <p className="text-[11px] text-slate-500">{selectedEvent.investigation.team.sstLeader.role}</p>
                        <p className="text-[10px] font-mono text-slate-400 mt-1">{selectedEvent.investigation.team.sstLeader.licenseNumber || 'Licencia SST Vigente'}</p>
                      </div>

                      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/60 shadow-xs">
                        <div className="flex items-center justify-between mb-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                            Representante COPASST
                          </span>
                          {selectedEvent.investigation.team.copasstRepresentative.signatureSigned && (
                            <span className="flex items-center gap-1 text-[11px] text-emerald-600 font-semibold">
                              <Check className="w-3.5 h-3.5" /> Firmado
                            </span>
                          )}
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">{selectedEvent.investigation.team.copasstRepresentative.name}</h4>
                        <p className="text-[11px] text-slate-500">{selectedEvent.investigation.team.copasstRepresentative.role}</p>
                        <p className="text-[10px] font-mono text-slate-400 mt-1">C.C. {selectedEvent.investigation.team.copasstRepresentative.documentNumber}</p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Factual Chronology & Evidences */}
              <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white mb-2">Relato Cronológico de los Hechos:</h4>
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 leading-relaxed">
                    {selectedEvent.furatDetails.eventNarrative}
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white mb-2">Secuencia de Eventos Registrada:</h4>
                  <ul className="space-y-1.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300">
                    {(selectedEvent.investigation?.chronologicalEventSequence || [
                      'Inicio de actividades en jornada normal.',
                      'Ajuste operativo de componentes de máquina.',
                      'Evento no deseado y reporte inmediato al supervisor.'
                    ]).map((seq, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-rose-500 font-bold">•</span>
                        <span>{seq}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ROOT_CAUSE_ANALYSIS */}
      {activeTab === 'ROOT_CAUSE_ANALYSIS' && selectedEvent && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <GitCommit className="w-5 h-5 text-rose-500" />
                  Metodología de Análisis de Causa Raíz: {selectedEvent.code}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Diagrama de Ishikawa (6M) y Metodología de los 5 Porqués para identificación de causas básicas e inmediatas.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                  Método Oficial: {selectedEvent.investigation?.methodology || 'ISHIKAWA_ESPINA_PESCADO'}
                </span>
              </div>
            </div>

            {/* Ishikawa 6M Interactive Grid */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Diagrama Causa - Efecto (Ishikawa 6M)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { category: 'MANO DE OBRA', causes: selectedEvent.investigation?.ishikawaAnalysis?.manpower || ['Falta de inducción en procedimiento LOTO'] },
                  { category: 'MAQUINARIA', causes: selectedEvent.investigation?.ishikawaAnalysis?.machinery || ['Sensor de corte con holgura', 'Pedal sin resguardo basculante'] },
                  { category: 'METODOS', causes: selectedEvent.investigation?.ishikawaAnalysis?.methods || ['Procedimiento no incluye paso explícito de desenergización'] },
                  { category: 'MATERIALES', causes: selectedEvent.investigation?.ishikawaAnalysis?.materials || ['Pieza con vibración durante el ajuste'] },
                  { category: 'MEDIO AMBIENTE', causes: selectedEvent.investigation?.ishikawaAnalysis?.environment || ['Iluminación focal inferior a 300 Lux'] },
                  { category: 'MEDIDA', causes: selectedEvent.investigation?.ishikawaAnalysis?.measurement || ['Inspección preoperacional sin chequeo de microswitch'] }
                ].map((ishi, i) => (
                  <div key={i} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 uppercase">
                      {ishi.category}
                    </span>
                    <ul className="mt-3 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                      {ishi.causes.map((c, cIdx) => (
                        <li key={cIdx} className="flex items-start gap-1.5">
                          <span className="text-rose-500 font-bold">&rarr;</span>
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* 5 Whys Tree */}
            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-rose-500" />
                Cadena Causal de los 5 Porqués (5-Why Analysis)
              </h3>
              <div className="space-y-3">
                {(selectedEvent.investigation?.whysAnalysis || [
                  { question: '¿Por qué ocurrió la lesión?', answer: 'El operario tuvo contacto directo con parte móvil.' },
                  { question: '¿Por qué hubo contacto con la parte móvil?', answer: 'La guarda retráctil estaba abierta durante el ajuste.' },
                  { question: '¿Por qué estaba abierta la guarda?', answer: 'Para poder observar la alineación milimétrica de la pieza.' },
                  { question: '¿Por qué no se detuvo el motor al abrir la guarda?', answer: 'El enclavamiento de seguridad estaba desajustado.' },
                  { question: '¿Por qué estaba desajustado el enclavamiento?', answer: 'Causa Raíz: Ausencia de procedimiento de bloqueo LOTO y verificación preoperacional estricta.' }
                ]).map((why, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-start gap-3 text-xs">
                    <span className="w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                      {idx + 1}
                    </span>
                    <div className="space-y-0.5">
                      <strong className="text-slate-900 dark:text-white block">{why.question}</strong>
                      <p className="text-slate-600 dark:text-slate-300">{why.answer}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Root Cause Conclusion Card */}
            <div className="mt-6 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs">
              <span className="font-bold text-rose-800 dark:text-rose-300 uppercase tracking-wider block mb-1">
                Conclusión Causal Raíz Formal (Resolución 1401 de 2007):
              </span>
              <p className="text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                {selectedEvent.investigation?.rootCauseSummary || 'Causas básicas asociadas a control de ingeniería y procedimientos operativos.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ACTION_PLAN_ACPM */}
      {activeTab === 'ACTION_PLAN_ACPM' && selectedEvent && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  Plan de Medidas de Intervención & ACPM: {selectedEvent.code}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Jerarquía de Controles (Eliminación, Sustitución, Ingeniería, Administrativos, EPP) con vinculación directa al módulo de Mejoramiento Continuo.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsAcpmModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white text-xs font-semibold shadow-md transition-all"
                >
                  <PlusCircle className="w-4 h-4" />
                  Generar ACPM Oficial en Mejoramiento Continuo
                </button>
              </div>
            </div>

            {/* Action Items List */}
            <div className="space-y-4">
              {selectedEvent.investigation?.actionPlan.map(act => (
                <div key={act.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                        {act.hierarchyLevel}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        act.status === 'VERIFICADO' || act.status === 'IMPLEMENTADO' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {act.status}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">{act.measureDescription}</h4>
                    <p className="text-slate-500">
                      Responsable: <strong>{act.responsibleName}</strong> • Fecha Límite: <strong>{act.targetDate}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                      <Check className="w-4 h-4" /> Medida Validada
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Linked ACPM Notice */}
            {selectedEvent.linkedAcpmId && (
              <div className="mt-6 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-4 text-xs text-emerald-800 dark:text-emerald-300">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <strong>Acción Correctiva Oficial ACPM Vinculada Exitosamente:</strong>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                      ID Central: {selectedEvent.linkedAcpmId}. Monitoreo activo en el Módulo de No Conformidades y Acciones Correctivas (Dec. 1072 Art. 2.2.4.6.33).
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: ARL_TRANSMISSION */}
      {activeTab === 'ARL_TRANSMISSION' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Send className="w-5 h-5 text-rose-500" />
                  Control de Remisión de Investigaciones a la ARL (Res. 1401 Art. 14)
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Envío obligatorio de investigaciones de accidentes graves y mortales a ARL Positiva Compañía de Seguros S.A. dentro de los 15 días calendario.
                </p>
              </div>

              {selectedEvent && !selectedEvent.investigation?.transmittedToArl && (
                <button
                  onClick={() => setIsArlTransModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-sm transition-colors"
                >
                  <Send className="w-4 h-4" />
                  Radicar Envío de {selectedEvent.code}
                </button>
              )}
            </div>

            {/* Transmissions Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 font-semibold">
                    <th className="py-3 px-4">Código Evento</th>
                    <th className="py-3 px-4">Trabajador</th>
                    <th className="py-3 px-4">Severidad</th>
                    <th className="py-3 px-4">Fecha Evento</th>
                    <th className="py-3 px-4">Estado Remisión ARL</th>
                    <th className="py-3 px-4">Radicado Oficial</th>
                    <th className="py-3 px-4 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {atelGlobalState.records.map(record => (
                    <tr key={record.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-bold font-mono text-rose-600">{record.code}</td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">{record.workerName}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          record.severity === 'GRAVE' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {record.severity}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {record.eventDate}
                      </td>
                      <td className="py-3 px-4">
                        {record.investigation?.transmittedToArl ? (
                          <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                            <CheckCircle2 className="w-4 h-4" /> Radicada en Término
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-amber-600 font-semibold">
                            <Clock className="w-4 h-4" /> Pendiente de Remisión
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">
                        {record.investigation?.arlFilingReference || '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {!record.investigation?.transmittedToArl && (
                          <button
                            onClick={() => {
                              setSelectedEventId(record.id);
                              setIsArlTransModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded bg-sky-50 hover:bg-sky-100 text-sky-700 font-semibold transition-colors"
                          >
                            Radicar ARL
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: PROCEDURE (18 SECTIONS) */}
      {activeTab === 'PROCEDURE' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-rose-600 bg-rose-50 dark:bg-rose-950 px-2.5 py-0.5 rounded-lg border border-rose-200 dark:border-rose-800">
                    {atelGlobalState.procedure.code}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    Versión {atelGlobalState.procedure.version} • {atelGlobalState.procedure.effectiveDate}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                  {atelGlobalState.procedure.title}
                </h2>
                <p className="text-xs text-slate-500">
                  Procedimiento normativo de 18 secciones conforme a Resolución 1401 de 2007, Resolución 156 de 2005 y Decreto 1072/15 Art. 2.2.4.6.32.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => registerAtelInRepository()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                >
                  <FolderArchive className="w-4 h-4 text-rose-500" />
                  Archivar Procedimiento a 20 Años
                </button>
              </div>
            </div>

            {/* Tripartite Approvals Bar */}
            <div className="my-6 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                Firmas y Aprobaciones Tripartitas Oficiales
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Manager */}
                <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-slate-700 dark:text-slate-300">Gerencia General</span>
                    {atelGlobalState.procedure.approvals.manager.signed ? (
                      <span className="text-emerald-600 font-bold flex items-center gap-0.5">
                        <Check className="w-3.5 h-3.5" /> Aprobado
                      </span>
                    ) : (
                      <button
                        onClick={() => approveAtelProcedure('MANAGER')}
                        className="px-2 py-0.5 bg-rose-600 text-white rounded font-semibold text-[10px]"
                      >
                        Firmar
                      </button>
                    )}
                  </div>
                  <p className="text-slate-500 text-[11px]">{atelGlobalState.procedure.approvals.manager.name}</p>
                  {atelGlobalState.procedure.approvals.manager.token && (
                    <p className="text-[9px] font-mono text-slate-400 mt-1 truncate">
                      {atelGlobalState.procedure.approvals.manager.token}
                    </p>
                  )}
                </div>

                {/* SST Leader */}
                <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-slate-700 dark:text-slate-300">Líder de SG-SST</span>
                    {atelGlobalState.procedure.approvals.sstLeader.signed ? (
                      <span className="text-emerald-600 font-bold flex items-center gap-0.5">
                        <Check className="w-3.5 h-3.5" /> Aprobado
                      </span>
                    ) : (
                      <button
                        onClick={() => approveAtelProcedure('SST_LEADER')}
                        className="px-2 py-0.5 bg-rose-600 text-white rounded font-semibold text-[10px]"
                      >
                        Firmar
                      </button>
                    )}
                  </div>
                  <p className="text-slate-500 text-[11px]">{atelGlobalState.procedure.approvals.sstLeader.name}</p>
                  {atelGlobalState.procedure.approvals.sstLeader.token && (
                    <p className="text-[9px] font-mono text-slate-400 mt-1 truncate">
                      {atelGlobalState.procedure.approvals.sstLeader.token}
                    </p>
                  )}
                </div>

                {/* COPASST */}
                <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-slate-700 dark:text-slate-300">Presidente COPASST</span>
                    {atelGlobalState.procedure.approvals.copasst.signed ? (
                      <span className="text-emerald-600 font-bold flex items-center gap-0.5">
                        <Check className="w-3.5 h-3.5" /> Aprobado
                      </span>
                    ) : (
                      <button
                        onClick={() => approveAtelProcedure('COPASST')}
                        className="px-2 py-0.5 bg-rose-600 text-white rounded font-semibold text-[10px]"
                      >
                        Firmar
                      </button>
                    )}
                  </div>
                  <p className="text-slate-500 text-[11px]">{atelGlobalState.procedure.approvals.copasst.presidentName}</p>
                  {atelGlobalState.procedure.approvals.copasst.token && (
                    <p className="text-[9px] font-mono text-slate-400 mt-1 truncate">
                      {atelGlobalState.procedure.approvals.copasst.token}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* 18 Sections Accordion / Viewer */}
            <div className="space-y-4">
              {atelGlobalState.procedure.sections.map(section => (
                <div
                  key={section.number}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 font-bold flex items-center justify-center text-xs">
                        {section.number}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {section.title}
                      </h3>
                    </div>

                    <button
                      onClick={() => resetAtelProcedureSectionToDefault(section.number)}
                      className="text-[11px] text-slate-400 hover:text-rose-600 flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" /> Restablecer
                    </button>
                  </div>

                  <textarea
                    rows={4}
                    value={section.content}
                    onChange={e => updateAtelProcedureSection(section.number, e.target.value)}
                    className="w-full p-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-rose-500 font-sans leading-relaxed"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: REGISTRAR NUEVO EVENTO FURAT */}
      {isNewEventModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-2xl w-full shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-rose-500" />
                Notificación Oficial de Evento & Radicación FURAT / FUREL
              </h3>
              <button onClick={() => setIsNewEventModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Tipo de Evento:</label>
                  <select
                    value={newEventType}
                    onChange={e => setNewEventType(e.target.value as AtelEventType)}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="ACCIDENTE_TRABAJO">Accidente de Trabajo</option>
                    <option value="INCIDENTE_CASI_ACCIDENTE">Incidente / Casi-Accidente</option>
                    <option value="ENFERMEDAD_LABORAL">Enfermedad Laboral Calificada</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Severidad:</label>
                  <select
                    value={newEventSeverity}
                    onChange={e => setNewEventSeverity(e.target.value as AtelSeverity)}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="LEVE">Leve</option>
                    <option value="GRAVE">Grave (Fractura, Amputación, Trauma craneal - Res. 1401)</option>
                    <option value="MORTAL">Mortal</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Nombre del Trabajador:</label>
                  <input
                    type="text"
                    required
                    value={newEventWorkerName}
                    onChange={e => setNewEventWorkerName(e.target.value)}
                    placeholder="Ej. Andrés Camilo Morales"
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Documento de Identidad:</label>
                  <input
                    type="text"
                    required
                    value={newEventDocNumber}
                    onChange={e => setNewEventDocNumber(e.target.value)}
                    placeholder="Ej. C.C. 1.020.334.551"
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Cargo u Oficio:</label>
                  <input
                    type="text"
                    value={newEventPosition}
                    onChange={e => setNewEventPosition(e.target.value)}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Área / Sección:</label>
                  <input
                    type="text"
                    value={newEventArea}
                    onChange={e => setNewEventArea(e.target.value)}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Fecha del Evento:</label>
                  <input
                    type="date"
                    value={newEventDate}
                    onChange={e => setNewEventDate(e.target.value)}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Hora del Evento:</label>
                  <input
                    type="time"
                    value={newEventTime}
                    onChange={e => setNewEventTime(e.target.value)}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Parte del Cuerpo Afectada:</label>
                  <input
                    type="text"
                    value={newEventBodyPart}
                    onChange={e => setNewEventBodyPart(e.target.value)}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Días Iniciales de Incapacidad:</label>
                  <input
                    type="number"
                    value={newEventDaysDisability}
                    onChange={e => setNewEventDaysDisability(Number(e.target.value))}
                    className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Descripción Detallada de los Hechos (FURAT):</label>
                <textarea
                  required
                  rows={3}
                  value={newEventDescription}
                  onChange={e => setNewEventDescription(e.target.value)}
                  placeholder="Describa qué hacía el trabajador, cómo ocurrió el contacto, qué parte de la máquina o elemento intervino..."
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsNewEventModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold"
                >
                  Radicar FURAT Oficial
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FORMALIZAR INVESTIGACIÓN RES. 1401 */}
      {isInvestigationModalOpen && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-xl w-full shadow-2xl space-y-4 my-8">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-500" />
                Formalizar Investigación Oficial Res. 1401 de 2007
              </h3>
              <button onClick={() => setIsInvestigationModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Metodología de Análisis:</label>
                <select
                  value={investMethod}
                  onChange={e => setInvestMethod(e.target.value as any)}
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="ISHIKAWA_ESPINA_PESCADO">Ishikawa (Espina de Pescado 6M)</option>
                  <option value="ARBOL_DE_CAUSAS">Árbol de Causas</option>
                  <option value="5_PORQUES">Técnica de los 5 Porqués</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Líder de Investigación (Licencia SST Vigente):</label>
                <input
                  type="text"
                  value={investLeadName}
                  onChange={e => setInvestLeadName(e.target.value)}
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Número de Licencia en SST:</label>
                <input
                  type="text"
                  value={investLeadLicense}
                  onChange={e => setInvestLeadLicense(e.target.value)}
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Resumen Causal Raíz Identificado:</label>
                <textarea
                  rows={3}
                  value={investCausesSummary}
                  onChange={e => setInvestCausesSummary(e.target.value)}
                  placeholder="Detalle la falla en las barreras de ingeniería o procedimientos que originaron el evento..."
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsInvestigationModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveInvestigation}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold"
                >
                  Aprobar Acta Tripartita
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RADICAR ENVÍO ARL */}
      {isArlTransModalOpen && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Send className="w-5 h-5 text-sky-500" />
                Radicar Remisión a ARL Positiva
              </h3>
              <button onClick={() => setIsArlTransModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600 dark:text-slate-300">
                Se registrará la remisión de la investigación de <strong>{selectedEvent.code}</strong> bajo los términos de la Resolución 1401 de 2007 Art. 14.
              </p>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Número de Radicado Electrónico ARL:</label>
                <input
                  type="text"
                  placeholder="Ej. POS-RAD-INV-2026-99382"
                  value={arlTransmissionFilingRef}
                  onChange={e => setArlTransmissionFilingRef(e.target.value)}
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsArlTransModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleTransmitArl}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold"
                >
                  Confirmar Radicado
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: GENERAR ACPM OFICIAL */}
      {isAcpmModalOpen && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                Vincular ACPM Oficial en Mejoramiento Continuo
              </h3>
              <button onClick={() => setIsAcpmModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600 dark:text-slate-300">
                Se creará una Acción Correctiva en el módulo central vinculada a la investigación del evento <strong>{selectedEvent.code}</strong>.
              </p>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Acción Correctiva Propuesta:</label>
                <textarea
                  rows={3}
                  value={acpmDescription}
                  onChange={e => setAcpmDescription(e.target.value)}
                  placeholder="Describa el control de ingeniería o administrativo para evitar la repetición del evento..."
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Responsable de Ejecución:</label>
                <input
                  type="text"
                  value={acpmResponsible}
                  onChange={e => setAcpmResponsible(e.target.value)}
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Fecha Límite de Implementación:</label>
                <input
                  type="date"
                  value={acpmDueDate}
                  onChange={e => setAcpmDueDate(e.target.value)}
                  className="w-full mt-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAcpmModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleGenerateAcpm}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  Vincular y Generar ACPM
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
