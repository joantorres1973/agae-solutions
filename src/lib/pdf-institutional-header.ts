// src/lib/pdf-institutional-header.ts
import type { jsPDF } from 'jspdf';

export interface InstitutionalHeaderParams {
  title: string;
  code: string;
  version?: string;
  date?: string;
  status?: string;
  responsible?: string;
  companyName?: string;
  companyNit?: string;
  companyLogo?: string;
  systemLabel?: string;
  legalBasisLabel?: string;
}

function safeText(v?: string | null, fallback = '-'): string {
  const s = (v ?? '').toString().trim();
  return s.length > 0 ? s : fallback;
}

/**
 * Dibuja el encabezado institucional oficial de 3 columnas en la parte superior
 * de la página actual del jsPDF (10 mm a 34 mm; el contenido debe iniciar en Y >= 38 mm).
 */
export function drawInstitutionalPdfHeader(
  doc: jsPDF,
  params: InstitutionalHeaderParams
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 12;
  const contentWidth = pageWidth - marginX * 2;
  const topY = 9;
  const boxH = 25;

  const leftW = Math.min(48, contentWidth * 0.24);
  const rightW = Math.min(54, contentWidth * 0.27);
  const centerW = contentWidth - leftW - rightW;

  const leftX = marginX;
  const centerX = leftX + leftW;
  const rightX = centerX + centerW;

  const companyName = safeText(params.companyName, 'EMPRESA / ORGANIZACIÓN').toUpperCase();
  const companyNit = safeText(params.companyNit, 'Por registrar');
  const docTitle = safeText(params.title, 'DOCUMENTO CONTROLADO SG-SST').toUpperCase();
  const code = safeText(params.code, 'DOC-SGSST-001');
  const version = safeText(params.version, 'V001');
  const date = safeText(params.date, new Date().toISOString().slice(0, 10));
  const status = safeText(params.status, 'VIGENTE').toUpperCase();
  const responsible = safeText(params.responsible, 'Líder SG-SST');
  const systemLabel = safeText(
    params.systemLabel,
    'SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)'
  );
  const legalBasis = safeText(
    params.legalBasisLabel,
    'DOCUMENTO CONTROLADO DEL SG-SST • DECRETO 1072 DE 2015 / RESOLUCIÓN 0312 DE 2019'
  );

  // Fondo columna izquierda (tinte turquesa claro)
  doc.setFillColor(240, 253, 250);
  doc.rect(leftX, topY, leftW, boxH, 'F');

  // Fondo columnas centro y derecha (blanco)
  doc.setFillColor(255, 255, 255);
  doc.rect(centerX, topY, centerW + rightW, boxH, 'F');

  // Borde exterior turquesa oficial (#0F766E) y divisores internos
  doc.setDrawColor(15, 118, 110);
  doc.setLineWidth(0.45);
  doc.rect(leftX, topY, contentWidth, boxH, 'S');
  doc.setLineWidth(0.25);
  doc.setDrawColor(203, 213, 225);
  doc.line(centerX, topY, centerX, topY + boxH);
  doc.line(rightX, topY, rightX, topY + boxH);

  // Columna izquierda: Logo o iniciales + Nombre empresa + NIT
  const logoCenterX = leftX + leftW / 2;
  let drewLogo = false;
  if (params.companyLogo && params.companyLogo.startsWith('data:image/')) {
    try {
      const fmt = params.companyLogo.includes('png') ? 'PNG' : 'JPEG';
      doc.addImage(params.companyLogo, fmt, logoCenterX - 6, topY + 2.2, 12, 11, undefined, 'FAST');
      drewLogo = true;
    } catch {
      drewLogo = false;
    }
  }
  if (!drewLogo) {
    doc.setFillColor(37, 35, 74); // Índigo AGAE #25234A
    doc.roundedRect(logoCenterX - 5, topY + 2.5, 10, 9.5, 1.5, 1.5, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(companyName.slice(0, 3), logoCenterX, topY + 8.5, { align: 'center' });
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  const compLines = doc.splitTextToSize(companyName, leftW - 4).slice(0, 2);
  doc.text(compLines, logoCenterX, topY + 15.8, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(71, 85, 105);
  doc.text(`NIT: ${companyNit}`, logoCenterX, topY + 22.3, { align: 'center', maxWidth: leftW - 4 });

  // Columna central: Sistema + Título + Normativa
  const centerMidX = centerX + centerW / 2;
  doc.setTextColor(15, 118, 110);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  const sysLines = doc.splitTextToSize(systemLabel, centerW - 6).slice(0, 2);
  doc.text(sysLines, centerMidX, topY + 5, { align: 'center' });

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  const titleLines = doc.splitTextToSize(docTitle, centerW - 6).slice(0, 2);
  doc.text(titleLines, centerMidX, topY + (sysLines.length > 1 ? 11.5 : 10), { align: 'center' });

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.1);
  const basisLines = doc.splitTextToSize(legalBasis, centerW - 6).slice(0, 2);
  doc.text(basisLines, centerMidX, topY + 19.5, { align: 'center' });

  // Columna derecha: Metadatos de control documental
  const labelX = rightX + 2;
  const valueX = rightX + rightW - 2;
  const rows: Array<[string, string]> = [
    ['Código:', code],
    ['Versión:', version],
    ['Fecha:', date],
    ['Estado:', status],
    ['Responsable:', responsible]
  ];

  rows.forEach(([lbl, val], idx) => {
    const rowY = topY + 4.3 + idx * 4.4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.3);
    doc.setTextColor(15, 23, 42);
    doc.text(lbl, labelX, rowY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(51, 65, 85);
    const maxValW = rightW - 19;
    const clipped = doc.splitTextToSize(val, maxValW)[0] || val;
    doc.text(clipped, valueX, rowY, { align: 'right' });
  });

  return topY + boxH + 4; // 38 mm
}

/**
 * Aplica el encabezado institucional oficial de 3 columnas y el pie de página
 * corporativo en TODAS las páginas del documento jsPDF.
 */
export function applyInstitutionalPdfChrome(
  doc: jsPDF,
  params: InstitutionalHeaderParams
): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 12;
  const totalPages = doc.getNumberOfPages();

  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawInstitutionalPdfHeader(doc, params);

    // Pie de página corporativo
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `AGAE Integral 360+ • ${safeText(params.code)} • ${safeText(params.version, 'V001')} • Documento Controlado`,
      marginX,
      pageHeight - 7.8
    );
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - marginX, pageHeight - 7.8, {
      align: 'right'
    });
  }
}
