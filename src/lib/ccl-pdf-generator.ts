// src/lib/ccl-pdf-generator.ts
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { applyInstitutionalPdfChrome } from '@/lib/pdf-institutional-header';
import { CclComplaintCase, CclGlobalState, CclMeeting } from '@/types/ccl';

export type CclOfficialDocType =
  | 'CONFORMATION'
  | 'REGULATION'
  | 'CONFIDENTIALITY_AGREEMENT'
  | 'COMPLAINT_FORMAT'
  | 'CITATION'
  | 'MEETING_ACT'
  | 'COMMITMENTS_RECORD'
  | 'CASE_FOLLOWUP'
  | 'QUARTERLY_ANNUAL_REPORT'
  | 'HANDOVER_ACT';

export interface CclPdfWorkerRef {
  id: string;
  firstName: string;
  lastName: string;
  docNumber?: string;
  position?: string;
  area?: string;
}

const DOC_META: Record<CclOfficialDocType, { title: string; code: string }> = {
  CONFORMATION: { title: 'ACTA DE CONFORMACIÓN DEL COMITÉ DE CONVIVENCIA LABORAL (CCL)', code: 'FT-SGSST-CCL-001' },
  REGULATION: { title: 'REGLAMENTO INTERNO DEL COMITÉ DE CONVIVENCIA LABORAL', code: 'RE-SGSST-CCL-001' },
  CONFIDENTIALITY_AGREEMENT: { title: 'ACUERDO DE CONFIDENCIALIDAD Y RESERVA DOCUMENTAL (CCL)', code: 'FT-SGSST-CCL-002' },
  COMPLAINT_FORMAT: { title: 'FORMATO CONFIDENCIAL DE RECEPCIÓN DE QUEJAS (CCL)', code: 'FT-SGSST-CCL-003' },
  CITATION: { title: 'CITACIÓN INDIVIDUAL CONFIDENCIAL A SESIÓN DE ESCUCHA / DIÁLOGO', code: 'FT-SGSST-CCL-004' },
  MEETING_ACT: { title: 'ACTA DE REUNIÓN DEL COMITÉ DE CONVIVENCIA LABORAL', code: 'FT-SGSST-CCL-005' },
  COMMITMENTS_RECORD: { title: 'REGISTRO Y CONTROL DE COMPROMISOS DEL CCL', code: 'FT-SGSST-CCL-006' },
  CASE_FOLLOWUP: { title: 'ACTA RESERVADA DE SEGUIMIENTO DE CASO (CCL)', code: 'FT-SGSST-CCL-007' },
  QUARTERLY_ANNUAL_REPORT: { title: 'INFORME ESTADÍSTICO AGREGADO (TRIMESTRAL / ANUAL) DEL CCL', code: 'INF-SGSST-CCL-001' },
  HANDOVER_ACT: { title: 'ACTA DE ENTREGA Y CUSTODIA DE ARCHIVO RESERVADO DEL CCL', code: 'FT-SGSST-CCL-008' }
};

function clean(v?: string | null, fallback = 'Pendiente por completar'): string {
  const s = (v ?? '').toString().trim();
  return s.length > 0 ? s : fallback;
}

function workerLabel(workers: CclPdfWorkerRef[], workerId?: string) {
  const w = workerId ? workers.find(x => x.id === workerId) : undefined;
  if (!w) return { name: 'Pendiente por asignar', doc: 'Por registrar', position: 'Por definir', area: 'General' };
  return {
    name: `${w.firstName} ${w.lastName}`.trim(),
    doc: clean(w.docNumber, 'Por registrar'),
    position: clean(w.position, 'Cargo registrado'),
    area: clean(w.area, 'General')
  };
}

export function buildCclOfficialPdf(params: {
  docType: CclOfficialDocType;
  organization?: { name?: string; nit?: string; logo?: string };
  cclState: CclGlobalState;
  workers: CclPdfWorkerRef[];
  meeting?: CclMeeting | null;
  complaint?: CclComplaintCase | null;
  signatureMode?: 'DIGITAL_BOARD' | 'MANUAL_PRINT';
  reportPeriodLabel?: string;
}): { doc: jsPDF; fileName: string; dataUri: string } {
  const {
    docType,
    organization,
    cclState,
    workers,
    meeting,
    complaint,
    signatureMode = 'DIGITAL_BOARD',
    reportPeriodLabel = `${cclState.periodStart} – ${cclState.periodEnd}`
  } = params;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const topStartY = 38;

  const companyName = clean(organization?.name, 'EMPRESA / ORGANIZACIÓN');
  const companyNit = clean(organization?.nit, 'Por registrar');
  const meta = DOC_META[docType];
  const docCode = docType === 'MEETING_ACT' && meeting?.actaCode ? meeting.actaCode : meta.code;
  const docVersion = 'V001';
  const docDate =
    docType === 'MEETING_ACT' && meeting?.date
      ? meeting.date
      : docType === 'CONFORMATION' && cclState.conformationActDate
      ? cclState.conformationActDate
      : new Date().toISOString().slice(0, 10);

  const drawChrome = (pageNum: number, totalPages: number) => {
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(marginX, 10, contentWidth, 19, 1.5, 1.5, 'FD');

    let leftX = marginX + 3;
    if (organization?.logo && organization.logo.startsWith('data:image/')) {
      try {
        const format = organization.logo.includes('png') ? 'PNG' : 'JPEG';
        doc.addImage(organization.logo, format, marginX + 2.5, 12, 15, 15, undefined, 'FAST');
        leftX = marginX + 20;
      } catch {
        // ignore invalid logo
      }
    }

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(companyName.toUpperCase(), leftX, 15.5, { maxWidth: contentWidth - 68 });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`NIT: ${companyNit} • Res. 3461 de 2025 • Periodo ${cclState.periodStart} - ${cclState.periodEnd}`, leftX, 19.5);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(13, 148, 136);
    doc.text(meta.title, leftX, 24.5, { maxWidth: contentWidth - 68 });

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
    doc.text('Documento Reservado CCL', metaX + 2.5, 27.5);

    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(`AGAE Integral 360+ • Res. 3461/2025 (Est. 1.1.8) • ${docCode} ${docVersion}`, marginX, pageHeight - 8.5);
    doc.text(`Página ${pageNum} de ${totalPages}`, pageWidth - marginX, pageHeight - 8.5, { align: 'right' });
  };

  let y = topStartY;
  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 18) {
      doc.addPage();
      y = topStartY;
    }
  };

  const addBlockTitle = (text: string) => {
    ensureSpace(12);
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(marginX, y, contentWidth, 6.5, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(255, 255, 255);
    doc.text(text.toUpperCase(), marginX + 3, y + 4.5);
    y += 9;
  };

  const addParagraph = (text: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(text, contentWidth - 2);
    for (const line of lines) {
      ensureSpace(5);
      doc.text(line, marginX + 1, y);
      y += 4.3;
    }
    y += 2;
  };

  const drawSignatureGrid = (signers: Array<{ label: string; name: string; sub?: string; dataUrl?: string; signedAt?: string }>) => {
    if (signers.length === 0) return;
    const cols = 2;
    const boxW = (contentWidth - 6) / cols;
    for (let i = 0; i < signers.length; i += cols) {
      ensureSpace(34);
      for (let c = 0; c < cols && i + c < signers.length; c++) {
        const s = signers[i + c];
        const sx = marginX + c * (boxW + 6);
        doc.setDrawColor(148, 163, 184);
        doc.roundedRect(sx, y, boxW, 27, 1, 1);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.2);
        doc.setTextColor(15, 23, 42);
        doc.text(s.label, sx + 2.5, y + 4.5, { maxWidth: boxW - 5 });

        if (signatureMode === 'DIGITAL_BOARD' && s.dataUrl && s.dataUrl.startsWith('data:image/')) {
          try {
            doc.addImage(s.dataUrl, 'PNG', sx + 6, y + 5.5, 42, 12, undefined, 'FAST');
          } catch {
            // ignore
          }
        }
        doc.line(sx + 3, y + 18.5, sx + boxW - 3, y + 18.5);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.text(s.name, sx + 2.5, y + 22, { maxWidth: boxW - 5 });
        doc.setFontSize(6.3);
        doc.setTextColor(100, 116, 139);
        doc.text(
          s.signedAt && signatureMode === 'DIGITAL_BOARD'
            ? `Firma manuscrita digitalizada en tablero (${s.signedAt})`
            : s.sub || 'Firma física / Documento',
          sx + 2.5,
          y + 25.3,
          { maxWidth: boxW - 5 }
        );
      }
      y += 30;
    }
  };

  const activeMembers = cclState.members.filter(m => m.status === 'ACTIVO');

  if (docType === 'CONFORMATION') {
    addBlockTitle('1. Objeto y Marco Normativo (Resolución 3461 de 2025)');
    addParagraph(
      `En ${companyName} (NIT ${companyNit}), conforme a la Resolución 3461 de 2025 (que deroga las Resoluciones 652 y 1356 de 2012) y la Ley 1010 de 2006, se conforma el Comité de Convivencia Laboral (CCL) para el periodo ${cclState.periodStart} – ${cclState.periodEnd} (${cclState.periodYears} años). Escala aplicable: ${cclState.applicability.explanation}`
    );
    addBlockTitle('2. Integrantes Conformados (Principales, Suplentes, Presidente y Secretario)');
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.5, cellPadding: 2 },
      headStyles: { fillColor: [13, 148, 136], textColor: [255, 255, 255] },
      head: [['Nombre', 'Documento', 'Cargo', 'Representación', 'Rol', 'Confidencialidad']],
      body:
        activeMembers.length > 0
          ? activeMembers.map(m => {
              const w = workerLabel(workers, m.workerId);
              return [
                w.name,
                w.doc,
                w.position,
                m.party === 'EMPLEADOR' ? 'Empleador' : 'Trabajadores',
                `${m.role} (${m.isPrincipal ? 'Principal' : 'Suplente'})`,
                m.signedConfidentialityAgreement ? 'Firmado' : 'Pendiente'
              ];
            })
          : [['Pendiente conformación de integrantes', '-', '-', '-', '-', '-']]
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
    addBlockTitle('3. Firmas de Conformación');
    drawSignatureGrid(
      activeMembers.map(m => {
        const w = workerLabel(workers, m.workerId);
        return { label: `${m.role} (${m.party})`, name: w.name, sub: `C.C. ${w.doc}` };
      })
    );
  } else if (docType === 'REGULATION') {
    addBlockTitle('1. Reglamento Interno del Comité de Convivencia Laboral');
    addParagraph(clean(cclState.reglamentoText, 'Pendiente por redactar o aprobar reglamento interno.'));
    addBlockTitle('2. Límites Legales del CCL (Resolución 3461 de 2025)');
    addParagraph(
      'El CCL es una instancia preventiva, orientadora, conciliadora y canalizadora. No determina si existe acoso laboral, no impone sanciones disciplinarias ni sustituye a las autoridades competentes. Los presuntos casos de acoso sexual o violencia por razones de género se dirigen a una ruta independiente sin someterlos a conciliación del CCL.'
    );
  } else if (docType === 'CONFIDENTIALITY_AGREEMENT') {
    addBlockTitle('1. Compromiso de Reserva y Confidencialidad');
    addParagraph(
      `Los integrantes del Comité de Convivencia Laboral de ${companyName} (NIT ${companyNit}) se comprometen a mantener absoluta reserva sobre la identidad de las partes, hechos, pruebas, actas y deliberaciones conocidas en ejercicio de sus funciones, incluso con posterioridad a la finalización de su periodo (Resolución 3461 de 2025).`
    );
    addBlockTitle('2. Firmas de Acuerdo de Confidencialidad');
    drawSignatureGrid(
      activeMembers.map(m => {
        const w = workerLabel(workers, m.workerId);
        return {
          label: `${m.role} (${m.party})`,
          name: w.name,
          sub: m.signedConfidentialityAgreement ? `Aceptado (${m.confidentialitySignedAt || 'Registrado'})` : 'Pendiente firma'
        };
      })
    );
  } else if (docType === 'COMPLAINT_FORMAT') {
    addBlockTitle('1. Formato de Recepción Confidencial de Queja (CCL)');
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2.8 },
      body: [
        ['Consecutivo Asignado (Uso CCL)', complaint?.code || 'Por asignar al radicar', 'Fecha de Recepción', complaint?.receptionDate || '____ / ____ / ______'],
        ['Nombre de quien presenta la queja', complaint ? workerLabel(workers, complaint.complainantWorkerId).name : '________________________', 'Documento / Cargo', complaint ? `${workerLabel(workers, complaint.complainantWorkerId).doc} / ${workerLabel(workers, complaint.complainantWorkerId).position}` : '________________________'],
        ['Persona(s) señalada(s)', complaint ? workerLabel(workers, complaint.respondentWorkerId).name : '________________________', 'Área / Dependencia', complaint ? workerLabel(workers, complaint.respondentWorkerId).area : '________________________'],
        ['Fecha(s) de los hechos', complaint?.incidentDates || '________________________', 'Lugar / Modalidad', complaint?.incidentLocation || '________________________']
      ]
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
    addBlockTitle('2. Relato Objetivo de los Hechos');
    addParagraph(complaint?.factsDescription || 'Espacio para describir de forma objetiva las circunstancias de tiempo, modo y lugar.');
    addBlockTitle('3. Firma del Solicitante y Recepción por Secretaría');
    drawSignatureGrid([
      { label: 'Firma de quien presenta la queja', name: 'Nombre y Cédula', sub: 'Fecha de entrega' },
      { label: 'Recibido por Secretaría CCL', name: 'Secretario(a) CCL', sub: 'Constancia de reserva' }
    ]);
  } else if (docType === 'CITATION') {
    addBlockTitle('1. Citación Individual Confidencial');
    addParagraph(
      `El Comité de Convivencia Laboral de ${companyName} cita de manera reservada e individual para diligencia de escucha / diálogo confidencial${
        complaint ? ` dentro del expediente ${complaint.code}` : ''
      }, conforme al procedimiento establecido en la Resolución 3461 de 2025.`
    );
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2.5 },
      body: [
        ['Citado(a)', 'Por completar según parte (A o B)', 'Expediente', complaint?.code || 'Por asignar'],
        ['Fecha y Hora de Citación', '____ / ____ / ______  Hora: ____:____', 'Lugar / Enlace reservado', 'Sala reservada / Enlace privado']
      ]
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
    drawSignatureGrid([
      { label: 'Presidente / Secretario CCL', name: 'Convoca', sub: 'Reserva estricta' },
      { label: 'Constancia de Notificación', name: 'Citado(a)', sub: 'Fecha y hora recibido' }
    ]);
  } else if (docType === 'MEETING_ACT') {
    const m = meeting || cclState.meetings[0];
    if (!m) {
      addBlockTitle('Sin Sesiones Registradas');
      addParagraph('No hay sesiones registradas en el periodo actual.');
    } else {
      addBlockTitle(`1. Identificación de la Sesión (${m.type} — ${m.actaCode})`);
      autoTable(doc, {
        startY: y,
        margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
        theme: 'grid',
        styles: { fontSize: 7.8, cellPadding: 2 },
        body: [
          ['Acta', m.actaCode, 'Tipo', m.type],
          ['Fecha y Hora', `${m.date} • ${m.time}`, 'Modalidad / Lugar', `${m.modality} — ${m.locationOrLink}`]
        ]
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
      addBlockTitle('2. Orden del Día y Desarrollo');
      const rows = (m.agendaDetails && m.agendaDetails.length > 0
        ? m.agendaDetails.map(d => [String(d.pointNumber), d.title, d.discussionNotes])
        : (m.agendaTopics || []).map((t, i) => [String(i + 1), t, m.discussionSummary || 'Tratado en sesión.']));
      autoTable(doc, {
        startY: y,
        margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
        theme: 'grid',
        styles: { fontSize: 7.4, cellPadding: 2 },
        headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] },
        head: [['#', 'Punto', 'Desarrollo']],
        body: rows.length > 0 ? rows : [['1', 'Sesión CCL', clean(m.discussionSummary)]]
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
      addBlockTitle('3. Conclusiones y Compromisos');
      addParagraph(clean(m.discussionSummary));
      autoTable(doc, {
        startY: y,
        margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
        theme: 'grid',
        styles: { fontSize: 7.4, cellPadding: 2 },
        headStyles: { fillColor: [13, 148, 136], textColor: [255, 255, 255] },
        head: [['Compromiso', 'Responsable', 'Fecha Límite', 'Estado']],
        body:
          (m.commitments || []).length > 0
            ? m.commitments.map(c => [c.description, c.responsibleName, c.dueDate, c.status])
            : [['Sin compromisos registrados', '-', '-', '-']]
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
      addBlockTitle('4. Firmas de los Participantes');
      drawSignatureGrid(
        (m.membersSignatures || []).map(s => ({
          label: `${s.role} (${s.party})`,
          name: s.memberName,
          sub: 'Firma física / Trazabilidad',
          dataUrl: s.signatureDataUrl,
          signedAt: s.signedAt
        }))
      );
    }
  } else if (docType === 'COMMITMENTS_RECORD') {
    const allComms = cclState.meetings.flatMap(m => m.commitments.map(c => ({ acta: m.actaCode, ...c })));
    addBlockTitle('1. Registro Consolidado de Compromisos de Sesiones CCL');
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.4, cellPadding: 2 },
      headStyles: { fillColor: [13, 148, 136], textColor: [255, 255, 255] },
      head: [['Acta', 'Compromiso', 'Responsable', 'Fecha Límite', 'Estado']],
      body:
        allComms.length > 0
          ? allComms.map(c => [c.acta, c.description, c.responsibleName, c.dueDate, c.status])
          : [['Sin compromisos registrados', '-', '-', '-', '-']]
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
  } else if (docType === 'CASE_FOLLOWUP') {
    if (!complaint) {
      addBlockTitle('Seguimiento Reservado de Caso');
      addParagraph('Seleccione un expediente autorizado para emitir el acta reservada de seguimiento.');
    } else {
      addBlockTitle(`1. Seguimiento Reservado — Expediente ${complaint.code}`);
      addParagraph(
        `Estado actual: ${complaint.status.replace(/_/g, ' ')} • Fecha radicación: ${complaint.filingDate} • Categoría: ${
          complaint.caseCategory === 'ACOSO_SEXUAL_VIOLENCIA_GENERO'
            ? 'Ruta independiente (Presunto acoso sexual / violencia de género — sin conciliación CCL)'
            : 'Convivencia Laboral (Preventivo / Conciliador)'
        }.`
      );
      autoTable(doc, {
        startY: y,
        margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
        theme: 'grid',
        styles: { fontSize: 7.4, cellPadding: 2 },
        headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] },
        head: [['Fecha', 'Realizado por', 'Observaciones de Seguimiento', 'Cumplimiento']],
        body:
          complaint.followUps.length > 0
            ? complaint.followUps.map(f => [f.date, f.conductedBy, f.observations, f.effectiveCompliance ? 'Efectivo' : 'En curso'])
            : [['Sin seguimientos mensuales registrados aún', '-', '-', '-']]
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
    }
  } else if (docType === 'QUARTERLY_ANNUAL_REPORT') {
    const total = cclState.complaints.length;
    const closed = cclState.complaints.filter(c => c.status === 'CERRADA' || c.status === 'REMITIDA' || c.status === 'ARCHIVADA_RESERVA').length;
    const active = total - closed;
    const indep = cclState.complaints.filter(c => c.caseCategory === 'ACOSO_SEXUAL_VIOLENCIA_GENERO').length;
    addBlockTitle('1. Informe Estadístico Agregado del CCL (Sin Datos Personales ni Identificables)');
    addParagraph(
      `En cumplimiento de la Resolución 3461 de 2025, este informe presenta únicamente cifras agregadas de gestión del Comité de Convivencia Laboral de ${companyName} para el periodo ${reportPeriodLabel}, garantizando la reserva absoluta sobre la identidad de las partes y los hechos de cada expediente.`
    );
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2.4 },
      headStyles: { fillColor: [13, 148, 136], textColor: [255, 255, 255] },
      head: [['Indicador Agregado de Gestión CCL', 'Resultado del Periodo']],
      body: [
        ['Total de casos recibidos (cifra agregada)', String(total)],
        ['Casos en trámite / seguimiento', String(active)],
        ['Casos cerrados o remitidos', String(closed)],
        ['Casos canalizados a ruta independiente (acoso sexual / violencia de género)', String(indep)],
        ['Sesiones ordinarias y extraordinarias realizadas', String(cclState.meetings.length)],
        ['Integrantes activos con acuerdo de confidencialidad', `${activeMembers.filter(m => m.signedConfidentialityAgreement).length} de ${activeMembers.length}`]
      ]
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  } else if (docType === 'HANDOVER_ACT') {
    addBlockTitle('1. Acta de Entrega y Custodia de Archivo Reservado del Comité');
    addParagraph(
      `Al término del periodo ${cclState.periodStart} – ${cclState.periodEnd}, el Comité de Convivencia Laboral saliente de ${companyName} realiza entrega formal de los expedientes bajo estricta reserva (${cclState.complaints.length} expediente(s) conservado(s)), las actas de sesión (${cclState.meetings.length}) y los acuerdos de confidencialidad vigentes, garantizando la continuidad y custodia segura de la información.`
    );
    drawSignatureGrid([
      { label: 'Presidente / Secretario Saliente', name: 'Comité Saliente', sub: 'Entrega bajo reserva' },
      { label: 'Presidente / Secretario Entrante', name: 'Comité Entrante', sub: 'Recibe bajo reserva' }
    ]);
  }

  applyInstitutionalPdfChrome(doc, {
    title: meta.title,
    code: docCode,
    version: docVersion,
    date: docDate,
    status: 'VIGENTE',
    responsible: 'Comité de Convivencia Laboral',
    companyName,
    companyNit,
    companyLogo: organization?.logo
  });

  const fileName = `${docCode}_${docDate}_${docVersion}.pdf`;
  return { doc, fileName, dataUri: doc.output('datauristring') };
}
