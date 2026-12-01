'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '@/lib/store';
import { Camera, Upload, Trash2, X, Check, Image as ImageIcon } from 'lucide-react';

interface CompanyDocumentLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showCompanyName?: boolean;
  align?: 'center' | 'left';
  allowQuickUpload?: boolean;
}

export const getOrganizationInitials = (name?: string): string => {
  if (!name || !name.trim()) return 'ORG';
  const cleaned = name
    .replace(/\b(S\.?A\.?S\.?|S\.?A\.?|LTDA\.?|E\.?U\.?|BIC)\b/gi, '')
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return name.slice(0, 2).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

export const resolveOrganizationLogo = (org?: { logoUrl?: string; nit?: string; name?: string } | null): string => {
  if (org?.logoUrl && org.logoUrl.trim() && !org.logoUrl.includes('/logo-starking')) return org.logoUrl;
  if (typeof window !== 'undefined') {
    try {
      const rawNit = org?.nit || '';
      const cleanNit = rawNit.replace(/[^0-9a-zA-Z]/g, '');
      const digitsOnly = rawNit.split('-')[0].replace(/\D+/g, '');
      const normalized9 = digitsOnly.length > 9 ? digitsOnly.slice(0, 9) : digitsOnly;

      const candidateKeys = Array.from(new Set([cleanNit, digitsOnly, normalized9].filter(Boolean)));
      for (const k of candidateKeys) {
        const byNit = localStorage.getItem(`agae_company_logo_${k}`);
        if (byNit && byNit.trim() && !byNit.includes('/logo-starking')) return byNit;
      }

      const tenantDbsRaw = localStorage.getItem('agae_tenant_databases_v1');
      if (tenantDbsRaw) {
        try {
          const tenantDbs = JSON.parse(tenantDbsRaw);
          if (tenantDbs && typeof tenantDbs === 'object') {
            for (const k of candidateKeys) {
              const tLogo = tenantDbs[k]?.organization?.logoUrl;
              if (tLogo && typeof tLogo === 'string' && tLogo.trim() && !tLogo.includes('/logo-starking')) {
                return tLogo;
              }
            }
            const devSessionStr =
              sessionStorage.getItem('agae360-dev-session') || localStorage.getItem('agae360-dev-session');
            if (devSessionStr) {
              const devUser = JSON.parse(devSessionStr);
              const sNitRaw =
                devUser?.nit ||
                (devUser?.usuario?.startsWith('admin.') ? devUser.usuario.replace('admin.', '') : '');
              const sDigits = String(sNitRaw).split('-')[0].replace(/\D+/g, '');
              const sKey = sDigits.length > 9 ? sDigits.slice(0, 9) : sDigits;
              if (sKey) {
                const sByNit =
                  localStorage.getItem(`agae_company_logo_${sKey}`) ||
                  localStorage.getItem(`agae_company_logo_${sDigits}`);
                if (sByNit && sByNit.trim() && !sByNit.includes('/logo-starking')) return sByNit;
                const sTLogo =
                  tenantDbs[sKey]?.organization?.logoUrl || tenantDbs[sDigits]?.organization?.logoUrl;
                if (sTLogo && typeof sTLogo === 'string' && sTLogo.trim() && !sTLogo.includes('/logo-starking')) {
                  return sTLogo;
                }
              }
            }
          }
        } catch { }
      }

      const saved = localStorage.getItem('agae_company_logo');
      if (saved && saved.trim() && !saved.includes('/logo-starking')) return saved;

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('agae_company_logo_')) {
          const val = localStorage.getItem(key);
          if (val && val.startsWith('data:image/')) return val;
        }
      }

      if (org?.logoUrl && org.logoUrl.trim()) return org.logoUrl;
    } catch { }
  }
  return org?.logoUrl || '';
};

const DOCUMENT_DEMO_NAME_PATTERNS = [
  'marcela rincón',
  'marcela rincon',
  'fernando ortiz',
  'carlos alberto mendoza',
  'carlos andrés mendoza',
  'carlos andres mendoza',
  'carlos mendoza',
  'diana carolina vargas',
  'andrés felipe gómez',
  'andres felipe gomez',
  'roberto josé gómez',
  'roberto jose gomez',
  'roberto gómez',
  'roberto gomez',
  'camila restrepo',
  'luis fernando castro',
  'sandra milena pineda',
  'jorge iván morales',
  'jorge ivan morales',
  'alejandro vega',
  'mariana restrepo',
  'alejandro morales',
  'javier ramírez',
  'javier ramirez',
  'mateo gómez',
  'mateo gomez',
  'david castro',
  'santiago morales',
  'fernando serrano',
  'claudia marcela hoyos',
  'ricardo restrepo',
  'viviana gómez',
  'viviana gomez',
  'carolina villa',
  'laura moreno'
];

export const isDemoDocumentActorName = (name?: string | null): boolean => {
  if (!name) return false;
  const lower = name.toLowerCase();
  return DOCUMENT_DEMO_NAME_PATTERNS.some((p) => lower.includes(p));
};

export interface OrganizationDocumentActors {
  sstLeader: string;
  sstLeaderNameOnly: string;
  legalRep: string;
  legalRepNameOnly: string;
  copasstRep: string;
}

export const resolveOrganizationDocumentActors = (
  org?: { nit?: string; name?: string } | null
): OrganizationDocumentActors => {
  let sstLeader = 'Responsable SG-SST';
  let sstLeaderNameOnly = 'Responsable SG-SST';
  let legalRep = 'Representante Legal (Alta Dirección)';
  let legalRepNameOnly = 'Representante Legal';
  let copasstRep = 'Representante COPASST / Vigía SST';

  if (typeof window === 'undefined') {
    return { sstLeader, sstLeaderNameOnly, legalRep, legalRepNameOnly, copasstRep };
  }

  try {
    let rawWorkers: any[] = [];
    const masterStr = localStorage.getItem('agae_master_workers_v1');
    if (masterStr) {
      const parsed = JSON.parse(masterStr);
      if (Array.isArray(parsed)) rawWorkers = parsed;
    }

    // Fallback or supplement from active tenant DB
    const tenantDbsRaw = localStorage.getItem('agae_tenant_databases_v1');
    let tenantSstResponsible: any = null;
    if (tenantDbsRaw) {
      try {
        const tenantDbs = JSON.parse(tenantDbsRaw);
        const rawNit = org?.nit || '';
        const digitsOnly = rawNit.split('-')[0].replace(/\D+/g, '');
        const normalized9 = digitsOnly.length > 9 ? digitsOnly.slice(0, 9) : digitsOnly;
        const devSessionStr =
          sessionStorage.getItem('agae360-dev-session') || localStorage.getItem('agae360-dev-session');
        let sessionKey = '';
        if (devSessionStr) {
          const devUser = JSON.parse(devSessionStr);
          const sNitRaw =
            devUser?.nit ||
            (devUser?.usuario?.startsWith('admin.') ? devUser.usuario.replace('admin.', '') : '');
          const sDigits = String(sNitRaw).split('-')[0].replace(/\D+/g, '');
          sessionKey = sDigits.length > 9 ? sDigits.slice(0, 9) : sDigits;
        }
        const candidateKeys = Array.from(new Set([normalized9, digitsOnly, sessionKey].filter(Boolean)));
        for (const k of candidateKeys) {
          const db = tenantDbs?.[k];
          if (db) {
            if (Array.isArray(db.workers) && db.workers.length > 0 && rawWorkers.length === 0) {
              rawWorkers = db.workers;
            }
            if (db.sstResponsible) {
              tenantSstResponsible = db.sstResponsible;
            }
          }
        }
      } catch { }
    }

    const activeWorkers = rawWorkers.filter((w) => {
      const fullName = `${w?.firstName || ''} ${w?.lastName || ''} ${w?.fullName || ''}`.trim();
      return w && w.status !== 'INACTIVO' && fullName && !isDemoDocumentActorName(fullName);
    });

    const getWorkerFullName = (w: any) =>
      `${w.firstName || ''} ${w.lastName || ''}`.trim() || w.fullName || '';

    // 1. Resolve SST Leader
    const sstWorker =
      activeWorkers.find((w) => w.sstRoleCategory === 'RESPONSABLE_SST') ||
      activeWorkers.find((w) =>
        /sst|hseq|seguridad y salud|salud ocupacional|siso/i.test(`${w.position || ''} ${w.sstRoleTitle || ''}`)
      );

    let configuredSstName = '';
    try {
      const sstRaw = localStorage.getItem('agae_sst_responsible_v1');
      const sstObj = sstRaw ? JSON.parse(sstRaw) : tenantSstResponsible;
      if (
        sstObj?.fullName &&
        sstObj.fullName.trim() &&
        !isDemoDocumentActorName(sstObj.fullName) &&
        !sstObj.fullName.includes('Pendiente')
      ) {
        configuredSstName = sstObj.fullName.trim();
      }
    } catch { }

    if (sstWorker) {
      const name = getWorkerFullName(sstWorker);
      const role = sstWorker.sstRoleTitle || sstWorker.position || 'Responsable SG-SST';
      sstLeaderNameOnly = name;
      sstLeader = `${name} (${role})`;
    } else if (configuredSstName) {
      sstLeaderNameOnly = configuredSstName;
      sstLeader = `${configuredSstName} (Responsable SG-SST)`;
    } else if (activeWorkers.length > 0) {
      const w = activeWorkers.find((x) => x.hasSstResponsibilities) || activeWorkers[0];
      const name = getWorkerFullName(w);
      sstLeaderNameOnly = name;
      sstLeader = `${name} (${w.sstRoleTitle || w.position || 'Responsable SG-SST'})`;
    }

    // 2. Resolve Alta Dirección / Representante Legal
    const legalWorker =
      activeWorkers.find((w) => w.sstRoleCategory === 'ALTA_DIRECCION') ||
      activeWorkers.find((w) =>
        /gerente|representante legal|director general|presidente|propietario|alta direcci[oó]n/i.test(
          `${w.position || ''} ${w.sstRoleTitle || ''}`
        )
      );

    let configuredManagerName = '';
    try {
      const sstRaw = localStorage.getItem('agae_sst_responsible_v1');
      const sstObj = sstRaw ? JSON.parse(sstRaw) : tenantSstResponsible;
      if (sstObj?.managerName && sstObj.managerName.trim() && !isDemoDocumentActorName(sstObj.managerName)) {
        configuredManagerName = sstObj.managerName.trim();
      }
      if (!configuredManagerName) {
        const charRaw = localStorage.getItem('agae-caracterizacion-borrador-v1');
        if (charRaw) {
          const charObj = JSON.parse(charRaw);
          const rep =
            charObj?.identification?.representanteLegal || charObj?.representanteLegal || '';
          if (rep && rep.trim() && !isDemoDocumentActorName(rep)) {
            configuredManagerName = rep.trim();
          }
        }
      }
    } catch { }

    if (legalWorker) {
      const name = getWorkerFullName(legalWorker);
      const role = legalWorker.sstRoleTitle || legalWorker.position || 'Gerente General';
      legalRepNameOnly = name;
      legalRep = `${name} (${role})`;
    } else if (configuredManagerName) {
      legalRepNameOnly = configuredManagerName;
      legalRep = `${configuredManagerName} (Representante Legal)`;
    } else if (activeWorkers.length > 0) {
      const fallbackDir =
        activeWorkers.find((w) => w.hasSstResponsibilities && w !== sstWorker) || activeWorkers[0];
      const name = getWorkerFullName(fallbackDir);
      legalRepNameOnly = name;
      legalRep = `${name} (${fallbackDir.sstRoleTitle || fallbackDir.position || 'Alta Dirección'})`;
    }

    // 3. Resolve COPASST / Vigía
    const copasstWorker =
      activeWorkers.find((w) => w.sstRoleCategory === 'COMITES_BRIGADAS' || w.sstRoleCategory === 'COPASST_VIGIA') ||
      activeWorkers.find((w) => /copasst|vig[ií]a/i.test(`${w.position || ''} ${w.sstRoleTitle || ''}`));

    if (copasstWorker) {
      const name = getWorkerFullName(copasstWorker);
      copasstRep = `${name} (${copasstWorker.sstRoleTitle || copasstWorker.position || 'COPASST / Vigía SST'})`;
    } else {
      copasstRep = sstLeader;
    }
  } catch { }

  return { sstLeader, sstLeaderNameOnly, legalRep, legalRepNameOnly, copasstRep };
};

export const sanitizeDocumentPersonName = (
  rawName?: string | null,
  roleType: 'SST' | 'LEGAL' | 'COPASST' = 'SST',
  org?: { nit?: string; name?: string } | null
): string => {
  const actors = resolveOrganizationDocumentActors(org);
  const trimmed = (rawName || '').trim();
  const isGenericPlaceholder =
    !trimmed ||
    /^responsable\s+(del\s+)?sg-?sst$/i.test(trimmed) ||
    /^responsable\s+sst$/i.test(trimmed) ||
    /^alta\s+direcci[oó]n/i.test(trimmed) ||
    /^representante\s+legal/i.test(trimmed) ||
    /^gerente\s+general$/i.test(trimmed) ||
    trimmed.includes('Pendiente');

  if (isGenericPlaceholder || isDemoDocumentActorName(trimmed)) {
    const lower = trimmed.toLowerCase();
    if (
      roleType === 'LEGAL' ||
      lower.includes('fernando ortiz') ||
      lower.includes('fernando serrano') ||
      lower.includes('roberto') ||
      lower.includes('alejandro morales') ||
      lower.includes('gerente') ||
      lower.includes('representante legal') ||
      lower.includes('alta direcci')
    ) {
      return actors.legalRep;
    }
    if (
      roleType === 'COPASST' ||
      lower.includes('andrés felipe') ||
      lower.includes('andres felipe') ||
      lower.includes('copasst') ||
      lower.includes('vigía') ||
      lower.includes('vigia')
    ) {
      return actors.copasstRep;
    }
    return actors.sstLeader;
  }

  return trimmed;
};

export interface ControlledDocumentVersionEntry {
  version: string;
  date: string;
  author?: string;
  description: string;
}

export interface ControlledDocumentFooterParams {
  org?: { name?: string; nit?: string; logoUrl?: string } | null;
  version?: string;
  date?: string;
  elaboratedBy?: string;
  elaboratedRole?: string;
  approvedBy?: string;
  approvedDate?: string;
  defaultChangeDescription?: string;
  versionHistory?: ControlledDocumentVersionEntry[];
}

export const buildControlledDocumentFooterHtml = (params: ControlledDocumentFooterParams = {}): string => {
  const rawVer = String(params.version || '001').trim();
  const formattedVersion = rawVer.toLowerCase().startsWith('v') ? rawVer : `v${rawVer}`;
  const dateStr = params.date || new Date().toISOString().substring(0, 10);
  const elaboratedBy = sanitizeDocumentPersonName(params.elaboratedBy, 'SST', params.org);
  const elaboratedRole = params.elaboratedRole || 'Responsable del Sistema de Gestión SST';
  const approvedBy = sanitizeDocumentPersonName(params.approvedBy, 'LEGAL', params.org);
  const approvedDate = params.approvedDate || dateStr;
  const defaultDesc =
    params.defaultChangeDescription ||
    'Emisión oficial y control documental conforme al Decreto 1072 de 2015 y la Resolución 0312 de 2019.';

  const rows: ControlledDocumentVersionEntry[] =
    params.versionHistory && params.versionHistory.length > 0
      ? params.versionHistory.map((v) => ({
          version: String(v.version || '001').toLowerCase().startsWith('v') ? v.version : `v${v.version || '001'}`,
          date: v.date || dateStr,
          author: sanitizeDocumentPersonName(v.author || elaboratedBy, 'SST', params.org),
          description: v.description || defaultDesc
        }))
      : [
          {
            version: formattedVersion,
            date: dateStr,
            author: elaboratedBy,
            description: defaultDesc
          }
        ];

  const rowsHtml = rows
    .map(
      (r) => `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;font-weight:700;color:#0f172a;font-size:10px;">${r.version}</td>
        <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;color:#334155;font-size:10px;">${r.date}</td>
        <td style="border:1px solid #cbd5e1;padding:6px 8px;color:#0f172a;font-size:10px;">${r.author}</td>
        <td style="border:1px solid #cbd5e1;padding:6px 8px;color:#334155;font-size:10px;">${r.description}</td>
      </tr>`
    )
    .join('');

  return `
    <div class="doc-control-footer" style="margin-top:20px;page-break-inside:avoid;font-family:'Segoe UI',Arial,sans-serif;">
      <div style="font-size:11px;font-weight:800;color:#0f172a;text-transform:uppercase;margin:16px 0 6px 0;">
        CONTROL DE CAMBIOS Y VERSIONES
      </div>
      <table style="width:100%;border-collapse:collapse;margin-bottom:14px;font-size:10px;background:#fff;">
        <thead>
          <tr>
            <th style="width:10%;background:#f1f5f9;color:#0f172a;font-weight:800;text-transform:uppercase;border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">VERSIÓN</th>
            <th style="width:14%;background:#f1f5f9;color:#0f172a;font-weight:800;text-transform:uppercase;border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">FECHA</th>
            <th style="width:26%;background:#f1f5f9;color:#0f172a;font-weight:800;text-transform:uppercase;border:1px solid #cbd5e1;padding:6px 8px;text-align:left;">RESPONSABLE</th>
            <th style="width:50%;background:#f1f5f9;color:#0f172a;font-weight:800;text-transform:uppercase;border:1px solid #cbd5e1;padding:6px 8px;text-align:left;">DESCRIPCIÓN / MOTIVO DE LA VERSIÓN</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:16px;page-break-inside:avoid;">
        <div style="border:1px solid #cbd5e1;border-radius:6px;padding:12px;text-align:center;background:#fff;">
          <div style="font-size:10px;color:#475569;font-weight:700;text-transform:uppercase;">ELABORÓ Y REVISÓ (RESPONSABLE SG-SST)</div>
          <div style="border-top:1px solid #334155;margin-top:34px;padding-top:5px;font-weight:700;font-size:10.5px;color:#0f172a;">
            ${elaboratedBy}
          </div>
          <div style="font-size:9.5px;color:#475569;margin-top:2px;">${elaboratedRole}</div>
        </div>
        <div style="border:1px solid #cbd5e1;border-radius:6px;padding:12px;text-align:center;background:#fff;">
          <div style="font-size:10px;color:#475569;font-weight:700;text-transform:uppercase;">APROBÓ (ALTA DIRECCIÓN)</div>
          <div style="border-top:1px solid #334155;margin-top:34px;padding-top:5px;font-weight:700;font-size:10.5px;color:#0f172a;">
            ${approvedBy}
          </div>
          <div style="font-size:9.5px;color:#475569;margin-top:2px;">Fecha de Aprobación: ${approvedDate}</div>
        </div>
      </div>
    </div>
  `;
};

export interface ControlledDocumentHeaderParams {
  org?: { name?: string; nit?: string; logoUrl?: string } | null;
  code: string;
  title: string;
  subtitle?: string;
  systemLabel?: string;
  version?: string;
  date?: string;
  status?: string;
  responsible?: string;
  includeToolbar?: boolean;
  toolbarLabel?: string;
  printButtonLabel?: string;
}

export const buildControlledDocumentHeaderHtml = (params: ControlledDocumentHeaderParams): string => {
  const companyName = params.org?.name || 'MI ORGANIZACIÓN';
  const companyNit = params.org?.nit || '900.000.000-1';
  const companyLogo = resolveOrganizationLogo(params.org) || '';
  const initials = getOrganizationInitials(companyName);
  const code = params.code || 'DOC-SGSST-001';
  const rawVer = String(params.version || '001').trim();
  const formattedVersion = rawVer.toLowerCase().startsWith('v') ? rawVer : `v${rawVer}`;
  const dateStr = params.date || new Date().toISOString().substring(0, 10);
  const statusStr = params.status || 'APROBADO';
  const responsibleStr = sanitizeDocumentPersonName(params.responsible, 'SST', params.org);
  const systemLabel =
    params.systemLabel || 'SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)';
  const subtitle =
    params.subtitle || 'Decreto 1072 de 2015 • Resolución 0312 de 2019';
  const includeToolbar = params.includeToolbar !== false;
  const toolbarTitle = params.toolbarLabel || `Documento Maestro Controlado (${code})`;
  const printBtnText = params.printButtonLabel || 'Imprimir / Guardar PDF';

  const logoBoxHtml = companyLogo
    ? `<div style="height:48px;max-width:125px;margin:0 auto 5px auto;background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:4px 8px;display:flex;align-items:center;justify-content:center;">
         <img src="${companyLogo}" alt="${companyName}" style="max-height:100%;max-width:100%;object-fit:contain;display:block;" />
       </div>`
    : `<div style="width:42px;height:42px;margin:0 auto 5px auto;background:#1e293b;color:#fff;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:13px;">
         ${initials}
       </div>`;

  const toolbarHtml = includeToolbar
    ? `<div class="no-print" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;background:#0f766e;color:#fff;padding:10px 16px;border-radius:8px;font-family:'Segoe UI',Arial,sans-serif;font-size:12px;">
         <div><strong>${toolbarTitle}</strong> • ${companyName} (NIT: ${companyNit})</div>
         <button onclick="window.print()" style="background:#fff;color:#0f766e;border:none;padding:6px 14px;border-radius:6px;font-weight:800;cursor:pointer;font-size:12px;">${printBtnText}</button>
       </div>`
    : '';

  return `
    ${toolbarHtml}
    <table class="header-table" style="width:100%;border-collapse:collapse;margin-bottom:18px;border:2px solid #0f766e;font-family:'Segoe UI',Arial,sans-serif;background:#fff;">
      <tr>
        <td style="border:1px solid #cbd5e1;padding:8px 12px;vertical-align:middle;text-align:center;width:24%;background:#f0fdfa;">
          ${logoBoxHtml}
          <div style="font-size:11.5px;font-weight:900;color:#0f172a;text-transform:uppercase;line-height:1.25;">${companyName}</div>
          <div style="font-size:9.5px;color:#475569;font-weight:600;margin-top:2px;">NIT: ${companyNit}</div>
        </td>
        <td style="border:1px solid #cbd5e1;padding:8px 14px;vertical-align:middle;text-align:center;width:50%;background:#fff;">
          <div style="font-size:10px;font-weight:800;color:#0f766e;text-transform:uppercase;margin-bottom:2px;">${systemLabel}</div>
          <div style="font-size:13.5px;font-weight:800;color:#0f172a;text-transform:uppercase;margin-bottom:4px;line-height:1.25;">${params.title}</div>
          <div style="font-size:10.5px;color:#334155;font-weight:600;">${subtitle}</div>
        </td>
        <td style="border:1px solid #cbd5e1;padding:8px 12px;vertical-align:middle;width:26%;font-size:10.5px;background:#fff;color:#0f172a;">
          <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:3px;"><strong>Código:</strong> <span style="text-align:right;">${code}</span></div>
          <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:3px;"><strong>Versión:</strong> <span style="text-align:right;">${formattedVersion}</span></div>
          <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:3px;"><strong>Fecha:</strong> <span style="text-align:right;">${dateStr}</span></div>
          <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:3px;"><strong>Estado:</strong> <span style="text-align:right;">${statusStr}</span></div>
          <div style="display:flex;justify-content:space-between;gap:8px;"><strong>Responsable:</strong> <span style="text-align:right;">${responsibleStr}</span></div>
        </td>
      </tr>
    </table>
  `;
};

export const AgaeDocumentWatermark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`agae-corner-watermark pointer-events-none select-none flex items-center justify-end ${className}`}
    aria-hidden="true"
  >
    <img
      src="/logo-agae-light.png"
      alt="AGAE Solutions"
      className="h-6 w-auto object-contain opacity-25"
    />
  </div>
);

export const CompanyDocumentLogo: React.FC<CompanyDocumentLogoProps> = ({
  className = '',
  size = 'md',
  showCompanyName = true,
  align = 'left',
  allowQuickUpload = true
}) => {
  const { organization, updateOrganization, showNotification } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [storedLogo, setStoredLogo] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncLogo = () => {
      const resolved = resolveOrganizationLogo(organization);
      setStoredLogo(resolved || null);
    };
    syncLogo();
    if (typeof window !== 'undefined') {
      window.addEventListener('agae-company-logo-updated', syncLogo);
      return () => window.removeEventListener('agae-company-logo-updated', syncLogo);
    }
  }, [organization.logoUrl, organization.nit]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === 'undefined') return;
    // Mark the enclosing document sheet so it displays the subtle bottom-right AGAE watermark
    let curr: HTMLElement | null = el.parentElement;
    let bestSheet: HTMLElement | null = null;
    while (curr && curr.tagName !== 'MAIN' && curr.tagName !== 'BODY') {
      if (curr.id && curr.id.startsWith('printable-')) {
        bestSheet = curr;
        break;
      }
      const cls = curr.className || '';
      if (
        typeof cls === 'string' &&
        cls.includes('bg-white') &&
        !curr.hasAttribute('data-print-header') &&
        curr.offsetHeight > 180
      ) {
        bestSheet = curr;
      }
      curr = curr.parentElement;
    }
    if (bestSheet) {
      bestSheet.setAttribute('data-document-sheet', 'true');
    }
  }, []);

  const effectiveLogoUrl = organization.logoUrl || storedLogo || null;
  const initials = getOrganizationInitials(organization.name);

  const logoDimensions = {
    sm: 'w-9 h-9',
    md: 'w-12 h-12',
    lg: 'w-16 h-16'
  }[size];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showNotification('Por favor seleccione un archivo de imagen válido (PNG, JPG, SVG o WebP)', 'warning');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showNotification('La imagen no debe superar los 2MB de tamaño', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setPreviewUrl(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveLogo = () => {
    if (previewUrl) {
      updateOrganization({ logoUrl: previewUrl });
      setStoredLogo(previewUrl);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agae_company_logo', previewUrl);
          const cleanNit = (organization.nit || '').replace(/[^0-9a-zA-Z]/g, '');
          const digitsOnly = (organization.nit || '').split('-')[0].replace(/\D+/g, '');
          const normalized9 = digitsOnly.length > 9 ? digitsOnly.slice(0, 9) : digitsOnly;
          if (cleanNit) {
            localStorage.setItem(`agae_company_logo_${cleanNit}`, previewUrl);
          }
          if (normalized9) {
            localStorage.setItem(`agae_company_logo_${normalized9}`, previewUrl);
          }
          window.dispatchEvent(new CustomEvent('agae-company-logo-updated', { detail: previewUrl }));
        } catch { }
      }
      showNotification('Logo de la organización actualizado en todos los documentos del sistema', 'success');
      setIsModalOpen(false);
    }
  };

  const handleRemoveLogo = () => {
    updateOrganization({ logoUrl: undefined });
    setStoredLogo(null);
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('agae_company_logo');
        const cleanNit = (organization.nit || '').replace(/[^0-9a-zA-Z]/g, '');
        const digitsOnly = (organization.nit || '').split('-')[0].replace(/\D+/g, '');
        const normalized9 = digitsOnly.length > 9 ? digitsOnly.slice(0, 9) : digitsOnly;
        if (cleanNit) {
          localStorage.removeItem(`agae_company_logo_${cleanNit}`);
        }
        if (normalized9) {
          localStorage.removeItem(`agae_company_logo_${normalized9}`);
        }
        window.dispatchEvent(new CustomEvent('agae-company-logo-updated', { detail: null }));
      } catch { }
    }
    setPreviewUrl(null);
    showNotification('Logo personalizado eliminado; se mostrarán las iniciales de la organización', 'info');
    setIsModalOpen(false);
  };

  return (
    <>
      <div
        ref={containerRef}
        className={`flex flex-col ${align === 'center' ? 'items-center text-center' : 'items-start text-left'} ${className}`}
      >
        {/* Logo de la Organización */}
        <div className="relative group inline-block">
          {effectiveLogoUrl ? (
            <div
              className={`${
                size === 'sm' ? 'h-9 max-w-[110px]' : size === 'lg' ? 'h-14 max-w-[160px]' : 'h-11 max-w-[130px]'
              } px-2 py-1 bg-white rounded-xl border border-slate-200 shadow-2xs flex items-center justify-center overflow-hidden`}
            >
              <img
                src={effectiveLogoUrl}
                alt={organization.name}
                className="max-h-full max-w-full object-contain"
              />
            </div>
          ) : (
            <div
              className={`${logoDimensions} rounded-xl bg-slate-800 text-white flex items-center justify-center font-black ${
                size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-lg' : 'text-sm'
              } shadow-2xs tracking-tight border border-slate-700`}
              title={organization.name}
            >
              {initials}
            </div>
          )}

          {/* Botón flotante para cargar/cambiar el logo de la organización (oculto en impresión) */}
          {allowQuickUpload && (
            <button
              type="button"
              onClick={() => {
                setPreviewUrl(effectiveLogoUrl);
                setIsModalOpen(true);
              }}
              className="absolute inset-0 bg-slate-900/60 text-white rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1 text-[9px] font-bold print:hidden cursor-pointer"
              title="Cargar / Cambiar logo de la organización (se aplicará a todos los documentos)"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{effectiveLogoUrl ? 'Cambiar' : 'Cargar logo'}</span>
            </button>
          )}
        </div>

        {/* Razón Social y NIT de la Organización */}
        {showCompanyName && (
          <div className="mt-1 space-y-0.5">
            <span
              className="font-black text-xs text-slate-900 uppercase tracking-tight block max-w-[230px] truncate"
              title={organization.name}
            >
              {organization.name}
            </span>
            <span className="text-[10px] text-slate-600 font-mono block">
              NIT: {organization.nit || '901.482.391-7'}
            </span>
          </div>
        )}

        {/* Marca de agua sutil de AGAE Solutions en el borde inferior derecho al imprimir */}
        <div className="agae-print-watermark hidden print:flex" aria-hidden="true">
          <img src="/logo-agae-light.png" alt="AGAE Solutions" />
        </div>
      </div>

      {/* Modal interactivo para cargar el logo de la organización */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 print:hidden animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Logo Oficial de la Organización
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Se aplica en el encabezado de todos los documentos del software
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                <div className="flex items-center gap-2 shrink-0">
                  {previewUrl ? (
                    <div className="w-14 h-14 rounded-xl bg-white border border-slate-300 p-1.5 flex items-center justify-center shadow-2xs">
                      <img src={previewUrl} alt="Vista previa" className="w-full h-full object-contain" />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-slate-800 text-white flex items-center justify-center font-black text-sm shadow-2xs">
                      {initials}
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-1">
                  <span className="font-bold text-slate-800 block text-xs">
                    {organization.name}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono block">
                    NIT: {organization.nit}
                  </span>
                  <p className="text-[10px] text-teal-700 font-semibold leading-tight">
                    {previewUrl
                      ? 'Logo corporativo listo para mostrar en el encabezado de todos los documentos.'
                      : 'Cargue el logo de su organización para los encabezados documentales.'}
                  </p>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png, image/jpeg, image/webp, image/svg+xml"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 py-2 px-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold border border-teal-200 text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Seleccionar Archivo de Logo</span>
                </button>

                {effectiveLogoUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveLogo}
                    className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                    title="Quitar logo cargado"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="p-2.5 rounded-lg bg-slate-50 text-[11px] text-slate-600 space-y-1">
                <p className="font-bold text-slate-700">Identidad Documental:</p>
                <p>
                  • Todos los documentos saldrán con el logo y razón social de <strong>{organization.name}</strong> en el encabezado, y el logo de AGAE Solutions como marca de agua sutil en el borde inferior derecho.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveLogo}
                disabled={!previewUrl || previewUrl === effectiveLogoUrl}
                className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-bold transition shadow flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Aplicar a Todos los Documentos</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
