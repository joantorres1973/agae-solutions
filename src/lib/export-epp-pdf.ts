// src/lib/export-epp-pdf.ts
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { EppDeliveryRecord, SmartRoleEppMatrix } from '@/types/prevention-controls';
import { Organization } from '@/types';
import { EppDocumentExportMeta } from './export-epp-excel';
import { applyInstitutionalPdfChrome } from './pdf-institutional-header';

export function exportGeneralEppMatrixPdf(
  matrices: SmartRoleEppMatrix[],
  organization: Organization,
  docMeta?: EppDocumentExportMeta
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const companyName = docMeta?.companyName || organization.name || 'Organización SG-SST';
  const companyNit = docMeta?.companyNit || organization.nit || 'N/A';
  const version = docMeta?.version || matrices[0]?.version || 'V001';
  const elaboratedAt =
    docMeta?.elaboratedAt || matrices[0]?.elaboratedAt || new Date().toISOString().split('T')[0];
  const elaboratedBy = docMeta?.elaboratedBy || matrices[0]?.elaboratedBy || 'Responsable SG-SST';
  const reviewedBy = docMeta?.reviewedBy || matrices[0]?.reviewedBy || 'Alta Dirección';
  const approvedBy = docMeta?.approvedBy || matrices[0]?.approvedBy || reviewedBy;

  // Encabezado institucional unificado (se aplica al final sobre todas las páginas)

  // Construir filas agrupadas por cargo
  const bodyRows: Array<{
    jobRole: string;
    eppName: string;
    imageUrl?: string;
    bodyPart: string;
    specs: string;
    brand: string;
    norm: string;
    activity: string;
    maintenance: string;
  }> = [];

  for (const m of matrices) {
    for (const item of m.items) {
      bodyRows.push({
        jobRole: `${m.jobRole}\n(${m.area || 'General'})`,
        eppName: item.eppName,
        imageUrl: item.imageUrl,
        bodyPart: item.bodyPartProtected || item.bodyZone.replace(/_/g, ' '),
        specs: [item.technicalFeatures, item.materialAndTechSpecs].filter(Boolean).join(' • ') || '-',
        brand: item.brandOrReference || '-',
        norm: item.standardNormativeCert || '-',
        activity: item.justifyingActivity || m.specificActivity || '-',
        maintenance:
          [item.inspectionMaintenanceCriteria || item.maintenanceInstructions, item.replacementCriteria]
            .filter(Boolean)
            .join(' | ') || '-'
      });
    }
  }

  autoTable(doc, {
    startY: 38,
    margin: { left: 12, right: 12, top: 38, bottom: 16 },
    head: [[
      'Cargo',
      'Elemento (EPP)',
      'Fotografía',
      'Parte Protegida',
      'Especificaciones Técnicas',
      'Marca / Ref.',
      'Norma / Cert.',
      'Uso / Actividad',
      'Mantenimiento y Reposición'
    ]],
    body: bodyRows.map(r => [
      r.jobRole,
      r.eppName,
      r.imageUrl ? '' : 'Sin foto',
      r.bodyPart,
      r.specs,
      r.brand,
      r.norm,
      r.activity,
      r.maintenance
    ]),
    styles: {
      fontSize: 7.2,
      cellPadding: 2.2,
      overflow: 'linebreak',
      minCellHeight: 16,
      valign: 'middle',
      textColor: [30, 41, 59]
    },
    headStyles: { fillColor: [15, 118, 110], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 26, fontStyle: 'bold' },
      1: { cellWidth: 28 },
      2: { cellWidth: 20, halign: 'center' },
      3: { cellWidth: 22 },
      4: { cellWidth: 46 },
      5: { cellWidth: 22 },
      6: { cellWidth: 26 },
      7: { cellWidth: 36 },
      8: { cellWidth: 43 }
    },
    didDrawCell: data => {
      if (data.section === 'body' && data.column.index === 2) {
        const rowObj = bodyRows[data.row.index];
        if (rowObj?.imageUrl && rowObj.imageUrl.startsWith('data:image/')) {
          try {
            const fmt = rowObj.imageUrl.includes('image/png') ? 'PNG' : 'JPEG';
            const pad = 1.5;
            const w = Math.min(data.cell.width - pad * 2, 16);
            const h = Math.min(data.cell.height - pad * 2, 13);
            const x = data.cell.x + (data.cell.width - w) / 2;
            const y = data.cell.y + (data.cell.height - h) / 2;
            doc.addImage(rowObj.imageUrl, fmt, x, y, w, h);
          } catch {
            // Ignorar si la imagen no es válida
          }
        }
      }
    }
  });

  const finalY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 145) + 10;
  const signY = finalY > 175 ? 175 : finalY;

  doc.setDrawColor(148, 163, 184);
  doc.line(20, signY + 12, 95, signY + 12);
  doc.line(112, signY + 12, 187, signY + 12);
  doc.line(204, signY + 12, 279, signY + 12);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(elaboratedBy, 20, signY + 17);
  doc.text(reviewedBy, 112, signY + 17);
  doc.text(approvedBy, 204, signY + 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.text('Elaboración (SG-SST)', 20, signY + 21);
  doc.text('Revisión', 112, signY + 21);
  doc.text('Aprobación', 204, signY + 21);

  applyInstitutionalPdfChrome(doc, {
    title: 'MATRIZ DE ELEMENTOS DE PROTECCIÓN PERSONAL (EPP)',
    code: 'MT-SGSST-EPP-001',
    version,
    date: elaboratedAt,
    status: 'VIGENTE',
    responsible: elaboratedBy,
    companyName,
    companyNit,
    companyLogo: organization.logoUrl
  });

  const safeName = companyName.replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Matriz_EPP_${safeName}_${version}.pdf`);
}

export function exportEppDeliveryReceiptPdf(
  delivery: EppDeliveryRecord,
  organization: Organization
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const companyName = organization.name || 'Organización SG-SST';
  const companyNit = organization.nit || 'N/A';

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Datos del Trabajador y Entrega:', 14, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Trabajador: ${delivery.workerName}`, 14, 46);
  doc.text(`Documento: ${delivery.workerDocId}`, 115, 46);
  doc.text(`Cargo: ${delivery.workerJobRole}`, 14, 52);
  doc.text(`Motivo: ${delivery.deliveryReason.replace(/_/g, ' ')}`, 115, 52);
  doc.text(
    `Capacitación en uso y cuidado recibida: ${delivery.trainingOnUseReceived ? 'Sí certificada' : 'Pendiente'}`,
    14,
    58
  );

  autoTable(doc, {
    startY: 64,
    head: [['Código', 'Elemento de Protección Personal', 'Cant.', 'Talla', 'Norma / Marca']],
    body: delivery.itemsDelivered.map(it => [
      it.eppCode || '-',
      it.eppName,
      String(it.quantity),
      it.size || 'Única / N/A',
      [it.certCode, it.brand].filter(Boolean).join(' • ') || '-'
    ]),
    styles: { fontSize: 8.5, cellPadding: 3, textColor: [30, 41, 59] },
    headStyles: { fillColor: [15, 118, 110], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] }
  });

  const afterTableY =
    ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 120) + 12;

  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const declaration = doc.splitTextToSize(
    'El trabajador manifiesta haber recibido los elementos de protección personal relacionados, en buen estado, con las instrucciones de uso, mantenimiento y reposición.',
    182
  );
  doc.text(declaration, 14, afterTableY);

  const signBoxY = afterTableY + 14;
  if (delivery.workerSignatureDataUrl && delivery.workerSignatureDataUrl.startsWith('data:image/')) {
    try {
      doc.addImage(delivery.workerSignatureDataUrl, 'PNG', 22, signBoxY, 55, 22);
    } catch {
      // ignorar si no es válida
    }
  }

  doc.setDrawColor(148, 163, 184);
  doc.line(18, signBoxY + 24, 92, signBoxY + 24);
  doc.line(115, signBoxY + 24, 190, signBoxY + 24);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(delivery.workerName, 18, signBoxY + 29);
  doc.text(delivery.deliveryIssuerName || 'Responsable SG-SST', 115, signBoxY + 29);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`C.C. ${delivery.workerDocId} • Firma Digital (${delivery.workerDigitalSignatureHash})`, 18, signBoxY + 34);
  doc.text('Quien entrega (SG-SST)', 115, signBoxY + 34);

  applyInstitutionalPdfChrome(doc, {
    title: 'ACTA / COMPROBANTE DE ENTREGA DE EPP',
    code: delivery.consecutive,
    version: 'V001',
    date: delivery.deliveryDate,
    status: 'VIGENTE',
    responsible: delivery.deliveryIssuerName || 'Responsable SG-SST',
    companyName,
    companyNit,
    companyLogo: organization.logoUrl
  });

  doc.save(`Comprobante_EPP_${delivery.consecutive}.pdf`);
}

