// src/lib/export-acpm-excel.ts
/**
 * Exportador oficial de la Matriz ACPM formulada en Excel (.xlsx)
 * Decreto 1072 de 2015 Art. 2.2.4.6.33 (Acciones Preventivas y Correctivas)
 * Resolución 0312 de 2019 Estándar 2.5.1 / 2.11.1
 * Ciclo PHVA & Trazabilidad de Origen
 * AGAE SOLUTIONS
 */

import ExcelJS from 'exceljs';
import { AcpmAction, Organization, SstResponsibleProfile } from '@/types';
import { getAcpmStage, getAcpmDueDateStatus } from '@/components/acpm/AcpmEngine';
import {
  appendExcelSignatureBlock,
  buildStandardParties,
  embedOrganizationLogoInWorkbook,
  sanitizeExcelResponsibleName
} from './export-matrices-excel';

interface ExportAcpmExcelParams {
  actions: AcpmAction[];
  organization?: Organization;
  sstResponsible?: SstResponsibleProfile;
}

export async function exportAcpmExcel({
  actions,
  organization,
  sstResponsible
}: ExportAcpmExcelParams): Promise<void> {
  const orgName = sanitizeExcelResponsibleName(organization?.name, 'Mi Empresa');
  const orgNit = organization?.nit || '';
  const orgSite = organization?.sites?.[0]?.name || 'Sede Principal';

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AGAE SOLUTIONS - SG-SST';
  workbook.lastModifiedBy = 'Líder SG-SST / AGAE 360+';
  workbook.created = new Date();
  workbook.modified = new Date();

  // =========================================================================
  // HOJA 1: MATRIZ ACPM (GESTIÓN INTEGRAL DE HALLAZGOS Y ACCIONES)
  // =========================================================================
  const ws = workbook.addWorksheet('Matriz ACPM PHVA', {
    views: [{ state: 'frozen', xSplit: 2, ySplit: 7 }],
    pageSetup: {
      orientation: 'landscape',
      paperSize: 9 // A4
    }
  });

  // Configuración de anchos de columna
  ws.columns = [
    { key: 'item', width: 6 },
    { key: 'code', width: 16 },
    { key: 'title', width: 36 },
    { key: 'origin', width: 16 },
    { key: 'module', width: 14 },
    { key: 'responsible', width: 22 },
    { key: 'openDate', width: 14 },
    { key: 'dueDate', width: 14 },
    { key: 'closeDate', width: 14 },
    { key: 'stage', width: 18 },
    { key: 'status', width: 18 },
    { key: 'priority', width: 12 },
    { key: 'requirement', width: 30 },
    { key: 'method', width: 16 },
    { key: 'rootCause', width: 38 },
    { key: 'immediate', width: 32 },
    { key: 'corrective', width: 36 },
    { key: 'evidencesCount', width: 12 },
    { key: 'verificationResult', width: 16 },
    { key: 'verifier', width: 24 }
  ];

  // 1. Encabezado institucional
  ws.mergeCells('A1:T1');
  const titleCell = ws.getCell('A1');
  titleCell.value = 'AGAE INTEGRAL 360+ | SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO';
  titleCell.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  titleCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0D5A4C' } // Teal oscuro corporativo
  };
  ws.getRow(1).height = 26;

  ws.mergeCells('A2:T2');
  const subtitleCell = ws.getCell('A2');
  subtitleCell.value = 'MATRIZ CENTRAL DE ACCIONES CORRECTIVAS, PREVENTIVAS Y DE MEJORA (ACPM)';
  subtitleCell.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  subtitleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  subtitleCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF00897B' } // Teal medio corporativo
  };
  ws.getRow(2).height = 22;

  ws.mergeCells('A3:T3');
  const legalCell = ws.getCell('A3');
  legalCell.value = `  ${orgName.toUpperCase()} (NIT: ${orgNit})  |  Sede: ${orgSite}  |  Dec. 1072/2015 Art. 2.2.4.6.33 • Res. 0312/2019`;
  legalCell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
  legalCell.alignment = { horizontal: 'left', vertical: 'middle' };
  legalCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF1F5F9' }
  };
  ws.getRow(3).height = 20;

  // Metadata empresa
  ws.mergeCells('A4:J4');
  ws.getCell('A4').value = `Empresa: ${orgName} | NIT: ${orgNit} | Sede: ${orgSite}`;
  ws.getCell('A4').font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF0F172A' } };
  ws.getCell('A4').alignment = { vertical: 'middle' };

  ws.mergeCells('K4:T4');
  ws.getCell('K4').value = `Fecha de emisión: ${new Date().toISOString().split('T')[0]} | Total acciones: ${actions.length}`;
  ws.getCell('K4').font = { name: 'Arial', size: 9, color: { argb: 'FF475569' } };
  ws.getCell('K4').alignment = { horizontal: 'right', vertical: 'middle' };
  ws.getRow(4).height = 18;

  // Fila vacía
  ws.getRow(5).height = 6;

  // 2. Encabezados de tabla
  const headers = [
    'No.',
    'Código ACPM',
    'Hallazgo / Descripción',
    'Origen',
    'Módulo',
    'Responsable',
    'F. Apertura',
    'F. Límite',
    'F. Cierre',
    'Etapa PHVA',
    'Estado',
    'Prioridad',
    'Requisito Asociado',
    'Método Causa',
    'Causa Raíz Identificada',
    'Acción Inmediata',
    'Acción Correctiva (Fondo)',
    'Evidencias',
    'Resultado Eficacia',
    'Verificado Por'
  ];

  const headerRow = ws.getRow(6);
  headers.forEach((h, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0D8267' } // Verde esmeralda corporativo
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
    };
  });
  headerRow.height = 28;

  // 3. Filas de datos
  actions.forEach((act, idx) => {
    const rowNum = idx + 7;
    const r = ws.getRow(rowNum);
    const stage = getAcpmStage(act);
    const dueInfo = getAcpmDueDateStatus(act);

    const stageLabel =
      stage === 'ANALISIS' ? '1. Análisis de Causa' :
      stage === 'PLAN_ACCION' ? '2. Plan de Acción' :
      stage === 'EJECUCION' ? '3. Ejecución' :
      stage === 'VERIFICACION' ? '4. Verificación' : '5. Cierre Formal';

    const statusLabel =
      act.status === 'CERRADA' ? 'Cerrada (Eficaz)' :
      act.status === 'PENDIENTE_VERIFICACION' ? 'En Verificación' :
      act.status === 'EN_EJECUCION' ? 'En Ejecución' :
      act.status === 'EN_ANALISIS' ? 'En Análisis' :
      act.status === 'REABIERTA' ? 'Reabierta' :
      dueInfo.isOverdue ? 'Vencida' : 'Abierta';

    const rootCauseText = act.whysAnalysis?.rootCauseConclusion ||
      act.ishikawaAnalysis?.rootCauseConclusion ||
      (act.rootCauses && act.rootCauses.length > 0 ? act.rootCauses[act.rootCauses.length - 1] : 'Por definir');

    r.getCell(1).value = idx + 1;
    r.getCell(2).value = act.code;
    r.getCell(3).value = act.title;
    r.getCell(4).value = act.originEntityCode || act.findingCode || 'Directo';
    r.getCell(5).value = act.originModule;
    r.getCell(6).value = sanitizeExcelResponsibleName(act.responsibleName, sstResponsible?.fullName || 'Responsable SG-SST');
    r.getCell(7).value = act.openDate || new Date().toISOString().substring(0, 10);
    r.getCell(8).value = act.dueDate;
    r.getCell(9).value = act.verifiedAt ? act.verifiedAt.split(' ')[0] : (act.status === 'CERRADA' ? new Date().toISOString().substring(0, 10) : '-');
    r.getCell(10).value = stageLabel;
    r.getCell(11).value = statusLabel;
    r.getCell(12).value = act.priority || 'ALTA';
    r.getCell(13).value = act.associatedRequirement;
    r.getCell(14).value = act.causeAnalysisMethod === '5_WHY' ? '5 Porqués' : act.causeAnalysisMethod === 'ISHIKAWA' ? 'Ishikawa 6M' : 'Árbol de causas';
    r.getCell(15).value = rootCauseText;
    r.getCell(16).value = act.immediateAction;
    r.getCell(17).value = act.correctiveAction;
    r.getCell(18).value = (act.evidences || []).length;
    r.getCell(19).value = act.verificationResult || (act.status === 'CERRADA' ? 'EFICAZ' : 'PENDIENTE');
    r.getCell(20).value = sanitizeExcelResponsibleName(act.verifiedBy, act.status === 'CERRADA' ? (sstResponsible?.fullName || 'Responsable SG-SST') : 'Pendiente');

    // Estilos de fila
    r.alignment = { vertical: 'middle', wrapText: true };
    r.font = { name: 'Arial', size: 8.5 };
    r.height = 24;

    // Colores condicionales según estado
    const statusCell = r.getCell(11);
    if (act.status === 'CERRADA') {
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
      statusCell.font = { name: 'Arial', size: 8.5, bold: true, color: { argb: 'FF065F46' } };
    } else if (dueInfo.isOverdue) {
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
      statusCell.font = { name: 'Arial', size: 8.5, bold: true, color: { argb: 'FF991B1B' } };
    } else if (act.status === 'EN_EJECUCION') {
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFEDD5' } };
      statusCell.font = { name: 'Arial', size: 8.5, bold: true, color: { argb: 'FF9A3412' } };
    }

    // Bordes
    for (let c = 1; c <= 20; c++) {
      r.getCell(c).border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };
    }
  });

  // Fila de Resumen Formulado en la Hoja 1 + Bloque de Firmas
  const startRow = 7;
  const lastDataRow = Math.max(startRow, startRow + actions.length - 1);
  const sumRowIdx = lastDataRow + 1;
  ws.getRow(sumRowIdx).height = 26;

  ws.mergeCells(`A${sumRowIdx}:I${sumRowIdx}`);
  const sumLbl = ws.getCell(`A${sumRowIdx}`);
  sumLbl.value = `TOTAL ACCIONES ACPM Y RESUMEN DE CIERRE EFICAZ [FÓRMULAS ACTIVAS]:`;
  sumLbl.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
  sumLbl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  sumLbl.alignment = { horizontal: 'right', vertical: 'middle' };

  const cJ = ws.getCell(`J${sumRowIdx}`);
  cJ.value = { formula: `COUNTA(B${startRow}:B${lastDataRow})`, result: actions.length };
  cJ.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  cJ.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
  cJ.alignment = { horizontal: 'center', vertical: 'middle' };

  const closedTotal = actions.filter(a => a.status === 'CERRADA').length;
  const cK = ws.getCell(`K${sumRowIdx}`);
  cK.value = { formula: `COUNTIF(K${startRow}:K${lastDataRow},"Cerrada (Eficaz)")`, result: closedTotal };
  cK.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  cK.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF047857' } };
  cK.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(`L${sumRowIdx}:Q${sumRowIdx}`);
  const cL = ws.getCell(`L${sumRowIdx}`);
  cL.value = 'TOTAL EVIDENCIAS ADJUNTAS [SUM] / % EFICACIA DE CIERRE:';
  cL.font = { name: 'Arial', size: 8.5, bold: true, color: { argb: 'FFFFFFFF' } };
  cL.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
  cL.alignment = { horizontal: 'right', vertical: 'middle' };

  const totalEv = actions.reduce((s, a) => s + (a.evidences?.length || 0), 0);
  const cR = ws.getCell(`R${sumRowIdx}`);
  cR.value = { formula: `SUM(R${startRow}:R${lastDataRow})`, result: totalEv };
  cR.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
  cR.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0369A1' } };
  cR.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(`S${sumRowIdx}:T${sumRowIdx}`);
  const cS = ws.getCell(`S${sumRowIdx}`);
  cS.value = {
    formula: `IF(J${sumRowIdx}=0,0,K${sumRowIdx}/J${sumRowIdx})`,
    result: actions.length > 0 ? closedTotal / actions.length : 0
  };
  cS.numFmt = '0.0%';
  cS.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF065F46' } };
  cS.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
  cS.alignment = { horizontal: 'center', vertical: 'middle' };

  appendExcelSignatureBlock(
    ws,
    sumRowIdx + 1,
    20,
    buildStandardParties(organization, sstResponsible)
  );

  // =========================================================================
  // HOJA 2: ESTADÍSTICAS E INDICADORES PHVA
  // =========================================================================
  const statsWs = workbook.addWorksheet('Indicadores PHVA', {
    pageSetup: { orientation: 'portrait', paperSize: 9 }
  });

  statsWs.columns = [
    { key: 'metric', width: 34 },
    { key: 'value', width: 16 },
    { key: 'percent', width: 16 }
  ];

  statsWs.mergeCells('A1:C1');
  statsWs.getCell('A1').value = 'INDICADORES CLAVE DE GESTIÓN ACPM (DECRETO 1072 / RES. 0312)';
  statsWs.getCell('A1').font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  statsWs.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
  statsWs.getCell('A1').fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0D5A4C' }
  };
  statsWs.getRow(1).height = 24;

  const total = actions.length || 1;
  const closedCount = actions.filter(a => a.status === 'CERRADA').length;
  const inExecCount = actions.filter(a => a.status === 'EN_EJECUCION').length;
  const overdueCount = actions.filter(a => getAcpmDueDateStatus(a).isOverdue).length;
  const openCount = actions.filter(a => a.status === 'ABIERTA' && !getAcpmDueDateStatus(a).isOverdue).length;
  const inVerifyCount = actions.filter(a => a.status === 'PENDIENTE_VERIFICACION').length;

  const metricsData = [
    ['Total de Hallazgos y Acciones ACPM', total, '100%'],
    ['Acciones Cerradas como Eficaces', closedCount, `${Math.round((closedCount / total) * 100)}%`],
    ['Acciones en Ejecución', inExecCount, `${Math.round((inExecCount / total) * 100)}%`],
    ['Acciones Vencidas (Alerta Crítica)', overdueCount, `${Math.round((overdueCount / total) * 100)}%`],
    ['Acciones Abiertas en Plazo', openCount, `${Math.round((openCount / total) * 100)}%`],
    ['Acciones en Proceso de Verificación', inVerifyCount, `${Math.round((inVerifyCount / total) * 100)}%`]
  ];

  statsWs.getRow(3).values = ['Indicador de Gestión', 'Cantidad', 'Proporción'];
  statsWs.getRow(3).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  statsWs.getRow(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF00897B' } };

  metricsData.forEach((item, idx) => {
    const row = statsWs.getRow(idx + 4);
    row.values = item;
    row.font = { name: 'Arial', size: 9 };
    for (let c = 1; c <= 3; c++) {
      row.getCell(c).border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };
    }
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
  anchor.download = `Matriz_ACPM_AGAE360_${new Date().toISOString().split('T')[0]}.xlsx`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.URL.revokeObjectURL(url);
}
