import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { applyInstitutionalPdfChrome } from '@/lib/pdf-institutional-header';
import {
  CopasstGlobalState,
  CopasstHybridDocument,
  CopasstMechanismType,
  CopasstMeeting
} from '@/types/copasst';

export interface HybridDocTemplateDef {
  docType: string;
  code: string;
  title: string;
  normativeBasis: string;
  committeeScope: 'BOTH' | 'COPASST' | 'VIGIA_SST';
  requiresMeeting?: boolean;
}

export type CopasstStructuredSection = NonNullable<
  CopasstHybridDocument['structuredSections']
>[number];

export const HYBRID_DOC_TEMPLATES: HybridDocTemplateDef[] = [
  {
    docType: 'CONVOCATORIA',
    code: 'FT-SGSST-COP-000',
    title: 'Convocatoria Oficial a Elecciones del COPASST',
    normativeBasis:
      'Res. 2013 de 1986 (Arts. 1, 2, 5 y 14) • Dec. 1295 de 1994 (Art. 63) • Res. 0312 de 2019 (Est. 1.1.6)',
    committeeScope: 'COPASST'
  },
  {
    docType: 'CONFORMATION',
    code: 'FT-SGSST-COP-001',
    title: 'Acta de Conformación del COPASST',
    normativeBasis:
      'Res. 2013 de 1986 (Arts. 1-6, 9 y 14) • Dec. 1295 de 1994 (Art. 63) • Dec. 1072 de 2015 (Art. 2.2.4.6.8)',
    committeeScope: 'COPASST'
  },
  {
    docType: 'EMPLOYER_DESIGNATION',
    code: 'FT-SGSST-COP-002',
    title: 'Acta de Designación de Representantes del Empleador',
    normativeBasis:
      'Res. 2013 de 1986 (Arts. 5, 9 y 14) • Dec. 1295 de 1994 (Art. 63) • Dec. 1072 de 2015 (Art. 2.2.4.6.8)',
    committeeScope: 'COPASST'
  },
  {
    docType: 'ELECTION_RESULTS',
    code: 'FT-SGSST-COP-003',
    title: 'Acta de Escrutinio y Resultados Electorales',
    normativeBasis:
      'Res. 2013 de 1986 (Arts. 2, 5 y 15) • Dec. 1295 de 1994 (Art. 63) • Res. 0312 de 2019 (Est. 1.1.6)',
    committeeScope: 'COPASST'
  },
  {
    docType: 'INSTALLATION',
    code: 'FT-SGSST-COP-004',
    title: 'Acta de Instalación del Comité Paritario (COPASST)',
    normativeBasis:
      'Res. 2013 de 1986 (Arts. 6-15) • Dec. 1295 de 1994 (Art. 63) • Dec. 1072 de 2015 (Art. 2.2.4.6.8) • Res. 0312 de 2019 (Ests. 1.1.6-1.1.7)',
    committeeScope: 'COPASST'
  },
  {
    docType: 'MEETING_ACT',
    code: 'FT-SGSST-COP-005',
    title: 'Acta de Reunión del COPASST',
    normativeBasis:
      'Res. 2013 de 1986 (Arts. 7, 8 y 10-14) • Dec. 1072 de 2015 (Art. 2.2.4.6.13)',
    committeeScope: 'COPASST',
    requiresMeeting: true
  },
  {
    docType: 'ATTENDANCE_RECORD',
    code: 'FT-SGSST-COP-006',
    title: 'Registro Oficial de Asistencia a Reunión',
    normativeBasis:
      'Res. 2013 de 1986 (Arts. 7, 8 y 13) • Dec. 1072 de 2015 (Art. 2.2.4.6.13 - Conservación 20 años)',
    committeeScope: 'COPASST',
    requiresMeeting: true
  },
  {
    docType: 'VIGIA_DESIGNATION',
    code: 'FT-SGSST-VIG-001',
    title: 'Acta / Carta Oficial de Designación del Vigía SST',
    normativeBasis:
      'Res. 2013 de 1986 (Art. 3) • Dec. 1295 de 1994 (Arts. 35 y 63) • Dec. 1072 de 2015 (Art. 2.2.4.6.8) • Res. 0312 de 2019 (Est. 1.1.6)',
    committeeScope: 'VIGIA_SST'
  },
  {
    docType: 'VIGIA_ACTUATION_REPORT',
    code: 'FT-SGSST-VIG-002',
    title: 'Informe de Actuaciones e Inspecciones del Vigía SST',
    normativeBasis:
      'Res. 2013 de 1986 (Arts. 3 y 11) • Dec. 1072 de 2015 (Art. 2.2.4.6.8) • Res. 0312 de 2019 (Ests. 1.1.6-1.1.7)',
    committeeScope: 'VIGIA_SST'
  },
  {
    docType: 'COMMITMENTS_CONTROL',
    code: 'FT-SGSST-COP-007',
    title: 'Control y Seguimiento de Compromisos',
    normativeBasis:
      'Res. 2013 de 1986 (Arts. 11, 12 y 14) • Dec. 1072 de 2015 (Arts. 2.2.4.6.8, 2.2.4.6.21-22 y 2.2.4.6.33)',
    committeeScope: 'BOTH'
  },
  {
    docType: 'PERIOD_CLOSURE',
    code: 'FT-SGSST-COP-008',
    title: 'Acta de Cierre y Entrega de Período',
    normativeBasis:
      'Res. 2013 de 1986 (Art. 6 mod. Dec. 1295/1994 Art. 63; Arts. 11 y 13) • Dec. 1072 de 2015 (Art. 2.2.4.6.13)',
    committeeScope: 'BOTH'
  },
  {
    docType: 'ANNUAL_REPORT',
    code: 'INF-SGSST-COP-001',
    title: 'Informe Anual de Gestión del Comité / Vigía SST',
    normativeBasis:
      'Res. 2013 de 1986 (Arts. 7, 11 y 14) • Dec. 1295 de 1994 (Art. 63) • Dec. 1072 de 2015 (Arts. 2.2.4.6.8 y 2.2.4.6.31) • Res. 0312 de 2019 (Ests. 1.1.6-1.1.7)',
    committeeScope: 'BOTH'
  }
];

export function getTemplatesForMechanism(
  mechanism: CopasstMechanismType
): HybridDocTemplateDef[] {
  return HYBRID_DOC_TEMPLATES.filter(
    t => t.committeeScope === 'BOTH' || t.committeeScope === mechanism
  );
}

export function getCopasstParityRule(workerCount: number): {
  mechanismLabel: string;
  requiredPerParty: number;
  ruleText: string;
} {
  if (workerCount < 10) {
    return {
      mechanismLabel: 'Vigía en Seguridad y Salud en el Trabajo (Vigía SST)',
      requiredPerParty: 0,
      ruleText:
        'Menos de 10 trabajadores: corresponde designar Vigía SST (Res. 2013 de 1986 Art. 3; Dec. 1295 de 1994 Art. 35; Res. 0312 de 2019 Estándar 1.1.6).'
    };
  }
  if (workerCount <= 49) {
    return {
      mechanismLabel: 'COPASST Paritario (10 a 49 trabajadores)',
      requiredPerParty: 1,
      ruleText:
        'De 10 a 49 trabajadores: 1 representante principal y 1 suplente por el empleador, y 1 representante principal y 1 suplente por los trabajadores (Res. 2013 de 1986 Art. 2 lit. a).'
    };
  }
  if (workerCount <= 499) {
    return {
      mechanismLabel: 'COPASST Paritario (50 a 499 trabajadores)',
      requiredPerParty: 2,
      ruleText:
        'De 50 a 499 trabajadores: 2 representantes principales y 2 suplentes por el empleador, y 2 representantes principales y 2 suplentes por los trabajadores (Res. 2013 de 1986 Art. 2 lit. b).'
    };
  }
  if (workerCount <= 999) {
    return {
      mechanismLabel: 'COPASST Paritario (500 a 999 trabajadores)',
      requiredPerParty: 3,
      ruleText:
        'De 500 a 999 trabajadores: 3 representantes principales y 3 suplentes por el empleador, y 3 representantes principales y 3 suplentes por los trabajadores (Res. 2013 de 1986 Art. 2 lit. c).'
    };
  }
  return {
    mechanismLabel: 'COPASST Paritario (1.000 o más trabajadores)',
    requiredPerParty: 4,
    ruleText:
      'De 1.000 o más trabajadores: 4 representantes principales y 4 suplentes por el empleador, y 4 representantes principales y 4 suplentes por los trabajadores (Res. 2013 de 1986 Art. 2 lit. d).'
  };
}

function getWorkerInfo(
  workers: Array<{
    id: string;
    firstName: string;
    lastName: string;
    docNumber?: string;
    position?: string;
    area?: string;
    status?: string;
  }>,
  workerId?: string
) {
  const w = workerId ? workers.find(x => x.id === workerId) : undefined;
  return {
    name: w ? `${w.firstName} ${w.lastName}`.trim() : 'Por asignar',
    doc: w?.docNumber || 'Por registrar',
    position: w?.position || 'Trabajador',
    area: w?.area || 'General'
  };
}

export function buildCopasstStructuredDraft(params: {
  docType: string;
  organization: {
    name?: string;
    nit?: string;
    legalRepresentative?: string;
    address?: string;
    city?: string;
    sstResponsible?: string;
  };
  copasstState: CopasstGlobalState;
  workers: Array<{
    id: string;
    firstName: string;
    lastName: string;
    docNumber?: string;
    position?: string;
    area?: string;
    status?: string;
  }>;
  meeting?: CopasstMeeting | null;
}): {
  sections: CopasstHybridDocument['sections'];
  structuredSections: CopasstStructuredSection[];
} {
  const { docType, organization, copasstState, workers, meeting } = params;
  const company = organization.name || 'La Organización';
  const nit = organization.nit || 'Por registrar';
  const legalRep = organization.legalRepresentative || 'Representante Legal (por registrar)';
  const city = organization.city || 'Sede Principal';
  const activeWorkers = workers.filter(w => w.status !== 'INACTIVO');
  const parity = getCopasstParityRule(activeWorkers.length);
  const mechanismName =
    copasstState.mechanismType === 'VIGIA_SST' || activeWorkers.length < 10
      ? 'Vigía SST'
      : 'COPASST';

  const activeMembers = (copasstState.members || []).filter(m => m.isActive);
  const employerMembers = activeMembers.filter(m => m.party === 'EMPLEADOR');
  const workerMembers = activeMembers.filter(m => m.party === 'TRABAJADORES');
  const president = activeMembers.find(m => m.role === 'PRESIDENTE');
  const secretary = activeMembers.find(m => m.role === 'SECRETARIO');

  const tpl = HYBRID_DOC_TEMPLATES.find(t => t.docType === docType);
  const normative =
    tpl?.normativeBasis ||
    'Resolución 2013 de 1986, Decreto 1295 de 1994 Art. 63, Decreto 1072 de 2015 y Resolución 0312 de 2019';

  const memberRows = activeMembers.map(m => {
    const info = getWorkerInfo(workers, m.workerId);
    return [
      info.name,
      info.doc,
      info.position,
      m.party === 'EMPLEADOR' ? 'Empleador' : 'Trabajadores',
      `${m.role} (${m.role === 'SUPLENTE' ? 'Suplente' : 'Principal'})`
    ];
  });

  const legacySections: CopasstHybridDocument['sections'] = {
    objective: `Documento ${tpl?.title || docType} de ${company} (NIT ${nit}), período estatutario de 2 años (${copasstState.periodStart} – ${copasstState.periodEnd}), bajo ${normative}.`,
    participantsText:
      activeMembers.length > 0
        ? activeMembers
            .map(m => {
              const info = getWorkerInfo(workers, m.workerId);
              return `• ${info.name} (C.C. ${info.doc}) — ${m.role} (${m.party})`;
            })
            .join('\n')
        : `Trabajadores activos registrados: ${activeWorkers.length}.`,
    development: '',
    interventions: '',
    decisions: '',
    conclusions: '',
    commitmentsText: '',
    observations: '',
    annexes: ''
  };

  let structuredSections: CopasstStructuredSection[] = [];

  if (docType === 'CONVOCATORIA') {
    const el = copasstState.election;
    structuredSections = [
      {
        id: 'cop-conv-1',
        heading: '1. Objeto y Fundamento Legal de la Convocatoria',
        content: `La Gerencia / Representación Legal de ${company} (NIT ${nit}) convoca oficialmente a todos los trabajadores activos (${activeWorkers.length} registrados en Base Maestra) a participar en la elección libre y secreta de sus representantes ante el Comité Paritario de Seguridad y Salud en el Trabajo (COPASST) para el período estatutario de dos (2) años comprendido entre ${copasstState.periodStart} y ${copasstState.periodEnd}.\n\nFundamento normativo: Resolución 2013 de 1986 (Art. 1 obligatoriedad; Art. 2 composición paritaria; Art. 5 elección libre por votación; Art. 14 obligación del empleador de propiciar la elección), Decreto 1295 de 1994 (Art. 63 período de 2 años y mínimo 4 horas semanales de funcionamiento) y Resolución 0312 de 2019 (Estándar 1.1.6).`
      },
      {
        id: 'cop-conv-2',
        heading: '2. Regla de Conformación Paritaria Aplicable',
        content: `Población trabajadora activa verificada: ${activeWorkers.length} trabajador(es).\nClasificación aplicable: ${parity.ruleText}\nEn consecuencia, los trabajadores elegirán ${parity.requiredPerParty} representante(s) principal(es) y ${parity.requiredPerParty} suplente(s), en igualdad de número frente a los representantes que designe el empleador.`
      },
      {
        id: 'cop-conv-3',
        heading: '3. Cronograma Oficial del Proceso Electoral',
        content:
          'Las etapas del proceso electoral se ejecutarán conforme a las fechas definidas en el módulo electoral del SG-SST:',
        table: {
          headers: ['Etapa del Proceso', 'Fecha / Período', 'Responsable'],
          rows: [
            ['Publicación de Convocatoria Oficial', el.convocationDate || 'Por definir', 'Empleador / Responsable SG-SST'],
            [
              'Inscripción y Postulación de Candidatos',
              `${el.nominationStartDate || 'Por definir'} al ${el.nominationEndDate || 'Por definir'}`,
              'Trabajadores / SG-SST'
            ],
            [
              'Jornada de Votación Libre y Secreta',
              `${el.votingStartDate || 'Por definir'} al ${el.votingEndDate || 'Por definir'}`,
              'Todos los trabajadores activos'
            ],
            ['Escrutinio y Proclamación de Resultados', el.votingEndDate || 'Al cierre de votación', 'Jurados / Responsable SG-SST']
          ]
        }
      },
      {
        id: 'cop-conv-4',
        heading: '4. Requisitos de Postulación y Mecanismo de Votación',
        content:
          '• Podrán postularse todos los trabajadores con vínculo laboral vigente en la empresa que manifiesten interés voluntario en promover la seguridad y salud en el trabajo (Res. 2013 de 1986 Art. 15).\n• La votación será directa, libre, secreta y personal (un voto por trabajador activo habilitado en censo electoral).\n• Resultarán elegidos como principales quienes obtengan las mayores votaciones, y como suplentes quienes les sigan en orden descendente de votos.'
      }
    ];
  } else if (docType === 'CONFORMATION') {
    structuredSections = [
      {
        id: 'cop-conf-1',
        heading: '1. Objeto y Marco Normativo de Conformación',
        content: `En ${city}, mediante la presente acta se formaliza la conformación integral del Comité Paritario de Seguridad y Salud en el Trabajo (COPASST) de ${company} (NIT ${nit}) para el período estatutario de dos (2) años (${copasstState.periodStart} – ${copasstState.periodEnd}), en cumplimiento de los artículos 1 al 6, 9 y 14 de la Resolución 2013 de 1986, el artículo 63 del Decreto 1295 de 1994, el artículo 2.2.4.6.8 del Decreto 1072 de 2015 y el Estándar 1.1.6 de la Resolución 0312 de 2019.`
      },
      {
        id: 'cop-conf-2',
        heading: '2. Verificación de Paridad según Número de Trabajadores',
        content: `Total trabajadores activos en Base Maestra: ${activeWorkers.length}.\nCriterio legal aplicado: ${parity.ruleText}\nRepresentantes del Empleador registrados: ${employerMembers.length} (${employerMembers.filter(m => m.role !== 'SUPLENTE').length} principal(es), ${employerMembers.filter(m => m.role === 'SUPLENTE').length} suplente(s)).\nRepresentantes de los Trabajadores registrados: ${workerMembers.length} (${workerMembers.filter(m => m.role !== 'SUPLENTE').length} principal(es), ${workerMembers.filter(m => m.role === 'SUPLENTE').length} suplente(s)).`
      },
      {
        id: 'cop-conf-3',
        heading: '3. Integración Nominal del COPASST',
        content: 'Relación oficial de los integrantes principales y suplentes que conforman el Comité:',
        table: {
          headers: ['Nombre Completo', 'Documento', 'Cargo', 'Representación', 'Calidad / Rol'],
          rows:
            memberRows.length > 0
              ? memberRows
              : [['Pendiente de registro', '—', '—', '—', 'Registre los integrantes en Conformación']]
        }
      },
      {
        id: 'cop-conf-4',
        heading: '4. Período Estatutario, Tiempo de Dedicación y Frecuencia de Reuniones',
        content: `• Período de vigencia: Dos (2) años contados desde ${copasstState.periodStart} hasta ${copasstState.periodEnd} (Decreto 1295 de 1994, Art. 63).\n• Disponibilidad horaria: El empleador proporcionará por lo menos cuatro (4) horas semanales dentro de la jornada normal de trabajo de cada miembro para el funcionamiento del Comité (Decreto 1295 de 1994, Art. 63; Res. 2013 de 1986, Art. 14).\n• Periodicidad de sesiones: El Comité se reunirá ordinariamente por lo menos una (1) vez al mes en las instalaciones de la empresa y durante el horario de trabajo, y extraordinariamente cuando ocurra un accidente grave o riesgo inminente (Res. 2013 de 1986, Art. 7).`
      }
    ];
  } else if (docType === 'EMPLOYER_DESIGNATION') {
    const empRows = employerMembers.map(m => {
      const info = getWorkerInfo(workers, m.workerId);
      return [
        info.name,
        info.doc,
        info.position,
        m.role === 'SUPLENTE' ? 'Suplente' : 'Principal',
        m.role === 'PRESIDENTE' ? 'Presidente del COPASST (Art. 9)' : 'Representante del Empleador',
        m.appointmentDate || copasstState.periodStart
      ];
    });
    structuredSections = [
      {
        id: 'cop-des-1',
        heading: '1. Acto de Designación por parte del Empleador',
        content: `El suscrito Representante Legal de ${company} (NIT ${nit}), ${legalRep}, en ejercicio de las facultades y obligaciones previstas en los artículos 5, 9 y 14 de la Resolución 2013 de 1986, el artículo 63 del Decreto 1295 de 1994 y el artículo 2.2.4.6.8 del Decreto 1072 de 2015, designa directamente a los representantes del empleador ante el COPASST para el período estatutario de dos (2) años (${copasstState.periodStart} – ${copasstState.periodEnd}).`
      },
      {
        id: 'cop-des-2',
        heading: '2. Representantes Designados y Designación de Presidencia',
        content: `Conforme al artículo 2 de la Resolución 2013 de 1986 (${parity.mechanismLabel}) y al artículo 9 ibídem (designación del Presidente por el empleador entre sus representantes), se formalizan los siguientes nombramientos:`,
        table: {
          headers: ['Nombre Completo', 'Documento', 'Cargo', 'Condición', 'Rol Asignado', 'Fecha Designación'],
          rows:
            empRows.length > 0
              ? empRows
              : [['Sin representantes del empleador registrados', '—', '—', '—', '—', '—']]
        }
      },
      {
        id: 'cop-des-3',
        heading: '3. Garantías de Funcionamiento y Aceptación',
        content: `• El empleador garantiza el suministro de los medios necesarios para el normal desempeño del Comité y autoriza por lo menos cuatro (4) horas semanales dentro de la jornada ordinaria de trabajo para el cumplimiento de sus funciones (Decreto 1295 de 1994, Art. 63; Res. 2013 de 1986, Art. 14).\n• Los designados declaran aceptar el nombramiento y se comprometen a asistir a las reuniones mensuales ordinarias y extraordinarias (Res. 2013 de 1986, Art. 7).`
      }
    ];
  } else if (docType === 'ELECTION_RESULTS') {
    const el = copasstState.election;
    const totalCast = el.voterAuditLog?.length || 0;
    const candidateRows = [...(el.candidates || [])]
      .sort((a, b) => (b.votesCount || 0) - (a.votesCount || 0))
      .map((c, idx) => {
        const info = getWorkerInfo(workers, c.workerId);
        return [
          String(idx + 1),
          c.workerName || info.name,
          info.doc,
          info.position,
          String(c.votesCount || 0),
          c.isElected ? `ELEGIDO (${c.electedRole || 'REPRESENTANTE'})` : 'No elegido'
        ];
      });
    structuredSections = [
      {
        id: 'cop-esc-1',
        heading: '1. Apertura del Escrutinio y Censo Electoral',
        content: `Finalizada la jornada de votación convocada para la elección de representantes de los trabajadores ante el COPASST de ${company} (NIT ${nit}), período ${copasstState.periodStart} – ${copasstState.periodEnd}, se realiza el conteo y validación de votos conforme a los artículos 2, 5 y 15 de la Resolución 2013 de 1986, el artículo 63 del Decreto 1295 de 1994 y el Estándar 1.1.6 de la Resolución 0312 de 2019.`
      },
      {
        id: 'cop-esc-2',
        heading: '2. Consolidado Numérico de Participación',
        content: 'Balance de votantes habilitados y sufragios registrados en el proceso:',
        table: {
          headers: ['Indicador Electoral', 'Cantidad'],
          rows: [
            ['Trabajadores habilitados en censo electoral', String(el.totalEligibleVoters || activeWorkers.length)],
            ['Total votos registrados en urna / plataforma', String(totalCast)],
            ['Votos en blanco', String(el.blankVotes || 0)],
            ['Cupos requeridos por los trabajadores (Principales + Suplentes)', String(parity.requiredPerParty * 2)]
          ]
        }
      },
      {
        id: 'cop-esc-3',
        heading: '3. Cuadro Oficial de Resultados por Candidato',
        content: 'Resultados obtenidos en orden descendente de votación:',
        table: {
          headers: ['#', 'Candidato', 'Documento', 'Cargo', 'Votos', 'Resultado / Calidad'],
          rows:
            candidateRows.length > 0
              ? candidateRows
              : [['—', 'Sin candidatos registrados', '—', '—', '0', '—']]
        }
      },
      {
        id: 'cop-esc-4',
        heading: '4. Proclamación y Observaciones del Escrutinio',
        content:
          copasstState.electionActNotes ||
          'Se proclaman electos como representantes principales y suplentes de los trabajadores quienes obtuvieron las mayores votaciones conforme a la paridad legal vigente. El presente escrutinio queda incorporado al expediente documental del SG-SST.'
      }
    ];
  } else if (docType === 'INSTALLATION') {
    const presInfo = president ? getWorkerInfo(workers, president.workerId) : null;
    const secInfo = secretary ? getWorkerInfo(workers, secretary.workerId) : null;
    const quorumMin = Math.floor(activeMembers.length / 2) + 1;
    structuredSections = [
      {
        id: 'cop-inst-1',
        heading: '1. Apertura y Verificación de Quórum de Instalación',
        content: `En ${city}, siendo el ${copasstState.periodStart}, se reúnen los miembros principales y suplentes del COPASST de ${company} (NIT ${nit}) para llevar a cabo la sesión formal de instalación del Comité para el período de dos (2) años (${copasstState.periodStart} – ${copasstState.periodEnd}).\nIntegrantes activos: ${activeMembers.length} • Quórum mínimo estatutario (mitad más uno, Res. 2013 de 1986 Art. 8): ${activeMembers.length > 0 ? quorumMin : 'Por definir'}.`
      },
      {
        id: 'cop-inst-2',
        heading: '2. Designación de Presidencia y Elección de Secretaría (Art. 9)',
        content: `En cumplimiento del artículo 9 de la Resolución 2013 de 1986:\n• Presidente del Comité (designado por el empleador entre sus representantes): ${presInfo ? `${presInfo.name} (C.C. ${presInfo.doc})` : 'Pendiente de designar en Conformación'}.\n• Secretario del Comité (elegido por el Comité en pleno de entre la totalidad de sus miembros): ${secInfo ? `${secInfo.name} (C.C. ${secInfo.doc})` : 'Pendiente de elegir en Conformación'}.`,
        table: {
          headers: ['Nombre Completo', 'Documento', 'Cargo', 'Representación', 'Calidad / Rol'],
          rows:
            memberRows.length > 0
              ? memberRows
              : [['Sin integrantes activos registrados', '—', '—', '—', '—']]
        }
      },
      {
        id: 'cop-inst-3',
        heading: '3. Marco de Funciones Legales (Resolución 2013 de 1986, Arts. 10 a 15)',
        content:
          '• Naturaleza del Comité (Art. 10): Organismo de promoción y vigilancia de las normas y reglamentos de SST; no tramitará asuntos contractuales, disciplinarios ni sindicales.\n• Funciones del Comité (Art. 11): Proponer medidas y actividades de prevención; proponer y participar en capacitación; colaborar en investigación de accidentes de trabajo y enfermedades laborales; realizar inspecciones periódicas a puestos, máquinas y equipos; estudiar sugerencias de trabajadores; solicitar informes de accidentalidad y mantener el archivo de actas.\n• Funciones del Presidente (Art. 12): Presidir y orientar reuniones, convocar, preparar agenda, tramitar recomendaciones ante el empleador y coordinar el funcionamiento.\n• Funciones del Secretario (Art. 13): Verificar asistencia, elaborar y someter a aprobación las actas, llevar el archivo de actividades y suministrar información.\n• Garantías (Dec. 1295/1994 Art. 63 y Res. 0312/2019 Est. 1.1.7): Mínimo 4 horas semanales dentro de la jornada laboral, reuniones mensuales ordinarias (Art. 7) y programa de capacitación para integrantes.'
      },
      {
        id: 'cop-inst-4',
        heading: '4. Cronograma Inicial de Reuniones Mensuales y Capacitación',
        content: `Queda instalado oficialmente el COPASST para el período ${copasstState.periodStart} – ${copasstState.periodEnd}, estableciendo sesiones mensuales ordinarias en horario laboral y la ejecución del plan de capacitación de integrantes (Estándar 1.1.7 de la Resolución 0312 de 2019).`
      }
    ];
  } else if (docType === 'MEETING_ACT') {
    const m = meeting;
    const attIds = m?.attendeesWorkerIds || [];
    const attRows = attIds.map(id => {
      const info = getWorkerInfo(workers, id);
      const mem = activeMembers.find(x => x.workerId === id);
      return [
        info.name,
        info.doc,
        info.position,
        mem ? `${mem.role} (${mem.party})` : 'Invitado / Participante',
        'Presente'
      ];
    });
    const agendaText = (m?.agendaDetails || []).length
      ? (m!.agendaDetails || [])
          .map(
            d =>
              `${d.pointNumber}. ${d.title}: ${d.discussionNotes || d.discussionNote || 'Tratado en sesión.'}`
          )
          .join('\n')
      : m?.discussionSummary || 'Sin puntos de agenda registrados en la reunión seleccionada.';
    const commRows = (m?.commitments || []).map(c => [
      c.description,
      c.responsibleName,
      c.dueDate,
      c.status
    ]);

    structuredSections = [
      {
        id: 'cop-act-1',
        heading: '1. Datos de la Sesión y Verificación de Quórum (Arts. 7 y 8)',
        content: m
          ? `Sesión ${m.meetingType || 'ORDINARIA'} No. ${m.meetingNumber} (${m.actaCode}) del COPASST de ${company} (NIT ${nit}).\nFecha: ${m.date} • Hora: ${m.time || 'N/D'} • Lugar / Modalidad: ${m.locationOrLink || m.modality || 'Instalaciones de la empresa'}.\nQuórum verificado (Art. 8 Res. 2013 de 1986: mitad más uno o regla de 30 minutos): ${attIds.length} asistente(s) registrado(s) de ${activeMembers.length} integrante(s) activo(s).`
          : 'Seleccione una reunión mensual registrada para cargar automáticamente fecha, quórum, orden del día y compromisos.'
      },
      {
        id: 'cop-act-2',
        heading: '2. Asistentes Participantes en la Sesión',
        content: 'Control nominal de asistentes a la reunión:',
        table: {
          headers: ['Nombre Completo', 'Documento', 'Cargo', 'Calidad en el Comité', 'Asistencia'],
          rows:
            attRows.length > 0
              ? attRows
              : [['Sin asistentes vinculados aún', '—', '—', '—', '—']]
        }
      },
      {
        id: 'cop-act-3',
        heading: '3. Desarrollo del Orden del Día e Intervenciones (Art. 11)',
        content: `${m?.discussionSummary ? `${m.discussionSummary}\n\n` : ''}${agendaText}`
      },
      {
        id: 'cop-act-4',
        heading: '4. Decisiones Aprobadas y Recomendaciones ante el Empleador (Arts. 11 y 14)',
        content:
          [
            ...(m?.decisions || []).map(d => `• Decisión: ${d}`),
            ...(m?.recommendations || []).map(r => `• Recomendación: ${r}`)
          ].join('\n') || 'Sin decisiones o recomendaciones registradas aún en esta acta.'
      },
      {
        id: 'cop-act-5',
        heading: '5. Matriz de Compromisos Acordados',
        content: 'Compromisos establecidos durante la sesión con responsable y fecha límite:',
        table: {
          headers: ['Compromiso / Actividad', 'Responsable', 'Fecha Límite', 'Estado'],
          rows:
            commRows.length > 0
              ? commRows
              : [['Sin compromisos registrados en esta reunión', '—', '—', '—']]
        }
      }
    ];
    if (m?.customObservations) {
      structuredSections.push({
        id: 'cop-act-6',
        heading: '6. Observaciones y Constancias Adicionales',
        content: m.customObservations
      });
    }
  } else if (docType === 'ATTENDANCE_RECORD') {
    const m = meeting;
    const attIds = m?.attendeesWorkerIds || [];
    const rows =
      attIds.length > 0
        ? attIds.map((id, idx) => {
            const info = getWorkerInfo(workers, id);
            const mem = activeMembers.find(x => x.workerId === id);
            return [
              String(idx + 1),
              info.name,
              info.doc,
              info.position,
              mem ? `${mem.role} (${mem.party})` : 'Invitado',
              'Asistió'
            ];
          })
        : activeMembers.map((mem, idx) => {
            const info = getWorkerInfo(workers, mem.workerId);
            return [
              String(idx + 1),
              info.name,
              info.doc,
              info.position,
              `${mem.role} (${mem.party})`,
              'Por confirmar'
            ];
          });

    structuredSections = [
      {
        id: 'cop-att-1',
        heading: '1. Identificación de la Sesión y Verificación de Asistencia (Arts. 7, 8 y 13)',
        content: m
          ? `Registro oficial de asistencia correspondiente a la reunión ${m.meetingType || 'ORDINARIA'} No. ${m.meetingNumber} (${m.actaCode}) de ${company} (NIT ${nit}).\nFecha: ${m.date} • Hora: ${m.time || 'N/D'} • Lugar: ${m.locationOrLink || m.modality || 'Sede Principal'}.\nConservación documental: 20 años conforme al artículo 2.2.4.6.13 del Decreto 1072 de 2015.`
          : `Planilla de asistencia del COPASST de ${company} (NIT ${nit}), período ${copasstState.periodStart} – ${copasstState.periodEnd}.`
      },
      {
        id: 'cop-att-2',
        heading: '2. Planilla Oficial de Asistentes',
        content: 'Verificación nominal de asistencia bajo responsabilidad del Secretario del Comité (Res. 2013 de 1986, Art. 13):',
        table: {
          headers: ['#', 'Nombre Completo', 'Documento', 'Cargo', 'Rol / Representación', 'Estado'],
          rows:
            rows.length > 0
              ? rows
              : [['1', 'Sin integrantes o asistentes registrados', '—', '—', '—', '—']]
        }
      }
    ];
  } else if (docType === 'COMMITMENTS_CONTROL') {
    const allCommitments = [
      ...(copasstState.commitments || []),
      ...(copasstState.meetings || []).flatMap(m =>
        (m.commitments || []).map(c => ({ ...c, actaCode: m.actaCode }))
      )
    ];
    const uniqueById = Array.from(
      new Map(allCommitments.map(c => [c.id || `${c.description}-${c.dueDate}`, c])).values()
    );
    const doneCount = uniqueById.filter(c => c.status === 'CUMPLIDO').length;
    const openCount = uniqueById.length - doneCount;

    structuredSections = [
      {
        id: 'cop-comm-1',
        heading: '1. Objeto y Resumen de Seguimiento (Res. 2013/1986 Arts. 11, 12 y 14)',
        content: `Control consolidado de compromisos y recomendaciones del ${mechanismName} de ${company} (NIT ${nit}) para el período ${copasstState.periodStart} – ${copasstState.periodEnd}, en cumplimiento de los artículos 11, 12 y 14 de la Resolución 2013 de 1986 y los artículos 2.2.4.6.8, 2.2.4.6.21-22 y 2.2.4.6.33 del Decreto 1072 de 2015.\n\nTotal compromisos registrados: ${uniqueById.length} • Cumplidos: ${doneCount} • Abiertos / En seguimiento: ${openCount}.`
      },
      {
        id: 'cop-comm-2',
        heading: '2. Matriz de Control y Seguimiento de Compromisos',
        content: 'Detalle de compromisos, responsables, fechas límite y estado de cumplimiento:',
        table: {
          headers: ['Descripción del Compromiso / Recomendación', 'Responsable', 'Fecha Límite', 'Estado'],
          rows:
            uniqueById.length > 0
              ? uniqueById.map(c => [c.description, c.responsibleName, c.dueDate, c.status])
              : [['Sin compromisos registrados en el período', '—', '—', '—']]
        }
      }
    ];
  } else if (docType === 'PERIOD_CLOSURE') {
    const meetingsList = copasstState.meetings || [];
    const pendingCommitments = (copasstState.commitments || []).filter(
      c => c.status !== 'CUMPLIDO'
    );
    structuredSections = [
      {
        id: 'cop-cie-1',
        heading: '1. Objeto y Culminación del Período Estatutario (2 Años)',
        content: `Mediante la presente acta se formaliza el cierre de gestión y entrega documental del ${mechanismName} de ${company} (NIT ${nit}) correspondiente al período estatutario de dos (2) años (${copasstState.periodStart} – ${copasstState.periodEnd}), conforme al artículo 6 de la Resolución 2013 de 1986 modificado por el artículo 63 del Decreto 1295 de 1994, los artículos 11 y 13 de la Resolución 2013 de 1986 y el artículo 2.2.4.6.13 del Decreto 1072 de 2015.`
      },
      {
        id: 'cop-cie-2',
        heading: '2. Inventario de Actas y Archivo Entregado (Conservación 20 Años)',
        content: `Total de actas de reunión registradas en el período: ${meetingsList.length}. Todas las actas e informes quedan custodiados en el archivo documental del SG-SST por el término mínimo legal de veinte (20) años.`,
        table: {
          headers: ['Código Acta', 'Fecha', 'Tipo', 'Asistentes', 'Compromisos'],
          rows:
            meetingsList.length > 0
              ? meetingsList.map(m => [
                  m.actaCode,
                  m.date,
                  m.meetingType || 'ORDINARIA',
                  String(m.attendeesWorkerIds?.length || 0),
                  String(m.commitments?.length || 0)
                ])
              : [['—', 'Sin actas registradas en el período', '—', '0', '0']]
        }
      },
      {
        id: 'cop-cie-3',
        heading: '3. Compromisos Abiertos Transferidos al Período Entrante',
        content: `Compromisos pendientes de cierre al finalizar el período (${pendingCommitments.length}):`,
        table: {
          headers: ['Compromiso Pendiente', 'Responsable', 'Fecha Límite', 'Estado'],
          rows:
            pendingCommitments.length > 0
              ? pendingCommitments.map(c => [
                  c.description,
                  c.responsibleName,
                  c.dueDate,
                  c.status
                ])
              : [['Sin compromisos pendientes al cierre del período', '—', '—', 'CERRADO']]
        }
      },
      {
        id: 'cop-cie-4',
        heading: '4. Constancia de Entrega y Recibo',
        content: `El ${mechanismName} saliente hace entrega formal de la documentación, actas e informes de inspección al equipo entrante y al Responsable del SG-SST de ${company}, dejando constancia de cumplimiento normativo.`
      }
    ];
  } else if (docType === 'ANNUAL_REPORT') {
    const meetingsList = copasstState.meetings || [];
    const allComms = copasstState.commitments || [];
    const doneComms = allComms.filter(c => c.status === 'CUMPLIDO').length;
    const trainings = copasstState.trainings || [];
    const actuations = copasstState.vigiaActuations || [];

    structuredSections = [
      {
        id: 'cop-inf-1',
        heading: '1. Resumen Ejecutivo para Revisión por la Alta Dirección (Art. 2.2.4.6.31)',
        content: `Informe anual de gestión del ${mechanismName} de ${company} (NIT ${nit}), período ${copasstState.periodStart} – ${copasstState.periodEnd}, presentado en cumplimiento del artículo 2.2.4.6.31 del Decreto 1072 de 2015, los artículos 7, 11 y 14 de la Resolución 2013 de 1986, el artículo 63 del Decreto 1295 de 1994 y los Estándares 1.1.6 y 1.1.7 de la Resolución 0312 de 2019.`
      },
      {
        id: 'cop-inf-2',
        heading: '2. Indicadores de Funcionamiento, Reuniones y Capacitación',
        content: 'Resultados cuantitativos consolidados a partir de los registros reales de AGAE:',
        table: {
          headers: ['Indicador de Gestión', 'Resultado Real Registrado', 'Referente Normativo'],
          rows: [
            ['Trabajadores activos / Mecanismo aplicable', `${activeWorkers.length} / ${parity.mechanismLabel}`, 'Res. 2013/1986 Arts. 1-3 • Est. 1.1.6'],
            ['Integrantes activos en el período', String(activeMembers.length), 'Res. 2013/1986 Arts. 2 y 5'],
            ['Reuniones ejecutadas (meta: 1 mensual = 12/año)', String(meetingsList.length), 'Res. 2013/1986 Art. 7'],
            ['Compromisos totales / Cumplidos', `${allComms.length} / ${doneComms}`, 'Res. 2013/1986 Arts. 11 y 14'],
            ['Capacitaciones registradas para integrantes', String(trainings.length), 'Res. 0312/2019 Estándar 1.1.7'],
            ['Actuaciones / Inspecciones del Vigía SST', String(actuations.length), 'Dec. 1072/2015 Art. 2.2.4.6.8']
          ]
        }
      },
      {
        id: 'cop-inf-3',
        heading: '3. Capacitaciones Realizadas (Estándar 1.1.7 Res. 0312 de 2019)',
        content: 'Registro de actividades de formación ejecutadas para los miembros:',
        table: {
          headers: ['Tema de Capacitación', 'Fecha', 'Intensidad (h)', 'Estado'],
          rows:
            trainings.length > 0
              ? trainings.map(t => [
                  t.topic,
                  t.date,
                  String(t.durationHours || 0),
                  t.status || 'EJECUTADA'
                ])
              : [['Sin capacitaciones registradas aún en el período', '—', '—', '—']]
        }
      },
      {
        id: 'cop-inf-4',
        heading: '4. Recomendaciones del Comité ante la Alta Dirección (Art. 14 Res. 2013/1986)',
        content:
          '• Mantener la periodicidad mensual de las sesiones ordinarias y las 4 horas semanales dentro de la jornada laboral (Dec. 1295/1994 Art. 63).\n• Continuar el cierre oportuno de los compromisos de inspección, investigación de incidentes y promoción del SG-SST.\n• Garantizar la capacitación continua del Comité / Vigía SST conforme al Estándar 1.1.7 de la Resolución 0312 de 2019.'
      }
    ];
  } else if (docType === 'VIGIA_DESIGNATION') {
    const vp = copasstState.vigiaProfile;
    const info = getWorkerInfo(workers, vp?.workerId);
    structuredSections = [
      {
        id: 'vig-des-1',
        heading: '1. Objeto y Fundamento Legal de la Designación',
        content: `El Representante Legal de ${company} (NIT ${nit}), ${legalRep}, considerando que la empresa cuenta actualmente con ${activeWorkers.length} trabajador(es) activo(s) (menos de 10 trabajadores), formaliza la designación del Vigía en Seguridad y Salud en el Trabajo (Vigía SST) para el período de dos (2) años (${copasstState.periodStart} – ${copasstState.periodEnd}), en cumplimiento del artículo 3 de la Resolución 2013 de 1986, los artículos 35 y 63 del Decreto 1295 de 1994, el artículo 2.2.4.6.8 del Decreto 1072 de 2015 y el Estándar 1.1.6 de la Resolución 0312 de 2019.`
      },
      {
        id: 'vig-des-2',
        heading: '2. Datos del Vigía SST Designado',
        content: 'Información oficial del colaborador designado y aceptación del cargo:',
        table: {
          headers: ['Nombre Completo', 'Documento', 'Cargo', 'Fecha Designación', 'Período'],
          rows: [
            [
              info.name,
              info.doc,
              info.position,
              vp?.appointmentDate || copasstState.periodStart,
              `${copasstState.periodStart} – ${copasstState.periodEnd}`
            ]
          ]
        }
      },
      {
        id: 'vig-des-3',
        heading: '3. Funciones y Garantías del Vigía SST',
        content:
          vp?.notes ||
          copasstState.vigiaDesignationNotes ||
          'El Vigía SST ejercerá las mismas funciones de promoción y vigilancia establecidas para el COPASST en el artículo 11 de la Resolución 2013 de 1986, contando con el tiempo requerido dentro de la jornada laboral y capacitación conforme al Estándar 1.1.7 de la Resolución 0312 de 2019.'
      }
    ];
  } else if (docType === 'VIGIA_ACTUATION_REPORT') {
    const actuations = copasstState.vigiaActuations || [];
    structuredSections = [
      {
        id: 'vig-act-1',
        heading: '1. Objeto y Alcance del Informe de Actuaciones',
        content: `Consolidado oficial de actuaciones, inspecciones y recomendaciones realizadas por el Vigía SST de ${company} (NIT ${nit}) durante el período ${copasstState.periodStart} – ${copasstState.periodEnd}, conforme al artículo 3 y 11 de la Resolución 2013 de 1986 y el artículo 2.2.4.6.8 del Decreto 1072 de 2015.`
      },
      {
        id: 'vig-act-2',
        heading: '2. Bitácora de Actuaciones e Inspecciones Ejecutadas',
        content: `Total de actuaciones registradas: ${actuations.length}.`,
        table: {
          headers: ['Fecha', 'Tipo de Actuación', 'Descripción / Hallazgo', 'Estado'],
          rows:
            actuations.length > 0
              ? actuations.map(a => [a.date, a.type, a.description, a.status])
              : [['—', 'Sin actuaciones registradas aún', '—', '—']]
        }
      }
    ];
  }

  return {
    sections: legacySections,
    structuredSections
  };
}

export function buildRealDraftSections(params: {
  docType: string;
  organization: { name?: string; nit?: string; legalRepresentative?: string; city?: string };
  copasstState: CopasstGlobalState;
  workers: Array<{
    id: string;
    firstName: string;
    lastName: string;
    docNumber?: string;
    position?: string;
    area?: string;
    status?: string;
  }>;
  meeting?: CopasstMeeting | null;
}): CopasstHybridDocument['sections'] {
  return buildCopasstStructuredDraft(params).sections;
}

const esc = (s?: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

function getRenderSections(doc: CopasstHybridDocument): CopasstStructuredSection[] {
  if (doc.structuredSections && doc.structuredSections.length > 0) {
    return doc.structuredSections;
  }
  const list: CopasstStructuredSection[] = [];
  const pushIf = (id: string, heading: string, val?: string) => {
    const clean = (val || '').trim();
    if (clean) list.push({ id, heading, content: clean });
  };
  pushIf('obj', '1. Objeto y Marco Normativo', doc.sections.objective);
  pushIf('part', '2. Participantes e Integrantes', doc.sections.participantsText);
  pushIf('dev', '3. Desarrollo del Documento', doc.sections.development);
  pushIf('int', '4. Intervenciones', doc.sections.interventions);
  pushIf('dec', '5. Decisiones Aprobadas', doc.sections.decisions);
  pushIf('con', '6. Conclusiones', doc.sections.conclusions);
  pushIf('com', '7. Compromisos y Responsables', doc.sections.commitmentsText);
  pushIf('ann', '8. Anexos y Soportes', doc.sections.annexes);
  pushIf('obs', '9. Observaciones', doc.sections.observations);
  return list;
}

export function exportHybridDocumentToWord(params: {
  doc: CopasstHybridDocument;
  organization: { name?: string; nit?: string; logoUrl?: string; economicActivity?: string };
}) {
  const { doc, organization } = params;
  const company = organization.name || 'AGAE SOLUTIONS';
  const nit = organization.nit || 'Por registrar';
  const sectionsToRender = getRenderSections(doc);

  const blocksHtml = sectionsToRender
    .map(sec => {
      const tableHtml = sec.table
        ? `<table style="width:100%;border-collapse:collapse;margin-top:8px;font-size:9.5pt;">
            <thead>
              <tr>
                ${sec.table.headers
                  .map(
                    h =>
                      `<th style="background:#0f172a;color:#ffffff;border:1px solid #334155;padding:5px 7px;text-align:left;font-weight:bold;">${esc(h)}</th>`
                  )
                  .join('')}
              </tr>
            </thead>
            <tbody>
              ${sec.table.rows
                .map(
                  (r, ri) =>
                    `<tr style="background:${ri % 2 === 1 ? '#f8fafc' : '#ffffff'};">
                      ${sec.table!.headers
                        .map(
                          (_, ci) =>
                            `<td style="border:1px solid #cbd5e1;padding:5px 7px;vertical-align:top;">${esc(r[ci] ?? '')}</td>`
                        )
                        .join('')}
                    </tr>`
                )
                .join('')}
            </tbody>
          </table>`
        : '';

      return `
        <div style="margin-top:14px;">
          <div style="background:#0f172a;color:#ffffff;padding:6px 10px;font-weight:bold;font-size:10.5pt;text-transform:uppercase;">
            ${esc(sec.heading)}
          </div>
          <div style="border:1px solid #cbd5e1;padding:10px;font-size:10.5pt;line-height:1.45;text-align:justify;white-space:pre-wrap;color:#1e293b;">${esc(sec.content)}${tableHtml}</div>
        </div>
      `;
    })
    .join('');

  const signaturesHtml =
    doc.signatures.length > 0
      ? doc.signatures
          .map(
            s => `
        <td style="width:50%;border:1px solid #94a3b8;padding:10px;vertical-align:top;">
          <div style="font-size:9.5pt;font-weight:bold;color:#0f172a;">${esc(s.role)}</div>
          <div style="margin:8px 0;height:52px;">
            <img src="${s.signatureDataUrl}" style="max-height:50px;max-width:180px;" />
          </div>
          <div style="border-top:1px solid #64748b;padding-top:4px;font-size:9.5pt;font-weight:bold;">${esc(s.workerName)}</div>
          <div style="font-size:8.5pt;color:#475569;">C.C. ${esc(s.docNumber)} • ${esc(s.position || '')}</div>
          <div style="font-size:8pt;color:#047857;">Firmado electrónicamente: ${esc(s.signedAt)} (${esc(s.versionSigned)})</div>
        </td>
      `
          )
          .join('')
      : `<td style="border:1px solid #94a3b8;padding:18px;text-align:center;color:#64748b;font-size:9.5pt;">Espacio reservado para firmas manuscritas / aprobación en físico</td>`;

  const logoImg =
    organization.logoUrl && organization.logoUrl.startsWith('data:image/')
      ? `<img src="${organization.logoUrl}" style="max-height:56px;max-width:110px;" />`
      : '';

  const html = `
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${esc(doc.title)}</title>
  <style>
    @page { size: letter; margin: 2.0cm; }
    body { font-family: Calibri, Arial, sans-serif; color: #0f172a; margin: 0; }
  </style>
</head>
<body>
  <table style="width:100%;border-collapse:collapse;border:1px solid #94a3b8;background:#f8fafc;">
    <tr>
      <td style="width:18%;padding:10px;text-align:center;border-right:1px solid #cbd5e1;">${logoImg || '<strong>AGAE</strong>'}</td>
      <td style="width:54%;padding:10px;border-right:1px solid #cbd5e1;">
        <div style="font-size:12pt;font-weight:bold;">${esc(company)}</div>
        <div style="font-size:9.5pt;color:#475569;">NIT: ${esc(nit)} • Período: ${esc(doc.periodStart)} – ${esc(doc.periodEnd)}</div>
        <div style="font-size:11pt;font-weight:bold;color:#047857;margin-top:4px;">${esc(doc.title)}</div>
      </td>
      <td style="width:28%;padding:10px;font-size:9.5pt;">
        <div><strong>Código:</strong> ${esc(doc.code)}</div>
        <div><strong>Versión:</strong> ${esc(doc.version)}</div>
        <div><strong>Fecha:</strong> ${esc(doc.date)}</div>
        <div><strong>Estado:</strong> ${esc(doc.status)}</div>
      </td>
    </tr>
  </table>

  ${blocksHtml}

  <div style="margin-top:18px;">
    <div style="background:#0f172a;color:#ffffff;padding:6px 10px;font-weight:bold;font-size:10.5pt;text-transform:uppercase;">
      Firmas y Trazabilidad
    </div>
    <table style="width:100%;border-collapse:collapse;margin-top:4px;">
      <tr>${signaturesHtml}</tr>
    </table>
  </div>

  <p style="margin-top:18px;font-size:8.5pt;color:#64748b;border-top:1px solid #cbd5e1;padding-top:6px;">
    AGAE Integral 360+ • Documento controlado (${esc(doc.code)} ${esc(doc.version)}) • Conservación documental 20 años (Decreto 1072 de 2015 Art. 2.2.4.6.13).
  </p>
</body>
</html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${doc.code}_${doc.version}_${doc.date}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildHybridDocumentPdf(params: {
  doc: CopasstHybridDocument;
  organization: { name?: string; nit?: string; logoUrl?: string };
}): { pdf: jsPDF; fileName: string; dataUri: string } {
  const { doc: hybridDoc, organization } = params;
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const topStartY = 38;
  let y = topStartY;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 18) {
      pdf.addPage();
      y = topStartY;
    }
  };

  autoTable(pdf, {
    startY: y,
    margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
    theme: 'grid',
    styles: { fontSize: 7.8, cellPadding: 2 },
    body: [
      [
        'Mecanismo',
        hybridDoc.committeeType === 'VIGIA_SST' ? 'Vigía SST' : 'COPASST',
        'Período',
        `${hybridDoc.periodStart} – ${hybridDoc.periodEnd}`
      ],
      ['Código / Versión', `${hybridDoc.code} • ${hybridDoc.version}`, 'Estado', hybridDoc.status]
    ]
  });
  y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  const sectionsToRender = getRenderSections(hybridDoc);
  for (const sec of sectionsToRender) {
    ensureSpace(16);
    pdf.setFillColor(15, 23, 42);
    pdf.roundedRect(marginX, y, contentWidth, 6.5, 1, 1, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.3);
    pdf.setTextColor(255, 255, 255);
    pdf.text(sec.heading.toUpperCase(), marginX + 3, y + 4.5);
    y += 9.5;

    if ((sec.content || '').trim()) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.4);
      pdf.setTextColor(30, 41, 59);
      const lines = pdf.splitTextToSize(sec.content.trim(), contentWidth - 2);
      for (const line of lines) {
        ensureSpace(5);
        pdf.text(line, marginX + 1, y);
        y += 4.3;
      }
      y += 2;
    }

    if (sec.table && sec.table.headers.length > 0) {
      autoTable(pdf, {
        startY: y,
        margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
        head: [sec.table.headers],
        body: sec.table.rows.length > 0 ? sec.table.rows : [sec.table.headers.map(() => '—')],
        styles: { fontSize: 7.6, cellPadding: 2, overflow: 'linebreak' },
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] }
      });
      y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
    } else {
      y += 2;
    }
  }

  ensureSpace(14);
  pdf.setFillColor(15, 23, 42);
  pdf.roundedRect(marginX, y, contentWidth, 6.5, 1, 1, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.3);
  pdf.setTextColor(255, 255, 255);
  pdf.text('FIRMAS Y TRAZABILIDAD LEGAL', marginX + 3, y + 4.5);
  y += 10;

  if (hybridDoc.signatures.length > 0) {
    const cols = 2;
    const boxW = (contentWidth - 6) / cols;
    for (let i = 0; i < hybridDoc.signatures.length; i += cols) {
      ensureSpace(34);
      for (let c = 0; c < cols && i + c < hybridDoc.signatures.length; c++) {
        const s = hybridDoc.signatures[i + c];
        const sx = marginX + c * (boxW + 6);
        pdf.setDrawColor(148, 163, 184);
        pdf.roundedRect(sx, y, boxW, 29, 1, 1);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(7.2);
        pdf.setTextColor(15, 23, 42);
        pdf.text(s.role, sx + 2.5, y + 4.5, { maxWidth: boxW - 5 });
        if (s.signatureDataUrl?.startsWith('data:image/')) {
          try {
            pdf.addImage(s.signatureDataUrl, 'PNG', sx + 6, y + 5.5, 42, 12, undefined, 'FAST');
          } catch {
            // ignore
          }
        }
        pdf.line(sx + 3, y + 18.5, sx + boxW - 3, y + 18.5);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(7);
        pdf.text(s.workerName, sx + 2.5, y + 22, { maxWidth: boxW - 5 });
        pdf.setFontSize(6.2);
        pdf.setTextColor(71, 85, 105);
        pdf.text(`C.C. ${s.docNumber} • ${s.signedAt} (${s.versionSigned})`, sx + 2.5, y + 25.3, {
          maxWidth: boxW - 5
        });
        pdf.text(`Token: ${s.signatureToken}`, sx + 2.5, y + 28, { maxWidth: boxW - 5 });
      }
      y += 32;
    }
  } else {
    ensureSpace(26);
    pdf.setDrawColor(148, 163, 184);
    pdf.roundedRect(marginX, y, contentWidth, 22, 1, 1);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text(
      'Espacio reservado para firmas físicas o electrónicas antes de cierre definitivo.',
      marginX + 4,
      y + 12
    );
    y += 26;
  }

  applyInstitutionalPdfChrome(pdf, {
    title: hybridDoc.title,
    code: hybridDoc.code,
    version: hybridDoc.version,
    date: hybridDoc.date,
    status: hybridDoc.status,
    responsible: hybridDoc.committeeType === 'VIGIA_SST' ? 'Vigía SST' : 'COPASST',
    companyName: organization.name || 'EMPRESA / ORGANIZACIÓN',
    companyNit: organization.nit || 'Por registrar',
    companyLogo: organization.logoUrl
  });

  const fileName = `${hybridDoc.code}_${hybridDoc.version}_${hybridDoc.date}.pdf`;
  return { pdf, fileName, dataUri: pdf.output('datauristring') };
}
