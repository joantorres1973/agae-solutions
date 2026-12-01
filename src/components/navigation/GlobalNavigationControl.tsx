'use client';

import React, { useEffect, useState } from 'react';
import { useApp } from '@/lib/store';
import {
  ArrowLeft,
  Home,
  AlertTriangle,
  ChevronRight,
  ShieldAlert,
  X
} from 'lucide-react';
import { getTabLabel } from '@/lib/navigation-utils';

interface GlobalNavigationControlProps {
  className?: string;
  showBreadcrumb?: boolean;
}

export const GlobalNavigationControl: React.FC<GlobalNavigationControlProps> = ({
  className = '',
  showBreadcrumb = true
}) => {
  const {
    activeTab,
    sstTargetSubTab,
    canGoBack,
    navigateBack,
    navigateHome,
    previousViewLabel,
    hasUnsavedChanges,
    isExitConfirmOpen,
    confirmExitMessage,
    confirmDiscardAndExit,
    cancelExit,
    openModalsCount
  } = useApp();

  // Detect if a modal/popup dialog is open in the DOM
  const [hasDomModal, setHasDomModal] = useState(false);

  useEffect(() => {
    const checkModal = () => {
      if (typeof document === 'undefined') return;
      // Exclude our own exit confirmation modal from triggering the floating bar
      const modals = document.querySelectorAll(
        '[role="dialog"]:not([data-nav-confirm="true"]), .fixed.inset-0.z-50, .fixed.inset-0.z-60, .fixed.inset-0.z-70, .fixed.inset-0.z-80'
      );
      setHasDomModal(modals.length > 0 || openModalsCount > 0);
    };

    checkModal();
    const interval = setInterval(checkModal, 500);
    return () => clearInterval(interval);
  }, [openModalsCount]);

  const currentTab = (activeTab || 'inicio').toLowerCase();
  const isHome = currentTab === 'inicio' || currentTab === 'dashboard';
  const currentLabel = getTabLabel(activeTab, sstTargetSubTab);

  return (
    <>
      {/* 1. Barra de Navegación Principal en Header */}
      <div className={`flex items-center gap-2 select-none ${className}`}>
        {/* Botón Volver */}
        <button
          type="button"
          onClick={navigateBack}
          disabled={!canGoBack && isHome && !hasDomModal}
          title={
            hasDomModal
              ? 'Volver / Cerrar ventana emergente'
              : previousViewLabel
              ? `Volver a ${previousViewLabel}`
              : isHome
              ? 'Ya estás en el Panel Principal'
              : 'Volver a la pantalla anterior'
          }
          className={`group flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm ${
            canGoBack || !isHome || hasDomModal
              ? 'bg-[#0b1724] hover:bg-[#13253a] text-white border border-[#1b344e] active:scale-95 cursor-pointer shadow-[#0b1724]/20'
              : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-50'
          }`}
          aria-label="Volver a la vista anterior"
        >
          <ArrowLeft className={`w-3.5 h-3.5 transition-transform ${
            canGoBack || !isHome || hasDomModal ? 'group-hover:-translate-x-0.5 text-teal-400' : 'text-slate-400'
          }`} />
          <span>Volver</span>
        </button>

        {/* Botón Inicio */}
        <button
          type="button"
          onClick={navigateHome}
          title="Regresar al Panel Principal de la plataforma"
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border active:scale-95 cursor-pointer ${
            isHome && !hasDomModal
              ? 'bg-teal-50 text-teal-800 border-teal-200/90 shadow-xs font-extrabold'
              : 'bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border-slate-200/90 shadow-sm'
          }`}
          aria-label="Regresar al inicio"
        >
          <Home className={`w-3.5 h-3.5 ${isHome && !hasDomModal ? 'text-teal-600' : 'text-slate-500'}`} />
          <span>Inicio</span>
        </button>

        {/* Miga de Pan (Breadcrumb) de Ubicación Activa */}
        {showBreadcrumb && (
          <div className="hidden xl:flex items-center gap-1.5 text-xs text-slate-600 ml-1.5 pl-2 border-l border-slate-200/80">
            <span className="text-slate-400 font-medium">AGAE</span>
            <ChevronRight className="w-3 h-3 text-slate-300 shrink-0" />
            <span className={`font-semibold truncate max-w-[200px] ${
              isHome ? 'text-teal-700 font-bold' : 'text-slate-800'
            }`}>
              {currentLabel}
            </span>

            {/* Alerta de cambios sin guardar en vista actual */}
            {hasUnsavedChanges && (
              <span className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                Cambios pendientes
              </span>
            )}
          </div>
        )}
      </div>

      {/* 2. Barra Flotante de Navegación Sobre Ventanas Emergentes (Modals/Popups) */}
      {hasDomModal && (
        <div className="fixed top-3 left-4 z-[90] flex items-center gap-2 bg-[#0b1724]/95 text-white backdrop-blur-md p-1.5 pl-2.5 pr-2 rounded-2xl shadow-2xl border border-white/20 animate-in fade-in slide-in-from-top-2 duration-150 select-none">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-teal-300 pr-2 border-r border-slate-700/80">
            <span className="w-2 h-2 rounded-full bg-teal-400 animate-ping" />
            <span>Ventana Emergente</span>
          </div>

          <button
            type="button"
            onClick={navigateBack}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition-all shadow active:scale-95 cursor-pointer"
            title="Cerrar ventana emergente y volver a la vista anterior"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>← Volver</span>
          </button>

          <button
            type="button"
            onClick={navigateHome}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer"
            title="Cerrar y volver al Panel Principal"
          >
            <Home className="w-3.5 h-3.5" />
            <span>⌂ Inicio</span>
          </button>
        </div>
      )}

      {/* 3. Modal Global de Confirmación de Cambios sin Guardar */}
      {isExitConfirmOpen && (
        <div 
          data-nav-confirm="true"
          className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200/90 animate-in zoom-in-95 duration-150 relative">
            <button
              onClick={cancelExit}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
              aria-label="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3.5 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0 shadow-sm">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 tracking-tight">
                  ¿Deseas salir de esta pantalla?
                </h3>
                <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/70 inline-block mt-0.5">
                  Cambios pendientes sin guardar
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed mb-6">
              {confirmExitMessage ||
                'Tienes información o modificaciones que aún no han sido guardadas. Si sales ahora, las modificaciones se descartarán.'}
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={cancelExit}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all active:scale-95 cursor-pointer"
              >
                Permanecer aquí
              </button>
              <button
                type="button"
                onClick={confirmDiscardAndExit}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-md shadow-rose-600/20 active:scale-95 cursor-pointer flex items-center gap-1.5"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Descartar y Salir</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
