// src/components/common/CompanyDocumentHeader.tsx
// Encabezado y pie de control documental con membrete de la empresa, control de cambios y firmas reales
// AGAE SOLUTIONS

'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '@/lib/store';
import { CompanyDocumentLogo, ControlledDocumentVersionEntry } from './CompanyDocumentLogo';
import { useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';

export interface CompanyDocumentHeaderProps {
  title: string;
  subtitle?: string;
  documentType?: string;
  code?: string;
  version?: string;
  date?: string;
  status?: string;
  responsible?: string;
  location?: string;
  className?: string;
  variant?: 'print-only' | 'both' | 'document-paper';
}

export const CompanyDocumentHeader: React.FC<CompanyDocumentHeaderProps> = ({
  title,
  subtitle = 'SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)',
  documentType = 'DOCUMENTO CONTROLADO DEL SG-SST • DECRETO 1072 DE 2015 / RESOLUCIÓN 0312 DE 2019',
  code = 'FT-SST-022',
  version = '001',
  date,
  status = 'APROBADO',
  responsible,
  className = '',
  variant = 'both'
}) => {
  const { sstResponsible } = useApp();
  const {
    defaultSstLeader,
    defaultSstLeaderNameOnly,
    defaultLegalRepNameOnly,
    defaultCopasstRepNameOnly,
    sanitizeResponsible
  } = useMasterWorkerDefaults();
  const headerRef = useRef<HTMLDivElement>(null);
  const [autoFooterMount, setAutoFooterMount] = useState<HTMLElement | null>(null);

  const formattedDate = date || new Date().toISOString().split('T')[0];
  const formattedVersion = String(version || '001').toLowerCase().startsWith('v') ? version : `v${version}`;
  const rawResponsible =
    responsible ||
    defaultSstLeader ||
    (sstResponsible?.fullName ? `${sstResponsible.fullName} (Responsable SG-SST)` : 'Responsable SG-SST');
  const effectiveResponsible = sanitizeResponsible(rawResponsible, 'SST') || defaultSstLeader || 'Responsable SG-SST';

  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof window === 'undefined') return;

    let curr: HTMLElement | null = el.parentElement;
    let bestSheet: HTMLElement | null = null;
    while (curr && curr.tagName !== 'MAIN' && curr.tagName !== 'BODY') {
      if (curr.id && curr.id.startsWith('printable-')) {
        bestSheet = curr;
        break;
      }
      const cls = typeof curr.className === 'string' ? curr.className : '';
      if (cls.includes('bg-white') && !curr.hasAttribute('data-print-header') && curr.offsetHeight > 160) {
        bestSheet = curr;
      }
      curr = curr.parentElement;
    }
    const targetSheet = bestSheet || el.parentElement;
    if (!targetSheet) return;

    // 1. Reemplazar nombres demo por nombres reales de la base de trabajadores dentro de la hoja documental
    const sstReal = defaultSstLeaderNameOnly || 'Responsable SG-SST';
    const legalReal = defaultLegalRepNameOnly || 'Representante Legal';
    const copasstReal = defaultCopasstRepNameOnly || sstReal;

    const demoReplacements: Array<[RegExp, string]> = [
      [/Dr\.\s*Roberto\s+Jos[eé]\s+G[oó]mez\s+Morales/gi, legalReal],
      [/Roberto\s+Jos[eé]\s+G[oó]mez(\s+Morales)?/gi, legalReal],
      [/Fernando\s+Ortiz\s+Salazar/gi, legalReal],
      [/Dr\.\s*Alejandro\s+Morales(\s+G[oó]mez)?/gi, legalReal],
      [/Alejandro\s+Morales(\s+G[oó]mez)?/gi, legalReal],
      [/Fernando\s+Serrano(\s+Vargas)?/gi, legalReal],
      [/Santiago\s+Morales\s+Guti[eé]rrez/gi, legalReal],
      [/Ing\.\s*Marcela\s+Rinc[oó]n\s+Ortiz/gi, sstReal],
      [/Marcela\s+Rinc[oó]n\s+Ortiz/gi, sstReal],
      [/Ing\.\s*Laura\s+Moreno\s+C[aá]rdenas/gi, sstReal],
      [/Laura\s+Moreno\s+C[aá]rdenas/gi, sstReal],
      [/Dra\.\s*Carolina\s+Villa\s+Restrepo/gi, sstReal],
      [/Carolina\s+Villa\s+Restrepo/gi, sstReal],
      [/Diana\s+Carolina\s+Vargas(\s+P[eé]rez)?/gi, sstReal],
      [/Claudia\s+Marcela\s+Hoyos/gi, sstReal],
      [/Andr[eé]s\s+Felipe\s+G[oó]mez(\s+Restrepo)?/gi, copasstReal],
      [/Carlos\s+Alberto\s+Mendoza(\s+Guti[eé]rrez)?/gi, copasstReal],
      [/Carlos\s+Andr[eé]s\s+Mendoza(\s+Silva)?/gi, copasstReal],
      [/Carlos\s+Mendoza/gi, copasstReal],
      [/Mariana\s+Restrepo\s+Morales/gi, copasstReal],
      [/Camila\s+Restrepo(\s+G[oó]mez)?/gi, sstReal],
      [/Luis\s+Fernando\s+Castro/gi, copasstReal],
      [/Sandra\s+Milena\s+Pineda/gi, sstReal],
      [/Jorge\s+Iv[aá]n\s+Morales/gi, copasstReal],
      [/Javier\s+Ram[ií]rez(\s+Soto)?/gi, copasstReal],
      [/Mateo\s+G[oó]mez(\s+Restrepo)?/gi, copasstReal],
      [/David\s+Castro(\s+L[oó]pez)?/gi, copasstReal],
      [/Ricardo\s+Restrepo/gi, copasstReal],
      [/Viviana\s+G[oó]mez/gi, sstReal],
      [/Alejandro\s+Vega/gi, sstReal]
    ];

    const sanitizeSheetTextNodes = () => {
      const walker = document.createTreeWalker(targetSheet, NodeFilter.SHOW_TEXT);
      let node: Node | null = walker.nextNode();
      while (node) {
        const val = node.nodeValue;
        if (val && val.trim().length > 3) {
          let updated = val;
          for (const [regex, replacement] of demoReplacements) {
            if (regex.test(updated)) {
              updated = updated.replace(regex, replacement);
            }
          }
          if (updated !== val) {
            node.nodeValue = updated;
          }
        }
        node = walker.nextNode();
      }
    };

    sanitizeSheetTextNodes();

    // 2. Montar automáticamente el bloque de Control de Cambios y Firmas si la hoja no tiene uno explícito
    const existingExplicitFooter = targetSheet.querySelector(
      '[data-print-footer="true"]:not([data-auto-footer-inner="true"])'
    );
    if (existingExplicitFooter) {
      setAutoFooterMount(null);
      return;
    }

    let mountDiv = targetSheet.querySelector('[data-auto-print-footer-mount="true"]') as HTMLElement | null;
    if (!mountDiv) {
      mountDiv = document.createElement('div');
      mountDiv.setAttribute('data-auto-print-footer-mount', 'true');
      targetSheet.appendChild(mountDiv);
    }
    setAutoFooterMount(mountDiv);

    return () => {
      if (mountDiv && mountDiv.parentElement) {
        mountDiv.parentElement.removeChild(mountDiv);
      }
    };
  }, [
    defaultSstLeaderNameOnly,
    defaultLegalRepNameOnly,
    defaultCopasstRepNameOnly,
    title,
    code,
    version
  ]);

  const wrapperVisibilityClass =
    variant === 'print-only'
      ? 'hidden print:block'
      : variant === 'document-paper'
      ? 'block'
      : 'block';

  return (
    <>
      <div
        ref={headerRef}
        className={`border-2 border-[#0f766e] bg-white text-slate-950 overflow-hidden mb-5 print:mb-4 print:border-2 print:border-[#0f766e] ${wrapperVisibilityClass} ${className}`}
        data-print-header="true"
      >
        <div className="grid grid-cols-12 divide-y sm:divide-y-0 sm:divide-x divide-slate-300 items-stretch">
          {/* 1. Columna Izquierda: Logo Anclado + Razón Social + NIT */}
          <div className="col-span-12 sm:col-span-3 p-3 flex flex-col items-center justify-center text-center bg-[#f0fdfa]">
            <CompanyDocumentLogo
              showCompanyName={true}
              align="center"
              size="md"
              allowQuickUpload={false}
              className="shrink-0"
            />
          </div>

          {/* 2. Columna Central: Sistema, Título Principal y Norma */}
          <div className="col-span-12 sm:col-span-6 p-3 sm:p-4 text-center flex flex-col justify-center bg-white">
            <div className="text-[10px] font-extrabold uppercase tracking-wide text-[#0f766e] mb-0.5">
              {subtitle}
            </div>
            <h1 className="text-xs sm:text-sm font-extrabold uppercase tracking-tight text-slate-900 leading-snug mb-1">
              {title || documentType}
            </h1>
            <p className="text-[10px] sm:text-[11px] font-semibold text-slate-700">
              {title && documentType && title !== documentType ? documentType : 'Decreto 1072 de 2015 • Resolución 0312 de 2019'}
            </p>
          </div>

          {/* 3. Columna Derecha: Control Documental Normativo */}
          <div className="col-span-12 sm:col-span-3 p-2.5 sm:p-3 flex flex-col justify-center text-[10.5px] leading-snug bg-white space-y-1">
            <div className="flex items-start justify-between gap-2">
              <span className="font-bold text-slate-900">Código:</span>
              <span className="text-slate-800 text-right">{code}</span>
            </div>
            <div className="flex items-start justify-between gap-2">
              <span className="font-bold text-slate-900">Versión:</span>
              <span className="text-slate-800 text-right">{formattedVersion}</span>
            </div>
            <div className="flex items-start justify-between gap-2">
              <span className="font-bold text-slate-900">Fecha:</span>
              <span className="text-slate-800 text-right">{formattedDate}</span>
            </div>
            <div className="flex items-start justify-between gap-2">
              <span className="font-bold text-slate-900">Estado:</span>
              <span className="text-slate-800 text-right uppercase">{status}</span>
            </div>
            <div className="flex items-start justify-between gap-2">
              <span className="font-bold text-slate-900">Responsable:</span>
              <span className="text-slate-800 text-right">{effectiveResponsible}</span>
            </div>
          </div>
        </div>
      </div>
      {autoFooterMount &&
        createPortal(
          <CompanyDocumentFooter
            version={version}
            date={formattedDate}
            elaboratedBy={effectiveResponsible}
            variant={variant === 'print-only' ? 'print-only' : 'both'}
            isAutoInjected={true}
          />,
          autoFooterMount
        )}
    </>
  );
};

export interface CompanyDocumentFooterProps {
  version?: string;
  date?: string;
  elaboratedBy?: string;
  elaboratedRole?: string;
  approvedBy?: string;
  approvedDate?: string;
  defaultChangeDescription?: string;
  versionHistory?: ControlledDocumentVersionEntry[];
  variant?: 'print-only' | 'both';
  className?: string;
  isAutoInjected?: boolean;
}

export const CompanyDocumentFooter: React.FC<CompanyDocumentFooterProps> = ({
  version = '001',
  date,
  elaboratedBy,
  elaboratedRole = 'Responsable del Sistema de Gestión SST',
  approvedBy,
  approvedDate,
  defaultChangeDescription = 'Emisión oficial y control documental conforme al Decreto 1072 de 2015 y la Resolución 0312 de 2019.',
  versionHistory,
  variant = 'both',
  className = '',
  isAutoInjected = false
}) => {
  const { defaultSstLeader, defaultLegalRep, sanitizeResponsible } = useMasterWorkerDefaults();

  const formattedDate = date || new Date().toISOString().split('T')[0];
  const formattedVersion = String(version || '001').toLowerCase().startsWith('v') ? version : `v${version}`;

  const effectiveElaborated =
    sanitizeResponsible(elaboratedBy || defaultSstLeader, 'SST') ||
    defaultSstLeader ||
    'Responsable SG-SST';

  const effectiveApproved =
    sanitizeResponsible(approvedBy || defaultLegalRep, 'LEGAL') ||
    defaultLegalRep ||
    'Representante Legal (Alta Dirección)';

  const effectiveApprovedDate = approvedDate || formattedDate;

  const rows: ControlledDocumentVersionEntry[] =
    versionHistory && versionHistory.length > 0
      ? versionHistory.map((v) => ({
          version: String(v.version || '001').toLowerCase().startsWith('v') ? v.version : `v${v.version || '001'}`,
          date: v.date || formattedDate,
          author: sanitizeResponsible(v.author || effectiveElaborated, 'SST') || effectiveElaborated,
          description: v.description || defaultChangeDescription
        }))
      : [
          {
            version: formattedVersion,
            date: formattedDate,
            author: effectiveElaborated,
            description: defaultChangeDescription
          }
        ];

  const visibilityClass = variant === 'print-only' ? 'hidden print:block' : 'block';

  return (
    <div
      className={`mt-6 pt-4 border-t border-slate-200 text-slate-900 break-inside-avoid ${visibilityClass} ${className}`}
      data-print-footer="true"
      data-auto-footer-inner={isAutoInjected ? 'true' : undefined}
    >
      <h4 className="text-[11px] font-extrabold text-slate-900 uppercase tracking-wide mb-2">
        CONTROL DE CAMBIOS Y VERSIONES
      </h4>
      <div className="overflow-x-auto mb-4">
        <table className="w-full border-collapse text-[10.5px] bg-white border border-slate-300">
          <thead>
            <tr className="bg-slate-100 text-slate-900 font-extrabold uppercase">
              <th className="border border-slate-300 px-2.5 py-1.5 text-center w-[10%]">VERSIÓN</th>
              <th className="border border-slate-300 px-2.5 py-1.5 text-center w-[14%]">FECHA</th>
              <th className="border border-slate-300 px-2.5 py-1.5 text-left w-[26%]">RESPONSABLE</th>
              <th className="border border-slate-300 px-2.5 py-1.5 text-left w-[50%]">
                DESCRIPCIÓN / MOTIVO DE LA VERSIÓN
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={`${r.version}-${idx}`} className="bg-white">
                <td className="border border-slate-300 px-2.5 py-1.5 text-center font-bold text-slate-900">
                  {r.version}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5 text-center text-slate-700">
                  {r.date}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5 text-slate-900 font-medium">
                  {r.author}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5 text-slate-700">
                  {r.description}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 break-inside-avoid">
        <div className="border border-slate-300 rounded-md p-3 text-center bg-white">
          <div className="text-[10px] font-bold text-slate-600 uppercase">
            ELABORÓ Y REVISÓ (RESPONSABLE SG-SST)
          </div>
          <div className="border-t border-slate-700 mt-8 pt-1.5 font-bold text-[11px] text-slate-900">
            {effectiveElaborated}
          </div>
          <div className="text-[10px] text-slate-600 mt-0.5">{elaboratedRole}</div>
        </div>
        <div className="border border-slate-300 rounded-md p-3 text-center bg-white">
          <div className="text-[10px] font-bold text-slate-600 uppercase">
            APROBÓ (ALTA DIRECCIÓN)
          </div>
          <div className="border-t border-slate-700 mt-8 pt-1.5 font-bold text-[11px] text-slate-900">
            {effectiveApproved}
          </div>
          <div className="text-[10px] text-slate-600 mt-0.5">
            Fecha de Aprobación: {effectiveApprovedDate}
          </div>
        </div>
      </div>
    </div>
  );
};
