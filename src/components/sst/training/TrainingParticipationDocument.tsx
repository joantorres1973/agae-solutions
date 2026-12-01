// src/components/sst/training/TrainingParticipationDocument.tsx
'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode } from 'lucide-react';

export interface TrainingParticipationDocumentProps {
  id?: string;
  code: string;
  workerName: string;
  workerDocNumber: string;
  courseTitle: string;
  hours: number | string;
  scorePercentage: number | string;
  companyName: string;
  companyNit: string;
  companyLogoUrl?: string;
  completionDate?: string;
  issueDate: string;
  facilitatorName: string;
  className?: string;
  onCloseButton?: React.ReactNode;
}

export const TrainingParticipationDocument: React.FC<TrainingParticipationDocumentProps> = ({
  id = 'printable-certificate',
  code,
  workerName,
  workerDocNumber,
  courseTitle,
  hours,
  scorePercentage,
  companyName,
  companyNit,
  companyLogoUrl,
  completionDate,
  issueDate,
  facilitatorName,
  className = '',
  onCloseButton
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    const verificationPayload = `https://agaesolutions.com/?verificacion=${encodeURIComponent(code)}`;
    QRCode.toDataURL(verificationPayload, {
      width: 160,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then(url => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [code]);

  const effectiveCompletionDate = completionDate || issueDate;

  return (
    <div
      id={id}
      className={`bg-white rounded-3xl max-w-3xl w-full p-8 sm:p-10 shadow-2xl border-[5px] border-[#167C80] space-y-6 text-center relative overflow-hidden ${className}`}
    >
      {onCloseButton}

      {/* Marca de agua centrada con la A original del logo AGAE (opacidad ~5.5%, rango 4-7%) */}
      <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0 overflow-hidden">
        <img
          src="/integral-360/agae-mark.webp"
          alt=""
          aria-hidden="true"
          className="w-[420px] h-[420px] object-contain opacity-[0.055]"
        />
      </div>

      {/* Cabecera corporativa con empresa beneficiaria y código único */}
      <div className="relative z-10 flex items-center justify-between border-b-2 border-[#167C80]/30 pb-4 gap-4">
        <div className="flex items-center gap-3 text-left">
          {companyLogoUrl ? (
            <img
              src={companyLogoUrl}
              alt={companyName}
              className="h-11 max-w-[115px] object-contain"
            />
          ) : (
            <div className="w-11 h-11 rounded-xl bg-[#25234A] text-white flex items-center justify-center font-black text-xs shrink-0">
              {(companyName || 'AG').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="border-l-2 border-slate-200 pl-3">
            <span className="font-black text-[#25234A] text-base tracking-tight uppercase block">
              {companyName}
            </span>
            <span className="text-[10px] text-slate-500 uppercase font-semibold block">
              NIT: {companyNit} • Sistema de Gestión SG-SST (Dec. 1072 de 2015)
            </span>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span className="text-[10px] font-bold text-slate-500 block uppercase">
            Código único de verificación
          </span>
          <span className="font-mono text-xs font-bold text-[#167C80] bg-[#E6F7F7] px-2.5 py-0.5 rounded border border-[#167C80]/30 inline-block mt-0.5">
            {code}
          </span>
        </div>
      </div>

      {/* Contenido central */}
      <div className="relative z-10 space-y-3.5 py-4">
        <h1 className="text-xs sm:text-sm font-black text-[#167C80] uppercase tracking-[0.14em] block">
          CONSTANCIA DE PARTICIPACIÓN Y FINALIZACIÓN DE CAPACITACIÓN
        </h1>

        <p className="text-xs sm:text-sm text-slate-600 font-semibold pt-1">
          AGAE SOLUTIONS deja constancia de que:
        </p>

        <h2 className="text-2xl sm:text-3xl font-black text-[#25234A] tracking-tight uppercase border-b-2 border-slate-200 pb-2 inline-block max-w-2xl px-4">
          {workerName}
        </h2>

        <p className="text-xs sm:text-sm text-slate-700 max-w-2xl mx-auto leading-relaxed">
          Identificado(a) con documento No. <strong className="font-mono text-[#25234A]">{workerDocNumber}</strong>, participó y completó satisfactoriamente la capacitación:
        </p>

        <h3 className="text-lg sm:text-xl font-black text-[#25234A] px-5 py-2.5 bg-[#E6F7F7]/70 rounded-xl inline-block max-w-2xl border border-[#167C80]/25 shadow-2xs">
          {courseTitle}
        </h3>

        <p className="text-xs sm:text-sm text-slate-700 pt-1">
          Con una intensidad académica de <strong className="text-[#25234A]">{hours} horas</strong> y un resultado evaluativo de{' '}
          <strong className="text-[#167C80]">{scorePercentage}%</strong>.
        </p>
      </div>

      {/* Metadatos corporativos, fechas, responsable y QR */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-4 pt-5 border-t-2 border-slate-200 text-left text-xs items-center">
        <div className="sm:col-span-5 space-y-1.5">
          <div>
            <span className="text-[10px] font-bold text-slate-500 block uppercase">
              Empresa Beneficiaria
            </span>
            <span className="font-bold text-[#25234A] block">{companyName}</span>
            <span className="text-[10px] text-slate-500 font-mono block">NIT: {companyNit}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <span className="text-[10px] font-bold text-slate-500 block uppercase">
                Fecha de realización
              </span>
              <span className="font-semibold text-slate-800">{effectiveCompletionDate}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-500 block uppercase">
                Fecha de emisión
              </span>
              <span className="font-semibold text-slate-800">{issueDate}</span>
            </div>
          </div>
        </div>

        <div className="sm:col-span-4 space-y-1">
          <span className="text-[10px] font-bold text-slate-500 block uppercase">
            Responsable de la capacitación
          </span>
          <span className="font-bold text-[#25234A] block">{facilitatorName}</span>
          <span className="text-[10px] text-slate-500 italic block">
            Seguridad y Salud en el Trabajo
          </span>
        </div>

        <div className="sm:col-span-3 flex flex-col items-center sm:items-end justify-center gap-1.5">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`QR ${code}`}
              className="w-20 h-20 rounded-lg border border-slate-200 p-1 bg-white"
            />
          ) : (
            <div className="w-20 h-20 rounded-lg border border-slate-200 flex items-center justify-center bg-slate-50 text-[#167C80]">
              <QrCode className="w-10 h-10" />
            </div>
          )}
          <span className="inline-flex items-center gap-1 text-[#167C80] font-bold text-[10px] bg-[#E6F7F7] px-2 py-0.5 rounded border border-[#167C80]/25 text-center">
            Documento verificable en AGAE
          </span>
        </div>
      </div>

      {/* Pie de página con logo completo AGAE */}
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200 pt-3">
        <p className="text-[9.5px] text-slate-500 text-center sm:text-left">
          Registro de participación y finalización emitido en cumplimiento del Artículo 2.2.4.6.11 del Decreto 1072 de 2015 y la Resolución 0312 de 2019. Trazabilidad verificable en AGAE SOLUTIONS.
        </p>
        <img
          src="/logo-agae.png"
          alt="AGAE Solutions"
          className="h-8 object-contain shrink-0"
        />
      </div>
    </div>
  );
};
