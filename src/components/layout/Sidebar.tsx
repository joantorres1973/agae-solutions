'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { BuzonSugerenciasModal } from '@/components/common/BuzonSugerenciasModal';
import {
  Home,
  ClipboardList,
  Users,
  AlertTriangle,
  ClipboardCheck,
  FileText,
  ShieldCheck,
  FolderClosed,
  Box,
  GraduationCap,
  HardHat,
  Leaf,
  Car,
  Award,
  Settings,
  HelpCircle,
  Bot,
  Sparkles,
  Lock,
  ChevronRight,
  BarChart3,
  Calendar,
  MessageSquarePlus
} from 'lucide-react';
import { isTabOutsidePlan } from '@/lib/plan-rules';

interface SidebarProps {
  onOpenCompanyModal: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onOpenCompanyModal }) => {
  const {
    activeTab,
    setActiveTab,
    organization,
    tasks,
    acpmActions,
    workers,
    evidences,
    documentManagementState,
    isCleanClientEnvironment
  } = useApp();

  const { isTabLocked, user } = useAuth();
  const [isSugerenciasOpen, setIsSugerenciasOpen] = useState(false);

  const userCustomPerms = user?.modulosPermitidos?.mode === 'CUSTOM' ? user.modulosPermitidos : null;
  const effectiveActiveMods = userCustomPerms
    ? userCustomPerms.systems
    : organization.activeModules || ['SST'];
  const effectiveSidebarModules = userCustomPerms
    ? userCustomPerms.sidebar
    : organization.allowedSidebarModules ?? null;
  const canSeeSidebar = (key: string) => !effectiveSidebarModules || effectiveSidebarModules.includes(key);

  const totalFilesCount = (evidences?.length || 0) + (documentManagementState?.documents?.length || 0);
  const usedStorageGb = isCleanClientEnvironment
    ? Number((totalFilesCount * 0.01).toFixed(1))
    : 2.4;
  const storagePercent = Math.min(100, Math.round((usedStorageGb / 10) * 100));

  // Normalize tab key
  const currentTab = (activeTab || 'inicio').toLowerCase();

  const isCurrent = (tabKeys: string[]) => {
    return tabKeys.includes(currentTab);
  };

  const isCleanEnv = isCleanClientEnvironment || (typeof window !== 'undefined' && localStorage.getItem('agae_is_clean_client_env') !== 'false');

  // Badges & Counters: En entorno limpio no deben mostrarse conteos simulados
  const pendingTasksCount = isCleanEnv
    ? tasks.filter(t => t.status === 'PENDIENTE' && !t.id?.startsWith('task-onb-') && !t.id?.startsWith('task-00')).length
    : tasks.filter(t => t.status === 'PENDIENTE').length;
  const openAcpmCount = isCleanEnv
    ? acpmActions.filter(a => a.status !== 'CERRADA' && !a.id?.startsWith('acpm-0') && !a.id?.startsWith('acpm-ins-')).length
    : acpmActions.filter(a => a.status !== 'CERRADA').length;

  return (
    <aside className="w-64 shrink-0 bg-[#0b1724] text-slate-300 h-full flex flex-col justify-between select-none">
      {/* Scrollable Nav Area */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5 custom-sidebar-scroll">
        {/* Top Logo Container on White (Exact match with reference header) */}
        <div className="bg-white rounded-xl p-2.5 mb-2 flex items-center justify-center shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-agae-light.png"
            alt="AGAE SOLUTIONS"
            className="h-8 w-auto object-contain"
          />
        </div>

        {/* 1. Primary Navigation Buttons */}
        <nav className="space-y-1">
          {/* 1. Inicio - Dashboard Gerencial */}
          <button
            onClick={() => setActiveTab('inicio')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['inicio', 'dashboard'])
                ? 'bg-[#0e7c8f] text-white shadow-md shadow-[#0e7c8f]/30'
                : 'text-slate-300 hover:bg-[#13253a] hover:text-white'
              }`}
          >
            <div className="flex items-center gap-3">
              <Home className={`w-4 h-4 ${isCurrent(['inicio', 'dashboard']) ? 'text-white' : 'text-slate-400'}`} />
              <div>
                <span className="block leading-tight">Inicio</span>
                <span className={`text-[10px] block leading-tight font-normal ${isCurrent(['inicio', 'dashboard']) ? 'text-teal-100' : 'text-slate-500'}`}>
                  Dashboard
                </span>
              </div>
            </div>
          </button>

          {/* 2. Mi Agenda */}
          {canSeeSidebar('mi-gestion') && (
            <button
              onClick={() => setActiveTab('mi-gestion')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['mi-gestion', 'tasks', 'gestion', 'agenda'])
                  ? 'bg-[#0e7c8f] text-white shadow-md shadow-[#0e7c8f]/30'
                  : 'text-slate-300 hover:bg-[#13253a] hover:text-white'
                }`}
            >
              <div className="flex items-center gap-3">
                <Calendar className={`w-4 h-4 ${isCurrent(['mi-gestion', 'tasks', 'gestion', 'agenda']) ? 'text-white' : 'text-slate-400'}`} />
                <div>
                  <span className="block leading-tight">Mi Agenda</span>
                  <span className={`text-[10px] block leading-tight font-normal ${isCurrent(['mi-gestion', 'tasks', 'gestion', 'agenda']) ? 'text-teal-100' : 'text-slate-500'}`}>
                    Calendario & Citas
                  </span>
                </div>
              </div>
              {pendingTasksCount > 0 && (
                <span className="px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-rose-500 text-white">
                  {pendingTasksCount}
                </span>
              )}
            </button>
          )}

          {/* 3. Trabajadores */}
          {canSeeSidebar('trabajadores') && (
            <button
              onClick={() => setActiveTab('trabajadores')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['trabajadores', 'workers'])
                  ? 'bg-[#0e7c8f] text-white shadow-md shadow-[#0e7c8f]/30'
                  : 'text-slate-300 hover:bg-[#13253a] hover:text-white'
                }`}
            >
              <div className="flex items-center gap-3">
                <Users className={`w-4 h-4 ${isCurrent(['trabajadores', 'workers']) ? 'text-white' : 'text-slate-400'}`} />
                <span>Trabajadores</span>
              </div>
            </button>
          )}

          {/* 4. Riesgos */}
          {canSeeSidebar('riesgos') && (
            <button
              onClick={() => setActiveTab('riesgos')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['riesgos', 'hazards'])
                  ? 'bg-[#0e7c8f] text-white shadow-md shadow-[#0e7c8f]/30'
                  : 'text-slate-300 hover:bg-[#13253a] hover:text-white'
                }`}
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className={`w-4 h-4 ${isCurrent(['riesgos', 'hazards']) ? 'text-white' : 'text-slate-400'}`} />
                <span>Riesgos</span>
              </div>
            </button>
          )}

          {/* 5. Inspecciones */}
          {canSeeSidebar('inspecciones') && (
            <button
              onClick={() => setActiveTab('inspecciones')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['inspecciones', 'inspections'])
                  ? 'bg-[#0e7c8f] text-white shadow-md shadow-[#0e7c8f]/30'
                  : 'text-slate-300 hover:bg-[#13253a] hover:text-white'
                }`}
            >
              <div className="flex items-center gap-3">
                <ClipboardCheck className={`w-4 h-4 ${isCurrent(['inspecciones', 'inspections']) ? 'text-white' : 'text-slate-400'}`} />
                <span>Inspecciones</span>
              </div>
            </button>
          )}

          {/* 6. Reportes */}
          {canSeeSidebar('reportes') && (
            <button
              onClick={() => setActiveTab('reportes')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['reportes', 'reports'])
                  ? 'bg-[#0e7c8f] text-white shadow-md shadow-[#0e7c8f]/30'
                  : 'text-slate-300 hover:bg-[#13253a] hover:text-white'
                }`}
            >
              <div className="flex items-center gap-3">
                <FileText className={`w-4 h-4 ${isCurrent(['reportes', 'reports']) ? 'text-white' : 'text-slate-400'}`} />
                <span>Reportes</span>
              </div>
            </button>
          )}

          {/* 7. Acciones (ACPM) */}
          {canSeeSidebar('acpm') && (
            <button
              onClick={() => setActiveTab('acpm')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['acpm', 'acciones'])
                  ? 'bg-[#0e7c8f] text-white shadow-md shadow-[#0e7c8f]/30'
                  : 'text-slate-300 hover:bg-[#13253a] hover:text-white'
                }`}
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className={`w-4 h-4 ${isCurrent(['acpm', 'acciones']) ? 'text-white' : 'text-slate-400'}`} />
                <span>Acciones (ACPM)</span>
              </div>
              {openAcpmCount > 0 && (
                <span className="px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  {openAcpmCount}
                </span>
              )}
            </button>
          )}

          {/* 8. Documentos */}
          {canSeeSidebar('documentos') && (
            <button
              onClick={() => setActiveTab('documentos')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['documentos', 'documents', 'evidences'])
                  ? 'bg-[#0e7c8f] text-white shadow-md shadow-[#0e7c8f]/30'
                  : 'text-slate-300 hover:bg-[#13253a] hover:text-white'
                }`}
            >
              <div className="flex items-center gap-3">
                <FolderClosed className={`w-4 h-4 ${isCurrent(['documentos', 'documents', 'evidences']) ? 'text-white' : 'text-slate-400'}`} />
                <span>Listado Maestro</span>
              </div>
            </button>
          )}

          {/* 9. Activos */}
          {canSeeSidebar('activos') && (
            <button
              onClick={() => setActiveTab('activos')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['activos', 'assets'])
                  ? 'bg-[#0e7c8f] text-white shadow-md shadow-[#0e7c8f]/30'
                  : 'text-slate-300 hover:bg-[#13253a] hover:text-white'
                }`}
            >
              <div className="flex items-center gap-3">
                <Box className={`w-4 h-4 ${isCurrent(['activos', 'assets']) ? 'text-white' : 'text-slate-400'}`} />
                <span>Activos</span>
              </div>
            </button>
          )}

          {/* 10. Capacitación */}
          {canSeeSidebar('capacitacion') && (
            <button
              onClick={() => setActiveTab('capacitacion')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['capacitacion', 'training'])
                  ? 'bg-[#0e7c8f] text-white shadow-md shadow-[#0e7c8f]/30'
                  : 'text-slate-300 hover:bg-[#13253a] hover:text-white'
                }`}
            >
              <div className="flex items-center gap-3">
                <GraduationCap className={`w-4 h-4 ${isCurrent(['capacitacion', 'training']) ? 'text-white' : 'text-slate-400'}`} />
                <span>Capacitación</span>
              </div>
            </button>
          )}

          {/* 11. Indicadores (Centralizado del SG-SST) */}
          {canSeeSidebar('indicadores') && (
            <button
              onClick={() => setActiveTab('indicadores')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['indicadores', 'indicators'])
                  ? 'bg-[#0e7c8f] text-white shadow-md shadow-[#0e7c8f]/30'
                  : 'text-slate-300 hover:bg-[#13253a] hover:text-white'
                }`}
            >
              <div className="flex items-center gap-3">
                <BarChart3 className={`w-4 h-4 ${isCurrent(['indicadores', 'indicators']) ? 'text-white' : 'text-slate-400'}`} />
                <span>Indicadores</span>
              </div>
            </button>
          )}
        </nav>

        {/* 2. Section Divider: SISTEMAS DE GESTIÓN (Solo se muestran los sistemas contratados - Ver Página 7) */}
        {(() => {
          const activeMods = effectiveActiveMods;
          const hasSst = activeMods.includes('SST');
          const hasEnvironmental = activeMods.includes('ENVIRONMENTAL');
          const hasPesv = activeMods.includes('PESV');
          const hasIso = activeMods.some(m => ['ISO_9001', 'ISO_14001', 'ISO_45001'].includes(m));
          const hasAnySystem = hasSst || hasEnvironmental || hasPesv || hasIso;

          if (!hasAnySystem) return null;

          return (
            <div className="pt-2">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 mb-2 flex items-center justify-between">
                <span>Sistemas de Gestión</span>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-mono">
                  {[hasSst, hasEnvironmental, hasPesv, hasIso].filter(Boolean).length} activo(s)
                </span>
              </div>

              <nav className="space-y-1">
                {/* SG-SST - Solo si está contratado */}
                {hasSst && (
                  <button
                    onClick={() => setActiveTab('sst')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['sst'])
                        ? 'bg-orange-600/30 text-orange-300 border border-orange-500/30 shadow-xs'
                        : 'text-slate-300 hover:bg-[#13253a] hover:text-white'
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      <HardHat className="w-4 h-4 text-orange-400" />
                      <span>SG-SST</span>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-orange-950 text-orange-400 font-semibold border border-orange-800/40">
                      {organization.sstStandardCount} Est.
                    </span>
                  </button>
                )}

                {/* Ambiental - Solo si está contratado */}
                {hasEnvironmental && (
                  <button
                    onClick={() => setActiveTab('ambiental')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['ambiental', 'environmental'])
                        ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 shadow-xs'
                        : 'text-slate-300 hover:bg-[#13253a] hover:text-white'
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      <Leaf className="w-4 h-4 text-emerald-400" />
                      <span>Ambiental</span>
                    </div>
                  </button>
                )}

                {/* PESV - Solo si está contratado */}
                {hasPesv && (
                  <button
                    onClick={() => setActiveTab('pesv')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['pesv'])
                        ? 'bg-sky-600/30 text-sky-300 border border-sky-500/30 shadow-xs'
                        : 'text-slate-300 hover:bg-[#13253a] hover:text-white'
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      <Car className="w-4 h-4 text-sky-400" />
                      <span>PESV</span>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-sky-950 text-sky-400 font-semibold border border-sky-800/40">
                      {organization.pesvLevel}
                    </span>
                  </button>
                )}

                {/* Sistemas ISO - Solo si está contratado */}
                {hasIso && (
                  <button
                    onClick={() => setActiveTab('iso')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['iso'])
                        ? 'bg-purple-600/30 text-purple-300 border border-purple-500/30 shadow-xs'
                        : 'text-slate-300 hover:bg-[#13253a] hover:text-white'
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      <Award className="w-4 h-4 text-purple-400" />
                      <span>Sistemas ISO</span>
                    </div>
                  </button>
                )}
              </nav>
            </div>
          );
        })()}

        {/* 3. Bottom Items: Configuración & Ayuda */}
        <div className="pt-2 border-t border-[#15273b] space-y-1">
          {canSeeSidebar('configuracion') && (
            <button
              onClick={() => setActiveTab('configuracion')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['configuracion', 'configuration', 'settings'])
                  ? 'bg-[#0e7c8f] text-white shadow-md shadow-[#0e7c8f]/30'
                  : 'text-slate-400 hover:bg-[#13253a] hover:text-white'
                }`}
            >
              <div className="flex items-center gap-3">
                <Settings className="w-4 h-4 text-slate-400" />
                <span>Configuración</span>
              </div>
              {isTabLocked('configuracion') && (
                <span className="flex items-center gap-1 text-[10px] text-amber-400 font-semibold" title="Restringido en modo Demostración">
                  <Lock className="w-3 h-3" />
                </span>
              )}
            </button>
          )}

          <button
            onClick={() => setActiveTab('ayuda')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${isCurrent(['ayuda', 'help'])
                ? 'bg-[#0e7c8f] text-white shadow-md shadow-[#0e7c8f]/30'
                : 'text-slate-400 hover:bg-[#13253a] hover:text-white'
              }`}
          >
            <HelpCircle className="w-4 h-4 text-slate-400" />
            <span>Ayuda</span>
          </button>

          {/* Estado Operativo y Almacenamiento HSEQ */}
          <div className="mt-2 p-2.5 rounded-xl bg-[#112235] border border-[#1a334e] text-xs">
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-slate-300 font-semibold flex items-center gap-1.5 truncate max-w-[135px]">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" /> {organization.sites?.[0]?.name || 'Sede Principal'}
              </span>
              <span className="text-[10px] text-emerald-400 font-bold px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/40 shrink-0">
                En Línea
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
              <span>Almacenamiento HSEQ</span>
              <span className="text-slate-200 font-bold">{usedStorageGb.toFixed(1)} / 10 GB</span>
            </div>
            <div className="w-full bg-[#08121d] rounded-full h-1.5 overflow-hidden">
              <div className="bg-gradient-to-r from-teal-500 to-sky-400 h-1.5 rounded-full transition-all" style={{ width: `${storagePercent}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* 4. Bottom Pinned Section: Buzón de Sugerencias */}
      <div className="p-3 border-t border-[#15273b] bg-[#0c1826]">
        <button
          type="button"
          onClick={() => setIsSugerenciasOpen(true)}
          className="group w-full p-3 rounded-2xl bg-gradient-to-r from-[#0e7c8f] via-teal-600 to-emerald-600 hover:from-[#1293a9] hover:via-teal-500 hover:to-emerald-500 text-white shadow-lg shadow-teal-950/50 border border-teal-400/30 transition-all duration-200 hover:-translate-y-0.5 flex items-center gap-3 text-left cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-xs border border-white/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <MessageSquarePlus className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="block text-xs font-black tracking-tight leading-tight">
              Buzón de Sugerencias
            </span>
            <span className="block text-[10px] text-teal-100/90 font-medium leading-tight mt-0.5">
              Envía tus ideas y mejoras a AGAE
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-white/80 group-hover:translate-x-0.5 transition-transform shrink-0" />
        </button>
      </div>

      <BuzonSugerenciasModal
        isOpen={isSugerenciasOpen}
        onClose={() => setIsSugerenciasOpen(false)}
      />
    </aside>
  );
};
