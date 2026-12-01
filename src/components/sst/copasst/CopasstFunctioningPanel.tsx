// src/components/sst/copasst/CopasstFunctioningPanel.tsx
'use client';

import React, { useMemo } from 'react';
import { CopasstGlobalState } from '@/types/copasst';
import {
  Users,
  Calendar,
  CheckCircle2,
  Clock,
  Award,
  AlertTriangle,
  FileDown,
  ExternalLink,
  History
} from 'lucide-react';

interface CopasstFunctioningPanelProps {
  copasstState: CopasstGlobalState;
  workers: Array<{ id: string; firstName: string; lastName: string; position?: string; area?: string; docNumber?: string }>;
  trainings: Array<{ id: string; code?: string; topic: string; scheduledDate?: string; actualDate?: string; status: string }>;
  inspectionsCount: number;
  acpmActions: Array<{ id: string; code?: string; description: string; source?: string; responsibleName?: string; status: string }>;
  onOpenTrainingsModule: () => void;
  onOpenAcpmModule: () => void;
  onDownloadAnnualReport: () => void;
  onPreviewAnnualReport: () => void;
}

export const CopasstFunctioningPanel: React.FC<CopasstFunctioningPanelProps> = ({
  copasstState,
  workers,
  trainings,
  inspectionsCount,
  acpmActions,
  onOpenTrainingsModule,
  onOpenAcpmModule,
  onDownloadAnnualReport,
  onPreviewAnnualReport
}) => {
  const activeMembers = useMemo(() => copasstState.members.filter(m => m.isActive), [copasstState.members]);

  // Filtrar capacitaciones del módulo central relacionadas con COPASST / Vigía / 1.1.7
  const copasstTrainings = useMemo(() => {
    return trainings.filter(t => /copasst|vigia|vigía|comite|comité|1\.1\.7|paritario/i.test(t.topic || ''));
  }, [trainings]);

  // Filtrar hallazgos/acciones del módulo central ACPM relacionadas con COPASST / Vigía / Inspección
  const copasstAcpm = useMemo(() => {
    return acpmActions.filter(a =>
      /copasst|vigia|vigía|comite|comité|inspeccion|inspección/i.test(`${a.source || ''} ${a.description || ''}`)
    );
  }, [acpmActions]);

  const completedCommitments = copasstState.commitments.filter(c => c.status === 'CUMPLIDO').length;
  const pendingCommitments = copasstState.commitments.filter(c => c.status !== 'CUMPLIDO').length;

  return (
    <div className="space-y-5">
      {/* Encabezado + Informe Anual */}
      <div className="p-5 rounded-2xl border border-slate-200 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-black text-slate-900">
            Funcionamiento del Comité e Integración con Módulos Centrales
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Consulta en tiempo real integrantes vigentes, reuniones, actas, compromisos, capacitaciones (Capacitación) y hallazgos/acciones (ACPM) sin duplicar registros.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onPreviewAnnualReport}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold cursor-pointer"
          >
            Vista previa Informe Anual
          </button>
          <button
            type="button"
            onClick={onDownloadAnnualReport}
            className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileDown className="w-4 h-4" /> Descargar Informe Anual COPASST (PDF)
          </button>
        </div>
      </div>

      {/* Resumen operativo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl border border-slate-200 bg-white">
          <div className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-emerald-600" /> Integrantes vigentes
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{activeMembers.length}</div>
          <div className="text-[11px] text-slate-400">
            {copasstState.mechanismType === 'VIGIA_SST' ? 'Vigía SST' : 'Empleador y Trabajadores'}
          </div>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200 bg-white">
          <div className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-sky-600" /> Reuniones y actas
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{copasstState.meetings.length}</div>
          <div className="text-[11px] text-slate-400">Actas generadas en el periodo</div>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200 bg-white">
          <div className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Compromisos
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            <span className="text-emerald-600">{completedCommitments}</span>
            <span className="text-slate-300 mx-1">/</span>
            <span className="text-amber-600">{pendingCommitments}</span>
          </div>
          <div className="text-[11px] text-slate-400">Cumplidos / Pendientes</div>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200 bg-white">
          <div className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-indigo-600" /> Inspecciones asociadas
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{inspectionsCount}</div>
          <div className="text-[11px] text-slate-400">Consolidadas en Informe Anual</div>
        </div>
      </div>

      {/* Integrantes Vigentes */}
      <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3">
        <div className="text-xs font-black text-slate-900">Integrantes Vigentes ({copasstState.periodStart} – {copasstState.periodEnd})</div>
        {activeMembers.length === 0 ? (
          <p className="text-xs text-slate-400">Aún no se han conformado integrantes para este periodo.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
            {activeMembers.map(m => {
              const w = workers.find(x => x.id === m.workerId);
              return (
                <div key={m.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">{w ? `${w.firstName} ${w.lastName}` : 'Integrante'}</div>
                    <div className="text-[11px] text-slate-500">{w?.position || 'Cargo'} • {w?.area || 'General'}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    {m.role} ({m.party === 'EMPLEADOR' ? 'Empleador' : 'Trabajadores'})
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Consulta directa a Capacitación y ACPM */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-600" />
              Capacitaciones del Comité (Módulo Capacitación)
            </div>
            <button
              type="button"
              onClick={onOpenTrainingsModule}
              className="text-[11px] font-bold text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Ir a Capacitación <ExternalLink className="w-3 h-3" />
            </button>
          </div>
          {copasstTrainings.length === 0 ? (
            <p className="text-xs text-slate-400">
              No hay capacitaciones específicas del COPASST registradas aún en el módulo central de Capacitación.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {copasstTrainings.slice(0, 6).map(t => (
                <div key={t.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">{t.topic}</div>
                    <div className="text-[11px] text-slate-500">{t.actualDate || t.scheduledDate || 'Por programar'}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px] self-start">{t.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              Hallazgos y Acciones (Módulo Central ACPM)
            </div>
            <button
              type="button"
              onClick={onOpenAcpmModule}
              className="text-[11px] font-bold text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Ir a ACPM <ExternalLink className="w-3 h-3" />
            </button>
          </div>
          {copasstAcpm.length === 0 ? (
            <p className="text-xs text-slate-400">
              No hay acciones ACPM asociadas al COPASST o inspecciones en el módulo central de Acciones.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {copasstAcpm.slice(0, 6).map(a => (
                <div key={a.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">{a.description}</div>
                    <div className="text-[11px] text-slate-500">{a.code || 'ACPM'} • {a.responsibleName || 'Responsable'}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px] self-start">{a.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Historial de periodos anteriores */}
      <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3">
        <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
          <History className="w-4 h-4 text-slate-600" /> Historial de Periodos Anteriores
        </div>
        {(copasstState.processHistory || []).length === 0 ? (
          <p className="text-xs text-slate-400">No hay periodos cerrados anteriores registrados todavía.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {(copasstState.processHistory || []).map(h => (
              <div key={h.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between gap-3">
                <div>
                  <div className="font-bold text-slate-900">
                    {h.mechanismType === 'VIGIA_SST' ? 'Vigía SST' : 'COPASST'} ({h.periodStart} – {h.periodEnd})
                  </div>
                  <div className="text-slate-600">{h.summary}</div>
                </div>
                <span className="font-mono text-[11px] text-slate-500 shrink-0">{h.actCode}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
