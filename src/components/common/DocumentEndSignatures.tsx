// src/components/common/DocumentEndSignatures.tsx
'use client';

import React, { useState } from 'react';
import { Printer, PenTool, CheckCircle2 } from 'lucide-react';
import {
  UniversalSignTrigger,
  getUniversalSignature
} from '@/components/common/UniversalSignatureModal';

export interface DocumentSignerRole {
  key: string;
  roleTitle: string;
  name: string;
  subtitle?: string;
  docKey: string;
  onSigned?: () => void;
}

interface DocumentEndSignaturesProps {
  documentTitle: string;
  signers: DocumentSignerRole[];
  onDownloadDocument?: () => void;
}

export const DocumentEndSignatures: React.FC<DocumentEndSignaturesProps> = ({
  documentTitle,
  signers,
  onDownloadDocument
}) => {
  const [, setRefreshTick] = useState(0);

  return (
    <div className="mt-6 p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
            <PenTool className="w-4 h-4 text-[#167C80]" />
            Firmas del Documento
          </h4>
          <p className="text-[11px] text-slate-500">
            Firme de forma manuscrita en pantalla o descargue el documento para firma física y carga de evidencia.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (onDownloadDocument ? onDownloadDocument() : window.print?.())}
          className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 shrink-0 print:hidden cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5 text-[#167C80]" />
          <span>Descargar / Imprimir para Firmar</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {signers.map(signer => {
          const saved = getUniversalSignature(signer.docKey);
          return (
            <div key={signer.key} className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2.5 flex flex-col justify-between">
              <div>
                <div className="text-[10px] font-bold text-slate-500 uppercase">{signer.roleTitle}</div>
                <div className="font-bold text-xs text-slate-900 mt-0.5">{signer.name}</div>
                {signer.subtitle && (
                  <div className="text-[11px] text-slate-500">{signer.subtitle}</div>
                )}
              </div>

              {saved ? (
                <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] space-y-1">
                  <div className="flex items-center gap-1 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {saved.method === 'DIGITAL_PAD' ? 'Firma manuscrita en pantalla' : `Firma física: ${saved.physicalFileName || 'Evidencia cargada'}`}
                    </span>
                  </div>
                  {saved.signatureDataUrl && (
                    <img
                      src={saved.signatureDataUrl}
                      alt={`Firma ${signer.name}`}
                      className="h-10 bg-white rounded border border-emerald-100 p-0.5 object-contain"
                    />
                  )}
                  <div className="text-[9px] text-emerald-800 font-mono space-y-0.5">
                    <div>
                      {saved.signerName}
                      {saved.signerIdNumber ? ` • C.C. ${saved.signerIdNumber}` : ''}
                    </div>
                    <div>
                      {saved.signedAt}
                      {saved.docVersion ? ` • ${saved.docVersion}` : ''}
                    </div>
                  </div>
                </div>
              ) : (
                <UniversalSignTrigger
                  label="Firmar (Manuscrita / Física)"
                  title={`${signer.roleTitle} — ${documentTitle}`}
                  signerName={signer.name}
                  signerRole={signer.subtitle || signer.roleTitle}
                  docKey={signer.docKey}
                  onDownloadForPhysical={() => (onDownloadDocument ? onDownloadDocument() : window.print?.())}
                  onSigned={() => {
                    signer.onSigned?.();
                    setRefreshTick(t => t + 1);
                  }}
                  className="w-full py-1.5 px-3 rounded-lg bg-[#25234A] hover:bg-[#167C80] text-white text-xs font-bold transition-colors cursor-pointer print:hidden"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
