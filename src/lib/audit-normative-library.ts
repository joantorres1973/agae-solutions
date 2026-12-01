// src/lib/audit-normative-library.ts
import { AuditChecklistStandard, AuditExecutionItem, AuditNormativeCriterion } from '@/types/internal-audits';

export const NORMATIVE_LIBRARY_VERSION = '2026.1';

/**
 * Biblioteca Normativa Desacoplada:
 * 1) SG-SST Colombia (Resolución 0312 de 2019 + Decreto 1072 de 2015 Art. 2.2.4.6.30 sin duplicar criterios)
 * 2) ISO 45001:2018 (Capítulos 4 a 10 independientes)
 */
export const AUDIT_NORMATIVE_CRITERIA: AuditNormativeCriterion[] = [
  // =========================================================================
  // A1. RESOLUCIÓN 0312 DE 2019 (Aplicabilidad dinámica por tamaño y riesgo)
  // =========================================================================
  {
    id: 'crit-0312-111',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'RES_0312',
    normVersion: 'Res. 0312/2019',
    chapterOrStandard: 'Planear — Estándar 1.1.1',
    numeral: '1.1.1',
    question: '¿Se designó formalmente al responsable del SG-SST con perfil, licencia vigente y curso de 50/20 horas según el tamaño y riesgo de la empresa?',
    expectedEvidence: 'Acta/carta de designación, hoja de vida, licencia SST vigente y certificado de capacitación.',
    verificationMethod: 'Revisión documental y entrevista al responsable SST.',
    applicabilityRule: 'TODOS',
    isActive: true
  },
  {
    id: 'crit-0312-114',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'RES_0312',
    normVersion: 'Res. 0312/2019',
    chapterOrStandard: 'Planear — Estándar 1.1.4',
    numeral: '1.1.4',
    question: '¿Todos los trabajadores dependientes e independientes cuentan con afiliación y pago oportuno al Sistema General de Riesgos Laborales?',
    expectedEvidence: 'Planilla PILA del último periodo y soportes de afiliación ARL.',
    verificationMethod: 'Muestreo documental PILA vs listado de trabajadores.',
    applicabilityRule: 'TODOS',
    isActive: true
  },
  {
    id: 'crit-0312-116',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'RES_0312',
    normVersion: 'Res. 0312/2019',
    chapterOrStandard: 'Planear — Estándar 1.1.6 / 1.1.8',
    numeral: '1.1.6 / 1.1.8',
    question: '¿Están conformados y en funcionamiento el COPASST (o Vigía SST) y el Comité de Convivencia Laboral (Res. 3461/2025)?',
    expectedEvidence: 'Actas de elección/conformación, actas de reuniones y compromisos.',
    verificationMethod: 'Revisión documental y entrevista a integrantes.',
    applicabilityRule: 'MINIMO_21',
    isActive: true
  },
  {
    id: 'crit-0312-121',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'RES_0312',
    normVersion: 'Res. 0312/2019',
    chapterOrStandard: 'Planear — Estándar 1.2.1 / 1.2.2',
    numeral: '1.2.1 / 1.2.2',
    question: '¿Se ejecuta el programa anual de capacitación, inducción y reinducción en SST con evaluación y evidencias de asistencia?',
    expectedEvidence: 'Cronograma de capacitación, registros de asistencia y evaluaciones.',
    verificationMethod: 'Revisión de registros y entrevista a trabajadores.',
    applicabilityRule: 'TODOS',
    isActive: true
  },
  {
    id: 'crit-0312-241',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'RES_0312',
    normVersion: 'Res. 0312/2019',
    chapterOrStandard: 'Planear — Estándar 2.4.1',
    numeral: '2.4.1',
    question: '¿Existe un Plan Anual de Trabajo en SST firmado, con objetivos, metas, actividades, responsables, recursos y cronograma en ejecución?',
    expectedEvidence: 'Plan Anual de Trabajo vigente y soportes de cumplimiento.',
    verificationMethod: 'Revisión documental y verificación de avance.',
    applicabilityRule: 'TODOS',
    isActive: true
  },
  {
    id: 'crit-0312-251',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'RES_0312',
    normVersion: 'Res. 0312/2019',
    chapterOrStandard: 'Planear — Estándar 2.5.1',
    numeral: '2.5.1',
    question: '¿Se conservan los documentos y registros del SG-SST (evaluaciones médicas, mediciones, actas, investigaciones) bajo custodia mínima de 20 años?',
    expectedEvidence: 'Listado maestro de documentos y archivo controlado.',
    verificationMethod: 'Verificación en Listado Maestro y archivo físico/digital.',
    applicabilityRule: 'MINIMO_21',
    isActive: true
  },
  {
    id: 'crit-0312-314',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'RES_0312',
    normVersion: 'Res. 0312/2019',
    chapterOrStandard: 'Hacer — Estándar 3.1.4',
    numeral: '3.1.4',
    question: '¿Se realizan evaluaciones médicas ocupacionales (ingreso, periódicas, egreso) conforme al profesiograma y se comunican recomendaciones?',
    expectedEvidence: 'Conceptos de aptitud médica, profesiograma y cartas de recomendaciones.',
    verificationMethod: 'Muestreo de expedientes de trabajadores.',
    applicabilityRule: 'TODOS',
    isActive: true
  },
  {
    id: 'crit-0312-322',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'RES_0312',
    normVersion: 'Res. 0312/2019',
    chapterOrStandard: 'Hacer — Estándar 3.2.1 / 3.2.2',
    numeral: '3.2.1 / 3.2.2',
    question: '¿Se reportan los ATEL dentro de los 2 días hábiles y se investigan los incidentes, accidentes y enfermedades dentro de los 15 días calendario?',
    expectedEvidence: 'FURAT/FUREL, actas de investigación Res. 1401/2007 y planes de acción.',
    verificationMethod: 'Revisión de expedientes ATEL y trazabilidad en ACPM.',
    applicabilityRule: 'MINIMO_21',
    isActive: true
  },
  {
    id: 'crit-0312-411',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'RES_0312',
    normVersion: 'Res. 0312/2019',
    chapterOrStandard: 'Hacer — Estándar 4.1.1 / 4.1.2',
    numeral: '4.1.1 / 4.1.2',
    question: '¿Se encuentra actualizada la matriz de identificación de peligros, evaluación y valoración de riesgos (IPERV) con participación de los trabajadores?',
    expectedEvidence: 'Matriz IPERV vigente, actas de participación y controles definidos.',
    verificationMethod: 'Revisión de matriz IPERV y recorrido por áreas.',
    applicabilityRule: 'TODOS',
    isActive: true
  },
  {
    id: 'crit-0312-425',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'RES_0312',
    normVersion: 'Res. 0312/2019',
    chapterOrStandard: 'Hacer — Estándar 4.2.4 / 4.2.5 / 4.2.6',
    numeral: '4.2.4 – 4.2.6',
    question: '¿Se ejecutan inspecciones de seguridad, mantenimiento preventivo/correctivo de equipos y entrega/reposición controlada de EPP?',
    expectedEvidence: 'Registros de inspección, órdenes de mantenimiento y actas de entrega de EPP.',
    verificationMethod: 'Inspección en campo y revisión de registros.',
    applicabilityRule: 'TODOS',
    isActive: true
  },
  {
    id: 'crit-0312-511',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'RES_0312',
    normVersion: 'Res. 0312/2019',
    chapterOrStandard: 'Hacer — Estándar 5.1.1 / 5.1.2',
    numeral: '5.1.1 / 5.1.2',
    question: '¿Existe plan de prevención, preparación y respuesta ante emergencias con brigada conformada, dotada y simulacros ejecutados?',
    expectedEvidence: 'Plan de emergencias, actas de simulacro y conformación de brigada.',
    verificationMethod: 'Revisión documental y verificación de equipos de emergencia.',
    applicabilityRule: 'TODOS',
    isActive: true
  },
  {
    id: 'crit-0312-611',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'RES_0312',
    normVersion: 'Res. 0312/2019',
    chapterOrStandard: 'Verificar — Estándar 6.1.1 / 6.1.2 / 6.1.3',
    numeral: '6.1.1 – 6.1.3',
    question: '¿Están definidos y medidos los indicadores de estructura, proceso, resultado y los 6 indicadores mínimos de accidentalidad y ausentismo?',
    expectedEvidence: 'Fichas técnicas de indicadores, mediciones periódicas y análisis de tendencias.',
    verificationMethod: 'Verificación en módulo central de Indicadores.',
    applicabilityRule: 'ESTANDAR_60',
    isActive: true
  },

  // =========================================================================
  // A2. DECRETO 1072 DE 2015 — ARTÍCULO 2.2.4.6.30 (Evaluación integral)
  // =========================================================================
  {
    id: 'crit-1072-30-01',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'DEC_1072',
    normVersion: 'Dec. 1072/2015',
    chapterOrStandard: 'Dec. 1072 Art. 2.2.4.6.30 (Num. 1)',
    numeral: 'Art. 2.2.4.6.30-1',
    question: '¿Se verifica el cumplimiento de la política de SST, su divulgación, firma vigente y coherencia con los objetivos del sistema?',
    expectedEvidence: 'Política de SST firmada, publicada y evidencias de divulgación.',
    verificationMethod: 'Revisión documental y entrevista aleatoria al personal.',
    applicabilityRule: 'DECRETO_1072',
    isActive: true
  },
  {
    id: 'crit-1072-30-02',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'DEC_1072',
    normVersion: 'Dec. 1072/2015',
    chapterOrStandard: 'Dec. 1072 Art. 2.2.4.6.30 (Num. 2 y 3)',
    numeral: 'Art. 2.2.4.6.30-2/3',
    question: '¿El resultado de los indicadores y la participación de los trabajadores demuestran eficacia en el control de riesgos y cumplimiento legal?',
    expectedEvidence: 'Resultados de indicadores, actas COPASST y reportes de condiciones inseguras.',
    verificationMethod: 'Análisis de registros de participación y matriz legal.',
    applicabilityRule: 'DECRETO_1072',
    isActive: true
  },
  {
    id: 'crit-1072-30-04',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'DEC_1072',
    normVersion: 'Dec. 1072/2015',
    chapterOrStandard: 'Dec. 1072 Art. 2.2.4.6.30 (Num. 4–7)',
    numeral: 'Art. 2.2.4.6.30-4/7',
    question: '¿Se evalúa la gestión del cambio, adquisiciones/contratistas, supervisión de controles y el alcance de las medidas preventivas en todas las áreas?',
    expectedEvidence: 'Registros de gestión del cambio, evaluación a contratistas y seguimiento en campo.',
    verificationMethod: 'Revisión de casos de cambio/compras y recorrido en sitio.',
    applicabilityRule: 'DECRETO_1072',
    isActive: true
  },
  {
    id: 'crit-1072-30-08',
    checklistType: 'SG_SST_COLOMBIA',
    norm: 'DEC_1072',
    normVersion: 'Dec. 1072/2015',
    chapterOrStandard: 'Dec. 1072 Art. 2.2.4.6.30 (Num. 8–14)',
    numeral: 'Art. 2.2.4.6.30-8/14',
    question: '¿El proceso de mejora continua, las acciones correctivas/preventivas (ACPM) y la revisión por la alta dirección generan cambios efectivos en el SG-SST?',
    expectedEvidence: 'Matriz ACPM con verificación de eficacia y acta de Revisión por la Alta Dirección.',
    verificationMethod: 'Trazabilidad en ACPM y revisión del acta gerencial.',
    applicabilityRule: 'DECRETO_1072',
    isActive: true
  },

  // =========================================================================
  // B. ISO 45001:2018 (Checklist independiente por capítulos y cláusulas)
  // =========================================================================
  {
    id: 'crit-iso-4',
    checklistType: 'ISO_45001_2018',
    norm: 'ISO_45001',
    normVersion: 'ISO 45001:2018',
    chapterOrStandard: 'Capítulo 4 — Contexto de la Organización',
    numeral: '4.1 – 4.4',
    question: '¿La organización ha determinado cuestiones externas/internas, partes interesadas y el alcance del sistema de gestión de SST?',
    expectedEvidence: 'Análisis de contexto, matriz de partes interesadas y documento de alcance.',
    verificationMethod: 'Revisión documental y entrevista a dirección.',
    applicabilityRule: 'ISO_45001',
    isActive: true
  },
  {
    id: 'crit-iso-5',
    checklistType: 'ISO_45001_2018',
    norm: 'ISO_45001',
    normVersion: 'ISO 45001:2018',
    chapterOrStandard: 'Capítulo 5 — Liderazgo y Participación',
    numeral: '5.1 – 5.4',
    question: '¿La alta dirección demuestra liderazgo y compromiso, existe política de SST y mecanismos efectivos de consulta y participación de los trabajadores?',
    expectedEvidence: 'Política de SST, asignación de roles/responsabilidades y actas de participación.',
    verificationMethod: 'Entrevista a gerencia, COPASST y trabajadores.',
    applicabilityRule: 'ISO_45001',
    isActive: true
  },
  {
    id: 'crit-iso-6',
    checklistType: 'ISO_45001_2018',
    norm: 'ISO_45001',
    normVersion: 'ISO 45001:2018',
    chapterOrStandard: 'Capítulo 6 — Planificación',
    numeral: '6.1 – 6.2',
    question: '¿Se identifican peligros, evalúan riesgos y oportunidades para la SST, se determinan requisitos legales y se planifican objetivos medibles?',
    expectedEvidence: 'Matriz IPERV, matriz de requisitos legales y objetivos con planes de acción.',
    verificationMethod: 'Revisión técnica de matrices y metas.',
    applicabilityRule: 'ISO_45001',
    isActive: true
  },
  {
    id: 'crit-iso-7',
    checklistType: 'ISO_45001_2018',
    norm: 'ISO_45001',
    normVersion: 'ISO 45001:2018',
    chapterOrStandard: 'Capítulo 7 — Apoyo',
    numeral: '7.1 – 7.5',
    question: '¿Se aseguran los recursos, competencia, toma de conciencia, comunicación interna/externa y control de información documentada?',
    expectedEvidence: 'Presupuesto SST, registros de competencia/formación y Listado Maestro.',
    verificationMethod: 'Revisión de registros y verificación de documentos vigentes.',
    applicabilityRule: 'ISO_45001',
    isActive: true
  },
  {
    id: 'crit-iso-8',
    checklistType: 'ISO_45001_2018',
    norm: 'ISO_45001',
    normVersion: 'ISO 45001:2018',
    chapterOrStandard: 'Capítulo 8 — Operación',
    numeral: '8.1 – 8.2',
    question: '¿Se aplican controles operacionales bajo jerarquía de controles, gestión del cambio, compras/contratistas y preparación ante emergencias?',
    expectedEvidence: 'Procedimientos PTS, permisos, evaluaciones a contratistas y simulacros.',
    verificationMethod: 'Verificación en campo y revisión documental.',
    applicabilityRule: 'ISO_45001',
    isActive: true
  },
  {
    id: 'crit-iso-9',
    checklistType: 'ISO_45001_2018',
    norm: 'ISO_45001',
    normVersion: 'ISO 45001:2018',
    chapterOrStandard: 'Capítulo 9 — Evaluación del Desempeño',
    numeral: '9.1 – 9.3',
    question: '¿Se realiza seguimiento y medición del desempeño, evaluación del cumplimiento legal, auditorías internas y revisión por la dirección?',
    expectedEvidence: 'Indicadores, evaluación legal, informes de auditoría y acta gerencial.',
    verificationMethod: 'Revisión de indicadores y actas de verificación.',
    applicabilityRule: 'ISO_45001',
    isActive: true
  },
  {
    id: 'crit-iso-10',
    checklistType: 'ISO_45001_2018',
    norm: 'ISO_45001',
    normVersion: 'ISO 45001:2018',
    chapterOrStandard: 'Capítulo 10 — Mejora',
    numeral: '10.1 – 10.3',
    question: '¿Se investigan incidentes, se gestionan no conformidades mediante acciones correctivas (ACPM) y se evidencia mejora continua del sistema?',
    expectedEvidence: 'Investigaciones ATEL, matriz ACPM y verificación de eficacia.',
    verificationMethod: 'Revisión de cierres en ACPM y entrevistas.',
    applicabilityRule: 'ISO_45001',
    isActive: true
  }
];

export function buildApplicableChecklistItems(params: {
  checklistType: AuditChecklistStandard;
  employeeCount: number;
  riskLevelArl: 1 | 2 | 3 | 4 | 5;
}): AuditExecutionItem[] {
  const { checklistType, employeeCount, riskLevelArl } = params;

  const isSmallLowRisk = employeeCount < 10 && riskLevelArl <= 3;
  const isMediumLowRisk = employeeCount >= 10 && employeeCount <= 50 && riskLevelArl <= 3;

  return AUDIT_NORMATIVE_CRITERIA.filter(c => {
    if (!c.isActive || c.checklistType !== checklistType) return false;
    if (checklistType === 'ISO_45001_2018') return true;

    if (c.norm === 'DEC_1072') return true;
    if (c.applicabilityRule === 'TODOS') return true;
    if (c.applicabilityRule === 'MINIMO_21') return !isSmallLowRisk;
    if (c.applicabilityRule === 'ESTANDAR_60') return !isSmallLowRisk && !isMediumLowRisk;
    return true;
  }).map(c => ({
    criterionId: c.id,
    norm: c.norm,
    normVersion: c.normVersion,
    chapterOrStandard: c.chapterOrStandard,
    numeral: c.numeral,
    question: c.question,
    expectedEvidence: c.expectedEvidence,
    verificationMethod: c.verificationMethod,
    result: 'PENDIENTE',
    objectiveEvidence: '',
    observations: '',
    interviewsAndDocs: '',
    attachments: []
  }));
}
