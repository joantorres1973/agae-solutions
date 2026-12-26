'use client';

import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileUp,
  PenTool,
  RotateCcw,
  Upload,
  X
} from 'lucide-react';

export interface StoredSignatureEvidence {
  method: 'DIGITAL_PAD' | 'FISICO_ESCANEADO';
  signerName: string;
  signerIdNumber?: string;
  signerRole?: string;
  docCode?: string;
  docVersion?: string;
  consentAccepted?: boolean;
  signedAt: string;
  signatureDataUrl?: string;
  physicalFileName?: string;
  physicalFileUrl?: string;
}

const SIG_STORAGE_KEY = 'agae_universal_signatures_v1';

export function saveUniversalSignature(
  docKey: string,
  payload: StoredSignatureEvidence
): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(SIG_STORAGE_KEY);
    const map: Record<string, StoredSignatureEvidence> = raw ? JSON.parse(raw) : {};
    map[docKey] = payload;
    localStorage.setItem(SIG_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function getUniversalSignature(docKey: string): StoredSignatureEvidence | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SIG_STORAGE_KEY);
    if (!raw) return null;
    const map: Record<string, StoredSignatureEvidence> = JSON.parse(raw);
    return map[docKey] || null;
  } catch {
    return null;
  }
}

interface UniversalSignatureModalProps {
  isOpen: boolean;
  title: string;
  signerName: string;
  signerIdNumber?: string;
  signerRole?: string;
  docKey?: string;
  docCode?: string;
  docVersion?: string;
  onClose: () => void;
  onConfirmDigital: (signatureDataUrl: string, evidence?: StoredSignatureEvidence) => void;
  onDownloadForPhysical?: () => void;
  onConfirmPhysical?: (file: File, fileDataUrl: string, evidence?: StoredSignatureEvidence) => void;
}

export const UniversalSignatureModal: React.FC<UniversalSignatureModalProps> = ({
  isOpen,
  title,
  signerName,
  signerIdNumber,
  signerRole,
  docKey,
  docCode,
  docVersion,
  onClose,
  onConfirmDigital,
  onDownloadForPhysical,
  onConfirmPhysical
}) => {
  const [mode, setMode] = useState<'DIGITAL' | 'PHYSICAL'>('DIGITAL');
  const [nameInput, setNameInput] = useState<string>(signerName || '');
  const [idInput, setIdInput] = useState<string>(signerIdNumber || '');
  const [consentAccepted, setConsentAccepted] = useState<boolean>(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [physicalFile, setPhysicalFile] = useState<File | null>(null);
  const [physicalDataUrl, setPhysicalDataUrl] = useState<string>('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setNameInput(signerName || '');
      setIdInput(signerIdNumber || '');
      setConsentAccepted(false);
      setHasDrawn(false);
      setPhysicalFile(null);
      setPhysicalDataUrl('');
    }
  }, [isOpen, signerName, signerIdNumber]);

  if (!isOpen) return null;

  const getPoint = (
    e: React.PointerEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const handleStart = (
    e: React.PointerEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0f172a';
  };

  const handleMove = (
    e: React.PointerEvent<HTMLCanvasElement>
  ) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    setHasDrawn(true);
  };

  const handleEnd = () => {
    drawingRef.current = false;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawn(false);
  };

  const canConfirmIdentityAndConsent =
    nameInput.trim().length >= 3 && idInput.trim().length >= 4 && consentAccepted;

  const formatNowTimestamp = () => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };

  const handleSaveDigital = () => {
    if (!hasDrawn || !canvasRef.current || !canConfirmIdentityAndConsent) return;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    const evidence: StoredSignatureEvidence = {
      method: 'DIGITAL_PAD',
      signerName: nameInput.trim(),
      signerIdNumber: idInput.trim(),
      signerRole,
      docCode,
      docVersion: docVersion || 'V001',
      consentAccepted: true,
      signedAt: formatNowTimestamp(),
      signatureDataUrl: dataUrl
    };
    if (docKey) {
      saveUniversalSignature(docKey, evidence);
    }
    onConfirmDigital(dataUrl, evidence);
    handleClear();
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setPhysicalFile(f);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhysicalDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(f);
  };

  const handleSavePhysical = () => {
    if (!physicalFile || !physicalDataUrl || !canConfirmIdentityAndConsent) return;
    const evidence: StoredSignatureEvidence = {
      method: 'FISICO_ESCANEADO',
      signerName: nameInput.trim(),
      signerIdNumber: idInput.trim(),
      signerRole,
      docCode,
      docVersion: docVersion || 'V001',
      consentAccepted: true,
      signedAt: formatNowTimestamp(),
      physicalFileName: physicalFile.name,
      physicalFileUrl: physicalDataUrl
    };
    if (docKey) {
      saveUniversalSignature(docKey, evidence);
    }
    onConfirmPhysical?.(physicalFile, physicalDataUrl, evidence);
    setPhysicalFile(null);
    setPhysicalDataUrl('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-2xl text-xs">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-sm font-black text-slate-900">{title}</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {signerRole ? `${signerRole} • ` : ''}
              {docCode ? `${docCode} ` : ''}
              {docVersion ? `(${docVersion})` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Identificación previa del firmante y aceptación expresa */}
        <div className="px-5 pt-4 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-1">Nombre completo del firmante *</label>
              <input
                type="text"
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                placeholder="Nombre y apellidos"
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-600 mb-1">Documento de identidad (C.C. / C.E.) *</label>
              <input
                type="text"
                value={idInput}
                onChange={e => setIdInput(e.target.value)}
                placeholder="Ej. 1014299712"
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono text-slate-900"
              />
            </div>
          </div>

          <label className="flex items-start gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer text-[11px] text-slate-700">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={e => setConsentAccepted(e.target.checked)}
              className="mt-0.5 accent-teal-700"
            />
            <span>
              Declaro haber leído íntegramente este documento ({docVersion || 'V001'}), acepto su contenido y autorizo el registro de mi firma con trazabilidad de identidad, fecha y hora (Ley 527 de 1999 y Decreto 2364 de 2012).
            </span>
          </label>
        </div>

        {/* Selector de modalidad: Firma manuscrita en pantalla vs Firma física */}
        <div className="p-4 pb-0 flex gap-2">
          <button
            type="button"
            onClick={() => setMode('DIGITAL')}
            className={`flex-1 py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
              mode === 'DIGITAL'
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>Firma manuscrita en pantalla</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('PHYSICAL')}
            className={`flex-1 py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
              mode === 'PHYSICAL'
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Firma física (Evidencia)</span>
          </button>
        </div>

        {mode === 'DIGITAL' ? (
          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">Traza tu firma con dedo, lápiz digital o mouse:</span>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-bold cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Limpiar y repetir</span>
              </button>
            </div>
            <canvas
              ref={canvasRef}
              width={480}
              height={160}
              onPointerDown={handleStart}
              onPointerMove={handleMove}
              onPointerUp={handleEnd}
              onPointerCancel={handleEnd}
              className="w-full h-40 bg-slate-50 border-2 border-dashed border-teal-400 rounded-xl touch-none cursor-crosshair"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!hasDrawn || !canConfirmIdentityAndConsent}
                onClick={handleSaveDigital}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white font-bold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirmar Firma Manuscrita</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <p className="text-slate-700">
                <strong>Paso 1:</strong> Descarga o imprime el documento oficial para firmarlo de forma manuscrita.
              </p>
              <button
                type="button"
                onClick={() => {
                  if (onDownloadForPhysical) onDownloadForPhysical();
                  else window.print();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-teal-300 text-teal-800 hover:bg-teal-50 font-bold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Descargar Documento para Firma Física</span>
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-200 space-y-2">
              <p className="text-teal-950">
                <strong>Paso 2:</strong> Carga el documento o soporte escaneado con la firma física (PDF, JPG, PNG):
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-50 font-bold cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{physicalFile ? 'Cambiar archivo' : 'Seleccionar archivo firmado'}</span>
                </button>
                {physicalFile && (
                  <span className="text-emerald-800 font-bold truncate max-w-[200px]">
                    ✓ {physicalFile.name}
                  </span>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!physicalFile || !physicalDataUrl || !canConfirmIdentityAndConsent}
                onClick={handleSavePhysical}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white font-bold cursor-pointer"
              >
                <FileUp className="w-4 h-4" />
                <span>Guardar Evidencia Física</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface UniversalSignTriggerProps {
  label: string;
  className?: string;
  title: string;
  signerName: string;
  signerIdNumber?: string;
  signerRole?: string;
  docKey?: string;
  docCode?: string;
  docVersion?: string;
  onSigned: (evidence?: StoredSignatureEvidence) => void;
  onDownloadForPhysical?: () => void;
}

export const UniversalSignTrigger: React.FC<UniversalSignTriggerProps> = ({
  label,
  className,
  title,
  signerName,
  signerIdNumber,
  signerRole,
  docKey,
  docCode,
  docVersion,
  onSigned,
  onDownloadForPhysical
}) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        <PenTool className="w-3.5 h-3.5 inline mr-1" />
        <span>{label}</span>
      </button>
      <UniversalSignatureModal
        isOpen={open}
        title={title}
        signerName={signerName}
        signerIdNumber={signerIdNumber}
        signerRole={signerRole}
        docKey={docKey}
        docCode={docCode}
        docVersion={docVersion}
        onClose={() => setOpen(false)}
        onConfirmDigital={(_url, ev) => onSigned(ev)}
        onDownloadForPhysical={onDownloadForPhysical}
        onConfirmPhysical={(_f, _url, ev) => onSigned(ev)}
      />
    </>
  );
};

