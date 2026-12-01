// src/components/sst/copasst/CopasstTouchSignatureModal.tsx
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CopasstMeeting, CopasstMeetingMemberSignature } from '@/types/copasst';
import { PenTool, RotateCcw, CheckCircle2, X, ShieldCheck } from 'lucide-react';

interface CopasstTouchSignatureModalProps {
  meeting: CopasstMeeting;
  onClose: () => void;
  onSaveSignature: (workerId: string, signatureDataUrl: string) => void;
}

export const CopasstTouchSignatureModal: React.FC<CopasstTouchSignatureModalProps> = ({
  meeting,
  onClose,
  onSaveSignature
}) => {
  const sigs = meeting.membersSignatures || [];
  const firstPending = sigs.find(s => !s.signed) || sigs[0];
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(firstPending?.workerId || '');
  const [hasStroke, setHasStroke] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);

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
    clearCanvas();
  }, [selectedWorkerId]);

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

  const handleConfirm = () => {
    if (!selectedWorkerId || !hasStroke || !canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    onSaveSignature(selectedWorkerId, dataUrl);
    setHasStroke(false);
  };

  const selectedSig: CopasstMeetingMemberSignature | undefined = sigs.find(s => s.workerId === selectedWorkerId);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PenTool className="w-4 h-4 text-emerald-600" />
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Tablero de Firma Táctil — {meeting.actaCode}
              </h3>
              <p className="text-[11px] text-slate-500">
                Firme con el dedo, lápiz digital o mouse. Se guarda con fecha, hora e identidad del participante.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {/* Estado de firmas de los integrantes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto">
            {sigs.map(s => (
              <button
                key={s.workerId}
                type="button"
                onClick={() => setSelectedWorkerId(s.workerId)}
                className={`p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  selectedWorkerId === s.workerId
                    ? 'border-emerald-600 bg-emerald-50/70'
                    : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100'
                }`}
              >
                <div>
                  <div className="font-bold text-slate-900">{s.memberName}</div>
                  <div className="text-[10px] text-slate-500">{s.role}</div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    s.signed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {s.signed ? 'Firmada' : 'Pendiente'}
                </span>
              </button>
            ))}
          </div>

          {selectedSig && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">
                  Participante seleccionado: {selectedSig.memberName} ({selectedSig.role})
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
                  width={580}
                  height={190}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className="w-full h-44 cursor-crosshair block"
                />
              </div>

              <div className="flex items-start gap-2 text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Registro de firma manuscrita digitalizada en tablero con trazabilidad de fecha, hora e identidad del participante en AGAE (no equivale a firma digital certificada de entidad acreditada).
                </span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold"
            >
              Cerrar
            </button>
            <button
              type="button"
              disabled={!selectedWorkerId || !hasStroke}
              onClick={handleConfirm}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" /> Confirmar y Guardar Firma
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
