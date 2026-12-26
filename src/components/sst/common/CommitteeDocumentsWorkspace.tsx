'use client';

import React, { useMemo, useState } from 'react';
import {
  FileText,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Calendar,
  Target,
  Download,
  Search,
  Filter,
  Eye,
  MoreHorizontal,
  Layers,
  ChevronRight,
  Trash2,
  FileSpreadsheet,
  X
} from 'lucide-react';
import { CopasstHybridDocument } from '@/types/copasst';

export interface CommitteeTemplateOption {
  docType: string;
  code: string;
  title: string;
  normativeBasis?: string;
  requiresMeeting?: boolean;
}

interface CommitteeDocumentsWorkspaceProps {
  committeeTitle: string;
  templatesPanelTitle: string;
  periodStart: string;
  periodEnd: string;
  documents: CopasstHybridDocument[];
  templates: CommitteeTemplateOption[];
  meetings: Array<{ id: string; actaCode: string; date: string }>;
  selectedMeetingId: string;
  onSelectMeetingId: (meetingId: string) => void;
  onOpenTemplate: (docType: string, code: string, title: string) => void;
  onEditDocument: (doc: CopasstHybridDocument) => void;
  onExportWord: (doc: CopasstHybridDocument) => void;
  onPreviewPdf: (doc: CopasstHybridDocument) => void;
  onDownloadPdf: (doc: CopasstHybridDocument) => void;
  onDeleteDocument: (doc: CopasstHybridDocument) => void;
  onDownloadDossier: (docs: CopasstHybridDocument[]) => void;
  meetingActDocType?: string;
  commitmentDocType: string;
}

type DocStatusFilter = 'ALL' | 'FIRMADO' | 'PENDIENTE' | 'ELABORACION';

function classifyDocStatus(doc: CopasstHybridDocument): 'FIRMADO' | 'PENDIENTE' | 'ELABORACION' {
  if (doc.status === 'FIRMADO') return 'FIRMADO';
  if (doc.status === 'APROBADO' || (doc.signatures && doc.signatures.length > 0)) return 'PENDIENTE';
  return 'ELABORACION';
}

function formatPeriodLabel(start?: string, end?: string): string {
  const s = (start || '').slice(0, 4);
  const e = (end || '').slice(0, 4);
  if (s && e) return `${s} – ${e}`;
  if (start && end) return `${start} – ${end}`;
  return 'Período actual';
}

export const CommitteeDocumentsWorkspace: React.FC<CommitteeDocumentsWorkspaceProps> = ({
  committeeTitle,
  templatesPanelTitle,
  periodStart,
  periodEnd,
  documents,
  templates,
  meetings,
  selectedMeetingId,
  onSelectMeetingId,
  onOpenTemplate,
  onEditDocument,
  onExportWord,
  onPreviewPdf,
  onDownloadPdf,
  onDeleteDocument,
  onDownloadDossier,
  meetingActDocType = 'MEETING_ACT',
  commitmentDocType
}) => {
  const currentPeriodKey = `${periodStart}|${periodEnd}`;
  const [selectedPeriodKey, setSelectedPeriodKey] = useState<string>(currentPeriodKey);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<DocStatusFilter>('ALL');
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [openMenuDocId, setOpenMenuDocId] = useState<string | null>(null);
  const [showNewDocModal, setShowNewDocModal] = useState<boolean>(false);

  const availablePeriods = useMemo(() => {
    const map = new Map<string, string>();
    map.set(currentPeriodKey, formatPeriodLabel(periodStart, periodEnd));
    documents.forEach(d => {
      if (d.periodStart && d.periodEnd) {
        const key = `${d.periodStart}|${d.periodEnd}`;
        if (!map.has(key)) {
          map.set(key, formatPeriodLabel(d.periodStart, d.periodEnd));
        }
      }
    });
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [documents, currentPeriodKey, periodStart, periodEnd]);

  const effectivePeriodKey = availablePeriods.some(p => p.key === selectedPeriodKey)
    ? selectedPeriodKey
    : currentPeriodKey;

  const periodDocs = useMemo(() => {
    const [pStart, pEnd] = effectivePeriodKey.split('|');
    return documents.filter(d => {
      if (!d.periodStart) return effectivePeriodKey === currentPeriodKey;
      return d.periodStart === pStart && (!pEnd || !d.periodEnd || d.periodEnd === pEnd);
    });
  }, [documents, effectivePeriodKey, currentPeriodKey]);

  const counts = useMemo(() => {
    let firmados = 0;
    let pendientes = 0;
    let elaboracion = 0;
    periodDocs.forEach(d => {
      const cat = classifyDocStatus(d);
      if (cat === 'FIRMADO') firmados++;
      else if (cat === 'PENDIENTE') pendientes++;
      else elaboracion++;
    });
    return {
      total: periodDocs.length,
      firmados,
      pendientes,
      elaboracion
    };
  }, [periodDocs]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return periodDocs.filter(d => {
      if (statusFilter !== 'ALL' && classifyDocStatus(d) !== statusFilter) return false;
      if (!q) return true;
      return (
        (d.code || '').toLowerCase().includes(q) ||
        (d.title || '').toLowerCase().includes(q) ||
        (d.date || '').toLowerCase().includes(q) ||
        (d.version || '').toLowerCase().includes(q)
      );
    });
  }, [periodDocs, searchQuery, statusFilter]);

  const meetingActTemplate = templates.find(t => t.docType === meetingActDocType);
  const commitmentTemplate = templates.find(t => t.docType === commitmentDocType);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_310px] gap-4 items-start">
      {/* Columna Principal: Expediente Documental */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
        {/* Encabezado + Selector de Período */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200/80 text-[#167C80] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 leading-tight">{committeeTitle}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Documentos generados a partir de la información registrada del comité.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs shrink-0">
            <span className="inline-flex items-center gap-1.5 text-slate-600 font-semibold">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              Período:
            </span>
            <select
              value={effectivePeriodKey}
              onChange={e => setSelectedPeriodKey(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-800 font-bold text-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#167C80]/20"
            >
              {availablePeriods.map(p => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 4 Tarjetas KPI */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-100 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/90 border border-sky-100 text-[#167C80] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">Total documentos</span>
              <span className="text-xl font-black text-slate-900 leading-none">{counts.total}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/90 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">Firmados</span>
              <span className="text-xl font-black text-slate-900 leading-none">{counts.firmados}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-100 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/90 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">Pendientes</span>
              <span className="text-xl font-black text-slate-900 leading-none">{counts.pendientes}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-100 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/90 border border-purple-100 text-purple-600 flex items-center justify-center shrink-0">
              <Pencil className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">En elaboración</span>
              <span className="text-xl font-black text-slate-900 leading-none">{counts.elaboracion}</span>
            </div>
          </div>
        </div>

        {/* Barra de Acciones Rápidas */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowNewDocModal(true)}
            className="px-4 py-2 rounded-xl bg-[#167C80] hover:bg-[#126468] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuevo documento</span>
          </button>

          {meetingActTemplate && (
            <button
              type="button"
              onClick={() =>
                onOpenTemplate(meetingActTemplate.docType, meetingActTemplate.code, meetingActTemplate.title)
              }
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span>Generar acta de reunión</span>
            </button>
          )}

          {commitmentTemplate && (
            <button
              type="button"
              onClick={() =>
                onOpenTemplate(commitmentTemplate.docType, commitmentTemplate.code, commitmentTemplate.title)
              }
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Target className="w-3.5 h-3.5 text-slate-500" />
              <span>Generar compromiso</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onDownloadDossier(periodDocs)}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Descargar expediente</span>
          </button>
        </div>

        {/* Listado Documental */}
        <div className="rounded-xl border border-slate-200 bg-white overflow-visible">
          <div className="p-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h3 className="text-sm font-black text-slate-900">Listado documental</h3>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Buscar documento..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/60 text-xs text-slate-800 focus:outline-none focus:bg-white focus:border-[#167C80]"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowFilters(prev => !prev)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  showFilters || statusFilter !== 'ALL'
                    ? 'bg-teal-50 border-[#167C80]/40 text-[#167C80]'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Filtrar</span>
              </button>
            </div>
          </div>

          {showFilters && (
            <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-bold text-slate-500 mr-1">Estado:</span>
              {(
                [
                  { id: 'ALL', label: `Todos (${counts.total})` },
                  { id: 'FIRMADO', label: `Firmados (${counts.firmados})` },
                  { id: 'PENDIENTE', label: `Pendientes (${counts.pendientes})` },
                  { id: 'ELABORACION', label: `En elaboración (${counts.elaboracion})` }
                ] as const
              ).map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatusFilter(opt.id)}
                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                    statusFilter === opt.id
                      ? 'bg-[#25234A] text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {filteredDocs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {periodDocs.length === 0
                ? 'Aún no hay documentos generados en el expediente de este período. Selecciona una plantilla en el panel derecho o haz clic en "+ Nuevo documento".'
                : 'No se encontraron documentos con los filtros actuales.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-600 font-bold border-b border-slate-100">
                  <tr>
                    <th className="py-2.5 px-3.5">Código</th>
                    <th className="py-2.5 px-3.5">Documento</th>
                    <th className="py-2.5 px-3.5">Fecha</th>
                    <th className="py-2.5 px-3.5">Estado</th>
                    <th className="py-2.5 px-3.5">Versión</th>
                    <th className="py-2.5 px-3.5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDocs.map(doc => {
                    const statusCat = classifyDocStatus(doc);
                    const isMenuOpen = openMenuDocId === doc.id;
                    return (
                      <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-700 text-[11px]">
                            <FileText className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{doc.code}</span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 font-bold text-slate-900">
                          <button
                            type="button"
                            onClick={() => onEditDocument(doc)}
                            className="text-left hover:text-[#167C80] transition-colors cursor-pointer"
                            title="Abrir editor, versiones y firmas"
                          >
                            {doc.title}
                          </button>
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-600 whitespace-nowrap font-mono text-[11px]">
                          {doc.date}
                        </td>
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          {statusCat === 'FIRMADO' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" />
                              Firmado
                            </span>
                          )}
                          {statusCat === 'PENDIENTE' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock className="w-3 h-3" />
                              Pendiente
                            </span>
                          )}
                          {statusCat === 'ELABORACION' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                              <Pencil className="w-3 h-3" />
                              En elaboración
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-700 font-semibold whitespace-nowrap">
                          {doc.version}
                        </td>
                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap relative">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onPreviewPdf(doc)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                              title="Vista previa PDF"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDownloadPdf(doc)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#167C80] hover:bg-teal-50 cursor-pointer"
                              title="Descargar PDF"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setOpenMenuDocId(isMenuOpen ? null : doc.id)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                              title="Más acciones (Editar, Word, Versiones, Firmas, Eliminar)"
                            >
                              <MoreHorizontal className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {isMenuOpen && (
                            <div className="absolute right-3 top-9 z-30 w-48 rounded-xl bg-white border border-slate-200 shadow-xl py-1.5 text-left text-[11px]">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuDocId(null);
                                  onEditDocument(doc);
                                }}
                                className="w-full px-3 py-1.5 hover:bg-slate-50 text-slate-800 font-semibold flex items-center gap-2 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5 text-amber-600" />
                                <span>Editar / Versiones y Firmas</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuDocId(null);
                                  onExportWord(doc);
                                }}
                                className="w-full px-3 py-1.5 hover:bg-slate-50 text-blue-700 font-semibold flex items-center gap-2 cursor-pointer"
                              >
                                <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                                <span>Generar Word (.doc)</span>
                              </button>
                              <div className="my-1 border-t border-slate-100" />
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuDocId(null);
                                  onDeleteDocument(doc);
                                }}
                                className="w-full px-3 py-1.5 hover:bg-rose-50 text-rose-600 font-semibold flex items-center gap-2 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Eliminar del expediente</span>
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Columna Lateral: Biblioteca de Preformas */}
      <aside className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
        <div className="flex items-start gap-2.5 pb-2 border-b border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200/70 text-[#167C80] flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 leading-tight">{templatesPanelTitle}</h3>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
              Preformas editables que se alimentan con la información del comité.
            </p>
          </div>
        </div>

        {meetings.length > 0 && (
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wide text-slate-500 block">
              Reunión base para actas y asistencia
            </label>
            <select
              value={selectedMeetingId || meetings[0]?.id || ''}
              onChange={e => onSelectMeetingId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              {meetings.map(m => (
                <option key={m.id} value={m.id}>
                  {m.actaCode} ({m.date})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-2">
          {templates.map(tpl => {
            const missingMeeting = Boolean(tpl.requiresMeeting && meetings.length === 0);
            return (
              <button
                key={tpl.docType}
                type="button"
                onClick={() => onOpenTemplate(tpl.docType, tpl.code, tpl.title)}
                title={
                  missingMeeting
                    ? 'Requiere registrar una reunión en la pestaña Reuniones y Actas'
                    : `${tpl.code} — ${tpl.normativeBasis || tpl.title}`
                }
                className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  missingMeeting
                    ? 'bg-slate-50/70 border-slate-200/80 text-slate-400 hover:bg-slate-100'
                    : 'bg-white border-slate-200 hover:border-[#167C80]/50 hover:bg-teal-50/30 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText
                    className={`w-4 h-4 shrink-0 ${missingMeeting ? 'text-slate-400' : 'text-emerald-600'}`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{tpl.title}</div>
                    <div className="text-[10px] font-mono text-slate-400">{tpl.code}</div>
                  </div>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>
      </aside>

      {/* Modal Rápido: Nuevo Documento */}
      {showNewDocModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">Nuevo documento del expediente</h3>
                <p className="text-[11px] text-slate-500">
                  Selecciona una preforma para generarla con los datos reales del comité.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewDocModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {templates.map(tpl => (
                <button
                  key={tpl.docType}
                  type="button"
                  onClick={() => {
                    setShowNewDocModal(false);
                    onOpenTemplate(tpl.docType, tpl.code, tpl.title);
                  }}
                  className="w-full p-3 rounded-xl border border-slate-200 hover:border-[#167C80] hover:bg-teal-50/30 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono font-bold text-[#167C80]">{tpl.code}</div>
                    <div className="text-xs font-bold text-slate-900">{tpl.title}</div>
                    {tpl.normativeBasis && (
                      <div className="text-[10px] text-slate-500 mt-0.5">{tpl.normativeBasis}</div>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
