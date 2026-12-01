'use client';

import React from 'react';
import {
  X,
  FileText,
  AlertTriangle,
  Flame,
  Clock,
  CheckCircle2,
  Calendar,
  User,
  MapPin,
  ExternalLink,
  ShieldCheck,
  Tag,
  ArrowRight
} from 'lucide-react';
import { DashboardDetailRecord } from '@/lib/dashboard-detail-data';
import { useApp } from '@/lib/store';

interface RecordDetailModalProps {
  record: DashboardDetailRecord | null;
  onClose: () => void;
}

export const RecordDetailModal: React.FC<RecordDetailModalProps> = ({ record, onClose }) => {
  const { setActiveTab } = useApp();

  if (!record) return null;

  const handleNavigateToModule = () => {
    onClose();
    if (record.originalModule) {
      setActiveTab(record.originalModule as any);
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'CRITICO':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <Flame className="w-3.5 h-3.5" /> Crítico
          </span>
        );
      case 'ALTO':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5" /> Alto
          </span>
        );
      case 'MEDIO':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-yellow-50 text-yellow-700 border border-yellow-200">
            <Clock className="w-3.5 h-3.5" /> Medio
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
            Bajo
          </span>
        );
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ABIERTO':
        return <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-100 text-rose-800">Abierto</span>;
      case 'EN_GESTION':
      case 'EN_PROCESO':
        return <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 text-amber-800">En gestión</span>;
      case 'VENCIDO':
      case 'VENCIDA':
        return <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-100 text-rose-900 border border-rose-300">Vencido</span>;
      case 'EN_VERIFICACION':
        return <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-sky-100 text-sky-800">En verificación</span>;
      case 'CERRADO':
      case 'CERRADA':
      case 'CUMPLE':
      case 'EJECUTADA':
        return <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-800">Cerrado / Conforme</span>;
      case 'NO_CONFORME':
        return <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">No conforme</span>;
      case 'PROGRAMADA':
        return <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-800">Programada</span>;
      case 'PENDIENTE':
        return <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 text-amber-800">Pendiente</span>;
      default:
        return <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-700">{status}</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden animate-in zoom-in-95 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="p-3 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 shrink-0 mt-0.5">
              <FileText className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="px-2.5 py-0.5 rounded-md bg-sky-100 text-sky-800 font-mono font-bold text-xs tracking-wider">
                  {record.code}
                </span>
                {getSeverityBadge(record.severity)}
                {getStatusBadge(record.status)}
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                {record.title}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors shrink-0"
            title="Cerrar ventana"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-700">
          {/* Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
            <div className="flex items-center gap-2.5">
              <Tag className="w-4 h-4 text-slate-400 shrink-0" />
              <div>
                <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Origen</span>
                <span className="font-semibold text-slate-900">{record.origin}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
              <div>
                <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Sede / Área</span>
                <span className="font-semibold text-slate-900">{record.siteOrArea}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
              <div>
                <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Fecha Identificación</span>
                <span className="font-semibold text-slate-900">{record.date}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-slate-400 shrink-0" />
              <div>
                <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Fecha Límite</span>
                <span className="font-semibold text-slate-900">{record.dueDate || 'No asignada'}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <User className="w-4 h-4 text-slate-400 shrink-0" />
              <div>
                <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Responsable</span>
                <span className="font-semibold text-slate-900">{record.responsible}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
              <div>
                <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Acción ACPM Vinculada</span>
                <span className="font-semibold text-slate-900">
                  {record.linkedAcpmCode && record.linkedAcpmCode !== '—' ? (
                    <span className="text-sky-600 font-mono font-bold">{record.linkedAcpmCode}</span>
                  ) : (
                    'Sin acción ACPM asociada'
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Criterio Legal / Normativo */}
          {record.legalRef && (
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80">
              <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block mb-1">
                Marco Normativo & Criterio Legal
              </span>
              <p className="text-slate-800 font-medium leading-relaxed">
                {record.legalRef}
              </p>
            </div>
          )}

          {/* Descripción Técnica */}
          {record.description && (
            <div>
              <h4 className="font-bold text-slate-900 text-xs mb-1.5 uppercase tracking-wider">
                Descripción del Hallazgo / Requisito
              </h4>
              <p className="p-3.5 rounded-xl bg-white border border-slate-200 text-slate-700 leading-relaxed font-normal">
                {record.description}
              </p>
            </div>
          )}

          {/* Plan de Acción / Medidas Implementadas */}
          {record.actionPlanSummary && (
            <div>
              <h4 className="font-bold text-slate-900 text-xs mb-1.5 uppercase tracking-wider">
                Plan de Acción y Medidas Preventivas / Correctivas
              </h4>
              <p className="p-3.5 rounded-xl bg-teal-50/60 border border-teal-200 text-teal-950 leading-relaxed font-medium">
                {record.actionPlanSummary}
              </p>
            </div>
          )}

          {/* Evidencias / Notas Técnicas */}
          {record.evidenceNotes && (
            <div>
              <h4 className="font-bold text-slate-900 text-xs mb-1.5 uppercase tracking-wider">
                Evidencias Documentales y Trazabilidad
              </h4>
              <p className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 leading-relaxed">
                {record.evidenceNotes}
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition-colors"
          >
            Cerrar detalle
          </button>

          <button
            onClick={handleNavigateToModule}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#0e7c8f] to-teal-600 hover:from-[#0b6372] hover:to-teal-700 text-white rounded-xl text-xs font-bold shadow-md shadow-teal-700/20 transition-all"
          >
            <span>Ir al módulo original</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
