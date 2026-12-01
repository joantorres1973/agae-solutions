'use client';

import React, { useState } from 'react';
import {
  GraduationCap,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Users,
  Award,
  Clock,
  Share2,
  Copy,
  Check,
  Download,
  X,
  FileSpreadsheet,
  ExternalLink,
  MessageSquare,
  Mail,
  UserCheck,
  RefreshCw,
  QrCode,
  ShieldCheck,
  Search,
  Plus
} from 'lucide-react';
import { TrainingPlanActivity, VirtualCourse, VirtualCertificate, TrainingAttendanceEntry } from '@/types/training';
import { Worker } from '@/types/worker';
import { Organization } from '@/types';
import { exportVirtualAssessmentExcel } from '@/lib/export-matrices-excel';

interface VirtualAssessmentResultsModalProps {
  activity: TrainingPlanActivity;
  course: VirtualCourse | null;
  certificates: VirtualCertificate[];
  workers: Worker[];
  organization: Organization;
  isOpen: boolean;
  onClose: () => void;
  onSyncEvaluations: () => void;
  onOpenShareModal: () => void;
  onRecordWorkerEvaluation: (workerId: string, score: number) => void;
}

export const VirtualAssessmentResultsModal: React.FC<VirtualAssessmentResultsModalProps> = ({
  activity,
  course,
  certificates,
  workers,
  organization,
  isOpen,
  onClose,
  onSyncEvaluations,
  onOpenShareModal,
  onRecordWorkerEvaluation
}) => {
  const [searchFilter, setSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'APPROVED' | 'PENDING'>('ALL');
  const [quickScoreWorkerId, setQuickScoreWorkerId] = useState<string>('');
  const [quickScoreValue, setQuickScoreValue] = useState<number>(90);
  const [showQuickScoreForm, setShowQuickScoreForm] = useState(false);

  if (!isOpen) return null;

  const activeWorkers = workers.filter(w => w.status === 'ACTIVO');

  // Matching certificates for this course/activity
  const matchingCerts = certificates.filter(
    cert =>
      (course && cert.courseId === course.id) ||
      (cert.courseTitle || '').toLowerCase().trim() === (activity.topic || '').toLowerCase().trim() ||
      (course && (cert.courseTitle || '').toLowerCase().includes((course.title || '').toLowerCase().slice(0, 15)))
  );

  // Workers list with their evaluation status
  const workerRows = activeWorkers.map(w => {
    // Check if worker has certificate
    const cert = matchingCerts.find(
      c => c.workerDocNumber.trim() === w.docNumber.trim() || c.workerId === w.id
    );

    // Check if activity already recorded attendance
    const attendanceEntry = activity.attendees?.find(
      a => a.workerDocNumber.trim() === w.docNumber.trim() || a.workerId === w.id
    );

    const hasCompleted = Boolean(cert || (attendanceEntry && attendanceEntry.attended));
    const score = cert ? cert.scorePercentage : attendanceEntry?.evaluationScore;
    const isApproved = score !== undefined ? score >= (course?.minPassingPercentage || activity.passingScoreMin || 80) : false;
    const certCode = cert?.code || attendanceEntry?.certificateCode;
    const completedDate = cert?.issueDate || attendanceEntry?.registeredAt || activity.actualDate;

    return {
      worker: w,
      hasCompleted,
      score,
      isApproved,
      certCode,
      completedDate
    };
  });

  // Filtered rows
  const filteredWorkers = workerRows.filter(row => {
    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase();
      const matchName = `${row.worker.firstName} ${row.worker.lastName}`.toLowerCase().includes(q);
      const matchDoc = row.worker.docNumber.includes(q);
      const matchPos = (row.worker?.position || '').toLowerCase().includes(q);
      if (!matchName && !matchDoc && !matchPos) return false;
    }
    if (statusFilter === 'APPROVED' && (!row.hasCompleted || !row.isApproved)) return false;
    if (statusFilter === 'PENDING' && row.hasCompleted) return false;
    return true;
  });

  const totalProgrammed = activity.scheduledWorkerCount > 0 ? activity.scheduledWorkerCount : activeWorkers.length;
  const completedCount = workerRows.filter(r => r.hasCompleted).length;
  const approvedCount = workerRows.filter(r => r.hasCompleted && r.isApproved).length;
  const coveragePercent = Math.min(100, Math.round((completedCount / totalProgrammed) * 100));

  const validScores = workerRows.filter(r => r.hasCompleted && r.score !== undefined).map(r => r.score!);
  const averageScore = validScores.length > 0 ? Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length) : 0;

  // Export to native Excel (.xlsx) with institutional header, formulas & signatures
  const handleExportCSV = async () => {
    try {
      await exportVirtualAssessmentExcel({
        activity,
        workerRows,
        organization
      });
    } catch (err) {
      console.error('Error exportando resultados de aula virtual a Excel:', err);
    }
  };

  const handleQuickScoreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickScoreWorkerId) return;
    onRecordWorkerEvaluation(quickScoreWorkerId, Number(quickScoreValue));
    setQuickScoreWorkerId('');
    setShowQuickScoreForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 my-6 text-xs max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-md">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 text-[10px]">
                  {activity.code}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Aula Virtual AGAE
                </span>
              </div>
              <h3 className="font-black text-slate-900 text-base leading-tight mt-0.5">
                Respuestas de Evaluación, Cobertura y Asistencia
              </h3>
              <p className="text-[11px] text-slate-500 line-clamp-1">{activity.topic}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Metric KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
          {/* 1. Realizaron Capacitación */}
          <div className="p-3 bg-gradient-to-br from-indigo-50 to-white rounded-xl border border-indigo-200">
            <span className="text-[10px] font-bold text-indigo-700 uppercase block tracking-wider">
              REALIZARON CAP.
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-black text-indigo-950">{completedCount}</span>
              <span className="text-xs text-indigo-600 font-semibold">/ {totalProgrammed} pers.</span>
            </div>
            <span className="text-[10px] text-indigo-600 block mt-0.5">
              {completedCount >= totalProgrammed ? '✓ 100% completado' : `${totalProgrammed - completedCount} pendientes`}
            </span>
          </div>

          {/* 2. % Cobertura */}
          <div className="p-3 bg-gradient-to-br from-emerald-50 to-white rounded-xl border border-emerald-200">
            <span className="text-[10px] font-bold text-emerald-700 uppercase block tracking-wider">
              % COBERTURA
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-black text-emerald-950">{coveragePercent}%</span>
              <span className="text-xs text-emerald-600 font-semibold">asistentes</span>
            </div>
            <div className="w-full bg-emerald-100 rounded-full h-1.5 mt-1.5 overflow-hidden">
              <div
                className="bg-emerald-600 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${coveragePercent}%` }}
              />
            </div>
          </div>

          {/* 3. Promedio Evaluación */}
          <div className="p-3 bg-gradient-to-br from-amber-50 to-white rounded-xl border border-amber-200">
            <span className="text-[10px] font-bold text-amber-700 uppercase block tracking-wider">
              PROMEDIO EVALUACIÓN
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-black text-amber-950">
                {averageScore > 0 ? `${averageScore}%` : 'S/N'}
              </span>
              <span className="text-xs text-amber-600 font-semibold">nota global</span>
            </div>
            <span className="text-[10px] text-amber-700 block mt-0.5">
              Mínimo aprobatorio: {course?.minPassingPercentage || 80}%
            </span>
          </div>

          {/* 4. Aprobados / Certificados */}
          <div className="p-3 bg-gradient-to-br from-purple-50 to-white rounded-xl border border-purple-200">
            <span className="text-[10px] font-bold text-purple-700 uppercase block tracking-wider">
              CERTIFICADOS QR
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-black text-purple-950">{approvedCount}</span>
              <span className="text-xs text-purple-600 font-semibold">emitidos</span>
            </div>
            <span className="text-[10px] text-purple-600 block mt-0.5 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-purple-600" /> Trazabilidad legal
            </span>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            {/* WhatsApp Share Button */}
            <button
              type="button"
              onClick={onOpenShareModal}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs shadow-sm transition-all active:scale-95"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Enviar por WhatsApp / Correo</span>
            </button>

            {/* Live Sync Button */}
            <button
              type="button"
              onClick={onSyncEvaluations}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-xs shadow-sm transition-all active:scale-95"
              title="Trae las respuestas de los colaboradores que realizaron la capacitación en el Aula Virtual"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sincronizar Evaluaciones en Vivo</span>
            </button>

            {/* Quick Score Manual Toggle */}
            <button
              type="button"
              onClick={() => setShowQuickScoreForm(!showQuickScoreForm)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg font-bold text-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-indigo-600" />
              <span>Registrar Evaluación Manual</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Export Excel Button */}
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg font-bold text-xs transition-colors"
              title="Descargar listado de evaluaciones en Excel (.xlsx) con encabezado, fórmulas y firmas"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Exportar Excel (.xlsx)</span>
            </button>
          </div>
        </div>

        {/* Quick Score Collapsible Form */}
        {showQuickScoreForm && (
          <form
            onSubmit={handleQuickScoreSubmit}
            className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl flex flex-wrap items-center gap-3 shrink-0 animate-fadeIn"
          >
            <div className="flex-1 min-w-[200px]">
              <label className="font-bold text-indigo-950 block text-[10px] mb-0.5">
                Seleccionar Trabajador para Registrar Evaluación:
              </label>
              <select
                value={quickScoreWorkerId}
                onChange={(e) => setQuickScoreWorkerId(e.target.value)}
                required
                className="w-full bg-white border border-indigo-300 rounded-lg p-1.5 text-slate-800 font-medium"
              >
                <option value="">-- Seleccionar colaborador --</option>
                {activeWorkers.map(w => (
                  <option key={w.id} value={w.id}>
                    {w.docNumber} - {w.firstName} {w.lastName} ({w.position})
                  </option>
                ))}
              </select>
            </div>

            <div className="w-28">
              <label className="font-bold text-indigo-950 block text-[10px] mb-0.5">
                Nota Obtenida (%):
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={quickScoreValue}
                onChange={(e) => setQuickScoreValue(Number(e.target.value))}
                className="w-full bg-white border border-indigo-300 rounded-lg p-1.5 font-mono font-bold text-slate-800 text-center"
              />
            </div>

            <div className="flex items-center gap-2 pt-3">
              <button
                type="submit"
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-sm"
              >
                Guardar Evaluación
              </button>
              <button
                type="button"
                onClick={() => setShowQuickScoreForm(false)}
                className="px-2.5 py-1.5 bg-slate-200 text-slate-700 font-bold rounded-lg"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {/* Filters Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por cédula, nombre o cargo..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
            />
          </div>

          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px]">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                statusFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Todos ({workerRows.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('APPROVED')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                statusFilter === 'APPROVED' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600'
              }`}
            >
              Evaluados ({completedCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('PENDING')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                statusFilter === 'PENDING' ? 'bg-white text-amber-800 shadow-sm' : 'text-slate-600'
              }`}
            >
              Pendientes ({workerRows.length - completedCount})
            </button>
          </div>
        </div>

        {/* Workers List / Answers Table */}
        <div className="border border-slate-200 rounded-xl overflow-hidden flex-1 overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-100 sticky top-0 border-b border-slate-200 text-[10px] font-bold text-slate-700 uppercase">
              <tr>
                <th className="p-2.5 w-10 text-center">#</th>
                <th className="p-2.5 w-24">Cédula</th>
                <th className="p-2.5">Colaborador</th>
                <th className="p-2.5">Cargo / Área</th>
                <th className="p-2.5 text-center w-28">Estado Evaluación</th>
                <th className="p-2.5 text-center w-20">Nota (%)</th>
                <th className="p-2.5 text-center w-28">Certificado QR</th>
                <th className="p-2.5 text-center w-28">Fecha Realización</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans">
              {filteredWorkers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">
                    No se encontraron colaboradores con los criterios seleccionados.
                  </td>
                </tr>
              ) : (
                filteredWorkers.map((row, idx) => (
                  <tr key={row.worker.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-2 text-center font-mono text-slate-500 font-semibold">{idx + 1}</td>
                    <td className="p-2 font-mono font-bold text-slate-800 whitespace-nowrap">{row.worker.docNumber}</td>
                    <td className="p-2">
                      <span className="font-bold text-slate-900 block">
                        {row.worker.firstName} {row.worker.lastName}
                      </span>
                    </td>
                    <td className="p-2 text-slate-600">
                      <span className="block truncate max-w-[150px]">{row.worker.position}</span>
                      <span className="text-[10px] text-slate-400 block">{row.worker.area}</span>
                    </td>
                    <td className="p-2 text-center whitespace-nowrap">
                      {row.hasCompleted ? (
                        row.isApproved ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-700" /> Aprobado
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 inline-flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 text-rose-700" /> Reprobado
                          </span>
                        )
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-700" /> Pendiente
                        </span>
                      )}
                    </td>
                    <td className="p-2 text-center font-mono font-bold">
                      {row.score !== undefined ? (
                        <span className={row.isApproved ? 'text-emerald-700 text-xs' : 'text-rose-700 text-xs'}>
                          {row.score}%
                        </span>
                      ) : (
                        <span className="text-slate-300 text-[10px]">--</span>
                      )}
                    </td>
                    <td className="p-2 text-center whitespace-nowrap">
                      {row.certCode ? (
                        <span className="font-mono text-[10px] text-indigo-700 font-bold bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                          {row.certCode.slice(-9)}
                        </span>
                      ) : (
                        <span className="text-slate-300 text-[10px]">Sin emitir</span>
                      )}
                    </td>
                    <td className="p-2 text-center font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {row.completedDate || <span className="text-slate-300">--</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 shrink-0">
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <span>
              Mostrando <strong>{filteredWorkers.length}</strong> de <strong>{workerRows.length}</strong> colaboradores programados
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={() => {
                onSyncEvaluations();
                onClose();
              }}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md flex items-center gap-1.5 transition-all"
            >
              <Check className="w-4 h-4" />
              <span>Aplicar y Actualizar Cobertura</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
