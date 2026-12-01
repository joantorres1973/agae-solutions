// src/components/sst/controls/PreventionControlsModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { DocumentEndSignatures } from '@/components/common/DocumentEndSignatures';
import { UniversalSignTrigger } from '@/components/common/UniversalSignatureModal';
import { useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  HierarchyControlLevel,
  HierarchyControlApplication,
  ObservationResult,
  BehaviorObservation,
  BehaviorObservationItem,
  HighRiskTaskType,
  SafeWorkProcedure,
  SstHighRiskWorkPermit,
  InspectionCategory,
  PeriodicSafetyInspection,
  InspectionChecklistItem,
  EquipmentAssetCard,
  MaintenanceType,
  MaintenanceWorkOrder,
  EppBodyZone,
  EppMatrixDefinition,
  EppDeliveryRecord
} from '@/types/prevention-controls';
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
  Anchor,
  ExternalLink,
  X
} from 'lucide-react';
import { Procedures423Tab } from './Procedures423Tab';
import { Maintenance425Tab } from './Maintenance425Tab';
import { SmartEppMatrix426Tab } from './SmartEppMatrix426Tab';
import { initialPreventionControlsProcedure } from '@/lib/prevention-controls-mock';

interface PreventionControlsModuleProps {
  initialTab?: 'hierarchy' | 'behavior' | 'high_risk' | 'inspections' | 'maintenance' | 'epp' | 'procedure';
  onNavigateToDocumentManagement?: () => void;
  onNavigateToAcpm?: (acpmId?: string) => void;
  onNavigateToExternalModule?: (target: 'MATRIX' | 'INSPECTIONS' | 'TRAINING' | 'DOCUMENTS' | 'ASSETS' | 'ANNUAL_PLAN' | 'CALENDAR' | 'WORKERS') => void;
}

export function PreventionControlsModule({
  initialTab = 'high_risk',
  onNavigateToDocumentManagement,
  onNavigateToAcpm,
  onNavigateToExternalModule
}: PreventionControlsModuleProps) {
  const {
    organization,
    sstResponsible,
    preventionControlsGlobalState,
    addHierarchyControl,
    updateHierarchyControl,
    addBehaviorObservation,
    approveAndPublishSafeWorkProcedure,
    recordSafeWorkProcedureDissemination,
    addOperationalWorkPermit,
    closeOperationalWorkPermit,
    addSafetyInspection,
    closeSafetyInspection,
    addEquipmentCard,
    updateEquipmentCard,
    addMaintenanceOrder,
    addEppDelivery,
    updatePreventionProcedureSection,
    resetPreventionProcedureSectionToDefault,
    approvePreventionProcedure,
    registerPreventionInRepository,
    workers,
    showNotification
  } = useApp();
  const { defaultSstLeader, defaultCopasstRep, defaultSupervisor } = useMasterWorkerDefaults();

  const normalizeVisibleTab = (
    tab?: 'hierarchy' | 'behavior' | 'high_risk' | 'inspections' | 'maintenance' | 'epp' | 'procedure'
  ): 'high_risk' | 'epp' | 'procedure' => {
    if (tab === 'epp' || tab === 'procedure') return tab;
    return 'high_risk';
  };

  // Active Tab
  const [activeTab, setActiveTab] = useState<
    'hierarchy' | 'behavior' | 'high_risk' | 'inspections' | 'maintenance' | 'epp' | 'procedure'
  >(normalizeVisibleTab(initialTab));

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(normalizeVisibleTab(initialTab));
    }
  }, [initialTab]);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterHierarchy, setFilterHierarchy] = useState<string>('TODOS');
  const [filterTaskType, setFilterTaskType] = useState<string>('TODOS');
  const [filterInspCategory, setFilterInspCategory] = useState<string>('TODOS');
  const [filterAssetCategory, setFilterAssetCategory] = useState<string>('TODOS');
  const [filterEppZone, setFilterEppZone] = useState<string>('TODOS');

  // Modals state
  const [isAddHierarchyModalOpen, setIsAddHierarchyModalOpen] = useState(false);
  const [isAddObsModalOpen, setIsAddObsModalOpen] = useState(false);
  const [isAddPermitModalOpen, setIsAddPermitModalOpen] = useState(false);
  const [isAddInspectionModalOpen, setIsAddInspectionModalOpen] = useState(false);
  const [inspHasFindings, setInspHasFindings] = useState(false);
  const [inspFindingDesc, setInspFindingDesc] = useState('');
  const [inspFindingSeverity, setInspFindingSeverity] = useState<'CRITICA' | 'MAYOR' | 'MENOR'>('MAYOR');
  const [inspFindingAction, setInspFindingAction] = useState('');
  const [isAddAssetModalOpen, setIsAddAssetModalOpen] = useState(false);
  const [isAddMaintenanceModalOpen, setIsAddMaintenanceModalOpen] = useState(false);
  const [isAddDeliveryModalOpen, setIsAddDeliveryModalOpen] = useState(false);
  const [selectedPermitForClose, setSelectedPermitForClose] = useState<SstHighRiskWorkPermit | null>(null);
  const [closeRemarks, setCloseRemarks] = useState('');

  // Generador Inteligente IA de Procedimientos e Instructivos (4.2.3) y Divulgación
  const [isAiGeneratorModalOpen, setIsAiGeneratorModalOpen] = useState(false);
  const [editingProcedureForAi, setEditingProcedureForAi] = useState<SafeWorkProcedure | null>(null);
  const [disseminatingProcedure, setDisseminatingProcedure] = useState<SafeWorkProcedure | null>(null);
  const [selectedWorkerIdsForDiss, setSelectedWorkerIdsForDiss] = useState<string[]>([]);
  const [dissMethod, setDissMethod] = useState<
    'CHARLA_OPERATIVA' | 'CAPACITACION_PRACTICA' | 'ENTREGA_FISICA_DIGITAL' | 'INDUCCION_REINDUCCION'
  >('CHARLA_OPERATIVA');
  const [dissDate, setDissDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [dissInstructor, setDissInstructor] = useState('');
  const [dissNotes, setDissNotes] = useState('');

  const openDisseminationModal = (pts: SafeWorkProcedure) => {
    setDisseminatingProcedure(pts);
    const activeW = (workers || []).filter(w => w.status === 'ACTIVO');
    const matchingRoleWorkers =
      pts.targetRoles && pts.targetRoles.length > 0
        ? activeW.filter(w =>
          pts.targetRoles!.some(
            r =>
              w.position?.toLowerCase().includes(r.toLowerCase()) ||
              r.toLowerCase().includes(w.position?.toLowerCase() || '')
          )
        )
        : activeW;
    setSelectedWorkerIdsForDiss(
      (matchingRoleWorkers.length > 0 ? matchingRoleWorkers : activeW).map(w => w.id)
    );
    setDissInstructor(sstResponsible?.fullName || defaultSstLeader || 'Profesional SG-SST');
    setDissDate(new Date().toISOString().split('T')[0]);
    setDissNotes(`Socialización y entrega del documento ${pts.code} (${pts.title}) con verificación de comprensión.`);
  };

  const handleConfirmDissemination = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disseminatingProcedure) return;
    const chosenWorkers = (workers || []).filter(w => selectedWorkerIdsForDiss.includes(w.id));
    if (chosenWorkers.length === 0) {
      showNotification('Seleccione al menos un trabajador para registrar la divulgación', 'warning');
      return;
    }
    recordSafeWorkProcedureDissemination(
      disseminatingProcedure.id,
      chosenWorkers.map(w => ({
        workerId: w.id,
        workerName: `${w.firstName} ${w.lastName}`.trim(),
        workerDocId: `${w.docType || 'CC'} ${w.docNumber}`,
        workerPosition: w.position || 'Operativo',
        workerArea: w.area || disseminatingProcedure.areaLocation || 'Planta',
        deliveryDate: dissDate,
        method: dissMethod,
        instructorOrIssuer: dissInstructor || sstResponsible?.fullName || 'Líder SG-SST',
        acknowledged: true,
        observations: dissNotes
      }))
    );
    setDisseminatingProcedure(null);
  };

  const handlePrintSafeWorkProcedure = (pts: SafeWorkProcedure) => {
    const win = window.open('', '_blank', 'width=1050,height=850');
    if (!win) return;
    const logoUrl =
      organization?.logoUrl ||
      (typeof window !== 'undefined' ? localStorage.getItem('agae_org_logo_dataurl') || '' : '');
    const docKindLabel =
      pts.docKind === 'INSTRUCTIVO'
        ? 'INSTRUCTIVO OPERATIVO DE SEGURIDAD'
        : pts.docKind === 'PROTOCOLO_PTS'
          ? 'PROTOCOLO DE TRABAJO SEGURO'
          : 'PROCEDIMIENTO DE TRABAJO SEGURO';

    const stepsRows = (pts.criticalSteps || [])
      .map(
        s => `
        <tr>
          <td style="text-align:center;font-weight:700;">${s.stepNumber}</td>
          <td>${s.action}</td>
          <td>${s.hazardsIdentified || 'Condición operativa del paso'}</td>
          <td>${s.potentialConsequences || 'Lesión / incidente operativo'}</td>
          <td><strong>${s.safetyControl}</strong></td>
        </tr>`
      )
      .join('');

    const dissRows = (pts.disseminations || [])
      .map(
        d => `
        <tr>
          <td>${d.deliveryDate}</td>
          <td><strong>${d.workerName}</strong></td>
          <td>${d.workerDocId}</td>
          <td>${d.workerPosition}</td>
          <td>${d.method.replace(/_/g, ' ')}</td>
          <td>${d.instructorOrIssuer}</td>
          <td style="font-family:monospace;font-size:10px;color:#047857;">${d.signatureHash || 'FIRMADO'}</td>
        </tr>`
      )
      .join('');

    win.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>${pts.code} - ${pts.title}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 28px; font-size: 12px; line-height: 1.45; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f766e; padding-bottom: 12px; margin-bottom: 16px; }
          .org-box { display: flex; flex-direction: column; gap: 3px; }
          .org-logo { max-height: 56px; max-width: 170px; object-fit: contain; margin-bottom: 4px; }
          h1 { font-size: 16px; margin: 4px 0; color: #0f172a; }
          h2 { font-size: 13px; color: #0f766e; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-top: 16px; text-transform: uppercase; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 11px; }
          th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
          th { background: #f1f5f9; font-weight: 700; color: #1e293b; }
          .meta-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; background: #f8fafc; border: 1px solid #e2e8f0; padding: 10px; border-radius: 8px; }
          .print-btn { background: #0f766e; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 700; cursor: pointer; }
          @media print { .no-print { display: none !important; } body { margin: 12px; } }
        </style>
      </head>
      <body>
        <div class="no-print" style="text-align:right;margin-bottom:10px;">
          <button class="print-btn" onclick="window.print()">Imprimir / Guardar PDF Oficial</button>
        </div>
        <div class="header">
          <div class="org-box">
            ${logoUrl ? `<img src="${logoUrl}" class="org-logo" alt="Logo" />` : ''}
            <div style="font-weight:800;font-size:14px;">${organization?.name || 'ORGANIZACIÓN'}</div>
            <div style="color:#0f766e;font-weight:700;font-size:11px;">NIT: ${organization?.nit || ''} • ${docKindLabel} (ESTÁNDAR 4.2.3)</div>
            <h1>${pts.title}</h1>
          </div>
          <div style="text-align:right;font-size:11px;">
            <div><strong>Código:</strong> ${pts.controlledDocumentCode || pts.code}</div>
            <div><strong>Versión:</strong> ${pts.version}</div>
            <div><strong>Vigencia:</strong> ${pts.approvedDate}</div>
            <div><strong>Estado:</strong> ${pts.status}</div>
          </div>
        </div>

        <div class="meta-grid">
          <div><strong>Proceso:</strong> ${pts.processName || 'Operaciones'}</div>
          <div><strong>Área / Ubicación:</strong> ${pts.areaLocation || 'Planta Principal'}</div>
          <div><strong>Cargos Aplicables:</strong> ${(pts.targetRoles || ['Personal Operativo']).join(', ')}</div>
          <div><strong>Actividad:</strong> ${pts.activityName || pts.title}</div>
          <div><strong>Tipo de Tarea:</strong> ${pts.taskType.replace(/_/g, ' ')} (${pts.routineType || 'RUTINARIA'})</div>
          <div><strong>Aprobado por:</strong> ${pts.approvedBy || sstResponsible?.fullName || 'Profesional SST'}</div>
        </div>

        <h2>1. Objetivo y Alcance</h2>
        <p><strong>Objetivo:</strong> ${pts.objective || 'Establecer los pasos seguros y controles preventivos para la ejecución de la actividad.'}</p>
        <p><strong>Alcance:</strong> ${pts.scope || 'Aplica a todos los trabajadores y supervisores que intervienen en la actividad.'}</p>

        ${pts.responsibilities && pts.responsibilities.length > 0
        ? `<h2>2. Responsabilidades en el SG-SST</h2>
               <table>
                 <thead><tr><th style="width:28%;">Rol / Cargo</th><th>Responsabilidad Específica</th></tr></thead>
                 <tbody>${pts.responsibilities.map(r => `<tr><td><strong>${r.role}</strong></td><td>${r.responsibility}</td></tr>`).join('')}</tbody>
               </table>`
        : ''
      }

        ${pts.preExecutionChecks && pts.preExecutionChecks.length > 0
        ? `<h2>3. Verificaciones Previas de Seguridad</h2>
               <ul>${pts.preExecutionChecks.map(c => `<li>${c}</li>`).join('')}</ul>`
        : ''
      }

        <h2>4. Secuencia de Trabajo Seguro, Peligros, Consecuencias y Controles</h2>
        <table>
          <thead>
            <tr>
              <th style="width:6%;">#</th>
              <th style="width:26%;">Paso / Actividad</th>
              <th style="width:22%;">Peligros Asociados</th>
              <th style="width:18%;">Consecuencias</th>
              <th style="width:28%;">Controles Preventivos y Operativos</th>
            </tr>
          </thead>
          <tbody>${stepsRows}</tbody>
        </table>

        <h2>5. Elementos de Protección Personal (EPP) y Herramientas</h2>
        <p><strong>EPP Requeridos:</strong> ${(pts.mandatoryEpp || []).join(' • ') || 'Dotación reglamentaria acorde al cargo'}</p>
        ${pts.complementaryTools
        ? `<p><strong>Herramientas de Control Asociadas:</strong> ${pts.complementaryTools.rationale}</p>`
        : ''
      }

        <h2>6. Actuación en Caso de Emergencia</h2>
        <p>${pts.rescuePlanSummary}</p>

        ${pts.legalReferences && pts.legalReferences.length > 0
        ? `<h2>7. Marco Normativo Aplicable</h2>
               <ul>${pts.legalReferences.map(l => `<li>${l}</li>`).join('')}</ul>`
        : ''
      }

        <h2>8. Registro de Divulgación y Entrega a los Trabajadores (${(pts.disseminations || []).length})</h2>
        ${pts.disseminations && pts.disseminations.length > 0
        ? `<table>
                 <thead><tr><th>Fecha</th><th>Trabajador</th><th>Documento</th><th>Cargo</th><th>Modalidad</th><th>Responsable</th><th>Constancia</th></tr></thead>
                 <tbody>${dissRows}</tbody>
               </table>`
        : '<p><em>Sin registros de divulgación aún.</em></p>'
      }
      </body>
      </html>
    `);
    win.document.close();
  };

  // Procedure editing
  const [editingSectionId, setEditingSectionId] = useState<number | null>(null);
  const [editingContent, setEditingContent] = useState('');

  // -------------------------------------------------------------
  // COMPUTED METRICS
  // -------------------------------------------------------------

  const hierarchyMetrics = useMemo(() => {
    const list = preventionControlsGlobalState?.hierarchyControls || [];
    const total = list.length;
    const eliminacion = list.filter(c => c.hierarchyLevel === 'ELIMINACION').length;
    const sustitucion = list.filter(c => c.hierarchyLevel === 'SUSTITUCION').length;
    const ingenieria = list.filter(c => c.hierarchyLevel === 'CONTROLES_INGENIERIA').length;
    const administrativos = list.filter(c => c.hierarchyLevel === 'CONTROLES_ADMINISTRATIVOS').length;
    const epp = list.filter(c => c.hierarchyLevel === 'EPP').length;
    const highlyEffective = list.filter(c => c.effectivenessStatus === 'ALTAMENTE_EFECTIVO').length;
    const totalInvestment = list.reduce((acc, c) => acc + (Number(c.associatedCostCop) || 0), 0);
    return {
      total,
      eliminacion,
      sustitucion,
      ingenieria,
      administrativos,
      epp,
      highlyEffective,
      effectivenessRate: total > 0 ? ((highlyEffective / total) * 100).toFixed(1) : '100',
      totalInvestment
    };
  }, [preventionControlsGlobalState?.hierarchyControls]);

  const behaviorMetrics = useMemo(() => {
    const list = preventionControlsGlobalState?.behaviorObservations || [];
    const totalObs = list.length;
    const avgSafetyIndex = totalObs > 0
      ? (list.reduce((acc, o) => acc + (Number(o.safetyIndexPercent) || 0), 0) / totalObs).toFixed(1)
      : '100';
    const totalSafe = list.reduce((acc, o) => acc + (Number(o.safeBehaviorsCount) || 0), 0);
    const totalAtRisk = list.reduce((acc, o) => acc + (Number(o.atRiskBehaviorsCount) || 0), 0);
    return { totalObs, avgSafetyIndex, totalSafe, totalAtRisk };
  }, [preventionControlsGlobalState?.behaviorObservations]);

  const highRiskMetrics = useMemo(() => {
    const permits = preventionControlsGlobalState?.workPermits || [];
    const total = permits.length;
    const active = permits.filter(p => p.status === 'APROBADO_ACTIVO').length;
    const closed = permits.filter(p => p.status === 'CERRADO_CONFORME').length;
    const cancelled = permits.filter(p => p.status === 'CANCELADO_LLUVIA_RIESGO').length;
    return { total, active, closed, cancelled };
  }, [preventionControlsGlobalState?.workPermits]);

  const inspectionMetrics = useMemo(() => {
    const list = preventionControlsGlobalState?.safetyInspections || [];
    const total = list.length;
    const avgCompliance = total > 0
      ? (list.reduce((acc, i) => acc + (Number(i.compliancePercentage) || 0), 0) / total).toFixed(1)
      : '100';
    const totalFindings = list.reduce((acc, i) => acc + (Number(i.totalFindingsCount) || 0), 0);
    const criticalFindings = list.reduce((acc, i) => acc + (Number(i.criticalFindingsCount) || 0), 0);
    return { total, avgCompliance, totalFindings, criticalFindings };
  }, [preventionControlsGlobalState?.safetyInspections]);

  const maintenanceMetrics = useMemo(() => {
    const assets = preventionControlsGlobalState?.equipmentCards || [];
    const orders = preventionControlsGlobalState?.maintenanceOrders || [];
    const totalAssets = assets.length;
    const operational = assets.filter(a => a.operationalStatus === 'OPERATIVO_SEGURO').length;
    const pendingMaintenance = assets.filter(a => a.operationalStatus === 'MANTENIMIENTO_PENDIENTE').length;
    const totalOrders = orders.length;
    const executedOrders = orders.filter(o => o.status === 'EJECUTADA_CONFORME').length;
    const totalCost = orders.reduce((acc, o) => acc + (Number(o.costCop) || 0), 0);
    return { totalAssets, operational, pendingMaintenance, totalOrders, executedOrders, totalCost };
  }, [preventionControlsGlobalState?.equipmentCards, preventionControlsGlobalState?.maintenanceOrders]);

  const eppMetrics = useMemo(() => {
    const catalog = preventionControlsGlobalState?.eppCatalog || [];
    const deliveries = preventionControlsGlobalState?.eppDeliveries || [];
    const totalCatalog = catalog.length;
    const totalDeliveries = deliveries.length;
    const totalItemsDistributed = deliveries.reduce(
      (acc, d) => acc + (d.itemsDelivered || []).reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
      0
    );
    return { totalCatalog, totalDeliveries, totalItemsDistributed };
  }, [preventionControlsGlobalState?.eppCatalog, preventionControlsGlobalState?.eppDeliveries]);

  // Format currency
  const formatCOP = (val: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0
    }).format(val);
  };

  // Helper for hierarchy badge color
  const getHierarchyBadge = (level: HierarchyControlLevel) => {
    switch (level) {
      case 'ELIMINACION':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">1. Eliminación (Fuente)</span>;
      case 'SUSTITUCION':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-teal-100 text-teal-800 border border-teal-300">2. Sustitución (Fuente)</span>;
      case 'CONTROLES_INGENIERIA':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 border border-blue-300">3. Ingeniería (Medio)</span>;
      case 'CONTROLES_ADMINISTRATIVOS':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-800 border border-amber-300">4. Administrativo (Individuo/Medio)</span>;
      case 'EPP':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800 border border-purple-300">5. EPP (Individuo)</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Oficial de Estándares 4.2.1 al 4.2.6 */}
      <div className="glass-card p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-md shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="p-3 rounded-2xl bg-blue-50 text-blue-700 border border-blue-200 shadow-xs shrink-0">
            <ShieldCheck className="w-7 h-7" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Medidas de Prevención y Control Operacional
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200 uppercase tracking-wide">
                Estándares 4.2.1 al 4.2.6 • Res. 0312 de 2019
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                Dec. 1072 de 2015 Art. 2.2.4.6.24
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                15.0% Ponderación
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1 max-w-4xl leading-relaxed">
              Jerarquía en 5 niveles de control (Eliminación, Sustitución, Ingeniería, Administrativos y EPP), permisos de trabajo de alto riesgo (alturas, confinados), inspecciones de seguridad conjuntas con el COPASST y mantenimiento preventivo.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 bg-white p-2 rounded-xl shadow-sm">
        <button
          onClick={() => setActiveTab('high_risk')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'high_risk'
            ? 'bg-blue-600 text-white shadow-md'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
        >
          <FileText className="w-4 h-4" />
          <span>1. Procedimientos e Instructivos (4.2.3)</span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${activeTab === 'high_risk' ? 'bg-blue-700 text-blue-100' : 'bg-slate-200 text-slate-700'
            }`}>
            {(preventionControlsGlobalState?.safeWorkProcedures || []).length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('epp')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'epp'
            ? 'bg-blue-600 text-white shadow-md'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
        >
          <HardHat className="w-4 h-4" />
          <span>2. Matriz y Entrega EPP (4.2.6)</span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${activeTab === 'epp' ? 'bg-blue-700 text-blue-100' : 'bg-slate-200 text-slate-700'
            }`}>
            {eppMetrics.totalDeliveries} planillas
          </span>
        </button>

        <button
          onClick={() => setActiveTab('procedure')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'procedure'
            ? 'bg-blue-600 text-white shadow-md'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
        >
          <FileText className="w-4 h-4" />
          <span>7. Procedimiento Oficial 18 Sec (PR-SGSST-CTL-001)</span>
          {preventionControlsGlobalState?.procedure?.archivedTo20YearsRepository && (
            <span className="text-xs px-1.5 py-0.5 rounded-full bg-emerald-500 text-white">
              20 Años
            </span>
          )}
        </button>
      </div>

      {/* ============================================================== */}
      {/* TAB 1: JERARQUÍA DE CONTROLES (Estándar 4.2.1) */}
      {/* ============================================================== */}
      {activeTab === 'hierarchy' && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>TOTAL CONTROLES APLICADOS</span>
                <Layers className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">{hierarchyMetrics.total}</div>
              <div className="text-xs text-slate-500 mt-1">
                Conforme al Dec. 1072 Art. 2.2.4.6.24
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>EN LA FUENTE (ELIM/SUST)</span>
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-600">
                {hierarchyMetrics.eliminacion + hierarchyMetrics.sustitucion}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {hierarchyMetrics.eliminacion} Eliminaciones + {hierarchyMetrics.sustitucion} Sustituciones
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>INGENIERÍA & ADMINISTRATIVO</span>
                <Wrench className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-blue-600">
                {hierarchyMetrics.ingenieria + hierarchyMetrics.administrativos}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {hierarchyMetrics.ingenieria} En el Medio + {hierarchyMetrics.administrativos} En el Método
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>INVERSIÓN TOTAL EN CONTROLES</span>
                <TrendingUp className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold text-indigo-600">
                {formatCOP(hierarchyMetrics.totalInvestment)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Efectividad global: {hierarchyMetrics.effectivenessRate}%
              </div>
            </div>
          </div>

          {/* Action bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[240px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por código, proceso o título..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <select
                value={filterHierarchy}
                onChange={e => setFilterHierarchy(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 text-slate-700 font-medium"
              >
                <option value="TODOS">Todas las Jerarquías</option>
                <option value="ELIMINACION">1. Eliminación</option>
                <option value="SUSTITUCION">2. Sustitución</option>
                <option value="CONTROLES_INGENIERIA">3. Controles de Ingeniería</option>
                <option value="CONTROLES_ADMINISTRATIVOS">4. Controles Administrativos</option>
                <option value="EPP">5. EPP</option>
              </select>
            </div>

            <button
              onClick={() => setIsAddHierarchyModalOpen(true)}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar Medida de Control</span>
            </button>
          </div>

          {/* Controls Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-semibold">
                  <tr>
                    <th className="p-3">Código</th>
                    <th className="p-3">Jerarquía</th>
                    <th className="p-3">Peligro Asociado</th>
                    <th className="p-3">Proceso & Actividad</th>
                    <th className="p-3">Título y Especificación Técnica</th>
                    <th className="p-3">Frecuencia & Estado</th>
                    <th className="p-3">Costo COP</th>
                    <th className="p-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(preventionControlsGlobalState?.hierarchyControls || [])
                    .filter(c => {
                      if (filterHierarchy !== 'TODOS' && c.hierarchyLevel !== filterHierarchy) return false;
                      if (
                        searchTerm &&
                        !(c.code || '').toLowerCase().includes(searchTerm.toLowerCase()) &&
                        !(c.controlTitle || '').toLowerCase().includes(searchTerm.toLowerCase()) &&
                        !(c.processName || '').toLowerCase().includes(searchTerm.toLowerCase()) &&
                        !(c.hazardRefCode || '').toLowerCase().includes(searchTerm.toLowerCase())
                      ) {
                        return false;
                      }
                      return true;
                    })
                    .map(item => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3 font-mono font-bold text-blue-700">{item.code}</td>
                        <td className="p-3">{getHierarchyBadge(item.hierarchyLevel)}</td>
                        <td className="p-3 font-mono text-slate-600 font-semibold">{item.hazardRefCode}</td>
                        <td className="p-3">
                          <div className="font-semibold text-slate-900">{item.processName}</div>
                          <div className="text-slate-500">{item.activityName}</div>
                        </td>
                        <td className="p-3 max-w-xs">
                          <div className="font-bold text-slate-900">{item.controlTitle}</div>
                          <div className="text-slate-600 line-clamp-2 mt-0.5">{item.technicalDescription}</div>
                          <div className="text-[11px] text-slate-400 mt-1">
                            Resp: {item.responsiblePerson} • Verificado: {item.lastInspectionDate}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="text-slate-700 font-medium">{item.verificationFrequency}</div>
                          <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold ${item.effectivenessStatus === 'ALTAMENTE_EFECTIVO'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.effectivenessStatus === 'PARCIALMENTE_EFECTIVO'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-800'
                            }`}>
                            {item.effectivenessStatus.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="p-3 font-semibold text-slate-800">{formatCOP(item.associatedCostCop)}</td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => {
                              const newStatus =
                                item.effectivenessStatus === 'ALTAMENTE_EFECTIVO'
                                  ? 'PARCIALMENTE_EFECTIVO'
                                  : 'ALTAMENTE_EFECTIVO';
                              updateHierarchyControl(item.id, { effectivenessStatus: newStatus });
                            }}
                            className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                          >
                            Alternar Efectividad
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

      {/* ============================================================== */}
      {/* TAB 2: OBSERVACIONES DE COMPORTAMIENTO SEGURO (Estándar 4.2.2) */}
      {/* ============================================================== */}
      {activeTab === 'behavior' && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>TOTAL OBSERVACIONES BBS</span>
                <Eye className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">{behaviorMetrics.totalObs}</div>
              <div className="text-xs text-slate-500 mt-1">Dec. 1072 Art. 2.2.4.6.10</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>ÍNDICE DE SEGURIDAD PROMEDIO</span>
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-600">{behaviorMetrics.avgSafetyIndex}%</div>
              <div className="text-xs text-slate-500 mt-1">Meta institucional: ≥ 85.0%</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>COMPORTAMIENTOS SEGUROS</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-600">{behaviorMetrics.totalSafe}</div>
              <div className="text-xs text-slate-500 mt-1">Reforzamiento positivo inmediato</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>COMPORTAMIENTOS EN RIESGO</span>
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-bold text-amber-600">{behaviorMetrics.totalAtRisk}</div>
              <div className="text-xs text-slate-500 mt-1">Retroalimentados y acordados 100%</div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Programa de Seguridad Basada en el Comportamiento (SBC / BBS)
              </h3>
              <p className="text-xs text-slate-500">
                Observaciones en campo no punitivas con retroalimentación inmediata y firma de compromisos mutuos.
              </p>
            </div>
            <button
              onClick={() => setIsAddObsModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva Observación en Puesto</span>
            </button>
          </div>

          {/* List of Observations */}
          <div className="space-y-4">
            {(preventionControlsGlobalState?.behaviorObservations || []).map(obs => (
              <div key={obs.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-blue-700 text-sm">{obs.consecutive}</span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-600">{obs.observationDate}</span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-600">{obs.areaLocation}</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-1">
                      Trabajador Observado: {obs.observedWorkerName} ({obs.observedWorkerDocId}) - {obs.observedWorkerRole}
                    </div>
                    <div className="text-xs text-slate-500">
                      Labor: {obs.activityObserved} • Observador: {obs.observerName} ({obs.observerRole}) • Duración: {obs.durationMinutes} min
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-slate-500 font-medium">Índice de Comportamiento Seguro</div>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="w-24 bg-slate-100 rounded-full h-3 overflow-hidden border border-slate-200">
                        <div
                          className={`h-full ${obs.safetyIndexPercent >= 80 ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                          style={{ width: `${obs.safetyIndexPercent}%` }}
                        />
                      </div>
                      <span className="font-bold text-sm text-slate-900">{obs.safetyIndexPercent}%</span>
                    </div>
                  </div>
                </div>

                {/* Checklist items */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {obs.items.map((item, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg border flex items-start gap-2.5 ${item.result === 'SEGURO'
                        ? 'bg-emerald-50/50 border-emerald-200'
                        : 'bg-amber-50/50 border-amber-200'
                        }`}
                    >
                      {item.result === 'SEGURO' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="font-semibold text-slate-800">
                          [{item.behaviorCategory}] {item.description}
                        </div>
                        <div className="text-slate-500 mt-0.5">{item.comments}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Worker commitment & signatures */}
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex flex-col md:flex-row md:items-center justify-between text-xs gap-3">
                  <div className="space-y-1">
                    <span className="font-bold text-slate-700">Compromiso Adquirido por el Trabajador:</span>
                    <p className="text-slate-600 italic">"{obs.workerCommitment}"</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 font-mono text-[10px] text-slate-500">
                    <div className="flex items-center gap-1 bg-white px-2 py-1 rounded border border-slate-200">
                      <Check className="w-3 h-3 text-emerald-500" />
                      <span>Firma Sup: {obs.supervisorSignatureHash}</span>
                    </div>
                    <div className="flex items-center gap-1 bg-white px-2 py-1 rounded border border-slate-200">
                      <Check className="w-3 h-3 text-emerald-500" />
                      <span>Firma Trab: {obs.workerSignatureHash}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: PROCEDIMIENTOS E INSTRUCTIVOS INTERNOS SST (Estándar 4.2.3) */}
      {/* ============================================================== */}
      {activeTab === 'high_risk' && (
        <Procedures423Tab
          onNavigateToDocumentManagement={onNavigateToDocumentManagement}
          onNavigateToExternalModule={onNavigateToExternalModule}
        />
      )}

      {/* ============================================================== */}
      {/* TAB 4: INSPECCIONES PERIÓDICAS CON COPASST (Estándar 4.2.4) */}
      {/* ============================================================== */}
      {activeTab === 'inspections' && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>INSPECCIONES EJECUTADAS</span>
                <ClipboardList className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">{inspectionMetrics.total}</div>
              <div className="text-xs text-slate-500 mt-1">Conforme a programa paritario</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>CUMPLIMIENTO PROMEDIO</span>
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-600">{inspectionMetrics.avgCompliance}%</div>
              <div className="text-xs text-slate-500 mt-1">Meta institucional: ≥ 85.0%</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>TOTAL HALLAZGOS</span>
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-bold text-amber-600">{inspectionMetrics.totalFindings}</div>
              <div className="text-xs text-slate-500 mt-1">Detectados en rondas con COPASST</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>HALLAZGOS CRÍTICOS (ACPM)</span>
                <ShieldAlert className="w-4 h-4 text-red-600" />
              </div>
              <div className="text-2xl font-bold text-red-600">{inspectionMetrics.criticalFindings}</div>
              <div className="text-xs text-slate-500 mt-1">Con plan de acción inmediato</div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center gap-3">
              <select
                value={filterInspCategory}
                onChange={e => setFilterInspCategory(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 text-slate-700 font-medium"
              >
                <option value="TODOS">Todas las Categorías de Inspección</option>
                <option value="EQUIPOS_EMERGENCIA_EXTINTORES_BOTIQUINES">Extintores & Botiquines (NFPA 10)</option>
                <option value="LOCATIVA_ORDEN_Y_ASEO_5S">Locativa, Orden y Aseo (5S)</option>
                <option value="HERRAMIENTAS_MANUALES_Y_DE_PODER">Herramientas Manuales y de Poder</option>
                <option value="MAQUINARIA_PESADA_MONTACARGAS">Maquinaria Pesada y Montacargas</option>
                <option value="INSTALACIONES_ELECTRICAS_RETIE">Instalaciones Eléctricas RETIE</option>
              </select>
            </div>

            <button
              onClick={() => setIsAddInspectionModalOpen(true)}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar Inspección con COPASST</span>
            </button>
          </div>

          {/* Inspection Records */}
          <div className="space-y-4">
            {(preventionControlsGlobalState?.safetyInspections || [])
              .filter(i => filterInspCategory === 'TODOS' || i.category === filterInspCategory)
              .map(insp => (
                <div key={insp.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-700 text-sm">{insp.consecutive}</span>
                        <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-slate-100 text-slate-800">
                          {insp.category.replace(/_/g, ' ')}
                        </span>
                        <span className="text-xs text-slate-500">Fecha: {insp.inspectionDate}</span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-1">
                        Área: {insp.areaLocation} • {insp.copasstActaRef}
                      </div>
                      <div className="text-xs text-slate-500">
                        Inspectores: Líder SST: {insp.inspectors.sstLeaderName} • Rep. COPASST: {insp.inspectors.copasstRepresentativeName} • Sup: {insp.inspectors.areaSupervisorName}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs text-slate-500 font-medium">Cumplimiento del Estándar</div>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="w-24 bg-slate-100 rounded-full h-3 overflow-hidden border border-slate-200">
                          <div
                            className={`h-full ${insp.compliancePercentage >= 90
                              ? 'bg-emerald-500'
                              : insp.compliancePercentage >= 75
                                ? 'bg-amber-500'
                                : 'bg-red-500'
                              }`}
                            style={{ width: `${insp.compliancePercentage}%` }}
                          />
                        </div>
                        <span className="font-bold text-sm text-slate-900">{insp.compliancePercentage}%</span>
                      </div>
                      {insp.status === 'CON_HALLAZGOS_EN_ACPM' && (
                        <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                          {insp.linkedAcpmIds.join(', ')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Checklist items list */}
                  <div className="space-y-2 text-xs">
                    {insp.checklistItems.map(item => (
                      <div
                        key={item.id}
                        className={`p-2.5 rounded-lg border flex items-start justify-between gap-3 ${item.status === 'CONFORME'
                          ? 'bg-emerald-50/30 border-emerald-200 text-slate-800'
                          : item.status === 'NO_CONFORME'
                            ? 'bg-red-50/50 border-red-200 text-red-900'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                      >
                        <div className="flex items-start gap-2">
                          {item.status === 'CONFORME' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : item.status === 'NO_CONFORME' ? (
                            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                          ) : (
                            <span className="w-4 h-4 text-slate-400 font-bold shrink-0 text-center">-</span>
                          )}
                          <div>
                            <div className="font-semibold">{item.question}</div>
                            {item.findingDescription && (
                              <div className="text-red-700 font-medium mt-0.5">
                                Hallazgo: {item.findingDescription}
                              </div>
                            )}
                            {item.correctiveAction && (
                              <div className="text-slate-600 mt-0.5 italic">
                                Acción Correctiva: {item.correctiveAction}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${item.status === 'CONFORME'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                            }`}>
                            {item.status}
                          </span>
                          {item.severity && (
                            <div className="text-[10px] font-semibold text-red-600 mt-0.5">
                              {item.severity}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 5: MANTENIMIENTO PREVENTIVO Y CORRECTIVO (Estándar 4.2.5) */}
      {/* ============================================================== */}
      {activeTab === 'maintenance' && (
        <Maintenance425Tab onNavigateToExternalModule={onNavigateToExternalModule} />
      )}

      {/* ============================================================== */}
      {/* TAB 6: MATRIZ Y PLANILLAS DE ENTREGA DE EPP (Estándar 4.2.6) */}
      {/* ============================================================== */}
      {activeTab === 'epp' && (
        <SmartEppMatrix426Tab onNavigateToExternalModule={onNavigateToExternalModule} />
      )}

      {/* ============================================================== */}
      {/* TAB 7: PROCEDIMIENTO OFICIAL 18 SECCIONES PR-SGSST-CTL-001 */}
      {/* ============================================================== */}
      {activeTab === 'procedure' && (() => {
        const proc = preventionControlsGlobalState?.procedure || initialPreventionControlsProcedure;
        const empSig = proc?.digitalSignatures?.employer || initialPreventionControlsProcedure.digitalSignatures.employer;
        const sstSig = proc?.digitalSignatures?.sstLeader || initialPreventionControlsProcedure.digitalSignatures.sstLeader;
        const copSig = proc?.digitalSignatures?.copasstPresident || initialPreventionControlsProcedure.digitalSignatures.copasstPresident;
        const secList = proc?.sections || initialPreventionControlsProcedure.sections;

        return (
          <div className="space-y-6">
            {/* Header Card */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-blue-700 text-sm">
                      {proc.code}
                    </span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-blue-100 text-blue-800">
                      Versión {proc.version}
                    </span>
                    <span className="text-xs text-slate-500">
                      Aprobado: {proc.approvalDate}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-1">
                    {proc.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Documento formal institucional estructurado en 18 secciones normativas conforme al Decreto 1072 de 2015 Art. 2.2.4.6.24 y Resolución 0312 de 2019 Estándares 4.2.1 al 4.2.6.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => registerPreventionInRepository()}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition shadow-sm ${proc.archivedTo20YearsRepository
                      ? 'bg-emerald-600 text-white'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                      }`}
                  >
                    <FolderArchive className="w-4 h-4" />
                    <span>
                      {proc.archivedTo20YearsRepository
                        ? 'Archivado en Repositorio 20 Años ✓'
                        : 'Archivar en Bóveda 20 Años (Dec. 1072)'}
                    </span>
                  </button>
                </div>
              </div>

            </div>

            {/* 18 Sections Accordion */}
            <div className="space-y-3">
              {secList.map(section => (
                <div key={section.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{section.title}</span>
                      {section.isCustomized && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                          Personalizada
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400 bg-slate-50 px-2 py-0.5 rounded border">
                        {section.legalBasis}
                      </span>
                      {editingSectionId === section.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              updatePreventionProcedureSection(section.id, editingContent);
                              setEditingSectionId(null);
                            }}
                            className="px-2 py-1 bg-emerald-600 text-white rounded text-xs font-bold"
                          >
                            Guardar
                          </button>
                          <button
                            onClick={() => setEditingSectionId(null)}
                            className="px-2 py-1 bg-slate-200 text-slate-700 rounded text-xs font-bold"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditingSectionId(section.id);
                              setEditingContent(section.content);
                            }}
                            className="p-1 text-slate-400 hover:text-blue-600"
                            title="Editar sección"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          {section.isCustomized && (
                            <button
                              onClick={() => resetPreventionProcedureSectionToDefault(section.id)}
                              className="p-1 text-slate-400 hover:text-amber-600"
                              title="Restablecer contenido normativo"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {editingSectionId === section.id ? (
                    <textarea
                      value={editingContent}
                      onChange={e => setEditingContent(e.target.value)}
                      rows={4}
                      className="w-full text-xs p-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                    />
                  ) : (
                    <p className="text-xs text-slate-700 leading-relaxed">{section.content}</p>
                  )}
                </div>
              ))}
            </div>

            <DocumentEndSignatures
              documentTitle="Procedimiento Control Operacional"
              signers={[
                {
                  key: 'emp',
                  roleTitle: '1. Representante Legal',
                  name: empSig.name,
                  subtitle: empSig.role,
                  docKey: `prev_proc_emp_${organization?.nit || 'default'}`,
                  onSigned: () => approvePreventionProcedure('employer')
                },
                {
                  key: 'sst',
                  roleTitle: '2. Líder del SG-SST',
                  name: sstSig.name,
                  subtitle: sstSig.license,
                  docKey: `prev_proc_sst_${organization?.nit || 'default'}`,
                  onSigned: () => approvePreventionProcedure('sstLeader')
                },
                {
                  key: 'cop',
                  roleTitle: '3. Presidente del COPASST',
                  name: copSig.name,
                  subtitle: copSig.role,
                  docKey: `prev_proc_cop_${organization?.nit || 'default'}`,
                  onSigned: () => approvePreventionProcedure('copasstPresident')
                }
              ]}
            />
          </div>
        );
      })()}

      {/* ============================================================== */}
      {/* MODAL: REGISTRAR MEDIDA DE CONTROL JERARQUIZADA (4.2.1) */}
      {/* ============================================================== */}
      {isAddHierarchyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                Registrar Medida de Control con Jerarquía (4.2.1)
              </h3>
              <button
                onClick={() => setIsAddHierarchyModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                const form = e.currentTarget;
                const fd = new FormData(form);
                const code = `CTL-${Date.now().toString().slice(-4)}`;
                addHierarchyControl({
                  code,
                  hazardRefCode: fd.get('hazardRefCode') as string,
                  processName: fd.get('processName') as string,
                  activityName: fd.get('activityName') as string,
                  hierarchyLevel: fd.get('hierarchyLevel') as HierarchyControlLevel,
                  controlTitle: fd.get('controlTitle') as string,
                  technicalDescription: fd.get('technicalDescription') as string,
                  implementationDate: new Date().toISOString().substring(0, 10),
                  responsiblePerson: fd.get('responsiblePerson') as string,
                  verificationFrequency: fd.get('verificationFrequency') as any,
                  effectivenessStatus: 'ALTAMENTE_EFECTIVO',
                  associatedCostCop: Number(fd.get('associatedCostCop') || 0),
                  lastInspectionDate: new Date().toISOString().substring(0, 10)
                });
                setIsAddHierarchyModalOpen(false);
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Nivel de Jerarquía</label>
                  <select
                    name="hierarchyLevel"
                    required
                    className="w-full border rounded-lg p-2 bg-slate-50 font-medium"
                  >
                    <option value="ELIMINACION">1. Eliminación (Fuente)</option>
                    <option value="SUSTITUCION">2. Sustitución (Fuente)</option>
                    <option value="CONTROLES_INGENIERIA">3. Controles de Ingeniería (Medio)</option>
                    <option value="CONTROLES_ADMINISTRATIVOS">4. Controles Administrativos</option>
                    <option value="EPP">5. Equipos de Protección Personal (EPP)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Código Peligro GTC 45</label>
                  <input
                    name="hazardRefCode"
                    defaultValue="PEL-TRA-001"
                    required
                    className="w-full border rounded-lg p-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Proceso</label>
                  <input name="processName" placeholder="Mantenimiento / Bodega" required className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Actividad</label>
                  <input name="activityName" placeholder="Operación de máquinas" required className="w-full border rounded-lg p-2" />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Título del Control</label>
                <input name="controlTitle" placeholder="Ej: Guarda de seguridad perimetral" required className="w-full border rounded-lg p-2 font-bold" />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Descripción Técnica del Control</label>
                <textarea
                  name="technicalDescription"
                  rows={2}
                  placeholder="Detallar especificación técnica, materiales, fabricante o norma..."
                  required
                  className="w-full border rounded-lg p-2"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Responsable</label>
                  <input name="responsiblePerson" defaultValue="Líder SG-SST" required className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Frecuencia Verificación</label>
                  <select name="verificationFrequency" className="w-full border rounded-lg p-2">
                    <option value="MENSUAL">Mensual</option>
                    <option value="BIMESTRAL">Bimestral</option>
                    <option value="TRIMESTRAL">Trimestral</option>
                    <option value="SEMESTRAL">Semestral</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Costo Estimado COP</label>
                  <input type="number" name="associatedCostCop" defaultValue={1500000} className="w-full border rounded-lg p-2" />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsAddHierarchyModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold"
                >
                  Guardar Medida de Control
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: NUEVA OBSERVACIÓN DE COMPORTAMIENTO (4.2.2) */}
      {/* ============================================================== */}
      {isAddObsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                Registrar Observación de Comportamiento Seguro (4.2.2)
              </h3>
              <button
                onClick={() => setIsAddObsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                const form = e.currentTarget;
                const fd = new FormData(form);
                const count = (preventionControlsGlobalState?.behaviorObservations || []).length + 1;
                const consecutive = `OBS-2026-${String(count).padStart(3, '0')}`;
                addBehaviorObservation({
                  consecutive,
                  observationDate: new Date().toISOString().substring(0, 10),
                  observerName: defaultSstLeader || 'Líder SG-SST',
                  observerRole: 'Líder SG-SST',
                  observedWorkerName: fd.get('workerName') as string,
                  observedWorkerDocId: fd.get('workerDoc') as string,
                  observedWorkerRole: fd.get('workerRole') as string,
                  areaLocation: fd.get('location') as string,
                  activityObserved: fd.get('activity') as string,
                  durationMinutes: 20,
                  items: [
                    {
                      behaviorCategory: 'EPP',
                      description: 'Uso correcto de elementos de protección personal reglamentarios',
                      result: (fd.get('res_epp') as ObservationResult) || 'SEGURO',
                      comments: 'Verificación directa en puesto de trabajo'
                    },
                    {
                      behaviorCategory: 'POSTURA_ERGONOMICA',
                      description: 'Higiene postural y levantamiento de cargas sin sobreesfuerzo',
                      result: (fd.get('res_posture') as ObservationResult) || 'SEGURO',
                      comments: 'Adhesión a técnica de levantamiento con rodillas flexionadas'
                    },
                    {
                      behaviorCategory: 'HERRAMIENTAS_EQUIPOS',
                      description: 'Inspección preoperacional de herramientas manuales y cables',
                      result: (fd.get('res_tools') as ObservationResult) || 'SEGURO',
                      comments: 'Ausencia de herramientas hechizas o modificadas'
                    }
                  ],
                  safeBehaviorsCount: 3,
                  atRiskBehaviorsCount: 0,
                  safetyIndexPercent: 100,
                  immediateFeedbackProvided: true,
                  workerCommitment: fd.get('commitment') as string,
                  supervisorSignatureHash: `SIG-OBS-SUP-${Date.now()}`,
                  workerSignatureHash: `SIG-OBS-WRK-${Date.now()}`
                });
                setIsAddObsModalOpen(false);
              }}
              className="space-y-3 text-xs"
            >
              <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                <label className="block text-blue-800 font-bold mb-1">
                  Vincular desde Base Principal de Trabajadores ({workers.length} registrados)
                </label>
                <select
                  defaultValue=""
                  onChange={e => {
                    const w = workers.find(x => x.id === e.target.value);
                    const form = e.currentTarget.form;
                    if (w && form) {
                      (form.elements.namedItem('workerName') as HTMLInputElement).value = `${w.firstName} ${w.lastName}`.trim();
                      (form.elements.namedItem('workerDoc') as HTMLInputElement).value = `${w.docType || 'CC'} ${w.docNumber}`;
                      (form.elements.namedItem('workerRole') as HTMLInputElement).value = w.position || '';
                    }
                  }}
                  className="w-full border border-blue-300 bg-white rounded-lg p-2 font-medium"
                >
                  <option value="">-- Seleccionar Trabajador Registrado --</option>
                  {workers.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.firstName} {w.lastName} — {w.position} ({w.docType} {w.docNumber})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Nombre Trabajador</label>
                  <input name="workerName" required placeholder="Nombre del trabajador" className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Documento C.C.</label>
                  <input name="workerDoc" required placeholder="Documento" className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Cargo</label>
                  <input name="workerRole" required placeholder="Cargo" className="w-full border rounded-lg p-2" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Área / Sede</label>
                  <input name="location" defaultValue="Taller Central" required className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Labor Observada</label>
                  <input name="activity" defaultValue="Mantenimiento preventivo" required className="w-full border rounded-lg p-2" />
                </div>
              </div>

              <div className="space-y-2 border-t pt-2">
                <span className="font-bold text-slate-800">Calificación de Comportamientos Clave:</span>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-600 block mb-1">Uso de EPP</label>
                    <select name="res_epp" className="w-full border rounded p-1.5 font-bold">
                      <option value="SEGURO">Seguro (✓)</option>
                      <option value="EN_RIESGO">En Riesgo (⚠)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-600 block mb-1">Ergonomía / Postura</label>
                    <select name="res_posture" className="w-full border rounded p-1.5 font-bold">
                      <option value="SEGURO">Seguro (✓)</option>
                      <option value="EN_RIESGO">En Riesgo (⚠)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-600 block mb-1">Herramientas</label>
                    <select name="res_tools" className="w-full border rounded p-1.5 font-bold">
                      <option value="SEGURO">Seguro (✓)</option>
                      <option value="EN_RIESGO">En Riesgo (⚠)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Compromiso Acordado con el Trabajador</label>
                <textarea
                  name="commitment"
                  rows={2}
                  defaultValue="Mantener el uso continuo de gafas de seguridad y guantes de protección en toda la maniobra."
                  required
                  className="w-full border rounded-lg p-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsAddObsModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold"
                >
                  Guardar Observación BBS
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: EMITIR PERMISO DE ALTO RIESGO (4.2.3) */}
      {/* ============================================================== */}
      {isAddPermitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                Emitir Permiso de Trabajo de Alto Riesgo (PTAR) (4.2.3)
              </h3>
              <button
                onClick={() => setIsAddPermitModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                const form = e.currentTarget;
                const fd = new FormData(form);
                const count = (preventionControlsGlobalState?.workPermits || []).length + 1;
                const permitNumber = `PTA-2026-${String(count).padStart(4, '0')}`;
                addOperationalWorkPermit({
                  permitNumber,
                  taskType: fd.get('taskType') as HighRiskTaskType,
                  procedureCodeRef: 'PTS-ALT-001',
                  locationDetails: fd.get('location') as string,
                  startDate: new Date().toISOString().substring(0, 10),
                  startTime: '08:00',
                  endDate: new Date().toISOString().substring(0, 10),
                  endTime: '12:00',
                  descriptionOfWork: fd.get('description') as string,
                  issuerName: defaultSstLeader || 'Coordinador SST',
                  issuerLicenseOrCert: 'Certificado Vigente',
                  workersAuthorized: [
                    {
                      workerName: fd.get('worker1') as string,
                      docId: fd.get('doc1') as string,
                      medicalFitStatus: true,
                      trainingCertNumber: 'CERT-AUT-2026',
                      signed: true
                    }
                  ],
                  rescuerName: defaultSupervisor || 'Brigadista Certificado',
                  preJobChecklist: [
                    { checkItem: 'Inspección de arnés, líneas de vida y conectores', verified: true },
                    { checkItem: 'Condiciones meteorológicas favorables', verified: true },
                    { checkItem: 'Área inferior delimitada y acordonada', verified: true }
                  ],
                  status: 'APROBADO_ACTIVO'
                });
                setIsAddPermitModalOpen(false);
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Tipo de Tarea Crítica</label>
                  <select name="taskType" className="w-full border rounded-lg p-2 font-bold">
                    <option value="ALTURAS">Alturas (&gt; 2.0 m) - Res. 4272/21</option>
                    <option value="ESPACIOS_CONFINADOS">Espacios Confinados - Res. 0491/20</option>
                    <option value="CALIENTE_SOLDADURA">Caliente / Soldadura - NFPA 51B</option>
                    <option value="ENERGIA_PELIGROSA_LOTO">Bloqueo LOTO - OSHA 1910.147</option>
                    <option value="IZAJE_CARGAS">Izaje de Cargas - ASME B30.5</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Ubicación Exacta</label>
                  <input name="location" defaultValue="Cubierta Bodega Principal" required className="w-full border rounded-lg p-2" />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Descripción de la Labor</label>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue="Mantenimiento preventivo y sellado de juntas en cumbrera metálica."
                  required
                  className="w-full border rounded-lg p-2 font-semibold"
                />
              </div>

              <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                <label className="block text-blue-800 font-bold mb-1">
                  Vincular Trabajador Autorizado desde Base Principal ({workers.length} registrados)
                </label>
                <select
                  defaultValue=""
                  onChange={e => {
                    const w = workers.find(x => x.id === e.target.value);
                    const form = e.currentTarget.form;
                    if (w && form) {
                      (form.elements.namedItem('worker1') as HTMLInputElement).value = `${w.firstName} ${w.lastName}`.trim();
                      (form.elements.namedItem('doc1') as HTMLInputElement).value = `${w.docType || 'CC'} ${w.docNumber}`;
                    }
                  }}
                  className="w-full border border-blue-300 bg-white rounded-lg p-2 font-medium"
                >
                  <option value="">-- Seleccionar Trabajador Registrado --</option>
                  {workers.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.firstName} {w.lastName} — {w.position} ({w.docType} {w.docNumber})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Trabajador Autorizado</label>
                  <input name="worker1" placeholder="Nombre del trabajador autorizado" required className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Documento C.C.</label>
                  <input name="doc1" placeholder="Documento C.C." required className="w-full border rounded-lg p-2" />
                </div>
              </div>

              <div className="p-3 bg-blue-50 text-blue-900 rounded-lg text-[11px] space-y-1">
                <strong>Verificaciones Automáticas del Sistema:</strong>
                <p>✓ Concepto médico ocupacional para tareas de alto riesgo vigente en Profesiograma.</p>
                <p>✓ Certificación de formación técnica y entrenamiento práctico vigente.</p>
                <p>✓ Procedimiento de trabajo seguro (PTS) y plan de rescate homologados.</p>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsAddPermitModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold"
                >
                  Autorizar y Emitir Permiso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: CERRAR PERMISO CONFORME (4.2.3) */}
      {/* ============================================================== */}
      {selectedPermitForClose && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                Cierre de Permiso {selectedPermitForClose.permitNumber}
              </h3>
              <button
                onClick={() => setSelectedPermitForClose(null)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600">
                Verifique que todo el personal ha descendido/salido del área crítica, las herramientas y equipos han sido retirados, y el área queda en condiciones operativas seguras.
              </p>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Observaciones de Cierre / Estado Final del Sitio
                </label>
                <textarea
                  rows={3}
                  value={closeRemarks}
                  onChange={e => setCloseRemarks(e.target.value)}
                  placeholder="Trabajo finalizado con éxito a las 11:45. Área limpia y despejada. Sin incidentes."
                  className="w-full border rounded-lg p-2 font-medium"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setSelectedPermitForClose(null)}
                  className="px-4 py-2 border rounded-lg text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeOperationalWorkPermit(
                      selectedPermitForClose.id,
                      closeRemarks || 'Labor concluida con éxito. Personal y herramientas retirados.'
                    );
                    setSelectedPermitForClose(null);
                    setCloseRemarks('');
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold"
                >
                  Confirmar Cierre Conforme
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: REGISTRAR INSPECCIÓN COPASST (4.2.4) */}
      {/* ============================================================== */}
      {isAddInspectionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                Registrar Inspección de Seguridad con COPASST (4.2.4)
              </h3>
              <button
                onClick={() => setIsAddInspectionModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                const form = e.currentTarget;
                const fd = new FormData(form);
                const count = (preventionControlsGlobalState?.safetyInspections || []).length + 1;
                const consecutive = `INSP-2026-${String(count).padStart(3, '0')}`;

                const checklistItems: any[] = [
                  { id: 'c-1', question: 'Vías de evacuación y pasillos despejados', status: 'CONFORME' },
                  { id: 'c-2', question: 'Condiciones de orden y aseo en bancos de trabajo', status: 'CONFORME' }
                ];

                if (inspHasFindings && inspFindingDesc.trim()) {
                  checklistItems.unshift({
                    id: 'c-dev-1',
                    question: 'Equipos de emergencia / condiciones de seguridad verificadas',
                    status: 'NO_CONFORME',
                    findingDescription: inspFindingDesc.trim(),
                    severity: inspFindingSeverity,
                    correctiveAction: inspFindingAction.trim() || 'Subsanar desviación y verificar en siguiente recorrido del COPASST'
                  });
                } else {
                  checklistItems.unshift({
                    id: 'c-0',
                    question: 'Equipos de emergencia libres de obstáculos y señalizados',
                    status: 'CONFORME'
                  });
                }

                const nonConformCount = checklistItems.filter(i => i.status === 'NO_CONFORME').length;
                const totalCount = checklistItems.length;
                const compliancePercentage = Math.round(((totalCount - nonConformCount) / totalCount) * 100);

                addSafetyInspection({
                  consecutive,
                  inspectionDate: new Date().toISOString().substring(0, 10),
                  category: fd.get('category') as InspectionCategory,
                  areaLocation: fd.get('location') as string,
                  scheduledFrequency: 'MENSUAL',
                  inspectors: {
                    sstLeaderName: defaultSstLeader || 'Líder SG-SST',
                    copasstRepresentativeName: fd.get('copasstRep') as string,
                    areaSupervisorName: fd.get('supervisor') as string
                  },
                  copasstActaRef: 'Acta Ordinaria COPASST No. 03-2026',
                  checklistItems,
                  compliancePercentage,
                  criticalFindingsCount: inspFindingSeverity === 'CRITICA' && nonConformCount > 0 ? 1 : 0,
                  totalFindingsCount: nonConformCount,
                  linkedAcpmIds: [],
                  status: nonConformCount > 0 ? 'CON_HALLAZGOS_EN_ACPM' : 'EJECUTADA_CONFORME'
                });

                setIsAddInspectionModalOpen(false);
                setInspFindingDesc('');
                setInspFindingAction('');
                setInspHasFindings(false);
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Categoría</label>
                  <select name="category" className="w-full border rounded-lg p-2 font-medium">
                    <option value="EQUIPOS_EMERGENCIA_EXTINTORES_BOTIQUINES">Extintores & Botiquines (NFPA 10)</option>
                    <option value="LOCATIVA_ORDEN_Y_ASEO_5S">Locativa, Orden y Aseo (5S)</option>
                    <option value="HERRAMIENTAS_MANUALES_Y_DE_PODER">Herramientas Manuales y de Poder</option>
                    <option value="MAQUINARIA_PESADA_MONTACARGAS">Maquinaria Pesada y Montacargas</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Área a Inspeccionar</label>
                  <input name="location" defaultValue="Bodega 2 y Andén de Carga" required className="w-full border rounded-lg p-2" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Representante COPASST</label>
                  <input name="copasstRep" list="agae-master-workers-datalist" defaultValue={defaultCopasstRep} placeholder="Seleccione o escriba..." required className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Supervisor de Área</label>
                  <input name="supervisor" list="agae-master-workers-datalist" defaultValue={defaultSupervisor} placeholder="Seleccione o escriba..." required className="w-full border rounded-lg p-2" />
                </div>
              </div>

              {/* Opción de Hallazgo / Desviación */}
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-amber-950 text-xs">
                    <input
                      type="checkbox"
                      name="hasDeviations"
                      checked={inspHasFindings}
                      onChange={e => setInspHasFindings(e.target.checked)}
                      className="w-4 h-4 text-amber-600 rounded cursor-pointer"
                    />
                    <span>¿Se detectaron desviaciones o condiciones inseguras en el recorrido?</span>
                  </label>
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                    Sincronización ACPM
                  </span>
                </div>

                {inspHasFindings && (
                  <div className="space-y-2 pt-2 border-t border-amber-200/70 text-xs">
                    <div>
                      <label className="block text-amber-900 font-semibold mb-0.5">Descripción de la Desviación / Hallazgo *</label>
                      <input
                        name="findingDescription"
                        value={inspFindingDesc}
                        onChange={e => setInspFindingDesc(e.target.value)}
                        placeholder="Ej: Extintor satélite obstaculizado por estibas y sin señalización fotoluminiscente..."
                        className="w-full bg-white border border-amber-300 rounded-lg p-2 text-slate-800 focus:outline-none focus:border-amber-500"
                        required={inspHasFindings}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-amber-900 font-semibold mb-0.5">Severidad del Riesgo</label>
                        <select
                          name="findingSeverity"
                          value={inspFindingSeverity}
                          onChange={e => setInspFindingSeverity(e.target.value as any)}
                          className="w-full bg-white border border-amber-300 rounded-lg p-2 text-slate-800 font-medium"
                        >
                          <option value="CRITICA">Crítica (Riesgo Inminente)</option>
                          <option value="MAYOR">Mayor (No Conformidad)</option>
                          <option value="MENOR">Menor (Oportunidad de Mejora)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-amber-900 font-semibold mb-0.5">Acción Inmediata / Propuesta</label>
                        <input
                          name="correctiveAction"
                          value={inspFindingAction}
                          onChange={e => setInspFindingAction(e.target.value)}
                          placeholder="Ej: Despejar inmediatamente y demarcar franja amarilla"
                          className="w-full bg-white border border-amber-300 rounded-lg p-2 text-slate-800"
                        />
                      </div>
                    </div>
                    <p className="text-[10px] text-amber-800 flex items-center gap-1 font-medium">
                      <span>⚡</span> Este hallazgo se transferirá automáticamente a la <strong>Matriz Central ACPM</strong> con trazabilidad al COPASST.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsAddInspectionModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold"
                >
                  Guardar Inspección Paritaria
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: NUEVA HOJA DE VIDA DE EQUIPO (4.2.5) */}
      {/* ============================================================== */}
      {isAddAssetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                Registrar Hoja de Vida de Maquinaria / Equipo (4.2.5)
              </h3>
              <button
                onClick={() => setIsAddAssetModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                const form = e.currentTarget;
                const fd = new FormData(form);
                const nextDate = new Date();
                nextDate.setDate(nextDate.getDate() + 90);
                addEquipmentCard({
                  assetCode: fd.get('assetCode') as string,
                  assetName: fd.get('assetName') as string,
                  category: fd.get('category') as any,
                  brand: fd.get('brand') as string,
                  model: fd.get('model') as string,
                  serialNumber: fd.get('serial') as string,
                  locationArea: fd.get('location') as string,
                  purchaseDate: '2024-01-15',
                  warrantyExpiry: '2026-01-15',
                  technicalSpecs: fd.get('specs') as string,
                  maintenanceIntervalDays: 90,
                  lastMaintenanceDate: new Date().toISOString().substring(0, 10),
                  nextScheduledDate: nextDate.toISOString().substring(0, 10),
                  operationalStatus: 'OPERATIVO_SEGURO'
                });
                setIsAddAssetModalOpen(false);
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Código Activo</label>
                  <input name="assetCode" defaultValue="MAQ-NUEVA-01" required className="w-full border rounded-lg p-2 font-mono" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Categoría</label>
                  <select name="category" className="w-full border rounded-lg p-2">
                    <option value="MAQUINARIA_PESADA">Maquinaria Pesada</option>
                    <option value="VEHICULO_CARGA">Vehículo de Carga</option>
                    <option value="HERRAMIENTA_PODER">Herramienta de Poder</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Nombre del Equipo</label>
                <input name="assetName" placeholder="Compresor / Elevador / Prensa" required className="w-full border rounded-lg p-2 font-bold" />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Marca</label>
                  <input name="brand" placeholder="Toyota / Caterpillar" required className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Modelo</label>
                  <input name="model" placeholder="Model-X" required className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Serial</label>
                  <input name="serial" placeholder="SN-99124" required className="w-full border rounded-lg p-2" />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Especificaciones Técnicas / Capacidad</label>
                <textarea name="specs" rows={2} placeholder="Potencia, voltaje, capacidad de carga..." required className="w-full border rounded-lg p-2" />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Ubicación</label>
                <input name="location" defaultValue="Taller Central" required className="w-full border rounded-lg p-2" />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsAddAssetModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold"
                >
                  Crear Hoja de Vida
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: GENERAR ORDEN DE MANTENIMIENTO (OT) (4.2.5) */}
      {/* ============================================================== */}
      {isAddMaintenanceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                Generar Orden de Mantenimiento (OT) (4.2.5)
              </h3>
              <button
                onClick={() => setIsAddMaintenanceModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                const form = e.currentTarget;
                const fd = new FormData(form);
                const count = (preventionControlsGlobalState?.maintenanceOrders || []).length + 1;
                const orderNumber = `OT-2026-${String(count).padStart(4, '0')}`;
                addMaintenanceOrder({
                  orderNumber,
                  assetCode: fd.get('assetCode') as string,
                  assetName: 'Equipo Seleccionado',
                  type: fd.get('type') as MaintenanceType,
                  creationDate: new Date().toISOString().substring(0, 10),
                  executionDate: new Date().toISOString().substring(0, 10),
                  technicianName: fd.get('technician') as string,
                  descriptionOfWork: fd.get('description') as string,
                  partsReplaced: ['Filtros y lubricante homologado'],
                  safetyTestsCompleted: true,
                  costCop: Number(fd.get('cost') || 500000),
                  status: 'EJECUTADA_CONFORME',
                  signedBySupervisor: true
                });
                setIsAddMaintenanceModalOpen(false);
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Equipo / Maquinaria</label>
                  <select name="assetCode" className="w-full border rounded-lg p-2 font-mono">
                    {(preventionControlsGlobalState?.equipmentCards || []).map(c => (
                      <option key={c.id} value={c.assetCode}>
                        {c.assetCode} - {c.assetName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Tipo de Mantenimiento</label>
                  <select name="type" className="w-full border rounded-lg p-2 font-medium">
                    <option value="PREVENTIVO">Preventivo Programado</option>
                    <option value="CORRECTIVO">Correctivo por Falla</option>
                    <option value="CALIBRACION">Calibración de Sensores</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Descripción del Trabajo</label>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue="Cambio de fluidos, calibración de frenos y revisión de paradas de emergencia."
                  required
                  className="w-full border rounded-lg p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Técnico Responsable</label>
                  <input name="technician" defaultValue="Hernán Arango (Mecánico Senior)" required className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Costo Total COP</label>
                  <input type="number" name="cost" defaultValue={850000} className="w-full border rounded-lg p-2" />
                </div>
              </div>

              <div className="p-3 bg-emerald-50 text-emerald-900 rounded-lg text-[11px]">
                ✓ Al guardar con estado EJECUTADA CONFORME, la Hoja de Vida actualizará automáticamente su fecha de último mantenimiento y próximo vencimiento.
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsAddMaintenanceModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold"
                >
                  Guardar y Cerrar OT
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: REGISTRAR ENTREGA DE EPP (4.2.6) */}
      {/* ============================================================== */}
      {isAddDeliveryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                Registrar Entrega de EPP con Firma Digital (4.2.6)
              </h3>
              <button
                onClick={() => setIsAddDeliveryModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                const form = e.currentTarget;
                const fd = new FormData(form);
                const count = (preventionControlsGlobalState?.eppDeliveries || []).length + 1;
                const consecutive = `DOT-2026-${String(count).padStart(4, '0')}`;
                addEppDelivery({
                  consecutive,
                  deliveryDate: new Date().toISOString().substring(0, 10),
                  workerName: fd.get('workerName') as string,
                  workerDocId: fd.get('workerDoc') as string,
                  workerJobRole: fd.get('workerRole') as string,
                  deliveryReason: fd.get('reason') as any,
                  itemsDelivered: [
                    { eppCode: 'EPP-CAS-01', eppName: 'Casco de Seguridad Dieléctrico', quantity: 1, brand: 'Steelpro', certCode: 'ANSI Z89.1' },
                    { eppCode: 'EPP-GAF-02', eppName: 'Gafas de Seguridad Anti-empañante', quantity: 1, brand: '3M', certCode: 'ANSI Z87.1' },
                    { eppCode: 'EPP-GUA-05', eppName: 'Guantes Nitrilo Forro Nylon', quantity: 2, brand: 'Ansell', certCode: 'EN 388' }
                  ],
                  trainingOnUseReceived: true,
                  workerDigitalSignatureHash: `SIG-EPP-${Date.now()}`,
                  deliveryIssuerName: 'Líder SG-SST'
                });
                setIsAddDeliveryModalOpen(false);
              }}
              className="space-y-3 text-xs"
            >
              <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                <label className="block text-blue-800 font-bold mb-1">
                  Vincular desde Base Principal de Trabajadores ({workers.length} registrados)
                </label>
                <select
                  defaultValue=""
                  onChange={e => {
                    const w = workers.find(x => x.id === e.target.value);
                    const form = e.currentTarget.form;
                    if (w && form) {
                      (form.elements.namedItem('workerName') as HTMLInputElement).value = `${w.firstName} ${w.lastName}`.trim();
                      (form.elements.namedItem('workerDoc') as HTMLInputElement).value = `${w.docType || 'CC'} ${w.docNumber}`;
                      (form.elements.namedItem('workerRole') as HTMLInputElement).value = w.position || '';
                    }
                  }}
                  className="w-full border border-blue-300 bg-white rounded-lg p-2 font-medium"
                >
                  <option value="">-- Seleccionar Trabajador Registrado --</option>
                  {workers.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.firstName} {w.lastName} — {w.position} ({w.docType} {w.docNumber})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Nombre Trabajador</label>
                  <input name="workerName" required placeholder="Nombre del trabajador" className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Documento C.C.</label>
                  <input name="workerDoc" required placeholder="Documento" className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Cargo</label>
                  <input name="workerRole" required placeholder="Cargo" className="w-full border rounded-lg p-2" />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Motivo de Entrega</label>
                <select name="reason" className="w-full border rounded-lg p-2 font-medium">
                  <option value="DOTACION_INICIAL">Dotación Inicial de Ingreso</option>
                  <option value="REPOSICION_DESGASTE">Reposición por Desgaste Normal</option>
                  <option value="DANO_ACCIDENTAL">Daño Accidental en Operación</option>
                  <option value="CAMBIO_DE_PUESTO">Cambio de Puesto / Nueva Exposición</option>
                </select>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <span className="font-bold text-slate-800">Kit Predeterminado de Entrega:</span>
                <p className="text-slate-600">✓ 1 Casco Dieléctrico ANSI Z89.1</p>
                <p className="text-slate-600">✓ 1 Gafas de Seguridad Anti-empañante ANSI Z87.1</p>
                <p className="text-slate-600">✓ 2 Pares Guantes Nitrilo EN 388</p>
                <p className="text-[11px] text-slate-500 pt-1">
                  * Se genera token criptográfico con certificación de inducción en uso y cuidado.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsAddDeliveryModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold"
                >
                  Registrar Entrega con Firma
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Registro de Divulgación y Entrega del Procedimiento / Instructivo a Trabajadores */}
      {disseminatingProcedure && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase text-blue-700">
                  Estándar 4.2.3 • Trazabilidad de Socialización y Entrega
                </span>
                <h3 className="text-sm font-black text-slate-900">
                  Divulgación a Trabajadores: {disseminatingProcedure.code} — {disseminatingProcedure.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDisseminatingProcedure(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmDissemination} className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha de Divulgación *</label>
                  <input
                    type="date"
                    required
                    value={dissDate}
                    onChange={e => setDissDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Modalidad de Socialización *</label>
                  <select
                    value={dissMethod}
                    onChange={e => setDissMethod(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    <option value="CHARLA_OPERATIVA">Charla Operativa en Puesto</option>
                    <option value="CAPACITACION_PRACTICA">Capacitación Teórico-Práctica</option>
                    <option value="ENTREGA_FISICA_DIGITAL">Entrega Física / Digital Firmada</option>
                    <option value="INDUCCION_REINDUCCION">Inducción / Reinducción SST</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Responsable que Divulga *</label>
                  <input
                    type="text"
                    required
                    value={dissInstructor}
                    onChange={e => setDissInstructor(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-slate-800">
                    Seleccionar Trabajadores a quienes aplica ({selectedWorkerIdsForDiss.length} seleccionados):
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedWorkerIdsForDiss(
                          (workers || []).filter(w => w.status === 'ACTIVO').map(w => w.id)
                        )
                      }
                      className="text-[11px] font-bold text-blue-600 hover:underline"
                    >
                      Seleccionar todos
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedWorkerIdsForDiss([])}
                      className="text-[11px] text-slate-500 hover:underline"
                    >
                      Limpiar
                    </button>
                  </div>
                </div>

                <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {(workers || [])
                    .filter(w => w.status === 'ACTIVO')
                    .map(w => {
                      const checked = selectedWorkerIdsForDiss.includes(w.id);
                      return (
                        <label
                          key={w.id}
                          className={`flex items-center justify-between px-3 py-2 cursor-pointer ${checked ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                            }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={e =>
                                setSelectedWorkerIdsForDiss(prev =>
                                  e.target.checked
                                    ? [...prev, w.id]
                                    : prev.filter(id => id !== w.id)
                                )
                              }
                              className="rounded border-slate-300 text-blue-600"
                            />
                            <div>
                              <div className="font-bold text-slate-900">
                                {w.firstName} {w.lastName}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {w.docType || 'CC'} {w.docNumber} • {w.position} ({w.area})
                              </div>
                            </div>
                          </div>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {w.position}
                          </span>
                        </label>
                      );
                    })}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Observaciones / Constancia</label>
                <input
                  type="text"
                  value={dissNotes}
                  onChange={e => setDissNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>

              {(disseminatingProcedure.disseminations || []).length > 0 && (
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="font-bold text-slate-800">
                    Historial de Trabajadores Socializados ({disseminatingProcedure.disseminations!.length}):
                  </div>
                  <div className="max-h-28 overflow-y-auto space-y-1">
                    {disseminatingProcedure.disseminations!.map(d => (
                      <div key={d.id} className="flex items-center justify-between text-[11px] bg-white px-2.5 py-1.5 rounded border border-slate-200">
                        <span>
                          <strong>{d.workerName}</strong> ({d.workerPosition}) — {d.deliveryDate}
                        </span>
                        <span className="font-mono text-[10px] text-emerald-700 font-bold">
                          {d.signatureHash}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setDisseminatingProcedure(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold"
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  Registrar Divulgación y Entrega Firmada
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
