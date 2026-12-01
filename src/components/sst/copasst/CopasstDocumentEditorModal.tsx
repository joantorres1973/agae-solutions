'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  FileText,
  PenTool,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  X
} from 'lucide-react';
import {
  COPASST_DOC_META,
  CopasstOfficialDocType,
  CopasstPdfWorkerRef,
  getCopasstDocKey
} from '@/lib/copasst-pdf-generator';
import {
  CopasstDocumentCustomContent,
  CopasstDocumentSignature,
  CopasstGlobalState,
  CopasstMeeting
} from '@/types/copasst';

interface CopasstDocumentEditorModalProps {
  docType: CopasstOfficialDocType;
  meeting?: CopasstMeeting | null;
  copasstState: CopasstGlobalState;
  workers: CopasstPdfWorkerRef[];
  onClose: () => void;
  onSaveContent: (docKey: string, content: CopasstDocumentCustomContent) => void;
  onUpdateMeeting?: (meetingId: string, updatedData: Partial<CopasstMeeting>) => void;
  onSaveSignature: (
    docKey: string,
    signature: Omit<CopasstDocumentSignature, 'id' | 'signedAt' | 'signatureToken'>
  ) => void;
  onSyncMeetingSignature?: (meetingId: string, workerId: string, signatureDataUrl: string) => void;
  onRemoveSignature: (docKey: string, workerId: string) => void;
  onPreviewPdf: () => void;
  onDownloadPdf: () => void;
}

export const CopasstDocumentEditorModal: React.FC<CopasstDocumentEditorModalProps> = ({
  docType,
  meeting,
  copasstState,
  workers,
  onClose,
  onSaveContent,
  onUpdateMeeting,
  onSaveSignature,
  onSyncMeetingSignature,
  onRemoveSignature,
  onPreviewPdf,
  onDownloadPdf
}) => {
  const meta = COPASST_DOC_META[docType];
  const docKey = getCopasstDocKey(docType, meeting);
  const existingCustom =
    copasstState.documentCustomContent?.[docKey] || copasstState.documentCustomContent?.[docType];

  const [activeSection, setActiveSection] = useState<'EDIT' | 'SIGN'>('EDIT');

  // Campos de edición del contenido
  const [expandedContent, setExpandedContent] = useState(existingCustom?.expandedContent || '');
  const [observations, setObservations] = useState(existingCustom?.observations || '');
  const [additionalClauses, setAdditionalClauses] = useState(existingCustom?.additionalClauses || '');

  // Campos específicos cuando es Acta de Reunión
  const [meetingSummary, setMeetingSummary] = useState(meeting?.discussionSummary || '');
  const [meetingDecisions, setMeetingDecisions] = useState((meeting?.decisions || []).join('\n'));
  const [meetingRecommendations, setMeetingRecommendations] = useState(
    (meeting?.recommendations || []).join('\n')
  );
  const [meetingCustomObs, setMeetingCustomObs] = useState(meeting?.customObservations || '');

  // Estado de selección de trabajador y firma
  const activeWorkers = useMemo(
    () => workers.filter(w => w.status !== 'INACTIVO'),
    [workers]
  );
  const [workerSearch, setWorkerSearch] = useState('');
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(
    copasstState.members[0]?.workerId || activeWorkers[0]?.id || ''
  );
  const [signerRole, setSignerRole] = useState('Integrante COPASST');
  const [hasStroke, setHasStroke] = useState(false);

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
    if (activeSection === 'SIGN') {
      clearCanvas();
    }
  }, [activeSection, selectedWorkerId]);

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

  const handleSaveContent = () => {
    onSaveContent(docKey, {
      expandedContent,
      observations,
      additionalClauses
    });
    if (docType === 'MEETING_ACT' && meeting && onUpdateMeeting) {
      const decs = meetingDecisions
        .split('\n')
        .map(x => x.trim())
        .filter(Boolean);
      const recs = meetingRecommendations
        .split('\n')
        .map(x => x.trim())
        .filter(Boolean);
      onUpdateMeeting(meeting.id, {
        discussionSummary: meetingSummary,
        decisions: decs,
        recommendations: recs,
        customObservations: meetingCustomObs
      });
    }
  };

  const handleSaveWorkerSignature = () => {
    if (!selectedWorkerId || !hasStroke || !canvasRef.current) return;
    const w = activeWorkers.find(x => x.id === selectedWorkerId);
    if (!w) return;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    onSaveSignature(docKey, {
      workerId: w.id,
      workerName: `${w.firstName} ${w.lastName}`.trim(),
      docNumber: w.docNumber || 'Por registrar',
      position: w.position || 'Trabajador',
      role: signerRole.trim() || 'Participante',
      signatureDataUrl: dataUrl
    });
    if (
      (docType === 'MEETING_ACT' || docType === 'ATTENDANCE_RECORD') &&
      meeting &&
      onSyncMeetingSignature
    ) {
      onSyncMeetingSignature(meeting.id, w.id, dataUrl);
    }
    clearCanvas();
  };

  const savedSignatures =
    copasstState.documentSignatures?.[docKey] ||
    copasstState.documentSignatures?.[docType] ||
    [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Encabezado */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-slate-900 truncate">
                {meta.title}
                {meeting && (docType === 'MEETING_ACT' || docType === 'ATTENDANCE_RECORD')
                  ? ` — ${meeting.actaCode}`
                  : ''}
              </h3>
              <p className="text-[11px] text-slate-500 truncate">
                Código: {docType === 'MEETING_ACT' && meeting?.actaCode ? meeting.actaCode : meta.code} •{' '}
                {meta.normativeBasis}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selector de sección */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-100 flex flex-wrap items-center gap-2 bg-white">
          <button
            type="button"
            onClick={() => setActiveSection('EDIT')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              activeSection === 'EDIT'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Editar y Ampliar Contenido</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('SIGN')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              activeSection === 'SIGN'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>Seleccionar Trabajador y Firmar ({savedSignatures.length})</span>
          </button>
        </div>

        {/* Cuerpo */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {activeSection === 'EDIT' ? (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="text-[11px] text-slate-600">
                  <strong>Base Normativa del Acta:</strong> {meta.normativeBasis}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!expandedContent.trim()) {
                      setExpandedContent(meta.suggestedExpansion);
                    } else {
                      setExpandedContent(prev => `${prev}\n\n${meta.suggestedExpansion}`);
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[11px] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Insertar texto normativo sugerido</span>
                </button>
              </div>

              {docType === 'MEETING_ACT' && meeting && (
                <div className="space-y-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/50">
                  <div className="font-bold text-slate-900 text-xs">
                    Contenido de la Reunión ({meeting.actaCode} — {meeting.date})
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Resumen Ejecutivo y Desarrollo de la Sesión
                    </label>
                    <textarea
                      rows={3}
                      value={meetingSummary}
                      onChange={e => setMeetingSummary(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-slate-800"
                      placeholder="Describa los temas tratados, hallazgos, análisis de accidentalidad o inspecciones..."
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Decisiones Aprobadas (una por línea)
                      </label>
                      <textarea
                        rows={3}
                        value={meetingDecisions}
                        onChange={e => setMeetingDecisions(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-slate-800"
                        placeholder="Ej: Aprobar cronograma de inspecciones locativas..."
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Recomendaciones al Empleador (una por línea)
                      </label>
                      <textarea
                        rows={3}
                        value={meetingRecommendations}
                        onChange={e => setMeetingRecommendations(e.target.value)}
                        className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-slate-800"
                        placeholder="Ej: Reforzar señalización en zona de almacenamiento..."
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Observaciones Específicas de la Reunión
                    </label>
                    <textarea
                      rows={2}
                      value={meetingCustomObs}
                      onChange={e => setMeetingCustomObs(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-slate-800"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Desarrollo e Información Ampliada del Acta (lo que el profesional considere pertinente)
                </label>
                <textarea
                  rows={5}
                  value={expandedContent}
                  onChange={e => setExpandedContent(e.target.value)}
                  placeholder="Amplíe aquí el contexto, hechos relevantes, análisis técnico, acuerdos específicos, quorum o soportes normativos adicionales que deben quedar consignados en el PDF oficial..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Observaciones y Conclusiones Adicionales
                  </label>
                  <textarea
                    rows={3}
                    value={observations}
                    onChange={e => setObservations(e.target.value)}
                    placeholder="Conclusiones, constancias o salvedades de los integrantes..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Cláusulas y Disposiciones Complementarias
                  </label>
                  <textarea
                    rows={3}
                    value={additionalClauses}
                    onChange={e => setAdditionalClauses(e.target.value)}
                    placeholder="Cláusulas de confidencialidad, custodia documental (20 años) o compromisos especiales..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-slate-800"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveContent}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar Contenido del Acta</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Selección de trabajador */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block font-bold text-slate-800">
                    1. Seleccionar Trabajador (Base Maestra)
                  </label>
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
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                  >
                    {filteredWorkers.map(w => {
                      const isMember = copasstState.members.find(
                        m => m.workerId === w.id && m.isActive
                      );
                      return (
                        <option key={w.id} value={w.id}>
                          {w.firstName} {w.lastName} — C.C. {w.docNumber || 'S/N'} — {w.position || 'Cargo'}{' '}
                          {isMember ? `[COPASST: ${isMember.role}]` : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800">
                    2. Rol / Calidad en el Acta
                  </label>
                  <input
                    type="text"
                    value={signerRole}
                    onChange={e => setSignerRole(e.target.value)}
                    placeholder="Ej: Presidente, Secretario, Testigo..."
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                  />
                  <p className="text-[10px] text-slate-500">
                    Este rol y la firma aparecerán impresos en el recuadro oficial del PDF.
                  </p>
                </div>
              </div>

              {/* Tablero de firma táctil */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    <span>3. Realizar Firma Manuscrita en Tablero</span>
                  </span>
                  <button
                    type="button"
                    onClick={clearCanvas}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Limpiar
                  </button>
                </div>

                <div className="border-2 border-dashed border-slate-300 rounded-xl overflow-hidden bg-white touch-none">
                  <canvas
                    ref={canvasRef}
                    width={640}
                    height={170}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className="w-full h-40 cursor-crosshair block"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>La firma se estampa automáticamente en el PDF oficial del acta.</span>
                  </div>
                  <button
                    type="button"
                    disabled={!selectedWorkerId || !hasStroke}
                    onClick={handleSaveWorkerSignature}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Guardar Firma en el Acta</span>
                  </button>
                </div>
              </div>

              {/* Lista de firmas ya capturadas */}
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="font-bold text-slate-900">
                  Firmas Registradas en esta Acta ({savedSignatures.length})
                </div>
                {savedSignatures.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-200 text-center text-slate-500">
                    Aún no hay firmas digitales registradas en esta acta. Seleccione un trabajador arriba y firme en el tablero.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {savedSignatures.map(sig => (
                      <div
                        key={sig.id || sig.workerId}
                        className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/40 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={sig.signatureDataUrl}
                            alt={`Firma de ${sig.workerName}`}
                            className="w-20 h-11 object-contain bg-white border border-slate-200 rounded-lg shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{sig.workerName}</div>
                            <div className="text-[10px] text-slate-600 truncate">
                              C.C. {sig.docNumber} • {sig.role}
                            </div>
                            <div className="text-[10px] text-emerald-700 font-semibold">
                              Firmado: {sig.signedAt}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveSignature(docKey, sig.workerId)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 shrink-0 cursor-pointer"
                          title="Retirar firma"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Pie del modal */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
          >
            Cerrar
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPreviewPdf}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Vista Previa PDF</span>
            </button>
            <button
              type="button"
              onClick={onDownloadPdf}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
