'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import {
  ShoppingBag,
  Truck,
  HardHat,
  FlaskConical,
  FileCheck,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Printer,
  Download,
  Search,
  Filter,
  Plus,
  ArrowRight,
  Eye,
  Edit3,
  Trash2,
  RefreshCw,
  Building2,
  Users,
  ShieldAlert,
  FileText,
  BookmarkCheck,
  Check,
  X,
  ExternalLink,
  ChevronDown,
  Info,
  SlidersHorizontal,
  Flame,
  Zap,
  Activity,
  Layers,
  Sparkles,
  ClipboardCheck,
  FolderArchive,
  Phone,
  Mail,
  AlertCircle
} from 'lucide-react';
import {
  ProcurementRequisition,
  EppHomologationItem,
  ChemicalProductEvaluation,
  ContractorCompany,
  ContractorWorker,
  HighRiskWorkPermit,
  ContractorPerformanceEvaluation,
  ProcurementCategory,
  SstConceptStatus,
  ContractorRiskClass
} from '@/types/procurement';

interface ProcurementContractorsModuleProps {
  initialSubTab?: 'DASHBOARD' | 'REQUISITIONS' | 'HOMOLOGATION' | 'CONTRACTORS' | 'WORK_PERMITS' | 'EVALUATIONS' | 'PROCEDURE';
  onNavigateToTab?: (tab: string) => void;
}

export const ProcurementContractorsModule: React.FC<ProcurementContractorsModuleProps> = ({
  initialSubTab = 'DASHBOARD',
  onNavigateToTab
}) => {
  const {
    procurementState,
    addProcurementRequisition,
    updateProcurementRequisition,
    evaluateProcurementConcept,
    verifyPhysicalReception,
    addEppHomologation,
    updateEppHomologation,
    addChemicalEvaluation,
    updateChemicalEvaluation,
    addContractorCompany,
    updateContractorCompany,
    addContractorWorker,
    updateContractorWorker,
    createWorkPermit,
    closeWorkPermit,
    addContractorEvaluation,
    generateAcpmFromContractorEvaluation,
    updateProcurementProcedureSection,
    resetProcurementProcedureSectionToDefault,
    approveProcurementProcedure,
    registerProcurementInRepository,
    showNotification
  } = useApp();

  const [activeTab, setActiveTab] = useState<
    'DASHBOARD' | 'REQUISITIONS' | 'HOMOLOGATION' | 'CONTRACTORS' | 'WORK_PERMITS' | 'EVALUATIONS' | 'PROCEDURE'
  >(initialSubTab);

  const [homologationSubTab, setHomologationSubTab] = useState<'EPP' | 'CHEMICALS'>('EPP');

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [filterConcept, setFilterConcept] = useState<string>('ALL');
  const [filterContractorStatus, setFilterContractorStatus] = useState<string>('ALL');

  // Modals state
  const [isNewRequisitionModalOpen, setIsNewRequisitionModalOpen] = useState(false);
  const [selectedReqForConcept, setSelectedReqForConcept] = useState<ProcurementRequisition | null>(null);
  const [selectedReqForReception, setSelectedReqForReception] = useState<ProcurementRequisition | null>(null);

  const [isNewEppModalOpen, setIsNewEppModalOpen] = useState(false);
  const [isNewChemicalModalOpen, setIsNewChemicalModalOpen] = useState(false);

  const [isNewContractorModalOpen, setIsNewContractorModalOpen] = useState(false);
  const [selectedContractorForWorker, setSelectedContractorForWorker] = useState<ContractorCompany | null>(null);

  const [isNewPermitModalOpen, setIsNewPermitModalOpen] = useState(false);
  const [selectedPermitForClose, setSelectedPermitForClose] = useState<HighRiskWorkPermit | null>(null);

  const [isNewEvaluationModalOpen, setIsNewEvaluationModalOpen] = useState(false);
  const [selectedEvalForAcpm, setSelectedEvalForAcpm] = useState<ContractorPerformanceEvaluation | null>(null);

  // Edit procedure section state
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editedSectionContent, setEditedSectionContent] = useState('');

  // Forms state
  const [newReqForm, setNewReqForm] = useState({
    title: '',
    category: 'EPP' as ProcurementCategory,
    department: 'Mantenimiento e Infraestructura',
    requestedBy: '',
    supplierProposed: '',
    estimatedBudget: 1500000,
    description: '',
    sstTechnicalRequirementsText: '',
    requiresSafetyDataSheet: false,
    requiresEppHomologation: false,
    requiresMachineGuardsCheck: false,
    requiresNoiseVibrationCheck: false,
    requiresSpecialTraining: false
  });

  const [conceptForm, setConceptForm] = useState({
    concept: 'APROBADO' as SstConceptStatus,
    observations: '',
    evaluatorName: 'Marcela Rincón Ortiz (Líder HSEQ)'
  });

  const [receptionForm, setReceptionForm] = useState({
    status: 'CONFORME' as 'CONFORME' | 'NO_CONFORME',
    notes: ''
  });

  const [newEppForm, setNewEppForm] = useState({
    code: '',
    eppName: '',
    protectionArea: 'CABEZA' as EppHomologationItem['protectionArea'],
    technicalNorm: '',
    technicalSpecs: '',
    approvedBrandsText: '',
    maximumLifespanMonths: 24,
    inspectionFrequency: 'DIARIA' as 'DIARIA' | 'SEMANAL' | 'MENSUAL',
    hazardTarget: ''
  });

  const [newChemicalForm, setNewChemicalForm] = useState({
    commercialName: '',
    chemicalName: '',
    casNumber: '',
    unNumber: '',
    ghsClassification: '',
    hazardPictograms: ['IRRITANTE'] as ChemicalProductEvaluation['hazardPictograms'],
    safetyDataSheetAvailable: true,
    sdsIssueDate: new Date().toISOString().substring(0, 10),
    sdsVersion: '001 (SGA)',
    storageIncompatibilities: '',
    requiredEppText: '',
    firstAidKeyMeasure: ''
  });

  const [newContractorForm, setNewContractorForm] = useState({
    nit: '',
    companyName: '',
    legalRepresentative: '',
    contactEmail: '',
    contactPhone: '',
    serviceCategory: '',
    activityDescription: '',
    arlClass: 'CLASE_V' as ContractorRiskClass,
    rcePolicyNumber: '',
    rcePolicyExpiration: ''
  });

  const [newWorkerForm, setNewWorkerForm] = useState({
    fullName: '',
    documentType: 'CC' as 'CC' | 'CE' | 'PAS',
    documentNumber: '',
    jobTitle: '',
    epsName: 'Sanitas EPS',
    afpName: 'Porvenir',
    arlName: 'SURA',
    arlRiskLevel: 5,
    pilaVerificationStatus: 'VIGENTE' as 'VIGENTE' | 'VENCIDO' | 'PENDIENTE',
    pilaLastPeriod: '2026-03',
    heightWorkCertified: true,
    heightCertExpiration: '2026-10-30',
    confinedSpaceCertified: false,
    medicalFitnessStatus: 'APTO' as 'APTO' | 'APTO_CON_RESTRICCIONES' | 'PENDIENTE',
    medicalExamExpirationDate: '2026-11-15'
  });

  const [newPermitForm, setNewPermitForm] = useState({
    contractorId: '',
    workType: 'ALTURAS' as HighRiskWorkPermit['workType'],
    location: 'Sede Principal - Edificio Administrativo',
    exactArea: '',
    startDate: '',
    endDate: '',
    executorWorkersText: '',
    rescuePlanAvailable: true,
    sstSupervisorName: 'Marcela Rincón Ortiz'
  });

  const [newEvalForm, setNewEvalForm] = useState({
    contractorId: '',
    evaluatedPeriod: 'Primer Trimestre 2026',
    evaluatorName: 'Marcela Rincón Ortiz',
    evaluatorRole: 'Responsable SG-SST',
    accidentsInPeriod: 0,
    recommendations: '',
    c1Score: 90,
    c2Score: 85,
    c3Score: 90,
    c4Score: 100,
    c5Score: 80
  });

  const [acpmForm, setAcpmForm] = useState({
    correctiveAction: '',
    responsibleName: 'Ing. Marcela Rincón Ortiz',
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10)
  });

  // Filtered requisitions
  const filteredRequisitions = useMemo(() => {
    return procurementState.requisitions.filter(req => {
      const matchesSearch =
        req.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.consecutive.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (req.supplierProposed && req.supplierProposed.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesCategory = filterCategory === 'ALL' || req.category === filterCategory;
      const matchesConcept = filterConcept === 'ALL' || req.sstConcept === filterConcept;
      return matchesSearch && matchesCategory && matchesConcept;
    });
  }, [procurementState.requisitions, searchTerm, filterCategory, filterConcept]);

  // Filtered contractors
  const filteredContractors = useMemo(() => {
    return procurementState.contractors.filter(c => {
      const matchesSearch =
        c.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.nit.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.serviceCategory.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.legalRepresentative.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = filterContractorStatus === 'ALL' || c.status === filterContractorStatus;
      return matchesSearch && matchesStatus;
    });
  }, [procurementState.contractors, searchTerm, filterContractorStatus]);

  // Total budget assessed
  const totalBudgetAssessed = useMemo(() => {
    return procurementState.requisitions.reduce((acc, curr) => acc + (curr.estimatedBudget || 0), 0);
  }, [procurementState.requisitions]);

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-100 text-teal-800 border border-teal-200 flex items-center gap-1">
              <ShoppingBag className="w-3.5 h-3.5" />
              Estándar 2.6.1 & 2.7.1 • Dec. 1072 Arts. 2.2.4.6.27 y 2.2.4.6.28
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Estado: Cumplimiento Vigente
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1 flex items-center gap-2">
            Adquisiciones, Compras & Gestión Integral de Contratistas en SST
          </h1>
          <p className="text-xs text-slate-600 max-w-3xl mt-0.5">
            Módulo integral para evaluación técnica previa de bienes, homologación de EPP, sustancias químicas (SGA),
            control diario de acceso con filtro de Planilla PILA, permisos de trabajo en alto riesgo y evaluación de desempeño con articulación a ACPM.
          </p>
        </div>

        <div className="flex items-center gap-2 print:hidden flex-wrap">
          <button
            onClick={() => {
              if (activeTab === 'REQUISITIONS') setIsNewRequisitionModalOpen(true);
              else if (activeTab === 'HOMOLOGATION') {
                if (homologationSubTab === 'EPP') setIsNewEppModalOpen(true);
                else setIsNewChemicalModalOpen(true);
              } else if (activeTab === 'CONTRACTORS') setIsNewContractorModalOpen(true);
              else if (activeTab === 'WORK_PERMITS') setIsNewPermitModalOpen(true);
              else if (activeTab === 'EVALUATIONS') setIsNewEvaluationModalOpen(true);
              else setIsNewRequisitionModalOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-teal-700/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>
              {activeTab === 'REQUISITIONS' ? 'Nueva Requisición SST' :
               activeTab === 'HOMOLOGATION' ? (homologationSubTab === 'EPP' ? 'Homologar EPP' : 'Evaluar Químico') :
               activeTab === 'CONTRACTORS' ? 'Registrar Contratista' :
               activeTab === 'WORK_PERMITS' ? 'Emitir Permiso PTS' :
               activeTab === 'EVALUATIONS' ? 'Nueva Evaluación' : 'Nueva Requisición'}
            </span>
          </button>

          <button
            onClick={() => window.print()}
            className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold text-xs flex items-center gap-1.5 shadow-sm transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir</span>
          </button>

          <button
            onClick={() => registerProcurementInRepository('PROCEDIMIENTO')}
            className="px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 font-semibold text-xs flex items-center gap-1.5 shadow-sm transition-all"
            title="Archivar procedimiento oficial en el Repositorio Documental Central (Estándar 2.2.1)"
          >
            <FolderArchive className="w-4 h-4" />
            <span>Archivar en Repositorio (20 Años)</span>
          </button>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="flex border-b border-slate-200 overflow-x-auto print:hidden gap-1">
        <button
          onClick={() => setActiveTab('DASHBOARD')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'DASHBOARD'
              ? 'border-teal-700 text-teal-800 bg-teal-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Tablero de Control</span>
        </button>

        <button
          onClick={() => setActiveTab('REQUISITIONS')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'REQUISITIONS'
              ? 'border-teal-700 text-teal-800 bg-teal-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>2.6.1 Compras & Adquisiciones</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-200 text-slate-800 font-bold">
            {procurementState.requisitions.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('HOMOLOGATION')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'HOMOLOGATION'
              ? 'border-teal-700 text-teal-800 bg-teal-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <HardHat className="w-4 h-4" />
          <span>Homologación EPP & Químicos</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-teal-100 text-teal-800 font-bold">
            {procurementState.eppHomologations.length + procurementState.chemicals.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('CONTRACTORS')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'CONTRACTORS'
              ? 'border-teal-700 text-teal-800 bg-teal-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>2.7.1 Proveedores & Contratistas</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-200 text-slate-800 font-bold">
            {procurementState.contractors.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('WORK_PERMITS')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'WORK_PERMITS'
              ? 'border-teal-700 text-teal-800 bg-teal-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <Flame className="w-4 h-4" />
          <span>Permisos Trabajo Alto Riesgo</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-orange-100 text-orange-800 font-bold">
            {procurementState.workPermits.filter(p => p.status === 'VIGENTE').length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('EVALUATIONS')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'EVALUATIONS'
              ? 'border-teal-700 text-teal-800 bg-teal-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Evaluación Desempeño SST</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-200 text-slate-800 font-bold">
            {procurementState.evaluations.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('PROCEDURE')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${
            activeTab === 'PROCEDURE'
              ? 'border-teal-700 text-teal-800 bg-teal-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Procedimiento PR-SGSST-ADQ-001</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-indigo-100 text-indigo-800 font-bold">
            18 Artículos
          </span>
        </button>
      </div>

      {/* ============================================================== */}
      {/* TAB 1: DASHBOARD DE CONTROL */}
      {/* ============================================================== */}
      {activeTab === 'DASHBOARD' && (
        <div className="space-y-6">
          {/* 4 TOP KPI CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card p-4 rounded-2xl border border-slate-200 flex flex-col justify-between shadow-sm bg-gradient-to-br from-white to-teal-50/40">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-teal-800">
                  Conceptos Previos SST (2.6.1)
                </span>
                <span className="p-2 rounded-xl bg-teal-100 text-teal-800">
                  <ShoppingBag className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-black text-slate-900 font-mono">
                  {procurementState.metrics.approvedRequisitionsPercent}%
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Requisiciones aprobadas ({procurementState.requisitions.filter(r => r.sstConcept === 'APROBADO' || r.sstConcept === 'APROBADO_CONDICIONADO').length} de {procurementState.requisitions.length})
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Monto evaluado:</span>
                <span className="font-bold text-slate-800 font-mono">
                  ${(totalBudgetAssessed / 1000000).toFixed(1)}M COP
                </span>
              </div>
            </div>

            <div className="glass-card p-4 rounded-2xl border border-slate-200 flex flex-col justify-between shadow-sm bg-gradient-to-br from-white to-blue-50/40">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-800">
                  Proveedores & Contratistas (2.7.1)
                </span>
                <span className="p-2 rounded-xl bg-blue-100 text-blue-800">
                  <Truck className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-black text-slate-900 font-mono">
                  {procurementState.metrics.activeContractors} / {procurementState.metrics.totalContractors}
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Empresas contratistas activas con póliza RCE y manual firmado
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Riesgo Alto (Clase V):</span>
                <span className="font-bold text-amber-700">
                  {procurementState.contractors.filter(c => c.arlClass === 'CLASE_V').length} empresas
                </span>
              </div>
            </div>

            <div className="glass-card p-4 rounded-2xl border border-slate-200 flex flex-col justify-between shadow-sm bg-gradient-to-br from-white to-emerald-50/40">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800">
                  Cumplimiento PILA en Portería
                </span>
                <span className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
                  <ShieldCheck className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-black text-emerald-700 font-mono">
                  {procurementState.metrics.compliantPilaWorkersPercent}%
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Trabajadores de contratistas con planilla vigente verificada
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Filtro de acceso:</span>
                <span className="font-bold text-emerald-700">100% Blindaje Legal</span>
              </div>
            </div>

            <div className="glass-card p-4 rounded-2xl border border-slate-200 flex flex-col justify-between shadow-sm bg-gradient-to-br from-white to-orange-50/40">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-orange-800">
                  Permisos Alto Riesgo (PTS)
                </span>
                <span className="p-2 rounded-xl bg-orange-100 text-orange-800">
                  <Flame className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-black text-orange-700 font-mono">
                  {procurementState.metrics.activeHighRiskPermits}
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Tareas críticas activas hoy (Alturas, LOTO, Químicos)
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Nota media auditoría:</span>
                <span className="font-bold text-slate-800 font-mono">
                  {procurementState.metrics.averageContractorSstScore}/100
                </span>
              </div>
            </div>
          </div>

          {/* TWO COLUMN SUMMARY SECTION */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column: Requisiciones pendientes de concepto o recepción */}
            <div className="glass-card p-5 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-teal-700" />
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    Requisiciones Críticas de Adquisiciones
                  </h3>
                </div>
                <button
                  onClick={() => setActiveTab('REQUISITIONS')}
                  className="text-xs font-bold text-teal-700 hover:text-teal-600 flex items-center gap-1"
                >
                  <span>Ver todas</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                {procurementState.requisitions.slice(0, 4).map(req => (
                  <div
                    key={req.id}
                    className="p-3 rounded-xl border border-slate-200 hover:border-slate-300 bg-white transition-all flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded">
                          {req.consecutive}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-slate-100 text-slate-700">
                          {req.category}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-800 truncate">{req.title}</h4>
                      <p className="text-[11px] text-slate-500 line-clamp-1">{req.description}</p>
                    </div>

                    <div className="shrink-0 flex flex-col items-end gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          req.sstConcept === 'APROBADO' ? 'bg-emerald-100 text-emerald-800' :
                          req.sstConcept === 'APROBADO_CONDICIONADO' ? 'bg-amber-100 text-amber-800' :
                          req.sstConcept === 'RECHAZADO' ? 'bg-rose-100 text-rose-800' :
                          'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {req.sstConcept}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        ${(req.estimatedBudget || 0).toLocaleString()} COP
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Desempeño y Estado de Contratistas */}
            <div className="glass-card p-5 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-blue-700" />
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    Estado de Contratistas & Pólizas RCE
                  </h3>
                </div>
                <button
                  onClick={() => setActiveTab('CONTRACTORS')}
                  className="text-xs font-bold text-blue-700 hover:text-blue-600 flex items-center gap-1"
                >
                  <span>Gestionar</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                {procurementState.contractors.map(c => (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 truncate">{c.companyName}</span>
                        <span
                          className={`text-[9px] font-black px-1.5 py-0.2 rounded ${
                            c.arlClass === 'CLASE_V' ? 'bg-rose-100 text-rose-800' :
                            c.arlClass === 'CLASE_IV' ? 'bg-orange-100 text-orange-800' :
                            'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {c.arlClass}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">{c.serviceCategory}</p>
                      <div className="flex items-center gap-3 text-[10px] text-slate-600">
                        <span>Póliza: {c.rcePolicyExpiration}</span>
                        <span>•</span>
                        <span>{c.workers.length} trabajadores registrados</span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="text-sm font-black font-mono text-slate-900">
                        {c.lastSstAuditScore}/100
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full block mt-1 ${
                          c.lastSstAuditScore >= 90 ? 'bg-emerald-100 text-emerald-800' :
                          c.lastSstAuditScore >= 80 ? 'bg-blue-100 text-blue-800' :
                          'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {c.lastSstAuditScore >= 90 ? 'Excelente' : c.lastSstAuditScore >= 80 ? 'Conforme' : 'Condicionado'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* LEGAL BANNER */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-900 to-slate-900 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-black bg-teal-500/20 text-teal-300 border border-teal-500/30">
                  MARCO REGULATORIO OBLIGATORIO
                </span>
                <span className="text-xs text-slate-300">Decreto 1072 de 2015 Arts. 2.2.4.6.27 y 2.2.4.6.28</span>
              </div>
              <h4 className="text-sm font-bold">
                Responsabilidad Solidaria en Adquisiciones y Contratación en Seguridad y Salud en el Trabajo
              </h4>
              <p className="text-xs text-slate-300 max-w-3xl">
                La empresa contratante responde solidariamente por las contingencias derivadas del incumplimiento de normas de SST
                por parte de sus contratistas. El procedimiento PR-SGSST-ADQ-001 y las matrices de homologación garantizan la trazabilidad
                legal y la custodia por 20 años requerida en auditorías del Ministerio del Trabajo.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('PROCEDURE')}
              className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs shrink-0 transition-all flex items-center gap-1.5 shadow"
            >
              <FileText className="w-4 h-4" />
              <span>Ver Procedimiento Oficial</span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: REQUISICIONES Y COMPRAS EN SST (Estándar 2.6.1) */}
      {/* ============================================================== */}
      {activeTab === 'REQUISITIONS' && (
        <div className="space-y-5">
          {/* Filters & Actions Bar */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por título, consecutivo, departamento o proveedor..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-800"
                />
              </div>

              <select
                value={filterCategory}
                onChange={e => setFilterCategory(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-slate-800"
              >
                <option value="ALL">Todas las Categorías</option>
                <option value="EPP">Equipos Protección (EPP)</option>
                <option value="MAQUINARIA_EQUIPOS">Maquinaria & Equipos</option>
                <option value="SUSTANCIAS_QUIMICAS">Sustancias Químicas</option>
                <option value="INFRAESTRUCTURA">Infraestructura</option>
                <option value="HERRAMIENTAS">Herramientas</option>
              </select>

              <select
                value={filterConcept}
                onChange={e => setFilterConcept(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-slate-800"
              >
                <option value="ALL">Todos los Conceptos SST</option>
                <option value="APROBADO">Aprobado</option>
                <option value="APROBADO_CONDICIONADO">Aprobado Condicionado</option>
                <option value="RECHAZADO">Rechazado</option>
                <option value="PENDIENTE_REVISION">Pendiente Revisión</option>
              </select>
            </div>

            <button
              onClick={() => setIsNewRequisitionModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs flex items-center gap-1.5 shadow shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva Requisición con Visto Bueno SST</span>
            </button>
          </div>

          {/* Requisitions List */}
          <div className="space-y-3">
            {filteredRequisitions.map(req => (
              <div
                key={req.id}
                className="glass-card p-5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-slate-300 transition-all space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-lg">
                        {req.consecutive}
                      </span>
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {req.category}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">
                        Fecha: {req.requestDate} • Solicita: {req.requestedBy} ({req.department})
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-1">{req.title}</h3>
                    <p className="text-xs text-slate-600 max-w-4xl">{req.description}</p>
                  </div>

                  <div className="flex flex-col md:items-end gap-2 shrink-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 ${
                          req.sstConcept === 'APROBADO'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : req.sstConcept === 'APROBADO_CONDICIONADO'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : req.sstConcept === 'RECHAZADO'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : 'bg-slate-100 text-slate-700 border-slate-300'
                        }`}
                      >
                        {req.sstConcept === 'APROBADO' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {req.sstConcept === 'APROBADO_CONDICIONADO' && <AlertTriangle className="w-3.5 h-3.5" />}
                        {req.sstConcept === 'RECHAZADO' && <X className="w-3.5 h-3.5" />}
                        <span>Concepto: {req.sstConcept}</span>
                      </span>

                      <button
                        onClick={() => {
                          setSelectedReqForConcept(req);
                          setConceptForm({
                            concept: req.sstConcept,
                            observations: req.sstConceptObservations || '',
                            evaluatorName: req.sstEvaluatorName || 'Marcela Rincón Ortiz (Líder HSEQ)'
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 hover:bg-teal-100 text-xs font-bold border border-teal-200 transition-all flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Evaluar Concepto</span>
                      </button>
                    </div>

                    <div className="text-right">
                      <span className="text-[11px] text-slate-500">Presupuesto estimado:</span>
                      <span className="text-sm font-bold text-slate-900 font-mono ml-1.5">
                        ${(req.estimatedBudget || 0).toLocaleString()} COP
                      </span>
                    </div>
                  </div>
                </div>

                {/* Technical Requirements Checklist & Observations */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="font-bold text-slate-800 flex items-center justify-between">
                    <span>Especificaciones Técnicas de SST Requeridas:</span>
                    <span className="text-[11px] text-slate-500 font-normal">
                      Proveedor sugerido: {req.supplierProposed || 'No especificado'}
                    </span>
                  </div>

                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] text-slate-700">
                    {req.sstTechnicalRequirements.map((spec, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-teal-700 shrink-0 mt-0.5" />
                        <span>{spec}</span>
                      </li>
                    ))}
                  </ul>

                  {req.sstConceptObservations && (
                    <div className="pt-2 border-t border-slate-200 mt-2 text-[11px]">
                      <strong className="text-slate-800">Dictamen Técnico SST:</strong>{' '}
                      <span className="text-slate-700">{req.sstConceptObservations}</span>
                      <span className="text-slate-500 ml-2">
                        (Evaluó: {req.sstEvaluatorName} el {req.sstEvaluationDate})
                      </span>
                    </div>
                  )}
                </div>

                {/* Physical Reception Section */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-600 font-medium">Recepción Física en Almacén:</span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                        req.physicalVerificationStatus === 'CONFORME'
                          ? 'bg-emerald-100 text-emerald-800'
                          : req.physicalVerificationStatus === 'NO_CONFORME'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {req.physicalVerificationStatus}
                    </span>
                    {req.physicalVerificationNotes && (
                      <span className="text-slate-500 text-[11px] italic">
                        — {req.physicalVerificationNotes}
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      setSelectedReqForReception(req);
                      setReceptionForm({
                        status: req.physicalVerificationStatus === 'PENDIENTE' ? 'CONFORME' : req.physicalVerificationStatus,
                        notes: req.physicalVerificationNotes || ''
                      });
                    }}
                    className="text-xs font-bold text-indigo-700 hover:text-indigo-600 flex items-center gap-1 shrink-0"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Registrar Inspección de Bodega</span>
                  </button>
                </div>
              </div>
            ))}

            {filteredRequisitions.length === 0 && (
              <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500">
                <ShoppingBag className="w-8 h-8 mx-auto text-slate-400 mb-2" />
                <p className="text-xs font-semibold">No se encontraron requisiciones con los filtros seleccionados.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: HOMOLOGACIÓN EPP & QUÍMICOS (SGA) */}
      {/* ============================================================== */}
      {activeTab === 'HOMOLOGATION' && (
        <div className="space-y-5">
          {/* Subtab Switcher */}
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setHomologationSubTab('EPP')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  homologationSubTab === 'EPP'
                    ? 'bg-teal-700 text-white shadow'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <HardHat className="w-4 h-4" />
                <span>Matriz de EPP Homologados ({procurementState.eppHomologations.length})</span>
              </button>

              <button
                onClick={() => setHomologationSubTab('CHEMICALS')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  homologationSubTab === 'CHEMICALS'
                    ? 'bg-teal-700 text-white shadow'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <FlaskConical className="w-4 h-4" />
                <span>Productos Químicos & FDS SGA ({procurementState.chemicals.length})</span>
              </button>
            </div>

            <button
              onClick={() => {
                if (homologationSubTab === 'EPP') setIsNewEppModalOpen(true);
                else setIsNewChemicalModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold flex items-center gap-1 shadow"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{homologationSubTab === 'EPP' ? 'Homologar Nuevo EPP' : 'Evaluar Producto Químico'}</span>
            </button>
          </div>

          {/* Subtab EPP */}
          {homologationSubTab === 'EPP' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {procurementState.eppHomologations.map(epp => (
                <div
                  key={epp.id}
                  className="glass-card p-5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-slate-300 transition-all space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                        {epp.code}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {epp.status}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-slate-900">{epp.eppName}</h4>
                    <p className="text-[11px] text-slate-600">{epp.technicalSpecs}</p>

                    <div className="space-y-1.5 pt-2 border-t border-slate-100 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Norma Técnica:</span>
                        <span className="font-bold text-slate-800">{epp.technicalNorm}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Parte protegida:</span>
                        <span className="font-semibold text-slate-800">{epp.protectionArea}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Vida útil máxima:</span>
                        <span className="font-bold text-slate-800 font-mono">{epp.maximumLifespanMonths} meses</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Frecuencia inspección:</span>
                        <span className="font-semibold text-teal-700">{epp.inspectionFrequency}</span>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px]">
                      <span className="font-bold text-slate-700 block mb-1">Marcas Homologadas:</span>
                      <div className="flex flex-wrap gap-1">
                        {epp.approvedBrands.map((brand, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-800 font-medium text-[10px]">
                            {brand}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Revisión: {epp.lastReviewDate}</span>
                    <span className="font-semibold text-slate-700">Protege ante: {epp.hazardTarget}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Subtab Chemicals */}
          {homologationSubTab === 'CHEMICALS' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {procurementState.chemicals.map(chem => (
                <div
                  key={chem.id}
                  className="glass-card p-5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-slate-300 transition-all space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-purple-800 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                        {chem.unNumber} • CAS {chem.casNumber}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {chem.status}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-slate-900">{chem.commercialName}</h4>
                    <p className="text-[11px] text-slate-600 font-medium">Sustancia: {chem.chemicalName}</p>

                    {/* Pictograms */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {chem.hazardPictograms.map((pic, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded text-[10px] font-black bg-rose-50 text-rose-800 border border-rose-200 flex items-center gap-1"
                        >
                          <Flame className="w-3 h-3 text-rose-600" />
                          <span>{pic}</span>
                        </span>
                      ))}
                    </div>

                    <p className="text-[11px] text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-100">
                      <strong>Clasificación SGA:</strong> {chem.ghsClassification}
                    </p>

                    <div className="space-y-1.5 pt-2 border-t border-slate-100 text-[11px]">
                      <div>
                        <strong className="text-slate-800">Incompatibilidad de Almacenamiento:</strong>
                        <p className="text-slate-600 text-[11px] mt-0.5">{chem.storageIncompatibilities}</p>
                      </div>
                      <div>
                        <strong className="text-slate-800">Primeros Auxilios Clave:</strong>
                        <p className="text-slate-600 text-[11px] mt-0.5">{chem.firstAidKeyMeasure}</p>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-teal-50/50 border border-teal-100 text-[11px]">
                      <span className="font-bold text-teal-900 block mb-1">EPP Obligatorio para Manipulación:</span>
                      <ul className="list-disc list-inside space-y-0.5 text-slate-700 text-[10px]">
                        {chem.requiredEpp.map((e, i) => (
                          <li key={i}>{e}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>FDS SGA Versión: {chem.sdsVersion}</span>
                    <span className="text-emerald-700 font-bold">✓ FDS 16 Secciones Disponible</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 4: CONTRATISTAS Y TRABAJADORES (Estándar 2.7.1) */}
      {/* ============================================================== */}
      {activeTab === 'CONTRACTORS' && (
        <div className="space-y-5">
          {/* Top Actions & Filters */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar contratista por razón social, NIT o actividad..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-800"
                />
              </div>

              <select
                value={filterContractorStatus}
                onChange={e => setFilterContractorStatus(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-slate-800"
              >
                <option value="ALL">Todos los Estados</option>
                <option value="ACTIVO">Activo</option>
                <option value="EN_EVALUACION">En Evaluación</option>
                <option value="SUSPENDIDO">Suspendido</option>
                <option value="BLOQUEADO">Bloqueado</option>
              </select>
            </div>

            <button
              onClick={() => setIsNewContractorModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs flex items-center gap-1.5 shadow shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar Empresa Contratista</span>
            </button>
          </div>

          {/* Contractors Cards */}
          <div className="space-y-4">
            {filteredContractors.map(c => (
              <div
                key={c.id}
                className="glass-card p-5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-slate-300 transition-all space-y-4"
              >
                {/* Contractor Header */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-slate-900">{c.companyName}</h3>
                      <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                        NIT: {c.nit}
                      </span>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          c.arlClass === 'CLASE_V' ? 'bg-rose-100 text-rose-800' :
                          c.arlClass === 'CLASE_IV' ? 'bg-orange-100 text-orange-800' :
                          c.arlClass === 'CLASE_III' ? 'bg-amber-100 text-amber-800' :
                          'bg-blue-100 text-blue-800'
                        }`}
                      >
                        ARL {c.arlClass}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          c.status === 'ACTIVO' ? 'bg-emerald-100 text-emerald-800' :
                          c.status === 'EN_EVALUACION' ? 'bg-amber-100 text-amber-800' :
                          'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600">{c.activityDescription}</p>

                    <div className="flex items-center gap-4 text-xs text-slate-500 pt-1 flex-wrap">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>Representante: {c.legalRepresentative}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>{c.contactEmail}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{c.contactPhone}</span>
                      </span>
                    </div>
                  </div>

                  {/* Right Score & Actions */}
                  <div className="flex flex-col md:items-end gap-2 shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-500 block">Última Auditoría SST</span>
                        <span className="text-base font-black font-mono text-slate-900">
                          {c.lastSstAuditScore}/100
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          c.lastSstAuditScore >= 90 ? 'bg-emerald-100 text-emerald-800' :
                          c.lastSstAuditScore >= 80 ? 'bg-blue-100 text-blue-800' :
                          'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {c.lastSstAuditScore >= 90 ? 'Excelente' : c.lastSstAuditScore >= 80 ? 'Conforme' : 'Alerta'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedContractorForWorker(c);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 hover:bg-teal-100 text-xs font-bold border border-teal-200 transition-all flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Registrar Operario</span>
                      </button>

                      <button
                        onClick={() => {
                          setSelectedPermitForClose(null);
                          setNewPermitForm(prev => ({
                            ...prev,
                            contractorId: c.id
                          }));
                          setIsNewPermitModalOpen(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-orange-50 text-orange-800 hover:bg-orange-100 text-xs font-bold border border-orange-200 transition-all flex items-center gap-1"
                      >
                        <Flame className="w-3.5 h-3.5" />
                        <span>Emitir PTS</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Compliance Badges */}
                <div className="flex items-center gap-3 pt-2 border-t border-slate-100 text-xs flex-wrap">
                  <span className="flex items-center gap-1 text-emerald-700 font-semibold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Póliza RCE Vigente: {c.rcePolicyNumber} (Vence: {c.rcePolicyExpiration})</span>
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-semibold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Manual SST Firmado</span>
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-semibold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Inducción SST Recibida</span>
                  </span>
                </div>

                {/* Workers Table under contractor */}
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-teal-700" />
                      <span>Cuadrilla Asignada y Filtro de Seguridad Social PILA ({c.workers.length} trabajadores):</span>
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold text-[11px]">
                        <tr>
                          <th className="p-2.5">Trabajador / Documento</th>
                          <th className="p-2.5">Cargo Operativo</th>
                          <th className="p-2.5">Planilla PILA</th>
                          <th className="p-2.5">Trabajo en Alturas</th>
                          <th className="p-2.5">Examen Ocupacional</th>
                          <th className="p-2.5 text-right">Acción Portería</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-[11px]">
                        {c.workers.map(w => (
                          <tr key={w.id} className="hover:bg-slate-50/60 transition-all">
                            <td className="p-2.5 font-bold text-slate-900">
                              <div>{w.fullName}</div>
                              <span className="text-[10px] font-normal text-slate-500 font-mono">
                                {w.documentType} {w.documentNumber}
                              </span>
                            </td>
                            <td className="p-2.5 text-slate-700">{w.jobTitle}</td>
                            <td className="p-2.5">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  w.pilaVerificationStatus === 'VIGENTE'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {w.pilaVerificationStatus === 'VIGENTE' ? `✓ Al Día (${w.pilaLastPeriod})` : '✕ Pago Pendiente'}
                              </span>
                            </td>
                            <td className="p-2.5">
                              {w.heightWorkCertified ? (
                                <span className="text-emerald-700 font-bold flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Vigente ({w.heightCertExpiration})</span>
                                </span>
                              ) : (
                                <span className="text-rose-600 font-bold flex items-center gap-1">
                                  <AlertCircle className="w-3.5 h-3.5" />
                                  <span>No Apto / Vencido</span>
                                </span>
                              )}
                            </td>
                            <td className="p-2.5">
                              <span
                                className={`font-semibold ${
                                  w.medicalFitnessStatus === 'APTO' ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {w.medicalFitnessStatus} ({w.medicalExamExpirationDate})
                              </span>
                            </td>
                            <td className="p-2.5 text-right">
                              {w.pilaVerificationStatus === 'VIGENTE' && (w.heightWorkCertified || !c.serviceCategory.toLowerCase().includes('altura')) ? (
                                <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px]">
                                  AUTORIZADO
                                </span>
                              ) : (
                                <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[10px]">
                                  ACCESO DENEGADO
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}

                        {c.workers.length === 0 && (
                          <tr>
                            <td colSpan={6} className="p-4 text-center text-slate-400 italic">
                              No hay operarios registrados en este contratista. Haga clic en &quot;Registrar Operario&quot;.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 5: PERMISOS DE TRABAJO SEGURO (PTS) */}
      {/* ============================================================== */}
      {activeTab === 'WORK_PERMITS' && (
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between">
            <div className="space-y-0.5">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-600" />
                <span>Control Operacional de Tareas de Alto Riesgo (Resolución 4272/21 y Res. 0491/20)</span>
              </h3>
              <p className="text-xs text-slate-500">
                Todo permiso debe contar con verificación de pre-uso de EPP, anclajes certificados y plan de rescate alertado.
              </p>
            </div>

            <button
              onClick={() => setIsNewPermitModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center gap-1.5 shadow"
            >
              <Plus className="w-4 h-4" />
              <span>Emitir Permiso de Trabajo Seguro (PTS)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {procurementState.workPermits.map(permit => (
              <div
                key={permit.id}
                className="glass-card p-5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-slate-300 transition-all space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-orange-800 bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                      {permit.consecutive}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        permit.status === 'VIGENTE'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {permit.status}
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-slate-900">
                    Tarea: {permit.workType} • {permit.contractorName}
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    <strong>Ubicación:</strong> {permit.location} — {permit.exactArea}
                  </p>

                  <div className="flex items-center gap-4 text-[11px] text-slate-500 pt-1">
                    <span>Horario: {permit.startDate} a {permit.endDate}</span>
                  </div>

                  {/* Checklist Summary */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                    <span className="font-bold text-slate-800 block text-[11px]">
                      Lista de Chequeo y Controles de Seguridad ({permit.safetyChecklist.length} puntos verificados):
                    </span>
                    <ul className="space-y-1 text-[11px] text-slate-700">
                      {permit.safetyChecklist.slice(0, 4).map((chk, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 shrink-0 mt-0.5" />
                          <span>{chk.item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="text-[11px] text-slate-600 space-y-1 pt-1">
                    <p><strong>Ejecutores:</strong> {permit.executorWorkers.join(', ')}</p>
                    <p><strong>Supervisor SST Autorizador:</strong> {permit.sstSupervisorName}</p>
                    <p className="text-emerald-700 font-bold">✓ Plan de Rescate Validado y Brigada Notificada</p>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  {permit.status === 'VIGENTE' ? (
                    <button
                      onClick={() => {
                        setSelectedPermitForClose(permit);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Cerrar Permiso de Trabajo</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500 italic">
                      Cerrado el {permit.closedAt} ({permit.closingRemarks})
                    </span>
                  )}

                  <button
                    onClick={() => window.print()}
                    className="text-xs font-bold text-teal-700 hover:text-teal-600 flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir PTS</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 6: EVALUACIÓN DE DESEMPEÑO Y ACPM */}
      {/* ============================================================== */}
      {activeTab === 'EVALUATIONS' && (
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between">
            <div className="space-y-0.5">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-teal-700" />
                <span>Auditorías y Evaluaciones de Desempeño en SST a Contratistas</span>
              </h3>
              <p className="text-xs text-slate-500">
                Puntajes inferiores a 80 puntos generan automáticamente una Acción Correctiva (ACPM) vinculada a la Matriz Central.
              </p>
            </div>

            <button
              onClick={() => setIsNewEvaluationModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs flex items-center gap-1.5 shadow"
            >
              <Plus className="w-4 h-4" />
              <span>Ejecutar Nueva Auditoría de Contratista</span>
            </button>
          </div>

          <div className="space-y-4">
            {procurementState.evaluations.map(ev => (
              <div
                key={ev.id}
                className="glass-card p-5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-slate-300 transition-all space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                        {ev.consecutive}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">{ev.contractorName}</h4>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          ev.rating === 'EXCELENTE' ? 'bg-emerald-100 text-emerald-800' :
                          ev.rating === 'SATISFACTORIO' ? 'bg-blue-100 text-blue-800' :
                          'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {ev.rating}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Periodo Evaluado: {ev.evaluatedPeriod} • Auditor: {ev.evaluatorName} ({ev.evaluatorRole})
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 block">Puntaje Ponderado</span>
                      <span className="text-xl font-black font-mono text-slate-900">
                        {ev.totalScore.toFixed(1)} / 100
                      </span>
                    </div>

                    {ev.requiresAcpm && !ev.associatedAcpmId && (
                      <button
                        onClick={() => {
                          setSelectedEvalForAcpm(ev);
                          setAcpmForm({
                            correctiveAction: ev.recommendations || 'Plan de mejoramiento inmediato en seguridad de alturas y entrega de EPP.',
                            responsibleName: 'Ing. Marcela Rincón Ortiz',
                            dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10)
                          });
                        }}
                        className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center gap-1 shadow"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Generar ACPM</span>
                      </button>
                    )}

                    {ev.associatedAcpmId && (
                      <span className="px-2.5 py-1 rounded-lg bg-orange-50 text-orange-800 border border-orange-200 text-xs font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Vinculado a ACPM Central</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Criteria breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-2 pt-2 border-t border-slate-100 text-xs">
                  {ev.criteria.map((cr, i) => (
                    <div key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-500 block truncate" title={cr.name}>
                        {cr.name} ({cr.weight}%)
                      </span>
                      <div className="text-sm font-bold font-mono text-slate-900">
                        {cr.scoreAchieved} / 100
                      </div>
                      <p className="text-[10px] text-slate-600 line-clamp-2">{cr.notes}</p>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <strong className="text-slate-800">Conclusiones y Recomendaciones del Auditor:</strong>
                  <p className="text-slate-700 text-[11px]">{ev.recommendations}</p>
                  <p className="text-[10px] text-slate-500 pt-1">
                    Próxima auditoría programada: {ev.nextEvaluationDate}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 7: PROCEDIMIENTO OFICIAL PR-SGSST-ADQ-001 (18 ARTÍCULOS) */}
      {/* ============================================================== */}
      {activeTab === 'PROCEDURE' && (
        <div className="space-y-6">
          {/* Procedure Header Card */}
          <div className="glass-card p-6 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200 px-2 py-0.5 rounded">
                    {procurementState.procedure.code} (Versión {procurementState.procedure.version})
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                      procurementState.procedure.status === 'APROBADO'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}
                  >
                    Estado: {procurementState.procedure.status}
                  </span>
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-1">
                  {procurementState.procedure.title}
                </h2>
                <p className="text-xs text-slate-500">
                  Aprobado formalmente por: {procurementState.procedure.approvedBy || 'Pendiente'} el{' '}
                  {procurementState.procedure.approvalDate || 'Sin fecha'}.
                </p>
              </div>

              <div className="flex items-center gap-2 print:hidden">
                <button
                  onClick={() => approveProcurementProcedure('Fernando Ortiz Salazar (Gerente General)')}
                  className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Aprobación Formal Gerencial</span>
                </button>

                <button
                  onClick={() => registerProcurementInRepository('PROCEDIMIENTO')}
                  className="px-3.5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <FolderArchive className="w-4 h-4" />
                  <span>Registrar en Repositorio (2.2.1)</span>
                </button>
              </div>
            </div>

            {/* 18 Sections Accordion / Editor */}
            <div className="space-y-3">
              {procurementState.procedure.sections.map(sec => (
                <div
                  key={sec.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-all space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-teal-800 font-mono">{sec.numeral}</span>
                      <h4 className="text-xs font-bold text-slate-900">{sec.title}</h4>
                      {sec.isEdited && (
                        <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded">
                          Modificado
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 print:hidden">
                      {editingSectionId === sec.id ? (
                        <>
                          <button
                            onClick={() => {
                              updateProcurementProcedureSection(sec.id, editedSectionContent);
                              setEditingSectionId(null);
                            }}
                            className="text-xs font-bold text-emerald-700 hover:text-emerald-600 flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Guardar</span>
                          </button>
                          <button
                            onClick={() => setEditingSectionId(null)}
                            className="text-xs font-bold text-slate-500 hover:text-slate-700"
                          >
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => {
                              setEditingSectionId(sec.id);
                              setEditedSectionContent(sec.content);
                            }}
                            className="text-xs font-bold text-teal-700 hover:text-teal-600 flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>

                          {sec.isEdited && (
                            <button
                              onClick={() => resetProcurementProcedureSectionToDefault(sec.id)}
                              className="text-xs font-bold text-slate-500 hover:text-slate-700 flex items-center gap-1"
                              title="Restaurar al texto legal estándar"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Restaurar</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {editingSectionId === sec.id ? (
                    <textarea
                      value={editedSectionContent}
                      onChange={e => setEditedSectionContent(e.target.value)}
                      rows={5}
                      className="w-full text-xs p-3 rounded-lg border border-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white text-slate-800"
                    />
                  ) : (
                    <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                      {sec.content}
                    </p>
                  )}

                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
                    <span>Base Normativa: {sec.legalBasis}</span>
                    <span>Actualizado: {sec.updatedAt}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: NUEVA REQUISICIÓN DE COMPRA CON SST */}
      {/* ============================================================== */}
      {isNewRequisitionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              const reqs = newReqForm.sstTechnicalRequirementsText
                .split('\n')
                .filter(l => l.trim().length > 0);
              addProcurementRequisition({
                title: newReqForm.title,
                category: newReqForm.category,
                requestDate: new Date().toISOString().substring(0, 10),
                department: newReqForm.department,
                requestedBy: newReqForm.requestedBy,
                supplierProposed: newReqForm.supplierProposed,
                estimatedBudget: Number(newReqForm.estimatedBudget),
                description: newReqForm.description,
                sstTechnicalRequirements: reqs.length > 0 ? reqs : ['Cumplimiento de normas técnicas colombianas aplicables.'],
                requiresSafetyDataSheet: newReqForm.requiresSafetyDataSheet,
                requiresEppHomologation: newReqForm.requiresEppHomologation,
                requiresMachineGuardsCheck: newReqForm.requiresMachineGuardsCheck,
                requiresNoiseVibrationCheck: newReqForm.requiresNoiseVibrationCheck,
                requiresSpecialTraining: newReqForm.requiresSpecialTraining,
                sstConcept: 'PENDIENTE_REVISION',
                physicalVerificationStatus: 'PENDIENTE'
              });
              setIsNewRequisitionModalOpen(false);
            }}
            className="bg-white border border-slate-300 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-teal-700" />
                <span>Registrar Nueva Requisición de Compra con Criterios SST (Estándar 2.6.1)</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsNewRequisitionModalOpen(false)}
                className="text-slate-500 hover:text-slate-800"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Título de la Requisición / Compra</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Adquisición de Lote de Arnés Dieléctrico de 4 Puntos..."
                  value={newReqForm.title}
                  onChange={e => setNewReqForm({ ...newReqForm, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Categoría del Bien o Servicio</label>
                  <select
                    value={newReqForm.category}
                    onChange={e => setNewReqForm({ ...newReqForm, category: e.target.value as ProcurementCategory })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="EPP">Equipos Protección (EPP)</option>
                    <option value="MAQUINARIA_EQUIPOS">Maquinaria & Equipos</option>
                    <option value="SUSTANCIAS_QUIMICAS">Sustancias Químicas</option>
                    <option value="HERRAMIENTAS">Herramientas</option>
                    <option value="INFRAESTRUCTURA">Infraestructura</option>
                    <option value="SERVICIOS_MANTENIMIENTO">Servicios Mantenimiento</option>
                    <option value="SERVICIOS_ESPECIALIZADOS">Servicios Especializados</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Presupuesto Estimado (COP)</label>
                  <input
                    type="number"
                    value={newReqForm.estimatedBudget}
                    onChange={e => setNewReqForm({ ...newReqForm, estimatedBudget: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Área o Departamento Solicitante</label>
                  <input
                    type="text"
                    required
                    value={newReqForm.department}
                    onChange={e => setNewReqForm({ ...newReqForm, department: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Nombre del Solicitante</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Ing. Carlos Murillo"
                    value={newReqForm.requestedBy}
                    onChange={e => setNewReqForm({ ...newReqForm, requestedBy: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Proveedor Cotizado / Sugerido</label>
                <input
                  type="text"
                  placeholder="Ej: 3M Colombia / MSA Safety Solutions"
                  value={newReqForm.supplierProposed}
                  onChange={e => setNewReqForm({ ...newReqForm, supplierProposed: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Justificación Operacional</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Describa la necesidad y el destino operacional del bien o servicio..."
                  value={newReqForm.description}
                  onChange={e => setNewReqForm({ ...newReqForm, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Requisitos Técnicos de SST Exigidos (Un requisito por línea)
                </label>
                <textarea
                  rows={3}
                  placeholder="Ej: Certificación ANSI Z359.11-2021&#10;FDS en español con 16 secciones SGA&#10;Guarda de seguridad fija"
                  value={newReqForm.sstTechnicalRequirementsText}
                  onChange={e => setNewReqForm({ ...newReqForm, sstTechnicalRequirementsText: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-mono text-[11px]"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="font-bold text-slate-800 block">Validaciones Previas Requeridas:</span>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={newReqForm.requiresEppHomologation}
                      onChange={e => setNewReqForm({ ...newReqForm, requiresEppHomologation: e.target.checked })}
                    />
                    <span>Exige Homologación previa de EPP</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={newReqForm.requiresSafetyDataSheet}
                      onChange={e => setNewReqForm({ ...newReqForm, requiresSafetyDataSheet: e.target.checked })}
                    />
                    <span>Exige FDS SGA de 16 secciones</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={newReqForm.requiresMachineGuardsCheck}
                      onChange={e => setNewReqForm({ ...newReqForm, requiresMachineGuardsCheck: e.target.checked })}
                    />
                    <span>Inspección de guardas y paradas</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={newReqForm.requiresSpecialTraining}
                      onChange={e => setNewReqForm({ ...newReqForm, requiresSpecialTraining: e.target.checked })}
                    />
                    <span>Requiere capacitación a operadores</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsNewRequisitionModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold shadow"
              >
                Radicar Requisición SST
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: EMITIR CONCEPTO TÉCNICO DE SST */}
      {/* ============================================================== */}
      {selectedReqForConcept && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              evaluateProcurementConcept(
                selectedReqForConcept.id,
                conceptForm.concept,
                conceptForm.observations,
                conceptForm.evaluatorName
              );
              setSelectedReqForConcept(null);
            }}
            className="bg-white border border-slate-300 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-700" />
                <span>Emisión de Concepto Técnico de SST</span>
              </h3>
              <button
                type="button"
                onClick={() => setSelectedReqForConcept(null)}
                className="text-slate-500 hover:text-slate-800"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-mono text-[10px] text-teal-800 font-bold block">
                  {selectedReqForConcept.consecutive}
                </span>
                <h4 className="font-bold text-slate-900 mt-0.5">{selectedReqForConcept.title}</h4>
                <p className="text-[11px] text-slate-600 mt-1">{selectedReqForConcept.description}</p>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Decisión de Concepto Técnico SST</label>
                <select
                  value={conceptForm.concept}
                  onChange={e => setConceptForm({ ...conceptForm, concept: e.target.value as SstConceptStatus })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-bold"
                >
                  <option value="APROBADO">APROBADO (Cumple especificaciones técnicas de SST)</option>
                  <option value="APROBADO_CONDICIONADO">APROBADO CONDICIONADO (Requiere ajuste o capacitación previa)</option>
                  <option value="RECHAZADO">RECHAZADO (Introduce peligro grave / No cumple normas)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Dictamen Técnico y Observaciones Vinculantes
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Detalle el análisis técnico: verificación de normas ANSI/NTC, FDS SGA revisada, condiciones de entrega..."
                  value={conceptForm.observations}
                  onChange={e => setConceptForm({ ...conceptForm, observations: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Evaluador Responsable de SST</label>
                <input
                  type="text"
                  required
                  value={conceptForm.evaluatorName}
                  onChange={e => setConceptForm({ ...conceptForm, evaluatorName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedReqForConcept(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold shadow"
              >
                Firmar y Emitir Concepto
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: REGISTRAR INSPECCIÓN FÍSICA EN RECEPCIÓN DE BODEGA */}
      {/* ============================================================== */}
      {selectedReqForReception && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              verifyPhysicalReception(
                selectedReqForReception.id,
                receptionForm.status,
                receptionForm.notes
              );
              setSelectedReqForReception(null);
            }}
            className="bg-white border border-slate-300 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-700" />
                <span>Inspección Física en Recepción de Bodega</span>
              </h3>
              <button
                type="button"
                onClick={() => setSelectedReqForReception(null)}
                className="text-slate-500 hover:text-slate-800"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600">
                Verifique que los bienes físicos recibidos correspondan exactamente con la ficha técnica y orden de compra aprobada.
              </p>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Resultado de Inspección Física</label>
                <select
                  value={receptionForm.status}
                  onChange={e => setReceptionForm({ ...receptionForm, status: e.target.value as 'CONFORME' | 'NO_CONFORME' })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-bold"
                >
                  <option value="CONFORME">CONFORME (Lote completo, etiquetas intactas, manuales y certificados)</option>
                  <option value="NO_CONFORME">NO CONFORME (Defectos, falta de certificados o etiqueta SGA ilegible)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Notas de Recepción / Número de Lote</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Ej: Recibidas 6 unidades con serial verificado, fecha fabricación 2026..."
                  value={receptionForm.notes}
                  onChange={e => setReceptionForm({ ...receptionForm, notes: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedReqForReception(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold shadow"
              >
                Guardar Inspección
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: HOMOLOGAR NUEVO EPP */}
      {/* ============================================================== */}
      {isNewEppModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              addEppHomologation({
                code: newEppForm.code || `HOM-EPP-${String(procurementState.eppHomologations.length + 1).padStart(3, '0')}`,
                eppName: newEppForm.eppName,
                protectionArea: newEppForm.protectionArea,
                technicalNorm: newEppForm.technicalNorm,
                technicalSpecs: newEppForm.technicalSpecs,
                approvedBrands: newEppForm.approvedBrandsText.split(',').map(b => b.trim()).filter(b => b.length > 0),
                maximumLifespanMonths: Number(newEppForm.maximumLifespanMonths),
                inspectionFrequency: newEppForm.inspectionFrequency,
                hazardTarget: newEppForm.hazardTarget,
                status: 'HOMOLOGADO',
                lastReviewDate: new Date().toISOString().substring(0, 10)
              });
              setIsNewEppModalOpen(false);
            }}
            className="bg-white border border-slate-300 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <HardHat className="w-4 h-4 text-teal-700" />
                <span>Agregar EPP a la Matriz de Homologación</span>
              </h3>
              <button type="button" onClick={() => setIsNewEppModalOpen(false)} className="text-slate-500 hover:text-slate-800">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nombre Técnico del Elemento</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Guantes de Nitrilo Químico de Alta Resistencia..."
                  value={newEppForm.eppName}
                  onChange={e => setNewEppForm({ ...newEppForm, eppName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Zona Anatómica</label>
                  <select
                    value={newEppForm.protectionArea}
                    onChange={e => setNewEppForm({ ...newEppForm, protectionArea: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="CABEZA">Cabeza</option>
                    <option value="OJOS_ROSTRO">Ojos y Rostro</option>
                    <option value="AUDITIVA">Auditiva</option>
                    <option value="RESPIRATORIA">Respiratoria</option>
                    <option value="MANOS">Manos y Brazos</option>
                    <option value="PIES">Pies y Piernas</option>
                    <option value="ALTURAS_ANTICAIDAS">Alturas / Anticaídas</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Norma Técnica Certificada</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: ANSI Z87.1-2020 / EN 388"
                    value={newEppForm.technicalNorm}
                    onChange={e => setNewEppForm({ ...newEppForm, technicalNorm: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Especificaciones de Fabricación y Materiales</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Materiales, calibre, ensayos de laboratorio..."
                  value={newEppForm.technicalSpecs}
                  onChange={e => setNewEppForm({ ...newEppForm, technicalSpecs: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Marcas Homologadas (Separadas por coma)</label>
                  <input
                    type="text"
                    placeholder="Ej: 3M, Steelpro, MSA"
                    value={newEppForm.approvedBrandsText}
                    onChange={e => setNewEppForm({ ...newEppForm, approvedBrandsText: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Vida Útil Máxima (Meses)</label>
                  <input
                    type="number"
                    value={newEppForm.maximumLifespanMonths}
                    onChange={e => setNewEppForm({ ...newEppForm, maximumLifespanMonths: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Peligro que Mitiga</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Contacto con sustancias corrosivas y salpicaduras químicas"
                  value={newEppForm.hazardTarget}
                  onChange={e => setNewEppForm({ ...newEppForm, hazardTarget: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsNewEppModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold shadow"
              >
                Guardar en Homologación
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: REGISTRAR EMPRESA CONTRATISTA */}
      {/* ============================================================== */}
      {isNewContractorModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              addContractorCompany({
                nit: newContractorForm.nit,
                companyName: newContractorForm.companyName,
                legalRepresentative: newContractorForm.legalRepresentative,
                contactEmail: newContractorForm.contactEmail,
                contactPhone: newContractorForm.contactPhone,
                serviceCategory: newContractorForm.serviceCategory,
                activityDescription: newContractorForm.activityDescription,
                arlClass: newContractorForm.arlClass,
                status: 'ACTIVO',
                inductionDelivered: true,
                manualDeliveredAndSigned: true,
                rcePolicyNumber: newContractorForm.rcePolicyNumber || 'POL-PENDIENTE',
                rcePolicyExpiration: newContractorForm.rcePolicyExpiration || '2026-12-31',
                workers: [],
                lastSstAuditScore: 90,
                lastAuditDate: new Date().toISOString().substring(0, 10)
              });
              setIsNewContractorModalOpen(false);
            }}
            className="bg-white border border-slate-300 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Truck className="w-4 h-4 text-teal-700" />
                <span>Registrar Empresa Contratista (Estándar 2.7.1)</span>
              </h3>
              <button type="button" onClick={() => setIsNewContractorModalOpen(false)} className="text-slate-500 hover:text-slate-800">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Razón Social</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Montajes Industriales del Valle S.A.S."
                    value={newContractorForm.companyName}
                    onChange={e => setNewContractorForm({ ...newContractorForm, companyName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">NIT</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: 900.123.456-7"
                    value={newContractorForm.nit}
                    onChange={e => setNewContractorForm({ ...newContractorForm, nit: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Categoría del Servicio</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Mantenimiento Eléctrico y Redes"
                    value={newContractorForm.serviceCategory}
                    onChange={e => setNewContractorForm({ ...newContractorForm, serviceCategory: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Clase de Riesgo ARL</label>
                  <select
                    value={newContractorForm.arlClass}
                    onChange={e => setNewContractorForm({ ...newContractorForm, arlClass: e.target.value as ContractorRiskClass })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-bold"
                  >
                    <option value="CLASE_I">Clase I (Riesgo Mínimo)</option>
                    <option value="CLASE_II">Clase II (Riesgo Bajo)</option>
                    <option value="CLASE_III">Clase III (Riesgo Medio)</option>
                    <option value="CLASE_IV">Clase IV (Riesgo Alto)</option>
                    <option value="CLASE_V">Clase V (Riesgo Máximo / Obras, Alturas, Eléctrico)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Representante Legal</label>
                  <input
                    type="text"
                    required
                    value={newContractorForm.legalRepresentative}
                    onChange={e => setNewContractorForm({ ...newContractorForm, legalRepresentative: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Correo Electrónico</label>
                  <input
                    type="email"
                    required
                    value={newContractorForm.contactEmail}
                    onChange={e => setNewContractorForm({ ...newContractorForm, contactEmail: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Teléfono</label>
                  <input
                    type="text"
                    required
                    value={newContractorForm.contactPhone}
                    onChange={e => setNewContractorForm({ ...newContractorForm, contactPhone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Número de Póliza RCE</label>
                  <input
                    type="text"
                    placeholder="Ej: POL-SURA-99210"
                    value={newContractorForm.rcePolicyNumber}
                    onChange={e => setNewContractorForm({ ...newContractorForm, rcePolicyNumber: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-mono"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Vencimiento Póliza RCE</label>
                  <input
                    type="date"
                    value={newContractorForm.rcePolicyExpiration}
                    onChange={e => setNewContractorForm({ ...newContractorForm, rcePolicyExpiration: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Descripción de Actividades Contratadas</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Detalle de tareas a realizar en instalaciones..."
                  value={newContractorForm.activityDescription}
                  onChange={e => setNewContractorForm({ ...newContractorForm, activityDescription: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsNewContractorModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold shadow"
              >
                Guardar Contratista
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: REGISTRAR TRABAJADOR DE CONTRATISTA */}
      {/* ============================================================== */}
      {selectedContractorForWorker && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              addContractorWorker(selectedContractorForWorker.id, {
                fullName: newWorkerForm.fullName,
                documentType: newWorkerForm.documentType,
                documentNumber: newWorkerForm.documentNumber,
                jobTitle: newWorkerForm.jobTitle,
                epsName: newWorkerForm.epsName,
                afpName: newWorkerForm.afpName,
                arlName: newWorkerForm.arlName,
                arlRiskLevel: Number(newWorkerForm.arlRiskLevel),
                pilaVerificationStatus: newWorkerForm.pilaVerificationStatus,
                pilaLastPeriod: newWorkerForm.pilaLastPeriod,
                heightWorkCertified: newWorkerForm.heightWorkCertified,
                heightCertExpiration: newWorkerForm.heightWorkCertified ? newWorkerForm.heightCertExpiration : undefined,
                confinedSpaceCertified: newWorkerForm.confinedSpaceCertified,
                medicalFitnessStatus: newWorkerForm.medicalFitnessStatus,
                medicalExamExpirationDate: newWorkerForm.medicalExamExpirationDate,
                inductionDate: new Date().toISOString().substring(0, 10)
              });
              setSelectedContractorForWorker(null);
            }}
            className="bg-white border border-slate-300 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-teal-700" />
                <span>Registrar Operario para {selectedContractorForWorker.companyName}</span>
              </h3>
              <button type="button" onClick={() => setSelectedContractorForWorker(null)} className="text-slate-500 hover:text-slate-800">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">Nombre Completo del Trabajador</label>
                  <input
                    type="text"
                    required
                    value={newWorkerForm.fullName}
                    onChange={e => setNewWorkerForm({ ...newWorkerForm, fullName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Número Documento</label>
                  <input
                    type="text"
                    required
                    value={newWorkerForm.documentNumber}
                    onChange={e => setNewWorkerForm({ ...newWorkerForm, documentNumber: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Cargo u Oficio</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Técnico Electricista / Soldador"
                    value={newWorkerForm.jobTitle}
                    onChange={e => setNewWorkerForm({ ...newWorkerForm, jobTitle: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Estado Planilla PILA en Portería</label>
                  <select
                    value={newWorkerForm.pilaVerificationStatus}
                    onChange={e => setNewWorkerForm({ ...newWorkerForm, pilaVerificationStatus: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-bold"
                  >
                    <option value="VIGENTE">VIGENTE (Pago verificado)</option>
                    <option value="PENDIENTE">PENDIENTE (En validación)</option>
                    <option value="VENCIDO">VENCIDO (No permitir ingreso)</option>
                  </select>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="font-bold text-slate-800 block">Certificaciones de Seguridad Crítica:</span>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={newWorkerForm.heightWorkCertified}
                      onChange={e => setNewWorkerForm({ ...newWorkerForm, heightWorkCertified: e.target.checked })}
                    />
                    <span>Certificado Alturas Vigente (Res. 4272/21)</span>
                  </label>

                  {newWorkerForm.heightWorkCertified && (
                    <div>
                      <label className="text-[10px] text-slate-600 block mb-0.5">Vencimiento Curso Alturas</label>
                      <input
                        type="date"
                        value={newWorkerForm.heightCertExpiration}
                        onChange={e => setNewWorkerForm({ ...newWorkerForm, heightCertExpiration: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded p-1 font-mono text-[11px]"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Concepto Médico Ocupacional</label>
                  <select
                    value={newWorkerForm.medicalFitnessStatus}
                    onChange={e => setNewWorkerForm({ ...newWorkerForm, medicalFitnessStatus: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="APTO">APTO sin restricciones</option>
                    <option value="APTO_CON_RESTRICCIONES">APTO con restricciones</option>
                    <option value="PENDIENTE">PENDIENTE</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Vencimiento Examen Ocupacional</label>
                  <input
                    type="date"
                    value={newWorkerForm.medicalExamExpirationDate}
                    onChange={e => setNewWorkerForm({ ...newWorkerForm, medicalExamExpirationDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedContractorForWorker(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold shadow"
              >
                Guardar Operario
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: EMITIR PERMISO DE TRABAJO SEGURO (PTS) */}
      {/* ============================================================== */}
      {isNewPermitModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              const ctr = procurementState.contractors.find(c => c.id === newPermitForm.contractorId);
              createWorkPermit({
                contractorId: newPermitForm.contractorId,
                contractorName: ctr ? ctr.companyName : 'Contratista General',
                workType: newPermitForm.workType,
                location: newPermitForm.location,
                exactArea: newPermitForm.exactArea,
                startDate: newPermitForm.startDate || `${new Date().toISOString().substring(0, 10)} 08:00`,
                endDate: newPermitForm.endDate || `${new Date().toISOString().substring(0, 10)} 17:00`,
                executorWorkers: newPermitForm.executorWorkersText.split('\n').filter(w => w.trim().length > 0),
                safetyChecklist: [
                  { item: 'Inspección de pre-uso de EPP y equipos anticaídas sin cortes.', verified: true },
                  { item: 'Puntos de anclaje certificados con resistencia > 5.000 lbf verificados.', verified: true },
                  { item: 'Delimitación y señalización perimetral de la zona de caída inferior.', verified: true },
                  { item: 'Condiciones climáticas favorables (ausencia de lluvias o vientos fuertes).', verified: true },
                  { item: 'Plan de rescate disponible con personal brigadista alertado.', verified: true }
                ],
                rescuePlanAvailable: newPermitForm.rescuePlanAvailable,
                sstSupervisorName: newPermitForm.sstSupervisorName,
                status: 'VIGENTE'
              });
              setIsNewPermitModalOpen(false);
            }}
            className="bg-white border border-slate-300 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-600" />
                <span>Emitir Permiso de Trabajo Seguro (PTS)</span>
              </h3>
              <button type="button" onClick={() => setIsNewPermitModalOpen(false)} className="text-slate-500 hover:text-slate-800">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Empresa Contratista Ejecutora</label>
                  <select
                    value={newPermitForm.contractorId}
                    onChange={e => setNewPermitForm({ ...newPermitForm, contractorId: e.target.value })}
                    required
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-bold"
                  >
                    <option value="">Seleccione Contratista...</option>
                    {procurementState.contractors.map(c => (
                      <option key={c.id} value={c.id}>{c.companyName} ({c.arlClass})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tipo de Tarea Crítica</label>
                  <select
                    value={newPermitForm.workType}
                    onChange={e => setNewPermitForm({ ...newPermitForm, workType: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-bold"
                  >
                    <option value="ALTURAS">Trabajo en Alturas (&gt; 2.0 m)</option>
                    <option value="ENERGIA_PELIGROSA">Energías Peligrosas / RETIE / LOTO</option>
                    <option value="TRABAJO_EN_CALIENTE">Trabajo en Caliente (Soldadura/Corte)</option>
                    <option value="ESPACIOS_CONFINADOS">Espacios Confinados</option>
                    <option value="EXCAVACIONES">Excavaciones</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Área Específica de Trabajo</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Cubierta de Bodega Central / Subestación eléctrica"
                  value={newPermitForm.exactArea}
                  onChange={e => setNewPermitForm({ ...newPermitForm, exactArea: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Trabajadores Ejecutores Autorizados (Uno por línea)
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Ej: Alexander Morales Ospina (CC 94.512.809)"
                  value={newPermitForm.executorWorkersText}
                  onChange={e => setNewPermitForm({ ...newPermitForm, executorWorkersText: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Supervisor SST Autorizador</label>
                <input
                  type="text"
                  required
                  value={newPermitForm.sstSupervisorName}
                  onChange={e => setNewPermitForm({ ...newPermitForm, sstSupervisorName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsNewPermitModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold shadow"
              >
                Autorizar Permiso PTS
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: CERRAR PERMISO DE TRABAJO SEGURO */}
      {/* ============================================================== */}
      {selectedPermitForClose && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-300 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>Cierre y Entrega de Área PTS</span>
              </h3>
              <button type="button" onClick={() => setSelectedPermitForClose(null)} className="text-slate-500 hover:text-slate-800">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600">
                Al cerrar el permiso <strong>{selectedPermitForClose.consecutive}</strong> se certifica que el área quedó limpia, ordenada y libre de riesgos residuales.
              </p>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Observaciones de Cierre y Entrega de Área</label>
                <textarea
                  id="closing-remarks-textarea"
                  rows={3}
                  defaultValue="Labores culminadas satisfactoriamente. Zona despejada y limpia, sin herramientas pendientes."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedPermitForClose(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('closing-remarks-textarea') as HTMLTextAreaElement;
                  closeWorkPermit(selectedPermitForClose.id, el ? el.value : 'Área entregada conforme.');
                  setSelectedPermitForClose(null);
                }}
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow"
              >
                Confirmar Cierre de Permiso
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: NUEVA EVALUACIÓN DE DESEMPEÑO SST */}
      {/* ============================================================== */}
      {isNewEvaluationModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              const ctr = procurementState.contractors.find(c => c.id === newEvalForm.contractorId);
              const c1 = Number(newEvalForm.c1Score);
              const c2 = Number(newEvalForm.c2Score);
              const c3 = Number(newEvalForm.c3Score);
              const c4 = Number(newEvalForm.c4Score);
              const c5 = Number(newEvalForm.c5Score);
              const total = (c1 * 0.25) + (c2 * 0.20) + (c3 * 0.20) + (c4 * 0.20) + (c5 * 0.15);
              const rating = total >= 90 ? 'EXCELENTE' : total >= 80 ? 'SATISFACTORIO' : total >= 60 ? 'CONDICIONADO' : 'NO_CONFORME';

              addContractorEvaluation({
                contractorId: newEvalForm.contractorId,
                contractorName: ctr ? ctr.companyName : 'Contratista',
                evaluationDate: new Date().toISOString().substring(0, 10),
                evaluatedPeriod: newEvalForm.evaluatedPeriod,
                evaluatorName: newEvalForm.evaluatorName,
                evaluatorRole: newEvalForm.evaluatorRole,
                criteria: [
                  { criteriaId: 'c1', name: 'Afiliación y Pago PILA Oportuno', weight: 25, scoreAchieved: c1, notes: 'Cumplimiento de planillas' },
                  { criteriaId: 'c2', name: 'Dotación y Calidad de EPP Homologados', weight: 20, scoreAchieved: c2, notes: 'Uso de EPP certificados' },
                  { criteriaId: 'c3', name: 'Permisos de Trabajo y Reglas de Oro', weight: 20, scoreAchieved: c3, notes: 'Gestión de PTS' },
                  { criteriaId: 'c4', name: 'Índice de Accidentalidad', weight: 20, scoreAchieved: c4, notes: 'Cero accidentes' },
                  { criteriaId: 'c5', name: 'Inducción y Coordinación SST', weight: 15, scoreAchieved: c5, notes: 'Asistencia y soporte' }
                ],
                totalScore: total,
                rating,
                accidentsInPeriod: Number(newEvalForm.accidentsInPeriod),
                recommendations: newEvalForm.recommendations,
                requiresAcpm: total < 80,
                nextEvaluationDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10)
              });
              setIsNewEvaluationModalOpen(false);
            }}
            className="bg-white border border-slate-300 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-teal-700" />
                <span>Auditoría de Desempeño en SST a Contratista</span>
              </h3>
              <button type="button" onClick={() => setIsNewEvaluationModalOpen(false)} className="text-slate-500 hover:text-slate-800">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Empresa Contratista</label>
                  <select
                    value={newEvalForm.contractorId}
                    onChange={e => setNewEvalForm({ ...newEvalForm, contractorId: e.target.value })}
                    required
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-bold"
                  >
                    <option value="">Seleccionar Contratista...</option>
                    {procurementState.contractors.map(c => (
                      <option key={c.id} value={c.id}>{c.companyName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Periodo Evaluado</label>
                  <input
                    type="text"
                    required
                    value={newEvalForm.evaluatedPeriod}
                    onChange={e => setNewEvalForm({ ...newEvalForm, evaluatedPeriod: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              {/* 5 Criterios */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="font-bold text-slate-800 block">Calificación de Criterios (0 a 100):</span>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-700 flex-1">1. Afiliación y Pago PILA (25%):</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={newEvalForm.c1Score}
                      onChange={e => setNewEvalForm({ ...newEvalForm, c1Score: Number(e.target.value) })}
                      className="w-20 bg-white border border-slate-300 rounded p-1 font-mono text-center font-bold"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-700 flex-1">2. Dotación y EPP Homologados (20%):</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={newEvalForm.c2Score}
                      onChange={e => setNewEvalForm({ ...newEvalForm, c2Score: Number(e.target.value) })}
                      className="w-20 bg-white border border-slate-300 rounded p-1 font-mono text-center font-bold"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-700 flex-1">3. Permisos de Alto Riesgo PTS (20%):</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={newEvalForm.c3Score}
                      onChange={e => setNewEvalForm({ ...newEvalForm, c3Score: Number(e.target.value) })}
                      className="w-20 bg-white border border-slate-300 rounded p-1 font-mono text-center font-bold"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-700 flex-1">4. Accidentalidad e Incidentes (20%):</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={newEvalForm.c4Score}
                      onChange={e => setNewEvalForm({ ...newEvalForm, c4Score: Number(e.target.value) })}
                      className="w-20 bg-white border border-slate-300 rounded p-1 font-mono text-center font-bold"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-700 flex-1">5. Inducción y Coordinación (15%):</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={newEvalForm.c5Score}
                      onChange={e => setNewEvalForm({ ...newEvalForm, c5Score: Number(e.target.value) })}
                      className="w-20 bg-white border border-slate-300 rounded p-1 font-mono text-center font-bold"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Recomendaciones y Plan de Mejora</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Detalle los hallazgos y compromisos..."
                  value={newEvalForm.recommendations}
                  onChange={e => setNewEvalForm({ ...newEvalForm, recommendations: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsNewEvaluationModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold shadow"
              >
                Registrar Auditoría
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: GENERAR ACPM DESDE EVALUACIÓN */}
      {/* ============================================================== */}
      {selectedEvalForAcpm && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              generateAcpmFromContractorEvaluation(
                selectedEvalForAcpm.id,
                acpmForm.correctiveAction,
                acpmForm.responsibleName,
                acpmForm.dueDate
              );
              setSelectedEvalForAcpm(null);
            }}
            className="bg-white border border-slate-300 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-orange-600" />
                <span>Generar Acción Correctiva (ACPM) para {selectedEvalForAcpm.contractorName}</span>
              </h3>
              <button type="button" onClick={() => setSelectedEvalForAcpm(null)} className="text-slate-500 hover:text-slate-800">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600">
                La auditoría obtuvo <strong>{selectedEvalForAcpm.totalScore.toFixed(1)}/100 ({selectedEvalForAcpm.rating})</strong>.
                Se requiere formular un plan de acción correctivo articulado con la Matriz Central de ACPM.
              </p>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Acción Correctiva Obligatoria</label>
                <textarea
                  rows={3}
                  required
                  value={acpmForm.correctiveAction}
                  onChange={e => setAcpmForm({ ...acpmForm, correctiveAction: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Responsable del Seguimiento</label>
                  <input
                    type="text"
                    required
                    value={acpmForm.responsibleName}
                    onChange={e => setAcpmForm({ ...acpmForm, responsibleName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha Límite de Cierre</label>
                  <input
                    type="date"
                    required
                    value={acpmForm.dueDate}
                    onChange={e => setAcpmForm({ ...acpmForm, dueDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedEvalForAcpm(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold shadow"
              >
                Crear y Vincular ACPM
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
