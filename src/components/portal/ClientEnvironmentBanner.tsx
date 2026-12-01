'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { isStarkingAccount } from '@/lib/starking-data';
import {
  Sparkles,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Building2,
  ShieldCheck,
  FlaskConical,
  Trash2,
  ChevronRight,
  Info
} from 'lucide-react';

export const ClientEnvironmentBanner: React.FC = () => {
  const {
    organization,
    isCleanClientEnvironment,
    resetToCleanClientEnvironment,
    loadDemoEnvironment,
    characterization,
    showNotification
  } = useApp();

  const { user, isDemo } = useAuth();
  const [isConfirmingClean, setIsConfirmingClean] = useState(false);

  // El usuario demo no debe ver este banner ni tener opciones para reiniciar o cargar datos
  if (isDemo || user?.rol === 'demo') return null;

  // Cuentas de Starking Group S.A.S.: Primera empresa cliente real y autónoma en producción.
  // Jamás mostrar modo demo ni banner de reinicio.
  if (
    isStarkingAccount(organization.name) ||
    isStarkingAccount(user?.usuario) ||
    isStarkingAccount(user?.empresa)
  ) {
    return null;
  }

  // Mostrar únicamente si el usuario es cliente real y tiene datos demo cargados temporalmente.
  // En su entorno limpio habitual no se muestra ningún banner para mantener la vista limpia y sin saturación visual.
  const isClientUser = user?.rol === 'cliente' || user?.usuario?.startsWith('admin.');
  if (!isClientUser || isCleanClientEnvironment) return null;

  const handleResetToClean = () => {
    resetToCleanClientEnvironment(characterization, organization.activeModules, user);
    setIsConfirmingClean(false);
  };

  const handleLoadDemo = () => {
    loadDemoEnvironment();
  };

  return (
    <div className="mb-5 rounded-2xl border transition-all duration-300 overflow-hidden shadow-xs bg-white border-slate-200">
      {/* Barra superior con gradiente de estado */}
      <div
        className={`px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs ${
          isCleanClientEnvironment
            ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white'
            : 'bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white'
        }`}
      >
        <div className="flex items-center gap-2 font-medium">
          {isCleanClientEnvironment ? (
            <span className="flex items-center gap-1.5 font-bold tracking-wide">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-200"></span>
              </span>
              ENTORNO DE CLIENTE · INICIADO DESDE CEROS
            </span>
          ) : (
            <span className="flex items-center gap-1.5 font-bold tracking-wide">
              <FlaskConical className="w-3.5 h-3.5 text-amber-200 animate-pulse" />
              MODO DEMO ACTIVADO (DATOS DE EJEMPLO CARGADOS)
            </span>
          )}

          <span className="opacity-70 hidden sm:inline">|</span>
          <span className="opacity-90 hidden sm:inline">
            {organization.sstStandardCount} Estándares Mínimos (Res. 0312/2019) · Clase de Riesgo {organization.riskLevelArl}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isCleanClientEnvironment ? (
            <button
              onClick={handleLoadDemo}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold transition-all cursor-pointer backdrop-blur-xs"
              title="Carga datos ficticios de demostración para evaluar gráficos y tableros con registros de ejemplo"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Cargar datos demo de ejemplo</span>
            </button>
          ) : (
            <button
              onClick={() => setIsConfirmingClean(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-orange-800 hover:bg-orange-50 text-[11px] font-bold transition-all shadow-xs cursor-pointer"
              title="Borra los datos de prueba y restablece tu empresa a su estado limpio inicial"
            >
              <Trash2 className="w-3.5 h-3.5 text-orange-700" />
              <span>Limpiar entorno (Volver a ceros)</span>
            </button>
          )}
        </div>
      </div>

      {/* Contenido principal del banner */}
      <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/70">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shrink-0 shadow-xs">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                {organization.name}
              </h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-200/70 text-slate-700 border border-slate-300/60">
                {organization.nit ? `NIT: ${organization.nit}` : 'NIT: Pendiente de registrar'}
              </span>
              {organization.ciiu ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                  CIIU: {organization.ciiu.split(' - ')[0]}
                </span>
              ) : (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                  CIIU: Sin caracterizar
                </span>
              )}
            </div>

            <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
              {isCleanClientEnvironment ? (
                <>
                  Tu espacio de trabajo está <strong className="text-emerald-700 font-semibold">100% limpio y configurado</strong> según la caracterización de tu empresa. Puedes empezar a registrar a tus trabajadores, maquinaria, realizar tu autoevaluación inicial (Res. 0312) y gestionar tus pendientes legales.
                </>
              ) : (
                <>
                  Actualmente tienes cargados <strong className="text-amber-800 font-semibold">datos de demostración</strong> para visualizar dashboards completos y reportes. Cuando estés listo para operar tu empresa real, haz clic en <strong>Limpiar entorno</strong>.
                </>
              )}
            </p>
          </div>
        </div>

        {/* Acciones rápidas */}
        <div className="flex items-center gap-2 self-end md:self-center shrink-0">
          {isConfirmingClean ? (
            <div className="flex items-center gap-2 bg-amber-50 border border-amber-300 p-1.5 rounded-xl animate-in fade-in">
              <span className="text-[11px] font-bold text-amber-900 px-2">¿Confirmas reiniciar a ceros?</span>
              <button
                onClick={handleResetToClean}
                className="px-2.5 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs cursor-pointer transition-all"
              >
                Sí, limpiar
              </button>
              <button
                onClick={() => setIsConfirmingClean(false)}
                className="px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsConfirmingClean(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Reiniciar a ceros</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
