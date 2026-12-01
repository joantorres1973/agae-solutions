import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { applyInstitutionalPdfChrome } from '@/lib/pdf-institutional-header';
import { CopasstHybridDocument } from '@/types/copasst';
import { CclComplaintCase, CclGlobalState, CclMeeting } from '@/types/ccl';

export interface CclHybridDocTemplateDef {
  docType: string;
  code: string;
  title: string;
  normativeBasis: string;
  category: 'ELECCION_CONFORMACION' | 'ACTAS_FUNCIONAMIENTO' | 'CASOS_RESERVA' | 'INFORMES_CIERRE';
  requiresMeeting?: boolean;
}

export type CclStructuredSection = NonNullable<CopasstHybridDocument['structuredSections']>[number];

export const CCL_HYBRID_DOC_TEMPLATES: CclHybridDocTemplateDef[] = [
  {
    docType: 'CONVOCATORIA',
    code: 'FT-SGSST-CCL-000',
    title: 'Convocatoria Oficial a Elecciones del CCL',
    normativeBasis: 'Res. 3461 de 2025 • Res. 0312 de 2019 (Estándar 1.1.8)',
    category: 'ELECCION_CONFORMACION'
  },
  {
    docType: 'EMPLOYER_DESIGNATION',
    code: 'FT-SGSST-CCL-001',
    title: 'Acta de Designación de Representantes del Empleador',
    normativeBasis: 'Res. 3461 de 2025 (Art. 3-5) • Dec. 1072 de 2015',
    category: 'ELECCION_CONFORMACION'
  },
  {
    docType: 'ELECTION_RESULTS',
    code: 'FT-SGSST-CCL-002',
    title: 'Acta de Escrutinio y Resultados Electorales del CCL',
    normativeBasis: 'Res. 3461 de 2025 • Res. 0312 de 2019 (Estándar 1.1.8)',
    category: 'ELECCION_CONFORMACION'
  },
  {
    docType: 'CONFORMATION_INSTALLATION',
    code: 'FT-SGSST-CCL-003',
    title: 'Acta de Conformación e Instalación del CCL',
    normativeBasis: 'Res. 3461 de 2025 (Arts. 3-7) • Dec. 1072 de 2015',
    category: 'ELECCION_CONFORMACION'
  },
  {
    docType: 'CONFIDENTIALITY_AGREEMENT',
    code: 'FT-SGSST-CCL-004',
    title: 'Acuerdos de Confidencialidad y Reserva Legal',
    normativeBasis: 'Res. 3461 de 2025 (Reserva y Custodia) • Ley 1581 de 2012',
    category: 'ACTAS_FUNCIONAMIENTO'
  },
  {
    docType: 'REGULATION',
    code: 'FT-SGSST-CCL-005',
    title: 'Reglamento Interno de Funcionamiento del CCL',
    normativeBasis: 'Res. 3461 de 2025 • Dec. 1072 de 2015',
    category: 'ACTAS_FUNCIONAMIENTO'
  },
  {
    docType: 'MEETING_ACT',
    code: 'FT-SGSST-CCL-006',
    title: 'Acta de Reunión Ordinaria / Extraordinaria del CCL',
    normativeBasis: 'Res. 3461 de 2025 • Dec. 1072 de 2015 (Art. 2.2.4.6.13)',
    category: 'ACTAS_FUNCIONAMIENTO',
    requiresMeeting: true
  },
  {
    docType: 'ATTENDANCE_RECORD',
    code: 'FT-SGSST-CCL-007',
    title: 'Registro Oficial de Asistencia a Reunión del CCL',
    normativeBasis: 'Res. 3461 de 2025 • Dec. 1072 de 2015 (Conservación 20 años)',
    category: 'ACTAS_FUNCIONAMIENTO',
    requiresMeeting: true
  },
  {
    docType: 'COMMITMENTS_RECORD',
    code: 'FT-SGSST-CCL-008',
    title: 'Registro y Seguimiento de Compromisos del CCL',
    normativeBasis: 'Res. 3461 de 2025 • Seguimiento Preventivo y Conciliatorio',
    category: 'ACTAS_FUNCIONAMIENTO'
  },
  {
    docType: 'COMPLAINT_CITATION',
    code: 'FT-SGSST-CCL-009',
    title: 'Recepción de Quejas y Citaciones Individuales',
    normativeBasis: 'Res. 3461 de 2025 • Debido Proceso y Reserva Documental',
    category: 'CASOS_RESERVA'
  },
  {
    docType: 'CASE_FOLLOWUP',
    code: 'FT-SGSST-CCL-010',
    title: 'Seguimiento Reservado de Casos de Convivencia',
    normativeBasis: 'Res. 3461 de 2025 • Custodia Confidencial de Expedientes',
    category: 'CASOS_RESERVA'
  },
  {
    docType: 'ANNUAL_REPORT',
    code: 'INF-SGSST-CCL-001',
    title: 'Informe Trimestral y Anual de Gestión del CCL',
    normativeBasis: 'Res. 3461 de 2025 • Res. 0312 de 2019 (Estándar 1.1.8)',
    category: 'INFORMES_CIERRE'
  },
  {
    docType: 'HANDOVER_ACT',
    code: 'FT-SGSST-CCL-011',
    title: 'Acta de Entrega del Comité de Convivencia Laboral',
    normativeBasis: 'Res. 3461 de 2025 • Transición de Período Estatutario',
    category: 'INFORMES_CIERRE'
  }
];

function getWorkerName(workers: any[], workerId?: string): string {
  if (!workerId) return 'Pendiente por definir';
  const w = workers.find(wk => wk.id === workerId);
  return w ? `${w.firstName} ${w.lastName}`.trim() : 'Integrante registrado';
}

function getWorkerDoc(workers: any[], workerId?: string): string {
  if (!workerId) return '—';
  const w = workers.find(wk => wk.id === workerId);
  return w?.docNumber || '—';
}

function getWorkerPos(workers: any[], workerId?: string): string {
  if (!workerId) return '—';
  const w = workers.find(wk => wk.id === workerId);
  return w?.position || '—';
}

export function buildCclRealDraftSections(params: {
  docType: string;
  cclState: CclGlobalState;
  organization: any;
  workers: any[];
  meeting?: CclMeeting | null;
  complaint?: CclComplaintCase | null;
}): {
  title: string;
  code: string;
  sections: CopasstHybridDocument['sections'];
  structuredSections: CclStructuredSection[];
} {
  const { docType, cclState, organization, workers, meeting, complaint } = params;
  const tpl = CCL_HYBRID_DOC_TEMPLATES.find(t => t.docType === docType) || CCL_HYBRID_DOC_TEMPLATES[0];
  const company = organization?.name || 'Empresa (Pendiente en configuración)';
  const nit = organization?.nit || 'Pendiente';
  const period = `${cclState.periodStart || '—'} al ${cclState.periodEnd || '—'}`;
  const members = cclState.members || [];
  const activeWorkersCount = workers.filter(w => w.status === 'ACTIVO').length;

  let structuredSections: CclStructuredSection[] = [];

  if (docType === 'CONVOCATORIA') {
    structuredSections = [
      {
        id: 'conv-1',
        heading: '1. Objeto de la Convocatoria Oficial',
        content: `La Gerencia / Dirección de ${company} (NIT: ${nit}) convoca a todos los trabajadores activos (${activeWorkersCount} colaboradores habilitados en Base Maestra) a participar en la postulación y elección democrática de sus representantes principales y suplentes ante el Comité de Convivencia Laboral (CCL) para el período estatutario de dos (2) años comprendido entre ${period}.`
      },
      {
        id: 'conv-2',
        heading: '2. Marco Normativo Aplicable (Resolución 3461 de 2025)',
        content:
          'Esta convocatoria se expide en cumplimiento de la Resolución 3461 de 2025 del Ministerio del Trabajo (que deroga expresamente las Resoluciones 652 y 1356 de 2012), el Decreto 1072 de 2015 y la Resolución 0312 de 2019 (Estándar 1.1.8), garantizando un proceso democrático mediante voto secreto, directo y universal.'
      },
      {
        id: 'conv-3',
        heading: '3. Cronograma Oficial del Proceso Electoral',
        content: `Código de convocatoria: ${cclState.election.convocationCode || 'CONV-CCL'}`,
        table: {
          headers: ['Etapa del Proceso', 'Fecha / Plazo', 'Medio / Responsable'],
          rows: [
            ['Publicación de Convocatoria', cclState.election.convocationDate || 'Pendiente por definir', 'Cartelera / Correo / Enlace AGAE'],
            ['Inscripción y Postulación de Candidatos', `${cclState.election.nominationStartDate || cclState.election.convocationDate || 'Inicio'} al ${cclState.election.nominationEndDate || 'Pendiente'}`, 'Formulario Público AGAE (con cédula)'],
            ['Jornada de Votación Secreta', `${cclState.election.votingStartDate || 'Pendiente'} al ${cclState.election.votingEndDate || 'Pendiente'}`, 'Urna Electrónica Secreta AGAE'],
            ['Escrutinio y Publicación de Resultados', cclState.election.scrutinyDate || 'Pendiente por definir', 'Coordinación SG-SST y Testigos']
          ]
        }
      },
      {
        id: 'conv-4',
        heading: '4. Requisitos de Postulación e Inhabilidades',
        content:
          'Podrán postularse los trabajadores activos que cuenten con competencias actitudinales y comportamentales tales como respeto, imparcialidad, tolerancia, serenidad, confidencialidad, reserva en el manejo de información y ética.\n\nNo podrán conformar el Comité quienes tengan quejas por acoso laboral formuladas o recibidas dentro de los seis (6) meses anteriores, ni sanciones disciplinarias vigentes.'
      },
      {
        id: 'conv-5',
        heading: '5. Procedimiento de Votación y Canales de Divulgación',
        content: `Los trabajadores habilitados podrán postularse y emitir su voto a través del enlace público institucional habilitado por ${company}, validando su identidad únicamente mediante número de cédula contra la Base Maestra para asegurar un voto por persona y secreto absoluto del sufragio.`
      }
    ];
  } else if (docType === 'EMPLOYER_DESIGNATION') {
    const employerMembers = members.filter(m => m.party === 'EMPLEADOR');
    structuredSections = [
      {
        id: 'des-1',
        heading: '1. Objeto y Fundamento Legal de la Designación',
        content: `En cumplimiento de la Resolución 3461 de 2025 del Ministerio del Trabajo y el Decreto 1072 de 2015, el Representante Legal / Gerencia de ${company} (NIT: ${nit}) formaliza mediante el presente documento la designación directa de los representantes del empleador ante el Comité de Convivencia Laboral (CCL) para el período ${period}.`
      },
      {
        id: 'des-2',
        heading: '2. Representantes Designados por el Empleador',
        content:
          employerMembers.length > 0
            ? `Se designan ${employerMembers.length} representante(s) del empleador conforme a la escala normativa (${cclState.applicability.normativeReference}):`
            : 'Pendiente de designar representantes del empleador en la pestaña Conformación del módulo CCL.',
        table: {
          headers: ['Nombre Completo', 'Cédula', 'Cargo', 'Calidad', 'Rol en CCL', 'Fecha Designación'],
          rows:
            employerMembers.length > 0
              ? employerMembers.map(m => [
                  getWorkerName(workers, m.workerId),
                  getWorkerDoc(workers, m.workerId),
                  getWorkerPos(workers, m.workerId),
                  m.isPrincipal ? 'Principal' : 'Suplente',
                  m.role,
                  m.appointmentDate || '—'
                ])
              : [['Pendiente de designar', '—', '—', '—', '—', '—']]
        }
      },
      {
        id: 'des-3',
        heading: '3. Vigencia, Funciones y Deber de Reserva',
        content: `Los representantes designados ejercerán sus funciones por un período de dos (2) años (${period}), comprometiéndose a actuar con imparcialidad, enfoque preventivo y conciliador, manteniendo absoluta reserva sobre toda la información y expedientes que conozcan en el ejercicio de su cargo.`
      },
      {
        id: 'des-4',
        heading: '4. Aceptación y Constancia de Designación',
        content:
          'Con la firma electrónica o física del presente documento, los designados aceptan la responsabilidad asignada y el Empleador deja constancia oficial para soporte del Estándar 1.1.8 del SG-SST.'
      }
    ];
  } else if (docType === 'ELECTION_RESULTS') {
    const candidates = cclState.election.candidates || [];
    const sorted = [...candidates].sort((a, b) => (b.votesCount || 0) - (a.votesCount || 0));
    const eligible = cclState.election.totalEligibleVoters || activeWorkersCount;
    const submitted = Math.max(cclState.election.votesSubmitted || 0, (cclState.election.voterAuditLog || []).length);
    const pct = eligible > 0 ? Math.round((submitted / eligible) * 100) : 0;

    structuredSections = [
      {
        id: 'esc-1',
        heading: '1. Datos Generales de la Jornada Electoral',
        content: `Empresa: ${company} (NIT: ${nit})\nPeríodo del CCL: ${period}\nConvocatoria: ${cclState.election.convocationCode || 'CONV-CCL'}\nFecha de votación: ${cclState.election.votingStartDate || 'Pendiente'} al ${cclState.election.votingEndDate || 'Pendiente'}\nEstado del proceso: ${cclState.election.isClosed ? 'Escrutinio cerrado y oficializado' : 'Proceso en curso'}`
      },
      {
        id: 'esc-2',
        heading: '2. Verificación de Participación y Censo de Votantes',
        content: 'Consolidado estadístico de participación electoral (voto secreto y único por cédula):',
        table: {
          headers: ['Indicador Electoral', 'Resultado'],
          rows: [
            ['Trabajadores habilitados en censo', String(eligible)],
            ['Total sufragios emitidos', String(submitted)],
            ['Porcentaje de participación', `${pct}%`],
            ['Votos en blanco', String(cclState.election.blankVotes || 0)]
          ]
        }
      },
      {
        id: 'esc-3',
        heading: '3. Escrutinio Detallado por Candidato',
        content: sorted.length > 0 ? 'Resultados obtenidos por cada candidato postulado:' : 'No hay candidatos registrados en este proceso.',
        table: {
          headers: ['#', 'Candidato', 'Cédula', 'Cargo', 'Votos', 'Resultado'],
          rows:
            sorted.length > 0
              ? sorted.map((c, idx) => [
                  String(idx + 1),
                  getWorkerName(workers, c.workerId),
                  getWorkerDoc(workers, c.workerId),
                  getWorkerPos(workers, c.workerId),
                  String(c.votesCount || 0),
                  c.isElected ? `ELECTO (${c.electedRole || 'REPRESENTANTE'})` : 'No electo'
                ])
              : [['—', 'Sin candidatos registrados', '—', '—', '0', '—']]
        }
      },
      {
        id: 'esc-4',
        heading: '4. Proclamación y Garantía de Secreto del Voto',
        content: cclState.election.isClosed
          ? 'Se proclaman formalmente electos los candidatos con mayor votación conforme a la tabla de escrutinio para integrar el Comité de Convivencia Laboral, dejando constancia de que el sistema garantizó la separación técnica entre la identidad del votante y su elección.'
          : 'El escrutinio definitivo se formalizará una vez se cierre oficialmente la urna de votación.'
      }
    ];
  } else if (docType === 'CONFORMATION_INSTALLATION') {
    structuredSections = [
      {
        id: 'conf-1',
        heading: '1. Identificación del Acta, Objeto y Vigencia',
        content: `Acta N°: ${cclState.conformationActNumber || 'ACTA-CCL-001'}\nEmpresa: ${company} (NIT: ${nit})\nFecha de conformación: ${cclState.conformationActDate || 'Pendiente'}\nFecha de instalación: ${cclState.installationActDate || 'Pendiente'}\nVigencia estatutaria (2 años): ${period}\nNormativa aplicable: ${cclState.applicability.normativeReference} — ${cclState.applicability.explanation}`
      },
      {
        id: 'conf-2',
        heading: '2. Integración Paritaria del Comité de Convivencia Laboral',
        content:
          members.length > 0
            ? 'Relación oficial de los integrantes designados por el empleador y elegidos por los trabajadores:'
            : 'Pendiente de completar la conformación de integrantes en el módulo CCL.',
        table: {
          headers: ['Estamento', 'Nombre Completo', 'Cédula', 'Cargo', 'Calidad', 'Rol en CCL'],
          rows:
            members.length > 0
              ? members.map(m => [
                  m.party,
                  getWorkerName(workers, m.workerId),
                  getWorkerDoc(workers, m.workerId),
                  getWorkerPos(workers, m.workerId),
                  m.isPrincipal ? 'Principal' : 'Suplente',
                  m.role
                ])
              : [['Pendiente', 'Sin integrantes registrados', '—', '—', '—', '—']]
        }
      },
      {
        id: 'conf-3',
        heading: '3. Elección de Presidencia y Secretaría e Instalación Formal',
        content: `Instalado el Comité Paritario, los integrantes ratifican la elección de Presidente(a) y Secretario(a) conforme a la Resolución 3461 de 2025.\n• Presidencia asignada: ${getWorkerName(workers, cclState.presidentWorkerId || members.find(m => m.role === 'PRESIDENTE')?.workerId)}\n• Secretaría asignada: ${getWorkerName(workers, cclState.secretaryWorkerId || members.find(m => m.role === 'SECRETARIO')?.workerId)}`
      },
      {
        id: 'conf-4',
        heading: '4. Periodicidad de Sesiones, Quórum y Reserva Documental',
        content:
          'El Comité de Convivencia Laboral sesionará ordinariamente de manera mensual (o según periodicidad definida en su reglamento interno) y extraordinariamente cuando se presenten situaciones que requieran intervención inmediata, dejando constancia bajo estricta reserva y custodia documental.'
      }
    ];
  } else if (docType === 'CONFIDENTIALITY_AGREEMENT') {
    structuredSections = [
      {
        id: 'cag-1',
        heading: '1. Objeto y Alcance del Acuerdo de Confidencialidad',
        content: `El presente Acuerdo de Confidencialidad y Reserva Legal obliga a todos los integrantes principales y suplentes del Comité de Convivencia Laboral de ${company} (NIT: ${nit}), período ${period}, respecto a toda la información verbal, escrita, digital o audiovisual conocida en el trámite de solicitudes y quejas.`
      },
      {
        id: 'cag-2',
        heading: '2. Obligaciones de Reserva, Custodia y Protección de Datos',
        content:
          'En cumplimiento de la Resolución 3461 de 2025 y la Ley 1581 de 2012 (Protección de Datos Personales), cada integrante se obliga a:\n1. Guardar reserva absoluta sobre la identidad de quejosos, señalados y testigos.\n2. No divulgar, copiar, fotografiar ni reenviar actas de escucha, pruebas o acuerdos fuera de los canales autorizados del CCL.\n3. Mantener la obligación de confidencialidad incluso después de finalizar su período en el Comité.'
      },
      {
        id: 'cag-3',
        heading: '3. Registro de Suscripción de Integrantes del CCL',
        content: 'Estado de suscripción registrado en la plataforma AGAE:',
        table: {
          headers: ['Integrante', 'Cédula', 'Estamento / Rol', 'Estado de Reserva', 'Fecha / Trazabilidad'],
          rows:
            members.length > 0
              ? members.map(m => [
                  getWorkerName(workers, m.workerId),
                  getWorkerDoc(workers, m.workerId),
                  `${m.party} • ${m.role}`,
                  m.signedConfidentialityAgreement ? 'Firmado' : 'Pendiente de firma',
                  m.confidentialitySignedAt ? `${m.confidentialitySignedAt} (${m.confidentialityToken || 'OK'})` : '—'
                ])
              : [['Sin integrantes registrados', '—', '—', '—', '—']]
        }
      },
      {
        id: 'cag-4',
        heading: '4. Declaración de Aceptación y Consecuencias',
        content:
          'Los firmantes declaran conocer que la vulneración del deber de reserva compromete la integridad del debido proceso y dará lugar a las acciones disciplinarias y legales aplicables.'
      }
    ];
  } else if (docType === 'REGULATION') {
    const rawReg = (cclState.reglamentoText || '').trim();
    structuredSections = [
      {
        id: 'reg-1',
        heading: 'Capítulo I. Naturaleza, Objeto y Marco Normativo (Arts. 1–3)',
        content: `Artículo 1. Naturaleza: El Comité de Convivencia Laboral de ${company} (NIT: ${nit}) es una instancia preventiva, conciliadora y orientadora, sin funciones sancionatorias ni jurisdiccionales.\nArtículo 2. Objeto: Promover un ambiente de convivencia laboral armónico y prevenir conductas constitutivas de acoso laboral.\nArtículo 3. Marco Normativo: Se rige por la Resolución 3461 de 2025 del Ministerio del Trabajo (que deroga las Resoluciones 652 y 1356 de 2012), el Decreto 1072 de 2015 y la Resolución 0312 de 2019.`
      },
      {
        id: 'reg-2',
        heading: 'Capítulo II. Conformación, Período e Inhabilidades (Arts. 4–7)',
        content: `Artículo 4. Integración Paritaria: Integrado por igual número de representantes del empleador y de los trabajadores (${cclState.applicability.normativeReference}).\nArtículo 5. Período: Dos (2) años (${period}).\nArtículo 6. Inhabilidades: No podrán integrarlo quienes hayan formulado o recibido quejas por acoso laboral en los últimos seis (6) meses.`
      },
      {
        id: 'reg-3',
        heading: 'Capítulo III. Funciones del Presidente, Secretario y Miembros (Arts. 8–10)',
        content:
          'Artículo 8. Presidente: Convocar sesiones, presidir reuniones, tramitar recomendaciones ante la alta dirección y gestionar recursos.\nArtículo 9. Secretario: Recibir quejas, custodiar expedientes reservados, citar a las partes, elaborar actas y realizar seguimiento de compromisos.\nArtículo 10. Integrantes: Participar con imparcialidad, confidencialidad y respeto en las sesiones y diligencias.'
      },
      {
        id: 'reg-4',
        heading: 'Capítulo IV. Sesiones, Quórum y Procedimiento Confidencial (Arts. 11–18)',
        content: rawReg || 'Artículo 11. Sesiones ordinarias y extraordinarias con quórum de la mitad más uno.\nArtículo 12. Recepción confidencial, examen preliminar, escucha individual de cada parte, diálogo de concertación, plan de mejora y seguimiento reservado.'
      },
      {
        id: 'reg-5',
        heading: 'Capítulo V. Custodia Documental y Vigencia (Arts. 19–21)',
        content: `Artículo 19. Reserva Absoluta: Los archivos del CCL tienen carácter reservado y se conservan bajo custodia segura.\nArtículo 20. Vigencia: Versión ${cclState.reglamentoVersion || 'V001'}${cclState.reglamentoApprovedDate ? ` (Aprobado: ${cclState.reglamentoApprovedDate})` : ''}.`
      }
    ];
  } else if (docType === 'MEETING_ACT') {
    const m = meeting || cclState.meetings[0];
    const attendees = m?.attendeesWorkerIds || [];
    const commitments = m?.commitments || [];
    structuredSections = [
      {
        id: 'act-1',
        heading: '1. Datos Generales de la Sesión',
        content: m
          ? `Acta N°: ${m.actaCode}\nTipo de sesión: ${m.type}\nFecha: ${m.date} • Hora: ${m.time || '09:00 AM'}\nModalidad: ${m.modality}\nLugar / Enlace: ${m.locationOrLink || 'Sede Principal'}`
          : 'Pendiente de registrar una reunión en el módulo Reuniones y Actas.'
      },
      {
        id: 'act-2',
        heading: '2. Verificación de Asistencia y Quórum',
        content: attendees.length > 0 ? `Asistieron ${attendees.length} integrante(s) a la sesión:` : 'Sin asistentes registrados.',
        table: {
          headers: ['#', 'Nombre Completo', 'Cédula', 'Cargo', 'Asistencia'],
          rows:
            attendees.length > 0
              ? attendees.map((id, i) => [
                  String(i + 1),
                  getWorkerName(workers, id),
                  getWorkerDoc(workers, id),
                  getWorkerPos(workers, id),
                  'Presente ✓'
                ])
              : [['—', 'Sin asistentes registrados', '—', '—', '—']]
        }
      },
      {
        id: 'act-3',
        heading: '3. Orden del Día Tratado',
        content:
          m?.agendaTopics?.length
            ? m.agendaTopics.map((t, i) => `${i + 1}. ${t}`).join('\n')
            : '1. Verificación de quórum\n2. Lectura y aprobación del acta anterior\n3. Revisión de actuaciones preventivas y seguimiento\n4. Proposiciones y varios'
      },
      {
        id: 'act-4',
        heading: '4. Desarrollo de la Reunión y Deliberaciones',
        content: m?.discussionSummary || 'Sin síntesis registrada en la sesión.'
      },
      {
        id: 'act-5',
        heading: '5. Decisiones y Recomendaciones Preventivas',
        content:
          m?.preventiveRecommendations?.length
            ? m.preventiveRecommendations.map((r, i) => `${i + 1}. ${r}`).join('\n')
            : 'Sin recomendaciones adicionales registradas.'
      },
      {
        id: 'act-6',
        heading: '6. Compromisos Acordados',
        content: commitments.length > 0 ? 'Compromisos establecidos durante la sesión:' : 'No se registraron nuevos compromisos en esta sesión.',
        table: {
          headers: ['Compromiso', 'Responsable', 'Fecha Límite', 'Estado'],
          rows:
            commitments.length > 0
              ? commitments.map(c => [c.description, c.responsibleName, c.dueDate, c.status])
              : [['Sin compromisos registrados', '—', '—', '—']]
        }
      },
      {
        id: 'act-7',
        heading: '7. Observaciones y Cierre',
        content: m?.customObservations || `Siendo las ____ se da por terminada la sesión ${m?.actaCode || ''} y se suscribe en señal de conformidad.`
      }
    ];
  } else if (docType === 'ATTENDANCE_RECORD') {
    const m = meeting || cclState.meetings[0];
    const attendees = m?.attendeesWorkerIds || [];
    structuredSections = [
      {
        id: 'att-1',
        heading: '1. Identificación de la Reunión / Actividad',
        content: m
          ? `Acta / Código de sesión: ${m.actaCode}\nEmpresa: ${company} (NIT: ${nit})\nFecha: ${m.date} • Hora: ${m.time || '09:00 AM'}\nModalidad: ${m.modality} • Lugar / Enlace: ${m.locationOrLink || 'Sede Principal'}`
          : 'Pendiente de seleccionar una reunión registrada.'
      },
      {
        id: 'att-2',
        heading: '2. Listado Oficial de Asistentes',
        content: 'Registro oficial de participación (conservación documental a 20 años conforme al Decreto 1072 de 2015):',
        table: {
          headers: ['#', 'Nombre Completo', 'Cédula', 'Cargo', 'Estado / Constancia'],
          rows:
            attendees.length > 0
              ? attendees.map((id, i) => [
                  String(i + 1),
                  getWorkerName(workers, id),
                  getWorkerDoc(workers, id),
                  getWorkerPos(workers, id),
                  'Asistió'
                ])
              : [['—', 'Sin asistentes registrados', '—', '—', '—']]
        }
      },
      {
        id: 'att-3',
        heading: '3. Constancia de Quórum y Custodia',
        content: `Se certifica la asistencia de ${attendees.length} integrante(s) a la sesión ${m?.actaCode || ''}.`
      }
    ];
  } else if (docType === 'COMMITMENTS_RECORD') {
    const meetingRows = (cclState.meetings || []).flatMap(m =>
      (m.commitments || []).map(c => [m.actaCode, c.description, c.responsibleName, c.dueDate, c.status])
    );
    const caseRows = (cclState.complaints || []).flatMap(cas =>
      (cas.improvementPlan?.commitments || []).map(c => [`Caso ${cas.code} (Reserva)`, c.description, c.responsibleName, c.dueDate, c.status])
    );
    const allRows = [...meetingRows, ...caseRows];
    const fulfilled = allRows.filter(r => r[4] === 'CUMPLIDO').length;

    structuredSections = [
      {
        id: 'com-1',
        heading: '1. Objeto y Alcance del Registro de Compromisos',
        content: `Consolidado de seguimiento a los compromisos preventivos, pedagógicos y de mejora acordados por el Comité de Convivencia Laboral de ${company} (NIT: ${nit}), período ${period}.`
      },
      {
        id: 'com-2',
        heading: '2. Matriz Consolidada de Compromisos',
        content: `Total de compromisos registrados: ${allRows.length} (Cumplidos: ${fulfilled} | Pendientes/En proceso: ${allRows.length - fulfilled}).`,
        table: {
          headers: ['Origen', 'Descripción del Compromiso', 'Responsable', 'Fecha Límite', 'Estado'],
          rows: allRows.length > 0 ? allRows : [['—', 'Sin compromisos registrados aún', '—', '—', '—']]
        }
      },
      {
        id: 'com-3',
        heading: '3. Balance y Observaciones de Seguimiento',
        content:
          allRows.length > 0
            ? `Porcentaje actual de cumplimiento: ${Math.round((fulfilled / allRows.length) * 100)}%. El Comité verificará en cada sesión ordinaria el cierre efectivo con evidencias.`
            : 'Pendiente de registrar compromisos en reuniones o planes de mejora.'
      }
    ];
  } else if (docType === 'COMPLAINT_CITATION') {
    const target = complaint || cclState.complaints[0];
    structuredSections = [
      {
        id: 'cit-1',
        heading: '1. Garantías del Debido Proceso y Reserva Legal',
        content: `En cumplimiento de la Resolución 3461 de 2025, la recepción de solicitudes y citaciones del Comité de Convivencia Laboral de ${company} (NIT: ${nit}) se tramita bajo estricta reserva, imparcialidad, respeto y sin emitir calificativos jurídicos ni sancionatorios.`
      },
      {
        id: 'cit-2',
        heading: '2. Ficha Reservada de Recepción de Solicitud / Queja',
        content: target
          ? `Información básica del expediente ${target.code} (identidades bajo reserva):`
          : 'No hay casos radicados seleccionados. Diligencie los datos reales al radicar el caso.',
        table: {
          headers: ['Campo del Expediente', 'Dato Registrado'],
          rows: target
            ? [
                ['Código Único de Caso', target.code],
                ['Canal de Recepción', target.channel.replace(/_/g, ' ')],
                ['Fecha de Radicación / Recepción', `${target.filingDate} / ${target.receptionDate}`],
                ['Fecha Límite de Trámite', target.resolutionDeadline],
                ['Lugar de los Hechos', target.incidentLocation],
                ['Etapa Actual', target.status.replace(/_/g, ' ')]
              ]
            : [['Estado', 'Sin caso seleccionado']]
        }
      },
      {
        id: 'cit-3',
        heading: '3. Síntesis Objetiva de la Solicitud',
        content: target?.factsDescription || 'Pendiente de registrar el relato objetivo de los hechos.'
      },
      {
        id: 'cit-4',
        heading: '4. Citación Individual Confidencial a Diligencia de Escucha',
        content:
          'Por medio de la presente, el Comité de Convivencia Laboral cita de manera individual y reservada a la parte convocada para ser escuchada en sesión privada.\n• Fecha de citación: ____ / ____ / 202__\n• Hora: ________\n• Lugar / Canal privado: ________________________\nSe garantiza el derecho a ser escuchado en un espacio respetuoso, imparcial y confidencial.'
      }
    ];
  } else if (docType === 'CASE_FOLLOWUP') {
    const target = complaint || cclState.complaints[0];
    const timeline = target?.timeline || [];
    const followUps = target?.followUps || [];
    structuredSections = [
      {
        id: 'seg-1',
        heading: '1. Identificación Reservada del Expediente',
        content: target
          ? `Código del expediente: ${target.code}\nEstado actual: ${target.status.replace(/_/g, ' ')}\nFecha de radicación: ${target.filingDate} • Plazo límite: ${target.resolutionDeadline}\nEmpresa: ${company} (NIT: ${nit})`
          : 'No existen expedientes registrados para seguimiento.'
      },
      {
        id: 'seg-2',
        heading: '2. Trazabilidad Cronológica de Actuaciones',
        content: 'Historial reservado de etapas y diligencias ejecutadas por el Comité:',
        table: {
          headers: ['Fecha / Hora', 'Actuación Realizada', 'Responsable'],
          rows:
            timeline.length > 0
              ? timeline.map(t => [t.date, t.action, t.responsible])
              : [['—', 'Sin actuaciones registradas aún', '—']]
        }
      },
      {
        id: 'seg-3',
        heading: '3. Verificación de Acuerdos y Seguimientos Realizados',
        content: 'Control de cumplimiento efectivo de compromisos pactados:',
        table: {
          headers: ['Fecha', 'Observaciones del Seguimiento', 'Cumplimiento Efectivo'],
          rows:
            followUps.length > 0
              ? followUps.map(f => [f.date, f.observations, f.effectiveCompliance ? 'SÍ' : 'NO'])
              : [['—', 'Sin seguimientos registrados aún', '—']]
        }
      },
      {
        id: 'seg-4',
        heading: '4. Custodia Confidencial y Cierre / Remisión',
        content: target?.closure
          ? `Motivo de cierre: ${target.closure.closureReason}\nResumen de cierre: ${target.closure.closureSummary}`
          : 'Expediente bajo custodia reservada del Comité de Convivencia Laboral conforme a la Resolución 3461 de 2025.'
      }
    ];
  } else if (docType === 'HANDOVER_ACT') {
    const openCases = (cclState.complaints || []).filter(c => c.status !== 'CERRADA' && c.status !== 'ARCHIVADA_RESERVA').length;
    structuredSections = [
      {
        id: 'ent-1',
        heading: '1. Objeto y Período de Transición del Comité',
        content: `Acta de Entrega formal del Comité de Convivencia Laboral de ${company} (NIT: ${nit}) al cierre del período ${period}, garantizando la continuidad operativa y la cadena de custodia reservada de los expedientes.`
      },
      {
        id: 'ent-2',
        heading: '2. Inventario de Gestión y Custodia Documental',
        content: 'Resumen real de archivos, actas y expedientes entregados:',
        table: {
          headers: ['Concepto Entregado', 'Cantidad / Estado', 'Observación de Custodia'],
          rows: [
            ['Integrantes del período', String(members.length), 'Actas de designación, elección y confidencialidad'],
            ['Actas de sesiones ordinarias/extraordinarias', String(cclState.meetings.length), 'Custodia a 20 años (Dec. 1072/2015)'],
            ['Total expedientes tramitados', String((cclState.complaints || []).length), 'Archivo bajo estricta reserva'],
            ['Casos activos / en seguimiento trasladados', String(openCases), 'Continuidad prioritaria de términos'],
            ['Documentos generados en expediente híbrido', String((cclState.hybridDocuments || []).length), 'Repositorio Digital AGAE']
          ]
        }
      },
      {
        id: 'ent-3',
        heading: '3. Constancia de Entrega y Recepción Bajo Reserva',
        content:
          'Los integrantes salientes y entrantes dejan constancia de la entrega íntegra del archivo físico/digital del Comité de Convivencia Laboral, manteniendo vigente el deber de confidencialidad.'
      }
    ];
  } else {
    // ANNUAL_REPORT
    const totalComplaints = (cclState.complaints || []).length;
    const closedComplaints = (cclState.complaints || []).filter(c => c.status === 'CERRADA').length;
    const activeComplaints = totalComplaints - closedComplaints;
    structuredSections = [
      {
        id: 'inf-1',
        heading: '1. Objeto, Alcance y Período Reportado',
        content: `Informe Trimestral / Anual Agregado de Gestión del Comité de Convivencia Laboral de ${company} (NIT: ${nit}) correspondiente al período ${period}, elaborado en cumplimiento de la Resolución 3461 de 2025 sin revelar identidades ni datos sensibles.`
      },
      {
        id: 'inf-2',
        heading: '2. Indicadores Estadísticos Agregados de Gestión',
        content: 'Resultados consolidados con base en los registros reales de la plataforma:',
        table: {
          headers: ['Indicador de Gestión CCL', 'Resultado Real', 'Marco / Observación'],
          rows: [
            ['Integrantes activos del Comité', String(members.length), cclState.applicability.normativeReference],
            ['Sesiones ordinarias y extraordinarias realizadas', String(cclState.meetings.length), 'Res. 3461 de 2025'],
            ['Solicitudes / quejas confidenciales recibidas', String(totalComplaints), '100% anonimizado'],
            ['Casos cerrados con acuerdo / gestión', String(closedComplaints), `En trámite/seguimiento: ${activeComplaints}`],
            ['Actuaciones preventivas registradas', String((cclState.actuations || []).length), 'Gestión de buen trato'],
            ['Hallazgos de clima laboral atendidos', String((cclState.findings || []).length), 'Prevención psicosocial'],
            ['Capacitaciones ejecutadas', String((cclState.trainings || []).length), 'Sensibilización en convivencia']
          ]
        }
      },
      {
        id: 'inf-3',
        heading: '3. Acciones Preventivas, Capacitaciones y Articulación Psicosocial',
        content:
          (cclState.actuations || []).length + (cclState.trainings || []).length > 0
            ? `Durante el período se ejecutaron ${(cclState.actuations || []).length} actuación(es) preventiva(s) y ${(cclState.trainings || []).length} jornada(s) de capacitación orientadas al fortalecimiento de la comunicación asertiva y la prevención del acoso laboral.`
            : 'No se registran actuaciones preventivas ni capacitaciones adicionales en el módulo Funcionamiento durante el período.'
      },
      {
        id: 'inf-4',
        heading: '4. Recomendaciones a la Alta Dirección y Conclusiones',
        content:
          'Se recomienda mantener activos los canales confidenciales de recepción, dar continuidad a las jornadas de sensibilización sobre convivencia laboral y asegurar el cumplimiento oportuno de los planes de mejora concertados.'
      }
    ];
  }

  // Keep `sections` populated with clean fallback summary for legacy compatibility
  const sections: CopasstHybridDocument['sections'] = {
    objective: structuredSections[0]?.content || '',
    development: structuredSections.slice(1).map(s => `${s.heading}\n${s.content}`).join('\n\n')
  };

  return {
    title: mOrCaseTitle(docType, tpl.title, meeting, complaint),
    code: tpl.code,
    sections,
    structuredSections
  };
}

function mOrCaseTitle(
  docType: string,
  baseTitle: string,
  meeting?: CclMeeting | null,
  complaint?: CclComplaintCase | null
): string {
  if ((docType === 'MEETING_ACT' || docType === 'ATTENDANCE_RECORD') && meeting) {
    return `${baseTitle} — ${meeting.actaCode}`;
  }
  if ((docType === 'COMPLAINT_CITATION' || docType === 'CASE_FOLLOWUP') && complaint) {
    return `${baseTitle} — ${complaint.code}`;
  }
  return baseTitle;
}

export function buildCclStructuredPdf(params: {
  doc: CopasstHybridDocument;
  organization: { name?: string; nit?: string; logoUrl?: string };
}) {
  const { doc, organization } = params;
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const marginX = 16;
  const contentW = pageW - marginX * 2;
  let cursorY = 38;

  const ensureSpace = (needed: number) => {
    if (cursorY + needed > pageH - 22) {
      pdf.addPage();
      cursorY = 38;
    }
  };

  const sections: CclStructuredSection[] =
    doc.structuredSections && doc.structuredSections.length > 0
      ? doc.structuredSections
      : [
          {
            id: 'legacy-1',
            heading: '1. Contenido del Documento',
            content: [doc.sections?.objective, doc.sections?.development, doc.sections?.observations].filter(Boolean).join('\n\n')
          }
        ];

  sections.forEach(sec => {
    ensureSpace(20);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10.5);
    pdf.setTextColor(15, 39, 68);
    pdf.text(sec.heading, marginX, cursorY);
    cursorY += 2;
    pdf.setDrawColor(13, 115, 119);
    pdf.setLineWidth(0.4);
    pdf.line(marginX, cursorY, pageW - marginX, cursorY);
    cursorY += 5;

    if (sec.content?.trim()) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9.5);
      pdf.setTextColor(30, 41, 59);
      const lines = pdf.splitTextToSize(sec.content.trim(), contentW);
      lines.forEach((ln: string) => {
        ensureSpace(6);
        pdf.text(ln, marginX, cursorY);
        cursorY += 4.5;
      });
      cursorY += 2;
    }

    if (sec.table && sec.table.headers.length > 0 && sec.table.rows.length > 0) {
      ensureSpace(22);
      autoTable(pdf, {
        startY: cursorY,
        margin: { left: marginX, right: marginX, top: 36, bottom: 20 },
        head: [sec.table.headers],
        body: sec.table.rows,
        styles: { fontSize: 8.2, cellPadding: 2.2, textColor: [30, 41, 59] },
        headStyles: { fillColor: [15, 39, 68], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] }
      });
      cursorY = ((pdf as any).lastAutoTable?.finalY || cursorY) + 6;
    }
  });

  // Signatures block
  if (doc.signatures && doc.signatures.length > 0) {
    ensureSpace(34);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.setTextColor(15, 39, 68);
    pdf.text('FIRMAS Y APROBACIÓN ELECTRÓNICA', marginX, cursorY);
    cursorY += 4;
    autoTable(pdf, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      head: [['Firmante', 'Identificación / Cargo', 'Fecha y Hora', 'Trazabilidad']],
      body: doc.signatures.map(s => [
        s.workerName,
        `${s.docNumber} • ${s.role}`,
        s.signedAt,
        `${s.signatureToken} (${s.versionSigned})`
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [13, 115, 119], textColor: [255, 255, 255] }
    });
  } else {
    ensureSpace(28);
    cursorY += 6;
    pdf.setDrawColor(148, 163, 184);
    pdf.line(marginX, cursorY + 14, marginX + 75, cursorY + 14);
    pdf.line(pageW - marginX - 75, cursorY + 14, pageW - marginX, cursorY + 14);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    pdf.setTextColor(51, 65, 85);
    pdf.text('Presidente(a) del CCL', marginX, cursorY + 19);
    pdf.text('Secretario(a) / Representante Legal', pageW - marginX - 75, cursorY + 19);
  }

  applyInstitutionalPdfChrome(pdf, {
    title: doc.title.toUpperCase(),
    code: doc.code,
    version: doc.version,
    date: doc.date || new Date().toISOString().slice(0, 10),
    status: doc.status,
    responsible: 'Comité de Convivencia Laboral (CCL)',
    companyName: organization?.name || 'Empresa',
    companyNit: organization?.nit || 'Sin NIT',
    companyLogo: organization?.logoUrl
  });

  const fileName = `${doc.code}_${doc.version}_${doc.title.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 35)}.pdf`;
  return { pdf, dataUri: pdf.output('datauristring'), fileName };
}

export function exportCclStructuredWord(params: {
  doc: CopasstHybridDocument;
  organization: { name?: string; nit?: string; logoUrl?: string };
}) {
  const { doc, organization } = params;
  const esc = (s: string | undefined | null) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const sections: CclStructuredSection[] =
    doc.structuredSections && doc.structuredSections.length > 0
      ? doc.structuredSections
      : [
          {
            id: 'legacy-1',
            heading: '1. Contenido del Documento',
            content: [doc.sections?.objective, doc.sections?.development, doc.sections?.observations].filter(Boolean).join('\n\n')
          }
        ];

  const sectionsHtml = sections
    .map(sec => {
      const paras = (sec.content || '')
        .split('\n')
        .map(ln =>
          ln.trim()
            ? `<p style="margin:0 0 6pt 0;font-size:10.5pt;line-height:1.45;color:#1e293b;text-align:justify;">${esc(ln)}</p>`
            : '<p style="margin:0 0 4pt 0;">&nbsp;</p>'
        )
        .join('');

      const tableHtml =
        sec.table && sec.table.headers.length > 0
          ? `<table style="width:100%;border-collapse:collapse;font-size:9.5pt;margin:8pt 0 12pt 0;">
              <thead>
                <tr style="background:#0f2744;color:#ffffff;">
                  ${sec.table.headers.map(h => `<th style="border:1px solid #0f2744;padding:5pt;text-align:left;">${esc(h)}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${sec.table.rows
                  .map(
                    (row, rIdx) => `<tr style="background:${rIdx % 2 === 1 ? '#f8fafc' : '#ffffff'};">
                      ${row.map(cell => `<td style="border:1px solid #cbd5e1;padding:5pt;">${esc(cell)}</td>`).join('')}
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>`
          : '';

      return `<div style="margin-bottom:14pt;">
        <h2 style="font-size:12pt;font-weight:900;color:#0f2744;border-bottom:2px solid #0d7377;padding-bottom:3pt;margin:12pt 0 6pt 0;">${esc(sec.heading)}</h2>
        ${paras}
        ${tableHtml}
      </div>`;
    })
    .join('');

  const sigHtml =
    doc.signatures && doc.signatures.length > 0
      ? `<table style="width:100%;border-collapse:collapse;font-size:9pt;margin-top:14pt;">
          <thead><tr style="background:#0d7377;color:#ffffff;">
            <th style="border:1px solid #0d7377;padding:5pt;">Firmante</th>
            <th style="border:1px solid #0d7377;padding:5pt;">Identificación / Cargo</th>
            <th style="border:1px solid #0d7377;padding:5pt;">Fecha y Hora</th>
            <th style="border:1px solid #0d7377;padding:5pt;">Trazabilidad</th>
          </tr></thead>
          <tbody>
            ${doc.signatures
              .map(
                s => `<tr>
                  <td style="border:1px solid #cbd5e1;padding:5pt;font-weight:700;">${esc(s.workerName)}</td>
                  <td style="border:1px solid #cbd5e1;padding:5pt;">${esc(s.docNumber)} • ${esc(s.role)}</td>
                  <td style="border:1px solid #cbd5e1;padding:5pt;">${esc(s.signedAt)}</td>
                  <td style="border:1px solid #cbd5e1;padding:5pt;">${esc(s.signatureToken)} (${esc(s.versionSigned)})</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : `<table style="width:100%;border-collapse:collapse;font-size:9.5pt;margin-top:24pt;">
          <tr>
            <td style="width:48%;border:1px solid #cbd5e1;padding:12pt;height:55pt;vertical-align:bottom;">
              <div style="border-top:1px solid #0f2744;padding-top:4pt;"><strong>Presidente(a) del CCL</strong></div>
            </td>
            <td style="width:4%;"></td>
            <td style="width:48%;border:1px solid #cbd5e1;padding:12pt;height:55pt;vertical-align:bottom;">
              <div style="border-top:1px solid #0f2744;padding-top:4pt;"><strong>Secretario(a) / Representante Legal</strong></div>
            </td>
          </tr>
        </table>`;

  const logoHtml = organization?.logoUrl
    ? `<img src="${esc(organization.logoUrl)}" alt="Logo" style="max-height:48px;max-width:130px;object-fit:contain;" />`
    : `<strong>${esc(organization?.name || 'Empresa')}</strong>`;

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="UTF-8" />
  <title>${esc(doc.code)} - ${esc(doc.title)}</title>
  <!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->
  <style>
    @page Section1 { size: 8.5in 11.0in; margin: 2.0cm 2.0cm 2.0cm 2.0cm; }
    div.Section1 { page: Section1; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; font-size: 10.5pt; }
  </style>
</head>
<body>
<div class="Section1">
  <table style="width:100%;border-collapse:collapse;border:2px solid #0f2744;margin-bottom:14pt;">
    <tr>
      <td style="width:24%;border:1px solid #0f2744;padding:8pt;text-align:center;">${logoHtml}</td>
      <td style="width:52%;border:1px solid #0f2744;padding:8pt;text-align:center;">
        <div style="font-size:8.5pt;font-weight:700;color:#475569;text-transform:uppercase;">${esc(organization?.name || 'Empresa')} • NIT ${esc(organization?.nit || 'Sin NIT')}</div>
        <div style="font-size:11.5pt;font-weight:900;color:#0f2744;margin-top:3pt;">${esc(doc.title)}</div>
      </td>
      <td style="width:24%;border:1px solid #0f2744;padding:8pt;font-size:8.5pt;background:#f8fafc;">
        <div><strong>Código:</strong> ${esc(doc.code)}</div>
        <div><strong>Versión:</strong> ${esc(doc.version)}</div>
        <div><strong>Fecha:</strong> ${esc(doc.date)}</div>
        <div><strong>Estado:</strong> ${esc(doc.status)}</div>
      </td>
    </tr>
  </table>
  ${sectionsHtml}
  ${sigHtml}
</div>
</body>
</html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${doc.code}_${doc.version}_${doc.title.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 35)}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
