// src/components/sst/hazards/HazardsIdentificationModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import {
  Gtc45HazardItem,
  HazardClassificationType,
  DeficiencyLevelValue,
  ExposureLevelValue,
  ConsequenceLevelValue,
  UnsafeConditionReport,
  UnsafeReportType,
  UnsafeReportSeverity,
  MatrixRevisionLog,
  MatrixRevisionTriggerType,
  ChemicalSgaProduct,
  SgaHazardPictogram,
  IndustrialHygieneMeasurement,
  HygieneAgentType,
  HygieneRiskLevel
} from '@/types/hazards-identification';
import { calculateGtc45Risk } from '@/lib/hazards-identification-mock';
import {
  AlertTriangle,
  Shield,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Activity,
  Flame,
  Search,
  Filter,
  Plus,
  Trash2,
  Edit,
  Download,
  Printer,
  ChevronRight,
  Sparkles,
  Users,
  Award,
  Layers,
  BookOpen,
  Calendar,
  Clock,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  Eye,
  Check,
  RotateCcw,
  Building,
  Beaker,
  Volume2,
  Sun,
  Wind,
  Gauge,
  FolderArchive,
  Lock,
  X
} from 'lucide-react';

export const HazardsIdentificationModule: React.FC = () => {
  const {
    organization,
    hazardsGlobalState,
    addGtc45Hazard,
    updateGtc45Hazard,
    deleteGtc45Hazard,
    addUnsafeConditionReport,
    updateUnsafeConditionStatus,
    recordMatrixUpdateTrigger,
    addChemicalProduct,
    updateChemicalProduct,
    addHygieneMeasurement,
    updateHygieneMeasurement,
    updateHazardsProcedureSection,
    resetHazardsProcedureSectionToDefault,
    approveHazardsProcedure,
    registerHazardsInRepository,
    showNotification
  } = useApp();

  const {
    hazards,
    unsafeReports,
    revisionLogs,
    chemicals,
    hygieneMeasurements,
    procedure
  } = hazardsGlobalState;

  // Active Tab: 1: Matriz GTC 45, 2: Reportes Trabajadores, 3: Actualizaciones, 4: Riesgo Químico SGA, 5: Higiene Ocupacional, 6: Procedimiento 18 Sec
  const [activeTab, setActiveTab] = useState<'MATRIX' | 'UNSAFE_REPORTS' | 'REVISIONS' | 'CHEMICALS_SGA' | 'HYGIENE' | 'PROCEDURE'>('MATRIX');

  // Matrix Filter state
  const [selectedProcess, setSelectedProcess] = useState<string>('ALL');
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [selectedRiskLevel, setSelectedRiskLevel] = useState<string>('ALL');
  const [matrixSearch, setMatrixSearch] = useState<string>('');

  // Hazard Modal (Create / Edit)
  const [isHazardModalOpen, setIsHazardModalOpen] = useState(false);
  const [editingHazardId, setEditingHazardId] = useState<string | null>(null);

  // Form state for hazard
  const [hCode, setHCode] = useState('');
  const [hProcess, setHProcess] = useState('Transporte y Distribución Nacional');
  const [hZone, setHZone] = useState('Patio de Maniobras');
  const [hActivity, setHActivity] = useState('');
  const [hTask, setHTask] = useState('');
  const [hIsRoutine, setHIsRoutine] = useState(true);
  const [hClass, setHClass] = useState<HazardClassificationType>('CONDICIONES_SEGURIDAD');
  const [hDesc, setHDesc] = useState('');
  const [hEffects, setHEffects] = useState('');
  const [hSourceControl, setHSourceControl] = useState('');
  const [hMediumControl, setHMediumControl] = useState('');
  const [hWorkerControl, setHWorkerControl] = useState('');
  const [hDeficiency, setHDeficiency] = useState<DeficiencyLevelValue>(6);
  const [hExposure, setHExposure] = useState<ExposureLevelValue>(3);
  const [hConsequence, setHConsequence] = useState<ConsequenceLevelValue>(25);
  const [hPlantExp, setHPlantExp] = useState(10);
  const [hContractorExp, setHContractorExp] = useState(2);
  const [hWorstConsequence, setHWorstConsequence] = useState('');
  const [hLegalReq, setHLegalReq] = useState('Decreto 1072 de 2015 Art. 2.2.4.6.15');
  const [hElimination, setHElimination] = useState('');
  const [hSubstitution, setHSubstitution] = useState('');
  const [hEngineering, setHEngineering] = useState('');
  const [hAdministrative, setHAdministrative] = useState('');
  const [hEpp, setHEpp] = useState('');

  // Unsafe Report Modal
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [repWorkerName, setRepWorkerName] = useState('');
  const [repRole, setRepRole] = useState('Conductor de Tractocamión');
  const [repDocId, setRepDocId] = useState('');
  const [repArea, setRepArea] = useState('Bodega Principal');
  const [repType, setRepType] = useState<UnsafeReportType>('CONDICION_INSEGURA');
  const [repClass, setRepClass] = useState<HazardClassificationType>('CONDICIONES_SEGURIDAD');
  const [repDesc, setRepDesc] = useState('');
  const [repConsequence, setRepConsequence] = useState('');
  const [repSeverity, setRepSeverity] = useState<UnsafeReportSeverity>('MEDIA');

  // Trigger Update Modal
  const [isRevisionModalOpen, setIsRevisionModalOpen] = useState(false);
  const [revTriggerType, setRevTriggerType] = useState<MatrixRevisionTriggerType>('ACCIDENTE_GRAVE_MORTAL');
  const [revDesc, setRevDesc] = useState('');
  const [revRef, setRevRef] = useState('');
  const [revAddedCount, setRevAddedCount] = useState(1);
  const [revModifiedCount, setRevModifiedCount] = useState(2);
  const [revActa, setRevActa] = useState('Acta COPASST Extraordinaria No. 02-2026');
  const [revConclusions, setRevConclusions] = useState('');

  // Chemical Modal
  const [isChemicalModalOpen, setIsChemicalModalOpen] = useState(false);
  const [chemName, setChemName] = useState('');
  const [chemChemicalName, setChemChemicalName] = useState('');
  const [chemCas, setChemCas] = useState('');
  const [chemSupplier, setChemSupplier] = useState('');
  const [chemStock, setChemStock] = useState(20);
  const [chemUnit, setChemUnit] = useState<ChemicalSgaProduct['stockUnit']>('GALONES');
  const [chemSignal, setChemSignal] = useState<'PELIGRO' | 'ATENCION'>('PELIGRO');
  const [chemLocation, setChemLocation] = useState('Bodega de Químicos');
  const [chemIarc, setChemIarc] = useState<ChemicalSgaProduct['iarcCategory']>('NO_APLICA');

  // Hygiene Modal
  const [isHygieneModalOpen, setIsHygieneModalOpen] = useState(false);
  const [hygAgent, setHygAgent] = useState<HygieneAgentType>('RUIDO_DOSIMETRIA');
  const [hygArea, setHygArea] = useState('Taller Central');
  const [hygJob, setHygJob] = useState('Mecánico Diésel');
  const [hygExpCount, setHygExpCount] = useState(8);
  const [hygValue, setHygValue] = useState(87.5);
  const [hygUnit, setHygUnit] = useState('dBA (TWA 8h)');
  const [hygTlv, setHygTlv] = useState(85.0);
  const [hygLab, setHygLab] = useState('Laboratorio de Higiene del Valle (ONAC 19-LAB-042)');
  const [hygInstrument, setHygInstrument] = useState('Dosímetro Cirrus Clase 1');
  const [hygCertificate, setHygCertificate] = useState('CERT-ONAC-2026-901');

  // Procedure Section Edit
  const [editingSectionId, setEditingSectionId] = useState<number | null>(null);
  const [sectionContentDraft, setSectionContentDraft] = useState('');

  // Computed GTC 45 Risk in Modal
  const currentRiskCalc = useMemo(() => {
    return calculateGtc45Risk(hDeficiency, hExposure, hConsequence);
  }, [hDeficiency, hExposure, hConsequence]);

  // KPIs
  const kpiStats = useMemo(() => {
    const totalHazards = hazards.length;
    const level1Count = hazards.filter(h => h.riskInterpretation === 'I').length;
    const level2Count = hazards.filter(h => h.riskInterpretation === 'II').length;
    const level3or4Count = hazards.filter(h => h.riskInterpretation === 'III' || h.riskInterpretation === 'IV').length;
    const openReports = unsafeReports.filter(r => r.status !== 'CERRADO_EFECTIVO').length;
    const closedReports = unsafeReports.filter(r => r.status === 'CERRADO_EFECTIVO').length;
    const carcinogensCount = chemicals.filter(c => c.iarcCategory !== 'NO_APLICA' && c.iarcCategory !== 'GRUPO_3_NO_CLASIFICABLE').length;
    const criticalHygieneCount = hygieneMeasurements.filter(m => m.riskLevel === 'CRITICO_SUPERA_TLV').length;

    return {
      totalHazards,
      level1Count,
      level2Count,
      level3or4Count,
      openReports,
      closedReports,
      carcinogensCount,
      criticalHygieneCount
    };
  }, [hazards, unsafeReports, chemicals, hygieneMeasurements]);

  // Filtered Hazards
  const filteredHazards = useMemo(() => {
    return hazards.filter(h => {
      const matchProc = selectedProcess === 'ALL' || h.process === selectedProcess;
      const matchClass = selectedClass === 'ALL' || h.classification === selectedClass;
      const matchRisk = selectedRiskLevel === 'ALL' || h.riskInterpretation === selectedRiskLevel;
      const matchText = matrixSearch.trim() === '' ||
        h.code.toLowerCase().includes(matrixSearch.toLowerCase()) ||
        h.hazardDescription.toLowerCase().includes(matrixSearch.toLowerCase()) ||
        h.activity.toLowerCase().includes(matrixSearch.toLowerCase()) ||
        h.zone.toLowerCase().includes(matrixSearch.toLowerCase());
      return matchProc && matchClass && matchRisk && matchText;
    });
  }, [hazards, selectedProcess, selectedClass, selectedRiskLevel, matrixSearch]);

  const uniqueProcesses = useMemo(() => {
    return Array.from(new Set(hazards.map(h => h.process)));
  }, [hazards]);

  // Handlers
  const handleOpenCreateHazard = () => {
    setEditingHazardId(null);
    setHCode(`PEL-${Date.now().toString().slice(-4)}`);
    setHActivity('');
    setHTask('');
    setHDesc('');
    setHEffects('');
    setHSourceControl('');
    setHMediumControl('');
    setHWorkerControl('');
    setHDeficiency(6);
    setHExposure(3);
    setHConsequence(25);
    setHPlantExp(10);
    setHContractorExp(2);
    setHWorstConsequence('');
    setHElimination('');
    setHSubstitution('');
    setHEngineering('');
    setHAdministrative('');
    setHEpp('');
    setIsHazardModalOpen(true);
  };

  const handleOpenEditHazard = (h: Gtc45HazardItem) => {
    setEditingHazardId(h.id);
    setHCode(h.code);
    setHProcess(h.process);
    setHZone(h.zone);
    setHActivity(h.activity);
    setHTask(h.task);
    setHIsRoutine(h.isRoutine);
    setHClass(h.classification);
    setHDesc(h.hazardDescription);
    setHEffects(h.possibleEffects);
    setHSourceControl(h.existingControls.source);
    setHMediumControl(h.existingControls.medium);
    setHWorkerControl(h.existingControls.worker);
    setHDeficiency(h.deficiencyLevel);
    setHExposure(h.exposureLevel);
    setHConsequence(h.consequenceLevel);
    setHPlantExp(h.exposedCount.plant);
    setHContractorExp(h.exposedCount.contractors);
    setHWorstConsequence(h.worstConsequence);
    setHLegalReq(h.associatedLegalRequirement);
    setHElimination(h.interventionMeasures.elimination || '');
    setHSubstitution(h.interventionMeasures.substitution || '');
    setHEngineering(h.interventionMeasures.engineeringControls || '');
    setHAdministrative(h.interventionMeasures.administrativeControls || '');
    setHEpp(h.interventionMeasures.epp || '');
    setIsHazardModalOpen(true);
  };

  const handleSaveHazard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hActivity || !hDesc) {
      showNotification('Diligencie al menos la actividad y descripción del peligro', 'warning');
      return;
    }

    const payload = {
      code: hCode,
      process: hProcess,
      zone: hZone,
      activity: hActivity,
      task: hTask,
      isRoutine: hIsRoutine,
      classification: hClass,
      hazardDescription: hDesc,
      possibleEffects: hEffects,
      existingControls: {
        source: hSourceControl || 'Ninguno',
        medium: hMediumControl || 'Ninguno',
        worker: hWorkerControl || 'Ninguno'
      },
      deficiencyLevel: hDeficiency,
      exposureLevel: hExposure,
      probabilityLevel: currentRiskCalc.np,
      probabilityInterpretation: currentRiskCalc.probInterpretation,
      consequenceLevel: hConsequence,
      riskLevel: currentRiskCalc.nr,
      riskInterpretation: currentRiskCalc.riskInterpretation,
      acceptability: currentRiskCalc.acceptability,
      exposedCount: {
        plant: Number(hPlantExp),
        contractors: Number(hContractorExp),
        temporary: 0,
        total: Number(hPlantExp) + Number(hContractorExp)
      },
      worstConsequence: hWorstConsequence || 'Incapacidad temporal',
      associatedLegalRequirement: hLegalReq,
      interventionMeasures: {
        elimination: hElimination,
        substitution: hSubstitution,
        engineeringControls: hEngineering,
        administrativeControls: hAdministrative,
        epp: hEpp
      },
      evaluatorName: 'Equipo Evaluador SG-SST',
      evaluationDate: new Date().toISOString().substring(0, 10),
      lastReviewDate: new Date().toISOString().substring(0, 10),
      status: 'CONTROLADO' as const
    };

    if (editingHazardId) {
      updateGtc45Hazard(editingHazardId, payload);
    } else {
      addGtc45Hazard(payload);
    }
    setIsHazardModalOpen(false);
  };

  const handleCreateReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repWorkerName || !repDesc) {
      showNotification('Indique el nombre del trabajador y la descripción del reporte', 'warning');
      return;
    }
    addUnsafeConditionReport({
      reportDate: new Date().toISOString().substring(0, 10),
      reportedBy: repWorkerName,
      reporterRole: repRole,
      reporterDocId: repDocId || 'CC 00.000.000',
      locationArea: repArea,
      reportType: repType,
      hazardClassification: repClass,
      description: repDesc,
      potentialConsequence: repConsequence || 'Riesgo de incidente operacional',
      severity: repSeverity,
      status: 'REGISTRADO'
    });
    setRepWorkerName('');
    setRepDesc('');
    setRepConsequence('');
    setIsReportModalOpen(false);
  };

  const handleCreateRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revDesc) {
      showNotification('Indique el motivo detallado de la actualización', 'warning');
      return;
    }
    recordMatrixUpdateTrigger({
      revisionDate: new Date().toISOString().substring(0, 10),
      triggerType: revTriggerType,
      triggerDescription: revDesc,
      linkedReferenceCode: revRef,
      hazardsAddedCount: Number(revAddedCount),
      hazardsModifiedCount: Number(revModifiedCount),
      participants: {
        sstLeaderName: 'Ing. Carlos Mendoza (Lic. 4512)',
        copasstRepresentativeName: 'Presidente COPASST',
        areaManagerName: 'Gerente de Operaciones'
      },
      copasstActaRef: revActa,
      generalConclusions: revConclusions || 'Revisión y ajuste técnico de controles finalizado.',
      approvalStatus: 'APROBADA'
    });
    setIsRevisionModalOpen(false);
  };

  const handleCreateChemical = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chemName) {
      showNotification('Indique el nombre del producto químico', 'warning');
      return;
    }
    const count = chemicals.length + 1;
    addChemicalProduct({
      internalCode: `QUIM-SGA-${String(count).padStart(3, '0')}`,
      commercialName: chemName,
      chemicalName: chemChemicalName || chemName,
      casNumber: chemCas || 'N/A',
      manufacturerOrSupplier: chemSupplier || 'Proveedor Autorizado',
      physicalState: 'LIQUIDO',
      storageLocation: chemLocation,
      currentStock: Number(chemStock),
      stockUnit: chemUnit,
      signalWord: chemSignal,
      pictograms: ['GHS02_INFLAMABLE', 'GHS07_IRRITACION_NOCIVO'],
      hazardStatementsH: ['H226: Líquidos inflamables', 'H315: Irritación cutánea'],
      precautionaryStatementsP: ['P210: Mantener alejado del calor', 'P280: Usar guantes y gafas'],
      iarcCategory: chemIarc,
      isMutagenicOrReprotoxic: false,
      isHighAcuteToxicity: false,
      fdsStatus: 'VIGENTE_16_SECCIONES',
      fdsRevisionDate: new Date().toISOString().substring(0, 10),
      fdsExpiryDate: new Date(Date.now() + 5 * 365 * 86400000).toISOString().substring(0, 10),
      unClass: 'CLASE_3_LIQUIDOS_INFLAMABLES',
      incompatibleClasses: ['CLASE_5_COMBURENTES_PEROXIDOS'],
      requiredEpp: ['Guantes de nitrilo', 'Monogafas químicas', 'Respirador media cara'],
      emergencyFirstAid: 'Lavar con agua abundante por 15 minutos en lavaojos de emergencia.',
      spillControlProtocol: 'Contener con arena y depositar en caneca de RESPEL.',
      status: 'AUTORIZADO_USO'
    });
    setChemName('');
    setChemChemicalName('');
    setChemCas('');
    setIsChemicalModalOpen(false);
  };

  const handleCreateHygiene = (e: React.FormEvent) => {
    e.preventDefault();
    const count = hygieneMeasurements.length + 1;
    const isCritical = hygValue > hygTlv;
    addHygieneMeasurement({
      reportCode: `HIG-2026-${String(count).padStart(2, '0')}`,
      measurementDate: new Date().toISOString().substring(0, 10),
      agentType: hygAgent,
      assessedArea: hygArea,
      assessedJobPosition: hygJob,
      exposedWorkersCount: Number(hygExpCount),
      dailyExposureHours: 8,
      instrumentModel: hygInstrument,
      instrumentSerial: 'SER-99412',
      onacCertificateNumber: hygCertificate,
      calibrationDate: new Date(Date.now() - 90 * 86400000).toISOString().substring(0, 10),
      calibrationValidUntil: new Date(Date.now() + 275 * 86400000).toISOString().substring(0, 10),
      appliedMethodology: 'Norma Técnica Colombiana / MinTrabajo',
      measuredValue: Number(hygValue),
      measurementUnit: hygUnit,
      regulatoryPermissibleLimitTlv: Number(hygTlv),
      riskLevel: isCritical ? 'CRITICO_SUPERA_TLV' : 'BAJO_CONFORME',
      technicalInterpretation: isCritical
        ? `El valor de ${hygValue} ${hygUnit} supera el límite permisible de ${hygTlv} ${hygUnit}. Se requiere control inmediato.`
        : `El valor de ${hygValue} ${hygUnit} se encuentra dentro de los márgenes normativos de seguridad.`,
      engineeringRecommendations: ['Aislamiento y mantenimiento correctivo de la fuente emisora.'],
      administrativeRecommendations: ['Rotación del personal expuesto y audiometría periódica.'],
      recommendedEppAttenuator: 'Protección específica con certificación NRR conforme a la norma.',
      hygienistName: 'Especialista en Higiene Industrial',
      hygienistLicense: 'Licencia SST Vigente',
      accreditedLaboratoryName: hygLab,
      status: isCritical ? 'EN_SEGUIMIENTO_ACPM' : 'EMITIDO_VIGENTE'
    });
    setIsHygieneModalOpen(false);
  };

  const handleStartEditSection = (id: number, currentContent: string) => {
    setEditingSectionId(id);
    setSectionContentDraft(currentContent);
  };

  const handleSaveSection = (id: number) => {
    updateHazardsProcedureSection(id, sectionContentDraft);
    setEditingSectionId(null);
  };

  return (
    <div className="space-y-6">
      {/* HEADER BANNER */}
      <div className="glass-card p-5 rounded-2xl border border-slate-300 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-orange-100 text-orange-700 border border-orange-200">
              <ShieldAlert className="w-5 h-5" />
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-bold text-slate-900">
                Capítulo 4.1: Identificación de Peligros, Evaluación y Valoración de Riesgos (15.0% SG-SST)
              </h1>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Estándares 4.1.1, 4.1.2, 4.1.3 y 4.1.4
              </span>
            </div>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Decreto 1072 de 2015 Art. 2.2.4.6.15 y 2.2.4.6.24 • Metodología GTC 45 • Sistema Globalmente Armonizado (SGA Dec. 1496/18) • Higiene Ocupacional (ONAC).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('PROCEDURE')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-300 transition-all"
          >
            <BookOpen className="w-4 h-4 text-slate-600" />
            <span>Procedimiento 18 Sec.</span>
          </button>
          <button
            onClick={registerHazardsInRepository}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition-all shadow-sm"
          >
            <FolderArchive className="w-4 h-4" />
            <span>Archivar 20 Años</span>
          </button>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="glass-card p-3.5 rounded-xl border border-slate-300">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
            Peligros Evaluados (GTC 45)
          </span>
          <div className="text-2xl font-black text-slate-900 font-mono mt-1">
            {kpiStats.totalHazards}
          </div>
          <span className="text-[10px] text-slate-600 font-medium block mt-0.5">
            100% procesos cubiertos
          </span>
        </div>

        <div className="glass-card p-3.5 rounded-xl border border-slate-300">
          <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block">
            Riesgo Crítico Nivel I
          </span>
          <div className="text-2xl font-black text-rose-600 font-mono mt-1">
            {kpiStats.level1Count}
          </div>
          <span className="text-[10px] text-rose-700 font-medium block mt-0.5">
            No Aceptable (Intervención URG)
          </span>
        </div>

        <div className="glass-card p-3.5 rounded-xl border border-slate-300">
          <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">
            Riesgo Nivel II (Control Específico)
          </span>
          <div className="text-2xl font-black text-amber-600 font-mono mt-1">
            {kpiStats.level2Count}
          </div>
          <span className="text-[10px] text-amber-700 font-medium block mt-0.5">
            {kpiStats.level3or4Count} en Niveles III y IV
          </span>
        </div>

        <div className="glass-card p-3.5 rounded-xl border border-slate-300">
          <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wider block">
            Participación & Reportes
          </span>
          <div className="text-2xl font-black text-teal-700 font-mono mt-1">
            {unsafeReports.length}
          </div>
          <span className="text-[10px] text-emerald-700 font-medium block mt-0.5">
            {kpiStats.closedReports} cerrados con ACPM
          </span>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="border-b border-slate-200">
        <nav className="flex space-x-1 sm:space-x-2 overflow-x-auto pb-1 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('MATRIX')}
            className={`px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'MATRIX'
                ? 'bg-orange-600 text-white shadow'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>4.1.1 Matriz IPEVR (GTC 45)</span>
          </button>

          <button
            onClick={() => setActiveTab('UNSAFE_REPORTS')}
            className={`px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'UNSAFE_REPORTS'
                ? 'bg-orange-600 text-white shadow'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>4.1.2 Reportes de Trabajadores ({kpiStats.openReports})</span>
          </button>

          <button
            onClick={() => setActiveTab('REVISIONS')}
            className={`px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'REVISIONS'
                ? 'bg-orange-600 text-white shadow'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>4.1.2 Actualizaciones Matriz</span>
          </button>

          <button
            onClick={() => setActiveTab('CHEMICALS_SGA')}
            className={`px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'CHEMICALS_SGA'
                ? 'bg-orange-600 text-white shadow'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Beaker className="w-3.5 h-3.5" />
            <span>4.1.3 Riesgo Químico & SGA ({chemicals.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('HYGIENE')}
            className={`px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'HYGIENE'
                ? 'bg-orange-600 text-white shadow'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>4.1.4 Higiene Ocupacional ({hygieneMeasurements.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('PROCEDURE')}
            className={`px-3 py-2 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'PROCEDURE'
                ? 'bg-orange-600 text-white shadow'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PR-SGSST-PEL-001 (18 Sec)</span>
          </button>
        </nav>
      </div>

      {/* ============================================================== */}
      {/* TAB 1: MATRIZ IPEVR (GTC 45) - ESTÁNDAR 4.1.1 */}
      {/* ============================================================== */}
      {activeTab === 'MATRIX' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="glass-card p-3 rounded-xl border border-slate-300 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar peligro, código, tarea..."
                  value={matrixSearch}
                  onChange={(e) => setMatrixSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-orange-500"
                />
              </div>

              <select
                value={selectedProcess}
                onChange={(e) => setSelectedProcess(e.target.value)}
                className="py-1.5 px-2.5 rounded-lg border border-slate-300 text-xs font-semibold focus:outline-none"
              >
                <option value="ALL">Todos los Procesos ({uniqueProcesses.length})</option>
                {uniqueProcesses.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>

              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="py-1.5 px-2.5 rounded-lg border border-slate-300 text-xs font-semibold focus:outline-none"
              >
                <option value="ALL">Todas las Clases</option>
                <option value="CONDICIONES_SEGURIDAD">Condiciones de Seguridad</option>
                <option value="FISICO">Físico</option>
                <option value="QUIMICO">Químico</option>
                <option value="BIOMECANICO">Biomecánico</option>
                <option value="PSICOSOCIAL">Psicosocial</option>
                <option value="BIOLOGICO">Biológico</option>
              </select>

              <select
                value={selectedRiskLevel}
                onChange={(e) => setSelectedRiskLevel(e.target.value)}
                className="py-1.5 px-2.5 rounded-lg border border-slate-300 text-xs font-semibold focus:outline-none"
              >
                <option value="ALL">Todos los Niveles de Riesgo</option>
                <option value="I">Nivel I (No Aceptable)</option>
                <option value="II">Nivel II (Control Específico)</option>
                <option value="III">Nivel III (Mejorable)</option>
                <option value="IV">Nivel IV (Aceptable)</option>
              </select>
            </div>

            <button
              onClick={handleOpenCreateHazard}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Identificar Peligro GTC 45</span>
            </button>
          </div>

          {/* List of Hazards */}
          <div className="space-y-3">
            {filteredHazards.map((haz) => {
              const riskBadgeClass =
                haz.riskInterpretation === 'I' ? 'bg-rose-50 text-rose-700 border-rose-300' :
                haz.riskInterpretation === 'II' ? 'bg-amber-50 text-amber-700 border-amber-300' :
                haz.riskInterpretation === 'III' ? 'bg-yellow-50 text-yellow-700 border-yellow-300' :
                'bg-emerald-50 text-emerald-700 border-emerald-300';

              return (
                <div key={haz.id} className="glass-card rounded-xl p-4 border border-slate-300 space-y-3 hover:shadow-md transition-all">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                          {haz.code}
                        </span>
                        <span className="text-xs font-bold text-slate-800">{haz.process} — {haz.activity}</span>
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                          {haz.isRoutine ? 'Rutinaria' : 'No Rutinaria'}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 block mt-0.5">
                        Lugar / Zona: <strong>{haz.zone}</strong> • Tarea: {haz.task}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${riskBadgeClass}`}>
                        Nivel de Riesgo {haz.riskInterpretation} ({haz.acceptability.replace(/_/g, ' ')})
                      </span>
                      <button
                        onClick={() => handleOpenEditHazard(haz)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                        title="Editar peligro"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteGtc45Hazard(haz.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                        title="Eliminar peligro"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Hazard Description & Effects */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="md:col-span-2 bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-slate-700 font-bold">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        <span>Descripción del Peligro ({haz.classification}):</span>
                      </div>
                      <p className="text-slate-800 font-medium leading-relaxed">{haz.hazardDescription}</p>
                      <div className="pt-1 text-[11px] text-rose-700">
                        <strong>Efectos Posibles:</strong> {haz.possibleEffects}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        <strong>Peor Consecuencia:</strong> {haz.worstConsequence} • <strong>Norma:</strong> {haz.associatedLegalRequirement}
                      </div>
                    </div>

                    {/* GTC 45 Values Matrix */}
                    <div className="bg-white p-3 rounded-lg border border-slate-200 flex flex-col justify-between">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                        Cálculo GTC 45
                      </span>
                      <div className="grid grid-cols-3 gap-1.5 text-center mt-1">
                        <div className="bg-slate-50 p-1 rounded border border-slate-200">
                          <span className="text-[9px] text-slate-500 block">ND</span>
                          <span className="font-mono font-bold text-slate-800 text-xs">{haz.deficiencyLevel}</span>
                        </div>
                        <div className="bg-slate-50 p-1 rounded border border-slate-200">
                          <span className="text-[9px] text-slate-500 block">NE</span>
                          <span className="font-mono font-bold text-slate-800 text-xs">{haz.exposureLevel}</span>
                        </div>
                        <div className="bg-slate-50 p-1 rounded border border-slate-200">
                          <span className="text-[9px] text-slate-500 block">NP</span>
                          <span className="font-mono font-bold text-slate-800 text-xs">{haz.probabilityLevel}</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-center mt-1.5">
                        <div className="bg-slate-50 p-1 rounded border border-slate-200">
                          <span className="text-[9px] text-slate-500 block">NC</span>
                          <span className="font-mono font-bold text-slate-800 text-xs">{haz.consequenceLevel}</span>
                        </div>
                        <div className="bg-orange-50 p-1 rounded border border-orange-200">
                          <span className="text-[9px] text-orange-700 font-semibold block">NR = NP x NC</span>
                          <span className="font-mono font-black text-orange-800 text-xs">{haz.riskLevel}</span>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-500 mt-1 block text-center">
                        Expuestos: <strong>{haz.exposedCount.total}</strong> (Planta {haz.exposedCount.plant}, Contratistas {haz.exposedCount.contractors})
                      </span>
                    </div>
                  </div>

                  {/* Hierarchical Controls (Dec 1072 Art. 2.2.4.6.24) */}
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
                    <span className="font-bold text-slate-800 block mb-1.5 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                      Medidas de Intervención con Jerarquía de Controles (Decreto 1072 Art. 2.2.4.6.24):
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-2 text-[11px]">
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="font-bold text-rose-700 block text-[10px]">1. Eliminación</span>
                        <p className="mt-0.5 text-slate-700">{haz.interventionMeasures.elimination || 'No técnicamente viable'}</p>
                      </div>
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="font-bold text-purple-700 block text-[10px]">2. Sustitución</span>
                        <p className="mt-0.5 text-slate-700">{haz.interventionMeasures.substitution || 'No aplica'}</p>
                      </div>
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="font-bold text-teal-700 block text-[10px]">3. Control de Ingeniería</span>
                        <p className="mt-0.5 text-slate-700">{haz.interventionMeasures.engineeringControls || 'En evaluación'}</p>
                      </div>
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="font-bold text-amber-700 block text-[10px]">4. Control Administrativo</span>
                        <p className="mt-0.5 text-slate-700">{haz.interventionMeasures.administrativeControls || 'Procedimientos estándar'}</p>
                      </div>
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <span className="font-bold text-emerald-700 block text-[10px]">5. EPP Certificado</span>
                        <p className="mt-0.5 text-slate-700">{haz.interventionMeasures.epp || 'EPP básico de seguridad'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: REPORTES DE TRABAJADORES - ESTÁNDAR 4.1.2 */}
      {/* ============================================================== */}
      {activeTab === 'UNSAFE_REPORTS' && (
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-xl border border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Mecanismos de Participación de los Trabajadores (Estándar 4.1.2)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Decreto 1072 Art. 2.2.4.6.15 Parágrafo 1 • Reportes de actos y condiciones inseguras con revisión vinculante del COPASST.
              </p>
            </div>
            <button
              onClick={() => setIsReportModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Radicar Reporte de Trabajador</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {unsafeReports.map((rep) => {
              const statusColor =
                rep.status === 'CERRADO_EFECTIVO' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                rep.status === 'EN_INTERVENCION' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                rep.status === 'EN_REVISION_COPASST' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                'bg-slate-100 text-slate-700 border-slate-300';

              const severityColor =
                rep.severity === 'ALTA' ? 'text-rose-600 bg-rose-50 border-rose-200' :
                rep.severity === 'MEDIA' ? 'text-amber-600 bg-amber-50 border-amber-200' :
                'text-slate-600 bg-slate-50 border-slate-200';

              return (
                <div key={rep.id} className="glass-card rounded-xl p-4 border border-slate-300 space-y-3">
                  <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">{rep.consecutive}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${severityColor}`}>
                          Severidad {rep.severity}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${statusColor}`}>
                          {rep.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 block mt-0.5">
                        Reportado el <strong>{rep.reportDate}</strong> por <strong>{rep.reportedBy}</strong> ({rep.reporterRole})
                      </span>
                    </div>
                  </div>

                  <div className="text-xs space-y-1.5">
                    <p className="text-slate-800 font-medium leading-relaxed">{rep.description}</p>
                    <div className="text-[11px] text-slate-600">
                      <strong>Ubicación:</strong> {rep.locationArea} • <strong>Peligro Potencial:</strong> {rep.potentialConsequence}
                    </div>

                    {/* COPASST Concept */}
                    {rep.copasstConcept && (
                      <div className="bg-teal-50 p-2.5 rounded-lg border border-teal-200 text-[11px] text-teal-900">
                        <strong className="block text-teal-800">Concepto del COPASST ({rep.copasstActaNumber}):</strong>
                        {rep.copasstConcept}
                      </div>
                    )}

                    {/* Action Plan */}
                    {rep.actionPlanDescription && (
                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-[11px] text-slate-700">
                        <strong>Plan de Acción:</strong> {rep.actionPlanDescription}
                        <div className="mt-0.5 text-slate-500">
                          Responsable: {rep.assignedResponsible} • Meta: {rep.targetClosureDate}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Quick Action Button */}
                  {rep.status !== 'CERRADO_EFECTIVO' && (
                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                      <span className="text-[11px] text-slate-500">Gestión de Cierre COPASST</span>
                      <button
                        onClick={() => updateUnsafeConditionStatus(rep.id, 'CERRADO_EFECTIVO', 'Cierre verificado en campo por el COPASST')}
                        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all"
                      >
                        ✓ Cerrar Reporte
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: ACTUALIZACIONES DE LA MATRIZ - ESTÁNDAR 4.1.2 */}
      {/* ============================================================== */}
      {activeTab === 'REVISIONS' && (
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-xl border border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Historial de Actualizaciones Obligatorias de la Matriz (Estándar 4.1.2)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Actualizaciones obligatorias desencadenadas por: Accidentes graves/mortales (Res. 1401), Cambios MOC (2.8.1) o Revisión anual obligatoria.
              </p>
            </div>
            <button
              onClick={() => setIsRevisionModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Registrar Actualización Matriz</span>
            </button>
          </div>

          <div className="space-y-3">
            {revisionLogs.map((rev) => (
              <div key={rev.id} className="glass-card rounded-xl p-4 border border-slate-300 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-300">
                      {rev.revisionCode}
                    </span>
                    <span className="text-xs font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                      {rev.triggerType.replace(/_/g, ' ')}
                    </span>
                    <span className="text-xs text-slate-500">Fecha: {rev.revisionDate}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    ✓ Aprobada con COPASST
                  </span>
                </div>

                <p className="text-xs text-slate-800 leading-relaxed font-medium">
                  {rev.triggerDescription}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px] bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-slate-700">
                  <div>
                    <strong>Peligros Modificados:</strong> +{rev.hazardsAddedCount} nuevos / {rev.hazardsModifiedCount} ajustados
                  </div>
                  <div>
                    <strong>Soporte COPASST:</strong> {rev.copasstActaRef}
                  </div>
                  <div>
                    <strong>Líder SST:</strong> {rev.participants.sstLeaderName}
                  </div>
                </div>

                <div className="text-[11px] text-slate-600 italic">
                  <strong>Conclusiones:</strong> {rev.generalConclusions}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 4: RIESGO QUÍMICO Y SGA - ESTÁNDAR 4.1.3 */}
      {/* ============================================================== */}
      {activeTab === 'CHEMICALS_SGA' && (
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-xl border border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Inventario Químico bajo Sistema Globalmente Armonizado (SGA)
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                  Estándar 4.1.3 (Decreto 1496 de 2018)
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Clasificación de peligros químicos, control estricto de sustancias cancerígenas (IARC), fichas FDS de 16 secciones y compatibilidad ONU.
              </p>
            </div>
            <button
              onClick={() => setIsChemicalModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Registrar Sustancia SGA</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {chemicals.map((chem) => {
              const isCarcinogen = chem.iarcCategory !== 'NO_APLICA' && chem.iarcCategory !== 'GRUPO_3_NO_CLASIFICABLE';

              return (
                <div key={chem.id} className="glass-card rounded-xl p-4 border border-slate-300 space-y-3">
                  <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                          {chem.internalCode}
                        </span>
                        <h3 className="text-xs font-bold text-slate-900">{chem.commercialName}</h3>
                      </div>
                      <span className="text-[11px] text-slate-500 block mt-0.5">
                        Nombre químico: {chem.chemicalName} • CAS: <strong>{chem.casNumber}</strong>
                      </span>
                    </div>

                    <span className={`px-2 py-0.5 text-[10px] font-black rounded border ${
                      chem.signalWord === 'PELIGRO' ? 'bg-rose-50 text-rose-700 border-rose-300' : 'bg-amber-50 text-amber-700 border-amber-300'
                    }`}>
                      {chem.signalWord}
                    </span>
                  </div>

                  {/* Carcinogen Alert if applicable */}
                  {isCarcinogen && (
                    <div className="bg-rose-50 border border-rose-200 p-2.5 rounded-lg text-xs text-rose-900 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>
                        <strong>Sustancia Cancerígena Prioritaria:</strong> Clasificación IARC {chem.iarcCategory.replace(/_/g, ' ')}. Requiere vigilancia médica y EPP especial.
                      </span>
                    </div>
                  )}

                  {/* Stock & Storage */}
                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-slate-700">
                    <div>
                      <strong>Stock Actual:</strong> {chem.currentStock} {chem.stockUnit}
                    </div>
                    <div>
                      <strong>Ubicación:</strong> {chem.storageLocation}
                    </div>
                    <div>
                      <strong>Clase ONU:</strong> {chem.unClass.replace(/_/g, ' ')}
                    </div>
                    <div>
                      <strong>FDS 16 Sec:</strong> <span className="text-emerald-700 font-bold">Vigente ({chem.fdsRevisionDate})</span>
                    </div>
                  </div>

                  {/* Pictograms */}
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Pictogramas SGA Oficiales
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {chem.pictograms.map(pic => (
                        <span key={pic} className="px-2 py-0.5 rounded text-[10px] font-bold bg-white text-slate-800 border border-slate-300 shadow-2xs">
                          ⚠️ {pic.replace('GHS0', 'GHS-').replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Hazard Statements */}
                  <div className="text-[11px] space-y-1 text-slate-700">
                    <strong className="block text-slate-800">Frases H (Indicaciones de Peligro):</strong>
                    {chem.hazardStatementsH.slice(0, 2).map((h, i) => (
                      <div key={i} className="text-rose-700">• {h}</div>
                    ))}
                  </div>

                  {/* Required PPE */}
                  <div className="text-[11px] text-slate-600 bg-teal-50 p-2 rounded border border-teal-200">
                    <strong className="text-teal-900">EPP Obligatorio:</strong> {chem.requiredEpp.join(', ')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 5: HIGIENE OCUPACIONAL Y MEDICIONES AMBIENTALES - ESTÁNDAR 4.1.4 */}
      {/* ============================================================== */}
      {activeTab === 'HYGIENE' && (
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-xl border border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Monitoreo Ambiental Cuantitativo e Higiene Industrial
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                  Estándar 4.1.4 (Decreto 1072 Art. 2.2.4.6.24)
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Evaluaciones de ruido, iluminación y agentes químicos con calibración ONAC, TLV normativos y conceptos higiénicos vinculantes.
              </p>
            </div>
            <button
              onClick={() => setIsHygieneModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Registrar Monitoreo Higiénico</span>
            </button>
          </div>

          <div className="space-y-4">
            {hygieneMeasurements.map((m) => {
              const isSuperado = m.riskLevel === 'CRITICO_SUPERA_TLV';

              return (
                <div key={m.id} className="glass-card rounded-xl p-4 border border-slate-300 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                          {m.reportCode}
                        </span>
                        <h3 className="text-xs font-bold text-slate-900">{m.agentType.replace(/_/g, ' ')}</h3>
                        <span className="text-xs text-slate-500">({m.measurementDate})</span>
                      </div>
                      <span className="text-[11px] text-slate-600 block mt-0.5">
                        Área: <strong>{m.assessedArea}</strong> • Puesto Evaluado: <strong>{m.assessedJobPosition}</strong> ({m.exposedWorkersCount} trabajadores expuestos)
                      </span>
                    </div>

                    <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${
                      isSuperado ? 'bg-rose-50 text-rose-700 border-rose-300' : 'bg-emerald-50 text-emerald-700 border-emerald-300'
                    }`}>
                      {isSuperado ? '⚠️ SUPERA LÍMITE PERMISIBLE (TLV)' : '✓ CUMPLE LÍMITE PERMISIBLE'}
                    </span>
                  </div>

                  {/* Quantitative Values */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Valor Medido:</span>
                      <span className="font-mono text-base font-black text-slate-900">{m.measuredValue} {m.measurementUnit}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Límite Normativo (TLV):</span>
                      <span className="font-mono text-base font-bold text-slate-700">{m.regulatoryPermissibleLimitTlv} {m.measurementUnit}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Certificado ONAC:</span>
                      <span className="font-mono text-xs font-semibold text-teal-700">{m.onacCertificateNumber}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Laboratorio Acreditado:</span>
                      <span className="text-[11px] text-slate-700 font-medium">{m.accreditedLaboratoryName}</span>
                    </div>
                  </div>

                  {/* Technical Concept */}
                  <div className="text-xs space-y-1.5">
                    <p className="text-slate-800 leading-relaxed font-medium">
                      <strong>Concepto Técnico del Higienista:</strong> {m.technicalInterpretation}
                    </p>

                    {m.engineeringRecommendations.length > 0 && (
                      <div className="text-[11px] text-teal-800 bg-teal-50 p-2.5 rounded-lg border border-teal-200">
                        <strong>Recomendaciones de Ingeniería:</strong>
                        <ul className="list-disc list-inside mt-0.5 space-y-0.5">
                          {m.engineeringRecommendations.map((rec, i) => (
                            <li key={i}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 6: PROCEDIMIENTO OFICIAL PR-SGSST-PEL-001 (18 SECCIONES) */}
      {/* ============================================================== */}
      {activeTab === 'PROCEDURE' && (
        <div className="space-y-4">
          <div className="glass-card p-5 rounded-2xl border border-slate-300 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-bold text-orange-700 uppercase tracking-wider block">
                  Procedimiento Institucional Normativo
                </span>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">
                  {procedure.code}: {procedure.title}
                </h2>
                <span className="text-xs text-slate-500 block mt-0.5">
                  Versión {procedure.version} • Fecha de Aprobación: {procedure.approvalDate} • Conservación Legal: 20 Años (Decreto 1072 Art. 2.2.4.6.13)
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-300"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir</span>
                </button>
                <button
                  onClick={registerHazardsInRepository}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-sm"
                >
                  <FolderArchive className="w-3.5 h-3.5" />
                  <span>{procedure.archivedTo20YearsRepository ? '✓ Archivado a 20 Años' : 'Archivar a 20 Años'}</span>
                </button>
              </div>
            </div>

            {/* Tripartite Digital Signatures */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-2">
                <span className="font-bold text-slate-700 block text-[11px]">1. Representante Legal</span>
                <p className="text-slate-900 font-semibold">{procedure.digitalSignatures.employer.name}</p>
                <span className="text-[10px] text-slate-500 block">{procedure.digitalSignatures.employer.role}</span>
                {procedure.digitalSignatures.employer.signed ? (
                  <div className="text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Firmado Digitalmente ({procedure.digitalSignatures.employer.date})</span>
                  </div>
                ) : (
                  <button
                    onClick={() => approveHazardsProcedure('employer')}
                    className="w-full py-1 rounded bg-orange-600 hover:bg-orange-500 text-white font-bold text-[11px]"
                  >
                    Firmar como Empleador
                  </button>
                )}
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-2">
                <span className="font-bold text-slate-700 block text-[11px]">2. Responsable del SG-SST</span>
                <p className="text-slate-900 font-semibold">{procedure.digitalSignatures.sstLeader.name}</p>
                <span className="text-[10px] text-slate-500 block">{procedure.digitalSignatures.sstLeader.license}</span>
                {procedure.digitalSignatures.sstLeader.signed ? (
                  <div className="text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Firmado con Licencia ({procedure.digitalSignatures.sstLeader.date})</span>
                  </div>
                ) : (
                  <button
                    onClick={() => approveHazardsProcedure('sstLeader')}
                    className="w-full py-1 rounded bg-orange-600 hover:bg-orange-500 text-white font-bold text-[11px]"
                  >
                    Firmar como Líder SST
                  </button>
                )}
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-2">
                <span className="font-bold text-slate-700 block text-[11px]">3. Presidente del COPASST</span>
                <p className="text-slate-900 font-semibold">{procedure.digitalSignatures.copasstPresident.name}</p>
                <span className="text-[10px] text-slate-500 block">{procedure.digitalSignatures.copasstPresident.role}</span>
                {procedure.digitalSignatures.copasstPresident.signed ? (
                  <div className="text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Aval Paritario Registrado ({procedure.digitalSignatures.copasstPresident.date})</span>
                  </div>
                ) : (
                  <button
                    onClick={() => approveHazardsProcedure('copasstPresident')}
                    className="w-full py-1 rounded bg-orange-600 hover:bg-orange-500 text-white font-bold text-[11px]"
                  >
                    Firmar como COPASST
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 18 Sections View & Live Editor */}
          <div className="space-y-3">
            {procedure.sections.map((sec) => {
              const isEditing = editingSectionId === sec.id;

              return (
                <div key={sec.id} className="glass-card rounded-xl p-4 border border-slate-300 space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-bold text-slate-900">{sec.title}</h3>
                      {sec.isCustomized && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          Personalizado
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-teal-700 font-medium">{sec.legalBasis}</span>
                      {isEditing ? (
                        <button
                          onClick={() => handleSaveSection(sec.id)}
                          className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold"
                        >
                          Guardar
                        </button>
                      ) : (
                        <button
                          onClick={() => handleStartEditSection(sec.id, sec.content)}
                          className="p-1 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                          title="Editar texto"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {sec.isCustomized && (
                        <button
                          onClick={() => resetHazardsProcedureSectionToDefault(sec.id)}
                          className="p-1 rounded text-amber-600 hover:text-amber-800 hover:bg-amber-50"
                          title="Restablecer original"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditing ? (
                    <textarea
                      rows={5}
                      value={sectionContentDraft}
                      onChange={(e) => setSectionContentDraft(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300 font-sans focus:outline-none focus:ring-1 focus:ring-orange-500"
                    />
                  ) : (
                    <p className="text-xs text-slate-700 leading-relaxed text-justify">
                      {sec.content}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: IDENTIFICAR / EDITAR PELIGRO GTC 45 */}
      {/* ============================================================== */}
      {isHazardModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-5 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto border border-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {editingHazardId ? 'Editar Peligro en Matriz IPEVR (GTC 45)' : 'Identificar Nuevo Peligro (GTC 45 Segunda Actualización)'}
                </h2>
                <span className="text-[11px] text-slate-500">Decreto 1072 Art. 2.2.4.6.15 • Resolución 0312 Estándar 4.1.1</span>
              </div>
              <button onClick={() => setIsHazardModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveHazard} className="space-y-4 text-xs">
              {/* Row 1: Code, Process, Zone */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Código del Peligro:</label>
                  <input
                    type="text"
                    value={hCode}
                    onChange={(e) => setHCode(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 font-mono font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Proceso:</label>
                  <input
                    type="text"
                    value={hProcess}
                    onChange={(e) => setHProcess(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Lugar / Zona:</label>
                  <input
                    type="text"
                    value={hZone}
                    onChange={(e) => setHZone(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    required
                  />
                </div>
              </div>

              {/* Row 2: Activity, Task, Routine, Classification */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Actividad:</label>
                  <input
                    type="text"
                    value={hActivity}
                    onChange={(e) => setHActivity(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    placeholder="ej: Conducción en carretera"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tarea:</label>
                  <input
                    type="text"
                    value={hTask}
                    onChange={(e) => setHTask(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    placeholder="ej: Maniobra de reversa"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Clasificación GTC 45:</label>
                  <select
                    value={hClass}
                    onChange={(e) => setHClass(e.target.value as HazardClassificationType)}
                    className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
                  >
                    <option value="CONDICIONES_SEGURIDAD">Condiciones de Seguridad</option>
                    <option value="FISICO">Físico</option>
                    <option value="QUIMICO">Químico</option>
                    <option value="BIOMECANICO">Biomecánico</option>
                    <option value="PSICOSOCIAL">Psicosocial</option>
                    <option value="BIOLOGICO">Biológico</option>
                    <option value="FENOMENOS_NATURALES">Fenómenos Naturales</option>
                  </select>
                </div>
              </div>

              {/* Row 3: Description & Effects */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Descripción del Peligro:</label>
                  <textarea
                    rows={2}
                    value={hDesc}
                    onChange={(e) => setHDesc(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    placeholder="Fuente generadora y acto peligroso..."
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Efectos Posibles en la Salud:</label>
                  <textarea
                    rows={2}
                    value={hEffects}
                    onChange={(e) => setHEffects(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    placeholder="Lesiones, fracturas, patologías..."
                    required
                  />
                </div>
              </div>

              {/* CALCULADORA GTC 45 EN VIVO */}
              <div className="bg-orange-50/50 p-4 rounded-xl border border-orange-200 space-y-3">
                <span className="font-bold text-orange-950 block text-xs flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-orange-600" />
                  Calculadora Matemática GTC 45 en Tiempo Real
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Nivel de Deficiencia (ND):
                    </label>
                    <select
                      value={hDeficiency}
                      onChange={(e) => setHDeficiency(Number(e.target.value) as DeficiencyLevelValue)}
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value={10}>10 - Muy Alto (Peligros significativos sin control)</option>
                      <option value={6}>6 - Alto (Medidas de control deficientes)</option>
                      <option value={2}>2 - Medio (Medidas de control parciales)</option>
                      <option value={0}>0 - Sin deficiencia (Control total)</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Nivel de Exposición (NE):
                    </label>
                    <select
                      value={hExposure}
                      onChange={(e) => setHExposure(Number(e.target.value) as ExposureLevelValue)}
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value={4}>4 - Continua (Toda la jornada)</option>
                      <option value={3}>3 - Frecuente (Varias veces al día)</option>
                      <option value={2}>2 - Ocasional (Alguna vez en la jornada)</option>
                      <option value={1}>1 - Esporádica (Alguna vez al mes)</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Nivel de Consecuencia (NC):
                    </label>
                    <select
                      value={hConsequence}
                      onChange={(e) => setHConsequence(Number(e.target.value) as ConsequenceLevelValue)}
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value={100}>100 - Mortal / Catastrófico (Muerte)</option>
                      <option value={60}>60 - Muy Grave (Incapacidad permanente)</option>
                      <option value={25}>25 - Grave (Incapacidad temporal)</option>
                      <option value={10}>10 - Leve (Molestias sin incapacidad)</option>
                    </select>
                  </div>
                </div>

                {/* Real-time result badge */}
                <div className="p-3 rounded-lg bg-white border border-orange-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] text-slate-600 block">
                      Probabilidad: <strong>NP = {currentRiskCalc.np}</strong> ({currentRiskCalc.probInterpretation})
                    </span>
                    <span className="text-xs font-bold text-slate-900 block mt-0.5">
                      Nivel de Riesgo Calculado: <strong>NR = {currentRiskCalc.nr}</strong> (Nivel {currentRiskCalc.riskInterpretation})
                    </span>
                  </div>

                  <span className={`px-3 py-1 rounded-lg text-xs font-black border ${
                    currentRiskCalc.riskInterpretation === 'I' ? 'bg-rose-50 text-rose-700 border-rose-300' :
                    currentRiskCalc.riskInterpretation === 'II' ? 'bg-amber-50 text-amber-700 border-amber-300' :
                    currentRiskCalc.riskInterpretation === 'III' ? 'bg-yellow-50 text-yellow-700 border-yellow-300' :
                    'bg-emerald-50 text-emerald-700 border-emerald-300'
                  }`}>
                    {currentRiskCalc.acceptability.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              {/* Controles Jerarquizados */}
              <div className="space-y-2">
                <span className="font-bold text-slate-800 block text-xs">
                  Controles de Intervención (Jerarquía Decreto 1072 Art. 2.2.4.6.24):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] text-slate-600 block mb-0.5">Controles de Ingeniería:</label>
                    <input
                      type="text"
                      value={hEngineering}
                      onChange={(e) => setHEngineering(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-300"
                      placeholder="Cabinas, extractores, barandas..."
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-600 block mb-0.5">Controles Administrativos:</label>
                    <input
                      type="text"
                      value={hAdministrative}
                      onChange={(e) => setHAdministrative(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-300"
                      placeholder="Procedimientos, capacitaciones, rotación..."
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] text-slate-600 block mb-0.5">Equipos y EPP Certificado:</label>
                    <input
                      type="text"
                      value={hEpp}
                      onChange={(e) => setHEpp(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-300"
                      placeholder="Casco con barbuquejo, guantes nitrilo, protección auditiva NRR..."
                    />
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsHazardModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold shadow-md shadow-orange-600/20"
                >
                  {editingHazardId ? 'Actualizar Peligro' : 'Guardar Peligro en Matriz'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: RADICAR REPORTE TRABAJADOR */}
      {/* ============================================================== */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-bold text-slate-900">Radicar Reporte de Trabajador (Estándar 4.1.2)</h2>
              <button onClick={() => setIsReportModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateReport} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Nombre Trabajador:</label>
                  <input
                    type="text"
                    value={repWorkerName}
                    onChange={(e) => setRepWorkerName(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    placeholder="ej: Andrés Montoya"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Cargo:</label>
                  <input
                    type="text"
                    value={repRole}
                    onChange={(e) => setRepRole(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tipo de Reporte:</label>
                  <select
                    value={repType}
                    onChange={(e) => setRepType(e.target.value as UnsafeReportType)}
                    className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
                  >
                    <option value="CONDICION_INSEGURA">Condición Insegura</option>
                    <option value="ACTO_INSEGURO">Acto Inseguro</option>
                    <option value="INCIDENTE_SIN_LESION">Incidente Sin Lesión</option>
                    <option value="SUGERENCIA_PREVENTIVA">Sugerencia Preventiva</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Severidad Estimada:</label>
                  <select
                    value={repSeverity}
                    onChange={(e) => setRepSeverity(e.target.value as UnsafeReportSeverity)}
                    className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
                  >
                    <option value="ALTA">Alta (Riesgo Crítico)</option>
                    <option value="MEDIA">Media</option>
                    <option value="BAJA">Baja</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Ubicación / Área Exacta:</label>
                <input
                  type="text"
                  value={repArea}
                  onChange={(e) => setRepArea(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300"
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Descripción del Hallazgo:</label>
                <textarea
                  rows={3}
                  value={repDesc}
                  onChange={(e) => setRepDesc(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300"
                  placeholder="Detalle exactamente lo observado..."
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsReportModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold"
                >
                  Radicar Reporte
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: REGISTRAR ACTUALIZACIÓN MATRIZ */}
      {/* ============================================================== */}
      {isRevisionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-bold text-slate-900">Registrar Actualización Obligatoria Matriz GTC 45</h2>
              <button onClick={() => setIsRevisionModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRevision} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Gatillador Normativo:</label>
                <select
                  value={revTriggerType}
                  onChange={(e) => setRevTriggerType(e.target.value as MatrixRevisionTriggerType)}
                  className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
                >
                  <option value="ACCIDENTE_GRAVE_MORTAL">Accidente Grave o Mortal (Res. 1401/07)</option>
                  <option value="CAMBIO_PROCESO_INSTALACIONES_MOC">Gestión del Cambio en Procesos MOC (Estándar 2.8.1)</option>
                  <option value="RESULTADO_MEDICION_AMBIENTAL">Resultado Higiénico que supera TLV (Estándar 4.1.4)</option>
                  <option value="REVISION_ANUAL_OBLIGATORIA">Revisión Periódica Anual Obligatoria (Dec. 1072)</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Descripción del Evento Desencadenante:</label>
                <textarea
                  rows={3}
                  value={revDesc}
                  onChange={(e) => setRevDesc(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300"
                  placeholder="Detalle el accidente, cambio o hallazgo..."
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Peligros Agregados:</label>
                  <input
                    type="number"
                    value={revAddedCount}
                    onChange={(e) => setRevAddedCount(Number(e.target.value))}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Peligros Modificados:</label>
                  <input
                    type="number"
                    value={revModifiedCount}
                    onChange={(e) => setRevModifiedCount(Number(e.target.value))}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Referencia Acta COPASST:</label>
                <input
                  type="text"
                  value={revActa}
                  onChange={(e) => setRevActa(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsRevisionModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold"
                >
                  Guardar Actualización
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: REGISTRAR SUSTANCIA SGA */}
      {/* ============================================================== */}
      {isChemicalModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-bold text-slate-900">Registrar Producto Químico bajo SGA (Estándar 4.1.3)</h2>
              <button onClick={() => setIsChemicalModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateChemical} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nombre Comercial:</label>
                <input
                  type="text"
                  value={chemName}
                  onChange={(e) => setChemName(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300"
                  placeholder="ej: Solvente Desengrasante Dieléctrico"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Nombre Químico / IUPAC:</label>
                  <input
                    type="text"
                    value={chemChemicalName}
                    onChange={(e) => setChemChemicalName(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Número CAS:</label>
                  <input
                    type="text"
                    value={chemCas}
                    onChange={(e) => setChemCas(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    placeholder="ej: 64742-47-8"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Palabra de Advertencia SGA:</label>
                  <select
                    value={chemSignal}
                    onChange={(e) => setChemSignal(e.target.value as any)}
                    className="w-full p-2 rounded-lg border border-slate-300 font-bold"
                  >
                    <option value="PELIGRO">PELIGRO</option>
                    <option value="ATENCION">ATENCIÓN</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Categoría Cancerígena IARC:</label>
                  <select
                    value={chemIarc}
                    onChange={(e) => setChemIarc(e.target.value as any)}
                    className="w-full p-2 rounded-lg border border-slate-300 font-semibold"
                  >
                    <option value="NO_APLICA">No clasificado / No aplica</option>
                    <option value="GRUPO_1_CARCINOGENO_HUMANO">Grupo 1 (Carcinógeno humano)</option>
                    <option value="GRUPO_2A_PROBABLE_CARCINOGENO">Grupo 2A (Probable carcinógeno)</option>
                    <option value="GRUPO_2B_POSIBLE_CARCINOGENO">Grupo 2B (Posible carcinógeno)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Stock Actual:</label>
                  <input
                    type="number"
                    value={chemStock}
                    onChange={(e) => setChemStock(Number(e.target.value))}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Ubicación Almacén:</label>
                  <input
                    type="text"
                    value={chemLocation}
                    onChange={(e) => setChemLocation(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsChemicalModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold"
                >
                  Guardar Sustancia SGA
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: REGISTRAR MONITOREO HIGIÉNICO */}
      {/* ============================================================== */}
      {isHygieneModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-bold text-slate-900">Registrar Monitoreo Higiénico (Estándar 4.1.4)</h2>
              <button onClick={() => setIsHygieneModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateHygiene} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Tipo de Agente Físico/Químico:</label>
                <select
                  value={hygAgent}
                  onChange={(e) => setHygAgent(e.target.value as any)}
                  className="w-full p-2 rounded-lg border border-slate-300 font-bold"
                >
                  <option value="RUIDO_DOSIMETRIA">Ruido Ocupacional (Dosimetría)</option>
                  <option value="RUIDO_SONOMETRIA">Ruido Ambiental (Sonometría)</option>
                  <option value="ILUMINACION_LUXOMETRIA">Iluminación en Puestos (Luxometría)</option>
                  <option value="MATERIAL_PARTICULADO_PM10_PM25">Material Particulado (PM10 / PM2.5)</option>
                  <option value="GASES_VAPORES_COMBUSTION">Monóxido de Carbono / Vapores</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Área Evaluada:</label>
                  <input
                    type="text"
                    value={hygArea}
                    onChange={(e) => setHygArea(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Puesto / Cargo:</label>
                  <input
                    type="text"
                    value={hygJob}
                    onChange={(e) => setHygJob(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Valor Medido Obtenido:</label>
                  <input
                    type="number"
                    step="0.1"
                    value={hygValue}
                    onChange={(e) => setHygValue(Number(e.target.value))}
                    className="w-full p-2 rounded-lg border border-slate-300 font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Límite Normativo (TLV):</label>
                  <input
                    type="number"
                    step="0.1"
                    value={hygTlv}
                    onChange={(e) => setHygTlv(Number(e.target.value))}
                    className="w-full p-2 rounded-lg border border-slate-300"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Certificado Calibración ONAC:</label>
                <input
                  type="text"
                  value={hygCertificate}
                  onChange={(e) => setHygCertificate(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 font-mono"
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Laboratorio Acreditado:</label>
                <input
                  type="text"
                  value={hygLab}
                  onChange={(e) => setHygLab(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsHygieneModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold"
                >
                  Guardar Monitoreo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
