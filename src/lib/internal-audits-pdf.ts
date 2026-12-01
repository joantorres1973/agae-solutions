// src/lib/internal-audits-pdf.ts
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { InternalAuditDossier } from '@/types/internal-audits';
import { computeAuditMetrics } from '@/lib/internal-audits-storage';
import { applyInstitutionalPdfChrome } from '@/lib/pdf-institutional-header';

function clean(v?: string | null, fallback = 'Pendiente por registrar'): string {
  const s = (v ?? '').toString().trim();
  return s.length > 0 ? s : fallback;
}

function drawCorporateChrome(
  doc: jsPDF,
  title: string,
  code: string,
  version: string,
  date: string,
  companyName: string,
  companyNit: string,
  logo?: string
) {
  applyInstitutionalPdfChrome(doc, {
    title,
    code,
    version,
    date,
    status: 'VIGENTE',
    responsible: 'Auditor Líder SG-SST',
    companyName,
    companyNit,
    companyLogo: logo
  });
}

export function buildAuditPlanPdf(dossier: InternalAuditDossier, logo?: string) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const marginX = 14;
  const topY = 38;

  autoTable(doc, {
    startY: topY,
    margin: { left: marginX, right: marginX, top: topY, bottom: 18 },
    theme: 'grid',
    styles: { fontSize: 7.8, cellPadding: 2.2 },
    body: [
      ['Código Auditoría', dossier.consecutive, 'Tipo / Modalidad', `${dossier.kind} • ${dossier.modality}`],
      ['Empresa / NIT', `${dossier.companyName} (${dossier.companyNit})`, 'Sede / Periodo', `${dossier.siteName} (${dossier.auditedPeriod})`],
      ['Norma Evaluada', dossier.checklistType === 'ISO_45001_2018' ? 'ISO 45001:2018' : 'SG-SST Colombia (Res. 0312 + Dec. 1072)', 'Fecha / Duración', `${dossier.scheduledDate} ${dossier.startTime} (${dossier.durationHours}h)`],
      ['Auditor Líder', `${dossier.leadAuditorName} (${dossier.leadAuditorQualification})`, 'Equipo / Responsables', `${dossier.auditTeam.join(', ') || 'Auditor único'} / ${dossier.processOwners.join(', ') || 'Líderes de proceso'}`],
      ['Objetivo', dossier.objective, 'Alcance', dossier.scope],
      ['Metodología y Recursos', dossier.methodologyAndResources, 'Procesos / Áreas', dossier.processesAndAreas.join(', ') || 'Todos los procesos']
    ]
  });

  const afterInfo = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  autoTable(doc, {
    startY: afterInfo,
    margin: { left: marginX, right: marginX, top: topY, bottom: 18 },
    theme: 'grid',
    styles: { fontSize: 7.6, cellPadding: 2 },
    headStyles: { fillColor: [67, 56, 202], textColor: [255, 255, 255] },
    head: [['Hora', 'Proceso / Área', 'Actividad de Auditoría', 'Auditor', 'Responsable del Área']],
    body:
      dossier.schedule.length > 0
        ? dossier.schedule.map(s => [s.timeRange, s.processOrArea, s.activity, s.auditorName, s.areaResponsible])
        : [['Por definir', 'General', 'Apertura, verificación en campo y cierre', dossier.leadAuditorName, 'Líder de proceso']]
  });

  drawCorporateChrome(
    doc,
    'PLAN DE AUDITORÍA INTERNA SG-SST',
    `PLAN-${dossier.consecutive}`,
    'V001',
    dossier.scheduledDate,
    dossier.companyName,
    dossier.companyNit,
    logo
  );

  const fileName = `Plan_Auditoria_${dossier.consecutive}_V001.pdf`;
  return { doc, fileName, dataUri: doc.output('datauristring') };
}

export function buildAuditFinalReportPdf(
  dossier: InternalAuditDossier,
  acpmActions: Array<{ id: string; code?: string; title?: string; status: string; dueDate?: string }>,
  logo?: string
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const topY = 38;
  let y = topY;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 18) {
      doc.addPage();
      y = topY;
    }
  };

  const addSection = (num: string, title: string) => {
    ensureSpace(12);
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(marginX, y, contentWidth, 6.5, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(255, 255, 255);
    doc.text(`${num}. ${title.toUpperCase()}`, marginX + 3, y + 4.5);
    y += 9;
  };

  const addText = (text: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(clean(text), contentWidth - 2);
    for (const line of lines) {
      ensureSpace(5);
      doc.text(line, marginX + 1, y);
      y += 4.3;
    }
    y += 2;
  };

  const metrics = computeAuditMetrics(dossier.items);

  // 1-7. Ficha General de Auditoría
  addSection('1-7', 'Identificación, Alcance, Criterios, Equipo y Procesos Auditados');
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX, top: topY, bottom: 18 },
    theme: 'grid',
    styles: { fontSize: 7.6, cellPadding: 2 },
    body: [
      ['1. Empresa / NIT', `${dossier.companyName} (${dossier.companyNit})`, '2. Código / Modalidad', `${dossier.consecutive} • ${dossier.kind} (${dossier.modality})`],
      ['3. Objetivo y Alcance', `${dossier.objective} — ${dossier.scope}`, '4. Criterios / Normas', dossier.criteriaSummary],
      ['5. Equipo Auditor', `${dossier.leadAuditorName} (${dossier.leadAuditorQualification})`, '6. Fecha y Metodología', `${dossier.scheduledDate} • ${dossier.methodologyAndResources}`],
      ['7. Procesos y Sedes', `${dossier.siteName}: ${dossier.processesAndAreas.join(', ') || 'General'}`, 'Versión / Estado', `${dossier.reportVersion || 'V001'} • ${dossier.status.replace(/_/g, ' ')}`]
    ]
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

  // 8-10. Resumen Ejecutivo y Resultados por Norma
  addSection('8-10', 'Resumen Ejecutivo y Resultados del Checklist por Norma');
  addText(clean(dossier.executiveSummary, 'Resumen ejecutivo pendiente de redacción por el auditor líder.'));
  const normRows: string[][] = [
    ['Consolidado Auditoría', String(metrics.applicableCount), `${metrics.progressPercent}%`, String(metrics.conformingCount), String(metrics.nonConformingCount), metrics.compliancePercent !== null ? `${metrics.compliancePercent}%` : 'Pendiente']
  ];
  if (dossier.checklistType === 'SG_SST_COLOMBIA') {
    normRows.push(
      ['Resolución 0312 de 2019', String(metrics.byNorm.RES_0312.total), `${metrics.byNorm.RES_0312.total > 0 ? Math.round((metrics.byNorm.RES_0312.verified / metrics.byNorm.RES_0312.total) * 100) : 0}%`, String(metrics.byNorm.RES_0312.conforming), '-', metrics.byNorm.RES_0312.compliancePercent !== null ? `${metrics.byNorm.RES_0312.compliancePercent}%` : 'Pendiente'],
      ['Decreto 1072 de 2015', String(metrics.byNorm.DEC_1072.total), `${metrics.byNorm.DEC_1072.total > 0 ? Math.round((metrics.byNorm.DEC_1072.verified / metrics.byNorm.DEC_1072.total) * 100) : 0}%`, String(metrics.byNorm.DEC_1072.conforming), '-', metrics.byNorm.DEC_1072.compliancePercent !== null ? `${metrics.byNorm.DEC_1072.compliancePercent}%` : 'Pendiente']
    );
  }
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX, top: topY, bottom: 18 },
    theme: 'grid',
    styles: { fontSize: 7.5, cellPadding: 2 },
    headStyles: { fillColor: [67, 56, 202], textColor: [255, 255, 255] },
    head: [['Alcance / Norma', 'Aplicables', 'Avance', 'Conformes', 'No Conformes', 'Cumplimiento']],
    body: normRows
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

  // 11-15. Detalle de Conformidades, No Conformidades, Observaciones, OM y Evidencias
  addSection('11-15', 'Detalle de Criterios Evaluados y Evidencias Objetivas');
  const evaluated = dossier.items.filter(i => i.result !== 'PENDIENTE');
  if (evaluated.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.1, cellPadding: 1.8 },
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] },
      head: [['Numeral', 'Norma', 'Resultado', 'Evidencia Objetiva / Observaciones']],
      body: evaluated.map(i => [
        i.numeral,
        i.normVersion,
        i.result.replace(/_/g, ' '),
        `${clean(i.objectiveEvidence, i.nonApplicableJustification || 'Sin evidencia registrada')}${i.observations ? `\nObs: ${i.observations}` : ''}`
      ])
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
  } else {
    addText('No hay criterios evaluados todavía en el checklist.');
  }

  // 16-18. Conclusiones, Recomendaciones y Referencias ACPM
  addSection('16-18', 'Conclusiones, Recomendaciones y Hallazgos en ACPM');
  addText(`Conclusiones: ${clean(dossier.conclusions)}`);
  addText(`Recomendaciones: ${clean(dossier.recommendations)}`);

  const linkedItems = dossier.items.filter(i => i.linkedAcpmCode || i.linkedAcpmId);
  if (linkedItems.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.3, cellPadding: 2 },
      headStyles: { fillColor: [185, 28, 28], textColor: [255, 255, 255] },
      head: [['Código ACPM', 'Numeral', 'Clasificación', 'Estado en ACPM']],
      body: linkedItems.map(i => {
        const acpm = acpmActions.find(a => a.id === i.linkedAcpmId || a.code === i.linkedAcpmCode);
        return [i.linkedAcpmCode || i.linkedAcpmId || 'ACPM', i.numeral, i.result.replace(/_/g, ' '), acpm?.status || 'Sincronizado en ACPM'];
      })
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
  }

  // 18B. Reuniones de Apertura y Cierre (Listado individual de participantes para firma)
  const renderMeetingPdf = (label: string, meeting: InternalAuditDossier['openingMeeting']) => {
    addSection(label === 'Reunión de Apertura' ? '18A' : '18B', `${label} — Asistentes y Firmas (${meeting.date || 'Por definir'})`);
    if (meeting.conclusionsAndRecommendations) {
      addText(meeting.conclusionsAndRecommendations);
    }
    const attendeeList =
      meeting.attendees && meeting.attendees.length > 0
        ? meeting.attendees
        : (meeting.participants || '')
            .split(',')
            .map(s => s.trim())
            .filter(Boolean)
            .map((name, idx) => ({ id: `p-${idx}`, name, roleOrArea: 'Participante', signatureDataUrl: undefined }));

    const rows =
      attendeeList.length > 0
        ? attendeeList
        : [
            { id: 'empty-1', name: '', roleOrArea: '', signatureDataUrl: undefined },
            { id: 'empty-2', name: '', roleOrArea: '', signatureDataUrl: undefined },
            { id: 'empty-3', name: '', roleOrArea: '', signatureDataUrl: undefined }
          ];

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.5, cellPadding: 2.5, minCellHeight: 13, valign: 'middle' },
      headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255] },
      head: [['N°', 'Nombre del Participante', 'Cargo / Área', 'Firma (Digital o Física)']],
      body: rows.map((att, idx) => [
        String(idx + 1),
        att.name || '_______________________________',
        att.roleOrArea || '___________________',
        att.signatureDataUrl ? '' : ''
      ]),
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 65 },
        2: { cellWidth: 52 },
        3: { cellWidth: 55 }
      },
      didDrawCell: data => {
        if (data.section === 'body' && data.column.index === 3) {
          const att = rows[data.row.index];
          if (att?.signatureDataUrl && att.signatureDataUrl.startsWith('data:image/')) {
            try {
              doc.addImage(
                att.signatureDataUrl,
                'PNG',
                data.cell.x + 2,
                data.cell.y + 1.5,
                Math.min(data.cell.width - 4, 34),
                Math.min(data.cell.height - 3, 10)
              );
            } catch {
              // ignore invalid image
            }
          }
        }
      }
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
  };

  renderMeetingPdf('Reunión de Apertura', dossier.openingMeeting);
  renderMeetingPdf('Reunión de Cierre', dossier.closingMeeting);

  // 19. Firmas y Aprobación
  addSection('19', 'Firmas y Aprobación del Informe');
  ensureSpace(28);
  doc.setDrawColor(148, 163, 184);
  doc.roundedRect(marginX, y, 88, 22, 1, 1);
  doc.roundedRect(marginX + 94, y, 88, 22, 1, 1);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Auditor Líder', marginX + 3, y + 5);
  doc.text('Aprobación / Representante Empresa', marginX + 97, y + 5);
  doc.setFont('helvetica', 'normal');
  doc.text(dossier.leadAuditorName || 'Por asignar', marginX + 3, y + 17);
  doc.text(dossier.approvedBy || 'Pendiente de aprobación', marginX + 97, y + 17);

  drawCorporateChrome(
    doc,
    'INFORME FINAL DE AUDITORÍA INTERNA',
    dossier.consecutive,
    dossier.reportVersion || 'V001',
    dossier.approvedAt || dossier.scheduledDate,
    dossier.companyName,
    dossier.companyNit,
    logo
  );

  const fileName = `Informe_Auditoria_${dossier.consecutive}_${dossier.reportVersion || 'V001'}.pdf`;
  return { doc, fileName, dataUri: doc.output('datauristring') };
}

export async function exportAuditStatisticsExcel(
  dossiers: InternalAuditDossier[],
  companyName: string
): Promise<void> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Resumen Auditorías');
  ws.addRow(['EMPRESA', companyName]);
  ws.addRow(['Código', 'Fecha', 'Norma', 'Modalidad', 'Sede', 'Avance %', 'Cumplimiento %', 'Conformes', 'No Conformes', 'Observaciones', 'Oportunidades Mejora', 'Estado']);
  ws.getRow(2).font = { bold: true };

  dossiers.forEach(d => {
    const m = computeAuditMetrics(d.items);
    ws.addRow([
      d.consecutive,
      d.scheduledDate,
      d.checklistType === 'ISO_45001_2018' ? 'ISO 45001:2018' : 'SG-SST (0312 + 1072)',
      d.modality,
      d.siteName,
      m.progressPercent,
      m.compliancePercent ?? 'Sin verificar',
      m.conformingCount,
      m.nonConformingCount,
      m.observationCount,
      m.improvementCount,
      d.status
    ]);
  });

  ws.columns.forEach(col => {
    col.width = 18;
  });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Estadisticas_Auditorias_${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
