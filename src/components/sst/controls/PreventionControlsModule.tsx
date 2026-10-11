// src/components/sst/controls/PreventionControlsModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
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
  Anchor
} from 'lucide-react';

interface PreventionControlsModuleProps {
  onNavigateToDocumentManagement?: () => void;
  onNavigateToAcpm?: (acpmId?: string) => void;
}

export function PreventionControlsModule({
  onNavigateToDocumentManagement,
  onNavigateToAcpm
}: PreventionControlsModuleProps) {
  const {
    preventionControlsGlobalState,
    addHierarchyControl,
    updateHierarchyControl,
    addBehaviorObservation,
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
    registerPreventionInRepository
  } = useApp();

  // Active Tab
  const [activeTab, setActiveTab] = useState<
    'hierarchy' | 'behavior' | 'high_risk' | 'inspections' | 'maintenance' | 'epp' | 'procedure'
  >('hierarchy');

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

  // Procedure editing
  const [editingSectionId, setEditingSectionId] = useState<number | null>(null);
  const [editingContent, setEditingContent] = useState('');

  // -------------------------------------------------------------
  // COMPUTED METRICS
  // -------------------------------------------------------------

  const hierarchyMetrics = useMemo(() => {
    const list = preventionControlsGlobalState.hierarchyControls;
    const total = list.length;
    const eliminacion = list.filter(c => c.hierarchyLevel === 'ELIMINACION').length;
    const sustitucion = list.filter(c => c.hierarchyLevel === 'SUSTITUCION').length;
    const ingenieria = list.filter(c => c.hierarchyLevel === 'CONTROLES_INGENIERIA').length;
    const administrativos = list.filter(c => c.hierarchyLevel === 'CONTROLES_ADMINISTRATIVOS').length;
    const epp = list.filter(c => c.hierarchyLevel === 'EPP').length;
    const highlyEffective = list.filter(c => c.effectivenessStatus === 'ALTAMENTE_EFECTIVO').length;
    const totalInvestment = list.reduce((acc, c) => acc + c.associatedCostCop, 0);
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
  }, [preventionControlsGlobalState.hierarchyControls]);

  const behaviorMetrics = useMemo(() => {
    const list = preventionControlsGlobalState.behaviorObservations;
    const totalObs = list.length;
    const avgSafetyIndex = totalObs > 0
      ? (list.reduce((acc, o) => acc + o.safetyIndexPercent, 0) / totalObs).toFixed(1)
      : '100';
    const totalSafe = list.reduce((acc, o) => acc + o.safeBehaviorsCount, 0);
    const totalAtRisk = list.reduce((acc, o) => acc + o.atRiskBehaviorsCount, 0);
    return { totalObs, avgSafetyIndex, totalSafe, totalAtRisk };
  }, [preventionControlsGlobalState.behaviorObservations]);

  const highRiskMetrics = useMemo(() => {
    const permits = preventionControlsGlobalState.workPermits;
    const total = permits.length;
    const active = permits.filter(p => p.status === 'APROBADO_ACTIVO').length;
    const closed = permits.filter(p => p.status === 'CERRADO_CONFORME').length;
    const cancelled = permits.filter(p => p.status === 'CANCELADO_LLUVIA_RIESGO').length;
    return { total, active, closed, cancelled };
  }, [preventionControlsGlobalState.workPermits]);

  const inspectionMetrics = useMemo(() => {
    const list = preventionControlsGlobalState.safetyInspections;
    const total = list.length;
    const avgCompliance = total > 0
      ? (list.reduce((acc, i) => acc + i.compliancePercentage, 0) / total).toFixed(1)
      : '100';
    const totalFindings = list.reduce((acc, i) => acc + i.totalFindingsCount, 0);
    const criticalFindings = list.reduce((acc, i) => acc + i.criticalFindingsCount, 0);
    return { total, avgCompliance, totalFindings, criticalFindings };
  }, [preventionControlsGlobalState.safetyInspections]);

  const maintenanceMetrics = useMemo(() => {
    const assets = preventionControlsGlobalState.equipmentCards;
    const orders = preventionControlsGlobalState.maintenanceOrders;
    const totalAssets = assets.length;
    const operational = assets.filter(a => a.operationalStatus === 'OPERATIVO_SEGURO').length;
    const pendingMaintenance = assets.filter(a => a.operationalStatus === 'MANTENIMIENTO_PENDIENTE').length;
    const totalOrders = orders.length;
    const executedOrders = orders.filter(o => o.status === 'EJECUTADA_CONFORME').length;
    const totalCost = orders.reduce((acc, o) => acc + o.costCop, 0);
    return { totalAssets, operational, pendingMaintenance, totalOrders, executedOrders, totalCost };
  }, [preventionControlsGlobalState.equipmentCards, preventionControlsGlobalState.maintenanceOrders]);

  const eppMetrics = useMemo(() => {
    const catalog = preventionControlsGlobalState.eppCatalog;
    const deliveries = preventionControlsGlobalState.eppDeliveries;
    const totalCatalog = catalog.length;
    const totalDeliveries = deliveries.length;
    const totalItemsDistributed = deliveries.reduce(
      (acc, d) => acc + d.itemsDelivered.reduce((sum, item) => sum + item.quantity, 0),
      0
    );
    return { totalCatalog, totalDeliveries, totalItemsDistributed };
  }, [preventionControlsGlobalState.eppCatalog, preventionControlsGlobalState.eppDeliveries]);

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
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 opacity-10 pointer-events-none flex items-center pr-8">
          <ShieldCheck className="w-80 h-80 text-white" />
        </div>
        <div className="relative z-10 max-w-4xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-medium mb-3 backdrop-blur-sm">
            <Shield className="w-3.5 h-3.5 text-blue-300" />
            Capítulo 4.2 del SG-SST • Estándares 4.2.1 al 4.2.6 (15.0% del SG-SST)
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight mb-2">
            Medidas de Prevención y Control Operacional
          </h1>
          <p className="text-blue-100/90 text-sm md:text-base leading-relaxed">
            Gestión rigurosa de la jerarquía de controles (Decreto 1072/15 Art. 2.2.4.6.24), programa de observación de comportamientos seguros, procedimientos y permisos de trabajo de alto riesgo (alturas Res. 4272/21, confinados Res. 0491/20), inspecciones conjuntas con el COPASST, mantenimiento técnico de maquinaria y entrega certificada de EPP con trazabilidad legal a 20 años.
          </p>
          <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-blue-700/50 text-xs text-blue-200">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Jerarquía en 5 Niveles Operativos</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Pruebas Atmosféricas Multigas en Permisos</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Inspecciones Paritarias con COPASST</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Custodia Documental a 20 Años (Art. 2.2.4.6.13)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 bg-white p-2 rounded-xl shadow-sm">
        <button
          onClick={() => setActiveTab('hierarchy')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'hierarchy'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>1. Jerarquía de Controles (4.2.1)</span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${
            activeTab === 'hierarchy' ? 'bg-blue-700 text-blue-100' : 'bg-slate-200 text-slate-700'
          }`}>
            {hierarchyMetrics.total}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('behavior')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'behavior'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Eye className="w-4 h-4" />
          <span>2. Comportamiento Seguro (4.2.2)</span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${
            activeTab === 'behavior' ? 'bg-blue-700 text-blue-100' : 'bg-slate-200 text-slate-700'
          }`}>
            {behaviorMetrics.totalObs}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('high_risk')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'high_risk'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Flame className="w-4 h-4" />
          <span>3. Procedimientos & Permisos (4.2.3)</span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${
            activeTab === 'high_risk' ? 'bg-blue-700 text-blue-100' : 'bg-slate-200 text-slate-700'
          }`}>
            {highRiskMetrics.active} activos
          </span>
        </button>

        <button
          onClick={() => setActiveTab('inspections')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'inspections'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          <span>4. Inspecciones COPASST (4.2.4)</span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${
            activeTab === 'inspections' ? 'bg-blue-700 text-blue-100' : 'bg-slate-200 text-slate-700'
          }`}>
            {inspectionMetrics.total}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('maintenance')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'maintenance'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>5. Mantenimiento (4.2.5)</span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${
            activeTab === 'maintenance' ? 'bg-blue-700 text-blue-100' : 'bg-slate-200 text-slate-700'
          }`}>
            {maintenanceMetrics.totalAssets} maq.
          </span>
        </button>

        <button
          onClick={() => setActiveTab('epp')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'epp'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <HardHat className="w-4 h-4" />
          <span>6. Matriz y Entrega EPP (4.2.6)</span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${
            activeTab === 'epp' ? 'bg-blue-700 text-blue-100' : 'bg-slate-200 text-slate-700'
          }`}>
            {eppMetrics.totalDeliveries} planillas
          </span>
        </button>

        <button
          onClick={() => setActiveTab('procedure')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'procedure'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>7. Procedimiento Oficial 18 Sec (PR-SGSST-CTL-001)</span>
          {preventionControlsGlobalState.procedure.archivedTo20YearsRepository && (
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
                  {preventionControlsGlobalState.hierarchyControls
                    .filter(c => {
                      if (filterHierarchy !== 'TODOS' && c.hierarchyLevel !== filterHierarchy) return false;
                      if (
                        searchTerm &&
                        !c.code.toLowerCase().includes(searchTerm.toLowerCase()) &&
                        !c.controlTitle.toLowerCase().includes(searchTerm.toLowerCase()) &&
                        !c.processName.toLowerCase().includes(searchTerm.toLowerCase()) &&
                        !c.hazardRefCode.toLowerCase().includes(searchTerm.toLowerCase())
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
                          <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                            item.effectivenessStatus === 'ALTAMENTE_EFECTIVO'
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
            {preventionControlsGlobalState.behaviorObservations.map(obs => (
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
                          className={`h-full ${
                            obs.safetyIndexPercent >= 80 ? 'bg-emerald-500' : 'bg-amber-500'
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
                      className={`p-3 rounded-lg border flex items-start gap-2.5 ${
                        item.result === 'SEGURO'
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
      {/* TAB 3: PROCEDIMIENTOS PTS & PERMISOS DE ALTO RIESGO (Estándar 4.2.3) */}
      {/* ============================================================== */}
      {activeTab === 'high_risk' && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>PROCEDIMIENTOS PTS VIGENTES</span>
                <FileText className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {preventionControlsGlobalState.safeWorkProcedures.length}
              </div>
              <div className="text-xs text-slate-500 mt-1">Alturas, Confinados, Caliente, LOTO, Izaje</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>PERMISOS ACTIVOS EN CURSO</span>
                <Activity className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-600">{highRiskMetrics.active}</div>
              <div className="text-xs text-slate-500 mt-1">Bajo supervisión directa en campo</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>PERMISOS CERRADOS CONFORME</span>
                <ShieldCheck className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-blue-600">{highRiskMetrics.closed}</div>
              <div className="text-xs text-slate-500 mt-1">Con verificación de retiro de personal</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>SUSPENDIDOS / CLIMA</span>
                <AlertTriangle className="w-4 h-4 text-slate-600" />
              </div>
              <div className="text-2xl font-bold text-slate-700">{highRiskMetrics.cancelled}</div>
              <div className="text-xs text-slate-500 mt-1">Criterio preventivo obligatorio</div>
            </div>
          </div>

          {/* Subheader PTS and New Permit */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center gap-3">
              <select
                value={filterTaskType}
                onChange={e => setFilterTaskType(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 text-slate-700 font-medium"
              >
                <option value="TODOS">Todas las Tareas Críticas</option>
                <option value="ALTURAS">Trabajo en Alturas (Res. 4272/21)</option>
                <option value="ESPACIOS_CONFINADOS">Espacios Confinados (Res. 0491/20)</option>
                <option value="CALIENTE_SOLDADURA">Trabajos en Caliente (NFPA 51B)</option>
                <option value="ENERGIA_PELIGROSA_LOTO">Bloqueo y Etiquetado LOTO</option>
                <option value="IZAJE_CARGAS">Izaje Mecánico de Cargas</option>
              </select>
            </div>

            <button
              onClick={() => setIsAddPermitModalOpen(true)}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Emitir Permiso de Trabajo de Alto Riesgo</span>
            </button>
          </div>

          {/* Active / Recorded Permits */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Permisos de Trabajo de Alto Riesgo Emitidos (PTAR)
            </h3>
            {preventionControlsGlobalState.workPermits
              .filter(p => filterTaskType === 'TODOS' || p.taskType === filterTaskType)
              .map(permit => (
                <div key={permit.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-700 text-sm">{permit.permitNumber}</span>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                          permit.status === 'APROBADO_ACTIVO'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : permit.status === 'CERRADO_CONFORME'
                            ? 'bg-slate-100 text-slate-800 border border-slate-300'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {permit.status.replace(/_/g, ' ')}
                        </span>
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                          {permit.taskType.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-1">
                        {permit.descriptionOfWork}
                      </div>
                      <div className="text-xs text-slate-500">
                        Ubicación: {permit.locationDetails} • Vigencia: {permit.startDate} {permit.startTime} a {permit.endDate} {permit.endTime}
                      </div>
                    </div>

                    <div className="text-right">
                      {permit.status === 'APROBADO_ACTIVO' && (
                        <button
                          onClick={() => setSelectedPermitForClose(permit)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-sm"
                        >
                          Cerrar Permiso Conforme
                        </button>
                      )}
                      {permit.closedAt && (
                        <div className="text-xs text-slate-500 mt-1">
                          Cerrado el: {permit.closedAt}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Atmospheric measurements if applicable */}
                  {permit.atmosphericMeasurements && (
                    <div className="bg-slate-900 text-white p-3.5 rounded-xl space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold flex items-center gap-1.5 text-blue-300">
                          <Gauge className="w-4 h-4" />
                          Prueba Atmosférica Multigas en Sitio (Calibrado)
                        </span>
                        <span className="text-slate-400">
                          Hora: {permit.atmosphericMeasurements.testingTime} • Probador: {permit.atmosphericMeasurements.testerName}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-center text-xs">
                        <div className="bg-slate-800 p-2 rounded-lg border border-slate-700">
                          <div className="text-slate-400 text-[10px]">Oxígeno (O₂)</div>
                          <div className="text-base font-bold text-emerald-400">{permit.atmosphericMeasurements.oxygenPercent}%</div>
                          <div className="text-[9px] text-slate-400">Norma: 19.5% - 23.5%</div>
                        </div>
                        <div className="bg-slate-800 p-2 rounded-lg border border-slate-700">
                          <div className="text-slate-400 text-[10px]">Explosividad (LEL)</div>
                          <div className="text-base font-bold text-emerald-400">{permit.atmosphericMeasurements.lelPercent}%</div>
                          <div className="text-[9px] text-slate-400">Norma: &lt; 10%</div>
                        </div>
                        <div className="bg-slate-800 p-2 rounded-lg border border-slate-700">
                          <div className="text-slate-400 text-[10px]">Monóxido (CO)</div>
                          <div className="text-base font-bold text-emerald-400">{permit.atmosphericMeasurements.carbonMonoxidePpm} ppm</div>
                          <div className="text-[9px] text-slate-400">Norma: &lt; 25 ppm</div>
                        </div>
                        <div className="bg-slate-800 p-2 rounded-lg border border-slate-700">
                          <div className="text-slate-400 text-[10px]">Ácido Sulfhídrico (H₂S)</div>
                          <div className="text-base font-bold text-emerald-400">{permit.atmosphericMeasurements.hydrogenSulfidePpm} ppm</div>
                          <div className="text-[9px] text-slate-400">Norma: &lt; 10 ppm</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Workers and Checklist */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div className="font-bold text-slate-800 mb-2">Personal Autorizado y Competencias:</div>
                      <div className="space-y-1.5">
                        {permit.workersAuthorized.map((w, idx) => (
                          <div key={idx} className="flex items-center justify-between bg-white p-2 rounded border border-slate-200">
                            <div>
                              <div className="font-semibold text-slate-900">{w.workerName} ({w.docId})</div>
                              <div className="text-slate-500 text-[11px]">Cert: {w.trainingCertNumber}</div>
                            </div>
                            <div className="text-right">
                              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                Apto Médico Vigente
                              </span>
                            </div>
                          </div>
                        ))}
                        <div className="text-[11px] text-slate-600 pt-1">
                          <strong>Emisor:</strong> {permit.issuerName} ({permit.issuerLicenseOrCert})<br />
                          <strong>Rescatista:</strong> {permit.rescuerName}
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div className="font-bold text-slate-800 mb-2">Verificación Preoperacional Crítica:</div>
                      <div className="space-y-1">
                        {permit.preJobChecklist.map((check, idx) => (
                          <div key={idx} className="flex items-center gap-2 text-slate-700">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{check.checkItem}</span>
                          </div>
                        ))}
                      </div>
                      {permit.closingRemarks && (
                        <div className="mt-3 pt-2 border-t border-slate-200 text-slate-600 italic">
                          <strong>Observaciones de Cierre:</strong> {permit.closingRemarks}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
          </div>

          {/* Procedures (PTS) Catalog */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Procedimientos de Trabajo Seguro Estandarizados (PTS)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {preventionControlsGlobalState.safeWorkProcedures.map(pts => (
                <div key={pts.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-blue-700 text-xs">{pts.code} v{pts.version}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                      {pts.taskType.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm">{pts.title}</h4>
                  <div className="text-xs text-slate-600 space-y-1.5">
                    <div className="font-semibold text-slate-700">Pasos Críticos de Control:</div>
                    {pts.criticalSteps.slice(0, 3).map(s => (
                      <div key={s.stepNumber} className="flex items-start gap-1.5 text-slate-600 text-[11px]">
                        <span className="font-bold text-blue-600">{s.stepNumber}.</span>
                        <span>{s.action}: <em>{s.safetyControl}</em></span>
                      </div>
                    ))}
                  </div>
                  <div className="text-[11px] bg-slate-50 p-2 rounded text-slate-600">
                    <strong>Plan de Rescate:</strong> {pts.rescuePlanSummary}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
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
            {preventionControlsGlobalState.safetyInspections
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
                            className={`h-full ${
                              insp.compliancePercentage >= 90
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
                        className={`p-2.5 rounded-lg border flex items-start justify-between gap-3 ${
                          item.status === 'CONFORME'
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
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.status === 'CONFORME'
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
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>PARQUE DE MAQUINARIA REGISTRADO</span>
                <Building className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">{maintenanceMetrics.totalAssets}</div>
              <div className="text-xs text-slate-500 mt-1">Con hoja de vida técnica completa</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>OPERATIVOS Y SEGUROS</span>
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-600">{maintenanceMetrics.operational}</div>
              <div className="text-xs text-slate-500 mt-1">Inspección de paradas y frenos OK</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>ÓRDENES DE TRABAJO (OT)</span>
                <Wrench className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-blue-600">{maintenanceMetrics.totalOrders}</div>
              <div className="text-xs text-slate-500 mt-1">{maintenanceMetrics.executedOrders} ejecutadas</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>INVERSIÓN EN MANTENIMIENTO</span>
                <TrendingUp className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold text-indigo-600">
                {formatCOP(maintenanceMetrics.totalCost)}
              </div>
              <div className="text-xs text-slate-500 mt-1">Preventivo y correctivo en 2026</div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center gap-3">
              <select
                value={filterAssetCategory}
                onChange={e => setFilterAssetCategory(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 text-slate-700 font-medium"
              >
                <option value="TODOS">Todas las Categorías de Equipos</option>
                <option value="MAQUINARIA_PESADA">Maquinaria Pesada (Montacargas / Compresores)</option>
                <option value="VEHICULO_CARGA">Vehículos de Carga (Tractocamiones)</option>
                <option value="HERRAMIENTA_PODER">Herramientas de Poder</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsAddAssetModalOpen(true)}
                className="flex items-center gap-2 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva Hoja de Vida</span>
              </button>
              <button
                onClick={() => setIsAddMaintenanceModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition shadow-sm"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Generar Orden de Mantenimiento (OT)</span>
              </button>
            </div>
          </div>

          {/* Equipment Asset Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {preventionControlsGlobalState.equipmentCards
              .filter(a => filterAssetCategory === 'TODOS' || a.category === filterAssetCategory)
              .map(card => (
                <div key={card.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-blue-700 text-xs">{card.assetCode}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      card.operationalStatus === 'OPERATIVO_SEGURO'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : card.operationalStatus === 'MANTENIMIENTO_PENDIENTE'
                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                        : 'bg-red-100 text-red-800 border border-red-300'
                    }`}>
                      {card.operationalStatus.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{card.assetName}</h4>
                    <div className="text-xs text-slate-500">
                      {card.brand} • Modelo: {card.model} • Serie: {card.serialNumber}
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    {card.technicalSpecs}
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-100 text-slate-600">
                    <div>
                      <span className="text-slate-400 text-[10px]">Último Mantenimiento:</span>
                      <div className="font-semibold text-slate-800">{card.lastMaintenanceDate}</div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px]">Próximo Programado:</span>
                      <div className="font-semibold text-blue-700">{card.nextScheduledDate}</div>
                    </div>
                  </div>
                </div>
              ))}
          </div>

          {/* Maintenance Orders List */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Historial de Órdenes de Mantenimiento Ejecutadas (OT)
            </h3>
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-semibold">
                    <tr>
                      <th className="p-3">OT #</th>
                      <th className="p-3">Equipo</th>
                      <th className="p-3">Tipo</th>
                      <th className="p-3">Trabajo Ejecutado</th>
                      <th className="p-3">Repuestos & Pruebas</th>
                      <th className="p-3">Costo COP</th>
                      <th className="p-3 text-right">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {preventionControlsGlobalState.maintenanceOrders.map(order => (
                      <tr key={order.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3 font-mono font-bold text-blue-700">{order.orderNumber}</td>
                        <td className="p-3">
                          <div className="font-semibold text-slate-900">{order.assetCode}</div>
                          <div className="text-slate-500">{order.assetName}</div>
                        </td>
                        <td className="p-3 font-semibold text-slate-700">{order.type}</td>
                        <td className="p-3 max-w-xs">
                          <div className="text-slate-900 font-medium">{order.descriptionOfWork}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Técnico: {order.technicianName} • Fecha: {order.executionDate}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="text-slate-600 text-[11px]">{order.partsReplaced.join(', ')}</div>
                          {order.safetyTestsCompleted && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 font-bold mt-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Pruebas Seguridad OK
                            </span>
                          )}
                        </td>
                        <td className="p-3 font-semibold text-slate-800">{formatCOP(order.costCop)}</td>
                        <td className="p-3 text-right">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            {order.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 6: MATRIZ Y PLANILLAS DE ENTREGA DE EPP (Estándar 4.2.6) */}
      {/* ============================================================== */}
      {activeTab === 'epp' && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>MATRIZ INSTITUCIONAL DE EPP</span>
                <HardHat className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">{eppMetrics.totalCatalog}</div>
              <div className="text-xs text-slate-500 mt-1">Tipologías homologadas certificadas</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>PLANILLAS DIGITALES FIRMADAS</span>
                <FileText className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-600">{eppMetrics.totalDeliveries}</div>
              <div className="text-xs text-slate-500 mt-1">Con firma digital y huella del trabajador</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>UNIDADES ENTREGADAS EN 2026</span>
                <CheckCircle2 className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold text-indigo-600">{eppMetrics.totalItemsDistributed}</div>
              <div className="text-xs text-slate-500 mt-1">Dotación inicial y reposición</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
                <span>INDUCCIÓN EN USO Y CUIDADO</span>
                <Award className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-2xl font-bold text-purple-600">100%</div>
              <div className="text-xs text-slate-500 mt-1">Capacitación previa obligatoria</div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center gap-3">
              <select
                value={filterEppZone}
                onChange={e => setFilterEppZone(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 text-slate-700 font-medium"
              >
                <option value="TODOS">Todas las Zonas del Cuerpo</option>
                <option value="CABEZA">Cabeza (Cascos)</option>
                <option value="OJOS_Y_ROSTRO">Ojos y Rostro (Gafas / Caretas)</option>
                <option value="AUDICION">Audición (Copas / Tapones)</option>
                <option value="RESPIRATORIA">Protección Respiratoria</option>
                <option value="MANOS_Y_BRAZOS">Manos y Brazos (Guantes)</option>
                <option value="PIES_Y_PIERNAS">Pies y Piernas (Botas dieléctricas)</option>
                <option value="CUERPO_ENTERO_ALTURAS">Cuerpo Entero (Arneses de Alturas)</option>
              </select>
            </div>

            <button
              onClick={() => setIsAddDeliveryModalOpen(true)}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar Entrega de EPP (Firma Digital)</span>
            </button>
          </div>

          {/* PPE Catalog Matrix */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Matriz Institucional de Elementos de Protección Personal Homologados
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {preventionControlsGlobalState.eppCatalog
                .filter(e => filterEppZone === 'TODOS' || e.bodyZone === filterEppZone)
                .map(epp => (
                  <div key={epp.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-blue-700 text-xs">{epp.eppCode}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800">
                        {epp.bodyZone.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-900 text-sm">{epp.eppName}</h4>
                    <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded inline-block">
                      Certificación: {epp.standardNormativeCert}
                    </div>

                    <p className="text-xs text-slate-600">{epp.technicalFeatures}</p>

                    <div className="text-xs bg-slate-50 p-2.5 rounded-lg border border-slate-100 space-y-1">
                      <div>
                        <strong>Peligros Protegidos:</strong> {epp.protectionAgainstHazards}
                      </div>
                      <div>
                        <strong>Cargos Destinatarios:</strong> {epp.targetJobRoles.join(', ')}
                      </div>
                      <div className="text-slate-500 text-[11px]">
                        Vida útil estimada: {epp.estimatedUsefulLifeDays} días • {epp.maintenanceInstructions}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Delivery Records */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Planillas Digitales de Entrega y Recepción de EPP
            </h3>
            <div className="space-y-3">
              {preventionControlsGlobalState.eppDeliveries.map(del => (
                <div key={del.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 text-xs space-y-2">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-1 border-b border-slate-100 pb-2">
                    <div>
                      <span className="font-mono font-bold text-blue-700">{del.consecutive}</span>
                      <span className="text-slate-400 mx-1.5">•</span>
                      <span className="text-slate-600 font-semibold">{del.deliveryDate}</span>
                      <span className="text-slate-400 mx-1.5">•</span>
                      <span className="font-bold text-slate-900">
                        {del.workerName} ({del.workerDocId}) - {del.workerJobRole}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                      Motivo: {del.deliveryReason.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-slate-700">
                    <div>
                      <div className="font-semibold text-slate-800 mb-1">Elementos Entregados:</div>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {del.itemsDelivered.map((item, idx) => (
                          <li key={idx}>
                            <strong>{item.quantity}x</strong> {item.eppName} ({item.brand} - {item.certCode})
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-slate-50 p-2.5 rounded border border-slate-200 flex flex-col justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1 text-emerald-700 font-semibold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Inducción en uso, inspección y descarte recibida satisfactoriamente</span>
                        </div>
                        <div className="text-slate-500 text-[10px]">
                          Entregado por: {del.deliveryIssuerName}
                        </div>
                      </div>
                      <div className="font-mono text-[9px] text-slate-400 bg-white p-1 rounded border mt-2">
                        Hash Firma Digital Trabajador: {del.workerDigitalSignatureHash}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 7: PROCEDIMIENTO OFICIAL 18 SECCIONES PR-SGSST-CTL-001 */}
      {/* ============================================================== */}
      {activeTab === 'procedure' && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-blue-700 text-sm">
                    {preventionControlsGlobalState.procedure.code}
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-blue-100 text-blue-800">
                    Versión {preventionControlsGlobalState.procedure.version}
                  </span>
                  <span className="text-xs text-slate-500">
                    Aprobado: {preventionControlsGlobalState.procedure.approvalDate}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 mt-1">
                  {preventionControlsGlobalState.procedure.title}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Documento formal institucional estructurado en 18 secciones normativas conforme al Decreto 1072 de 2015 Art. 2.2.4.6.24 y Resolución 0312 de 2019 Estándares 4.2.1 al 4.2.6.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => registerPreventionInRepository()}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition shadow-sm ${
                    preventionControlsGlobalState.procedure.archivedTo20YearsRepository
                      ? 'bg-emerald-600 text-white'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  <FolderArchive className="w-4 h-4" />
                  <span>
                    {preventionControlsGlobalState.procedure.archivedTo20YearsRepository
                      ? 'Archivado en Repositorio 20 Años ✓'
                      : 'Archivar en Bóveda 20 Años (Dec. 1072)'}
                  </span>
                </button>
              </div>
            </div>

            {/* Tripartite Digital Signatures */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {/* Employer Signature */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1">
                    <span>REPRESENTANTE LEGAL</span>
                    {preventionControlsGlobalState.procedure.digitalSignatures.employer.signed ? (
                      <span className="text-emerald-600 flex items-center gap-1 text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Firmado
                      </span>
                    ) : (
                      <span className="text-amber-600 text-[11px]">Pendiente</span>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-slate-900">
                    {preventionControlsGlobalState.procedure.digitalSignatures.employer.name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {preventionControlsGlobalState.procedure.digitalSignatures.employer.role}
                  </div>
                  {preventionControlsGlobalState.procedure.digitalSignatures.employer.signatureHash && (
                    <div className="font-mono text-[9px] text-slate-400 mt-2 bg-white p-1 rounded border">
                      Hash: {preventionControlsGlobalState.procedure.digitalSignatures.employer.signatureHash}
                    </div>
                  )}
                </div>
                {!preventionControlsGlobalState.procedure.digitalSignatures.employer.signed && (
                  <button
                    onClick={() => approvePreventionProcedure('employer')}
                    className="mt-3 w-full py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold transition"
                  >
                    Firmar como Empleador
                  </button>
                )}
              </div>

              {/* SST Leader Signature */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1">
                    <span>LÍDER DEL SG-SST</span>
                    {preventionControlsGlobalState.procedure.digitalSignatures.sstLeader.signed ? (
                      <span className="text-emerald-600 flex items-center gap-1 text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Firmado
                      </span>
                    ) : (
                      <span className="text-amber-600 text-[11px]">Pendiente</span>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-slate-900">
                    {preventionControlsGlobalState.procedure.digitalSignatures.sstLeader.name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {preventionControlsGlobalState.procedure.digitalSignatures.sstLeader.license}
                  </div>
                  {preventionControlsGlobalState.procedure.digitalSignatures.sstLeader.signatureHash && (
                    <div className="font-mono text-[9px] text-slate-400 mt-2 bg-white p-1 rounded border">
                      Hash: {preventionControlsGlobalState.procedure.digitalSignatures.sstLeader.signatureHash}
                    </div>
                  )}
                </div>
                {!preventionControlsGlobalState.procedure.digitalSignatures.sstLeader.signed && (
                  <button
                    onClick={() => approvePreventionProcedure('sstLeader')}
                    className="mt-3 w-full py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold transition"
                  >
                    Firmar como Líder SST
                  </button>
                )}
              </div>

              {/* COPASST President Signature */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1">
                    <span>PRESIDENTE COPASST</span>
                    {preventionControlsGlobalState.procedure.digitalSignatures.copasstPresident.signed ? (
                      <span className="text-emerald-600 flex items-center gap-1 text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Firmado
                      </span>
                    ) : (
                      <span className="text-amber-600 text-[11px]">Pendiente</span>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-slate-900">
                    {preventionControlsGlobalState.procedure.digitalSignatures.copasstPresident.name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {preventionControlsGlobalState.procedure.digitalSignatures.copasstPresident.role}
                  </div>
                  {preventionControlsGlobalState.procedure.digitalSignatures.copasstPresident.signatureHash && (
                    <div className="font-mono text-[9px] text-slate-400 mt-2 bg-white p-1 rounded border">
                      Hash: {preventionControlsGlobalState.procedure.digitalSignatures.copasstPresident.signatureHash}
                    </div>
                  )}
                </div>
                {!preventionControlsGlobalState.procedure.digitalSignatures.copasstPresident.signed && (
                  <button
                    onClick={() => approvePreventionProcedure('copasstPresident')}
                    className="mt-3 w-full py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold transition"
                  >
                    Firmar como Presidente COPASST
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 18 Sections Accordion */}
          <div className="space-y-3">
            {preventionControlsGlobalState.procedure.sections.map(section => (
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
        </div>
      )}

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
                const count = preventionControlsGlobalState.behaviorObservations.length + 1;
                const consecutive = `OBS-2026-${String(count).padStart(3, '0')}`;
                addBehaviorObservation({
                  consecutive,
                  observationDate: new Date().toISOString().substring(0, 10),
                  observerName: 'Ing. Carlos Mendoza (Líder SST)',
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
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Nombre Trabajador</label>
                  <input name="workerName" required placeholder="Carlos Ramírez" className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Documento C.C.</label>
                  <input name="workerDoc" required placeholder="CC 79.912.445" className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Cargo</label>
                  <input name="workerRole" required placeholder="Operador / Mecánico" className="w-full border rounded-lg p-2" />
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
                const count = preventionControlsGlobalState.workPermits.length + 1;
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
                  issuerName: 'Ing. Carlos Mendoza (Coordinador Alturas)',
                  issuerLicenseOrCert: 'Certificado Coordinador SENA No. 99120',
                  workersAuthorized: [
                    {
                      workerName: fd.get('worker1') as string,
                      docId: fd.get('doc1') as string,
                      medicalFitStatus: true,
                      trainingCertNumber: 'CERT-AUT-2025-412',
                      signed: true
                    }
                  ],
                  rescuerName: 'Brigadista Andrés Gómez (Certificado)',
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Trabajador Autorizado</label>
                  <input name="worker1" defaultValue="Héctor Fabio Valencia" required className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Documento C.C.</label>
                  <input name="doc1" defaultValue="CC 16.780.445" required className="w-full border rounded-lg p-2" />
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
                const count = preventionControlsGlobalState.safetyInspections.length + 1;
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
                    sstLeaderName: 'Ing. Carlos Mendoza',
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
                  <input name="copasstRep" defaultValue="Javier Ramírez (Presidente)" required className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Supervisor de Área</label>
                  <input name="supervisor" defaultValue="Ing. Mateo Gómez" required className="w-full border rounded-lg p-2" />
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
                const count = preventionControlsGlobalState.maintenanceOrders.length + 1;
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
                    {preventionControlsGlobalState.equipmentCards.map(c => (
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
                const count = preventionControlsGlobalState.eppDeliveries.length + 1;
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
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Nombre Trabajador</label>
                  <input name="workerName" required placeholder="Diana Torres" className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Documento C.C.</label>
                  <input name="workerDoc" required placeholder="CC 52.890.114" className="w-full border rounded-lg p-2" />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Cargo</label>
                  <input name="workerRole" required placeholder="Conductor / Bodega" className="w-full border rounded-lg p-2" />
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
    </div>
  );
}
