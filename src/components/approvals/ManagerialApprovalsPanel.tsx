'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/store';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  RotateCcw,
  FileText,
  User,
  Building,
  Check,
  X,
  ExternalLink,
  ChevronRight,
  Filter,
  Search,
  Settings,
  AlertCircle,
  Eye,
  Send,
  Layers,
  Award
} from 'lucide-react';
import {
  ManagerialApprovalRecord,
  ApprovalModuleType,
  ApprovalStatus
} from '@/types/managerial-approvals';

interface ManagerialApprovalsPanelProps {
  forcedModuleFilter?: ApprovalModuleType;
  selectedApprovalId?: string;
  onCloseDetail?: () => void;
  compactView?: boolean;
}

export const ManagerialApprovalsPanel: React.FC<ManagerialApprovalsPanelProps> = ({
  forcedModuleFilter,
  selectedApprovalId,
  onCloseDetail,
  compactView = false
}) => {
  const {
    managerialApprovals,
    managerialApproverConfig,
    updateManagerialApproverConfig,
    decideManagerialApproval,
    setActiveTab,
    showNotification
  } = useApp();

  // Filters
  const [statusFilter, setStatusFilter] = useState<'ALL' | ApprovalStatus>('ALL');
  const [moduleFilter, setModuleFilter] = useState<string>(forcedModuleFilter || 'ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected approval for detailed review
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(selectedApprovalId || null);

  // Modals for Decision
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);

  // Form states for approval / return
  const [decisionNotes, setDecisionNotes] = useState('');
  const [decisionApproverName, setDecisionApproverName] = useState(managerialApproverConfig.approverName);
  const [decisionApproverRole, setDecisionApproverRole] = useState(managerialApproverConfig.approverRole);

  // Config modal state
  const [configForm, setConfigForm] = useState(managerialApproverConfig);

  // Filtered records
  const filteredApprovals = managerialApprovals.filter(record => {
    if (forcedModuleFilter && record.moduleKey !== forcedModuleFilter) return false;
    if (moduleFilter !== 'ALL' && record.moduleKey !== moduleFilter) return false;
    if (statusFilter !== 'ALL' && record.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (record.title || '').toLowerCase().includes(q);
      const matchDoc = (record.documentCode || '').toLowerCase().includes(q);
      const matchSubmitter = (record.submittedBy || '').toLowerCase().includes(q);
      if (!matchTitle && !matchDoc && !matchSubmitter) return false;
    }
    return true;
  });

  const selectedRecord = managerialApprovals.find(r => r.id === (selectedRecordId || selectedApprovalId));

  const pendingCount = managerialApprovals.filter(r => r.status === 'PENDIENTE').length;

  const handleOpenApprove = (record: ManagerialApprovalRecord) => {
    setSelectedRecordId(record.id);
    setDecisionNotes('Aprobado formalmente sin modificaciones tras revisión técnica de brechas y presupuesto.');
    setDecisionApproverName(managerialApproverConfig.approverName);
    setDecisionApproverRole(managerialApproverConfig.approverRole);
    setShowApproveModal(true);
  };

  const handleOpenReturn = (record: ManagerialApprovalRecord) => {
    setSelectedRecordId(record.id);
    setDecisionNotes('');
    setDecisionApproverName(managerialApproverConfig.approverName);
    setDecisionApproverRole(managerialApproverConfig.approverRole);
    setShowReturnModal(true);
  };

  const submitApprovalDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    decideManagerialApproval(
      selectedRecord.id,
      'APROBAR',
      decisionNotes,
      decisionApproverName,
      decisionApproverRole
    );
    setShowApproveModal(false);
  };

  const submitReturnDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    if (!decisionNotes.trim()) {
      showNotification('Debe consignar las observaciones y motivos de devolución para el responsable del SG-SST', 'warning');
      return;
    }
    decideManagerialApproval(
      selectedRecord.id,
      'DEVOLVER',
      decisionNotes,
      decisionApproverName,
      decisionApproverRole
    );
    setShowReturnModal(false);
  };

  const saveApproverConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateManagerialApproverConfig(configForm);
    setShowConfigModal(false);
  };

  return (
    <div className="space-y-4">
      {/* Top Banner / Summary Header */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/20 text-teal-300 border border-teal-400/30 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Flujo Transversal de Aprobación Gerencial</span>
            </span>
            {pendingCount > 0 ? (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30 flex items-center gap-1 animate-pulse">
                <Clock className="w-3 h-3" />
                <span>{pendingCount} Pendiente{pendingCount > 1 ? 's' : ''} de Firma</span>
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Al día sin pendientes</span>
              </span>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-2">
            <span>Bandeja de Decisiones y Aprobaciones de Gerencia</span>
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl mt-0.5 leading-relaxed">
            Aprobación formal de evaluaciones, políticas, planes de trabajo y presupuestos del SG-SST conforme a las responsabilidades de la Alta Dirección (Decreto 1072/15 Art. 2.2.4.6.8).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setConfigForm(managerialApproverConfig);
              setShowConfigModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/10 shadow-xs transition-all cursor-pointer"
            title="Configurar estructura y nombres de los aprobadores según la empresa"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Configurar Aprobadores</span>
          </button>
        </div>
      </div>

      {/* Info Card of Configured Approver */}
      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 text-xs flex flex-wrap items-center justify-between gap-3 text-slate-700">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center font-bold">
            <User className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-slate-900 block">
              {managerialApproverConfig.approverName}
            </span>
            <span className="text-[11px] text-slate-500 block">
              {managerialApproverConfig.approverRole} • {managerialApproverConfig.approverEmail}
            </span>
          </div>
        </div>

        {managerialApproverConfig.altApproverName && (
          <div className="text-[11px] text-slate-500 font-medium">
            Delegado Suplente: <strong className="text-slate-800">{managerialApproverConfig.altApproverName}</strong> ({managerialApproverConfig.altApproverRole})
          </div>
        )}
      </div>

      {/* Search and Filters Bar */}
      <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar solicitud por título, código documental o remitente..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 bg-slate-50/50"
            />
          </div>

          {!forcedModuleFilter && (
            <select
              value={moduleFilter}
              onChange={e => setModuleFilter(e.target.value)}
              className="text-xs p-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 focus:outline-none focus:border-teal-600"
            >
              <option value="ALL">Todos los Módulos</option>
              <option value="EVALUACION_INICIAL">Evaluación Inicial (Dec. 1072)</option>
              <option value="POLITICA_SST">Política del SG-SST</option>
              <option value="PLAN_ANUAL">Plan Anual de Trabajo</option>
              <option value="PRESUPUESTO">Presupuesto del SG-SST</option>
              <option value="AUDITORIA">Cierre de Auditoría</option>
            </select>
          )}

          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-xs font-semibold">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                statusFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todos ({managerialApprovals.length})
            </button>
            <button
              onClick={() => setStatusFilter('PENDIENTE')}
              className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1 ${
                statusFilter === 'PENDIENTE' ? 'bg-amber-100 text-amber-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Pendientes</span>
              {pendingCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[10px] flex items-center justify-center font-mono">
                  {pendingCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setStatusFilter('APROBADO')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                statusFilter === 'APROBADO' ? 'bg-emerald-100 text-emerald-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Aprobados
            </button>
            <button
              onClick={() => setStatusFilter('DEVUELTO')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                statusFilter === 'DEVUELTO' ? 'bg-rose-100 text-rose-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Devueltos
            </button>
          </div>
        </div>
      </div>

      {/* List of Approval Requests */}
      <div className="space-y-3">
        {filteredApprovals.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-500 space-y-1">
            <ShieldCheck className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="font-bold text-slate-700">No hay solicitudes de aprobación con los filtros seleccionados</p>
            <p className="text-[11px] text-slate-400">Las solicitudes remitidas por los líderes de procesos aparecerán aquí automáticamente.</p>
          </div>
        ) : (
          filteredApprovals.map(record => {
            const isPending = record.status === 'PENDIENTE';
            const isApproved = record.status === 'APROBADO';
            const isReturned = record.status === 'DEVUELTO';

            return (
              <div
                key={record.id}
                className={`p-4 rounded-2xl border transition-all bg-white shadow-xs ${
                  isPending
                    ? 'border-amber-300 ring-1 ring-amber-400/20'
                    : isApproved
                    ? 'border-emerald-200'
                    : 'border-rose-200'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-slate-900 text-white">
                        {record.documentCode}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        isPending
                          ? 'bg-amber-50 text-amber-800 border-amber-300 animate-pulse'
                          : isApproved
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : 'bg-rose-50 text-rose-800 border-rose-300'
                      }`}>
                        {isPending ? '⏳ PENDIENTE DE REVISIÓN GERENCIAL' : isApproved ? '✓ APROBADO & FORMALIZADO' : '↩ DEVUELTO CON OBSERVACIONES'}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        Versión {record.version}.0 • {record.submittedAt}
                      </span>
                    </div>

                    <h3 className="font-bold text-sm text-slate-900">
                      {record.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-0.5">
                      <span>Remitido por: <strong className="text-slate-800">{record.submittedBy}</strong> ({record.submittedRole})</span>
                      <span>•</span>
                      <span>Destinatario: <strong className="text-slate-800">{record.targetApproverName}</strong></span>
                    </div>

                    {record.evaluatorNotes && (
                      <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-200/80 mt-1 italic">
                        "{record.evaluatorNotes}"
                      </p>
                    )}

                    {/* Quick Metric Pills */}
                    <div className="flex flex-wrap items-center gap-2 pt-1.5 text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 font-bold border border-teal-200">
                        Puntaje: {record.summary.scorePercentage}%
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-medium border border-emerald-200">
                        Cumplen: {record.summary.compliantCount}/{record.summary.totalCriteria}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-medium border border-amber-200">
                        Brechas: {record.summary.gapsCount}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-800 font-medium border border-purple-200">
                        Acciones formuladas: {record.summary.actionsCount}
                      </span>
                    </div>

                    {/* Result Decision if exists */}
                    {record.decision && (
                      <div className={`mt-2 p-2.5 rounded-xl border text-[11px] ${
                        record.decision.decision === 'APROBADO'
                          ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                          : 'bg-rose-50/80 border-rose-200 text-rose-950'
                      }`}>
                        <div className="flex items-center justify-between font-bold mb-0.5">
                          <span>
                            {record.decision.decision === 'APROBADO' ? '✓ Decisión: APROBADO' : '↩ Decisión: DEVUELTO PARA AJUSTES'}
                          </span>
                          <span className="font-mono text-[10px]">
                            {record.decision.decidedAt} • {record.decision.decidedBy}
                          </span>
                        </div>
                        <p className="text-[11px] leading-relaxed">
                          <strong>Observaciones de Gerencia:</strong> {record.decision.observations}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Actions Column */}
                  <div className="flex flex-row lg:flex-col items-end gap-2 shrink-0 pt-2 lg:pt-0">
                    <button
                      type="button"
                      onClick={() => setSelectedRecordId(record.id)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                      title="Ver análisis completo, brechas, conclusiones y acciones"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-600" />
                      <span>Revisar Detalles</span>
                    </button>

                    {isPending && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenReturn(record)}
                          className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-xs transition-all cursor-pointer shadow-xs"
                          title="Devolver con observaciones para que el Líder SST ajuste la evaluación"
                        >
                          <span>Devolver</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenApprove(record)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs transition-all cursor-pointer shadow-xs flex items-center gap-1"
                          title="Aprobar formalmente y cerrar la evaluación inicial"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Aprobar</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ============================================================== */}
      {/* MODAL 1: DETALLE INTEGRAL DE LA SOLICITUD DE APROBACIÓN        */}
      {/* ============================================================== */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-300 max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-teal-800 text-white">
                    {selectedRecord.documentCode}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    selectedRecord.status === 'PENDIENTE'
                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                      : selectedRecord.status === 'APROBADO'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-rose-50 text-rose-800 border-rose-300'
                  }`}>
                    {selectedRecord.status}
                  </span>
                </div>
                <h3 className="font-black text-base text-slate-900">
                  {selectedRecord.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Remitido por {selectedRecord.submittedBy} ({selectedRecord.submittedRole}) el {selectedRecord.submittedAt}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedRecordId(null);
                  if (onCloseDetail) onCloseDetail();
                }}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200">
                <span className="text-[10px] font-bold text-teal-700 block uppercase">Puntaje Técnico</span>
                <span className="text-xl font-black text-teal-900 font-mono">{selectedRecord.summary.scorePercentage}%</span>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-[10px] font-bold text-emerald-700 block uppercase">Criterios Cumplen</span>
                <span className="text-xl font-black text-emerald-900 font-mono">
                  {selectedRecord.summary.compliantCount} / {selectedRecord.summary.totalCriteria}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                <span className="text-[10px] font-bold text-amber-700 block uppercase">Brechas Detectadas</span>
                <span className="text-xl font-black text-amber-900 font-mono">{selectedRecord.summary.gapsCount}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-200">
                <span className="text-[10px] font-bold text-purple-700 block uppercase">Acciones Propuestas</span>
                <span className="text-xl font-black text-purple-900 font-mono">{selectedRecord.summary.actionsCount}</span>
              </div>
            </div>

            {/* Brechas Identificadas */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>1. Brechas Identificadas que Requieren Intervención ({selectedRecord.summary.gapsList.length})</span>
              </h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="p-2.5 w-16">Criterio</th>
                      <th className="p-2.5">Aspecto Evaluado</th>
                      <th className="p-2.5">Calificación</th>
                      <th className="p-2.5">Brecha Observada</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedRecord.summary.gapsList.map(g => (
                      <tr key={g.code} className="hover:bg-slate-50/60">
                        <td className="p-2.5 font-mono font-bold text-slate-900">{g.code}</td>
                        <td className="p-2.5 text-slate-800">{g.aspect}</td>
                        <td className="p-2.5 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            g.status === 'CUMPLE_PARCIALMENTE'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-rose-100 text-rose-900'
                          }`}>
                            {g.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="p-2.5 text-slate-600">{g.gapDescription || 'Sin detalle adicional'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Conclusiones y Recomendaciones */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-900 block font-bold flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-teal-700" />
                  Conclusiones Técnicas del Diagnóstico:
                </strong>
                <p className="text-slate-700 text-[11px] leading-relaxed">
                  {selectedRecord.summary.conclusions}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-900 block font-bold flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-teal-700" />
                  Recomendaciones para el Plan Anual:
                </strong>
                <p className="text-slate-700 text-[11px] leading-relaxed whitespace-pre-line">
                  {selectedRecord.summary.recommendations}
                </p>
              </div>
            </div>

            {/* Acciones Propuestas */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
                <Layers className="w-3.5 h-3.5 text-purple-600" />
                <span>2. Acciones Propuestas para el Plan de Mejora ({selectedRecord.summary.proposedActionsList.length})</span>
              </h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="p-2.5 w-16">Criterio</th>
                      <th className="p-2.5">Acción Requerida</th>
                      <th className="p-2.5">Responsable</th>
                      <th className="p-2.5">Plazo</th>
                      <th className="p-2.5">Recursos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedRecord.summary.proposedActionsList.map((a, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/60">
                        <td className="p-2.5 font-mono font-bold text-slate-900">{a.code}</td>
                        <td className="p-2.5 text-slate-800">{a.action}</td>
                        <td className="p-2.5 text-slate-700 font-semibold">{a.responsible}</td>
                        <td className="p-2.5 font-mono text-slate-600 whitespace-nowrap">{a.dueDate}</td>
                        <td className="p-2.5 text-slate-500 text-[11px]">{a.resourcesNeeded || 'Asignados'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bitácora de Trazabilidad */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <h4 className="font-bold text-xs text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
                <Clock className="w-3.5 h-3.5 text-slate-600" />
                <span>3. Trazabilidad e Historial Inmutable de la Decisión</span>
              </h4>
              <div className="space-y-2">
                {selectedRecord.history.map(h => (
                  <div key={h.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div>
                      <span className="font-bold text-slate-900">{h.action.replace(/_/g, ' ')}</span> por <strong className="text-slate-800">{h.userName}</strong> ({h.userRole})
                      {h.observations && (
                        <p className="text-slate-600 mt-0.5 italic">"{h.observations}"</p>
                      )}
                    </div>
                    <span className="font-mono text-slate-400 text-[10px] shrink-0">{h.timestamp}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSelectedRecordId(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
              >
                Cerrar Detalle
              </button>

              {selectedRecord.status === 'PENDIENTE' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenReturn(selectedRecord)}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 transition-all cursor-pointer shadow-xs"
                  >
                    Devolver con Observaciones
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenApprove(selectedRecord)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-600 text-white transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Aprobar y Formalizar Evaluación</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: CONFIRMAR APROBACIÓN GERENCIAL                        */}
      {/* ============================================================== */}
      {showApproveModal && selectedRecord && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl border border-emerald-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h3 className="font-black text-sm text-slate-900">
                  Aprobación Formal de Gerencia
                </h3>
              </div>
              <button onClick={() => setShowApproveModal(false)} className="text-slate-400 hover:text-slate-700 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={submitApprovalDecision} className="space-y-3.5 text-xs">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
                Está a punto de <strong>aprobar formalmente</strong> la {selectedRecord.title}. El estado de la evaluación pasará automáticamente a <strong>FINALIZADA</strong> y el Estándar 2.1.3 será calificado como <strong>CUMPLE</strong>.
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nombre del Aprobador (Gerente / Rep. Legal):</label>
                <input
                  type="text"
                  value={decisionApproverName}
                  onChange={e => setDecisionApproverName(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 text-xs font-semibold"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Cargo Formal:</label>
                <input
                  type="text"
                  value={decisionApproverRole}
                  onChange={e => setDecisionApproverRole(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Observaciones de Aprobación y Asignación de Recursos:</label>
                <textarea
                  rows={3}
                  value={decisionNotes}
                  onChange={e => setDecisionNotes(e.target.value)}
                  placeholder="Observaciones de la alta dirección, aval de los recursos y del plan..."
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-emerald-600 leading-relaxed"
                  required
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowApproveModal(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold shadow-sm"
                >
                  Confirmar Aprobación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: DEVOLVER CON OBSERVACIONES                             */}
      {/* ============================================================== */}
      {showReturnModal && selectedRecord && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl border border-amber-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-amber-600" />
                <h3 className="font-black text-sm text-slate-900">
                  Devolver Evaluación para Ajustes
                </h3>
              </div>
              <button onClick={() => setShowReturnModal(false)} className="text-slate-400 hover:text-slate-700 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={submitReturnDecision} className="space-y-3.5 text-xs">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
                Al devolver, la evaluación regresará al estado <strong>EN ELABORACIÓN</strong> y se creará una tarea de ajuste para el Líder del SG-SST (<strong className="text-slate-900">{selectedRecord.submittedBy}</strong>).
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nombre de quien devuelve:</label>
                <input
                  type="text"
                  value={decisionApproverName}
                  onChange={e => setDecisionApproverName(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 text-xs font-semibold"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Observaciones / Ajustes Solicitados *:</label>
                <textarea
                  rows={4}
                  value={decisionNotes}
                  onChange={e => setDecisionNotes(e.target.value)}
                  placeholder="Detalla qué información falta, qué brecha debe reevaluarse o qué recurso debe ajustarse antes de aprobar..."
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-amber-600 leading-relaxed"
                  required
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowReturnModal(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-600 text-white font-bold shadow-sm"
                >
                  Registrar Devolución
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: CONFIGURAR ESTRUCTURA DE APROBADORES DE LA EMPRESA    */}
      {/* ============================================================== */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl border border-slate-300">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-teal-700" />
                <h3 className="font-black text-sm text-slate-900">
                  Configurar Estructura de Aprobaciones
                </h3>
              </div>
              <button onClick={() => setShowConfigModal(false)} className="text-slate-400 hover:text-slate-700 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={saveApproverConfig} className="space-y-3.5 text-xs">
              <p className="text-slate-600 text-[11px] leading-relaxed">
                Adapta los cargos y responsables de aprobación de acuerdo a la estructura jerárquica de tu organización.
              </p>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Aprobador Principal (Nombre Completo):</label>
                <input
                  type="text"
                  value={configForm.approverName}
                  onChange={e => setConfigForm({ ...configForm, approverName: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300 text-xs font-semibold"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Cargo Formal:</label>
                <input
                  type="text"
                  value={configForm.approverRole}
                  onChange={e => setConfigForm({ ...configForm, approverRole: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Correo Electrónico Institucional:</label>
                <input
                  type="email"
                  value={configForm.approverEmail}
                  onChange={e => setConfigForm({ ...configForm, approverEmail: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                  required
                />
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="font-bold text-slate-700 block mb-1">Delegado Suplente (Opcional):</label>
                <input
                  type="text"
                  value={configForm.altApproverName || ''}
                  onChange={e => setConfigForm({ ...configForm, altApproverName: e.target.value })}
                  placeholder="Ej: Directora HSEQ..."
                  className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Cargo del Suplente:</label>
                <input
                  type="text"
                  value={configForm.altApproverRole || ''}
                  onChange={e => setConfigForm({ ...configForm, altApproverRole: e.target.value })}
                  placeholder="Ej: Delegada de Gerencia para SST..."
                  className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-bold shadow-sm"
                >
                  Guardar Configuración
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
