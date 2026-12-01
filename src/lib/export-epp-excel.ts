// src/lib/export-epp-excel.ts
// Exportador Corporativo AGAE de la Matriz de Elementos de Protección Personal (3 Hojas con Fotografías Reales)
import ExcelJS from 'exceljs';
import { SmartRoleEppMatrix } from '@/types/prevention-controls';
import { Organization } from '@/types';

export interface EppDocumentExportMeta {
  companyName?: string;
  companyNit?: string;
  elaboratedAt?: string;
  elaboratedBy?: string;
  reviewedBy?: string;
  approvedBy?: string;
  version?: string;
}

function parseDataUrlImage(dataUrl?: string): { base64: string; extension: 'png' | 'jpeg' } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const m = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
  if (!m) return null;
  const extRaw = m[1].toLowerCase();
  // ExcelJS soporta png y jpeg
  const extension: 'png' | 'jpeg' = extRaw === 'png' ? 'png' : 'jpeg';
  return { base64: m[2], extension };
}

function applyCorporateBanner(
  ws: ExcelJS.Worksheet,
  lastColLetter: string,
  title: string,
  companyName: string,
  companyNit: string,
  version: string,
  elaboratedAt: string
) {
  ws.mergeCells(`A1:${lastColLetter}1`);
  const c1 = ws.getCell('A1');
  c1.value = `${companyName.toUpperCase()}  |  NIT: ${companyNit}  |  SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)`;
  c1.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
  c1.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(1).height = 26;

  ws.mergeCells(`A2:${lastColLetter}2`);
  const c2 = ws.getCell('A2');
  c2.value = title;
  c2.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF0F172A' } };
  c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
  c2.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(2).height = 24;

  ws.mergeCells(`A3:${lastColLetter}3`);
  const c3 = ws.getCell('A3');
  c3.value = `CÓDIGO: FT-SGSST-EPP-01  |  VERSIÓN: ${version}  |  FECHA DE ELABORACIÓN: ${elaboratedAt}  |  ESTÁNDAR 4.2.6 (RES. 0312/2019)`;
  c3.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF475569' } };
  c3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  c3.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(3).height = 19;
  ws.getRow(4).height = 8;
}

function styleTableHeader(row: ExcelJS.Row, fgColor = 'FF0F766E') {
  row.height = 30;
  row.eachCell(cell => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fgColor } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'medium', color: { argb: 'FF0D9488' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
    };
  });
}

function configureLandscapePrint(ws: ExcelJS.Worksheet, titleRowsRange?: string) {
  ws.pageSetup = {
    paperSize: 9, // A4
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: {
      left: 0.4,
      right: 0.4,
      top: 0.5,
      bottom: 0.5,
      header: 0.25,
      footer: 0.25
    },
    ...(titleRowsRange ? { printTitlesRow: titleRowsRange } : {})
  };
  ws.headerFooter = {
    oddFooter: '&L&"Calibri,Italic"&8AGAE SOLUTIONS • SG-SST Estándar 4.2.6&R&"Calibri,Regular"&8Página &P de &N'
  };
}

export async function exportGeneralEppMatrixExcel(
  matrices: SmartRoleEppMatrix[],
  organization: Organization,
  docMeta?: EppDocumentExportMeta
) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'AGAE SOLUTIONS - SG-SST';
  wb.created = new Date();

  const companyName = docMeta?.companyName || organization.name || 'Organización SG-SST';
  const companyNit = docMeta?.companyNit || organization.nit || 'N/A';
  const version = docMeta?.version || matrices[0]?.version || 'V001';
  const elaboratedAt =
    docMeta?.elaboratedAt || matrices[0]?.elaboratedAt || new Date().toISOString().split('T')[0];
  const elaboratedBy = docMeta?.elaboratedBy || matrices[0]?.elaboratedBy || 'Responsable SG-SST';
  const reviewedBy = docMeta?.reviewedBy || matrices[0]?.reviewedBy || 'Alta Dirección / Gerencia';
  const approvedBy = docMeta?.approvedBy || matrices[0]?.approvedBy || reviewedBy;

  // ============================================================================
  // HOJA 1: PORTADA
  // ============================================================================
  const wsCover = wb.addWorksheet('Portada', { views: [{ showGridLines: false }] });
  wsCover.columns = [
    { width: 6 },
    { width: 32 },
    { width: 42 },
    { width: 32 },
    { width: 6 }
  ];
  configureLandscapePrint(wsCover);

  wsCover.mergeCells('B2:D2');
  const titleBanner = wsCover.getCell('B2');
  titleBanner.value = 'SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)';
  titleBanner.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  titleBanner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
  titleBanner.alignment = { horizontal: 'center', vertical: 'middle' };
  wsCover.getRow(2).height = 30;

  // Logo de la empresa si está disponible en DataURL
  const parsedLogo = parseDataUrlImage(organization.logoUrl);
  if (parsedLogo) {
    try {
      const logoId = wb.addImage({ base64: parsedLogo.base64, extension: parsedLogo.extension });
      wsCover.addImage(logoId, {
        tl: { col: 2.35, row: 3.3 },
        ext: { width: 120, height: 64 }
      });
    } catch {
      // Ignorar si el formato del logo no es compatible
    }
  }
  wsCover.getRow(4).height = 26;
  wsCover.getRow(5).height = 26;
  wsCover.getRow(6).height = 24;

  wsCover.mergeCells('B7:D7');
  const mainDocTitle = wsCover.getCell('B7');
  mainDocTitle.value = 'MATRIZ DE ELEMENTOS DE PROTECCIÓN PERSONAL';
  mainDocTitle.font = { name: 'Calibri', size: 18, bold: true, color: { argb: 'FF0F172A' } };
  mainDocTitle.alignment = { horizontal: 'center', vertical: 'middle' };
  wsCover.getRow(7).height = 36;

  wsCover.mergeCells('B8:D8');
  const subDocTitle = wsCover.getCell('B8');
  subDocTitle.value = 'Estándar 4.2.6 Resolución 0312 de 2019 • Decreto 1072 de 2015 Art. 2.2.4.6.24';
  subDocTitle.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } };
  subDocTitle.alignment = { horizontal: 'center', vertical: 'middle' };
  wsCover.getRow(8).height = 22;

  const coverRows: Array<[string, string]> = [
    ['Empresa / Razón Social', companyName],
    ['NIT', companyNit],
    ['Fecha de Elaboración', elaboratedAt],
    ['Versión Documental', version],
    ['Responsable de Elaboración', elaboratedBy],
    ['Responsable de Revisión y Aprobación', `${reviewedBy} / ${approvedBy}`],
    ['Total Cargos Configurados', String(matrices.length)],
    ['Total Elementos de Protección Personal', String(matrices.reduce((acc, m) => acc + (m.items?.length || 0), 0))]
  ];

  coverRows.forEach(([label, val], idx) => {
    const r = wsCover.getRow(10 + idx);
    r.height = 24;
    const cLabel = r.getCell(2);
    const cVal = r.getCell(3);
    wsCover.mergeCells(`C${10 + idx}:D${10 + idx}`);
    cLabel.value = label;
    cLabel.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    cLabel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    cLabel.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };

    cVal.value = val;
    cVal.font = { name: 'Calibri', size: 10, color: { argb: 'FF1E293B' } };
    cVal.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
    cVal.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };

    [cLabel, cVal, r.getCell(4)].forEach(c => {
      c.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
      };
    });
  });

  // ============================================================================
  // HOJA 2: MATRIZ GENERAL DE EPP (Con fotografías reales incrustadas)
  // ============================================================================
  const wsMatrix = wb.addWorksheet('Matriz general de EPP', {
    views: [{ state: 'frozen', ySplit: 5 }]
  });
  applyCorporateBanner(
    wsMatrix,
    'J',
    'MATRIZ GENERAL DE ELEMENTOS DE PROTECCIÓN PERSONAL (POR CARGO)',
    companyName,
    companyNit,
    version,
    elaboratedAt
  );
  configureLandscapePrint(wsMatrix, '5:5');

  wsMatrix.columns = [
    { key: 'jobRole', width: 22 },
    { key: 'eppName', width: 26 },
    { key: 'photo', width: 15 },
    { key: 'bodyPart', width: 20 },
    { key: 'specs', width: 34 },
    { key: 'brand', width: 20 },
    { key: 'norm', width: 24 },
    { key: 'activity', width: 26 },
    { key: 'maintenance', width: 30 },
    { key: 'observations', width: 24 }
  ];

  const headerRow = wsMatrix.getRow(5);
  headerRow.values = [
    'Cargo',
    'Nombre del elemento',
    'Fotografía del EPP',
    'Parte del cuerpo protegida',
    'Descripción y especificaciones técnicas',
    'Marca o referencia',
    'Norma o certificación',
    'Actividad o condición de uso',
    'Criterios de mantenimiento y reposición',
    'Observaciones'
  ];
  styleTableHeader(headerRow);
  wsMatrix.autoFilter = { from: 'A5', to: 'J5' };

  let currentRowIdx = 6;

  for (const m of matrices) {
    // Fila separadora visual por cargo
    wsMatrix.mergeCells(`A${currentRowIdx}:J${currentRowIdx}`);
    const groupRow = wsMatrix.getRow(currentRowIdx);
    groupRow.height = 22;
    const gCell = groupRow.getCell(1);
    gCell.value = `CARGO: ${m.jobRole.toUpperCase()}  •  Área: ${m.area || 'General'}  •  Elementos asignados: ${m.items.length}`;
    gCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F766E' } };
    gCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6F4F1' } };
    gCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
    for (let col = 1; col <= 10; col++) {
      groupRow.getCell(col).border = {
        top: { style: 'thin', color: { argb: 'FF99F6E4' } },
        bottom: { style: 'thin', color: { argb: 'FF99F6E4' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
      };
    }
    currentRowIdx++;

    m.items.forEach((item, idx) => {
      const row = wsMatrix.getRow(currentRowIdx);
      const parsedPhoto = parseDataUrlImage(item.imageUrl);
      row.height = parsedPhoto ? 54 : 34;

      row.values = [
        m.jobRole,
        item.eppName,
        parsedPhoto ? '' : 'Sin fotografía',
        item.bodyPartProtected || item.bodyZone.replace(/_/g, ' '),
        [item.technicalFeatures, item.materialAndTechSpecs].filter(Boolean).join(' • ') || '',
        item.brandOrReference || '',
        item.standardNormativeCert || '',
        item.justifyingActivity || m.specificActivity || '',
        [item.inspectionMaintenanceCriteria || item.maintenanceInstructions, item.replacementCriteria]
          .filter(Boolean)
          .join(' | ') || '',
        item.observations || ''
      ];

      const isEven = idx % 2 === 1;
      row.eachCell(cell => {
        cell.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF1E293B' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isEven ? 'FFF8FAFC' : 'FFFFFFFF' } };
        cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
        };
      });
      row.getCell(3).alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };

      if (parsedPhoto) {
        try {
          const imgId = wb.addImage({ base64: parsedPhoto.base64, extension: parsedPhoto.extension });
          wsMatrix.addImage(imgId, {
            tl: { col: 2.12, row: currentRowIdx - 0.92 },
            ext: { width: 70, height: 54 }
          });
        } catch {
          row.getCell(3).value = 'Imagen adjunta';
        }
      }

      currentRowIdx++;
    });
  }

  // ============================================================================
  // HOJA 3: CONTROL DOCUMENTAL
  // ============================================================================
  const wsControl = wb.addWorksheet('Control documental', {
    views: [{ state: 'frozen', ySplit: 5 }]
  });
  applyCorporateBanner(
    wsControl,
    'F',
    'CONTROL DOCUMENTAL E HISTORIAL DE MODIFICACIONES',
    companyName,
    companyNit,
    version,
    elaboratedAt
  );
  configureLandscapePrint(wsControl, '5:5');

  wsControl.columns = [
    { width: 22 },
    { width: 14 },
    { width: 16 },
    { width: 26 },
    { width: 26 },
    { width: 48 }
  ];

  const ctrlHeader = wsControl.getRow(5);
  ctrlHeader.values = [
    'Cargo / Alcance',
    'Versión',
    'Fecha',
    'Elaboración',
    'Revisión y Aprobación',
    'Descripción / Historial de Modificaciones'
  ];
  styleTableHeader(ctrlHeader);

  let ctrlRowIdx = 6;
  const controlSummaryRow = wsControl.getRow(ctrlRowIdx++);
  controlSummaryRow.height = 24;
  controlSummaryRow.values = [
    'Matriz General de EPP',
    version,
    elaboratedAt,
    elaboratedBy,
    `${reviewedBy} / ${approvedBy}`,
    'Emisión documental vigente de la Matriz de Elementos de Protección Personal.'
  ];
  controlSummaryRow.eachCell(c => {
    c.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6F4F1' } };
    c.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
    };
  });

  matrices.forEach(m => {
    (m.versionHistory || []).forEach(vh => {
      const r = wsControl.getRow(ctrlRowIdx++);
      r.height = 22;
      r.values = [
        m.jobRole,
        vh.version,
        vh.approvedAt,
        m.elaboratedBy || elaboratedBy,
        vh.approvedBy || approvedBy,
        `${vh.reason} (${vh.eppCount} EPP)`
      ];
      r.eachCell(c => {
        c.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF334155' } };
        c.alignment = { vertical: 'middle', wrapText: true };
        c.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
        };
      });
    });

    (m.deletedItemsLog || []).forEach(del => {
      const r = wsControl.getRow(ctrlRowIdx++);
      r.height = 22;
      r.values = [
        m.jobRole,
        m.version || version,
        del.deletedAt,
        del.deletedBy,
        approvedBy,
        `Elemento retirado: ${del.eppName} — Motivo: ${del.reason}`
      ];
      r.eachCell(c => {
        c.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF9F1239' } };
        c.alignment = { vertical: 'middle', wrapText: true };
        c.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
        };
      });
    });
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = companyName.replace(/[^a-zA-Z0-9]/g, '_');
  const fileName = `Matriz_EPP_${safeName}_${version}.xlsx`;
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return { exportedCount: matrices.length, fileName };
}
