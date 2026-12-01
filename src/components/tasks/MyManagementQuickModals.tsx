'use client';

import React, { useState, useMemo } from 'react';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Calendar,
  User,
  Building,
  FileText,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  Layers,
  Sparkles,
  Paperclip,
  Check,
  UploadCloud,
  FileCheck2,
  Trash2
} from 'lucide-react';
import { ModuleType, Task, Evidence } from '@/types';
import { SstStandardDefinition } from '@/types/sst';
import { MonthScheduleItem } from '@/types/annual-work-plan';
import { resolvePatCategoryAndModule } from '@/lib/pat-resolver';

// ----------------------------------------------------
// 1. Modal: Nueva Actividad / Tarea
// ----------------------------------------------------
interface NewActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (task: Omit<Task, 'id'>) => void;
  standards: SstStandardDefinition[];
  sites: Array<{ id: string; name: string }>;
  defaultModule?: ModuleType;
}

export const NewActivityModal: React.FC<NewActivityModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  standards,
  sites,
  defaultModule = 'SST'
}) => {
  const [title, setTitle] = useState('');
  const [module, setModule] = useState<ModuleType>(defaultModule);
  const [type, setType] = useState<Task['type']>('INSPECCION');
  const [responsible, setResponsible] = useState('Carolina Pérez (Profesional SST)');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().substring(0, 10);
  });
  const [priority, setPriority] = useState<Task['priority']>('ALTA');
  const [siteName, setSiteName] = useState(sites[0]?.name || 'Sede Principal');
  const [linkedStandardCode, setLinkedStandardCode] = useState<string>('2.1.4');
  const [description, setDescription] = useState('');

  const resolvedPreview = useMemo(
    () => resolvePatCategoryAndModule(type, linkedStandardCode, module),
    [type, linkedStandardCode, module]
  );

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !responsible.trim()) return;

    onSubmit({
      title: title.trim(),
      description: description.trim() || undefined,
      module,
      type,
      dueDate,
      responsible: responsible.trim(),
      priority,
      status: 'PENDIENTE',
      siteName,
      linkedModuleCode: linkedStandardCode || undefined,
      linkToPat: false
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-5 sm:p-6 space-y-4 shadow-2xl overflow-y-auto max-h-[90vh]"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
              <Calendar className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Programar Nueva Tarea Operativa</h3>
              <p className="text-[11px] text-slate-500">
                Se registrará en tu lista personal de pendientes en Mi Gestión sin alterar otros módulos.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3.5 text-xs">
          {/* Título */}
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Nombre de la Tarea o Actividad *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Ej: Inspección preoperacional de montacargas y estibadores..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 focus:bg-white focus:border-teal-500 focus:outline-none transition-all"
            />
          </div>

          {/* Sistema / Módulo y Tipo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Sistema de Gestión</label>
              <select
                value={module}
                onChange={e => setModule(e.target.value as ModuleType)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-800 focus:bg-white focus:outline-none"
              >
                <option value="SST">SG-SST (Seguridad y Salud)</option>
                <option value="ENVIRONMENTAL">Gestión Ambiental</option>
                <option value="PESV">Seguridad Vial (PESV)</option>
                <option value="ISO_9001">Sistemas ISO (Calidad / Tri-norma)</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Tipo de Actividad</label>
              <select
                value={type}
                onChange={e => setType(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-800 focus:bg-white focus:outline-none"
              >
                <option value="INSPECCION">Inspección de Seguridad</option>
                <option value="AUDITORIA">Auditoría / Verificación</option>
                <option value="CAPACITACION">Capacitación / Formación</option>
                <option value="MANTENIMIENTO">Mantenimiento Preventivo</option>
                <option value="ACPM">Acción Correctiva / ACPM</option>
                <option value="PLAN_ANUAL">Plan Anual de Trabajo (PAT)</option>
                <option value="REPORTE">Atención de Reporte Inseguro</option>
              </select>
            </div>
          </div>

          {/* Estándar SG-SST relacionado */}
          {module === 'SST' && (
            <div>
              <label className="font-semibold text-slate-700 block mb-1 flex items-center justify-between">
                <span>Estándar Normativo Relacionado (Res. 0312 / Dec. 1072)</span>
                <span className="text-[10px] text-teal-700 font-normal">Interconexión Oficial</span>
              </label>
              <select
                value={linkedStandardCode}
                onChange={e => setLinkedStandardCode(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-800 focus:bg-white focus:outline-none"
              >
                <option value="">-- Sin estándar específico --</option>
                {standards.map(std => (
                  <option key={std.code} value={std.code}>
                    {std.code} - {std.title} ({std.cycle} • {std.weight}%)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Responsable y Sede */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Responsable Asignado *</label>
              <input
                type="text"
                required
                value={responsible}
                onChange={e => setResponsible(e.target.value)}
                placeholder="Ej: Carolina Pérez / Ing. Marcela Rincón"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-800 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Sede Operativa</label>
              <select
                value={siteName}
                onChange={e => setSiteName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-800 focus:bg-white focus:outline-none"
              >
                {sites.map(s => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Fecha Límite y Prioridad */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Fecha Límite *</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-800 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Prioridad</label>
              <select
                value={priority}
                onChange={e => setPriority(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-800 focus:bg-white focus:outline-none"
              >
                <option value="CRITICA">Crítica (Riesgo Inminente o Vencimiento Legal)</option>
                <option value="ALTA">Alta</option>
                <option value="MEDIA">Media</option>
                <option value="BAJA">Baja</option>
              </select>
            </div>
          </div>

          {/* Descripción / Notas */}
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Descripción o Instrucciones de Ejecución
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Detalle de criterios técnicos, soporte documental esperado o requerimientos..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Aviso de Alcance Operativo */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-slate-800">Alcance Operativo:</span>{' '}
              Esta tarea se registra exclusivamente en tu lista de trabajo pendiente. Los planes oficiales (como el Plan Anual PAT del Estándar 2.1.4) se configuran y aprueban directamente en sus módulos oficiales para mantener el orden documental.
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-[#0094b6] hover:bg-[#00819e] text-white text-xs font-bold shadow transition-all flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" />
            Guardar Tarea Pendiente
          </button>
        </div>
      </form>
    </div>
  );
};

// ----------------------------------------------------
// 2. Modal: Detalle de Registro / Tarea
// ----------------------------------------------------
interface ActivityDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: {
    id: string;
    title: string;
    module: string;
    originCode: string;
    dueDate: string;
    priority: string;
    status: string;
    responsible: string;
    siteName?: string;
    description?: string;
    linkedStandardCode?: string;
    linkedPatActivityId?: string;
    linkedPatActivityCode?: string;
    targetTab?: string;
    targetSubTab?: string;
    evidenceNotes?: string;
  } | null;
  onNavigateToOrigin?: (tab: string, subTab?: string) => void;
  onNavigateToPat?: (activityId?: string) => void;
  onToggleComplete?: (id: string) => void;
}

export const ActivityDetailModal: React.FC<ActivityDetailModalProps> = ({
  isOpen,
  onClose,
  record,
  onNavigateToOrigin,
  onNavigateToPat,
  onToggleComplete
}) => {
  if (!isOpen || !record) return null;

  const isCompleted = record.status === 'COMPLETADA' || record.status === 'CUMPLIDA_VERIFICADA' || record.status === 'CERRADA';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 font-mono text-xs font-bold">
              {record.originCode}
            </span>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {record.module}
              </span>
              <h3 className="text-sm font-bold text-slate-900 leading-tight">
                Detalle del Registro
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3.5 text-xs">
          <div>
            <h4 className="text-sm font-bold text-slate-900 leading-snug">{record.title}</h4>
            {record.description && (
              <p className="text-slate-600 mt-1.5 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                {record.description}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div>
              <span className="text-[10px] text-slate-400 font-semibold block">Responsable</span>
              <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                <User className="w-3 h-3 text-teal-600" />
                {record.responsible}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-semibold block">Fecha Límite</span>
              <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                <Calendar className="w-3 h-3 text-amber-600" />
                {record.dueDate}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-semibold block">Sede Operativa</span>
              <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                <Building className="w-3 h-3 text-slate-500" />
                {record.siteName || 'Sede Principal'}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-semibold block">Prioridad / Estado</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-800">
                  {record.priority}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isCompleted ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {record.status}
                </span>
              </div>
            </div>
          </div>

          {record.linkedStandardCode && (
            <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200/80 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-teal-900 block text-xs">
                  Estándar SG-SST Asociado: {record.linkedStandardCode}
                </span>
                <span className="text-[11px] text-teal-700 leading-tight block mt-0.5">
                  Conforme a la Resolución 0312 de 2019 y Decreto 1072 de 2015.
                </span>
              </div>
            </div>
          )}

          {record.linkedPatActivityCode && (
            <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200/90 flex items-start gap-2.5">
              <FileCheck2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-bold text-blue-900 block text-xs">
                  Vinculada al Plan Anual de Trabajo (PAT): {record.linkedPatActivityCode}
                </span>
                <span className="text-[11px] text-blue-700 leading-tight block mt-0.5">
                  Estándar 2.1.4 • Registrada y sincronizada con el cronograma oficial de la vigencia.
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <div>
            {onToggleComplete && (
              <button
                type="button"
                onClick={() => {
                  onToggleComplete(record.id);
                  onClose();
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  isCompleted
                    ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                }`}
              >
                {isCompleted ? 'Reabrir tarea' : 'Marcar como realizada'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
            >
              Cerrar
            </button>
            {onNavigateToPat && (
              <button
                type="button"
                onClick={() => {
                  onNavigateToPat(record.linkedPatActivityId);
                  onClose();
                }}
                className="px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center gap-1.5 border border-blue-200 transition-colors"
                title="Ver actividad en el Plan Anual de Trabajo (PAT)"
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Ver en PAT</span>
              </button>
            )}
            {onNavigateToOrigin && (
              <button
                type="button"
                onClick={() => {
                  onNavigateToOrigin(record.targetTab || 'sst', record.targetSubTab);
                  onClose();
                }}
                className="px-4 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 shadow"
              >
                <span>Ir al módulo de origen</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ----------------------------------------------------
// 3. Modal: Registro de Avance en Plan Anual
// ----------------------------------------------------
interface AnnualOccurrenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  activityTitle: string;
  activityCode: string;
  monthNumber: number;
  monthName: string;
  currentStatus: string;
  onSubmit: (data: {
    status: 'CUMPLIDA_VERIFICADA' | 'EJECUTADA_PENDIENTE_VERIFICACION';
    executionDescription: string;
    evidenceFileName: string;
    registeredBy: string;
  }) => void;
}

export const AnnualOccurrenceModal: React.FC<AnnualOccurrenceModalProps> = ({
  isOpen,
  onClose,
  activityTitle,
  activityCode,
  monthNumber,
  monthName,
  currentStatus,
  onSubmit
}) => {
  const [status, setStatus] = useState<'CUMPLIDA_VERIFICADA' | 'EJECUTADA_PENDIENTE_VERIFICACION'>('CUMPLIDA_VERIFICADA');
  const [desc, setDesc] = useState(`Ejecución de actividad programada en ${monthName} con verificación del soporte documental.`);
  const [evidenceName, setEvidenceName] = useState(`REG-${activityCode}-2026-M${String(monthNumber).padStart(2, '0')}.pdf`);
  const [registeredBy, setRegisteredBy] = useState('Carolina Pérez (Profesional SST)');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      status,
      executionDescription: desc,
      evidenceFileName: evidenceName,
      registeredBy
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 font-mono text-xs font-bold">
              {activityCode}
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Registrar Avance • Mes de {monthName}</h3>
              <p className="text-[11px] text-slate-500">Plan Anual de Trabajo (Estándar 2.1.4)</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-700 font-medium">
            {activityTitle}
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Estado de la Ocurrencia *</label>
            <select
              value={status}
              onChange={e => setStatus(e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-800 focus:bg-white focus:outline-none"
            >
              <option value="CUMPLIDA_VERIFICADA">Cumplida y Verificada (Con evidencia y cierre)</option>
              <option value="EJECUTADA_PENDIENTE_VERIFICACION">Ejecutada (Pendiente de verificación / firma)</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Descripción del Avance o Resultado *</label>
            <textarea
              required
              rows={3}
              value={desc}
              onChange={e => setDesc(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Nombre del Archivo de Evidencia</label>
              <input
                type="text"
                value={evidenceName}
                onChange={e => setEvidenceName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-800 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Registrado Por</label>
              <input
                type="text"
                value={registeredBy}
                onChange={e => setRegisteredBy(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-800 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold">
            Cancelar
          </button>
          <button type="submit" className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow">
            <Check className="w-3.5 h-3.5" />
            Guardar Avance
          </button>
        </div>
      </form>
    </div>
  );
};
