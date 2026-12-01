import fs from 'node:fs';
import path from 'node:path';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

async function generateProposalPdf() {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // Paleta de colores ejecutiva
  const primaryNavy = [15, 32, 67];      // #0F2043
  const secondaryNavy = [26, 54, 110];   // #1A366E
  const accentTeal = [13, 148, 136];     // #0D9488
  const bgLight = [248, 250, 252];       // #F8FAFC
  const borderLight = [226, 232, 240];   // #E2E8F0
  const textDark = [30, 41, 59];         // #1E293B
  const textMuted = [100, 116, 139];     // #64748B
  const white = [255, 255, 255];
  const gold = [217, 119, 6];            // #D97706

  // Helper para dibujar barra de pie de página
  const drawFooter = (pageNum, totalPages) => {
    doc.setDrawColor(...borderLight);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...textMuted);
    doc.text('AGAE SOLUTIONS S.A.S. • Consultoría HSEQ & Soluciones Tecnológicas • https://agaesolutions.com', margin, pageHeight - 7);
    doc.text(`Página ${pageNum} de ${totalPages}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
  };

  // =========================================================================
  // PÁGINA 1: PRESENTACIÓN EJECUTIVA, PERFIL Y ALCANCE
  // =========================================================================

  // Barra decorativa superior
  doc.setFillColor(...primaryNavy);
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setFillColor(...accentTeal);
  doc.rect(0, 28, pageWidth, 2, 'F');

  // Header textos
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...white);
  doc.text('AGAE SOLUTIONS', margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(200, 220, 245);
  doc.text('SISTEMAS DE GESTIÓN HSEQ & TRANSFORMACIÓN DIGITAL', margin, 17);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...white);
  doc.text('PROPUESTA TÉCNICO-COMERCIAL', pageWidth - margin, 12, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(200, 220, 245);
  doc.text('SG-SST • RESOLUCIÓN 0312 DE 2019', pageWidth - margin, 17, { align: 'right' });

  let y = 37;

  // Cuadro resumen de destinatario
  doc.setFillColor(...bgLight);
  doc.setDrawColor(...borderLight);
  doc.roundedRect(margin, y, contentWidth, 23, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...primaryNavy);
  doc.text('DATOS DE LA CONVOCATORIA:', margin + 4, y + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...textDark);
  doc.text('Destinatario: Dra. Rossmery P. & Comité Evaluador de Selección', margin + 4, y + 10);
  doc.text('Sector Económico: Automotriz y Autopartes', margin + 4, y + 14);
  doc.text('Población de Trabajadores: 60 a 70 colaboradores', margin + 4, y + 18);

  doc.text('Clase de Riesgo ARL: Riesgo III', margin + 98, y + 10);
  doc.text('Marco Legal: 60 Estándares Mínimos (Res. 0312/19 / Dec. 1072/15)', margin + 98, y + 14);
  doc.text('Duración del Contrato: Tres (3) Meses Iniciales', margin + 98, y + 18);

  y += 28;

  // SECCIÓN: PERFIL PROFESIONAL
  doc.setFillColor(...secondaryNavy);
  doc.rect(margin, y, 3, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...primaryNavy);
  doc.text('1. PERFIL PROFESIONAL DE LA ESPECIALISTA RESPONSABLE', margin + 6, y + 5.5);

  y += 10;

  doc.setFillColor(240, 249, 250);
  doc.setDrawColor(204, 251, 241);
  doc.roundedRect(margin, y, contentWidth, 22, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...accentTeal);
  doc.text('DIRECCIÓN TÉCNICA ESPECIALIZADA:', margin + 4, y + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...textDark);
  const perfilText = 
    '• Ingeniera Ambiental con Especialización en Gerencia de la Seguridad y Salud en el Trabajo.\n' +
    '• Auditora Líder HSEQ (Calidad, Ambiente, Seguridad) y Auditora en Seguridad Vial (PESV).\n' +
    '• Licencia en SST Vigente expedida por autoridad competente y formación continua en actualización normativa.\n' +
    '• Capacidad técnica transversal para integrar prevención de riesgos, sostenibilidad ambiental y optimización de costos.';
  doc.text(perfilText, margin + 4, y + 9.5);

  y += 27;

  // SECCIÓN: ESQUEMA OPERATIVO Y SERVICIOS INCLUIDOS
  doc.setFillColor(...secondaryNavy);
  doc.rect(margin, y, 3, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...primaryNavy);
  doc.text('2. ESQUEMA OPERATIVO Y ALCANCE MENSUAL DEL SERVICIO', margin + 6, y + 5.5);

  y += 9;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    headStyles: {
      fillColor: primaryNavy,
      textColor: white,
      fontStyle: 'bold',
      fontSize: 8.5,
      halign: 'left',
    },
    bodyStyles: {
      fontSize: 7.8,
      textColor: textDark,
      cellPadding: 2.2,
      lineColor: borderLight,
    },
    columnStyles: {
      0: { cellWidth: 42, fontStyle: 'bold' },
      1: { cellWidth: 26, halign: 'center' },
      2: { cellWidth: 'auto' },
    },
    head: [['Componente', 'Intensidad', 'Detalle de Ejecución y Entregables']],
    body: [
      [
        'Visitas Presenciales en Planta',
        '2 Visitas / Semana\n(4h cada una)\n= 32h al Mes',
        'Acompañamiento presencial in situ (8 visitas mensuales). Inspecciones de seguridad en taller, almacén y oficinas; verificación de maquinaria y herramientas; control de orden y aseo 5S; supervisión de EPP y seguimiento a controles operacionales.',
      ],
      [
        'Asistencia Virtual a Demanda',
        'Permanente\n(Lunes a Viernes)',
        'Soporte técnico y legal continuo vía WhatsApp, llamada y videollamada para resolución de dudas inmediatas, reporte e investigación de incidentes laborales, revisión de conceptos y respuesta ante requerimientos.',
      ],
      [
        'Talleres Lúdicos de Sensibilización',
        '2 Talleres / Mes\n(Presenciales)',
        'Dinámicas participativas de alto impacto para operarios y personal administrativo: cultura de autocuidado, riesgo mecánico, ergonomía y pausas activas, manejo seguro de cargas y sustancias químicas.',
      ],
      [
        'Gestión de Aliados:\nARL e Intermediario',
        'Gestión Activa\nContinua',
        'Articulación estratégica con la ARL y el intermediario de seguros para exigir y aprovechar el 100% de los beneficios legales: capacitaciones gratuitas, asesorías técnicas especializadas y eventos institucionales.',
      ],
      [
        'Caja de Compensación Familiar',
        'Mensual',
        'Alineación y gestión de programas de bienestar, salud preventiva, recreación y jornadas de capacitación subsidiadas para los 60-70 colaboradores sin costo adicional para la empresa.',
      ],
      [
        'Comités Normativos Obligatorios',
        'Mensual / Trimestral',
        'Asesoría técnica, orden del día, actas de seguimiento y dinamización del COPASST (mensual) y del Comité de Convivencia Laboral (trimestral).',
      ],
    ],
  });

  drawFooter(1, 2);

  // =========================================================================
  // PÁGINA 2: VALOR AGREGADO, BENEFICIOS, DELIMITACIÓN Y PROPUESTA ECONÓMICA
  // =========================================================================
  doc.addPage('letter', 'portrait');

  // Barra decorativa superior pág 2
  doc.setFillColor(...primaryNavy);
  doc.rect(0, 0, pageWidth, 15, 'F');
  doc.setFillColor(...accentTeal);
  doc.rect(0, 15, pageWidth, 1.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...white);
  doc.text('AGAE SOLUTIONS • PROPUESTA COMERCIAL SG-SST', margin, 10);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(200, 220, 245);
  doc.text('Sector Automotriz y Autopartes • 60-70 Trabajadores', pageWidth - margin, 10, { align: 'right' });

  y = 22;

  // SECCIÓN: VALOR AGREGADO TECNOLÓGICO
  doc.setFillColor(...secondaryNavy);
  doc.rect(margin, y, 3, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...primaryNavy);
  doc.text('3. VALOR AGREGADO TECNOLÓGICO: PLATAFORMA DIGITAL PROYECTADA', margin + 6, y + 5.5);

  y += 10;

  doc.setFillColor(...bgLight);
  doc.setDrawColor(...borderLight);
  doc.roundedRect(margin, y, contentWidth, 23, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...primaryNavy);
  doc.text('INCORPORACIÓN DIGITAL SIN COSTO ADICIONAL (AL ESTAR FUNCIONAL):', margin + 4, y + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...textDark);
  const techText = 
    'Actualmente, nuestra plataforma tecnológica propia se encuentra en fase final de desarrollo y estabilización.\n' +
    'Una vez habilitada y 100% funcional, será implementada en su empresa TOTALMENTE GRATIS dentro de su plan:\n' +
    '• Inspecciones de seguridad digitales en terreno desde smartphone/tablet con registro fotográfico.\n' +
    '• Módulo de reporte rápido de actos y condiciones inseguras con Código QR para todo el personal operativo.\n' +
    '• Tableros de control gerenciales (Dashboards) para visualización en tiempo real de indicadores y avance legal.';
  doc.text(techText, margin + 4, y + 9);

  y += 28;

  // SECCIÓN: DELIMITACIÓN CLARA DE SERVICIOS
  doc.setFillColor(...secondaryNavy);
  doc.rect(margin, y, 3, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...primaryNavy);
  doc.text('4. CLARIDAD Y TRANSPARENCIA EN EL ALCANCE', margin + 6, y + 5.5);

  y += 10;

  doc.setFillColor(254, 252, 232); // Amarrillo tenue alerta
  doc.setDrawColor(254, 240, 138);
  doc.roundedRect(margin, y, contentWidth, 17, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...gold);
  doc.text('SERVICIOS ADICIONALES COMPLEMENTARIOS (NO INCLUIDOS EN LA TARIFA BASE):', margin + 4, y + 4.8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(...textDark);
  const delimText = 
    'Para garantizar la tarifa más competitiva y enfocada en el SG-SST, el Plan Estratégico de Seguridad Vial (PESV - Res. 40595/22)\n' +
    'y la Gestión Ambiental Integral (RESPEL / Dec. 1076/15) no hacen parte de esta mensualidad básica. Podrán contratarse\n' +
    'como servicios complementarios modulares cuando la empresa lo requiera, bajo la dirección de la misma especialista.';
  doc.text(delimText, margin + 4, y + 8.8);

  y += 22;

  // SECCIÓN: BENEFICIOS FINANCIEROS Y ESTRATÉGICOS
  doc.setFillColor(...secondaryNavy);
  doc.rect(margin, y, 3, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...primaryNavy);
  doc.text('5. BENEFICIOS CLAVE Y AHORRO EN COSTOS LABORALES', margin + 6, y + 5.5);

  y += 9;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'plain',
    bodyStyles: {
      fontSize: 7.7,
      textColor: textDark,
      cellPadding: 1.8,
    },
    columnStyles: {
      0: { cellWidth: 50, fontStyle: 'bold', textColor: primaryNavy },
      1: { cellWidth: 'auto' },
    },
    body: [
      [
        '0% Carga Prestacional\n(Ahorro Superior al 50%)',
        'Contratación bajo modalidad de prestación de servicios profesionales independientes. La empresa NO asume cesantías, primas de servicios, vacaciones, aportes parafiscales (SENA, ICBF), dotaciones de oficina ni pasivo laboral.',
      ],
      [
        'Blindaje Legal 100%',
        'Garantía de cumplimiento de los 60 estándares mínimos de la Resolución 0312 de 2019, previniendo sanciones y multas económicas del Ministerio del Trabajo que pueden superar los 500 SMMLV.',
      ],
      [
        'Presencia Operativa Real',
        '32 Horas presenciales al mes en planta (2 veces por semana) para supervisar los riesgos mecánicos y químicos in situ, reduciendo efectivamente la tasa de accidentalidad y el ausentismo laboral.',
      ],
    ],
  });

  y = doc.lastAutoTable.finalY + 6;

  // SECCIÓN: PROPUESTA ECONÓMICA
  doc.setFillColor(...primaryNavy);
  doc.roundedRect(margin, y, contentWidth, 36, 2.5, 2.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...white);
  doc.text('6. PROPUESTA ECONÓMICA Y CONDICIONES COMERCIALES', margin + 6, y + 7);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(45, 212, 191); // Teal brillante
  doc.text('$ 2.750.000 COP / mes', margin + 6, y + 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...white);
  doc.text('Modalidad: Prestación de Servicios Profesionales Independientes (Sin carga prestacional).', margin + 6, y + 23);
  doc.text('Vigencia del Contrato: Tres (3) Meses Iniciales (con opción de prórroga consensuada).', margin + 6, y + 27.5);
  doc.text('Forma de Pago: Mensualidades vencidas contra presentación de informe de gestión y cuenta de cobro.', margin + 6, y + 32);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(254, 240, 138);
  doc.text('VALIDEZ DE LA OFERTA: 15 DÍAS CALENDARIO', pageWidth - margin - 6, y + 17, { align: 'right' });

  y += 42;

  // BLOQUE DE CONTACTO Y FIRMAS
  doc.setDrawColor(...borderLight);
  doc.line(margin, y, margin + 70, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...primaryNavy);
  doc.text('AGAE SOLUTIONS S.A.S.', margin, y + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...textMuted);
  doc.text('Especialista en Gerencia de la SST | Licencia Vigente', margin, y + 8.5);
  doc.text('Sitio Web Oficial: https://agaesolutions.com', margin, y + 12.5);

  drawFooter(2, 2);

  // Guardar archivo PDF
  const outputDir = path.resolve('public');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const pdfPath = path.resolve('public', 'Propuesta_Comercial_SST_Agae_Solutions.pdf');
  const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
  fs.writeFileSync(pdfPath, pdfBuffer);

  // También guardar en la raíz del workspace para acceso inmediato
  const rootPdfPath = path.resolve('Propuesta_Comercial_SST_Agae_Solutions.pdf');
  fs.writeFileSync(rootPdfPath, pdfBuffer);

  console.log(`>> PDF generado con éxito en:\n- ${pdfPath}\n- ${rootPdfPath}`);
  console.log(`>> Tamaño del archivo: ${(pdfBuffer.length / 1024).toFixed(1)} KB`);
}

generateProposalPdf().catch((err) => {
  console.error('Error al generar PDF:', err);
  process.exit(1);
});
