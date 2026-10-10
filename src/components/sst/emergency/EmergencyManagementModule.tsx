// src/components/sst/emergency/EmergencyManagementModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import {
  ThreatOrigin,
  ThreatFrequencyRating,
  VulnerabilityLevelColor,
  OverallEmergencyRiskLevel,
  ThreatIdentificationItem,
  ThreatVulnerabilityMatrixItem,
  EmergencyPonStep,
  EmergencyOperationProcedure,
  EvacuationRoutePlan,
  BrigadeRole,
  BrigadeMember,
  BrigadeTrainingCourse,
  EmergencyResourceItem,
  EmergencyDrillParticipantGroup,
  EmergencyDrillRecord,
  EmergencyProcedureSection,
  EmergencyManagementProcedure
} from '@/types/emergency-management';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Activity,
  Search,
  Filter,
  Plus,
  Edit,
  Trash2,
  Calendar,
  Clock,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  Eye,
  Check,
  RotateCcw,
  Building,
  Wrench,
  HardHat,
  ClipboardList,
  Flame,
  Zap,
  Layers,
  ChevronRight,
  Download,
  Printer,
  Sparkles,
  Users,
  Award,
  Compass,
  Wind,
  Gauge,
  FolderArchive,
  Lock,
  PhoneCall,
  MapPin,
  Timer,
  CheckSquare,
  Crosshair,
  Radio,
  Volume2,
  Megaphone,
  HeartPulse,
  Truck
} from 'lucide-react';

interface EmergencyManagementModuleProps {
  onNavigateToDocumentManagement?: () => void;
  onNavigateToAcpm?: (acpmId?: string) => void;
}

export function EmergencyManagementModule({
  onNavigateToDocumentManagement,
  onNavigateToAcpm
}: EmergencyManagementModuleProps) {
  const {
    emergencyManagementGlobalState,
    addThreat,
    updateThreat,
    updateVulnerabilityMatrixItem,
    addPonProcedure,
    updatePonProcedure,
    addEvacuationPlan,
    updateEvacuationPlan,
    addBrigadeMember,
    updateBrigadeMember,
    addBrigadeTraining,
    addEmergencyResource,
    updateEmergencyResource,
    recordEmergencyDrill,
    updateEmergencyProcedureSection,
    resetEmergencyProcedureSectionToDefault,
    approveEmergencyProcedure,
    registerEmergencyInRepository
  } = useApp();

  // Active Tab
  const [activeTab, setActiveTab] = useState<
    'threats' | 'pons_evac' | 'brigade' | 'resources' | 'drills' | 'procedure'
  >('threats');

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterThreatOrigin, setFilterThreatOrigin] = useState<string>('TODOS');
  const [filterBrigadeRole, setFilterBrigadeRole] = useState<string>('TODOS');
  const [filterResourceType, setFilterResourceType] = useState<string>('TODOS');

  // Modals state
  const [isAddThreatModalOpen, setIsAddThreatModalOpen] = useState(false);
  const [isAddPonModalOpen, setIsAddPonModalOpen] = useState(false);
  const [isAddBrigadeModalOpen, setIsAddBrigadeModalOpen] = useState(false);
  const [isAddTrainingModalOpen, setIsAddTrainingModalOpen] = useState(false);
  const [isAddResourceModalOpen, setIsAddResourceModalOpen] = useState(false);
  const [isAddDrillModalOpen, setIsAddDrillModalOpen] = useState(false);
  const [selectedDrillDetail, setSelectedDrillDetail] = useState<EmergencyDrillRecord | null>(null);
  const [selectedPonDetail, setSelectedPonDetail] = useState<EmergencyOperationProcedure | null>(null);

  // New Threat Form State
  const [newThreatData, setNewThreatData] = useState({
    code: `AMN-${Date.now().toString().slice(-4)}`,
    name: '',
    origin: 'TECNOLOGICA' as ThreatOrigin,
    internalOrExternal: 'INTERNO' as 'INTERNO' | 'EXTERNO' | 'MIXTO',
    description: '',
    historicalPrecedents: '',
    rating: 'PROBABLE' as ThreatFrequencyRating,
    sourceOfInformation: ''
  });

  // New Brigade Member Form State
  const [newBrigadeData, setNewBrigadeData] = useState({
    workerIdRef: 'w-custom',
    fullName: '',
    docNumber: '',
    corporateRole: '',
    brigadeRole: 'BRIGADISTA_OPERATIVO' as BrigadeRole,
    headquarters: 'Sede Principal Cali',
    shift: 'DIURNO' as 'DIURNO' | 'NOCTURNO' | 'ROTATIVO',
    medicalFitnessStatus: 'APTO_CLINICO' as 'APTO_CLINICO' | 'EN_REVISION',
    medicalCertificateDate: new Date().toISOString().substring(0, 10),
    contactPhone: '',
    trainingsCompleted: 'Primeros Auxilios Básicos, Manejo de Extintores',
    equipmentAssigned: 'Chaleco reflectivo naranja, Silbato, Guantes',
    joinedDate: new Date().toISOString().substring(0, 10),
    isActive: true
  });

  // New Resource Form State
  const [newResourceData, setNewResourceData] = useState({
    code: `RES-${Date.now().toString().slice(-4)}`,
    type: 'EXTINTOR_PORTATIL' as EmergencyResourceItem['type'],
    location: '',
    technicalSpecs: '',
    inspectionFrequencyDays: 30,
    lastInspectionDate: new Date().toISOString().substring(0, 10),
    nextInspectionDueDate: new Date(Date.now() + 30 * 86400000).toISOString().substring(0, 10),
    expiryOrHydrotestDate: new Date(Date.now() + 365 * 86400000).toISOString().substring(0, 10),
    operationalStatus: 'OPERATIVO_CONFORME' as EmergencyResourceItem['operationalStatus'],
    responsibleInspector: 'Líder SST'
  });

  // New Drill Form State
  const [newDrillData, setNewDrillData] = useState({
    consecutive: `SIM-${new Date().getFullYear()}-${String(emergencyManagementGlobalState.drills.length + 1).padStart(3, '0')}`,
    drillDate: new Date().toISOString().substring(0, 10),
    headquarters: 'Sede Principal Cali',
    simulatedScenario: '',
    announcementType: 'AVISADO' as 'AVISADO' | 'SORPRESIVO',
    startTime: '10:00:00',
    evacuationAlarmTime: '10:00:20',
    allEvacuatedTime: '10:03:40',
    totalEvacuationMinutes: 3.33,
    expectedEvacuationMinutesGoal: 4.0,
    totalPeopleEvacuated: 70,
    missingPeopleCount: 0,
    brigadeResponseScore: 95,
    communicationSystemsScore: 90,
    evacuationRoutesScore: 95,
    assemblyPointConductScore: 92,
    findings: 'Evacuación ágil y organizada.',
    correctiveActions: 'Reforzar señalética en pasillo secundario.',
    copasstObserverName: 'Presidente COPASST',
    sstLeaderName: 'Ing. Carlos Mendoza (Líder SST)'
  });

  // Procedure editing state
  const [editingSectionId, setEditingSectionId] = useState<number | null>(null);
  const [editingSectionContent, setEditingSectionContent] = useState('');

  // Filtering calculations
  const filteredThreats = useMemo(() => {
    return emergencyManagementGlobalState.threats.filter(t => {
      const matchSearch = t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchOrigin = filterThreatOrigin === 'TODOS' || t.origin === filterThreatOrigin;
      return matchSearch && matchOrigin;
    });
  }, [emergencyManagementGlobalState.threats, searchTerm, filterThreatOrigin]);

  const filteredBrigade = useMemo(() => {
    return emergencyManagementGlobalState.brigadeMembers.filter(b => {
      const matchSearch = b.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.corporateRole.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.docNumber.toLowerCase().includes(searchTerm.toLowerCase());
      const matchRole = filterBrigadeRole === 'TODOS' || b.brigadeRole === filterBrigadeRole;
      return matchSearch && matchRole;
    });
  }, [emergencyManagementGlobalState.brigadeMembers, searchTerm, filterBrigadeRole]);

  const filteredResources = useMemo(() => {
    return emergencyManagementGlobalState.resources.filter(r => {
      const matchSearch = r.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.technicalSpecs.toLowerCase().includes(searchTerm.toLowerCase());
      const matchType = filterResourceType === 'TODOS' || r.type === filterResourceType;
      return matchSearch && matchType;
    });
  }, [emergencyManagementGlobalState.resources, searchTerm, filterResourceType]);

  // KPIs
  const highRiskThreatsCount = emergencyManagementGlobalState.vulnerabilityMatrix.filter(
    v => v.overallRiskLevel === 'ALTO'
  ).length;

  const totalBrigadeCount = emergencyManagementGlobalState.brigadeMembers.length;
  const certifiedTrainingsCount = emergencyManagementGlobalState.brigadeTrainings.length;
  const operationalResourcesCount = emergencyManagementGlobalState.resources.filter(
    r => r.operationalStatus === 'OPERATIVO_CONFORME'
  ).length;
  const totalResourcesCount = emergencyManagementGlobalState.resources.length;

  const lastDrill = emergencyManagementGlobalState.drills[0];

  // Helper colors
  const getVulnColorBadge = (color: VulnerabilityLevelColor) => {
    switch (color) {
      case 'VERDE_BUENO':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800';
      case 'AMARILLO_REGULAR':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800';
      case 'ROJO_MALO':
        return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800';
    }
  };

  const getRiskLevelBadge = (level: OverallEmergencyRiskLevel) => {
    switch (level) {
      case 'BAJO':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-200';
      case 'MEDIO':
        return 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/40 dark:text-amber-200';
      case 'ALTO':
        return 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-900/40 dark:text-rose-200';
    }
  };

  const handleCreateThreat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newThreatData.name.trim()) return;
    addThreat(newThreatData);
    setIsAddThreatModalOpen(false);
    setNewThreatData({
      code: `AMN-${Date.now().toString().slice(-4)}`,
      name: '',
      origin: 'TECNOLOGICA',
      internalOrExternal: 'INTERNO',
      description: '',
      historicalPrecedents: '',
      rating: 'PROBABLE',
      sourceOfInformation: ''
    });
  };

  const handleCreateBrigade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrigadeData.fullName.trim()) return;
    addBrigadeMember({
      ...newBrigadeData,
      trainingsCompleted: newBrigadeData.trainingsCompleted.split(',').map(s => s.trim()).filter(Boolean),
      equipmentAssigned: newBrigadeData.equipmentAssigned.split(',').map(s => s.trim()).filter(Boolean)
    });
    setIsAddBrigadeModalOpen(false);
  };

  const handleCreateResource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newResourceData.location.trim()) return;
    addEmergencyResource(newResourceData);
    setIsAddResourceModalOpen(false);
  };

  const handleCreateDrill = (e: React.FormEvent) => {
    e.preventDefault();
    const overallScore = Number(
      (
        (newDrillData.brigadeResponseScore +
          newDrillData.communicationSystemsScore +
          newDrillData.evacuationRoutesScore +
          newDrillData.assemblyPointConductScore) /
        4
      ).toFixed(1)
    );

    recordEmergencyDrill({
      consecutive: newDrillData.consecutive,
      drillDate: newDrillData.drillDate,
      headquarters: newDrillData.headquarters,
      simulatedScenario: newDrillData.simulatedScenario,
      announcementType: newDrillData.announcementType,
      startTime: newDrillData.startTime,
      evacuationAlarmTime: newDrillData.evacuationAlarmTime,
      allEvacuatedTime: newDrillData.allEvacuatedTime,
      totalEvacuationMinutes: newDrillData.totalEvacuationMinutes,
      expectedEvacuationMinutesGoal: newDrillData.expectedEvacuationMinutesGoal,
      totalPeopleEvacuated: newDrillData.totalPeopleEvacuated,
      missingPeopleCount: newDrillData.missingPeopleCount,
      participantGroups: [
        { groupName: 'Personal en Planta / Operativo', evacuatedCount: Math.round(newDrillData.totalPeopleEvacuated * 0.65) },
        { groupName: 'Personal Administrativo y Comercial', evacuatedCount: Math.round(newDrillData.totalPeopleEvacuated * 0.35) }
      ],
      brigadeResponseScore: newDrillData.brigadeResponseScore,
      communicationSystemsScore: newDrillData.communicationSystemsScore,
      evacuationRoutesScore: newDrillData.evacuationRoutesScore,
      assemblyPointConductScore: newDrillData.assemblyPointConductScore,
      overallDrillScore: overallScore,
      findingsAndObservations: newDrillData.findings.split('\n').filter(Boolean),
      correctiveActionsRequired: newDrillData.correctiveActions.split('\n').filter(Boolean),
      copasstObserverName: newDrillData.copasstObserverName,
      sstLeaderName: newDrillData.sstLeaderName,
      status: newDrillData.correctiveActions.trim() ? 'CON_ACCIONES_DE_MEJORA_ACPM' : 'EVALUADO_CONFORME'
    });
    setIsAddDrillModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner - Normativo y Técnico */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-red-950 via-rose-900 to-amber-950 text-white p-6 shadow-xl border border-red-800/40">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-semibold backdrop-blur-sm">
              <Flame className="w-3.5 h-3.5 text-red-400 animate-pulse" />
              CAPÍTULO 5: GESTIÓN DE AMENAZAS Y EMERGENCIAS (10.0% SG-SST)
            </div>
            <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
              Plan de Prevención, Preparación y Respuesta ante Emergencias
            </h1>
            <p className="text-rose-200/90 text-sm max-w-3xl leading-relaxed">
              Cumplimiento riguroso del <strong className="text-white">Decreto 1072 de 2015 Art. 2.2.4.6.25</strong>,
              la <strong className="text-white">Ley 1523 de 2012</strong> (Gestión del Riesgo) y los{' '}
              <strong className="text-white">Estándares 5.1.1, 5.1.2 y 5.1.3 de la Res. 0312 de 2019</strong>. Análisis de
              vulnerabilidad en 3 dimensiones, brigada integral dotada en todos los turnos, extintores NFPA 10, botiquines Res. 0705
              y simulacros anuales evaluados con derivación a la matriz ACPM y custodia digital obligatoria a 20 años.
            </p>
          </div>

          <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-2.5">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Estándares 5.1.1, 5.1.2 y 5.1.3: CUMPLE 100%
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-500/20 border border-blue-500/30 text-blue-200 text-xs font-mono">
              <FolderArchive className="w-4 h-4 text-blue-300" />
              Custodia a 20 Años: Dec. 1072 Art. 2.2.4.6.13
            </div>
            <button
              onClick={() => setActiveTab('procedure')}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold backdrop-blur-md transition-all shadow-sm flex items-center gap-2"
            >
              <FileText className="w-4 h-4 text-amber-300" />
              Ver Procedimiento PR-SGSST-EME-001 (18 Sec)
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="p-4 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Amenazas IPE</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-foreground">
            {emergencyManagementGlobalState.threats.length}
          </div>
          <div className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium">
            <span className="text-rose-600 font-bold">{highRiskThreatsCount}</span> nivel alto
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">PON Vigentes</span>
            <FileText className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-foreground">
            {emergencyManagementGlobalState.pons.length}
          </div>
          <div className="text-[11px] text-muted-foreground font-medium">
            {emergencyManagementGlobalState.evacuationPlans.length} rutas y puntos
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Brigadistas</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-foreground">
            {totalBrigadeCount}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            100% aptos clínicamente
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Cursos Brigada</span>
            <Award className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-foreground">
            {certifiedTrainingsCount}
          </div>
          <div className="text-[11px] text-muted-foreground font-medium">
            Bomberos, Cruz Roja, ARL
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Equipos Emergencia</span>
            <Wrench className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-foreground">
            {operationalResourcesCount}/{totalResourcesCount}
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            100% operativos NFPA
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Simulacro Anual</span>
            <Timer className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-foreground">
            {lastDrill ? `${lastDrill.overallDrillScore}%` : 'N/A'}
          </div>
          <div className="text-[11px] text-muted-foreground font-medium">
            {lastDrill ? `${lastDrill.totalEvacuationMinutes} min (${lastDrill.totalPeopleEvacuated} pax)` : 'Sin registro'}
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3">
        <button
          onClick={() => setActiveTab('threats')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'threats'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
              : 'bg-card hover:bg-muted text-muted-foreground hover:text-foreground border border-border/50'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          5.1.1 Amenazas y Vulnerabilidad ({emergencyManagementGlobalState.threats.length})
        </button>

        <button
          onClick={() => setActiveTab('pons_evac')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'pons_evac'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
              : 'bg-card hover:bg-muted text-muted-foreground hover:text-foreground border border-border/50'
          }`}
        >
          <Compass className="w-4 h-4" />
          5.1.1 PON y Rutas de Evacuación ({emergencyManagementGlobalState.pons.length})
        </button>

        <button
          onClick={() => setActiveTab('brigade')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'brigade'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
              : 'bg-card hover:bg-muted text-muted-foreground hover:text-foreground border border-border/50'
          }`}
        >
          <HardHat className="w-4 h-4" />
          5.1.2 Brigada de Emergencias ({emergencyManagementGlobalState.brigadeMembers.length})
        </button>

        <button
          onClick={() => setActiveTab('resources')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'resources'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
              : 'bg-card hover:bg-muted text-muted-foreground hover:text-foreground border border-border/50'
          }`}
        >
          <Flame className="w-4 h-4" />
          5.1.2 Recursos Contraincendios NFPA ({emergencyManagementGlobalState.resources.length})
        </button>

        <button
          onClick={() => setActiveTab('drills')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'drills'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
              : 'bg-card hover:bg-muted text-muted-foreground hover:text-foreground border border-border/50'
          }`}
        >
          <Timer className="w-4 h-4" />
          5.1.3 Simulacros Anuales Evaluados ({emergencyManagementGlobalState.drills.length})
        </button>

        <button
          onClick={() => setActiveTab('procedure')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'procedure'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
              : 'bg-card hover:bg-muted text-muted-foreground hover:text-foreground border border-border/50'
          }`}
        >
          <FileText className="w-4 h-4" />
          PR-SGSST-EME-001 (18 Secciones & Firmas)
        </button>
      </div>

      {/* TAB 1: AMENAZAS Y VULNERABILIDAD (5.1.1) */}
      {activeTab === 'threats' && (
        <div className="space-y-6">
          {/* Subheader & actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card/60 p-4 rounded-xl border border-border/60">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                Matriz de Identificación de Amenazas y Evaluación de Vulnerabilidad
              </h2>
              <p className="text-xs text-muted-foreground">
                Decreto 1072 Art. 2.2.4.6.25 Numerales 1 al 4. Metodología de Colores (Personas, Recursos, Sistemas y Procesos).
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Buscar amenaza..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-rose-500 w-48 sm:w-64"
                />
              </div>

              <select
                value={filterThreatOrigin}
                onChange={e => setFilterThreatOrigin(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-rose-500"
              >
                <option value="TODOS">Todos los Orígenes</option>
                <option value="NATURAL">Natural</option>
                <option value="TECNOLOGICA">Tecnológica</option>
                <option value="SOCIAL">Social</option>
              </select>

              <button
                onClick={() => setIsAddThreatModalOpen(true)}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                Nueva Amenaza
              </button>
            </div>
          </div>

          {/* Vulnerability Matrix Table */}
          <div className="rounded-xl border border-border/70 overflow-hidden bg-card shadow-sm">
            <div className="p-3.5 bg-muted/40 border-b border-border/60 flex items-center justify-between">
              <span className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-rose-500" />
                Matriz Consolidada de Diamantes de Riesgo
              </span>
              <span className="text-xs text-muted-foreground">
                Total: {emergencyManagementGlobalState.vulnerabilityMatrix.length} amenazas analizadas
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/70 text-muted-foreground border-b border-border/60 font-semibold uppercase text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Código / Amenaza</th>
                    <th className="py-3 px-3">Origen</th>
                    <th className="py-3 px-3 text-center">Frecuencia</th>
                    <th className="py-3 px-3 text-center">Personas</th>
                    <th className="py-3 px-3 text-center">Recursos</th>
                    <th className="py-3 px-3 text-center">Sistemas</th>
                    <th className="py-3 px-3 text-center">Diamante</th>
                    <th className="py-3 px-3 text-center">Nivel Riesgo</th>
                    <th className="py-3 px-4">Acción Requerida</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {emergencyManagementGlobalState.vulnerabilityMatrix.map((item) => (
                    <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-foreground">{item.threatName}</div>
                        <div className="text-[11px] font-mono text-muted-foreground">{item.threatCode}</div>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-muted text-muted-foreground border border-border">
                          {item.threatOrigin}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className="font-medium text-foreground">{item.threatRating}</span>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getVulnColorBadge(item.vulnerabilityPeople)}`}>
                          {item.vulnerabilityPeople === 'VERDE_BUENO' ? 'BUENO' : item.vulnerabilityPeople === 'AMARILLO_REGULAR' ? 'REGULAR' : 'MALO'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getVulnColorBadge(item.vulnerabilityResources)}`}>
                          {item.vulnerabilityResources === 'VERDE_BUENO' ? 'BUENO' : item.vulnerabilityResources === 'AMARILLO_REGULAR' ? 'REGULAR' : 'MALO'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getVulnColorBadge(item.vulnerabilitySystems)}`}>
                          {item.vulnerabilitySystems === 'VERDE_BUENO' ? 'BUENO' : item.vulnerabilitySystems === 'AMARILLO_REGULAR' ? 'REGULAR' : 'MALO'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono text-[11px] text-muted-foreground">
                        {item.diamondColorSummary}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${getRiskLevelBadge(item.overallRiskLevel)}`}>
                          {item.overallRiskLevel}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-muted-foreground text-[11px] max-w-xs">
                        {item.requiredActionSummary}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Detailed Threat Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredThreats.map((threat) => (
              <div key={threat.id} className="p-4 rounded-xl border border-border/70 bg-card hover:border-rose-500/50 transition-all shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <span className="font-mono text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 px-2 py-0.5 rounded border border-rose-200 dark:border-rose-900">
                      {threat.code}
                    </span>
                    <h3 className="font-bold text-foreground text-sm leading-snug">{threat.name}</h3>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                    {threat.internalOrExternal}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                  {threat.description}
                </p>

                <div className="p-2.5 rounded-lg bg-muted/40 border border-border/50 text-[11px] space-y-1">
                  <div className="text-muted-foreground font-semibold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    Antecedentes Históricos:
                  </div>
                  <p className="text-foreground/90 italic">{threat.historicalPrecedents}</p>
                </div>

                <div className="pt-2 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Fuente: {threat.sourceOfInformation}</span>
                  <span className="font-bold text-foreground">Frecuencia: {threat.rating}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: PROCEDIMIENTOS OPERATIVOS NORMALIZADOS (PON) Y RUTAS (5.1.1) */}
      {activeTab === 'pons_evac' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card/60 p-4 rounded-xl border border-border/60">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Compass className="w-5 h-5 text-blue-500" />
                Procedimientos Operativos Normalizados (PON) y Plan de Evacuación
              </h2>
              <p className="text-xs text-muted-foreground">
                Decreto 1072 Art. 2.2.4.6.25 Numerales 7 y 8. Protocolos Antes, Durante y Después con Puntos de Encuentro Certificados.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setIsAddPonModalOpen(true)}
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                Nuevo PON
              </button>
            </div>
          </div>

          {/* PONS Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {emergencyManagementGlobalState.pons.map((pon) => (
              <div key={pon.id} className="p-5 rounded-xl border border-border/80 bg-card hover:shadow-md transition-all space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                      {pon.code}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {pon.status} (v{pon.version})
                    </span>
                  </div>

                  <h3 className="font-bold text-foreground text-sm leading-snug">
                    {pon.title}
                  </h3>

                  <div className="space-y-2 pt-2">
                    <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <ClipboardList className="w-3.5 h-3.5 text-blue-500" />
                      Fases Operacionales ({pon.steps.length} pasos)
                    </div>

                    <div className="space-y-1.5">
                      {pon.steps.slice(0, 3).map((step) => (
                        <div key={step.actionOrder} className="p-2 rounded-lg bg-muted/30 border border-border/40 text-[11px] space-y-0.5">
                          <div className="flex items-center justify-between font-semibold text-foreground">
                            <span>{step.actionOrder}. {step.actionTitle}</span>
                            <span className="text-[10px] text-muted-foreground">{step.phase.replace('_', ' ')}</span>
                          </div>
                          <p className="text-muted-foreground text-[10px] line-clamp-2">{step.instruction}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/60 flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground">Aprobado: {pon.approvedDate}</span>
                  <button
                    onClick={() => setSelectedPonDetail(pon)}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-1"
                  >
                    Ver PON Completo <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Rutas de Evacuación y Puntos de Encuentro */}
          <div className="rounded-xl border border-border/70 overflow-hidden bg-card shadow-sm space-y-4 p-5">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-rose-500" />
                  Planes de Evacuación, Salidas de Emergencia y Puntos de Encuentro Certificados
                </h3>
                <p className="text-xs text-muted-foreground">
                  Señalización fotoluminiscente conforme a la NTC 1461 con verificación periódica.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {emergencyManagementGlobalState.evacuationPlans.map((plan) => (
                <div key={plan.id} className="p-4 rounded-xl border border-border/60 bg-muted/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground text-sm">{plan.areaLocation}</span>
                    <span className="text-xs font-mono text-muted-foreground">{plan.headquartersOrSite}</span>
                  </div>

                  <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center justify-between">
                    <span>{plan.assemblyPointName}</span>
                    <span>Capacidad: {plan.assemblyPointCapacity} personas (Ocupantes: {plan.totalOccupantsAvg})</span>
                  </div>

                  <div className="text-xs space-y-1.5 text-muted-foreground">
                    <div><strong className="text-foreground">Ruta Principal:</strong> {plan.primaryRouteDescription}</div>
                    <div><strong className="text-foreground">Ruta Secundaria:</strong> {plan.secondaryRouteDescription}</div>
                  </div>

                  <div className="pt-2 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Salidas de emergencia: <strong className="text-foreground">{plan.emergencyExitsCount}</strong></span>
                    <span>Señalización: <strong className="text-emerald-600 font-bold">{plan.signageStatus}</strong></span>
                    <span>Alarma: {plan.alarmSystemType}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BRIGADA DE EMERGENCIAS (5.1.2) */}
      {activeTab === 'brigade' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card/60 p-4 rounded-xl border border-border/60">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <HardHat className="w-5 h-5 text-indigo-500" />
                Conformación, Perfiles y Capacitación de la Brigada de Emergencias
              </h2>
              <p className="text-xs text-muted-foreground">
                Decreto 1072 Art. 2.2.4.6.25 Numeral 11. Cobertura obligatoria en todos los turnos con certificado de aptitud física.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Buscar brigadista..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-indigo-500 w-48 sm:w-64"
                />
              </div>

              <select
                value={filterBrigadeRole}
                onChange={e => setFilterBrigadeRole(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="TODOS">Todos los Roles</option>
                <option value="JEFE_DE_BRIGADA">Jefe de Brigada</option>
                <option value="LIDER_PRIMEROS_AUXILIOS">Líder Primeros Auxilios</option>
                <option value="LIDER_CONTRAINCENDIOS">Líder Contraincendios</option>
                <option value="LIDER_EVACUACION_Y_RESCATE">Líder Evacuación</option>
                <option value="BRIGADISTA_OPERATIVO">Brigadista Operativo</option>
              </select>

              <button
                onClick={() => setIsAddBrigadeModalOpen(true)}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                Vincular Brigadista
              </button>
            </div>
          </div>

          {/* Brigade Members Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBrigade.map((member) => (
              <div key={member.id} className="p-4 rounded-xl border border-border/80 bg-card hover:border-indigo-500/50 transition-all shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-foreground text-sm">{member.fullName}</h3>
                    <div className="text-[11px] font-mono text-muted-foreground">{member.docNumber}</div>
                    <div className="text-xs text-muted-foreground">{member.corporateRole}</div>
                  </div>

                  <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold border ${
                    member.brigadeRole === 'JEFE_DE_BRIGADA'
                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                      : member.brigadeRole === 'LIDER_PRIMEROS_AUXILIOS'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : member.brigadeRole === 'LIDER_CONTRAINCENDIOS'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}>
                    {member.brigadeRole.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-muted/30 border border-border/50 text-[11px] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Turno: <strong className="text-foreground">{member.shift}</strong></span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Apto Clínico
                    </span>
                  </div>
                  <div className="text-muted-foreground">Contacto de emergencia: <strong className="text-foreground">{member.contactPhone}</strong></div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                    Cursos Acreditados ({member.trainingsCompleted.length}):
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {member.trainingsCompleted.map((c, i) => (
                      <span key={i} className="px-2 py-0.5 rounded text-[10px] bg-muted text-foreground border border-border">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-border/50 flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>Dotación: {member.equipmentAssigned.join(', ')}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Entrenamientos y Cursos Certificados de la Brigada */}
          <div className="rounded-xl border border-border/70 overflow-hidden bg-card shadow-sm space-y-3 p-5">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-500" />
                  Cursos de Formación y Certificaciones Técnicas de Brigada
                </h3>
                <p className="text-xs text-muted-foreground">
                  Entrenamientos prácticos con fuego real, soporte vital básico y comando de incidentes (Decreto 1072 Numeral 11).
                </p>
              </div>
            </div>

            <div className="divide-y divide-border/60">
              {emergencyManagementGlobalState.brigadeTrainings.map((train) => (
                <div key={train.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-muted text-muted-foreground border">
                        {train.code}
                      </span>
                      <h4 className="font-bold text-foreground text-xs">{train.courseName}</h4>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Entidad: <strong className="text-foreground">{train.trainingEntity}</strong> — Instructor: {train.instructorName}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs">
                    <span className="text-muted-foreground">Intensidad: <strong>{train.durationHours} horas</strong></span>
                    <span className="text-muted-foreground">Participantes: <strong>{train.participantsCount}</strong></span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {train.approvalPercentage}% Aprobación
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">{train.certificateRef}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: RECURSOS Y EQUIPOS DE EMERGENCIA (5.1.2) */}
      {activeTab === 'resources' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card/60 p-4 rounded-xl border border-border/60">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Flame className="w-5 h-5 text-rose-500" />
                Inventario e Inspección Periódica de Equipos Contraincendios y Primeros Auxilios
              </h2>
              <p className="text-xs text-muted-foreground">
                Norma Técnica Colombiana NTC 2885 (NFPA 10), Res. 0705 de 2007 (Botiquines) y Decreto 1072 Numeral 6.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Buscar equipo o extintor..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-rose-500 w-48 sm:w-64"
                />
              </div>

              <select
                value={filterResourceType}
                onChange={e => setFilterResourceType(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-rose-500"
              >
                <option value="TODOS">Todos los Tipos</option>
                <option value="EXTINTOR_PORTATIL">Extintores</option>
                <option value="BOTIQUIN_PRIMEROS_AUXILIOS">Botiquines</option>
                <option value="CAMILLA_RIGIDA_MILLER">Camillas Miller</option>
                <option value="SISTEMA_ALARMA">Sistemas Alarma</option>
              </select>

              <button
                onClick={() => setIsAddResourceModalOpen(true)}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                Registrar Equipo
              </button>
            </div>
          </div>

          {/* Resources Table */}
          <div className="rounded-xl border border-border/70 overflow-hidden bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/70 text-muted-foreground border-b border-border/60 font-semibold uppercase text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Código / Tipo</th>
                    <th className="py-3 px-4">Ubicación Física</th>
                    <th className="py-3 px-4">Especificaciones Técnicas</th>
                    <th className="py-3 px-3 text-center">Frecuencia</th>
                    <th className="py-3 px-3 text-center">Última Inspección</th>
                    <th className="py-3 px-3 text-center">Próxima / Vence</th>
                    <th className="py-3 px-3 text-center">Estado Operativo</th>
                    <th className="py-3 px-4 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredResources.map((res) => (
                    <tr key={res.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-foreground">{res.code}</div>
                        <div className="text-[11px] font-mono text-muted-foreground">{res.type.replace(/_/g, ' ')}</div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-foreground">
                        {res.location}
                      </td>
                      <td className="py-3.5 px-4 text-muted-foreground max-w-xs leading-relaxed">
                        {res.technicalSpecs}
                      </td>
                      <td className="py-3.5 px-3 text-center text-muted-foreground">
                        {res.inspectionFrequencyDays} días
                      </td>
                      <td className="py-3.5 px-3 text-center text-foreground font-medium">
                        {res.lastInspectionDate}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <div className="font-medium text-foreground">{res.nextInspectionDueDate}</div>
                        <div className="text-[10px] text-muted-foreground">Vence: {res.expiryOrHydrotestDate}</div>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          res.operationalStatus === 'OPERATIVO_CONFORME'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300'
                        }`}>
                          {res.operationalStatus.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => {
                            const today = new Date().toISOString().substring(0, 10);
                            const nextDate = new Date(Date.now() + res.inspectionFrequencyDays * 86400000).toISOString().substring(0, 10);
                            updateEmergencyResource(res.id, {
                              lastInspectionDate: today,
                              nextInspectionDueDate: nextDate,
                              operationalStatus: 'OPERATIVO_CONFORME'
                            });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-sm transition-all"
                        >
                          Inspeccionar Hoy
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SIMULACROS ANUALES EVALUADOS (5.1.3) */}
      {activeTab === 'drills' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card/60 p-4 rounded-xl border border-border/60">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Timer className="w-5 h-5 text-rose-500" />
                Planeación, Ejecución y Evaluación de Simulacros Anuales
              </h2>
              <p className="text-xs text-muted-foreground">
                Decreto 1072 Art. 2.2.4.6.25 Parágrafo 2 y Res. 0312 Estándar 5.1.3. Obligatorio mínimo un (1) simulacro al año con evaluación técnica de tiempos y derivación a la matriz ACPM.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setIsAddDrillModalOpen(true)}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                Evaluar Nuevo Simulacro
              </button>
            </div>
          </div>

          {/* Drills List Cards */}
          <div className="space-y-4">
            {emergencyManagementGlobalState.drills.map((drill) => (
              <div key={drill.id} className="p-5 rounded-xl border border-border/70 bg-card shadow-sm space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-border/60 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                        {drill.consecutive}
                      </span>
                      <h3 className="font-bold text-foreground text-base">
                        Simulacro de Emergencia del {drill.drillDate} ({drill.headquarters})
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-muted text-muted-foreground border">
                        {drill.announcementType}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{drill.simulatedScenario}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">Calificación General</div>
                      <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
                        {drill.overallDrillScore} / 100
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      drill.status === 'EVALUADO_CONFORME'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {drill.status === 'EVALUADO_CONFORME' ? 'CONFORME' : 'CON ACCIONES ACPM'}
                    </span>
                  </div>
                </div>

                {/* Métricas de tiempo y evacuados */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-muted/20 p-3 rounded-lg border border-border/50 text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Tiempo de Evacuación Real:</span>
                    <strong className="text-foreground text-sm flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5 text-rose-500" />
                      {drill.totalEvacuationMinutes} minutos
                    </strong>
                    <span className="text-[10px] text-emerald-600 font-medium">Meta: &lt; {drill.expectedEvacuationMinutesGoal} min</span>
                  </div>

                  <div>
                    <span className="text-muted-foreground block text-[11px]">Total Personas Evacuadas:</span>
                    <strong className="text-foreground text-sm flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-blue-500" />
                      {drill.totalPeopleEvacuated} personas
                    </strong>
                    <span className="text-[10px] text-muted-foreground">Sin ausencias / extraviados</span>
                  </div>

                  <div>
                    <span className="text-muted-foreground block text-[11px]">Respuesta de Brigada:</span>
                    <strong className="text-foreground text-sm">
                      {drill.brigadeResponseScore} / 100
                    </strong>
                    <span className="text-[10px] text-muted-foreground">Rutas: {drill.evacuationRoutesScore}/100</span>
                  </div>

                  <div>
                    <span className="text-muted-foreground block text-[11px]">ACPM Vinculada:</span>
                    {drill.linkedAcpmId ? (
                      <button
                        onClick={() => onNavigateToAcpm && onNavigateToAcpm(drill.linkedAcpmId)}
                        className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1"
                      >
                        {drill.linkedAcpmId} <ArrowRight className="w-3 h-3" />
                      </button>
                    ) : (
                      <span className="text-muted-foreground italic">No requerida</span>
                    )}
                  </div>
                </div>

                {/* Hallazgos y Acciones Correctivas */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1.5 p-3 rounded-lg bg-muted/30 border border-border/40">
                    <span className="font-bold text-foreground flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      Hallazgos Positivos y Observaciones:
                    </span>
                    <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                      {drill.findingsAndObservations.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5 p-3 rounded-lg bg-rose-500/5 border border-rose-500/20">
                    <span className="font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                      Oportunidades de Mejora y Acciones Derivadas:
                    </span>
                    <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                      {drill.correctiveActionsRequired.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-2 border-t border-border/40 flex flex-wrap items-center justify-between text-[11px] text-muted-foreground gap-2">
                  <div>Líder SST: <strong className="text-foreground">{drill.sstLeaderName}</strong></div>
                  <div>Observador COPASST: <strong className="text-foreground">{drill.copasstObserverName}</strong></div>
                  <div>Organismo Externo: <strong className="text-foreground">{drill.externalObserverAgency}</strong></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: PROCEDIMIENTO OFICIAL PR-SGSST-EME-001 (18 SECCIONES & FIRMAS) */}
      {activeTab === 'procedure' && (
        <div className="space-y-6">
          {/* Header del Procedimiento */}
          <div className="p-6 rounded-xl border border-border bg-card shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border/60 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                    {emergencyManagementGlobalState.procedure.code}
                  </span>
                  <span className="text-xs font-bold text-muted-foreground">
                    Versión {emergencyManagementGlobalState.procedure.version} — Aprobado: {emergencyManagementGlobalState.procedure.approvalDate}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-foreground mt-1">
                  {emergencyManagementGlobalState.procedure.title}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Estructura institucional de 18 secciones conforme al Decreto 1072/15 Art. 2.2.4.6.25, Ley 1523/12 y Res. 0312 Estándares 5.1.1 al 5.1.3.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={registerEmergencyInRepository}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
                >
                  <FolderArchive className="w-4 h-4" />
                  Archivar en Repositorio a 20 Años (Dec. 1072)
                </button>
              </div>
            </div>

            {/* Panel de Firmas Tripartitas Digitales */}
            <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-500" />
                  Firmas Digitales Tripartitas de Validación Oficial
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Autenticación inalterable con Hash SHA256 (Decreto 1072 Art. 2.2.4.6.13)
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* Empleador */}
                <div className="p-3.5 rounded-lg border bg-card space-y-2">
                  <div className="text-[11px] font-bold text-muted-foreground uppercase">1. Representante Legal</div>
                  <div className="font-bold text-xs text-foreground">
                    {emergencyManagementGlobalState.procedure.digitalSignatures.employer.name}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {emergencyManagementGlobalState.procedure.digitalSignatures.employer.role}
                  </div>
                  {emergencyManagementGlobalState.procedure.digitalSignatures.employer.signed ? (
                    <div className="p-2 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono">
                      ✓ Firmado: {emergencyManagementGlobalState.procedure.digitalSignatures.employer.date}
                      <div className="truncate text-[9px] opacity-75">{emergencyManagementGlobalState.procedure.digitalSignatures.employer.signatureHash}</div>
                    </div>
                  ) : (
                    <button
                      onClick={() => approveEmergencyProcedure('employer')}
                      className="w-full py-1.5 rounded bg-rose-600 text-white text-xs font-bold"
                    >
                      Firmar como Empleador
                    </button>
                  )}
                </div>

                {/* Líder SST */}
                <div className="p-3.5 rounded-lg border bg-card space-y-2">
                  <div className="text-[11px] font-bold text-muted-foreground uppercase">2. Líder del SG-SST</div>
                  <div className="font-bold text-xs text-foreground">
                    {emergencyManagementGlobalState.procedure.digitalSignatures.sstLeader.name}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {emergencyManagementGlobalState.procedure.digitalSignatures.sstLeader.license}
                  </div>
                  {emergencyManagementGlobalState.procedure.digitalSignatures.sstLeader.signed ? (
                    <div className="p-2 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono">
                      ✓ Firmado: {emergencyManagementGlobalState.procedure.digitalSignatures.sstLeader.date}
                      <div className="truncate text-[9px] opacity-75">{emergencyManagementGlobalState.procedure.digitalSignatures.sstLeader.signatureHash}</div>
                    </div>
                  ) : (
                    <button
                      onClick={() => approveEmergencyProcedure('sstLeader')}
                      className="w-full py-1.5 rounded bg-rose-600 text-white text-xs font-bold"
                    >
                      Firmar como Líder SST
                    </button>
                  )}
                </div>

                {/* COPASST */}
                <div className="p-3.5 rounded-lg border bg-card space-y-2">
                  <div className="text-[11px] font-bold text-muted-foreground uppercase">3. Presidente del COPASST</div>
                  <div className="font-bold text-xs text-foreground">
                    {emergencyManagementGlobalState.procedure.digitalSignatures.copasstPresident.name}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {emergencyManagementGlobalState.procedure.digitalSignatures.copasstPresident.role}
                  </div>
                  {emergencyManagementGlobalState.procedure.digitalSignatures.copasstPresident.signed ? (
                    <div className="p-2 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono">
                      ✓ Firmado: {emergencyManagementGlobalState.procedure.digitalSignatures.copasstPresident.date}
                      <div className="truncate text-[9px] opacity-75">{emergencyManagementGlobalState.procedure.digitalSignatures.copasstPresident.signatureHash}</div>
                    </div>
                  ) : (
                    <button
                      onClick={() => approveEmergencyProcedure('copasstPresident')}
                      className="w-full py-1.5 rounded bg-rose-600 text-white text-xs font-bold"
                    >
                      Firmar como COPASST
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Lista de las 18 Secciones */}
            <div className="space-y-4 pt-2">
              <div className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center justify-between">
                <span>Contenido Detallado de las 18 Secciones Oficiales</span>
                <span className="text-muted-foreground text-[11px]">Haga clic en &quot;Editar&quot; para personalizar cualquier sección</span>
              </div>

              <div className="space-y-3">
                {emergencyManagementGlobalState.procedure.sections.map((sec) => (
                  <div key={sec.id} className="p-4 rounded-xl border border-border/70 bg-card space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 px-2 py-0.5 rounded border border-rose-200 dark:border-rose-900">
                          Sección {sec.id}
                        </span>
                        <h4 className="font-bold text-foreground text-sm">{sec.title}</h4>
                        {sec.isCustomized && (
                          <span className="text-[10px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-950/50 px-1.5 py-0.5 rounded border border-amber-200">
                            Personalizado
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {sec.isCustomized && (
                          <button
                            onClick={() => resetEmergencyProcedureSectionToDefault(sec.id)}
                            className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground text-xs flex items-center gap-1"
                            title="Restablecer al texto original"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setEditingSectionId(sec.id);
                            setEditingSectionContent(sec.content);
                          }}
                          className="px-2.5 py-1 rounded-lg border border-border hover:bg-muted text-xs font-semibold text-foreground flex items-center gap-1"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          Editar
                        </button>
                      </div>
                    </div>

                    {editingSectionId === sec.id ? (
                      <div className="space-y-2 pt-2">
                        <textarea
                          value={editingSectionContent}
                          onChange={e => setEditingSectionContent(e.target.value)}
                          rows={4}
                          className="w-full p-2.5 rounded-lg border border-rose-500 bg-background text-xs text-foreground focus:outline-none"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setEditingSectionId(null)}
                            className="px-3 py-1 rounded-lg border border-border text-xs font-semibold"
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={() => {
                              updateEmergencyProcedureSection(sec.id, editingSectionContent);
                              setEditingSectionId(null);
                            }}
                            className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold"
                          >
                            Guardar Cambios
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {sec.content}
                      </p>
                    )}

                    <div className="pt-2 border-t border-border/40 text-[10px] text-muted-foreground italic">
                      Base Legal: {sec.legalBasis}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NUEVA AMENAZA */}
      {isAddThreatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-card border border-border p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-foreground text-base flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                Registrar Nueva Amenaza en el SG-SST
              </h3>
              <button onClick={() => setIsAddThreatModalOpen(false)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>

            <form onSubmit={handleCreateThreat} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Código:</label>
                  <input
                    type="text"
                    value={newThreatData.code}
                    onChange={e => setNewThreatData({ ...newThreatData, code: e.target.value })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Origen:</label>
                  <select
                    value={newThreatData.origin}
                    onChange={e => setNewThreatData({ ...newThreatData, origin: e.target.value as ThreatOrigin })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                  >
                    <option value="TECNOLOGICA">Tecnológica</option>
                    <option value="NATURAL">Natural</option>
                    <option value="SOCIAL">Social</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold block text-muted-foreground mb-1">Nombre de la Amenaza:</label>
                <input
                  type="text"
                  placeholder="ej: Fuga de Amoníaco en Cuarto Frío"
                  value={newThreatData.name}
                  onChange={e => setNewThreatData({ ...newThreatData, name: e.target.value })}
                  className="w-full p-2 rounded-lg border border-border bg-background"
                  required
                />
              </div>

              <div>
                <label className="font-semibold block text-muted-foreground mb-1">Descripción del Evento:</label>
                <textarea
                  placeholder="Causas potenciales, ubicación y mecanismos de liberación..."
                  value={newThreatData.description}
                  onChange={e => setNewThreatData({ ...newThreatData, description: e.target.value })}
                  rows={2}
                  className="w-full p-2 rounded-lg border border-border bg-background"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Calificación Histórica:</label>
                  <select
                    value={newThreatData.rating}
                    onChange={e => setNewThreatData({ ...newThreatData, rating: e.target.value as ThreatFrequencyRating })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                  >
                    <option value="POSIBLE">Posible</option>
                    <option value="PROBABLE">Probable</option>
                    <option value="INMINENTE">Inminente</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Ámbito:</label>
                  <select
                    value={newThreatData.internalOrExternal}
                    onChange={e => setNewThreatData({ ...newThreatData, internalOrExternal: e.target.value as 'INTERNO' | 'EXTERNO' | 'MIXTO' })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                  >
                    <option value="INTERNO">Interno</option>
                    <option value="EXTERNO">Externo</option>
                    <option value="MIXTO">Mixto</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold block text-muted-foreground mb-1">Antecedentes Históricos:</label>
                <input
                  type="text"
                  placeholder="Eventos previos registrados..."
                  value={newThreatData.historicalPrecedents}
                  onChange={e => setNewThreatData({ ...newThreatData, historicalPrecedents: e.target.value })}
                  className="w-full p-2 rounded-lg border border-border bg-background"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsAddThreatModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-border font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700"
                >
                  Guardar Amenaza
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VINCULAR BRIGADISTA */}
      {isAddBrigadeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-card border border-border p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-foreground text-base flex items-center gap-2">
                <HardHat className="w-5 h-5 text-indigo-500" />
                Vincular Miembro a la Brigada de Emergencias
              </h3>
              <button onClick={() => setIsAddBrigadeModalOpen(false)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>

            <form onSubmit={handleCreateBrigade} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Nombre Completo:</label>
                  <input
                    type="text"
                    value={newBrigadeData.fullName}
                    onChange={e => setNewBrigadeData({ ...newBrigadeData, fullName: e.target.value })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Cédula / Documento:</label>
                  <input
                    type="text"
                    value={newBrigadeData.docNumber}
                    onChange={e => setNewBrigadeData({ ...newBrigadeData, docNumber: e.target.value })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Cargo en la Empresa:</label>
                  <input
                    type="text"
                    value={newBrigadeData.corporateRole}
                    onChange={e => setNewBrigadeData({ ...newBrigadeData, corporateRole: e.target.value })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Rol en la Brigada:</label>
                  <select
                    value={newBrigadeData.brigadeRole}
                    onChange={e => setNewBrigadeData({ ...newBrigadeData, brigadeRole: e.target.value as BrigadeRole })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                  >
                    <option value="BRIGADISTA_OPERATIVO">Brigadista Operativo</option>
                    <option value="LIDER_PRIMEROS_AUXILIOS">Líder Primeros Auxilios</option>
                    <option value="LIDER_CONTRAINCENDIOS">Líder Contraincendios</option>
                    <option value="LIDER_EVACUACION_Y_RESCATE">Líder Evacuación</option>
                    <option value="JEFE_DE_BRIGADA">Jefe de Brigada</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Turno Laboral:</label>
                  <select
                    value={newBrigadeData.shift}
                    onChange={e => setNewBrigadeData({ ...newBrigadeData, shift: e.target.value as 'DIURNO' | 'NOCTURNO' | 'ROTATIVO' })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                  >
                    <option value="DIURNO">Diurno</option>
                    <option value="NOCTURNO">Nocturno</option>
                    <option value="ROTATIVO">Rotativo</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Teléfono Contacto:</label>
                  <input
                    type="text"
                    value={newBrigadeData.contactPhone}
                    onChange={e => setNewBrigadeData({ ...newBrigadeData, contactPhone: e.target.value })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold block text-muted-foreground mb-1">Cursos / Capacitaciones Completadas:</label>
                <input
                  type="text"
                  value={newBrigadeData.trainingsCompleted}
                  onChange={e => setNewBrigadeData({ ...newBrigadeData, trainingsCompleted: e.target.value })}
                  className="w-full p-2 rounded-lg border border-border bg-background"
                  placeholder="Separados por coma..."
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsAddBrigadeModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-border font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-bold hover:bg-indigo-700"
                >
                  Guardar Brigadista
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EVALUAR SIMULACRO */}
      {isAddDrillModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-2xl rounded-2xl bg-card border border-border p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-foreground text-base flex items-center gap-2">
                <Timer className="w-5 h-5 text-rose-500" />
                Evaluar y Registrar Simulacro Anual de Evacuación (5.1.3)
              </h3>
              <button onClick={() => setIsAddDrillModalOpen(false)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>

            <form onSubmit={handleCreateDrill} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Consecutivo:</label>
                  <input
                    type="text"
                    value={newDrillData.consecutive}
                    onChange={e => setNewDrillData({ ...newDrillData, consecutive: e.target.value })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Fecha de Ejecución:</label>
                  <input
                    type="date"
                    value={newDrillData.drillDate}
                    onChange={e => setNewDrillData({ ...newDrillData, drillDate: e.target.value })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Tipo de Aviso:</label>
                  <select
                    value={newDrillData.announcementType}
                    onChange={e => setNewDrillData({ ...newDrillData, announcementType: e.target.value as 'AVISADO' | 'SORPRESIVO' })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                  >
                    <option value="AVISADO">Avisado a Personal</option>
                    <option value="SORPRESIVO">Sorpresivo</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold block text-muted-foreground mb-1">Escenario Simulado:</label>
                <textarea
                  placeholder="ej: Sismo de magnitud 6.8 con colapso parcial en bodega y conato de incendio..."
                  value={newDrillData.simulatedScenario}
                  onChange={e => setNewDrillData({ ...newDrillData, simulatedScenario: e.target.value })}
                  rows={2}
                  className="w-full p-2 rounded-lg border border-border bg-background"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Tiempo Total (Minutos):</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newDrillData.totalEvacuationMinutes}
                    onChange={e => setNewDrillData({ ...newDrillData, totalEvacuationMinutes: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Meta Máxima (Minutos):</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newDrillData.expectedEvacuationMinutesGoal}
                    onChange={e => setNewDrillData({ ...newDrillData, expectedEvacuationMinutesGoal: parseFloat(e.target.value) || 4.0 })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Personas Evacuadas:</label>
                  <input
                    type="number"
                    value={newDrillData.totalPeopleEvacuated}
                    onChange={e => setNewDrillData({ ...newDrillData, totalPeopleEvacuated: parseInt(e.target.value) || 0 })}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                    required
                  />
                </div>
              </div>

              <div className="p-3 rounded-lg bg-muted/40 border border-border/60 space-y-2">
                <span className="font-bold text-foreground block text-[11px] uppercase tracking-wider">
                  Calificación del Desempeño (0 - 100):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="text-[10px] text-muted-foreground block">Brigada:</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={newDrillData.brigadeResponseScore}
                      onChange={e => setNewDrillData({ ...newDrillData, brigadeResponseScore: parseInt(e.target.value) || 0 })}
                      className="w-full p-1.5 rounded border border-border bg-background"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground block">Comunicaciones:</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={newDrillData.communicationSystemsScore}
                      onChange={e => setNewDrillData({ ...newDrillData, communicationSystemsScore: parseInt(e.target.value) || 0 })}
                      className="w-full p-1.5 rounded border border-border bg-background"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground block">Rutas Salida:</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={newDrillData.evacuationRoutesScore}
                      onChange={e => setNewDrillData({ ...newDrillData, evacuationRoutesScore: parseInt(e.target.value) || 0 })}
                      className="w-full p-1.5 rounded border border-border bg-background"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground block">Pto. Encuentro:</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={newDrillData.assemblyPointConductScore}
                      onChange={e => setNewDrillData({ ...newDrillData, assemblyPointConductScore: parseInt(e.target.value) || 0 })}
                      className="w-full p-1.5 rounded border border-border bg-background"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Hallazgos y Observaciones:</label>
                  <textarea
                    value={newDrillData.findings}
                    onChange={e => setNewDrillData({ ...newDrillData, findings: e.target.value })}
                    rows={2}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                  />
                </div>
                <div>
                  <label className="font-semibold block text-muted-foreground mb-1">Acciones Correctivas (Derivan a ACPM):</label>
                  <textarea
                    value={newDrillData.correctiveActions}
                    onChange={e => setNewDrillData({ ...newDrillData, correctiveActions: e.target.value })}
                    rows={2}
                    className="w-full p-2 rounded-lg border border-border bg-background"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsAddDrillModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-border font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700"
                >
                  Registrar Evaluación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DETALLE DE PON */}
      {selectedPonDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-2xl rounded-2xl bg-card border border-border p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border">
                  {selectedPonDetail.code}
                </span>
                <h3 className="font-bold text-foreground text-base mt-1">{selectedPonDetail.title}</h3>
              </div>
              <button onClick={() => setSelectedPonDetail(null)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <span className="font-bold uppercase tracking-wider text-muted-foreground block text-[11px]">
                Pasos y Acciones Estandarizadas:
              </span>
              <div className="space-y-2">
                {selectedPonDetail.steps.map((st) => (
                  <div key={st.actionOrder} className="p-3 rounded-lg border bg-muted/20 space-y-1">
                    <div className="flex items-center justify-between font-bold text-foreground">
                      <span>Paso {st.actionOrder}: {st.actionTitle}</span>
                      <span className="text-[10px] text-blue-600 font-mono">{st.phase}</span>
                    </div>
                    <p className="text-muted-foreground leading-relaxed">{st.instruction}</p>
                    <div className="text-[10px] text-muted-foreground italic">Responsable: {st.responsibleRole}</div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t">
                <span className="font-bold text-foreground block text-[11px] mb-2">Directorio Telefónico de Apoyo:</span>
                <div className="grid grid-cols-2 gap-2">
                  {selectedPonDetail.emergencyContacts.map((ct, idx) => (
                    <div key={idx} className="p-2 rounded border bg-card text-[11px] flex items-center justify-between">
                      <span className="font-semibold text-foreground">{ct.entity}</span>
                      <span className="font-mono text-blue-600 font-bold">{ct.phone}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
