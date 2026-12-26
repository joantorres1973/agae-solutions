'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import {
  Building2,
  MapPin,
  Users,
  Shield,
  CreditCard,
  Sliders,
  Check,
  Plus,
  Save,
  Layers,
  Sparkles,
  Lock,
  Globe,
  Mail,
  Phone,
  HardHat,
  Leaf,
  Car,
  Award,
  Edit2,
  Trash2,
  X,
  FolderTree,
  GitMerge,
  Network,
  Filter,
  Search,
  ArrowRight,
  Info,
  CheckCircle2,
  RotateCcw,
  AlertTriangle,
  Briefcase
} from 'lucide-react';
import { Site, Process } from '@/types';
import { ApplicabilityProfileView } from '@/components/characterization/ApplicabilityProfileView';
import { CompanyDocumentLogo } from '@/components/common/CompanyDocumentLogo';
import { UserAccessManagement } from './UserAccessManagement';
import { getPlanLimits } from '@/lib/plan-rules';

export const ConfigurationModule: React.FC = () => {
  const {
    organization,
    characterization,
    updateOrganization,
    addOrganizationArea,
    deleteOrganizationArea,
    updateOrganizationArea,
    addOrganizationProcess,
    updateOrganizationProcess,
    deleteOrganizationProcess,
    resetOrganizationProcesses,
    workers,
    toggleModule,
    showNotification
  } = useApp();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<'EMPRESA' | 'SEDES' | 'AREAS' | 'PROCESOS' | 'ROLES' | 'SUSCRIPCIONES' | 'CARACTERIZACION'>(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem('agae_config_active_tab');
      if (saved && ['EMPRESA', 'SEDES', 'AREAS', 'PROCESOS', 'ROLES', 'SUSCRIPCIONES', 'CARACTERIZACION'].includes(saved)) {
        sessionStorage.removeItem('agae_config_active_tab');
        return saved as any;
      }
    }
    return 'EMPRESA';
  });

  React.useEffect(() => {
    const checkTab = () => {
      if (typeof window === 'undefined') return;
      const saved = sessionStorage.getItem('agae_config_active_tab');
      if (saved && ['EMPRESA', 'SEDES', 'AREAS', 'PROCESOS', 'ROLES', 'SUSCRIPCIONES', 'CARACTERIZACION'].includes(saved)) {
        sessionStorage.removeItem('agae_config_active_tab');
        setActiveTab(saved as any);
      }
    };
    checkTab();
  }, []);

  // Form states
  const [name, setName] = useState(organization.name);
  const [nit, setNit] = useState(organization.nit);
  const [ciiu, setCiiu] = useState(organization.ciiu);
  const [economicActivity, setEconomicActivity] = useState(organization.economicActivity);
  const [riskLevel, setRiskLevel] = useState(organization.riskLevelArl);
  const [employeeCount, setEmployeeCount] = useState(organization.employeeCount);
  const [contractorCount, setContractorCount] = useState(organization.contractorCount);

  // Sedes management state
  const [isSiteModalOpen, setIsSiteModalOpen] = useState(false);
  const [editingSite, setEditingSite] = useState<Site | null>(null);
  const [siteFormName, setSiteFormName] = useState('');
  const [siteFormCity, setSiteFormCity] = useState('');
  const [siteFormAddress, setSiteFormAddress] = useState('');
  const [siteFormWorkers, setSiteFormWorkers] = useState('10');

  // Áreas & Departamentos management state
  const [newAreaInput, setNewAreaInput] = useState('');
  const [editingAreaName, setEditingAreaName] = useState<string | null>(null);
  const [editingAreaRenameInput, setEditingAreaRenameInput] = useState('');
  const [areaSearch, setAreaSearch] = useState('');

  // Procesos management state
  const [isProcessModalOpen, setIsProcessModalOpen] = useState(false);
  const [editingProcess, setEditingProcess] = useState<Process | null>(null);
  const [processFormCode, setProcessFormCode] = useState('');
  const [processFormName, setProcessFormName] = useState('');
  const [processFormType, setProcessFormType] = useState<'ESTRATEGICO' | 'MISIONAL' | 'APOYO' | 'EVALUACION'>('MISIONAL');
  const [processFormLeader, setProcessFormLeader] = useState('');
  const [processFormDescription, setProcessFormDescription] = useState('');
  const [processFilterType, setProcessFilterType] = useState<'TODOS' | 'ESTRATEGICO' | 'MISIONAL' | 'APOYO' | 'EVALUACION'>('TODOS');
  const [processSearch, setProcessSearch] = useState('');
  const [processViewMode, setProcessViewMode] = useState<'TABLA' | 'MAPA'>('MAPA');

  const handleAddArea = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newAreaInput.trim();
    if (!clean) {
      showNotification('Ingresa el nombre del área o departamento', 'warning');
      return;
    }
    const currentAreas = organization.areas || [];
    if (currentAreas.some(a => a.toLowerCase() === clean.toLowerCase())) {
      showNotification(`El área "${clean}" ya existe en el catálogo`, 'warning');
      return;
    }
    addOrganizationArea(clean);
    setNewAreaInput('');
    showNotification(`Área "${clean}" registrada con éxito`, 'success');
  };

  const handleStartEditArea = (area: string) => {
    setEditingAreaName(area);
    setEditingAreaRenameInput(area);
  };

  const handleSaveEditArea = (oldArea: string) => {
    const clean = editingAreaRenameInput.trim();
    if (!clean) {
      showNotification('El nombre del área no puede estar vacío', 'warning');
      return;
    }
    if (clean.toLowerCase() !== oldArea.toLowerCase()) {
      const currentAreas = organization.areas || [];
      if (currentAreas.some(a => a.toLowerCase() === clean.toLowerCase())) {
        showNotification(`Ya existe otra área llamada "${clean}"`, 'warning');
        return;
      }
    }
    updateOrganizationArea(oldArea, clean);
    setEditingAreaName(null);
    setEditingAreaRenameInput('');
    showNotification(`Área renombrada a "${clean}" y trabajadores actualizados`, 'success');
  };

  const handleDeleteArea = (area: string) => {
    const currentAreas = organization.areas || [];
    if (currentAreas.length <= 1) {
      showNotification('Debe haber al menos un área corporativa configurada', 'warning');
      return;
    }
    const linkedWorkers = workers.filter(w => (w.area || '').toLowerCase().trim() === area.toLowerCase().trim());
    if (linkedWorkers.length > 0) {
      showNotification(
        `No se puede eliminar el área "${area}" porque tiene ${linkedWorkers.length} trabajador(es) vinculado(s). Reasigna los trabajadores a otra área antes de eliminar.`,
        'warning'
      );
      return;
    }
    if (!window.confirm(`¿Confirmas eliminar el área "${area}"?`)) {
      return;
    }
    deleteOrganizationArea(area);
    showNotification(`Área "${area}" eliminada del catálogo`, 'info');
  };

  const handleLoadSuggestedAreas = () => {
    if (!window.confirm('¿Deseas restaurar las 7 áreas estándar corporativas recomendadas para el SG-SST?')) {
      return;
    }
    const defaultList = [
      'Dirección General',
      'Operaciones y Logística',
      'Administrativa y Financiera',
      'Comercial y Ventas',
      'Gestión Humana y Talento',
      'Mantenimiento e Infraestructura',
      'HSEQ y Seguridad Vial'
    ];
    const current = organization.areas || [];
    const merged = Array.from(new Set([...current, ...defaultList]));
    updateOrganization({ areas: merged });
    showNotification('Áreas corporativas sugeridas cargadas con éxito', 'success');
  };

  const handleOpenAddSite = () => {
    setEditingSite(null);
    setSiteFormName('');
    setSiteFormCity('');
    setSiteFormAddress('');
    setSiteFormWorkers('10');
    setIsSiteModalOpen(true);
  };

  const handleOpenEditSite = (site: Site) => {
    setEditingSite(site);
    setSiteFormName(site.name);
    setSiteFormCity(site.city);
    setSiteFormAddress(site.address);
    setSiteFormWorkers(String(site.workerCount || 1));
    setIsSiteModalOpen(true);
  };

  const handleSaveSite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteFormName.trim()) {
      showNotification('Por favor ingresa el nombre de la sede', 'warning');
      return;
    }

    const currentSites = organization.sites || [];
    if (editingSite) {
      const updated = currentSites.map(s =>
        s.id === editingSite.id
          ? {
              ...s,
              name: siteFormName.trim(),
              city: siteFormCity.trim() || 'Colombia',
              address: siteFormAddress.trim() || 'Dirección no especificada',
              workerCount: parseInt(siteFormWorkers) || 1
            }
          : s
      );
      updateOrganization({ sites: updated });
      showNotification(`Sede "${siteFormName}" actualizada correctamente`, 'success');
    } else {
      const newSite: Site = {
        id: `site-${Date.now()}`,
        name: siteFormName.trim(),
        city: siteFormCity.trim() || 'Colombia',
        address: siteFormAddress.trim() || 'Dirección no especificada',
        workerCount: parseInt(siteFormWorkers) || 1
      };
      updateOrganization({ sites: [...currentSites, newSite] });
      showNotification(`Nueva sede "${siteFormName}" agregada exitosamente`, 'success');
    }

    setIsSiteModalOpen(false);
    setEditingSite(null);
  };

  const handleDeleteSite = (siteId: string) => {
    if (organization.sites.length <= 1) {
      showNotification('Debe haber al menos una sede principal registrada en la empresa', 'warning');
      return;
    }
    const siteToDelete = organization.sites.find(s => s.id === siteId);
    if (!window.confirm(`¿Estás seguro de eliminar la sede "${siteToDelete?.name}"?`)) return;
    const updated = organization.sites.filter(s => s.id !== siteId);
    updateOrganization({ sites: updated });
    showNotification(`Sede "${siteToDelete?.name}" eliminada`, 'info');
  };

  const handleOpenAddProcess = () => {
    setEditingProcess(null);
    const nextCount = (organization.processes || []).length + 1;
    setProcessFormCode(`PR-${String(nextCount).padStart(2, '0')}`);
    setProcessFormName('');
    setProcessFormType('MISIONAL');
    setProcessFormLeader('');
    setProcessFormDescription('');
    setIsProcessModalOpen(true);
  };

  const handleOpenEditProcess = (proc: Process) => {
    setEditingProcess(proc);
    setProcessFormCode(proc.code || '');
    setProcessFormName(proc.name || '');
    setProcessFormType(proc.type || 'MISIONAL');
    setProcessFormLeader(proc.leader || '');
    setProcessFormDescription(proc.description || '');
    setIsProcessModalOpen(true);
  };

  const handleSaveProcess = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = processFormCode.trim().toUpperCase();
    const cleanName = processFormName.trim();
    if (!cleanCode) {
      showNotification('Por favor ingresa un código de proceso (ej. PR-OPS)', 'warning');
      return;
    }
    if (!cleanName) {
      showNotification('Por favor ingresa el nombre del proceso', 'warning');
      return;
    }

    const currentProcesses = organization.processes || [];
    // Verificar código duplicado
    const codeExists = currentProcesses.some(
      p => (p.code || '').toUpperCase() === cleanCode && (!editingProcess || p.id !== editingProcess.id)
    );
    if (codeExists) {
      showNotification(`Ya existe un proceso con el código ${cleanCode}. Utiliza un código diferente.`, 'warning');
      return;
    }

    if (editingProcess) {
      updateOrganizationProcess(editingProcess.id, {
        code: cleanCode,
        name: cleanName,
        type: processFormType,
        leader: processFormLeader.trim() || 'Líder de Proceso',
        description: processFormDescription.trim()
      });
    } else {
      addOrganizationProcess({
        code: cleanCode,
        name: cleanName,
        type: processFormType,
        leader: processFormLeader.trim() || 'Líder de Proceso',
        description: processFormDescription.trim()
      });
    }

    setIsProcessModalOpen(false);
    setEditingProcess(null);
  };

  const handleDeleteProcess = (procId: string) => {
    const currentProcesses = organization.processes || [];
    const procToDelete = currentProcesses.find(p => p.id === procId);
    if (!procToDelete) return;

    if (currentProcesses.length <= 1) {
      showNotification('Debe haber al menos un proceso registrado en la organización', 'warning');
      return;
    }

    const linkedWorkers = workers.filter(w => w.processId === procId);
    if (linkedWorkers.length > 0) {
      showNotification(
        `No se puede eliminar el proceso "${procToDelete.name}" porque tiene ${linkedWorkers.length} trabajador(es) vinculado(s). Reasigna los trabajadores a otro proceso antes de eliminar.`,
        'warning'
      );
      return;
    }

    if (!window.confirm(`¿Confirmas la eliminación del proceso "${procToDelete.code} - ${procToDelete.name}"?`)) {
      return;
    }

    deleteOrganizationProcess(procId);
  };

  const handleLoadSuggestedProcesses = () => {
    if (!window.confirm('¿Deseas cargar la plantilla sugerida de mapa de procesos? Se configurarán macroprocesos Estratégicos, Misionales, de Apoyo y Evaluación acorde a ISO 9001 / ISO 45001 / Dec. 1072.')) {
      return;
    }
    const suggested: Process[] = [
      {
        id: `proc-dir-${Date.now()}`,
        code: 'PR-DIR',
        name: 'Direccionamiento Estratégico & Gerencia',
        type: 'ESTRATEGICO',
        leader: 'Gerencia General / Alta Dirección',
        description: 'Planificación corporativa, definición de directrices, asignación de presupuestos y toma de decisiones.'
      },
      {
        id: `proc-com-${Date.now() + 1}`,
        code: 'PR-COM',
        name: 'Gestión Comercial & Clientes',
        type: 'MISIONAL',
        leader: 'Dirección Comercial / Ventas',
        description: 'Recepción de requerimientos, cotizaciones, contratación y fidelización de clientes.'
      },
      {
        id: `proc-ops-${Date.now() + 2}`,
        code: 'PR-OPS',
        name: 'Operaciones & Prestación del Servicio',
        type: 'MISIONAL',
        leader: 'Gerencia de Operaciones / Producción',
        description: 'Ejecución misional del servicio, transformación operativa y logística de entrega con calidad y seguridad.'
      },
      {
        id: `proc-ghq-${Date.now() + 3}`,
        code: 'PR-GHQ',
        name: 'Gestión Humana, Bienestar & Seguridad HSEQ',
        type: 'APOYO',
        leader: 'Líder HSEQ & Talento Humano',
        description: 'Atracción de talento, inducción, nómina, capacitación, prevención de riesgos laborales y cuidado integral.'
      },
      {
        id: `proc-mnt-${Date.now() + 4}`,
        code: 'PR-MNT',
        name: 'Mantenimiento & Gestión de Infraestructura',
        type: 'APOYO',
        leader: 'Jefatura de Mantenimiento / Servicios Generales',
        description: 'Conservación, inspección preventiva y seguridad de instalaciones, equipos, maquinaria y flota.'
      },
      {
        id: `proc-mej-${Date.now() + 5}`,
        code: 'PR-MEJ',
        name: 'Evaluación, Auditoría & Mejora Continua',
        type: 'EVALUACION',
        leader: 'Coordinador de Calidad / Control Interno',
        description: 'Auditorías internas, seguimiento a indicadores, análisis de no conformidades y planes de acción ACPM.'
      }
    ];
    resetOrganizationProcesses(suggested);
  };

  const planLimits = getPlanLimits(characterization?.calculatedSstStandards, organization.riskLevelArl);

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenRisk = Number(riskLevel) as 1 | 2 | 3 | 4 | 5;
    if (!planLimits.allowedRiskClasses.includes(chosenRisk)) {
      showNotification(
        `Tu ${planLimits.planLabel} solo permite Clases de Riesgo ARL I, II y III. Para Riesgo IV o V se requiere Plan Empresarial (60 Estándares).`,
        'warning'
      );
      return;
    }
    const direct = Math.max(0, Number(employeeCount) || 0);
    const contractors = Math.max(0, Number(contractorCount) || 0);
    const totalHeadcount = direct + contractors;
    if (totalHeadcount > planLimits.maxWorkers) {
      showNotification(
        `Tu ${planLimits.planLabel} permite un máximo de ${planLimits.maxWorkers} trabajadores en total (directos + contratistas). Ingresaste ${totalHeadcount}.`,
        'warning'
      );
      return;
    }
    updateOrganization({
      name,
      nit,
      ciiu,
      economicActivity,
      riskLevelArl: chosenRisk,
      employeeCount: direct,
      contractorCount: contractors
    });
    showNotification('Configuración de la empresa actualizada con éxito', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-md bg-slate-100 text-slate-800 border border-slate-200">
              Ajustes del Sistema
            </span>
            <span className="text-xs text-slate-500 font-medium">
              Parámetros Organizacionales del SG-SST
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Configuración Organizacional
          </h1>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
            Administración de la razón social, sedes operativas, áreas, procesos, usuarios, roles y caracterización de estándares aplicables.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('EMPRESA')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
            activeTab === 'EMPRESA'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Empresa & Razón Social
        </button>
        <button
          onClick={() => setActiveTab('SEDES')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
            activeTab === 'SEDES'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <MapPin className="w-4 h-4" />
          Sedes & Centros de Trabajo ({organization.sites.length})
        </button>
        <button
          onClick={() => setActiveTab('AREAS')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
            activeTab === 'AREAS'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-4 h-4 text-amber-500" />
          Áreas & Departamentos ({(organization.areas || []).length})
        </button>
        <button
          onClick={() => setActiveTab('PROCESOS')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
            activeTab === 'PROCESOS'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FolderTree className="w-4 h-4 text-sky-400" />
          Procesos & Cadena de Valor ({(organization.processes || []).length})
        </button>
        <button
          onClick={() => setActiveTab('ROLES')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
            activeTab === 'ROLES'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Shield className="w-4 h-4" />
          Usuarios & Permisos
        </button>
        <button
          onClick={() => setActiveTab('SUSCRIPCIONES')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
            activeTab === 'SUSCRIPCIONES'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          Módulos & Suscripción
        </button>
        <button
          onClick={() => setActiveTab('CARACTERIZACION')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
            activeTab === 'CARACTERIZACION'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Sliders className="w-4 h-4 text-emerald-400" />
          Caracterización de Estándares
        </button>
      </div>

      {/* Content based on Tab */}
      {activeTab === 'EMPRESA' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm max-w-3xl space-y-5">
          <div className="pb-3 border-b border-slate-200">
            <h2 className="text-sm font-bold text-slate-900">
              Datos Corporativos de la Organización
            </h2>
            <p className="text-xs text-slate-500">
              Esta información alimenta automáticamente todos los encabezados y reportes técnicos
            </p>
          </div>

          <form onSubmit={handleSaveCompany} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Razón Social</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">NIT</label>
                <input
                  type="text"
                  value={nit}
                  onChange={e => setNit(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Código CIIU</label>
                <input
                  type="text"
                  value={ciiu}
                  onChange={e => setCiiu(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Clase de Riesgo ARL (1 a 5)</label>
                <select
                  value={riskLevel}
                  onChange={e => setRiskLevel(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-bold text-slate-800"
                >
                  <option value={1}>Clase I (Riesgo Mínimo)</option>
                  <option value={2}>Clase II (Riesgo Bajo)</option>
                  <option value={3}>Clase III (Riesgo Medio)</option>
                  <option value={4} disabled={!planLimits.allowsHighRisk}>
                    Clase IV (Riesgo Alto){!planLimits.allowsHighRisk ? ' — Requiere Plan 60 Est.' : ''}
                  </option>
                  <option value={5} disabled={!planLimits.allowsHighRisk}>
                    Clase V (Riesgo Máximo){!planLimits.allowsHighRisk ? ' — Requiere Plan 60 Est.' : ''}
                  </option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">Actividad Económica Principal</label>
                <input
                  type="text"
                  value={economicActivity}
                  onChange={e => setEconomicActivity(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Trabajadores Directos</label>
                <input
                  type="number"
                  min={0}
                  max={planLimits.maxWorkers}
                  value={employeeCount}
                  onChange={e => setEmployeeCount(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Contratistas / Temporales</label>
                <input
                  type="number"
                  min={0}
                  max={planLimits.maxWorkers}
                  value={contractorCount}
                  onChange={e => setContractorCount(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-bold"
                />
              </div>

              <div className="md:col-span-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-900">
                <Shield size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-black">{planLimits.planLabel}:</span>{' '}
                  Capacidad autorizada de{' '}
                  <span className="font-bold">
                    {planLimits.standardsCount === 21 ? '11 a 50 trabajadores' : `hasta ${planLimits.maxWorkers} trabajadores`}
                  </span>{' '}
                  (directos + contratistas) y{' '}
                  <span className="font-bold">
                    {planLimits.allowsHighRisk ? 'Cualquier Riesgo ARL (I a V)' : 'Riesgo ARL I, II y III'}
                  </span>.
                </div>
              </div>
            </div>

            {/* Logo Oficial de la Empresa para Todos los Documentos */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div>
                <label className="font-bold text-slate-800 text-xs block">
                  Logo Oficial de la Empresa para Documentos (Carga Única)
                </label>
                <p className="text-[11px] text-slate-500">
                  El logo que cargues aquí quedará integrado automáticamente en los membretes oficiales de todos los documentos, actas, formatos y políticas del SG-SST, con el respaldo y sello de agua de AGAE Solutions.
                </p>
              </div>

              <div className="flex items-center gap-4 bg-white p-3 rounded-lg border border-slate-200">
                <CompanyDocumentLogo size="lg" showCompanyName={false} />
                <div className="text-xs text-slate-600">
                  <span className="font-bold text-slate-800 block text-xs">
                    {organization.logoUrl ? 'Logo Corporativo Vinculado' : 'Logo Institucional AGAE Solutions'}
                  </span>
                  <span className="text-[11px] text-teal-700 font-semibold block">
                    Haz clic o pasa el cursor sobre el logo para cargar tu imagen (PNG, JPG, SVG o WebP).
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-200">
              <button
                type="submit"
                className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold shadow-md shadow-emerald-600/20 cursor-pointer"
              >
                <Save className="w-4 h-4" /> Guardar Cambios
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'SEDES' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Sedes y Centros de Trabajo Registrados
              </h2>
              <p className="text-xs text-slate-500">
                Centros operacionales donde aplica el Sistema de Gestión (generación de QR, inspecciones y reportes)
              </p>
            </div>
            <button
              onClick={handleOpenAddSite}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-all shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Agregar Sede
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {organization.sites.map(site => (
              <div key={site.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900">{site.name}</h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                      {site.city}
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1">{site.address}</p>
                </div>
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                  <span>Dotación: <strong>{site.workerCount} trabajadores</strong></span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditSite(site)}
                      className="p-1 rounded text-slate-500 hover:text-sky-600 hover:bg-slate-200 transition-colors"
                      title="Editar información de la sede"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {organization.sites.length > 1 && (
                      <button
                        onClick={() => handleDeleteSite(site.id)}
                        className="p-1 rounded text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Eliminar sede"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'AREAS' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 text-[10px] font-bold rounded bg-amber-100 text-amber-900 border border-amber-200">
                  Estructura Organizacional
                </span>
                <span className="text-[11px] text-slate-500 font-medium">
                  Catálogo Oficial para Expediente de Trabajadores y Perfiles de Cargo
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Áreas y Departamentos Corporativos
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 max-w-2xl">
                Define las áreas funcionales de la empresa. Estas áreas se despliegan automáticamente en el formulario de registro de trabajadores, matrices de riesgo, y asignaciones de SST.
              </p>
            </div>
            <button
              onClick={handleLoadSuggestedAreas}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold border border-slate-300 transition-colors"
              title="Cargar áreas típicas estándar de una empresa"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restaurar Estándar
            </button>
          </div>

          {/* Formulario de Alta Rápida de Área */}
          <div className="bg-gradient-to-br from-amber-50/50 via-slate-50 to-white p-4 rounded-xl border border-amber-200/80 shadow-xs">
            <h3 className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-amber-600" />
              Registrar Nueva Área o Departamento
            </h3>
            <form onSubmit={handleAddArea} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newAreaInput}
                onChange={e => setNewAreaInput(e.target.value)}
                placeholder="Ej: Logística & Despachos, Contabilidad, Calidad..."
                className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="submit"
                className="flex items-center justify-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar Área
              </button>
            </form>
          </div>

          {/* Buscador & Métricas */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
              <span>Total Áreas: <strong className="text-slate-900">{(organization.areas || []).length}</strong></span>
              <span>•</span>
              <span>Personal Clasificado: <strong className="text-slate-900">{workers.filter(w => (organization.areas || []).some(a => a.toLowerCase() === (w.area || '').toLowerCase().trim())).length}</strong> de {workers.length} trabajadores</span>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={areaSearch}
                onChange={e => setAreaSearch(e.target.value)}
                placeholder="Buscar área..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-slate-400"
              />
            </div>
          </div>

          {/* Grid de Áreas */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {(organization.areas || [])
              .filter(a => a.toLowerCase().includes(areaSearch.toLowerCase().trim()))
              .map((area, idx) => {
                const linkedCount = workers.filter(w => (w.area || '').toLowerCase().trim() === area.toLowerCase().trim()).length;
                const isEditing = editingAreaName === area;

                return (
                  <div
                    key={idx}
                    className="p-3.5 bg-slate-50 hover:bg-white rounded-xl border border-slate-200 hover:border-amber-300 transition-all shadow-xs flex flex-col justify-between gap-3 group"
                  >
                    {isEditing ? (
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Renombrar Área</label>
                        <input
                          type="text"
                          value={editingAreaRenameInput}
                          onChange={e => setEditingAreaRenameInput(e.target.value)}
                          className="w-full bg-white border border-amber-400 rounded-md p-1.5 text-xs font-bold text-slate-900 focus:outline-none"
                          autoFocus
                        />
                        <div className="flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() => setEditingAreaName(null)}
                            className="px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200 rounded"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEditArea(area)}
                            className="px-2.5 py-1 text-[11px] font-bold bg-amber-600 hover:bg-amber-700 text-white rounded shadow-xs"
                          >
                            Guardar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-black text-xs shrink-0">
                              {area.charAt(0).toUpperCase()}
                            </span>
                            <div>
                              <h4 className="font-bold text-slate-900 text-xs leading-snug">
                                {area}
                              </h4>
                              <span className="text-[10px] text-slate-500 font-medium">
                                Área Corporativa
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
                          <span className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-full text-[10px] ${
                            linkedCount > 0 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'
                          }`}>
                            <Users className="w-3 h-3" />
                            {linkedCount} {linkedCount === 1 ? 'trabajador' : 'trabajadores'}
                          </span>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleStartEditArea(area)}
                              className="p-1 rounded text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                              title="Editar nombre del área"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteArea(area)}
                              className="p-1 rounded text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title={linkedCount > 0 ? `No se puede eliminar: tiene ${linkedCount} trabajador(es)` : 'Eliminar área'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
          </div>

          {(organization.areas || []).length === 0 && (
            <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-300">
              <Layers className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-700">No hay áreas configuradas en la empresa</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Agrega una nueva área arriba o restaura la plantilla estándar.</p>
              <button
                onClick={handleLoadSuggestedAreas}
                className="mt-3 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs"
              >
                Cargar Áreas Sugeridas
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'PROCESOS' && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-sky-100 text-sky-800 border border-sky-200">
                    Gestión por Procesos • ISO 9001 / ISO 45001 / Dec. 1072
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    Conexión Transversal con Trabajadores, IPEVR y Documentos
                  </span>
                </div>
                <h2 className="text-base font-black text-slate-900 tracking-tight">
                  Mapa de Procesos de la Organización
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 max-w-2xl leading-relaxed">
                  Configura los procesos reales de tu empresa. Los procesos aquí definidos alimentan automáticamente el menú desplegable al registrar trabajadores, la identificación de peligros en la matriz IPEVR y la codificación documental.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleLoadSuggestedProcesses}
                  className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-all"
                  title="Cargar estructura estándar recomendada"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                  Cargar Mapa Sugerido
                </button>
                <button
                  type="button"
                  onClick={handleOpenAddProcess}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-all shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nuevo Proceso
                </button>
              </div>
            </div>

            {/* Métricas por Tipo de Proceso */}
            {(() => {
              const allProcs = organization.processes || [];
              const countEstr = allProcs.filter(p => p.type === 'ESTRATEGICO').length;
              const countMis = allProcs.filter(p => p.type === 'MISIONAL').length;
              const countApoyo = allProcs.filter(p => p.type === 'APOYO').length;
              const countEval = allProcs.filter(p => p.type === 'EVALUACION').length;

              return (
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-4">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Total Procesos</span>
                    <span className="text-xl font-black text-slate-900">{allProcs.length}</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Catálogo activo</span>
                  </div>
                  <div className="p-3 bg-purple-50/70 border border-purple-200 rounded-xl">
                    <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider block">Estratégicos</span>
                    <span className="text-xl font-black text-purple-900">{countEstr}</span>
                    <span className="text-[10px] text-purple-600 block mt-0.5">Dirección y gobernanza</span>
                  </div>
                  <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl">
                    <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">Misionales</span>
                    <span className="text-xl font-black text-blue-900">{countMis}</span>
                    <span className="text-[10px] text-blue-600 block mt-0.5">Cadena de valor principal</span>
                  </div>
                  <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl">
                    <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">De Apoyo</span>
                    <span className="text-xl font-black text-amber-900">{countApoyo}</span>
                    <span className="text-[10px] text-amber-600 block mt-0.5">Soporte, talento y HSEQ</span>
                  </div>
                  <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl col-span-2 md:col-span-1">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">Evaluación</span>
                    <span className="text-xl font-black text-emerald-900">{countEval}</span>
                    <span className="text-[10px] text-emerald-600 block mt-0.5">Auditoría y mejora continua</span>
                  </div>
                </div>
              );
            })()}

            {/* Barra de Filtros y Búsqueda */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-5 mt-5 border-t border-slate-100">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Buscar por código, nombre o líder..."
                    value={processSearch}
                    onChange={e => setProcessSearch(e.target.value)}
                    className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg w-64 focus:outline-none focus:border-slate-400"
                  />
                  {processSearch && (
                    <button
                      onClick={() => setProcessSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-[11px] font-bold text-slate-600">
                  {(['TODOS', 'ESTRATEGICO', 'MISIONAL', 'APOYO', 'EVALUACION'] as const).map(typeKey => (
                    <button
                      key={typeKey}
                      onClick={() => setProcessFilterType(typeKey)}
                      className={`px-2.5 py-1 rounded-md transition-all ${
                        processFilterType === typeKey
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {typeKey === 'TODOS' ? 'Todos' : typeKey === 'ESTRATEGICO' ? 'Estratégicos' : typeKey === 'MISIONAL' ? 'Misionales' : typeKey === 'APOYO' ? 'Apoyo' : 'Evaluación'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[11px] font-bold">
                <button
                  onClick={() => setProcessViewMode('MAPA')}
                  className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-all ${
                    processViewMode === 'MAPA'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Network className="w-3.5 h-3.5" />
                  Mapa Gráfico
                </button>
                <button
                  onClick={() => setProcessViewMode('TABLA')}
                  className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-all ${
                    processViewMode === 'TABLA'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <FolderTree className="w-3.5 h-3.5" />
                  Tabla Detallada
                </button>
              </div>
            </div>
          </div>

          {/* Vistas según Modo */}
          {(() => {
            const allProcs = organization.processes || [];
            const filtered = allProcs.filter(p => {
              const matchesFilter = processFilterType === 'TODOS' || p.type === processFilterType;
              const q = processSearch.toLowerCase().trim();
              const matchesSearch = !q ||
                (p.code || '').toLowerCase().includes(q) ||
                (p.name || '').toLowerCase().includes(q) ||
                (p.leader && (p.leader || '').toLowerCase().includes(q)) ||
                (p.description && (p.description || '').toLowerCase().includes(q));
              return matchesFilter && matchesSearch;
            });

            if (filtered.length === 0) {
              return (
                <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
                  <FolderTree className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <h3 className="text-sm font-bold text-slate-800">No se encontraron procesos</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    {processSearch || processFilterType !== 'TODOS'
                      ? 'No hay procesos que coincidan con los criterios de búsqueda o filtro aplicados.'
                      : 'Aún no has configurado procesos en tu organización. Agrega uno nuevo o carga la plantilla sugerida.'}
                  </p>
                  <div className="flex items-center justify-center gap-2 mt-4">
                    {processSearch || processFilterType !== 'TODOS' ? (
                      <button
                        onClick={() => { setProcessSearch(''); setProcessFilterType('TODOS'); }}
                        className="px-3.5 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg"
                      >
                        Limpiar Filtros
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={handleLoadSuggestedProcesses}
                          className="px-3.5 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg"
                        >
                          Cargar Mapa Sugerido
                        </button>
                        <button
                          onClick={handleOpenAddProcess}
                          className="px-3.5 py-1.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded-lg"
                        >
                          + Nuevo Proceso
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            }

            if (processViewMode === 'TABLA') {
              return (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                        <tr>
                          <th className="py-3 px-4">Código</th>
                          <th className="py-3 px-4">Nombre del Proceso</th>
                          <th className="py-3 px-4">Macroproceso / Tipo</th>
                          <th className="py-3 px-4">Líder Responsable</th>
                          <th className="py-3 px-4 text-center">Colaboradores</th>
                          <th className="py-3 px-4 text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filtered.map(proc => {
                          const linkedCount = workers.filter(w => w.processId === proc.id).length;
                          const typeBadge = {
                            ESTRATEGICO: { label: 'Estratégico', bg: 'bg-purple-50 text-purple-700 border-purple-200' },
                            MISIONAL: { label: 'Misional', bg: 'bg-blue-50 text-blue-700 border-blue-200' },
                            APOYO: { label: 'De Apoyo', bg: 'bg-amber-50 text-amber-700 border-amber-200' },
                            EVALUACION: { label: 'Evaluación', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                          }[proc.type] || { label: proc.type, bg: 'bg-slate-50 text-slate-700 border-slate-200' };

                          return (
                            <tr key={proc.id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-3 px-4">
                                <span className="font-mono font-bold text-slate-900 px-2 py-0.5 bg-slate-100 rounded border border-slate-200">
                                  {proc.code}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-bold text-slate-900">{proc.name}</div>
                                {proc.description && (
                                  <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                                    {proc.description}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${typeBadge.bg}`}>
                                  {typeBadge.label}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <span className="text-slate-700 font-medium">{proc.leader || 'Por Designar'}</span>
                              </td>
                              <td className="py-3 px-4 text-center">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    linkedCount > 0
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                  title={`${linkedCount} trabajadores asignados a este proceso`}
                                >
                                  {linkedCount} {linkedCount === 1 ? 'colaborador' : 'colaboradores'}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditProcess(proc)}
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-slate-100 transition-colors"
                                    title="Editar proceso"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProcess(proc.id)}
                                    className={`p-1.5 rounded-lg transition-colors ${
                                      linkedCount > 0 || allProcs.length <= 1
                                        ? 'text-slate-300 cursor-not-allowed'
                                        : 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
                                    }`}
                                    title={
                                      linkedCount > 0
                                        ? `Tiene ${linkedCount} trabajador(es) vinculado(s)`
                                        : allProcs.length <= 1
                                        ? 'Debe existir al menos un proceso'
                                        : 'Eliminar proceso'
                                    }
                                    disabled={linkedCount > 0 || allProcs.length <= 1}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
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
              );
            }

            // Vista MAPA Gráfico
            const renderProcessCard = (proc: Process, colorClass: string) => {
              const linkedCount = workers.filter(w => w.processId === proc.id).length;
              return (
                <div
                  key={proc.id}
                  className={`bg-white rounded-xl border p-4 shadow-2xs hover:shadow-sm transition-all flex flex-col justify-between ${colorClass}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-mono text-[11px] font-black px-2 py-0.5 bg-slate-900 text-white rounded">
                        {proc.code}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        {linkedCount} {linkedCount === 1 ? 'trabajador' : 'trabajadores'}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-xs leading-snug">{proc.name}</h4>
                    {proc.description && (
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {proc.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500 font-medium truncate max-w-[140px]" title={proc.leader}>
                      👤 {proc.leader || 'Sin líder'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEditProcess(proc)}
                        className="p-1 rounded text-slate-400 hover:text-sky-600 hover:bg-slate-100"
                        title="Editar"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProcess(proc.id)}
                        disabled={linkedCount > 0 || allProcs.length <= 1}
                        className={`p-1 rounded ${
                          linkedCount > 0 || allProcs.length <= 1
                            ? 'text-slate-200 cursor-not-allowed'
                            : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                        }`}
                        title={
                          linkedCount > 0
                            ? `Tiene ${linkedCount} trabajador(es)`
                            : allProcs.length <= 1
                            ? 'Debe existir al menos un proceso'
                            : 'Eliminar'
                        }
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            };

            const estrProcs = filtered.filter(p => p.type === 'ESTRATEGICO');
            const misProcs = filtered.filter(p => p.type === 'MISIONAL');
            const apoyoProcs = filtered.filter(p => p.type === 'APOYO');
            const evalProcs = filtered.filter(p => p.type === 'EVALUACION');

            return (
              <div className="space-y-5">
                {/* 1. Macroprocesos Estratégicos */}
                <div className="bg-purple-50/40 rounded-2xl border border-purple-200/80 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-purple-600" />
                      <h3 className="text-xs font-black text-purple-950 uppercase tracking-wider">
                        1. Macroprocesos Estratégicos & Gobernanza
                      </h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                        {estrProcs.length}
                      </span>
                    </div>
                    <span className="text-[11px] text-purple-700 font-medium hidden sm:inline">
                      Dirección corporativa, políticas, recursos y toma de decisiones
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {estrProcs.length > 0 ? (
                      estrProcs.map(p => renderProcessCard(p, 'border-purple-200 hover:border-purple-400'))
                    ) : (
                      <div className="col-span-full py-4 text-center text-xs text-purple-600 italic bg-purple-50/50 rounded-xl border border-dashed border-purple-200">
                        No hay procesos estratégicos registrados.
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Cadena de Valor Misional */}
                <div className="bg-blue-50/40 rounded-2xl border border-blue-200/80 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-blue-600" />
                      <h3 className="text-xs font-black text-blue-950 uppercase tracking-wider">
                        2. Cadena de Valor Misional (Core Business)
                      </h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                        {misProcs.length}
                      </span>
                    </div>
                    <span className="text-[11px] text-blue-700 font-medium hidden sm:inline">
                      Requerimientos del Cliente ➔ Transformación & Operación ➔ Satisfacción del Cliente
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {misProcs.length > 0 ? (
                      misProcs.map(p => renderProcessCard(p, 'border-blue-200 hover:border-blue-400'))
                    ) : (
                      <div className="col-span-full py-4 text-center text-xs text-blue-600 italic bg-blue-50/50 rounded-xl border border-dashed border-blue-200">
                        No hay procesos misionales registrados.
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Apoyo y Evaluación */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Apoyo */}
                  <div className="bg-amber-50/40 rounded-2xl border border-amber-200/80 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-amber-600" />
                        <h3 className="text-xs font-black text-amber-950 uppercase tracking-wider">
                          3. Macroprocesos de Apoyo / Soporte
                        </h3>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          {apoyoProcs.length}
                        </span>
                      </div>
                    </div>
                    <p className="text-[11px] text-amber-800/80">
                      Gestión humana, compras, infraestructura, sistemas y HSEQ
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {apoyoProcs.length > 0 ? (
                        apoyoProcs.map(p => renderProcessCard(p, 'border-amber-200 hover:border-amber-400'))
                      ) : (
                        <div className="col-span-full py-4 text-center text-xs text-amber-600 italic bg-amber-50/50 rounded-xl border border-dashed border-amber-200">
                          No hay procesos de apoyo registrados.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Evaluación */}
                  <div className="bg-emerald-50/40 rounded-2xl border border-emerald-200/80 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-600" />
                        <h3 className="text-xs font-black text-emerald-950 uppercase tracking-wider">
                          4. Macroprocesos de Evaluación & Mejora
                        </h3>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          {evalProcs.length}
                        </span>
                      </div>
                    </div>
                    <p className="text-[11px] text-emerald-800/80">
                      Auditorías internas, seguimiento a indicadores, ACPM y revisión por la dirección
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {evalProcs.length > 0 ? (
                        evalProcs.map(p => renderProcessCard(p, 'border-emerald-200 hover:border-emerald-400'))
                      ) : (
                        <div className="col-span-full py-4 text-center text-xs text-emerald-600 italic bg-emerald-50/50 rounded-xl border border-dashed border-emerald-200">
                          No hay procesos de evaluación registrados.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {activeTab === 'ROLES' && (
        <UserAccessManagement />
      )}

      {activeTab === 'SUSCRIPCIONES' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="pb-3 border-b border-slate-200">
            <h2 className="text-sm font-bold text-slate-900">
              Módulos Habilitados en tu Suscripción AGAE
            </h2>
            <p className="text-xs text-slate-500">
              Activa o desactiva módulos según el plan corporativo contratado
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-orange-200 bg-orange-50/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-orange-100 rounded-xl text-orange-700">
                  <HardHat className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900">SG-SST (Decreto 1072 & Res. 0312)</h3>
                  <span className="text-[11px] text-slate-600">{organization.sstStandardCount} Estándares Aplicables</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={organization.activeModules.includes('SST')}
                onChange={() => toggleModule('SST')}
                className="w-4 h-4 accent-orange-600 cursor-pointer"
              />
            </div>

            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-100 rounded-xl text-emerald-700">
                  <Leaf className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900">Gestión Ambiental & Huella CO₂</h3>
                  <span className="text-[11px] text-slate-600">Aspectos, Residuos y Emisiones</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={organization.activeModules.includes('ENVIRONMENTAL')}
                onChange={() => toggleModule('ENVIRONMENTAL')}
                className="w-4 h-4 accent-emerald-600 cursor-pointer"
              />
            </div>

            <div className="p-4 rounded-xl border border-sky-200 bg-sky-50/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-sky-100 rounded-xl text-sky-700">
                  <Car className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900">Seguridad Vial (PESV - Res. 40595)</h3>
                  <span className="text-[11px] text-slate-600">Nivel {organization.pesvLevel} • 24 Pasos</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={organization.activeModules.includes('PESV')}
                onChange={() => toggleModule('PESV')}
                className="w-4 h-4 accent-sky-600 cursor-pointer"
              />
            </div>

            <div className="p-4 rounded-xl border border-purple-200 bg-purple-50/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-purple-100 rounded-xl text-purple-700">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900">Sistemas ISO Tri-Norma (HLS)</h3>
                  <span className="text-[11px] text-slate-600">ISO 9001, ISO 14001, ISO 45001</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={organization.activeModules.includes('ISO_9001')}
                onChange={() => toggleModule('ISO_9001')}
                className="w-4 h-4 accent-purple-600 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal Agregar / Editar Sede */}
      {isSiteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-sky-50 rounded-lg text-sky-600">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {editingSite ? 'Editar Sede / Centro de Trabajo' : 'Nueva Sede / Centro de Trabajo'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {editingSite ? 'Modifica los datos de la sede seleccionada' : 'Registra una nueva sede operativa para la empresa'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsSiteModalOpen(false);
                  setEditingSite(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSite} className="space-y-3.5">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nombre de la Sede *</label>
                <input
                  type="text"
                  required
                  value={siteFormName}
                  onChange={e => setSiteFormName(e.target.value)}
                  placeholder="Ej: Planta de Producción Norte, Hub Guayabal..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Ciudad / Municipio *</label>
                  <input
                    type="text"
                    required
                    value={siteFormCity}
                    onChange={e => setSiteFormCity(e.target.value)}
                    placeholder="Ej: Bogotá D.C., Medellín..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Trabajadores Estimados</label>
                  <input
                    type="number"
                    min="1"
                    value={siteFormWorkers}
                    onChange={e => setSiteFormWorkers(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Dirección / Ubicación</label>
                <input
                  type="text"
                  value={siteFormAddress}
                  onChange={e => setSiteFormAddress(e.target.value)}
                  placeholder="Ej: Calle 17 # 96-45 Zona Industrial"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setIsSiteModalOpen(false);
                    setEditingSite(null);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold transition-colors shadow-xs"
                >
                  {editingSite ? 'Guardar Cambios' : 'Registrar Sede'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Registro / Edición de Proceso */}
      {isProcessModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-slate-100 rounded-xl text-slate-800">
                  <FolderTree className="w-5 h-5 text-sky-600" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {editingProcess ? 'Editar Proceso Organizacional' : 'Definir Nuevo Proceso'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Estructura de gestión bajo ISO 9001 / ISO 45001 / Dec. 1072
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsProcessModalOpen(false);
                  setEditingProcess(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProcess} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="font-bold text-slate-700 block mb-1">
                    Código *
                  </label>
                  <input
                    type="text"
                    required
                    value={processFormCode}
                    onChange={e => setProcessFormCode(e.target.value.toUpperCase())}
                    placeholder="Ej: PR-OPS"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-slate-900 focus:outline-none focus:border-sky-500 uppercase"
                  />
                </div>
                <div className="col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">
                    Tipo de Macroproceso *
                  </label>
                  <select
                    value={processFormType}
                    onChange={e => setProcessFormType(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-bold text-slate-800 focus:outline-none focus:border-sky-500"
                  >
                    <option value="ESTRATEGICO">Estratégico (Dirección y gobernanza)</option>
                    <option value="MISIONAL">Misional (Operaciones, comercial, core)</option>
                    <option value="APOYO">De Apoyo (Talento, mantenimiento, HSEQ)</option>
                    <option value="EVALUACION">Evaluación (Auditorías, control, mejora)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Nombre del Proceso *
                </label>
                <input
                  type="text"
                  required
                  value={processFormName}
                  onChange={e => setProcessFormName(e.target.value)}
                  placeholder="Ej: Operaciones Logísticas y Transporte"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Líder / Responsable del Proceso
                </label>
                <input
                  type="text"
                  value={processFormLeader}
                  onChange={e => setProcessFormLeader(e.target.value)}
                  placeholder="Ej: Gerente de Operaciones / Ing. Carlos Mendoza"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-medium text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Objetivo / Alcance del Proceso (Opcional)
                </label>
                <textarea
                  rows={2}
                  value={processFormDescription}
                  onChange={e => setProcessFormDescription(e.target.value)}
                  placeholder="Ej: Garantizar la entrega oportuna de mercancía cumpliendo estándares de seguridad vial y salud laboral."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-medium text-slate-700 focus:outline-none focus:border-sky-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setIsProcessModalOpen(false);
                    setEditingProcess(null);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold transition-colors shadow-xs"
                >
                  {editingProcess ? 'Guardar Cambios' : 'Registrar Proceso'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
