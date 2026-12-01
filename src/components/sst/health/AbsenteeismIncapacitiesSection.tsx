// src/components/sst/health/AbsenteeismIncapacitiesSection.tsx
'use client';

import React, { useMemo, useRef, useState } from 'react';
import { AbsenteeismContingency, AbsenteeismMedicalRecord } from '@/types/epidemiology-indicators';
import {
  Calendar,
  FileText,
  PlusCircle,
  Upload,
  Download,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Users,
  Lock,
  Unlock,
  BarChart3,
  Search,
  ExternalLink,
  X,
  Edit3
} from 'lucide-react';

export interface AbsenteeismIncapacitiesSectionProps {
  records: AbsenteeismMedicalRecord[];
  activeWorkers: Array<{
    id: string;
    firstName: string;
    lastName: string;
    docNumber?: string;
    position?: string;
    area?: string;
  }>;
  confidentialAccessUnlocked: boolean;
  onToggleConfidentialAccess: () => void;
  addAbsenteeismRecord: (recordData: Omit<AbsenteeismMedicalRecord, 'id' | 'code'>) => void;
  updateAbsenteeismRecord: (id: string, updates: Partial<AbsenteeismMedicalRecord>) => void;
  onNavigateToIndicators: () => void;
  showNotification: (msg: string, type?: 'success' | 'warning' | 'info') => void;
}

const CONTINGENCY_LABELS: Record<AbsenteeismContingency, string> = {
  ENFERMEDAD_COMUN: 'Enfermedad general',
  ACCIDENTE_TRABAJO: 'Accidente de trabajo',
  ENFERMEDAD_LABORAL: 'Enfermedad laboral',
  MATERNIDAD_PATERNIDAD: 'Licencia maternidad / paternidad',
  LICENCIA: 'Licencia',
  OTRA: 'Otra categoría'
};

const STATUS_BADGE: Record<string, string> = {
  ACTIVA: 'bg-sky-50 text-sky-700 border-sky-200',
  FINALIZADA: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDIENTE_SOPORTE: 'bg-amber-50 text-amber-700 border-amber-200',
  ANULADA: 'bg-slate-100 text-slate-500 border-slate-200'
};

function computeInclusiveDays(start: string, end: string): number {
  if (!start || !end) return 0;
  const s = new Date(`${start}T00:00:00`);
  const e = new Date(`${end}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
  return Math.floor((e.getTime() - s.getTime()) / 86400000) + 1;
}

function getEffectiveStatus(rec: AbsenteeismMedicalRecord, todayIso: string): NonNullable<AbsenteeismMedicalRecord['recordStatus']> {
  if (rec.recordStatus === 'ANULADA') return 'ANULADA';
  if (!rec.supportFileName && rec.recordStatus === 'PENDIENTE_SOPORTE') return 'PENDIENTE_SOPORTE';
  if (rec.recordStatus) return rec.recordStatus;
  if (rec.endDate && rec.endDate < todayIso) return 'FINALIZADA';
  return 'ACTIVA';
}

export const AbsenteeismIncapacitiesSection: React.FC<AbsenteeismIncapacitiesSectionProps> = ({
  records,
  activeWorkers,
  confidentialAccessUnlocked,
  onToggleConfidentialAccess,
  addAbsenteeismRecord,
  updateAbsenteeismRecord,
  onNavigateToIndicators,
  showNotification
}) => {
  const todayIso = new Date().toISOString().slice(0, 10);
  const currentMonth = todayIso.slice(0, 7);

  const [periodFilter, setPeriodFilter] = useState<string>(currentMonth);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'RECORDS' | 'BY_WORKER'>('RECORDS');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form state (sin pedir datos ya existentes en el perfil del trabajador ni diagnósticos médicos innecesarios)
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [contingencyType, setContingencyType] = useState<AbsenteeismContingency>('ENFERMEDAD_COMUN');
  const [startDate, setStartDate] = useState(todayIso);
  const [endDate, setEndDate] = useState(todayIso);
  const [daysOfAbsence, setDaysOfAbsence] = useState<number>(1);
  const [issuingEntity, setIssuingEntity] = useState('');
  const [recordStatus, setRecordStatus] = useState<NonNullable<AbsenteeismMedicalRecord['recordStatus']>>('ACTIVA');
  const [notes, setNotes] = useState('');
  const [supportFileName, setSupportFileName] = useState('');
  const [supportFileUrl, setSupportFileUrl] = useState('');
  const [supportFileSize, setSupportFileSize] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedWorker = useMemo(
    () => activeWorkers.find(w => w.id === selectedWorkerId),
    [activeWorkers, selectedWorkerId]
  );

  const handleDatesChange = (nextStart: string, nextEnd: string) => {
    setStartDate(nextStart);
    setEndDate(nextEnd);
    const calc = computeInclusiveDays(nextStart, nextEnd);
    if (calc > 0) setDaysOfAbsence(calc);
  };

  const handleUploadSupport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setSupportFileName(file.name);
      setSupportFileUrl(String(reader.result || ''));
      setSupportFileSize(`${Math.max(1, Math.round(file.size / 1024))} KB`);
      if (recordStatus === 'PENDIENTE_SOPORTE') {
        setRecordStatus(endDate < todayIso ? 'FINALIZADA' : 'ACTIVA');
      }
      showNotification('Soporte documental adjuntado', 'success');
    };
    reader.readAsDataURL(file);
  };

  const resetForm = () => {
    setEditingId(null);
    setSelectedWorkerId('');
    setContingencyType('ENFERMEDAD_COMUN');
    setStartDate(todayIso);
    setEndDate(todayIso);
    setDaysOfAbsence(1);
    setIssuingEntity('');
    setRecordStatus('ACTIVA');
    setNotes('');
    setSupportFileName('');
    setSupportFileUrl('');
    setSupportFileSize('');
  };

  const handleOpenEdit = (rec: AbsenteeismMedicalRecord) => {
    setEditingId(rec.id);
    setSelectedWorkerId(rec.workerId);
    setContingencyType(rec.contingencyType);
    setStartDate(rec.startDate);
    setEndDate(rec.endDate);
    setDaysOfAbsence(rec.daysOfAbsence);
    setIssuingEntity(rec.issuingEntity || '');
    setRecordStatus(getEffectiveStatus(rec, todayIso));
    setNotes(rec.notes || '');
    setSupportFileName(rec.supportFileName || '');
    setSupportFileUrl(rec.supportFileUrl || '');
    setSupportFileSize(rec.supportFileSize || '');
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorker && !editingId) {
      showNotification('Seleccione el trabajador desde la base maestra.', 'warning');
      return;
    }
    if (!startDate || !endDate || daysOfAbsence <= 0) {
      showNotification('Verifique las fechas de inicio, finalización y el número de días.', 'warning');
      return;
    }
    if (!issuingEntity.trim()) {
      showNotification('Indique la entidad que expide el documento (EPS, ARL, IPS o similar).', 'warning');
      return;
    }

    const finalStatus: NonNullable<AbsenteeismMedicalRecord['recordStatus']> =
      !supportFileName && recordStatus !== 'ANULADA' && recordStatus !== 'FINALIZADA'
        ? 'PENDIENTE_SOPORTE'
        : recordStatus;

    if (editingId) {
      updateAbsenteeismRecord(editingId, {
        contingencyType,
        startDate,
        endDate,
        daysOfAbsence: Number(daysOfAbsence),
        issuingEntity: issuingEntity.trim(),
        recordStatus: finalStatus,
        notes: notes.trim() || undefined,
        supportFileName: supportFileName || undefined,
        supportFileUrl: supportFileUrl || undefined,
        supportFileSize: supportFileSize || undefined
      });
      showNotification('Registro de incapacidad actualizado y sincronizado con Indicadores.', 'success');
    } else if (selectedWorker) {
      const fullName = `${selectedWorker.firstName} ${selectedWorker.lastName}`.trim();
      addAbsenteeismRecord({
        workerId: selectedWorker.id,
        workerName: fullName,
        documentNumber: selectedWorker.docNumber || '',
        position: selectedWorker.position || 'Cargo registrado',
        area: selectedWorker.area || 'Área general',
        contingencyType,
        cie10Code: 'RESERVADO',
        cie10Diagnosis: 'Información médica reservada',
        startDate,
        endDate,
        daysOfAbsence: Number(daysOfAbsence),
        issuingEntity: issuingEntity.trim(),
        entityFilingRef: '',
        directCostEstimateCop: 0,
        payrollChargeStatus:
          contingencyType === 'ACCIDENTE_TRABAJO' || contingencyType === 'ENFERMEDAD_LABORAL'
            ? 'RECONOCIDA_ARL'
            : 'RECONOCIDA_EPS',
        isWorkplaceReintegrationDone: false,
        notes: notes.trim() || undefined,
        recordStatus: finalStatus,
        supportFileName: supportFileName || undefined,
        supportFileUrl: supportFileUrl || undefined,
        supportFileSize: supportFileSize || undefined,
        createdAt: todayIso
      });
      showNotification('Incapacidad registrada y sincronizada automáticamente con el módulo de Indicadores.', 'success');
    }

    resetForm();
    setIsFormOpen(false);
  };

  // Registros filtrados por periodo (YYYY-MM o YYYY o ALL) y búsqueda
  const periodRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter(r => {
      if (r.recordStatus === 'ANULADA') return false;
      const matchesPeriod =
        periodFilter === 'ALL' ? true : (r.startDate || '').startsWith(periodFilter);
      if (!matchesPeriod) return false;
      if (!q) return true;
      return (
        r.workerName.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        (r.issuingEntity || '').toLowerCase().includes(q) ||
        (r.area || '').toLowerCase().includes(q)
      );
    });
  }, [records, periodFilter, searchQuery]);

  // Métricas del tablero sencillo
  const metrics = useMemo(() => {
    let totalDays = 0;
    let activeCount = 0;
    let finalizedCount = 0;
    const byType: Record<string, number> = {};
    const endingSoon: AbsenteeismMedicalRecord[] = [];
    const missingSupport: AbsenteeismMedicalRecord[] = [];

    const todayMs = new Date(`${todayIso}T00:00:00`).getTime();

    periodRecords.forEach(r => {
      const days = Number(r.daysOfAbsence) || 0;
      totalDays += days;
      const st = getEffectiveStatus(r, todayIso);
      if (st === 'FINALIZADA') finalizedCount += 1;
      else activeCount += 1;

      const label = CONTINGENCY_LABELS[r.contingencyType] || r.contingencyType;
      byType[label] = (byType[label] || 0) + days;

      if (!r.supportFileName) {
        missingSupport.push(r);
      }
      if (r.endDate && st !== 'FINALIZADA') {
        const diffDays = Math.ceil((new Date(`${r.endDate}T00:00:00`).getTime() - todayMs) / 86400000);
        if (diffDays >= 0 && diffDays <= 3) {
          endingSoon.push(r);
        }
      }
    });

    return {
      totalCount: periodRecords.length,
      totalDays,
      activeCount,
      finalizedCount,
      byType,
      endingSoon,
      missingSupport
    };
  }, [periodRecords, todayIso]);

  // Historial agrupado por trabajador
  const historyByWorker = useMemo(() => {
    const map = new Map<
      string,
      { workerName: string; area: string; position: string; count: number; totalDays: number; lastStart: string }
    >();
    periodRecords.forEach(r => {
      const key = r.workerId || r.workerName;
      const prev = map.get(key);
      if (!prev) {
        map.set(key, {
          workerName: r.workerName,
          area: r.area,
          position: r.position,
          count: 1,
          totalDays: Number(r.daysOfAbsence) || 0,
          lastStart: r.startDate
        });
      } else {
        prev.count += 1;
        prev.totalDays += Number(r.daysOfAbsence) || 0;
        if (r.startDate > prev.lastStart) prev.lastStart = r.startDate;
      }
    });
    return Array.from(map.values()).sort((a, b) => b.totalDays - a.totalDays);
  }, [periodRecords]);

  return (
    <div className="space-y-5">
      {/* Encabezado e Integración Directa con Indicadores */}
      <div className="p-5 rounded-2xl border border-slate-200 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-black text-slate-900">Incapacidades y Ausentismo</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Conectado a Indicadores (Ausentismo Médico)
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Registre cada incapacidad una sola vez. Los días de ausencia alimentan automáticamente el indicador de Ausentismo por Causa Médica sin exponer diagnósticos clínicos innecesarios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleConfidentialAccess}
            className={`px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer ${
              confidentialAccessUnlocked
                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
            title="Restringe la descarga de soportes y notas reservadas según rol autorizado"
          >
            {confidentialAccessUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            {confidentialAccessUnlocked ? 'Acceso autorizado activo' : 'Habilitar soportes reservados'}
          </button>

          <button
            type="button"
            onClick={onNavigateToIndicators}
            className="px-3 py-2 rounded-xl text-xs font-bold border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Ver indicador en Indicadores
            <ExternalLink className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => {
              resetForm();
              setIsFormOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> Registrar Incapacidad
          </button>
        </div>
      </div>

      {/* Tablero sencillo de Control y Seguimiento */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl border border-slate-200 bg-white">
          <span className="text-[11px] font-bold text-slate-500 uppercase">Incapacidades del periodo</span>
          <div className="text-2xl font-black text-slate-900 mt-1">{metrics.totalCount}</div>
          <span className="text-[11px] text-slate-400">Periodo: {periodFilter === 'ALL' ? 'Todos' : periodFilter}</span>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200 bg-white">
          <span className="text-[11px] font-bold text-slate-500 uppercase">Días acumulados de ausencia</span>
          <div className="text-2xl font-black text-rose-600 mt-1">{metrics.totalDays} días</div>
          <span className="text-[11px] text-slate-400">Sincronizados con Indicadores</span>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200 bg-white">
          <span className="text-[11px] font-bold text-slate-500 uppercase">Activas / Finalizadas</span>
          <div className="text-2xl font-black text-slate-900 mt-1">
            <span className="text-sky-600">{metrics.activeCount}</span>
            <span className="text-slate-300 mx-1.5">/</span>
            <span className="text-emerald-600">{metrics.finalizedCount}</span>
          </div>
          <span className="text-[11px] text-slate-400">En curso vs cerradas</span>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200 bg-white">
          <span className="text-[11px] font-bold text-slate-500 uppercase">Alertas de seguimiento</span>
          <div className="text-2xl font-black text-amber-600 mt-1">
            {metrics.endingSoon.length + metrics.missingSupport.length}
          </div>
          <span className="text-[11px] text-slate-400">
            {metrics.endingSoon.length} por vencer • {metrics.missingSupport.length} sin soporte
          </span>
        </div>
      </div>

      {/* Alertas accionables */}
      {(metrics.endingSoon.length > 0 || metrics.missingSupport.length > 0) && (
        <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/70 space-y-1.5 text-xs text-amber-900">
          {metrics.endingSoon.length > 0 && (
            <div className="flex items-center gap-2 font-semibold">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Próximas a finalizar (≤ 3 días):{' '}
                {metrics.endingSoon.map(r => `${r.workerName} (${r.endDate})`).join(', ')}.
              </span>
            </div>
          )}
          {metrics.missingSupport.length > 0 && (
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Pendientes de soporte documental: {metrics.missingSupport.length} registro(s) (
                {metrics.missingSupport.slice(0, 3).map(r => r.code).join(', ')}
                {metrics.missingSupport.length > 3 ? '...' : ''}).
              </span>
            </div>
          )}
        </div>
      )}

      {/* Distribución por tipo */}
      {Object.keys(metrics.byType).length > 0 && (
        <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2.5">
          <div className="text-xs font-black text-slate-800">Distribución de días por tipo de incapacidad</div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(metrics.byType).map(([label, days]) => (
              <div key={label} className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <span className="text-slate-600 font-semibold">{label}:</span>{' '}
                <strong className="text-slate-900">{days} días</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filtros y Vista (Registros vs Historial por trabajador) */}
      <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Buscar trabajador, código o entidad..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs w-64"
              />
            </div>
            <input
              type="month"
              value={periodFilter === 'ALL' ? '' : periodFilter}
              onChange={e => setPeriodFilter(e.target.value || 'ALL')}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
            />
            <button
              type="button"
              onClick={() => setPeriodFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                periodFilter === 'ALL' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              Todos los periodos
            </button>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs">
            <button
              type="button"
              onClick={() => setViewMode('RECORDS')}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                viewMode === 'RECORDS' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
              }`}
            >
              Registros ({periodRecords.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('BY_WORKER')}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                viewMode === 'BY_WORKER' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
              }`}
            >
              Historial por trabajador ({historyByWorker.length})
            </button>
          </div>
        </div>

        {viewMode === 'RECORDS' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                  <th className="py-2.5 px-3">Código</th>
                  <th className="py-2.5 px-3">Trabajador</th>
                  <th className="py-2.5 px-3">Tipo</th>
                  <th className="py-2.5 px-3">Inicio / Fin</th>
                  <th className="py-2.5 px-3">Días</th>
                  <th className="py-2.5 px-3">Entidad</th>
                  <th className="py-2.5 px-3">Estado</th>
                  <th className="py-2.5 px-3">Soporte</th>
                  <th className="py-2.5 px-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {periodRecords.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      No hay incapacidades registradas en el periodo seleccionado.
                    </td>
                  </tr>
                ) : (
                  periodRecords.map(rec => {
                    const st = getEffectiveStatus(rec, todayIso);
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-700">{rec.code}</td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-900">{rec.workerName}</div>
                          <div className="text-[11px] text-slate-400">
                            {rec.position} • {rec.area}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-700">
                          {CONTINGENCY_LABELS[rec.contingencyType] || rec.contingencyType}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                          {rec.startDate} → {rec.endDate}
                        </td>
                        <td className="py-2.5 px-3 font-black text-rose-600">{rec.daysOfAbsence}</td>
                        <td className="py-2.5 px-3 text-slate-600">{rec.issuingEntity}</td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE[st] || ''}`}>
                            {st.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          {rec.supportFileName ? (
                            confidentialAccessUnlocked && rec.supportFileUrl ? (
                              <a
                                href={rec.supportFileUrl}
                                download={rec.supportFileName}
                                className="inline-flex items-center gap-1 text-emerald-700 font-bold hover:underline"
                              >
                                <Download className="w-3.5 h-3.5" /> Descargar
                              </a>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-slate-500">
                                <Lock className="w-3 h-3" /> Adjunto (reservado)
                              </span>
                            )
                          ) : (
                            <span className="text-amber-600 font-semibold">Pendiente</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(rec)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                            title="Editar registro"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                  <th className="py-2.5 px-3">Trabajador</th>
                  <th className="py-2.5 px-3">Cargo / Área</th>
                  <th className="py-2.5 px-3">Eventos en periodo</th>
                  <th className="py-2.5 px-3">Días acumulados</th>
                  <th className="py-2.5 px-3">Último inicio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historyByWorker.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Sin historial en el periodo seleccionado.
                    </td>
                  </tr>
                ) : (
                  historyByWorker.map((h, i) => (
                    <tr key={i} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-bold text-slate-900">{h.workerName}</td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {h.position} • {h.area}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-800">{h.count}</td>
                      <td className="py-2.5 px-3 font-black text-rose-600">{h.totalDays} días</td>
                      <td className="py-2.5 px-3 text-slate-500">{h.lastStart}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de Registro / Edición de Incapacidad */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">
                {editingId ? 'Editar Registro de Incapacidad' : 'Registrar Incapacidad o Ausencia'}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto text-xs">
              {!editingId && (
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Trabajador (desde módulo Trabajadores) *</label>
                  <select
                    value={selectedWorkerId}
                    onChange={e => setSelectedWorkerId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                    required
                  >
                    <option value="">Seleccionar trabajador...</option>
                    {activeWorkers.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.firstName} {w.lastName} — {w.position || 'Cargo'} ({w.area || 'Área'})
                      </option>
                    ))}
                  </select>
                  {selectedWorker && (
                    <div className="mt-1.5 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-[11px] text-emerald-900">
                      Perfil recuperado automáticamente: C.C. {selectedWorker.docNumber || 'N/D'} • {selectedWorker.position || 'Cargo'} •{' '}
                      {selectedWorker.area || 'Área'}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tipo de incapacidad *</label>
                  <select
                    value={contingencyType}
                    onChange={e => setContingencyType(e.target.value as AbsenteeismContingency)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                  >
                    {Object.entries(CONTINGENCY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Entidad que expide *</label>
                  <input
                    type="text"
                    value={issuingEntity}
                    onChange={e => setIssuingEntity(e.target.value)}
                    placeholder="Ej. EPS Sura / ARL Positiva / IPS"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha de inicio *</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={e => handleDatesChange(e.target.value, endDate)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha de finalización *</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={e => handleDatesChange(startDate, e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Número de días *</label>
                  <input
                    type="number"
                    min={1}
                    value={daysOfAbsence}
                    onChange={e => setDaysOfAbsence(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Estado del registro</label>
                  <select
                    value={recordStatus}
                    onChange={e => setRecordStatus(e.target.value as NonNullable<AbsenteeismMedicalRecord['recordStatus']>)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                  >
                    <option value="ACTIVA">Activa</option>
                    <option value="FINALIZADA">Finalizada</option>
                    <option value="PENDIENTE_SOPORTE">Pendiente de soporte</option>
                    <option value="ANULADA">Anulada</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Soporte documental adjunto</label>
                  <input ref={fileInputRef} type="file" onChange={handleUploadSupport} className="hidden" />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-emerald-600" />
                    {supportFileName ? `${supportFileName} (${supportFileSize})` : 'Adjuntar certificado (PDF/Imagen)'}
                  </button>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Observaciones (sin incluir diagnósticos clínicos innecesarios)</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Seguimiento administrativo, prórroga o indicaciones generales..."
                  className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                >
                  {editingId ? 'Guardar Cambios' : 'Guardar y Sincronizar con Indicadores'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
