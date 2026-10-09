// src/components/sst/health/OccupationalHealthModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import {
  MedicalExamType,
  MedicalAptitudeConcept,
  ParaclinicalType,
  ParaclinicalResult,
  OccupationalMedicalExamRecord,
  ProfesiogramItem,
  MedicalRestrictionCase,
  HygieneSanitationInspection
} from '@/types/occupational-health';
import {
  HeartPulse,
  Activity,
  UserCheck,
  FileCheck2,
  Stethoscope,
  ShieldAlert,
  Droplets,
  Trash2,
  FileText,
  Search,
  Filter,
  PlusCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Send,
  Building2,
  FolderArchive,
  RefreshCw,
  Sparkles,
  Download,
  Users,
  ChevronRight,
  ClipboardList,
  AlertCircle,
  Eye,
  Sliders,
  Award,
  Zap,
  Check,
  X
} from 'lucide-react';

export const OccupationalHealthModule: React.FC = () => {
  const {
    occupationalHealthState,
    addOccupationalExam,
    updateOccupationalExam,
    addProfesiogramItem,
    updateProfesiogramItem,
    transmitProfesiogramToIps,
    addMedicalRestriction,
    updateMedicalRestriction,
    generateAcpmFromRestriction,
    addHealthPromotionSession,
    addHygieneInspection,
    updateHealthProcedureSection,
    resetHealthProcedureSectionToDefault,
    approveHealthProcedure,
    registerHealthInRepository,
    showNotification
  } = useApp();

  type TabKey =
    | 'DASHBOARD'
    | 'EXAMS'
    | 'PROFESIOGRAM'
    | 'PARACLINICALS'
    | 'RESTRICTIONS'
    | 'CUSTODY'
    | 'PROMOTION'
    | 'HYGIENE'
    | 'WASTE'
    | 'PROCEDURE';

  const [activeTab, setActiveTab] = useState<TabKey>('DASHBOARD');

  // Search & Filters for Exams
  const [examSearch, setExamSearch] = useState('');
  const [examTypeFilter, setExamTypeFilter] = useState<'TODOS' | MedicalExamType>('TODOS');
  const [examAptitudeFilter, setExamAptitudeFilter] = useState<'TODOS' | MedicalAptitudeConcept>('TODOS');
  const [examStatusFilter, setExamStatusFilter] = useState<'TODOS' | 'VIGENTE' | 'POR_VENCER' | 'VENCIDO'>('TODOS');

  // Modal: New Exam
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [newExamWorkerName, setNewExamWorkerName] = useState('');
  const [newExamDocNumber, setNewExamDocNumber] = useState('');
  const [newExamPosition, setNewExamPosition] = useState('Operario de Ensamble y Mecanizado');
  const [newExamArea, setNewExamArea] = useState('Planta Principal - Ensamble');
  const [newExamSite, setNewExamSite] = useState('Sede Principal Calle 80');
  const [newExamType, setNewExamType] = useState<MedicalExamType>('PERIODICO');
  const [newExamDate, setNewExamDate] = useState('2026-03-01');
  const [newExamDueDate, setNewExamDueDate] = useState('2027-03-01');
  const [newExamIps, setNewExamIps] = useState('IPS Salud Laboral & Prevención Integral S.A.S.');
  const [newExamLicense, setNewExamLicense] = useState('LIC-MED-SST-2021-0412');
  const [newExamDoctor, setNewExamDoctor] = useState('Dra. Carolina Villa Restrepo');
  const [newExamAptitude, setNewExamAptitude] = useState<MedicalAptitudeConcept>('APTO');
  const [newExamRecommendations, setNewExamRecommendations] = useState('Pausas activas y control ergonómico postural.');
  const [newExamHasRestrictions, setNewExamHasRestrictions] = useState(false);
  const [newExamRestrictionsSummary, setNewExamRestrictionsSummary] = useState('');

  // Modal: New Profesiogram
  const [isProfModalOpen, setIsProfModalOpen] = useState(false);
  const [newProfTitle, setNewProfTitle] = useState('');
  const [newProfCode, setNewProfCode] = useState('');
  const [newProfArea, setNewProfArea] = useState('Operaciones');
  const [newProfRiskLevel, setNewProfRiskLevel] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [newProfHazards, setNewProfHazards] = useState('Biomecánico por levantamiento de cargas, Mecánico por cizallamiento');
  const [newProfContraindications, setNewProfContraindications] = useState('Hernia discal lumbar sintomática no operada, Hipoacusia neurosensorial severa');
  const [newProfPpe, setNewProfPpe] = useState('Casco dieléctrico, Calzado de seguridad con puntera, Protector auditivo de copa');

  // Modal: New Restriction Case
  const [isRestrictionModalOpen, setIsRestrictionModalOpen] = useState(false);
  const [newRestWorkerName, setNewRestWorkerName] = useState('');
  const [newRestPosition, setNewRestPosition] = useState('');
  const [newRestArea, setNewRestArea] = useState('Planta de Producción');
  const [newRestOrigin, setNewRestOrigin] = useState<'ENFERMEDAD_COMUN' | 'ENFERMEDAD_LABORAL' | 'ACCIDENTE_TRABAJO'>('ENFERMEDAD_LABORAL');
  const [newRestEntity, setNewRestEntity] = useState<'EPS' | 'ARL' | 'IPS_OCUPACIONAL'>('ARL');
  const [newRestEntityName, setNewRestEntityName] = useState('ARL Positiva Compañía de Seguros');
  const [newRestType, setNewRestType] = useState<'TEMPORAL' | 'DEFINITIVA' | 'REUBICACION' | 'ADAPTACION_PUESTO'>('ADAPTACION_PUESTO');
  const [newRestStartDate, setNewRestStartDate] = useState('2026-03-01');
  const [newRestReviewDate, setNewRestReviewDate] = useState('2026-06-01');
  const [newRestDetails, setNewRestDetails] = useState('');
  const [newRestAdaptations, setNewRestAdaptations] = useState('');
  const [newRestSupervisor, setNewRestSupervisor] = useState('Ing. Camilo Rueda');

  // Modal: Generate ACPM from Restriction
  const [targetRestrictionForAcpm, setTargetRestrictionForAcpm] = useState<MedicalRestrictionCase | null>(null);
  const [acpmDescription, setAcpmDescription] = useState('');
  const [acpmResponsible, setAcpmResponsible] = useState('Ing. Marcela Rincón (Líder SST)');
  const [acpmDueDate, setAcpmDueDate] = useState('2026-04-15');

  // Modal: Add Promotion Session
  const [targetProgramId, setTargetProgramId] = useState<string>('');
  const [sessionParticipants, setSessionParticipants] = useState<number>(12);

  // Modal: Add Hygiene Inspection
  const [isHygieneModalOpen, setIsHygieneModalOpen] = useState(false);
  const [newHygSite, setNewHygSite] = useState('Sede Principal y Planta de Ensamble');
  const [newHygInspector, setNewHygInspector] = useState('Ing. Marcela Rincón (Líder SST)');
  const [newHygBathMen, setNewHygBathMen] = useState(3);
  const [newHygBathWomen, setNewHygBathWomen] = useState(2);
  const [newHygCondition, setNewHygCondition] = useState<'CONFORME' | 'OBSERVACIONES' | 'CRITICO'>('CONFORME');
  const [newHygIrca, setNewHygIrca] = useState(2.8);
  const [newHygChlorine, setNewHygChlorine] = useState(1.2);
  const [newHygDining, setNewHygDining] = useState<'CONFORME' | 'NO_CONFORME'>('CONFORME');

  // Procedure Section Editing
  const [editingSectionNumber, setEditingSectionNumber] = useState<number | null>(null);
  const [editedSectionContent, setEditedSectionContent] = useState('');

  // Diagnostic data
  const diagnostic = occupationalHealthState.diagnostic;

  // Filtered Exams
  const filteredExams = useMemo(() => {
    return occupationalHealthState.exams.filter(exam => {
      const matchSearch =
        exam.workerName.toLowerCase().includes(examSearch.toLowerCase()) ||
        exam.documentNumber.includes(examSearch) ||
        exam.position.toLowerCase().includes(examSearch.toLowerCase());
      const matchType = examTypeFilter === 'TODOS' || exam.examType === examTypeFilter;
      const matchAptitude = examAptitudeFilter === 'TODOS' || exam.aptitudeConcept === examAptitudeFilter;
      const matchStatus = examStatusFilter === 'TODOS' || exam.status === examStatusFilter;
      return matchSearch && matchType && matchAptitude && matchStatus;
    });
  }, [occupationalHealthState.exams, examSearch, examTypeFilter, examAptitudeFilter, examStatusFilter]);

  // Handle Exam Submit
  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExamWorkerName || !newExamDocNumber) {
      showNotification('Complete el nombre y documento del trabajador', 'warning');
      return;
    }
    addOccupationalExam({
      workerId: `W-${Date.now().toString().slice(-4)}`,
      workerName: newExamWorkerName,
      documentNumber: newExamDocNumber,
      position: newExamPosition,
      area: newExamArea,
      site: newExamSite,
      examType: newExamType,
      examDate: newExamDate,
      nextDueDate: newExamDueDate,
      medicalIpsName: newExamIps,
      medicalLicenseNumber: newExamLicense,
      doctorName: newExamDoctor,
      aptitudeConcept: newExamAptitude,
      generalRecommendations: newExamRecommendations,
      hasRestrictions: newExamHasRestrictions,
      restrictionsSummary: newExamHasRestrictions ? newExamRestrictionsSummary : undefined,
      paraclinicalTests: [
        { type: 'VISIOMETRIA', result: 'NORMAL', findings: 'Agudeza visual corregida normal.' },
        { type: 'AUDIOMETRIA', result: 'NORMAL', findings: 'Umbrales auditivos bilaterales conservados.' },
        { type: 'OSTEOMUSCULAR', result: 'NORMAL', findings: 'Rangos articulares y arcos completos sin dolor.' }
      ]
    });
    setIsExamModalOpen(false);
    setNewExamWorkerName('');
    setNewExamDocNumber('');
    setNewExamRestrictionsSummary('');
  };

  // Handle Profesiogram Submit
  const handleCreateProfesiogram = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfTitle || !newProfCode) {
      showNotification('Complete el código y título del cargo', 'warning');
      return;
    }
    addProfesiogramItem({
      positionCode: newProfCode,
      positionTitle: newProfTitle,
      area: newProfArea,
      riskLevelArl: newProfRiskLevel,
      primaryHazards: newProfHazards.split(',').map(h => h.trim()),
      requiredParaclinicals: [
        { type: 'AUDIOMETRIA', periodicity: 'INGRESO_Y_PERIODICO_ANUAL', specificEmphasis: 'Tonal bilateral en cabina silente' },
        { type: 'VISIOMETRIA', periodicity: 'INGRESO_Y_PERIODICO_ANUAL', specificEmphasis: 'Agudeza visual lejana y cercana' },
        { type: 'OSTEOMUSCULAR', periodicity: 'INGRESO_Y_PERIODICO_ANUAL', specificEmphasis: 'Fuerza de prensión y arcos de movimiento' }
      ],
      medicalContraindications: newProfContraindications.split(',').map(c => c.trim()),
      ppeRequired: newProfPpe.split(',').map(p => p.trim()),
      formalTransmissionDate: '',
      ipsAcknowledgementReceived: false
    });
    setIsProfModalOpen(false);
    setNewProfTitle('');
    setNewProfCode('');
  };

  // Handle Restriction Submit
  const handleCreateRestriction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRestWorkerName || !newRestDetails) {
      showNotification('Complete los datos del trabajador y las restricciones emitidas', 'warning');
      return;
    }
    addMedicalRestriction({
      workerId: `W-${Date.now().toString().slice(-4)}`,
      workerName: newRestWorkerName,
      position: newRestPosition || 'Operario de Producción',
      area: newRestArea,
      origin: newRestOrigin,
      issuingEntity: newRestEntity,
      entityName: newRestEntityName,
      restrictionType: newRestType,
      startDate: newRestStartDate,
      reviewDate: newRestReviewDate,
      detailedRestrictions: newRestDetails,
      adaptationsImplemented: newRestAdaptations || 'Adecuación en curso con supervisión de SST.',
      supervisorAcknowledged: true,
      supervisorName: newRestSupervisor,
      workerAcknowledged: true,
      followUpStatus: 'EN_SEGUIMIENTO'
    });
    setIsRestrictionModalOpen(false);
    setNewRestWorkerName('');
    setNewRestDetails('');
    setNewRestAdaptations('');
  };

  // Handle ACPM from Restriction Submit
  const handleGenerateAcpm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetRestrictionForAcpm) return;
    generateAcpmFromRestriction(
      targetRestrictionForAcpm.id,
      acpmDescription,
      acpmResponsible,
      acpmDueDate
    );
    setTargetRestrictionForAcpm(null);
    setAcpmDescription('');
  };

  // Handle Hygiene Inspection Submit
  const handleCreateHygiene = (e: React.FormEvent) => {
    e.preventDefault();
    addHygieneInspection({
      inspectionDate: new Date().toISOString().substring(0, 10),
      siteName: newHygSite,
      inspector: newHygInspector,
      bathroomsCountMen: newHygBathMen,
      bathroomsCountWomen: newHygBathWomen,
      complianceRatio: true,
      hygieneCondition: newHygCondition,
      waterQualityTest: {
        labName: 'Laboratorio Ambiental & Aguas de Colombia S.A.S. (Acreditado IDEAM)',
        sampleDate: new Date().toISOString().substring(0, 10),
        ircaScore: newHygIrca,
        isPotable: newHygIrca <= 5,
        chlorineResidualPpm: newHygChlorine,
        coliformsPresent: false,
        reportDocRef: `LAB-AGUA-${Date.now().toString().slice(-4)}`
      },
      diningAreaCondition: newHygDining
    });
    setIsHygieneModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* HEADER BANNER */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-cyan-950 p-6 rounded-2xl border border-emerald-700/40 shadow-xl text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <HeartPulse className="w-64 h-64 text-emerald-300" />
        </div>
        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold rounded-full uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Capítulo 3.1 • Ponderación 12.0% SG-SST
              </span>
              <span className="px-3 py-1 bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-semibold rounded-full">
                Estándares 3.1.1 al 3.1.9
              </span>
              <span className="px-3 py-1 bg-blue-500/20 text-blue-300 border border-blue-500/30 text-xs font-semibold rounded-full">
                Decreto 1072 Art. 2.2.4.6.24
              </span>
            </div>
            {/* Archive Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => registerHealthInRepository('DIAGNOSTICO')}
                className="px-3 py-1.5 bg-emerald-600/80 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <FolderArchive className="w-3.5 h-3.5" />
                Archivar Diagnóstico 3.1.1
              </button>
              <button
                onClick={() => registerHealthInRepository('PROFESIOGRAMA')}
                className="px-3 py-1.5 bg-teal-600/80 hover:bg-teal-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <FolderArchive className="w-3.5 h-3.5" />
                Archivar Profesiograma 3.1.3
              </button>
              <button
                onClick={() => registerHealthInRepository('CONVENIO_CUSTODIA')}
                className="px-3 py-1.5 bg-cyan-700/80 hover:bg-cyan-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <FolderArchive className="w-3.5 h-3.5" />
                Archivar Convenio Custodia 3.1.6
              </button>
              <button
                onClick={() => registerHealthInRepository('PROCEDIMIENTO')}
                className="px-3 py-1.5 bg-white text-emerald-950 hover:bg-emerald-50 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <FolderArchive className="w-3.5 h-3.5 text-emerald-700" />
                Archivar Expediente Completo (20 Años)
              </button>
            </div>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight">
            Gestión de la Salud en el Trabajo & Medicina Laboral
          </h1>
          <p className="text-sm text-emerald-100/90 max-w-4xl mt-2 leading-relaxed">
            Plataforma integral para la vigilancia epidemiológica, exámenes ocupacionales periódicos, profesiograma con radicación ante IPS,
            pruebas paraclínicas, seguimiento a restricciones médico-laborales con ACPM, custodia estricta de historias clínicas (Res. 1918/09),
            promoción de estilos de vida saludables, y servicios de saneamiento básico con calidad de agua potable (IRCA).
          </p>
        </div>
      </div>

      {/* QUICK KPI BAR */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
          <span className="text-xs text-slate-400 font-medium">Trabajadores Evaluados</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-emerald-400">{diagnostic.totalEvaluatedWorkers}</span>
            <span className="text-xs text-emerald-500 font-semibold">{diagnostic.coveragePercentage}% Cob.</span>
          </div>
        </div>
        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
          <span className="text-xs text-slate-400 font-medium">Exámenes Ocupacionales</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-cyan-400">{occupationalHealthState.exams.length}</span>
            <span className="text-xs text-cyan-500 font-semibold">100% Vigentes</span>
          </div>
        </div>
        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
          <span className="text-xs text-slate-400 font-medium">Cargos en Profesiograma</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-teal-400">{occupationalHealthState.profesiograms.length}</span>
            <span className="text-xs text-teal-400 font-semibold">Radicados IPS</span>
          </div>
        </div>
        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
          <span className="text-xs text-slate-400 font-medium">Restricciones Activas</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-amber-400">{occupationalHealthState.restrictions.length}</span>
            <span className="text-xs text-amber-500 font-semibold">En Seguimiento</span>
          </div>
        </div>
        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
          <span className="text-xs text-slate-400 font-medium">Calidad de Agua (IRCA)</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-blue-400">2.8%</span>
            <span className="text-xs text-blue-500 font-semibold">Sin Riesgo (Apta)</span>
          </div>
        </div>
        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
          <span className="text-xs text-slate-400 font-medium">Custodia Legal HC</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-lg font-black text-purple-400">Res. 1918/09</span>
            <span className="text-xs text-purple-400 font-semibold">En IPS</span>
          </div>
        </div>
      </div>

      {/* NAVIGATION SUBTABS */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-800 scrollbar-thin">
        {[
          { key: 'DASHBOARD', label: '3.1.1 Diagnóstico de Salud', icon: HeartPulse },
          { key: 'EXAMS', label: '3.1.2 Evaluaciones Médicas', icon: Stethoscope },
          { key: 'PROFESIOGRAM', label: '3.1.3 Profesiograma & IPS', icon: ClipboardList },
          { key: 'PARACLINICALS', label: '3.1.4 Pruebas Paraclínicas', icon: Activity },
          { key: 'RESTRICTIONS', label: '3.1.5 Restricciones & ACPM', icon: AlertTriangle },
          { key: 'CUSTODY', label: '3.1.6 Custodia HC (Res. 1918)', icon: ShieldAlert },
          { key: 'PROMOTION', label: '3.1.7 Estilos de Vida & SVE', icon: Sparkles },
          { key: 'HYGIENE', label: '3.1.8 Higiene & Agua (IRCA)', icon: Droplets },
          { key: 'WASTE', label: '3.1.9 Residuos (Res. 2184)', icon: Trash2 },
          { key: 'PROCEDURE', label: 'Procedimiento (18 Sec)', icon: FileText }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as TabKey)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-2 transition-all ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 border border-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: 3.1.1 DIAGNÓSTICO DE SALUD Y PERFIL SOCIODEMOGRÁFICO */}
      {/* ========================================================================= */}
      {activeTab === 'DASHBOARD' && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-slate-900/70 border border-slate-800 p-6 rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  Estándar 3.1.1 • Resolución 0312 de 2019 (1.0%)
                </span>
                <h2 className="text-xl font-bold text-white mt-1">
                  Diagnóstico Integral de Condiciones de Salud & Perfil Sociodemográfico {diagnostic.period}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Elaborado por: {diagnostic.ipsName} • Médico Ocupacional: {diagnostic.evaluatingDoctor}
                </p>
              </div>
              <button
                onClick={() => registerHealthInRepository('DIAGNOSTICO')}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-emerald-950 transition-colors"
              >
                <FolderArchive className="w-4 h-4" />
                Custodiar Informe Oficial (20 Años)
              </button>
            </div>

            {/* Pyramid & Aptitude Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-slate-950/60 rounded-xl border border-slate-800/80 mt-4">
              <div className="p-3 bg-emerald-950/30 border border-emerald-800/40 rounded-lg">
                <span className="text-xs text-emerald-300 font-semibold block">Aptos Sin Restricción</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-2xl font-black text-emerald-400">{diagnostic.pyramidRiskLevels.sanos}</span>
                  <span className="text-xs text-emerald-400/80 font-bold">
                    {((diagnostic.pyramidRiskLevels.sanos / diagnostic.totalEvaluatedWorkers) * 100).toFixed(1)}%
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 mt-1 block">Condición fisiológica óptima</span>
              </div>
              <div className="p-3 bg-blue-950/30 border border-blue-800/40 rounded-lg">
                <span className="text-xs text-blue-300 font-semibold block">Con Recomendaciones</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-2xl font-black text-blue-400">{diagnostic.pyramidRiskLevels.conRecomendaciones}</span>
                  <span className="text-xs text-blue-400/80 font-bold">
                    {((diagnostic.pyramidRiskLevels.conRecomendaciones / diagnostic.totalEvaluatedWorkers) * 100).toFixed(1)}%
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 mt-1 block">Higiene postural y visión</span>
              </div>
              <div className="p-3 bg-amber-950/30 border border-amber-800/40 rounded-lg">
                <span className="text-xs text-amber-300 font-semibold block">Con Restricciones Temporales</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-2xl font-black text-amber-400">{diagnostic.pyramidRiskLevels.conRestricciones}</span>
                  <span className="text-xs text-amber-400/80 font-bold">
                    {((diagnostic.pyramidRiskLevels.conRestricciones / diagnostic.totalEvaluatedWorkers) * 100).toFixed(1)}%
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 mt-1 block">Limitación de carga / tareas</span>
              </div>
              <div className="p-3 bg-rose-950/30 border border-rose-800/40 rounded-lg">
                <span className="text-xs text-rose-300 font-semibold block">No Aptos para el Cargo</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-2xl font-black text-rose-400">{diagnostic.pyramidRiskLevels.noAptos}</span>
                  <span className="text-xs text-rose-400/80 font-bold">
                    {((diagnostic.pyramidRiskLevels.noAptos / diagnostic.totalEvaluatedWorkers) * 100).toFixed(1)}%
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 mt-1 block">Reubicación en trámite EPS</span>
              </div>
            </div>
          </div>

          {/* Morbidity Findings Table */}
          <div className="bg-slate-900/70 border border-slate-800 p-6 rounded-2xl">
            <h3 className="text-base font-bold text-white mb-3 flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-400" />
              Principales Hallazgos de Morbilidad Sentida y Diagnóstica por Sistemas
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2.5 px-3">Sistema Afectado</th>
                    <th className="py-2.5 px-3 text-center">Casos</th>
                    <th className="py-2.5 px-3 text-center">Prevalencia</th>
                    <th className="py-2.5 px-3 text-center">Prioridad</th>
                    <th className="py-2.5 px-3">Recomendación Médica de la IPS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {diagnostic.morbidityFindings.map((finding, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-3 font-semibold text-white">{finding.system}</td>
                      <td className="py-3 px-3 text-center font-bold text-slate-300">{finding.casesCount}</td>
                      <td className="py-3 px-3 text-center font-bold text-emerald-400">{finding.percentage}%</td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            finding.priorityLevel === 'ALTA'
                              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                              : finding.priorityLevel === 'MEDIA'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                          }`}
                        >
                          {finding.priorityLevel}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-300 leading-relaxed">{finding.preventiveRecommendation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Demographic Charts Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Age */}
            <div className="bg-slate-900/70 border border-slate-800 p-4 rounded-xl">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-3">
                Distribución por Edades
              </span>
              <div className="space-y-2">
                {diagnostic.ageDistribution.map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>{item.range}</span>
                      <span className="font-bold">{item.count} ({item.percentage}%)</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${item.percentage}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Gender */}
            <div className="bg-slate-900/70 border border-slate-800 p-4 rounded-xl">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-3">
                Distribución por Género
              </span>
              <div className="space-y-2">
                {diagnostic.genderDistribution.map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>{item.gender === 'M' ? 'Masculino' : 'Femenino'}</span>
                      <span className="font-bold">{item.count} ({item.percentage}%)</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`${item.gender === 'M' ? 'bg-blue-500' : 'bg-pink-500'} h-1.5 rounded-full`}
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Seniority */}
            <div className="bg-slate-900/70 border border-slate-800 p-4 rounded-xl">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-3">
                Antigüedad en la Empresa
              </span>
              <div className="space-y-2">
                {diagnostic.seniorityDistribution.map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>{item.range}</span>
                      <span className="font-bold">{item.count} ({item.percentage}%)</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div className="bg-teal-500 h-1.5 rounded-full" style={{ width: `${item.percentage}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Education */}
            <div className="bg-slate-900/70 border border-slate-800 p-4 rounded-xl">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-3">
                Nivel de Escolaridad
              </span>
              <div className="space-y-2">
                {diagnostic.educationDistribution.map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>{item.level}</span>
                      <span className="font-bold">{item.count} ({item.percentage}%)</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div className="bg-cyan-500 h-1.5 rounded-full" style={{ width: `${item.percentage}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Executive Summary & Conclusions */}
          <div className="bg-slate-900/70 border border-slate-800 p-6 rounded-2xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-emerald-400" />
              Resumen Ejecutivo & Conclusiones Médico-Ocupacionales
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/40 p-4 rounded-xl border border-slate-800/80">
              {diagnostic.executiveSummary}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {diagnostic.conclusions.map((conc, idx) => (
                <div key={idx} className="flex items-start gap-2.5 p-3 bg-slate-800/30 rounded-xl border border-slate-800/60 text-xs text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{conc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: 3.1.2 EVALUACIONES MÉDICAS OCUPACIONALES */}
      {/* ========================================================================= */}
      {activeTab === 'EXAMS' && (
        <div className="space-y-6">
          {/* Action & Filter Bar */}
          <div className="bg-slate-900/70 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Buscar trabajador o documento..."
                  value={examSearch}
                  onChange={e => setExamSearch(e.target.value)}
                  className="pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 w-64"
                />
              </div>
              <select
                value={examTypeFilter}
                onChange={e => setExamTypeFilter(e.target.value as any)}
                className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none"
              >
                <option value="TODOS">Tipo: Todos</option>
                <option value="INGRESO">Ingreso</option>
                <option value="PERIODICO">Periódico</option>
                <option value="POST_INCAPACIDAD">Post-incapacidad</option>
                <option value="EGRESO">Egreso</option>
              </select>
              <select
                value={examAptitudeFilter}
                onChange={e => setExamAptitudeFilter(e.target.value as any)}
                className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none"
              >
                <option value="TODOS">Aptitud: Todos</option>
                <option value="APTO">Apto</option>
                <option value="APTO_CON_RECOMENDACIONES">Apto c/ Recomendaciones</option>
                <option value="APTO_CON_RESTRICCIONES_TEMPORALES">Apto c/ Restricciones</option>
                <option value="NO_APTO">No Apto</option>
              </select>
            </div>
            <button
              onClick={() => setIsExamModalOpen(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-emerald-950 transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              Radicar Nueva Evaluación Médica
            </button>
          </div>

          {/* Exams List */}
          <div className="space-y-3">
            {filteredExams.map(exam => (
              <div key={exam.id} className="bg-slate-900/70 border border-slate-800 p-5 rounded-2xl hover:border-slate-700 transition-colors">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-bold text-white text-sm">{exam.workerName}</span>
                      <span className="text-xs text-slate-400">CC {exam.documentNumber}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          exam.aptitudeConcept === 'APTO'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : exam.aptitudeConcept === 'APTO_CON_RECOMENDACIONES'
                            ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                            : exam.aptitudeConcept === 'APTO_CON_RESTRICCIONES_TEMPORALES'
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {exam.aptitudeConcept.replace(/_/g, ' ')}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-300">
                        {exam.examType}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      {exam.position} • {exam.area} • {exam.site}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Evaluado por: {exam.medicalIpsName} ({exam.doctorName} - Lic. {exam.medicalLicenseNumber})
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-slate-400 block">Fecha Examen: {exam.examDate}</span>
                    <span className="text-xs font-semibold text-emerald-400 block mt-0.5">
                      Próximo Vencimiento: {exam.nextDueDate}
                    </span>
                  </div>
                </div>

                {/* Paraclinical Badges */}
                <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-400 mr-1">Pruebas Paraclínicas:</span>
                  {exam.paraclinicalTests.map((test, idx) => (
                    <span
                      key={idx}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1 ${
                        test.result === 'NORMAL'
                          ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-800/40'
                          : test.result === 'ALTERACION_LEVE_NO_LABORAL'
                          ? 'bg-blue-950/40 text-blue-300 border border-blue-800/40'
                          : 'bg-amber-950/40 text-amber-300 border border-amber-800/40'
                      }`}
                      title={test.findings}
                    >
                      <Activity className="w-3 h-3" />
                      {test.type}: {test.result}
                    </span>
                  ))}
                </div>

                {/* Recommendations and Restrictions note */}
                <div className="mt-2 text-xs text-slate-300 bg-slate-950/40 p-2.5 rounded-xl border border-slate-800/60">
                  <span className="font-semibold text-slate-200">Recomendaciones: </span>
                  {exam.generalRecommendations}
                  {exam.hasRestrictions && (
                    <span className="block mt-1 font-semibold text-amber-300">
                      Restricciones: {exam.restrictionsSummary}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: 3.1.3 PROFESIOGRAMA POR CARGOS & TRANSMISIÓN A IPS */}
      {/* ========================================================================= */}
      {activeTab === 'PROFESIOGRAM' && (
        <div className="space-y-6">
          <div className="bg-slate-900/70 border border-slate-800 p-6 rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <span className="text-xs font-bold text-teal-400 uppercase tracking-wider">
                  Estándar 3.1.3 • Decreto 1072 Art. 2.2.4.6.24 (1.0%)
                </span>
                <h2 className="text-xl font-bold text-white mt-1">
                  Matriz Profesiográfica & Requerimientos Médicos por Perfil de Cargo
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Define el perfil psicofisiológico, riesgos laborales directos, paraclínicos requeridos con periodicidad y constancia de radicación ante la IPS evaluadora.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => registerHealthInRepository('PROFESIOGRAMA')}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <FolderArchive className="w-4 h-4" />
                  Archivar a 20 Años
                </button>
                <button
                  onClick={() => setIsProfModalOpen(true)}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-teal-950 transition-colors"
                >
                  <PlusCircle className="w-4 h-4" />
                  Nuevo Perfil Profesiográfico
                </button>
              </div>
            </div>

            {/* List of Profesiograms */}
            <div className="space-y-4 mt-6">
              {occupationalHealthState.profesiograms.map(prof => (
                <div key={prof.id} className="bg-slate-950/60 border border-slate-800/80 p-5 rounded-xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-mono font-bold rounded-lg">
                        {prof.positionCode}
                      </span>
                      <h4 className="font-bold text-white text-base">{prof.positionTitle}</h4>
                      <span className="text-xs text-slate-400">({prof.area})</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        Riesgo ARL Nivel {prof.riskLevelArl}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {prof.ipsAcknowledgementReceived ? (
                        <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold rounded-full flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Radicado ante IPS ({prof.formalTransmissionDate})
                        </span>
                      ) : (
                        <button
                          onClick={() => transmitProfesiogramToIps(prof.id)}
                          className="px-3 py-1 bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/40 text-xs font-semibold rounded-full flex items-center gap-1.5 transition-colors"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Transmitir y Radicar ante IPS
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Hazards */}
                  <div className="text-xs text-slate-300">
                    <span className="font-bold text-slate-400 block mb-1">Peligros Ocupacionales Primarios (GTC-45):</span>
                    <div className="flex flex-wrap gap-1.5">
                      {prof.primaryHazards.map((h, i) => (
                        <span key={i} className="px-2 py-0.5 bg-slate-800/70 text-slate-300 rounded text-[11px] border border-slate-700/50">
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Required Paraclinicals */}
                  <div className="text-xs text-slate-300">
                    <span className="font-bold text-slate-400 block mb-1">Paraclínicos Obligatorios & Énfasis:</span>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                      {prof.requiredParaclinicals.map((para, i) => (
                        <div key={i} className="p-2.5 bg-slate-900/60 rounded-lg border border-slate-800 text-[11px]">
                          <span className="font-bold text-teal-300 block">{para.type}</span>
                          <span className="text-slate-400 block text-[10px]">{para.periodicity.replace(/_/g, ' ')}</span>
                          <span className="text-slate-300 mt-1 block italic">{para.specificEmphasis}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Contraindications and PPE */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-800/60 text-xs">
                    <div>
                      <span className="font-bold text-rose-400 block mb-0.5">Contraindicaciones Médicas Relativas/Absolutas:</span>
                      <ul className="list-disc list-inside text-slate-400 space-y-0.5 text-[11px]">
                        {prof.medicalContraindications.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <span className="font-bold text-blue-400 block mb-0.5">EPP Obligatorio Complementario:</span>
                      <ul className="list-disc list-inside text-slate-400 space-y-0.5 text-[11px]">
                        {prof.ppeRequired.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: 3.1.4 PRUEBAS PARACLÍNICAS CON ÉNFASIS */}
      {/* ========================================================================= */}
      {activeTab === 'PARACLINICALS' && (
        <div className="space-y-6">
          <div className="bg-slate-900/70 border border-slate-800 p-6 rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                  Estándar 3.1.4 • Resolución 2346 de 2007 (1.0%)
                </span>
                <h2 className="text-xl font-bold text-white mt-1">
                  Registro Consolidado de Pruebas Paraclínicas con Énfasis Específico
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Control epidemiológico de audiometrías tonales, visiometrías, espirometrías forzadas, valoraciones osteomusculares y tamizajes de trabajo en alturas (Res. 4272/21).
                </p>
              </div>
            </div>

            {/* Paraclinical Summary Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-4">
              {[
                { title: 'Audiometrías', done: 64, normal: 59, altered: 5, color: 'text-blue-400' },
                { title: 'Visiometrías', done: 64, normal: 46, altered: 18, color: 'text-cyan-400' },
                { title: 'Osteomuscular', done: 64, normal: 50, altered: 14, color: 'text-emerald-400' },
                { title: 'Espirometrías', done: 32, normal: 30, altered: 2, color: 'text-teal-400' },
                { title: 'Aptitud Alturas', done: 18, normal: 17, altered: 1, color: 'text-purple-400' }
              ].map((item, idx) => (
                <div key={idx} className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                  <span className="text-xs font-bold text-slate-400 block">{item.title}</span>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className={`text-2xl font-black ${item.color}`}>{item.done}</span>
                    <span className="text-xs text-slate-500">100% Prog.</span>
                  </div>
                  <div className="mt-2 text-[11px] text-slate-400 flex justify-between">
                    <span>Normales: {item.normal}</span>
                    <span className="text-amber-400 font-semibold">Bajo Vigi.: {item.altered}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Detailed Table of Tests across workers */}
            <div className="mt-6">
              <h3 className="text-sm font-bold text-white mb-3">Trazabilidad de Paraclínicos por Trabajador</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2.5 px-3">Colaborador</th>
                      <th className="py-2.5 px-3">Cargo</th>
                      <th className="py-2.5 px-3">Prueba</th>
                      <th className="py-2.5 px-3 text-center">Resultado</th>
                      <th className="py-2.5 px-3">Hallazgos y Conducta Médica</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {occupationalHealthState.exams.flatMap(exam =>
                      exam.paraclinicalTests.map((t, i) => (
                        <tr key={`${exam.id}-${i}`} className="hover:bg-slate-800/20">
                          <td className="py-2.5 px-3 font-semibold text-white">{exam.workerName}</td>
                          <td className="py-2.5 px-3 text-slate-400">{exam.position}</td>
                          <td className="py-2.5 px-3 font-bold text-cyan-300">{t.type}</td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                t.result === 'NORMAL'
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : t.result === 'ALTERACION_LEVE_NO_LABORAL'
                                  ? 'bg-blue-500/20 text-blue-400'
                                  : 'bg-amber-500/20 text-amber-400'
                              }`}
                            >
                              {t.result.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-300 leading-relaxed">{t.findings}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: 3.1.5 INFORMACIÓN AL TRABAJADOR & RESTRICCIONES / ACPM */}
      {/* ========================================================================= */}
      {activeTab === 'RESTRICTIONS' && (
        <div className="space-y-6">
          <div className="bg-slate-900/70 border border-slate-800 p-6 rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                  Estándar 3.1.5 • Decreto 1072 Art. 2.2.4.6.24 (1.0%)
                </span>
                <h2 className="text-xl font-bold text-white mt-1">
                  Bandeja de Restricciones & Recomendaciones Médico-Laborales
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Notificación formal al trabajador y jefe inmediato, planes de adaptación de puestos y generación vinculante de Acciones Correctivas (ACPM).
                </p>
              </div>
              <button
                onClick={() => setIsRestrictionModalOpen(true)}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-amber-950 transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                Registrar Caso de Restricción
              </button>
            </div>

            {/* Restrictions List */}
            <div className="space-y-4 mt-6">
              {occupationalHealthState.restrictions.map(rest => (
                <div key={rest.id} className="bg-slate-950/60 border border-slate-800/80 p-5 rounded-xl space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-bold text-white text-base">{rest.workerName}</span>
                        <span className="text-xs text-slate-400">({rest.position} - {rest.area})</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                          {rest.restrictionType}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/20 text-blue-300">
                          Origen: {rest.origin.replace(/_/g, ' ')} ({rest.entityName})
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Vigencia: Desde {rest.startDate} hasta {rest.reviewDate} (Revaloración médica periódica)
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {rest.linkedAcpmId ? (
                        <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold rounded-full flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          ACPM Vinculada ({rest.followUpStatus})
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            setTargetRestrictionForAcpm(rest);
                            setAcpmDescription(`Adaptación ergonómica y adecuación técnica obligatoria para ${rest.workerName} ante restricción de ${rest.origin}.`);
                          }}
                          className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          Generar ACPM de Adaptación
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Detailed Restrictions */}
                  <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-800 text-xs space-y-1.5">
                    <div>
                      <span className="font-bold text-slate-300">Restricciones Dictaminadas: </span>
                      <span className="text-slate-200">{rest.detailedRestrictions}</span>
                    </div>
                    <div>
                      <span className="font-bold text-emerald-400">Adaptaciones de Puesto Implementadas: </span>
                      <span className="text-emerald-100">{rest.adaptationsImplemented}</span>
                    </div>
                  </div>

                  {/* Signatures and Notifications */}
                  <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800/60">
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Trabajador Notificado y Enterado
                      </span>
                      <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Jefe Inmediato ({rest.supervisorName}) Notificado
                      </span>
                    </div>
                    <span className="font-mono text-slate-500">ID: {rest.id}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: 3.1.6 CUSTODIA Y RESERVA LEGAL DE HISTORIAS CLÍNICAS */}
      {/* ========================================================================= */}
      {activeTab === 'CUSTODY' && (
        <div className="space-y-6">
          <div className="bg-slate-900/70 border border-slate-800 p-6 rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <span className="text-xs font-bold text-purple-400 uppercase tracking-wider">
                  Estándar 3.1.6 • Resolución 1918 de 2009 (1.0%)
                </span>
                <h2 className="text-xl font-bold text-white mt-1">
                  Custodia, Reserva Legal & Archivo de Historias Clínicas Ocupacionales
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Cumplimiento estricto del mandato legal de confidencialidad médica: la empresa NO almacena historias clínicas; custodia garantizada por IPS autorizada.
                </p>
              </div>
              <button
                onClick={() => registerHealthInRepository('CONVENIO_CUSTODIA')}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-purple-950 transition-colors"
              >
                <FolderArchive className="w-4 h-4" />
                Archivar Convenio en Repositorio (20 Años)
              </button>
            </div>

            {/* Official Certification Card */}
            <div className="p-6 bg-slate-950/80 rounded-xl border border-purple-900/40 mt-4 space-y-4">
              <div className="flex items-center gap-3">
                <ShieldAlert className="w-8 h-8 text-purple-400" />
                <div>
                  <h3 className="font-bold text-white text-base">
                    Convenio Interinstitucional de Custodia de Historias Clínicas Ocupacionales
                  </h3>
                  <span className="text-xs text-purple-300">
                    Bajo el Artículo 1 de la Resolución 1918 de 2009 del Ministerio de la Protección Social
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-300">
                <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-800 space-y-1.5">
                  <div>
                    <span className="text-slate-400 block">IPS Custodia Responsable:</span>
                    <span className="font-bold text-white">{occupationalHealthState.custody.ipsName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">NIT / Licencia SST IPS:</span>
                    <span className="font-mono text-emerald-400">
                      {occupationalHealthState.custody.ipsNit} • {occupationalHealthState.custody.ipsSstLicense}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Médico Custodio Autorizado:</span>
                    <span className="font-semibold text-white">{occupationalHealthState.custody.custodianDoctor}</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-800 space-y-1.5">
                  <div>
                    <span className="text-slate-400 block">Fecha de Formalización del Convenio:</span>
                    <span className="font-bold text-white">{occupationalHealthState.custody.agreementDate}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Vigencia del Acuerdo:</span>
                    <span className="font-bold text-white">{occupationalHealthState.custody.validUntil}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Protocolo de Acceso & Reserva Legal:</span>
                    <span className="text-slate-300">{occupationalHealthState.custody.protocolReference}</span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-emerald-950/20 border border-emerald-900/30 rounded-xl text-xs text-emerald-200/90 leading-relaxed">
                <span className="font-bold text-emerald-300 block mb-1">Declaración de Conformidad Legal (Auditoría MinTrabajo):</span>
                "La empresa AGAE SOLUTIONS S.A.S. no custodia ni tiene acceso al contenido de las historias clínicas de sus trabajadores. En los archivos de la empresa reposan únicamente los certificados médicos de aptitud con sus recomendaciones, garantizando la reserva legal consagrada en el artículo 23 de la Resolución 2346 de 2007 y Resolución 1918 de 2009."
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 7: 3.1.7 ESTILOS DE VIDA & ENTORNOS SALUDABLES / SVE */}
      {/* ========================================================================= */}
      {activeTab === 'PROMOTION' && (
        <div className="space-y-6">
          <div className="bg-slate-900/70 border border-slate-800 p-6 rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  Estándar 3.1.7 • Decreto 1072 Art. 2.2.4.6.24 (1.0%)
                </span>
                <h2 className="text-xl font-bold text-white mt-1">
                  Programas de Estilos de Vida Saludables & Sistemas de Vigilancia (SVE)
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Campañas activas de prevención de riesgo cardiovascular, pausas activas dirigidas, prevención del tabaquismo y alcoholismo, y conservación visual.
                </p>
              </div>
            </div>

            {/* Programs Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              {occupationalHealthState.promotions.map(prog => (
                <div key={prog.id} className="p-5 bg-slate-950/60 rounded-xl border border-slate-800 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                        {prog.category}
                      </span>
                      <h4 className="font-bold text-white text-base mt-1">{prog.name}</h4>
                      <p className="text-xs text-slate-400">Responsable: {prog.responsible}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        prog.status === 'COMPLETADO'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                      }`}
                    >
                      {prog.status}
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-2">
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>Cobertura de Participantes</span>
                      <span className="font-bold text-emerald-400">
                        {prog.participantsCount} / {prog.targetWorkers} ({prog.coveragePercentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${prog.coveragePercentage}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400 pt-1">
                      <span>Sesiones Ejecutadas: {prog.executedSessions}</span>
                      <button
                        onClick={() => {
                          setTargetProgramId(prog.id);
                          setSessionParticipants(8);
                          addHealthPromotionSession(prog.id, 8);
                        }}
                        className="text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1"
                      >
                        <PlusCircle className="w-3.5 h-3.5" /> Registrar Sesión (+8 Trab.)
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 8: 3.1.8 SERVICIOS DE HIGIENE & CALIDAD DEL AGUA (IRCA) */}
      {/* ========================================================================= */}
      {activeTab === 'HYGIENE' && (
        <div className="space-y-6">
          <div className="bg-slate-900/70 border border-slate-800 p-6 rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                  Estándar 3.1.8 • Resolución 2400 de 1979 & Decreto 1575 de 2007 (1.0%)
                </span>
                <h2 className="text-xl font-bold text-white mt-1">
                  Servicios de Higiene, Saneamiento Básico & Calidad de Agua Potable
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Inspección de baterías sanitarias (relación legal: 1 inodoro/lavamanos por cada 15 trabajadores), comedores y laboratorio de calidad de agua potable (IRCA).
                </p>
              </div>
              <button
                onClick={() => setIsHygieneModalOpen(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-blue-950 transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                Nueva Inspección de Saneamiento
              </button>
            </div>

            {/* Inspections list */}
            <div className="space-y-4 mt-6">
              {occupationalHealthState.hygiene.map(hyg => (
                <div key={hyg.id} className="bg-slate-950/60 border border-slate-800/80 p-5 rounded-xl space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-bold text-white text-base">{hyg.siteName}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          {hyg.hygieneCondition}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400 mt-0.5 block">
                        Inspección realizada el {hyg.inspectionDate} por {hyg.inspector}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-[11px] text-slate-400 block">Baterías Sanitarias</span>
                        <span className="text-xs font-bold text-emerald-400">
                          {hyg.bathroomsCountMen} Hombres / {hyg.bathroomsCountWomen} Mujeres (Cumple 1:15)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Water quality certificate test box */}
                  <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Droplets className="w-5 h-5 text-blue-400" />
                        <h4 className="font-bold text-white text-xs">
                          Ensayo de Laboratorio Físico-Químico y Microbiológico del Agua Potable
                        </h4>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        {hyg.waterQualityTest.isPotable ? 'AGUA APTA PARA CONSUMO HUMANO' : 'NO APTA'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs text-slate-300 pt-2">
                      <div>
                        <span className="text-slate-400 block text-[11px]">Índice IRCA:</span>
                        <span className="font-extrabold text-emerald-400 text-sm">
                          {hyg.waterQualityTest.ircaScore}% (Nivel Sin Riesgo)
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Cloro Residual Libre:</span>
                        <span className="font-bold text-white">
                          {hyg.waterQualityTest.chlorineResidualPpm} mg/L (Rango 0.3 - 2.0)
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Coliformes Totales / E. Coli:</span>
                        <span className="font-bold text-emerald-400">0 UFC / 100 mL (Ausente)</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Laboratorio Acreditado:</span>
                        <span className="text-slate-300 font-semibold">{hyg.waterQualityTest.labName}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 9: 3.1.9 MANEJO INTEGRAL DE RESIDUOS (RES. 2184 & RESPEL) */}
      {/* ========================================================================= */}
      {activeTab === 'WASTE' && (
        <div className="space-y-6">
          <div className="bg-slate-900/70 border border-slate-800 p-6 rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <span className="text-xs font-bold text-teal-400 uppercase tracking-wider">
                  Estándar 3.1.9 • Resolución 2184 de 2019 & Decreto 1076 de 2015 (1.0%)
                </span>
                <h2 className="text-xl font-bold text-white mt-1">
                  Gestión Integral de Residuos Sólidos & Residuos Peligrosos (RESPEL)
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Código nacional de colores obligatorio para separación en la fuente (Blanco, Negro, Verde), almacenamiento temporal y certificados de disposición final de RESPEL.
                </p>
              </div>
            </div>

            {/* Waste Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
              {/* White */}
              <div className="p-4 bg-slate-950/70 rounded-xl border border-slate-700">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200">Blanco (Aprovechables)</span>
                  <span className="w-3.5 h-3.5 rounded-full bg-white border border-slate-400" />
                </div>
                <div className="mt-3">
                  <span className="text-2xl font-black text-white">{occupationalHealthState.waste.recyclableWasteKg} kg</span>
                  <p className="text-[11px] text-slate-400 mt-1">Plástico, cartón, vidrio, papel limpio y metales</p>
                </div>
              </div>

              {/* Black */}
              <div className="p-4 bg-slate-950/70 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300">Negro (No Aprovechables)</span>
                  <span className="w-3.5 h-3.5 rounded-full bg-slate-800 border border-slate-600" />
                </div>
                <div className="mt-3">
                  <span className="text-2xl font-black text-slate-300">{occupationalHealthState.waste.nonRecyclableWasteKg} kg</span>
                  <p className="text-[11px] text-slate-400 mt-1">Papel higiénico, servilletas, papeles metalizados</p>
                </div>
              </div>

              {/* Green */}
              <div className="p-4 bg-slate-950/70 rounded-xl border border-emerald-900/40">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400">Verde (Orgánicos)</span>
                  <span className="w-3.5 h-3.5 rounded-full bg-emerald-500" />
                </div>
                <div className="mt-3">
                  <span className="text-2xl font-black text-emerald-400">{occupationalHealthState.waste.organicWasteKg} kg</span>
                  <p className="text-[11px] text-slate-400 mt-1">Restos de comida cruda y desechos agrícolas</p>
                </div>
              </div>

              {/* Red - RESPEL */}
              <div className="p-4 bg-slate-950/70 rounded-xl border border-rose-900/40">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-400">Rojo (Peligrosos RESPEL)</span>
                  <span className="w-3.5 h-3.5 rounded-full bg-rose-500" />
                </div>
                <div className="mt-3">
                  <span className="text-2xl font-black text-rose-400">{occupationalHealthState.waste.hazardousWasteKg} kg</span>
                  <p className="text-[11px] text-slate-400 mt-1">Trapos contaminados, aceites, envases químicos</p>
                </div>
              </div>
            </div>

            {/* Waste Disposition and Manifest Details */}
            <div className="mt-6 p-5 bg-slate-950/80 rounded-xl border border-slate-800 space-y-3">
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-400" />
                Trazabilidad Legal de Residuos Peligrosos & Manifiestos
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-300">
                <div>
                  <span className="text-slate-400 block text-[11px]">Gestor Ambiental Licenciado:</span>
                  <span className="font-semibold text-white">{occupationalHealthState.waste.licensedManagerName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Último Manifiesto de Carga:</span>
                  <span className="font-mono text-emerald-400">{occupationalHealthState.waste.lastManifestNumber}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Certificado de Incineración / Disposición:</span>
                  <span className="font-mono text-cyan-400">{occupationalHealthState.waste.lastDisposalCertificate}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 10: PROCEDIMIENTO OFICIAL PR-SGSST-MED-001 (18 SECCIONES & FIRMAS) */}
      {/* ========================================================================= */}
      {activeTab === 'PROCEDURE' && (
        <div className="space-y-6">
          <div className="bg-slate-900/70 border border-slate-800 p-6 rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  Documento Normativo Institucional • Procedimiento Oficial
                </span>
                <h2 className="text-xl font-bold text-white mt-1">
                  {occupationalHealthState.procedure.code}: {occupationalHealthState.procedure.title}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Versión: {occupationalHealthState.procedure.version} • Vigencia: {occupationalHealthState.procedure.effectiveDate} • Retención: {occupationalHealthState.procedure.retentionPeriodYears} Años (Bóveda Digital)
                </p>
              </div>
              <button
                onClick={() => registerHealthInRepository('PROCEDIMIENTO')}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-emerald-950 transition-colors"
              >
                <FolderArchive className="w-4 h-4" />
                Custodiar Procedimiento Oficial en Repositorio
              </button>
            </div>

            {/* Approvals Bar */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-slate-950/70 rounded-xl border border-slate-800 my-4">
              {/* Manager */}
              <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-800/80 space-y-2">
                <span className="text-[11px] font-bold text-slate-400 block">1. GERENCIA GENERAL</span>
                <span className="text-xs text-white font-semibold block">
                  {occupationalHealthState.procedure.approvals.manager.name}
                </span>
                {occupationalHealthState.procedure.approvals.manager.signed ? (
                  <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Firmado ({occupationalHealthState.procedure.approvals.manager.signedAt})
                  </span>
                ) : (
                  <button
                    onClick={() => approveHealthProcedure('MANAGER')}
                    className="w-full py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold transition-colors"
                  >
                    Firmar como Gerente
                  </button>
                )}
              </div>

              {/* SST Leader */}
              <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-800/80 space-y-2">
                <span className="text-[11px] font-bold text-slate-400 block">2. LÍDER SG-SST CON LICENCIA</span>
                <span className="text-xs text-white font-semibold block">
                  {occupationalHealthState.procedure.approvals.sstLeader.name} ({occupationalHealthState.procedure.approvals.sstLeader.license})
                </span>
                {occupationalHealthState.procedure.approvals.sstLeader.signed ? (
                  <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Firmado ({occupationalHealthState.procedure.approvals.sstLeader.signedAt})
                  </span>
                ) : (
                  <button
                    onClick={() => approveHealthProcedure('SST_LEADER')}
                    className="w-full py-1 bg-teal-600 hover:bg-teal-500 text-white rounded text-xs font-bold transition-colors"
                  >
                    Firmar como Líder SST
                  </button>
                )}
              </div>

              {/* COPASST */}
              <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-800/80 space-y-2">
                <span className="text-[11px] font-bold text-slate-400 block">3. REPRESENTANTE COPASST</span>
                <span className="text-xs text-white font-semibold block">
                  {occupationalHealthState.procedure.approvals.copasst.presidentName}
                </span>
                {occupationalHealthState.procedure.approvals.copasst.signed ? (
                  <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Firmado ({occupationalHealthState.procedure.approvals.copasst.signedAt})
                  </span>
                ) : (
                  <button
                    onClick={() => approveHealthProcedure('COPASST')}
                    className="w-full py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-bold transition-colors"
                  >
                    Firmar como COPASST
                  </button>
                )}
              </div>
            </div>

            {/* 18 Sections Accordion / Viewer */}
            <div className="space-y-3 mt-6">
              {occupationalHealthState.procedure.sections.map(section => (
                <div key={section.number} className="bg-slate-950/70 border border-slate-800 rounded-xl overflow-hidden">
                  <div className="p-4 flex items-center justify-between gap-3 bg-slate-900/40">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center justify-center">
                        {section.number}
                      </span>
                      <h4 className="font-bold text-white text-sm">{section.title}</h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          if (editingSectionNumber === section.number) {
                            setEditingSectionNumber(null);
                          } else {
                            setEditingSectionNumber(section.number);
                            setEditedSectionContent(section.content);
                          }
                        }}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-semibold transition-colors"
                      >
                        {editingSectionNumber === section.number ? 'Cerrar Edición' : 'Editar'}
                      </button>
                      <button
                        onClick={() => resetHealthProcedureSectionToDefault(section.number)}
                        className="p-1 text-slate-400 hover:text-slate-200 transition-colors"
                        title="Restablecer texto original"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="p-4 border-t border-slate-800/80">
                    {editingSectionNumber === section.number ? (
                      <div className="space-y-3">
                        <textarea
                          rows={6}
                          value={editedSectionContent}
                          onChange={e => setEditedSectionContent(e.target.value)}
                          className="w-full p-3 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500 font-mono leading-relaxed"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setEditingSectionNumber(null)}
                            className="px-3 py-1 bg-slate-800 text-slate-300 rounded text-xs font-semibold"
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={() => {
                              updateHealthProcedureSection(section.number, editedSectionContent);
                              setEditingSectionNumber(null);
                            }}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold"
                          >
                            Guardar Cambios
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-300 whitespace-pre-line leading-relaxed">
                        {section.content}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: RADICAR NUEVA EVALUACIÓN MÉDICA */}
      {/* ========================================================================= */}
      {isExamModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-emerald-400" />
                Radicar Certificado de Evaluación Médica Ocupacional
              </h3>
              <button onClick={() => setIsExamModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateExam} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Nombre Completo del Trabajador *</label>
                  <input
                    type="text"
                    required
                    value={newExamWorkerName}
                    onChange={e => setNewExamWorkerName(e.target.value)}
                    placeholder="Ej. Juan Sebastián Restrepo"
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Cédula de Ciudadanía *</label>
                  <input
                    type="text"
                    required
                    value={newExamDocNumber}
                    onChange={e => setNewExamDocNumber(e.target.value)}
                    placeholder="Ej. 1020304050"
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Cargo</label>
                  <input
                    type="text"
                    value={newExamPosition}
                    onChange={e => setNewExamPosition(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Área</label>
                  <input
                    type="text"
                    value={newExamArea}
                    onChange={e => setNewExamArea(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Tipo de Examen</label>
                  <select
                    value={newExamType}
                    onChange={e => setNewExamType(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="INGRESO">Ingreso (Pre-empleo)</option>
                    <option value="PERIODICO">Periódico Programado</option>
                    <option value="POST_INCAPACIDAD">Post-incapacidad</option>
                    <option value="CAMBIO_CARGO">Cambio de Cargo</option>
                    <option value="EGRESO">Egreso (Retiro)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Fecha de Realización</label>
                  <input
                    type="date"
                    value={newExamDate}
                    onChange={e => setNewExamDate(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Próximo Vencimiento (1 Año)</label>
                  <input
                    type="date"
                    value={newExamDueDate}
                    onChange={e => setNewExamDueDate(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Concepto Médico de Aptitud</label>
                  <select
                    value={newExamAptitude}
                    onChange={e => setNewExamAptitude(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="APTO">Apto Sin Restricción</option>
                    <option value="APTO_CON_RECOMENDACIONES">Apto con Recomendaciones</option>
                    <option value="APTO_CON_RESTRICCIONES_TEMPORALES">Apto con Restricciones Temporales</option>
                    <option value="APTO_CON_RESTRICCIONES_PERMANENTES">Apto con Restricciones Definitivas</option>
                    <option value="NO_APTO">No Apto para el Cargo</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">IPS de Salud Ocupacional</label>
                  <input
                    type="text"
                    value={newExamIps}
                    onChange={e => setNewExamIps(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1 font-semibold">Recomendaciones del Médico Laboral</label>
                <textarea
                  rows={2}
                  value={newExamRecommendations}
                  onChange={e => setNewExamRecommendations(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300 font-semibold">
                  <input
                    type="checkbox"
                    checked={newExamHasRestrictions}
                    onChange={e => setNewExamHasRestrictions(e.target.checked)}
                    className="rounded text-emerald-500 focus:ring-0"
                  />
                  <span>¿El trabajador tiene restricciones o limitaciones de tareas específicas?</span>
                </label>
                {newExamHasRestrictions && (
                  <input
                    type="text"
                    placeholder="Detalle de restricciones (ej. No manipular cargas superiores a 10 kg)..."
                    value={newExamRestrictionsSummary}
                    onChange={e => setNewExamRestrictionsSummary(e.target.value)}
                    className="w-full p-2 bg-slate-900 border border-slate-800 rounded-lg text-white text-xs"
                  />
                )}
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsExamModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold shadow-md shadow-emerald-950"
                >
                  Guardar y Certificar Examen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: NUEVO PROFESIOGRAMA */}
      {/* ========================================================================= */}
      {isProfModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-2xl shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-teal-400" />
                Registrar Nuevo Perfil Profesiográfico
              </h3>
              <button onClick={() => setIsProfModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProfesiogram} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Código del Cargo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. CAR-005"
                    value={newProfCode}
                    onChange={e => setNewProfCode(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Nivel de Riesgo ARL</label>
                  <select
                    value={newProfRiskLevel}
                    onChange={e => setNewProfRiskLevel(Number(e.target.value) as any)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                  >
                    <option value={1}>Nivel I (Mínimo - Administrativo)</option>
                    <option value={2}>Nivel II (Bajo - Almacén)</option>
                    <option value={3}>Nivel III (Medio - Operaciones)</option>
                    <option value={4}>Nivel IV (Alto - Ensamble/Mecanizado)</option>
                    <option value={5}>Nivel V (Máximo - Minería/Alta Tensión)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1 font-semibold">Título del Cargo *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Técnico de Mantenimiento Electromecánico"
                  value={newProfTitle}
                  onChange={e => setNewProfTitle(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1 font-semibold">Peligros Primarios (separados por coma)</label>
                <textarea
                  rows={2}
                  value={newProfHazards}
                  onChange={e => setNewProfHazards(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1 font-semibold">Contraindicaciones Médicas</label>
                <textarea
                  rows={2}
                  value={newProfContraindications}
                  onChange={e => setNewProfContraindications(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsProfModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl font-bold"
                >
                  Guardar Perfil
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: NUEVA RESTRICCIÓN MÉDICA */}
      {/* ========================================================================= */}
      {isRestrictionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-2xl shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-400" />
                Registrar Caso de Restricción Médico-Laboral
              </h3>
              <button onClick={() => setIsRestrictionModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRestriction} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Nombre del Trabajador *</label>
                  <input
                    type="text"
                    required
                    value={newRestWorkerName}
                    onChange={e => setNewRestWorkerName(e.target.value)}
                    placeholder="Ej. Andrés Camilo Rojas"
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Cargo</label>
                  <input
                    type="text"
                    value={newRestPosition}
                    onChange={e => setNewRestPosition(e.target.value)}
                    placeholder="Ej. Operario de Ensamble"
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Origen</label>
                  <select
                    value={newRestOrigin}
                    onChange={e => setNewRestOrigin(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                  >
                    <option value="ENFERMEDAD_LABORAL">Enfermedad Laboral</option>
                    <option value="ACCIDENTE_TRABAJO">Accidente de Trabajo</option>
                    <option value="ENFERMEDAD_COMUN">Enfermedad Común</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Tipo de Restricción</label>
                  <select
                    value={newRestType}
                    onChange={e => setNewRestType(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                  >
                    <option value="ADAPTACION_PUESTO">Adaptación de Puesto</option>
                    <option value="TEMPORAL">Temporal</option>
                    <option value="REUBICACION">Reubicación de Área</option>
                    <option value="DEFINITIVA">Definitiva / Permanente</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1 font-semibold">Detalle de Restricciones Emitidas *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Ej. Evitar bipedestación prolongada superior a 2 horas continuas, no levantar cargas mayores a 8 kg..."
                  value={newRestDetails}
                  onChange={e => setNewRestDetails(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1 font-semibold">Adaptaciones de Puesto Acordadas</label>
                <textarea
                  rows={2}
                  placeholder="Ej. Asignación de silla ergonómica con apoyabrazos ajustables y descansapiés..."
                  value={newRestAdaptations}
                  onChange={e => setNewRestAdaptations(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsRestrictionModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold"
                >
                  Registrar Caso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: GENERAR ACPM DESDE RESTRICCIÓN */}
      {/* ========================================================================= */}
      {targetRestrictionForAcpm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Zap className="w-5 h-5 text-rose-400" />
                Vincular Acción Correctiva / Preventiva (ACPM)
              </h3>
              <button onClick={() => setTargetRestrictionForAcpm(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGenerateAcpm} className="space-y-4 text-xs">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-slate-300">
                <span className="font-semibold text-white">Trabajador: </span>
                {targetRestrictionForAcpm.workerName} ({targetRestrictionForAcpm.position})
                <span className="block mt-1 text-slate-400">
                  Restricciones: {targetRestrictionForAcpm.detailedRestrictions}
                </span>
              </div>

              <div>
                <label className="text-slate-400 block mb-1 font-semibold">Descripción de la Medida Correctiva</label>
                <textarea
                  rows={3}
                  value={acpmDescription}
                  onChange={e => setAcpmDescription(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Responsable</label>
                  <input
                    type="text"
                    value={acpmResponsible}
                    onChange={e => setAcpmResponsible(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Fecha Límite</label>
                  <input
                    type="date"
                    value={acpmDueDate}
                    onChange={e => setAcpmDueDate(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setTargetRestrictionForAcpm(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold"
                >
                  Aperturar y Vincular ACPM
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: NUEVA INSPECCIÓN DE HIGIENE Y SANEAMIENTO */}
      {/* ========================================================================= */}
      {isHygieneModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Droplets className="w-5 h-5 text-blue-400" />
                Registrar Inspección de Saneamiento & Agua Potable
              </h3>
              <button onClick={() => setIsHygieneModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateHygiene} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 block mb-1 font-semibold">Sede / Centro de Trabajo</label>
                <input
                  type="text"
                  value={newHygSite}
                  onChange={e => setNewHygSite(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Baterías Sanitarias Hombres</label>
                  <input
                    type="number"
                    value={newHygBathMen}
                    onChange={e => setNewHygBathMen(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Baterías Sanitarias Mujeres</label>
                  <input
                    type="number"
                    value={newHygBathWomen}
                    onChange={e => setNewHygBathWomen(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Puntaje IRCA Agua (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newHygIrca}
                    onChange={e => setNewHygIrca(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Cloro Residual (mg/L)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newHygChlorine}
                    onChange={e => setNewHygChlorine(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsHygieneModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold"
                >
                  Guardar Inspección
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
