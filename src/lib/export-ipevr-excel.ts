// src/lib/export-ipevr-excel.ts
/**
 * Generador y exportador de la Matriz IPEVR formulada en Excel (.xlsx)
 * Metodología Guía Técnica Colombiana GTC 45 (Segunda Actualización)
 * Decreto 1072 de 2015 Art. 2.2.4.6.15 y 2.2.4.6.24
 * Resolución 0312 de 2019 Estándar 4.1.1
 * AGAE SOLUTIONS
 */

import ExcelJS from 'exceljs';
import { Gtc45HazardItem } from '@/types/hazards-identification';
import { Organization, SstResponsibleProfile } from '@/types';
import {
  appendExcelSignatureBlock,
  buildStandardParties,
  embedOrganizationLogoInWorkbook,
  sanitizeExcelResponsibleName
} from './export-matrices-excel';

interface ExportIpevrExcelParams {
  hazards: Gtc45HazardItem[];
  organization?: Organization;
  sstResponsible?: SstResponsibleProfile;
}

export async function exportIpevrExcel({
  hazards,
  organization,
  sstResponsible
}: ExportIpevrExcelParams): Promise<void> {
  const orgName = sanitizeExcelResponsibleName(organization?.name, 'Mi Empresa');
  const orgNit = organization?.nit || '';
  const orgSite = organization?.sites?.[0]?.name || 'Sede Principal';

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AGAE SOLUTIONS - SG-SST';
  workbook.lastModifiedBy = 'Líder SG-SST / AGAE 360';
  workbook.created = new Date();
  workbook.modified = new Date();

  // =========================================================================
  // HOJA 1: MATRIZ IPEVR (GTC 45 FORMULADA)
  // =========================================================================
  const ws = workbook.addWorksheet('Matriz IPEVR GTC 45', {
    views: [{ state: 'frozen', xSplit: 5, ySplit: 7 }],
    pageSetup: {
      orientation: 'landscape',
      paperSize: 9, // A4
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0
    }
  });

  // Estilos de cabecera institucional
  ws.mergeCells('A1:AH1');
  const titleCell = ws.getCell('A1');
  titleCell.value = 'SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)  —  CÓDIGO: MT-SGSST-PEL-002  |  VERSIÓN: 01';
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } }; // Slate 900
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(1).height = 26;

  ws.mergeCells('A2:AH2');
  const subTitleCell = ws.getCell('A2');
  subTitleCell.value =
    'MATRIZ DE IDENTIFICACIÓN DE PELIGROS, EVALUACIÓN Y VALORACIÓN DE RIESGOS (IPEVR) — GTC 45 FORMULADA';
  subTitleCell.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  subTitleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC2410C' } }; // Orange 700
  subTitleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(2).height = 22;

  ws.mergeCells('A3:AH3');
  const infoCell1 = ws.getCell('A3');
  infoCell1.value = `  ${orgName.toUpperCase()} (NIT: ${orgNit})  |  SEDE: ${orgSite}  |  ACTIVIDAD ECONÓMICA: ${organization?.economicActivity || 'General'}  |  METODOLOGÍA: Guía Técnica Colombiana GTC 45`;
  infoCell1.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
  infoCell1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  infoCell1.alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getRow(3).height = 20;

  ws.mergeCells('A4:AH4');
  const infoCell2 = ws.getCell('A4');
  const todayStr = new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });
  infoCell2.value = `MARCO LEGAL: Dec. 1072/15 Art. 2.2.4.6.15 y 2.2.4.6.24 • Res. 0312/19 Estándar 4.1.1  |  FECHA EMISIÓN: ${todayStr}  |  DOCUMENTO CONTROLADO SG-SST`;
  infoCell2.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF475569' } };
  infoCell2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  infoCell2.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(4).height = 18;

  // Fila 5: Separador visual
  ws.getRow(5).height = 6;

  // Fila 6: Agrupadores temáticos superiores (Super-Headers)
  const superHeaders = [
    { start: 'A', end: 'G', label: '1. CARACTERIZACIÓN DEL PROCESO Y TAREA', bg: 'FF1E293B' },
    { start: 'H', end: 'I', label: '2. PELIGRO Y EFECTOS', bg: 'FF9A3412' },
    { start: 'J', end: 'L', label: '3. CONTROLES EXISTENTES', bg: 'FF0F766E' },
    { start: 'M', end: 'T', label: '4. EVALUACIÓN CUANTITATIVA DEL RIESGO (GTC 45 FORMULADA)', bg: 'FF1D4ED8' },
    { start: 'U', end: 'X', label: '5. CRITERIOS (EXPUESTOS)', bg: 'FF6D28D9' },
    { start: 'Y', end: 'Z', label: '6. CONSECUENCIA & NORMA', bg: 'FF334155' },
    { start: 'AA', end: 'AE', label: '7. MEDIDAS DE INTERVENCIÓN — JERARQUÍA DE CONTROLES (Dec. 1072 Art. 2.2.4.6.24)', bg: 'FF047857' },
    { start: 'AF', end: 'AH', label: '8. CONTROL & AUDITORÍA', bg: 'FF374151' }
  ];

  ws.getRow(6).height = 24;
  superHeaders.forEach(sh => {
    ws.mergeCells(`${sh.start}6:${sh.end}6`);
    const c = ws.getCell(`${sh.start}6`);
    c.value = sh.label;
    c.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: sh.bg } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = {
      top: { style: 'thin', color: { argb: 'FF000000' } },
      left: { style: 'thin', color: { argb: 'FF000000' } },
      bottom: { style: 'thin', color: { argb: 'FF000000' } },
      right: { style: 'thin', color: { argb: 'FF000000' } }
    };
  });

  // Fila 7: Columnas detalladas (Headers principales)
  const columnsDef = [
    { key: 'code', header: 'Código', width: 14, bg: 'FFE2E8F0', fontColor: 'FF0F172A', align: 'center' },
    { key: 'process', header: 'Proceso', width: 22, bg: 'FFE2E8F0', fontColor: 'FF0F172A', align: 'left' },
    { key: 'zone', header: 'Zona / Lugar', width: 20, bg: 'FFE2E8F0', fontColor: 'FF0F172A', align: 'left' },
    { key: 'activity', header: 'Actividad', width: 24, bg: 'FFE2E8F0', fontColor: 'FF0F172A', align: 'left' },
    { key: 'task', header: 'Tarea', width: 24, bg: 'FFE2E8F0', fontColor: 'FF0F172A', align: 'left' },
    { key: 'isRoutine', header: 'Rutinaria (S/N)', width: 13, bg: 'FFE2E8F0', fontColor: 'FF0F172A', align: 'center' },
    { key: 'classification', header: 'Clasificación', width: 20, bg: 'FFE2E8F0', fontColor: 'FF0F172A', align: 'left' },
    { key: 'hazardDescription', header: 'Descripción del Peligro', width: 34, bg: 'FFFFEDD5', fontColor: 'FF9A3412', align: 'left' },
    { key: 'possibleEffects', header: 'Efectos Posibles a la Salud', width: 30, bg: 'FFFFEDD5', fontColor: 'FF9A3412', align: 'left' },
    { key: 'controlSource', header: 'Fuente', width: 20, bg: 'FFCCFBF1', fontColor: 'FF0F766E', align: 'left' },
    { key: 'controlMedium', header: 'Medio', width: 20, bg: 'FFCCFBF1', fontColor: 'FF0F766E', align: 'left' },
    { key: 'controlWorker', header: 'Individuo / Trabajador', width: 22, bg: 'FFCCFBF1', fontColor: 'FF0F766E', align: 'left' },
    { key: 'nd', header: 'Nivel Deficiencia (ND)', width: 14, bg: 'FFDBEAFE', fontColor: 'FF1D4ED8', align: 'center' },
    { key: 'ne', header: 'Nivel Exposición (NE)', width: 14, bg: 'FFDBEAFE', fontColor: 'FF1D4ED8', align: 'center' },
    { key: 'np', header: 'Nivel Probabilidad [NP = ND*NE]', width: 18, bg: 'FFBFDBFE', fontColor: 'FF1E40AF', align: 'center', bold: true },
    { key: 'npInterp', header: 'Interpretación de Probabilidad', width: 20, bg: 'FFDBEAFE', fontColor: 'FF1D4ED8', align: 'center' },
    { key: 'nc', header: 'Nivel Consecuencia (NC)', width: 14, bg: 'FFDBEAFE', fontColor: 'FF1D4ED8', align: 'center' },
    { key: 'nr', header: 'Nivel Riesgo [NR = NP*NC]', width: 18, bg: 'FFBFDBFE', fontColor: 'FF1E40AF', align: 'center', bold: true },
    { key: 'riskInterp', header: 'Nivel de Riesgo (I, II, III, IV)', width: 18, bg: 'FFFEE2E2', fontColor: 'FF991B1B', align: 'center', bold: true },
    { key: 'acceptability', header: 'Aceptabilidad del Riesgo', width: 24, bg: 'FFFEE2E2', fontColor: 'FF991B1B', align: 'center', bold: true },
    { key: 'expPlant', header: 'Planta', width: 10, bg: 'FFF3E8FF', fontColor: 'FF6D28D9', align: 'center' },
    { key: 'expCont', header: 'Contratistas', width: 12, bg: 'FFF3E8FF', fontColor: 'FF6D28D9', align: 'center' },
    { key: 'expTemp', header: 'Temporales', width: 12, bg: 'FFF3E8FF', fontColor: 'FF6D28D9', align: 'center' },
    { key: 'expTotal', header: 'Total Expuestos [Fórmula]', width: 16, bg: 'FFE9D5FF', fontColor: 'FF581C87', align: 'center', bold: true },
    { key: 'worstConsequence', header: 'Peor Consecuencia Posible', width: 28, bg: 'FFF1F5F9', fontColor: 'FF334155', align: 'left' },
    { key: 'legalReq', header: 'Requisito Legal Específico', width: 28, bg: 'FFF1F5F9', fontColor: 'FF334155', align: 'left' },
    { key: 'intElim', header: '1. Eliminación', width: 24, bg: 'FFD1FAE5', fontColor: 'FF047857', align: 'left' },
    { key: 'intSubst', header: '2. Sustitución', width: 24, bg: 'FFD1FAE5', fontColor: 'FF047857', align: 'left' },
    { key: 'intEng', header: '3. Controles de Ingeniería', width: 28, bg: 'FFD1FAE5', fontColor: 'FF047857', align: 'left' },
    { key: 'intAdmin', header: '4. Controles Administrativos / Señalización', width: 30, bg: 'FFD1FAE5', fontColor: 'FF047857', align: 'left' },
    { key: 'intEpp', header: '5. Equipos y Elementos de Protección (EPP)', width: 28, bg: 'FFD1FAE5', fontColor: 'FF047857', align: 'left' },
    { key: 'evaluator', header: 'Evaluador Responsable', width: 22, bg: 'FFF1F5F9', fontColor: 'FF374151', align: 'left' },
    { key: 'evalDate', header: 'Fecha Evaluación', width: 14, bg: 'FFF1F5F9', fontColor: 'FF374151', align: 'center' },
    { key: 'status', header: 'Estado', width: 14, bg: 'FFF1F5F9', fontColor: 'FF374151', align: 'center' }
  ];

  ws.getRow(7).height = 36;
  columnsDef.forEach((col, idx) => {
    const colNumber = idx + 1;
    ws.getColumn(colNumber).width = col.width;
    const cell = ws.getCell(7, colNumber);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: col.fontColor } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: col.bg } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      left: { style: 'thin', color: { argb: 'FF94A3B8' } },
      bottom: { style: 'medium', color: { argb: 'FF475569' } },
      right: { style: 'thin', color: { argb: 'FF94A3B8' } }
    };
  });

  // =========================================================================
  // INSERTAR FILAS CON FÓRMULAS ACTIVAS DE EXCEL
  // =========================================================================
  const startRow = 8;
  hazards.forEach((h, index) => {
    const r = startRow + index;
    const row = ws.getRow(r);
    row.height = 32;

    const rowData: Record<number, any> = {
      1: h.code,
      2: h.process,
      3: h.zone,
      4: h.activity,
      5: h.task,
      6: h.isRoutine ? 'SÍ' : 'NO',
      7: h.classification.replace(/_/g, ' '),
      8: h.hazardDescription,
      9: h.possibleEffects,
      10: h.existingControls?.source || 'Ninguno',
      11: h.existingControls?.medium || 'Ninguno',
      12: h.existingControls?.worker || 'Ninguno',
      13: h.deficiencyLevel, // ND (Col M)
      14: h.exposureLevel,   // NE (Col N)
      // Col 15 (O) -> NP Formulado: =M{r}*N{r}
      15: { formula: `M${r}*N${r}`, result: h.probabilityLevel },
      // Col 16 (P) -> Interpretación NP Formulada según escala GTC 45:
      // >= 24 : Muy Alto (MA) | >= 10 : Alto (A) | >= 6 : Medio (M) | Otro : Bajo (B)
      16: {
        formula: `IF(O${r}>=24,"Muy Alto (MA)",IF(O${r}>=10,"Alto (A)",IF(O${r}>=6,"Medio (M)","Bajo (B)")))`,
        result: h.probabilityInterpretation
      },
      17: h.consequenceLevel, // NC (Col Q)
      // Col 18 (R) -> NR Formulado: =O{r}*Q{r} (NP * NC)
      18: { formula: `O${r}*Q${r}`, result: h.riskLevel },
      // Col 19 (S) -> Interpretación NR Formulada (GTC 45):
      // >= 600 : I | >= 150 : II | >= 40 : III | Otro : IV
      19: {
        formula: `IF(R${r}>=600,"I",IF(R${r}>=150,"II",IF(R${r}>=40,"III","IV")))`,
        result: h.riskInterpretation
      },
      // Col 20 (T) -> Aceptabilidad del Riesgo Formulada:
      // I: No Aceptable | II: No Aceptable o con control específico | III: Mejorable | IV: Aceptable
      20: {
        formula: `IF(S${r}="I","No Aceptable",IF(S${r}="II","No Aceptable o con control específico",IF(S${r}="III","Mejorable","Aceptable")))`,
        result: h.acceptability
      },
      21: h.exposedCount?.plant ?? 0,        // Col U
      22: h.exposedCount?.contractors ?? 0,  // Col V
      23: h.exposedCount?.temporary ?? 0,    // Col W
      // Col 24 (X) -> Total Expuestos Formulado: =SUM(U{r}:W{r})
      24: { formula: `SUM(U${r}:W${r})`, result: h.exposedCount?.total ?? 0 },
      25: h.worstConsequence || 'No especificada',
      26: h.associatedLegalRequirement || 'Decreto 1072 de 2015',
      27: h.interventionMeasures?.elimination || 'No viable técnicamente',
      28: h.interventionMeasures?.substitution || 'No aplica',
      29: h.interventionMeasures?.engineeringControls || 'No aplica',
      30: h.interventionMeasures?.administrativeControls || 'Capacitación y procedimiento',
      31: h.interventionMeasures?.epp || 'EPP básico certificado',
      32: h.evaluatorName || 'Líder SST',
      33: h.evaluationDate || todayStr,
      34: h.status || 'ACTIVO'
    };

    // Aplicar valores y estilos a cada celda de la fila
    for (let colIdx = 1; colIdx <= 34; colIdx++) {
      const cell = ws.getCell(r, colIdx);
      const val = rowData[colIdx];
      cell.value = val;
      cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF0F172A' } };

      const colDef = columnsDef[colIdx - 1];
      cell.alignment = {
        horizontal: (colDef?.align as any) || 'left',
        vertical: 'middle',
        wrapText: colIdx === 8 || colIdx === 9 || colIdx >= 25
      };

      // Bordes limpios tipo planilla Excel
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };

      // Resaltado de código
      if (colIdx === 1) {
        cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFC2410C' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF7ED' } };
      }

      // Resaltado visual en celdas de cálculo de riesgo
      if (colIdx === 15 || colIdx === 18) {
        // NP y NR
        cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF1E3A8A' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
      }

      // Nivel de Riesgo (I, II, III, IV) con colores semafóricos normativos
      if (colIdx === 19 || colIdx === 20) {
        if (h.riskInterpretation === 'I') {
          cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF991B1B' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } }; // Rose 100
        } else if (h.riskInterpretation === 'II') {
          cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF92400E' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } }; // Amber 100
        } else if (h.riskInterpretation === 'III') {
          cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF854D0E' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF9C3' } }; // Yellow 100
        } else {
          cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF065F46' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } }; // Emerald 100
        }
      }

      // Total expuestos resaltado en púrpura suave
      if (colIdx === 24) {
        cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF581C87' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3E8FF' } };
      }
    }
  });

  const lastDataRow = startRow + hazards.length - 1;

  // =========================================================================
  // FILA DE TOTALES Y RESUMEN FORMULADO AL FINAL DE LA MATRIZ
  // =========================================================================
  const summaryRowIndex = lastDataRow + 2;
  const summaryRow = ws.getRow(summaryRowIndex);
  summaryRow.height = 28;

  ws.mergeCells(`A${summaryRowIndex}:L${summaryRowIndex}`);
  const sumLabel = ws.getCell(`A${summaryRowIndex}`);
  sumLabel.value = `TOTALES Y RESUMEN GENERAL DE RIESGOS (${hazards.length} PELIGROS IDENTIFICADOS)`;
  sumLabel.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  sumLabel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  sumLabel.alignment = { horizontal: 'center', vertical: 'middle' };

  // Fórmulas de resumen
  // Col 18 (R): Promedio de NR
  const avgNrCell = ws.getCell(`R${summaryRowIndex}`);
  avgNrCell.value = {
    formula: `ROUND(AVERAGE(R${startRow}:R${lastDataRow}), 0)`,
    result: Math.round(hazards.reduce((acc, h) => acc + h.riskLevel, 0) / (hazards.length || 1))
  };
  avgNrCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  avgNrCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } };
  avgNrCell.alignment = { horizontal: 'center', vertical: 'middle' };

  // Col 19 (S): Críticos Nivel I
  const critCountCell = ws.getCell(`S${summaryRowIndex}`);
  critCountCell.value = {
    formula: `COUNTIF(S${startRow}:S${lastDataRow}, "I")`,
    result: hazards.filter(h => h.riskInterpretation === 'I').length
  };
  critCountCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  critCountCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDC2626' } };
  critCountCell.alignment = { horizontal: 'center', vertical: 'middle' };

  // Col 20 (T): Texto aclaratorio
  const critLabelCell = ws.getCell(`T${summaryRowIndex}`);
  critLabelCell.value = 'Riesgos Críticos Nivel I';
  critLabelCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF991B1B' } };
  critLabelCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
  critLabelCell.alignment = { horizontal: 'center', vertical: 'middle' };

  // Col 24 (X): Suma total de expuestos
  const totalExpCell = ws.getCell(`X${summaryRowIndex}`);
  totalExpCell.value = {
    formula: `SUM(X${startRow}:X${lastDataRow})`,
    result: hazards.reduce((acc, h) => acc + (h.exposedCount?.total || 0), 0)
  };
  totalExpCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  totalExpCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF6D28D9' } };
  totalExpCell.alignment = { horizontal: 'center', vertical: 'middle' };

  // Bloque Oficial de Firmas y Aprobación al final de la Matriz IPEVR
  appendExcelSignatureBlock(
    ws,
    summaryRowIndex + 1,
    34,
    buildStandardParties(organization, sstResponsible)
  );

  // =========================================================================
  // HOJA 2: TABLAS DE CRITERIOS Y ESCALAS GTC 45
  // =========================================================================
  const wsCriteria = workbook.addWorksheet('Criterios y Escalas GTC 45');
  wsCriteria.views = [{ showGridLines: true }];

  wsCriteria.mergeCells('A1:F1');
  const critTitle = wsCriteria.getCell('A1');
  critTitle.value = 'GUÍA TÉCNICA COLOMBIANA GTC 45 — TABLAS OFICIALES DE VALORACIÓN CUANTITATIVA';
  critTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  critTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  critTitle.alignment = { horizontal: 'center', vertical: 'middle' };
  wsCriteria.getRow(1).height = 24;

  // Tabla 1: Nivel de Deficiencia (ND)
  wsCriteria.mergeCells('A3:C3');
  const t1 = wsCriteria.getCell('A3');
  t1.value = 'TABLA 1. NIVEL DE DEFICIENCIA (ND)';
  t1.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  t1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
  wsCriteria.getRow(3).height = 20;

  const ndRows = [
    ['Nivel', 'Valor', 'Significado'],
    ['Muy Alto (MA)', 10, 'Se han detectado peligros que determinan como muy posible la generación de incidentes, o la eficacia de las medidas preventivas es nula.'],
    ['Alto (A)', 6, 'Se han detectado algunos peligros que pueden dar lugar a incidentes, o la eficacia de los controles es baja.'],
    ['Medio (M)', 2, 'Se han detectado peligros que pueden dar lugar a incidentes poco significativos, o la eficacia del conjunto de medidas es moderada.'],
    ['Sin Deficiencia', 0, 'No se ha detectado deficiencia alguna o la eficacia de las medidas de prevención existentes es alta.']
  ];

  ndRows.forEach((r, idx) => {
    const row = wsCriteria.getRow(4 + idx);
    row.values = r;
    row.font = { name: 'Calibri', size: 9, bold: idx === 0 };
    if (idx === 0) {
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
    }
  });

  // Tabla 2: Nivel de Exposición (NE)
  wsCriteria.mergeCells('A10:C10');
  const t2 = wsCriteria.getCell('A10');
  t2.value = 'TABLA 2. NIVEL DE EXPOSICIÓN (NE)';
  t2.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  t2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };

  const neRows = [
    ['Nivel', 'Valor', 'Significado'],
    ['Continua (EC)', 4, 'La situación de exposición se presenta sin interrupción o varias veces con tiempo prolongado durante la jornada laboral.'],
    ['Frecuente (EF)', 3, 'La situación de exposición se presenta varias veces durante la jornada por tiempos cortos.'],
    ['Ocasional (EO)', 2, 'La situación de exposición se presenta alguna vez durante la jornada laboral y por un periodo de tiempo corto.'],
    ['Esporádica (EE)', 1, 'La situación de exposición se presenta de manera eventual.']
  ];

  neRows.forEach((r, idx) => {
    const row = wsCriteria.getRow(11 + idx);
    row.values = r;
    row.font = { name: 'Calibri', size: 9, bold: idx === 0 };
    if (idx === 0) {
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCCFBF1' } };
    }
  });

  // Tabla 3: Nivel de Consecuencia (NC)
  wsCriteria.mergeCells('A17:C17');
  const t3 = wsCriteria.getCell('A17');
  t3.value = 'TABLA 3. NIVEL DE CONSECUENCIA (NC)';
  t3.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  t3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB91C1C' } };

  const ncRows = [
    ['Nivel', 'Valor', 'Significado de Daño Personal'],
    ['Mortal / Catastrófico (M)', 100, 'Muerte (1 o más trabajadores) o invalidez permanente total.'],
    ['Muy Grave (MG)', 60, 'Lesiones o enfermedades graves irreparables (Incapacidad permanente parcial o invalidez).'],
    ['Grave (G)', 25, 'Lesiones o enfermedades con incapacidad laboral temporal (ILT).'],
    ['Leve (L)', 10, 'Lesiones o enfermedades que no requieren incapacidad médica o primeros auxilios menores.']
  ];

  ncRows.forEach((r, idx) => {
    const row = wsCriteria.getRow(18 + idx);
    row.values = r;
    row.font = { name: 'Calibri', size: 9, bold: idx === 0 };
    if (idx === 0) {
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
    }
  });

  // Tabla 4: Niveles de Riesgo e Intervención (NR)
  wsCriteria.mergeCells('A24:D24');
  const t4 = wsCriteria.getCell('A24');
  t4.value = 'TABLA 4. NIVELES DE RIESGO E INTERVENCIÓN (NR) Y ACEPTABILIDAD';
  t4.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  t4.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC2410C' } };

  const nrRows = [
    ['Nivel', 'Rango NR', 'Aceptabilidad', 'Significado / Intervención Requerida'],
    ['I', '4000 - 600', 'No Aceptable', 'Situación crítica. Suspender actividades inmediatamente hasta que el riesgo esté bajo control. Intervención urgente requerida.'],
    ['II', '500 - 150', 'No Aceptable o con control específico', 'Corregir y adoptar medidas de control de inmediato. Si la actividad es crítica, establecer controles específicos antes de reanudar.'],
    ['III', '120 - 40', 'Mejorable', 'Mejorar si es posible. Sería conveniente justificar la intervención técnica y su rentabilidad.'],
    ['IV', '20', 'Aceptable', 'Mantener las medidas de control existentes, pero se deberían considerar soluciones o mejoras periódicas.']
  ];

  nrRows.forEach((r, idx) => {
    const row = wsCriteria.getRow(25 + idx);
    row.values = r;
    row.font = { name: 'Calibri', size: 9, bold: idx === 0 };
    if (idx === 0) {
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFEDD5' } };
    }
  });

  wsCriteria.getColumn(1).width = 24;
  wsCriteria.getColumn(2).width = 16;
  wsCriteria.getColumn(3).width = 30;
  wsCriteria.getColumn(4).width = 75;

  // Incrustar logo de la organización en esquina superior izquierda encima del nombre
  await embedOrganizationLogoInWorkbook(workbook, organization);

  // Generar y descargar el archivo en el navegador
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });

  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  const fileName = `Matriz_IPEVR_GTC45_${orgName.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().substring(0, 10)}.xlsx`;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.URL.revokeObjectURL(url);
}
