'use client';

import React, { useState, useMemo } from 'react';
import {
  ContractorCompany,
  ContractorPerformanceEvaluation,
  ThirdPartyCommitment
} from '@/types/procurement';
import {
  ShieldCheck,
  AlertTriangle,
  Clock,
  FileText,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Plus,
  Award,
  Calendar,
  Building2
} from 'lucide-react';
import { printFollowUpEvaluationHistoryPdf } from './procurementPdfHelpers';

interface ProcurementFollowUpTabProps {
  contractors: ContractorCompany[];
  evaluations: ContractorPerformanceEvaluation[];
  companyInfo?: { name?: string; nit?: string; logoUrl?: string };
  onOpenDynamicEval: (contractor: ContractorCompany) => void;
  onOpenNewPerformanceEval: (contractor?: ContractorCompany) => void;
  onOpenAcpmModal: (evaluation: ContractorPerformanceEvaluation) => void;
  onUpdateContractor: (id: string, updates: Partial<ContractorCompany>) => void;
  onNavigateToAcpm?: () => void;
}

export const ProcurementFollowUpTab: React.FC<ProcurementFollowUpTabProps> = ({
  contractors,
  evaluations,
  companyInfo,
  onOpenDynamicEval,
  onOpenNewPerformanceEval,
  onOpenAcpmModal,
  onUpdateContractor,
  onNavigateToAcpm
}) => {
  const [selectedContractorFilter, setSelectedContractorFilter] = useState<string>('ALL');
  const [newCommitmentModalFor, setNewCommitmentModalFor] = useState<ContractorCompany | null>(null);
  const [commitmentForm, setCommitmentForm] = useState({
    description: '',
    responsible: '',
    dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10)
  });

  const todayIso = new Date().toISOString().substring(0, 10);

  // Consolidar Alertas y Vencimiento de Documentos (Documentos adjuntos de terceros + Póliza RCE + Alturas/Exámenes de trabajadores)
  const documentAlerts = useMemo(() => {
    const list: {
      id: string;
      contractorId: string;
      contractorName: string;
      docTitle: string;
      category: string;
      expirationDate: string;
      daysDiff: number;
      status: 'VENCIDO' | 'PROXIMO' | 'VIGENTE';
    }[] = [];

    const nowMs = new Date(todayIso).getTime();

    contractors.forEach(c => {
      // Documentos del expediente del tercero
      (c.documents || []).forEach(d => {
        if (!d.expirationDate) return;
        const expMs = new Date(d.expirationDate).getTime();
        const daysDiff = Math.ceil((expMs - nowMs) / (1000 * 60 * 60 * 24));
        const status = daysDiff < 0 ? 'VENCIDO' : daysDiff <= 45 ? 'PROXIMO' : 'VIGENTE';
        list.push({
          id: `doc-${c.id}-${d.id}`,
          contractorId: c.id,
          contractorName: c.companyName,
          docTitle: d.name,
          category: d.type || d.category || 'DOCUMENTO',
          expirationDate: d.expirationDate,
          daysDiff,
          status
        });
      });

      // Póliza RCE si aplica (para contratistas/servicios en sitio)
      if (c.rcePolicyExpiration && c.thirdPartyType !== 'PROVEEDOR_BIENES') {
        const expMs = new Date(c.rcePolicyExpiration).getTime();
        if (!isNaN(expMs)) {
          const daysDiff = Math.ceil((expMs - nowMs) / (1000 * 60 * 60 * 24));
          const status = daysDiff < 0 ? 'VENCIDO' : daysDiff <= 45 ? 'PROXIMO' : 'VIGENTE';
          list.push({
            id: `rce-${c.id}`,
            contractorId: c.id,
            contractorName: c.companyName,
            docTitle: `Póliza RCE (${c.rcePolicyNumber || 'S/N'})`,
            category: 'PÓLIZA RCE',
            expirationDate: c.rcePolicyExpiration,
            daysDiff,
            status
          });
        }
      }

      // Trabajadores (Certificado de alturas y exámenes médicos)
      c.workers.forEach(w => {
        if (w.heightCertExpiration) {
          const expMs = new Date(w.heightCertExpiration).getTime();
          if (!isNaN(expMs)) {
            const daysDiff = Math.ceil((expMs - nowMs) / (1000 * 60 * 60 * 24));
            const status = daysDiff < 0 ? 'VENCIDO' : daysDiff <= 45 ? 'PROXIMO' : 'VIGENTE';
            list.push({
              id: `wrk-alt-${w.id}`,
              contractorId: c.id,
              contractorName: c.companyName,
              docTitle: `Curso Alturas — ${w.fullName}`,
              category: 'COMPETENCIA ALTURAS',
              expirationDate: w.heightCertExpiration,
              daysDiff,
              status
            });
          }
        }
        if (w.medicalExamExpirationDate) {
          const expMs = new Date(w.medicalExamExpirationDate).getTime();
          if (!isNaN(expMs)) {
            const daysDiff = Math.ceil((expMs - nowMs) / (1000 * 60 * 60 * 24));
            const status = daysDiff < 0 ? 'VENCIDO' : daysDiff <= 45 ? 'PROXIMO' : 'VIGENTE';
            list.push({
              id: `wrk-med-${w.id}`,
              contractorId: c.id,
              contractorName: c.companyName,
              docTitle: `Concepto Médico Ocupacional — ${w.fullName}`,
              category: 'APTITUD MÉDICA',
              expirationDate: w.medicalExamExpirationDate,
              daysDiff,
              status
            });
          }
        }
      });
    });

    return list.sort((a, b) => a.daysDiff - b.daysDiff);
  }, [contractors, todayIso]);

  // Evaluaciones pendientes y reevaluaciones próximas
  const pendingOrReevaluationList = useMemo(() => {
    return contractors.filter(c => {
      if (!c.evaluationResult || c.status === 'EN_EVALUACION') return true;
      if (c.evaluationResult === 'APROBADO_CON_RESTRICCIONES' || c.evaluationResult === 'NO_APROBADO') return true;
      if (c.nextReevaluationDate && c.nextReevaluationDate <= '2026-08-31') return true;
      return false;
    });
  }, [contractors]);

  // Todos los compromisos y acciones de mejora
  const allCommitments = useMemo(() => {
    const items: (ThirdPartyCommitment & { contractorId: string; contractorName: string })[] = [];
    contractors.forEach(c => {
      (c.commitments || []).forEach(com => {
        items.push({
          ...com,
          contractorId: c.id,
          contractorName: c.companyName
        });
      });
    });
    return items;
  }, [contractors]);

  // Historial consolidado de aprobaciones, restricciones e incumplimientos
  const consolidatedHistory = useMemo(() => {
    const entries: {
      id: string;
      date: string;
      contractorId: string;
      contractorName: string;
      thirdPartyType?: ContractorCompany['thirdPartyType'];
      eventType: string;
      result: string;
      score: number;
      evaluator: string;
      summary: string;
    }[] = [];

    contractors.forEach(c => {
      if (c.approvalHistory && c.approvalHistory.length > 0) {
        c.approvalHistory.forEach(h => {
          entries.push({
            id: h.id,
            date: h.date,
            contractorId: c.id,
            contractorName: c.companyName,
            thirdPartyType: c.thirdPartyType,
            eventType: h.eventType || h.type || 'EVALUACION',
            result: h.result,
            score: h.score ?? c.lastSstAuditScore,
            evaluator: h.evaluator,
            summary: h.summary
          });
        });
      } else if (c.lastAuditDate) {
        entries.push({
          id: `auto-hist-${c.id}`,
          date: c.lastAuditDate,
          contractorId: c.id,
          contractorName: c.companyName,
          thirdPartyType: c.thirdPartyType,
          eventType: c.evaluationResult === 'APROBADO_CON_RESTRICCIONES' ? 'RESTRICCION' : 'APROBACION',
          result: c.evaluationResult || 'APROBADO',
          score: c.lastSstAuditScore,
          evaluator: c.evaluatedBy || 'Responsable SG-SST',
          summary: c.evaluationJustification || c.observations || 'Evaluación SST registrada.'
        });
      }
    });

    return entries.sort((a, b) => b.date.localeCompare(a.date));
  }, [contractors]);

  const approvedCount = contractors.filter(c => (c.evaluationResult || 'APROBADO') === 'APROBADO').length;
  const restrictedCount = contractors.filter(c => c.evaluationResult === 'APROBADO_CON_RESTRICCIONES').length;
  const rejectedOrPendingCount = contractors.filter(
    c => c.evaluationResult === 'NO_APROBADO' || c.status === 'EN_EVALUACION'
  ).length;
  const expiredOrSoonDocsCount = documentAlerts.filter(d => d.status === 'VENCIDO' || d.status === 'PROXIMO').length;

  const filteredContractors =
    selectedContractorFilter === 'ALL'
      ? contractors
      : contractors.filter(c => c.id === selectedContractorFilter);

  const handleToggleCommitmentStatus = (contractorId: string, commitmentId: string) => {
    const target = contractors.find(c => c.id === contractorId);
    if (!target) return;
    const updated = (target.commitments || []).map(cm =>
      cm.id === commitmentId
        ? { ...cm, status: (cm.status === 'CUMPLIDO' ? 'PENDIENTE' : 'CUMPLIDO') as ThirdPartyCommitment['status'] }
        : cm
    );
    onUpdateContractor(contractorId, { commitments: updated });
  };

  const handleAddCommitment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommitmentModalFor || !commitmentForm.description.trim()) return;
    const newCom: ThirdPartyCommitment = {
      id: `com-${Date.now()}`,
      description: commitmentForm.description.trim(),
      responsible: commitmentForm.responsible.trim() || newCommitmentModalFor.legalRepresentative,
      dueDate: commitmentForm.dueDate,
      status: 'PENDIENTE'
    };
    onUpdateContractor(newCommitmentModalFor.id, {
      commitments: [...(newCommitmentModalFor.commitments || []), newCom]
    });
    setCommitmentForm({
      description: '',
      responsible: '',
      dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10)
    });
    setNewCommitmentModalFor(null);
  };

  const getTypeBadge = (type?: ContractorCompany['thirdPartyType']) => {
    if (type === 'PROVEEDOR_BIENES') {
      return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-sky-100 text-sky-800">Proveedor de bienes</span>;
    }
    if (type === 'PROVEEDOR_SERVICIOS') {
      return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-indigo-100 text-indigo-800">Proveedor de servicios</span>;
    }
    return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-100 text-purple-800">Contratista</span>;
  };

  const getResultBadge = (result?: ContractorCompany['evaluationResult']) => {
    if (result === 'APROBADO_CON_RESTRICCIONES') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" /> Aprobado con restricciones
        </span>
      );
    }
    if (result === 'NO_APROBADO') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200 inline-flex items-center gap-1">
          <AlertCircle className="w-3 h-3" /> No aprobado
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
        <CheckCircle2 className="w-3 h-3" /> Aprobado
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* BARRA SUPERIOR DE SEGUIMIENTO Y DESCARGA DE HISTORIAL PDF */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-teal-600" />
            Centro Consolidado de Seguimiento, Vencimientos, Desempeño y Reevaluación
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Monitoreo integral de estado de terceros, alertas de documentos, compromisos de mejora, desempeño periódico e historial de aprobaciones.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedContractorFilter}
            onChange={e => setSelectedContractorFilter(e.target.value)}
            className="text-xs font-semibold border border-slate-300 rounded-lg px-3 py-2 bg-slate-50 text-slate-800"
          >
            <option value="ALL">Todos los terceros ({contractors.length})</option>
            {contractors.map(c => (
              <option key={c.id} value={c.id}>
                {c.companyName}
              </option>
            ))}
          </select>

          <button
            onClick={() => onOpenNewPerformanceEval()}
            className="px-3.5 py-2 rounded-lg text-xs font-bold bg-teal-600 text-white hover:bg-teal-700 transition flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            Registrar Evaluación de Desempeño
          </button>

          <button
            onClick={() => {
              const single =
                selectedContractorFilter !== 'ALL'
                  ? contractors.find(c => c.id === selectedContractorFilter)
                  : undefined;
              printFollowUpEvaluationHistoryPdf(contractors, evaluations, companyInfo, single);
            }}
            className="px-3.5 py-2 rounded-lg text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Descargar Historial de Evaluación en PDF
          </button>
        </div>
      </div>

      {/* KPIs DE SEGUIMIENTO */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Terceros Registrados</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{contractors.length}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Bienes, servicios y contratistas</div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-emerald-200 shadow-sm">
          <div className="text-[11px] font-bold text-emerald-700 uppercase">Aprobados SST</div>
          <div className="text-2xl font-black text-emerald-700 mt-1">{approvedCount}</div>
          <div className="text-[11px] text-emerald-600 mt-0.5">Habilitados sin restricción</div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-amber-200 shadow-sm">
          <div className="text-[11px] font-bold text-amber-700 uppercase">Con Restricciones</div>
          <div className="text-2xl font-black text-amber-700 mt-1">{restrictedCount}</div>
          <div className="text-[11px] text-amber-600 mt-0.5">Condicionados a controles</div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-rose-200 shadow-sm">
          <div className="text-[11px] font-bold text-rose-700 uppercase">Alertas Documentales</div>
          <div className="text-2xl font-black text-rose-700 mt-1">{expiredOrSoonDocsCount}</div>
          <div className="text-[11px] text-rose-600 mt-0.5">Vencidos o próximos (≤ 45 días)</div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-indigo-200 shadow-sm">
          <div className="text-[11px] font-bold text-indigo-700 uppercase">Compromisos / Mejora</div>
          <div className="text-2xl font-black text-indigo-700 mt-1">
            {allCommitments.filter(c => c.status !== 'CUMPLIDO').length}
          </div>
          <div className="text-[11px] text-indigo-600 mt-0.5">Acciones activas en seguimiento</div>
        </div>
      </div>

      {/* SECCIÓN 1: ESTADO CONSOLIDADO DE PROVEEDORES Y CONTRATISTAS + REEVALUACIONES */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-teal-600" />
              1. Estado de Proveedores y Contratistas, Desempeño y Reevaluaciones
            </h4>
            <p className="text-xs text-slate-500">
              Resumen de calificación SST vigente, fecha de próxima reevaluación y descarga individual del expediente en PDF.
            </p>
          </div>
          { rejectedOrPendingCount > 0 && (
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
              {pendingOrReevaluationList.length} terceros con seguimiento / reevaluación prioritaria
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase bg-slate-50/60">
                <th className="py-3 px-4">Tercero / Razón Social</th>
                <th className="py-3 px-3">Clasificación</th>
                <th className="py-3 px-3">Resultado Evaluación SST</th>
                <th className="py-3 px-3 text-center">Desempeño SST</th>
                <th className="py-3 px-3">Última Evaluación</th>
                <th className="py-3 px-3">Próxima Reevaluación</th>
                <th className="py-3 px-4 text-right">Acciones de Seguimiento</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filteredContractors.map(c => {
                const isRestricted = c.evaluationResult === 'APROBADO_CON_RESTRICCIONES';
                return (
                  <tr key={c.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{c.companyName}</div>
                      <div className="text-[11px] text-slate-500">
                        NIT: {c.nit} • {c.serviceCategory}
                      </div>
                    </td>
                    <td className="py-3 px-3">{getTypeBadge(c.thirdPartyType)}</td>
                    <td className="py-3 px-3">
                      {getResultBadge(c.evaluationResult)}
                      {isRestricted && c.evaluationJustification && (
                        <div className="text-[11px] text-amber-700 mt-1 max-w-xs line-clamp-2">
                          {c.evaluationJustification}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full font-black text-xs ${
                          c.lastSstAuditScore >= 85
                            ? 'bg-emerald-100 text-emerald-800'
                            : c.lastSstAuditScore >= 70
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {c.lastSstAuditScore}%
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      <div>{c.evaluatedAt || c.lastAuditDate || '2026-02-01'}</div>
                      <div className="text-[10px] text-slate-500">{c.evaluatedBy || 'Responsable SG-SST'}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                        <Calendar className="w-3.5 h-3.5 text-teal-600" />
                        {c.nextReevaluationDate || '2026-08-30'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => onOpenDynamicEval(c)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200 transition flex items-center gap-1"
                          title="Ejecutar Reevaluación SST Dinámica"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Reevaluar
                        </button>
                        <button
                          onClick={() => setNewCommitmentModalFor(c)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition"
                          title="Agregar compromiso o acción de mejora"
                        >
                          + Compromiso
                        </button>
                        <button
                          onClick={() => printFollowUpEvaluationHistoryPdf(contractors, evaluations, companyInfo, c)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 transition flex items-center gap-1"
                          title="Descargar ficha e historial PDF de este tercero"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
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

      {/* GRID DE 2 COLUMNAS: VENCIMIENTO DE DOCUMENTOS + COMPROMISOS Y ACCIONES DE MEJORA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* SECCIÓN 2: ALERTAS Y VENCIMIENTO DE DOCUMENTOS */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-rose-600" />
                2. Alertas y Vencimiento de Documentos
              </h4>
              <p className="text-xs text-slate-500">
                Control de vigencia de soportes SST, pólizas, cursos de alturas y exámenes médicos.
              </p>
            </div>
            <span className="px-2 py-0.5 rounded text-xs font-bold bg-rose-100 text-rose-800">
              {expiredOrSoonDocsCount} alertas
            </span>
          </div>
          <div className="p-4 space-y-2.5 max-h-96 overflow-y-auto">
            {documentAlerts
              .filter(d => selectedContractorFilter === 'ALL' || d.contractorId === selectedContractorFilter)
              .map(alert => (
                <div
                  key={alert.id}
                  className={`p-3 rounded-lg border flex items-center justify-between gap-3 ${
                    alert.status === 'VENCIDO'
                      ? 'bg-rose-50/70 border-rose-200'
                      : alert.status === 'PROXIMO'
                      ? 'bg-amber-50/70 border-amber-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">{alert.docTitle}</div>
                    <div className="text-[11px] text-slate-600">
                      {alert.contractorName} • <span className="font-semibold">{alert.category}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-slate-800">Vence: {alert.expirationDate}</div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                        alert.status === 'VENCIDO'
                          ? 'bg-rose-200 text-rose-900'
                          : alert.status === 'PROXIMO'
                          ? 'bg-amber-200 text-amber-900'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {alert.status === 'VENCIDO'
                        ? `Vencido hace ${Math.abs(alert.daysDiff)} días`
                        : alert.status === 'PROXIMO'
                        ? `Próximo (${alert.daysDiff} días)`
                        : 'Vigente'}
                    </span>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* SECCIÓN 3: COMPROMISOS Y ACCIONES DE MEJORA */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                3. Compromisos y Acciones de Mejora
              </h4>
              <p className="text-xs text-slate-500">
                Planes de acción acordados con proveedores/contratistas y articulación con Matriz de ACPM.
              </p>
            </div>
            {onNavigateToAcpm && (
              <button
                onClick={onNavigateToAcpm}
                className="text-xs font-bold text-indigo-700 hover:text-indigo-900 flex items-center gap-1"
              >
                Ver Matriz de ACPM <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="p-4 space-y-2.5 max-h-96 overflow-y-auto">
            {allCommitments.filter(
              cm => selectedContractorFilter === 'ALL' || cm.contractorId === selectedContractorFilter
            ).length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">
                No hay compromisos pendientes para el filtro seleccionado.
              </div>
            ) : (
              allCommitments
                .filter(cm => selectedContractorFilter === 'ALL' || cm.contractorId === selectedContractorFilter)
                .map(cm => (
                  <div
                    key={cm.id}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">{cm.description}</div>
                      <div className="text-[11px] text-slate-600 mt-1">
                        <strong>Tercero:</strong> {cm.contractorName} • <strong>Responsable:</strong> {cm.responsible} •{' '}
                        <strong>Plazo:</strong> {cm.dueDate}
                      </div>
                      {cm.associatedAcpmId && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800">
                          Vinculado a ACPM: {cm.associatedAcpmId}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => handleToggleCommitmentStatus(cm.contractorId, cm.id)}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold shrink-0 transition ${
                        cm.status === 'CUMPLIDO'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-amber-100 text-amber-800 border border-amber-300 hover:bg-emerald-50'
                      }`}
                    >
                      {cm.status === 'CUMPLIDO' ? 'Cumplido ✓' : 'Marcar Cumplido'}
                    </button>
                  </div>
                ))
            )}

            {/* Evaluaciones periódicas que requieren ACPM */}
            {evaluations
              .filter(ev => ev.requiresAcpm && (selectedContractorFilter === 'ALL' || ev.contractorId === selectedContractorFilter))
              .map(ev => (
                <div
                  key={ev.id}
                  className="p-3 rounded-lg border border-amber-200 bg-amber-50/60 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-amber-900">
                      Evaluación {ev.consecutive} — {ev.contractorName} ({ev.totalScore}%)
                    </div>
                    <div className="text-[11px] text-amber-800 mt-0.5">{ev.recommendations}</div>
                  </div>
                  {!ev.associatedAcpmId ? (
                    <button
                      onClick={() => onOpenAcpmModal(ev)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 shrink-0"
                    >
                      Generar ACPM
                    </button>
                  ) : (
                    <span className="px-2 py-1 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 shrink-0">
                      ACPM Activa
                    </span>
                  )}
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* SECCIÓN 4: HISTORIAL DE APROBACIONES, REEVALUACIONES E INCUMPLIMIENTOS */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-teal-600" />
              4. Historial de Aprobaciones, Reevaluaciones e Incumplimientos
            </h4>
            <p className="text-xs text-slate-500">
              Trazabilidad cronológica de evaluaciones SST iniciales, reevaluaciones periódicas, restricciones e incumplimientos.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase bg-slate-50/60">
                <th className="py-2.5 px-4">Fecha</th>
                <th className="py-2.5 px-3">Tercero</th>
                <th className="py-2.5 px-3">Evento</th>
                <th className="py-2.5 px-3">Decisión / Estado</th>
                <th className="py-2.5 px-3 text-center">Puntaje</th>
                <th className="py-2.5 px-3">Responsable Evaluación</th>
                <th className="py-2.5 px-4">Observaciones / Justificación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {consolidatedHistory
                .filter(h => selectedContractorFilter === 'ALL' || h.contractorId === selectedContractorFilter)
                .map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-bold text-slate-800 whitespace-nowrap">{item.date}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{item.contractorName}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 uppercase">
                        {item.eventType}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      {getResultBadge(item.result as ContractorCompany['evaluationResult'])}
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-800">{item.score}%</td>
                    <td className="py-2.5 px-3 text-slate-700">{item.evaluator}</td>
                    <td className="py-2.5 px-4 text-slate-600">{item.summary}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL PARA AGREGAR COMPROMISO A UN TERCERO */}
      {newCommitmentModalFor && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-black text-slate-900">
              Registrar Compromiso / Acción de Mejora SST
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tercero: <strong>{newCommitmentModalFor.companyName}</strong>
            </p>
            <form onSubmit={handleAddCommitment} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Descripción del Compromiso o Requerimiento SST *
                </label>
                <textarea
                  required
                  rows={3}
                  value={commitmentForm.description}
                  onChange={e => setCommitmentForm({ ...commitmentForm, description: e.target.value })}
                  placeholder="Ej: Entregar certificados vigentes de alturas o actualizar FDS..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Responsable</label>
                  <input
                    type="text"
                    value={commitmentForm.responsible}
                    onChange={e => setCommitmentForm({ ...commitmentForm, responsible: e.target.value })}
                    placeholder={newCommitmentModalFor.legalRepresentative}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Fecha Límite *</label>
                  <input
                    type="date"
                    required
                    value={commitmentForm.dueDate}
                    onChange={e => setCommitmentForm({ ...commitmentForm, dueDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewCommitmentModalFor(null)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-teal-600 text-white hover:bg-teal-700"
                >
                  Guardar Compromiso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

