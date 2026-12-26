// src/lib/export-matrices-excel.ts
/**
 * Motor Central de Exportación de Matrices, Planes y Formatos en Excel (.xlsx)
 * Incluye:
 *  - Encabezado Institucional Controlado (Razón Social, NIT, Sede, Código Documental, Versión, Marco Legal)
 *  - Fórmulas nativas de Excel (SUM, AVERAGE, COUNTIF, COUNTA, IF) para verificación y auditoría
 *  - Bloque Oficial de Firmas y Aprobación (Elaboró SG-SST, Revisó COPASST/Vigía, Aprobó Representante Legal)
 */

import ExcelJS from 'exceljs';
import { Organization, SstResponsibleProfile, SstBudgetItem, SstBudgetState } from '@/types';
import { LegalRequirementItem, NormativeTopicCategory } from '@/types/legal-matrix';
import { ControlledDocument } from '@/types/document-management';
import { AnnualWorkPlanDocument } from '@/types/annual-work-plan';
import { ANNUAL_PLAN_CATEGORY_INFO } from '@/lib/annual-work-plan-mock';
import { MasterWorker } from '@/types/worker';
import { TrainingPlanActivity } from '@/types/training';
import {
  ThreatVulnerabilityMatrixItem,
  ThreatIdentificationItem,
  EmergencyOperationProcedure,
  VulnerabilityDimensionScore
} from '@/types/emergency-management';
import {
  resolveOrganizationDocumentActors,
  isDemoDocumentActorName
} from '@/components/common/CompanyDocumentLogo';

export interface ExcelSignatureParty {
  roleHeader: string;
  name: string;
  position: string;
  licenseOrDoc?: string;
  statusLabel?: string;
}

const DEMO_NAMES_REGEX = /marcela\s+rinc[oó]n|fernando\s+ortiz|carlos\s+eduardo\s+mendoza|santiago\s+morales|andres\s+felipe\s+salazar|juan\s+carlos\s+p[eé]rez|industrias\s+metalmec[aá]nicas\s+andina/i;

export function sanitizeExcelResponsibleName(rawName: string | undefined, fallback: string): string {
  if (!rawName || !rawName.trim()) return fallback;
  if (DEMO_NAMES_REGEX.test(rawName) || isDemoDocumentActorName(rawName)) return fallback;
  return rawName.trim();
}

export function buildStandardParties(
  organization?: Organization,
  sstResponsible?: SstResponsibleProfile
): [ExcelSignatureParty, ExcelSignatureParty, ExcelSignatureParty] {
  const actors = resolveOrganizationDocumentActors(organization);
  const sstName = sanitizeExcelResponsibleName(
    sstResponsible?.fullName,
    actors.sstLeaderNameOnly || 'Responsable del SG-SST Asignado'
  );
  const sstLicense = sstResponsible?.licenseNumber
    ? `Licencia SST: ${sstResponsible.licenseNumber}`
    : 'Licencia en Seguridad y Salud en el Trabajo';

  const legalRepName = sanitizeExcelResponsibleName(
    sstResponsible?.managerName || (organization as any)?.legalRepresentative,
    actors.legalRepNameOnly || 'Representante Legal / Alta Dirección'
  );
  const legalRepRole = (sstResponsible as any)?.managerRole || 'Representante Legal / Gerente General';

  return [
    {
      roleHeader: '1. ELABORÓ Y REVISÓ (RESPONSABLE SG-SST)',
      name: sstName,
      position: 'Líder / Responsable del SG-SST',
      licenseOrDoc: sstLicense,
      statusLabel: 'Espacio para Firma y Fecha de Elaboración'
    },
    {
      roleHeader: '2. REVISÓ Y VERIFICÓ (COPASST / VIGÍA SST)',
      name: actors.copasstRep || 'Representante del COPASST o Vigía de SST',
      position: 'Veeduría y Participación de los Trabajadores',
      licenseOrDoc: 'Dec. 1072/2015 Art. 2.2.4.6.8 & Res. 0312/2019',
      statusLabel: 'Espacio para Firma y Fecha de Revisión'
    },
    {
      roleHeader: '3. APROBÓ (ALTA DIRECCIÓN / REPRESENTANTE LEGAL)',
      name: legalRepName,
      position: legalRepRole,
      licenseOrDoc: organization?.nit ? `NIT: ${organization.nit}` : 'Alta Dirección Organizacional',
      statusLabel: 'Espacio para Firma y Fecha de Aprobación'
    }
  ];
}

/**
 * Convierte un índice de columna base 1 (1 = A, 27 = AA) a letra de columna de Excel
 */
export function colIndexToLetter(colIdx: number): string {
  let temp = colIdx;
  let letter = '';
  while (temp > 0) {
    const mod = (temp - 1) % 26;
    letter = String.fromCharCode(65 + mod) + letter;
    temp = Math.floor((temp - 1) / 26);
  }
  return letter;
}

/**
 * Inserta el Encabezado Documental Institucional en las filas 1 a 4 de una hoja de Excel
 */
export function applyInstitutionalExcelHeader(
  ws: ExcelJS.Worksheet,
  params: {
    totalCols: number;
    systemTitle?: string;
    documentTitle: string;
    documentCode: string;
    version?: string;
    legalBasis: string;
    organization?: Organization;
    primaryColorArgb?: string;
    accentColorArgb?: string;
  }
): void {
  const lastCol = colIndexToLetter(params.totalCols);
  const orgName = sanitizeExcelResponsibleName(params.organization?.name, 'MI EMPRESA');
  const orgNit = params.organization?.nit || 'Por registrar';
  const orgSite = params.organization?.sites?.[0]?.name || 'Sede Principal';
  const orgCiiu = params.organization?.ciiu
    ? `CIIU ${params.organization.ciiu}${params.organization.economicActivity ? ' - ' + params.organization.economicActivity : ''}`
    : params.organization?.economicActivity || 'Actividad Económica General';
  const todayStr = new Date().toISOString().substring(0, 10);

  const primaryBg = params.primaryColorArgb || 'FF0F172A'; // Slate 900
  const accentBg = params.accentColorArgb || 'FF1E3A8A';   // Blue 900

  // Guardar referencia de la organización en la hoja para incrustar el logo automáticamente al descargar
  (ws as any).__orgForLogo = params.organization;

  // Fila 1: Sistema y Código Documental
  ws.mergeCells(`A1:${lastCol}1`);
  const r1 = ws.getCell('A1');
  r1.value = `${params.systemTitle || 'SISTEMA DE GESTIÓN DE LA SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)'}  —  CÓDIGO: ${params.documentCode}  |  VERSIÓN: ${params.version || '01'}`;
  r1.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  r1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: primaryBg } };
  r1.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(1).height = 28;

  // Fila 2: Título de la Matriz / Formato
  ws.mergeCells(`A2:${lastCol}2`);
  const r2 = ws.getCell('A2');
  r2.value = (params.documentTitle || '').toUpperCase();
  r2.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  r2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: accentBg } };
  r2.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(2).height = 24;

  // Fila 3: Datos de la Organización (alineado a la izquierda debajo del logo en la esquina superior izquierda)
  ws.mergeCells(`A3:${lastCol}3`);
  const r3 = ws.getCell('A3');
  r3.value = `  ${orgName.toUpperCase()} (NIT: ${orgNit})   |   SEDE: ${orgSite}   |   ACTIVIDAD ECONÓMICA: ${orgCiiu}`;
  r3.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
  r3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  r3.alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getRow(3).height = 20;

  // Fila 4: Fundamento Legal y Fecha de Corte
  ws.mergeCells(`A4:${lastCol}4`);
  const r4 = ws.getCell('A4');
  r4.value = `  FUNDAMENTO NORMATIVO: ${params.legalBasis}   |   FECHA DE EMISIÓN / CORTE: ${todayStr}   |   DOCUMENTO CONTROLADO SG-SST`;
  r4.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF334155' } };
  r4.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  r4.alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getRow(4).height = 18;

  // Fila 5: Separador
  ws.getRow(5).height = 8;
}

/**
 * Agrega el Bloque Oficial de Firmas y Aprobación al final de cualquier hoja de cálculo
 */
export function appendExcelSignatureBlock(
  ws: ExcelJS.Worksheet,
  startRow: number,
  totalCols: number,
  parties?: [ExcelSignatureParty, ExcelSignatureParty, ExcelSignatureParty]
): number {
  const effectiveParties = parties || buildStandardParties((ws as any).__orgForLogo);
  const safeTotalCols = Math.max(6, totalCols);
  const lastColLetter = colIndexToLetter(safeTotalCols);
  const todayStr = new Date().toISOString().substring(0, 10);

  // Bloque de Control de Cambios y Versiones
  const ccTitleRow = startRow + 1;
  ws.mergeCells(`A${ccTitleRow}:${lastColLetter}${ccTitleRow}`);
  const ccTitleCell = ws.getCell(`A${ccTitleRow}`);
  ccTitleCell.value = 'CONTROL DE CAMBIOS Y VERSIONES';
  ccTitleCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
  ccTitleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  ccTitleCell.alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getRow(ccTitleRow).height = 20;

  const ccInfoRow = startRow + 2;
  ws.mergeCells(`A${ccInfoRow}:${lastColLetter}${ccInfoRow}`);
  const ccInfoCell = ws.getCell(`A${ccInfoRow}`);
  ccInfoCell.value = `Versión: v001   |   Fecha: ${todayStr}   |   Responsable: ${effectiveParties[0].name} (${effectiveParties[0].position})   |   Descripción: Emisión oficial y control documental conforme al Decreto 1072 de 2015 y la Resolución 0312 de 2019.`;
  ccInfoCell.font = { name: 'Calibri', size: 8.5, bold: false, color: { argb: 'FF1E293B' } };
  ccInfoCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
  ccInfoCell.alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getRow(ccInfoRow).height = 20;

  // Título del bloque de firmas
  const titleRowIdx = startRow + 3;
  ws.mergeCells(`A${titleRowIdx}:${lastColLetter}${titleRowIdx}`);
  const titleCell = ws.getCell(`A${titleRowIdx}`);
  titleCell.value = 'CONTROL DE APROBACIÓN, VERIFICACIÓN Y FIRMAS DE RESPONSABILIDAD (DECRETO 1072 DE 2015 / RESOLUCIÓN 0312 DE 2019)';
  titleCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(titleRowIdx).height = 22;

  // Dividir las columnas en 3 bloques proporcionales
  const third1End = Math.max(2, Math.floor(safeTotalCols / 3));
  const third2Start = third1End + 1;
  const third2End = Math.max(third2Start + 1, Math.floor((safeTotalCols * 2) / 3));
  const third3Start = third2End + 1;
  const third3End = safeTotalCols;

  const ranges = [
    { startCol: 1, endCol: third1End, party: effectiveParties[0] },
    { startCol: third2Start, endCol: third2End, party: effectiveParties[1] },
    { startCol: third3Start, endCol: third3End, party: effectiveParties[2] }
  ];

  const headerRowIdx = titleRowIdx + 1;
  const blankSignRowIdx = titleRowIdx + 2;
  const lineRowIdx = titleRowIdx + 3;
  const detailsRowIdx = titleRowIdx + 4;

  ws.getRow(headerRowIdx).height = 20;
  ws.getRow(blankSignRowIdx).height = 42; // Espacio físico/digital amplio para firmar
  ws.getRow(lineRowIdx).height = 18;
  ws.getRow(detailsRowIdx).height = 38;

  ranges.forEach(({ startCol, endCol, party }) => {
    const cStart = colIndexToLetter(startCol);
    const cEnd = colIndexToLetter(endCol);

    // Sub-encabezado del rol
    ws.mergeCells(`${cStart}${headerRowIdx}:${cEnd}${headerRowIdx}`);
    const hCell = ws.getCell(`${cStart}${headerRowIdx}`);
    hCell.value = party.roleHeader;
    hCell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF1E293B' } };
    hCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    hCell.alignment = { horizontal: 'center', vertical: 'middle' };

    // Espacio en blanco para firma manuscrita o digital
    ws.mergeCells(`${cStart}${blankSignRowIdx}:${cEnd}${blankSignRowIdx}`);
    const sCell = ws.getCell(`${cStart}${blankSignRowIdx}`);
    sCell.value = '';
    sCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };

    // Línea de firma
    ws.mergeCells(`${cStart}${lineRowIdx}:${cEnd}${lineRowIdx}`);
    const lCell = ws.getCell(`${cStart}${lineRowIdx}`);
    lCell.value = '____________________________________________________';
    lCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF475569' } };
    lCell.alignment = { horizontal: 'center', vertical: 'bottom' };
    lCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };

    // Datos del firmante
    ws.mergeCells(`${cStart}${detailsRowIdx}:${cEnd}${detailsRowIdx}`);
    const dCell = ws.getCell(`${cStart}${detailsRowIdx}`);
    dCell.value = `${party.name}\n${party.position}${party.licenseOrDoc ? ' • ' + party.licenseOrDoc : ''}\n${party.statusLabel || 'Firma y Fecha: ____/____/________'}`;
    dCell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF0F172A' } };
    dCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    dCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };

    // Aplicar bordes limpios alrededor de cada caja de firma
    for (let r = headerRowIdx; r <= detailsRowIdx; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const cell = ws.getCell(r, c);
        cell.border = {
          top: r === headerRowIdx ? { style: 'thin', color: { argb: 'FF64748B' } } : undefined,
          bottom: r === detailsRowIdx ? { style: 'medium', color: { argb: 'FF0F172A' } } : undefined,
          left: c === startCol ? { style: 'thin', color: { argb: 'FF64748B' } } : undefined,
          right: c === endCol ? { style: 'thin', color: { argb: 'FF64748B' } } : undefined
        };
      }
    }
  });

  return detailsRowIdx;
}

/**
 * Convierte cualquier imagen (PNG, JPG, WebP, SVG o URL) a PNG base64 con fondo blanco limpio
 * y la incrusta en la esquina superior izquierda (encima del nombre de la organización en A3)
 * de las hojas del Workbook de ExcelJS.
 */
export async function embedOrganizationLogoInWorkbook(
  workbook: ExcelJS.Workbook,
  orgOverride?: { logoUrl?: string; nit?: string; name?: string }
): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const firstWsOrg = (workbook.worksheets[0] as any)?.__orgForLogo as
      | { logoUrl?: string; nit?: string; name?: string }
      | undefined;
    const org = orgOverride || firstWsOrg;
    const rawNit = org?.nit || '';
    const cleanNit = rawNit.replace(/[^0-9a-zA-Z]/g, '');
    const digitsOnly = rawNit.split('-')[0].replace(/\D+/g, '');
    const normalized9 = digitsOnly.length > 9 ? digitsOnly.slice(0, 9) : digitsOnly;
    const logoSrc =
      (org?.logoUrl && !org.logoUrl.includes('/logo-starking') ? org.logoUrl : '') ||
      (cleanNit ? localStorage.getItem(`agae_company_logo_${cleanNit}`) : null) ||
      (normalized9 ? localStorage.getItem(`agae_company_logo_${normalized9}`) : null) ||
      localStorage.getItem('agae_company_logo') ||
      org?.logoUrl ||
      '';
    if (!logoSrc) return;

    const pngBase64 = await new Promise<string | null>(resolve => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const h = 88;
          const ratio = img.naturalWidth / (img.naturalHeight || 1);
          const w = Math.max(40, Math.min(240, Math.round(h * ratio)));
          const pad = 10;
          const canvas = document.createElement('canvas');
          canvas.width = w + pad * 2;
          canvas.height = h + pad * 2;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, pad, pad, w, h);
          }
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = logoSrc;
    });

    if (!pngBase64) return;
    const imgId = workbook.addImage({
      base64: pngBase64,
      extension: 'png'
    });

    workbook.worksheets.forEach((ws, idx) => {
      if (idx === 0 || (ws as any).__orgForLogo) {
        ws.addImage(imgId, {
          tl: { col: 0.12, row: 0.1 } as any,
          ext: { width: 105, height: 46 }
        });
      }
    });
  } catch {
    // Continuar con la descarga aunque el logo no pueda procesarse
  }
}

/**
 * Descarga un Workbook de ExcelJS en el navegador
 */
export async function downloadWorkbookInBrowser(workbook: ExcelJS.Workbook, fileName: string): Promise<void> {
  await embedOrganizationLogoInWorkbook(workbook);
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.URL.revokeObjectURL(url);
}

// ============================================================================
// 1. EXPORTADOR DE MATRIZ DE REQUISITOS LEGALES (MT-SGSST-LEG-001)
// ============================================================================
export async function exportLegalMatrixExcel(params: {
  requirements: LegalRequirementItem[];
  topicLabels: Record<NormativeTopicCategory, string>;
  organization?: Organization;
  sstResponsible?: SstResponsibleProfile;
}): Promise<void> {
  const { requirements, topicLabels, organization, sstResponsible } = params;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AGAE SOLUTIONS - SG-SST';
  workbook.created = new Date();

  const ws = workbook.addWorksheet('Matriz Requisitos Legales', {
    views: [{ state: 'frozen', xSplit: 3, ySplit: 7 }],
    pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const totalCols = 18;
  applyInstitutionalExcelHeader(ws, {
    totalCols,
    documentTitle: 'Matriz de Identificación, Actualización y Evaluación de Requisitos Legales SG-SST',
    documentCode: 'MT-SGSST-LEG-001',
    version: 'V001',
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 Num. 2 y Art. 2.2.4.6.12 Num. 15 • Resolución 0312 de 2019 Estándar 2.4.1',
    organization,
    primaryColorArgb: 'FF0F172A',
    accentColorArgb: 'FF312E81' // Indigo 900
  });

  // Fila 6: Super-Headers
  const superHeaders = [
    { start: 'A', end: 'F', label: '1. IDENTIFICACIÓN DE LA NORMA OFICIAL', bg: 'FF1E293B' },
    { start: 'G', end: 'J', label: '2. DISPOSICIONES Y APLICABILIDAD', bg: 'FF3730A3' },
    { start: 'K', end: 'O', label: '3. EVALUACIÓN DE CUMPLIMIENTO Y EVIDENCIAS (FORMULADO)', bg: 'FF047857' },
    { start: 'P', end: 'R', label: '4. RESPONSABLE Y PERIODICIDAD DE REVISIÓN', bg: 'FF334155' }
  ];
  ws.getRow(6).height = 22;
  superHeaders.forEach(sh => {
    ws.mergeCells(`${sh.start}6:${sh.end}6`);
    const cell = ws.getCell(`${sh.start}6`);
    cell.value = sh.label;
    cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: sh.bg } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  // Fila 7: Encabezados de Columnas
  const colsDef = [
    { header: 'Código Interno', width: 14, align: 'center' },
    { header: 'Tipo de Norma', width: 16, align: 'center' },
    { header: 'Número', width: 12, align: 'center' },
    { header: 'Año', width: 9, align: 'center' },
    { header: 'Entidad Emisora Oficial', width: 26, align: 'left' },
    { header: 'Materia / Tema', width: 26, align: 'left' },
    { header: 'Artículos Aplicables', width: 18, align: 'center' },
    { header: 'Obligación Legal Específica', width: 42, align: 'left' },
    { header: 'Vigencia Jurídica', width: 18, align: 'center' },
    { header: 'Aplicabilidad', width: 16, align: 'center' },
    { header: 'Estado Cumplimiento', width: 20, align: 'center' },
    { header: '% Cumplimiento [Fórmula]', width: 16, align: 'center' },
    { header: 'Control Implementado / Requerido', width: 32, align: 'left' },
    { header: 'Evidencia Exigida', width: 30, align: 'left' },
    { header: 'Evidencia Constatada en Plataforma', width: 32, align: 'left' },
    { header: 'Responsable de Cumplimiento', width: 24, align: 'left' },
    { header: 'Última Evaluación', width: 15, align: 'center' },
    { header: 'Próxima Revisión', width: 15, align: 'center' }
  ];

  ws.getRow(7).height = 30;
  colsDef.forEach((col, i) => {
    const colIdx = i + 1;
    ws.getColumn(colIdx).width = col.width;
    const cell = ws.getCell(7, colIdx);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      bottom: { style: 'medium', color: { argb: 'FF1E293B' } },
      left: { style: 'thin', color: { argb: 'FF94A3B8' } },
      right: { style: 'thin', color: { argb: 'FF94A3B8' } }
    };
  });

  const startRow = 8;
  requirements.forEach((req, idx) => {
    const r = startRow + idx;
    const row = ws.getRow(r);
    row.height = 32;

    const pctResult =
      req.applicabilityStatus === 'NO_APLICA'
        ? 0
        : req.complianceStatus === 'CUMPLE'
        ? 1
        : req.complianceStatus === 'CUMPLE_PARCIAL'
        ? 0.5
        : 0;

    const values: Record<number, any> = {
      1: req.internalCode,
      2: req.normType,
      3: req.normNumber,
      4: Number(req.normYear) || req.normYear,
      5: req.issuingAuthority,
      6: topicLabels[req.topicCategory] || req.topicCategory,
      7: req.applicableArticles,
      8: req.specificLegalObligation,
      9: req.juridicalStatus,
      10: req.applicabilityStatus,
      11: req.complianceStatus,
      // Col 12 (L): Fórmula activa de % de cumplimiento según columna J (Aplicabilidad) y K (Estado Cumplimiento)
      12: {
        formula: `IF(J${r}="NO_APLICA",0,IF(K${r}="CUMPLE",1,IF(K${r}="CUMPLE_PARCIAL",0.5,0)))`,
        result: pctResult
      },
      13: req.requiredControlDescription || 'Por definir control',
      14: req.requiredEvidence || 'Registro documental SG-SST',
      15: req.existingEvidenceDescription || 'Pendiente adjuntar soporte',
      16: sanitizeExcelResponsibleName(req.responsibleRole, 'Responsable del SG-SST'),
      17: req.lastEvaluationDate || 'Sin evaluar',
      18: req.nextReviewDate || 'Trimestral'
    };

    for (let c = 1; c <= totalCols; c++) {
      const cell = ws.getCell(r, c);
      cell.value = values[c];
      cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF1E293B' } };
      cell.alignment = {
        horizontal: (colsDef[c - 1].align as any) || 'left',
        vertical: 'middle',
        wrapText: true
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' }
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };

      if (c === 1) {
        cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF312E81' } };
      }
      if (c === 11) {
        if (req.complianceStatus === 'CUMPLE') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
          cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF065F46' } };
        } else if (req.complianceStatus === 'CUMPLE_PARCIAL') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
          cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF92400E' } };
        } else if (req.complianceStatus === 'NO_CUMPLE') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
          cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF991B1B' } };
        }
      }
      if (c === 12) {
        cell.numFmt = '0%';
        cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF1E3A8A' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
      }
    }
  });

  const lastDataRow = Math.max(startRow, startRow + requirements.length - 1);

  // =========================================================================
  // BLOQUE DE VERIFICACIÓN Y RESUMEN CON FÓRMULAS DE EXCEL
  // =========================================================================
  const sumHeaderRow = lastDataRow + 2;
  ws.mergeCells(`A${sumHeaderRow}:R${sumHeaderRow}`);
  const shCell = ws.getCell(`A${sumHeaderRow}`);
  shCell.value = 'TABLERO DE VERIFICACIÓN Y CUMPLIMIENTO NORMATIVO (CÁLCULO AUTOMÁTICO CON FÓRMULAS EXCEL)';
  shCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  shCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
  shCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(sumHeaderRow).height = 22;

  const totalApplicable = requirements.filter(r => r.applicabilityStatus === 'APLICA').length;
  const totalCumple = requirements.filter(r => r.complianceStatus === 'CUMPLE').length;
  const totalParcial = requirements.filter(r => r.complianceStatus === 'CUMPLE_PARCIAL').length;
  const totalNoCumple = requirements.filter(r => r.complianceStatus === 'NO_CUMPLE').length;
  const totalPendiente = requirements.filter(r => r.complianceStatus === 'PENDIENTE_EVALUACION').length;
  const avgCompliance = totalApplicable > 0 ? (totalCumple + totalParcial * 0.5) / totalApplicable : 0;

  const kpiRow = sumHeaderRow + 1;
  ws.getRow(kpiRow).height = 24;

  const kpiBlocks = [
    { start: 'A', end: 'B', label: 'Total Normas Registradas', formula: `COUNTA(A${startRow}:A${lastDataRow})`, result: requirements.length, bg: 'FFF1F5F9', color: 'FF0F172A' },
    { start: 'C', end: 'D', label: 'Obligaciones Aplicables', formula: `COUNTIF(J${startRow}:J${lastDataRow},"APLICA")`, result: totalApplicable, bg: 'FFDBEAFE', color: 'FF1E40AF' },
    { start: 'E', end: 'F', label: 'Cumplen Totalmente', formula: `COUNTIF(K${startRow}:K${lastDataRow},"CUMPLE")`, result: totalCumple, bg: 'FFD1FAE5', color: 'FF065F46' },
    { start: 'G', end: 'H', label: 'Cumplen Parcialmente', formula: `COUNTIF(K${startRow}:K${lastDataRow},"CUMPLE_PARCIAL")`, result: totalParcial, bg: 'FFFEF3C7', color: 'FF92400E' },
    { start: 'I', end: 'J', label: 'No Cumplen (Brecha)', formula: `COUNTIF(K${startRow}:K${lastDataRow},"NO_CUMPLE")`, result: totalNoCumple, bg: 'FFFEE2E2', color: 'FF991B1B' },
    { start: 'K', end: 'L', label: 'Pendientes de Evaluar', formula: `COUNTIF(K${startRow}:K${lastDataRow},"PENDIENTE_EVALUACION")`, result: totalPendiente, bg: 'FFF1F5F9', color: 'FF475569' },
    { start: 'M', end: 'R', label: '% CUMPLIMIENTO LEGAL PONDERADO', formula: `AVERAGE(L${startRow}:L${lastDataRow})`, result: avgCompliance, bg: 'FFDCFCE7', color: 'FF166534', isPercent: true }
  ];

  const kpiValRow = kpiRow + 1;
  ws.getRow(kpiValRow).height = 26;

  kpiBlocks.forEach(b => {
    ws.mergeCells(`${b.start}${kpiRow}:${b.end}${kpiRow}`);
    const lbl = ws.getCell(`${b.start}${kpiRow}`);
    lbl.value = b.label;
    lbl.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: b.color } };
    lbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: b.bg } };
    lbl.alignment = { horizontal: 'center', vertical: 'middle' };

    ws.mergeCells(`${b.start}${kpiValRow}:${b.end}${kpiValRow}`);
    const val = ws.getCell(`${b.start}${kpiValRow}`);
    val.value = { formula: b.formula, result: b.result };
    if (b.isPercent) val.numFmt = '0.0%';
    val.font = { name: 'Calibri', size: 11, bold: true, color: { argb: b.color } };
    val.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: b.bg } };
    val.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  // Bloque de Firmas
  appendExcelSignatureBlock(
    ws,
    kpiValRow + 1,
    totalCols,
    buildStandardParties(organization, sstResponsible)
  );

  const safeOrg = (organization?.name || 'Empresa').replace(/[^a-zA-Z0-9]/g, '_');
  await downloadWorkbookInBrowser(
    workbook,
    `Matriz_Requisitos_Legales_${safeOrg}_${new Date().toISOString().substring(0, 10)}.xlsx`
  );
}

// ============================================================================
// 2. EXPORTADOR DE LISTADO MAESTRO DE DOCUMENTOS (FT-SGSST-GEN-003)
// ============================================================================
export async function exportMasterDocumentListExcel(params: {
  documents: ControlledDocument[];
  processMap: Map<string, string>;
  typeMap: Map<string, string>;
  organization?: Organization;
  sstResponsible?: SstResponsibleProfile;
}): Promise<void> {
  const { documents, processMap, typeMap, organization, sstResponsible } = params;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AGAE SOLUTIONS - SG-SST';
  workbook.created = new Date();

  const ws = workbook.addWorksheet('Listado Maestro Documental', {
    views: [{ state: 'frozen', xSplit: 2, ySplit: 7 }],
    pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const totalCols = 15;
  applyInstitutionalExcelHeader(ws, {
    totalCols,
    documentTitle: 'Listado Maestro de Documentos y Registros Controlados del SG-SST',
    documentCode: 'FT-SGSST-GEN-003',
    version: 'V001',
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.12 y Art. 2.2.4.6.13 (Conservación 20 Años) • Resolución 0312 de 2019 Estándar 2.2.1',
    organization,
    primaryColorArgb: 'FF0F172A',
    accentColorArgb: 'FF1E3A8A'
  });

  const superHeaders = [
    { start: 'A', end: 'F', label: '1. CODIFICACIÓN E IDENTIFICACIÓN DOCUMENTAL ESTRUCTURADA', bg: 'FF1E293B' },
    { start: 'G', end: 'J', label: '2. CONTROL DE VERSIONES Y VIGENCIA', bg: 'FF1D4ED8' },
    { start: 'K', end: 'O', label: '3. CUSTODIA, RETENCIÓN NORMATIVA Y TRAZABILIDAD', bg: 'FF047857' }
  ];
  ws.getRow(6).height = 22;
  superHeaders.forEach(sh => {
    ws.mergeCells(`${sh.start}6:${sh.end}6`);
    const cell = ws.getCell(`${sh.start}6`);
    cell.value = sh.label;
    cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: sh.bg } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  const colsDef = [
    { header: 'No.', width: 7, align: 'center' },
    { header: 'Código Documental', width: 20, align: 'center' },
    { header: 'Nombre del Documento / Formato / Procedimiento', width: 42, align: 'left' },
    { header: 'Tipo Documental', width: 20, align: 'center' },
    { header: 'Sistema', width: 12, align: 'center' },
    { header: 'Proceso Asociado', width: 24, align: 'left' },
    { header: 'Módulo / Estándar', width: 22, align: 'left' },
    { header: 'Versión', width: 10, align: 'center' },
    { header: 'Estado Documental', width: 18, align: 'center' },
    { header: 'Fecha Aprobación / Emisión', width: 16, align: 'center' },
    { header: 'Retención Mínima (Años)', width: 16, align: 'center' },
    { header: 'Regla 20 Años [Fórmula]', width: 20, align: 'center' },
    { header: 'Fundamento Legal de Retención', width: 32, align: 'left' },
    { header: 'Ubicación / Soporte', width: 24, align: 'left' },
    { header: 'Responsable de Custodia', width: 24, align: 'left' }
  ];

  ws.getRow(7).height = 28;
  colsDef.forEach((col, i) => {
    const colIdx = i + 1;
    ws.getColumn(colIdx).width = col.width;
    const cell = ws.getCell(7, colIdx);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
      left: { style: 'thin', color: { argb: 'FF94A3B8' } },
      right: { style: 'thin', color: { argb: 'FF94A3B8' } }
    };
  });

  const startRow = 8;
  documents.forEach((doc, idx) => {
    const r = startRow + idx;
    const row = ws.getRow(r);
    row.height = 26;

    const pCode = doc.processCode || doc.processId || 'GEN';
    const tCode = doc.typeCode || doc.documentTypeId || doc.code.split('-')[0] || 'FT';
    const resp = sanitizeExcelResponsibleName(
      doc.responsible || doc.responsibleRole,
      sstResponsible?.fullName || 'Responsable del SG-SST'
    );
    const retYears = Number(doc.retentionYears) || 20;

    const values: Record<number, any> = {
      1: idx + 1,
      2: doc.code,
      3: doc.title,
      4: `${tCode} - ${typeMap.get(tCode) || tCode}`,
      5: doc.system || 'SGSST',
      6: processMap.get(pCode) || pCode,
      7: doc.originModule || 'SG-SST',
      8: doc.currentVersion || 'V001',
      9: doc.status,
      10: doc.approvedDate || doc.approvedAt || doc.createdDate || new Date().toISOString().substring(0, 10),
      11: retYears,
      // Col 12 (L): Fórmula activa verificando si la retención cumple >= 20 años (Art. 2.2.4.6.13)
      12: {
        formula: `IF(K${r}>=20,"SÍ (Art. 2.2.4.6.13)","RETENCIÓN ESTÁNDAR")`,
        result: retYears >= 20 ? 'SÍ (Art. 2.2.4.6.13)' : 'RETENCIÓN ESTÁNDAR'
      },
      13: doc.retentionBasis || doc.retentionLegalBasis || 'Decreto 1072 de 2015 Art. 2.2.4.6.12',
      14: doc.physicalLocation || 'Repositorio Digital Central SG-SST',
      15: resp
    };

    for (let c = 1; c <= totalCols; c++) {
      const cell = ws.getCell(r, c);
      cell.value = values[c];
      cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF1E293B' } };
      cell.alignment = {
        horizontal: (colsDef[c - 1].align as any) || 'left',
        vertical: 'middle',
        wrapText: true
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' }
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };

      if (c === 2) {
        cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF1E3A8A' } };
      }
      if (c === 9) {
        if (doc.status === 'VIGENTE') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
          cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF065F46' } };
        } else {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
          cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF92400E' } };
        }
      }
    }
  });

  const lastDataRow = Math.max(startRow, startRow + documents.length - 1);

  // Bloque de Resumen Formulado
  const sumRow = lastDataRow + 2;
  ws.mergeCells(`A${sumRow}:O${sumRow}`);
  const sumTitle = ws.getCell(`A${sumRow}`);
  sumTitle.value = 'RESUMEN DE CONTROL DOCUMENTAL Y RETENCIÓN (FÓRMULAS ACTIVAS DE VERIFICACIÓN)';
  sumTitle.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  sumTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  sumTitle.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(sumRow).height = 22;

  const vigentesCount = documents.filter(d => d.status === 'VIGENTE').length;
  const elabCount = documents.filter(d => d.status !== 'VIGENTE').length;
  const ret20Count = documents.filter(d => (Number(d.retentionYears) || 0) >= 20).length;

  const kpiLblRow = sumRow + 1;
  const kpiValRow = sumRow + 2;
  ws.getRow(kpiLblRow).height = 20;
  ws.getRow(kpiValRow).height = 24;

  const blocks = [
    { start: 'A', end: 'C', label: 'Total Documentos en Listado Maestro', formula: `COUNTA(B${startRow}:B${lastDataRow})`, result: documents.length, bg: 'FFF1F5F9', color: 'FF0F172A' },
    { start: 'D', end: 'F', label: 'Documentos Vigentes', formula: `COUNTIF(I${startRow}:I${lastDataRow},"VIGENTE")`, result: vigentesCount, bg: 'FFD1FAE5', color: 'FF065F46' },
    { start: 'G', end: 'I', label: 'En Elaboración / Revisión', formula: `COUNTIF(I${startRow}:I${lastDataRow},"<>VIGENTE")`, result: elabCount, bg: 'FFFEF3C7', color: 'FF92400E' },
    { start: 'J', end: 'L', label: 'Conservación >= 20 Años (Art. 2.2.4.6.13)', formula: `COUNTIF(K${startRow}:K${lastDataRow},">=20")`, result: ret20Count, bg: 'FFDBEAFE', color: 'FF1E40AF' },
    { start: 'M', end: 'O', label: '% Cobertura Documental Vigente', formula: `IF(COUNTA(B${startRow}:B${lastDataRow})=0,0,COUNTIF(I${startRow}:I${lastDataRow},"VIGENTE")/COUNTA(B${startRow}:B${lastDataRow}))`, result: documents.length > 0 ? vigentesCount / documents.length : 0, bg: 'FFDCFCE7', color: 'FF166534', isPercent: true }
  ];

  blocks.forEach(b => {
    ws.mergeCells(`${b.start}${kpiLblRow}:${b.end}${kpiLblRow}`);
    const c1 = ws.getCell(`${b.start}${kpiLblRow}`);
    c1.value = b.label;
    c1.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: b.color } };
    c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: b.bg } };
    c1.alignment = { horizontal: 'center', vertical: 'middle' };

    ws.mergeCells(`${b.start}${kpiValRow}:${b.end}${kpiValRow}`);
    const c2 = ws.getCell(`${b.start}${kpiValRow}`);
    c2.value = { formula: b.formula, result: b.result };
    if (b.isPercent) c2.numFmt = '0.0%';
    c2.font = { name: 'Calibri', size: 11, bold: true, color: { argb: b.color } };
    c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: b.bg } };
    c2.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  appendExcelSignatureBlock(
    ws,
    kpiValRow + 1,
    totalCols,
    buildStandardParties(organization, sstResponsible)
  );

  const safeOrg = (organization?.name || 'Empresa').replace(/[^a-zA-Z0-9]/g, '_');
  await downloadWorkbookInBrowser(
    workbook,
    `Listado_Maestro_Documentos_${safeOrg}_${new Date().toISOString().substring(0, 10)}.xlsx`
  );
}

// ============================================================================
// 3. EXPORTADOR DE PLAN ANUAL DE TRABAJO Y CRONOGRAMA 12 MESES (PL-SGSST-PLA-001)
// ============================================================================
export async function exportAnnualWorkPlanExcel(params: {
  plan: AnnualWorkPlanDocument;
  organization?: Organization;
  sstResponsible?: SstResponsibleProfile;
}): Promise<void> {
  const { plan, organization, sstResponsible } = params;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AGAE SOLUTIONS - SG-SST';
  workbook.created = new Date();

  const ws = workbook.addWorksheet(`Plan Anual SST ${plan.year}`, {
    views: [{ state: 'frozen', xSplit: 3, ySplit: 7 }],
    pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const totalCols = 24;
  applyInstitutionalExcelHeader(ws, {
    totalCols,
    documentTitle: `Plan Anual de Trabajo del SG-SST con Cronograma Mensual, Responsables y Recursos — Vigencia ${plan.year}`,
    documentCode: 'PL-SGSST-PLA-001',
    version: plan.version || 'V001',
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 Num. 7, Art. 2.2.4.6.12 Num. 5 y Resolución 0312 de 2019 Estándar 2.1.4',
    organization,
    primaryColorArgb: 'FF0F172A',
    accentColorArgb: 'FF1D4ED8'
  });

  // Super-headers
  const superHeaders = [
    { start: 'A', end: 'I', label: '1. IDENTIFICACIÓN DE LA ACTIVIDAD, RESPONSABLE, PRESUPUESTO Y EVIDENCIA', bg: 'FF1E293B' },
    { start: 'J', end: 'U', label: `2. CRONOGRAMA MENSUAL DE EJECUCIÓN VIGENCIA ${plan.year} (PROG / EJEC / OK / VENC)`, bg: 'FF1D4ED8' },
    { start: 'V', end: 'X', label: '3. EVALUACIÓN DE CUMPLIMIENTO [FÓRMULAS]', bg: 'FF047857' }
  ];
  ws.getRow(6).height = 22;
  superHeaders.forEach(sh => {
    ws.mergeCells(`${sh.start}6:${sh.end}6`);
    const cell = ws.getCell(`${sh.start}6`);
    cell.value = sh.label;
    cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: sh.bg } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  const colsDef = [
    { header: 'Código', width: 12, align: 'center' },
    { header: 'Categoría / Proceso', width: 22, align: 'left' },
    { header: 'Actividad del Plan Anual de Trabajo', width: 38, align: 'left' },
    { header: 'Meta / Objetivo', width: 26, align: 'left' },
    { header: 'Fundamento Legal', width: 22, align: 'left' },
    { header: 'Responsable Asignado', width: 24, align: 'left' },
    { header: 'Presupuesto ($ COP)', width: 16, align: 'right' },
    { header: 'Módulo Vinculado', width: 20, align: 'left' },
    { header: 'Evidencia / Registro Esperado', width: 28, align: 'left' },
    { header: 'Ene', width: 6, align: 'center' },
    { header: 'Feb', width: 6, align: 'center' },
    { header: 'Mar', width: 6, align: 'center' },
    { header: 'Abr', width: 6, align: 'center' },
    { header: 'May', width: 6, align: 'center' },
    { header: 'Jun', width: 6, align: 'center' },
    { header: 'Jul', width: 6, align: 'center' },
    { header: 'Ago', width: 6, align: 'center' },
    { header: 'Sep', width: 6, align: 'center' },
    { header: 'Oct', width: 6, align: 'center' },
    { header: 'Nov', width: 6, align: 'center' },
    { header: 'Dic', width: 6, align: 'center' },
    { header: 'Prog. [Fórmula]', width: 11, align: 'center' },
    { header: 'Cumpl. [Fórmula]', width: 11, align: 'center' },
    { header: '% Avance [Fórmula]', width: 14, align: 'center' }
  ];

  ws.getRow(7).height = 28;
  colsDef.forEach((col, i) => {
    const colIdx = i + 1;
    ws.getColumn(colIdx).width = col.width;
    const cell = ws.getCell(7, colIdx);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
      left: { style: 'thin', color: { argb: 'FF94A3B8' } },
      right: { style: 'thin', color: { argb: 'FF94A3B8' } }
    };
  });

  const activeActivities = plan.activities.filter(a => a.isActive);
  const startRow = 8;

  activeActivities.forEach((act, idx) => {
    const r = startRow + idx;
    const row = ws.getRow(r);
    row.height = 28;

    const categoryInfo = ANNUAL_PLAN_CATEGORY_INFO[act.category];
    const progCount = act.monthlyOccurrences.length;
    const okCount = act.monthlyOccurrences.filter(
      o => o.status === 'CUMPLIDA_VERIFICADA' || o.status === 'EJECUTADA_PENDIENTE_VERIFICACION'
    ).length;
    const pctResult = progCount > 0 ? okCount / progCount : 0;

    const evidencesStr =
      act.monthlyOccurrences
        .filter(o => o.evidenceFileName)
        .map(o => `M${o.month}: ${o.evidenceFileName}`)
        .join('; ') || act.expectedEvidences || 'Acta / Registro SG-SST';

    const rowData: Record<number, any> = {
      1: act.code,
      2: categoryInfo?.shortLabel || act.category,
      3: act.title,
      4: act.objective || 'Cumplir el 100% de la programación anual',
      5: act.legalBasis || 'Decreto 1072 de 2015',
      6: sanitizeExcelResponsibleName(act.primaryResponsible, sstResponsible?.fullName || 'Responsable del SG-SST'),
      7: Number(act.resources?.financial || 0),
      8: act.linkedModule?.label || 'Gestión SG-SST',
      9: evidencesStr
    };

    for (let m = 1; m <= 12; m++) {
      const occ = act.monthlyOccurrences.find(o => o.month === m);
      const colIdx = 9 + m; // 10 (J) .. 21 (U)
      if (!occ) {
        rowData[colIdx] = null;
      } else if (occ.status === 'CUMPLIDA_VERIFICADA' || occ.status === 'EJECUTADA_PENDIENTE_VERIFICACION') {
        rowData[colIdx] = 'OK';
      } else if (occ.status === 'VENCIDA') {
        rowData[colIdx] = 'VENC';
      } else if (occ.status === 'EN_EJECUCION') {
        rowData[colIdx] = 'EJEC';
      } else if (occ.status === 'REPROGRAMADA') {
        rowData[colIdx] = 'REPR';
      } else {
        rowData[colIdx] = 'PROG';
      }
    }

    // Col 22 (V): Total meses programados (solo celdas con programación real, sin contar celdas vacías)
    rowData[22] = {
      formula: `COUNTIF(J${r}:U${r},"?*")`,
      result: progCount
    };
    // Col 23 (W): Total meses cumplidos con fórmula COUNTIF(J{r}:U{r},"OK")
    rowData[23] = {
      formula: `COUNTIF(J${r}:U${r},"OK")`,
      result: okCount
    };
    // Col 24 (X): % Cumplimiento = IF(V{r}=0,0,W{r}/V{r})
    rowData[24] = {
      formula: `IF(V${r}=0,0,W${r}/V${r})`,
      result: pctResult
    };

    for (let c = 1; c <= totalCols; c++) {
      const cell = ws.getCell(r, c);
      cell.value = rowData[c];
      cell.font = { name: 'Calibri', size: 8.5, color: { argb: 'FF1E293B' } };
      cell.alignment = {
        horizontal: (colsDef[c - 1].align as any) || 'left',
        vertical: 'middle',
        wrapText: c <= 9
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' }
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };

      if (c === 1) {
        cell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF1E3A8A' } };
      }
      if (c === 7) {
        cell.numFmt = '$#,##0';
      }
      if (c >= 10 && c <= 21) {
        const valStr = String(rowData[c] || '');
        if (valStr === 'OK') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
          cell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF065F46' } };
        } else if (valStr === 'VENC') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
          cell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF991B1B' } };
        } else if (valStr === 'PROG' || valStr === 'EJEC') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
          cell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF1E40AF' } };
        }
      }
      if (c === 24) {
        cell.numFmt = '0%';
        cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF065F46' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
      }
    }
  });

  const lastDataRow = Math.max(startRow, startRow + activeActivities.length - 1);

  // Fila de Totales y Fórmulas Globales del Plan Anual
  const totRow = lastDataRow + 1;
  ws.getRow(totRow).height = 26;
  ws.mergeCells(`A${totRow}:F${totRow}`);
  const totLbl = ws.getCell(`A${totRow}`);
  totLbl.value = `TOTALES CONSOLIDADOS DEL PLAN ANUAL (${activeActivities.length} ACTIVIDADES PROGRAMADAS)`;
  totLbl.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  totLbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  totLbl.alignment = { horizontal: 'right', vertical: 'middle' };

  const totalBudgetVal = activeActivities.reduce((acc, a) => acc + (Number(a.resources?.financial) || 0), 0);
  const totBudgetCell = ws.getCell(`G${totRow}`);
  totBudgetCell.value = { formula: `SUM(G${startRow}:G${lastDataRow})`, result: totalBudgetVal };
  totBudgetCell.numFmt = '$#,##0';
  totBudgetCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  totBudgetCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };

  ws.mergeCells(`H${totRow}:U${totRow}`);
  const midCell = ws.getCell(`H${totRow}`);
  midCell.value = 'Convenciones: PROG = Programada | EJEC = En Ejecución | OK = Cumplida y Verificada | VENC = Vencida';
  midCell.font = { name: 'Calibri', size: 8.5, italic: true, color: { argb: 'FFFFFFFF' } };
  midCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
  midCell.alignment = { horizontal: 'center', vertical: 'middle' };

  const totalProgEvents = activeActivities.reduce((s, a) => s + a.monthlyOccurrences.length, 0);
  const totalOkEvents = activeActivities.reduce(
    (s, a) => s + a.monthlyOccurrences.filter(o => o.status === 'CUMPLIDA_VERIFICADA' || o.status === 'EJECUTADA_PENDIENTE_VERIFICACION').length,
    0
  );

  const vCell = ws.getCell(`V${totRow}`);
  vCell.value = { formula: `SUM(V${startRow}:V${lastDataRow})`, result: totalProgEvents };
  vCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  vCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
  vCell.alignment = { horizontal: 'center', vertical: 'middle' };

  const wCell = ws.getCell(`W${totRow}`);
  wCell.value = { formula: `SUM(W${startRow}:W${lastDataRow})`, result: totalOkEvents };
  wCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  wCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF047857' } };
  wCell.alignment = { horizontal: 'center', vertical: 'middle' };

  const xCell = ws.getCell(`X${totRow}`);
  xCell.value = {
    formula: `IF(V${totRow}=0,0,W${totRow}/V${totRow})`,
    result: totalProgEvents > 0 ? totalOkEvents / totalProgEvents : 0
  };
  xCell.numFmt = '0.0%';
  xCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  xCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF065F46' } };
  xCell.alignment = { horizontal: 'center', vertical: 'middle' };

  // Bloque de Firmas Tripartitas
  appendExcelSignatureBlock(
    ws,
    totRow + 1,
    totalCols,
    buildStandardParties(organization, sstResponsible)
  );

  const safeOrg = (organization?.name || 'Empresa').replace(/[^a-zA-Z0-9]/g, '_');
  await downloadWorkbookInBrowser(
    workbook,
    `Plan_Anual_Trabajo_SGSST_${safeOrg}_${plan.year}.xlsx`
  );
}

// ============================================================================
// 4. EXPORTADOR DE MATRIZ DE PRESUPUESTO SG-SST (FT-SGSST-GEN-002)
// ============================================================================
export async function exportBudgetMatrixExcel(params: {
  items: SstBudgetItem[];
  budgetState: SstBudgetState;
  organization?: Organization;
  sstResponsible?: SstResponsibleProfile;
}): Promise<void> {
  const { items, budgetState, organization, sstResponsible } = params;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AGAE SOLUTIONS - SG-SST';
  workbook.created = new Date();

  const ws = workbook.addWorksheet(`Presupuesto SST ${budgetState.fiscalYear}`, {
    views: [{ state: 'frozen', xSplit: 3, ySplit: 7 }],
    pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const totalCols = 14;
  applyInstitutionalExcelHeader(ws, {
    totalCols,
    documentTitle: `Matriz de Asignación y Ejecución de Recursos Financieros del SG-SST — Vigencia ${budgetState.fiscalYear}`,
    documentCode: 'FT-SGSST-GEN-002',
    version: 'V001',
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 Num. 4 y Art. 2.2.4.6.17 Num. 2.2 • Resolución 0312 de 2019 Estándar 1.1.3',
    organization,
    primaryColorArgb: 'FF0F172A',
    accentColorArgb: 'FF047857'
  });

  const superHeaders = [
    { start: 'A', end: 'H', label: '1. IDENTIFICACIÓN DEL RUBRO, CONCEPTO TÉCNICO Y MARCO NORMATIVO', bg: 'FF1E293B' },
    { start: 'I', end: 'N', label: '2. CONTROL FINANCIERO Y EJECUCIÓN PRESUPUESTAL [FÓRMULAS ACTIVAS]', bg: 'FF047857' }
  ];
  ws.getRow(6).height = 22;
  superHeaders.forEach(sh => {
    ws.mergeCells(`${sh.start}6:${sh.end}6`);
    const cell = ws.getCell(`${sh.start}6`);
    cell.value = sh.label;
    cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: sh.bg } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  const colsDef = [
    { header: 'Ítem', width: 7, align: 'center' },
    { header: 'Sistema', width: 12, align: 'center' },
    { header: 'Categoría Presupuestal', width: 24, align: 'left' },
    { header: 'Concepto / Rubro de Inversión', width: 32, align: 'left' },
    { header: 'Descripción Técnica / Alcance', width: 34, align: 'left' },
    { header: 'Requisito Decreto 1072', width: 22, align: 'left' },
    { header: 'Periodo', width: 12, align: 'center' },
    { header: 'Responsable de Ejecución', width: 24, align: 'left' },
    { header: 'Presupuesto Asignado ($)', width: 18, align: 'right' },
    { header: 'Valor Comprometido ($)', width: 18, align: 'right' },
    { header: 'Valor Ejecutado ($)', width: 18, align: 'right' },
    { header: 'Saldo por Ejecutar [Fórmula]', width: 18, align: 'right' },
    { header: '% Ejecución [Fórmula]', width: 14, align: 'center' },
    { header: 'Estado del Rubro', width: 16, align: 'center' }
  ];

  ws.getRow(7).height = 28;
  colsDef.forEach((col, i) => {
    const colIdx = i + 1;
    ws.getColumn(colIdx).width = col.width;
    const cell = ws.getCell(7, colIdx);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
      left: { style: 'thin', color: { argb: 'FF94A3B8' } },
      right: { style: 'thin', color: { argb: 'FF94A3B8' } }
    };
  });

  const startRow = 8;
  items.forEach((item, idx) => {
    const r = startRow + idx;
    const row = ws.getRow(r);
    row.height = 26;

    const planned = Number(item.plannedAmount) || 0;
    const committed = Number(item.committedAmount) || 0;
    const executed = Number(item.executedAmount) || 0;

    const values: Record<number, any> = {
      1: idx + 1,
      2: item.system,
      3: item.category,
      4: item.concept,
      5: item.description,
      6: item.decreto1072Rel,
      7: item.quarter,
      8: sanitizeExcelResponsibleName(item.responsible, sstResponsible?.fullName || 'Responsable del SG-SST'),
      9: planned,
      10: committed,
      11: executed,
      12: { formula: `I${r}-K${r}`, result: planned - executed },
      13: { formula: `IF(I${r}=0,0,K${r}/I${r})`, result: planned > 0 ? executed / planned : 0 },
      14: item.status
    };

    for (let c = 1; c <= totalCols; c++) {
      const cell = ws.getCell(r, c);
      cell.value = values[c];
      cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF1E293B' } };
      cell.alignment = {
        horizontal: (colsDef[c - 1].align as any) || 'left',
        vertical: 'middle',
        wrapText: c >= 3 && c <= 6
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' }
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };

      if (c >= 9 && c <= 12) {
        cell.numFmt = '$#,##0';
      }
      if (c === 13) {
        cell.numFmt = '0.0%';
        cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF047857' } };
      }
    }
  });

  const lastDataRow = Math.max(startRow, startRow + items.length - 1);
  const totRow = lastDataRow + 1;
  ws.getRow(totRow).height = 26;

  ws.mergeCells(`A${totRow}:H${totRow}`);
  const totLbl = ws.getCell(`A${totRow}`);
  totLbl.value = `TOTAL CONSOLIDADO PRESUPUESTO SG-SST (${items.length} RUBROS)`;
  totLbl.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  totLbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  totLbl.alignment = { horizontal: 'right', vertical: 'middle' };

  const sumPlanned = items.reduce((s, i) => s + (Number(i.plannedAmount) || 0), 0);
  const sumCommitted = items.reduce((s, i) => s + (Number(i.committedAmount) || 0), 0);
  const sumExecuted = items.reduce((s, i) => s + (Number(i.executedAmount) || 0), 0);

  const cI = ws.getCell(`I${totRow}`);
  cI.value = { formula: `SUM(I${startRow}:I${lastDataRow})`, result: sumPlanned };
  cI.numFmt = '$#,##0';
  cI.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  cI.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };

  const cJ = ws.getCell(`J${totRow}`);
  cJ.value = { formula: `SUM(J${startRow}:J${lastDataRow})`, result: sumCommitted };
  cJ.numFmt = '$#,##0';
  cJ.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  cJ.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };

  const cK = ws.getCell(`K${totRow}`);
  cK.value = { formula: `SUM(K${startRow}:K${lastDataRow})`, result: sumExecuted };
  cK.numFmt = '$#,##0';
  cK.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  cK.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF047857' } };

  const cL = ws.getCell(`L${totRow}`);
  cL.value = { formula: `I${totRow}-K${totRow}`, result: sumPlanned - sumExecuted };
  cL.numFmt = '$#,##0';
  cL.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  cL.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };

  const cM = ws.getCell(`M${totRow}`);
  cM.value = { formula: `IF(I${totRow}=0,0,K${totRow}/I${totRow})`, result: sumPlanned > 0 ? sumExecuted / sumPlanned : 0 };
  cM.numFmt = '0.0%';
  cM.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  cM.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF065F46' } };
  cM.alignment = { horizontal: 'center', vertical: 'middle' };

  const cN = ws.getCell(`N${totRow}`);
  cN.value = budgetState.status;
  cN.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
  cN.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  cN.alignment = { horizontal: 'center', vertical: 'middle' };

  appendExcelSignatureBlock(
    ws,
    totRow + 1,
    totalCols,
    buildStandardParties(organization, sstResponsible)
  );

  const safeOrg = (organization?.name || 'Empresa').replace(/[^a-zA-Z0-9]/g, '_');
  await downloadWorkbookInBrowser(
    workbook,
    `Matriz_Presupuesto_SGSST_${safeOrg}_${budgetState.fiscalYear}.xlsx`
  );
}

// ============================================================================
// 5. EXPORTADOR DE BASE MAESTRA DE TRABAJADORES (FT-SGSST-TH-001)
// ============================================================================
export async function exportWorkersDirectoryExcel(params: {
  workers: MasterWorker[];
  organization?: Organization;
  sstResponsible?: SstResponsibleProfile;
}): Promise<void> {
  const { workers, organization, sstResponsible } = params;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AGAE SOLUTIONS - SG-SST';
  workbook.created = new Date();

  const ws = workbook.addWorksheet('Base Maestra Trabajadores', {
    views: [{ state: 'frozen', xSplit: 3, ySplit: 6 }],
    pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const totalCols = 13;
  applyInstitutionalExcelHeader(ws, {
    totalCols,
    documentTitle: 'Matriz Demográfica y Directorio Oficial de la Base Maestra de Trabajadores',
    documentCode: 'FT-SGSST-TH-001',
    version: 'V001',
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.12 • Resolución 0312 de 2019 Estándar 3.1.1 (Perfil Sociodemográfico)',
    organization,
    primaryColorArgb: 'FF0F172A',
    accentColorArgb: 'FF065F46'
  });

  const colsDef = [
    { header: 'No.', width: 7, align: 'center' },
    { header: 'Tipo Doc', width: 10, align: 'center' },
    { header: 'Número Documento', width: 16, align: 'center' },
    { header: 'Nombres', width: 22, align: 'left' },
    { header: 'Apellidos', width: 22, align: 'left' },
    { header: 'Cargo / Puesto', width: 24, align: 'left' },
    { header: 'Área / Proceso', width: 22, align: 'left' },
    { header: 'Sede / Centro de Trabajo', width: 22, align: 'left' },
    { header: 'Rol en SG-SST', width: 24, align: 'left' },
    { header: 'Estado Laboral', width: 14, align: 'center' },
    { header: 'Fecha Ingreso', width: 14, align: 'center' },
    { header: 'Correo Electrónico', width: 26, align: 'left' },
    { header: 'Teléfono', width: 16, align: 'center' }
  ];

  ws.getRow(6).height = 26;
  colsDef.forEach((col, i) => {
    const colIdx = i + 1;
    ws.getColumn(colIdx).width = col.width;
    const cell = ws.getCell(6, colIdx);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });

  const startRow = 7;
  workers.forEach((w, idx) => {
    const r = startRow + idx;
    const row = ws.getRow(r);
    row.height = 22;

    const values: Record<number, any> = {
      1: idx + 1,
      2: w.docType || 'CC',
      3: w.docNumber,
      4: w.firstName,
      5: w.lastName,
      6: w.position,
      7: w.area,
      8: w.siteName || 'Sede Principal',
      9: w.sstRoleTitle || w.sstRoleCategory || 'Trabajador Operativo',
      10: w.status || 'ACTIVO',
      11: w.hireDate || '',
      12: w.email || '',
      13: w.phone || ''
    };

    for (let c = 1; c <= totalCols; c++) {
      const cell = ws.getCell(r, c);
      cell.value = values[c];
      cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF1E293B' } };
      cell.alignment = { horizontal: (colsDef[c - 1].align as any) || 'left', vertical: 'middle' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };
    }
  });

  const lastDataRow = Math.max(startRow, startRow + workers.length - 1);
  const sumRow = lastDataRow + 1;
  ws.getRow(sumRow).height = 24;
  ws.mergeCells(`A${sumRow}:I${sumRow}`);
  const sumCell = ws.getCell(`A${sumRow}`);
  sumCell.value = 'TOTAL TRABAJADORES EN BASE MAESTRA [FÓRMULA COUNTA]:';
  sumCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  sumCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  sumCell.alignment = { horizontal: 'right', vertical: 'middle' };

  const countCell = ws.getCell(`J${sumRow}`);
  countCell.value = { formula: `COUNTA(C${startRow}:C${lastDataRow})`, result: workers.length };
  countCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  countCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF047857' } };
  countCell.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(`K${sumRow}:M${sumRow}`);
  const activeCount = workers.filter(w => w.status === 'ACTIVO').length;
  const actCell = ws.getCell(`K${sumRow}`);
  actCell.value = { formula: `COUNTIF(J${startRow}:J${lastDataRow},"ACTIVO")`, result: activeCount };
  actCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF065F46' } };
  actCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
  actCell.alignment = { horizontal: 'center', vertical: 'middle' };

  appendExcelSignatureBlock(
    ws,
    sumRow + 1,
    totalCols,
    buildStandardParties(organization, sstResponsible)
  );

  const safeOrg = (organization?.name || 'Empresa').replace(/[^a-zA-Z0-9]/g, '_');
  await downloadWorkbookInBrowser(
    workbook,
    `Base_Maestra_Trabajadores_${safeOrg}_${new Date().toISOString().substring(0, 10)}.xlsx`
  );
}

// ============================================================================
// 6. EXPORTADOR DE PLANILLA DE ASISTENCIA Y EVALUACIÓN (FT-SGSST-CAP-002)
// ============================================================================
export async function exportTrainingAttendanceExcel(params: {
  activity: TrainingPlanActivity;
  workers: MasterWorker[];
  organization?: Organization;
  sstResponsible?: SstResponsibleProfile;
}): Promise<void> {
  const { activity, workers, organization, sstResponsible } = params;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AGAE SOLUTIONS - SG-SST';
  workbook.created = new Date();

  const ws = workbook.addWorksheet('Planilla Asistencia SST', {
    pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const totalCols = 9;
  applyInstitutionalExcelHeader(ws, {
    totalCols,
    documentTitle: `Registro de Asistencia y Evaluación de Capacitación: ${activity.code} — ${activity.topic}`,
    documentCode: 'FT-SGSST-CAP-002',
    version: 'V001',
    legalBasis: `Decreto 1072 de 2015 Art. 2.2.4.6.11 • Res. 0312 de 2019 Estándar 1.2.1 | Fecha: ${activity.actualDate || activity.scheduledDate} | Facilitador: ${activity.facilitator}`,
    organization,
    primaryColorArgb: 'FF0F172A',
    accentColorArgb: 'FF1E3A8A'
  });

  const colsDef = [
    { header: 'No.', width: 7, align: 'center' },
    { header: 'Tipo Doc', width: 10, align: 'center' },
    { header: 'Número Documento', width: 18, align: 'center' },
    { header: 'Nombres y Apellidos del Trabajador', width: 34, align: 'left' },
    { header: 'Cargo / Puesto', width: 24, align: 'left' },
    { header: 'Área / Proceso', width: 22, align: 'left' },
    { header: 'Asistió (SÍ/NO)', width: 14, align: 'center' },
    { header: 'Calificación (0-100)', width: 16, align: 'center' },
    { header: 'Firma del Asistente / Estado [Fórmula]', width: 28, align: 'center' }
  ];

  ws.getRow(6).height = 26;
  colsDef.forEach((col, i) => {
    const colIdx = i + 1;
    ws.getColumn(colIdx).width = col.width;
    const cell = ws.getCell(6, colIdx);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });

  const startRow = 7;
  const totalRows = Math.max(workers.length, 5);
  for (let idx = 0; idx < totalRows; idx++) {
    const w = workers[idx];
    const r = startRow + idx;
    const row = ws.getRow(r);
    row.height = 24;

    const values: Record<number, any> = {
      1: idx + 1,
      2: w?.docType || 'CC',
      3: w?.docNumber || '',
      4: w ? `${w.firstName} ${w.lastName}` : '',
      5: w?.position || '',
      6: w?.area || '',
      7: w ? 'SÍ' : '',
      8: w ? 100 : '',
      9: {
        formula: `IF(H${r}="","___________________________",IF(H${r}>=70,"APROBADO ("&H${r}&"%)","REPROBADO"))`,
        result: w ? 'APROBADO (100%)' : '___________________________'
      }
    };

    for (let c = 1; c <= totalCols; c++) {
      const cell = ws.getCell(r, c);
      cell.value = values[c];
      cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF1E293B' } };
      cell.alignment = { horizontal: (colsDef[c - 1].align as any) || 'left', vertical: 'middle' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
      };
    }
  }

  const lastDataRow = startRow + totalRows - 1;
  const sumRow = lastDataRow + 1;
  ws.getRow(sumRow).height = 24;
  ws.mergeCells(`A${sumRow}:F${sumRow}`);
  const lbl = ws.getCell(`A${sumRow}`);
  lbl.value = 'TOTAL ASISTENTES Y PROMEDIO DE CALIFICACIÓN [FÓRMULAS ACTIVAS]:';
  lbl.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  lbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  lbl.alignment = { horizontal: 'right', vertical: 'middle' };

  const cG = ws.getCell(`G${sumRow}`);
  cG.value = { formula: `COUNTIF(G${startRow}:G${lastDataRow},"SÍ")`, result: workers.length };
  cG.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  cG.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
  cG.alignment = { horizontal: 'center', vertical: 'middle' };

  const cH = ws.getCell(`H${sumRow}`);
  cH.value = { formula: `IFERROR(AVERAGE(H${startRow}:H${lastDataRow}),0)`, result: workers.length > 0 ? 100 : 0 };
  cH.numFmt = '0.0';
  cH.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  cH.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF047857' } };
  cH.alignment = { horizontal: 'center', vertical: 'middle' };

  const cI = ws.getCell(`I${sumRow}`);
  cI.value = { formula: `COUNTIF(I${startRow}:I${lastDataRow},"APROBADO*")`, result: workers.length };
  cI.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF065F46' } };
  cI.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
  cI.alignment = { horizontal: 'center', vertical: 'middle' };

  appendExcelSignatureBlock(
    ws,
    sumRow + 1,
    totalCols,
    buildStandardParties(organization, sstResponsible)
  );

  await downloadWorkbookInBrowser(
    workbook,
    `Planilla_Asistencia_${activity.code}_${activity.scheduledDate}.xlsx`
  );
}

// ============================================================================
// 7. EXPORTADOR DE RESULTADOS AULA VIRTUAL Y COBERTURA (FT-SGSST-CAP-003)
// ============================================================================
export async function exportVirtualAssessmentExcel(params: {
  activity: TrainingPlanActivity;
  workerRows: Array<{
    worker: MasterWorker;
    hasCompleted: boolean;
    score?: number;
    isApproved?: boolean;
    certCode?: string;
    completedDate?: string;
  }>;
  organization?: Organization;
  sstResponsible?: SstResponsibleProfile;
}): Promise<void> {
  const { activity, workerRows, organization, sstResponsible } = params;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AGAE SOLUTIONS - SG-SST';
  workbook.created = new Date();

  const ws = workbook.addWorksheet('Resultados Aula Virtual', {
    pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const totalCols = 11;
  applyInstitutionalExcelHeader(ws, {
    totalCols,
    documentTitle: `Matriz de Resultados de Evaluación y Cobertura Aula Virtual: ${activity.code} — ${activity.topic}`,
    documentCode: 'FT-SGSST-CAP-003',
    version: 'V001',
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.11 • Resolución 0312 de 2019 Estándar 1.2.1 y 1.2.2',
    organization,
    primaryColorArgb: 'FF0F172A',
    accentColorArgb: 'FF312E81'
  });

  const colsDef = [
    { header: 'No.', width: 7, align: 'center' },
    { header: 'Tipo Doc', width: 10, align: 'center' },
    { header: 'Documento', width: 16, align: 'center' },
    { header: 'Nombres y Apellidos', width: 32, align: 'left' },
    { header: 'Cargo / Puesto', width: 24, align: 'left' },
    { header: 'Área / Proceso', width: 22, align: 'left' },
    { header: 'Realizó Curso', width: 14, align: 'center' },
    { header: 'Calificación (%)', width: 16, align: 'center' },
    { header: 'Estado Evaluación [Fórmula]', width: 20, align: 'center' },
    { header: 'Código Certificado', width: 22, align: 'center' },
    { header: 'Fecha Realización', width: 16, align: 'center' }
  ];

  ws.getRow(6).height = 26;
  colsDef.forEach((col, i) => {
    const colIdx = i + 1;
    ws.getColumn(colIdx).width = col.width;
    const cell = ws.getCell(6, colIdx);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });

  const startRow = 7;
  workerRows.forEach((rItem, idx) => {
    const r = startRow + idx;
    const row = ws.getRow(r);
    row.height = 22;

    const scoreNum = rItem.score !== undefined ? Number(rItem.score) : '';
    const stateResult = !rItem.hasCompleted ? 'PENDIENTE' : (Number(rItem.score) >= 70 ? 'APROBÓ' : 'NO APROBÓ');

    const values: Record<number, any> = {
      1: idx + 1,
      2: rItem.worker.docType || 'CC',
      3: rItem.worker.docNumber,
      4: `${rItem.worker.firstName} ${rItem.worker.lastName}`,
      5: rItem.worker.position,
      6: rItem.worker.area,
      7: rItem.hasCompleted ? 'SÍ' : 'NO',
      8: scoreNum,
      9: {
        formula: `IF(G${r}="NO","PENDIENTE",IF(H${r}>=70,"APROBÓ","NO APROBÓ"))`,
        result: stateResult
      },
      10: rItem.certCode || 'Sin certificado',
      11: rItem.completedDate || 'Pendiente'
    };

    for (let c = 1; c <= totalCols; c++) {
      const cell = ws.getCell(r, c);
      cell.value = values[c];
      cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF1E293B' } };
      cell.alignment = { horizontal: (colsDef[c - 1].align as any) || 'left', vertical: 'middle' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };
    }
  });

  const lastDataRow = Math.max(startRow, startRow + workerRows.length - 1);
  const sumRow = lastDataRow + 1;
  ws.getRow(sumRow).height = 24;
  ws.mergeCells(`A${sumRow}:F${sumRow}`);
  const sumLbl = ws.getCell(`A${sumRow}`);
  sumLbl.value = 'RESUMEN DE COBERTURA Y PROMEDIO DE CALIFICACIÓN [FÓRMULAS ACTIVAS]:';
  sumLbl.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  sumLbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  sumLbl.alignment = { horizontal: 'right', vertical: 'middle' };

  const completedCount = workerRows.filter(w => w.hasCompleted).length;
  const cG = ws.getCell(`G${sumRow}`);
  cG.value = { formula: `COUNTIF(G${startRow}:G${lastDataRow},"SÍ")`, result: completedCount };
  cG.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  cG.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
  cG.alignment = { horizontal: 'center', vertical: 'middle' };

  const validScores = workerRows.filter(w => w.hasCompleted && w.score !== undefined).map(w => w.score!);
  const avgScore = validScores.length > 0 ? validScores.reduce((a, b) => a + b, 0) / validScores.length : 0;
  const cH = ws.getCell(`H${sumRow}`);
  cH.value = { formula: `IFERROR(AVERAGE(H${startRow}:H${lastDataRow}),0)`, result: avgScore };
  cH.numFmt = '0.0';
  cH.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  cH.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF047857' } };
  cH.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(`I${sumRow}:K${sumRow}`);
  const cI = ws.getCell(`I${sumRow}`);
  cI.value = {
    formula: `IF(COUNTA(C${startRow}:C${lastDataRow})=0,0,COUNTIF(G${startRow}:G${lastDataRow},"SÍ")/COUNTA(C${startRow}:C${lastDataRow}))`,
    result: workerRows.length > 0 ? completedCount / workerRows.length : 0
  };
  cI.numFmt = '0.0%';
  cI.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF065F46' } };
  cI.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
  cI.alignment = { horizontal: 'center', vertical: 'middle' };

  appendExcelSignatureBlock(
    ws,
    sumRow + 1,
    totalCols,
    buildStandardParties(organization, sstResponsible)
  );

  await downloadWorkbookInBrowser(
    workbook,
    `Reporte_Aula_Virtual_${activity.code}_${new Date().toISOString().substring(0, 10)}.xlsx`
  );
}

// ============================================================================
// 8. EXPORTADOR DE MATRIZ DE VERIFICACIÓN DESDE DASHBOARD (FT-SGSST-VER-001)
// ============================================================================
export async function exportDashboardDetailExcel(params: {
  title: string;
  records: Array<{
    code: string;
    title: string;
    origin: string;
    siteOrArea: string;
    date: string;
    severity: string;
    status: string;
    linkedAcpmCode?: string;
    dueDate?: string;
    responsible: string;
    legalRef?: string;
  }>;
  organization?: Organization;
  sstResponsible?: SstResponsibleProfile;
}): Promise<void> {
  const { title, records, organization, sstResponsible } = params;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AGAE SOLUTIONS - SG-SST';
  workbook.created = new Date();

  const ws = workbook.addWorksheet('Verificación Dashboard', {
    views: [{ state: 'frozen', xSplit: 2, ySplit: 6 }],
    pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const totalCols = 11;
  applyInstitutionalExcelHeader(ws, {
    totalCols,
    documentTitle: `Matriz de Verificación Ejecutiva: ${title}`,
    documentCode: 'FT-SGSST-VER-001',
    version: 'V001',
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.29 y 2.2.4.6.31 • Resolución 0312 de 2019',
    organization,
    primaryColorArgb: 'FF0F172A',
    accentColorArgb: 'FF1E3A8A'
  });

  const colsDef = [
    { header: 'Código', width: 15, align: 'center' },
    { header: 'Hallazgo / Requisito / Actividad', width: 38, align: 'left' },
    { header: 'Módulo de Origen', width: 22, align: 'left' },
    { header: 'Sede / Área', width: 22, align: 'left' },
    { header: 'Fecha Registro', width: 14, align: 'center' },
    { header: 'Criticidad', width: 14, align: 'center' },
    { header: 'Estado Actual', width: 18, align: 'center' },
    { header: 'Acción ACPM', width: 16, align: 'center' },
    { header: 'Fecha Límite', width: 14, align: 'center' },
    { header: 'Responsable Asignado', width: 24, align: 'left' },
    { header: 'Criterio Legal', width: 28, align: 'left' }
  ];

  ws.getRow(6).height = 26;
  colsDef.forEach((col, i) => {
    const colIdx = i + 1;
    ws.getColumn(colIdx).width = col.width;
    const cell = ws.getCell(6, colIdx);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });

  const startRow = 7;
  records.forEach((rec, idx) => {
    const r = startRow + idx;
    const row = ws.getRow(r);
    row.height = 24;

    const values: Record<number, any> = {
      1: rec.code,
      2: rec.title,
      3: rec.origin,
      4: rec.siteOrArea,
      5: rec.date,
      6: rec.severity,
      7: rec.status,
      8: rec.linkedAcpmCode || 'N/A',
      9: rec.dueDate || 'N/A',
      10: sanitizeExcelResponsibleName(rec.responsible, sstResponsible?.fullName || 'Responsable del SG-SST'),
      11: rec.legalRef || 'Decreto 1072 de 2015'
    };

    for (let c = 1; c <= totalCols; c++) {
      const cell = ws.getCell(r, c);
      cell.value = values[c];
      cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF1E293B' } };
      cell.alignment = { horizontal: (colsDef[c - 1].align as any) || 'left', vertical: 'middle', wrapText: true };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };
    }
  });

  const lastDataRow = Math.max(startRow, startRow + records.length - 1);
  const sumRow = lastDataRow + 1;
  ws.getRow(sumRow).height = 24;
  ws.mergeCells(`A${sumRow}:F${sumRow}`);
  const sumLbl = ws.getCell(`A${sumRow}`);
  sumLbl.value = 'TOTAL REGISTROS AUDITADOS EN ESTE REPORTE [FÓRMULA COUNTA]:';
  sumLbl.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  sumLbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  sumLbl.alignment = { horizontal: 'right', vertical: 'middle' };

  ws.mergeCells(`G${sumRow}:K${sumRow}`);
  const cntCell = ws.getCell(`G${sumRow}`);
  cntCell.value = { formula: `COUNTA(A${startRow}:A${lastDataRow})`, result: records.length };
  cntCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  cntCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
  cntCell.alignment = { horizontal: 'center', vertical: 'middle' };

  appendExcelSignatureBlock(
    ws,
    sumRow + 1,
    totalCols,
    buildStandardParties(organization, sstResponsible)
  );

  const safeOrg = (organization?.name || 'Empresa').replace(/[^a-zA-Z0-9]/g, '_');
  await downloadWorkbookInBrowser(
    workbook,
    `Reporte_Verificacion_${safeOrg}_${new Date().toISOString().substring(0, 10)}.xlsx`
  );
}

// ============================================================================
// 8. EXPORTADOR DE MATRIZ DE AMENAZAS Y VULNERABILIDAD (DIAMANTE DE RIESGO)
// ============================================================================

export async function exportVulnerabilityMatrixToExcel(params: {
  vulnerabilityMatrix: ThreatVulnerabilityMatrixItem[];
  threats?: ThreatIdentificationItem[];
  pons?: EmergencyOperationProcedure[];
  vulnerabilityDimensions?: VulnerabilityDimensionScore[];
  organization?: Organization;
  sstResponsible?: SstResponsibleProfile;
}): Promise<void> {
  const {
    vulnerabilityMatrix,
    threats = [],
    pons = [],
    vulnerabilityDimensions = [],
    organization,
    sstResponsible
  } = params;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AGAE Integral 360+';
  workbook.created = new Date();

  const ws = workbook.addWorksheet('Matriz Diamante de Riesgo', {
    views: [{ state: 'frozen', ySplit: 6 }]
  });
  (ws as any).__orgForLogo = organization;

  const totalCols = 14;
  applyInstitutionalExcelHeader(ws, {
    totalCols,
    systemTitle: 'SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST) • ESTÁNDAR 5.1.1',
    documentTitle: 'MATRIZ DE IDENTIFICACIÓN DE AMENAZAS Y EVALUACIÓN DE VULNERABILIDAD (DIAMANTE DE RIESGO)',
    documentCode: 'MT-SGSST-EME-001',
    version: 'v001',
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 1-4 • Ley 1523 de 2012 • Res. 0312 de 2019 Est. 5.1.1',
    organization,
    primaryColorArgb: 'FF881337',
    accentColorArgb: 'FFE11D48'
  });

  ws.columns = [
    { width: 14 }, // A: Código
    { width: 28 }, // B: Amenaza
    { width: 15 }, // C: Origen
    { width: 13 }, // D: Ámbito
    { width: 34 }, // E: Descripción / Antecedentes
    { width: 16 }, // F: Calificación Amenaza
    { width: 16 }, // G: Personas
    { width: 16 }, // H: Recursos
    { width: 18 }, // I: Sistemas y Procesos
    { width: 13 }, // J: Conteo Rojos
    { width: 14 }, // K: Conteo Amarillos
    { width: 13 }, // L: Conteo Verdes
    { width: 16 }, // M: Nivel de Riesgo
    { width: 38 }  // N: Acción Requerida / PON
  ];

  const headers = [
    'CÓDIGO',
    'AMENAZA / ESCENARIO',
    'ORIGEN',
    'ÁMBITO',
    'DESCRIPCIÓN Y PRECEDENTES',
    'AMENAZA (FRECUENCIA)',
    'VULN. PERSONAS',
    'VULN. RECURSOS',
    'VULN. SISTEMAS',
    'ROJOS [FÓRMULA]',
    'AMARILLOS [FÓRMULA]',
    'VERDES [FÓRMULA]',
    'NIVEL RIESGO [FÓRMULA]',
    'ACCIÓN REQUERIDA / PON VINCULADO'
  ];

  const headerRowIdx = 6;
  const hRow = ws.getRow(headerRowIdx);
  hRow.height = 30;
  headers.forEach((h, i) => {
    const cell = hRow.getCell(i + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF334155' } },
      bottom: { style: 'medium', color: { argb: 'FF334155' } },
      left: { style: 'thin', color: { argb: 'FF334155' } },
      right: { style: 'thin', color: { argb: 'FF334155' } }
    };
  });

  const colorStyleForDiamond = (val: string) => {
    const v = (val || '').toUpperCase();
    if (v.includes('MALO') || v.includes('INMINENTE') || v === 'ALTO') {
      return {
        fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFFEE2E2' } },
        font: { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF991B1B' } }
      };
    }
    if (v.includes('REGULAR') || v.includes('PROBABLE') || v === 'MEDIO') {
      return {
        fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFFEF3C7' } },
        font: { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF92400E' } }
      };
    }
    return {
      fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFD1FAE5' } },
      font: { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF065F46' } }
    };
  };

  const formatVulnLabel = (c: string) => {
    if (c === 'VERDE_BUENO') return 'BUENO (Verde)';
    if (c === 'AMARILLO_REGULAR') return 'REGULAR (Amarillo)';
    if (c === 'ROJO_MALO') return 'MALO (Rojo)';
    return c;
  };

  const startRow = 7;
  vulnerabilityMatrix.forEach((item, idx) => {
    const r = startRow + idx;
    const row = ws.getRow(r);
    row.height = 34;

    const matchingThreat = threats.find(t => t.code === item.threatCode);
    const matchingPon = pons.find(
      p => p.threatRef.includes(item.threatCode) || p.threatRef.includes(item.threatName)
    );

    const vulnP = formatVulnLabel(item.vulnerabilityPeople);
    const vulnR = formatVulnLabel(item.vulnerabilityResources);
    const vulnS = formatVulnLabel(item.vulnerabilitySystems);

    // Calcular resultados esperados para cachear en las fórmulas de Excel
    const fourRomboValues = [item.threatRating, vulnP, vulnR, vulnS];
    const redCount = fourRomboValues.filter(v => v.includes('INMINENTE') || v.includes('MALO')).length;
    const yellowCount = fourRomboValues.filter(v => v.includes('PROBABLE') || v.includes('REGULAR')).length;
    const greenCount = fourRomboValues.filter(v => v.includes('POSIBLE') || v.includes('BUENO')).length;
    const computedRisk =
      redCount >= 3 || (redCount >= 1 && yellowCount >= 2)
        ? 'ALTO'
        : redCount >= 1 || yellowCount >= 3
        ? 'MEDIO'
        : 'BAJO';

    row.getCell(1).value = item.threatCode;
    row.getCell(2).value = item.threatName;
    row.getCell(3).value = item.threatOrigin;
    row.getCell(4).value = matchingThreat?.internalOrExternal || 'MIXTO';
    row.getCell(5).value = matchingThreat
      ? `${matchingThreat.description}${matchingThreat.historicalPrecedents ? ' | Precedentes: ' + matchingThreat.historicalPrecedents : ''}`
      : 'Amenaza identificada en evaluación de emergencias';
    row.getCell(6).value = item.threatRating;
    row.getCell(7).value = vulnP;
    row.getCell(8).value = vulnR;
    row.getCell(9).value = vulnS;

    // Fórmulas nativas de Excel para conteo de rombos y cálculo automático del Nivel de Riesgo
    row.getCell(10).value = {
      formula: `COUNTIF(F${r}:I${r},"*INMINENTE*")+COUNTIF(F${r}:I${r},"*MALO*")`,
      result: redCount
    };
    row.getCell(11).value = {
      formula: `COUNTIF(F${r}:I${r},"*PROBABLE*")+COUNTIF(F${r}:I${r},"*REGULAR*")`,
      result: yellowCount
    };
    row.getCell(12).value = {
      formula: `COUNTIF(F${r}:I${r},"*POSIBLE*")+COUNTIF(F${r}:I${r},"*BUENO*")`,
      result: greenCount
    };
    row.getCell(13).value = {
      formula: `IF(OR(J${r}>=3,AND(J${r}>=1,K${r}>=2)),"ALTO",IF(OR(J${r}>=1,K${r}>=3),"MEDIO","BAJO"))`,
      result: computedRisk
    };
    row.getCell(14).value = matchingPon
      ? `${matchingPon.code} (${matchingPon.title}) — ${item.requiredActionSummary}`
      : item.requiredActionSummary;

    // Estilos base y bordes
    for (let c = 1; c <= totalCols; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF1E293B' } };
      cell.alignment = {
        horizontal: c === 2 || c === 5 || c === 14 ? 'left' : 'center',
        vertical: 'middle',
        wrapText: true
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };
    }

    row.getCell(1).font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
    row.getCell(2).font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };

    // Colores semánticos del Diamante de Riesgo
    const fStyle = colorStyleForDiamond(item.threatRating);
    row.getCell(6).fill = fStyle.fill;
    row.getCell(6).font = fStyle.font;

    const pStyle = colorStyleForDiamond(vulnP);
    row.getCell(7).fill = pStyle.fill;
    row.getCell(7).font = pStyle.font;

    const rStyle = colorStyleForDiamond(vulnR);
    row.getCell(8).fill = rStyle.fill;
    row.getCell(8).font = rStyle.font;

    const sStyle = colorStyleForDiamond(vulnS);
    row.getCell(9).fill = sStyle.fill;
    row.getCell(9).font = sStyle.font;

    row.getCell(10).font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF991B1B' } };
    row.getCell(11).font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF92400E' } };
    row.getCell(12).font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF065F46' } };

    const riskStyle = colorStyleForDiamond(computedRisk);
    row.getCell(13).fill = riskStyle.fill;
    row.getCell(13).font = riskStyle.font;
  });

  const lastDataRow = Math.max(startRow, startRow + vulnerabilityMatrix.length - 1);
  const kpiRowIdx = lastDataRow + 1;
  ws.getRow(kpiRowIdx).height = 26;

  ws.mergeCells(`A${kpiRowIdx}:E${kpiRowIdx}`);
  const totLbl = ws.getCell(`A${kpiRowIdx}`);
  totLbl.value = 'RESUMEN CONSOLIDADO DE AMENAZAS Y VULNERABILIDAD [FÓRMULAS NATIVAS]:';
  totLbl.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  totLbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  totLbl.alignment = { horizontal: 'right', vertical: 'middle' };

  ws.mergeCells(`F${kpiRowIdx}:G${kpiRowIdx}`);
  const totCount = ws.getCell(`F${kpiRowIdx}`);
  totCount.value = {
    formula: `COUNTA(A${startRow}:A${lastDataRow})`,
    result: vulnerabilityMatrix.length
  };
  totCount.numFmt = '"Total: "0';
  totCount.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  totCount.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
  totCount.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(`H${kpiRowIdx}:I${kpiRowIdx}`);
  const highCell = ws.getCell(`H${kpiRowIdx}`);
  highCell.value = {
    formula: `COUNTIF(M${startRow}:M${lastDataRow},"ALTO")`,
    result: vulnerabilityMatrix.filter(v => v.overallRiskLevel === 'ALTO').length
  };
  highCell.numFmt = '"ALTO: "0';
  highCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF991B1B' } };
  highCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
  highCell.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(`J${kpiRowIdx}:K${kpiRowIdx}`);
  const medCell = ws.getCell(`J${kpiRowIdx}`);
  medCell.value = {
    formula: `COUNTIF(M${startRow}:M${lastDataRow},"MEDIO")`,
    result: vulnerabilityMatrix.filter(v => v.overallRiskLevel === 'MEDIO').length
  };
  medCell.numFmt = '"MEDIO: "0';
  medCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF92400E' } };
  medCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
  medCell.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(`L${kpiRowIdx}:N${kpiRowIdx}`);
  const lowCell = ws.getCell(`L${kpiRowIdx}`);
  lowCell.value = {
    formula: `COUNTIF(M${startRow}:M${lastDataRow},"BAJO")`,
    result: vulnerabilityMatrix.filter(v => v.overallRiskLevel === 'BAJO').length
  };
  lowCell.numFmt = '"BAJO: "0';
  lowCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF065F46' } };
  lowCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
  lowCell.alignment = { horizontal: 'center', vertical: 'middle' };

  appendExcelSignatureBlock(
    ws,
    kpiRowIdx + 1,
    totalCols,
    buildStandardParties(organization, sstResponsible)
  );

  // Hoja 2: Metodología de Colores y Criterios del Diamante de Riesgo
  const wsLegend = workbook.addWorksheet('Metodología de Colores');
  wsLegend.columns = [
    { width: 24 },
    { width: 24 },
    { width: 58 }
  ];

  const legendTitle = wsLegend.getCell('A1');
  wsLegend.mergeCells('A1:C1');
  legendTitle.value = 'METODOLOGÍA DE COLORES Y CÁLCULO DEL DIAMANTE DE RIESGO (IDIGER / DEC. 1072)';
  legendTitle.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  legendTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  legendTitle.alignment = { horizontal: 'center', vertical: 'middle' };
  wsLegend.getRow(1).height = 26;

  const legendRows: [string, string, string, string, string][] = [
    ['DIMENSIÓN / CRITERIO', 'CALIFICACIÓN / COLOR', 'INTERPRETACIÓN Y REGLA DE CÁLCULO', 'FF0F172A', 'FFFFFFFF'],
    ['Amenaza (Rombo Inferior)', 'POSIBLE (Verde)', 'Evento que nunca ha sucedido, pero se tiene información que no descarta su ocurrencia.', 'FFD1FAE5', 'FF065F46'],
    ['Amenaza (Rombo Inferior)', 'PROBABLE (Amarillo)', 'Evento ya ocurrido en el lugar o en unas condiciones similares.', 'FFFEF3C7', 'FF92400E'],
    ['Amenaza (Rombo Inferior)', 'INMINENTE (Rojo)', 'Evento con información que lo hace evidente y detectable.', 'FFFEE2E2', 'FF991B1B'],
    ['Vulnerabilidad (P, R, S)', 'BUENO (Verde)', 'Rango 0.0 a 1.0: Se cuenta con capacitación, recursos y procedimientos conformes.', 'FFD1FAE5', 'FF065F46'],
    ['Vulnerabilidad (P, R, S)', 'REGULAR (Amarillo)', 'Rango 1.1 a 2.0: Aspectos parcialmente implementados o en proceso de mejora.', 'FFFEF3C7', 'FF92400E'],
    ['Vulnerabilidad (P, R, S)', 'MALO (Rojo)', 'Rango 2.1 a 3.0: Ausencia crítica de controles, recursos o preparación.', 'FFFEE2E2', 'FF991B1B'],
    ['Nivel de Riesgo Total', 'ALTO (Rojo)', '3 o 4 rombos Rojos, o 1-2 rombos Rojos + 2 rombos Amarillos. Intervención prioritaria y PON.', 'FFFEE2E2', 'FF991B1B'],
    ['Nivel de Riesgo Total', 'MEDIO (Amarillo)', '1-2 rombos Rojos (con <2 Amarillos) o 3-4 rombos Amarillos. Plan de intervención y PON.', 'FFFEF3C7', 'FF92400E'],
    ['Nivel de Riesgo Total', 'BAJO (Verde)', '0 rombos Rojos y 0 a 2 rombos Amarillos. Seguimiento preventivo y mantenimiento.', 'FFD1FAE5', 'FF065F46']
  ];

  legendRows.forEach((lr, idx) => {
    const rIdx = idx + 3;
    const row = wsLegend.getRow(rIdx);
    row.height = 24;
    row.getCell(1).value = lr[0];
    row.getCell(2).value = lr[1];
    row.getCell(3).value = lr[2];
    for (let c = 1; c <= 3; c++) {
      const cell = row.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: lr[3] } };
      cell.font = {
        name: 'Calibri',
        size: 9.5,
        bold: idx === 0 || c === 2,
        color: { argb: lr[4] }
      };
      cell.alignment = { horizontal: c === 2 ? 'center' : 'left', vertical: 'middle', wrapText: true };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
      };
    }
  });

  if (vulnerabilityDimensions.length > 0) {
    const detStart = legendRows.length + 5;
    wsLegend.mergeCells(`A${detStart}:C${detStart}`);
    const detTitle = wsLegend.getCell(`A${detStart}`);
    detTitle.value = 'DETALLE DE ELEMENTOS EVALUADOS POR DIMENSIÓN';
    detTitle.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    detTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    detTitle.alignment = { horizontal: 'center', vertical: 'middle' };
    wsLegend.getRow(detStart).height = 22;

    let cur = detStart + 1;
    vulnerabilityDimensions.forEach(dim => {
      dim.elementsEvaluated.forEach(el => {
        const r = wsLegend.getRow(cur);
        r.height = 20;
        r.getCell(1).value = `${dim.dimension}: ${el.element}`;
        r.getCell(2).value = `${el.score} (${formatVulnLabel(el.color)})`;
        r.getCell(3).value = el.observations || '';
        const st = colorStyleForDiamond(formatVulnLabel(el.color));
        r.getCell(2).fill = st.fill;
        r.getCell(2).font = st.font;
        cur++;
      });
    });
  }

  const safeOrg = (organization?.name || 'Empresa').replace(/[^a-zA-Z0-9]/g, '_');
  await downloadWorkbookInBrowser(
    workbook,
    `Matriz_Vulnerabilidad_Diamante_Riesgo_${safeOrg}_${new Date().toISOString().substring(0, 10)}.xlsx`
  );
}

// ============================================================================
// 10. BATERÍA DE INDICADORES DEL SG-SST (RESUMEN + FICHA POR INDICADOR)
// ============================================================================

export interface ExcelIndicatorHistoryRow {
  period: string;
  periodLabel?: string;
  value: number | null;
  calcStateLabel?: string;
  status?: string;
  numeratorValue?: number | null;
  denominatorValue?: number | null;
  observations?: string;
}

export interface ExcelIndicatorInput {
  id: string;
  code: string;
  name: string;
  normativeReference: string;
  category: 'ESTRUCTURA' | 'PROCESO' | 'RESULTADO';
  periodicity: string;
  lastPeriodKey: string;
  lastPeriodLabel: string;
  calculatedValue: number | null;
  calcStateLabel: string;
  calcStateReason?: string;
  unitLabel: string;
  targetText: string;
  targetGoal: number;
  targetOperator: '<=' | '>=' | '=';
  status: string;
  statusLabel: string;
  formula: string;
  definition: string;
  interpretation: string;
  numeratorLabel?: string;
  numeratorValue?: number | null;
  denominatorLabel?: string;
  denominatorValue?: number | null;
  constantMultiplier?: number;
  responsibleRole: string;
  measurementsHistory?: ExcelIndicatorHistoryRow[];
  analysisText?: string;
  actionRequired?: string;
  analysisResponsible?: string;
}

function sanitizeExcelSheetName(raw: string, usedNames: Set<string>): string {
  const cleaned = (raw || 'Indicador')
    .replace(/[\[\]\*\/\\\?\:]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  let candidate = cleaned.slice(0, 31) || 'Indicador';
  let idx = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    const suffix = `_${idx++}`;
    candidate = `${cleaned.slice(0, Math.max(1, 31 - suffix.length))}${suffix}`;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

function quoteSheetName(name: string): string {
  return `'${name.replace(/'/g, "''")}'`;
}

function buildExpectedPeriodsForYear(
  year: string,
  periodicity: string,
  existing: ExcelIndicatorHistoryRow[]
): ExcelIndicatorHistoryRow[] {
  const byPeriod = new Map<string, ExcelIndicatorHistoryRow>();
  existing.forEach(item => {
    if (item.period) byPeriod.set(item.period, item);
  });

  const norm = (periodicity || 'ANUAL').toUpperCase();
  const slots: Array<{ period: string; label: string }> = [];

  if (norm === 'MENSUAL') {
    const mNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    for (let m = 1; m <= 12; m++) {
      const mm = String(m).padStart(2, '0');
      slots.push({ period: `${year}-${mm}`, label: `${mNames[m - 1]} ${year}` });
    }
  } else if (norm === 'BIMESTRAL') {
    for (let b = 1; b <= 6; b++) {
      slots.push({ period: `${year}-B${b}`, label: `Bimestre ${b} ${year}` });
    }
  } else if (norm === 'TRIMESTRAL') {
    for (let q = 1; q <= 4; q++) {
      slots.push({ period: `${year}-Q${q}`, label: `Trimestre ${q} (${year}-Q${q})` });
    }
  } else if (norm === 'SEMESTRAL') {
    slots.push({ period: `${year}-S1`, label: `Semestre 1 ${year}` });
    slots.push({ period: `${year}-S2`, label: `Semestre 2 ${year}` });
  } else {
    slots.push({ period: year, label: `Vigencia ${year}` });
  }

  const result: ExcelIndicatorHistoryRow[] = slots.map(slot => {
    const match = byPeriod.get(slot.period);
    if (match) {
      byPeriod.delete(slot.period);
      return match;
    }
    return {
      period: slot.period,
      periodLabel: slot.label,
      value: null,
      calcStateLabel: 'Pendiente',
      status: 'SIN_DATOS',
      numeratorValue: null,
      denominatorValue: null,
      observations: ''
    };
  });

  // Incluir cualquier período adicional registrado fuera del esquema estándar
  byPeriod.forEach(extra => {
    result.push(extra);
  });

  return result;
}

export async function exportIndicatorsBatteryExcel(params: {
  indicators: ExcelIndicatorInput[];
  selectedYear: string;
  selectedEvaluationPeriod: string;
  organization?: Organization;
  sstResponsible?: SstResponsibleProfile;
}): Promise<void> {
  const { indicators, selectedYear, selectedEvaluationPeriod, organization, sstResponsible } = params;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AGAE SOLUTIONS - SG-SST';
  workbook.created = new Date();

  const usedSheetNames = new Set<string>(['resumen general']);
  const wsSummary = workbook.addWorksheet('Resumen General', {
    views: [{ state: 'frozen', ySplit: 8 }]
  });

  const summaryCols = [
    { header: 'Código', width: 15, align: 'center' },
    { header: 'Indicador', width: 34, align: 'left' },
    { header: 'Categoría', width: 14, align: 'center' },
    { header: 'Norma Aplicable', width: 26, align: 'left' },
    { header: 'Periodicidad', width: 14, align: 'center' },
    { header: 'Meta', width: 15, align: 'center' },
    { header: 'Período Evaluado', width: 20, align: 'center' },
    { header: 'Numerador', width: 13, align: 'right' },
    { header: 'Denominador', width: 13, align: 'right' },
    { header: 'Resultado [Fórmula]', width: 16, align: 'right' },
    { header: 'Unidad', width: 20, align: 'left' },
    { header: '% Cumplimiento [Fórmula]', width: 18, align: 'center' },
    { header: 'Estado [Fórmula]', width: 16, align: 'center' },
    { header: 'Responsable', width: 24, align: 'left' }
  ];
  const totalSummaryCols = summaryCols.length;

  applyInstitutionalExcelHeader(wsSummary, {
    totalCols: totalSummaryCols,
    documentTitle: `BATERÍA OFICIAL DE INDICADORES DEL SG-SST — VIGENCIA ${selectedYear} (${selectedEvaluationPeriod})`,
    documentCode: 'MT-SGSST-IND-001',
    version: '01',
    legalBasis: 'Resolución 0312 de 2019 Art. 30 y Decreto 1072 de 2015 Arts. 2.2.4.6.19 - 2.2.4.6.22',
    organization,
    primaryColorArgb: 'FF0F172A',
    accentColorArgb: 'FF0F766E'
  });

  const startSummaryRow = 9;
  const lastSummaryRow = Math.max(startSummaryRow, startSummaryRow + indicators.length - 1);

  // Tarjetas KPI con fórmulas dinámicas vinculadas a la tabla resumen
  wsSummary.getRow(6).height = 20;
  wsSummary.getRow(7).height = 24;
  const kpiCards = [
    {
      start: 'A',
      end: 'C',
      label: 'TOTAL INDICADORES ACTIVOS',
      formula: `COUNTA(A${startSummaryRow}:A${lastSummaryRow})`,
      result: indicators.length,
      bg: 'FFDBEAFE',
      fg: 'FF1E3A8A',
      numFmt: '0'
    },
    {
      start: 'D',
      end: 'F',
      label: 'INDICADORES EN META',
      formula: `COUNTIF(M${startSummaryRow}:M${lastSummaryRow},"EN META")`,
      result: indicators.filter(i => i.status === 'EN_META').length,
      bg: 'FFDCFCE7',
      fg: 'FF166534',
      numFmt: '0'
    },
    {
      start: 'G',
      end: 'J',
      label: 'EN ALERTA / CRÍTICO',
      formula: `COUNTIF(M${startSummaryRow}:M${lastSummaryRow},"EN ALERTA")`,
      result: indicators.filter(i => i.status === 'EN_ALERTA' || i.status === 'CRITICO').length,
      bg: 'FFFEF3C7',
      fg: 'FF92400E',
      numFmt: '0'
    },
    {
      start: 'K',
      end: 'N',
      label: '% CUMPLIMIENTO GLOBAL',
      formula: `IF(COUNTA(A${startSummaryRow}:A${lastSummaryRow})=0,0,COUNTIF(M${startSummaryRow}:M${lastSummaryRow},"EN META")/COUNTA(A${startSummaryRow}:A${lastSummaryRow}))`,
      result:
        indicators.length > 0
          ? indicators.filter(i => i.status === 'EN_META').length / indicators.length
          : 0,
      bg: 'FF0F172A',
      fg: 'FFFFFFFF',
      numFmt: '0.0%'
    }
  ];

  kpiCards.forEach(card => {
    wsSummary.mergeCells(`${card.start}6:${card.end}6`);
    wsSummary.mergeCells(`${card.start}7:${card.end}7`);
    const lCell = wsSummary.getCell(`${card.start}6`);
    lCell.value = card.label;
    lCell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: card.fg } };
    lCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: card.bg } };
    lCell.alignment = { horizontal: 'center', vertical: 'middle' };

    const vCell = wsSummary.getCell(`${card.start}7`);
    vCell.value = { formula: card.formula, result: card.result };
    vCell.numFmt = card.numFmt;
    vCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: card.fg } };
    vCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: card.bg } };
    vCell.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  // Encabezados tabla Resumen General (Fila 8)
  wsSummary.getRow(8).height = 28;
  summaryCols.forEach((col, i) => {
    const colIdx = i + 1;
    wsSummary.getColumn(colIdx).width = col.width;
    const cell = wsSummary.getCell(8, colIdx);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF334155' } },
      bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
      left: { style: 'thin', color: { argb: 'FF334155' } },
      right: { style: 'thin', color: { argb: 'FF334155' } }
    };
  });
  wsSummary.autoFilter = {
    from: { row: 8, column: 1 },
    to: { row: lastSummaryRow, column: totalSummaryCols }
  };

  // Crear una pestaña por indicador y vincular sus resultados al Resumen General
  indicators.forEach((ind, idx) => {
    const sheetName = sanitizeExcelSheetName(ind.code || ind.name, usedSheetNames);
    const wsInd = workbook.addWorksheet(sheetName, {
      views: [{ state: 'frozen', ySplit: 16 }]
    });

    const indColsWidth = [22, 16, 16, 16, 17, 13, 18, 17, 36];
    indColsWidth.forEach((w, cIdx) => {
      wsInd.getColumn(cIdx + 1).width = w;
    });

    applyInstitutionalExcelHeader(wsInd, {
      totalCols: 9,
      documentTitle: `FICHA TÉCNICA, SEGUIMIENTO Y ANÁLISIS — ${ind.name}`,
      documentCode: ind.code,
      version: '01',
      legalBasis: ind.normativeReference,
      organization,
      primaryColorArgb: 'FF0F172A',
      accentColorArgb: 'FF0F766E'
    });

    // Sección 1: Ficha Técnica Completa (Filas 6 a 13)
    wsInd.mergeCells('A6:I6');
    const sec1 = wsInd.getCell('A6');
    sec1.value = '1. FICHA TÉCNICA DEL INDICADOR';
    sec1.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    sec1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
    sec1.alignment = { horizontal: 'left', vertical: 'middle' };
    wsInd.getRow(6).height = 22;

    const styleMetaLabel = (cell: ExcelJS.Cell) => {
      cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF0F172A' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
      };
    };
    const styleMetaValue = (cell: ExcelJS.Cell, bold = false) => {
      cell.font = { name: 'Calibri', size: 9.5, bold, color: { argb: 'FF1E293B' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
      cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
      };
    };

    // Fila 7
    wsInd.getRow(7).height = 20;
    wsInd.getCell('A7').value = 'Código';
    styleMetaLabel(wsInd.getCell('A7'));
    wsInd.mergeCells('B7:C7');
    wsInd.getCell('B7').value = ind.code;
    styleMetaValue(wsInd.getCell('B7'), true);
    wsInd.getCell('D7').value = 'Norma Aplicable';
    styleMetaLabel(wsInd.getCell('D7'));
    wsInd.mergeCells('E7:I7');
    wsInd.getCell('E7').value = ind.normativeReference;
    styleMetaValue(wsInd.getCell('E7'));

    // Fila 8
    wsInd.getRow(8).height = 22;
    wsInd.getCell('A8').value = 'Nombre del Indicador';
    styleMetaLabel(wsInd.getCell('A8'));
    wsInd.mergeCells('B8:F8');
    wsInd.getCell('B8').value = ind.name;
    styleMetaValue(wsInd.getCell('B8'), true);
    wsInd.getCell('G8').value = 'Categoría';
    styleMetaLabel(wsInd.getCell('G8'));
    wsInd.mergeCells('H8:I8');
    wsInd.getCell('H8').value = ind.category;
    styleMetaValue(wsInd.getCell('H8'), true);

    // Fila 9
    wsInd.getRow(9).height = 30;
    wsInd.getCell('A9').value = 'Objetivo / Definición';
    styleMetaLabel(wsInd.getCell('A9'));
    wsInd.mergeCells('B9:I9');
    wsInd.getCell('B9').value = ind.definition;
    styleMetaValue(wsInd.getCell('B9'));

    // Fila 10
    wsInd.getRow(10).height = 28;
    wsInd.getCell('A10').value = 'Fórmula Matemática';
    styleMetaLabel(wsInd.getCell('A10'));
    wsInd.mergeCells('B10:I10');
    wsInd.getCell('B10').value = ind.formula;
    styleMetaValue(wsInd.getCell('B10'));

    // Fila 11
    wsInd.getRow(11).height = 26;
    wsInd.getCell('A11').value = 'Numerador';
    styleMetaLabel(wsInd.getCell('A11'));
    wsInd.mergeCells('B11:E11');
    wsInd.getCell('B11').value = ind.numeratorLabel || 'Numerador del período';
    styleMetaValue(wsInd.getCell('B11'));
    wsInd.getCell('F11').value = 'Denominador';
    styleMetaLabel(wsInd.getCell('F11'));
    wsInd.mergeCells('G11:I11');
    wsInd.getCell('G11').value = ind.denominatorLabel || 'Denominador del período';
    styleMetaValue(wsInd.getCell('G11'));

    // Fila 12: B12 = Constante numérica, D12 = Periodicidad, H12 = Unidad
    wsInd.getRow(12).height = 20;
    wsInd.getCell('A12').value = 'Constante';
    styleMetaLabel(wsInd.getCell('A12'));
    wsInd.getCell('B12').value = ind.constantMultiplier || 100;
    styleMetaValue(wsInd.getCell('B12'), true);
    wsInd.getCell('B12').alignment = { horizontal: 'center', vertical: 'middle' };
    wsInd.getCell('C12').value = 'Periodicidad';
    styleMetaLabel(wsInd.getCell('C12'));
    wsInd.mergeCells('D12:E12');
    wsInd.getCell('D12').value = ind.periodicity;
    styleMetaValue(wsInd.getCell('D12'), true);
    wsInd.getCell('F12').value = 'Unidad';
    styleMetaLabel(wsInd.getCell('F12'));
    wsInd.mergeCells('G12:I12');
    wsInd.getCell('G12').value = ind.unitLabel;
    styleMetaValue(wsInd.getCell('G12'));

    // Fila 13: B13 = Meta Numérica, D13 = Operador, F13 = Meta Textual, H13:I13 = Responsable
    wsInd.getRow(13).height = 22;
    wsInd.getCell('A13').value = 'Meta Numérica';
    styleMetaLabel(wsInd.getCell('A13'));
    wsInd.getCell('B13').value = Number(ind.targetGoal);
    styleMetaValue(wsInd.getCell('B13'), true);
    wsInd.getCell('B13').alignment = { horizontal: 'center', vertical: 'middle' };
    wsInd.getCell('C13').value = 'Operador';
    styleMetaLabel(wsInd.getCell('C13'));
    wsInd.getCell('D13').value = ind.targetOperator;
    styleMetaValue(wsInd.getCell('D13'), true);
    wsInd.getCell('D13').alignment = { horizontal: 'center', vertical: 'middle' };
    wsInd.getCell('E13').value = 'Meta';
    styleMetaLabel(wsInd.getCell('E13'));
    wsInd.getCell('F13').value = ind.targetText;
    styleMetaValue(wsInd.getCell('F13'), true);
    wsInd.getCell('G13').value = 'Responsable';
    styleMetaLabel(wsInd.getCell('G13'));
    wsInd.mergeCells('H13:I13');
    wsInd.getCell('H13').value = sanitizeExcelResponsibleName(
      ind.responsibleRole,
      sstResponsible?.fullName || 'Responsable del SG-SST'
    );
    styleMetaValue(wsInd.getCell('H13'));

    // Sección 2: Seguimiento por Período (Fila 15 Banner, Fila 16 Headers, Filas 17+ Datos)
    wsInd.mergeCells('A15:I15');
    const sec2 = wsInd.getCell('A15');
    sec2.value = `2. SEGUIMIENTO POR PERÍODO (${ind.periodicity}) — INGRESE NUMERADOR Y DENOMINADOR PARA CÁLCULO AUTOMÁTICO`;
    sec2.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    sec2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
    sec2.alignment = { horizontal: 'left', vertical: 'middle' };
    wsInd.getRow(15).height = 22;

    const periodHeaders = [
      'Período',
      'Estado Registro',
      'Numerador (Dato)',
      'Denominador (Dato)',
      'Resultado [Fórmula]',
      'Meta [Ref]',
      '% Cumplimiento [Fórmula]',
      'Estado [Fórmula]',
      'Observaciones / Evidencia del Período'
    ];
    wsInd.getRow(16).height = 26;
    periodHeaders.forEach((h, cIdx) => {
      const cell = wsInd.getCell(16, cIdx + 1);
      cell.value = h;
      cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF334155' } },
        bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
        left: { style: 'thin', color: { argb: 'FF334155' } },
        right: { style: 'thin', color: { argb: 'FF334155' } }
      };
    });

    const periodRows = buildExpectedPeriodsForYear(
      selectedYear,
      ind.periodicity,
      ind.measurementsHistory || []
    );
    const firstPeriodRow = 17;
    const lastPeriodRow = firstPeriodRow + periodRows.length - 1;
    let evaluatedPeriodRow = firstPeriodRow;

    const buildComplianceFormula = (rowNum: number) => {
      if (ind.targetOperator === '<=') {
        return `IF(E${rowNum}="","",IF($B$13=0,IF(E${rowNum}<=0,1,0),MIN(1,ROUND($B$13/MAX(E${rowNum},0.0001),4))))`;
      }
      if (ind.targetOperator === '>=') {
        return `IF(E${rowNum}="","",IF($B$13=0,1,MIN(1.5,ROUND(E${rowNum}/$B$13,4))))`;
      }
      return `IF(E${rowNum}="","",IF(E${rowNum}=$B$13,1,0))`;
    };

    const buildStatusFormula = (rowNum: number) => {
      const op = ind.targetOperator === '=' ? '=' : ind.targetOperator;
      return `IF(E${rowNum}="","SIN DATOS",IF(E${rowNum}${op}$B$13,"EN META","EN ALERTA"))`;
    };

    periodRows.forEach((pr, pIdx) => {
      const r = firstPeriodRow + pIdx;
      const row = wsInd.getRow(r);
      row.height = 22;

      if (pr.period === ind.lastPeriodKey) {
        evaluatedPeriodRow = r;
      }

      const hasNum = pr.numeratorValue !== null && pr.numeratorValue !== undefined;
      const hasDen = pr.denominatorValue !== null && pr.denominatorValue !== undefined;
      const calcVal =
        hasNum && hasDen && Number(pr.denominatorValue) > 0
          ? Number(((Number(pr.numeratorValue) / Number(pr.denominatorValue)) * (ind.constantMultiplier || 100)).toFixed(2))
          : pr.value;

      const rowStatusText =
        calcVal === null || calcVal === undefined
          ? 'SIN DATOS'
          : (ind.targetOperator === '<=' && calcVal <= ind.targetGoal) ||
            (ind.targetOperator === '>=' && calcVal >= ind.targetGoal) ||
            (ind.targetOperator === '=' && calcVal === ind.targetGoal)
          ? 'EN META'
          : 'EN ALERTA';

      const pctVal =
        calcVal === null || calcVal === undefined
          ? null
          : ind.targetOperator === '<='
          ? ind.targetGoal === 0
            ? calcVal <= 0
              ? 1
              : 0
            : Math.min(1, Number((ind.targetGoal / Math.max(calcVal, 0.0001)).toFixed(4)))
          : ind.targetOperator === '>='
          ? ind.targetGoal === 0
            ? 1
            : Math.min(1.5, Number((calcVal / ind.targetGoal).toFixed(4)))
          : calcVal === ind.targetGoal
          ? 1
          : 0;

      row.getCell(1).value = pr.periodLabel || pr.period;
      row.getCell(2).value = pr.calcStateLabel || (hasNum && hasDen ? 'Calculado' : 'Pendiente');
      row.getCell(3).value = hasNum ? Number(pr.numeratorValue) : null;
      row.getCell(4).value = hasDen ? Number(pr.denominatorValue) : null;
      row.getCell(5).value = {
        formula: `IF(OR(C${r}="",D${r}="",D${r}=0),"",ROUND((C${r}/D${r})*$B$12,2))`,
        result: calcVal !== null && calcVal !== undefined ? calcVal : undefined
      };
      row.getCell(6).value = {
        formula: '$B$13',
        result: Number(ind.targetGoal)
      };
      row.getCell(7).value = {
        formula: buildComplianceFormula(r),
        result: pctVal !== null ? pctVal : undefined
      };
      row.getCell(7).numFmt = '0.0%';
      row.getCell(8).value = {
        formula: buildStatusFormula(r),
        result: rowStatusText
      };
      row.getCell(9).value = pr.observations || '';

      for (let c = 1; c <= 9; c++) {
        const cell = row.getCell(c);
        const isEditableInput = c === 3 || c === 4;
        cell.font = {
          name: 'Calibri',
          size: 9,
          bold: c === 1 || c === 5 || c === 8,
          color: { argb: 'FF0F172A' }
        };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: {
            argb: isEditableInput
              ? 'FFFFFBEB'
              : pIdx % 2 === 0
              ? 'FFFFFFFF'
              : 'FFF8FAFC'
          }
        };
        cell.alignment = {
          horizontal: c >= 3 && c <= 8 ? 'center' : 'left',
          vertical: 'middle',
          wrapText: c === 9
        };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
        };
      }

      const stCell = row.getCell(8);
      if (rowStatusText === 'EN META') {
        stCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };
        stCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF166534' } };
      } else if (rowStatusText === 'EN ALERTA') {
        stCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
        stCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF92400E' } };
      } else {
        stCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        stCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF64748B' } };
      }
    });

    wsInd.autoFilter = {
      from: { row: 16, column: 1 },
      to: { row: lastPeriodRow, column: 9 }
    };

    // Fila resumen en hoja del indicador
    const sumIndRow = lastPeriodRow + 1;
    wsInd.getRow(sumIndRow).height = 24;
    wsInd.mergeCells(`A${sumIndRow}:B${sumIndRow}`);
    wsInd.getCell(`A${sumIndRow}`).value = 'CONSOLIDADO / PROMEDIO ANUAL [FÓRMULAS]';
    wsInd.getCell(`C${sumIndRow}`).value = { formula: `SUM(C${firstPeriodRow}:C${lastPeriodRow})` };
    wsInd.getCell(`D${sumIndRow}`).value = { formula: `AVERAGE(D${firstPeriodRow}:D${lastPeriodRow})` };
    wsInd.getCell(`E${sumIndRow}`).value = { formula: `IFERROR(AVERAGE(E${firstPeriodRow}:E${lastPeriodRow}),"")` };
    wsInd.getCell(`F${sumIndRow}`).value = { formula: '$B$13' };
    wsInd.getCell(`G${sumIndRow}`).value = { formula: `IFERROR(AVERAGE(G${firstPeriodRow}:G${lastPeriodRow}),"")` };
    wsInd.getCell(`G${sumIndRow}`).numFmt = '0.0%';
    wsInd.getCell(`H${sumIndRow}`).value = {
      formula: `COUNTIF(H${firstPeriodRow}:H${lastPeriodRow},"EN META")&" en meta / "&COUNT(E${firstPeriodRow}:E${lastPeriodRow})&" calc."`
    };
    wsInd.getCell(`I${sumIndRow}`).value = 'Las celdas amarillas (Numerador y Denominador) son editables y actualizan todo el libro.';
    for (let c = 1; c <= 9; c++) {
      const cell = wsInd.getCell(sumIndRow, c);
      cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      cell.alignment = { horizontal: c >= 3 && c <= 8 ? 'center' : 'left', vertical: 'middle', wrapText: true };
    }

    // Sección 3: Análisis, Interpretación y Acciones de Mejora
    const anStart = sumIndRow + 2;
    wsInd.mergeCells(`A${anStart}:I${anStart}`);
    const sec3 = wsInd.getCell(`A${anStart}`);
    sec3.value = '3. ANÁLISIS DE RESULTADOS, OBSERVACIONES Y ACCIONES DE MEJORA';
    sec3.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    sec3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
    sec3.alignment = { horizontal: 'left', vertical: 'middle' };
    wsInd.getRow(anStart).height = 22;

    const analysisRowsData: Array<[string, string]> = [
      ['Interpretación de Resultados', ind.interpretation || ind.calcStateReason || ''],
      [
        'Análisis Cualitativo / Observaciones',
        ind.analysisText || 'Espacio para análisis de tendencias, desviaciones y causas del período.'
      ],
      [
        'Acciones de Mejora / ACPM Asociadas',
        ind.actionRequired || 'Registrar acciones correctivas, preventivas o de mejora cuando el indicador esté en alerta.'
      ],
      [
        'Responsable del Análisis',
        sanitizeExcelResponsibleName(
          ind.analysisResponsible || ind.responsibleRole,
          sstResponsible?.fullName || 'Responsable del SG-SST'
        )
      ]
    ];

    analysisRowsData.forEach(([lbl, val], aIdx) => {
      const ar = anStart + 1 + aIdx;
      wsInd.getRow(ar).height = aIdx < 3 ? 32 : 22;
      wsInd.mergeCells(`A${ar}:B${ar}`);
      wsInd.mergeCells(`C${ar}:I${ar}`);
      wsInd.getCell(`A${ar}`).value = lbl;
      styleMetaLabel(wsInd.getCell(`A${ar}`));
      wsInd.getCell(`C${ar}`).value = val;
      styleMetaValue(wsInd.getCell(`C${ar}`));
    });

    appendExcelSignatureBlock(
      wsInd,
      anStart + analysisRowsData.length + 2,
      9,
      buildStandardParties(organization, sstResponsible)
    );

    // Vincular fila del indicador en Resumen General con su pestaña propia
    const sumRowIdx = startSummaryRow + idx;
    const sumRow = wsSummary.getRow(sumRowIdx);
    sumRow.height = 24;
    const qSheet = quoteSheetName(sheetName);

    const summaryRowStatus =
      ind.status === 'EN_META'
        ? 'EN META'
        : ind.status === 'EN_ALERTA' || ind.status === 'CRITICO'
        ? 'EN ALERTA'
        : 'SIN DATOS';

    sumRow.getCell(1).value = ind.code;
    sumRow.getCell(2).value = ind.name;
    sumRow.getCell(3).value = ind.category;
    sumRow.getCell(4).value = ind.normativeReference;
    sumRow.getCell(5).value = ind.periodicity;
    sumRow.getCell(6).value = {
      formula: `${qSheet}!D13&" "&${qSheet}!B13`,
      result: ind.targetText
    };
    sumRow.getCell(7).value = {
      formula: `${qSheet}!A${evaluatedPeriodRow}`,
      result: ind.lastPeriodLabel
    };
    sumRow.getCell(8).value = {
      formula: `${qSheet}!C${evaluatedPeriodRow}`,
      result: ind.numeratorValue !== null && ind.numeratorValue !== undefined ? ind.numeratorValue : undefined
    };
    sumRow.getCell(9).value = {
      formula: `${qSheet}!D${evaluatedPeriodRow}`,
      result: ind.denominatorValue !== null && ind.denominatorValue !== undefined ? ind.denominatorValue : undefined
    };
    sumRow.getCell(10).value = {
      formula: `${qSheet}!E${evaluatedPeriodRow}`,
      result: ind.calculatedValue !== null && ind.calculatedValue !== undefined ? ind.calculatedValue : undefined
    };
    sumRow.getCell(11).value = ind.unitLabel;
    sumRow.getCell(12).value = {
      formula: `${qSheet}!G${evaluatedPeriodRow}`
    };
    sumRow.getCell(12).numFmt = '0.0%';
    sumRow.getCell(13).value = {
      formula: `${qSheet}!H${evaluatedPeriodRow}`,
      result: summaryRowStatus
    };
    sumRow.getCell(14).value = sanitizeExcelResponsibleName(
      ind.responsibleRole,
      sstResponsible?.fullName || 'Responsable del SG-SST'
    );

    for (let c = 1; c <= totalSummaryCols; c++) {
      const cell = sumRow.getCell(c);
      cell.font = { name: 'Calibri', size: 9, bold: c === 1 || c === 10 || c === 13, color: { argb: 'FF0F172A' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' }
      };
      cell.alignment = {
        horizontal: c === 2 || c === 4 || c === 11 || c === 14 ? 'left' : 'center',
        vertical: 'middle',
        wrapText: true
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };
    }

    const sumStatusCell = sumRow.getCell(13);
    if (summaryRowStatus === 'EN META') {
      sumStatusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };
      sumStatusCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF166534' } };
    } else if (summaryRowStatus === 'EN ALERTA') {
      sumStatusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
      sumStatusCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF92400E' } };
    } else {
      sumStatusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      sumStatusCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF64748B' } };
    }
  });

  appendExcelSignatureBlock(
    wsSummary,
    lastSummaryRow + 2,
    totalSummaryCols,
    buildStandardParties(organization, sstResponsible)
  );

  const safeOrg = (organization?.name || 'Empresa').replace(/[^a-zA-Z0-9]/g, '_');
  await downloadWorkbookInBrowser(
    workbook,
    `Indicadores_SGSST_${safeOrg}_${selectedYear}_${selectedEvaluationPeriod}.xlsx`
  );
}
