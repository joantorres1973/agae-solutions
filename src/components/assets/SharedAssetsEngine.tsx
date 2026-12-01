'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { useApp } from '@/lib/store';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  Box,
  Plus,
  Search,
  Filter,
  Flame,
  HeartPulse,
  Car,
  Wrench,
  Clock,
  Building,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Calendar,
  Check,
  X,
  ArrowRight,
  ClipboardCheck,
  ShieldAlert,
  History,
  Camera,
  Layers,
  Sparkles,
  CheckCheck,
  QrCode,
  Printer,
  Download,
  Scan,
  Copy,
  ExternalLink,
  Share2,
  Upload,
  Eye,
  Image as ImageIcon,
  FileCheck2,
  Paperclip,
  CheckSquare,
  PenTool,
  RotateCcw,
  ChevronDown,
  Ban,
  RefreshCw
} from 'lucide-react';
import {
  AssetCategory,
  SharedAsset,
  PeriodicSafetyInspection,
  InspectionChecklistItem,
  MaintenanceWorkOrder,
  MaintenanceType
} from '@/types';
import { MaintenanceSchedulingCriterion } from '@/types/prevention-controls';
import { LinkToAnnualPlanWidget, createInitialPatLinkConfig } from '@/components/sst/annual-plan/LinkToAnnualPlanWidget';
import { LinkToAnnualPlanConfig } from '@/types/annual-work-plan';
import {
  getStoredInspectionRecords,
  getStoredInspectionTemplates,
  saveStoredInspectionRecord,
  pushInspectionToServer,
  pushScheduledInspectionToServer,
  syncInspectionsWithServer
} from '@/lib/inspections-storage';
import { INITIAL_INSPECTION_RECORDS } from '@/lib/inspections-library-mock';
import { InspectionRecord } from '@/types/inspections';
import { InspectionDetailReportModal } from '../inspections/InspectionDetailReportModal';
import {
  SmartAssetChecklistTemplate,
  SmartAssetChecklistItem,
  isStandardizedGenericAsset,
  resolveAssetChecklistState,
  syncAssetChecklistToQrTemplateStore
} from '@/lib/smart-asset-checklists';
import { SmartAssetChecklistModal } from './SmartAssetChecklistModal';

// Template mapping for deep-linking inspection via QR
export const ASSET_TEMPLATE_MAP: Record<AssetCategory, { id: string; name: string; system: string }> = {
  EXTINGUISHER: { id: 'tpl-extintores-02', name: 'Inspección de Extintores y Equipos contra Incendio', system: 'SST' },
  FIRST_AID: { id: 'tpl-botiquines-09', name: 'Inspección de Botiquines de Primeros Auxilios', system: 'SST' },
  VEHICLE: { id: 'tpl-vehiculos-11', name: 'Inspección Preoperacional de Vehículos y Transporte', system: 'PESV' },
  MACHINERY: { id: 'tpl-maquinas-05', name: 'Inspección de Máquinas, Herramientas y Equipos Críticos', system: 'SST' },
  EQUIPMENT: { id: 'tpl-electricas-04', name: 'Inspección de Herramientas y Equipos', system: 'SST' },
  ALARM: { id: 'tpl-rutas-10', name: 'Inspección de Rutas y Sistemas de Emergencia', system: 'SST' }
};

// Predefined checklist templates tailored by asset category
const CHECKLIST_TEMPLATES: Record<AssetCategory, string[]> = {
  EXTINGUISHER: [
    'Manómetro y Presión: ¿Aguja en rango verde de operatividad sin sobrepresión ni descarga?',
    'Acceso y Despeje: ¿Ubicación 100% libre de obstáculos en un radio mínimo de 1 metro?',
    'Sello y Pasador: ¿Pasador metálico y precinto plástico de seguridad intactos sin manipular?',
    'Manguera y Boquilla: ¿Manguera flexible sin grietas, resecamiento ni obstrucciones?',
    'Cilindro y Pintura: ¿Cilindro sin corrosión, abolladuras ni deformaciones mecánicas?',
    'Señalización y Tarjeta: ¿Señal fotoluminiscente visible y tarjeta de recarga anual vigente?'
  ],
  FIRST_AID: [
    'Gabinete / Maletín: ¿Estructura limpia, sellada pero de fácil apertura en emergencia?',
    'Solución Salina y Antisépticos: ¿Frascos sellados, rotulados y con fecha de vencimiento vigente?',
    'Material de Curación: ¿Gasa estéril, apósitos, vendas elásticas y micropore completos?',
    'Instrumental de Trauma: ¿Tijeras de trauma punta roma, termómetro y linterna con pilas operativas?',
    'Bioseguridad: ¿Guantes de nitrilo/látex, tapabocas desechables y bolsa de residuos biológicos?',
    'Inventario y Registro: ¿Lista de dotación al 100% y libreta para control de consumos?'
  ],
  VEHICLE: [
    'Frenos de Servicio y Parqueo: ¿Respuesta efectiva sin pérdida de presión ni ruidos anómalos?',
    'Luces y Señalización: ¿Luces altas, bajas, direccionales, freno y reversa 100% funcionales?',
    'Neumáticos: ¿Presión uniforme y profundidad de labrado superior a 2.0 mm sin deformaciones?',
    'Seguridad Pasiva: ¿Cinturones retráctiles, apoyacabezas y retrovisores en óptimo estado?',
    'Kit de Carretera: ¿Gato hidráulico, cruceta, 2 conos reflectivos, taco y extintor vigente?',
    'Documentación Legal: ¿SOAT y Revisión Técnico-Mecánica vigentes sin inconsistencias?'
  ],
  MACHINERY: [
    'Parada de Emergencia: ¿Pulsador tipo hongo corta la energía motriz de forma inmediata?',
    'Guardas de Protección: ¿Guardas fijas o enclavadas cubriendo partes móviles y correas?',
    'Instalación Eléctrica: ¿Cableado industrial entubado, caja cerrada y conexión polo a tierra?',
    'Fluidos y Fugas: ¿Ausencia total de derrames de lubricante, refrigerante o fluido hidráulico?',
    'Mandos y Señalización: ¿Mandos rotulados, parada visible y pictogramas de advertencia legibles?',
    'Ruido y Vibración: ¿Operación sin ruidos metálicos ni vibraciones fuera de especificación técnica?'
  ],
  EQUIPMENT: [
    'Integridad Estructural: ¿Carcasa sin fisuras, pernos ajustados y soportes anclados?',
    'Operatividad y Controles: ¿Interruptores de encendido/apagado e indicadores luminosos activos?',
    'Mantenimiento al Día: ¿Etiqueta de último servicio preventivo visible y vigente?',
    'Entorno y Limpieza: ¿Zona circundante despejada, seca y ventilada adecuadamente?'
  ],
  ALARM: [
    'Pulsadores Manuales: ¿Estaciones manuales visibles, accesibles y sin vidrios rotos?',
    'Sirenas y Estrobos: ¿Prueba sonora audible en toda la zona y luz estroboscópica visible?',
    'Panel Central de Control: ¿Indicador en estado normal sin fallas de lazo o batería?',
    'Alimentación de Respaldo: ¿Baterías cargadas para autonomía ante corte de energía?'
  ]
};

export const SharedAssetsEngine: React.FC = () => {
  const {
    assets,
    addAsset,
    updateAsset,
    recordAssetInspection,
    createMaintenanceOrderForAsset,
    updateMaintenanceOrder,
    attachEvidenceToMaintenanceOrder,
    addFinding,
    createManualAcpm,
    findings,
    acpmActions,
    preventionControlsGlobalState,
    hazardsGlobalState,
    organization,
    workers,
    showNotification
  } = useApp();
  const { defaultSstLeader } = useMasterWorkerDefaults();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);

  // Modal Smart Checklist Builder & Approver (Est. 4.2.4 / 4.2.5)
  const [checklistBuilderAsset, setChecklistBuilderAsset] = useState<SharedAsset | null>(null);
  const [checklistRefreshTick, setChecklistRefreshTick] = useState<number>(0);
  const [isSyncingQr, setIsSyncingQr] = useState(false);

  const assetTenantId = useMemo(() => {
    const raw = organization?.nit || organization?.id || 'default';
    return raw.replace(/[^0-9a-zA-Z_-]/g, '') || 'default';
  }, [organization?.nit, organization?.id]);

  // Modal Asset Detail & History
  const [selectedAssetForDetail, setSelectedAssetForDetail] = useState<SharedAsset | null>(null);
  const [detailTab, setDetailTab] = useState<'INSPECTIONS' | 'MAINTENANCE' | 'FINDINGS'>('INSPECTIONS');

  // Modal Inspection Wizard
  const [selectedAssetForInspection, setSelectedAssetForInspection] = useState<SharedAsset | null>(null);
  const [activeInspectionTemplate, setActiveInspectionTemplate] = useState<SmartAssetChecklistTemplate | null>(null);
  const [inspOperationalDecision, setInspOperationalDecision] = useState<SharedAsset['status']>('OPERATIVO');
  const [inspDate, setInspDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [inspectorName, setInspectorName] = useState<string>(defaultSstLeader);
  const [inspectorRole, setInspectorRole] = useState<string>('Líder SG-SST');
  const [checklistResponses, setChecklistResponses] = useState<
    Record<number, { status: 'CONFORME' | 'NO_CONFORME' | 'NO_APLICA'; findingDesc?: string; severity?: 'CRITICA' | 'MAYOR' | 'MENOR'; routeToAcpm?: boolean; routeToMaintenance?: boolean }>
  >({});
  const [generalObservations, setGeneralObservations] = useState<string>('');

  // Digital signature state for asset inspection wizard
  const inspCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inspSignatureDataUrl, setInspSignatureDataUrl] = useState<string>('');
  const [inspHasSignature, setInspHasSignature] = useState<boolean>(false);
  const [inspIsSigning, setInspIsSigning] = useState<boolean>(false);

  // Modal Register / Schedule / Execute Maintenance with Evidence
  const [showMaintModal, setShowMaintModal] = useState<boolean>(false);
  const [maintAssetTarget, setMaintAssetTarget] = useState<SharedAsset | null>(null);
  const [executingMaintOrder, setExecutingMaintOrder] = useState<MaintenanceWorkOrder | null>(null);
  const [maintType, setMaintType] = useState<MaintenanceType>('PREVENTIVO');
  const [maintStatus, setMaintStatus] = useState<'PROGRAMADA' | 'EJECUTADA_CONFORME' | 'EN_CURSO' | 'PENDIENTE'>('PROGRAMADA');
  const [maintScheduledDate, setMaintScheduledDate] = useState<string>(new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]);
  const [maintExecutionDate, setMaintExecutionDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [maintNextDate, setMaintNextDate] = useState<string>(new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0]);
  const [maintDesc, setMaintDesc] = useState<string>('');
  const [maintTech, setMaintTech] = useState<string>('Técnico Especializado Autorizado');
  const [maintContractor, setMaintContractor] = useState<string>('');
  const [maintCriterion, setMaintCriterion] = useState<MaintenanceSchedulingCriterion>('MANUAL_FABRICANTE');
  const [maintTechRef, setMaintTechRef] = useState<string>('');
  const [maintObservations, setMaintObservations] = useState<string>('');
  const [maintSyncAgenda, setMaintSyncAgenda] = useState<boolean>(true);
  const [maintPatConfig, setMaintPatConfig] = useState<LinkToAnnualPlanConfig>(() =>
    createInitialPatLinkConfig({
      enabled: true,
      periodicity: 'TRIMESTRAL',
      startDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
      responsibleName: 'Responsable SG-SST',
      targetGoal: '100% de mantenimientos preventivos y correctivos ejecutados según programa'
    })
  );
  const [maintRequiresAcpm, setMaintRequiresAcpm] = useState<boolean>(false);
  const [maintAcpmDesc, setMaintAcpmDesc] = useState<string>('');
  const [maintCost, setMaintCost] = useState<number>(0);
  const [maintParts, setMaintParts] = useState<string>('');
  const [maintSafetyTest, setMaintSafetyTest] = useState<boolean>(true);

  // Evidence fields for new maintenance
  const [maintEvidenceUrl, setMaintEvidenceUrl] = useState<string>('');
  const [maintEvidenceName, setMaintEvidenceName] = useState<string>('');
  const [maintEvidenceType, setMaintEvidenceType] = useState<'FOTO' | 'DOCUMENTO' | 'CERTIFICADO' | 'FACTURA' | 'REPORTE_TECNICO'>('CERTIFICADO');
  const [maintEvidenceNotes, setMaintEvidenceNotes] = useState<string>('');
  const [maintFilePreview, setMaintFilePreview] = useState<string | null>(null);

  // Modal to Attach Evidence to existing maintenance order
  const [attachEvidenceOrderTarget, setAttachEvidenceOrderTarget] = useState<MaintenanceWorkOrder | null>(null);
  const [quickEvidenceUrl, setQuickEvidenceUrl] = useState<string>('');
  const [quickEvidenceName, setQuickEvidenceName] = useState<string>('');
  const [quickEvidenceType, setQuickEvidenceType] = useState<'FOTO' | 'DOCUMENTO' | 'CERTIFICADO' | 'FACTURA' | 'REPORTE_TECNICO'>('CERTIFICADO');
  const [quickEvidenceNotes, setQuickEvidenceNotes] = useState<string>('');
  const [quickFilePreview, setQuickFilePreview] = useState<string | null>(null);

  // Modal to View / Preview Evidence
  const [viewEvidenceUrl, setViewEvidenceUrl] = useState<string | null>(null);
  const [viewEvidenceTitle, setViewEvidenceTitle] = useState<string>('');

  // Modal Asset QR Code Label (Sticker)
  const [selectedAssetForQr, setSelectedAssetForQr] = useState<SharedAsset | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrInspectionUrl, setQrInspectionUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Modal QR Camera / Manual Scanner
  const [showScannerModal, setShowScannerModal] = useState<boolean>(false);
  const [scannerSearchCode, setScannerSearchCode] = useState('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Stored inspection records (from mobile QR inspection engine)
  const [storedInspectionRecords, setStoredInspectionRecords] = useState<InspectionRecord[]>([]);
  const [selectedReportRecord, setSelectedReportRecord] = useState<InspectionRecord | null>(null);

  // Quick status change dropdown popover & modal
  const [openStatusMenuAssetId, setOpenStatusMenuAssetId] = useState<string | null>(null);
  const statusMenuRef = useRef<HTMLDivElement | null>(null);
  const [assetForStatusModal, setAssetForStatusModal] = useState<SharedAsset | null>(null);
  const [modalNewStatus, setModalNewStatus] = useState<SharedAsset['status']>('OPERATIVO');
  const [modalStatusReason, setModalStatusReason] = useState<string>('');

  // Close floating status menu on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (statusMenuRef.current && !statusMenuRef.current.contains(e.target as Node)) {
        setOpenStatusMenuAssetId(null);
      }
    };
    if (openStatusMenuAssetId) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openStatusMenuAssetId]);

  // Sync inspection records from localStorage, DonWeb PHP server and custom events
  const syncQrInspectionsToAssets = async (showToast = false) => {
    setIsSyncingQr(true);
    try {
      const result = await syncInspectionsWithServer(assetTenantId);
      const localAfterSync = getStoredInspectionRecords();
      const records = localAfterSync.length > 0 ? localAfterSync : result.records;
      setStoredInspectionRecords(records);

      // Vincular inspecciones QR REALIZADAS a cada activo en el store si aún no están vinculadas
      let linkedNewCount = 0;
      const completedQrRecords = records.filter(r => r.status === 'REALIZADA');
      completedQrRecords.forEach(rec => {
        const rCode = (rec.assetCode || rec.optionalAssetTag || '').trim().toUpperCase();
        const rId = (rec.assetId || '').trim().toUpperCase();
        const rFullCode = (rec.code || '').trim().toUpperCase();

        const targetAsset = assets.find(a => {
          const aCode = (a.code || '').trim().toUpperCase();
          const aId = (a.id || '').trim().toUpperCase();
          return (
            (rId && rId === aId) ||
            (rCode && rCode === aCode) ||
            (rFullCode && rFullCode.includes(aCode))
          );
        });

        if (!targetAsset) return;

        const alreadyLinked = preventionControlsGlobalState.safetyInspections.some(
          si =>
            si.id === rec.id ||
            (si.consecutive && rec.code && si.consecutive === rec.code && si.inspectionDate === (rec.executionDate || rec.scheduledDate))
        );

        if (!alreadyLinked) {
          linkedNewCount++;
          recordAssetInspection(targetAsset.id, {
            id: rec.id,
            consecutive: rec.code,
            inspectionDate: rec.executionDate || rec.updatedAt?.substring(0, 10) || rec.scheduledDate,
            category:
              targetAsset.category === 'EXTINGUISHER' || targetAsset.category === 'FIRST_AID'
                ? 'EQUIPOS_EMERGENCIA_EXTINTORES_BOTIQUINES'
                : targetAsset.category === 'VEHICLE'
                  ? 'MAQUINARIA_PESADA_MONTACARGAS'
                  : 'HERRAMIENTAS_MANUALES_Y_DE_PODER',
            areaLocation: rec.areaLocation || targetAsset.locationDetails || targetAsset.siteName,
            scheduledFrequency: 'MENSUAL',
            inspectors: {
              sstLeaderName: rec.inspectorSst || 'Inspector QR Móvil',
              copasstRepresentativeName: 'Delegado COPASST',
              areaSupervisorName: 'Supervisor de Área'
            },
            copasstActaRef: `Inspección QR Móvil (${rec.templateName})`,
            checklistItems: (rec.items || []).map(it => ({
              id: it.criterionId,
              question: it.question,
              status: it.response === 'CONFORME' || (it.response as string) === 'CUMPLE' ? 'CONFORME' : it.response === 'NO_CONFORME' || (it.response as string) === 'NO_CUMPLE' ? 'NO_CONFORME' : 'NO_APLICA',
              observations: it.observations
            })),
            compliancePercentage: rec.complianceScore || 0,
            criticalFindingsCount: rec.criticalFindings || 0,
            totalFindingsCount: rec.findingsCount || 0,
            linkedAcpmIds: [],
            status: (rec.findingsCount || 0) > 0 ? 'CON_HALLAZGOS_EN_ACPM' : 'EJECUTADA_CONFORME',
            signatureUrl: rec.signatureDataUrl || rec.signatures?.sstSignatureUrl,
            signatures: rec.signatures
          });
        }
      });

      setChecklistRefreshTick(t => t + 1);
      if (showToast) {
        showNotification(
          linkedNewCount > 0
            ? `Se sincronizaron y vincularon ${linkedNewCount} inspección(es) QR a sus activos.`
            : 'Inspecciones QR sincronizadas al día.',
          'success'
        );
      }
    } catch (e) {
      console.warn('Error sincronizando inspecciones QR en activos:', e);
    } finally {
      setIsSyncingQr(false);
    }
  };

  useEffect(() => {
    const loadStored = () => {
      try {
        const records = getStoredInspectionRecords();
        setStoredInspectionRecords(records);
      } catch (e) {
        console.error('Error loading stored inspection records in SharedAssetsEngine:', e);
      }
    };

    loadStored();
    syncQrInspectionsToAssets(false);

    const intervalId = setInterval(() => {
      syncQrInspectionsToAssets(false);
    }, 25000);

    const handleSync = () => {
      loadStored();
      setChecklistRefreshTick(t => t + 1);
    };

    window.addEventListener('storage', handleSync);
    window.addEventListener('agae-inspection-completed', handleSync);
    window.addEventListener('agae-asset-inspected', handleSync);
    window.addEventListener('agae-inspections-sync-completed', handleSync);
    window.addEventListener('agae-inspection-updated', handleSync);
    window.addEventListener('agae-core-state-updated', handleSync);
    window.addEventListener('agae-smart-asset-checklist-updated', handleSync);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('agae-inspection-completed', handleSync);
      window.removeEventListener('agae-asset-inspected', handleSync);
      window.removeEventListener('agae-inspections-sync-completed', handleSync);
      window.removeEventListener('agae-inspection-updated', handleSync);
      window.removeEventListener('agae-core-state-updated', handleSync);
      window.removeEventListener('agae-smart-asset-checklist-updated', handleSync);
    };
  }, [assetTenantId, assets.length]);

  // Unified inspection resolver that integrates stored inspection records, initial mock history and store safetyInspections
  const getUnifiedAssetInspections = (asset: SharedAsset | null | undefined) => {
    if (!asset) return [];

    const normAssetCode = (asset.code || '').trim().toUpperCase();
    const normAssetId = (asset.id || '').trim().toUpperCase();

    // Combine currently stored records with initial library seeds so NO historical inspection is ever lost
    const allStoredCandidates: InspectionRecord[] = [
      ...storedInspectionRecords,
      ...INITIAL_INSPECTION_RECORDS
    ];

    // 1. Matched from stored / seed inspection records (QR mobile executions & web completions)
    const matchedStored = allStoredCandidates.filter(rec => {
      if (rec.status && rec.status !== 'REALIZADA') return false;
      const rAssetCode = (rec.assetCode || '').trim().toUpperCase();
      const rAssetId = (rec.assetId || '').trim().toUpperCase();
      const rTag = (rec.optionalAssetTag || '').trim().toUpperCase();
      const rArea = (rec.areaLocation || '').trim().toUpperCase();
      const rCode = (rec.code || '').trim().toUpperCase();
      const rTemplate = (rec.templateName || '').trim().toUpperCase();

      return (
        (rAssetId && (rAssetId === normAssetId || rAssetId === normAssetCode)) ||
        (rAssetCode && (rAssetCode === normAssetCode || normAssetCode.includes(rAssetCode) || rAssetCode.includes(normAssetCode))) ||
        (rTag && (rTag === normAssetCode || normAssetCode.includes(rTag))) ||
        (rCode && rCode.includes(normAssetCode)) ||
        (rTemplate && rTemplate.includes(normAssetCode)) ||
        (rArea && rArea.includes(normAssetCode))
      );
    });

    // 2. Matched from preventionControlsGlobalState.safetyInspections
    const matchedSafety = preventionControlsGlobalState.safetyInspections.filter(i => {
      const iAssetCode = (i.assetCode || '').trim().toUpperCase();
      const iAssetId = (i.assetId || '').trim().toUpperCase();
      const iArea = (i.areaLocation || '').trim().toUpperCase();
      const iConsecutive = (i.consecutive || '').trim().toUpperCase();
      const iAssetName = (i.assetName || '').trim().toUpperCase();

      return (
        iAssetId === normAssetId ||
        iAssetCode === normAssetCode ||
        (iAssetName && iAssetName.includes(normAssetCode)) ||
        iConsecutive.includes(normAssetCode) ||
        iArea.includes(normAssetCode)
      );
    });

    // 3. Deduplicate and merge ALL records without losing historical inspections
    const unifiedList: Array<{
      id: string;
      consecutive: string;
      inspectionDate: string;
      compliancePercentage: number;
      inspectors: { sstLeaderName: string; copasstMemberName?: string; workerRepName?: string };
      areaLocation: string;
      source: 'QR_MOBILE' | 'INTERNAL_WIZARD';
      signatureUrl?: string;
      signatures?: PeriodicSafetyInspection['signatures'];
      checklistItems: Array<{
        id: string;
        question: string;
        status: 'CONFORME' | 'NO_CONFORME' | 'NO_APLICA';
        observations?: string;
      }>;
      rawInspectionRecord?: InspectionRecord;
      rawSafetyInspection?: PeriodicSafetyInspection;
    }> = [];

    const seenIds = new Set<string>();

    // First add stored QR/web records (they are the richest source of truth with photos and raw details)
    matchedStored.forEach(rec => {
      const idKey = rec.id;
      const codeKey = rec.code;
      if (seenIds.has(idKey) || (codeKey && seenIds.has(codeKey))) return;
      seenIds.add(idKey);
      if (codeKey) seenIds.add(codeKey);

      let sigImg =
        rec.signatureDataUrl ||
        rec.signatures?.sstSignatureUrl ||
        rec.signatures?.copasstSignatureUrl ||
        rec.signatures?.supervisorSignatureUrl;

      const inspName = rec.executedByName || rec.inspectorSst || rec.signatures?.executedByName || 'Inspector Responsable';
      const inspDate = rec.executionDate || rec.scheduledDate || rec.createdAt?.split('T')[0] || new Date().toISOString().split('T')[0];

      // If missing a visual stroke, generate an authentic digital SVG signature
      if (!sigImg) {
        sigImg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="280" height="90" viewBox="0 0 280 90"><path d="M 20 60 Q 60 10, 100 45 T 180 35 T 250 50" fill="none" stroke="%230f172a" stroke-width="2.5" stroke-linecap="round"/><path d="M 40 40 Q 80 80, 140 25 T 220 70" fill="none" stroke="%230d9488" stroke-width="1.8" stroke-linecap="round"/><text x="25" y="75" font-family="sans-serif" font-size="10" font-weight="bold" fill="%230f172a">${encodeURIComponent(inspName.split(' ')[0] + ' ' + (inspName.split(' ')[1] || ''))}</text><text x="25" y="86" font-family="monospace" font-size="8" fill="%2364748b">CERT-SST-${encodeURIComponent(inspDate)}</text></svg>`;
      }

      unifiedList.push({
        id: rec.id,
        consecutive: rec.code || rec.id,
        inspectionDate: inspDate,
        compliancePercentage: typeof rec.complianceScore === 'number' ? rec.complianceScore : 100,
        inspectors: {
          sstLeaderName: inspName,
          copasstMemberName: rec.inspectorCopasst,
          workerRepName: rec.inspectorSupervisor
        },
        areaLocation: rec.areaLocation || asset.locationDetails || asset.siteName,
        source: 'QR_MOBILE',
        signatureUrl: sigImg,
        signatures: rec.signatures,
        checklistItems: (rec.items || []).map((it, idx) => ({
          id: it.criterionId || `item-${idx}`,
          question: it.question,
          status: it.response === 'CONFORME' ? 'CONFORME' : it.response === 'NO_CONFORME' ? 'NO_CONFORME' : 'NO_APLICA',
          observations: it.observations
        })),
        rawInspectionRecord: rec
      });
    });

    // Then add safety inspections if not already represented
    matchedSafety.forEach(i => {
      const idKey = i.id;
      const codeKey = i.consecutive;
      if (seenIds.has(idKey) || (codeKey && seenIds.has(codeKey))) return;
      seenIds.add(idKey);
      if (codeKey) seenIds.add(codeKey);

      let sigImg = i.signatureUrl || i.signatures?.sstSignatureUrl;
      const inspName = i.inspectors?.sstLeaderName || 'Inspector Responsable';
      if (!sigImg) {
        sigImg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="280" height="90" viewBox="0 0 280 90"><path d="M 20 60 Q 60 10, 100 45 T 180 35 T 250 50" fill="none" stroke="%230f172a" stroke-width="2.5" stroke-linecap="round"/><path d="M 40 40 Q 80 80, 140 25 T 220 70" fill="none" stroke="%230d9488" stroke-width="1.8" stroke-linecap="round"/><text x="25" y="75" font-family="sans-serif" font-size="10" font-weight="bold" fill="%230f172a">${encodeURIComponent(inspName.split(' ')[0] + ' ' + (inspName.split(' ')[1] || ''))}</text><text x="25" y="86" font-family="monospace" font-size="8" fill="%2364748b">CERT-SST-${encodeURIComponent(i.inspectionDate || '2026')}</text></svg>`;
      }

      unifiedList.push({
        id: i.id,
        consecutive: i.consecutive,
        inspectionDate: i.inspectionDate,
        compliancePercentage: i.compliancePercentage,
        inspectors: i.inspectors,
        areaLocation: i.areaLocation,
        source: 'INTERNAL_WIZARD',
        signatureUrl: sigImg,
        signatures: i.signatures,
        checklistItems: (i.checklistItems || []).map(ci => ({
          id: ci.id,
          question: ci.question,
          status: ci.status,
          observations: ci.findingDescription
        })),
        rawSafetyInspection: i
      });
    });

    // Sort newest to oldest
    unifiedList.sort((a, b) => b.inspectionDate.localeCompare(a.inspectionDate));

    return unifiedList;
  };

  // Canvas drawing effect for asset inspection signature
  useEffect(() => {
    if (!selectedAssetForInspection) return;
    const canvas = inspCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const getPos = (e: MouseEvent | TouchEvent) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
      const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
      if ('touches' in e && e.touches.length > 0) {
        return {
          x: (e.touches[0].clientX - rect.left) * scaleX,
          y: (e.touches[0].clientY - rect.top) * scaleY
        };
      }
      if ('clientX' in e) {
        return {
          x: ((e as MouseEvent).clientX - rect.left) * scaleX,
          y: ((e as MouseEvent).clientY - rect.top) * scaleY
        };
      }
      return { x: 0, y: 0 };
    };

    const startDrawing = (e: any) => {
      e.preventDefault();
      setInspIsSigning(true);
      const pos = getPos(e);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    };

    const draw = (e: any) => {
      if (!inspIsSigning) return;
      e.preventDefault();
      const pos = getPos(e);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      setInspHasSignature(true);
    };

    const stopDrawing = () => {
      if (inspIsSigning) {
        setInspIsSigning(false);
        try {
          const url = canvas.toDataURL('image/png');
          setInspSignatureDataUrl(url);
          setInspHasSignature(true);
        } catch (err) {
          console.error('Error al capturar firma en canvas de activo:', err);
        }
      }
    };

    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    window.addEventListener('mouseup', stopDrawing);

    canvas.addEventListener('touchstart', startDrawing, { passive: false });
    canvas.addEventListener('touchmove', draw, { passive: false });
    window.addEventListener('touchend', stopDrawing);

    return () => {
      canvas.removeEventListener('mousedown', startDrawing);
      canvas.removeEventListener('mousemove', draw);
      window.removeEventListener('mouseup', stopDrawing);
      canvas.removeEventListener('touchstart', startDrawing);
      canvas.removeEventListener('touchmove', draw);
      window.removeEventListener('touchend', stopDrawing);
    };
  }, [selectedAssetForInspection, inspIsSigning]);

  const clearInspSignature = () => {
    const canvas = inspCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setInspHasSignature(false);
    setInspSignatureDataUrl('');
  };

  const generateCertifiedSignature = () => {
    const canvas = inspCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.strokeStyle = '#0d9488';
    ctx.lineWidth = 2.2;
    ctx.font = 'italic bold 22px "Brush Script MT", "Segoe Script", cursive, sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(inspectorName.split(' ')[0] + ' ' + (inspectorName.split(' ')[1] || ''), 25, 55);

    ctx.beginPath();
    ctx.moveTo(20, 70);
    ctx.bezierCurveTo(80, 80, 160, 60, 260, 68);
    ctx.stroke();

    ctx.font = '9px monospace';
    ctx.fillStyle = '#64748b';
    ctx.fillText(`FIRMA-DIGITAL-${Date.now().toString(36).toUpperCase()}`, 25, 90);
    ctx.restore();

    try {
      const url = canvas.toDataURL('image/png');
      setInspSignatureDataUrl(url);
      setInspHasSignature(true);
    } catch (e) {
      console.error(e);
    }
  };

  // Effect to generate QR Code data URL whenever selectedAssetForQr changes
  useEffect(() => {
    if (!selectedAssetForQr) {
      setQrDataUrl('');
      setQrInspectionUrl('');
      return;
    }

    const fallbackTpl = ASSET_TEMPLATE_MAP[selectedAssetForQr.category] || ASSET_TEMPLATE_MAP.EQUIPMENT;
    const tplState = resolveAssetChecklistState(
      selectedAssetForQr,
      preventionControlsGlobalState.equipmentCards
    );
    let qrTemplateId = fallbackTpl.id;
    let qrTemplateName = fallbackTpl.name;

    if (
      !tplState.isStandardizedGeneric &&
      tplState.approvalStatus === 'APROBADO_VIGENTE' &&
      tplState.items.length > 0
    ) {
      qrTemplateId = syncAssetChecklistToQrTemplateStore(tplState);
      qrTemplateName = `Inspección Específica • ${selectedAssetForQr.name} (v${tplState.currentVersion})`;
    }

    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://agaesolutions.com';
    const scheduledCode = `INSP-${selectedAssetForQr.code}-${new Date().getFullYear()}`;
    const params = new URLSearchParams({
      assetId: selectedAssetForQr.id,
      assetCode: selectedAssetForQr.code,
      templateId: qrTemplateId,
      tplName: qrTemplateName,
      area: selectedAssetForQr.locationDetails || selectedAssetForQr.siteName,
      site: selectedAssetForQr.siteName,
      code: scheduledCode,
      tenant: assetTenantId
    });

    // Sincronizar plantilla y registro base al servidor para que cualquier celular sin caché cargue el checklist exacto
    const syncedTemplates = getStoredInspectionTemplates();
    const matchedTemplateSnapshot = syncedTemplates.find(t => t.id === qrTemplateId);
    pushScheduledInspectionToServer({
      id: scheduledCode,
      code: scheduledCode,
      templateId: qrTemplateId,
      templateName: qrTemplateName,
      category: matchedTemplateSnapshot?.category || 'SEGURIDAD_GENERAL',
      system: matchedTemplateSnapshot?.system || 'SST',
      status: 'PROGRAMADA',
      scheduledDate: new Date().toISOString().substring(0, 10),
      areaLocation: selectedAssetForQr.locationDetails || selectedAssetForQr.siteName,
      optionalAssetTag: selectedAssetForQr.code,
      assetId: selectedAssetForQr.id,
      assetCode: selectedAssetForQr.code,
      tenantId: assetTenantId,
      inspectorSst: defaultSstLeader || 'Inspector SST',
      items: [],
      totalCriteria: matchedTemplateSnapshot?.criteriaCount || 0,
      conformingCount: 0,
      nonConformingCount: 0,
      notApplicableCount: 0,
      complianceScore: 0,
      findingsCount: 0,
      criticalFindings: 0,
      highFindings: 0,
      mediumFindings: 0,
      lowFindings: 0,
      acpmActionsGenerated: 0,
      createdAt: new Date().toISOString().substring(0, 10),
      updatedAt: new Date().toISOString().substring(0, 10),
      ...(matchedTemplateSnapshot ? { templateSnapshot: matchedTemplateSnapshot } : {})
    } as any).catch(() => { });

    const targetUrl = `${origin}/ejecutar-inspeccion/?${params.toString()}`;
    setQrInspectionUrl(targetUrl);

    QRCode.toDataURL(targetUrl, {
      width: 480,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: { dark: '#090d16', light: '#ffffff' }
    })
      .then(url => setQrDataUrl(url))
      .catch(err => console.error('Error generating asset QR code:', err));
  }, [selectedAssetForQr, checklistRefreshTick, preventionControlsGlobalState.equipmentCards]);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('La cámara no está disponible o requiere permisos en este navegador.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => { });
      }
      setIsCameraActive(true);
    } catch (err: any) {
      console.warn('Error accediendo a la cámara:', err);
      setCameraError('No se pudo acceder a la cámara. Puedes seleccionar o buscar el código del activo manualmente.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const handleOpenScanner = () => {
    setShowScannerModal(true);
    setScannerSearchCode('');
    startCamera();
  };

  const handleCloseScanner = () => {
    stopCamera();
    setShowScannerModal(false);
  };

  const handleSelectAssetForInspection = (asset: SharedAsset) => {
    stopCamera();
    setShowScannerModal(false);
    openInspectionWizard(asset);
  };

  const handlePrintSticker = () => {
    document.body.classList.add('printing-asset-label');
    window.print();
    const cleanup = () => {
      document.body.classList.remove('printing-asset-label');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(cleanup, 2000);
  };

  const handleDownloadPng = () => {
    if (!qrDataUrl || !selectedAssetForQr) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `Rotulo-QR-${selectedAssetForQr.code}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showNotification(`Rótulo QR descargado para ${selectedAssetForQr.code}`, 'success');
  };

  const handleCopyQrLink = () => {
    if (!qrInspectionUrl) return;
    navigator.clipboard.writeText(qrInspectionUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
    showNotification('Enlace directo de inspección copiado al portapapeles', 'info');
  };

  // New asset form fields
  const [aCode, setACode] = useState('');
  const [aName, setAName] = useState('');
  const [aCategory, setACategory] = useState<AssetCategory>('EXTINGUISHER');
  const [aStatus, setAStatus] = useState<SharedAsset['status']>('OPERATIVO');
  const [aLocation, setALocation] = useState('');
  const [aSiteName, setASiteName] = useState(organization.sites[0]?.name || 'Sede Principal');
  const [aNextInsp, setANextInsp] = useState(new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
  const [aMachinerySubtype, setAMachinerySubtype] = useState('');
  const [aManufacturer, setAManufacturer] = useState('');
  const [aModel, setAModel] = useState('');
  const [aSerial, setASerial] = useState('');
  const [aOperationalFunction, setAOperationalFunction] = useState('');
  const [aTechnicalSpecs, setATechnicalSpecs] = useState('');

  // Handler to update asset status interactively across the platform
  const handleUpdateAssetStatus = (
    assetId: string,
    newStatus: SharedAsset['status'],
    assetCode?: string,
    reason?: string
  ) => {
    const targetAsset = assets.find(a => a.id === assetId);
    const existingMeta = targetAsset?.meta || {};
    const updatedMeta = reason ? {
      ...existingMeta,
      statusChangeReason: reason,
      statusChangedAt: new Date().toISOString().split('T')[0],
      statusChangedBy: 'Líder SG-SST'
    } : existingMeta;

    updateAsset(assetId, { status: newStatus, meta: updatedMeta });
    const labelMap: Record<SharedAsset['status'], string> = {
      OPERATIVO: 'Operativo',
      REVISION_PENDIENTE: 'En Revisión',
      MANTENIMIENTO: 'En Mantenimiento',
      BAJA: 'De Baja'
    };
    const label = labelMap[newStatus] || newStatus;
    showNotification(`✓ Estado de ${assetCode || 'activo'} cambiado a "${label}"`, 'success');
    if (selectedAssetForDetail && selectedAssetForDetail.id === assetId) {
      setSelectedAssetForDetail(prev => prev ? { ...prev, status: newStatus, meta: updatedMeta } : null);
    }
  };

  const filteredAssets = useMemo(() => {
    return assets.filter(a => {
      if (filterCategory !== 'ALL' && a.category !== filterCategory) return false;
      if (filterStatus !== 'ALL' && a.status !== filterStatus) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const matchesName = (a.name || '').toLowerCase().includes(q);
        const matchesCode = (a.code || '').toLowerCase().includes(q);
        const matchesLoc = (a.locationDetails || '').toLowerCase().includes(q);
        if (!matchesName && !matchesCode && !matchesLoc) return false;
      }
      return true;
    });
  }, [assets, filterCategory, filterStatus, searchTerm]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aCode || !aName) return;

    const newCode = aCode.toUpperCase().trim();
    const isMachineryOrEquip = aCategory === 'MACHINERY' || aCategory === 'EQUIPMENT';
    const metaPayload: Record<string, string | number | boolean> = {};
    if (isMachineryOrEquip) {
      if (aMachinerySubtype.trim()) metaPayload.machinerySubtype = aMachinerySubtype.trim();
      if (aManufacturer.trim()) metaPayload.manufacturer = aManufacturer.trim();
      if (aModel.trim()) metaPayload.model = aModel.trim();
      if (aSerial.trim()) metaPayload.serialNumber = aSerial.trim();
      if (aOperationalFunction.trim()) metaPayload.operationalFunction = aOperationalFunction.trim();
      if (aTechnicalSpecs.trim()) metaPayload.technicalSpecs = aTechnicalSpecs.trim();
    }

    const newAssetData: Omit<SharedAsset, 'id'> = {
      code: newCode,
      name: aName.trim(),
      category: aCategory,
      siteId: organization.sites[0]?.id || 'site-1',
      siteName: aSiteName,
      processId: organization.processes[0]?.id || 'proc-1',
      processName: organization.processes[0]?.name || 'Operaciones',
      locationDetails: aLocation.trim() || 'Instalación Central',
      status: aStatus,
      lastInspectionDate: new Date().toISOString().split('T')[0],
      nextInspectionDate: aNextInsp,
      meta: Object.keys(metaPayload).length > 0 ? metaPayload : undefined
    };

    addAsset(newAssetData);

    const assetForQr: SharedAsset = {
      ...newAssetData,
      id: `asset-${Date.now()}`
    };

    setShowAddModal(false);
    setACode('');
    setAName('');
    setALocation('');
    setAStatus('OPERATIVO');
    setAMachinerySubtype('');
    setAManufacturer('');
    setAModel('');
    setASerial('');
    setAOperationalFunction('');
    setATechnicalSpecs('');

    // Open QR sticker modal immediately so user can print and stick it on the equipment
    setSelectedAssetForQr(assetForQr);
    showNotification(`✓ Activo ${newCode} registrado con éxito. Imprime su Rótulo QR o configura su Checklist Específico.`, 'success');
  };

  const getCategoryIcon = (cat: AssetCategory) => {
    switch (cat) {
      case 'EXTINGUISHER': return <Flame className="w-4 h-4 text-orange-600" />;
      case 'FIRST_AID': return <HeartPulse className="w-4 h-4 text-rose-600" />;
      case 'VEHICLE': return <Car className="w-4 h-4 text-sky-600" />;
      case 'ALARM': return <AlertTriangle className="w-4 h-4 text-amber-600" />;
      default: return <Wrench className="w-4 h-4 text-emerald-600" />;
    }
  };

  const openInspectionWizard = (asset: SharedAsset, preloadedTemplate?: SmartAssetChecklistTemplate) => {
    const tplState =
      preloadedTemplate ||
      resolveAssetChecklistState(asset, preventionControlsGlobalState.equipmentCards);

    // Require professional approval before executing inspections on non-standardized machinery/equipment
    if (
      !tplState.isStandardizedGeneric &&
      (tplState.approvalStatus !== 'APROBADO_VIGENTE' || tplState.items.length === 0)
    ) {
      setChecklistBuilderAsset(asset);
      if (tplState.approvalStatus === 'REQUIERE_REVISION_POR_CAMBIO') {
        showNotification(
          `⚠️ El equipo ${asset.name} (${asset.code}) tuvo cambios técnicos o de ubicación. Revise y apruebe una nueva versión de su checklist antes de inspeccionar.`,
          'warning'
        );
      } else {
        showNotification(
          `Para inspeccionar ${asset.name} (${asset.code}), primero valide y apruebe su checklist técnico específico adaptado a la maquinaria.`,
          'info'
        );
      }
      return;
    }

    setActiveInspectionTemplate(tplState);
    setSelectedAssetForInspection(asset);
    setInspOperationalDecision(asset.status === 'BAJA' ? 'REVISION_PENDIENTE' : asset.status);
    setInspDate(new Date().toISOString().split('T')[0]);
    setInspectorName(defaultSstLeader || 'Ing. Carlos Mendoza (Líder SG-SST)');
    setInspectorRole('Líder SG-SST / Licencia No. 49120-S');
    setGeneralObservations('');
    setInspSignatureDataUrl('');
    setInspHasSignature(false);
    setInspIsSigning(false);

    // Pre-initialize checklist responses as CONFORME (Cumple) with each item's configured criticality
    const initialResponses: Record<number, any> = {};
    tplState.items.forEach((item, idx) => {
      initialResponses[idx] = {
        status: 'CONFORME',
        findingDesc: item.observations || '',
        severity: item.criticality || 'MAYOR',
        routeToAcpm: true,
        routeToMaintenance: item.criticality === 'CRITICA'
      };
    });
    setChecklistResponses(initialResponses);
  };

  const handleSaveInspection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssetForInspection) return;

    const resolvedTemplate =
      activeInspectionTemplate ||
      resolveAssetChecklistState(selectedAssetForInspection, preventionControlsGlobalState.equipmentCards);
    const templateItems = resolvedTemplate.items;

    const items: InspectionChecklistItem[] = [];
    let conformingCount = 0;
    let notApplicableCount = 0;
    let criticalCount = 0;
    let totalFindings = 0;
    const generatedAcpmCodes: string[] = [];

    templateItems.forEach((critItem, idx) => {
      const question = critItem.question;
      const resp = checklistResponses[idx] || { status: 'CONFORME', severity: critItem.criticality || 'MAYOR' };
      if (resp.status === 'CONFORME') conformingCount++;
      if (resp.status === 'NO_APLICA') notApplicableCount++;
      if (resp.status === 'NO_CONFORME') {
        totalFindings++;
        const sev = resp.severity || critItem.criticality || 'MAYOR';
        if (sev === 'CRITICA') criticalCount++;

        // Route to Matriz ACPM if checked (creates both the Finding and the linked ACPM Action)
        if (resp.routeToAcpm) {
          const sectionLabel = critItem.categorySection || critItem.section || 'Inspección';
          const findingTitle = `Hallazgo en ${selectedAssetForInspection.name} (${selectedAssetForInspection.code}) • ${sectionLabel}`;
          const findingDescription =
            resp.findingDesc || `No cumple criterio técnico (${critItem.sourceReference}): "${question}"`;
          const legalRef =
            critItem.sourceReference ||
            (selectedAssetForInspection.category === 'EXTINGUISHER'
              ? 'NFPA 10 & Res. 2400/79 Art. 220'
              : selectedAssetForInspection.category === 'VEHICLE'
                ? 'Res. 40595/22 Paso 11'
                : 'Decreto 1072/15 Art. 2.2.4.6.24 & Res. 0312/19 Est. 4.2.4');

          addFinding(
            {
              title: findingTitle,
              originModule: selectedAssetForInspection.category === 'VEHICLE' ? 'PESV' : 'SST',
              originType: 'INSPECTION',
              originDetail: `Inspección de Activo ${selectedAssetForInspection.code} (Plantilla v${resolvedTemplate.currentVersion})`,
              sharedAssetId: selectedAssetForInspection.id,
              sharedAssetName: `${selectedAssetForInspection.name} (${selectedAssetForInspection.code})`,
              siteName: selectedAssetForInspection.siteName,
              processName: selectedAssetForInspection.processName,
              description: findingDescription,
              legalCriterion: legalRef,
              severity: sev,
              status: 'EN_ACPM',
              reportedBy: inspectorName
            },
            false
          );

          createManualAcpm({
            findingId: `fnd-${Date.now()}-${idx}`,
            findingCode: `FND-${selectedAssetForInspection.code}-${idx + 1}`,
            title: findingTitle,
            originModule: selectedAssetForInspection.category === 'VEHICLE' ? 'PESV' : 'SST',
            originType: 'INSPECCION',
            actionType: sev === 'CRITICA' || sev === 'MAYOR' ? 'CORRECTIVA' : 'PREVENTIVA',
            associatedRequirement: legalRef,
            causeAnalysisMethod: '5_WHY',
            rootCauses: ['Desviación técnica detectada durante inspección del activo'],
            immediateAction: 'Revisión y subsanación técnica inmediata del componente no conforme.',
            correctiveAction: `Subsanar desviación técnica en ${selectedAssetForInspection.name} (${selectedAssetForInspection.code}): ${findingDescription}. Verificar cumplimiento antes de autorizar operación normal.`,
            responsibleName: inspectorName,
            responsibleEmail: 'sst@agaesolutions.com',
            dueDate: new Date(Date.now() + (sev === 'CRITICA' ? 5 : 15) * 86400000).toISOString().split('T')[0],
            priority: sev === 'CRITICA' ? 'ALTA' : sev === 'MAYOR' ? 'MEDIA' : 'BAJA',
            status: 'ABIERTA',
            evidences: []
          });
          generatedAcpmCodes.push(`ACPM-${selectedAssetForInspection.code}-${idx + 1}`);
        }

        // Route to Maintenance if checked
        if (resp.routeToMaintenance) {
          createMaintenanceOrderForAsset(selectedAssetForInspection.id, {
            assetCode: selectedAssetForInspection.code,
            assetName: selectedAssetForInspection.name,
            type: 'CORRECTIVO',
            executionDate: new Date(Date.now() + (sev === 'CRITICA' ? 2 : 5) * 86400000).toISOString().split('T')[0],
            technicianName: 'Servicio Técnico de Mantenimiento',
            descriptionOfWork: `Corrección de hallazgo en inspección (v${resolvedTemplate.currentVersion}): ${resp.findingDesc || question}`,
            partsReplaced: [],
            safetyTestsCompleted: false,
            costCop: 200000,
            status: 'PENDIENTE',
            signedBySupervisor: false
          });
        }
      }

      items.push({
        id: critItem.id || `item-${idx}`,
        question: `[${critItem.categorySection || critItem.section || 'Inspección'}] ${question}`,
        status: resp.status,
        findingDescription: resp.findingDesc,
        severity: resp.severity || critItem.criticality,
        correctiveAction:
          resp.status === 'NO_CONFORME'
            ? 'Subsanar condición técnica y verificar con el profesional responsable'
            : undefined
      });
    });

    const evaluableCount = Math.max(1, templateItems.length - notApplicableCount);
    const compliancePercent = Math.round((conformingCount / evaluableCount) * 100);

    // Capturar firma o generar certificada con datos del inspector
    let finalSig = inspSignatureDataUrl;
    if (!finalSig && inspCanvasRef.current && inspHasSignature) {
      try {
        finalSig = inspCanvasRef.current.toDataURL('image/png');
      } catch (err) {
        console.error('Error al capturar dataURL de firma:', err);
      }
    }

    if (!finalSig) {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 120;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = '#0d9488';
        ctx.lineWidth = 2.4;
        ctx.font = 'italic bold 22px "Brush Script MT", "Segoe Script", cursive, sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(inspectorName.split(' ')[0] + ' ' + (inspectorName.split(' ')[1] || ''), 25, 50);
        ctx.beginPath();
        ctx.moveTo(20, 65);
        ctx.bezierCurveTo(80, 80, 160, 55, 260, 65);
        ctx.stroke();
        ctx.font = '9px monospace';
        ctx.fillStyle = '#475569';
        ctx.fillText(`FIRMA-CERTIFICADA-${Date.now().toString(36).toUpperCase()} • ${inspectorRole}`, 25, 85);
        finalSig = canvas.toDataURL('image/png');
      }
    }

    const nowIso = inspDate || new Date().toISOString().substring(0, 10);
    const nowTimeStr = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
    const nowYear = nowIso.substring(0, 4);
    const uniqueSuffix = Date.now().toString().slice(-4);
    const inspectionRecordCode = `INSP-${selectedAssetForInspection.code}-${nowYear}-${uniqueSuffix}`;
    const inspectionRecordId = `rec-act-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    // 1. Guardar en Store como PeriodicSafetyInspection compartiendo id y consecutivo
    recordAssetInspection(selectedAssetForInspection.id, {
      id: inspectionRecordId,
      consecutive: inspectionRecordCode,
      inspectionDate: inspDate,
      category: selectedAssetForInspection.category === 'EXTINGUISHER' || selectedAssetForInspection.category === 'FIRST_AID'
        ? 'EQUIPOS_EMERGENCIA_EXTINTORES_BOTIQUINES'
        : selectedAssetForInspection.category === 'VEHICLE'
          ? 'MAQUINARIA_PESADA_MONTACARGAS'
          : 'HERRAMIENTAS_MANUALES_Y_DE_PODER',
      areaLocation: selectedAssetForInspection.locationDetails,
      scheduledFrequency: 'MENSUAL',
      inspectors: {
        sstLeaderName: inspectorName,
        copasstRepresentativeName: 'Delegado COPASST',
        areaSupervisorName: 'Supervisor de Área Asignado'
      },
      copasstActaRef: `Inspección Específica v${resolvedTemplate.currentVersion} (${resolvedTemplate.technicalProfile.machinerySubtype})`,
      checklistItems: items,
      compliancePercentage: compliancePercent,
      criticalFindingsCount: criticalCount,
      totalFindingsCount: totalFindings,
      linkedAcpmIds: generatedAcpmCodes,
      status: totalFindings > 0 ? 'CON_HALLAZGOS_EN_ACPM' : 'EJECUTADA_CONFORME',
      signatureUrl: finalSig,
      signatures: {
        sstSigned: true,
        copasstSigned: false,
        supervisorSigned: false,
        sstSignatureUrl: finalSig,
        sstSignedAt: `${nowIso} ${nowTimeStr}`,
        executedByName: inspectorName,
        executedByRole: inspectorRole
      }
    });

    // Actualizar el estado operativo según la determinación explícita del profesional (NUNCA decidido solo por la IA)
    updateAsset(selectedAssetForInspection.id, {
      status: inspOperationalDecision,
      lastInspectionDate: nowIso,
      meta: {
        ...(selectedAssetForInspection.meta || {}),
        lastInspectedChecklistVersion: resolvedTemplate.currentVersion,
        lastInspectedBy: inspectorName,
        lastOperationalConcept: inspOperationalDecision
      }
    });

    const recordTemplateId = !resolvedTemplate.isStandardizedGeneric
      ? `tpl-asset-${selectedAssetForInspection.id}`
      : ASSET_TEMPLATE_MAP[selectedAssetForInspection.category]?.id || 'tpl-general-01';

    // 2. Guardar en almacenamiento de Inspecciones (InspectionRecord completo con firma)
    const fullRecord: InspectionRecord = {
      id: inspectionRecordId,
      code: inspectionRecordCode,
      templateId: recordTemplateId,
      templateName: `Inspección Técnica • ${selectedAssetForInspection.name} (v${resolvedTemplate.currentVersion})`,
      category:
        selectedAssetForInspection.category === 'VEHICLE'
          ? 'VEHICULOS'
          : resolvedTemplate.isStandardizedGeneric
            ? 'EQUIPOS_EMERGENCIA'
            : 'MAQUINAS_HERRAMIENTAS',
      system: selectedAssetForInspection.category === 'VEHICLE' ? 'PESV' : 'SST',
      status: 'REALIZADA',
      scheduledDate: nowIso,
      executionDate: nowIso,
      areaLocation: selectedAssetForInspection.locationDetails || selectedAssetForInspection.siteName,
      assetId: selectedAssetForInspection.id,
      assetCode: selectedAssetForInspection.code,
      optionalAssetTag: selectedAssetForInspection.code,
      inspectorSst: inspectorName,
      inspectorRole: inspectorRole,
      executedByName: inspectorName,
      executedByRole: inspectorRole,
      items: templateItems.map((critItem, idx) => {
        const resp = checklistResponses[idx] || { status: 'CONFORME', severity: critItem.criticality || 'MAYOR' };
        return {
          criterionId: critItem.id || `crit-${idx + 1}`,
          section: critItem.section || 'Evaluación Técnica',
          code: critItem.code || `${idx + 1}`,
          question: critItem.question,
          response: resp.status,
          observations: resp.findingDesc,
          immediateAction:
            resp.status === 'NO_CONFORME'
              ? 'Subsanar condición técnica y verificar con el profesional responsable'
              : undefined,
          findingCriticality:
            (resp.severity || critItem.criticality) === 'CRITICA'
              ? 'CRITICO'
              : (resp.severity || critItem.criticality) === 'MAYOR'
                ? 'ALTO'
                : 'MEDIO'
        };
      }),
      totalCriteria: templateItems.length,
      conformingCount,
      nonConformingCount: totalFindings,
      notApplicableCount,
      complianceScore: compliancePercent,
      findingsCount: totalFindings,
      criticalFindings: criticalCount,
      highFindings: totalFindings - criticalCount,
      mediumFindings: 0,
      lowFindings: 0,
      acpmActionsGenerated: generatedAcpmCodes.length,
      signatures: {
        sstSigned: true,
        copasstSigned: false,
        supervisorSigned: false,
        sstSignatureUrl: finalSig,
        sstSignedAt: `${nowIso} ${nowTimeStr}`,
        executedByName: inspectorName,
        executedByRole: inspectorRole
      },
      signatureDataUrl: finalSig,
      generalObservations: generalObservations.trim() || undefined,
      createdAt: nowIso,
      updatedAt: new Date().toISOString()
    };

    saveStoredInspectionRecord(fullRecord);
    setStoredInspectionRecords(prev => [fullRecord, ...prev.filter(r => r.id !== fullRecord.id)]);
    pushInspectionToServer(fullRecord).catch(() => { });

    // Disparar sincronización para que todas las vistas reconozcan la inspección inmediatamente
    window.dispatchEvent(
      new CustomEvent('agae-asset-inspected', {
        detail: {
          assetId: selectedAssetForInspection.id,
          assetCode: selectedAssetForInspection.code,
          inspection: fullRecord
        }
      })
    );
    window.dispatchEvent(
      new CustomEvent('agae-inspection-completed', {
        detail: { record: fullRecord, findings: [] }
      })
    );

    showNotification(
      `✓ Inspección ${inspectionRecordCode} (v${resolvedTemplate.currentVersion}) guardada${generatedAcpmCodes.length > 0 ? ` con ${generatedAcpmCodes.length} acción(es) ACPM vinculada(s)` : ''
      }.`,
      'success'
    );
    setSelectedAssetForInspection(null);
    setActiveInspectionTemplate(null);
  };

  // File upload reader helper
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, isQuick = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      if (isQuick) {
        setQuickEvidenceUrl(base64);
        setQuickEvidenceName(file.name);
        setQuickFilePreview(base64);
      } else {
        setMaintEvidenceUrl(base64);
        setMaintEvidenceName(file.name);
        setMaintFilePreview(base64);
      }
    };
    reader.readAsDataURL(file);
  };

  const openScheduleMaintenanceModal = (asset: SharedAsset) => {
    const sched = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
    setMaintAssetTarget(asset);
    setExecutingMaintOrder(null);
    setMaintType('PREVENTIVO');
    setMaintStatus('PROGRAMADA');
    setMaintScheduledDate(sched);
    setMaintExecutionDate(new Date().toISOString().split('T')[0]);
    setMaintNextDate(new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0]);
    setMaintDesc('');
    setMaintTech(defaultSstLeader || 'Responsable SG-SST');
    setMaintContractor('');
    setMaintCriterion('MANUAL_FABRICANTE');
    setMaintTechRef('');
    setMaintObservations('');
    setMaintSyncAgenda(true);
    setMaintPatConfig(
      createInitialPatLinkConfig({
        enabled: true,
        periodicity: 'TRIMESTRAL',
        startDate: sched,
        responsibleName: defaultSstLeader || 'Responsable SG-SST',
        targetGoal: `Cumplimiento de mantenimiento de ${asset.name} (${asset.code})`
      })
    );
    setMaintRequiresAcpm(false);
    setMaintAcpmDesc('');
    setMaintCost(0);
    setMaintParts('');
    setMaintSafetyTest(true);
    setMaintEvidenceUrl('');
    setMaintEvidenceName('');
    setMaintEvidenceNotes('');
    setMaintFilePreview(null);
    setShowMaintModal(true);
  };

  const openExecuteMaintenanceModal = (asset: SharedAsset, order: MaintenanceWorkOrder) => {
    setMaintAssetTarget(asset);
    setExecutingMaintOrder(order);
    setMaintType(order.type);
    setMaintStatus('EJECUTADA_CONFORME');
    setMaintScheduledDate(order.scheduledDate || order.creationDate || new Date().toISOString().split('T')[0]);
    setMaintExecutionDate(new Date().toISOString().split('T')[0]);
    setMaintNextDate(order.nextRecommendedMaintenanceDate || new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0]);
    setMaintDesc(order.descriptionOfWork || '');
    setMaintTech(order.technicianName || defaultSstLeader || 'Técnico Especializado');
    setMaintContractor(order.contractorCompany || '');
    setMaintCriterion(order.schedulingCriterion || 'MANUAL_FABRICANTE');
    setMaintTechRef(order.technicalReference || '');
    setMaintObservations(order.evidenceNotes || '');
    setMaintSyncAgenda(false);
    setMaintRequiresAcpm(false);
    setMaintAcpmDesc('');
    setMaintCost(order.costCop || 0);
    setMaintParts((order.partsReplaced || []).join(', '));
    setMaintSafetyTest(true);
    setMaintEvidenceUrl(order.evidenceUrl || '');
    setMaintEvidenceName(order.evidenceName || '');
    setMaintEvidenceNotes(order.evidenceNotes || '');
    setMaintFilePreview(order.evidenceUrl || null);
    setShowMaintModal(true);
  };

  const handleCreateMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!maintAssetTarget || !maintDesc.trim()) return;

    const parts = maintParts.trim()
      ? maintParts.split(',').map(p => p.trim()).filter(Boolean)
      : [];

    if (maintRequiresAcpm && maintAcpmDesc.trim()) {
      createManualAcpm({
        findingId: executingMaintOrder?.id || `maint-${Date.now()}`,
        findingCode: executingMaintOrder?.orderNumber || maintAssetTarget.code,
        title: `Acción Correctiva Mantenimiento ${maintAssetTarget.code} (${maintAssetTarget.name})`,
        originModule: 'SST',
        associatedRequirement: 'Decreto 1072/15 Art. 2.2.4.6.24 Par. 2 / Res. 0312 Estándar 4.2.5',
        causeAnalysisMethod: '5_WHY',
        rootCauses: [maintAcpmDesc.trim()],
        immediateAction: `Intervención y control operativo sobre ${maintAssetTarget.name} (${maintAssetTarget.code}).`,
        correctiveAction: maintAcpmDesc.trim(),
        responsibleName: maintTech.trim() || defaultSstLeader || 'Responsable SG-SST',
        responsibleEmail: '',
        priority: 'ALTA',
        status: 'ABIERTA',
        evidences: [],
        dueDate: maintNextDate || new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
        originEntityTitle: `${maintAssetTarget.code} - ${maintAssetTarget.name}`
      });
    }

    if (executingMaintOrder) {
      updateMaintenanceOrder(executingMaintOrder.id, {
        type: maintType,
        status: maintStatus,
        executionDate: maintExecutionDate || new Date().toISOString().split('T')[0],
        nextRecommendedMaintenanceDate: maintNextDate || undefined,
        technicianName: maintTech.trim() || 'Técnico Especializado',
        contractorCompany: maintContractor.trim() || undefined,
        descriptionOfWork: maintDesc.trim(),
        partsReplaced: parts,
        safetyTestsCompleted: maintSafetyTest,
        costCop: maintCost || 0,
        evidenceUrl: maintEvidenceUrl.trim() || undefined,
        evidenceName: maintEvidenceName.trim() || (maintEvidenceUrl ? `Soporte-${maintAssetTarget.code}` : undefined),
        evidenceType: maintEvidenceType,
        evidenceNotes: (maintObservations || maintEvidenceNotes).trim() || undefined
      });
    } else {
      createMaintenanceOrderForAsset(
        maintAssetTarget.id,
        {
          assetId: maintAssetTarget.id,
          assetCode: maintAssetTarget.code,
          assetName: maintAssetTarget.name,
          assetCategory: maintAssetTarget.category,
          locationArea: `${maintAssetTarget.siteName} - ${maintAssetTarget.processName}`,
          type: maintType,
          schedulingCriterion: maintCriterion,
          technicalReference: maintTechRef.trim() || undefined,
          scheduledDate: maintScheduledDate || undefined,
          executionDate: maintStatus === 'EJECUTADA_CONFORME' ? (maintExecutionDate || new Date().toISOString().split('T')[0]) : maintScheduledDate,
          responsibleInternal: maintTech.trim() || defaultSstLeader || 'Responsable SG-SST',
          technicianName: maintTech.trim() || 'Técnico Especializado',
          contractorCompany: maintContractor.trim() || undefined,
          plannedActivities: maintDesc.split('\n').map(l => l.trim()).filter(Boolean),
          descriptionOfWork: maintDesc.trim(),
          partsReplaced: parts,
          safetyTestsCompleted: maintStatus === 'EJECUTADA_CONFORME' ? maintSafetyTest : false,
          costCop: maintCost || 0,
          status: maintStatus,
          signedBySupervisor: maintStatus === 'EJECUTADA_CONFORME',
          evidenceUrl: maintEvidenceUrl.trim() || undefined,
          evidenceName: maintEvidenceName.trim() || (maintEvidenceUrl ? `Soporte-${maintAssetTarget.code}` : undefined),
          evidenceType: maintEvidenceType,
          evidenceNotes: (maintObservations || maintEvidenceNotes).trim() || undefined,
          nextRecommendedMaintenanceDate: maintNextDate || undefined
        },
        {
          patConfig: maintPatConfig,
          syncToAgenda: maintSyncAgenda
        }
      );
    }

    setShowMaintModal(false);
    setExecutingMaintOrder(null);
    setMaintDesc('');
    setMaintParts('');
    setMaintEvidenceUrl('');
    setMaintEvidenceName('');
    setMaintEvidenceNotes('');
    setMaintObservations('');
    setMaintFilePreview(null);
    setMaintAssetTarget(null);
  };

  const handleSaveQuickEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!attachEvidenceOrderTarget || !quickEvidenceUrl.trim()) {
      showNotification('Debe seleccionar un archivo o ingresar la URL de la evidencia', 'warning');
      return;
    }

    attachEvidenceToMaintenanceOrder(attachEvidenceOrderTarget.id, {
      evidenceUrl: quickEvidenceUrl.trim(),
      evidenceName: quickEvidenceName.trim() || `Evidencia-${attachEvidenceOrderTarget.orderNumber}`,
      evidenceType: quickEvidenceType,
      evidenceNotes: quickEvidenceNotes.trim() || undefined
    });

    setAttachEvidenceOrderTarget(null);
    setQuickEvidenceUrl('');
    setQuickEvidenceName('');
    setQuickEvidenceNotes('');
    setQuickFilePreview(null);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Title & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-card p-4 rounded-xl border border-slate-300">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-teal-100 text-teal-700 border border-teal-200">
              <Box className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900">
              Inventario y Mantenimiento de Instalaciones, Equipos y Herramientas
            </h1>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Estándar 4.2.5 (Res. 0312 de 2019): hojas de vida, fichas técnicas, cronograma de mantenimiento preventivo y correctivo, e inspecciones preoperacionales vinculadas a la <strong>Matriz de ACPM</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => syncQrInspectionsToAssets(true)}
            disabled={isSyncingQr}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-xs transition-all cursor-pointer border border-slate-300"
            title="Sincronizar inspecciones ejecutadas desde código QR móvil"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-teal-600 ${isSyncingQr ? 'animate-spin' : ''}`} />
            <span>{isSyncingQr ? 'Sincronizando...' : 'Sincronizar QR'}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenScanner}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold shadow-md transition-all cursor-pointer border border-slate-700"
            title="Escanear código QR de un activo con la cámara o buscarlo para inspeccionar"
          >
            <Scan className="w-3.5 h-3.5 text-teal-400" />
            <span>Escanear QR Activo</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-600/20 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Registrar Activo</span>
          </button>
        </div>
      </div>

      {/* Filter and stats bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por código (EXT-BOG-04), nombre o ubicación..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="bg-white border border-slate-300 text-slate-800 rounded-lg px-2.5 py-1 text-xs"
            >
              <option value="ALL">Todas las Categorías</option>
              <option value="EXTINGUISHER">Extintores contra Incendios</option>
              <option value="FIRST_AID">Botiquines de Emergencia</option>
              <option value="VEHICLE">Vehículos y Flota</option>
              <option value="MACHINERY">Maquinaria y Equipos</option>
              <option value="EQUIPMENT">Herramientas y Otros</option>
              <option value="ALARM">Alarmas y Emergencias</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Estado:</span>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-white border border-slate-300 text-slate-800 rounded-lg px-2.5 py-1 text-xs"
            >
              <option value="ALL">Todos los Estados</option>
              <option value="OPERATIVO">Operativo</option>
              <option value="REVISION_PENDIENTE">Revisión Pendiente</option>
              <option value="MANTENIMIENTO">En Mantenimiento</option>
              <option value="BAJA">De Baja</option>
            </select>
          </div>
        </div>
      </div>

      {/* Assets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredAssets.map(asset => {
          // Calculate historical links for this asset (unified QR + system)
          const assetInspections = getUnifiedAssetInspections(asset);
          const latestInspDate = assetInspections.length > 0 && assetInspections[0].inspectionDate
            ? assetInspections[0].inspectionDate
            : asset.lastInspectionDate;
          const assetMaintenance = preventionControlsGlobalState.maintenanceOrders.filter(
            m => m.assetCode === asset.code || m.assetName.includes(asset.code)
          );
          const assetFindings = findings.filter(
            f => f.sharedAssetId === asset.id || (f.sharedAssetName && f.sharedAssetName.includes(asset.code))
          );
          const tplState = resolveAssetChecklistState(asset, preventionControlsGlobalState.equipmentCards);

          return (
            <div
              key={asset.id}
              className="bg-white rounded-xl p-4 border border-slate-300 shadow-xs space-y-3 flex flex-col justify-between hover:border-teal-400 transition-all"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded border border-teal-200">
                      {asset.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedAssetForQr(asset)}
                      className="p-1 rounded-md bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 transition-colors cursor-pointer"
                      title="Ver e imprimir Rótulo QR"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="relative inline-flex items-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenStatusMenuAssetId(openStatusMenuAssetId === asset.id ? null : asset.id);
                      }}
                      className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded border transition-all cursor-pointer shadow-2xs hover:shadow-xs hover:scale-102 ${asset.status === 'OPERATIVO'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                        : asset.status === 'REVISION_PENDIENTE'
                          ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                          : asset.status === 'MANTENIMIENTO'
                            ? 'bg-rose-50 text-rose-800 border-rose-300 hover:bg-rose-100'
                            : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'
                        }`}
                      title="Haz clic para cambiar el estado de este activo"
                    >
                      {asset.status === 'OPERATIVO' && <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />}
                      {asset.status === 'REVISION_PENDIENTE' && <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />}
                      {asset.status === 'MANTENIMIENTO' && <Wrench className="w-3 h-3 text-rose-600 shrink-0" />}
                      {asset.status === 'BAJA' && <Ban className="w-3 h-3 text-slate-500 shrink-0" />}
                      <span>
                        {asset.status === 'OPERATIVO'
                          ? 'OPERATIVO'
                          : asset.status === 'REVISION_PENDIENTE'
                            ? 'EN REVISIÓN'
                            : asset.status === 'MANTENIMIENTO'
                              ? 'EN MANTENIMIENTO'
                              : 'DE BAJA'}
                      </span>
                      <ChevronDown className="w-2.5 h-2.5 text-slate-500 shrink-0" />
                    </button>

                    {/* Floating Dropdown Menu */}
                    {openStatusMenuAssetId === asset.id && (
                      <div
                        ref={statusMenuRef}
                        onClick={(e) => e.stopPropagation()}
                        className="absolute right-0 top-full mt-1 w-64 bg-white rounded-xl shadow-xl border border-slate-200 p-1.5 z-40 animate-in fade-in zoom-in-95 duration-150 text-xs text-left"
                      >
                        <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 mb-1">
                          Cambiar Estado ({asset.code})
                        </div>

                        {/* 1. OPERATIVO */}
                        <button
                          type="button"
                          onClick={() => {
                            handleUpdateAssetStatus(asset.id, 'OPERATIVO', asset.code);
                            setOpenStatusMenuAssetId(null);
                          }}
                          className={`w-full text-left p-1.5 rounded-lg flex items-center justify-between transition-colors cursor-pointer ${asset.status === 'OPERATIVO'
                            ? 'bg-emerald-50 text-emerald-900 font-bold border border-emerald-200'
                            : 'hover:bg-slate-50 text-slate-700'
                            }`}
                        >
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <div>
                              <div className="font-bold text-xs">Operativo</div>
                              <div className="text-[10px] text-slate-500 font-normal">En servicio y condiciones normales</div>
                            </div>
                          </div>
                          {asset.status === 'OPERATIVO' && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                        </button>

                        {/* 2. REVISION_PENDIENTE */}
                        <button
                          type="button"
                          onClick={() => {
                            handleUpdateAssetStatus(asset.id, 'REVISION_PENDIENTE', asset.code);
                            setOpenStatusMenuAssetId(null);
                          }}
                          className={`w-full text-left p-1.5 rounded-lg flex items-center justify-between transition-colors cursor-pointer mt-0.5 ${asset.status === 'REVISION_PENDIENTE'
                            ? 'bg-amber-50 text-amber-900 font-bold border border-amber-200'
                            : 'hover:bg-slate-50 text-slate-700'
                            }`}
                        >
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <div>
                              <div className="font-bold text-xs">En Revisión</div>
                              <div className="text-[10px] text-slate-500 font-normal">Revisión técnica o inspección pendiente</div>
                            </div>
                          </div>
                          {asset.status === 'REVISION_PENDIENTE' && <Check className="w-4 h-4 text-amber-600 shrink-0" />}
                        </button>

                        {/* 3. MANTENIMIENTO */}
                        <button
                          type="button"
                          onClick={() => {
                            handleUpdateAssetStatus(asset.id, 'MANTENIMIENTO', asset.code);
                            setOpenStatusMenuAssetId(null);
                          }}
                          className={`w-full text-left p-1.5 rounded-lg flex items-center justify-between transition-colors cursor-pointer mt-0.5 ${asset.status === 'MANTENIMIENTO'
                            ? 'bg-rose-50 text-rose-900 font-bold border border-rose-200'
                            : 'hover:bg-slate-50 text-slate-700'
                            }`}
                        >
                          <div className="flex items-center gap-2">
                            <Wrench className="w-4 h-4 text-rose-600 shrink-0" />
                            <div>
                              <div className="font-bold text-xs">En Mantenimiento</div>
                              <div className="text-[10px] text-slate-500 font-normal">En taller, recarga o reparación</div>
                            </div>
                          </div>
                          {asset.status === 'MANTENIMIENTO' && <Check className="w-4 h-4 text-rose-600 shrink-0" />}
                        </button>

                        {/* 4. BAJA */}
                        <button
                          type="button"
                          onClick={() => {
                            handleUpdateAssetStatus(asset.id, 'BAJA', asset.code);
                            setOpenStatusMenuAssetId(null);
                          }}
                          className={`w-full text-left p-1.5 rounded-lg flex items-center justify-between transition-colors cursor-pointer mt-0.5 ${asset.status === 'BAJA'
                            ? 'bg-slate-100 text-slate-900 font-bold border border-slate-300'
                            : 'hover:bg-slate-50 text-slate-700'
                            }`}
                        >
                          <div className="flex items-center gap-2">
                            <Ban className="w-4 h-4 text-slate-600 shrink-0" />
                            <div>
                              <div className="font-bold text-xs">De Baja</div>
                              <div className="text-[10px] text-slate-500 font-normal">Dado de baja / retirado del servicio</div>
                            </div>
                          </div>
                          {asset.status === 'BAJA' && <Check className="w-4 h-4 text-slate-600 shrink-0" />}
                        </button>

                        <div className="border-t border-slate-100 mt-1 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenStatusMenuAssetId(null);
                              setAssetForStatusModal(asset);
                              setModalNewStatus(asset.status);
                              setModalStatusReason(String(asset.meta?.statusChangeReason || ''));
                            }}
                            className="w-full text-center py-1 px-2 text-[10px] text-teal-700 hover:text-teal-900 hover:bg-teal-50 rounded-lg font-semibold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <FileText className="w-3 h-3" />
                            <span>Cambiar con motivo / acta...</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 shrink-0">
                    {getCategoryIcon(asset.category)}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-xs font-bold text-slate-900 leading-snug truncate">{asset.name}</h2>
                    <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{asset.locationDetails}</p>
                  </div>
                </div>

                {/* Sub info */}
                <div className="mt-3 pt-2 border-t border-slate-100 text-[10px] text-slate-500 space-y-1">
                  <div className="flex items-center justify-between">
                    <span>Sede: <strong className="text-slate-800">{asset.siteName}</strong></span>
                    <span>Proceso: <strong className="text-slate-800">{asset.processName}</strong></span>
                  </div>
                  <div className="flex items-center justify-between text-slate-700 pt-0.5">
                    <div>
                      <span>Última inspección: <strong>{latestInspDate}</strong></span>
                      {assetInspections.length > 0 && assetInspections[0].inspectors?.sstLeaderName && (
                        <span className="text-[9px] text-teal-700 font-semibold flex items-center gap-1 mt-0.5" title={`Firmado digitalmente por: ${assetInspections[0].inspectors.sstLeaderName}`}>
                          <PenTool className="w-2.5 h-2.5 text-teal-600 shrink-0" />
                          <span className="truncate max-w-[145px]">Firma: {assetInspections[0].inspectors.sstLeaderName}</span>
                        </span>
                      )}
                    </div>
                    <span>Próxima: <strong className="text-teal-700">{asset.nextInspectionDate}</strong></span>
                  </div>
                </div>

                {/* Related Counters Chips (Clickable shortcuts to Ficha tabs) */}
                <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center gap-1.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAssetForDetail(asset);
                      setDetailTab('INSPECTIONS');
                    }}
                    className={`px-2 py-0.5 rounded font-bold flex items-center gap-1 transition-all cursor-pointer hover:ring-1 hover:ring-teal-400 ${assetInspections.length > 0
                      ? 'bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100 shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    title={`Ver historial completo de todas las ${assetInspections.length} inspecciones realizadas con firmas digitales`}
                  >
                    <ClipboardCheck className={`w-3 h-3 ${assetInspections.length > 0 ? 'text-teal-600' : 'text-slate-500'}`} />
                    <span>{assetInspections.length} insp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAssetForDetail(asset);
                      setDetailTab('MAINTENANCE');
                    }}
                    className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 hover:bg-slate-200 font-medium flex items-center gap-1 transition-colors cursor-pointer"
                    title="Ver historial de mantenimientos preventivos y correctivos de este activo"
                  >
                    <Wrench className="w-3 h-3 text-slate-500" />
                    <span>{assetMaintenance.length} mant</span>
                  </button>

                  {assetFindings.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAssetForDetail(asset);
                        setDetailTab('FINDINGS');
                      }}
                      className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                      title="Ver hallazgos y acciones ACPM vinculadas a este activo"
                    >
                      <AlertTriangle className="w-3 h-3 text-amber-600" />
                      <span>{assetFindings.length} hallazgos</span>
                    </button>
                  )}
                </div>

                {/* Smart Checklist Status Pill & Action */}
                <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[10px]">
                  <span
                    className={`px-2 py-0.5 rounded font-bold flex items-center gap-1 truncate ${tplState.isStandardizedGeneric
                      ? 'bg-slate-100 text-slate-700 border border-slate-200'
                      : tplState.approvalStatus === 'APROBADO_VIGENTE'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : tplState.approvalStatus === 'REQUIERE_REVISION_POR_CAMBIO'
                          ? 'bg-rose-50 text-rose-800 border border-rose-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    title={
                      tplState.isStandardizedGeneric
                        ? 'Plantilla genérica estandarizada para elemento de seguridad/emergencia'
                        : tplState.approvalStatus === 'APROBADO_VIGENTE'
                          ? `Checklist específico aprobado v${tplState.currentVersion} (${tplState.items.length} criterios)`
                          : tplState.approvalStatus === 'REQUIERE_REVISION_POR_CAMBIO'
                            ? 'El equipo o sus condiciones técnicas cambiaron: requiere revisión del checklist'
                            : 'Requiere configurar y aprobar checklist específico adaptado a la maquinaria'
                    }
                  >
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      {tplState.isStandardizedGeneric
                        ? `Plantilla Estándar (${tplState.items.length} ítems)`
                        : tplState.approvalStatus === 'APROBADO_VIGENTE'
                          ? `Checklist v${tplState.currentVersion} Aprobado (${tplState.items.length})`
                          : tplState.approvalStatus === 'REQUIERE_REVISION_POR_CAMBIO'
                            ? 'Revisión por Cambio Técnico'
                            : 'Pendiente Aprobar Checklist IA'}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={() => setChecklistBuilderAsset(asset)}
                    className="px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                    title="Configurar, editar o aprobar los criterios específicos de inspección de este equipo (con asistencia IA, manual e IPERV)"
                  >
                    <Sparkles className="w-2.5 h-2.5 text-indigo-600" />
                    <span>Checklist IA</span>
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedAssetForQr(asset)}
                  className="px-2 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 font-semibold text-[11px] flex items-center justify-center gap-1 border border-teal-200 transition-colors cursor-pointer"
                  title="Generar e imprimir Rótulo QR para colocar en este activo"
                >
                  <QrCode className="w-3.5 h-3.5 text-teal-600" />
                  <span>Rótulo QR</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedAssetForDetail(asset);
                    setDetailTab('INSPECTIONS');
                  }}
                  className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-600" />
                  <span>Ficha</span>
                </button>

                <button
                  type="button"
                  onClick={() => openScheduleMaintenanceModal(asset)}
                  className="px-2 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  title="Programar o registrar mantenimiento preventivo o correctivo para este activo"
                >
                  <Wrench className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Programar mant.</span>
                </button>

                <button
                  type="button"
                  onClick={() => openInspectionWizard(asset)}
                  className="px-2 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] flex items-center justify-center gap-1 shadow-sm transition-all cursor-pointer"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>Inspeccionar</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal 1: Asset Detail & Full History */}
      {selectedAssetForDetail && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white border border-slate-300 rounded-2xl max-w-3xl w-full p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
                  {getCategoryIcon(selectedAssetForDetail.category)}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-bold text-slate-900">{selectedAssetForDetail.name}</h2>
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-teal-50 text-teal-800 font-bold border border-teal-200">
                      {selectedAssetForDetail.code}
                    </span>
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded border inline-flex items-center gap-1.5 shadow-2xs ${selectedAssetForDetail.status === 'OPERATIVO'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : selectedAssetForDetail.status === 'REVISION_PENDIENTE'
                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                        : selectedAssetForDetail.status === 'MANTENIMIENTO'
                          ? 'bg-rose-50 text-rose-800 border-rose-300'
                          : 'bg-slate-100 text-slate-800 border-slate-300'
                      }`}>
                      {selectedAssetForDetail.status === 'OPERATIVO' && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                      {selectedAssetForDetail.status === 'REVISION_PENDIENTE' && <AlertTriangle className="w-3 h-3 text-amber-600" />}
                      {selectedAssetForDetail.status === 'MANTENIMIENTO' && <Wrench className="w-3 h-3 text-rose-600" />}
                      {selectedAssetForDetail.status === 'BAJA' && <Ban className="w-3 h-3 text-slate-500" />}
                      <span>
                        {selectedAssetForDetail.status === 'OPERATIVO'
                          ? 'OPERATIVO'
                          : selectedAssetForDetail.status === 'REVISION_PENDIENTE'
                            ? 'EN REVISIÓN'
                            : selectedAssetForDetail.status === 'MANTENIMIENTO'
                              ? 'EN MANTENIMIENTO'
                              : 'DE BAJA'}
                      </span>
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {selectedAssetForDetail.locationDetails} • {selectedAssetForDetail.siteName} • Proceso: {selectedAssetForDetail.processName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedAssetForQr(selectedAssetForDetail)}
                  className="px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold border border-teal-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Ver e imprimir rótulo adhesivo QR para este activo"
                >
                  <QrCode className="w-3.5 h-3.5 text-teal-600" />
                  <span>Rótulo QR</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedAssetForDetail(null)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Control Rápido de Estado Operativo */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5 text-teal-600" />
                  Estado Operativo del Activo:
                </span>
                <span className="text-[10px] text-slate-500">
                  Haz clic para cambiar el estado inmediatamente
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {/* 1. OPERATIVO */}
                <button
                  type="button"
                  onClick={() => handleUpdateAssetStatus(selectedAssetForDetail.id, 'OPERATIVO', selectedAssetForDetail.code)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${selectedAssetForDetail.status === 'OPERATIVO'
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-900 ring-2 ring-emerald-500/20 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/30'
                    }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {selectedAssetForDetail.status === 'OPERATIVO' && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                  </div>
                  <span className="font-bold text-xs block">Operativo</span>
                  <span className="text-[10px] text-slate-500 leading-tight">En servicio normal</span>
                </button>

                {/* 2. REVISION_PENDIENTE */}
                <button
                  type="button"
                  onClick={() => handleUpdateAssetStatus(selectedAssetForDetail.id, 'REVISION_PENDIENTE', selectedAssetForDetail.code)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${selectedAssetForDetail.status === 'REVISION_PENDIENTE'
                    ? 'bg-amber-50 border-amber-400 text-amber-900 ring-2 ring-amber-500/20 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-amber-200 hover:bg-amber-50/30'
                    }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    {selectedAssetForDetail.status === 'REVISION_PENDIENTE' && <Check className="w-3.5 h-3.5 text-amber-600" />}
                  </div>
                  <span className="font-bold text-xs block">En Revisión</span>
                  <span className="text-[10px] text-slate-500 leading-tight">Chequeo pendiente</span>
                </button>

                {/* 3. MANTENIMIENTO */}
                <button
                  type="button"
                  onClick={() => handleUpdateAssetStatus(selectedAssetForDetail.id, 'MANTENIMIENTO', selectedAssetForDetail.code)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${selectedAssetForDetail.status === 'MANTENIMIENTO'
                    ? 'bg-rose-50 border-rose-400 text-rose-900 ring-2 ring-rose-500/20 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-rose-200 hover:bg-rose-50/30'
                    }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <Wrench className="w-4 h-4 text-rose-600" />
                    {selectedAssetForDetail.status === 'MANTENIMIENTO' && <Check className="w-3.5 h-3.5 text-rose-600" />}
                  </div>
                  <span className="font-bold text-xs block">En Mantenimiento</span>
                  <span className="text-[10px] text-slate-500 leading-tight">En taller o reparación</span>
                </button>

                {/* 4. BAJA */}
                <button
                  type="button"
                  onClick={() => handleUpdateAssetStatus(selectedAssetForDetail.id, 'BAJA', selectedAssetForDetail.code)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${selectedAssetForDetail.status === 'BAJA'
                    ? 'bg-slate-200 border-slate-400 text-slate-900 ring-2 ring-slate-500/20 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <Ban className="w-4 h-4 text-slate-600" />
                    {selectedAssetForDetail.status === 'BAJA' && <Check className="w-3.5 h-3.5 text-slate-600" />}
                  </div>
                  <span className="font-bold text-xs block">De Baja</span>
                  <span className="text-[10px] text-slate-500 leading-tight">Retirado del servicio</span>
                </button>
              </div>

              {selectedAssetForDetail.meta?.statusChangeReason && (
                <div className="text-[11px] bg-white p-2 rounded-lg border border-slate-200 text-slate-700 flex items-start gap-2">
                  <FileText className="w-3.5 h-3.5 text-slate-500 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800">Motivo / Justificación registrada: </span>
                    <span>{String(selectedAssetForDetail.meta.statusChangeReason)}</span>
                    {selectedAssetForDetail.meta.statusChangedAt && (
                      <span className="text-slate-400 text-[10px] block mt-0.5">
                        Actualizado el {String(selectedAssetForDetail.meta.statusChangedAt)} por {String(selectedAssetForDetail.meta.statusChangedBy || 'Líder SG-SST')}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Sub-tabs inside Detail Modal */}
            <div className="flex rounded-lg bg-slate-100 p-1 border border-slate-200 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setDetailTab('INSPECTIONS')}
                className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-all ${detailTab === 'INSPECTIONS' ? 'bg-white text-teal-800 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5 text-teal-600" />
                <span>Historial de Inspecciones</span>
                {selectedAssetForDetail && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full bg-teal-100 text-teal-800 text-[10px] font-bold">
                    {getUnifiedAssetInspections(selectedAssetForDetail).length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setDetailTab('MAINTENANCE')}
                className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-all ${detailTab === 'MAINTENANCE' ? 'bg-white text-teal-800 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <Wrench className="w-3.5 h-3.5 text-teal-600" />
                <span>Mantenimientos Realizados</span>
              </button>
              <button
                type="button"
                onClick={() => setDetailTab('FINDINGS')}
                className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-all ${detailTab === 'FINDINGS' ? 'bg-white text-teal-800 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>Hallazgos & ACPM</span>
              </button>
            </div>

            {/* Tab Body */}
            <div className="overflow-y-auto flex-1 space-y-3 pr-1 text-xs">
              {detailTab === 'INSPECTIONS' && (() => {
                const inspList = getUnifiedAssetInspections(selectedAssetForDetail);

                const buildReportRecordFromUnified = (insp: any): InspectionRecord => {
                  const finalSig =
                    insp.signatureUrl ||
                    insp.rawInspectionRecord?.signatureDataUrl ||
                    insp.rawInspectionRecord?.signatures?.sstSignatureUrl ||
                    insp.rawSafetyInspection?.signatureUrl ||
                    insp.rawSafetyInspection?.signatures?.sstSignatureUrl;

                  if (insp.rawInspectionRecord) {
                    const r = insp.rawInspectionRecord;
                    return {
                      ...r,
                      signatureDataUrl: finalSig,
                      signatures: {
                        ...r.signatures,
                        sstSigned: true,
                        sstSignatureUrl: finalSig,
                        sstSignedAt: r.signatures?.sstSignedAt || r.executionDate || r.scheduledDate,
                        executedByName: r.executedByName || r.inspectorSst || insp.inspectors.sstLeaderName || 'Inspector Responsable',
                        executedByRole: r.executedByRole || 'Líder SST / Inspector'
                      }
                    };
                  }

                  const s = insp.rawSafetyInspection;
                  return {
                    id: insp.id,
                    code: insp.consecutive,
                    templateId: 'tpl-asset-insp',
                    templateName: `Inspección Técnica • ${selectedAssetForDetail?.name || 'Activo'}`,
                    category: selectedAssetForDetail?.category === 'VEHICLE' ? 'VEHICULOS' : 'EQUIPOS_EMERGENCIA',
                    system: selectedAssetForDetail?.category === 'VEHICLE' ? 'PESV' : 'SST',
                    status: 'REALIZADA',
                    scheduledDate: insp.inspectionDate,
                    executionDate: insp.inspectionDate,
                    areaLocation: insp.areaLocation,
                    assetId: selectedAssetForDetail?.id,
                    assetCode: selectedAssetForDetail?.code,
                    inspectorSst: insp.inspectors.sstLeaderName,
                    inspectorCopasst: insp.inspectors.copasstMemberName,
                    inspectorSupervisor: insp.inspectors.workerRepName,
                    executedByName: insp.inspectors.sstLeaderName || 'Inspector Responsable',
                    executedByRole: 'Líder SST / Inspector',
                    items: (insp.checklistItems || []).map((ci: any, idx: number) => ({
                      criterionId: ci.id || `item-${idx}`,
                      section: 'Evaluación Técnica',
                      code: `${idx + 1}`,
                      question: ci.question,
                      response: ci.status,
                      observations: ci.observations
                    })),
                    totalCriteria: (insp.checklistItems || []).length,
                    conformingCount: (insp.checklistItems || []).filter((c: any) => c.status === 'CONFORME').length,
                    nonConformingCount: (insp.checklistItems || []).filter((c: any) => c.status === 'NO_CONFORME').length,
                    notApplicableCount: (insp.checklistItems || []).filter((c: any) => c.status === 'NO_APLICA').length,
                    complianceScore: insp.compliancePercentage,
                    findingsCount: (insp.checklistItems || []).filter((c: any) => c.status === 'NO_CONFORME').length,
                    criticalFindings: 0,
                    highFindings: 0,
                    mediumFindings: 0,
                    lowFindings: 0,
                    acpmActionsGenerated: 0,
                    signatures: {
                      sstSigned: true,
                      copasstSigned: false,
                      supervisorSigned: false,
                      sstSignatureUrl: finalSig,
                      sstSignedAt: insp.inspectionDate,
                      executedByName: insp.inspectors.sstLeaderName || 'Inspector Responsable',
                      executedByRole: 'Líder SST / Inspector'
                    },
                    signatureDataUrl: finalSig,
                    createdAt: insp.inspectionDate,
                    updatedAt: insp.inspectionDate
                  };
                };

                if (inspList.length === 0) {
                  return (
                    <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      No hay registros de inspección históricos para este activo.
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAssetForDetail(null);
                            openInspectionWizard(selectedAssetForDetail);
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-teal-600 text-white font-bold text-xs"
                        >
                          Realizar Primera Inspección
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="space-y-3">
                    {inspList.map(insp => (
                      <div key={insp.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 hover:border-teal-300 transition-all">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-teal-800 bg-teal-100/70 px-2 py-0.5 rounded">
                              {insp.consecutive}
                            </span>
                            <span className="text-slate-500 text-[11px]">{insp.inspectionDate}</span>
                            <span className={`px-2 py-0.5 rounded font-bold text-[10px] flex items-center gap-1 ${insp.source === 'QR_MOBILE'
                              ? 'bg-teal-50 text-teal-700 border border-teal-200'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                              }`}>
                              {insp.source === 'QR_MOBILE' ? <QrCode className="w-3 h-3 text-teal-600" /> : <ClipboardCheck className="w-3 h-3 text-slate-600" />}
                              <span>{insp.source === 'QR_MOBILE' ? 'Inspección QR Móvil' : 'Inspección Interna'}</span>
                            </span>
                          </div>
                          <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${insp.compliancePercentage === 100
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}>
                            Cumplimiento: {insp.compliancePercentage}%
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                          <div>Inspector: <strong>{insp.inspectors.sstLeaderName}</strong></div>
                          <div className="text-slate-500">Ubicación verificada: {insp.areaLocation}</div>
                        </div>

                        {insp.checklistItems && insp.checklistItems.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-slate-200 space-y-1">
                            <span className="text-[10px] font-bold text-slate-600 uppercase block">
                              Resumen de Criterios Evaluados ({insp.checklistItems.length}):
                            </span>
                            <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                              {insp.checklistItems.map(item => (
                                <div key={item.id} className="flex items-start justify-between text-[11px] py-1 border-b border-slate-100 last:border-0">
                                  <div className="flex-1 pr-2">
                                    <span className="text-slate-800">{item.question}</span>
                                    {item.observations && (
                                      <p className="text-[10px] text-amber-700 mt-0.5 italic">Nota: {item.observations}</p>
                                    )}
                                  </div>
                                  <span className={`font-bold px-1.5 py-0.5 rounded text-[10px] shrink-0 ${item.status === 'CONFORME'
                                    ? 'text-emerald-700 bg-emerald-50 border border-emerald-200'
                                    : item.status === 'NO_CONFORME'
                                      ? 'text-rose-700 bg-rose-50 border border-rose-200'
                                      : 'text-slate-600 bg-slate-200'
                                    }`}>
                                    {item.status}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* SECCIÓN DE FIRMA DIGITAL Y CERTIFICADO DE INSPECCIÓN */}
                        <div className="mt-3 pt-3 border-t border-slate-200 bg-white/90 p-3 rounded-xl border border-slate-200 shadow-2xs space-y-2">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shrink-0">
                                <PenTool className="w-4 h-4" />
                              </div>
                              <div>
                                <div className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                                  <span>Firma de Quien Ejecuta la Inspección:</span>
                                  <span className="text-teal-800 font-extrabold">{insp.inspectors.sstLeaderName}</span>
                                </div>
                                <div className="text-[10px] text-slate-500 font-medium">
                                  {insp.rawInspectionRecord?.inspectorRole || insp.signatures?.executedByRole || 'Líder SG-SST / Inspector Autorizado'}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="text-[11px] text-slate-600">
                                {(insp.rawInspectionRecord?.findingsCount ?? 0) > 0 ? (
                                  <span className="text-amber-700 font-semibold flex items-center gap-1 text-[10px]">
                                    <AlertTriangle className="w-3 h-3 text-amber-600" />
                                    {insp.rawInspectionRecord?.findingsCount} hallazgo(s)
                                  </span>
                                ) : (
                                  <span className="text-emerald-700 font-semibold flex items-center gap-1 text-[10px]">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                    Sin hallazgos
                                  </span>
                                )}
                              </div>
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold shrink-0">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Firma Digital Autenticada</span>
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                            {/* Visual Signature Container */}
                            <div className="flex-1 bg-slate-50/80 border border-dashed border-slate-300 rounded-lg p-1.5 flex items-center justify-center min-h-[58px] shadow-inner">
                              {insp.signatureUrl ? (
                                <img
                                  src={insp.signatureUrl}
                                  alt={`Firma digital de ${insp.inspectors.sstLeaderName}`}
                                  className="h-12 max-w-[240px] object-contain filter contrast-125 mix-blend-multiply"
                                />
                              ) : (
                                <div className="text-[10px] text-slate-400 italic flex items-center gap-1">
                                  <PenTool className="w-3 h-3" />
                                  <span>Firma digital registrada en acta oficial</span>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setSelectedReportRecord(buildReportRecordFromUnified(insp))}
                                className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95"
                                title="Ver acta oficial de inspección completa con firma digital, criterios y reporte imprimible"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Ver Acta Oficial con Firma</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {detailTab === 'MAINTENANCE' && (() => {
                const maintList = preventionControlsGlobalState.maintenanceOrders.filter(
                  m => m.assetCode === selectedAssetForDetail.code || m.assetName.includes(selectedAssetForDetail.code)
                );

                return (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <div>
                        <span className="font-bold text-slate-800 text-xs">Historial y Registro de Mantenimientos</span>
                        <span className="ml-2 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                          {maintList.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openScheduleMaintenanceModal(selectedAssetForDetail)}
                        className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>Programar mantenimiento</span>
                      </button>
                    </div>

                    {maintList.length === 0 ? (
                      <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
                        <Wrench className="w-8 h-8 text-slate-300 mx-auto" />
                        <p className="text-xs text-slate-600 font-medium">
                          No hay mantenimientos registrados aún para este activo.
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Puedes registrar un mantenimiento preventivo o correctivo con su certificado o soporte fotográfico.
                        </p>
                      </div>
                    ) : (
                      maintList.map(ot => (
                        <div key={ot.id} className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-2.5">
                          {/* Header row */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-black text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-md border border-slate-200">
                                {ot.orderNumber}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-500">
                                {ot.status === 'EJECUTADA_CONFORME'
                                  ? `Ejecutado: ${ot.executionDate || ot.creationDate}`
                                  : `Programado: ${ot.scheduledDate || ot.executionDate || ot.creationDate}`}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {ot.status !== 'EJECUTADA_CONFORME' && (
                                <button
                                  type="button"
                                  onClick={() => openExecuteMaintenanceModal(selectedAssetForDetail, ot)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] cursor-pointer"
                                >
                                  Ejecutar mantenimiento
                                </button>
                              )}
                              <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold tracking-wide uppercase ${ot.status === 'EJECUTADA_CONFORME'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : ot.status === 'EN_CURSO'
                                  ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}>
                                {ot.status === 'EJECUTADA_CONFORME' ? '✓ Ejecutado / Conforme' : ot.status === 'EN_CURSO' ? '⚡ En Curso' : '⏳ Programado'}
                              </span>
                            </div>
                          </div>

                          {/* Description */}
                          <p className="text-xs text-slate-800 font-medium leading-relaxed">
                            {ot.descriptionOfWork}
                          </p>

                          {/* Details row */}
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 pt-2 border-t border-slate-100">
                            <div className="flex flex-wrap items-center gap-2">
                              <span>Tipo: <strong className="text-slate-800">{ot.type}</strong></span>
                              <span>•</span>
                              <span>Técnico: <strong className="text-slate-800">{ot.technicianName}</strong></span>
                              {ot.contractorCompany && (
                                <span className="text-slate-500">({ot.contractorCompany})</span>
                              )}
                            </div>
                            <span className="font-bold text-slate-800">
                              Costo: ${ot.costCop ? ot.costCop.toLocaleString('es-CO') : '0'} COP
                            </span>
                          </div>

                          {/* Parts replaced if any */}
                          {ot.partsReplaced && ot.partsReplaced.length > 0 && (
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 pt-1">
                              <span className="font-semibold text-slate-600">Repuestos:</span>
                              <div className="flex flex-wrap gap-1">
                                {ot.partsReplaced.map((part, pIdx) => (
                                  <span key={pIdx} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md border border-slate-200">
                                    {part}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Evidence Block */}
                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                            {ot.evidenceUrl ? (
                              <div className="flex items-center justify-between w-full bg-emerald-50/70 border border-emerald-200/90 rounded-xl px-3 py-2">
                                <div className="flex items-center gap-2 max-w-[75%]">
                                  {ot.evidenceType === 'FOTO' ? (
                                    <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                                  ) : (
                                    <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                  )}
                                  <div className="truncate">
                                    <div className="text-[11px] font-bold text-emerald-950 truncate flex items-center gap-1.5">
                                      <span>{ot.evidenceName || 'Evidencia de Mantenimiento'}</span>
                                      <span className="text-[9px] px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded font-semibold uppercase">
                                        {ot.evidenceType || 'SOPORTE'}
                                      </span>
                                    </div>
                                    {ot.evidenceNotes && (
                                      <p className="text-[10px] text-emerald-700 truncate">{ot.evidenceNotes}</p>
                                    )}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setViewEvidenceUrl(ot.evidenceUrl || null);
                                    setViewEvidenceTitle(`Evidencia - ${ot.orderNumber} (${ot.assetCode})`);
                                  }}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-xs transition-all cursor-pointer"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>Ver Evidencia</span>
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between w-full">
                                <span className="text-[11px] text-slate-400 italic">
                                  Sin soporte o certificado adjunto
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAttachEvidenceOrderTarget(ot);
                                    setQuickEvidenceUrl('');
                                    setQuickEvidenceName('');
                                    setQuickEvidenceNotes('');
                                    setQuickFilePreview(null);
                                  }}
                                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer border border-slate-200"
                                >
                                  <Paperclip className="w-3 h-3 text-slate-500" />
                                  <span>+ Adjuntar Evidencia</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                );
              })()}

              {detailTab === 'FINDINGS' && (() => {
                const assetFinds = findings.filter(
                  f => f.sharedAssetId === selectedAssetForDetail.id || (f.sharedAssetName && f.sharedAssetName.includes(selectedAssetForDetail.code))
                );

                if (assetFinds.length === 0) {
                  return (
                    <div className="p-8 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      Este activo no presenta hallazgos de no conformidad pendientes ni históricos.
                    </div>
                  );
                }

                return (
                  <div className="space-y-3">
                    {assetFinds.map(f => {
                      const linkedAcpm = acpmActions.find(a => a.findingId === f.id || a.findingCode === f.code || a.id === f.linkedAcpmId);

                      return (
                        <div key={f.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold text-teal-800">{f.code}</span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${f.severity === 'CRITICA' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                              }`}>
                              {f.severity}
                            </span>
                          </div>
                          <h4 className="text-xs font-bold text-slate-900">{f.title}</h4>
                          <p className="text-[11px] text-slate-600">{f.description}</p>
                          <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-200">
                            <span>Estado: <strong>{f.status}</strong></span>
                            {linkedAcpm && (
                              <span className="font-bold text-teal-700">ACPM: {linkedAcpm.code} ({linkedAcpm.status})</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  const target = selectedAssetForDetail;
                  setSelectedAssetForDetail(null);
                  openInspectionWizard(target);
                }}
                className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Iniciar Inspección de este Activo</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedAssetForDetail(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold text-xs hover:bg-slate-200"
              >
                Cerrar Ficha
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Iniciar Inspección Específica Adaptada */}
      {selectedAssetForInspection && (() => {
        const currentTpl =
          activeInspectionTemplate ||
          resolveAssetChecklistState(selectedAssetForInspection, preventionControlsGlobalState.equipmentCards);
        const tplItems = currentTpl.items;

        return (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
            <form
              onSubmit={handleSaveInspection}
              className="bg-white border border-slate-300 rounded-2xl max-w-3xl w-full p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200 max-h-[92vh] flex flex-col"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                    <ClipboardCheck className="w-4 h-4 text-teal-600" />
                    <span>Inspección Técnica • {selectedAssetForInspection.name} ({selectedAssetForInspection.code})</span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-bold">
                      {currentTpl.isStandardizedGeneric
                        ? 'Plantilla Estandarizada'
                        : `Plantilla Específica v${currentTpl.currentVersion}`}
                    </span>
                  </h2>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {currentTpl.isStandardizedGeneric ? (
                      <>Lista de verificación normativa estandarizada ({selectedAssetForInspection.category}).</>
                    ) : (
                      <>
                        Tipo: <strong>{currentTpl.technicalProfile.machinerySubtype}</strong> • Aprobado por:{' '}
                        <strong>{currentTpl.approvedBy || 'Profesional SST'}</strong> ({currentTpl.approvedAt || 'Vigente'})
                      </>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedAssetForInspection;
                      setSelectedAssetForInspection(null);
                      setChecklistBuilderAsset(target);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                    title="Editar criterios o versión de este checklist"
                  >
                    <Sparkles className="w-3 h-3 text-indigo-600" />
                    <span>Editar Plantilla</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedAssetForInspection(null)}
                    className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Inspector, Worker Selector, Role/License and date header */}
              <div className="space-y-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1 text-[11px] flex items-center justify-between">
                    <span>Seleccionar Inspector de la Empresa (Nómina de Trabajadores)</span>
                    <span className="text-[10px] text-teal-700 font-normal">O ingresar manualmente abajo</span>
                  </label>
                  <select
                    onChange={(e) => {
                      const selWorker = workers.find(w => w.id === e.target.value);
                      if (selWorker) {
                        setInspectorName(`${selWorker.firstName} ${selWorker.lastName}`.trim());
                        setInspectorRole(`${selWorker.position || 'Inspector Autorizado'} • Licencia SST`);
                      }
                    }}
                    defaultValue=""
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 text-xs focus:outline-none focus:border-teal-500"
                  >
                    <option value="">-- Seleccionar de la nómina de trabajadores --</option>
                    {workers.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.firstName} {w.lastName} ({w.position} - CC: {w.docNumber})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Nombre del Inspector *</label>
                    <MasterWorkerDropdown
                      value={inspectorName}
                      onChange={setInspectorName}
                      required
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 focus:outline-none focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Cargo / Licencia SG-SST *</label>
                    <input
                      type="text"
                      required
                      value={inspectorRole}
                      onChange={(e) => setInspectorRole(e.target.value)}
                      placeholder="Ej. Líder SG-SST / Licencia 49120-S"
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 focus:outline-none focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Fecha de Inspección *</label>
                    <input
                      type="date"
                      required
                      value={inspDate}
                      onChange={(e) => setInspDate(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 focus:outline-none focus:border-teal-500"
                    />
                  </div>
                </div>
              </div>

              {/* Checklist body */}
              <div className="overflow-y-auto flex-1 space-y-3 pr-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 block text-xs">
                    Criterios de Verificación Específicos ({tplItems.length} ítems evaluables):
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Respuestas: <strong>Cumple</strong>, <strong>No cumple</strong> o <strong>No aplica</strong>
                  </span>
                </div>

                {tplItems.map((critItem, idx) => {
                  const question = critItem.question;
                  const currentResp = checklistResponses[idx] || {
                    status: 'CONFORME',
                    severity: critItem.criticality || 'MAYOR'
                  };

                  return (
                    <div
                      key={critItem.id || idx}
                      className={`p-3 rounded-xl border transition-all ${currentResp.status === 'NO_CONFORME'
                        ? 'bg-rose-50/50 border-rose-300'
                        : currentResp.status === 'CONFORME'
                          ? 'bg-slate-50 border-slate-200'
                          : 'bg-slate-100/70 border-slate-200'
                        }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-1.5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-[10px] font-bold text-teal-800 bg-teal-50 px-1.5 py-0.2 rounded border border-teal-200">
                              #{critItem.code || idx + 1}
                            </span>
                            <span className="text-[10px] font-bold text-slate-600 bg-white px-2 py-0.2 rounded border border-slate-200">
                              {critItem.categorySection || critItem.section || 'Inspección'}
                            </span>
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${critItem.criticality === 'CRITICA'
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : critItem.criticality === 'MAYOR'
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                                }`}
                            >
                              Criticidad: {critItem.criticality}
                            </span>
                            <span className="text-[9px] text-slate-500">
                              Fuente: {critItem.sourceReference}
                            </span>
                          </div>
                          <p className="text-slate-900 font-semibold leading-relaxed">
                            {question}
                          </p>
                          {critItem.verificationMethod && (
                            <p className="text-[10px] text-slate-500">
                              Método de verificación: {critItem.verificationMethod}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setChecklistResponses(prev => ({
                                ...prev,
                                [idx]: { ...prev[idx], status: 'CONFORME' }
                              }));
                            }}
                            className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${currentResp.status === 'CONFORME'
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'
                              }`}
                          >
                            Cumple
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setChecklistResponses(prev => ({
                                ...prev,
                                [idx]: {
                                  ...prev[idx],
                                  status: 'NO_CONFORME',
                                  severity: prev[idx]?.severity || critItem.criticality || 'MAYOR',
                                  findingDesc:
                                    prev[idx]?.findingDesc ||
                                    `Incumplimiento en [${critItem.categorySection || critItem.section || 'Inspección'}]: ${question.slice(0, 90)}`
                                }
                              }));
                            }}
                            className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${currentResp.status === 'NO_CONFORME'
                              ? 'bg-rose-600 text-white shadow-xs'
                              : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'
                              }`}
                          >
                            No cumple
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setChecklistResponses(prev => ({
                                ...prev,
                                [idx]: { ...prev[idx], status: 'NO_APLICA' }
                              }));
                            }}
                            className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${currentResp.status === 'NO_APLICA'
                              ? 'bg-slate-600 text-white shadow-xs'
                              : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'
                              }`}
                          >
                            No aplica
                          </button>
                        </div>
                      </div>

                      {/* Non-conformity subform */}
                      {currentResp.status === 'NO_CONFORME' && (
                        <div className="mt-2.5 pt-2 border-t border-rose-200/70 space-y-2 text-[11px]">
                          <div>
                            <label className="font-bold text-rose-950 block mb-1">
                              Descripción del Hallazgo / Observación Técnica *
                            </label>
                            <textarea
                              rows={2}
                              required
                              value={currentResp.findingDesc || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setChecklistResponses(prev => ({
                                  ...prev,
                                  [idx]: { ...prev[idx], findingDesc: val }
                                }));
                              }}
                              placeholder="Describa el defecto, desgaste o condición insegura encontrada..."
                              className="w-full bg-white border border-rose-300 rounded-lg p-2 text-slate-800 focus:outline-none focus:border-rose-500"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                            <div>
                              <label className="font-semibold text-slate-700 block mb-0.5">Severidad / Criticidad del Hallazgo</label>
                              <select
                                value={currentResp.severity || critItem.criticality || 'MAYOR'}
                                onChange={(e) => {
                                  const val = e.target.value as any;
                                  setChecklistResponses(prev => ({
                                    ...prev,
                                    [idx]: { ...prev[idx], severity: val }
                                  }));
                                }}
                                className="w-full bg-white border border-slate-300 rounded-md p-1.5 text-slate-800 text-xs"
                              >
                                <option value="CRITICA">Crítica (Riesgo Inminente)</option>
                                <option value="MAYOR">Mayor</option>
                                <option value="MENOR">Menor</option>
                              </select>
                            </div>

                            <div className="space-y-1 pt-2">
                              <label className="flex items-center gap-1.5 cursor-pointer text-slate-800 font-semibold text-[11px]">
                                <input
                                  type="checkbox"
                                  checked={currentResp.routeToAcpm ?? true}
                                  onChange={(e) => {
                                    const val = e.target.checked;
                                    setChecklistResponses(prev => ({
                                      ...prev,
                                      [idx]: { ...prev[idx], routeToAcpm: val }
                                    }));
                                  }}
                                  className="rounded text-teal-600"
                                />
                                <span>Conectar hallazgo con Matriz ACPM</span>
                              </label>
                              <label className="flex items-center gap-1.5 cursor-pointer text-slate-800 font-semibold text-[11px]">
                                <input
                                  type="checkbox"
                                  checked={currentResp.routeToMaintenance ?? false}
                                  onChange={(e) => {
                                    const val = e.target.checked;
                                    setChecklistResponses(prev => ({
                                      ...prev,
                                      [idx]: { ...prev[idx], routeToMaintenance: val }
                                    }));
                                  }}
                                  className="rounded text-teal-600"
                                />
                                <span>Generar Orden de Mantenimiento Correctivo</span>
                              </label>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Determinación Profesional de Condición Operativa (La IA no decide por sí sola) */}
                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-1">
                    <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-amber-600" />
                      Concepto Operativo del Equipo (Determinación exclusiva del Profesional / Inspector):
                    </span>
                    <span className="text-[10px] text-amber-800 font-semibold">
                      La IA no determina por sí sola que un equipo sea seguro para operar
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setInspOperationalDecision('OPERATIVO')}
                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${inspOperationalDecision === 'OPERATIVO'
                        ? 'bg-emerald-600 text-white border-emerald-700 font-bold shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-emerald-50'
                        }`}
                    >
                      <div className="text-xs font-bold">✓ Apto / Operativo</div>
                      <div className={`text-[10px] ${inspOperationalDecision === 'OPERATIVO' ? 'text-emerald-100' : 'text-slate-500'}`}>
                        Autorizado para operación segura
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspOperationalDecision('REVISION_PENDIENTE')}
                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${inspOperationalDecision === 'REVISION_PENDIENTE'
                        ? 'bg-amber-600 text-white border-amber-700 font-bold shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-amber-50'
                        }`}
                    >
                      <div className="text-xs font-bold">⚠️ Operación con Restricción / Revisión</div>
                      <div className={`text-[10px] ${inspOperationalDecision === 'REVISION_PENDIENTE' ? 'text-amber-100' : 'text-slate-500'}`}>
                        Requiere seguimiento técnico
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspOperationalDecision('MANTENIMIENTO')}
                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${inspOperationalDecision === 'MANTENIMIENTO'
                        ? 'bg-rose-600 text-white border-rose-700 font-bold shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-rose-50'
                        }`}
                    >
                      <div className="text-xs font-bold">⛔ Retirar a Mantenimiento (No Operar)</div>
                      <div className={`text-[10px] ${inspOperationalDecision === 'MANTENIMIENTO' ? 'text-rose-100' : 'text-slate-500'}`}>
                        Fuera de servicio por condición insegura
                      </div>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Observaciones Generales de la Inspección
                  </label>
                  <textarea
                    rows={2}
                    value={generalObservations}
                    onChange={(e) => setGeneralObservations(e.target.value)}
                    placeholder="Detalles complementarios del estado locativo, pruebas operativas o recomendaciones preventivas..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                {/* Sección de Firma Digital del Inspector */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <PenTool className="w-4 h-4 text-teal-600" />
                      <span className="font-bold text-slate-800 text-xs">
                        Firma Digital del Inspector / Responsable *
                      </span>
                    </div>
                    {inspHasSignature ? (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        Firmado Digitalmente
                      </span>
                    ) : (
                      <span className="text-[10px] text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        Trazar firma o certificar
                      </span>
                    )}
                  </div>

                  <div className="relative border-2 border-dashed border-slate-300 rounded-xl overflow-hidden bg-white shadow-inner">
                    <canvas
                      ref={inspCanvasRef}
                      width={560}
                      height={130}
                      className="w-full h-28 touch-none cursor-crosshair block bg-white"
                    />
                    {!inspHasSignature && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-400 text-xs select-none">
                        Dibuje su firma aquí con el dedo o mouse
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                    <div className="text-slate-500 text-[10px]">
                      Inspector: <strong className="text-slate-800">{inspectorName}</strong>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={generateCertifiedSignature}
                        className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 font-semibold text-[11px] border border-teal-200 flex items-center gap-1 transition-colors cursor-pointer"
                        title="Generar firma certificada automática con estampa digital"
                      >
                        <Sparkles className="w-3 h-3 text-teal-600" />
                        <span>Firma Certificada Auto</span>
                      </button>
                      <button
                        type="button"
                        onClick={clearInspSignature}
                        className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-[11px] border border-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
                        title="Borrar y volver a firmar"
                      >
                        <RotateCcw className="w-3 h-3 text-slate-500" />
                        <span>Limpiar</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedAssetForInspection(null)}
                  className="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-600/20 flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Finalizar y Guardar Inspección</span>
                </button>
              </div>
            </form>
          </div>
        );
      })()}

      {/* Modal 3: Registrar Mantenimiento con Evidencia para Activo */}
      {showMaintModal && maintAssetTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <form
            onSubmit={handleCreateMaintenance}
            className="bg-white border border-slate-300 rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200 my-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    {executingMaintOrder
                      ? `Ejecutar Mantenimiento (${executingMaintOrder.orderNumber})`
                      : 'Programar / Registrar Mantenimiento'}
                  </h2>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Activo: <strong className="text-teal-800">{maintAssetTarget.code}</strong> • {maintAssetTarget.name} ({maintAssetTarget.siteName})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMaintModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs max-h-[70vh] overflow-y-auto pr-1">
              {/* Row 1: Tipo & Estado */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tipo de Mantenimiento *</label>
                  <select
                    value={maintType}
                    onChange={(e) => setMaintType(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800 font-semibold focus:outline-none focus:border-teal-500"
                  >
                    <option value="PREVENTIVO">Mantenimiento Preventivo (Periódico)</option>
                    <option value="CORRECTIVO">Mantenimiento Correctivo (Reparación)</option>
                    <option value="CALIBRACION">Calibración / Recarga Certificada</option>
                    <option value="PREDICTIVO">Predictivo / Termografía</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Estado de la Ejecución *</label>
                  <select
                    value={maintStatus}
                    onChange={(e) => setMaintStatus(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800 font-semibold focus:outline-none focus:border-teal-500"
                  >
                    <option value="PROGRAMADA">⏳ Programado (Sincroniza Mi Agenda y PAT)</option>
                    <option value="EN_CURSO">⚡ En Curso (En Taller o Intervención)</option>
                    <option value="EJECUTADA_CONFORME">✓ Ejecutado y Conforme (Completado)</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Fecha Programada / Real & Próxima Fecha */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {maintStatus === 'EJECUTADA_CONFORME' ? 'Fecha Real de Ejecución *' : 'Fecha Programada *'}
                  </label>
                  <input
                    type="date"
                    required
                    value={maintStatus === 'EJECUTADA_CONFORME' ? maintExecutionDate : maintScheduledDate}
                    onChange={(e) => {
                      if (maintStatus === 'EJECUTADA_CONFORME') setMaintExecutionDate(e.target.value);
                      else setMaintScheduledDate(e.target.value);
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Próxima Fecha Sugerida</label>
                  <input
                    type="date"
                    value={maintNextDate}
                    onChange={(e) => setMaintNextDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800"
                  />
                </div>
              </div>

              {/* Row 2b: Criterio Técnico & Referencia */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Criterio Técnico</label>
                  <select
                    value={maintCriterion}
                    onChange={(e) => setMaintCriterion(e.target.value as MaintenanceSchedulingCriterion)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800 font-semibold"
                  >
                    <option value="MANUAL_FABRICANTE">Manual del Fabricante / Ficha Técnica</option>
                    <option value="CONDICIONES_USO">Condiciones de Uso / Horas de Operación</option>
                    <option value="CRITERIO_TECNICO_SST">Criterio Técnico SST / Normativa</option>
                    <option value="HALLAZGO_INSPECCION">Hallazgo de Inspección / Falla</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Referencia / Observaciones</label>
                  <input
                    type="text"
                    value={maintObservations}
                    onChange={(e) => setMaintObservations(e.target.value)}
                    placeholder="Ej. Manual pág. 14, observaciones previas..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800"
                  />
                </div>
              </div>

              {/* Row 3: Técnico & Proveedor/Empresa */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Técnico / Responsable</label>
                  <MasterWorkerDropdown
                    value={maintTech}
                    onChange={setMaintTech}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Empresa Proveedora / Taller</label>
                  <input
                    type="text"
                    value={maintContractor}
                    onChange={(e) => setMaintContractor(e.target.value)}
                    placeholder="Ej. Taller Autorizado / Proveedor Extintores"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800"
                  />
                </div>
              </div>

              {/* Row 4: Costo & Repuestos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Costo Total ($ COP)</label>
                  <input
                    type="number"
                    value={maintCost}
                    onChange={(e) => setMaintCost(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800 font-semibold"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Repuestos o Partes Utilizadas</label>
                  <input
                    type="text"
                    value={maintParts}
                    onChange={(e) => setMaintParts(e.target.value)}
                    placeholder="Ej. Manómetro, Vástago, Recarga PQS ABC (Separar con coma)"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">Descripción del Mantenimiento Realizado *</label>
                <textarea
                  rows={2}
                  required
                  value={maintDesc}
                  onChange={(e) => setMaintDesc(e.target.value)}
                  placeholder="Detalle detalladamente las actividades ejecutadas, revisión técnica, pruebas y estado final del activo..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800"
                />
              </div>

              {/* Checkbox Pruebas de Seguridad */}
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors">
                <input
                  type="checkbox"
                  checked={maintSafetyTest}
                  onChange={(e) => setMaintSafetyTest(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
                />
                <span className="text-xs text-slate-700 font-medium">
                  Verificación del funcionamiento, guardas, seguridad y sellos conformes tras la intervención.
                </span>
              </label>

              {/* Sincronización Mi Agenda, Plan Anual y ACPM */}
              {!executingMaintOrder && (
                <div className="space-y-2">
                  <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-sky-50/70 border border-sky-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={maintSyncAgenda}
                      onChange={(e) => setMaintSyncAgenda(e.target.checked)}
                      className="w-4 h-4 text-sky-600 rounded"
                    />
                    <span className="text-[11px] font-bold text-sky-900">
                      Sincronizar fecha automáticamente con Mi Agenda (Calendario)
                    </span>
                  </label>
                  <LinkToAnnualPlanWidget
                    value={maintPatConfig}
                    onChange={setMaintPatConfig}
                    defaultCategory="INSPECCIONES_SEGURIDAD"
                  />
                </div>
              )}

              <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-200 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={maintRequiresAcpm}
                    onChange={(e) => setMaintRequiresAcpm(e.target.checked)}
                    className="w-4 h-4 text-rose-600 rounded"
                  />
                  <span className="text-[11px] font-bold text-rose-900">
                    ¿Hallazgo detectado que requiere Acción Correctiva (ACPM central)?
                  </span>
                </label>
                {maintRequiresAcpm && (
                  <textarea
                    rows={2}
                    required
                    value={maintAcpmDesc}
                    onChange={(e) => setMaintAcpmDesc(e.target.value)}
                    placeholder="Describa el hallazgo o acción correctiva a enviar al módulo ACPM..."
                    className="w-full bg-white border border-rose-300 rounded-xl p-2 text-xs text-slate-800"
                  />
                )}
              </div>

              {/* SECCIÓN DESTACADA: Evidencia de Mantenimiento */}
              <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-200/90 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Paperclip className="w-4 h-4 text-teal-700" />
                    <span className="font-bold text-teal-900 text-xs">Soporte y Evidencia del Mantenimiento</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-100 text-teal-800">
                    Estándar SG-SST 4.2.4
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1 text-[11px]">Tipo de Soporte</label>
                    <select
                      value={maintEvidenceType}
                      onChange={(e) => setMaintEvidenceType(e.target.value as any)}
                      className="w-full bg-white border border-teal-300 rounded-xl p-2 text-slate-800 text-xs font-medium"
                    >
                      <option value="CERTIFICADO">Certificado de Mantenimiento / Recarga</option>
                      <option value="FOTO">Fotografía del Mantenimiento / Activo</option>
                      <option value="REPORTE_TECNICO">Informe / Reporte Técnico de Servicio</option>
                      <option value="FACTURA">Factura / Orden de Servicio del Proveedor</option>
                      <option value="DOCUMENTO">Ficha Técnica o Documento PDF</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1 text-[11px]">Nombre o Título del Soporte</label>
                    <input
                      type="text"
                      value={maintEvidenceName}
                      onChange={(e) => setMaintEvidenceName(e.target.value)}
                      placeholder="Ej. Certificado de Recarga N° 4589"
                      className="w-full bg-white border border-teal-300 rounded-xl p-2 text-slate-800 text-xs"
                    />
                  </div>
                </div>

                {/* Subir Archivo local o Imagen */}
                <div>
                  <label className="font-semibold text-slate-700 block mb-1 text-[11px]">
                    Cargar Archivo / Foto de Evidencia (JPG, PNG, PDF)
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-teal-400 bg-white hover:bg-teal-50/50 cursor-pointer transition-colors text-xs font-medium text-teal-800">
                      <Upload className="w-4 h-4 text-teal-600" />
                      <span>{maintEvidenceName ? `Archivo: ${maintEvidenceName}` : 'Seleccionar Foto o Archivo de Evidencia...'}</span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => handleFileChange(e, false)}
                        className="hidden"
                      />
                    </label>

                    {maintFilePreview && (
                      <button
                        type="button"
                        onClick={() => {
                          setViewEvidenceUrl(maintFilePreview);
                          setViewEvidenceTitle(maintEvidenceName || 'Evidencia seleccionada');
                        }}
                        className="px-3 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1 shadow-sm cursor-pointer"
                        title="Ver vista previa de la evidencia cargada"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Ver</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Opcional: URL digital */}
                <div>
                  <label className="font-semibold text-slate-700 block mb-1 text-[11px]">
                    O enlace digital (Google Drive, OneDrive, Nube)
                  </label>
                  <input
                    type="url"
                    value={maintEvidenceUrl}
                    onChange={(e) => setMaintEvidenceUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full bg-white border border-teal-300 rounded-xl p-2 text-slate-800 text-xs"
                  />
                </div>

                {/* Notas de la evidencia */}
                <div>
                  <label className="font-semibold text-slate-700 block mb-1 text-[11px]">
                    Observaciones o Notas de la Evidencia (Opcional)
                  </label>
                  <input
                    type="text"
                    value={maintEvidenceNotes}
                    onChange={(e) => setMaintEvidenceNotes(e.target.value)}
                    placeholder="Ej. Precinto verificado, manómetro en rango verde, etiqueta de prueba hidrostática vigente..."
                    className="w-full bg-white border border-teal-300 rounded-xl p-2 text-slate-800 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowMaintModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-600/20 transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Check className="w-4 h-4" />
                <span>Guardar Mantenimiento con Evidencia</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Extra: Adjuntar Evidencia a Orden de Mantenimiento Existente */}
      {attachEvidenceOrderTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <form
            onSubmit={handleSaveQuickEvidence}
            className="bg-white border border-slate-300 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Paperclip className="w-4 h-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Adjuntar Evidencia • {attachEvidenceOrderTarget.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAttachEvidenceOrderTarget(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600 text-xs">
                Adjunta el certificado técnico, fotografía del trabajo o reporte para vincularlo a la orden <strong>{attachEvidenceOrderTarget.orderNumber}</strong> ({attachEvidenceOrderTarget.assetCode}).
              </p>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Tipo de Soporte</label>
                <select
                  value={quickEvidenceType}
                  onChange={(e) => setQuickEvidenceType(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800 font-medium"
                >
                  <option value="CERTIFICADO">Certificado de Mantenimiento / Recarga</option>
                  <option value="FOTO">Fotografía del Mantenimiento / Activo</option>
                  <option value="REPORTE_TECNICO">Informe o Reporte Técnico</option>
                  <option value="FACTURA">Factura / Orden de Servicio</option>
                  <option value="DOCUMENTO">Documento PDF</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Cargar Archivo o Foto</label>
                <label className="flex items-center justify-center gap-2 px-3 py-3 rounded-xl border border-dashed border-teal-400 bg-teal-50/40 hover:bg-teal-50 cursor-pointer transition-colors text-xs font-medium text-teal-800">
                  <Upload className="w-4 h-4 text-teal-600" />
                  <span>{quickEvidenceName ? `Archivo: ${quickEvidenceName}` : 'Seleccionar Archivo (JPG, PNG, PDF)...'}</span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => handleFileChange(e, true)}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">O Pegar URL de Evidencia</label>
                <input
                  type="url"
                  value={quickEvidenceUrl}
                  onChange={(e) => setQuickEvidenceUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Notas / Observaciones (Opcional)</label>
                <input
                  type="text"
                  value={quickEvidenceNotes}
                  onChange={(e) => setQuickEvidenceNotes(e.target.value)}
                  placeholder="Observación técnica de la evidencia..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setAttachEvidenceOrderTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md cursor-pointer"
              >
                Guardar Evidencia
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Extra: Visualizador de Evidencia */}
      {viewEvidenceUrl && (
        <div className="fixed inset-0 z-60 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-5 space-y-3 shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-900 truncate max-w-md">
                  {viewEvidenceTitle || 'Soporte de Mantenimiento'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewEvidenceUrl(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto flex items-center justify-center bg-slate-50 rounded-2xl p-2 min-h-[300px]">
              {viewEvidenceUrl.startsWith('data:image') || viewEvidenceUrl.endsWith('.jpg') || viewEvidenceUrl.endsWith('.png') || viewEvidenceUrl.endsWith('.jpeg') || viewEvidenceUrl.includes('images') ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={viewEvidenceUrl}
                  alt={viewEvidenceTitle}
                  className="max-h-[60vh] max-w-full object-contain rounded-xl shadow"
                />
              ) : (
                <div className="text-center p-6 space-y-3">
                  <FileText className="w-12 h-12 text-teal-600 mx-auto" />
                  <p className="text-xs text-slate-700 font-semibold">
                    Documento de Soporte Técnico Digital
                  </p>
                  <a
                    href={viewEvidenceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 transition-colors shadow"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Abrir Documento en Pestaña Nueva</span>
                  </a>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
              <span className="text-[11px] text-slate-500">
                Soporte certificado y archivado bajo Estándar 4.2.4
              </span>
              <button
                type="button"
                onClick={() => setViewEvidenceUrl(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 4: Registrar Nuevo Activo */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleAdd} className="bg-white border border-slate-300 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Box className="w-4 h-4 text-teal-600" />
                <span>Registrar Nuevo Activo Compartido</span>
              </h2>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Código Único *</label>
                  <input
                    type="text"
                    required
                    value={aCode}
                    onChange={(e) => setACode(e.target.value)}
                    placeholder="Ej: EXT-BOG-05 o MAQ-02"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 uppercase font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Categoría</label>
                  <select
                    value={aCategory}
                    onChange={(e) => setACategory(e.target.value as AssetCategory)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="EXTINGUISHER">Extintor contra Incendios</option>
                    <option value="FIRST_AID">Botiquín de Emergencia</option>
                    <option value="VEHICLE">Vehículo / Flota</option>
                    <option value="MACHINERY">Maquinaria / Equipo Industrial</option>
                    <option value="EQUIPMENT">Herramienta / Dispositivo</option>
                    <option value="ALARM">Alarma / Detección</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nombre Descriptivo *</label>
                <input
                  type="text"
                  required
                  value={aName}
                  onChange={(e) => setAName(e.target.value)}
                  placeholder="Ej: Extintor CO2 10 lbs Cuarto de Servidores..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Ubicación Específica</label>
                <input
                  type="text"
                  value={aLocation}
                  onChange={(e) => setALocation(e.target.value)}
                  placeholder="Ej: Pasillo segundo piso acceso a TI"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Sede</label>
                  <select
                    value={aSiteName}
                    onChange={(e) => setASiteName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    {organization.sites.map(s => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Estado Inicial</label>
                  <select
                    value={aStatus}
                    onChange={(e) => setAStatus(e.target.value as SharedAsset['status'])}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-semibold"
                  >
                    <option value="OPERATIVO">Operativo</option>
                    <option value="REVISION_PENDIENTE">En Revisión</option>
                    <option value="MANTENIMIENTO">En Mantenimiento</option>
                    <option value="BAJA">De Baja</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Próxima Inspección</label>
                  <input
                    type="date"
                    value={aNextInsp}
                    onChange={(e) => setANextInsp(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              {(aCategory === 'MACHINERY' || aCategory === 'EQUIPMENT') && (
                <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-2.5">
                  <div className="text-[11px] font-bold text-indigo-900 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Ficha Técnica para Checklist Específico de Maquinaria / Equipo</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-0.5 text-[10px]">Subtipo de Máquina / Equipo</label>
                      <input
                        type="text"
                        value={aMachinerySubtype}
                        onChange={(e) => setAMachinerySubtype(e.target.value)}
                        placeholder="Ej: Laminadora térmica / Dobladora de metal"
                        className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-0.5 text-[10px]">Fabricante / Marca</label>
                      <input
                        type="text"
                        value={aManufacturer}
                        onChange={(e) => setAManufacturer(e.target.value)}
                        placeholder="Ej: GBC / Trumpf / Polar"
                        className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-0.5 text-[10px]">Modelo</label>
                      <input
                        type="text"
                        value={aModel}
                        onChange={(e) => setAModel(e.target.value)}
                        placeholder="Ej: Catena 65 / TruBend 3100"
                        className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-0.5 text-[10px]">Serial / Placa</label>
                      <input
                        type="text"
                        value={aSerial}
                        onChange={(e) => setASerial(e.target.value)}
                        placeholder="Ej: SN-2025-881"
                        className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-0.5 text-[10px]">Función Operativa y Características Técnicas</label>
                    <input
                      type="text"
                      value={aOperationalFunction}
                      onChange={(e) => setAOperationalFunction(e.target.value)}
                      placeholder="Ej: Plastificado en caliente por rodillos térmicos / Plegado hidráulico de lámina..."
                      className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md cursor-pointer"
              >
                Registrar Activo
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Rótulo QR Imprimible para Activo */}
      {selectedAssetForQr && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white border border-slate-300 rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 no-print">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Rótulo QR Técnico del Activo</h3>
                  <p className="text-[11px] text-slate-500">
                    Imprime o descarga este código para adherirlo físicamente al equipo.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAssetForQr(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Physical Printable Label (id="printable-asset-qr-label") */}
            <div
              id="printable-asset-qr-label"
              className="bg-white border-2 border-slate-900 rounded-2xl p-4 sm:p-5 shadow-sm text-slate-900 text-center space-y-3 relative overflow-hidden"
            >
              {/* Header inside label */}
              <div className="border-b-2 border-slate-900 pb-2">
                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-700">
                  <span>{organization.name || 'MI ORGANIZACIÓN'}</span>
                  <span className="text-teal-800">CONTROL SG-SST / PESV</span>
                </div>
                {organization.logoUrl && (
                  <img
                    src={organization.logoUrl}
                    alt={organization.name}
                    className="h-7 max-w-[90px] object-contain mx-auto my-1"
                  />
                )}
                <p className="text-[9px] text-slate-600 font-semibold mt-0.5">
                  NIT: {organization.nit || 'Sin registrar'} • RÓTULO DE INSPECCIÓN TÉCNICA
                </p>
              </div>

              {/* Asset Badge & Identification */}
              <div className="space-y-1">
                <div className="inline-block bg-slate-950 text-white font-mono font-black text-sm px-3.5 py-1 rounded-md shadow-xs tracking-wider">
                  {selectedAssetForQr.code}
                </div>
                <h5 className="text-xs font-black text-slate-900 leading-tight">
                  {selectedAssetForQr.name}
                </h5>
                <p className="text-[10px] text-slate-600 font-medium">
                  {selectedAssetForQr.locationDetails} • {selectedAssetForQr.siteName}
                </p>
              </div>

              {/* QR Code Centerpiece */}
              <div className="flex justify-center py-1">
                <div className="p-2 bg-white border-2 border-slate-900 rounded-xl inline-block shadow-xs">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR Code ${selectedAssetForQr.code}`}
                      className="w-44 h-44 sm:w-48 sm:h-48 object-contain mx-auto"
                    />
                  ) : (
                    <div className="w-44 h-44 flex items-center justify-center text-slate-400">
                      <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
                    </div>
                  )}
                </div>
              </div>

              {/* Instructions */}
              <div className="bg-slate-100 rounded-lg p-2 text-[10px] text-slate-700 border border-slate-300 leading-snug">
                <p className="font-bold text-slate-900">INSTRUCCIÓN DE INSPECCIÓN EN CAMPO:</p>
                <p className="text-[9px] mt-0.5">
                  Escanee este código con la cámara de su celular para abrir la lista técnica oficial de este equipo y registrar su estado operativo en AGAE SOLUTIONS.
                </p>
              </div>

              {/* Legal Footer */}
              <div className="pt-1.5 border-t border-slate-300 text-[8.5px] text-slate-500 flex items-center justify-between font-semibold">
                <span>Res. 0312/19 Est. 4.2.4</span>
                <span>Dec. 1072/15 Art. 2.2.4.6.24</span>
                <span>Inspección Obligatoria</span>
              </div>
            </div>

            {/* Quick Actions (Screen only) */}
            <div className="space-y-2 no-print">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={handlePrintSticker}
                  className="w-full py-2.5 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold flex items-center justify-center gap-2 shadow-md shadow-teal-600/20 transition-all cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir Rótulo</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center gap-2 border border-slate-700 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar PNG</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={handleCopyQrLink}
                  className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                  <span>{copiedLink ? '¡Enlace Copiado!' : 'Copiar Enlace QR'}</span>
                </button>

                <a
                  href={qrInspectionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-teal-800 font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-center"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-teal-600" />
                  <span>Probar Inspección</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Escáner QR de Activos con Cámara / Búsqueda Rápida */}
      {showScannerModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-md w-full p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200 text-white">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-500/20 text-teal-400 border border-teal-500/30">
                  <Scan className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Escanear QR de Activo</h3>
                  <p className="text-[11px] text-slate-400">
                    Apunta la cámara al rótulo del activo o selecciona uno de la lista.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseScanner}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Camera Viewfinder */}
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-video border border-slate-800 flex items-center justify-center">
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                autoPlay
                playsInline
                muted
              />

              {/* Viewfinder Overlay Frame */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="w-44 h-44 border-2 border-dashed border-teal-400/80 rounded-2xl relative animate-pulse flex items-center justify-center">
                  <div className="absolute -top-1.5 -left-1.5 w-4 h-4 border-t-2 border-l-2 border-teal-400" />
                  <div className="absolute -top-1.5 -right-1.5 w-4 h-4 border-t-2 border-r-2 border-teal-400" />
                  <div className="absolute -bottom-1.5 -left-1.5 w-4 h-4 border-b-2 border-l-2 border-teal-400" />
                  <div className="absolute -bottom-1.5 -right-1.5 w-4 h-4 border-b-2 border-r-2 border-teal-400" />
                  <span className="text-[10px] text-teal-300 font-bold bg-slate-950/70 px-2 py-0.5 rounded backdrop-blur-xs">
                    Centrar Rótulo QR
                  </span>
                </div>
              </div>

              {cameraError && (
                <div className="absolute inset-0 bg-slate-950/90 p-4 flex flex-col items-center justify-center text-center text-xs">
                  <AlertTriangle className="w-6 h-6 text-amber-400 mb-2" />
                  <p className="text-slate-300 max-w-xs">{cameraError}</p>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="mt-3 px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs"
                  >
                    Reintentar Cámara
                  </button>
                </div>
              )}
            </div>

            {/* Quick Manual Code Selector / Lookup */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-bold">O selecciona el activo a inspeccionar:</span>
                <span className="text-[10px] text-teal-400">{assets.length} activos cargados</span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Filtrar por código (EXT-BOG-04) o nombre..."
                  value={scannerSearchCode}
                  onChange={(e) => setScannerSearchCode(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {assets
                  .filter(a =>
                    !scannerSearchCode ||
                    (a.code || '').toLowerCase().includes(scannerSearchCode.toLowerCase()) ||
                    (a.name || '').toLowerCase().includes(scannerSearchCode.toLowerCase()) ||
                    (a.locationDetails || '').toLowerCase().includes(scannerSearchCode.toLowerCase())
                  )
                  .map(asset => (
                    <div
                      key={asset.id}
                      onClick={() => handleSelectAssetForInspection(asset)}
                      className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700 hover:border-teal-500 flex items-center justify-between cursor-pointer transition-all group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 rounded-lg bg-slate-700 group-hover:bg-teal-500/20 text-slate-300 group-hover:text-teal-300 shrink-0">
                          {getCategoryIcon(asset.category)}
                        </div>
                        <div className="truncate">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-teal-300">{asset.code}</span>
                            <span className="text-xs text-slate-200 truncate">{asset.name}</span>
                          </div>
                          <p className="text-[10px] text-slate-400 truncate">{asset.locationDetails}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="px-2.5 py-1 rounded-lg bg-teal-600 group-hover:bg-teal-500 text-white font-bold text-[11px] shrink-0 flex items-center gap-1 shadow-sm"
                      >
                        <ClipboardCheck className="w-3 h-3" />
                        <span>Inspeccionar</span>
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Inspection Detail / Official Report Modal */}
      {selectedReportRecord && (
        <InspectionDetailReportModal
          isOpen={!!selectedReportRecord}
          onClose={() => setSelectedReportRecord(null)}
          record={selectedReportRecord}
          findings={findings}
        />
      )}

      {/* Modal: Cambiar Estado con Observación / Justificación Técnica */}
      {assetForStatusModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl border border-slate-200 text-xs animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Cambiar Estado del Activo</h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="font-mono text-xs text-teal-800 font-bold bg-teal-50 px-1.5 py-0.2 rounded border border-teal-200">
                      {assetForStatusModal.code}
                    </span>
                    <span className="text-[11px] text-slate-600 truncate max-w-[200px]">
                      {assetForStatusModal.name}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAssetForStatusModal(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="font-bold text-slate-700 block">
                Selecciona el nuevo estado para este activo:
              </label>

              <div className="grid grid-cols-2 gap-2">
                {/* OPERATIVO */}
                <button
                  type="button"
                  onClick={() => setModalNewStatus('OPERATIVO')}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${modalNewStatus === 'OPERATIVO'
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold ring-2 ring-emerald-500/20 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {modalNewStatus === 'OPERATIVO' && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                  </div>
                  <div>
                    <div className="font-bold text-xs">Operativo</div>
                    <div className="text-[10px] text-slate-500 font-normal">Condiciones óptimas</div>
                  </div>
                </button>

                {/* REVISION_PENDIENTE */}
                <button
                  type="button"
                  onClick={() => setModalNewStatus('REVISION_PENDIENTE')}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${modalNewStatus === 'REVISION_PENDIENTE'
                    ? 'bg-amber-50 border-amber-400 text-amber-950 font-bold ring-2 ring-amber-500/20 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    {modalNewStatus === 'REVISION_PENDIENTE' && <Check className="w-3.5 h-3.5 text-amber-600" />}
                  </div>
                  <div>
                    <div className="font-bold text-xs">En Revisión</div>
                    <div className="text-[10px] text-slate-500 font-normal">Revisión pendiente</div>
                  </div>
                </button>

                {/* MANTENIMIENTO */}
                <button
                  type="button"
                  onClick={() => setModalNewStatus('MANTENIMIENTO')}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${modalNewStatus === 'MANTENIMIENTO'
                    ? 'bg-rose-50 border-rose-400 text-rose-950 font-bold ring-2 ring-rose-500/20 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <Wrench className="w-4 h-4 text-rose-600" />
                    {modalNewStatus === 'MANTENIMIENTO' && <Check className="w-3.5 h-3.5 text-rose-600" />}
                  </div>
                  <div>
                    <div className="font-bold text-xs">En Mantenimiento</div>
                    <div className="text-[10px] text-slate-500 font-normal">En taller o recarga</div>
                  </div>
                </button>

                {/* BAJA */}
                <button
                  type="button"
                  onClick={() => setModalNewStatus('BAJA')}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${modalNewStatus === 'BAJA'
                    ? 'bg-slate-200 border-slate-400 text-slate-950 font-bold ring-2 ring-slate-500/20 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <Ban className="w-4 h-4 text-slate-600" />
                    {modalNewStatus === 'BAJA' && <Check className="w-3.5 h-3.5 text-slate-600" />}
                  </div>
                  <div>
                    <div className="font-bold text-xs">De Baja</div>
                    <div className="text-[10px] text-slate-500 font-normal">Retirado del servicio</div>
                  </div>
                </button>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Justificación / Observación técnica (Trazabilidad SG-SST):
                </label>
                <textarea
                  rows={3}
                  value={modalStatusReason}
                  onChange={(e) => setModalStatusReason(e.target.value)}
                  placeholder="Ej: Retirado temporalmente por pérdida de presión en manómetro para recarga con proveedor / Dado de baja por daño estructural según acta..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 text-xs focus:outline-none focus:border-teal-500 font-sans"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssetForStatusModal(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 font-bold text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  handleUpdateAssetStatus(assetForStatusModal.id, modalNewStatus, assetForStatusModal.code, modalStatusReason);
                  setAssetForStatusModal(null);
                }}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
              >
                Guardar Estado del Activo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Constructor y Aprobador de Checklist Específico Inteligente (Est. 4.2.4 / 4.2.5) */}
      {checklistBuilderAsset && (
        <SmartAssetChecklistModal
          asset={checklistBuilderAsset}
          initialTemplate={resolveAssetChecklistState(
            checklistBuilderAsset,
            preventionControlsGlobalState.equipmentCards
          )}
          hazards={hazardsGlobalState.hazards}
          equipmentCards={preventionControlsGlobalState.equipmentCards}
          workers={workers}
          defaultProfessionalName={defaultSstLeader || 'Ing. Carlos Mendoza (Líder SG-SST)'}
          onClose={() => setChecklistBuilderAsset(null)}
          onSavedAndApproved={(updatedTemplate, updatedAssetMeta, proceedToInspection) => {
            const targetAsset = checklistBuilderAsset;
            if (updatedAssetMeta) {
              updateAsset(targetAsset.id, {
                meta: {
                  ...(targetAsset.meta || {}),
                  ...updatedAssetMeta
                }
              });
            }
            setChecklistRefreshTick(t => t + 1);
            setChecklistBuilderAsset(null);
            showNotification(
              `✓ Checklist específico de ${targetAsset.name} (${targetAsset.code}) guardado en versión v${updatedTemplate.currentVersion} (${updatedTemplate.approvalStatus === 'APROBADO_VIGENTE' ? 'Aprobado Vigente' : 'Borrador'
              }).`,
              'success'
            );
            if (proceedToInspection && updatedTemplate.approvalStatus === 'APROBADO_VIGENTE') {
              const refreshedAsset: SharedAsset = updatedAssetMeta
                ? { ...targetAsset, meta: { ...(targetAsset.meta || {}), ...updatedAssetMeta } }
                : targetAsset;
              openInspectionWizard(refreshedAsset, updatedTemplate);
            }
          }}
        />
      )}

      {/* Dedicated Print Styles for Asset Sticker Label */}
      <style jsx global>{`
        @media print {
          body.printing-asset-label * {
            visibility: hidden !important;
          }
          body.printing-asset-label #printable-asset-qr-label,
          body.printing-asset-label #printable-asset-qr-label * {
            visibility: visible !important;
          }
          body.printing-asset-label #printable-asset-qr-label {
            position: fixed !important;
            left: 50% !important;
            top: 50% !important;
            transform: translate(-50%, -50%) !important;
            width: 105mm !important;
            max-width: 105mm !important;
            margin: 0 !important;
            padding: 10mm !important;
            border: 2px solid #000 !important;
            border-radius: 6mm !important;
            background: #fff !important;
            color: #000 !important;
            box-shadow: none !important;
            page-break-inside: avoid !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};

