// src/lib/atel-pdf-generator.ts
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { applyInstitutionalPdfChrome } from '@/lib/pdf-institutional-header';
import { AtelRecord } from '@/types/atel-investigation';

export interface AtelPdfOrganizationInfo {
  name?: string;
  nit?: string;
  logo?: string;
  address?: string;
  city?: string;
}

export interface AtelPdfBuildResult {
  doc: jsPDF;
  fileName: string;
  dataUri: string;
}

const CLASSIFICATION_LABEL: Record<string, string> = {
  HECHO_COMPROBADO: 'Hecho comprobado',
  TESTIMONIO: 'Testimonio',
  INFORMACION_DOCUMENTAL: 'Información documental',
  HIPOTESIS: 'Hipótesis por verificar'
};

const HIERARCHY_LABEL: Record<string, string> = {
  ELIMINACION: '1. Eliminación',
  SUSTITUCION: '2. Sustitución',
  INGENIERIA: '3. Control de Ingeniería',
  ADMINISTRATIVO: '4. Control Administrativo',
  EPP: '5. EPP'
};

function cleanText(value?: string | null, fallback = ''): string {
  const v = (value ?? '').toString().trim();
  return v.length > 0 ? v : fallback;
}

function formatTeamRole(member?: { name?: string; role?: string; signatureSigned?: boolean; signedAt?: string }, label?: string) {
  if (!member?.name?.trim()) return null;
  return [
    label || 'Integrante',
    member.name.trim(),
    cleanText(member.role, 'Miembro Res. 1401'),
    member.signatureSigned ? `Firmado (${member.signedAt || 'Validado'})` : 'Pendiente firma'
  ];
}

export function buildOfficialAtelInvestigationPdf(params: {
  event: AtelRecord;
  organization?: AtelPdfOrganizationInfo;
}): AtelPdfBuildResult {
  const { event, organization } = params;
  const inv = event.investigation;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const topStartY = 38;

  const companyName = cleanText(organization?.name, 'EMPRESA / ORGANIZACIÓN');
  const companyNit = cleanText(organization?.nit, 'Por registrar');
  const docCode = cleanText(inv?.investigationCode || event.code, 'FOR-SGSST-INV-001');
  const docVersion = cleanText(inv?.reportVersion, 'V001');
  const docDate = cleanText(inv?.investigationDate || event.eventDate, new Date().toISOString().split('T')[0]);

  const drawPageChrome = (pageNum: number, totalPages: number) => {
    // Encabezado corporativo
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(marginX, 10, contentWidth, 19, 1.5, 1.5, 'FD');

    // Logo opcional si es imagen data URI válida
    let textLeftX = marginX + 3;
    if (organization?.logo && organization.logo.startsWith('data:image/')) {
      try {
        const format = organization.logo.includes('png') ? 'PNG' : 'JPEG';
        doc.addImage(organization.logo, format, marginX + 2.5, 12, 15, 15, undefined, 'FAST');
        textLeftX = marginX + 20;
      } catch {
        // Ignorar logo inválido sin romper el PDF
      }
    }

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(companyName.toUpperCase(), textLeftX, 15.5, { maxWidth: contentWidth - 68 });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`NIT: ${companyNit}`, textLeftX, 19.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(190, 18, 60);
    doc.text('INFORME OFICIAL DE INVESTIGACIÓN ATEL (RES. 1401 DE 2007)', textLeftX, 24.5);

    // Caja derecha de metadatos documentales
    const metaX = pageWidth - marginX - 46;
    doc.setDrawColor(203, 213, 225);
    doc.line(metaX, 10, metaX, 29);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`Código: ${docCode}`, metaX + 2.5, 15);
    doc.text(`Versión: ${docVersion}`, metaX + 2.5, 19.5);
    doc.text(`Fecha: ${docDate}`, metaX + 2.5, 24);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Exp: ${event.code}`, metaX + 2.5, 27.5);

    // Pie de página
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `AGAE Integral 360+ • Custodia SG-SST 20 años (Dec. 1072/2015 Art. 2.2.4.6.13) • ${docCode} ${docVersion}`,
      marginX,
      pageHeight - 8.5
    );
    doc.text(`Página ${pageNum} de ${totalPages}`, pageWidth - marginX, pageHeight - 8.5, { align: 'right' });
  };

  let y = topStartY;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 18) {
      doc.addPage();
      y = topStartY;
    }
  };

  const addSectionTitle = (num: string, title: string) => {
    ensureSpace(14);
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(marginX, y, contentWidth, 7, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text(`${num}. ${title.toUpperCase()}`, marginX + 3, y + 4.8);
    y += 9.5;
  };

  const addParagraph = (text: string, fontSize = 8.5) => {
    const clean = cleanText(text);
    if (!clean) return;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(clean, contentWidth - 2);
    for (let i = 0; i < lines.length; i++) {
      ensureSpace(5);
      doc.text(lines[i], marginX + 1, y);
      y += 4.3;
    }
    y += 2;
  };

  // =========================================================================
  // 1. IDENTIFICACIÓN DEL EVENTO Y DE LA EMPRESA
  // =========================================================================
  addSectionTitle('1', 'Identificación del Evento y de la Empresa');
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
    theme: 'grid',
    styles: { fontSize: 7.8, cellPadding: 2.2, textColor: [30, 41, 59], lineColor: [203, 213, 225] },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    body: [
      ['Razón Social', companyName, 'NIT', companyNit],
      ['Código Expediente', event.code, 'Tipo / Severidad', `${event.eventType} (${event.severity})`],
      ['Fecha del Evento', event.eventDate, 'Hora / Lugar', `${cleanText(event.furatDetails?.eventDateTime, 'Por precisar')} — ${cleanText(event.furatDetails?.areaName || event.area)}`],
      ['Sede / Centro', cleanText(event.siteName, 'Sede Principal'), 'Días Incapacidad', `${event.daysOfDisability ?? 0} día(s)`],
      ['Trabajador Afectado', cleanText(event.workerName, 'Por registrar'), 'Documento', cleanText(event.documentNumber, 'Por registrar')],
      ['Cargo / Área', `${cleanText(event.position, 'Por registrar')} — ${cleanText(event.area, 'Por registrar')}`, 'Radicación ARL/EPS', `${event.reportStatus.replace(/_/g, ' ')}${event.furatNumber ? ` (${event.furatNumber})` : ''}`]
    ],
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 34 },
      1: { cellWidth: 58 },
      2: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 34 },
      3: { cellWidth: 61 }
    }
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

  // =========================================================================
  // 2. DESCRIPCIÓN DEL ACCIDENTE (Sin repetir narrativas duplicadas)
  // =========================================================================
  addSectionTitle('2', 'Descripción del Accidente e Información Inicial');
  const initialNarrative = cleanText(
    event.furatDetails?.eventNarrative || inv?.expandedNarrative,
    'No se registró descripción inicial en el reporte.'
  );
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
    theme: 'grid',
    styles: { fontSize: 7.8, cellPadding: 2.2, textColor: [30, 41, 59], lineColor: [203, 213, 225] },
    body: [
      ['Actividad al momento del evento', cleanText(event.furatDetails?.activityBeingPerformed, 'Por precisar en investigación')],
      ['Agente / Mecanismo involucrado', `${cleanText(event.furatDetails?.accidentAgent, 'No especificado')} / ${cleanText(event.furatDetails?.accidentMechanism, 'No especificado')}`],
      ['Lesión y parte afectada', `${cleanText(event.furatDetails?.injuryType, 'Por valoración médica')} — ${cleanText(event.furatDetails?.bodyPartAffected, 'No especificada')}`],
      ['Relato inicial del reporte', initialNarrative]
    ],
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 52 },
      1: { cellWidth: contentWidth - 52 }
    }
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

  // =========================================================================
  // 3. EQUIPO INVESTIGADOR Y EVIDENCIAS
  // =========================================================================
  addSectionTitle('3', 'Equipo Investigador (Res. 1401/2007) y Evidencias');
  const teamRows = [
    formatTeamRole(inv?.team?.sstLeader, 'Líder SST / Investigador'),
    formatTeamRole(inv?.team?.immediateSupervisor, 'Jefe Inmediato'),
    formatTeamRole(inv?.team?.copasstRepresentative, 'Representante COPASST'),
    formatTeamRole(inv?.team?.guestSpecialist, 'Especialista Invitado')
  ].filter((r): r is string[] => Boolean(r));

  if (teamRows.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.6, cellPadding: 2, lineColor: [203, 213, 225] },
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
      head: [['Rol Res. 1401', 'Nombre Completo', 'Cargo', 'Estado de Validación']],
      body: teamRows
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  } else {
    addParagraph('Equipo investigador pendiente de asignación formal en el expediente.');
  }

  const evidences = inv?.evidences || [];
  if (evidences.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.5, cellPadding: 2, lineColor: [203, 213, 225] },
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold' },
      head: [['Tipo', 'Evidencia', 'Fecha / Fuente', 'Descripción y Relación con el Evento']],
      body: evidences.map(ev => [
        ev.type,
        cleanText(ev.name, 'Soporte adjunto'),
        `${cleanText(ev.uploadedAt)} (${cleanText(ev.uploadedBy, 'Equipo')})`,
        cleanText(ev.notes, 'Soporte documental o fotográfico del evento.')
      ])
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
  } else {
    addParagraph('Sin evidencias fotográficas o documentales adjuntas al cierre de esta versión.');
  }

  // =========================================================================
  // 4. ENTREVISTAS Y RECONSTRUCCIÓN CRONOLÓGICA (Única, sin duplicación)
  // =========================================================================
  addSectionTitle('4', 'Entrevistas y Reconstrucción Cronológica de los Hechos');
  const entries = (inv?.aiInterviewSession?.entries || []).filter(e => e.answer?.trim());
  const witnesses = (inv?.witnessStatements || []).filter(w => w.statement?.trim());

  if (entries.length > 0 || witnesses.length > 0) {
    const interviewRows: string[][] = [
      ...entries.map(e => [
        `${e.participantName || e.answeredBy || 'Entrevistado'} (${e.participantRole || 'INVESTIGACION'})`,
        e.dimensionLabel,
        e.answer.trim(),
        `${CLASSIFICATION_LABEL[e.classification] || e.classification} • Fuente: ${cleanText(e.informationSource, 'Entrevista')}`
      ]),
      ...witnesses.map(w => [
        `${w.witnessName} (${w.position})`,
        'Declaración de Testigo',
        w.statement.trim(),
        `Testimonio • Fecha: ${w.interviewDate}`
      ])
    ];

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.4, cellPadding: 2, lineColor: [203, 213, 225] },
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
      head: [['Participante', 'Aspecto Consultado', 'Declaración / Registro', 'Clasificación y Fuente']],
      body: interviewRows,
      columnStyles: { 0: { cellWidth: 34 }, 1: { cellWidth: 34 }, 2: { cellWidth: 74 }, 3: { cellWidth: 45 } }
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  }

  const reconstruction = inv?.aiInterviewSession?.chronologicalReconstruction || [];
  if (reconstruction.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.4, cellPadding: 2, lineColor: [203, 213, 225] },
      headStyles: { fillColor: [15, 118, 110], textColor: [255, 255, 255], fontStyle: 'bold' },
      head: [['#', 'Momento / Fase', 'Hecho / Dato Reconstruido', 'Clasificación y Fuente']],
      body: reconstruction.map(r => [
        String(r.order),
        r.timeOrPhase,
        r.description,
        `${CLASSIFICATION_LABEL[r.classification] || r.classification} • ${cleanText(r.informationSource, 'Expediente')}`
      ]),
      columnStyles: { 0: { cellWidth: 10 }, 1: { cellWidth: 38 }, 2: { cellWidth: 94 }, 3: { cellWidth: 45 } }
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
  } else if (entries.length === 0 && witnesses.length === 0) {
    addParagraph('No se han registrado entrevistas ni reconstrucción cronológica en el expediente.');
  }

  // =========================================================================
  // 5. ANÁLISIS DE CAUSAS (Propuestas vs Validadas + 5 Porqués)
  // =========================================================================
  addSectionTitle('5', 'Análisis de Causas (Inmediatas, Básicas y 5 Porqués)');
  const validatedCauseRows: string[][] = [
    ...(inv?.immediateCauses?.unsafeActs || []).map(c => ['Causa Inmediata — Acto Subestándar', c, 'Validada por Equipo']),
    ...(inv?.immediateCauses?.unsafeConditions || []).map(c => ['Causa Inmediata — Condición Subestándar', c, 'Validada por Equipo']),
    ...(inv?.basicCauses?.personalFactors || []).map(c => ['Causa Básica — Factor Personal', c, 'Validada por Equipo']),
    ...(inv?.basicCauses?.jobFactors || []).map(c => ['Causa Básica — Factor del Trabajo', c, 'Validada por Equipo'])
  ];

  const pendingOrDiscardedSuggestions = (inv?.causalSuggestions || []).filter(
    s => s.status === 'PROPUESTA' || s.status === 'DESCARTADA'
  );

  if (validatedCauseRows.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.5, cellPadding: 2, lineColor: [203, 213, 225] },
      headStyles: { fillColor: [190, 18, 60], textColor: [255, 255, 255], fontStyle: 'bold' },
      head: [['Categoría Causal Validada', 'Descripción de la Causa', 'Estado']],
      body: validatedCauseRows,
      columnStyles: { 0: { cellWidth: 52, fontStyle: 'bold' }, 1: { cellWidth: 102 }, 2: { cellWidth: 33 } }
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  } else {
    addParagraph('No se han validado causas inmediatas o básicas en el expediente.');
  }

  if (pendingOrDiscardedSuggestions.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.2, cellPadding: 1.8, lineColor: [203, 213, 225] },
      headStyles: { fillColor: [100, 116, 139], textColor: [255, 255, 255], fontStyle: 'bold' },
      head: [['Sugerencia IA (No Validada)', 'Justificación / Evidencia Asociada', 'Estado']],
      body: pendingOrDiscardedSuggestions.map(s => [
        `${s.category.replace(/_/g, ' ')}: ${s.description}`,
        `${s.justification} (${s.linkedEvidence})`,
        s.status === 'PROPUESTA' ? 'Pendiente validación' : 'Descartada'
      ])
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  }

  const whys = (inv?.whysAnalysis || []).filter(w => w.answer?.trim());
  if (whys.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.4, cellPadding: 2, lineColor: [203, 213, 225] },
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
      head: [['Metodología 5 Porqués — Pregunta', 'Respuesta Técnica Sustentada']],
      body: whys.map(w => [w.question, w.answer.trim()]),
      columnStyles: { 0: { cellWidth: 68, fontStyle: 'bold' }, 1: { cellWidth: contentWidth - 68 } }
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
  }

  // =========================================================================
  // 6. CONCLUSIONES
  // =========================================================================
  addSectionTitle('6', 'Conclusiones de la Investigación');
  addParagraph(
    cleanText(inv?.conclusions || inv?.rootCauseSummary, 'Conclusiones pendientes de redacción por el equipo investigador.')
  );

  // =========================================================================
  // 7. MEDIDAS DE INTERVENCIÓN Y SEGUIMIENTO
  // =========================================================================
  addSectionTitle('7', 'Medidas de Intervención y Seguimiento');
  const actions = inv?.actionPlan || [];
  if (actions.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.2, cellPadding: 1.8, lineColor: [203, 213, 225] },
      headStyles: { fillColor: [5, 150, 105], textColor: [255, 255, 255], fontStyle: 'bold' },
      head: [['Jerarquía', 'Causa Relacionada', 'Acción Concreta', 'Responsable / Fecha', 'Recursos / ACPM', 'Estado / Eficacia']],
      body: actions.map(a => [
        HIERARCHY_LABEL[a.hierarchyLevel] || a.hierarchyLevel,
        cleanText(a.relatedCause, 'Causa raíz / básica'),
        a.measureDescription,
        `${a.responsibleName}\n(${a.targetDate})`,
        `${cleanText(a.resources, 'Operativos SST')}${a.linkedAcpmCode ? `\nACPM: ${a.linkedAcpmCode}` : ''}`,
        `${a.status}${a.effectivenessVerified ? '\nEficacia verificada' : ''}`
      ])
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
  } else {
    addParagraph('No se registran medidas de intervención formuladas en el plan de acción.');
  }

  // =========================================================================
  // 8. LECCIONES APRENDIDAS Y FIRMAS
  // =========================================================================
  addSectionTitle('8', 'Lecciones Aprendidas, Socialización y Firmas');
  const lessonRows: string[][] = [];
  if (inv?.workerLearnedLesson?.description?.trim()) {
    lessonRows.push(['Lección aprendida', inv.workerLearnedLesson.description.trim()]);
  }
  if (inv?.workerLearnedLesson?.workerCommitment?.trim()) {
    lessonRows.push(['Compromiso del trabajador', inv.workerLearnedLesson.workerCommitment.trim()]);
  }
  if (inv?.workerParticipationNote?.trim()) {
    lessonRows.push(['Participación del trabajador', inv.workerParticipationNote.trim()]);
  }
  if (inv?.socializationEvidenceName?.trim() || inv?.workerLearnedLesson?.evidenceFileName?.trim()) {
    lessonRows.push([
      'Evidencia de socialización',
      cleanText(inv?.socializationEvidenceName || inv?.workerLearnedLesson?.evidenceFileName)
    ]);
  }

  if (lessonRows.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.5, cellPadding: 2, lineColor: [203, 213, 225] },
      body: lessonRows,
      columnStyles: { 0: { cellWidth: 48, fontStyle: 'bold', fillColor: [248, 250, 252] }, 1: { cellWidth: contentWidth - 48 } }
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
  }

  // =========================================================================
  // 9. ANEXOS CUANDO EXISTAN
  // =========================================================================
  const photoEvidences = evidences.filter(ev => ev.url && ev.url.startsWith('data:image/'));
  const docEvidences = evidences.filter(ev => !ev.url || !ev.url.startsWith('data:image/'));
  if (photoEvidences.length > 0 || docEvidences.length > 0) {
    addSectionTitle('9', 'Anexos Fotográficos y Documentales');
    for (let i = 0; i < photoEvidences.length; i++) {
      const ev = photoEvidences[i];
      ensureSpace(64);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(marginX, y, contentWidth, 58, 1.5, 1.5);
      try {
        const format = ev.url.includes('png') ? 'PNG' : 'JPEG';
        doc.addImage(ev.url, format, marginX + 3, y + 3, 68, 52, undefined, 'FAST');
      } catch {
        // Ignorar si la imagen no es decodificable
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(`Anexo Fotográfico ${i + 1}: ${cleanText(ev.name)}`, marginX + 75, y + 9, { maxWidth: contentWidth - 78 });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`Fecha: ${cleanText(ev.uploadedAt)} • Fuente: ${cleanText(ev.uploadedBy, 'Investigación')}`, marginX + 75, y + 15);
      const noteLines = doc.splitTextToSize(cleanText(ev.notes, 'Evidencia fotográfica del sitio o equipo involucrado.'), contentWidth - 78);
      doc.text(noteLines.slice(0, 6), marginX + 75, y + 22);
      y += 62;
    }

    if (docEvidences.length > 0) {
      autoTable(doc, {
        startY: y,
        margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
        theme: 'grid',
        styles: { fontSize: 7.4, cellPadding: 2, lineColor: [203, 213, 225] },
        headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold' },
        head: [['Anexo Documental', 'Tipo', 'Fecha / Fuente', 'Observación']],
        body: docEvidences.map((ev, idx) => [
          `Anexo Doc. ${idx + 1}: ${ev.name}`,
          ev.type,
          `${cleanText(ev.uploadedAt)} (${cleanText(ev.uploadedBy, 'Equipo')})`,
          cleanText(ev.notes, 'Soporte archivado en expediente digital.')
        ])
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
    }
  }

  // =========================================================================
  // 10. FIRMAS DEL EQUIPO INVESTIGADOR (TABLERO DIGITAL Y/O PARA IMPRIMIR Y FIRMAR)
  // =========================================================================
  addSectionTitle('10', 'Firmas de Validación del Equipo Investigador (Res. 1401 de 2007)');
  ensureSpace(38);
  const sigBoxWidth = (contentWidth - 6) / 3;
  const sigMembers = [
    { label: 'Líder SG-SST / Investigador', member: inv?.team?.sstLeader },
    { label: 'Jefe Inmediato', member: inv?.team?.immediateSupervisor },
    { label: 'Representante COPASST', member: inv?.team?.copasstRepresentative }
  ];
  sigMembers.forEach((s, idx) => {
    const sx = marginX + idx * (sigBoxWidth + 3);
    doc.setDrawColor(148, 163, 184);
    doc.roundedRect(sx, y, sigBoxWidth, 32, 1, 1);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(15, 23, 42);
    doc.text(s.label, sx + 2.5, y + 4.5);

    if (s.member?.signatureDataUrl && s.member.signatureDataUrl.startsWith('data:image/')) {
      try {
        doc.addImage(s.member.signatureDataUrl, 'PNG', sx + 5, y + 6, sigBoxWidth - 10, 13, undefined, 'FAST');
      } catch {
        // fallback line
      }
    }

    doc.line(sx + 3, y + 20.5, sx + sigBoxWidth - 3, y + 20.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.9);
    doc.setTextColor(15, 23, 42);
    doc.text(cleanText(s.member?.name, 'Por asignar'), sx + 2.5, y + 24, { maxWidth: sigBoxWidth - 5 });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(71, 85, 105);
    const docNum = s.member?.documentNumber ? `C.C. ${s.member.documentNumber}` : 'C.C. ____________';
    doc.text(docNum, sx + 2.5, y + 27.2, { maxWidth: sigBoxWidth - 5 });

    doc.setTextColor(100, 116, 139);
    doc.text(
      s.member?.signatureDataUrl
        ? `Firmado en tablero (${s.member.signedAt || 'Digital'})`
        : 'Firma física / Fecha: ___/___/_____',
      sx + 2.5,
      y + 30.2,
      { maxWidth: sigBoxWidth - 5 }
    );
  });
  y += 36;

  // Pintar encabezado institucional de 3 columnas y pie en todas las páginas generadas
  applyInstitutionalPdfChrome(doc, {
    title: 'INFORME OFICIAL DE INVESTIGACIÓN DE INCIDENTES Y ACCIDENTES DE TRABAJO (RES. 1401 DE 2007)',
    code: docCode,
    version: docVersion,
    date: docDate,
    status: event.investigationStatus || 'EN REVISIÓN',
    responsible: inv?.leadInvestigator || 'Equipo Investigador',
    companyName,
    companyNit,
    companyLogo: organization?.logo
  });

  const fileName = `Informe_ATEL_${event.code}_${docVersion}.pdf`;
  const dataUri = doc.output('datauristring');
  return { doc, fileName, dataUri };
}
