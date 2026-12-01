'use client';

import React, { useState } from 'react';
import { ProcurementContractorsState } from '@/types/procurement';
import {
  FileText,
  Download,
  Edit3,
  RefreshCw,
  CheckCircle2,
  BookmarkCheck,
  FolderArchive,
  History,
  Check,
  X
} from 'lucide-react';
import { printProcedurePdf } from './procurementPdfHelpers';
import { useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import { CompanyDocumentFooter } from '@/components/common/CompanyDocumentHeader';

interface ProcurementProcedureTabProps {
  procedure: ProcurementContractorsState['procedure'];
  companyInfo?: { name?: string; nit?: string; logoUrl?: string };
  defaultResponsibleName: string;
  defaultApproverName: string;
  onUpdateSection: (sectionId: string, content: string) => void;
  onResetSection: (sectionId: string) => void;
  onApproveAndVersion: (
    approverName: string,
    options?: { newVersion?: string; responsibleName?: string; changeReason?: string }
  ) => void;
  onRegisterInRepository: () => void;
}

export const ProcurementProcedureTab: React.FC<ProcurementProcedureTabProps> = ({
  procedure,
  companyInfo,
  defaultResponsibleName,
  defaultApproverName,
  onUpdateSection,
  onResetSection,
  onApproveAndVersion,
  onRegisterInRepository
}) => {
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editedContent, setEditedContent] = useState<string>('');
  const [isVersionModalOpen, setIsVersionModalOpen] = useState<boolean>(false);
  const { sanitizeResponsible, defaultSstLeader, defaultLegalRep } = useMasterWorkerDefaults();

  const effectiveResponsible =
    sanitizeResponsible(procedure.responsibleName || defaultResponsibleName, 'SST') ||
    defaultSstLeader ||
    defaultResponsibleName;
  const effectiveApprover =
    sanitizeResponsible(procedure.approvedBy || defaultApproverName, 'LEGAL') ||
    defaultLegalRep ||
    defaultApproverName;

  const nextVersionSuggested = String(Number(procedure.version || '1') + 1).padStart(3, '0');
  const [versionForm, setVersionForm] = useState({
    newVersion: nextVersionSuggested,
    responsibleName: effectiveResponsible,
    approverName: effectiveApprover,
    changeReason: 'Actualización de criterios de requisición SST y evaluación dinámica de terceros (Arts. 2.2.4.6.27 y 2.2.4.6.28).'
  });

  const handleSaveSection = (sectionId: string) => {
    if (!editedContent.trim()) return;
    onUpdateSection(sectionId, editedContent);
    setEditingSectionId(null);
  };

  const handleCreateVersion = (e: React.FormEvent) => {
    e.preventDefault();
    onApproveAndVersion(versionForm.approverName, {
      newVersion: versionForm.newVersion,
      responsibleName: versionForm.responsibleName,
      changeReason: versionForm.changeReason
    });
    setIsVersionModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* FICHA MAESTRA DE CONTROL DOCUMENTAL DEL PROCEDIMIENTO */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded text-xs font-black bg-teal-100 text-teal-900 border border-teal-200">
                Código: {procedure.code}
              </span>
              <span className="px-2.5 py-0.5 rounded text-xs font-black bg-slate-100 text-slate-800 border border-slate-200">
                Versión: v{procedure.version}
              </span>
              <span className="px-2.5 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {procedure.status}
              </span>
              <span className="text-xs text-slate-500 font-semibold">
                Fecha: {procedure.approvalDate || '2026-03-01'}
              </span>
            </div>
            <h2 className="text-lg font-black text-slate-900 mt-1.5">{procedure.title}</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              <strong>Responsable SST:</strong> {effectiveResponsible} •{' '}
              <strong>Aprobado por:</strong> {effectiveApprover}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => {
                setVersionForm({
                  newVersion: String(Number(procedure.version || '1') + 1).padStart(3, '0'),
                  responsibleName: effectiveResponsible,
                  approverName: effectiveApprover,
                  changeReason:
                    'Actualización documental del procedimiento de Gestión de Compras, Proveedores y Contratistas.'
                });
                setIsVersionModalOpen(true);
              }}
              className="px-3.5 py-2 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-800 hover:bg-indigo-100 border border-indigo-200 transition flex items-center gap-1.5"
            >
              <History className="w-3.5 h-3.5" />
              Versionar / Aprobar
            </button>

            <button
              onClick={onRegisterInRepository}
              className="px-3.5 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-300 transition flex items-center gap-1.5"
            >
              <FolderArchive className="w-3.5 h-3.5" />
              Sincronizar Listado Maestro (2.2.1)
            </button>

            <button
              onClick={() => printProcedurePdf(procedure, companyInfo)}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-teal-600 text-white hover:bg-teal-700 transition flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              Descargar Procedimiento en PDF
            </button>
          </div>
        </div>
      </div>

      {/* SECCIONES EDITABLES DEL PROCEDIMIENTO */}
      <div className="space-y-3">
        {procedure.sections.map(sec => {
          const isEditing = editingSectionId === sec.id;
          return (
            <div
              key={sec.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
            >
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-xs font-black bg-teal-700 text-white">
                    {sec.numeral}
                  </span>
                  <h4 className="text-sm font-black text-slate-900">{sec.title}</h4>
                  <span className="text-[11px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                    {sec.legalBasis}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {sec.isEdited && (
                    <button
                      onClick={() => onResetSection(sec.id)}
                      className="px-2.5 py-1 rounded text-[11px] font-bold text-slate-600 hover:bg-slate-200 flex items-center gap-1"
                      title="Restaurar contenido normativo base"
                    >
                      <RefreshCw className="w-3 h-3" /> Restaurar base
                    </button>
                  )}
                  {!isEditing ? (
                    <button
                      onClick={() => {
                        setEditingSectionId(sec.id);
                        setEditedContent(sec.content);
                      }}
                      className="px-2.5 py-1 rounded text-xs font-bold bg-white text-slate-700 hover:bg-slate-100 border border-slate-300 flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" /> Editar
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => handleSaveSection(sec.id)}
                        className="px-2.5 py-1 rounded text-xs font-bold bg-teal-600 text-white hover:bg-teal-700 flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" /> Guardar
                      </button>
                      <button
                        onClick={() => setEditingSectionId(null)}
                        className="px-2.5 py-1 rounded text-xs font-bold bg-slate-200 text-slate-700 hover:bg-slate-300 flex items-center gap-1"
                      >
                        <X className="w-3 h-3" /> Cancelar
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="p-4">
                {isEditing ? (
                  <textarea
                    rows={5}
                    value={editedContent}
                    onChange={e => setEditedContent(e.target.value)}
                    className="w-full rounded-lg border border-teal-400 p-3 text-xs text-slate-800 leading-relaxed focus:outline-none"
                  />
                ) : (
                  <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                    {sec.content}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* HISTORIAL DE VERSIONES Y FIRMAS DEL PROCEDIMIENTO */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <CompanyDocumentFooter
          version={procedure.version}
          date={procedure.approvalDate || '2026-03-01'}
          elaboratedBy={effectiveResponsible}
          approvedBy={effectiveApprover}
          approvedDate={procedure.approvalDate || '2026-03-01'}
          defaultChangeDescription="Emisión oficial inicial conforme a los Artículos 2.2.4.6.27 y 2.2.4.6.28 del Decreto 1072 de 2015 y Estándares 2.6.1 y 2.7.1 de la Resolución 0312 de 2019."
          versionHistory={(procedure.versionHistory || []).map((v) => ({
            version: v.version,
            date: v.date,
            author: v.author,
            description: v.changeReason
          }))}
          className="mt-0 pt-0 border-t-0"
        />
      </div>

      {/* MODAL PARA VERSIONAR Y APROBAR EL PROCEDIMIENTO */}
      {isVersionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-teal-600" />
              Emitir Nueva Versión y Aprobar Procedimiento ({procedure.code})
            </h3>
            <form onSubmit={handleCreateVersion} className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nueva Versión *</label>
                  <input
                    type="text"
                    required
                    value={versionForm.newVersion}
                    onChange={e => setVersionForm({ ...versionForm, newVersion: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Responsable SST *</label>
                  <input
                    type="text"
                    required
                    value={versionForm.responsibleName}
                    onChange={e => setVersionForm({ ...versionForm, responsibleName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Aprobado por (Alta Dirección / Representante Legal) *
                </label>
                <input
                  type="text"
                  required
                  value={versionForm.approverName}
                  onChange={e => setVersionForm({ ...versionForm, approverName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Descripción / Motivo de la Actualización *
                </label>
                <textarea
                  required
                  rows={3}
                  value={versionForm.changeReason}
                  onChange={e => setVersionForm({ ...versionForm, changeReason: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsVersionModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-teal-600 text-white hover:bg-teal-700"
                >
                  Guardar y Aprobar Versión
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

