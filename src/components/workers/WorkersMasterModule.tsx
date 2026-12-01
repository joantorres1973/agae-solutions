'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { MasterWorker, WorkScheduleType, WorkDayCode, WorkerScheduleHistoryEntry } from '@/types/worker';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  ShieldCheck,
  AlertTriangle,
  FileText,
  HardHat,
  ChevronRight,
  ExternalLink,
  Award,
  Clock,
  Download,
  Building,
  CheckCircle2,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Sparkles,
  HeartPulse,
  Edit,
  FileSpreadsheet,
  Lock,
  FolderTree,
  ClipboardList
} from 'lucide-react';
import { WorkerFormModal } from './WorkerFormModal';
import { WorkerDigitalDossierModal } from './WorkerDigitalDossierModal';
import { WorkerBulkImportModal } from './WorkerBulkImportModal';
import { WorkersOrgChartView } from './WorkersOrgChartView';
import { WorkersSociodemographicView } from './WorkersSociodemographicView';
import { exportWorkersDirectoryExcel } from '@/lib/export-matrices-excel';

export const WorkersMasterModule: React.FC = () => {
  const { workers, organization, sstResponsible, updateWorker, showNotification } = useApp();
  const { isDemo } = useAuth();
  const [isBulkScheduleOpen, setIsBulkScheduleOpen] = useState(false);
  const [bulkWorkerIds, setBulkWorkerIds] = useState<string[]>([]);
  const [bulkScheduleType, setBulkScheduleType] = useState<WorkScheduleType>('LUNES_VIERNES');
  const [bulkWorkDays, setBulkWorkDays] = useState<WorkDayCode[]>(['LUN', 'MAR', 'MIE', 'JUE', 'VIE']);
  const [bulkHoursPerDay, setBulkHoursPerDay] = useState<number>(8);
  const [bulkEffectiveDate, setBulkEffectiveDate] = useState<string>(new Date().toISOString().substring(0, 10));

  // Pestaña activa del módulo: Directorio vs Organigrama vs Perfil Sociodemográfico
  const [activeModuleTab, setActiveModuleTab] = useState<'DIRECTORY' | 'ORG_CHART' | 'SOCIODEMOGRAPHIC'>('DIRECTORY');

  // Search & filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVO' | 'INACTIVO'>('ACTIVO');
  const [siteFilter, setSiteFilter] = useState<string>('ALL');
  const [processFilter, setProcessFilter] = useState<string>('ALL');
  const [areaFilter, setAreaFilter] = useState<string>('ALL');
  const [alertsOnly, setAlertsOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'GRID' | 'TABLE'>('GRID');

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [editingWorker, setEditingWorker] = useState<MasterWorker | null>(null);
  const [selectedDossierWorkerId, setSelectedDossierWorkerId] = useState<string | null>(null);
  const [dossierInitialTab, setDossierInitialTab] = useState<'SUMMARY' | 'DOCS' | 'ACADEMIC' | 'PERSONAL' | 'LABOR' | 'SST' | 'AUDIT'>('SUMMARY');
  const [returnToDossierWorkerId, setReturnToDossierWorkerId] = useState<string | null>(null);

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
          data.code === 'FT-SGSST-EPP-008' ||
          data.subView === 'EPP_DELIVERY_FORMAT' ||
          data.subView === 'SST_DOSSIER'
        ) {
          const targetWorker = workers.find(w => w.status === 'ACTIVO') || workers[0];
          if (targetWorker) {
            setDossierInitialTab('SST');
            setSelectedDossierWorkerId(targetWorker.id);
          }
        }
      } catch {
        // ignore
      }
    };
    applyDeepLink();
    const handleDocDeepLink = (e: Event) => applyDeepLink((e as CustomEvent).detail);
    window.addEventListener('agae-doc-deeplink', handleDocDeepLink);

    const checkSubTab = () => {
      try {
        const subTab = sessionStorage.getItem('agae_workers_subtab');
        if (subTab === 'SOCIODEMOGRAPHIC' || subTab === 'ORG_CHART' || subTab === 'DIRECTORY') {
          setActiveModuleTab(subTab);
          sessionStorage.removeItem('agae_workers_subtab');
        }
      } catch {
        // ignore
      }
    };
    checkSubTab();
    window.addEventListener('agae-workers-subtab', checkSubTab);

    return () => {
      window.removeEventListener('agae-doc-deeplink', handleDocDeepLink);
      window.removeEventListener('agae-workers-subtab', checkSubTab);
    };
  }, [workers]);

  const handleEditWorker = (w: MasterWorker, fromDossier = false) => {
    if (fromDossier) {
      setReturnToDossierWorkerId(w.id);
      setSelectedDossierWorkerId(null);
    } else {
      setReturnToDossierWorkerId(null);
    }
    setEditingWorker(w);
    setIsFormModalOpen(true);
  };

  // Distinct areas
  const areas = useMemo(() => {
    return Array.from(new Set(workers.map(w => w.area))).filter(Boolean);
  }, [workers]);

  // Overall metrics
  const activeWorkersCount = useMemo(() => {
    return workers.filter(w => w.status === 'ACTIVO').length;
  }, [workers]);

  const workersWithAlerts = useMemo(() => {
    const now = new Date().getTime();
    return workers.filter(w => {
      const hasDocAlert = w.digitalDocuments.some(d => {
        if (!d.expiryDate) return false;
        const diff = Math.ceil((new Date(d.expiryDate).getTime() - now) / (1000 * 60 * 60 * 24));
        return diff <= 30;
      });
      const hasCertAlert = w.certifications.some(c => {
        if (!c.expiryDate) return false;
        const diff = Math.ceil((new Date(c.expiryDate).getTime() - now) / (1000 * 60 * 60 * 24));
        return diff <= 30;
      });
      const hasExamAlert = w.occupationalExams.some(e => {
        if (!e.nextExamDate) return false;
        const diff = Math.ceil((new Date(e.nextExamDate).getTime() - now) / (1000 * 60 * 60 * 24));
        return diff <= 30;
      });
      return hasDocAlert || hasCertAlert || hasExamAlert;
    });
  }, [workers]);

  const totalTrainingsDone = useMemo(() => {
    return workers.reduce((acc, w) => acc + w.trainings.filter(t => t.approved).length, 0);
  }, [workers]);

  const totalEppDeliveriesDone = useMemo(() => {
    return workers.reduce((acc, w) => acc + w.eppDeliveries.length, 0);
  }, [workers]);

  // Filtered workers list
  const filteredWorkers = useMemo(() => {
    return workers.filter(w => {
      if (statusFilter !== 'ALL' && w.status !== statusFilter) return false;
      if (siteFilter !== 'ALL' && w.siteId !== siteFilter) return false;
      if (processFilter !== 'ALL' && w.processId !== processFilter) return false;
      if (areaFilter !== 'ALL' && w.area !== areaFilter) return false;

      if (alertsOnly) {
        const isAlerted = workersWithAlerts.some(aw => aw.id === w.id);
        if (!isAlerted) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const fullName = `${w.firstName} ${w.lastName}`.toLowerCase();
        const doc = (w.docNumber || '').toLowerCase();
        const pos = (w.position || '').toLowerCase();
        const area = (w.area || '').toLowerCase();
        const proc = (w.processName || '').toLowerCase();
        if (!fullName.includes(q) && !doc.includes(q) && !pos.includes(q) && !area.includes(q) && !proc.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [workers, statusFilter, siteFilter, areaFilter, alertsOnly, searchQuery, workersWithAlerts]);

  const handleExportCsv = async () => {
    try {
      await exportWorkersDirectoryExcel({
        workers: filteredWorkers,
        organization,
        sstResponsible
      });
      showNotification('Directorio de la Base Maestra exportado en Excel (.xlsx) con encabezado, fórmulas y firmas');
    } catch (err) {
      console.error('Error exportando Base Maestra a Excel:', err);
      showNotification('Error al exportar el directorio a Excel', 'warning');
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner Principal Transversal */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-50 via-white to-slate-50 border border-emerald-200 relative overflow-hidden shadow-xl">
        <div className="absolute right-0 top-0 bottom-0 w-80 bg-gradient-to-l from-emerald-100/70 to-transparent pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-700 border border-emerald-200 tracking-wider">
                Estándar 3.1.1 • Perfil Sociodemográfico y Expediente Laboral
              </span>
              <span className="text-xs text-slate-600">
                Decreto 1072 de 2015 Art. 2.2.4.6.12 • Resolución 0312 de 2019
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              <Users className="w-6 h-6 text-emerald-700" />
              <span>Base Maestra de Trabajadores</span>
            </h1>
            <p className="text-xs text-slate-700 max-w-3xl leading-relaxed">
              Registra a cada trabajador <strong>una sola vez</strong>. Cada proceso de la plataforma
              (SG-SST Res. 0312, Capacitaciones, EPP, Exámenes Ocupacionales, COPASST, Seguridad Vial PESV,
              Gestión Ambiental y ACPM) alimenta automáticamente su expediente digital sin doble digitación.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-center">
            <button
              type="button"
              onClick={() =>
                setActiveModuleTab(
                  activeModuleTab === 'SOCIODEMOGRAPHIC' ? 'DIRECTORY' : 'SOCIODEMOGRAPHIC'
                )
              }
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all shadow-xs cursor-pointer ${
                activeModuleTab === 'SOCIODEMOGRAPHIC'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white hover:bg-emerald-50 text-emerald-800 border-emerald-300'
              }`}
              title="Encuesta tipo Google Forms y consolidado del Perfil Sociodemográfico (Estándar 3.1.1)"
            >
              <ClipboardList className="w-4 h-4" />
              <span>Perfil Sociodemográfico</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModuleTab(activeModuleTab === 'ORG_CHART' ? 'DIRECTORY' : 'ORG_CHART')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all shadow-xs cursor-pointer ${
                activeModuleTab === 'ORG_CHART'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white hover:bg-emerald-50 text-emerald-800 border-emerald-300'
              }`}
              title="Ver y descargar el Organigrama de la empresa"
            >
              <FolderTree className="w-4 h-4" />
              <span>{activeModuleTab === 'ORG_CHART' ? 'Ver Directorio' : 'Ver Organigrama'}</span>
            </button>

            <button
              onClick={handleExportCsv}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 border border-slate-300 transition-colors shadow-sm"
              title="Descargar listado en Excel / CSV"
            >
              <Download className="w-4 h-4" />
              <span>Exportar Directorio</span>
            </button>

            <button
              disabled={isDemo}
              onClick={() => {
                if (isDemo) return;
                setBulkWorkerIds(filteredWorkers.map(w => w.id));
                setIsBulkScheduleOpen(true);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all shadow-xs ${
                isDemo
                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-50'
                  : 'bg-teal-50 hover:bg-teal-100 text-teal-800 border-teal-300 cursor-pointer'
              }`}
              title="Asignar jornada laboral masivamente a un grupo de trabajadores"
            >
              <Clock className="w-4 h-4 text-teal-700" />
              <span>Jornada Masiva</span>
            </button>

            <button
              disabled={isDemo}
              onClick={() => {
                if (isDemo) return;
                setIsBulkImportOpen(true);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all shadow-xs ${
                isDemo
                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-50'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300 cursor-pointer'
              }`}
              title={isDemo ? 'Desactivado en modo Demostración (Solo Lectura)' : 'Carga masiva de trabajadores desde archivo Excel (.xlsx, .xls o .csv)'}
            >
              {isDemo ? <Lock className="w-3.5 h-3.5 text-slate-400" /> : <FileSpreadsheet className="w-4 h-4 text-emerald-700" />}
              <span>Carga Masiva Excel</span>
            </button>

            <button
              disabled={isDemo}
              onClick={() => {
                if (isDemo) return;
                setEditingWorker(null);
                setIsFormModalOpen(true);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-lg ${
                isDemo
                  ? 'bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed opacity-60'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-slate-900/5 hover:shadow-slate-900/5 cursor-pointer'
              }`}
              title={isDemo ? 'Desactivado en modo Demostración (Solo Lectura)' : 'Nuevo Trabajador'}
            >
              {isDemo ? <Lock className="w-3.5 h-3.5 text-slate-500" /> : <UserPlus className="w-4 h-4" />}
              <span>Nuevo Trabajador</span>
            </button>
          </div>
        </div>

        {/* Principios clave */}
        <div className="mt-4 pt-3 border-t border-slate-200 flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
            <span>UN TRABAJADOR = UN PERFIL ÚNICO</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
            <span>UN DATO → MÚLTIPLES USOS</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
            <span>EXPEDIENTE DIGITAL VINCULADO A RES. 0312</span>
          </div>
        </div>
      </div>

      {/* Tarjetas KPIs Ejecutivos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-600 uppercase font-semibold">Total Activos</span>
            <div className="text-2xl font-black text-slate-900 mt-0.5">{activeWorkersCount}</div>
            <span className="text-[10px] text-slate-600">De {workers.length} registrados</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-600 uppercase font-semibold">Alertas Documentales</span>
            <div className={`text-2xl font-black mt-0.5 ${workersWithAlerts.length > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
              {workersWithAlerts.length}
            </div>
            <span className="text-[10px] text-slate-600">Próximos a vencer / vencidos</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-600 uppercase font-semibold">Capacitaciones Aprobadas</span>
            <div className="text-2xl font-black text-emerald-700 mt-0.5">{totalTrainingsDone}</div>
            <span className="text-[10px] text-slate-600">En expedientes digitales</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-700">
            <Award className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-600 uppercase font-semibold">Entregas de EPP</span>
            <div className="text-2xl font-black text-orange-700 mt-0.5">{totalEppDeliveriesDone}</div>
            <span className="text-[10px] text-slate-600">Dotaciones certificadas</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-orange-100 border border-orange-200 flex items-center justify-center text-orange-700">
            <HardHat className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Pestañas Principales del Módulo de Trabajadores */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-1.5 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setActiveModuleTab('DIRECTORY')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeModuleTab === 'DIRECTORY'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>1. Directorio de Trabajadores & Expedientes 360°</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              activeModuleTab === 'DIRECTORY'
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {workers.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveModuleTab('ORG_CHART')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeModuleTab === 'ORG_CHART'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <FolderTree className="w-4 h-4" />
          <span>2. Organigrama</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              activeModuleTab === 'ORG_CHART'
                ? 'bg-white/20 text-white'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}
          >
            Dinámico & PDF
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveModuleTab('SOCIODEMOGRAPHIC')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeModuleTab === 'SOCIODEMOGRAPHIC'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          <span>3. Perfil Sociodemográfico (Encuesta 3.1.1)</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              activeModuleTab === 'SOCIODEMOGRAPHIC'
                ? 'bg-white/20 text-white'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}
          >
            Enlace Web & Estadísticas
          </span>
        </button>
      </div>

      {activeModuleTab === 'ORG_CHART' ? (
        <WorkersOrgChartView
          onEditWorker={w => handleEditWorker(w, false)}
          onOpenDossier={id => {
            setDossierInitialTab('SUMMARY');
            setSelectedDossierWorkerId(id);
          }}
        />
      ) : activeModuleTab === 'SOCIODEMOGRAPHIC' ? (
        <WorkersSociodemographicView
          onOpenDossier={id => {
            setDossierInitialTab('PERSONAL');
            setSelectedDossierWorkerId(id);
          }}
        />
      ) : (
        <>
          {/* Barra de Filtros y Búsqueda */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Búsqueda */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-600" />
            <input
              type="text"
              placeholder="Buscar trabajador por nombre, cédula, cargo o área..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          {/* Quick toggle views */}
          <div className="flex items-center gap-2 self-end md:self-auto">
            <button
              onClick={() => setAlertsOnly(!alertsOnly)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all ${
                alertsOnly
                  ? 'bg-amber-100 text-amber-700 border-amber-200'
                  : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Solo con Alertas ({workersWithAlerts.length})</span>
            </button>

            <div className="flex items-center bg-white border border-slate-200 rounded-xl p-0.5">
              <button
                onClick={() => setViewMode('GRID')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'GRID' ? 'bg-slate-100 text-emerald-700' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Vista en Tarjetas 360°"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('TABLE')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'TABLE' ? 'bg-slate-100 text-emerald-700' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Vista en Tabla"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Dropdowns de filtro */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t border-slate-200 text-xs">
          <div>
            <label className="block text-[10px] text-slate-600 font-semibold mb-1">Estado</label>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as any)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">Todos los Estados</option>
              <option value="ACTIVO">Activos</option>
              <option value="INACTIVO">Inactivos</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-slate-600 font-semibold mb-1">Sede / Centro</label>
            <select
              value={siteFilter}
              onChange={e => setSiteFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">Todas las Sedes</option>
              {organization.sites.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-slate-600 font-semibold mb-1">Proceso Vinculado</label>
            <select
              value={processFilter}
              onChange={e => setProcessFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">Todos los Procesos</option>
              {(organization.processes || []).map(p => (
                <option key={p.id} value={p.id}>
                  {p.code ? `${p.code} - ${p.name}` : p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-slate-600 font-semibold mb-1">Área</label>
            <select
              value={areaFilter}
              onChange={e => setAreaFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">Todas las Áreas</option>
              {areas.map(a => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
                setSiteFilter('ALL');
                setProcessFilter('ALL');
                setAreaFilter('ALL');
                setAlertsOnly(false);
              }}
              className="w-full py-1.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors text-center"
            >
              Restablecer Filtros
            </button>
          </div>
        </div>
      </div>

      {/* Resultados de la búsqueda */}
      <div className="flex items-center justify-between text-xs text-slate-600 px-1">
        <span>Mostrando <strong>{filteredWorkers.length}</strong> trabajador(es) de la Base Maestra</span>
      </div>

      {/* VISTA CUADRÍCULA 360° */}
      {viewMode === 'GRID' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workers.length === 0 ? (
            <div className="col-span-full p-12 text-center bg-white rounded-2xl border-2 border-dashed border-slate-200 space-y-4 shadow-xs">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-sm">
                <Users className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  Base Maestra de Colaboradores Lista
                </h3>
                <p className="text-xs text-slate-500">
                  Aún no tienes trabajadores registrados. Agrega a tu primer colaborador para gestionar su expediente digital 360°, exámenes ocupacionales y afiliaciones.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {!isDemo && (
                  <>
                    <button
                      onClick={() => setIsBulkImportOpen(true)}
                      className="px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold text-xs flex items-center gap-2 border border-emerald-300 transition-all cursor-pointer shadow-xs"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                      <span>Carga Masiva desde Excel</span>
                    </button>

                    <button
                      onClick={() => {
                        setEditingWorker(null);
                        setIsFormModalOpen(true);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-2 shadow-md transition-all cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>+ Registrar Individualmente</span>
                    </button>
                  </>
                )}
                {isDemo && (
                  <div className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-600" />
                    <span>Registro de trabajadores desactivado en modo demostración</span>
                  </div>
                )}
              </div>
            </div>
          ) : filteredWorkers.length === 0 ? (
            <div className="col-span-full p-12 text-center bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <Users className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">No se encontraron trabajadores con esos filtros.</p>
              <p className="text-xs text-slate-600">Prueba ajustando los términos de búsqueda o los criterios de filtrado.</p>
            </div>
          ) : (
            filteredWorkers.map(w => {
              const hasAlert = workersWithAlerts.some(aw => aw.id === w.id);

              return (
                <div
                  key={w.id}
                  onClick={() => {
                    setDossierInitialTab('SUMMARY');
                    setSelectedDossierWorkerId(w.id);
                  }}
                  className="p-4 rounded-2xl bg-slate-50 hover:bg-slate-50 border border-slate-200 hover:border-emerald-200 transition-all cursor-pointer group flex flex-col justify-between shadow-md hover:shadow-xl hover:shadow-slate-900/5"
                >
                  <div className="space-y-3">
                    {/* Top Row: Avatar & Status */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {w.photoUrl ? (
                          <img
                            src={w.photoUrl}
                            alt={w.firstName}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-300 group-hover:border-emerald-200 shrink-0 transition-colors"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-sm font-bold text-emerald-700 shrink-0">
                            {w.firstName[0]}
                            {w.lastName[0]}
                          </div>
                        )}
                        <div>
                          <h3 className="font-bold text-slate-900 text-sm group-hover:text-emerald-700 transition-colors">
                            {w.firstName} {w.lastName}
                          </h3>
                          <span className="text-[11px] text-slate-600 font-mono">
                            {w.docType} {w.docNumber}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1">
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            w.status === 'ACTIVO'
                              ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-300'
                          }`}
                        >
                          {w.status}
                        </span>
                        {hasAlert && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200 font-bold flex items-center gap-1">
                            <span>🔔</span> Alerta
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Position & Area */}
                    <div className="p-2.5 rounded-xl bg-white/80 border border-slate-200 space-y-1">
                      <div className="text-xs font-semibold text-emerald-700 truncate">
                        {w.position}
                      </div>
                      <div className="text-[11px] text-slate-600 truncate flex items-center gap-1">
                        <Building className="w-3 h-3 text-slate-600" />
                        <span>{w.area} • {w.siteName.split(' ')[0]}</span>
                      </div>
                    </div>

                    {/* Mini badges */}
                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      {w.licenses.some(l => l.type === 'LICENCIA_SST') && (
                        <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-semibold">
                          Licencia SST
                        </span>
                      )}
                      {w.certifications.some(c => c.title.includes('Alturas')) && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                          Alturas
                        </span>
                      )}
                      {w.committeeParticipations.length > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
                          Comité / COPASST
                        </span>
                      )}
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                        📁 {w.digitalDocuments.length} docs
                      </span>
                    </div>
                  </div>

                  {/* Footer Action */}
                  <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                    {!isDemo && (
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          handleEditWorker(w, false);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-slate-200 hover:border-emerald-300 font-semibold text-[11px] flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                        title="Editar datos del trabajador y responsabilidades SG-SST"
                      >
                        <Edit className="w-3 h-3 text-emerald-600" />
                        <span>Editar</span>
                      </button>
                    )}

                    <div className="flex items-center gap-1 font-semibold text-[11px] group-hover:text-emerald-700 transition-colors ml-auto">
                      <span>Ver Expediente 360°</span>
                      <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* VISTA TABLA DETALLADA */
        <div className="rounded-2xl bg-slate-50 border border-slate-200 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Trabajador</th>
                  <th className="p-3.5">Documento</th>
                  <th className="p-3.5">Cargo Actual</th>
                  <th className="p-3.5">Área / Proceso</th>
                  <th className="p-3.5">Sede</th>
                  <th className="p-3.5">Estado</th>
                  <th className="p-3.5">Documentos</th>
                  <th className="p-3.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredWorkers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-500 text-xs">
                      {workers.length === 0
                        ? 'No tienes trabajadores registrados en la base maestra aún. Haz clic en "+ Nuevo Trabajador" para registrar el primero.'
                        : 'No se encontraron trabajadores con esos criterios de búsqueda.'}
                    </td>
                  </tr>
                ) : (
                  filteredWorkers.map(w => (
                  <tr
                    key={w.id}
                    onClick={() => setSelectedDossierWorkerId(w.id)}
                    className="hover:bg-slate-100 cursor-pointer transition-colors"
                  >
                    <td className="p-3.5">
                      <div className="flex items-center gap-2.5">
                        {w.photoUrl ? (
                          <img
                            src={w.photoUrl}
                            alt={w.firstName}
                            className="w-7 h-7 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-700 text-[10px] shrink-0">
                            {w.firstName[0]}
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-slate-900">{w.firstName} {w.lastName}</div>
                          <div className="text-[10px] text-slate-600">{w.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 font-mono text-slate-700">
                      {w.docType} {w.docNumber}
                    </td>
                    <td className="p-3.5 font-semibold text-emerald-700">{w.position}</td>
                    <td className="p-3.5 text-slate-700">{w.area}</td>
                    <td className="p-3.5 text-slate-600">{w.siteName.split(' ')[0]}</td>
                    <td className="p-3.5">
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          w.status === 'ACTIVO'
                            ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-300'
                        }`}
                      >
                        {w.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-600">
                      {w.digitalDocuments.length} docs
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {!isDemo && (
                          <button
                            onClick={e => {
                              e.stopPropagation();
                              handleEditWorker(w, false);
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                            title="Editar trabajador y rol SST"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            setDossierInitialTab('SUMMARY');
                            setSelectedDossierWorkerId(w.id);
                          }}
                          className="p-1.5 text-slate-600 hover:text-emerald-700 transition-colors hover:bg-emerald-50 rounded-lg"
                          title="Ver Expediente Digital 360°"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        </div>
      )}
        </>
      )}

      {/* MODAL: Asignación Masiva de Jornada Laboral */}
      {isBulkScheduleOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-black text-slate-900">Asignación Masiva de Jornada Laboral</h3>
                <p className="text-xs text-slate-500">Asigna jornada, días habituales y fecha de aplicación conservando el historial individual.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsBulkScheduleOpen(false)}
                className="px-2.5 py-1 rounded-lg text-xs font-bold text-slate-500 hover:bg-slate-200 cursor-pointer"
              >
                Cerrar
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tipo de jornada</label>
                  <select
                    value={bulkScheduleType}
                    onChange={e => {
                      const val = e.target.value as WorkScheduleType;
                      setBulkScheduleType(val);
                      if (val === 'LUNES_VIERNES') setBulkWorkDays(['LUN', 'MAR', 'MIE', 'JUE', 'VIE']);
                      else if (val === 'LUNES_SABADO') setBulkWorkDays(['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB']);
                      else if (val === 'TURNOS_ROTATIVOS') setBulkWorkDays(['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB', 'DOM']);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="LUNES_VIERNES">Lunes a viernes</option>
                    <option value="LUNES_SABADO">Lunes a sábado</option>
                    <option value="TURNOS_ROTATIVOS">Lunes a domingo por turnos</option>
                    <option value="OTRA">Otra jornada</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Horas por día</label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    step={0.5}
                    value={bulkHoursPerDay}
                    onChange={e => setBulkHoursPerDay(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha de aplicación</label>
                  <input
                    type="date"
                    value={bulkEffectiveDate}
                    onChange={e => setBulkEffectiveDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1.5">Días habituales</label>
                <div className="flex flex-wrap gap-1.5">
                  {(['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB', 'DOM'] as WorkDayCode[]).map(day => {
                    const active = bulkWorkDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() =>
                          setBulkWorkDays(prev => (active ? prev.filter(d => d !== day) : [...prev, day]))
                        }
                        className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                          active ? 'bg-teal-700 text-white border-teal-700' : 'bg-white text-slate-600 border-slate-300'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">Trabajadores seleccionados ({bulkWorkerIds.length})</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setBulkWorkerIds(filteredWorkers.map(w => w.id))}
                      className="text-teal-700 font-bold hover:underline cursor-pointer"
                    >
                      Seleccionar filtrados
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkWorkerIds([])}
                      className="text-slate-500 font-bold hover:underline cursor-pointer"
                    >
                      Ninguno
                    </button>
                  </div>
                </div>
                <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {filteredWorkers.map(w => {
                    const checked = bulkWorkerIds.includes(w.id);
                    return (
                      <label key={w.id} className="flex items-center justify-between p-2.5 hover:bg-slate-50 cursor-pointer">
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setBulkWorkerIds(prev =>
                                checked ? prev.filter(id => id !== w.id) : [...prev, w.id]
                              )
                            }
                          />
                          <strong className="text-slate-800">{w.firstName} {w.lastName}</strong>
                          <span className="text-slate-500">• {w.area}</span>
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {w.workScheduleType ? w.workScheduleType.replace(/_/g, ' ') : 'Sin jornada'}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-slate-200 flex justify-end gap-2 bg-slate-50">
              <button
                type="button"
                onClick={() => setIsBulkScheduleOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={bulkWorkerIds.length === 0}
                onClick={() => {
                  const today = new Date().toISOString().substring(0, 10);
                  bulkWorkerIds.forEach(wId => {
                    const target = workers.find(w => w.id === wId);
                    if (!target) return;
                    const entry: WorkerScheduleHistoryEntry = {
                      id: `sch-${Date.now()}-${wId}`,
                      effectiveDate: bulkEffectiveDate || today,
                      scheduleType: bulkScheduleType,
                      workDays: bulkWorkDays,
                      hoursPerDay: bulkHoursPerDay || 8,
                      changedBy: 'Asignación Masiva Base Maestra',
                      changedAt: today
                    };
                    updateWorker(
                      wId,
                      {
                        workScheduleType: bulkScheduleType,
                        habitualWorkDays: bulkWorkDays,
                        hoursPerDay: bulkHoursPerDay || 8,
                        workScheduleEffectiveDate: bulkEffectiveDate || today,
                        workScheduleHistory: [entry, ...(target.workScheduleHistory || [])]
                      },
                      `Asignación masiva de jornada (${bulkScheduleType})`
                    );
                  });
                  showNotification(`Jornada asignada a ${bulkWorkerIds.length} trabajador(es)`, 'success');
                  setIsBulkScheduleOpen(false);
                }}
                className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                Aplicar Jornada ({bulkWorkerIds.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Carga Masiva de Trabajadores desde Excel */}
      <WorkerBulkImportModal
        isOpen={isBulkImportOpen}
        onClose={() => setIsBulkImportOpen(false)}
        onOpenWorkerDossier={(workerId, tab) => {
          setIsBulkImportOpen(false);
          setDossierInitialTab(tab || 'DOCS');
          setSelectedDossierWorkerId(workerId);
        }}
        onEditWorker={(w) => {
          setIsBulkImportOpen(false);
          handleEditWorker(w, false);
        }}
      />

      {/* MODAL: Expediente Digital 360° */}
      <WorkerDigitalDossierModal
        isOpen={!!selectedDossierWorkerId}
        workerId={selectedDossierWorkerId}
        initialTab={dossierInitialTab}
        onClose={() => {
          setSelectedDossierWorkerId(null);
          setDossierInitialTab('SUMMARY');
        }}
        onEditWorker={w => handleEditWorker(w, true)}
      />

      {/* MODAL: Formulario de Creación / Edición */}
      <WorkerFormModal
        isOpen={isFormModalOpen}
        worker={editingWorker}
        onClose={() => {
          setIsFormModalOpen(false);
          const backId = returnToDossierWorkerId;
          setReturnToDossierWorkerId(null);
          setEditingWorker(null);
          if (backId) {
            setSelectedDossierWorkerId(backId);
          }
        }}
      />
    </div>
  );
};
