'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  FileCheck,
  FileText,
  GitBranch,
  Lock,
  PenTool,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import {
  CopasstGlobalState,
  CopasstHybridDocSignature,
  CopasstHybridDocument
} from '@/types/copasst';
import {
  buildHybridDocumentPdf,
  exportHybridDocumentToWord
} from '@/lib/copasst-word-export';

interface WorkerRef {
  id: string;
  firstName: string;
  lastName: string;
  docNumber?: string;
  position?: string;
  area?: string;
  status?: string;
}

interface CopasstHybridDocumentModalProps {
  initialDoc: CopasstHybridDocument;
  copasstState: CopasstGlobalState;
  organization: { name?: string; nit?: string; logoUrl?: string };
  workers: WorkerRef[];
  onClose: () => void;
  onSaveDoc: (doc: CopasstHybridDocument) => void;
  onPreviewPdf: (uri: string, fileName: string) => void;
}

const CONSENT_TEXT =
  'Declaro haber leído íntegramente el presente documento, acepto su contenido y autorizo el registro de mi firma electrónica manuscrita con trazabilidad de fecha, hora e identidad (Ley 527 de 1999).';

export const CopasstHybridDocumentModal: React.FC<CopasstHybridDocumentModalProps> = ({
  initialDoc,
  copasstState,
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
    copasstState.members[0]?.workerId || activeWorkers[0]?.id || ''
  );
  const [signerRole, setSignerRole] = useState('Integrante');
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
    const member = copasstState.members.find(m => m.workerId === selectedWorkerId && m.isActive);
    if (member) {
      setSignerRole(`${member.role} (${member.party})`);
    } else {
      const w = activeWorkers.find(x => x.id === selectedWorkerId);
      setSignerRole(w?.position || 'Trabajador / Participante');
    }
  }, [selectedWorkerId, copasstState.members, activeWorkers]);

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

  const updateSection = (key: keyof CopasstHybridDocument['sections'], value: string) => {
    if (isLockedAfterSignatures) return;
    setDoc(prev => ({
      ...prev,
      sections: { ...prev.sections, [key]: value },
      updatedAt: new Date().toISOString()
    }));
  };

  const updateStructuredHeading = (idx: number, heading: string) => {
    if (isLockedAfterSignatures) return;
    setDoc(prev => {
      const next = [...(prev.structuredSections || [])];
      if (!next[idx]) return prev;
      next[idx] = { ...next[idx], heading };
      return { ...prev, structuredSections: next, updatedAt: new Date().toISOString() };
    });
  };

  const updateStructuredContent = (idx: number, content: string) => {
    if (isLockedAfterSignatures) return;
    setDoc(prev => {
      const next = [...(prev.structuredSections || [])];
      if (!next[idx]) return prev;
      next[idx] = { ...next[idx], content };
      return { ...prev, structuredSections: next, updatedAt: new Date().toISOString() };
    });
  };

  const updateTableCell = (idx: number, rowIdx: number, colIdx: number, val: string) => {
    if (isLockedAfterSignatures) return;
    setDoc(prev => {
      const next = [...(prev.structuredSections || [])];
      const sec = next[idx];
      if (!sec?.table) return prev;
      const rows = sec.table.rows.map((r, ri) =>
        ri === rowIdx ? r.map((c, ci) => (ci === colIdx ? val : c)) : r
      );
      next[idx] = { ...sec, table: { ...sec.table, rows } };
      return { ...prev, structuredSections: next, updatedAt: new Date().toISOString() };
    });
  };

  const addTableRow = (idx: number) => {
    if (isLockedAfterSignatures) return;
    setDoc(prev => {
      const next = [...(prev.structuredSections || [])];
      const sec = next[idx];
      if (!sec?.table) return prev;
      const emptyRow = sec.table.headers.map(() => '');
      next[idx] = { ...sec, table: { ...sec.table, rows: [...sec.table.rows, emptyRow] } };
      return { ...prev, structuredSections: next, updatedAt: new Date().toISOString() };
    });
  };

  const removeTableRow = (idx: number, rowIdx: number) => {
    if (isLockedAfterSignatures) return;
    setDoc(prev => {
      const next = [...(prev.structuredSections || [])];
      const sec = next[idx];
      if (!sec?.table || sec.table.rows.length <= 1) return prev;
      next[idx] = {
        ...sec,
        table: { ...sec.table, rows: sec.table.rows.filter((_, ri) => ri !== rowIdx) }
      };
      return { ...prev, structuredSections: next, updatedAt: new Date().toISOString() };
    });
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
      role: signerRole.trim() || 'Participante',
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
    clearCanvas();
    setPhysicalSigFile(null);
    setConsentAccepted(false);
  };

  const handlePreviewPdf = () => {
    const res = buildHybridDocumentPdf({ doc, organization });
    onPreviewPdf(res.dataUri, res.fileName);
  };

  const handleDownloadPdf = () => {
    const res = buildHybridDocumentPdf({ doc, organization });
    res.pdf.save(res.fileName);
  };

  const handleDownloadWord = () => {
    exportHybridDocumentToWord({ doc, organization });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Cabecera */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-black text-slate-900 truncate">{doc.title}</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-200 text-slate-800">
                  {doc.code} • {doc.version}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    doc.status === 'FIRMADO'
                      ? 'bg-emerald-100 text-emerald-800'
                      : doc.status === 'APROBADO'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {doc.status}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Período {doc.periodStart} – {doc.periodEnd} • {doc.committeeType === 'VIGIA_SST' ? 'Vigía SST' : 'COPASST'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 text-xs cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pestañas */}
        <div className="px-5 pt-2.5 pb-2 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-white">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('EDIT')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'EDIT' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Constructor Documental</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('SIGN')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'SIGN'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>Firma Electrónica ({doc.signatures.length})</span>
            </button>
          </div>

          {isLockedAfterSignatures && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" />
                Versión firmada protegida contra edición silenciosa
              </span>
              <button
                type="button"
                onClick={handleCreateNewVersion}
                className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>Nueva Versión (V{String((doc.versionNumber || 1) + 1).padStart(3, '0')})</span>
              </button>
            </div>
          )}
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {tab === 'EDIT' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Título del Documento</label>
                  <input
                    type="text"
                    disabled={isLockedAfterSignatures}
                    value={doc.title}
                    onChange={e => setDoc(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100 font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha del Documento</label>
                  <input
                    type="date"
                    disabled={isLockedAfterSignatures}
                    value={doc.date}
                    onChange={e => setDoc(prev => ({ ...prev, date: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                  />
                </div>
              </div>

              {(doc.structuredSections && doc.structuredSections.length > 0) ? (
                <div className="space-y-4">
                  {doc.structuredSections.map((sec, idx) => (
                    <div
                      key={sec.id || idx}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2.5"
                    >
                      <input
                        type="text"
                        disabled={isLockedAfterSignatures}
                        value={sec.heading}
                        onChange={e => updateStructuredHeading(idx, e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:bg-slate-100 font-black text-slate-900"
                      />
                      <textarea
                        rows={Math.min(10, Math.max(3, (sec.content || '').split('\n').length + 1))}
                        disabled={isLockedAfterSignatures}
                        value={sec.content}
                        onChange={e => updateStructuredContent(idx, e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100 leading-relaxed"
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
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" /> Agregar fila
                              </button>
                            )}
                          </div>
                          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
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
                                    <th className="w-9 px-2 py-2 text-center">Acc.</th>
                                  )}
                                </tr>
                              </thead>
                              <tbody>
                                {sec.table.rows.map((row, ri) => (
                                  <tr key={ri} className="border-t border-slate-200 even:bg-slate-50">
                                    {sec.table!.headers.map((_, ci) => (
                                      <td key={ci} className="p-1 border-r border-slate-200 last:border-r-0">
                                        <input
                                          type="text"
                                          disabled={isLockedAfterSignatures}
                                          value={row[ci] ?? ''}
                                          onChange={e => updateTableCell(idx, ri, ci, e.target.value)}
                                          className="w-full px-2 py-1 rounded bg-transparent text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-400 disabled:text-slate-600"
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
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">1. Objeto y Marco Normativo</label>
                      <textarea
                        rows={3}
                        disabled={isLockedAfterSignatures}
                        value={doc.sections.objective || ''}
                        onChange={e => updateSection('objective', e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">2. Participantes e Integrantes</label>
                      <textarea
                        rows={3}
                        disabled={isLockedAfterSignatures}
                        value={doc.sections.participantsText || ''}
                        onChange={e => updateSection('participantsText', e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">3. Desarrollo del Documento / Sesión</label>
                    <textarea
                      rows={4}
                      disabled={isLockedAfterSignatures}
                      value={doc.sections.development || ''}
                      onChange={e => updateSection('development', e.target.value)}
                      placeholder="Describa los hechos reales, análisis o desarrollo de la sesión..."
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">4. Intervenciones</label>
                      <textarea
                        rows={3}
                        disabled={isLockedAfterSignatures}
                        value={doc.sections.interventions || ''}
                        onChange={e => updateSection('interventions', e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">5. Decisiones Aprobadas</label>
                      <textarea
                        rows={3}
                        disabled={isLockedAfterSignatures}
                        value={doc.sections.decisions || ''}
                        onChange={e => updateSection('decisions', e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">6. Conclusiones</label>
                      <textarea
                        rows={3}
                        disabled={isLockedAfterSignatures}
                        value={doc.sections.conclusions || ''}
                        onChange={e => updateSection('conclusions', e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">7. Compromisos y Responsables</label>
                      <textarea
                        rows={3}
                        disabled={isLockedAfterSignatures}
                        value={doc.sections.commitmentsText || ''}
                        onChange={e => updateSection('commitmentsText', e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">8. Anexos y Soportes</label>
                      <textarea
                        rows={2}
                        disabled={isLockedAfterSignatures}
                        value={doc.sections.annexes || ''}
                        onChange={e => updateSection('annexes', e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">9. Observaciones</label>
                      <textarea
                        rows={2}
                        disabled={isLockedAfterSignatures}
                        value={doc.sections.observations || ''}
                        onChange={e => updateSection('observations', e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                </>
              )}

              {!isLockedAfterSignatures && (
                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleSave('BORRADOR')}
                    className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Guardar Borrador</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave('APROBADO')}
                    className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    title="Aprobación administrativa (no sustituye la firma del documento)"
                  >
                    <FileCheck className="w-4 h-4" />
                    <span>Aprobación Administrativa</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block font-bold text-slate-800">1. Seleccionar Firmante (Base Maestra)</label>
                  <input
                    type="text"
                    value={workerSearch}
                    onChange={e => setWorkerSearch(e.target.value)}
                    placeholder="Buscar por nombre, cédula o cargo..."
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                  <select
                    value={selectedWorkerId}
                    onChange={e => setSelectedWorkerId(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                  >
                    {filteredWorkers.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.firstName} {w.lastName} — C.C. {w.docNumber || 'S/N'} — {w.position || 'Cargo'}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800">2. Rol en el Documento</label>
                  <input
                    type="text"
                    value={signerRole}
                    onChange={e => setSignerRole(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-emerald-200 bg-emerald-50/50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={e => setConsentAccepted(e.target.checked)}
                  className="mt-0.5"
                />
                <span className="text-[11px] text-slate-700 font-medium">{CONSENT_TEXT}</span>
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">3. Modalidad de Firma (PC, Celular, Tableta o Física)</span>
                </div>
                <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSignMode('MANUSCRITA')}
                      className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold border cursor-pointer ${
                        signMode === 'MANUSCRITA'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      Firma manuscrita en pantalla
                    </button>
                    <button
                      type="button"
                      onClick={() => setSignMode('FISICA')}
                      className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold border cursor-pointer ${
                        signMode === 'FISICA'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      Firma física (Descargar y cargar evidencia)
                    </button>
                  </div>

                  {signMode === 'MANUSCRITA' ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          Traza tu firma con dedo, lápiz digital o mouse:
                        </span>
                        <button
                          type="button"
                          onClick={clearCanvas}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" /> Limpiar y repetir
                        </button>
                      </div>
                      <div className="border-2 border-dashed border-slate-300 rounded-xl overflow-hidden bg-white touch-none">
                        <canvas
                          ref={canvasRef}
                          width={680}
                          height={170}
                          onPointerDown={handlePointerDown}
                          onPointerMove={handlePointerMove}
                          onPointerUp={handlePointerUp}
                          onPointerCancel={handlePointerUp}
                          className="w-full h-40 cursor-crosshair block"
                        />
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={!selectedWorkerId || !hasStroke || !consentAccepted}
                          onClick={handleAddSignature}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Registrar Firma Manuscrita en {doc.version}</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-3">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-700">
                          <strong>1.</strong> Descarga el PDF ({doc.version}), imprímelo, fírmalo manualmente y cárgalo como evidencia.
                        </span>
                        <button
                          type="button"
                          onClick={handleDownloadPdf}
                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" /> Descargar PDF para Firmar
                        </button>
                      </div>
                      <div className="p-3 rounded-xl bg-teal-50/50 border border-teal-200 flex flex-wrap items-center justify-between gap-2">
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
                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{physicalSigFile ? `Cambiar: ${physicalSigFile.name}` : 'Cargar documento firmado (PDF/Imagen)'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={!selectedWorkerId || !physicalSigFile || !consentAccepted}
                          onClick={handleAddSignature}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Registrar Firma Física en {doc.version}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <div className="font-bold text-slate-900">Firmas Registradas ({doc.signatures.length})</div>
                  {doc.signatures.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-slate-200 text-center text-slate-500">
                      Sin firmas registradas aún en {doc.version}. Elige firma manuscrita en pantalla o carga la evidencia física firmada.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {doc.signatures.map(sig => (
                        <div key={sig.id} className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/40 flex items-center gap-2.5">
                          {sig.signatureDataUrl ? (
                            <img
                              src={sig.signatureDataUrl}
                              alt={`Firma ${sig.workerName}`}
                              className="w-20 h-11 object-contain bg-white border border-slate-200 rounded-lg shrink-0"
                            />
                          ) : (
                            <div className="w-20 h-11 bg-white border border-emerald-200 rounded-lg shrink-0 flex items-center justify-center text-[10px] font-bold text-emerald-700 px-1 text-center">
                              Física
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{sig.workerName}</div>
                            <div className="text-[10px] text-slate-600 truncate">
                              C.C. {sig.docNumber} • {sig.role}
                            </div>
                            <div className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                              <ShieldCheck className="w-3 h-3" /> {sig.signedAt} ({sig.versionSigned})
                            </div>
                            {sig.physicalFileName && (
                              <div className="text-[9px] text-slate-500 truncate">Soporte: {sig.physicalFileName}</div>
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

        {/* Pie de exportación */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
          >
            Cerrar
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadWord}
              className="px-3.5 py-2 rounded-xl border border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar Word Editable (.doc)</span>
            </button>
            <button
              type="button"
              onClick={handlePreviewPdf}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Vista Previa PDF</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar PDF Final</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
