// src/lib/management-review-pdf.ts
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ManagementReviewAggregatedData,
  ManagementReviewSession
} from '@/types/management-review';
import { getSessionTypeLabel } from '@/lib/management-review-storage';
import { applyInstitutionalPdfChrome } from '@/lib/pdf-institutional-header';

export function buildManagementReviewActaPdf(
  session: ManagementReviewSession,
  data: ManagementReviewAggregatedData,
  companyLogo?: string
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 12;
  const topY = 38;
  let y = topY;

  // Datos generales
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, top: topY, bottom: 16 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [15, 118, 110], textColor: 255 },
    head: [['Campo', 'Información de la Jornada', 'Campo', 'Detalle']],
    body: [
      ['Empresa', data.companyName, 'NIT', data.companyNit],
      ['Fecha', session.acta.date, 'Modalidad', session.acta.modality],
      ['Lugar / Enlace', session.acta.location, 'Responsable SST', data.sstResponsibleName],
      ['Periodo Evaluado', session.periodLabel, 'Estado Acta', session.status],
      ['Tipo de Jornada', getSessionTypeLabel(session.sessionType), 'Consecutivo', session.acta.consecutive]
    ]
  });

  y = (doc as any).lastAutoTable.finalY + 6;

  // Objetivo
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('1. OBJETIVO DE LA JORNADA', margin, y);
  y += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const objLines = doc.splitTextToSize(session.acta.objective || 'Sin objetivo registrado.', pageWidth - margin * 2);
  doc.text(objLines, margin, y);
  y += objLines.length * 4 + 4;

  // Temas tratados
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('2. TEMAS TRATADOS', margin, y);
  y += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const topicsText = session.acta.topicsCovered.join('  |  ') || 'Revisión integral del SG-SST.';
  const topicLines = doc.splitTextToSize(topicsText, pageWidth - margin * 2);
  doc.text(topicLines, margin, y);
  y += topicLines.length * 4 + 5;

  // Conclusiones
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('3. CONCLUSIONES Y DICTAMEN', margin, y);
  y += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const conclLines = doc.splitTextToSize(
    session.acta.conclusions || 'Pendiente de registro de conclusiones finales.',
    pageWidth - margin * 2
  );
  doc.text(conclLines, margin, y);
  y += conclLines.length * 4 + 6;

  // Compromisos
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('4. COMPROMISOS Y PLAN DE ACCIÓN', margin, y);
  y += 3;
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, top: topY, bottom: 16 },
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [37, 35, 74], textColor: 255 },
    head: [['Compromiso', 'Responsable', 'Fecha Límite', 'Estado']],
    body:
      session.acta.commitments.length > 0
        ? session.acta.commitments.map(c => [c.description, c.responsible, c.dueDate, c.status])
        : [['Sin compromisos registrados', '-', '-', '-']]
  });

  y = (doc as any).lastAutoTable.finalY + 7;

  // Participantes y firmas individuales
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('5. REGISTRO DE ASISTENCIA Y FIRMAS INDIVIDUALES', margin, y);
  y += 3;

  const attendees = session.acta.attendees;
  const attendeeRows =
    attendees.length > 0
      ? attendees.map((a, idx) => [
          String(idx + 1),
          a.name,
          a.role,
          a.docNumber || '-',
          a.organization || data.companyName,
          ''
        ])
      : [['1', '________________________', '________________', '__________', data.companyName, '']];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, top: topY, bottom: 16 },
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 3, minCellHeight: 14, valign: 'middle' },
    headStyles: { fillColor: [15, 118, 110], textColor: 255 },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      5: { cellWidth: 42 }
    },
    head: [['#', 'Nombre Completo', 'Cargo', 'Identificación', 'Organización', 'Firma']],
    body: attendeeRows,
    didDrawCell: hookData => {
      if (hookData.section === 'body' && hookData.column.index === 5) {
        const att = attendees[hookData.row.index];
        if (att?.signatureDataUrl) {
          try {
            doc.addImage(
              att.signatureDataUrl,
              'PNG',
              hookData.cell.x + 2,
              hookData.cell.y + 1.5,
              36,
              11
            );
          } catch {
            // ignore invalid dataUrl
          }
        }
      }
    }
  });

  applyInstitutionalPdfChrome(doc, {
    title: 'ACTA DE REUNIÓN Y ASISTENCIA — RENDICIÓN DE CUENTAS Y REVISIÓN POR LA ALTA DIRECCIÓN',
    code: session.acta.consecutive,
    version: 'V001',
    date: session.acta.date,
    status: session.status,
    responsible: data.sstResponsibleName,
    companyName: data.companyName,
    companyNit: data.companyNit,
    companyLogo
  });

  doc.save(`${session.acta.consecutive}_${session.year}.pdf`);
}
