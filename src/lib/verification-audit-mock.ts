// src/lib/verification-audit-mock.ts
import {
  TechnicalIndicatorRecord,
  InternalAuditProgram,
  AnnualManagementReview,
  VerificationProcedure
} from '@/types/verification-audit';

/**
 * 1. Fichas Técnicas de Indicadores del SG-SST (Estándares 6.1.1, 6.1.2 y 6.1.3 - Dec. 1072 Arts. 2.2.4.6.20 a 22)
 */
export const initialIndicators: TechnicalIndicatorRecord[] = [
  // --- ESTRUCTURA (6.1.1) ---
  {
    id: 'ind-est-001',
    code: 'IND-EST-01',
    name: 'Disponibilidad y Divulgación de la Política de SST',
    category: 'ESTRUCTURA',
    standardCode: '6.1.1',
    decreto1072Article: 'Art. 2.2.4.6.20 Numeral 1',
    definition: 'Evalúa la existencia, firma, actualización y difusión de la Política de SST a la totalidad de centros de trabajo y colaboradores.',
    interpretation: 'Mide la cobertura del compromiso formal de la alta dirección con la seguridad y salud en el trabajo.',
    mathematicalFormula: '(Número de sedes con política firmada y divulgada / Total de sedes de la empresa) * 100',
    sourceData: 'Actas de divulgación, registros de inducción y carteleras de sedes.',
    periodicity: 'ANUAL',
    unitOfMeasurement: 'PORCENTAJE',
    targetGoal: 100,
    baselineHistoric: 100,
    toleranceMinimum: 100,
    responsibleRole: 'Líder del SG-SST',
    disseminationAudiences: ['Alta Dirección', 'COPASST', 'Todos los Trabajadores'],
    measurements: [
      {
        period: '2025-Anual',
        calculatedValue: 100,
        status: 'CUMPLIDO',
        numeratorValue: 2,
        denominatorValue: 2,
        analysisObservations: 'Política firmada por el Gerente General y publicada en la totalidad de sedes físicas e intranet corporativa.',
        actionPlanRequired: false
      }
    ],
    latestCalculatedValue: 100,
    latestStatus: 'CUMPLIDO',
    trend: 'ESTABLE',
    lastCalculatedDate: '2025-12-15'
  },
  {
    id: 'ind-est-002',
    code: 'IND-EST-02',
    name: 'Asignación Formal de Recursos Financieros, Técnicos y de Personal',
    category: 'ESTRUCTURA',
    standardCode: '6.1.1',
    decreto1072Article: 'Art. 2.2.4.6.20 Numeral 4',
    definition: 'Verifica la asignación y disponibilidad formal del presupuesto anual de SST y el talento humano con licencia para liderar el sistema.',
    interpretation: 'Garantiza que el SG-SST cuente con el respaldo económico y técnico exigido por la ley.',
    mathematicalFormula: '(Presupuesto de SST aprobado y disponible / Presupuesto proyectado en el Plan de Trabajo) * 100',
    sourceData: 'Presupuesto oficial aprobado por Gerencia General (Estándar 1.1.3).',
    periodicity: 'ANUAL',
    unitOfMeasurement: 'PORCENTAJE',
    targetGoal: 100,
    baselineHistoric: 95,
    toleranceMinimum: 90,
    responsibleRole: 'Gerente General y Líder SST',
    disseminationAudiences: ['Alta Dirección', 'COPASST'],
    measurements: [
      {
        period: '2025-Anual',
        calculatedValue: 100,
        status: 'CUMPLIDO',
        numeratorValue: 135000000,
        denominatorValue: 135000000,
        analysisObservations: 'Presupuesto de $135.000.000 COP totalmente aprobado y respaldado en centros de costos.',
        actionPlanRequired: false
      }
    ],
    latestCalculatedValue: 100,
    latestStatus: 'CUMPLIDO',
    trend: 'ESTABLE',
    lastCalculatedDate: '2025-12-15'
  },
  {
    id: 'ind-est-003',
    code: 'IND-EST-03',
    name: 'Conformación y Funcionamiento del COPASST',
    category: 'ESTRUCTURA',
    standardCode: '6.1.1',
    decreto1072Article: 'Art. 2.2.4.6.20 Numeral 7',
    definition: 'Evalúa la vigencia legal del acta de conformación del COPASST con representación paritaria de trabajadores y empleador.',
    interpretation: 'Constata la existencia activa del organismo paritario de consulta y vigilancia.',
    mathematicalFormula: '(Periodos con COPASST debidamente electo y posesionado / Periodos exigidos por norma) * 100',
    sourceData: 'Actas de votación, escrutinio e instalación del COPASST (Res. 2013/86).',
    periodicity: 'ANUAL',
    unitOfMeasurement: 'PORCENTAJE',
    targetGoal: 100,
    baselineHistoric: 100,
    toleranceMinimum: 100,
    responsibleRole: 'Líder SST y Presidente COPASST',
    disseminationAudiences: ['Alta Dirección', 'COPASST', 'Trabajadores'],
    measurements: [
      {
        period: '2025-Anual',
        calculatedValue: 100,
        status: 'CUMPLIDO',
        numeratorValue: 1,
        denominatorValue: 1,
        analysisObservations: 'COPASST vigente con 4 principales y 4 suplentes posesionados para el periodo 2024-2026.',
        actionPlanRequired: false
      }
    ],
    latestCalculatedValue: 100,
    latestStatus: 'CUMPLIDO',
    trend: 'ESTABLE',
    lastCalculatedDate: '2025-12-15'
  },

  // --- PROCESO (6.1.2) ---
  {
    id: 'ind-pro-001',
    code: 'IND-PRO-01',
    name: 'Ejecución del Plan de Trabajo Anual en SST',
    category: 'PROCESO',
    standardCode: '6.1.2',
    decreto1072Article: 'Art. 2.2.4.6.21 Numeral 2',
    definition: 'Porcentaje de actividades del Plan de Trabajo Anual de SST efectivamente concluidas en las fechas programadas.',
    interpretation: 'Mide la disciplina operativa en el avance del sistema frente al cronograma suscrito.',
    mathematicalFormula: '(Actividades del Plan de Trabajo ejecutadas / Actividades del Plan de Trabajo programadas) * 100',
    sourceData: 'Plan de Trabajo Anual en SST (Estándar 2.1.2 y 2.2.1).',
    periodicity: 'TRIMESTRAL',
    unitOfMeasurement: 'PORCENTAJE',
    targetGoal: 85,
    baselineHistoric: 82,
    toleranceMinimum: 75,
    responsibleRole: 'Líder del SG-SST',
    disseminationAudiences: ['Alta Dirección', 'COPASST'],
    measurements: [
      {
        period: '2025-Q1',
        calculatedValue: 84.0,
        status: 'CUMPLIDO',
        numeratorValue: 21,
        denominatorValue: 25,
        analysisObservations: 'Avance satisfactorio en fase de inducciones y diagnósticos iniciales.',
        actionPlanRequired: false
      },
      {
        period: '2025-Q2',
        calculatedValue: 88.0,
        status: 'CUMPLIDO',
        numeratorValue: 22,
        denominatorValue: 25,
        analysisObservations: 'Completadas las mediciones higiénicas y calibración de extintores.',
        actionPlanRequired: false
      },
      {
        period: '2025-Q3',
        calculatedValue: 90.0,
        status: 'CUMPLIDO',
        numeratorValue: 27,
        denominatorValue: 30,
        analysisObservations: 'Jornadas de salud y simulacro de emergencia ejecutados.',
        actionPlanRequired: false
      },
      {
        period: '2025-Q4',
        calculatedValue: 92.0,
        status: 'CUMPLIDO',
        numeratorValue: 23,
        denominatorValue: 25,
        analysisObservations: 'Auditoría interna y rendición de cuentas completadas.',
        actionPlanRequired: false
      }
    ],
    latestCalculatedValue: 92.0,
    latestStatus: 'CUMPLIDO',
    trend: 'MEJORANDO',
    lastCalculatedDate: '2025-12-20'
  },
  {
    id: 'ind-pro-002',
    code: 'IND-PRO-02',
    name: 'Cobertura del Programa de Capacitación y Entrenamiento',
    category: 'PROCESO',
    standardCode: '6.1.2',
    decreto1072Article: 'Art. 2.2.4.6.21 Numeral 4',
    definition: 'Porcentaje de trabajadores que asistieron y aprobaron las actividades de capacitación programadas en el año.',
    interpretation: 'Mide el alcance real de la formación en prevención de riesgos sobre la fuerza laboral.',
    mathematicalFormula: '(Número de trabajadores capacitados / Total de trabajadores programados) * 100',
    sourceData: 'Plan Anual de Capacitación y registros de asistencia física/virtual (Estándar 1.2.1).',
    periodicity: 'TRIMESTRAL',
    unitOfMeasurement: 'PORCENTAJE',
    targetGoal: 90,
    baselineHistoric: 86,
    toleranceMinimum: 80,
    responsibleRole: 'Líder SST y Coordinador de Formación',
    disseminationAudiences: ['Alta Dirección', 'COPASST', 'Trabajadores'],
    measurements: [
      {
        period: '2025-Anual',
        calculatedValue: 93.5,
        status: 'CUMPLIDO',
        numeratorValue: 86,
        denominatorValue: 92,
        analysisObservations: 'Alta adherencia en aula virtual y talleres prácticos de riesgo mecánico y alturas.',
        actionPlanRequired: false
      }
    ],
    latestCalculatedValue: 93.5,
    latestStatus: 'CUMPLIDO',
    trend: 'MEJORANDO',
    lastCalculatedDate: '2025-12-18'
  },
  {
    id: 'ind-pro-003',
    code: 'IND-PRO-03',
    name: 'Intervención de Peligros y Riesgos Priorizados en la Matriz GTC 45',
    category: 'PROCESO',
    standardCode: '6.1.2',
    decreto1072Article: 'Art. 2.2.4.6.21 Numeral 3',
    definition: 'Porcentaje de medidas de control de ingeniería, eliminación o sustitución efectivamente instaladas para peligros no tolerables.',
    interpretation: 'Mide la capacidad de mitigación sobre los peligros catalogados en nivel I y II de la Matriz GTC 45.',
    mathematicalFormula: '(Controles de ingeniería y sustitución implementados / Controles formulados en la Matriz) * 100',
    sourceData: 'Matriz GTC 45 e informes de control operacional (Capítulo 4.1 y 4.2).',
    periodicity: 'SEMESTRAL',
    unitOfMeasurement: 'PORCENTAJE',
    targetGoal: 90,
    baselineHistoric: 85,
    toleranceMinimum: 80,
    responsibleRole: 'Líder SST y Jefe de Mantenimiento',
    disseminationAudiences: ['Alta Dirección', 'COPASST'],
    measurements: [
      {
        period: '2025-Anual',
        calculatedValue: 94.1,
        status: 'CUMPLIDO',
        numeratorValue: 16,
        denominatorValue: 17,
        analysisObservations: 'Instalados extractores de humos en soldadura, guardas en cizallas y líneas de vida certificadas.',
        actionPlanRequired: false
      }
    ],
    latestCalculatedValue: 94.1,
    latestStatus: 'CUMPLIDO',
    trend: 'MEJORANDO',
    lastCalculatedDate: '2025-12-10'
  },

  // --- RESULTADO (6.1.3) ---
  {
    id: 'ind-res-001',
    code: 'IND-RES-01',
    name: 'Cumplimiento de Objetivos Estratégicos del SG-SST',
    category: 'RESULTADO',
    standardCode: '6.1.3',
    decreto1072Article: 'Art. 2.2.4.6.22 Numeral 1',
    definition: 'Grado de consecución de las metas cuantitativas fijadas en los Objetivos de Seguridad y Salud en el Trabajo.',
    interpretation: 'Mide la efectividad global del sistema frente a los compromisos gerenciales declarados.',
    mathematicalFormula: '(Objetivos de SST alcanzados dentro de la meta / Total de Objetivos de SST fijados) * 100',
    sourceData: 'Matriz de Objetivos en SST y revisiones de seguimiento (Estándar 2.1.2).',
    periodicity: 'ANUAL',
    unitOfMeasurement: 'PORCENTAJE',
    targetGoal: 85,
    baselineHistoric: 80,
    toleranceMinimum: 75,
    responsibleRole: 'Alta Dirección y Líder SST',
    disseminationAudiences: ['Alta Dirección', 'COPASST', 'Todos los Trabajadores'],
    measurements: [
      {
        period: '2025-Anual',
        calculatedValue: 91.7,
        status: 'CUMPLIDO',
        numeratorValue: 11,
        denominatorValue: 12,
        analysisObservations: '11 de 12 metas alcanzadas con superación en reducción de severidad y cobertura de capacitación.',
        actionPlanRequired: false
      }
    ],
    latestCalculatedValue: 91.7,
    latestStatus: 'CUMPLIDO',
    trend: 'MEJORANDO',
    lastCalculatedDate: '2025-12-20'
  },
  {
    id: 'ind-res-002',
    code: 'IND-RES-02',
    name: 'Eficacia de Acciones Preventivas, Correctivas y de Mejora (ACPM)',
    category: 'RESULTADO',
    standardCode: '6.1.3',
    decreto1072Article: 'Art. 2.2.4.6.22 Numeral 2',
    definition: 'Porcentaje de planes de acción derivados de auditorías, investigaciones de ATEL e inspecciones verificados como EFICACES.',
    interpretation: 'Verifica que las medidas correctivas eliminen de raíz la causa del problema sin recurrencia.',
    mathematicalFormula: '(Acciones ACPM verificadas como eficaces / Total de acciones ACPM cerradas en el periodo) * 100',
    sourceData: 'Módulo Central de ACPM y actas de verificación (Capítulo 7.1).',
    periodicity: 'TRIMESTRAL',
    unitOfMeasurement: 'PORCENTAJE',
    targetGoal: 90,
    baselineHistoric: 85,
    toleranceMinimum: 80,
    responsibleRole: 'Líder SST y Auditor Interno',
    disseminationAudiences: ['Alta Dirección', 'COPASST'],
    measurements: [
      {
        period: '2025-Anual',
        calculatedValue: 92.8,
        status: 'CUMPLIDO',
        numeratorValue: 26,
        denominatorValue: 28,
        analysisObservations: '26 acciones demostraron cero recurrencia en auditorías de seguimiento a 60 días.',
        actionPlanRequired: false
      }
    ],
    latestCalculatedValue: 92.8,
    latestStatus: 'CUMPLIDO',
    trend: 'MEJORANDO',
    lastCalculatedDate: '2025-12-15'
  },
  {
    id: 'ind-res-003',
    code: 'IND-RES-03',
    name: 'Tasa de Accidentalidad Laboral (AT)',
    category: 'RESULTADO',
    standardCode: '6.1.3',
    decreto1072Article: 'Art. 2.2.4.6.22 Numeral 3 y Res. 0312 Art. 30',
    definition: 'Número de accidentes de trabajo ocurridos en el periodo por cada cien (100) trabajadores de la empresa.',
    interpretation: 'Mide la frecuencia de eventos traumáticos laborales normalizada internacionalmente.',
    mathematicalFormula: '(Número de accidentes de trabajo en el año / Promedio de trabajadores en el año) * 100',
    sourceData: 'Módulo de ATEL e informes radicados FURAT ante ARL Positiva (Estándar 3.2.1).',
    periodicity: 'MENSUAL',
    unitOfMeasurement: 'TASA',
    targetGoal: 2.5,
    baselineHistoric: 3.2,
    toleranceMinimum: 3.0,
    responsibleRole: 'Líder SST y Médico Laboral',
    disseminationAudiences: ['Alta Dirección', 'COPASST', 'Todos los Trabajadores'],
    measurements: [
      {
        period: '2025-Anual',
        calculatedValue: 2.17,
        status: 'CUMPLIDO',
        numeratorValue: 2,
        denominatorValue: 92,
        analysisObservations: 'Dos accidentes leves (contusión menor en dedo y esguince de tobillo), sin fatalidades ni eventos graves.',
        actionPlanRequired: false
      }
    ],
    latestCalculatedValue: 2.17,
    latestStatus: 'CUMPLIDO',
    trend: 'MEJORANDO',
    lastCalculatedDate: '2025-12-31'
  }
];

/**
 * 2. Auditoría Interna Anual Planificada con el COPASST (Estándar 6.1.4 - Dec. 1072 Arts. 2.2.4.6.29 y 30)
 */
export const initialAuditPrograms: InternalAuditProgram[] = [
  {
    id: 'aud-001',
    consecutive: 'AUD-INT-2025-001',
    auditPeriodYear: 2025,
    auditDates: '2025-11-17 al 2025-11-21',
    auditType: 'AUDITORIA_INTERNA_DE_CUMPLIMIENTO',
    leadAuditorName: 'Dr. Fernando Serrano Salazar',
    leadAuditorQualification: 'Especialista en SST con Licencia No. 6214-VALLE y Auditor Líder ISO 45001 IRCA',
    auditTeamMembers: [
      'Ing. Andrea P. Morales (Auditora de Procesos)',
      'Dr. Fernando Serrano Salazar (Auditor Líder)'
    ],
    copasstObservers: [
      'Marcela Rincón Ortiz (Líder HSEQ / COPASST)',
      'Andrés Felipe Gómez Restrepo (Secretario COPASST)'
    ],
    auditScope: 'Evaluación integral y exhaustiva de los 14 aspectos obligatorios del Artículo 2.2.4.6.30 del Decreto 1072 de 2015 en la Sede Principal Cali, talleres, bodegas y flota de transporte.',
    auditObjectives: 'Verificar la conformidad del SG-SST frente a los requisitos legales colombianos (Decreto 1072/15 y Res. 0312/19), evaluar la eficacia operativa y determinar el nivel de preparación para la revisión por la dirección.',
    aspectEvaluations: [
      {
        aspectId: 1,
        aspectTitle: 'Cumplimiento de la Política de SST',
        legalRequirementSummary: 'Política documentada, fechada, firmada y difundida a todos los niveles.',
        auditedEvidenceSample: 'Revisión física de carteleras, intranet y entrevistas aleatorias a 12 operarios.',
        findingType: 'CONFORME',
        auditorComments: 'La política está plenamente comprendida y alineada con los peligros de la actividad.',
        responsibleProcess: 'Gerencia General / SST'
      },
      {
        aspectId: 2,
        aspectTitle: 'Resultado de Indicadores de Estructura, Proceso y Resultado',
        legalRequirementSummary: 'Fichas técnicas conformadas con mediciones periódicas y metas definidas.',
        auditedEvidenceSample: 'Matriz consolidada de indicadores bajo Dec. 1072 y Res. 0312 Art. 30.',
        findingType: 'CONFORME',
        auditorComments: 'Todas las fichas técnicas cuentan con línea base histórica y análisis semestral documentado.',
        responsibleProcess: 'Líder SST'
      },
      {
        aspectId: 3,
        aspectTitle: 'Participación de los Trabajadores',
        legalRequirementSummary: 'Mecanismos de consulta y reporte de actos y condiciones inseguras.',
        auditedEvidenceSample: 'Registros del buzón y código QR de reporte, actas de reuniones de cuadrilla.',
        findingType: 'CONFORME',
        auditorComments: 'Participación activa evidenciada en reportes preventivos gestionados en menos de 5 días.',
        responsibleProcess: 'COPASST / Talento Humano'
      },
      {
        aspectId: 4,
        aspectTitle: 'Rendición de Cuentas de los Niveles de la Organización',
        legalRequirementSummary: 'Informes anuales de desempeño de directivos, supervisores y brigadistas.',
        auditedEvidenceSample: 'Informes de rendición de cuentas firmados de Gerencia, Mantenimiento y Logística.',
        findingType: 'CONFORME',
        auditorComments: 'Se evidencia evaluación de cumplimiento de objetivos por área con trazabilidad documental.',
        responsibleProcess: 'Gerencia / Procesos'
      },
      {
        aspectId: 5,
        aspectTitle: 'Mecanismos de Comunicación de los Contenidos de SST',
        legalRequirementSummary: 'Canales internos y externos de comunicación eficaces con registro de respuestas.',
        auditedEvidenceSample: 'Matriz de comunicaciones y seguimiento a solicitudes de partes interesadas.',
        findingType: 'CONFORME',
        auditorComments: 'Canales digitales y físicos operativos con tiempo de respuesta promedio de 48 horas.',
        responsibleProcess: 'Comunicaciones / SST'
      },
      {
        aspectId: 6,
        aspectTitle: 'Planificación, Desarrollo y Aplicación del SG-SST',
        legalRequirementSummary: 'Plan de trabajo anual con recursos, metas, cronograma y responsables.',
        auditedEvidenceSample: 'Plan de trabajo 2025 suscrito por el Gerente General y el Líder SST.',
        findingType: 'CONFORME',
        auditorComments: 'Ejecución del 92% con soporte documental de cada actividad finalizada.',
        responsibleProcess: 'Líder SST'
      },
      {
        aspectId: 7,
        aspectTitle: 'Gestión del Cambio',
        legalRequirementSummary: 'Procedimiento formal de MOC ante cambios en procesos, equipos o normativas.',
        auditedEvidenceSample: 'Expediente MOC de adquisición del nuevo montacargas eléctrico.',
        findingType: 'OPORTUNIDAD_MEJORA',
        auditorComments: 'El análisis de peligros fue completo, pero se recomienda involucrar al COPASST desde la etapa preoperacional de cotización de maquinaria pesada.',
        responsibleProcess: 'Mantenimiento / SST',
        associatedAcpmCode: 'ACPM-AUD-2025-01'
      },
      {
        aspectId: 8,
        aspectTitle: 'Contrataciones y Adquisiciones en SST',
        legalRequirementSummary: 'Criterios de seguridad para selección y evaluación de contratistas y compras de EPP.',
        auditedEvidenceSample: 'Carpetas de 4 contratistas civiles y fichas técnicas de homologación de EPP.',
        findingType: 'CONFORME',
        auditorComments: 'Verificación estricta de PILA y estándares mínimos previa al ingreso a instalaciones.',
        responsibleProcess: 'Compras / Contratación'
      },
      {
        aspectId: 9,
        aspectTitle: 'Supervisión y Medición de los Resultados',
        legalRequirementSummary: 'Inspecciones periódicas de seguridad y seguimiento a condiciones de trabajo.',
        auditedEvidenceSample: 'Listas de chequeo mensuales de orden y aseo, extintores y herramientas.',
        findingType: 'CONFORME',
        auditorComments: 'Inspecciones paritarias con el COPASST ejecutadas al 100% del cronograma.',
        responsibleProcess: 'COPASST / Supervisores'
      },
      {
        aspectId: 10,
        aspectTitle: 'Investigación de Incidentes, Accidentes y Enfermedades',
        legalRequirementSummary: 'Investigaciones en equipo investigador conforme a la Resolución 1401/07.',
        auditedEvidenceSample: 'Expedientes de los 2 accidentes de trabajo ocurridos en el año.',
        findingType: 'CONFORME',
        auditorComments: 'Investigaciones radicadas ante ARL Positiva dentro de los 15 días con árbol de causas y firmas del COPASST.',
        responsibleProcess: 'Equipo Investigador / SST'
      },
      {
        aspectId: 11,
        aspectTitle: 'Programas de Vigilancia Epidemiológica',
        legalRequirementSummary: 'Sistemas de vigilancia basados en diagnóstico de salud y condiciones de trabajo.',
        auditedEvidenceSample: 'PVE Osteomuscular y PVE Psicosocial con tamizajes y pausas activas.',
        findingType: 'CONFORME',
        auditorComments: 'Monitoreo clínico periódico por IPS con recomendaciones ergonométricas aplicadas.',
        responsibleProcess: 'Médico Laboral / SST'
      },
      {
        aspectId: 12,
        aspectTitle: 'Revisión por la Dirección y Seguimiento a Planes Anteriores',
        legalRequirementSummary: 'Revisión anual previa y verificación de cierre de compromisos gerenciales.',
        auditedEvidenceSample: 'Acta de revisión por la dirección del año 2024 y plan de mejoramiento.',
        findingType: 'CONFORME',
        auditorComments: 'Se verificó el 100% de cumplimiento de los compromisos fijados por la Gerencia en 2024.',
        responsibleProcess: 'Alta Dirección'
      },
      {
        aspectId: 13,
        aspectTitle: 'Medidas de Prevención y Jerarquía de Controles',
        legalRequirementSummary: 'Adopción de controles con prioridad en eliminación, sustitución e ingeniería.',
        auditedEvidenceSample: 'Planes de intervención en fosa de lubricación y cabina de pintura.',
        findingType: 'CONFORME',
        auditorComments: 'Aplicación rigurosa de los 5 niveles de jerarquía conforme al Decreto 1072 Art. 2.2.4.6.24.',
        responsibleProcess: 'Líder SST / Operaciones'
      },
      {
        aspectId: 14,
        aspectTitle: 'Cumplimiento de la Normatividad Legal en SST',
        legalRequirementSummary: 'Matriz legal actualizada con evaluación periódica de cumplimiento.',
        auditedEvidenceSample: 'Matriz legal con 48 normas vigentes evaluadas.',
        findingType: 'NO_CONFORMIDAD_MENOR',
        auditorComments: 'Se detectó que un solvente dieléctrico almacenado en taller no contaba con la FDS actualizada a las 16 secciones del SGA (Decreto 1496 de 2018).',
        responsibleProcess: 'Compras / SST',
        associatedAcpmCode: 'ACPM-AUD-2025-02'
      }
    ],
    conformingCount: 12,
    improvementCount: 1,
    minorNcCount: 1,
    majorNcCount: 0,
    overallComplianceScorePercent: 96.2,
    leadAuditorExecutiveSummary: 'El SG-SST de AGAE Solutions evidencia un nivel de madurez sobresaliente (96.2%), caracterizado por un liderazgo gerencial visible, compromiso paritario del COPASST y sólida disciplina operativa en la gestión de peligros. Se identificó una No Conformidad Menor relacionada con etiquetado SGA que fue derivada de inmediato a la Matriz ACPM.',
    strengthsIdentified: [
      'Digitalización integral de inspecciones y permisos de alto riesgo con trazabilidad en tiempo real.',
      'Excelente cultura de reporte de actos y condiciones inseguras por parte del personal de taller.',
      'Rigurosa investigación de incidentes conforme a la Res. 1401 con 100% de participación paritaria.'
    ],
    criticalConclusions: [
      'El sistema cumple satisfactoriamente con los requisitos del Decreto 1072 de 2015 y la Resolución 0312 de 2019.',
      'Se recomienda cerrar las dos acciones formuladas antes de la revisión anual por la alta dirección.'
    ],
    correctiveActionsRequiredCount: 2,
    copasstConsultationDate: '2025-10-15',
    copasstConsultationActaRef: 'ACTA-COP-2025-10',
    socializedToCopasstDate: '2025-11-26',
    reportApprovalDate: '2025-11-24',
    auditReportFileUrl: 'https://storage.agaesolutions.com/sst/auditorias/INFORME_AUD_INT_2025_FINAL.pdf',
    status: 'SOCIALIZADA_Y_CERRADA'
  }
];

/**
 * 3. Revisión por la Alta Dirección Anual (Estándar 6.1.5 - Dec. 1072 Art. 2.2.4.6.31)
 */
export const initialManagementReviews: AnnualManagementReview[] = [
  {
    id: 'rad-001',
    consecutive: 'RAD-2025-001',
    reviewYear: 2025,
    meetingDate: '2025-12-16',
    generalManagerName: 'Dr. Roberto José Gómez Morales',
    generalManagerRole: 'Representante Legal / Gerente General',
    sstLeaderName: 'Ing. Carlos Mendoza Vélez',
    sstLeaderRole: 'Líder del SG-SST',
    copasstPresidentName: 'Marcela Rincón Ortiz',
    financialManagerName: 'Dra. Claudia Patricia Rivas',
    attendeesCount: 5,
    meetingDurationHours: 4.5,
    agendaItems: [
      {
        id: 1,
        topicTitle: 'Estrategias de seguridad y salud en el trabajo implementadas',
        analysisSummary: 'Implementación del programa de seguridad basada en el comportamiento (BBS) y digitalización de permisos de alto riesgo.',
        conclusions: 'Estrategias altamente eficaces para reducir la siniestralidad operacional.',
        strategicDecisionsAndDirectives: 'Mantener el incentivo trimestral no punitivo para brigadas y cuadrillas con cero incidentes.',
        responsibleName: 'Líder SST',
        dueDate: '2026-03-31'
      },
      {
        id: 2,
        topicTitle: 'Cumplimiento del plan de trabajo anual en SST y su cronograma',
        analysisSummary: 'Ejecución del 92.0% del plan programado para 2025 con 93 actividades concluidas.',
        conclusions: 'Cumplimiento superior a la meta del 85%.',
        strategicDecisionsAndDirectives: 'Formular el Plan de Trabajo 2026 con énfasis en modernización de cubiertas.',
        responsibleName: 'Líder SST',
        dueDate: '2026-01-20'
      },
      {
        id: 3,
        topicTitle: 'Evaluación de los recursos asignados e idoneidad del personal',
        analysisSummary: 'Ejecución financiera de $135.000.000 COP con 100% de dedicación del personal con licencia.',
        conclusions: 'Los recursos asignados permitieron alcanzar todos los estándares exigidos.',
        strategicDecisionsAndDirectives: 'Incrementar el presupuesto 2026 en un 10% ($148.500.000 COP) para monitoreos higiénicos adicionales.',
        assignedBudgetAction: '$148.500.000 COP aprobados para vigencia 2026',
        responsibleName: 'Gerencia General / Directora Financiera',
        dueDate: '2026-01-10'
      },
      {
        id: 4,
        topicTitle: 'Resultados del proceso de auditoría interna de cumplimiento',
        analysisSummary: 'Puntaje de 96.2% emitido por auditor externo independiente con 1 No Conformidad Menor derivada a ACPM.',
        conclusions: 'Auditoría altamente satisfactoria con concepto favorable.',
        strategicDecisionsAndDirectives: 'Aprobar el informe final de auditoría y ordenar cierre de la ACPM de solventes.',
        responsibleName: 'Líder SST',
        dueDate: '2026-01-15'
      },
      {
        id: 5,
        topicTitle: 'Comportamiento de la accidentalidad y enfermedad laboral',
        analysisSummary: '2 accidentes de trabajo leves, 0 enfermedades laborales calificadas, tasa de 2.17 vs meta 2.5.',
        conclusions: 'Reducción del 32% en la tasa de accidentalidad comparado con el año anterior.',
        strategicDecisionsAndDirectives: 'Reforzar las pausas activas osteomusculares en personal de conducción y bodega.',
        responsibleName: 'Médico Laboral / Líder SST',
        dueDate: '2026-02-15'
      },
      {
        id: 6,
        topicTitle: 'Eficacia de las acciones preventivas, correctivas y de mejora (ACPM)',
        analysisSummary: '26 de 28 acciones verificadas como 100% eficaces tras 60 días de implementación.',
        conclusions: 'El proceso de análisis de causa raíz bajo espina de pescado ha demostrado solidez metodológica.',
        strategicDecisionsAndDirectives: 'Continuar con el seguimiento paritario mensual con el COPASST.',
        responsibleName: 'Presidente COPASST',
        dueDate: '2026-01-30'
      }
    ],
    overallSystemSuitability: 'CONVENIENTE_ADECUADO_Y_EFICAZ',
    budgetApprovedNextYearCop: 148500000,
    strategicDirectivesSummary: 'La Alta Dirección concluye que el Sistema de Gestión de Seguridad y Salud en el Trabajo es CONVENIENTE, ADECUADO Y EFICAZ para respaldar las operaciones logísticas y de transporte de la organización, protegiendo de manera integral la vida de los colaboradores y contratistas. Se aprueba la asignación de $148.500.000 COP para el año 2026.',
    digitalSignatures: {
      generalManager: {
        signed: true,
        date: '2025-12-16',
        hash: 'SHA256-RAD-GER-GOMEZ-991204-2025'
      },
      sstLeader: {
        signed: true,
        date: '2025-12-16',
        hash: 'SHA256-RAD-SST-MENDOZA-4512-2025'
      },
      copasstPresident: {
        signed: true,
        date: '2025-12-16',
        hash: 'SHA256-RAD-COP-RAMIREZ-7714-2025'
      }
    },
    copasstCommunicationDate: '2025-12-18',
    copasstCommunicationActRef: 'ACTA-COP-2025-12',
    archivedTo20YearsRepository: true,
    status: 'CUSTODIADA_EN_REPOSITORIO'
  }
];

/**
 * 4. Procedimiento Institucional Oficial de 18 Secciones (PR-SGSST-VER-001)
 */
export const initialVerificationProcedure: VerificationProcedure = {
  code: 'PR-SGSST-VER-001',
  title: 'Procedimiento Oficial para la Definición y Medición de Indicadores de Estructura, Proceso y Resultado, Auditoría Interna Anual y Revisión por la Alta Dirección',
  version: 'V001',
  approvalDate: '2026-01-20',
  sections: [
    {
      id: 1,
      title: '1. Objeto',
      content: 'Establecer la metodología sistemática para definir, calcular, analizar y divulgar las fichas técnicas de indicadores de estructura, proceso y resultado, planificar y ejecutar la auditoría interna anual de cumplimiento concertada con el COPASST y adelantar la revisión anual formal por parte de la Alta Dirección, garantizando la mejora continua y el cumplimiento del marco legal colombiano.',
      legalBasis: 'Decreto 1072 de 2015 Arts. 2.2.4.6.19 al 2.2.4.6.31 y Resolución 0312 de 2019 Estándares 6.1.1 al 6.1.5',
      isCustomized: false
    },
    {
      id: 2,
      title: '2. Alcance',
      content: 'Aplica a todos los procesos estratégicos, misionales, operativos y de apoyo de la organización en todas sus sedes y centros de trabajo, evaluando el desempeño del SG-SST sobre la totalidad de los trabajadores directos, personal en misión, contratistas y proveedores.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.28 y Art. 2.2.4.6.30',
      isCustomized: false
    },
    {
      id: 3,
      title: '3. Marco Legal y Normativo',
      content: 'Este procedimiento se fundamenta en el Decreto 1072 de 2015 Título 4 Capítulo 6 (Artículos 2.2.4.6.19 a 2.2.4.6.31 y Art. 2.2.4.6.13 de custodia a 20 años); Resolución 0312 de 2019 Estándares 6.1.1, 6.1.2, 6.1.3, 6.1.4 y 6.1.5 (Ciclo Verificar - 5.0% del SG-SST total); Norma ISO 19011:2018 (Directrices para la auditoría de los sistemas de gestión) y Norma ISO 45001:2018 Cláusulas 9.1, 9.2 y 9.3.',
      legalBasis: 'Decreto 1072/15, Res. 0312/19, ISO 19011:2018 e ISO 45001:2018',
      isCustomized: false
    },
    {
      id: 4,
      title: '4. Definiciones Técnicas',
      content: 'Se adoptan las definiciones normativas de: Indicador de Estructura, Indicador de Proceso, Indicador de Resultado, Auditoría de Cumplimiento, Criterio de Auditoría, Hallazgo de Auditoría (Conformidad, No Conformidad Mayor, No Conformidad Menor, Oportunidad de Mejora), Revisión por la Dirección, Eficacia, Eficiencia y Efectividad.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.2 y Norma ISO 19011',
      isCustomized: false
    },
    {
      id: 5,
      title: '5. Fichas Técnicas y Sistema de Indicadores del SG-SST',
      content: 'Todo indicador debe contar con su Ficha Técnica oficial que determine: nombre, definición, fórmula matemática, fuente de información, periodicidad de reporte, unidad de medida, meta cuantitativa, línea base histórica, responsable del cálculo y partes interesadas a quienes se divulga el resultado.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.19',
      isCustomized: false
    },
    {
      id: 6,
      title: '6. Indicadores de Estructura (Art. 2.2.4.6.20)',
      content: 'La organización mide de manera anual obligatoria los indicadores de estructura que constatan la disponibilidad de la política de SST, objetivos definidos, plan de trabajo anual firmado, responsabilidades asignadas, recursos presupuestales y humanos provistos, método de identificación de peligros GTC 45, funcionamiento del COPASST y plan de emergencias formulado.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.20 y Res. 0312 Estándar 6.1.1',
      isCustomized: false
    },
    {
      id: 7,
      title: '7. Indicadores de Proceso (Art. 2.2.4.6.21)',
      content: 'Se evalúan periódicamente los indicadores de proceso: ejecución del plan de trabajo anual, cobertura del programa de capacitación, intervención de peligros y riesgos priorizados, realización de evaluaciones médicas ocupacionales, ejecución de inspecciones de seguridad paritarias y ejecución presupuestal.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.21 y Res. 0312 Estándar 6.1.2',
      isCustomized: false
    },
    {
      id: 8,
      title: '8. Indicadores de Resultado (Art. 2.2.4.6.22)',
      content: 'Se miden cuantitativamente los indicadores de resultado: cumplimiento de los objetivos de SST, eficacia demostrada de las acciones preventivas y correctivas ACPM, tasa de accidentalidad laboral (AT), severidad de accidentes de trabajo (días perdidos), tasa de enfermedad laboral (EL) y análisis de ausentismo médico.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.22 y Res. 0312 Estándar 6.1.3',
      isCustomized: false
    },
    {
      id: 9,
      title: '9. Planeación y Concertación del Programa de Auditoría con el COPASST',
      content: 'El empleador planifica como mínimo una (1) auditoría interna de cumplimiento al año, concertando previamente el programa, fechas, alcance y criterios con el Comité Paritario de Seguridad y Salud en el Trabajo (COPASST), dejando constancia formal en acta paritaria firmada.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.29 y Res. 0312 Estándar 6.1.4',
      isCustomized: false
    },
    {
      id: 10,
      title: '10. Competencia, Idoneidad e Independencia del Equipo Auditor',
      content: 'La auditoría debe ser adelantada por profesionales idóneos con formación en auditoría interna bajo ISO 19011 y licencia vigente de SST. Se garantiza el principio ético de independencia y objetividad: ningún auditor puede auditar sus propias actividades ni su propio proceso.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.29 Parágrafo',
      isCustomized: false
    },
    {
      id: 11,
      title: '11. Alcance Obligatorio de los 14 Aspectos de Auditoría (Art. 2.2.4.6.30)',
      content: 'La auditoría interna abarca sin excepción los 14 aspectos previstos en el Artículo 2.2.4.6.30: política, indicadores, participación de trabajadores, rendición de cuentas, mecanismos de comunicación, planificación, gestión del cambio, adquisiciones y contratistas, supervisión, investigaciones de ATEL, vigilancia epidemiológica, revisión directiva previa, controles operacionales y cumplimiento normativo legal.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.30',
      isCustomized: false
    },
    {
      id: 12,
      title: '12. Metodología de Ejecución, Muestreo y Redacción de Hallazgos',
      content: 'La auditoría se desarrolla mediante entrevistas, muestreo documental representativo e inspecciones in-situ, clasificando los hallazgos en: Conforme, Oportunidad de Mejora, No Conformidad Menor o No Conformidad Mayor sustentados en evidencia objetiva y requisito legal infringido.',
      legalBasis: 'Norma ISO 19011:2018 Cláusulas 6.4 y 6.5',
      isCustomized: false
    },
    {
      id: 13,
      title: '13. Emisión del Informe de Auditoría y Socialización al COPASST',
      content: 'El auditor líder emite un informe técnico de auditoría suscrito dentro de los 10 días siguientes a la visita, el cual se entrega a la Gerencia General y se socializa obligatoriamente en sesión formal ante el COPASST, derivando todos los hallazgos a la Matriz Central de ACPM.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.29 y Res. 0312 Estándar 6.1.4',
      isCustomized: false
    },
    {
      id: 14,
      title: '14. Convocatoria y Metodología de la Revisión por la Alta Dirección',
      content: 'La Alta Dirección, encabezada por el Representante Legal, realiza por lo menos una (1) vez al año la sesión formal de revisión del SG-SST con participación del Líder de SST y el Presidente del COPASST, evaluando la conveniencia, adecuación y eficacia continua del sistema.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.31 y Res. 0312 Estándar 6.1.5',
      isCustomized: false
    },
    {
      id: 15,
      title: '15. Análisis de las 22 Entradas Legales de la Revisión por la Dirección',
      content: 'La sesión examina detalladamente las 22 entradas obligatorias del Artículo 2.2.4.6.31: políticas y objetivos, resultados de auditorías e inspecciones, accidentalidad y ausentismo, efectividad de los controles, recursos financieros, recomendaciones del COPASST, cambios normativos e informes de rendición de cuentas.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.31 Numerales 1 al 22',
      isCustomized: false
    },
    {
      id: 16,
      title: '16. Decisiones Estratégicas y Asignación de Recursos Futuros',
      content: 'La Alta Dirección emite sus conclusiones formales sobre la idoneidad del SG-SST, define directrices estratégicas de mejora, asigna el presupuesto oficial para la vigencia fiscal siguiente y aprueba los planes de mejoramiento derivados.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.31 Parágrafo 1',
      isCustomized: false
    },
    {
      id: 17,
      title: '17. Comunicación de Conclusiones al COPASST y Partes Interesadas',
      content: 'Las conclusiones, compromisos y decisiones adoptadas en la revisión gerencial se comunican formalmente por escrito al COPASST y al Líder del SG-SST para su incorporación inmediata en el Plan de Trabajo Anual del año siguiente.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.31 Parágrafo 2',
      isCustomized: false
    },
    {
      id: 18,
      title: '18. Conservación y Custodia Documental a 20 Años',
      content: 'Conforme al Artículo 2.2.4.6.13 del Decreto 1072 de 2015, las fichas técnicas históricas de indicadores, los informes de auditorías internas anuales firmados con sus planes de acción y las actas completas de revisión por la alta dirección deben custodiarse y conservarse de forma legible e inalterable por un lapso mínimo de veinte (20) años en el Repositorio Documental Central.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numerales 1 y 2',
      isCustomized: false
    }
  ],
  digitalSignatures: {
    employer: {
      name: 'Dr. Roberto José Gómez Morales',
      role: 'Representante Legal / Gerente General',
      signed: true,
      date: '2026-01-20',
      signatureHash: 'SHA256-REP-GOMEZ-991204-VER-2026'
    },
    sstLeader: {
      name: 'Ing. Carlos Mendoza Vélez',
      role: 'Líder del SG-SST',
      license: 'Licencia SST No. 4512-VALLE (Vigencia 2028)',
      signed: true,
      date: '2026-01-20',
      signatureHash: 'SHA256-SST-MENDOZA-4512-VER-2026'
    },
    copasstPresident: {
      name: 'Marcela Rincón Ortiz',
      role: 'Presidente del COPASST',
      signed: true,
      date: '2026-01-20',
      signatureHash: 'SHA256-COP-RAMIREZ-771402-VER-2026'
    }
  },
  archivedTo20YearsRepository: true,
  repositoryRecordId: 'REC-VER-2026-001'
};
