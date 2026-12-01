'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  LinkToAnnualPlanWidget,
  createInitialPatLinkConfig
} from '@/components/sst/annual-plan/LinkToAnnualPlanWidget';
import { LinkToAnnualPlanConfig, ActivityPeriodicity } from '@/types/annual-work-plan';
import { SharedAsset, AssetCategory } from '@/types';
import {
  MaintenanceWorkOrder,
  MaintenanceType,
  MaintenanceSchedulingCriterion,
  MaintenanceVerificationCheckItem
} from '@/types/prevention-controls';
import {
  Wrench,
  Search,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Calendar,
  FileText,
  Printer,
  ExternalLink,
  ShieldAlert,
  Settings,
  CheckSquare,
  Upload,
  Eye,
  X,
  Ban,
  RotateCcw,
  Sparkles,
  Flame,
  Car,
  HeartPulse,
  Building,
  Layers,
  Check,
  TrendingUp,
  ClipboardCheck,
  Lock
} from 'lucide-react';

interface Maintenance425TabProps {
  onNavigateToExternalModule?: (
    target: 'MATRIX' | 'INSPECTIONS' | 'TRAINING' | 'DOCUMENTS' | 'ASSETS' | 'ANNUAL_PLAN' | 'CALENDAR'
  ) => void;
}

const DEFAULT_VERIFICATION_CHECKLIST: MaintenanceVerificationCheckItem[] = [
  {
    id: 'chk-1',
    item: 'Guardas, cubiertas y dispositivos de protección mecánica instalados y asegurados.',
    verified: true
  },
  {
    id: 'chk-2',
    item: 'Paradas de emergencia, frenos, alarmas o enclavamientos probados y 100% funcionales.',
    verified: true
  },
  {
    id: 'chk-3',
    item: 'Aislamiento eléctrico, puesta a tierra y ausencia de fugas (hidráulicas, neumáticas o combustible).',
    verified: true
  },
  {
    id: 'chk-4',
    item: 'Retiro seguro de candados/tarjetas (LOTO), orden y limpieza del área intervenida.',
    verified: true
  },
  {
    id: 'chk-5',
    item: 'Prueba funcional de operación en vacío y bajo carga conforme a parámetros del fabricante.',
    verified: true
  }
];

const CATEGORY_LABELS: Record<AssetCategory, string> = {
  MACHINERY: 'Maquinaria y Equipos Críticos',
  EQUIPMENT: 'Herramientas, Equipos e Instalaciones',
  VEHICLE: 'Vehículos y Equipos Móviles',
  EXTINGUISHER: 'Equipos contra Incendio (Extintores)',
  FIRST_AID: 'Equipos de Emergencia (Botiquines)',
  ALARM: 'Sistemas de Alarma y Detección'
};

const CRITERION_LABELS: Record<MaintenanceSchedulingCriterion, string> = {
  MANUAL_FABRICANTE: 'Manual del Fabricante / Ficha Técnica',
  CONDICIONES_USO: 'Condiciones de Uso / Horas de Operación',
  CRITERIO_TECNICO_SST: 'Criterio Técnico e Ingeniería SST / Normativa',
  HALLAZGO_INSPECCION: 'Hallazgo de Inspección / Reporte de Falla'
};

const FREQUENCY_DAYS_MAP: Record<string, number> = {
  UNICA: 30,
  DIARIA: 1,
  SEMANAL: 7,
  MENSUAL: 30,
  BIMESTRAL: 60,
  TRIMESTRAL: 90,
  SEMESTRAL: 180,
  ANUAL: 365,
  PERSONALIZADA: 90
};

export const Maintenance425Tab: React.FC<Maintenance425TabProps> = ({
  onNavigateToExternalModule
}) => {
  const {
    organization,
    assets,
    updateAsset,
    preventionControlsGlobalState,
    addMaintenanceOrder,
    updateMaintenanceOrder,
    showNotification
  } = useApp();

  const { defaultSstLeader, defaultSupervisor } = useMasterWorkerDefaults();

  // Filtros de vista
  const [subView, setSubView] = useState<'ASSETS_PROGRAM' | 'WORK_ORDERS'>('ASSETS_PROGRAM');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [orderTypeFilter, setOrderTypeFilter] = useState<string>('ALL');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');

  // Modal 1: Programar / Generar Orden de Mantenimiento (OT)
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [orderForm, setOrderForm] = useState<{
    assetId: string;
    type: MaintenanceType;
    priority: 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
    initialStatus: 'PROGRAMADA' | 'EN_CURSO' | 'EJECUTADA_CONFORME';
    schedulingCriterion: MaintenanceSchedulingCriterion;
    frequency: ActivityPeriodicity;
    intervalDays: number;
    technicalReference: string;
    scheduledDate: string;
    executionDate: string;
    responsibleInternal: string;
    technicianName: string;
    contractorCompany: string;
    plannedActivitiesText: string;
    descriptionOfWork: string;
    resourcesHuman: string;
    resourcesTechnical: string;
    costCop: number;
    partsReplacedText: string;
    evidenceName: string;
    evidenceUrl: string;
    evidenceType: 'FOTO' | 'DOCUMENTO' | 'CERTIFICADO' | 'FACTURA' | 'REPORTE_TECNICO';
    evidenceNotes: string;
  }>({
    assetId: assets[0]?.id || '',
    type: 'PREVENTIVO',
    priority: 'MEDIA',
    initialStatus: 'PROGRAMADA',
    schedulingCriterion: 'MANUAL_FABRICANTE',
    frequency: 'TRIMESTRAL',
    intervalDays: 90,
    technicalReference: 'Manual del fabricante - Mantenimiento periódico cada 90 días',
    scheduledDate: new Date(Date.now() + 7 * 86400000).toISOString().substring(0, 10),
    executionDate: new Date().toISOString().substring(0, 10),
    responsibleInternal: defaultSstLeader || 'Responsable SG-SST',
    technicianName: 'Servicio Técnico Especializado',
    contractorCompany: 'Mantenimiento Industrial Autorizado S.A.S.',
    plannedActivitiesText:
      'Inspección general de componentes mecánicos y eléctricos.\nLubricación, ajuste de piezas móviles y limpieza técnica.\nVerificación de guardas de seguridad y parada de emergencia.',
    descriptionOfWork:
      'Mantenimiento preventivo programado según especificaciones del manual del fabricante y protocolo de seguridad SST.',
    resourcesHuman: 'Técnico especialista certificado y acompañamiento SST',
    resourcesTechnical: 'Herramienta calibrada, instrumentos de medición, bloqueo LOTO y EPP',
    costCop: 450000,
    partsReplacedText: '',
    evidenceName: '',
    evidenceUrl: '',
    evidenceType: 'REPORTE_TECNICO',
    evidenceNotes: ''
  });

  const [patLinkConfig, setPatLinkConfig] = useState<LinkToAnnualPlanConfig>(() =>
    createInitialPatLinkConfig({
      enabled: true,
      periodicity: 'TRIMESTRAL',
      startDate: new Date(Date.now() + 7 * 86400000).toISOString().substring(0, 10),
      responsibleName: defaultSstLeader || 'Responsable SG-SST',
      targetGoal: '100% de mantenimientos preventivos y correctivos ejecutados según programa'
    })
  );

  // Modal 2: Ejecutar / Validar Orden de Mantenimiento con Checklist, Repuestos y Evidencia
  const [executingOrder, setExecutingOrder] = useState<MaintenanceWorkOrder | null>(null);
  const [execForm, setExecForm] = useState<{
    executionDate: string;
    nextRecommendedDate: string;
    technicianName: string;
    contractorCompany: string;
    descriptionOfWork: string;
    partsReplacedText: string;
    costCop: number;
    checklist: MaintenanceVerificationCheckItem[];
    newCheckItemText: string;
    postMaintenanceAssetStatus: 'OPERATIVO' | 'REVISION_PENDIENTE' | 'MANTENIMIENTO';
    operationalRestrictionNotes: string;
    evidenceUrl: string;
    evidenceName: string;
    evidenceType: 'FOTO' | 'DOCUMENTO' | 'CERTIFICADO' | 'FACTURA' | 'REPORTE_TECNICO';
    evidenceNotes: string;
    validatedBy: string;
  }>({
    executionDate: new Date().toISOString().substring(0, 10),
    nextRecommendedDate: new Date(Date.now() + 90 * 86400000).toISOString().substring(0, 10),
    technicianName: '',
    contractorCompany: '',
    descriptionOfWork: '',
    partsReplacedText: '',
    costCop: 0,
    checklist: DEFAULT_VERIFICATION_CHECKLIST,
    newCheckItemText: '',
    postMaintenanceAssetStatus: 'OPERATIVO',
    operationalRestrictionNotes: '',
    evidenceUrl: '',
    evidenceName: '',
    evidenceType: 'REPORTE_TECNICO',
    evidenceNotes: '',
    validatedBy: defaultSstLeader || 'Responsable SG-SST'
  });

  // Modal 3: Configurar Frecuencia y Parámetros de Mantenimiento del Activo (en Activos)
  const [configuringAsset, setConfiguringAsset] = useState<SharedAsset | null>(null);
  const [assetConfigForm, setAssetConfigForm] = useState({
    brand: '',
    model: '',
    serialNumber: '',
    technicalSpecs: '',
    maintenanceFrequency: 'TRIMESTRAL',
    maintenanceIntervalDays: 90,
    schedulingCriterion: 'MANUAL_FABRICANTE' as MaintenanceSchedulingCriterion,
    technicalReference: '',
    nextMaintenanceDate: new Date(Date.now() + 90 * 86400000).toISOString().substring(0, 10)
  });

  // Modal 4: Restricción Operativa / Retiro Temporal de Servicio por Condición Insegura
  const [restrictingAsset, setRestrictingAsset] = useState<SharedAsset | null>(null);
  const [restrictionForm, setRestrictionForm] = useState({
    actionType: 'RETIRO_TEMPORAL' as 'RESTRICCION_CONDICIONADA' | 'RETIRO_TEMPORAL' | 'HABILITAR_OPERATIVO' | 'BAJA_DEFINITIVA',
    unsafeConditionReason: '',
    safetyLockoutMeasures: 'Señalización "FUERA DE SERVICIO - NO OPERAR" y bloqueo de fuente de energía (LOTO).',
    authorizedBy: defaultSstLeader || 'Responsable SG-SST',
    autoCreateCorrectiveOrder: true,
    correctiveScheduledDate: new Date(Date.now() + 2 * 86400000).toISOString().substring(0, 10),
    correctiveTechnician: 'Servicio Técnico Correctivo'
  });

  // Modal 5: Ver Hoja de Vida e Historial de Mantenimiento del Activo
  const [viewingAssetHistory, setViewingAssetHistory] = useState<SharedAsset | null>(null);

  const orders = preventionControlsGlobalState?.maintenanceOrders || [];

  // Obtener órdenes asociadas a un activo de Activos
  const getAssetOrders = (asset: SharedAsset): MaintenanceWorkOrder[] => {
    const codeNorm = (asset?.code || '').trim().toUpperCase();
    return orders.filter(
      o =>
        (o.assetId && o.assetId === asset?.id) ||
        (o.assetCode || '').trim().toUpperCase() === codeNorm ||
        (o.assetName || '').toUpperCase().includes(codeNorm)
    );
  };

  // Métricas conectadas en tiempo real con Activos y Órdenes de Mantenimiento
  const metrics = useMemo(() => {
    const safeAssets = assets || [];
    const totalAssets = safeAssets.length;
    const operativeAssets = safeAssets.filter(a => a.status === 'OPERATIVO').length;
    const restrictedOrMaintAssets = safeAssets.filter(
      a => a.status === 'MANTENIMIENTO' || a.status === 'REVISION_PENDIENTE'
    ).length;
    const totalOrders = orders.length;
    const executedOrders = orders.filter(o => o.status === 'EJECUTADA_CONFORME').length;
    const scheduledOrders = orders.filter(
      o => o.status === 'PROGRAMADA' || o.status === 'PENDIENTE' || o.status === 'EN_CURSO'
    ).length;
    const totalCost = orders.reduce((acc, o) => acc + (Number(o.costCop) || 0), 0);

    return {
      totalAssets,
      operativeAssets,
      restrictedOrMaintAssets,
      totalOrders,
      executedOrders,
      scheduledOrders,
      totalCost
    };
  }, [assets, orders]);

  // Activos filtrados
  const filteredAssets = useMemo(() => {
    return (assets || []).filter(a => {
      if (categoryFilter !== 'ALL' && a.category !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchCode = (a.code || '').toLowerCase().includes(q);
        const matchName = (a.name || '').toLowerCase().includes(q);
        const matchLoc = (a.locationDetails || a.siteName || '').toLowerCase().includes(q);
        const matchBrand = String(a.meta?.brand || '').toLowerCase().includes(q);
        if (!matchCode && !matchName && !matchLoc && !matchBrand) return false;
      }
      return true;
    });
  }, [assets, categoryFilter, statusFilter, searchQuery]);

  // Órdenes filtradas
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      if (orderTypeFilter !== 'ALL' && o.type !== orderTypeFilter) return false;
      if (orderStatusFilter !== 'ALL') {
        if (
          orderStatusFilter === 'PROGRAMADA_PENDIENTE' &&
          o.status !== 'PROGRAMADA' &&
          o.status !== 'PENDIENTE' &&
          o.status !== 'EN_CURSO'
        ) {
          return false;
        } else if (
          orderStatusFilter !== 'PROGRAMADA_PENDIENTE' &&
          o.status !== orderStatusFilter
        ) {
          return false;
        }
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNum = (o.orderNumber || '').toLowerCase().includes(q);
        const matchCode = (o.assetCode || '').toLowerCase().includes(q);
        const matchName = (o.assetName || '').toLowerCase().includes(q);
        const matchDesc = (o.descriptionOfWork || '').toLowerCase().includes(q);
        if (!matchNum && !matchCode && !matchName && !matchDesc) return false;
      }
      return true;
    });
  }, [orders, orderTypeFilter, orderStatusFilter, searchQuery]);

  const formatCOP = (val: number) =>
    new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(val || 0);

  // Abrir modal para programar/generar OT sobre un activo específico o general
  const handleOpenNewOrderModal = (targetAsset?: SharedAsset, defaultType: MaintenanceType = 'PREVENTIVO') => {
    const chosen = targetAsset || assets[0];
    const freq = (String(chosen?.meta?.maintenanceFrequency || 'TRIMESTRAL') as ActivityPeriodicity) || 'TRIMESTRAL';
    const interval = Number(chosen?.meta?.maintenanceIntervalDays || FREQUENCY_DAYS_MAP[freq] || 90);
    const crit =
      (chosen?.meta?.schedulingCriterion as MaintenanceSchedulingCriterion) || 'MANUAL_FABRICANTE';
    const ref =
      String(chosen?.meta?.technicalReference || '') ||
      (crit === 'MANUAL_FABRICANTE'
        ? `Manual técnico del fabricante (${chosen?.meta?.brand || chosen?.name || 'Equipo'}) - Cada ${interval} días`
        : `Frecuencia técnica definida cada ${interval} días`);

    const defaultActivities =
      defaultType === 'CORRECTIVO'
        ? 'Diagnóstico técnico de la falla o condición insegura reportada.\nReemplazo o reparación de componentes afectados.\nPrueba de seguridad de guardas, frenos y paradas de emergencia.'
        : defaultType === 'PREDICTIVO'
        ? 'Análisis de vibraciones, termografía infrarroja y medición de parámetros operativos.\nVerificación de desgaste de rodamientos y temperatura de operación.\nEmisión de diagnóstico predictivo y curvas de tendencia.'
        : defaultType === 'CALIBRACION'
        ? 'Verificación metrológica con patrón trazable certificado.\nAjuste de sensores, manómetros o dispositivos de medición.\nEmisión de certificado de calibración y etiqueta de vigencia.'
        : 'Inspección general de sistemas mecánicos, eléctricos e hidráulicos.\nLubricación, limpieza técnica y ajuste de piezas móviles.\nVerificación de guardas de seguridad, aislamiento y parada de emergencia.';

    const schedDate =
      chosen?.nextInspectionDate ||
      String(chosen?.meta?.nextMaintenanceDate || '') ||
      new Date(Date.now() + 7 * 86400000).toISOString().substring(0, 10);

    setOrderForm({
      assetId: chosen?.id || '',
      type: defaultType,
      priority: defaultType === 'CORRECTIVO' ? 'ALTA' : 'MEDIA',
      initialStatus: 'PROGRAMADA',
      schedulingCriterion: defaultType === 'CORRECTIVO' ? 'HALLAZGO_INSPECCION' : crit,
      frequency: defaultType === 'CORRECTIVO' ? 'UNICA' : freq,
      intervalDays: interval,
      technicalReference: ref,
      scheduledDate: schedDate,
      executionDate: new Date().toISOString().substring(0, 10),
      responsibleInternal: defaultSstLeader || 'Responsable SG-SST',
      technicianName: 'Servicio Técnico Especializado',
      contractorCompany: 'Mantenimiento Industrial Autorizado S.A.S.',
      plannedActivitiesText: defaultActivities,
      descriptionOfWork:
        defaultType === 'CORRECTIVO'
          ? `Mantenimiento correctivo en ${chosen?.name || 'equipo'} para restablecer condiciones operativas seguras.`
          : defaultType === 'PREDICTIVO'
          ? `Mantenimiento predictivo y monitoreo de condición en ${chosen?.name || 'equipo'}.`
          : `Mantenimiento preventivo periódico en ${chosen?.name || 'equipo'} conforme a manual del fabricante y criterios SST.`,
      resourcesHuman: 'Técnico especialista certificado + Supervisión SST',
      resourcesTechnical: 'Herramienta calibrada, kit bloqueo LOTO, insumos y EPP',
      costCop: 450000,
      partsReplacedText: '',
      evidenceName: '',
      evidenceUrl: '',
      evidenceType: 'REPORTE_TECNICO',
      evidenceNotes: ''
    });

    setPatLinkConfig(
      createInitialPatLinkConfig({
        enabled: true,
        periodicity: defaultType === 'CORRECTIVO' ? 'UNICA' : freq,
        startDate: schedDate,
        responsibleName: defaultSstLeader || 'Responsable SG-SST',
        targetGoal: `Ejecutar al 100% el mantenimiento ${defaultType.toLowerCase()} de ${chosen?.code || 'activo'}`
      })
    );

    setIsOrderModalOpen(true);
  };

  // Guardar nueva Orden de Mantenimiento (programada o ejecutada)
  const handleSaveNewOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const targetAsset = assets.find(a => a.id === orderForm.assetId) || assets[0];
    if (!targetAsset) {
      showNotification('Selecciona un equipo, máquina, herramienta o instalación del módulo Activos', 'warning');
      return;
    }

    const count = orders.length + 1;
    const orderNumber = `OT-${new Date().getFullYear()}-${String(count).padStart(4, '0')}`;
    const plannedActivities = orderForm.plannedActivitiesText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);
    const parts = orderForm.partsReplacedText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    const isExecutedNow = orderForm.initialStatus === 'EJECUTADA_CONFORME';
    const baseDate = new Date(
      (isExecutedNow ? orderForm.executionDate : orderForm.scheduledDate) + 'T12:00:00'
    );
    baseDate.setDate(baseDate.getDate() + (Number(orderForm.intervalDays) || 90));
    const nextRecDate = baseDate.toISOString().substring(0, 10);

    addMaintenanceOrder(
      {
        orderNumber,
        assetId: targetAsset.id,
        assetCode: targetAsset.code,
        assetName: targetAsset.name,
        assetCategory: targetAsset.category,
        locationArea: targetAsset.locationDetails || targetAsset.siteName,
        type: orderForm.type,
        priority: orderForm.priority,
        frequency: orderForm.frequency,
        intervalDays: Number(orderForm.intervalDays) || 90,
        schedulingCriterion: orderForm.schedulingCriterion,
        technicalReference: orderForm.technicalReference,
        creationDate: new Date().toISOString().substring(0, 10),
        scheduledDate: orderForm.scheduledDate,
        executionDate: isExecutedNow ? orderForm.executionDate : orderForm.scheduledDate,
        responsibleInternal: orderForm.responsibleInternal,
        technicianName: orderForm.technicianName,
        contractorCompany: orderForm.contractorCompany,
        plannedActivities,
        descriptionOfWork: orderForm.descriptionOfWork,
        resourcesAssigned: {
          human: orderForm.resourcesHuman,
          technical: orderForm.resourcesTechnical,
          financialBudget: Number(orderForm.costCop) || 0
        },
        verificationChecklist: DEFAULT_VERIFICATION_CHECKLIST.map(c => ({
          ...c,
          verified: isExecutedNow
        })),
        partsReplaced: parts.length > 0 ? parts : isExecutedNow ? ['Insumos de mantenimiento preventivo'] : [],
        safetyTestsCompleted: isExecutedNow,
        costCop: Number(orderForm.costCop) || 0,
        status: orderForm.initialStatus,
        postMaintenanceAssetStatus: isExecutedNow ? 'OPERATIVO' : undefined,
        signedBySupervisor: isExecutedNow,
        validatedBy: isExecutedNow ? orderForm.responsibleInternal : undefined,
        validatedAt: isExecutedNow ? orderForm.executionDate : undefined,
        evidenceUrl: orderForm.evidenceUrl || undefined,
        evidenceName: orderForm.evidenceName || undefined,
        evidenceType: orderForm.evidenceUrl ? orderForm.evidenceType : undefined,
        evidenceNotes: orderForm.evidenceNotes || undefined,
        nextRecommendedMaintenanceDate: nextRecDate
      },
      patLinkConfig
    );

    setIsOrderModalOpen(false);
  };

  // Abrir modal de ejecución y cierre de una Orden de Mantenimiento
  const handleOpenExecuteOrderModal = (order: MaintenanceWorkOrder) => {
    setExecutingOrder(order);
    const targetAsset = (assets || []).find(
      a => (order.assetId && a.id === order.assetId) || (a.code || '').toUpperCase() === (order.assetCode || '').toUpperCase()
    );
    const interval = Number(order.intervalDays || targetAsset?.meta?.maintenanceIntervalDays || 90);
    const todayIso = new Date().toISOString().substring(0, 10);
    const nextDateObj = new Date(todayIso + 'T12:00:00');
    nextDateObj.setDate(nextDateObj.getDate() + interval);

    setExecForm({
      executionDate: todayIso,
      nextRecommendedDate: nextDateObj.toISOString().substring(0, 10),
      technicianName: order.technicianName || 'Técnico Especialista',
      contractorCompany: order.contractorCompany || 'Servicio Técnico Autorizado',
      descriptionOfWork: order.descriptionOfWork,
      partsReplacedText: (order.partsReplaced || []).join(', '),
      costCop: order.costCop || 0,
      checklist:
        order.verificationChecklist && order.verificationChecklist.length > 0
          ? order.verificationChecklist.map(c => ({ ...c, verified: true }))
          : DEFAULT_VERIFICATION_CHECKLIST.map(c => ({ ...c, verified: true })),
      newCheckItemText: '',
      postMaintenanceAssetStatus: 'OPERATIVO',
      operationalRestrictionNotes: '',
      evidenceUrl: order.evidenceUrl || '',
      evidenceName: order.evidenceName || '',
      evidenceType: order.evidenceType || 'REPORTE_TECNICO',
      evidenceNotes: order.evidenceNotes || '',
      validatedBy: order.responsibleInternal || defaultSstLeader || 'Responsable SG-SST'
    });
  };

  // Guardar ejecución y validación de la Orden de Mantenimiento
  const handleSaveExecutedOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!executingOrder) return;

    const parts = (execForm.partsReplacedText || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const allSafetyVerified = (execForm.checklist || []).every(c => c.verified);

    updateMaintenanceOrder(executingOrder.id, {
      executionDate: execForm.executionDate,
      nextRecommendedMaintenanceDate: execForm.nextRecommendedDate,
      technicianName: execForm.technicianName,
      contractorCompany: execForm.contractorCompany,
      descriptionOfWork: execForm.descriptionOfWork,
      partsReplaced: parts.length > 0 ? parts : ['Insumos y consumibles de mantenimiento'],
      costCop: Number(execForm.costCop) || 0,
      verificationChecklist: execForm.checklist,
      safetyTestsCompleted: allSafetyVerified,
      status: 'EJECUTADA_CONFORME',
      postMaintenanceAssetStatus: execForm.postMaintenanceAssetStatus,
      operationalRestrictionNotes:
        execForm.postMaintenanceAssetStatus !== 'OPERATIVO' ? execForm.operationalRestrictionNotes : '',
      temporaryWithdrawalFromService: execForm.postMaintenanceAssetStatus === 'MANTENIMIENTO',
      signedBySupervisor: true,
      validatedBy: execForm.validatedBy,
      validatedAt: execForm.executionDate,
      evidenceUrl: execForm.evidenceUrl || executingOrder.evidenceUrl,
      evidenceName: execForm.evidenceName || executingOrder.evidenceName,
      evidenceType: execForm.evidenceType,
      evidenceNotes: execForm.evidenceNotes
    });

    setExecutingOrder(null);
  };

  // Abrir modal para configurar frecuencia técnica y manual del fabricante sobre el activo de Activos
  const handleOpenConfigureAsset = (asset: SharedAsset) => {
    setConfiguringAsset(asset);
    const freq = String(asset.meta?.maintenanceFrequency || 'TRIMESTRAL');
    const interval = Number(asset.meta?.maintenanceIntervalDays || FREQUENCY_DAYS_MAP[freq] || 90);
    setAssetConfigForm({
      brand: String(asset.meta?.brand || ''),
      model: String(asset.meta?.model || ''),
      serialNumber: String(asset.meta?.serialNumber || ''),
      technicalSpecs: String(asset.meta?.technicalSpecs || ''),
      maintenanceFrequency: freq,
      maintenanceIntervalDays: interval,
      schedulingCriterion:
        (asset.meta?.schedulingCriterion as MaintenanceSchedulingCriterion) || 'MANUAL_FABRICANTE',
      technicalReference:
        String(asset.meta?.technicalReference || '') ||
        `Manual del fabricante - Mantenimiento preventivo cada ${interval} días`,
      nextMaintenanceDate:
        String(asset.meta?.nextMaintenanceDate || asset.nextInspectionDate || '') ||
        new Date(Date.now() + interval * 86400000).toISOString().substring(0, 10)
    });
  };

  const handleSaveAssetConfiguration = (e: React.FormEvent) => {
    e.preventDefault();
    if (!configuringAsset) return;

    updateAsset(configuringAsset.id, {
      nextInspectionDate: assetConfigForm.nextMaintenanceDate,
      meta: {
        ...(configuringAsset.meta || {}),
        brand: assetConfigForm.brand,
        model: assetConfigForm.model,
        serialNumber: assetConfigForm.serialNumber,
        technicalSpecs: assetConfigForm.technicalSpecs,
        maintenanceFrequency: assetConfigForm.maintenanceFrequency,
        maintenanceIntervalDays: Number(assetConfigForm.maintenanceIntervalDays) || 90,
        schedulingCriterion: assetConfigForm.schedulingCriterion,
        technicalReference: assetConfigForm.technicalReference,
        nextMaintenanceDate: assetConfigForm.nextMaintenanceDate
      }
    });

    showNotification(
      `✓ Frecuencia y parámetros técnicos de mantenimiento actualizados en la hoja de vida de ${configuringAsset.code}`,
      'success'
    );
    setConfiguringAsset(null);
  };

  // Abrir modal de Restricción de Uso o Retiro Temporal de Servicio
  const handleOpenRestrictionModal = (asset: SharedAsset) => {
    setRestrictingAsset(asset);
    setRestrictionForm({
      actionType: asset.status === 'MANTENIMIENTO' ? 'HABILITAR_OPERATIVO' : 'RETIRO_TEMPORAL',
      unsafeConditionReason: String(asset.meta?.operationalRestriction || asset.meta?.statusChangeReason || ''),
      safetyLockoutMeasures:
        String(asset.meta?.safetyLockoutMeasures || '') ||
        'Señalización "FUERA DE SERVICIO - NO OPERAR", desconexión de fuente de energía y bloqueo LOTO.',
      authorizedBy: defaultSstLeader || 'Responsable SG-SST',
      autoCreateCorrectiveOrder: asset.status !== 'MANTENIMIENTO',
      correctiveScheduledDate: new Date(Date.now() + 2 * 86400000).toISOString().substring(0, 10),
      correctiveTechnician: 'Servicio Técnico Correctivo'
    });
  };

  const handleSaveRestriction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restrictingAsset) return;

    const todayIso = new Date().toISOString().substring(0, 10);
    const newStatus: SharedAsset['status'] =
      restrictionForm.actionType === 'HABILITAR_OPERATIVO'
        ? 'OPERATIVO'
        : restrictionForm.actionType === 'RESTRICCION_CONDICIONADA'
        ? 'REVISION_PENDIENTE'
        : restrictionForm.actionType === 'BAJA_DEFINITIVA'
        ? 'BAJA'
        : 'MANTENIMIENTO';

    const isOut = restrictionForm.actionType === 'RETIRO_TEMPORAL' || restrictionForm.actionType === 'BAJA_DEFINITIVA';

    updateAsset(restrictingAsset.id, {
      status: newStatus,
      meta: {
        ...(restrictingAsset.meta || {}),
        operationalRestriction:
          restrictionForm.actionType === 'HABILITAR_OPERATIVO' ? '' : restrictionForm.unsafeConditionReason,
        safetyLockoutMeasures:
          restrictionForm.actionType === 'HABILITAR_OPERATIVO' ? '' : restrictionForm.safetyLockoutMeasures,
        temporaryWithdrawalFromService: isOut,
        statusChangeReason:
          restrictionForm.actionType === 'HABILITAR_OPERATIVO'
            ? 'Equipo verificado y habilitado en condiciones operativas seguras.'
            : restrictionForm.unsafeConditionReason,
        statusChangedAt: todayIso,
        statusChangedBy: restrictionForm.authorizedBy
      }
    });

    if (
      (restrictionForm.actionType === 'RETIRO_TEMPORAL' ||
        restrictionForm.actionType === 'RESTRICCION_CONDICIONADA') &&
      restrictionForm.autoCreateCorrectiveOrder
    ) {
      const count = (orders || []).length + 1;
      const orderNumber = `OT-${new Date().getFullYear()}-${String(count).padStart(4, '0')}`;
      addMaintenanceOrder({
        orderNumber,
        assetId: restrictingAsset.id,
        assetCode: restrictingAsset.code,
        assetName: restrictingAsset.name,
        assetCategory: restrictingAsset.category,
        locationArea: restrictingAsset.locationDetails || restrictingAsset.siteName,
        type: 'CORRECTIVO',
        priority: 'CRITICA',
        frequency: 'UNICA',
        intervalDays: Number(restrictingAsset.meta?.maintenanceIntervalDays || 90),
        schedulingCriterion: 'HALLAZGO_INSPECCION',
        technicalReference: 'Retiro temporal / restricción por condición insegura detectada',
        creationDate: todayIso,
        scheduledDate: restrictionForm.correctiveScheduledDate,
        executionDate: restrictionForm.correctiveScheduledDate,
        responsibleInternal: restrictionForm.authorizedBy,
        technicianName: restrictionForm.correctiveTechnician,
        plannedActivities: [
          `Intervención correctiva por condición insegura: ${restrictionForm.unsafeConditionReason}`,
          `Medidas de bloqueo aplicadas: ${restrictionForm.safetyLockoutMeasures}`,
          'Pruebas de seguridad antes de reintegrar el equipo al servicio.'
        ],
        descriptionOfWork: `Mantenimiento correctivo urgente derivado de ${
          restrictionForm.actionType === 'RETIRO_TEMPORAL' ? 'retiro temporal de servicio' : 'restricción operativa'
        }: ${restrictionForm.unsafeConditionReason}`,
        verificationChecklist: DEFAULT_VERIFICATION_CHECKLIST.map(c => ({ ...c, verified: false })),
        partsReplaced: [],
        safetyTestsCompleted: false,
        costCop: 0,
        status: 'PROGRAMADA',
        postMaintenanceAssetStatus: newStatus,
        operationalRestrictionNotes: restrictionForm.unsafeConditionReason,
        temporaryWithdrawalFromService: isOut,
        signedBySupervisor: false
      });
    }

    setRestrictingAsset(null);
  };

  // Lector de archivo para adjuntar evidencia en creación o ejecución
  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'CREATE_ORDER' | 'EXECUTE_ORDER'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      if (target === 'CREATE_ORDER') {
        setOrderForm(prev => ({
          ...prev,
          evidenceUrl: dataUrl,
          evidenceName: file.name
        }));
      } else {
        setExecForm(prev => ({
          ...prev,
          evidenceUrl: dataUrl,
          evidenceName: file.name
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  // Imprimir Orden de Mantenimiento (OT) individual en PDF con logo de la organización arriba a la izquierda
  const handlePrintWorkOrderPdf = (order: MaintenanceWorkOrder) => {
    const win = window.open('', '_blank', 'width=1020,height=820');
    if (!win) return;
    const logoUrl =
      organization?.logoUrl ||
      (typeof window !== 'undefined' ? localStorage.getItem('agae_org_logo_dataurl') || '' : '');

    const checklistRows = (order.verificationChecklist || DEFAULT_VERIFICATION_CHECKLIST)
      .map(
        (c, idx) => `
        <tr>
          <td style="text-align:center;font-weight:700;">${idx + 1}</td>
          <td>${c.item}</td>
          <td style="text-align:center;font-weight:700;color:${c.verified ? '#047857' : '#b45309'};">
            ${c.verified ? 'CUMPLE / VERIFICADO' : 'PENDIENTE'}
          </td>
        </tr>`
      )
      .join('');

    const activitiesList =
      order.plannedActivities && order.plannedActivities.length > 0
        ? `<ul>${order.plannedActivities.map(a => `<li>${a}</li>`).join('')}</ul>`
        : `<p>${order.descriptionOfWork}</p>`;

    win.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>Orden de Mantenimiento ${order.orderNumber} - ${organization?.name || 'AGAE'}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 26px; font-size: 12px; line-height: 1.45; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f766e; padding-bottom: 12px; margin-bottom: 16px; }
          .org-box { display: flex; flex-direction: column; gap: 3px; }
          .org-logo { max-height: 54px; max-width: 165px; object-fit: contain; margin-bottom: 4px; }
          h1 { font-size: 16px; margin: 4px 0; color: #0f172a; }
          h2 { font-size: 12.5px; color: #0f766e; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-top: 14px; text-transform: uppercase; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 11px; }
          th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
          th { background: #f1f5f9; font-weight: 700; color: #1e293b; }
          .meta-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; background: #f8fafc; border: 1px solid #e2e8f0; padding: 10px; border-radius: 8px; }
          .sig-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 24px; }
          .sig-box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; text-align: center; background: #f8fafc; }
          .print-btn { background: #0f766e; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 700; cursor: pointer; }
          @media print { .no-print { display: none !important; } body { margin: 12px; } }
        </style>
      </head>
      <body>
        <div class="no-print" style="text-align:right;margin-bottom:10px;">
          <button class="print-btn" onclick="window.print()">Imprimir / Guardar PDF</button>
        </div>
        <div class="header">
          <div class="org-box">
            ${logoUrl ? `<img src="${logoUrl}" class="org-logo" alt="Logo Organización" />` : ''}
            <div style="font-weight:800;font-size:14px;">${organization?.name || 'ORGANIZACIÓN'}</div>
            <div style="color:#0f766e;font-weight:700;font-size:11px;">NIT: ${organization?.nit || ''} • ESTÁNDAR 4.2.5 (MANTENIMIENTO DE INSTALACIONES Y EQUIPOS)</div>
            <h1>ORDEN DE TRABAJO DE MANTENIMIENTO (${order.orderNumber})</h1>
          </div>
          <div style="text-align:right;font-size:11px;">
            <div><strong>Código Formato:</strong> FT-SGSST-MTO-001</div>
            <div><strong>Orden #:</strong> ${order.orderNumber}</div>
            <div><strong>Tipo:</strong> ${order.type}</div>
            <div><strong>Estado:</strong> ${order.status.replace(/_/g, ' ')}</div>
          </div>
        </div>

        <div class="meta-grid">
          <div><strong>Código Activo:</strong> ${order.assetCode}</div>
          <div><strong>Equipo / Instalación:</strong> ${order.assetName}</div>
          <div><strong>Ubicación:</strong> ${order.locationArea || 'Planta Principal'}</div>
          <div><strong>Fecha Programada:</strong> ${order.scheduledDate || order.creationDate}</div>
          <div><strong>Fecha de Ejecución:</strong> ${order.executionDate || 'Pendiente'}</div>
          <div><strong>Próximo Mantenimiento:</strong> ${order.nextRecommendedMaintenanceDate || 'Según frecuencia'}</div>
          <div><strong>Criterio Técnico:</strong> ${
            order.schedulingCriterion ? CRITERION_LABELS[order.schedulingCriterion] : 'Manual del Fabricante / Criterio SST'
          }</div>
          <div><strong>Frecuencia:</strong> ${order.frequency || 'TRIMESTRAL'} (${order.intervalDays || 90} días)</div>
          <div><strong>Costo Asociado:</strong> ${formatCOP(order.costCop)}</div>
        </div>

        <h2>1. Actividades Programadas y Descripción Técnica del Trabajo</h2>
        ${activitiesList}
        <p><strong>Detalle de Ejecución:</strong> ${order.descriptionOfWork}</p>
        ${
          order.technicalReference
            ? `<p><strong>Referencia Técnica / Manual:</strong> ${order.technicalReference}</p>`
            : ''
        }

        <h2>2. Recursos, Repuestos e Insumos Utilizados</h2>
        <p><strong>Repuestos / Insumos:</strong> ${(order.partsReplaced || []).join(', ') || 'Sin reemplazo de piezas mayores'}</p>
        ${
          order.resourcesAssigned
            ? `<p><strong>Recursos Asignados:</strong> Humanos: ${order.resourcesAssigned.human || 'N/A'} • Técnicos: ${order.resourcesAssigned.technical || 'N/A'}</p>`
            : ''
        }

        <h2>3. Lista de Verificación de Condiciones de Seguridad Post-Mantenimiento</h2>
        <table>
          <thead>
            <tr>
              <th style="width:7%;">#</th>
              <th style="width:70%;">Criterio de Seguridad Verificado</th>
              <th style="width:23%;">Estado</th>
            </tr>
          </thead>
          <tbody>${checklistRows}</tbody>
        </table>

        ${
          order.evidenceName || order.evidenceNotes
            ? `<h2>4. Evidencia y Observaciones de Cierre</h2>
               <p><strong>Soporte Adjunto:</strong> ${order.evidenceName || 'Registrado en plataforma'} (${order.evidenceType || 'REPORTE_TECNICO'})</p>
               <p><strong>Observaciones:</strong> ${order.evidenceNotes || 'Equipo entregado en condiciones operativas seguras.'}</p>`
            : ''
        }

        <div class="sig-grid">
          <div class="sig-box">
            <div style="font-weight:700;font-size:11px;">EJECUTADO POR (TÉCNICO / PROVEEDOR)</div>
            <div style="margin-top:18px;font-weight:800;">${order.technicianName}</div>
            <div style="font-size:10px;color:#475569;">${order.contractorCompany || 'Personal Técnico'}</div>
          </div>
          <div class="sig-box">
            <div style="font-weight:700;font-size:11px;">RESPONSABLE DEL PROCESO / ÁREA</div>
            <div style="margin-top:18px;font-weight:800;">${order.responsibleInternal || defaultSupervisor || 'Supervisor de Área'}</div>
            <div style="font-size:10px;color:#475569;">Recepción Operativa</div>
          </div>
          <div class="sig-box">
            <div style="font-weight:700;font-size:11px;">VALIDACIÓN SEGURIDAD Y SALUD EN EL TRABAJO</div>
            <div style="margin-top:18px;font-weight:800;">${order.validatedBy || defaultSstLeader || 'Responsable SG-SST'}</div>
            <div style="font-size:10px;color:#047857;font-weight:700;">${
              order.status === 'EJECUTADA_CONFORME' ? 'VALIDADO CONFORME' : 'EN SEGUIMIENTO'
            }</div>
          </div>
        </div>
      </body>
      </html>
    `);
    win.document.close();
  };

  // Imprimir Reporte Consolidado del Programa de Mantenimiento (4.2.5)
  const handlePrintProgramReportPdf = () => {
    const win = window.open('', '_blank', 'width=1080,height=840');
    if (!win) return;
    const logoUrl =
      organization?.logoUrl ||
      (typeof window !== 'undefined' ? localStorage.getItem('agae_org_logo_dataurl') || '' : '');

    const assetRows = assets
      .map(
        a => `
        <tr>
          <td><strong>${a.code}</strong></td>
          <td>${a.name}</td>
          <td>${CATEGORY_LABELS[a.category] || a.category}</td>
          <td>${a.locationDetails || a.siteName}</td>
          <td>${a.meta?.maintenanceFrequency || 'TRIMESTRAL'} (${a.meta?.maintenanceIntervalDays || 90}d)</td>
          <td>${a.meta?.lastMaintenanceDate || a.lastInspectionDate || '-'}</td>
          <td><strong>${a.meta?.nextMaintenanceDate || a.nextInspectionDate || '-'}</strong></td>
          <td>${a.status}</td>
        </tr>`
      )
      .join('');

    const orderRows = orders
      .map(
        o => `
        <tr>
          <td><strong>${o.orderNumber}</strong></td>
          <td>${o.assetCode} - ${o.assetName}</td>
          <td>${o.type}</td>
          <td>${o.scheduledDate || o.creationDate}</td>
          <td>${o.executionDate || '-'}</td>
          <td>${o.technicianName}</td>
          <td>${formatCOP(o.costCop)}</td>
          <td><strong>${o.status.replace(/_/g, ' ')}</strong></td>
        </tr>`
      )
      .join('');

    win.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>Programa y Reportes de Mantenimiento 4.2.5 - ${organization?.name || 'AGAE'}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 24px; font-size: 11.5px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f766e; padding-bottom: 12px; margin-bottom: 16px; }
          .org-logo { max-height: 54px; max-width: 165px; object-fit: contain; margin-bottom: 4px; }
          h1 { font-size: 15px; margin: 4px 0; }
          h2 { font-size: 12.5px; color: #0f766e; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-top: 16px; text-transform: uppercase; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 10.5px; }
          th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; }
          th { background: #f1f5f9; font-weight: 700; }
          .print-btn { background: #0f766e; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 700; cursor: pointer; }
          @media print { .no-print { display: none !important; } }
        </style>
      </head>
      <body>
        <div class="no-print" style="text-align:right;margin-bottom:10px;">
          <button class="print-btn" onclick="window.print()">Imprimir / Guardar PDF Consolidado</button>
        </div>
        <div class="header">
          <div>
            ${logoUrl ? `<img src="${logoUrl}" class="org-logo" alt="Logo Organización" />` : ''}
            <div style="font-weight:800;font-size:14px;">${organization?.name || 'ORGANIZACIÓN'}</div>
            <div style="color:#0f766e;font-weight:700;font-size:11px;">NIT: ${organization?.nit || ''} • ESTÁNDAR 4.2.5 (DEC. 1072/2015 ART. 2.2.4.6.24 • RES. 0312/2019)</div>
            <h1>PROGRAMA Y HISTORIAL DE MANTENIMIENTO PREVENTIVO, CORRECTIVO Y PREDICTIVO</h1>
          </div>
          <div style="text-align:right;font-size:11px;">
            <div><strong>Código:</strong> PG-SGSST-MTO-001</div>
            <div><strong>Fecha Reporte:</strong> ${new Date().toISOString().substring(0, 10)}</div>
            <div><strong>Activos Conectados:</strong> ${assets.length}</div>
            <div><strong>Órdenes Registradas:</strong> ${orders.length}</div>
          </div>
        </div>

        <h2>1. Equipos, Máquinas, Herramientas e Instalaciones Conectados desde el Módulo Activos</h2>
        <table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Activo / Equipo / Instalación</th>
              <th>Categoría</th>
              <th>Ubicación</th>
              <th>Frecuencia Configurada</th>
              <th>Último Mant.</th>
              <th>Próximo Mant.</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>${assetRows}</tbody>
        </table>

        <h2>2. Registro de Órdenes de Mantenimiento Preventivo, Correctivo y Predictivo (OT)</h2>
        <table>
          <thead>
            <tr>
              <th>Orden #</th>
              <th>Activo Intervenido</th>
              <th>Tipo</th>
              <th>Fecha Prog.</th>
              <th>Fecha Ejec.</th>
              <th>Responsable / Técnico</th>
              <th>Costo</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>${orderRows}</tbody>
        </table>
      </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="space-y-6">
      {/* BANNER DE CONEXIÓN DIRECTA CON EL MÓDULO ACTIVOS Y PLAN ANUAL */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-teal-900 rounded-2xl p-5 text-white shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-200 text-[11px] font-bold">
            <Wrench className="w-3.5 h-3.5" />
            <span>Estándar 4.2.5 • Conectado en Tiempo Real con Módulo Activos y Plan Anual (2.4.1)</span>
          </div>
          <h2 className="text-lg font-black tracking-tight">
            Gestión de Mantenimiento Preventivo, Correctivo y Predictivo de Instalaciones y Equipos
          </h2>
          <p className="text-xs text-slate-300 max-w-3xl">
            Consulta directamente las hojas de vida del módulo <strong>Activos</strong> sin duplicar inventarios. Programa órdenes según manual del fabricante o criterio técnico, registra listas de verificación, repuestos, restricciones operativas y sincroniza automáticamente con el Plan Anual y Calendario.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onNavigateToExternalModule && (
            <button
              type="button"
              onClick={() => onNavigateToExternalModule('ASSETS')}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              title="Ir al módulo original de Activos y Hojas de Vida"
            >
              <ExternalLink className="w-3.5 h-3.5 text-teal-300" />
              <span>Módulo Activos ({assets.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={handlePrintProgramReportPdf}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-teal-300" />
            <span>Exportar Programa PDF</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenNewOrderModal()}
            className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Programar / Generar Orden (OT)</span>
          </button>
        </div>
      </div>

      {/* TARJETAS DE INDICADORES CLAVE */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold mb-1">
            <span>ACTIVOS VINCULADOS</span>
            <Layers className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{metrics.totalAssets}</div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
            {metrics.operativeAssets} operativos • {metrics.restrictedOrMaintAssets} con restricción/mant.
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold mb-1">
            <span>ÓRDENES PROGRAMADAS / EN CURSO</span>
            <Calendar className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-600">{metrics.scheduledOrders}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Sincronizadas con Calendario y Alertas</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold mb-1">
            <span>MANTENIMIENTOS EJECUTADOS</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-600">{metrics.executedOrders}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Con lista de verificación y evidencia</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold mb-1">
            <span>INVERSIÓN ACUMULADA</span>
            <TrendingUp className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-indigo-700">{formatCOP(metrics.totalCost)}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Preventivo, correctivo y predictivo</div>
        </div>
      </div>

      {/* BARRA DE NAVEGACIÓN INTERNA Y FILTROS */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200 w-fit">
          <button
            type="button"
            onClick={() => setSubView('ASSETS_PROGRAM')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              subView === 'ASSETS_PROGRAM'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>1. Equipos e Instalaciones en Activos ({assets.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('WORK_ORDERS')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              subView === 'WORK_ORDERS'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>2. Órdenes de Mantenimiento OT ({orders.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Buscar código, equipo, área, OT..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg w-56"
            />
          </div>

          {subView === 'ASSETS_PROGRAM' ? (
            <>
              <select
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
                className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-slate-50 font-semibold text-slate-700"
              >
                <option value="ALL">Todas las Categorías (Activos)</option>
                <option value="MACHINERY">Maquinaria y Equipos Críticos</option>
                <option value="EQUIPMENT">Herramientas, Equipos e Instalaciones</option>
                <option value="VEHICLE">Vehículos y Equipos Móviles</option>
                <option value="EXTINGUISHER">Extintores / Contra Incendio</option>
                <option value="FIRST_AID">Botiquines / Emergencia</option>
                <option value="ALARM">Sistemas de Alarma</option>
              </select>

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-slate-50 font-semibold text-slate-700"
              >
                <option value="ALL">Todos los Estados Operativos</option>
                <option value="OPERATIVO">Operativo Seguro</option>
                <option value="REVISION_PENDIENTE">Con Restricción / En Revisión</option>
                <option value="MANTENIMIENTO">Fuera de Servicio / En Mantenimiento</option>
                <option value="BAJA">De Baja</option>
              </select>
            </>
          ) : (
            <>
              <select
                value={orderTypeFilter}
                onChange={e => setOrderTypeFilter(e.target.value)}
                className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-slate-50 font-semibold text-slate-700"
              >
                <option value="ALL">Todos los Tipos de Mantenimiento</option>
                <option value="PREVENTIVO">Preventivo</option>
                <option value="CORRECTIVO">Correctivo</option>
                <option value="PREDICTIVO">Predictivo</option>
                <option value="CALIBRACION">Calibración</option>
              </select>

              <select
                value={orderStatusFilter}
                onChange={e => setOrderStatusFilter(e.target.value)}
                className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-slate-50 font-semibold text-slate-700"
              >
                <option value="ALL">Todos los Estados de OT</option>
                <option value="PROGRAMADA_PENDIENTE">Programadas / En Curso</option>
                <option value="EJECUTADA_CONFORME">Ejecutadas Conformes</option>
              </select>
            </>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* VISTA 1: EQUIPOS, MÁQUINAS, HERRAMIENTAS E INSTALACIONES EN ACTIVOS   */}
      {/* ===================================================================== */}
      {subView === 'ASSETS_PROGRAM' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAssets.map(asset => {
            const assetOrders = getAssetOrders(asset);
            const freq = String(asset.meta?.maintenanceFrequency || 'TRIMESTRAL');
            const intervalDays = Number(asset.meta?.maintenanceIntervalDays || 90);
            const criterion =
              (asset.meta?.schedulingCriterion as MaintenanceSchedulingCriterion) || 'MANUAL_FABRICANTE';
            const lastMaint = String(asset.meta?.lastMaintenanceDate || asset.lastInspectionDate || 'Sin registro');
            const nextMaint = String(asset.meta?.nextMaintenanceDate || asset.nextInspectionDate || 'Por programar');
            const restrictionNote = String(asset.meta?.operationalRestriction || '');
            const isWithdrawn = Boolean(asset.meta?.temporaryWithdrawalFromService) || asset.status === 'MANTENIMIENTO';

            return (
              <div
                key={asset.id}
                className={`bg-white rounded-2xl border shadow-xs p-5 space-y-3.5 transition ${
                  asset.status === 'MANTENIMIENTO'
                    ? 'border-rose-300 bg-rose-50/20'
                    : asset.status === 'REVISION_PENDIENTE'
                    ? 'border-amber-300 bg-amber-50/20'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-black text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded text-xs">
                        {asset.code}
                      </span>
                      <span className="text-[11px] font-bold text-slate-500">
                        {CATEGORY_LABELS[asset.category] || asset.category}
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-slate-900 mt-1">{asset.name}</h3>
                    <div className="text-xs text-slate-500">
                      Ubicación: <strong>{asset.locationDetails}</strong> ({asset.siteName})
                      {asset.meta?.brand ? ` • Marca: ${String(asset.meta.brand)}` : ''}
                      {asset.meta?.model ? ` (${String(asset.meta.model)})` : ''}
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase shrink-0 border ${
                      asset.status === 'OPERATIVO'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : asset.status === 'REVISION_PENDIENTE'
                        ? 'bg-amber-100 text-amber-800 border-amber-300'
                        : asset.status === 'MANTENIMIENTO'
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : 'bg-slate-200 text-slate-700 border-slate-300'
                    }`}
                  >
                    {asset.status === 'OPERATIVO'
                      ? 'Operativo Seguro'
                      : asset.status === 'REVISION_PENDIENTE'
                      ? 'Con Restricción / Revisión'
                      : asset.status === 'MANTENIMIENTO'
                      ? 'Retirado Temporal / En Mant.'
                      : 'De Baja'}
                  </span>
                </div>

                {/* Alerta visible si el activo tiene restricción o retiro temporal de servicio */}
                {(isWithdrawn || restrictionNote) && asset.status !== 'OPERATIVO' && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-950 space-y-1">
                    <div className="font-black flex items-center gap-1.5 text-rose-800">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {asset.status === 'MANTENIMIENTO'
                          ? 'EQUIPO RETIRADO TEMPORALMENTE DE SERVICIO (NO OPERAR)'
                          : 'EQUIPO CON RESTRICCIÓN OPERATIVA DE SEGURIDAD'}
                      </span>
                    </div>
                    {restrictionNote && <p className="text-[11px]">{restrictionNote}</p>}
                    {asset.meta?.safetyLockoutMeasures && (
                      <p className="text-[10px] text-rose-700 font-semibold">
                        Control / Bloqueo: {String(asset.meta.safetyLockoutMeasures)}
                      </p>
                    )}
                  </div>
                )}

                {/* Parámetros de Frecuencia según Manual / Uso / Criterio Técnico */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">
                      Frecuencia Configurada
                    </span>
                    <span className="font-bold text-slate-800">
                      {freq} ({intervalDays} días)
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">
                      Último Mantenimiento
                    </span>
                    <span className="font-bold text-slate-800">{lastMaint}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">
                      Próximo Programado
                    </span>
                    <span className="font-black text-teal-700">{nextMaint}</span>
                  </div>
                  <div className="col-span-2 sm:col-span-3 pt-1 border-t border-slate-200/70 text-[11px] text-slate-600 flex items-center justify-between">
                    <span>
                      <strong>Criterio:</strong> {CRITERION_LABELS[criterion] || criterion}
                      {asset.meta?.technicalReference ? ` — ${String(asset.meta.technicalReference)}` : ''}
                    </span>
                    <span className="font-bold text-slate-700 shrink-0 ml-2">
                      {assetOrders.length} OT(s)
                    </span>
                  </div>
                </div>

                {/* Botones de Acción sobre el Activo */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenNewOrderModal(asset, 'PREVENTIVO')}
                      className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Programar OT</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenConfigureAsset(asset)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                      title="Configurar frecuencia según manual del fabricante, condiciones de uso y criterio técnico"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>Frecuencia / Manual</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenRestrictionModal(asset)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer border ${
                        asset.status === 'MANTENIMIENTO'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                      }`}
                      title="Registrar restricción operativa o retiro temporal de servicio por condición insegura"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>
                        {asset.status === 'MANTENIMIENTO' ? 'Habilitar Servicio' : 'Restricción / Retiro'}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setViewingAssetHistory(asset)}
                    className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Historial ({assetOrders.length})</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ===================================================================== */}
      {/* VISTA 2: ÓRDENES DE MANTENIMIENTO (PREVENTIVO, CORRECTIVO, PREDICTIVO)*/}
      {/* ===================================================================== */}
      {subView === 'WORK_ORDERS' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900 uppercase">
                Órdenes de Trabajo de Mantenimiento (OT) — Preventivo, Correctivo y Predictivo
              </h3>
              <p className="text-xs text-slate-500">
                Al ejecutar y validar una orden programada, se actualiza automáticamente la hoja de vida del activo en Activos y el cumplimiento del Plan Anual.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold text-[11px]">
                <tr>
                  <th className="p-3">Orden #</th>
                  <th className="p-3">Activo (Módulo Activos)</th>
                  <th className="p-3">Tipo & Criterio</th>
                  <th className="p-3">Actividades & Responsable</th>
                  <th className="p-3">Fechas</th>
                  <th className="p-3">Verificación & Evidencia</th>
                  <th className="p-3">Estado</th>
                  <th className="p-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredOrders.map(order => {
                  const isCompleted = order.status === 'EJECUTADA_CONFORME';
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/80">
                      <td className="p-3 font-mono font-black text-teal-800 whitespace-nowrap">
                        <div>{order.orderNumber}</div>
                        {order.linkedPatActivityCode && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                            PAT: {order.linkedPatActivityCode}
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="font-black text-slate-900">{order.assetCode}</div>
                        <div className="text-slate-600 font-medium">{order.assetName}</div>
                        {order.locationArea && (
                          <div className="text-[10px] text-slate-400">{order.locationArea}</div>
                        )}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                            order.type === 'CORRECTIVO'
                              ? 'bg-rose-100 text-rose-800'
                              : order.type === 'PREDICTIVO'
                              ? 'bg-purple-100 text-purple-800'
                              : order.type === 'CALIBRACION'
                              ? 'bg-indigo-100 text-indigo-800'
                              : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {order.type}
                        </span>
                        <div className="text-[10px] text-slate-500 mt-1">
                          {order.frequency || 'TRIMESTRAL'} ({order.intervalDays || 90}d)
                        </div>
                      </td>
                      <td className="p-3 max-w-xs">
                        <div className="font-semibold text-slate-900 line-clamp-2">
                          {order.descriptionOfWork}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Técnico: <strong>{order.technicianName}</strong>
                          {order.contractorCompany ? ` (${order.contractorCompany})` : ''}
                        </div>
                        {order.partsReplaced && order.partsReplaced.length > 0 && (
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            Repuestos: {order.partsReplaced.join(', ')}
                          </div>
                        )}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <div className="text-[11px] text-slate-600">
                          Prog: <strong>{order.scheduledDate || order.creationDate}</strong>
                        </div>
                        {isCompleted && (
                          <div className="text-[11px] text-emerald-700 font-bold">
                            Ejec: {order.executionDate}
                          </div>
                        )}
                        {order.nextRecommendedMaintenanceDate && (
                          <div className="text-[10px] text-teal-700">
                            Próx: {order.nextRecommendedMaintenanceDate}
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        {order.safetyTestsCompleted ? (
                          <div className="text-emerald-700 font-bold text-[11px] flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Checklist Seguridad OK</span>
                          </div>
                        ) : (
                          <div className="text-amber-700 font-semibold text-[11px] flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Checklist pendiente</span>
                          </div>
                        )}
                        {order.evidenceName && (
                          <div className="text-[10px] text-indigo-700 font-semibold mt-0.5 truncate max-w-[160px]">
                            📎 {order.evidenceName}
                          </div>
                        )}
                        <div className="text-[10px] text-slate-500 mt-0.5">{formatCOP(order.costCop)}</div>
                      </td>
                      <td className="p-3">
                        {isCompleted ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                            Ejecutada Conforme
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300">
                            {order.status === 'EN_CURSO' ? 'En Curso' : 'Programada'}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {!isCompleted ? (
                            <button
                              type="button"
                              onClick={() => handleOpenExecuteOrderModal(order)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer shadow-2xs"
                            >
                              <CheckSquare className="w-3.5 h-3.5" />
                              <span>Registrar Ejecución</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenExecuteOrderModal(order)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] cursor-pointer"
                            >
                              Ver / Editar Cierre
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handlePrintWorkOrderPdf(order)}
                            className="px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                            title="Descargar / Imprimir Orden de Mantenimiento en PDF"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>PDF</span>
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
      )}

      {/* ===================================================================== */}
      {/* MODAL 1: PROGRAMAR / GENERAR ORDEN DE MANTENIMIENTO (OT)              */}
      {/* ===================================================================== */}
      {isOrderModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-teal-300 uppercase">
                  Estándar 4.2.5 • Conectado al Inventario del Módulo Activos
                </div>
                <h3 className="text-base font-black">
                  Programar / Generar Orden de Mantenimiento (OT)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOrderModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNewOrder} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Equipo, Máquina, Herramienta o Instalación (Módulo Activos) *
                  </label>
                  <select
                    value={orderForm.assetId}
                    onChange={e => {
                      const a = assets.find(item => item.id === e.target.value);
                      if (a) {
                        const freq =
                          (String(a.meta?.maintenanceFrequency || 'TRIMESTRAL') as ActivityPeriodicity) ||
                          'TRIMESTRAL';
                        const interval = Number(
                          a.meta?.maintenanceIntervalDays || FREQUENCY_DAYS_MAP[freq] || 90
                        );
                        setOrderForm(prev => ({
                          ...prev,
                          assetId: a.id,
                          frequency: freq,
                          intervalDays: interval,
                          technicalReference:
                            String(a.meta?.technicalReference || '') ||
                            `Manual del fabricante (${a.name}) - Cada ${interval} días`
                        }));
                      }
                    }}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold text-slate-900 bg-slate-50"
                  >
                    {assets.map(a => (
                      <option key={a.id} value={a.id}>
                        {a.code} — {a.name} ({a.locationDetails || a.siteName})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tipo de Mantenimiento *</label>
                  <select
                    value={orderForm.type}
                    onChange={e =>
                      setOrderForm({ ...orderForm, type: e.target.value as MaintenanceType })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
                  >
                    <option value="PREVENTIVO">Preventivo Programado</option>
                    <option value="CORRECTIVO">Correctivo</option>
                    <option value="PREDICTIVO">Predictivo (Monitoreo de Condición)</option>
                    <option value="CALIBRACION">Calibración / Verificación Metrológica</option>
                  </select>
                </div>
              </div>

              {/* Configuración de Criterio Técnico, Frecuencia y Fechas */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="font-black text-slate-800 text-xs">
                  Frecuencia y Criterio Técnico (Manual del Fabricante / Condiciones de Uso)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="md:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">
                      Criterio de Programación *
                    </label>
                    <select
                      value={orderForm.schedulingCriterion}
                      onChange={e =>
                        setOrderForm({
                          ...orderForm,
                          schedulingCriterion: e.target.value as MaintenanceSchedulingCriterion
                        })
                      }
                      className="w-full border border-slate-300 bg-white rounded-lg px-2.5 py-2 font-semibold"
                    >
                      <option value="MANUAL_FABRICANTE">Manual del Fabricante / Ficha Técnica</option>
                      <option value="CONDICIONES_USO">Condiciones de Uso / Horas de Operación</option>
                      <option value="CRITERIO_TECNICO_SST">Criterio Técnico e Ingeniería SST</option>
                      <option value="HALLAZGO_INSPECCION">Hallazgo de Inspección / Falla Detectada</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Frecuencia *</label>
                    <select
                      value={orderForm.frequency}
                      onChange={e => {
                        const newFreq = e.target.value as ActivityPeriodicity;
                        const days = FREQUENCY_DAYS_MAP[newFreq] || orderForm.intervalDays;
                        setOrderForm(prev => ({
                          ...prev,
                          frequency: newFreq,
                          intervalDays: days
                        }));
                        setPatLinkConfig(prev => ({ ...prev, periodicity: newFreq }));
                      }}
                      className="w-full border border-slate-300 bg-white rounded-lg px-2.5 py-2 font-bold"
                    >
                      <option value="UNICA">Única / Puntual</option>
                      <option value="DIARIA">Diaria</option>
                      <option value="SEMANAL">Semanal</option>
                      <option value="MENSUAL">Mensual (30 días)</option>
                      <option value="BIMESTRAL">Bimestral (60 días)</option>
                      <option value="TRIMESTRAL">Trimestral (90 días)</option>
                      <option value="SEMESTRAL">Semestral (180 días)</option>
                      <option value="ANUAL">Anual (365 días)</option>
                      <option value="PERSONALIZADA">Personalizada</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Intervalo (Días) *</label>
                    <input
                      type="number"
                      min={1}
                      max={1825}
                      value={orderForm.intervalDays}
                      onChange={e =>
                        setOrderForm({ ...orderForm, intervalDays: Number(e.target.value) || 90 })
                      }
                      className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">
                      Referencia del Manual del Fabricante / Norma / Condición de Uso
                    </label>
                    <input
                      type="text"
                      value={orderForm.technicalReference}
                      onChange={e =>
                        setOrderForm({ ...orderForm, technicalReference: e.target.value })
                      }
                      placeholder="Ej: Manual del fabricante Sec. 5 (cada 250 horas o 90 días) / RETIE"
                      className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Fecha Programada *
                    </label>
                    <input
                      type="date"
                      required
                      value={orderForm.scheduledDate}
                      onChange={e =>
                        setOrderForm({ ...orderForm, scheduledDate: e.target.value })
                      }
                      className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Responsable, Técnico, Actividades y Recursos */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Responsable Interno (SST / Mantenimiento)
                  </label>
                  <MasterWorkerDropdown
                    value={orderForm.responsibleInternal}
                    onChange={val => setOrderForm({ ...orderForm, responsibleInternal: val })}
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Técnico Ejecutor / Especialista *
                  </label>
                  <input
                    type="text"
                    required
                    value={orderForm.technicianName}
                    onChange={e => setOrderForm({ ...orderForm, technicianName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Empresa Contratista / Taller
                  </label>
                  <input
                    type="text"
                    value={orderForm.contractorCompany}
                    onChange={e =>
                      setOrderForm({ ...orderForm, contractorCompany: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Actividades de Mantenimiento a Realizar (una por línea) *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={orderForm.plannedActivitiesText}
                    onChange={e =>
                      setOrderForm({ ...orderForm, plannedActivitiesText: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Alcance y Descripción de la Orden *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={orderForm.descriptionOfWork}
                    onChange={e =>
                      setOrderForm({ ...orderForm, descriptionOfWork: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Recursos Técnicos / Herramientas
                  </label>
                  <input
                    type="text"
                    value={orderForm.resourcesTechnical}
                    onChange={e =>
                      setOrderForm({ ...orderForm, resourcesTechnical: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Presupuesto / Costo Estimado (COP)
                  </label>
                  <input
                    type="number"
                    value={orderForm.costCop}
                    onChange={e =>
                      setOrderForm({ ...orderForm, costCop: Number(e.target.value) || 0 })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Estado Inicial de la Orden *
                  </label>
                  <select
                    value={orderForm.initialStatus}
                    onChange={e =>
                      setOrderForm({
                        ...orderForm,
                        initialStatus: e.target.value as
                          | 'PROGRAMADA'
                          | 'EN_CURSO'
                          | 'EJECUTADA_CONFORME'
                      })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold bg-teal-50 text-teal-900"
                  >
                    <option value="PROGRAMADA">Programada (Pendiente de Ejecución)</option>
                    <option value="EN_CURSO">En Curso (En Intervención)</option>
                    <option value="EJECUTADA_CONFORME">Ejecutada Conforme (Registrar Cierre Ya)</option>
                  </select>
                </div>
              </div>

              {/* Si elige registrarla ya como Ejecutada Conforme, mostrar repuestos y evidencia */}
              {orderForm.initialStatus === 'EJECUTADA_CONFORME' && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
                  <div className="font-black text-emerald-900 text-xs">
                    Datos de Ejecución Inmediata y Evidencia
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-emerald-900 mb-1">
                        Fecha Real de Ejecución *
                      </label>
                      <input
                        type="date"
                        required
                        value={orderForm.executionDate}
                        onChange={e =>
                          setOrderForm({ ...orderForm, executionDate: e.target.value })
                        }
                        className="w-full border border-emerald-300 bg-white rounded-lg px-3 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-emerald-900 mb-1">
                        Repuestos Reemplazados (separados por coma)
                      </label>
                      <input
                        type="text"
                        value={orderForm.partsReplacedText}
                        onChange={e =>
                          setOrderForm({ ...orderForm, partsReplacedText: e.target.value })
                        }
                        placeholder="Ej: Filtro hidráulico, sellos, rodamiento"
                        className="w-full border border-emerald-300 bg-white rounded-lg px-3 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-emerald-900 mb-1">
                        Adjuntar Soporte / Certificado
                      </label>
                      <input
                        type="file"
                        accept=".pdf,image/*,.doc,.docx"
                        onChange={e => handleFileUpload(e, 'CREATE_ORDER')}
                        className="w-full text-[11px] bg-white border border-emerald-300 rounded-lg p-1"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Integración con el Plan Anual de Trabajo, Calendario y Alertas */}
              <LinkToAnnualPlanWidget
                defaultCategory="INSPECCIONES_SEGURIDAD"
                activityTitle={`Mantenimiento ${orderForm.type} • ${
                  assets.find(a => a.id === orderForm.assetId)?.code || ''
                }`}
                defaultStartDate={orderForm.scheduledDate}
                defaultResponsible={orderForm.responsibleInternal}
                value={patLinkConfig}
                onChange={setPatLinkConfig}
              />

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsOrderModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-black shadow-sm cursor-pointer"
                >
                  {orderForm.initialStatus === 'EJECUTADA_CONFORME'
                    ? 'Guardar OT Ejecutada y Actualizar Activo + Plan Anual'
                    : 'Programar Orden y Sincronizar con Plan Anual y Calendario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: REGISTRAR EJECUCIÓN, CHECKLIST, REPUESTOS Y EVIDENCIA DE OT  */}
      {/* ===================================================================== */}
      {executingOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-emerald-950 text-white flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-emerald-300 uppercase">
                  Ejecución y Verificación de Seguridad • {executingOrder.orderNumber}
                </div>
                <h3 className="text-base font-black">
                  {executingOrder.assetCode} — {executingOrder.assetName} ({executingOrder.type})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setExecutingOrder(null)}
                className="p-1.5 rounded-lg bg-emerald-900 text-emerald-200 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveExecutedOrder} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Fecha Real de Ejecución *
                  </label>
                  <input
                    type="date"
                    required
                    value={execForm.executionDate}
                    onChange={e => setExecForm({ ...execForm, executionDate: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Próximo Mantenimiento Programado *
                  </label>
                  <input
                    type="date"
                    required
                    value={execForm.nextRecommendedDate}
                    onChange={e =>
                      setExecForm({ ...execForm, nextRecommendedDate: e.target.value })
                    }
                    className="w-full border border-teal-300 bg-teal-50/40 rounded-lg px-3 py-2 font-bold text-teal-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Costo Ejecutado (COP)
                  </label>
                  <input
                    type="number"
                    value={execForm.costCop}
                    onChange={e =>
                      setExecForm({ ...execForm, costCop: Number(e.target.value) || 0 })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Técnico Ejecutor *
                  </label>
                  <input
                    type="text"
                    required
                    value={execForm.technicianName}
                    onChange={e => setExecForm({ ...execForm, technicianName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Proveedor / Empresa Contratista
                  </label>
                  <input
                    type="text"
                    value={execForm.contractorCompany}
                    onChange={e =>
                      setExecForm({ ...execForm, contractorCompany: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Descripción del Trabajo Realizado *
                </label>
                <textarea
                  rows={2}
                  required
                  value={execForm.descriptionOfWork}
                  onChange={e => setExecForm({ ...execForm, descriptionOfWork: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Repuestos e Insumos Reemplazados (separados por coma)
                </label>
                <input
                  type="text"
                  value={execForm.partsReplacedText}
                  onChange={e => setExecForm({ ...execForm, partsReplacedText: e.target.value })}
                  placeholder="Ej: Filtro de aire, correa de transmisión, aceite sintético..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              {/* LISTA DE VERIFICACIÓN DE SEGURIDAD POST-MANTENIMIENTO */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-black text-slate-900 text-xs flex items-center gap-1.5">
                    <CheckSquare className="w-4 h-4 text-teal-600" />
                    Lista de Verificación de Condiciones Seguras Post-Mantenimiento
                  </span>
                  <span className="text-[11px] font-bold text-teal-700">
                    {execForm.checklist.filter(c => c.verified).length}/{execForm.checklist.length} verificados
                  </span>
                </div>

                <div className="space-y-1.5">
                  {execForm.checklist.map((item, idx) => (
                    <label
                      key={item.id}
                      className="flex items-start gap-2.5 p-2 rounded-lg bg-white border border-slate-200 cursor-pointer hover:border-teal-300"
                    >
                      <input
                        type="checkbox"
                        checked={item.verified}
                        onChange={e => {
                          const next = [...execForm.checklist];
                          next[idx] = { ...item, verified: e.target.checked };
                          setExecForm({ ...execForm, checklist: next });
                        }}
                        className="mt-0.5 w-4 h-4 rounded border-slate-300 text-teal-600"
                      />
                      <span className="text-xs text-slate-800 font-medium">{item.item}</span>
                    </label>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={execForm.newCheckItemText}
                    onChange={e => setExecForm({ ...execForm, newCheckItemText: e.target.value })}
                    placeholder="Agregar ítem de verificación adicional..."
                    className="flex-1 border border-slate-300 bg-white rounded-lg px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!execForm.newCheckItemText.trim()) return;
                      setExecForm(prev => ({
                        ...prev,
                        checklist: [
                          ...prev.checklist,
                          {
                            id: `chk-${Date.now()}`,
                            item: prev.newCheckItemText.trim(),
                            verified: true
                          }
                        ],
                        newCheckItemText: ''
                      }));
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-white font-bold text-xs cursor-pointer"
                  >
                    + Añadir Ítem
                  </button>
                </div>
              </div>

              {/* EVIDENCIA Y OBSERVACIONES */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-xl bg-teal-50/50 border border-teal-200">
                <div>
                  <label className="block font-bold text-teal-950 mb-1">
                    Adjuntar Evidencia (Reporte Técnico, Certificado, Foto, Factura)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,image/*,.doc,.docx"
                    onChange={e => handleFileUpload(e, 'EXECUTE_ORDER')}
                    className="w-full text-[11px] bg-white border border-teal-300 rounded-lg p-1.5"
                  />
                  {execForm.evidenceName && (
                    <div className="text-[11px] text-teal-800 font-bold mt-1">
                      ✓ Archivo cargado: {execForm.evidenceName}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-teal-950 mb-1">
                    Estado del Activo al Finalizar el Mantenimiento *
                  </label>
                  <select
                    value={execForm.postMaintenanceAssetStatus}
                    onChange={e =>
                      setExecForm({
                        ...execForm,
                        postMaintenanceAssetStatus: e.target.value as
                          | 'OPERATIVO'
                          | 'REVISION_PENDIENTE'
                          | 'MANTENIMIENTO'
                      })
                    }
                    className="w-full border border-teal-300 bg-white rounded-lg px-3 py-2 font-bold"
                  >
                    <option value="OPERATIVO">Operativo Seguro (Habilitado en Activos)</option>
                    <option value="REVISION_PENDIENTE">Operativo con Restricción / Seguimiento</option>
                    <option value="MANTENIMIENTO">Continúa Retirado Temporalmente de Servicio</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-teal-950 mb-1">
                    Observaciones Técnicas y Recomendaciones de Seguridad
                  </label>
                  <input
                    type="text"
                    value={execForm.evidenceNotes}
                    onChange={e => setExecForm({ ...execForm, evidenceNotes: e.target.value })}
                    placeholder="Conclusiones técnicas, recomendaciones de operación segura..."
                    className="w-full border border-teal-300 bg-white rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setExecutingOrder(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow-sm cursor-pointer"
                >
                  Validar Ejecución, Actualizar Activo y Cumplir en Plan Anual
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: CONFIGURAR FRECUENCIA Y MANUAL DEL FABRICANTE EN EL ACTIVO   */}
      {/* ===================================================================== */}
      {configuringAsset && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-[11px] font-bold text-teal-700 uppercase">
                  Hoja de Vida en Módulo Activos • {configuringAsset.code}
                </div>
                <h3 className="text-base font-black text-slate-900">
                  Configurar Frecuencia y Parámetros Técnicos ({configuringAsset.name})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfiguringAsset(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAssetConfiguration} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Marca</label>
                  <input
                    type="text"
                    value={assetConfigForm.brand}
                    onChange={e => setAssetConfigForm({ ...assetConfigForm, brand: e.target.value })}
                    placeholder="Ej: Toyota / Atlas Copco"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Modelo</label>
                  <input
                    type="text"
                    value={assetConfigForm.model}
                    onChange={e => setAssetConfigForm({ ...assetConfigForm, model: e.target.value })}
                    placeholder="Modelo / Referencia"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Número de Serie</label>
                  <input
                    type="text"
                    value={assetConfigForm.serialNumber}
                    onChange={e =>
                      setAssetConfigForm({ ...assetConfigForm, serialNumber: e.target.value })
                    }
                    placeholder="SN-..."
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Especificaciones Técnicas (Capacidad, Potencia, Voltaje, Presión)
                </label>
                <input
                  type="text"
                  value={assetConfigForm.technicalSpecs}
                  onChange={e =>
                    setAssetConfigForm({ ...assetConfigForm, technicalSpecs: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Criterio Técnico de Frecuencia *
                  </label>
                  <select
                    value={assetConfigForm.schedulingCriterion}
                    onChange={e =>
                      setAssetConfigForm({
                        ...assetConfigForm,
                        schedulingCriterion: e.target.value as MaintenanceSchedulingCriterion
                      })
                    }
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 font-semibold"
                  >
                    <option value="MANUAL_FABRICANTE">Manual del Fabricante</option>
                    <option value="CONDICIONES_USO">Condiciones de Uso / Operación</option>
                    <option value="CRITERIO_TECNICO_SST">Criterio Técnico SST / Normativo</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Periodicidad de Mantenimiento *
                  </label>
                  <select
                    value={assetConfigForm.maintenanceFrequency}
                    onChange={e => {
                      const freq = e.target.value;
                      setAssetConfigForm({
                        ...assetConfigForm,
                        maintenanceFrequency: freq,
                        maintenanceIntervalDays: FREQUENCY_DAYS_MAP[freq] || 90
                      });
                    }}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 font-bold"
                  >
                    <option value="SEMANAL">Semanal (7 días)</option>
                    <option value="MENSUAL">Mensual (30 días)</option>
                    <option value="BIMESTRAL">Bimestral (60 días)</option>
                    <option value="TRIMESTRAL">Trimestral (90 días)</option>
                    <option value="SEMESTRAL">Semestral (180 días)</option>
                    <option value="ANUAL">Anual (365 días)</option>
                    <option value="PERSONALIZADA">Personalizada</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Intervalo en Días *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1825}
                    value={assetConfigForm.maintenanceIntervalDays}
                    onChange={e =>
                      setAssetConfigForm({
                        ...assetConfigForm,
                        maintenanceIntervalDays: Number(e.target.value) || 90
                      })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Próxima Fecha Programada *
                  </label>
                  <input
                    type="date"
                    required
                    value={assetConfigForm.nextMaintenanceDate}
                    onChange={e =>
                      setAssetConfigForm({
                        ...assetConfigForm,
                        nextMaintenanceDate: e.target.value
                      })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Referencia del Manual del Fabricante / Recomendación Técnica
                </label>
                <input
                  type="text"
                  value={assetConfigForm.technicalReference}
                  onChange={e =>
                    setAssetConfigForm({
                      ...assetConfigForm,
                      technicalReference: e.target.value
                    })
                  }
                  placeholder="Ej: Manual de operación y mantenimiento Sec. 4 - Cada 500 horas o 90 días"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setConfiguringAsset(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-black cursor-pointer"
                >
                  Guardar en el Activo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 4: RESTRICCIÓN DE USO O RETIRO TEMPORAL DE SERVICIO             */}
      {/* ===================================================================== */}
      {restrictingAsset && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-[11px] font-bold text-amber-700 uppercase">
                  Control Operativo de Seguridad • {restrictingAsset.code}
                </div>
                <h3 className="text-base font-black text-slate-900">
                  Restricción o Retiro Temporal de Servicio ({restrictingAsset.name})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRestrictingAsset(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRestriction} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Decisión Técnica sobre el Equipo / Instalación *
                </label>
                <select
                  value={restrictionForm.actionType}
                  onChange={e =>
                    setRestrictionForm({
                      ...restrictionForm,
                      actionType: e.target.value as any
                    })
                  }
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
                >
                  <option value="RETIRO_TEMPORAL">
                    Retiro Temporal de Servicio / Fuera de Servicio (No Operar)
                  </option>
                  <option value="RESTRICCION_CONDICIONADA">
                    Restricción Operativa Condicionada (En Revisión)
                  </option>
                  <option value="HABILITAR_OPERATIVO">
                    Habilitar / Reintegrar a Servicio Operativo Seguro
                  </option>
                  <option value="BAJA_DEFINITIVA">Baja Definitiva del Activo</option>
                </select>
              </div>

              {restrictionForm.actionType !== 'HABILITAR_OPERATIVO' && (
                <>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Condición Insegura / Motivo Técnico de la Restricción o Retiro *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={restrictionForm.unsafeConditionReason}
                      onChange={e =>
                        setRestrictionForm({
                          ...restrictionForm,
                          unsafeConditionReason: e.target.value
                        })
                      }
                      placeholder="Describa la falla, desgaste crítico, ausencia de guarda o riesgo detectado..."
                      className="w-full border border-slate-300 rounded-lg px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Medidas de Bloqueo, Señalización o Control Aplicadas *
                    </label>
                    <input
                      type="text"
                      required
                      value={restrictionForm.safetyLockoutMeasures}
                      onChange={e =>
                        setRestrictionForm({
                          ...restrictionForm,
                          safetyLockoutMeasures: e.target.value
                        })
                      }
                      className="w-full border border-slate-300 rounded-lg px-3 py-2"
                    />
                  </div>

                  {(restrictionForm.actionType === 'RETIRO_TEMPORAL' ||
                    restrictionForm.actionType === 'RESTRICCION_CONDICIONADA') && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                      <label className="flex items-center gap-2 font-bold text-amber-950 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={restrictionForm.autoCreateCorrectiveOrder}
                          onChange={e =>
                            setRestrictionForm({
                              ...restrictionForm,
                              autoCreateCorrectiveOrder: e.target.checked
                            })
                          }
                          className="w-4 h-4 rounded text-amber-600"
                        />
                        <span>
                          Generar automáticamente Orden de Mantenimiento Correctivo (OT)
                        </span>
                      </label>

                      {restrictionForm.autoCreateCorrectiveOrder && (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <div>
                            <label className="block text-[11px] font-bold text-amber-900 mb-0.5">
                              Fecha Programada OT Correctiva
                            </label>
                            <input
                              type="date"
                              value={restrictionForm.correctiveScheduledDate}
                              onChange={e =>
                                setRestrictionForm({
                                  ...restrictionForm,
                                  correctiveScheduledDate: e.target.value
                                })
                              }
                              className="w-full border border-amber-300 bg-white rounded-lg px-2 py-1"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-amber-900 mb-0.5">
                              Técnico / Responsable Correctivo
                            </label>
                            <input
                              type="text"
                              value={restrictionForm.correctiveTechnician}
                              onChange={e =>
                                setRestrictionForm({
                                  ...restrictionForm,
                                  correctiveTechnician: e.target.value
                                })
                              }
                              className="w-full border border-amber-300 bg-white rounded-lg px-2 py-1"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Autorizado / Registrado por
                </label>
                <MasterWorkerDropdown
                  value={restrictionForm.authorizedBy}
                  onChange={val => setRestrictionForm({ ...restrictionForm, authorizedBy: val })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setRestrictingAsset(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-black cursor-pointer"
                >
                  Actualizar Estado en Activos
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 5: FICHA TÉCNICA E HISTORIAL DE MANTENIMIENTO DEL ACTIVO        */}
      {/* ===================================================================== */}
      {viewingAssetHistory && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-teal-300 uppercase">
                  Hoja de Vida Conectada desde Activos • {viewingAssetHistory.code}
                </div>
                <h3 className="text-base font-black">{viewingAssetHistory.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingAssetHistory(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Código Activo</span>
                  <span className="font-mono font-black text-slate-900">{viewingAssetHistory.code}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Ubicación</span>
                  <span className="font-bold text-slate-800">{viewingAssetHistory.locationDetails}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Último Mant.</span>
                  <span className="font-bold text-slate-800">
                    {String(viewingAssetHistory.meta?.lastMaintenanceDate || viewingAssetHistory.lastInspectionDate)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Próximo Mant.</span>
                  <span className="font-black text-teal-700">
                    {String(viewingAssetHistory.meta?.nextMaintenanceDate || viewingAssetHistory.nextInspectionDate)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h4 className="font-black text-slate-900 uppercase">
                  Historial de Órdenes de Mantenimiento ({getAssetOrders(viewingAssetHistory).length})
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingAssetHistory;
                    setViewingAssetHistory(null);
                    handleOpenNewOrderModal(target, 'PREVENTIVO');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-teal-600 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nueva OT para este Activo</span>
                </button>
              </div>

              {getAssetOrders(viewingAssetHistory).length === 0 ? (
                <div className="p-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300 text-slate-500">
                  Aún no hay órdenes de mantenimiento registradas para este activo.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {getAssetOrders(viewingAssetHistory).map(ot => (
                    <div
                      key={ot.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-teal-800">{ot.orderNumber}</span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 font-bold text-[10px]">
                            {ot.type}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              ot.status === 'EJECUTADA_CONFORME'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {ot.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <div className="text-slate-800 font-medium">{ot.descriptionOfWork}</div>
                        <div className="text-[11px] text-slate-500">
                          Fecha: <strong>{ot.executionDate || ot.scheduledDate}</strong> • Técnico:{' '}
                          {ot.technicianName} • Repuestos: {(ot.partsReplaced || []).join(', ') || 'N/A'}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {ot.status !== 'EJECUTADA_CONFORME' && (
                          <button
                            type="button"
                            onClick={() => {
                              setViewingAssetHistory(null);
                              handleOpenExecuteOrderModal(ot);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px] cursor-pointer"
                          >
                            Ejecutar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handlePrintWorkOrderPdf(ot)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

