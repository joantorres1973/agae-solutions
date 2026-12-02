'use client';
import { authHeaders } from '@/lib/auth-token';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  ShoppingBag,
  HardHat,
  FlaskConical,
  FileCheck,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Search,
  Plus,
  ArrowRight,
  Building2,
  Users,
  ShieldAlert,
  FileText,
  X,
  Mail,
  AlertCircle,
  Send,
  Truck,
  Sparkles,
  BarChart3
} from 'lucide-react';
import {
  ProcurementRequisition,
  EppHomologationItem,
  ChemicalProductEvaluation,
  ContractorCompany,
  HighRiskWorkPermit,
  ContractorPerformanceEvaluation,
  ProcurementCategory,
  ContractorRiskClass,
  RequisitionLifecycleStatus,
  RequisitionPriority,
  ThirdPartyType
} from '@/types/procurement';
import { buildDynamicCriteriaForThirdParty } from '@/lib/procurement-mock';
import { printRequisitionTicketPdf, generateRequisitionTicketPdfBase64 } from './procurementPdfHelpers';
import { ProcurementProcedureTab } from './ProcurementProcedureTab';
import { ThirdPartyDynamicEvalModal } from './ThirdPartyDynamicEvalModal';
import { ProcurementFollowUpTab } from './ProcurementFollowUpTab';
import { ProcurementQuickCatalogDrawers } from './ProcurementQuickCatalogDrawers';

type MainModuleTab = 'PROCEDURE' | 'REQUISITIONS' | 'CONTRACTORS' | 'FOLLOWUP';

interface ProcurementContractorsModuleProps {
  initialSubTab?:
    | 'PROCEDURE'
    | 'REQUISITIONS'
    | 'CONTRACTORS'
    | 'FOLLOWUP'
    | 'DASHBOARD'
    | 'HOMOLOGATION'
    | 'WORK_PERMITS'
    | 'EVALUATIONS';
  onNavigateToTab?: (tab: string) => void;
}

export const ProcurementContractorsModule: React.FC<ProcurementContractorsModuleProps> = ({
  initialSubTab = 'REQUISITIONS',
  onNavigateToTab
}) => {
  const {
    organization,
    characterization,
    procurementState,
    addProcurementRequisition,
    updateProcurementRequisition,
    verifyPhysicalReception,
    addEppHomologation,
    addChemicalEvaluation,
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

  const { user } = useAuth();

  const {
    activeWorkers,
    defaultSstLeader,
    defaultSstLeaderNameOnly,
    defaultLegalRep,
    sanitizeResponsible
  } = useMasterWorkerDefaults();

  const mapInitialTab = (tab: ProcurementContractorsModuleProps['initialSubTab']): MainModuleTab => {
    if (tab === 'PROCEDURE') return 'PROCEDURE';
    if (tab === 'CONTRACTORS' || tab === 'WORK_PERMITS') return 'CONTRACTORS';
    if (tab === 'FOLLOWUP' || tab === 'EVALUATIONS') return 'FOLLOWUP';
    return 'REQUISITIONS';
  };

  const [activeTab, setActiveTab] = useState<MainModuleTab>(mapInitialTab(initialSubTab));
  const [activeQuickPanel, setActiveQuickPanel] = useState<'NONE' | 'EPP' | 'CHEMICALS' | 'PERMITS'>('NONE');

  React.useEffect(() => {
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
        if (
          data.code === 'PR-SGSST-PRO-004' ||
          data.code === 'PR-SGSST-ADQ-001' ||
          (data.sstSub === 'PROCUREMENT' && data.subView === 'PROCEDURE')
        ) {
          setActiveTab('PROCEDURE');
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

  // Filtros Pestaña 2 (Requisiciones SST)
  const [reqSearch, setReqSearch] = useState('');
  const [reqStatusFilter, setReqStatusFilter] = useState<'ALL' | RequisitionLifecycleStatus>('ALL');
  const [reqPriorityFilter, setReqPriorityFilter] = useState<'ALL' | RequisitionPriority>('ALL');

  // Filtros Pestaña 3 (Proveedores y Contratistas)
  const [tpSearch, setTpSearch] = useState('');
  const [tpTypeFilter, setTpTypeFilter] = useState<'ALL' | ThirdPartyType>('ALL');
  const [tpResultFilter, setTpResultFilter] = useState<string>('ALL');

  // Modales Pestaña 2 (Requisiciones SST)
  const [isRequisitionModalOpen, setIsRequisitionModalOpen] = useState(false);
  const [editingRequisition, setEditingRequisition] = useState<ProcurementRequisition | null>(null);
  const [selectedReqForDelivery, setSelectedReqForDelivery] = useState<ProcurementRequisition | null>(null);
  const [selectedReqForEmail, setSelectedReqForEmail] = useState<ProcurementRequisition | null>(null);

  // Modales Pestaña 3 (Proveedores y Contratistas)
  const [isThirdPartyModalOpen, setIsThirdPartyModalOpen] = useState(false);
  const [selectedContractorForDynamicEval, setSelectedContractorForDynamicEval] =
    useState<ContractorCompany | null>(null);
  const [selectedContractorForWorker, setSelectedContractorForWorker] = useState<ContractorCompany | null>(null);

  // Modales Catálogos Rápidos y Seguimiento
  const [isNewEppModalOpen, setIsNewEppModalOpen] = useState(false);
  const [isNewChemicalModalOpen, setIsNewChemicalModalOpen] = useState(false);
  const [isNewPermitModalOpen, setIsNewPermitModalOpen] = useState(false);
  const [selectedPermitForClose, setSelectedPermitForClose] = useState<HighRiskWorkPermit | null>(null);
  const [isNewEvaluationModalOpen, setIsNewEvaluationModalOpen] = useState(false);
  const [selectedEvalForAcpm, setSelectedEvalForAcpm] = useState<ContractorPerformanceEvaluation | null>(null);

  // Áreas organizacionales dinámicas desde configuración de la empresa
  const companyDepartments: string[] = useMemo(() => {
    const base =
      organization?.areas && organization.areas.length > 0
        ? organization.areas
        : [
            'Operaciones y Logística',
            'Mantenimiento e Infraestructura',
            'Producción / Planta',
            'Almacén y Bodega',
            'Administrativa',
            'Dirección HSEQ / SST'
          ];
    return Array.from(new Set(base));
  }, [organization?.areas]);

  // Próximo consecutivo automático de Requisición SST
  const nextRequisitionConsecutive = useMemo(() => {
    const nextNum = procurementState.requisitions.length + 1;
    return `REQ-SST-2026-${String(nextNum).padStart(3, '0')}`;
  }, [procurementState.requisitions.length]);

  // Estado del formulario de Requisición SST (sin campos comerciales/contables/presupuestos)
  const [reqForm, setReqForm] = useState({
    requestDate: new Date().toISOString().substring(0, 10),
    department: companyDepartments[0] || 'Operaciones y Logística',
    requestedBy: '',
    title: '',
    category: 'EPP' as ProcurementCategory,
    quantity: '1 unidad',
    description: '',
    sstTechnicalRequirementsText:
      'Certificado de conformidad vigente bajo norma técnica aplicable (ANSI / NTC / ISO).\nFicha técnica e instrucciones de seguridad en español.',
    priority: 'MEDIA' as RequisitionPriority,
    responsibleSst: defaultSstLeader || 'Responsable SG-SST',
    generalObservations: '',
    requestStatus: 'SOLICITADO' as RequisitionLifecycleStatus,
    deliveryDate: '',
    deliveryNotes: ''
  });

  // Estado para actualizar estado / registrar entrega de una Requisición
  const [deliveryModalForm, setDeliveryModalForm] = useState({
    requestStatus: 'ENTREGADO' as RequisitionLifecycleStatus,
    deliveryDate: new Date().toISOString().substring(0, 10),
    deliveryNotes: ''
  });

  // Estado para envío de Ticket por correo a Compras con trazabilidad al correo de quien lleva el sistema
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailModalForm, setEmailModalForm] = useState({
    toEmail: '',
    toName: '',
    systemTraceEmail: '',
    systemTraceName: '',
    requesterCopyEmail: '',
    subject: '',
    message: ''
  });

  // Estado de formulario de Registro Único de Tercero (Proveedor de bienes, Proveedor de servicios, Contratista)
  const [thirdPartyForm, setThirdPartyForm] = useState({
    companyName: '',
    nit: '',
    legalRepresentative: '',
    contactEmail: '',
    contactPhone: '',
    thirdPartyType: 'CONTRATISTA' as ThirdPartyType,
    serviceCategory: '',
    activityDescription: '',
    entersFacilities: true,
    hasWorkersOnSite: true,
    performsHighRiskTasks: false,
    arlClass: 'CLASE_III' as ContractorRiskClass
  });

  // Formularios auxiliares existentes (Trabajador PILA, EPP, Químico, Permiso PTS, Evaluación periódica, ACPM)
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
    heightCertExpiration: '2026-11-30',
    confinedSpaceCertified: false,
    medicalFitnessStatus: 'APTO' as 'APTO' | 'APTO_CON_RESTRICCIONES' | 'PENDIENTE',
    medicalExamExpirationDate: '2026-11-30'
  });

  const [newEppForm, setNewEppForm] = useState({
    code: `HOM-EPP-00${procurementState.eppHomologations.length + 1}`,
    eppName: '',
    protectionArea: 'CABEZA' as EppHomologationItem['protectionArea'],
    technicalNorm: 'ANSI Z89.1 / NTC 1523',
    technicalSpecs: '',
    approvedBrandsText: '3M, MSA, Steelpro',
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
    requiredEppText: 'Guantes de nitrilo, Gafas de seguridad ANSI Z87.1',
    firstAidKeyMeasure: ''
  });

  const [newPermitForm, setNewPermitForm] = useState({
    contractorId: procurementState.contractors[0]?.id || '',
    workType: 'ALTURAS' as HighRiskWorkPermit['workType'],
    location: 'Sede Principal',
    exactArea: '',
    startDate: new Date().toISOString().substring(0, 10) + ' 08:00',
    endDate: new Date().toISOString().substring(0, 10) + ' 17:00',
    executorWorkersText: '',
    rescuePlanAvailable: true,
    sstSupervisorName: defaultSstLeaderNameOnly || 'Responsable SG-SST'
  });

  const [permitCloseRemarks, setPermitCloseRemarks] = useState(
    'Trabajo finalizado sin incidentes, área limpia y equipos desenergizados/asegurados.'
  );

  const [newEvalForm, setNewEvalForm] = useState({
    contractorId: procurementState.contractors[0]?.id || '',
    evaluatedPeriod: 'Semestre Actual 2026',
    evaluatorName: defaultSstLeaderNameOnly || 'Responsable SG-SST',
    evaluatorRole: 'Responsable SG-SST',
    accidentsInPeriod: 0,
    recommendations: '',
    c1Score: 95,
    c2Score: 90,
    c3Score: 90,
    c4Score: 100,
    c5Score: 85
  });

  const [acpmForm, setAcpmForm] = useState({
    correctiveAction: '',
    responsibleName: defaultSstLeaderNameOnly || 'Responsable SG-SST',
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10)
  });

  // Helper para obtener el estado normalizado de una requisición
  const getReqLifecycleStatus = (req: ProcurementRequisition): RequisitionLifecycleStatus => {
    if (req.requestStatus) return req.requestStatus;
    if (req.physicalVerificationStatus === 'CONFORME') return 'ENTREGADO';
    if (req.sstConcept === 'RECHAZADO') return 'CANCELADO';
    if (req.sentToPurchasesAt) return 'EN_GESTION';
    return 'SOLICITADO';
  };

  // Indicadores de Pestaña 2 (Requisiciones SST)
  const reqMetrics = useMemo(() => {
    const all = procurementState.requisitions;
    const solicitadas = all.filter(r => getReqLifecycleStatus(r) === 'SOLICITADO').length;
    const enGestion = all.filter(r => getReqLifecycleStatus(r) === 'EN_GESTION').length;
    const entregadas = all.filter(r => getReqLifecycleStatus(r) === 'ENTREGADO').length;
    const canceladas = all.filter(r => getReqLifecycleStatus(r) === 'CANCELADO').length;
    return { total: all.length, solicitadas, enGestion, entregadas, canceladas };
  }, [procurementState.requisitions]);

  // Requisiciones filtradas
  const filteredRequisitions = useMemo(() => {
    return procurementState.requisitions.filter(req => {
      const status = getReqLifecycleStatus(req);
      const priority = req.priority || 'MEDIA';
      const q = reqSearch.toLowerCase();
      const matchesSearch =
        (req.consecutive || '').toLowerCase().includes(q) ||
        (req.title || '').toLowerCase().includes(q) ||
        (req.department || '').toLowerCase().includes(q) ||
        (req.requestedBy || '').toLowerCase().includes(q);
      const matchesStatus = reqStatusFilter === 'ALL' || status === reqStatusFilter;
      const matchesPriority = reqPriorityFilter === 'ALL' || priority === reqPriorityFilter;
      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [procurementState.requisitions, reqSearch, reqStatusFilter, reqPriorityFilter]);

  // Terceros filtrados (Pestaña 3)
  const filteredThirdParties = useMemo(() => {
    return procurementState.contractors.filter(c => {
      const tType = c.thirdPartyType || 'CONTRATISTA';
      const evalRes = c.evaluationResult || 'APROBADO';
      const q = tpSearch.toLowerCase();
      const matchesSearch =
        (c.companyName || '').toLowerCase().includes(q) ||
        (c.nit || '').toLowerCase().includes(q) ||
        (c.serviceCategory || '').toLowerCase().includes(q) ||
        (c.legalRepresentative || '').toLowerCase().includes(q);
      const matchesType = tpTypeFilter === 'ALL' || tType === tpTypeFilter;
      const matchesResult = tpResultFilter === 'ALL' || evalRes === tpResultFilter;
      return matchesSearch && matchesType && matchesResult;
    });
  }, [procurementState.contractors, tpSearch, tpTypeFilter, tpResultFilter]);

  // Sugerir especificaciones técnicas SST según categoría seleccionada
  const applyCategorySpecsPreset = (category: ProcurementCategory) => {
    const presets: Partial<Record<ProcurementCategory, string>> = {
      EPP: 'Certificación vigente bajo norma técnica aplicable (ANSI / NTC / ISO / NIOSH).\nFicha técnica y manual de uso y mantenimiento en español.\nTrazabilidad de lote y garantía del fabricante.',
      MAQUINARIA_EQUIPOS:
        'Guardas de protección físicas en partes móviles y parada de emergencia tipo hongo.\nManual de operación y seguridad en español.\nNivel de emisión de ruido inferior a 85 dBA.',
      SUSTANCIAS_QUIMICAS:
        'Ficha de Datos de Seguridad (FDS) vigente en español con las 16 secciones SGA (Decreto 1496 de 2018).\nEnvase rotulado conforme al Sistema Globalmente Armonizado (SGA) con pictogramas.',
      SERVICIOS_CRITICOS:
        'Personal con afiliación vigente a Seguridad Social Integral (Planilla PILA) en el nivel de riesgo ARL correspondiente.\nCertificados de competencia vigentes (Alturas Res. 4272/2021, Espacios Confinados Res. 0491/2020 o CONTE).\nUso de EPP certificados y cumplimiento del Manual de Contratistas.',
      DOTACION:
        'Confección ergonómica, materiales transpirables y cumplimiento de normas técnicas de seguridad según el puesto de trabajo.',
      INFRAESTRUCTURA:
        'Materiales antideslizantes / ignífugos certificados, cumplimiento de RETIE / RETILAP y condiciones seguras de instalación.'
    };
    setReqForm(prev => ({
      ...prev,
      category,
      sstTechnicalRequirementsText:
        presets[category] ||
        'Certificación vigente bajo norma técnica aplicable y cumplimiento de requisitos de seguridad SST.'
    }));
  };

  // Abrir modal para crear nueva requisición SST
  const handleOpenNewRequisition = () => {
    setEditingRequisition(null);
    setReqForm({
      requestDate: new Date().toISOString().substring(0, 10),
      department: companyDepartments[0] || 'Operaciones y Logística',
      requestedBy: '',
      title: '',
      category: 'EPP',
      quantity: '1 unidad',
      description: '',
      sstTechnicalRequirementsText:
        'Certificación vigente bajo norma técnica aplicable (ANSI / NTC / ISO / NIOSH).\nFicha técnica y manual de uso en español.',
      priority: 'MEDIA',
      responsibleSst: defaultSstLeader || 'Responsable SG-SST',
      generalObservations: '',
      requestStatus: 'SOLICITADO',
      deliveryDate: '',
      deliveryNotes: ''
    });
    setIsRequisitionModalOpen(true);
  };

  // Abrir modal para editar una requisición existente
  const handleOpenEditRequisition = (req: ProcurementRequisition) => {
    setEditingRequisition(req);
    setReqForm({
      requestDate: req.requestDate,
      department: req.department,
      requestedBy: req.requestedBy,
      title: req.title,
      category: req.category,
      quantity: req.quantity || '1 unidad',
      description: req.description,
      sstTechnicalRequirementsText: (req.sstTechnicalRequirements || []).join('\n'),
      priority: req.priority || 'MEDIA',
      responsibleSst: req.responsibleSst || req.sstEvaluatorName || defaultSstLeader || 'Responsable SG-SST',
      generalObservations: req.generalObservations || req.sstConceptObservations || '',
      requestStatus: getReqLifecycleStatus(req),
      deliveryDate: req.deliveryDate || req.physicalVerificationDate || '',
      deliveryNotes: req.deliveryNotes || req.physicalVerificationNotes || ''
    });
    setIsRequisitionModalOpen(true);
  };

  // Guardar requisición SST (nueva o editada)
  const handleSaveRequisition = (e: React.FormEvent) => {
    e.preventDefault();
    const specs = reqForm.sstTechnicalRequirementsText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);

    const effectiveStatus: RequisitionLifecycleStatus = editingRequisition
      ? reqForm.requestStatus
      : 'SOLICITADO';
    const isDelivered = effectiveStatus === 'ENTREGADO';
    const isCancelled = effectiveStatus === 'CANCELADO';

    if (editingRequisition) {
      updateProcurementRequisition(editingRequisition.id, {
        requestDate: reqForm.requestDate,
        department: reqForm.department,
        requestedBy: reqForm.requestedBy,
        title: reqForm.title,
        category: reqForm.category,
        quantity: reqForm.quantity,
        description: reqForm.description,
        sstTechnicalRequirements: specs,
        priority: reqForm.priority,
        responsibleSst: reqForm.responsibleSst,
        generalObservations: reqForm.generalObservations,
        requestStatus: effectiveStatus,
        deliveryDate: isDelivered ? reqForm.deliveryDate || new Date().toISOString().substring(0, 10) : undefined,
        deliveryNotes: isDelivered ? reqForm.deliveryNotes : undefined,
        sstConcept: isCancelled ? 'RECHAZADO' : 'APROBADO',
        physicalVerificationStatus: isDelivered ? 'CONFORME' : 'PENDIENTE',
        physicalVerificationDate: isDelivered
          ? reqForm.deliveryDate || new Date().toISOString().substring(0, 10)
          : undefined,
        physicalVerificationNotes: isDelivered ? reqForm.deliveryNotes : undefined
      });
      showNotification(`Requisición ${editingRequisition.consecutive} actualizada correctamente`, 'success');
    } else {
      addProcurementRequisition({
        requestDate: reqForm.requestDate,
        department: reqForm.department,
        requestedBy: reqForm.requestedBy,
        title: reqForm.title,
        category: reqForm.category,
        quantity: reqForm.quantity,
        description: reqForm.description,
        sstTechnicalRequirements: specs,
        priority: reqForm.priority,
        responsibleSst: reqForm.responsibleSst,
        generalObservations: reqForm.generalObservations,
        requestStatus: 'SOLICITADO',
        deliveryDate: undefined,
        deliveryNotes: undefined,
        requiresSafetyDataSheet: reqForm.category === 'SUSTANCIAS_QUIMICAS',
        requiresEppHomologation: reqForm.category === 'EPP',
        requiresMachineGuardsCheck: reqForm.category === 'MAQUINARIA_EQUIPOS',
        requiresNoiseVibrationCheck: reqForm.category === 'MAQUINARIA_EQUIPOS',
        requiresSpecialTraining: false,
        sstConcept: 'APROBADO',
        sstEvaluatorName: reqForm.responsibleSst,
        sstConceptObservations: reqForm.generalObservations,
        physicalVerificationStatus: 'PENDIENTE',
        physicalVerificationDate: undefined,
        physicalVerificationNotes: undefined
      });
    }
    setIsRequisitionModalOpen(false);
  };

  // Abrir modal para actualizar estado / registrar entrega
  const handleOpenDeliveryModal = (req: ProcurementRequisition) => {
    setSelectedReqForDelivery(req);
    setDeliveryModalForm({
      requestStatus: getReqLifecycleStatus(req),
      deliveryDate: req.deliveryDate || new Date().toISOString().substring(0, 10),
      deliveryNotes: req.deliveryNotes || req.physicalVerificationNotes || ''
    });
  };

  const handleSaveDeliveryStatus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReqForDelivery) return;
    const isDelivered = deliveryModalForm.requestStatus === 'ENTREGADO';
    updateProcurementRequisition(selectedReqForDelivery.id, {
      requestStatus: deliveryModalForm.requestStatus,
      deliveryDate: isDelivered ? deliveryModalForm.deliveryDate : selectedReqForDelivery.deliveryDate,
      deliveryNotes: deliveryModalForm.deliveryNotes,
      sstConcept: deliveryModalForm.requestStatus === 'CANCELADO' ? 'RECHAZADO' : 'APROBADO',
      physicalVerificationStatus: isDelivered ? 'CONFORME' : 'PENDIENTE',
      physicalVerificationDate: isDelivered ? deliveryModalForm.deliveryDate : undefined,
      physicalVerificationNotes: deliveryModalForm.deliveryNotes
    });
    if (isDelivered) {
      verifyPhysicalReception(
        selectedReqForDelivery.id,
        'CONFORME',
        `${deliveryModalForm.deliveryNotes || 'Entrega recibida conforme por SST'} (Fecha: ${deliveryModalForm.deliveryDate})`
      );
    } else {
      showNotification(
        `Estado de requisición ${selectedReqForDelivery.consecutive} actualizado a ${deliveryModalForm.requestStatus}`,
        'success'
      );
    }
    setSelectedReqForDelivery(null);
  };

  // Preparar envío de Ticket por correo a Compras vinculado al correo del responsable del sistema y al destinatario
  const handleOpenEmailModal = (req: ProcurementRequisition) => {
    setSelectedReqForEmail(req);
    const cleanResponsibleSst = sanitizeResponsible(
      req.responsibleSst || req.sstEvaluatorName,
      defaultSstLeader || 'Responsable SG-SST'
    );
    const cleanRequestedBy = sanitizeResponsible(req.requestedBy, req.requestedBy || 'Solicitante');

    const isRealDeliverableEmail = (em?: string): boolean => {
      if (!em) return false;
      const trimmed = em.trim().toLowerCase();
      if (!trimmed.includes('@')) return false;
      return !/@(starkinggroup|empresa|ejemplo|test|translogistica|constructora|industria)\./i.test(trimmed);
    };

    // 1. Resolver el correo y nombre de quien lleva el sistema (Responsable SG-SST / Administrador) para la trazabilidad
    const sstWorker =
      activeWorkers.find(w => {
        const fullName = `${w.firstName || ''} ${w.lastName || ''}`.trim().toLowerCase();
        return fullName && cleanResponsibleSst.toLowerCase().includes(fullName);
      }) ||
      activeWorkers.find(w => w.sstRoleCategory === 'RESPONSABLE_SST' && isRealDeliverableEmail(w.email)) ||
      activeWorkers.find(
        w =>
          /sst|hseq|seguridad y salud|salud ocupacional|siso/i.test(`${w.position || ''} ${w.sstRoleTitle || ''}`) &&
          isRealDeliverableEmail(w.email)
      );

    const savedTraceEmail =
      typeof window !== 'undefined' ? localStorage.getItem('agae_procurement_system_trace_email') || '' : '';
    const savedTraceName =
      typeof window !== 'undefined' ? localStorage.getItem('agae_procurement_system_trace_name') || '' : '';

    const candidateTraceEmails = [
      req.systemTraceEmail,
      sstWorker?.email,
      savedTraceEmail,
      user?.email,
      characterization?.identification?.emailContacto,
      activeWorkers.find(w => isRealDeliverableEmail(w.email))?.email
    ];
    const resolvedSystemTraceEmail =
      candidateTraceEmails.find(em => isRealDeliverableEmail(em))?.trim() || '';

    const resolvedSystemTraceName =
      req.systemTraceName ||
      (sstWorker ? `${sstWorker.firstName} ${sstWorker.lastName} (${sstWorker.position || 'Responsable SG-SST'})` : '') ||
      savedTraceName ||
      cleanResponsibleSst ||
      user?.nombre ||
      defaultSstLeader ||
      'Responsable del Sistema SG-SST';

    // 2. Resolver el correo y nombre de la persona a la que se le va a enviar (Destinatario / Compras)
    const savedRecipientEmail =
      typeof window !== 'undefined' ? localStorage.getItem('agae_procurement_recipient_email') || '' : '';
    const savedRecipientName =
      typeof window !== 'undefined' ? localStorage.getItem('agae_procurement_recipient_name') || '' : '';

    const purchasingWorker =
      activeWorkers.find(
        w =>
          /compra|adquisici|almac[eé]n|suministro|abastecimiento|administrativ|financier|gerente|log[ií]stic/i.test(
            `${w.position || ''} ${w.area || ''}`
          ) && isRealDeliverableEmail(w.email)
      ) || activeWorkers.find(w => isRealDeliverableEmail(w.email));

    const candidateToEmails = [req.purchasesEmail, savedRecipientEmail, purchasingWorker?.email, user?.email];
    const resolvedToEmail = candidateToEmails.find(em => isRealDeliverableEmail(em))?.trim() || '';

    const resolvedToName =
      req.purchasesRecipientName ||
      savedRecipientName ||
      (purchasingWorker
        ? `${purchasingWorker.firstName} ${purchasingWorker.lastName} (${purchasingWorker.position || purchasingWorker.area || 'Compras'})`
        : 'Área de Compras y Adquisiciones');

    // 3. Resolver correo del solicitante en la base de trabajadores (o usuario de sesión)
    const requesterWorker = activeWorkers.find(w => {
      const fullName = `${w.firstName || ''} ${w.lastName || ''}`.trim().toLowerCase();
      const firstOnly = (w.firstName || '').trim().toLowerCase();
      const emailPrefix = (w.email || '').split('@')[0].trim().toLowerCase();
      const q = (req.requestedBy || '').trim().toLowerCase();
      return (
        q &&
        (fullName === q ||
          fullName.includes(q) ||
          (firstOnly.length >= 3 && firstOnly === q) ||
          (emailPrefix.length >= 3 && emailPrefix.includes(q)))
      );
    });
    const resolvedRequesterEmail =
      (isRealDeliverableEmail(requesterWorker?.email) ? requesterWorker!.email!.trim() : '') ||
      (isRealDeliverableEmail(user?.email) &&
      (req.requestedBy || '').trim().toLowerCase() &&
      ((user?.nombre || '').toLowerCase().includes((req.requestedBy || '').trim().toLowerCase()) ||
        (user?.usuario || '').toLowerCase().includes((req.requestedBy || '').trim().toLowerCase()))
        ? user!.email!.trim()
        : '');

    const specsText = (req.sstTechnicalRequirements || []).map(s => `- ${s}`).join('\n');
    setEmailModalForm({
      toEmail: resolvedToEmail,
      toName: resolvedToName,
      systemTraceEmail: resolvedSystemTraceEmail,
      systemTraceName: resolvedSystemTraceName,
      requesterCopyEmail: resolvedRequesterEmail,
      subject: `[Ticket SST ${req.consecutive}] Solicitud de Adquisición SST: ${req.title}`,
      message: `Cordial saludo ${resolvedToName},\n\nAdjunto remitimos en formato PDF el Ticket Oficial de Requisición SST ${req.consecutive} validado por Seguridad y Salud en el Trabajo:\n\n• Consecutivo: ${req.consecutive}\n• Fecha de solicitud: ${req.requestDate}\n• Área solicitante: ${req.department}\n• Solicitante: ${cleanRequestedBy}\n• Elemento / equipo / servicio requerido: ${req.title}\n• Cantidad: ${req.quantity || '1 lote'}\n• Prioridad: ${req.priority || 'MEDIA'}\n• Justificación: ${req.description}\n\nEspecificaciones técnicas SST obligatorias:\n${specsText}\n\nResponsable del Sistema / SG-SST: ${resolvedSystemTraceName}${resolvedSystemTraceEmail ? ` (${resolvedSystemTraceEmail})` : ''}`
    });
  };

  const handleSendTicketEmailToPurchasing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReqForEmail) return;

    const toEmailClean = emailModalForm.toEmail.trim();
    const rawTraceEmail = emailModalForm.systemTraceEmail.trim();
    const traceEmailClean =
      rawTraceEmail && rawTraceEmail.includes('@') ? rawTraceEmail : toEmailClean;

    if (!toEmailClean || !toEmailClean.includes('@')) {
      showNotification('Ingresa el correo electrónico al que deseas enviar el Ticket.', 'warning');
      return;
    }

    setIsSendingEmail(true);
    const nowStamp = new Date().toISOString().replace('T', ' ').substring(0, 19);

    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('agae_procurement_recipient_email', toEmailClean);
        localStorage.setItem('agae_procurement_recipient_name', emailModalForm.toName.trim());
        if (rawTraceEmail && rawTraceEmail.includes('@')) {
          localStorage.setItem('agae_procurement_system_trace_email', rawTraceEmail);
        }
        localStorage.setItem('agae_procurement_system_trace_name', emailModalForm.systemTraceName.trim());
      }

      // Generar automáticamente el archivo PDF oficial del Ticket (con logo y especificaciones SST)
      let pdfBase64 = '';
      let pdfNombre = `Ticket_${selectedReqForEmail.consecutive}.pdf`;
      try {
        const generatedPdf = generateRequisitionTicketPdfBase64(
          selectedReqForEmail,
          {
            name: organization?.name,
            nit: organization?.nit,
            logoUrl: organization?.logoUrl
          },
          {
            toEmail: toEmailClean,
            toName: emailModalForm.toName.trim() || 'Área de Compras',
            systemTraceEmail: traceEmailClean,
            systemTraceName: emailModalForm.systemTraceName.trim() || defaultSstLeader || 'Responsable SG-SST',
            sentAt: nowStamp
          }
        );
        pdfBase64 = generatedPdf.base64;
        pdfNombre = generatedPdf.fileName;
      } catch {
        // El servidor generará el PDF de respaldo si hubiera algún error local
      }

      let serverSent = false;
      let serverTimestamp = nowStamp;
      let serverErrorMsg = '';

      try {
        const resp = await fetch('/api/auth-email.php?accion=enviar_ticket_compras', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders() },
          body: JSON.stringify({
            paraEmail: toEmailClean,
            paraNombre: emailModalForm.toName.trim() || 'Área de Compras',
            trazabilidadEmail: traceEmailClean,
            trazabilidadNombre: emailModalForm.systemTraceName.trim() || defaultSstLeader || 'Responsable SG-SST',
            copiaSolicitanteEmail: emailModalForm.requesterCopyEmail.trim(),
            asunto: emailModalForm.subject,
            mensaje: emailModalForm.message,
            empresa: organization?.name || 'Organización',
            nit: organization?.nit || '',
            pdfBase64,
            pdfNombre,
            ticket: {
              consecutivo: selectedReqForEmail.consecutive,
              fecha: selectedReqForEmail.requestDate,
              area: selectedReqForEmail.department,
              solicitante: sanitizeResponsible(selectedReqForEmail.requestedBy, selectedReqForEmail.requestedBy),
              titulo: selectedReqForEmail.title,
              categoria: selectedReqForEmail.category,
              cantidad: selectedReqForEmail.quantity || '1 lote',
              prioridad: selectedReqForEmail.priority || 'MEDIA',
              justificacion: selectedReqForEmail.description,
              especificaciones: selectedReqForEmail.sstTechnicalRequirements || [],
              responsableSst:
                emailModalForm.systemTraceName.trim() ||
                sanitizeResponsible(selectedReqForEmail.responsibleSst, defaultSstLeader)
            }
          })
        });
        const rawText = await resp.text().catch(() => '');
        let data: any = null;
        try {
          data = rawText ? JSON.parse(rawText) : null;
        } catch {
          data = null;
        }
        if (resp.ok && data?.ok) {
          serverSent = Boolean(data.enviado);
          if (data.fechaEnvio) serverTimestamp = data.fechaEnvio;
        } else if (data?.error) {
          serverErrorMsg = data.error;
        } else if (!resp.ok) {
          serverErrorMsg = `Error del servidor de correo (HTTP ${resp.status})${rawText ? `: ${rawText.replace(/<[^>]+>/g, '').trim().slice(0, 140)}` : '.'}`;
        }
      } catch {
        serverErrorMsg = 'No se pudo conectar con el servidor de correo.';
      }

      if (!serverSent) {
        showNotification(
          serverErrorMsg || `No fue posible enviar el correo a ${toEmailClean}. Verifica la dirección ingresada.`,
          'warning'
        );
        return;
      }

      const currentStatus = getReqLifecycleStatus(selectedReqForEmail);
      const nextStatus = currentStatus === 'SOLICITADO' ? 'EN_GESTION' : currentStatus;

      const newTraceEntry = {
        id: `trace-${Date.now()}`,
        sentAt: serverTimestamp,
        toEmail: toEmailClean,
        toName: emailModalForm.toName.trim() || 'Destinatario Compras',
        systemTraceEmail: traceEmailClean,
        systemTraceName: emailModalForm.systemTraceName.trim() || defaultSstLeader || 'Responsable SG-SST',
        requesterCopyEmail: emailModalForm.requesterCopyEmail.trim() || undefined,
        subject: emailModalForm.subject,
        deliveryChannel: 'SERVIDOR_SMTP' as 'SERVIDOR_SMTP' | 'CLIENTE_CORREO'
      };

      const existingHistory = selectedReqForEmail.emailTraceLog || [];
      const traceSummaryNote = `Ticket y PDF (${pdfNombre}) enviados por correo a ${emailModalForm.toName.trim() || 'Compras'} (${toEmailClean}) el ${serverTimestamp}.`;

      updateProcurementRequisition(selectedReqForEmail.id, {
        requestStatus: nextStatus,
        sentToPurchasesAt: serverTimestamp,
        purchasesEmail: toEmailClean,
        purchasesRecipientName: emailModalForm.toName.trim() || 'Área de Compras',
        systemTraceEmail: traceEmailClean,
        systemTraceName: emailModalForm.systemTraceName.trim() || defaultSstLeader || 'Responsable SG-SST',
        emailTraceLog: [newTraceEntry, ...existingHistory],
        generalObservations: selectedReqForEmail.generalObservations
          ? `${selectedReqForEmail.generalObservations} | ${traceSummaryNote}`
          : traceSummaryNote
      });

      showNotification(
        `Ticket ${selectedReqForEmail.consecutive} y su PDF adjunto enviados exitosamente al correo ${toEmailClean}`,
        'success'
      );
      setSelectedReqForEmail(null);
    } finally {
      setIsSendingEmail(false);
    }
  };

  // Registrar nuevo Tercero (Proveedor de bienes, Proveedor de servicios, Contratista)
  const handleCreateThirdParty = (e: React.FormEvent) => {
    e.preventDefault();
    const initialCriteria = buildDynamicCriteriaForThirdParty({
      thirdPartyType: thirdPartyForm.thirdPartyType,
      entersFacilities: thirdPartyForm.entersFacilities,
      hasWorkersOnSite: thirdPartyForm.hasWorkersOnSite,
      performsHighRiskTasks: thirdPartyForm.performsHighRiskTasks,
      serviceCategory: thirdPartyForm.serviceCategory,
      activityDescription: thirdPartyForm.activityDescription
    });

    addContractorCompany({
      nit: thirdPartyForm.nit,
      companyName: thirdPartyForm.companyName,
      legalRepresentative: thirdPartyForm.legalRepresentative,
      contactEmail: thirdPartyForm.contactEmail,
      contactPhone: thirdPartyForm.contactPhone,
      serviceCategory: thirdPartyForm.serviceCategory,
      activityDescription: thirdPartyForm.activityDescription,
      arlClass: thirdPartyForm.arlClass,
      status: 'EN_EVALUACION',
      inductionDelivered: thirdPartyForm.entersFacilities,
      manualDeliveredAndSigned: thirdPartyForm.entersFacilities,
      rcePolicyNumber: thirdPartyForm.thirdPartyType === 'PROVEEDOR_BIENES' ? 'No aplica' : 'Pendiente',
      rcePolicyExpiration: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10),
      workers: [],
      lastSstAuditScore: 85,
      lastAuditDate: new Date().toISOString().substring(0, 10),
      thirdPartyType: thirdPartyForm.thirdPartyType,
      entersFacilities: thirdPartyForm.entersFacilities,
      hasWorkersOnSite: thirdPartyForm.hasWorkersOnSite,
      performsHighRiskTasks: thirdPartyForm.performsHighRiskTasks,
      evaluationResult: 'APROBADO',
      evaluatedBy: defaultSstLeader || 'Responsable SG-SST',
      evaluatedAt: new Date().toISOString().substring(0, 10),
      nextReevaluationDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10),
      dynamicCriteria: initialCriteria,
      documents: [],
      commitments: [],
      approvalHistory: [
        {
          id: `hist-${Date.now()}`,
          date: new Date().toISOString().substring(0, 10),
          eventType: 'EVALUACION_INICIAL',
          result: 'APROBADO',
          score: 85,
          evaluator: defaultSstLeader || 'Responsable SG-SST',
          summary: 'Registro inicial del tercero con matriz de requisitos SST adaptada a su perfil.'
        }
      ]
    });

    setIsThirdPartyModalOpen(false);
    setThirdPartyForm({
      companyName: '',
      nit: '',
      legalRepresentative: '',
      contactEmail: '',
      contactPhone: '',
      thirdPartyType: 'CONTRATISTA',
      serviceCategory: '',
      activityDescription: '',
      entersFacilities: true,
      hasWorkersOnSite: true,
      performsHighRiskTasks: false,
      arlClass: 'CLASE_III'
    });
  };

  // Handlers de catálogos rápidos y funciones existentes
  const handleAddWorkerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContractorForWorker) return;
    addContractorWorker(selectedContractorForWorker.id, {
      ...newWorkerForm,
      inductionDate: new Date().toISOString().substring(0, 10)
    });
    setSelectedContractorForWorker(null);
  };

  const handleAddEppSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addEppHomologation({
      code: newEppForm.code || `HOM-EPP-00${procurementState.eppHomologations.length + 1}`,
      eppName: newEppForm.eppName,
      protectionArea: newEppForm.protectionArea,
      technicalNorm: newEppForm.technicalNorm,
      technicalSpecs: newEppForm.technicalSpecs,
      approvedBrands: newEppForm.approvedBrandsText
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
      maximumLifespanMonths: Number(newEppForm.maximumLifespanMonths) || 24,
      inspectionFrequency: newEppForm.inspectionFrequency,
      hazardTarget: newEppForm.hazardTarget,
      status: 'HOMOLOGADO',
      lastReviewDate: new Date().toISOString().substring(0, 10)
    });
    setIsNewEppModalOpen(false);
  };

  const handleAddChemicalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addChemicalEvaluation({
      commercialName: newChemicalForm.commercialName,
      chemicalName: newChemicalForm.chemicalName,
      casNumber: newChemicalForm.casNumber,
      unNumber: newChemicalForm.unNumber,
      ghsClassification: newChemicalForm.ghsClassification,
      hazardPictograms: newChemicalForm.hazardPictograms,
      safetyDataSheetAvailable: newChemicalForm.safetyDataSheetAvailable,
      sdsIssueDate: newChemicalForm.sdsIssueDate,
      sdsVersion: newChemicalForm.sdsVersion,
      storageIncompatibilities: newChemicalForm.storageIncompatibilities,
      requiredEpp: newChemicalForm.requiredEppText
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
      firstAidKeyMeasure: newChemicalForm.firstAidKeyMeasure,
      status: 'AUTORIZADO'
    });
    setIsNewChemicalModalOpen(false);
  };

  const handleCreatePermitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCtr = procurementState.contractors.find(c => c.id === newPermitForm.contractorId);
    createWorkPermit({
      contractorId: newPermitForm.contractorId,
      contractorName: targetCtr ? targetCtr.companyName : 'Contratista Autorizado',
      workType: newPermitForm.workType,
      location: newPermitForm.location,
      exactArea: newPermitForm.exactArea,
      startDate: newPermitForm.startDate,
      endDate: newPermitForm.endDate,
      executorWorkers: newPermitForm.executorWorkersText
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
      safetyChecklist: [
        { item: 'Verificación de Planilla PILA vigente y ARL acorde al riesgo.', verified: true },
        { item: 'Inspección pre-operacional de equipos y EPP certificados.', verified: true },
        { item: 'Delimitación del área y socialización del ATS.', verified: true }
      ],
      rescuePlanAvailable: newPermitForm.rescuePlanAvailable,
      sstSupervisorName: newPermitForm.sstSupervisorName,
      status: 'VIGENTE'
    });
    setIsNewPermitModalOpen(false);
  };

  const handleAddPerformanceEvalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCtr = procurementState.contractors.find(c => c.id === newEvalForm.contractorId);
    const totalScore =
      newEvalForm.c1Score * 0.25 +
      newEvalForm.c2Score * 0.2 +
      newEvalForm.c3Score * 0.2 +
      newEvalForm.c4Score * 0.2 +
      newEvalForm.c5Score * 0.15;

    const rating =
      totalScore >= 90
        ? 'EXCELENTE'
        : totalScore >= 80
        ? 'SATISFACTORIO'
        : totalScore >= 65
        ? 'CONDICIONADO'
        : 'NO_CONFORME';

    addContractorEvaluation({
      contractorId: newEvalForm.contractorId,
      contractorName: targetCtr ? targetCtr.companyName : 'Tercero Evaluado',
      evaluationDate: new Date().toISOString().substring(0, 10),
      evaluatedPeriod: newEvalForm.evaluatedPeriod,
      evaluatorName: newEvalForm.evaluatorName,
      evaluatorRole: newEvalForm.evaluatorRole,
      criteria: [
        { criteriaId: 'c-1', name: 'Seguridad Social Integral PILA y Requisitos Legales', weight: 25, scoreAchieved: newEvalForm.c1Score, notes: 'Verificado' },
        { criteriaId: 'c-2', name: 'Dotación y Uso de EPP / Calidad Técnica del Suministro', weight: 20, scoreAchieved: newEvalForm.c2Score, notes: 'Verificado' },
        { criteriaId: 'c-3', name: 'Controles Operacionales y Permisos de Trabajo', weight: 20, scoreAchieved: newEvalForm.c3Score, notes: 'Verificado' },
        { criteriaId: 'c-4', name: 'Desempeño sin Accidentes ni Incidentes', weight: 20, scoreAchieved: newEvalForm.c4Score, notes: 'Verificado' },
        { criteriaId: 'c-5', name: 'Cumplimiento de Compromisos e Inducción SST', weight: 15, scoreAchieved: newEvalForm.c5Score, notes: 'Verificado' }
      ],
      totalScore: Math.round(totalScore * 100) / 100,
      rating,
      accidentsInPeriod: Number(newEvalForm.accidentsInPeriod) || 0,
      recommendations: newEvalForm.recommendations || 'Continuar seguimiento periódico SST.',
      requiresAcpm: totalScore < 80,
      nextEvaluationDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10)
    });
    setIsNewEvaluationModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* ENCABEZADO PRINCIPAL LIMPIO Y CORPORATIVO */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shrink-0">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
              Gestión de Compras, Proveedores y Contratistas
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Control de adquisiciones de bienes y servicios con criterios de SST y evaluación de proveedores y contratistas.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Cumple: Dec. 1072/2015 Arts. 2.2.4.6.27 y 2.2.4.6.28
          </span>
        </div>
      </div>

      {/* NAVEGACIÓN PRINCIPAL EN 4 PESTAÑAS (MISMO ESTILO VISUAL COMPACTO DE LOS DEMÁS MÓDULOS) */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl">
        <button
          onClick={() => setActiveTab('PROCEDURE')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'PROCEDURE'
              ? 'bg-indigo-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>1. Procedimiento</span>
        </button>

        <button
          onClick={() => setActiveTab('REQUISITIONS')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'REQUISITIONS'
              ? 'bg-indigo-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>2. Compras y Adquisiciones ({reqMetrics.total})</span>
        </button>

        <button
          onClick={() => setActiveTab('CONTRACTORS')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'CONTRACTORS'
              ? 'bg-indigo-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>3. Proveedores y Contratistas ({procurementState.contractors.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('FOLLOWUP')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'FOLLOWUP'
              ? 'bg-indigo-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>4. Seguimiento</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* PESTAÑA 1: PROCEDIMIENTO (DOCUMENTO MAESTRO)                          */}
      {/* ===================================================================== */}
      {activeTab === 'PROCEDURE' && (
        <ProcurementProcedureTab
          procedure={procurementState.procedure}
          companyInfo={{ name: organization?.name, nit: organization?.nit, logoUrl: organization?.logoUrl }}
          defaultResponsibleName={defaultSstLeader || 'Responsable SG-SST'}
          defaultApproverName={defaultLegalRep || 'Representante Legal'}
          onUpdateSection={updateProcurementProcedureSection}
          onResetSection={resetProcurementProcedureSectionToDefault}
          onApproveAndVersion={approveProcurementProcedure}
          onRegisterInRepository={() => registerProcurementInRepository('PROCEDIMIENTO')}
        />
      )}

      {/* ===================================================================== */}
      {/* PESTAÑA 2: COMPRAS Y ADQUISICIONES – REQUISICIONES SST                */}
      {/* ===================================================================== */}
      {activeTab === 'REQUISITIONS' && (
        <div className="space-y-5">
          {/* FILA DE INDICADORES + BOTÓN NUEVA REQUISICIÓN DE TAMAÑO MODERADO */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
              <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-lg font-black text-slate-900 leading-tight">{reqMetrics.total}</div>
                  <div className="text-[11px] text-slate-500 font-semibold">Requisiciones total</div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-sky-200 p-3.5 shadow-xs flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-lg font-black text-sky-900 leading-tight">{reqMetrics.solicitadas}</div>
                  <div className="text-[11px] text-sky-700 font-semibold">Solicitadas</div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-amber-200 p-3.5 shadow-xs flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-lg font-black text-amber-900 leading-tight">{reqMetrics.enGestion}</div>
                  <div className="text-[11px] text-amber-700 font-semibold">En gestión (Compras)</div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-emerald-200 p-3.5 shadow-xs flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-lg font-black text-emerald-900 leading-tight">{reqMetrics.entregadas}</div>
                  <div className="text-[11px] text-emerald-700 font-semibold">Entregadas</div>
                </div>
              </div>
            </div>

            <button
              onClick={handleOpenNewRequisition}
              className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 shrink-0 self-end lg:self-center"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nueva Requisición SST</span>
            </button>
          </div>

          {/* CONTENIDO PRINCIPAL: TABLA DE REQUISICIONES SST + FLUJO DEL PROCESO */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* TABLA CON HISTORIAL Y FILTROS (8 COLUMNAS) */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Requisiciones de Adquisición con Criterios SST
                  </h3>
                  <p className="text-xs text-slate-500">
                    Control exclusivo de necesidades de EPP, equipos, elementos o servicios relacionados con SST.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      value={reqSearch}
                      onChange={e => setReqSearch(e.target.value)}
                      placeholder="Buscar consecutivo, área, ítem..."
                      className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs w-48"
                    />
                  </div>

                  <select
                    value={reqStatusFilter}
                    onChange={e => setReqStatusFilter(e.target.value as 'ALL' | RequisitionLifecycleStatus)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-slate-50"
                  >
                    <option value="ALL">Todos los estados</option>
                    <option value="SOLICITADO">Solicitado</option>
                    <option value="EN_GESTION">En gestión</option>
                    <option value="ENTREGADO">Entregado</option>
                    <option value="CANCELADO">Cancelado</option>
                  </select>

                  <select
                    value={reqPriorityFilter}
                    onChange={e => setReqPriorityFilter(e.target.value as 'ALL' | RequisitionPriority)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-slate-50"
                  >
                    <option value="ALL">Prioridad: Todas</option>
                    <option value="URGENTE">Urgente</option>
                    <option value="ALTA">Alta</option>
                    <option value="MEDIA">Media</option>
                    <option value="BAJA">Baja</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-3 px-4">Consecutivo</th>
                      <th className="py-3 px-3">Elemento / Equipo / Servicio SST</th>
                      <th className="py-3 px-3">Área y Solicitante</th>
                      <th className="py-3 px-3">Prioridad</th>
                      <th className="py-3 px-3">Estado</th>
                      <th className="py-3 px-3">Fecha</th>
                      <th className="py-3 px-4 text-right">Acciones (Ticket y Entrega)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {filteredRequisitions.map(req => {
                      const status = getReqLifecycleStatus(req);
                      const priority = req.priority || 'MEDIA';
                      return (
                        <tr key={req.id} className="hover:bg-slate-50/80">
                          <td className="py-3 px-4 font-black text-slate-900 whitespace-nowrap">
                            {req.consecutive}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-900">{req.title}</div>
                            <div className="text-[11px] text-slate-500">
                              Cant: <strong>{req.quantity || '1 lote'}</strong> • Resp. SST:{' '}
                              {req.responsibleSst || req.sstEvaluatorName || defaultSstLeaderNameOnly}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-slate-800">{req.department}</div>
                            <div className="text-[11px] text-slate-500">{req.requestedBy}</div>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                                priority === 'URGENTE' || priority === 'ALTA'
                                  ? 'bg-rose-100 text-rose-800'
                                  : priority === 'MEDIA'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {priority}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            {status === 'SOLICITADO' && (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800 border border-sky-200 inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" /> Solicitado
                              </span>
                            )}
                            {status === 'EN_GESTION' && (
                              <div>
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                                  <Truck className="w-3 h-3" /> En gestión
                                </span>
                                {(req.purchasesEmail || req.systemTraceEmail) && (
                                  <div className="text-[10px] text-indigo-700 font-semibold mt-0.5 leading-tight">
                                    <div>Para: {req.purchasesEmail}</div>
                                    {req.systemTraceEmail && (
                                      <div className="text-slate-500">Trazabilidad: {req.systemTraceEmail}</div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                            {status === 'ENTREGADO' && (
                              <div>
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> Entregado
                                </span>
                                {req.deliveryDate && (
                                  <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                                    Recibido: {req.deliveryDate}
                                  </div>
                                )}
                              </div>
                            )}
                            {status === 'CANCELADO' && (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200 inline-flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" /> Cancelado
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{req.requestDate}</td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() =>
                                  printRequisitionTicketPdf(req, {
                                    name: organization?.name,
                                    nit: organization?.nit,
                                    logoUrl: organization?.logoUrl
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-teal-50 text-teal-800 hover:bg-teal-100 border border-teal-200 transition inline-flex items-center gap-1"
                                title="Descargar Ticket PDF corporativo"
                              >
                                <Download className="w-3.5 h-3.5" />
                                Ticket PDF
                              </button>

                              <button
                                onClick={() => handleOpenEmailModal(req)}
                                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-indigo-50 text-indigo-800 hover:bg-indigo-100 border border-indigo-200 transition inline-flex items-center gap-1"
                                title="Enviar Ticket por correo electrónico al área de Compras"
                              >
                                <Mail className="w-3.5 h-3.5" />
                                Compras
                              </button>

                              <button
                                onClick={() => handleOpenDeliveryModal(req)}
                                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 transition"
                                title="Actualizar estado o registrar entrega"
                              >
                                Estado / Entrega
                              </button>

                              <button
                                onClick={() => handleOpenEditRequisition(req)}
                                className="px-2 py-1.5 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 hover:bg-slate-200"
                                title="Ver / Editar detalle de la requisición"
                              >
                                Detalle
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* PANEL DERECHO: FLUJO DEL PROCESO – COMPRAS (4 COLUMNAS) */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div>
                <h3 className="text-base font-black text-slate-900">Flujo del proceso – Compras SST</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Trazabilidad de requisiciones de SST conforme al Artículo 2.2.4.6.27 del Decreto 1072 de 2015.
                </p>
              </div>

              <div className="space-y-3 relative before:absolute before:left-4 before:top-4 before:bottom-4 before:w-0.5 before:bg-teal-100">
                {[
                  {
                    step: '1',
                    title: 'Solicitud del Líder de Área',
                    desc: 'El líder de área comunica por correo electrónico su necesidad de EPP, equipos, elementos o servicios relacionados con SST.'
                  },
                  {
                    step: '2',
                    title: 'Registro SST en AGAE',
                    desc: 'El responsable SST registra la solicitud mediante el formulario sencillo definiendo las especificaciones técnicas de SST.'
                  },
                  {
                    step: '3',
                    title: 'Ticket PDF Automático',
                    desc: 'La plataforma genera automáticamente un Ticket PDF corporativo descargable con los requisitos técnicos.'
                  },
                  {
                    step: '4',
                    title: 'Remisión al Área de Compras',
                    desc: 'El responsable SST envía el ticket por correo electrónico a Compras para su gestión administrativa.'
                  },
                  {
                    step: '5',
                    title: 'Gestión por Compras',
                    desc: 'Compras realiza la gestión administrativa por sus propios medios exigiendo al proveedor las especificaciones del ticket.'
                  },
                  {
                    step: '6',
                    title: 'Actualización de Estado y Entrega',
                    desc: 'SST actualiza el estado de la requisición y registra la fecha y conformidad de la entrega.'
                  }
                ].map(item => (
                  <div key={item.step} className="flex items-start gap-3 relative z-10">
                    <div className="w-8 h-8 rounded-full bg-teal-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-sm">
                      {item.step}
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 flex-1">
                      <div className="text-xs font-black text-slate-900">{item.title}</div>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PESTAÑA 3: PROVEEDORES Y CONTRATISTAS (REGISTRO ÚNICO + EVAL DINÁMICA)*/}
      {/* ===================================================================== */}
      {activeTab === 'CONTRACTORS' && (
        <div className="space-y-5">
          {/* BARRA DE BÚSQUEDA, CLASIFICACIÓN Y REGISTRO DE TERCERO */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={tpSearch}
                  onChange={e => setTpSearch(e.target.value)}
                  placeholder="Buscar por razón social, NIT, contacto o actividad..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs w-64"
                />
              </div>

              <select
                value={tpTypeFilter}
                onChange={e => setTpTypeFilter(e.target.value as 'ALL' | ThirdPartyType)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold bg-slate-50"
              >
                <option value="ALL">Todos los tipos de tercero</option>
                <option value="PROVEEDOR_BIENES">Proveedor de bienes</option>
                <option value="PROVEEDOR_SERVICIOS">Proveedor de servicios</option>
                <option value="CONTRATISTA">Contratista</option>
              </select>

              <select
                value={tpResultFilter}
                onChange={e => setTpResultFilter(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold bg-slate-50"
              >
                <option value="ALL">Todos los resultados SST</option>
                <option value="APROBADO">Aprobado</option>
                <option value="APROBADO_CON_RESTRICCIONES">Aprobado con restricciones</option>
                <option value="NO_APROBADO">No aprobado</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsThirdPartyModalOpen(true)}
                className="px-4 py-2 rounded-xl text-xs font-black bg-teal-700 text-white hover:bg-teal-800 transition flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Registrar Proveedor / Contratista
              </button>
            </div>
          </div>

          {/* LISTADO DEL REGISTRO ÚNICO DE TERCEROS */}
          <div className="grid grid-cols-1 gap-4">
            {filteredThirdParties.map(c => {
              const tType = c.thirdPartyType || 'CONTRATISTA';
              const evalRes = c.evaluationResult || 'APROBADO';
              const enters = c.entersFacilities !== undefined ? c.entersFacilities : tType !== 'PROVEEDOR_BIENES';
              const hasWorkers = c.hasWorkersOnSite !== undefined ? c.hasWorkersOnSite : tType !== 'PROVEEDOR_BIENES';
              const highRisk = Boolean(c.performsHighRiskTasks);
              const criteriaList =
                c.dynamicCriteria && c.dynamicCriteria.length > 0
                  ? c.dynamicCriteria
                  : buildDynamicCriteriaForThirdParty({
                      thirdPartyType: tType,
                      entersFacilities: enters,
                      hasWorkersOnSite: hasWorkers,
                      performsHighRiskTasks: highRisk,
                      serviceCategory: c.serviceCategory,
                      activityDescription: c.activityDescription
                    });

              return (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
                >
                  <div className="p-5 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-slate-200">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        {tType === 'PROVEEDOR_BIENES' && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-sky-100 text-sky-900 border border-sky-200">
                            Proveedor de bienes
                          </span>
                        )}
                        {tType === 'PROVEEDOR_SERVICIOS' && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-indigo-100 text-indigo-900 border border-indigo-200">
                            Proveedor de servicios
                          </span>
                        )}
                        {tType === 'CONTRATISTA' && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-purple-100 text-purple-900 border border-purple-200">
                            Contratista
                          </span>
                        )}

                        <span className="text-xs font-bold text-slate-500">NIT: {c.nit}</span>

                        {evalRes === 'APROBADO' && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Aprobado ({c.lastSstAuditScore}%)
                          </span>
                        )}
                        {evalRes === 'APROBADO_CON_RESTRICCIONES' && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5" /> Aprobado con restricciones ({c.lastSstAuditScore}%)
                          </span>
                        )}
                        {evalRes === 'NO_APROBADO' && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200 inline-flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" /> No aprobado ({c.lastSstAuditScore}%)
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-black text-slate-900">{c.companyName}</h3>
                      <p className="text-xs text-slate-600">
                        <strong>Actividad / Servicio suministrado:</strong> {c.serviceCategory} —{' '}
                        {c.activityDescription}
                      </p>
                      <div className="text-xs text-slate-500 flex items-center gap-3 flex-wrap">
                        <span>
                          <strong>Contacto:</strong> {c.legalRepresentative} ({c.contactEmail} • {c.contactPhone})
                        </span>
                        <span>
                          <strong>Evaluado por:</strong> {c.evaluatedBy || defaultSstLeaderNameOnly} ({c.evaluatedAt || c.lastAuditDate})
                        </span>
                      </div>

                      {/* ETIQUETAS DE CONDICIONES DE EJECUCIÓN */}
                      <div className="flex items-center gap-2 flex-wrap pt-1">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                            enters
                              ? 'bg-teal-50 text-teal-800 border-teal-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          ¿Ingresa a instalaciones?: {enters ? 'Sí' : 'No'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                            hasWorkers
                              ? 'bg-teal-50 text-teal-800 border-teal-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          ¿Con trabajadores en sitio?: {hasWorkers ? 'Sí' : 'No'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                            highRisk
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          ¿Actividades de alto riesgo?: {highRisk ? 'Sí' : 'No'}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-700">
                          Requisitos SST adaptados: {criteriaList.length} criterios
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      <button
                        onClick={() => setSelectedContractorForDynamicEval(c)}
                        className="px-3.5 py-2 rounded-xl text-xs font-black bg-teal-600 text-white hover:bg-teal-700 transition flex items-center gap-1.5 shadow-sm"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Evaluar SST Dinámica
                      </button>

                      {hasWorkers && (
                        <button
                          onClick={() => setSelectedContractorForWorker(c)}
                          className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-300 transition flex items-center gap-1"
                        >
                          <Users className="w-3.5 h-3.5" />+ Trabajador PILA ({c.workers.length})
                        </button>
                      )}
                    </div>
                  </div>

                  {/* RESUMEN DE JUSTIFICACIÓN Y CRITERIOS ADAPTADOS + TRABAJADORES PILA SI APLICA */}
                  <div className="p-4 bg-slate-50/70 space-y-3">
                    {(c.evaluationJustification || c.observations) && (
                      <div className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200">
                        <strong className="text-slate-900">Concepto y Justificación SST:</strong>{' '}
                        {c.evaluationJustification || c.observations}
                      </div>
                    )}

                    {/* Criterios resumidos */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                      {criteriaList.slice(0, 6).map(crit => (
                        <div
                          key={crit.id}
                          className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-start justify-between gap-2 text-xs"
                        >
                          <span className="text-slate-700 font-medium line-clamp-2">{crit.requirement}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${
                              crit.compliance === 'CUMPLE'
                                ? 'bg-emerald-100 text-emerald-800'
                                : crit.compliance === 'NO_CUMPLE'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {crit.compliance === 'CUMPLE'
                              ? 'Cumple'
                              : crit.compliance === 'NO_CUMPLE'
                              ? 'No cumple'
                              : 'N/A'}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Trabajadores afiliados a PILA cuando desarrolla actividades con trabajadores */}
                    {hasWorkers && c.workers.length > 0 && (
                      <div className="pt-1">
                        <div className="text-[11px] font-black text-slate-600 uppercase mb-1.5">
                          Personal Asignado y Verificación de Seguridad Social (Planilla PILA)
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {c.workers.map(w => (
                            <div
                              key={w.id}
                              className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between text-xs"
                            >
                              <div>
                                <div className="font-bold text-slate-900">
                                  {w.fullName}{' '}
                                  <span className="text-[11px] font-normal text-slate-500">
                                    ({w.documentType} {w.documentNumber})
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {w.jobTitle} • EPS: {w.epsName} • ARL: {w.arlName} (Riesgo {w.arlRiskLevel})
                                </div>
                              </div>
                              <button
                                onClick={() =>
                                  updateContractorWorker(c.id, w.id, {
                                    pilaVerificationStatus:
                                      w.pilaVerificationStatus === 'VIGENTE' ? 'PENDIENTE' : 'VIGENTE'
                                  })
                                }
                                className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                  w.pilaVerificationStatus === 'VIGENTE'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                PILA: {w.pilaVerificationStatus}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PESTAÑA 4: SEGUIMIENTO (CONSOLIDADO EN UNA SOLA VISTA)                */}
      {/* ===================================================================== */}
      {activeTab === 'FOLLOWUP' && (
        <ProcurementFollowUpTab
          contractors={procurementState.contractors}
          evaluations={procurementState.evaluations}
          companyInfo={{ name: organization?.name, nit: organization?.nit, logoUrl: organization?.logoUrl }}
          onOpenDynamicEval={contractor => setSelectedContractorForDynamicEval(contractor)}
          onOpenNewPerformanceEval={contractor => {
            if (contractor) {
              setNewEvalForm(prev => ({ ...prev, contractorId: contractor.id }));
            }
            setIsNewEvaluationModalOpen(true);
          }}
          onOpenAcpmModal={evaluation => setSelectedEvalForAcpm(evaluation)}
          onUpdateContractor={updateContractorCompany}
          onNavigateToAcpm={onNavigateToTab ? () => onNavigateToTab('acpm') : undefined}
        />
      )}

      {/* ===================================================================== */}
      {/* BARRA INFERIOR DE ACCESOS RÁPIDOS (SIN DUPLICIDADES)                  */}
      {/* ===================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="text-xs font-black text-slate-700 uppercase mb-3">Accesos rápidos</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => setActiveQuickPanel('EPP')}
            className="p-3 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 transition flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                <HardHat className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-black text-slate-900">Homologación de EPP</div>
                <div className="text-[11px] text-slate-500">
                  Catálogo ({procurementState.eppHomologations.length})
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            onClick={() => setActiveQuickPanel('PERMITS')}
            className="p-3 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 transition flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-black text-slate-900">Permisos de Trabajo</div>
                <div className="text-[11px] text-slate-500">
                  Alto Riesgo PTS ({procurementState.workPermits.length})
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MODAL 1: FORMULARIO DE REQUISICIÓN SST (PESTAÑA 2)                    */}
      {/* ===================================================================== */}
      {isRequisitionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-teal-300 uppercase">
                  Decreto 1072 de 2015 • Artículo 2.2.4.6.27 (Adquisiciones SST)
                </div>
                <h3 className="text-base font-black">
                  {editingRequisition
                    ? `Editar Requisición SST (${editingRequisition.consecutive})`
                    : `Registrar Nueva Requisición SST (${nextRequisitionConsecutive})`}
                </h3>
              </div>
              <button
                onClick={() => setIsRequisitionModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRequisition} className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Consecutivo Automático
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={editingRequisition ? editingRequisition.consecutive : nextRequisitionConsecutive}
                    className="w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-xs font-black text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Fecha de Solicitud *</label>
                  <input
                    type="date"
                    required
                    value={reqForm.requestDate}
                    onChange={e => setReqForm({ ...reqForm, requestDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Prioridad *</label>
                  <select
                    value={reqForm.priority}
                    onChange={e => setReqForm({ ...reqForm, priority: e.target.value as RequisitionPriority })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold"
                  >
                    <option value="BAJA">Baja</option>
                    <option value="MEDIA">Media</option>
                    <option value="ALTA">Alta</option>
                    <option value="URGENTE">Urgente</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Área Solicitante *</label>
                  <input
                    type="text"
                    required
                    list="agae-req-departments"
                    value={reqForm.department}
                    onChange={e => setReqForm({ ...reqForm, department: e.target.value })}
                    placeholder="Seleccione o escriba el área solicitante"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <datalist id="agae-req-departments">
                    {companyDepartments.map(dep => (
                      <option key={dep} value={dep} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nombre del Solicitante (Líder de Área) *
                  </label>
                  <input
                    type="text"
                    required
                    value={reqForm.requestedBy}
                    onChange={e => setReqForm({ ...reqForm, requestedBy: e.target.value })}
                    placeholder="Ej: Ing. Carlos Murillo (Jefe de Mantenimiento)"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Elemento, Equipo o Servicio Requerido *
                  </label>
                  <input
                    type="text"
                    required
                    value={reqForm.title}
                    onChange={e => setReqForm({ ...reqForm, title: e.target.value })}
                    placeholder="Ej: Arnés dieléctrico de 4 argollas / Recarga de extintores..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tipo / Categoría SST</label>
                  <select
                    value={reqForm.category}
                    onChange={e => applyCategorySpecsPreset(e.target.value as ProcurementCategory)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  >
                    <option value="EPP">EPP</option>
                    <option value="MAQUINARIA_EQUIPOS">Equipos / Herramientas</option>
                    <option value="SUSTANCIAS_QUIMICAS">Productos Químicos</option>
                    <option value="SERVICIOS_CRITICOS">Servicio SST</option>
                    <option value="DOTACION">Dotación</option>
                    <option value="INFRAESTRUCTURA">Infraestructura / Emergencia</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Cantidad *</label>
                  <input
                    type="text"
                    required
                    value={reqForm.quantity}
                    onChange={e => setReqForm({ ...reqForm, quantity: e.target.value })}
                    placeholder="Ej: 10 pares / 1 servicio"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Justificación de la Necesidad *
                </label>
                <textarea
                  required
                  rows={2}
                  value={reqForm.description}
                  onChange={e => setReqForm({ ...reqForm, description: e.target.value })}
                  placeholder="Explique la necesidad comunicada por el líder de área para prevención de riesgos laborales..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Especificaciones Técnicas o Requisitos SST (uno por línea) *
                </label>
                <textarea
                  required
                  rows={3}
                  value={reqForm.sstTechnicalRequirementsText}
                  onChange={e => setReqForm({ ...reqForm, sstTechnicalRequirementsText: e.target.value })}
                  placeholder="Normas técnicas (ANSI, NTC, ISO), certificaciones, FDS 16 secciones, guardas..."
                  className="w-full rounded-lg border border-teal-300 bg-teal-50/30 px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Responsable SST *</label>
                  <input
                    type="text"
                    required
                    value={reqForm.responsibleSst}
                    onChange={e => setReqForm({ ...reqForm, responsibleSst: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Estado de la Solicitud *
                  </label>
                  {editingRequisition ? (
                    <select
                      value={reqForm.requestStatus}
                      onChange={e =>
                        setReqForm({
                          ...reqForm,
                          requestStatus: e.target.value as RequisitionLifecycleStatus
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold"
                    >
                      <option value="SOLICITADO">Solicitado</option>
                      <option value="EN_GESTION">En gestión</option>
                      <option value="ENTREGADO">Entregado</option>
                      <option value="CANCELADO">Cancelado</option>
                    </select>
                  ) : (
                    <div className="w-full rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-900 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                      <span>Solicitado (Estado inicial al cargar la requisición)</span>
                    </div>
                  )}
                </div>
              </div>

              {reqForm.requestStatus === 'ENTREGADO' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div>
                    <label className="block text-xs font-bold text-emerald-900 mb-1">
                      Fecha de Entrega *
                    </label>
                    <input
                      type="date"
                      required
                      value={reqForm.deliveryDate || new Date().toISOString().substring(0, 10)}
                      onChange={e => setReqForm({ ...reqForm, deliveryDate: e.target.value })}
                      className="w-full rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-emerald-900 mb-1">
                      Observaciones de Entrega y Recepción SST *
                    </label>
                    <input
                      type="text"
                      required
                      value={reqForm.deliveryNotes}
                      onChange={e => setReqForm({ ...reqForm, deliveryNotes: e.target.value })}
                      placeholder="Verificación de fichas técnicas, estado físico y conformidad..."
                      className="w-full rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Observaciones</label>
                <input
                  type="text"
                  value={reqForm.generalObservations}
                  onChange={e => setReqForm({ ...reqForm, generalObservations: e.target.value })}
                  placeholder="Observaciones adicionales sobre la solicitud o envío a Compras..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsRequisitionModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg text-xs font-bold bg-teal-600 text-white hover:bg-teal-700 shadow-sm"
                >
                  {editingRequisition ? 'Guardar Cambios' : 'Registrar Solicitud y Habilitar Ticket PDF'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: ACTUALIZAR ESTADO / REGISTRAR ENTREGA DE REQUISICIÓN         */}
      {/* ===================================================================== */}
      {selectedReqForDelivery && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-black text-slate-900">
              Actualizar Estado / Registrar Entrega ({selectedReqForDelivery.consecutive})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{selectedReqForDelivery.title}</p>
            <form onSubmit={handleSaveDeliveryStatus} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Estado de la Requisición SST *
                </label>
                <select
                  value={deliveryModalForm.requestStatus}
                  onChange={e =>
                    setDeliveryModalForm({
                      ...deliveryModalForm,
                      requestStatus: e.target.value as RequisitionLifecycleStatus
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold"
                >
                  <option value="SOLICITADO">Solicitado</option>
                  <option value="EN_GESTION">En gestión (Remitido a Compras)</option>
                  <option value="ENTREGADO">Entregado (Recibido conforme)</option>
                  <option value="CANCELADO">Cancelado</option>
                </select>
              </div>

              {deliveryModalForm.requestStatus === 'ENTREGADO' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Fecha de Entrega *
                  </label>
                  <input
                    type="date"
                    required
                    value={deliveryModalForm.deliveryDate}
                    onChange={e =>
                      setDeliveryModalForm({ ...deliveryModalForm, deliveryDate: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Observaciones de Entrega / Seguimiento {deliveryModalForm.requestStatus === 'ENTREGADO' ? '*' : '(Opcional)'}
                </label>
                <textarea
                  required={deliveryModalForm.requestStatus === 'ENTREGADO'}
                  rows={3}
                  value={deliveryModalForm.deliveryNotes}
                  onChange={e =>
                    setDeliveryModalForm({ ...deliveryModalForm, deliveryNotes: e.target.value })
                  }
                  placeholder="Registre la verificación de especificaciones técnicas, fichas o motivo del estado..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedReqForDelivery(null)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-teal-600 text-white hover:bg-teal-700"
                >
                  Guardar Estado
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: ENVIAR TICKET PDF POR CORREO CON TRAZABILIDAD BIDIRECCIONAL  */}
      {/* ===================================================================== */}
      {selectedReqForEmail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-indigo-300 uppercase">
                  Trazabilidad de Correo Electrónico • Estándar 2.6.1 (Dec. 1072/2015 Art. 2.2.4.6.27)
                </div>
                <h3 className="text-base font-black flex items-center gap-2 mt-0.5">
                  <Send className="w-4 h-4 text-indigo-400" />
                  Enviar Ticket {selectedReqForEmail.consecutive} por Correo Electrónico
                </h3>
              </div>
              <button
                onClick={() => setSelectedReqForEmail(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form id="ticket-email-form" onSubmit={handleSendTicketEmailToPurchasing} className="p-6 overflow-y-auto space-y-4 flex-1">
              {/* BLOQUE 1: PERSONA A LA QUE SE LE VA A ENVIAR (DESTINATARIO COMPRAS / TERCERO) */}
              <div className="bg-indigo-50/60 border border-indigo-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-indigo-950">
                      1. Persona a la que se le va a enviar (Destinatario / Compras)
                    </div>
                    <div className="text-[11px] text-indigo-700">
                      Selecciona un trabajador o proveedor de la base de datos o escribe directamente su correo.
                    </div>
                  </div>
                  <select
                    value=""
                    onChange={e => {
                      const val = e.target.value;
                      if (!val) return;
                      if (val.startsWith('worker:')) {
                        const wId = val.replace('worker:', '');
                        const w = activeWorkers.find(item => item.id === wId);
                        if (w) {
                          const wName = `${w.firstName} ${w.lastName} (${w.position || w.area || 'Compras'})`;
                          setEmailModalForm(prev => ({
                            ...prev,
                            toName: wName,
                            toEmail: w.email || prev.toEmail
                          }));
                        }
                      } else if (val.startsWith('contractor:')) {
                        const cId = val.replace('contractor:', '');
                        const c = procurementState.contractors.find(item => item.id === cId);
                        if (c) {
                          const cName = `${c.companyName} — ${c.legalRepresentative}`;
                          setEmailModalForm(prev => ({
                            ...prev,
                            toName: cName,
                            toEmail: c.contactEmail || prev.toEmail
                          }));
                        }
                      }
                    }}
                    className="rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-xs font-bold text-indigo-900 max-w-xs"
                  >
                    <option value="">⚡ Vincular desde Trabajadores / Proveedores...</option>
                    {activeWorkers.length > 0 && (
                      <optgroup label="Trabajadores de la Organización">
                        {activeWorkers.map(w => (
                          <option key={w.id} value={`worker:${w.id}`}>
                            {w.firstName} {w.lastName} — {w.position} ({w.email || 'sin correo'})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {procurementState.contractors.length > 0 && (
                      <optgroup label="Proveedores y Contratistas Registrados">
                        {procurementState.contractors.map(c => (
                          <option key={c.id} value={`contractor:${c.id}`}>
                            {c.companyName} — {c.legalRepresentative} ({c.contactEmail || 'sin correo'})
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Nombre de la Persona / Área Destinataria *
                    </label>
                    <input
                      type="text"
                      required
                      value={emailModalForm.toName}
                      onChange={e => setEmailModalForm({ ...emailModalForm, toName: e.target.value })}
                      placeholder="Ej: Encargado de Compras / Proveedor"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Correo Electrónico del Destinatario *
                    </label>
                    <input
                      type="email"
                      required
                      value={emailModalForm.toEmail}
                      onChange={e => setEmailModalForm({ ...emailModalForm, toEmail: e.target.value })}
                      placeholder="correo.destinatario@empresa.com"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                </div>
              </div>

              {/* BLOQUE 2: CORREO DE QUIEN LLEVA EL SISTEMA (COPIA DE TRAZABILIDAD OBLIGATORIA) */}
              <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-teal-950">
                      2. Correo de quien lleva el Sistema SG-SST (Para conservar la Trazabilidad)
                    </div>
                    <div className="text-[11px] text-teal-800">
                      Recibe automáticamente copia certificada del Ticket enviado y las respuestas del destinatario.
                    </div>
                  </div>
                  <select
                    value=""
                    onChange={e => {
                      const val = e.target.value;
                      if (!val) return;
                      if (val === 'session_user' && user) {
                        setEmailModalForm(prev => ({
                          ...prev,
                          systemTraceName: `${user.nombre} (${user.cargo || 'Administrador del Sistema'})`,
                          systemTraceEmail: user.email || prev.systemTraceEmail
                        }));
                        return;
                      }
                      if (val.startsWith('worker:')) {
                        const wId = val.replace('worker:', '');
                        const w = activeWorkers.find(item => item.id === wId);
                        if (w) {
                          setEmailModalForm(prev => ({
                            ...prev,
                            systemTraceName: `${w.firstName} ${w.lastName} (${w.sstRoleTitle || w.position || 'Responsable SG-SST'})`,
                            systemTraceEmail: w.email || prev.systemTraceEmail
                          }));
                        }
                      }
                    }}
                    className="rounded-lg border border-teal-300 bg-white px-2.5 py-1.5 text-xs font-bold text-teal-900 max-w-xs"
                  >
                    <option value="">⚡ Vincular Responsable del Sistema...</option>
                    {user?.email && (
                      <option value="session_user">
                        Usuario actual: {user.nombre} ({user.email})
                      </option>
                    )}
                    {activeWorkers.map(w => (
                      <option key={w.id} value={`worker:${w.id}`}>
                        {w.firstName} {w.lastName} — {w.sstRoleTitle || w.position} ({w.email || 'sin correo'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Responsable del Sistema / SG-SST *
                    </label>
                    <input
                      type="text"
                      required
                      value={emailModalForm.systemTraceName}
                      onChange={e => setEmailModalForm({ ...emailModalForm, systemTraceName: e.target.value })}
                      placeholder="Nombre de quien lleva el sistema"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Correo de Trazabilidad del Sistema (Opcional)
                    </label>
                    <input
                      type="email"
                      value={emailModalForm.systemTraceEmail}
                      onChange={e => setEmailModalForm({ ...emailModalForm, systemTraceEmail: e.target.value })}
                      placeholder="Opcional: correo para copia de trazabilidad"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <label className="block text-[11px] font-bold text-slate-700">
                      Copia adicional al Solicitante ({selectedReqForEmail.requestedBy})
                    </label>
                    <select
                      value=""
                      onChange={e => {
                        const val = e.target.value;
                        if (!val) return;
                        if (val === 'session_user' && user?.email) {
                          setEmailModalForm(prev => ({ ...prev, requesterCopyEmail: user.email || '' }));
                          return;
                        }
                        if (val.startsWith('worker:')) {
                          const wId = val.replace('worker:', '');
                          const w = activeWorkers.find(item => item.id === wId);
                          if (w?.email) {
                            setEmailModalForm(prev => ({ ...prev, requesterCopyEmail: w.email || '' }));
                          }
                        }
                      }}
                      className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-[11px] font-bold text-teal-900 max-w-xs"
                    >
                      <option value="">⚡ Vincular Solicitante desde Trabajadores...</option>
                      {user?.email && (
                        <option value="session_user">
                          Usuario actual: {user.nombre} ({user.email})
                        </option>
                      )}
                      {activeWorkers
                        .filter(w => Boolean(w.email && w.email.includes('@')))
                        .map(w => (
                          <option key={w.id} value={`worker:${w.id}`}>
                            {w.firstName} {w.lastName} — {w.position} ({w.email})
                          </option>
                        ))}
                    </select>
                  </div>
                  <input
                    type="email"
                    value={emailModalForm.requesterCopyEmail}
                    onChange={e => setEmailModalForm({ ...emailModalForm, requesterCopyEmail: e.target.value })}
                    placeholder="Correo del solicitante (se envía copia automática para trazabilidad)"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
                  />
                </div>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-emerald-900">
                <div className="flex items-center gap-2 font-semibold">
                  <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Documento PDF Adjunto Automático:{' '}
                    <strong>Ticket_{selectedReqForEmail.consecutive}.pdf</strong> (se envía adjunto directamente al correo ingresado).
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase shrink-0">
                  PDF Incluido
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Asunto del Correo *</label>
                <input
                  type="text"
                  required
                  value={emailModalForm.subject}
                  onChange={e => setEmailModalForm({ ...emailModalForm, subject: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Contenido del Ticket y Especificaciones SST
                </label>
                <textarea
                  rows={5}
                  value={emailModalForm.message}
                  onChange={e => setEmailModalForm({ ...emailModalForm, message: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              {/* HISTORIAL DE TRAZABILIDAD DE ENVÍOS PREVIOS */}
              {selectedReqForEmail.emailTraceLog && selectedReqForEmail.emailTraceLog.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
                  <div className="text-[11px] font-black text-slate-700 uppercase">
                    Historial de Trazabilidad de Correos Enviados ({selectedReqForEmail.emailTraceLog.length})
                  </div>
                  <div className="space-y-1 max-h-28 overflow-y-auto">
                    {selectedReqForEmail.emailTraceLog.map(log => (
                      <div
                        key={log.id}
                        className="text-[11px] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-bold text-slate-800">Para:</span> {log.toName || 'Compras'} (
                          <span className="text-indigo-700 font-semibold">{log.toEmail}</span>) •{' '}
                          <span className="font-bold text-slate-800">Trazabilidad:</span>{' '}
                          <span className="text-teal-700 font-semibold">{log.systemTraceEmail}</span>
                        </div>
                        <span className="text-[10px] font-bold text-slate-500">{log.sentAt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5 border-t border-slate-200 bg-slate-50/90 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    printRequisitionTicketPdf(selectedReqForEmail, {
                      name: organization?.name,
                      nit: organization?.nit,
                      logoUrl: organization?.logoUrl
                    })
                  }
                  className="px-3 py-2 rounded-lg text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200 flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Ver / Descargar Ticket PDF
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedReqForEmail(null)}
                  className="px-3.5 py-2 rounded-lg text-xs font-bold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  form="ticket-email-form"
                  disabled={isSendingEmail}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isSendingEmail
                    ? 'Enviando correo con PDF adjunto...'
                    : 'Enviar Correo con PDF y Guardar Trazabilidad'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 4: REGISTRO ÚNICO DE TERCERO (PESTAÑA 3)                        */}
      {/* ===================================================================== */}
      {isThirdPartyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-teal-300 uppercase">
                  Decreto 1072 de 2015 • Artículo 2.2.4.6.28 (Proveedores y Contratistas)
                </div>
                <h3 className="text-base font-black">
                  Registro Único de Tercero (Proveedor de Bienes, Servicios o Contratista)
                </h3>
              </div>
              <button
                onClick={() => setIsThirdPartyModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateThirdParty} className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Razón Social *</label>
                  <input
                    type="text"
                    required
                    value={thirdPartyForm.companyName}
                    onChange={e => setThirdPartyForm({ ...thirdPartyForm, companyName: e.target.value })}
                    placeholder="Nombre o Razón Social del Proveedor / Contratista"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">NIT / Identificación *</label>
                  <input
                    type="text"
                    required
                    value={thirdPartyForm.nit}
                    onChange={e => setThirdPartyForm({ ...thirdPartyForm, nit: e.target.value })}
                    placeholder="900.123.456-7"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nombre de Contacto / Rep. Legal *
                  </label>
                  <input
                    type="text"
                    required
                    value={thirdPartyForm.legalRepresentative}
                    onChange={e =>
                      setThirdPartyForm({ ...thirdPartyForm, legalRepresentative: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Correo Electrónico *</label>
                  <input
                    type="email"
                    required
                    value={thirdPartyForm.contactEmail}
                    onChange={e => setThirdPartyForm({ ...thirdPartyForm, contactEmail: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Teléfono *</label>
                  <input
                    type="text"
                    required
                    value={thirdPartyForm.contactPhone}
                    onChange={e => setThirdPartyForm({ ...thirdPartyForm, contactPhone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Tercero *</label>
                  <select
                    value={thirdPartyForm.thirdPartyType}
                    onChange={e => {
                      const nextType = e.target.value as ThirdPartyType;
                      const isGoods = nextType === 'PROVEEDOR_BIENES';
                      setThirdPartyForm({
                        ...thirdPartyForm,
                        thirdPartyType: nextType,
                        entersFacilities: !isGoods,
                        hasWorkersOnSite: !isGoods,
                        performsHighRiskTasks: isGoods ? false : thirdPartyForm.performsHighRiskTasks
                      });
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold"
                  >
                    <option value="PROVEEDOR_BIENES">Proveedor de bienes</option>
                    <option value="PROVEEDOR_SERVICIOS">Proveedor de servicios</option>
                    <option value="CONTRATISTA">Contratista</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Actividad o Servicio Suministrado *
                  </label>
                  <input
                    type="text"
                    required
                    value={thirdPartyForm.serviceCategory}
                    onChange={e =>
                      setThirdPartyForm({ ...thirdPartyForm, serviceCategory: e.target.value })
                    }
                    placeholder="Ej: Suministro de EPP / Mantenimiento Eléctrico / Aseo"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Descripción de la Actividad *
                </label>
                <textarea
                  required
                  rows={2}
                  value={thirdPartyForm.activityDescription}
                  onChange={e =>
                    setThirdPartyForm({ ...thirdPartyForm, activityDescription: e.target.value })
                  }
                  placeholder="Describa el alcance del bien suministrado o servicio a ejecutar..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              {/* PREGUNTAS QUE DETERMINAN LOS REQUISITOS SST DINÁMICOS */}
              <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-4 space-y-2.5">
                <div className="text-xs font-black text-teal-950 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  Condiciones de Ejecución (Adaptan automáticamente la Evaluación SST Dinámica)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <label className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-slate-200 cursor-pointer">
                    <span className="text-xs font-bold text-slate-800">¿Ingresa a las instalaciones?</span>
                    <input
                      type="checkbox"
                      checked={thirdPartyForm.entersFacilities}
                      onChange={e =>
                        setThirdPartyForm({ ...thirdPartyForm, entersFacilities: e.target.checked })
                      }
                      className="w-4 h-4 accent-teal-600"
                    />
                  </label>

                  <label className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-slate-200 cursor-pointer">
                    <span className="text-xs font-bold text-slate-800">¿Actividades con trabajadores?</span>
                    <input
                      type="checkbox"
                      checked={thirdPartyForm.hasWorkersOnSite}
                      onChange={e =>
                        setThirdPartyForm({ ...thirdPartyForm, hasWorkersOnSite: e.target.checked })
                      }
                      className="w-4 h-4 accent-teal-600"
                    />
                  </label>

                  <label className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-slate-200 cursor-pointer">
                    <span className="text-xs font-bold text-slate-800">¿Actividades de alto riesgo?</span>
                    <input
                      type="checkbox"
                      checked={thirdPartyForm.performsHighRiskTasks}
                      onChange={e =>
                        setThirdPartyForm({ ...thirdPartyForm, performsHighRiskTasks: e.target.checked })
                      }
                      className="w-4 h-4 accent-teal-600"
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsThirdPartyModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg text-xs font-bold bg-teal-600 text-white hover:bg-teal-700"
                >
                  Registrar Tercero y Generar Matriz SST
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 5: EVALUACIÓN SST DINÁMICA DEL TERCERO                          */}
      {/* ===================================================================== */}
      <ThirdPartyDynamicEvalModal
        contractor={selectedContractorForDynamicEval}
        defaultEvaluatorName={defaultSstLeader || 'Responsable SG-SST'}
        onClose={() => setSelectedContractorForDynamicEval(null)}
        onSaveEvaluation={(id, updates) => {
          updateContractorCompany(id, updates);
          showNotification('Evaluación SST dinámica guardada y actualizada en Seguimiento', 'success');
        }}
      />

      {/* ===================================================================== */}
      {/* DRAWERS DE ACCESOS RÁPIDOS (EPP, QUÍMICOS SGA, PERMISOS PTS)          */}
      {/* ===================================================================== */}
      <ProcurementQuickCatalogDrawers
        activeQuickPanel={activeQuickPanel}
        onClose={() => setActiveQuickPanel('NONE')}
        eppHomologations={procurementState.eppHomologations}
        chemicals={procurementState.chemicals}
        workPermits={procurementState.workPermits}
        onOpenNewEpp={() => setIsNewEppModalOpen(true)}
        onOpenNewChemical={() => setIsNewChemicalModalOpen(true)}
        onOpenNewPermit={() => setIsNewPermitModalOpen(true)}
        onClosePermit={pts => setSelectedPermitForClose(pts)}
      />

      {/* MODAL AGREGAR TRABAJADOR PILA */}
      {selectedContractorForWorker && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-black text-slate-900">
              Registrar Trabajador y Verificación PILA — {selectedContractorForWorker.companyName}
            </h3>
            <form onSubmit={handleAddWorkerSubmit} className="space-y-3 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nombre Completo *</label>
                  <input
                    type="text"
                    required
                    value={newWorkerForm.fullName}
                    onChange={e => setNewWorkerForm({ ...newWorkerForm, fullName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Documento (CC/CE) *</label>
                  <input
                    type="text"
                    required
                    value={newWorkerForm.documentNumber}
                    onChange={e => setNewWorkerForm({ ...newWorkerForm, documentNumber: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Cargo *</label>
                  <input
                    type="text"
                    required
                    value={newWorkerForm.jobTitle}
                    onChange={e => setNewWorkerForm({ ...newWorkerForm, jobTitle: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">EPS</label>
                  <input
                    type="text"
                    value={newWorkerForm.epsName}
                    onChange={e => setNewWorkerForm({ ...newWorkerForm, epsName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ARL</label>
                  <input
                    type="text"
                    value={newWorkerForm.arlName}
                    onChange={e => setNewWorkerForm({ ...newWorkerForm, arlName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Vencimiento Curso Alturas</label>
                  <input
                    type="date"
                    value={newWorkerForm.heightCertExpiration}
                    onChange={e =>
                      setNewWorkerForm({ ...newWorkerForm, heightCertExpiration: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Vencimiento Examen Médico</label>
                  <input
                    type="date"
                    value={newWorkerForm.medicalExamExpirationDate}
                    onChange={e =>
                      setNewWorkerForm({ ...newWorkerForm, medicalExamExpirationDate: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedContractorForWorker(null)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-teal-600 text-white"
                >
                  Guardar Trabajador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL HOMOLOGAR EPP */}
      {isNewEppModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-black text-slate-900">Homologar Nuevo EPP en Catálogo</h3>
            <form onSubmit={handleAddEppSubmit} className="space-y-3 mt-4">
              <input
                type="text"
                required
                placeholder="Nombre técnico del EPP *"
                value={newEppForm.eppName}
                onChange={e => setNewEppForm({ ...newEppForm, eppName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Norma técnica (ej: ANSI Z87.1 / NTC ISO 20345) *"
                value={newEppForm.technicalNorm}
                onChange={e => setNewEppForm({ ...newEppForm, technicalNorm: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                required
                placeholder="Especificaciones técnicas *"
                value={newEppForm.technicalSpecs}
                onChange={e => setNewEppForm({ ...newEppForm, technicalSpecs: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewEppModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-teal-600 text-white"
                >
                  Guardar EPP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL REGISTRAR QUÍMICO SGA */}
      {isNewChemicalModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-black text-slate-900">Registrar Producto Químico y FDS (SGA)</h3>
            <form onSubmit={handleAddChemicalSubmit} className="space-y-3 mt-4">
              <input
                type="text"
                required
                placeholder="Nombre comercial *"
                value={newChemicalForm.commercialName}
                onChange={e => setNewChemicalForm({ ...newChemicalForm, commercialName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Componente químico y CAS *"
                value={newChemicalForm.chemicalName}
                onChange={e => setNewChemicalForm({ ...newChemicalForm, chemicalName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Clasificación SGA y Peligros *"
                value={newChemicalForm.ghsClassification}
                onChange={e => setNewChemicalForm({ ...newChemicalForm, ghsClassification: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewChemicalModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-teal-600 text-white"
                >
                  Guardar FDS
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EMITIR PERMISO PTS */}
      {isNewPermitModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-black text-slate-900">
              Emitir Permiso de Trabajo de Alto Riesgo (PTS)
            </h3>
            <form onSubmit={handleCreatePermitSubmit} className="space-y-3 mt-4">
              <select
                value={newPermitForm.contractorId}
                onChange={e => setNewPermitForm({ ...newPermitForm, contractorId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold"
              >
                {procurementState.contractors.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </select>
              <select
                value={newPermitForm.workType}
                onChange={e =>
                  setNewPermitForm({
                    ...newPermitForm,
                    workType: e.target.value as HighRiskWorkPermit['workType']
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="ALTURAS">Trabajo en Alturas (Res. 4272/2021)</option>
                <option value="ESPACIOS_CONFINADOS">Espacios Confinados (Res. 0491/2020)</option>
                <option value="ENERGIA_PELIGROSA">Energías Peligrosas / Eléctrico RETIE</option>
                <option value="TRABAJO_EN_CALIENTE">Trabajo en Caliente</option>
              </select>
              <input
                type="text"
                required
                placeholder="Área exacta de intervención *"
                value={newPermitForm.exactArea}
                onChange={e => setNewPermitForm({ ...newPermitForm, exactArea: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Trabajadores ejecutores (separados por coma) *"
                value={newPermitForm.executorWorkersText}
                onChange={e => setNewPermitForm({ ...newPermitForm, executorWorkersText: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewPermitModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-amber-500 text-slate-950"
                >
                  Autorizar Permiso PTS
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CERRAR PERMISO PTS */}
      {selectedPermitForClose && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-black text-slate-900">
              Cerrar Permiso {selectedPermitForClose.consecutive}
            </h3>
            <textarea
              rows={3}
              value={permitCloseRemarks}
              onChange={e => setPermitCloseRemarks(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs mt-3"
            />
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setSelectedPermitForClose(null)}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  closeWorkPermit(selectedPermitForClose.id, permitCloseRemarks);
                  setSelectedPermitForClose(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-900 text-white"
              >
                Confirmar Cierre PTS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL REGISTRAR EVALUACIÓN PERIÓDICA DE DESEMPEÑO (DESDE PESTAÑA 4) */}
      {isNewEvaluationModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-black text-slate-900">
              Registrar Evaluación Periódica de Desempeño del Tercero
            </h3>
            <form onSubmit={handleAddPerformanceEvalSubmit} className="space-y-3 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tercero Evaluado *</label>
                <select
                  value={newEvalForm.contractorId}
                  onChange={e => setNewEvalForm({ ...newEvalForm, contractorId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold"
                >
                  {procurementState.contractors.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.companyName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Periodo Evaluado *</label>
                  <input
                    type="text"
                    required
                    value={newEvalForm.evaluatedPeriod}
                    onChange={e => setNewEvalForm({ ...newEvalForm, evaluatedPeriod: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Evaluador SST *</label>
                  <input
                    type="text"
                    required
                    value={newEvalForm.evaluatorName}
                    onChange={e => setNewEvalForm({ ...newEvalForm, evaluatorName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-5 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600">PILA (25%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newEvalForm.c1Score}
                    onChange={e => setNewEvalForm({ ...newEvalForm, c1Score: Number(e.target.value) })}
                    className="w-full rounded border border-slate-300 px-2 py-1 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600">EPP/Calidad (20%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newEvalForm.c2Score}
                    onChange={e => setNewEvalForm({ ...newEvalForm, c2Score: Number(e.target.value) })}
                    className="w-full rounded border border-slate-300 px-2 py-1 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600">Controles (20%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newEvalForm.c3Score}
                    onChange={e => setNewEvalForm({ ...newEvalForm, c3Score: Number(e.target.value) })}
                    className="w-full rounded border border-slate-300 px-2 py-1 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600">0 Accid. (20%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newEvalForm.c4Score}
                    onChange={e => setNewEvalForm({ ...newEvalForm, c4Score: Number(e.target.value) })}
                    className="w-full rounded border border-slate-300 px-2 py-1 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600">Comprom. (15%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newEvalForm.c5Score}
                    onChange={e => setNewEvalForm({ ...newEvalForm, c5Score: Number(e.target.value) })}
                    className="w-full rounded border border-slate-300 px-2 py-1 text-xs font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Conclusiones y Recomendaciones de Desempeño *
                </label>
                <textarea
                  required
                  rows={2}
                  value={newEvalForm.recommendations}
                  onChange={e => setNewEvalForm({ ...newEvalForm, recommendations: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewEvaluationModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-teal-600 text-white"
                >
                  Guardar Evaluación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL GENERAR ACPM DESDE EVALUACIÓN */}
      {selectedEvalForAcpm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-black text-slate-900">
              Articular Hallazgo a Matriz de ACPM ({selectedEvalForAcpm.contractorName})
            </h3>
            <div className="space-y-3 mt-4">
              <textarea
                rows={3}
                placeholder="Acción correctiva o de mejora requerida *"
                value={acpmForm.correctiveAction}
                onChange={e => setAcpmForm({ ...acpmForm, correctiveAction: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setSelectedEvalForAcpm(null)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    generateAcpmFromContractorEvaluation(
                      selectedEvalForAcpm.id,
                      acpmForm.correctiveAction || selectedEvalForAcpm.recommendations,
                      acpmForm.responsibleName,
                      acpmForm.dueDate
                    );
                    setSelectedEvalForAcpm(null);
                  }}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-teal-600 text-white"
                >
                  Crear Acción ACPM
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
