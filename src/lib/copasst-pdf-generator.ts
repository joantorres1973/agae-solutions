// src/lib/copasst-pdf-generator.ts
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { applyInstitutionalPdfChrome } from '@/lib/pdf-institutional-header';
import { CopasstDocumentSignature, CopasstGlobalState, CopasstMeeting } from '@/types/copasst';

export type CopasstOfficialDocType =
  | 'CONFORMATION'
  | 'EMPLOYER_DESIGNATION'
  | 'ELECTION_RESULTS'
  | 'INSTALLATION'
  | 'MEETING_ACT'
  | 'ATTENDANCE_RECORD'
  | 'COMMITMENTS_CONTROL'
  | 'PERIOD_CLOSURE'
  | 'ANNUAL_REPORT';

export interface CopasstPdfWorkerRef {
  id: string;
  firstName: string;
  lastName: string;
  docNumber?: string;
  position?: string;
  area?: string;
  status?: string;
}

export interface CopasstAnnualReportData {
  trainings: Array<{ code?: string; topic: string; scheduledDate?: string; actualDate?: string; status: string }>;
  inspections: Array<{ consecutive?: string; areaLocation: string; inspectionDate: string; compliancePercentage?: number; status: string }>;
  acpmActions: Array<{ code?: string; description: string; source?: string; responsibleName?: string; status: string; dueDate?: string }>;
}

export const COPASST_DOC_META: Record<
  CopasstOfficialDocType,
  { title: string; code: string; normativeBasis: string; suggestedExpansion: string }
> = {
  CONFORMATION: {
    title: 'ACTA DE CONFORMACIÓN DEL COPASST / VIGÍA SST',
    code: 'FT-SGSST-COP-001',
    normativeBasis: 'Res. 2013 de 1986 (Arts. 1-5), Dec. 1072 de 2015 (Art. 2.2.4.6.8 y 2.2.4.6.13), Res. 0312 de 2019 (Estándar 1.1.6)',
    suggestedExpansion:
      'Se deja constancia de que los integrantes aquí relacionados cumplen con la paridad exigida por el artículo 2 de la Resolución 2013 de 1986 según el censo de trabajadores activos, y que el empleador garantiza al menos cuatro (4) horas semanales dentro de la jornada laboral para el ejercicio de sus funciones.'
  },
  EMPLOYER_DESIGNATION: {
    title: 'ACTA DE DESIGNACIÓN DE REPRESENTANTES DEL EMPLEADOR',
    code: 'FT-SGSST-COP-002',
    normativeBasis: 'Res. 2013 de 1986 (Art. 5 y 9), Dec. 1072 de 2015 (Art. 2.2.4.6.8)',
    suggestedExpansion:
      'La Alta Dirección designa libremente a sus representantes principales y suplentes ante el Comité Paritario de Seguridad y Salud en el Trabajo (COPASST), asignando la Presidencia del Comité y garantizando los recursos técnicos, administrativos y de tiempo requeridos.'
  },
  ELECTION_RESULTS: {
    title: 'ACTA DE ESCRUTINIO Y RESULTADOS ELECTORALES',
    code: 'FT-SGSST-COP-003',
    normativeBasis: 'Res. 2013 de 1986 (Art. 2 y 5), Res. 0312 de 2019 (Estándar 1.1.6)',
    suggestedExpansion:
      'El proceso de votación libre, directa y secreta se desarrolló con total transparencia, garantizando la participación de los trabajadores de la organización. Finalizado el cierre de urnas, se verificó el padrón electoral y se asignaron las curules principales y suplentes en estricto orden descendente de votación.'
  },
  INSTALLATION: {
    title: 'ACTA DE INSTALACIÓN DEL COMITÉ PARITARIO (COPASST)',
    code: 'FT-SGSST-COP-004',
    normativeBasis: 'Res. 2013 de 1986 (Arts. 9, 11, 12 y 13), Dec. 1072 de 2015 (Art. 2.2.4.6.8)',
    suggestedExpansion:
      'Verificado el quorum reglamentario, se declara formalmente instalado el COPASST, dando lectura y aceptación a las funciones estatutarias establecidas en los artículos 11, 12 y 13 de la Resolución 2013 de 1986, y fijando el cronograma de reuniones ordinarias mensuales.'
  },
  MEETING_ACT: {
    title: 'ACTA DE REUNIÓN DEL COPASST',
    code: 'FT-SGSST-COP-005',
    normativeBasis: 'Res. 2013 de 1986 (Arts. 7 y 11), Dec. 1072 de 2015 (Art. 2.2.4.6.8 y 2.2.4.6.13)',
    suggestedExpansion:
      'Durante la sesión se verificó el quorum reglamentario (mitad más uno), se evaluó el cumplimiento de compromisos previos, se revisaron indicadores de accidentalidad, inspecciones de seguridad y condiciones reportadas por los trabajadores, estableciendo acciones de mejora.'
  },
  ATTENDANCE_RECORD: {
    title: 'REGISTRO OFICIAL DE ASISTENCIA A REUNIÓN',
    code: 'FT-SGSST-COP-006',
    normativeBasis: 'Res. 2013 de 1986 (Art. 7), Dec. 1072 de 2015 (Art. 2.2.4.6.13 - Conservación 20 años)',
    suggestedExpansion:
      'El presente registro certifica la asistencia presencial o virtual de los integrantes del comité y trabajadores invitados a la sesión convocada, constituyendo soporte oficial del Sistema de Gestión de Seguridad y Salud en el Trabajo.'
  },
  COMMITMENTS_CONTROL: {
    title: 'CONTROL Y SEGUIMIENTO DE COMPROMISOS DEL COPASST',
    code: 'FT-SGSST-COP-007',
    normativeBasis: 'Res. 2013 de 1986 (Art. 11), Dec. 1072 de 2015 (Art. 2.2.4.6.21 y 2.2.4.6.22)',
    suggestedExpansion:
      'El Comité realiza seguimiento periódico al estado de ejecución, responsables y fechas límite de los compromisos pactados en las actas de reunión, escalando a acciones correctivas o preventivas (ACPM) aquellos que presenten desviación o incumplimiento.'
  },
  PERIOD_CLOSURE: {
    title: 'ACTA DE CIERRE Y FINALIZACIÓN DE PERIODO COPASST',
    code: 'FT-SGSST-COP-008',
    normativeBasis: 'Res. 2013 de 1986 (Art. 6 - Periodo 2 años), Dec. 1072 de 2015 (Art. 2.2.4.6.13)',
    suggestedExpansion:
      'Cumplido el periodo estatutario de dos (2) años, el comité saliente entrega formalmente el archivo de actas, matriz de compromisos, informes de inspección y asuntos pendientes al comité entrante y a la Alta Dirección para garantizar la continuidad del SG-SST.'
  },
  ANNUAL_REPORT: {
    title: 'INFORME ANUAL DE GESTIÓN DEL COPASST',
    code: 'INF-SGSST-COP-001',
    normativeBasis: 'Dec. 1072 de 2015 (Art. 2.2.4.6.8 y 2.2.4.6.31), Res. 0312 de 2019 (Estándares 1.1.6 y 1.1.7)',
    suggestedExpansion:
      'El presente informe consolida la gestión anual del COPASST / Vigía SST como insumo directo para la Revisión por la Alta Dirección, evidenciando cumplimiento de reuniones mensuales, capacitaciones, inspecciones y seguimiento a acciones ACPM.'
  }
};

export function getCopasstDocKey(docType: CopasstOfficialDocType, meeting?: CopasstMeeting | null): string {
  if ((docType === 'MEETING_ACT' || docType === 'ATTENDANCE_RECORD') && meeting?.id) {
    return `${docType}_${meeting.id}`;
  }
  return docType;
}

function clean(v?: string | null, fallback = 'Pendiente por completar'): string {
  const s = (v ?? '').toString().trim();
  return s.length > 0 ? s : fallback;
}

function workerLabel(workers: CopasstPdfWorkerRef[], workerId?: string): { name: string; doc: string; position: string; area: string } {
  const w = workerId ? workers.find(x => x.id === workerId) : undefined;
  if (!w) {
    return { name: 'Pendiente por designar', doc: 'Por registrar', position: 'Por definir', area: 'General' };
  }
  return {
    name: `${w.firstName} ${w.lastName}`.trim(),
    doc: clean(w.docNumber, 'Por registrar'),
    position: clean(w.position, 'Cargo registrado'),
    area: clean(w.area, 'General')
  };
}

function getParityRuleLabel(activeWorkersCount: number): string {
  if (activeWorkersCount < 10) return 'Menos de 10 trabajadores: Vigía SST (1 principal, sin suplente obligatorio)';
  if (activeWorkersCount <= 49) return '10 a 49 trabajadores: 1 Principal y 1 Suplente por cada parte (Total 4 integrantes)';
  if (activeWorkersCount <= 499) return '50 a 499 trabajadores: 2 Principales y 2 Suplentes por cada parte (Total 8 integrantes)';
  if (activeWorkersCount <= 999) return '500 a 999 trabajadores: 3 Principales y 3 Suplentes por cada parte (Total 12 integrantes)';
  return '1000 o más trabajadores: 4 Principales y 4 Suplentes por cada parte (Total 16 integrantes)';
}

type PdfSignerBox = {
  workerId?: string;
  label: string;
  name: string;
  sub?: string;
  dataUrl?: string;
  signedAt?: string;
};

function mergeDocSignatures(baseSigners: PdfSignerBox[], docSignatures: CopasstDocumentSignature[]): PdfSignerBox[] {
  const result = baseSigners.map(b => {
    const matched = b.workerId ? docSignatures.find(ds => ds.workerId === b.workerId) : undefined;
    if (matched) {
      return {
        ...b,
        label: matched.role || b.label,
        name: matched.workerName || b.name,
        sub: `C.C. ${clean(matched.docNumber, 'Por registrar')}`,
        dataUrl: matched.signatureDataUrl,
        signedAt: matched.signedAt
      };
    }
    return b;
  });

  // Agregar trabajadores adicionales que firmaron el acta y no estaban en la lista base
  for (const ds of docSignatures) {
    const alreadyInBase = result.some(r => r.workerId && r.workerId === ds.workerId);
    if (!alreadyInBase) {
      result.push({
        workerId: ds.workerId,
        label: ds.role || 'Trabajador / Participante',
        name: ds.workerName,
        sub: `C.C. ${clean(ds.docNumber, 'Por registrar')}`,
        dataUrl: ds.signatureDataUrl,
        signedAt: ds.signedAt
      });
    }
  }
  return result;
}

export function buildCopasstOfficialPdf(params: {
  docType: CopasstOfficialDocType;
  organization?: { name?: string; nit?: string; logo?: string; economicActivity?: string };
  copasstState: CopasstGlobalState;
  workers: CopasstPdfWorkerRef[];
  meeting?: CopasstMeeting | null;
  signatureMode?: 'DIGITAL_BOARD' | 'MANUAL_PRINT';
  annualData?: CopasstAnnualReportData;
}): { doc: jsPDF; fileName: string; dataUri: string } {
  const { docType, organization, copasstState, workers, meeting, signatureMode = 'DIGITAL_BOARD', annualData } = params;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const topStartY = 38;

  const companyName = clean(organization?.name, 'EMPRESA / ORGANIZACIÓN');
  const companyNit = clean(organization?.nit, 'Por registrar');
  const meta = COPASST_DOC_META[docType];
  const docKey = getCopasstDocKey(docType, meeting);
  const customContent = copasstState.documentCustomContent?.[docKey] || copasstState.documentCustomContent?.[docType];
  const docSignatures = copasstState.documentSignatures?.[docKey] || copasstState.documentSignatures?.[docType] || [];

  const docTitle = customContent?.customTitle?.trim() || meta.title;
  const docCode = docType === 'MEETING_ACT' && meeting?.actaCode ? meeting.actaCode : meta.code;
  const docVersion = 'V001';
  const docDate =
    docType === 'MEETING_ACT' && meeting?.date
      ? meeting.date
      : docType === 'CONFORMATION' && copasstState.conformationActDate
      ? copasstState.conformationActDate
      : docType === 'INSTALLATION' && copasstState.installationActDate
      ? copasstState.installationActDate
      : new Date().toISOString().slice(0, 10);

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

  const addCustomExpansionSections = () => {
    if (customContent?.expandedContent?.trim()) {
      addBlockTitle('Desarrollo e Información Ampliada por el Profesional SST / Comité');
      addParagraph(customContent.expandedContent.trim());
    }
    if (customContent?.observations?.trim()) {
      addBlockTitle('Observaciones y Conclusiones Adicionales');
      addParagraph(customContent.observations.trim());
    }
    if (customContent?.additionalClauses?.trim()) {
      addBlockTitle('Cláusulas, Acuerdos y Disposiciones Complementarias');
      addParagraph(customContent.additionalClauses.trim());
    }
  };

  const activeWorkersCount = workers.filter(w => w.status !== 'INACTIVO').length;
  const activeMembers = copasstState.members.filter(m => m.isActive);
  const employerMembers = activeMembers.filter(m => m.party === 'EMPLEADOR');
  const workerMembers = activeMembers.filter(m => m.party === 'TRABAJADORES');

  const memberRows = (list: typeof activeMembers) =>
    list.map(m => {
      const w = workerLabel(workers, m.workerId);
      return [w.name, w.doc, w.position, m.party === 'EMPLEADOR' ? 'Empleador' : 'Trabajadores', m.role, m.appointmentDate || 'Pendiente'];
    });

  const drawManualSignatureGrid = (signers: PdfSignerBox[]) => {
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
            // fallback line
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
            ? `${s.sub ? s.sub + ' • ' : ''}Firmado (${s.signedAt})`
            : s.sub || 'Firma física / Documento',
          sx + 2.5,
          y + 25.3,
          { maxWidth: boxW - 5 }
        );
      }
      y += 30;
    }
  };

  if (docType === 'CONFORMATION') {
    addBlockTitle('1. Objeto, Marco Normativo y Criterio de Paridad');
    addParagraph(
      `En las instalaciones de ${companyName} (NIT ${companyNit}), con ${activeWorkersCount} trabajador(es) activo(s), se formaliza la conformación del ${
        copasstState.mechanismType === 'VIGIA_SST' ? 'Vigía de Seguridad y Salud en el Trabajo' : 'Comité Paritario de Seguridad y Salud en el Trabajo (COPASST)'
      } para el periodo estatutario ${copasstState.periodStart} – ${copasstState.periodEnd} (${copasstState.periodYears} años), en estricto cumplimiento de ${meta.normativeBasis}.`
    );
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.4, cellPadding: 2 },
      body: [
        ['Criterio Legal Aplicable (Art. 2 Res. 2013/1986)', getParityRuleLabel(activeWorkersCount)],
        ['Representantes del Empleador', `${employerMembers.length} integrante(s) designado(s) directamente por Gerencia`],
        ['Representantes de los Trabajadores', `${workerMembers.length} integrante(s) elegido(s) por votación libre y secreta`],
        ['Tiempo de Dedicación y Custodia', 'Mínimo 4 horas semanales (Art. 32 Ley 1562/2012) • Custodia documental: 20 años (Dec. 1072 Art. 2.2.4.6.13)']
      ]
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

    addBlockTitle('2. Integrantes Conformados (Principales y Suplentes)');
    if (activeMembers.length > 0) {
      autoTable(doc, {
        startY: y,
        margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
        theme: 'grid',
        styles: { fontSize: 7.5, cellPadding: 2 },
        headStyles: { fillColor: [4, 120, 87], textColor: [255, 255, 255] },
        head: [['Nombre Completo', 'Documento', 'Cargo', 'Representación', 'Rol', 'Fecha']],
        body: memberRows(activeMembers)
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
    } else {
      addParagraph('Pendiente por completar: no hay integrantes designados o elegidos en el sistema.');
    }
    if (copasstState.conformationActNotes?.trim()) {
      addBlockTitle('3. Observaciones del Acta');
      addParagraph(copasstState.conformationActNotes);
    }
    addCustomExpansionSections();

    addBlockTitle('Firmas de Conformación y Aceptación');
    const baseSigners: PdfSignerBox[] = activeMembers.map(m => {
      const w = workerLabel(workers, m.workerId);
      return { workerId: m.workerId, label: `${m.role} (${m.party})`, name: w.name, sub: `C.C. ${w.doc}` };
    });
    drawManualSignatureGrid(mergeDocSignatures(baseSigners, docSignatures));
  } else if (docType === 'EMPLOYER_DESIGNATION') {
    addBlockTitle('1. Acto de Designación de Representantes del Empleador');
    addParagraph(
      `En cumplimiento del artículo 5 de la Resolución 2013 de 1986 y el Decreto 1072 de 2015 (Art. 2.2.4.6.8), la Gerencia / Representación Legal de ${companyName} (NIT ${companyNit}) designa formalmente a los representantes del empleador ante el COPASST para el periodo ${copasstState.periodStart} – ${copasstState.periodEnd}. Acto No.: ${clean(
        copasstState.employerDesignationActNumber,
        'Pendiente número de acto'
      )} • Fecha de designación: ${clean(copasstState.employerDesignationDate, docDate)}.`
    );
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.5, cellPadding: 2 },
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] },
      head: [['Nombre Completo', 'Documento', 'Cargo', 'Representación', 'Calidad', 'Fecha Designación']],
      body: employerMembers.length > 0 ? memberRows(employerMembers) : [['Pendiente por designar', '-', '-', 'Empleador', 'Principal / Suplente', '-']]
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

    addBlockTitle('2. Compromisos del Empleador (Decreto 1072 de 2015 Art. 2.2.4.6.8)');
    addParagraph(
      'El empleador se obliga a: (a) Proporcionar al menos cuatro (4) horas semanales dentro de la jornada normal de trabajo para las actividades del comité; (b) Garantizar capacitación en SST conforme al Estándar 1.1.7 de la Resolución 0312 de 2019; (c) Estudiar y atender las recomendaciones del COPASST; y (d) Conservar los soportes por un término mínimo de veinte (20) años.'
    );
    addCustomExpansionSections();

    addBlockTitle('3. Firmas de Designación y Aceptación');
    const baseSigners: PdfSignerBox[] = [
      { label: 'Representante Legal / Empleador', name: companyName, sub: 'Firma y sello' },
      ...employerMembers.map(m => {
        const w = workerLabel(workers, m.workerId);
        return { workerId: m.workerId, label: `Designado (${m.role})`, name: w.name, sub: `C.C. ${w.doc}` };
      })
    ];
    drawManualSignatureGrid(mergeDocSignatures(baseSigners, docSignatures));
  } else if (docType === 'ELECTION_RESULTS') {
    const el = copasstState.election;
    const totalEligible = el.totalEligibleVoters || activeWorkersCount;
    const totalSubmitted = el.voterAuditLog?.length || el.votesSubmitted || 0;
    const participationPct = totalEligible > 0 ? Math.round((totalSubmitted / totalEligible) * 100) : 0;

    addBlockTitle('1. Fundamento Normativo y Resumen de la Jornada Electoral');
    addParagraph(
      `En cumplimiento del artículo 2 y 5 de la Resolución 2013 de 1986 y el Estándar 1.1.6 de la Resolución 0312 de 2019, se realizó la elección democrática, libre y secreta de los representantes de los trabajadores ante el COPASST de ${companyName} para el periodo ${el.periodStart} – ${el.periodEnd}.`
    );
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.8, cellPadding: 2 },
      body: [
        ['Periodo Electoral', `${el.periodStart} – ${el.periodEnd}`, 'Estado del Proceso', el.isClosed ? 'Cerrada con escrutinio oficial' : 'En curso'],
        ['Trabajadores Habilitados (Padrón)', String(totalEligible), 'Votos Registrados / Participación', `${totalSubmitted} voto(s) (${participationPct}%)`],
        ['Votos en Blanco', String(el.blankVotes || 0), 'Fecha de Cierre', clean(el.closedAt, 'Pendiente cierre')]
      ]
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

    addBlockTitle('2. Escrutinio Detallado por Candidato y Asignación de Curules');
    const sorted = [...(el.candidates || [])].sort((a, b) => (b.votesCount || 0) - (a.votesCount || 0));
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.5, cellPadding: 2 },
      headStyles: { fillColor: [4, 120, 87], textColor: [255, 255, 255] },
      head: [['Candidato', 'Cargo / Área', 'Votos', 'Resultado / Asignación']],
      body:
        sorted.length > 0
          ? sorted.map(c => {
              const w = workerLabel(workers, c.workerId);
              return [
                c.workerName || w.name,
                c.area || w.area,
                String(c.votesCount || 0),
                c.isElected ? `ELEGIDO (${c.electedRole || 'REPRESENTANTE'})` : 'No elegido'
              ];
            })
          : [['Pendiente postulaciones / votación', '-', '0', 'Sin candidatos registrados']]
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
    if (copasstState.electionActNotes?.trim()) {
      addBlockTitle('Observaciones del Escrutinio');
      addParagraph(copasstState.electionActNotes);
    }
    addCustomExpansionSections();

    addBlockTitle('3. Firmas de Jurados, Testigos y Participantes de Escrutinio');
    const baseSigners: PdfSignerBox[] = [
      { label: 'Responsable SG-SST / Escrutinio', name: 'Responsable designado', sub: 'Validación de escrutinio' },
      { label: 'Testigo de los Trabajadores', name: 'Por registrar', sub: 'Firma de conformidad' }
    ];
    drawManualSignatureGrid(mergeDocSignatures(baseSigners, docSignatures));
  } else if (docType === 'INSTALLATION') {
    addBlockTitle('1. Instalación Formal y Verificación de Quorum');
    addParagraph(
      `Siendo la fecha ${clean(copasstState.installationActDate, docDate)}, con la presencia de los integrantes designados y elegidos, se instala oficialmente el COPASST de ${companyName} para el periodo ${copasstState.periodStart} – ${copasstState.periodEnd}, asumiendo las funciones establecidas en la Resolución 2013 de 1986 y el Decreto 1072 de 2015.`
    );
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.5, cellPadding: 2 },
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] },
      head: [['Integrante', 'Documento', 'Cargo', 'Representación', 'Rol en Comité', 'Fecha']],
      body: activeMembers.length > 0 ? memberRows(activeMembers) : [['Pendiente conformación', '-', '-', '-', '-', '-']]
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

    addBlockTitle('2. Funciones Estatutarias Asumidas (Resolución 2013 de 1986 Arts. 11, 12 y 13)');
    addParagraph(
      '• Funciones del Comité (Art. 11): Proponer medidas y actividades de prevención; vigilar el desarrollo del SG-SST; colaborar en el análisis de causas de accidentes de trabajo y enfermedades laborales; visitar periódicamente los lugares de trabajo e inspeccionar ambientes, máquinas y equipos; estudiar sugerencias de los trabajadores y servir de organismo de coordinación entre empleador y trabajadores.\n' +
        '• Funciones del Presidente (Art. 12): Presidir y orientar las reuniones; determinar lugar y hora; notificar por escrito las convocatorias; preparar temas y tramitar ante la administración las recomendaciones aprobadas.\n' +
        '• Funciones del Secretario (Art. 13): Verificar la asistencia; tomar nota de los temas tratados, elaborar el acta de cada reunión y someterla a discusión y aprobación; llevar el archivo de actas y soportes (custodia 20 años).'
    );

    if (copasstState.installationActNotes?.trim()) {
      addBlockTitle('3. Acuerdos de Instalación');
      addParagraph(copasstState.installationActNotes);
    }
    addCustomExpansionSections();

    addBlockTitle('Firmas de Instalación del Comité');
    const baseSigners: PdfSignerBox[] = activeMembers.map(m => {
      const w = workerLabel(workers, m.workerId);
      return { workerId: m.workerId, label: `${m.role} (${m.party})`, name: w.name, sub: `C.C. ${w.doc}` };
    });
    drawManualSignatureGrid(mergeDocSignatures(baseSigners, docSignatures));
  } else if (docType === 'MEETING_ACT' || docType === 'ATTENDANCE_RECORD') {
    const m = meeting || copasstState.meetings[0];
    if (!m) {
      addBlockTitle('Sin Reuniones Registradas');
      addParagraph('No existe ninguna reunión registrada en el periodo actual para generar el acta.');
      addCustomExpansionSections();
      if (docSignatures.length > 0) {
        addBlockTitle('Firmas Registradas');
        drawManualSignatureGrid(mergeDocSignatures([], docSignatures));
      }
    } else {
      const quorumRequired = Math.floor(Math.max(activeMembers.length, 2) / 2) + 1;
      const attendeesCount = (m.attendeesWorkerIds || []).length;

      addBlockTitle(`1. Identificación de la Reunión y Quorum (${m.meetingType || 'ORDINARIA'} No. ${m.meetingNumber})`);
      autoTable(doc, {
        startY: y,
        margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
        theme: 'grid',
        styles: { fontSize: 7.8, cellPadding: 2 },
        body: [
          ['Código del Acta', m.actaCode, 'Tipo de Reunión', m.meetingType || 'ORDINARIA'],
          ['Fecha y Hora', `${m.date} ${m.time ? `• ${m.time}` : ''}`, 'Modalidad / Lugar', `${m.modality} — ${m.locationOrLink}`],
          ['Comité', `COPASST ${companyName}`, 'Periodo', `${copasstState.periodStart} – ${copasstState.periodEnd}`],
          ['Verificación de Quorum (Art. 7 Res. 2013/86)', `${attendeesCount} asistente(s) (Mínimo requerido: ${quorumRequired})`, 'Estado Quorum', attendeesCount >= quorumRequired ? 'QUORUM REGLAMENTARIO VERIFICADO' : 'REVISAR QUORUM']
        ]
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

      addBlockTitle('2. Lista Oficial de Asistentes');
      const attRows = (m.attendeesWorkerIds || []).map(id => {
        const w = workerLabel(workers, id);
        const sigMeeting = (m.membersSignatures || []).find(s => s.workerId === id);
        const sigDoc = docSignatures.find(s => s.workerId === id);
        const isSigned = Boolean(sigDoc || (sigMeeting?.signed && sigMeeting.signatureDataUrl));
        const signedAt = sigDoc?.signedAt || sigMeeting?.signedAt;
        return [
          w.name,
          w.doc,
          w.position,
          sigDoc?.role || sigMeeting?.role || 'Integrante / Invitado',
          isSigned && signatureMode === 'DIGITAL_BOARD' ? `Firmado (${signedAt || 'Tablero'})` : 'Firma en acta'
        ];
      });
      autoTable(doc, {
        startY: y,
        margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
        theme: 'grid',
        styles: { fontSize: 7.4, cellPadding: 2 },
        headStyles: { fillColor: [4, 120, 87], textColor: [255, 255, 255] },
        head: [['Nombre Completo', 'Documento', 'Cargo', 'Rol en COPASST', 'Estado de Firma']],
        body: attRows.length > 0 ? attRows : [['Pendiente registrar asistentes', '-', '-', '-', '-']]
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

      if (docType === 'MEETING_ACT') {
        addBlockTitle('3. Orden del Día y Desarrollo de la Sesión');
        const agendaRows =
          m.agendaDetails && m.agendaDetails.length > 0
            ? m.agendaDetails.map(d => [String(d.pointNumber), d.title, clean(d.discussionNotes || d.discussionNote, 'Tratado en sesión.')])
            : (m.agendaTopics || []).map((t, i) => [String(i + 1), t, m.discussionSummary || 'Tratado en sesión.']);
        autoTable(doc, {
          startY: y,
          margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
          theme: 'grid',
          styles: { fontSize: 7.3, cellPadding: 2 },
          headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] },
          head: [['#', 'Punto del Orden del Día', 'Desarrollo']],
          body: agendaRows.length > 0 ? agendaRows : [['1', 'Orden del día', clean(m.discussionSummary)]],
          columnStyles: { 0: { cellWidth: 10 }, 1: { cellWidth: 55 }, 2: { cellWidth: contentWidth - 65 } }
        });
        y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

        addBlockTitle('4. Conclusiones, Decisiones y Recomendaciones al Empleador');
        addParagraph(clean(m.discussionSummary, 'Sin resumen adicional registrado.'));
        if (m.decisions && m.decisions.length > 0) {
          addParagraph(`Decisiones aprobadas:\n• ${m.decisions.join('\n• ')}`);
        }
        if (m.recommendations && m.recommendations.length > 0) {
          addParagraph(`Recomendaciones al Empleador:\n• ${m.recommendations.join('\n• ')}`);
        }
        if (m.customObservations?.trim()) {
          addParagraph(`Observaciones del Profesional / Comité: ${m.customObservations.trim()}`);
        }

        addBlockTitle('5. Compromisos y Responsables');
        autoTable(doc, {
          startY: y,
          margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
          theme: 'grid',
          styles: { fontSize: 7.3, cellPadding: 2 },
          headStyles: { fillColor: [180, 83, 9], textColor: [255, 255, 255] },
          head: [['Compromiso', 'Responsable', 'Fecha Límite', 'Estado']],
          body:
            (m.commitments || []).length > 0
              ? m.commitments.map(c => [c.description, c.responsibleName, c.dueDate, c.status])
              : [['Sin compromisos registrados en esta sesión', '-', '-', '-']]
        });
        y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
      }

      addCustomExpansionSections();

      addBlockTitle('Firmas de los Participantes');
      const baseSigners: PdfSignerBox[] =
        (m.membersSignatures || []).length > 0
          ? m.membersSignatures.map(s => ({
              workerId: s.workerId,
              label: s.role,
              name: s.memberName,
              sub: `C.C. ${s.docNumber || 'Por registrar'}`,
              dataUrl: s.signatureDataUrl,
              signedAt: s.signedAt
            }))
          : (m.attendeesWorkerIds || []).map(id => {
              const w = workerLabel(workers, id);
              return { workerId: id, label: 'Participante', name: w.name, sub: `C.C. ${w.doc}` };
            });
      drawManualSignatureGrid(mergeDocSignatures(baseSigners, docSignatures));
    }
  } else if (docType === 'COMMITMENTS_CONTROL') {
    const allComms = copasstState.commitments || [];
    const done = allComms.filter(c => c.status === 'CUMPLIDO').length;
    const pct = allComms.length > 0 ? Math.round((done / allComms.length) * 100) : 100;

    addBlockTitle('1. Marco Normativo y Resumen de Cumplimiento');
    addParagraph(
      `Seguimiento oficial al plan de compromisos del COPASST de ${companyName} (${meta.normativeBasis}). Total compromisos: ${allComms.length} • Cumplidos: ${done} (${pct}%) • Pendientes/En proceso: ${
        allComms.filter(c => c.status === 'PENDIENTE' || c.status === 'EN_PROCESO').length
      } • Vencidos: ${allComms.filter(c => c.status === 'VENCIDO').length}.`
    );

    addBlockTitle('2. Matriz Consolidada de Compromisos del COPASST');
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.4, cellPadding: 2 },
      headStyles: { fillColor: [4, 120, 87], textColor: [255, 255, 255] },
      head: [['Compromiso', 'Responsable', 'Fecha Límite', 'Estado']],
      body:
        allComms.length > 0
          ? allComms.map(c => [c.description, c.responsibleName, c.dueDate, c.status])
          : [['No existen compromisos registrados a la fecha', '-', '-', '-']]
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
    addCustomExpansionSections();

    const baseSigners: PdfSignerBox[] = activeMembers.slice(0, 2).map(m => {
      const w = workerLabel(workers, m.workerId);
      return { workerId: m.workerId, label: `${m.role} (${m.party})`, name: w.name, sub: `C.C. ${w.doc}` };
    });
    const merged = mergeDocSignatures(baseSigners, docSignatures);
    if (merged.length > 0) {
      addBlockTitle('3. Firmas de Verificación y Seguimiento');
      drawManualSignatureGrid(merged);
    }
  } else if (docType === 'PERIOD_CLOSURE') {
    addBlockTitle('1. Cierre y Finalización del Periodo Estatutario');
    addParagraph(
      `En la fecha ${clean(copasstState.closureActDate, new Date().toISOString().slice(0, 10))}, los integrantes del COPASST de ${companyName} (Periodo ${copasstState.periodStart} – ${copasstState.periodEnd}) formalizan el cierre de gestión del periodo conforme al artículo 6 de la Resolución 2013 de 1986, dejando constancia de ${copasstState.meetings.length} reunión(es) realizada(s), ${copasstState.commitments.filter(c => c.status === 'CUMPLIDO').length} compromiso(s) cumplido(s) de ${copasstState.commitments.length} registrado(s), ${copasstState.trainings.length} capacitación(es) y ${copasstState.findings.length} hallazgo(s) gestionado(s).`
    );
    addParagraph(
      'Entrega de Archivo Documental: En cumplimiento del artículo 2.2.4.6.13 del Decreto 1072 de 2015, la totalidad de actas, registros de asistencia, escrutinios e informes del periodo quedan bajo custodia digital y física de la empresa por un término mínimo de veinte (20) años.'
    );
    if (copasstState.closureActNotes?.trim()) {
      addParagraph(`Observaciones de cierre: ${copasstState.closureActNotes.trim()}`);
    }
    addCustomExpansionSections();

    addBlockTitle('2. Firmas de Cierre de Periodo');
    const baseSigners: PdfSignerBox[] = activeMembers.map(m => {
      const w = workerLabel(workers, m.workerId);
      return { workerId: m.workerId, label: `${m.role} (${m.party})`, name: w.name, sub: `C.C. ${w.doc}` };
    });
    drawManualSignatureGrid(mergeDocSignatures(baseSigners, docSignatures));
  } else if (docType === 'ANNUAL_REPORT') {
    addBlockTitle('1. Resumen Ejecutivo Anual del Comité (Revisión por la Alta Dirección)');
    addParagraph(
      `Informe consolidado de gestión del ${
        copasstState.mechanismType === 'VIGIA_SST' ? 'Vigía SST' : 'COPASST'
      } de ${companyName} (NIT ${companyNit}), periodo ${copasstState.periodStart} – ${copasstState.periodEnd}, emitido conforme a ${meta.normativeBasis}, integrando la información registrada en Comité, Capacitación, Inspecciones y Acciones ACPM.`
    );

    addBlockTitle('2. Reuniones y Compromisos del Comité');
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.4, cellPadding: 2 },
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] },
      head: [['Acta', 'Tipo', 'Fecha', 'Modalidad', 'Compromisos']],
      body:
        copasstState.meetings.length > 0
          ? copasstState.meetings.map(m => [
              m.actaCode,
              m.meetingType || 'ORDINARIA',
              m.date,
              m.modality,
              `${(m.commitments || []).length} compromiso(s)`
            ])
          : [['Sin reuniones registradas', '-', '-', '-', '0']]
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

    addBlockTitle('3. Capacitaciones Asociadas al COPASST (Estándar 1.1.7)');
    const caps = annualData?.trainings || [];
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.4, cellPadding: 2 },
      headStyles: { fillColor: [4, 120, 87], textColor: [255, 255, 255] },
      head: [['Código', 'Tema de Capacitación', 'Fecha', 'Estado']],
      body:
        caps.length > 0
          ? caps.map(t => [clean(t.code, 'CAP'), t.topic, clean(t.actualDate || t.scheduledDate, 'Por definir'), t.status])
          : [['Sin capacitaciones asociadas al COPASST en el módulo central', '-', '-', '-']]
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

    addBlockTitle('4. Inspecciones de Seguridad (Módulo Inspecciones)');
    const insps = annualData?.inspections || [];
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.4, cellPadding: 2 },
      headStyles: { fillColor: [30, 64, 175], textColor: [255, 255, 255] },
      head: [['Consecutivo', 'Área / Equipo', 'Fecha', 'Cumplimiento / Estado']],
      body:
        insps.length > 0
          ? insps.map(i => [clean(i.consecutive, 'INSP'), i.areaLocation, i.inspectionDate, `${i.compliancePercentage ?? 'N/A'}% (${i.status})`])
          : [['Sin inspecciones registradas en el periodo', '-', '-', '-']]
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

    addBlockTitle('5. Hallazgos y Acciones Vinculadas (Módulo ACPM)');
    const acpms = annualData?.acpmActions || [];
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
      theme: 'grid',
      styles: { fontSize: 7.4, cellPadding: 2 },
      headStyles: { fillColor: [185, 28, 28], textColor: [255, 255, 255] },
      head: [['Código', 'Descripción de la Acción / Hallazgo', 'Origen', 'Responsable / Estado']],
      body:
        acpms.length > 0
          ? acpms.map(a => [clean(a.code, 'ACPM'), a.description, clean(a.source, 'COPASST'), `${clean(a.responsibleName, 'Asignado')} (${a.status})`])
          : [['Sin acciones ACPM vinculadas al comité', '-', '-', '-']]
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
    addCustomExpansionSections();

    const baseSigners: PdfSignerBox[] = activeMembers.slice(0, 2).map(m => {
      const w = workerLabel(workers, m.workerId);
      return { workerId: m.workerId, label: `${m.role} (${m.party})`, name: w.name, sub: `C.C. ${w.doc}` };
    });
    const merged = mergeDocSignatures(baseSigners, docSignatures);
    if (merged.length > 0) {
      addBlockTitle('6. Firmas de Presentación y Recibido (Alta Dirección / Comité)');
      drawManualSignatureGrid(merged);
    }
  }

  applyInstitutionalPdfChrome(doc, {
    title: docTitle,
    code: docCode,
    version: docVersion,
    date: docDate,
    status: 'VIGENTE',
    responsible: 'COPASST / Vigía SST',
    companyName,
    companyNit,
    companyLogo: organization?.logo
  });

  const fileName = `${docCode}_${docDate}_${docVersion}.pdf`;
  return { doc, fileName, dataUri: doc.output('datauristring') };
}
