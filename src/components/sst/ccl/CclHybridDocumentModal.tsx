'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  X,
  FileText,
  Download,
  Eye,
  PenTool,
  CheckCircle2,
  Lock,
  Plus,
  Trash2,
  RotateCcw,
  ShieldCheck,
  History,
  Save,
  Search,
  Upload
} from 'lucide-react';
import type { CopasstHybridDocument, CopasstHybridDocSignature } from '@/types/copasst';
import type { Worker } from '@/types';
import {
  buildCclStructuredPdf,
  exportCclStructuredWord,
  CclStructuredSection
} from '@/lib/ccl-word-export';

interface CclMemberLite {
  id: string;
  workerId: string;
  party: string;
  role: string;
  isPrincipal: boolean;
  appointmentDate?: string;
  status?: string;
}

interface CclHybridDocumentModalProps {
  initialDoc: CopasstHybridDocument;
  cclMembers: CclMemberLite[];
  organization: any;
  workers: Worker[];
  onClose: () => void;
  onSaveDoc: (updated: CopasstHybridDocument) => void;
  onPreviewPdf: (dataUri: string, fileName: string) => void;
}

const CONSENT_TEXT =
  'Confirmo mi identidad y acepto firmar electrónicamente este documento del Comité de Convivencia Laboral (CCL) conforme a la Ley 527 de 1999 y la Resolución 3461 de 2025, asumiendo la veracidad de su contenido.';

export const CclHybridDocumentModal: React.FC<CclHybridDocumentModalProps> = ({
  initialDoc,
  cclMembers,
  organization,
  workers,
  onClose,
  onSaveDoc,
  onPreviewPdf
}) => {
  const [doc, setDoc] = useState<CopasstHybridDocument>(initialDoc);
  const [tab, setTab] = useState<'EDIT' | 'SIGN'>('EDIT');

  const isLockedAfterSignatures = doc.signatures.length > 0;

  const activeWorkers = useMemo(
    () => workers.filter(w => w.status !== 'INACTIVO'),
    [workers]
  );
  const [workerSearch, setWorkerSearch] = useState('');
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(
    cclMembers[0]?.workerId || activeWorkers[0]?.id || ''
  );
  const [signerRole, setSignerRole] = useState('Integrante CCL');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [hasStroke, setHasStroke] = useState(false);
  const [signMode, setSignMode] = useState<'MANUSCRITA' | 'FISICA'>('MANUSCRITA');
  const [physicalSigFile, setPhysicalSigFile] = useState<{ name: string; dataUrl: string } | null>(null);
  const physicalFileInputRef = useRef<HTMLInputElement>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);

  const filteredWorkers = useMemo(() => {
    const q = workerSearch.trim().toLowerCase();
    if (!q) return activeWorkers;
    return activeWorkers.filter(w => {
      const fullName = `${w.firstName} ${w.lastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        (w.docNumber || '').toLowerCase().includes(q) ||
        (w.position || '').toLowerCase().includes(q)
      );
    });
  }, [activeWorkers, workerSearch]);

  useEffect(() => {
    const member = cclMembers.find(
      m => m.workerId === selectedWorkerId && m.status !== 'RETIRADO'
    );
    if (member) {
      setSignerRole(`${member.role} (${member.party})`);
    } else {
      const w = activeWorkers.find(x => x.id === selectedWorkerId);
      setSignerRole(w?.position || 'Trabajador / Participante');
    }
  }, [selectedWorkerId, cclMembers, activeWorkers]);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  };

  useEffect(() => {
    if (tab === 'SIGN') clearCanvas();
  }, [tab, selectedWorkerId]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    drawingRef.current = true;
    setHasStroke(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const updateStructuredContent = (sectionIndex: number, content: string) => {
    if (isLockedAfterSignatures) return;
    setDoc(prev => {
      const next = [...(prev.structuredSections || [])];
      if (!next[sectionIndex]) return prev;
      next[sectionIndex] = { ...next[sectionIndex], content };
      return {
        ...prev,
        structuredSections: next,
        updatedAt: new Date().toISOString()
      };
    });
  };

  const updateStructuredHeading = (sectionIndex: number, heading: string) => {
    if (isLockedAfterSignatures) return;
    setDoc(prev => {
      const next = [...(prev.structuredSections || [])];
      if (!next[sectionIndex]) return prev;
      next[sectionIndex] = { ...next[sectionIndex], heading };
      return {
        ...prev,
        structuredSections: next,
        updatedAt: new Date().toISOString()
      };
    });
  };

  const updateTableCell = (
    sectionIndex: number,
    rowIndex: number,
    colIndex: number,
    value: string
  ) => {
    if (isLockedAfterSignatures) return;
    setDoc(prev => {
      const next = [...(prev.structuredSections || [])];
      const sec = next[sectionIndex];
      if (!sec?.table) return prev;
      const nextRows = sec.table.rows.map((r, ri) =>
        ri === rowIndex ? r.map((c, ci) => (ci === colIndex ? value : c)) : r
      );
      next[sectionIndex] = {
        ...sec,
        table: { ...sec.table, rows: nextRows }
      };
      return {
        ...prev,
        structuredSections: next,
        updatedAt: new Date().toISOString()
      };
    });
  };

  const addTableRow = (sectionIndex: number) => {
    if (isLockedAfterSignatures) return;
    setDoc(prev => {
      const next = [...(prev.structuredSections || [])];
      const sec = next[sectionIndex];
      if (!sec?.table) return prev;
      const emptyRow = sec.table.headers.map(() => '');
      next[sectionIndex] = {
        ...sec,
        table: { ...sec.table, rows: [...sec.table.rows, emptyRow] }
      };
      return {
        ...prev,
        structuredSections: next,
        updatedAt: new Date().toISOString()
      };
    });
  };

  const removeTableRow = (sectionIndex: number, rowIndex: number) => {
    if (isLockedAfterSignatures) return;
    setDoc(prev => {
      const next = [...(prev.structuredSections || [])];
      const sec = next[sectionIndex];
      if (!sec?.table || sec.table.rows.length <= 1) return prev;
      next[sectionIndex] = {
        ...sec,
        table: {
          ...sec.table,
          rows: sec.table.rows.filter((_, ri) => ri !== rowIndex)
        }
      };
      return {
        ...prev,
        structuredSections: next,
        updatedAt: new Date().toISOString()
      };
    });
  };

  const updateLegacySection = (
    key: keyof CopasstHybridDocument['sections'],
    value: string
  ) => {
    if (isLockedAfterSignatures) return;
    setDoc(prev => ({
      ...prev,
      sections: { ...prev.sections, [key]: value },
      updatedAt: new Date().toISOString()
    }));
  };

  const handleSave = (nextStatus?: CopasstHybridDocument['status']) => {
    const nowIso = new Date().toISOString();
    const updated: CopasstHybridDocument = {
      ...doc,
      status: doc.signatures.length > 0 ? 'FIRMADO' : nextStatus || doc.status,
      administrativeApproval:
        nextStatus === 'APROBADO'
          ? { approved: true, approvedAt: nowIso, note: 'Aprobación administrativa (no sustituye firma)' }
          : doc.administrativeApproval,
      updatedAt: nowIso
    };
    setDoc(updated);
    onSaveDoc(updated);
  };

  const handleCreateNewVersion = () => {
    const nextNum = (doc.versionNumber || 1) + 1;
    const nextVer = `V${String(nextNum).padStart(3, '0')}`;
    const now = new Date().toISOString();
    const updated: CopasstHybridDocument = {
      ...doc,
      versionNumber: nextNum,
      version: nextVer,
      status: 'BORRADOR',
      previousVersions: [
        ...(doc.previousVersions || []),
        {
          version: doc.version,
          updatedAt: now,
          reason: 'Edición posterior a firmas electrónicas',
          signedCount: doc.signatures.length,
          snapshotTitle: doc.title
        }
      ],
      signatures: [],
      updatedAt: now
    };
    setDoc(updated);
    onSaveDoc(updated);
    setTab('EDIT');
  };

  const handleAddSignature = () => {
    if (!selectedWorkerId || !consentAccepted) return;
    if (signMode === 'MANUSCRITA' && (!hasStroke || !canvasRef.current)) return;
    if (signMode === 'FISICA' && !physicalSigFile) return;
    const w = activeWorkers.find(x => x.id === selectedWorkerId);
    if (!w) return;
    const dataUrl =
      signMode === 'MANUSCRITA' && canvasRef.current
        ? canvasRef.current.toDataURL('image/png')
        : '';
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const sig: CopasstHybridDocSignature = {
      id: `hsig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      workerId: w.id,
      workerName: `${w.firstName} ${w.lastName}`.trim(),
      docNumber: w.docNumber || 'Por registrar',
      position: w.position || 'Trabajador',
      role: signerRole.trim() || 'Integrante CCL',
      signatureDataUrl: dataUrl,
      signatureMethod: signMode === 'FISICA' ? 'FIRMA_FISICA' : 'MANUSCRITA_PANTALLA',
      physicalFileName: signMode === 'FISICA' ? physicalSigFile?.name : undefined,
      physicalFileDataUrl: signMode === 'FISICA' ? physicalSigFile?.dataUrl : undefined,
      signedAt: now,
      consentAccepted: true,
      consentText: CONSENT_TEXT,
      deviceInfo: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 80) : 'Web',
      versionSigned: doc.version,
      signatureToken: `SIG-${doc.code}-${doc.version}-${Date.now().toString(36).toUpperCase()}`
    };

    const nextSigs = [...doc.signatures.filter(s => s.workerId !== w.id), sig];
    const updated: CopasstHybridDocument = {
      ...doc,
      status: 'FIRMADO',
      signatures: nextSigs,
      updatedAt: new Date().toISOString()
    };
    setDoc(updated);
    onSaveDoc(updated);
    setConsentAccepted(false);
    setPhysicalSigFile(null);
    clearCanvas();
  };

  const handlePreviewPdf = () => {
    const res = buildCclStructuredPdf({ doc, organization });
    onPreviewPdf(res.dataUri, res.fileName);
  };

  const handleDownloadPdf = () => {
    const res = buildCclStructuredPdf({ doc, organization });
    res.pdf.save(res.fileName);
  };

  const handleExportWord = () => {
    exportCclStructuredWord({ doc, organization });
  };

  const structuredList: CclStructuredSection[] = doc.structuredSections || [];
  const hasStructured = structuredList.length > 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white w-full max-w-6xl max-h-[93vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-indigo-300" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-black tracking-wider">
                  {doc.code}
                </span>
                <span className="px-2 py-0.5 rounded bg-indigo-500/30 text-indigo-100 text-[10px] font-black">
                  {doc.version}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-black ${doc.status === 'FIRMADO'
                      ? 'bg-emerald-500/30 text-emerald-100'
                      : doc.status === 'APROBADO'
                        ? 'bg-sky-500/30 text-sky-100'
                        : 'bg-amber-500/30 text-amber-100'
                    }`}
                >
                  {doc.status}
                </span>
                <span className="text-[10px] text-slate-300">
                  {doc.signatures.length} firma(s)
                </span>
              </div>
              <h3 className="text-sm font-black truncate mt-0.5">{doc.title}</h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportWord}
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              title="Descargar documento editable en Word (.doc)"
            >
              <Download className="w-3.5 h-3.5" /> Word
            </button>
            <button
              type="button"
              onClick={handlePreviewPdf}
              className="px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" /> Vista PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sub-nav */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('EDIT')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${tab === 'EDIT'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
            >
              Contenido Institucional ({hasStructured ? structuredList.length : 'Secciones'})
            </button>
            <button
              type="button"
              onClick={() => setTab('SIGN')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer ${tab === 'SIGN'
                  ? 'bg-indigo-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
            >
              <PenTool className="w-3.5 h-3.5" /> Firmas Electrónicas ({doc.signatures.length})
            </button>
          </div>

          {isLockedAfterSignatures && (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-[11px] font-bold">
                <Lock className="w-3.5 h-3.5" /> Bloqueado por firma ({doc.version})
              </span>
              <button
                type="button"
                onClick={handleCreateNewVersion}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <History className="w-3.5 h-3.5" /> Crear Nueva Versión
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'EDIT' ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
                    Título Institucional del Documento
                  </label>
                  <input
                    type="text"
                    value={doc.title}
                    disabled={isLockedAfterSignatures}
                    onChange={e =>
                      setDoc(prev => ({
                        ...prev,
                        title: e.target.value,
                        updatedAt: new Date().toISOString()
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 bg-white disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
                    Fecha del Documento
                  </label>
                  <input
                    type="date"
                    value={doc.date}
                    disabled={isLockedAfterSignatures}
                    onChange={e =>
                      setDoc(prev => ({
                        ...prev,
                        date: e.target.value,
                        updatedAt: new Date().toISOString()
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 bg-white disabled:bg-slate-100"
                  />
                </div>
              </div>

              {hasStructured ? (
                <div className="space-y-4">
                  {structuredList.map((sec, idx) => (
                    <div
                      key={sec.id || idx}
                      className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={sec.heading}
                          disabled={isLockedAfterSignatures}
                          onChange={e => updateStructuredHeading(idx, e.target.value)}
                          className="w-full text-xs font-black text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 disabled:bg-slate-100"
                        />
                      </div>

                      <textarea
                        rows={Math.min(10, Math.max(3, (sec.content || '').split('\n').length + 1))}
                        value={sec.content}
                        disabled={isLockedAfterSignatures}
                        onChange={e => updateStructuredContent(idx, e.target.value)}
                        className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-100"
                      />

                      {sec.table && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-black text-slate-600 uppercase">
                              Tabla Estructurada Editable
                            </span>
                            {!isLockedAfterSignatures && (
                              <button
                                type="button"
                                onClick={() => addTableRow(idx)}
                                className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" /> Agregar fila
                              </button>
                            )}
                          </div>
                          <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full text-xs border-collapse">
                              <thead>
                                <tr className="bg-slate-900 text-white">
                                  {sec.table.headers.map((h, hi) => (
                                    <th
                                      key={hi}
                                      className="px-2.5 py-2 text-left font-bold border-r border-slate-700 last:border-r-0"
                                    >
                                      {h}
                                    </th>
                                  ))}
                                  {!isLockedAfterSignatures && (
                                    <th className="w-10 px-2 py-2 text-center">Acc.</th>
                                  )}
                                </tr>
                              </thead>
                              <tbody>
                                {sec.table.rows.map((row, ri) => (
                                  <tr
                                    key={ri}
                                    className="border-t border-slate-200 even:bg-slate-50"
                                  >
                                    {sec.table!.headers.map((_, ci) => (
                                      <td
                                        key={ci}
                                        className="p-1 border-r border-slate-200 last:border-r-0"
                                      >
                                        <input
                                          type="text"
                                          value={row[ci] ?? ''}
                                          disabled={isLockedAfterSignatures}
                                          onChange={e =>
                                            updateTableCell(idx, ri, ci, e.target.value)
                                          }
                                          className="w-full px-2 py-1 rounded bg-transparent text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-400 disabled:text-slate-600"
                                        />
                                      </td>
                                    ))}
                                    {!isLockedAfterSignatures && (
                                      <td className="p-1 text-center">
                                        <button
                                          type="button"
                                          onClick={() => removeTableRow(idx, ri)}
                                          disabled={sec.table!.rows.length <= 1}
                                          className="p-1 text-rose-500 hover:text-rose-700 disabled:opacity-30 cursor-pointer"
                                          title="Eliminar fila"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </td>
                                    )}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    Este documento fue creado con una versión anterior de plantilla. Puedes editar sus secciones o generar uno nuevo desde el catálogo actualizado de la Resolución 3461 de 2025.
                  </div>
                  {(Object.keys(doc.sections) as Array<keyof CopasstHybridDocument['sections']>).map(
                    key => (
                      <div key={key} className="space-y-1">
                        <label className="block text-[11px] font-black uppercase text-slate-600">
                          {key}
                        </label>
                        <textarea
                          rows={3}
                          value={doc.sections[key] || ''}
                          disabled={isLockedAfterSignatures}
                          onChange={e => updateLegacySection(key, e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 disabled:bg-slate-100"
                        />
                      </div>
                    )
                  )}
                </div>
              )}

              {doc.previousVersions && doc.previousVersions.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-700">
                    <History className="w-3.5 h-3.5" /> Historial de Versiones Anteriores
                  </div>
                  <div className="space-y-1">
                    {doc.previousVersions.map((pv, i) => (
                      <div
                        key={i}
                        className="text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200"
                      >
                        <span className="font-bold text-slate-800">
                          {pv.version} — {pv.snapshotTitle}
                        </span>
                        <span>
                          {pv.reason} ({pv.signedCount} firma(s)) •{' '}
                          {pv.updatedAt.slice(0, 10)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Pad de firma */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black text-slate-900">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  Registrar Firma Electrónica ({doc.version})
                </div>

                <div className="space-y-2">
                  <label className="block text-[11px] font-bold text-slate-600">
                    Buscar trabajador / integrante
                  </label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={workerSearch}
                      onChange={e => setWorkerSearch(e.target.value)}
                      placeholder="Nombre, cédula o cargo..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                    />
                  </div>
                  <select
                    value={selectedWorkerId}
                    onChange={e => setSelectedWorkerId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                  >
                    {filteredWorkers.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.firstName} {w.lastName} — {w.docNumber || 'Sin doc.'} (
                        {w.position || 'Trabajador'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Rol o Calidad en el Documento
                  </label>
                  <input
                    type="text"
                    value={signerRole}
                    onChange={e => setSignerRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSignMode('MANUSCRITA')}
                    className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${signMode === 'MANUSCRITA'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                  >
                    Firma manuscrita
                  </button>
                  <button
                    type="button"
                    onClick={() => setSignMode('FISICA')}
                    className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${signMode === 'FISICA'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                  >
                    Firma física (Evidencia)
                  </button>
                </div>

                {signMode === 'MANUSCRITA' ? (
                  <>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-bold text-slate-600">
                          Trazo de Firma (dedo, lápiz digital o mouse)
                        </label>
                        <button
                          type="button"
                          onClick={clearCanvas}
                          className="text-[11px] font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" /> Limpiar y repetir
                        </button>
                      </div>
                      <canvas
                        ref={canvasRef}
                        width={520}
                        height={160}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerLeave={handlePointerUp}
                        className="w-full h-36 rounded-xl border-2 border-dashed border-slate-300 bg-white touch-none cursor-crosshair"
                      />
                    </div>

                    <label className="flex items-start gap-2 text-[11px] text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={consentAccepted}
                        onChange={e => setConsentAccepted(e.target.checked)}
                        className="mt-0.5 rounded"
                      />
                      <span>{CONSENT_TEXT}</span>
                    </label>

                    <button
                      type="button"
                      onClick={handleAddSignature}
                      disabled={!selectedWorkerId || !hasStroke || !consentAccepted}
                      className="w-full py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-600 disabled:bg-slate-300 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Registrar Firma Manuscrita ({doc.version})
                    </button>
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-[11px] text-slate-700">
                      <p>
                        <strong>1.</strong> Descarga el PDF ({doc.version}), imprímelo y fírmalo manualmente.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const res = buildCclStructuredPdf({ doc, organization });
                          res.pdf.save(res.fileName);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> Descargar PDF para Firmar
                      </button>
                    </div>
                    <div className="p-3 rounded-xl bg-teal-50/50 border border-teal-200 space-y-2 text-[11px]">
                      <input
                        ref={physicalFileInputRef}
                        type="file"
                        accept=".pdf,image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={e => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const r = new FileReader();
                          r.onload = () => {
                            if (typeof r.result === 'string') {
                              setPhysicalSigFile({ name: f.name, dataUrl: r.result });
                            }
                          };
                          r.readAsDataURL(f);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => physicalFileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{physicalSigFile ? `Cambiar: ${physicalSigFile.name}` : 'Cargar documento firmado (PDF/Imagen)'}</span>
                      </button>
                    </div>
                    <label className="flex items-start gap-2 text-[11px] text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={consentAccepted}
                        onChange={e => setConsentAccepted(e.target.checked)}
                        className="mt-0.5 rounded"
                      />
                      <span>{CONSENT_TEXT}</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleAddSignature}
                      disabled={!selectedWorkerId || !physicalSigFile || !consentAccepted}
                      className="w-full py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-600 disabled:bg-slate-300 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Registrar Firma Física ({doc.version})
                    </button>
                  </div>
                )}
              </div>

              {/* Lista de firmas */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="text-xs font-black text-slate-900">
                  Firmas Registradas ({doc.signatures.length})
                </div>
                {doc.signatures.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                    Aún no hay firmas registradas en esta versión ({doc.version}).
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {doc.signatures.map(s => (
                      <div
                        key={s.id}
                        className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-3"
                      >
                        {s.signatureDataUrl ? (
                          <img
                            src={s.signatureDataUrl}
                            alt={`Firma ${s.workerName}`}
                            className="w-24 h-12 object-contain bg-white rounded-lg border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-24 h-12 bg-white border border-emerald-200 rounded-lg shrink-0 flex items-center justify-center text-[10px] font-bold text-emerald-700 px-1 text-center">
                            Firma física
                          </div>
                        )}
                        <div className="min-w-0 flex-1 text-[11px]">
                          <p className="font-black text-slate-900 truncate">{s.workerName}</p>
                          <p className="text-slate-600 truncate">
                            CC {s.docNumber} • {s.role}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {s.signedAt} • {s.versionSigned} • {s.signatureToken}
                          </p>
                          {s.physicalFileName && (
                            <p className="text-[9px] text-emerald-700 truncate">Soporte: {s.physicalFileName}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-slate-500">
            Última actualización: {(doc.updatedAt || '').slice(0, 19).replace('T', ' ')}
          </div>
          <div className="flex items-center gap-2">
            {!isLockedAfterSignatures && (
              <>
                <button
                  type="button"
                  onClick={() => handleSave('BORRADOR')}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" /> Guardar Borrador
                </button>
                <button
                  type="button"
                  onClick={() => handleSave('APROBADO')}
                  className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  title="Aprobación administrativa (no sustituye la firma del documento)"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Aprobación Administrativa
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
