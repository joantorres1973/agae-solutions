// src/lib/export-chemicals-excel.ts
/**
 * Exportador oficial del Inventario de Sustancias Químicas bajo SGA en Excel (.xlsx)
 * Base Normativa: Decreto 1496 de 2018 y Resolución 773 de 2021
 * Estándar 4.1.3 de la Resolución 0312 de 2019
 * AGAE SOLUTIONS
 */

import ExcelJS from 'exceljs';
import { ChemicalSgaProduct } from '@/types/hazards-identification';
import { Organization, SstResponsibleProfile } from '@/types';
import {
  appendExcelSignatureBlock,
  buildStandardParties,
  embedOrganizationLogoInWorkbook,
  sanitizeExcelResponsibleName
} from './export-matrices-excel';

interface ExportChemicalsExcelParams {
  chemicals: ChemicalSgaProduct[];
  organization?: Organization;
  sstResponsible?: SstResponsibleProfile;
}

export async function exportChemicalsExcel({
  chemicals,
  organization,
  sstResponsible
}: ExportChemicalsExcelParams): Promise<void> {
  const orgName = sanitizeExcelResponsibleName(organization?.name, 'Mi Empresa');
  const orgNit = organization?.nit || '';
  const orgSite = organization?.sites?.[0]?.name || 'Sede Principal';

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AGAE SOLUTIONS - SG-SST';
  workbook.lastModifiedBy = 'Líder SG-SST / Especialista Químico';
  workbook.created = new Date();
  workbook.modified = new Date();

  // Helper para traducir pictogramas SGA
  const formatPictograms = (list: string[] = []): string => {
    return list
      .map(p => {
        switch (p) {
          case 'GHS01_EXPLOSIVO': return 'GHS01 (Explosivo)';
          case 'GHS02_INFLAMABLE': return 'GHS02 (Inflamable)';
          case 'GHS03_COMBURENTE': return 'GHS03 (Comburente)';
          case 'GHS04_GAS_PRESION': return 'GHS04 (Gas a Presión)';
          case 'GHS05_CORROSIVO': return 'GHS05 (Corrosivo)';
          case 'GHS06_TOXICIDAD_AGUDA': return 'GHS06 (Toxicidad Aguda)';
          case 'GHS07_IRRITACION_NOCIVO': return 'GHS07 (Nocivo / Irritante)';
          case 'GHS08_PELIGRO_SALUD_CMR': return 'GHS08 (Peligro Salud / CMR)';
          case 'GHS09_MEDIO_AMBIENTE': return 'GHS09 (Medio Ambiente)';
          default: return p.replace(/_/g, ' ');
        }
      })
      .join(' • ');
  };

  // Helper para IARC
  const formatIarc = (iarc?: string): string => {
    if (!iarc || iarc === 'NO_APLICA') return 'No clasificado IARC';
    if (iarc === 'GRUPO_1_CARCINOGENO_HUMANO') return 'Grupo 1 (Carcinógeno Humano)';
    if (iarc === 'GRUPO_2A_PROBABLE_CARCINOGENO') return 'Grupo 2A (Probable Carcinógeno)';
    if (iarc === 'GRUPO_2B_POSIBLE_CARCINOGENO') return 'Grupo 2B (Posible Carcinógeno)';
    if (iarc === 'GRUPO_3_NO_CLASIFICABLE') return 'Grupo 3 (No clasificable)';
    return iarc.replace(/_/g, ' ');
  };

  // Helper para Clase ONU
  const formatUnClass = (un?: string): string => {
    if (!un) return 'No aplica';
    switch (un) {
      case 'CLASE_1_EXPLOSIVOS': return 'Clase 1: Explosivos';
      case 'CLASE_2_GASES': return 'Clase 2: Gases comprimidos';
      case 'CLASE_3_LIQUIDOS_INFLAMABLES': return 'Clase 3: Líquidos Inflamables';
      case 'CLASE_4_SOLIDOS_INFLAMABLES': return 'Clase 4: Sólidos Inflamables';
      case 'CLASE_5_COMBURENTES_PEROXIDOS': return 'Clase 5: Comburentes y Peróxidos';
      case 'CLASE_6_TOXICOS_INFECCIOSOS': return 'Clase 6: Tóxicos e Infecciosos';
      case 'CLASE_7_RADIACTIVOS': return 'Clase 7: Material Radiactivo';
      case 'CLASE_8_CORROSIVOS': return 'Clase 8: Sustancias Corrosivas';
      case 'CLASE_9_MISCELANEOS': return 'Clase 9: Sustancias Misceláneas';
      default: return un.replace(/_/g, ' ');
    }
  };

  // =========================================================================
  // HOJA 1: INVENTARIO QUÍMICO SGA
  // =========================================================================
  const ws = workbook.addWorksheet('Inventario Químico SGA', {
    views: [{ state: 'frozen', xSplit: 2, ySplit: 7 }],
    pageSetup: {
      orientation: 'landscape',
      paperSize: 9, // A4
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0
    }
  });

  // Título Institucional Fila 1
  ws.mergeCells('A1:T1');
  const titleCell = ws.getCell('A1');
  titleCell.value = 'SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)';
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }; // Slate 900
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(1).height = 26;

  // Subtítulo Fila 2
  ws.mergeCells('A2:T2');
  const subTitleCell = ws.getCell('A2');
  subTitleCell.value = 'INVENTARIO GENERAL DE PRODUCTOS QUÍMICOS BAJO EL SISTEMA GLOBALMENTE ARMONIZADO (SGA)';
  subTitleCell.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  subTitleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF581C87' } }; // Purple 900
  subTitleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(2).height = 22;

  // Información Empresa Fila 3 (debajo del logo en esquina superior izquierda)
  ws.mergeCells('A3:T3');
  const infoCell1 = ws.getCell('A3');
  infoCell1.value = `  ${orgName.toUpperCase()} (NIT: ${orgNit})  |  SEDE: ${orgSite}  |  NORMATIVA: Dec. 1496 de 2018 & Res. 773 de 2021 (Estándar 4.1.3)`;
  infoCell1.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
  infoCell1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  infoCell1.alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getRow(3).height = 20;

  // Metadatos Formato Fila 4
  ws.mergeCells('A4:T4');
  const infoCell2 = ws.getCell('A4');
  const todayStr = new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });
  infoCell2.value = `CÓDIGO: FOR-SST-SGA-001  |  VERSIÓN: V001  |  FECHA EMISIÓN: ${todayStr}  |  PLATAFORMA: AGAE SOLUTIONS INTEGRAL 360+`;
  infoCell2.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF475569' } };
  infoCell2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  infoCell2.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(4).height = 18;

  // Fila 5: Separador
  ws.getRow(5).height = 6;

  // Fila 6: Super Headers (Agrupaciones Temáticas)
  const superHeaders = [
    { start: 'A', end: 'E', label: '1. IDENTIFICACIÓN DEL PRODUCTO QUÍMICO', bg: 'FF1E293B' },
    { start: 'F', end: 'J', label: '2. CLASIFICACIÓN SGA & PELIGROSIDAD', bg: 'FF6D28D9' },
    { start: 'K', end: 'O', label: '3. ALMACENAMIENTO & LOGÍSTICA', bg: 'FF0369A1' },
    { start: 'P', end: 'T', label: '4. MEDIDAS DE CONTROL & FDS (16 SECCIONES)', bg: 'FF047857' }
  ];

  ws.getRow(6).height = 24;
  superHeaders.forEach(sh => {
    ws.mergeCells(`${sh.start}6:${sh.end}6`);
    const c = ws.getCell(`${sh.start}6`);
    c.value = sh.label;
    c.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: sh.bg } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  // Fila 7: Encabezados de Columna
  const columns = [
    { key: 'internalCode', header: 'CÓDIGO SGA', width: 14, bg: 'FF334155' },
    { key: 'commercialName', header: 'NOMBRE COMERCIAL', width: 28, bg: 'FF334155' },
    { key: 'chemicalName', header: 'NOMBRE QUÍMICO / INGREDIENTE', width: 30, bg: 'FF334155' },
    { key: 'casNumber', header: 'NÚMERO CAS', width: 15, bg: 'FF334155' },
    { key: 'manufacturer', header: 'FABRICANTE / PROVEEDOR', width: 25, bg: 'FF334155' },

    { key: 'physicalState', header: 'ESTADO FÍSICO', width: 14, bg: 'FF581C87' },
    { key: 'signalWord', header: 'PALABRA ADVERTENCIA', width: 18, bg: 'FF581C87' },
    { key: 'pictograms', header: 'PICTOGRAMAS SGA (GHS)', width: 32, bg: 'FF581C87' },
    { key: 'iarc', header: 'CLASIFICACIÓN IARC', width: 26, bg: 'FF581C87' },
    { key: 'hazardStatements', header: 'INDICACIONES PELIGRO (FRASES H)', width: 36, bg: 'FF581C87' },

    { key: 'precautionary', header: 'CONSEJOS PRUDENCIA (FRASES P)', width: 36, bg: 'FF0284C7' },
    { key: 'stock', header: 'STOCK ACTUAL', width: 14, bg: 'FF0284C7' },
    { key: 'unit', header: 'UNIDAD', width: 12, bg: 'FF0284C7' },
    { key: 'location', header: 'UBICACIÓN ALMACENAMIENTO', width: 26, bg: 'FF0284C7' },
    { key: 'unClass', header: 'CLASE ONU TRANSPORTE', width: 26, bg: 'FF0284C7' },

    { key: 'incompatibilities', header: 'INCOMPATIBILIDADES ONU', width: 25, bg: 'FF059669' },
    { key: 'requiredEpp', header: 'EPP OBLIGATORIO', width: 30, bg: 'FF059669' },
    { key: 'fdsStatus', header: 'ESTADO FDS 16 SEC', width: 20, bg: 'FF059669' },
    { key: 'fdsRevision', header: 'FECHA REVISIÓN FDS', width: 17, bg: 'FF059669' },
    { key: 'status', header: 'ESTADO OPERATIVO', width: 16, bg: 'FF059669' }
  ];

  ws.getRow(7).height = 28;
  columns.forEach((col, idx) => {
    const colLetter = String.fromCharCode(65 + idx);
    const cell = ws.getCell(`${colLetter}7`);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: col.bg } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF0F172A' } },
      bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
    };
    ws.getColumn(colLetter).width = col.width;
  });

  // Datos
  let rowIndex = 8;
  chemicals.forEach((chem, index) => {
    const row = ws.getRow(rowIndex);
    const isEven = index % 2 === 0;
    const isCarcinogen = chem.iarcCategory !== 'NO_APLICA' && chem.iarcCategory !== 'GRUPO_3_NO_CLASIFICABLE';

    // Construcción de valores
    const rowValues = [
      chem.internalCode,
      chem.commercialName,
      chem.chemicalName,
      chem.casNumber || 'S/N CAS',
      chem.manufacturerOrSupplier || 'Distribuidor Autorizado',
      chem.physicalState || 'LÍQUIDO',
      chem.signalWord === 'PELIGRO' ? 'PELIGRO' : chem.signalWord === 'ATENCION' ? 'ATENCIÓN' : 'SIN PALABRA',
      formatPictograms(chem.pictograms),
      formatIarc(chem.iarcCategory),
      (chem.hazardStatementsH || []).join('\n') || 'Sin frases H reportadas',
      (chem.precautionaryStatementsP || []).join('\n') || 'Mantener en lugar ventilado y cerrado',
      chem.currentStock || 0,
      chem.stockUnit || 'GALONES',
      chem.storageLocation || 'Bodega de Químicos',
      formatUnClass(chem.unClass),
      (chem.incompatibleClasses || []).map(formatUnClass).join('; ') || 'Ninguna registrada',
      (chem.requiredEpp || []).join(', ') || 'Guantes de nitrilo, gafas de seguridad',
      chem.fdsStatus === 'VIGENTE_16_SECCIONES' ? 'VIGENTE (16 Sec)' : chem.fdsStatus === 'POR_ACTUALIZAR' ? 'POR ACTUALIZAR' : 'NO DISPONIBLE',
      chem.fdsRevisionDate || '2025-01-01',
      chem.status === 'AUTORIZADO_USO' ? 'AUTORIZADO' : chem.status === 'USO_RESTRINGIDO' ? 'RESTRINGIDO' : 'DESCONTINUADO'
    ];

    rowValues.forEach((val, colIdx) => {
      const colLetter = String.fromCharCode(65 + colIdx);
      const cell = ws.getCell(`${colLetter}${rowIndex}`);
      cell.value = val;
      cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF1E293B' } };
      cell.alignment = {
        vertical: 'middle',
        horizontal: colIdx === 0 || colIdx === 3 || colIdx === 5 || colIdx === 6 || colIdx === 11 || colIdx === 12 || colIdx === 17 || colIdx === 18 || colIdx === 19 ? 'center' : 'left',
        wrapText: true
      };

      // Fondo base con zebra striping
      let cellBg = isEven ? 'FFFFFFFF' : 'FFF8FAFC';

      // Resaltado de Cancerígenos en columna IARC (Col I)
      if (colIdx === 8 && isCarcinogen) {
        cellBg = 'FFFEE2E2'; // Rose 100
        cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF991B1B' } };
      }

      // Resaltado de Palabra de Advertencia (Col G)
      if (colIdx === 6) {
        if (chem.signalWord === 'PELIGRO') {
          cellBg = 'FFFECDD3'; // Rose 200
          cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF9F1239' } };
        } else if (chem.signalWord === 'ATENCION') {
          cellBg = 'FFFEF3C7'; // Amber 100
          cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF92400E' } };
        }
      }

      // Resaltado de Estado de FDS (Col R)
      if (colIdx === 17) {
        if (chem.fdsStatus === 'VIGENTE_16_SECCIONES') {
          cellBg = 'FFD1FAE5'; // Emerald 100
          cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF065F46' } };
        } else {
          cellBg = 'FFFEE2E2'; // Rose 100
          cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF991B1B' } };
        }
      }

      // Resaltado de Código (Col A)
      if (colIdx === 0) {
        cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF6B21A8' } };
      }

      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: cellBg } };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };
    });

    row.height = Math.max(30, ((chem.hazardStatementsH?.length || 1) * 14));
    rowIndex++;
  });

  // Fila de Totales y Resumen Ejecutivo con Fórmulas Activas de Excel
  const startDataRow = 8;
  const lastDataRow = Math.max(startDataRow, rowIndex - 1);
  const totalRowIndex = lastDataRow + 1;
  ws.getRow(totalRowIndex).height = 26;

  ws.mergeCells(`A${totalRowIndex}:D${totalRowIndex}`);
  const totalTitleCell = ws.getCell(`A${totalRowIndex}`);
  totalTitleCell.value = 'TOTAL SUSTANCIAS QUÍMICAS [FÓRMULA]:';
  totalTitleCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  totalTitleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  totalTitleCell.alignment = { horizontal: 'right', vertical: 'middle' };

  const countChemCell = ws.getCell(`E${totalRowIndex}`);
  countChemCell.value = { formula: `COUNTA(A${startDataRow}:A${lastDataRow})`, result: chemicals.length };
  countChemCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  countChemCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
  countChemCell.alignment = { horizontal: 'center', vertical: 'middle' };

  const dangerCount = chemicals.filter(c => c.signalWord === 'PELIGRO').length;
  ws.mergeCells(`F${totalRowIndex}:I${totalRowIndex}`);
  const totalCarcCell = ws.getCell(`F${totalRowIndex}`);
  totalCarcCell.value = 'CON PALABRA DE ADVERTENCIA "PELIGRO" [FÓRMULA]:';
  totalCarcCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
  totalCarcCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF991B1B' } };
  totalCarcCell.alignment = { horizontal: 'right', vertical: 'middle' };

  const dangerValCell = ws.getCell(`J${totalRowIndex}`);
  dangerValCell.value = { formula: `COUNTIF(G${startDataRow}:G${lastDataRow},"PELIGRO")`, result: dangerCount };
  dangerValCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  dangerValCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB91C1C' } };
  dangerValCell.alignment = { horizontal: 'center', vertical: 'middle' };

  const totalStock = chemicals.reduce((s, c) => s + (Number(c.currentStock) || 0), 0);
  const stockLblCell = ws.getCell(`K${totalRowIndex}`);
  stockLblCell.value = 'STOCK TOTAL [SUM]:';
  stockLblCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
  stockLblCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0369A1' } };
  stockLblCell.alignment = { horizontal: 'right', vertical: 'middle' };

  const stockSumCell = ws.getCell(`L${totalRowIndex}`);
  stockSumCell.value = { formula: `SUM(L${startDataRow}:L${lastDataRow})`, result: totalStock };
  stockSumCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  stockSumCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0284C7' } };
  stockSumCell.alignment = { horizontal: 'center', vertical: 'middle' };

  const fdsVigentesCount = chemicals.filter(c => c.fdsStatus === 'VIGENTE_16_SECCIONES').length;
  ws.mergeCells(`M${totalRowIndex}:Q${totalRowIndex}`);
  const totalFdsCell = ws.getCell(`M${totalRowIndex}`);
  totalFdsCell.value = 'FICHAS DE SEGURIDAD FDS 16 SECCIONES VIGENTES [COUNTIF]:';
  totalFdsCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
  totalFdsCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF047857' } };
  totalFdsCell.alignment = { horizontal: 'right', vertical: 'middle' };

  const fdsValCell = ws.getCell(`R${totalRowIndex}`);
  fdsValCell.value = { formula: `COUNTIF(R${startDataRow}:R${lastDataRow},"VIGENTE (16 Sec)")`, result: fdsVigentesCount };
  fdsValCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  fdsValCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF065F46' } };
  fdsValCell.alignment = { horizontal: 'center', vertical: 'middle' };

  const authCount = chemicals.filter(c => c.status === 'AUTORIZADO_USO').length;
  const authLblCell = ws.getCell(`S${totalRowIndex}`);
  authLblCell.value = 'AUTORIZADAS:';
  authLblCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
  authLblCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
  authLblCell.alignment = { horizontal: 'right', vertical: 'middle' };

  const totalAuthCell = ws.getCell(`T${totalRowIndex}`);
  totalAuthCell.value = { formula: `COUNTIF(T${startDataRow}:T${lastDataRow},"AUTORIZADO")`, result: authCount };
  totalAuthCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  totalAuthCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  totalAuthCell.alignment = { horizontal: 'center', vertical: 'middle' };

  // Bloque Oficial de Firmas y Aprobación al final del Inventario Químico SGA
  appendExcelSignatureBlock(
    ws,
    totalRowIndex + 1,
    20,
    buildStandardParties(organization, sstResponsible)
  );

  // =========================================================================
  // HOJA 2: GUÍA DE PICTOGRAMAS SGA & SIGNIFICADO
  // =========================================================================
  const wsGuia = workbook.addWorksheet('Guía Pictogramas SGA GHS', {
    pageSetup: { orientation: 'portrait', paperSize: 9 }
  });

  wsGuia.mergeCells('A1:D1');
  const gTitle = wsGuia.getCell('A1');
  gTitle.value = 'GUÍA OFICIAL DE PICTOGRAMAS DEL SISTEMA GLOBALMENTE ARMONIZADO (SGA - RES. 773/2021)';
  gTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  gTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF581C87' } };
  gTitle.alignment = { horizontal: 'center', vertical: 'middle' };
  wsGuia.getRow(1).height = 24;

  const gHeaders = ['CÓDIGO GHS', 'NOMBRE DEL PICTOGRAMA', 'TIPO DE PELIGRO', 'SIGNIFICADO & MEDIDAS PREVENTIVAS'];
  const gWidths = [16, 26, 22, 50];
  wsGuia.getRow(2).height = 22;
  gHeaders.forEach((h, idx) => {
    const colLetter = String.fromCharCode(65 + idx);
    const cell = wsGuia.getCell(`${colLetter}2`);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    wsGuia.getColumn(colLetter).width = gWidths[idx];
  });

  const pictogramsData = [
    ['GHS 01', 'Explosivo', 'Físico', 'Sustancias y mezclas autorreactivas y peróxidos orgánicos. Peligro de explosión en masa.'],
    ['GHS 02', 'Inflamable', 'Físico', 'Líquidos, sólidos o gases inflamables, aerosoles y sustancias que desprenden gases inflamables en contacto con agua.'],
    ['GHS 03', 'Comburente', 'Físico', 'Sustancias que facilitan o intensifican la combustión de otras materias (oxigenantes).'],
    ['GHS 04', 'Gas a Presión', 'Físico', 'Gases comprimidos, licuados, refrigerados o disueltos a presión. Peligro de explosión por calentamiento o congelación.'],
    ['GHS 05', 'Corrosivo', 'Físico / Salud', 'Corrosión para los metales, corrosión cutánea grave (quemaduras irreversibles) y lesiones oculares graves.'],
    ['GHS 06', 'Toxicidad Aguda', 'Salud', 'Toxicidad aguda oral, cutánea o por inhalación con consecuencias mortales o muy graves en concentraciones bajas.'],
    ['GHS 07', 'Nocivo / Irritante', 'Salud', 'Irritación cutánea u ocular, sensibilización cutánea, toxicidad específica con efectos narcóticos transitorios.'],
    ['GHS 08', 'Peligro Salud (CMR)', 'Salud', 'Carcinógeno, mutágeno, tóxico para la reproducción, sensibilizante respiratorio o peligro por aspiración.'],
    ['GHS 09', 'Medio Ambiente', 'Ambiental', 'Peligro agudo o crónico para el medio ambiente acuático y la fauna marina. Requiere contención de derrames.']
  ];

  pictogramsData.forEach((row, i) => {
    const rIdx = 3 + i;
    const r = wsGuia.getRow(rIdx);
    r.height = 24;
    row.forEach((v, cIdx) => {
      const colLetter = String.fromCharCode(65 + cIdx);
      const cell = wsGuia.getCell(`${colLetter}${rIdx}`);
      cell.value = v;
      cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF1E293B' } };
      cell.alignment = { vertical: 'middle', horizontal: cIdx === 0 || cIdx === 2 ? 'center' : 'left', wrapText: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' } };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };
      if (cIdx === 0) {
        cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF991B1B' } };
      }
    });
  });

  // Incrustar logo de la organización en esquina superior izquierda encima del nombre
  await embedOrganizationLogoInWorkbook(workbook, organization);

  // Generar y descargar archivo en navegador
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  const fileName = `Inventario_Sustancias_Quimicas_SGA_${orgName.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().substring(0, 10)}.xlsx`;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.URL.revokeObjectURL(url);
}
