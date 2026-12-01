// ============================================================================
// Datos Iniciales y Mock Data para Política del SG-SST y Objetivos
// Conforme al Decreto 1072 de 2015 y Resolución 0312 de 2019
// ============================================================================

import {
  SstPolicyDocument,
  SstPolicyCommitment,
  SstObjectiveItem,
  AdditionalOrganizationalPolicy
} from '@/types/policy-objectives';

export const ADDITIONAL_POLICY_TEMPLATES: Omit<AdditionalOrganizationalPolicy, 'id' | 'issuedDate' | 'signedByLegalRep' | 'signedAt'>[] = [
  {
    code: 'POL-SPA-01',
    title: 'Política de Prevención de Consumo de Alcohol, Tabaco y Sustancias Psicoactivas',
    category: 'Prevención Alcohol y SPA',
    introduction: 'En nuestra organización, la Alta Dirección reconoce que el bienestar físico, mental y social de los trabajadores es fundamental para el desempeño seguro de las actividades laborales. Por ello, establece la presente directriz orientada a prevenir los riesgos asociados al consumo de alcohol, tabaco y sustancias psicoactivas.',
    scope: 'Esta política aplica a todos los centros de trabajo de la compañía, sedes operativas, vehículos propios o contratados, trabajadores directos, contratistas, subcontratistas y visitantes sin excepción.',
    declaration: 'La organización promueve estilos de vida y de trabajo saludables, prohibiendo el ingreso, posesión, distribución, venta o consumo de bebidas alcohólicas, tabaco y sustancias psicoactivas durante la jornada laboral.',
    commitments: [
      {
        id: 'spa-comp-01',
        code: 'COMP-SPA-01',
        title: 'Prohibición de Consumo, Porte y Distribución en el Trabajo',
        description: 'Prohibir presentarse a laborar bajo el efecto de bebidas alcohólicas o sustancias psicoactivas no prescritas, así como su consumo, posesión, distribución o venta dentro de las instalaciones o vehículos de la organización.',
        isMandatoryLegal: true,
        legalArticle: 'Código Sustantivo del Trabajo Art. 60 Numeral 2 y Resolución 1075 de 1992',
        isActive: true
      },
      {
        id: 'spa-comp-02',
        code: 'COMP-SPA-02',
        title: 'Ambientes 100% Libres de Humo de Tabaco y Aerosoles',
        description: 'Garantizar espacios laborales cerrados y áreas comunes completamente libres de humo de tabaco, cigarrillos electrónicos y vapeadores para proteger la salud respiratoria de todos los colaboradores.',
        isMandatoryLegal: true,
        legalArticle: 'Ley 1335 de 2009 y Circular 038 de 2010',
        isActive: true
      },
      {
        id: 'spa-comp-03',
        code: 'COMP-SPA-03',
        title: 'Promoción, Sensibilización y Estilo de Vida Saludable',
        description: 'Desarrollar campañas periódicas de capacitación, sensibilización y promoción de hábitos de vida saludables para prevenir la farmacodependencia, el alcoholismo y el tabaquismo.',
        isMandatoryLegal: false,
        legalArticle: 'Resolución 1075 de 1992 y Decreto 1072 de 2015',
        isActive: true
      }
    ],
    closingStatement: 'Para el cumplimiento de esta Política, la Gerencia General destinará los recursos necesarios para las campañas de prevención y control. La presente Política será socializada con el COPASST / Vigía, divulgada a todos los niveles de la organización y revisada anualmente.',
    legalReference: 'RESOLUCIÓN 1075 DE 1992 • CIRCULAR 038 DE 2010 • LEY 1335 DE 2009',
    version: '01',
    isActive: true
  },
  {
    code: 'POL-CONV-01',
    title: 'Política de Prevención del Acoso Laboral y Promoción de la Sana Convivencia',
    category: 'Convivencia Laboral',
    introduction: 'En nuestra organización, la Gerencia General se compromete a promover un entorno de trabajo armónico, basado en el respeto mutuo, la dignidad humana, la equidad y el buen trato entre todos los niveles jerárquicos y operativos.',
    scope: 'Esta política aplica a todos los trabajadores directos, directivos, líderes de proceso, contratistas y partes interesadas en todos los centros de trabajo.',
    declaration: 'La organización declara cero tolerancia frente a cualquier conducta de acoso laboral, maltrato, persecución, discriminación o desprotección laboral.',
    commitments: [
      {
        id: 'conv-comp-01',
        code: 'COMP-CONV-01',
        title: 'Prevención del Acoso Laboral y Cero Tolerancia',
        description: 'Prevenir, corregir y rechazar toda conducta persistente y demostrable de acoso laboral en cualquiera de sus modalidades (maltrato, persecución, discriminación, entorpecimiento, inequidad o desprotección laboral).',
        isMandatoryLegal: true,
        legalArticle: 'Ley 1010 de 2006 Art. 2 y Art. 9',
        isActive: true
      },
      {
        id: 'conv-comp-02',
        code: 'COMP-CONV-02',
        title: 'Fortalecimiento del Comité de Convivencia Laboral',
        description: 'Garantizar el funcionamiento autónomo, confidencial y efectivo del Comité de Convivencia Laboral como instancia preventiva y conciliatoria para la resolución oportuna de conflictos.',
        isMandatoryLegal: true,
        legalArticle: 'Resolución 3461 de 2025 del Ministerio del Trabajo',
        isActive: true
      },
      {
        id: 'conv-comp-03',
        code: 'COMP-CONV-03',
        title: 'Intervención de Factores de Riesgo Psicosocial',
        description: 'Implementar acciones de promoción del clima organizacional positivo, comunicación asertiva y liderazgo respetuoso dentro del programa de vigilancia epidemiológica psicosocial.',
        isMandatoryLegal: false,
        legalArticle: 'Resolución 2646 de 2008 y Resolución 2764 de 2022',
        isActive: true
      }
    ],
    closingStatement: 'Para el cumplimiento de esta Política, la Gerencia General garantiza los recursos, tiempos y confidencialidad requeridos por el Comité de Convivencia Laboral, divulgando la presente directriz a todos los colaboradores.',
    legalReference: 'LEY 1010 DE 2006 • RESOLUCIÓN 3461 DE 2025 • RESOLUCIÓN 2764 DE 2022',
    version: '01',
    isActive: true
  },
  {
    code: 'POL-PESV-01',
    title: 'Política de Seguridad Vial',
    category: 'Seguridad Vial',
    introduction: 'En nuestra organización, la Alta Dirección asume el compromiso de preservar la vida e integridad de todos los actores viales mediante la implementación de prácticas seguras de movilidad y prevención de siniestros de tránsito.',
    scope: 'Aplica a todos los trabajadores, conductores propios o contratistas que utilicen vehículos automotores o no automotores para desplazamientos laborales o in-itinere.',
    declaration: 'La organización establece lineamientos obligatorios de conducción segura, mantenimiento preventivo y cumplimiento estricto de las normas de tránsito.',
    commitments: [
      {
        id: 'pesv-comp-01',
        code: 'COMP-PESV-01',
        title: 'Cumplimiento del Código Nacional de Tránsito y Límites de Velocidad',
        description: 'Cumplir rigurosamente la normatividad de tránsito vigente, respetando los límites de velocidad establecidos, las señales viales y el uso obligatorio del cinturón de seguridad y elementos de protección personal.',
        isMandatoryLegal: true,
        legalArticle: 'Ley 769 de 2002, Ley 1503 de 2011 y Resolución 40595 de 2022',
        isActive: true
      },
      {
        id: 'pesv-comp-02',
        code: 'COMP-PESV-02',
        title: 'Inspección Preoperacional y Mantenimiento Preventivo',
        description: 'Asegurar el óptimo estado técnico-mecánico de los vehículos mediante inspecciones preoperacionales diarias y el cumplimiento del cronograma de mantenimiento preventivo y correctivo.',
        isMandatoryLegal: true,
        legalArticle: 'Resolución 40595 de 2022 Fase 1 y Fase 2',
        isActive: true
      },
      {
        id: 'pesv-comp-03',
        code: 'COMP-PESV-03',
        title: 'Prevención de la Fatiga y Cero Distracciones al Conducir',
        description: 'Prohibir el uso de dispositivos móviles o pantallas mientras se conduce y controlar las jornadas de conducción para prevenir microsueños y fatiga.',
        isMandatoryLegal: false,
        legalArticle: 'Resolución 40595 de 2022 Paso 18 y Paso 19',
        isActive: true
      }
    ],
    closingStatement: 'Para el cumplimiento de esta Política de Seguridad Vial, la Gerencia General destinará los recursos humanos, técnicos y financieros necesarios y promoverá la mejora continua de los hábitos de movilidad segura.',
    legalReference: 'LEY 1503 DE 2011 • DECRETO 1252 DE 2021 • RESOLUCIÓN 40595 DE 2022',
    version: '01',
    isActive: true
  },
  {
    code: 'POL-DESC-01',
    title: 'Política de Desconexión Laboral',
    category: 'Desconexión Laboral',
    introduction: 'En nuestra organización, la Gerencia General reconoce la importancia de conciliar la vida personal, familiar y laboral de sus colaboradores, garantizando el goce efectivo del tiempo libre y los periodos de descanso legalmente establecidos.',
    scope: 'Aplica a todos los trabajadores y servidores de la organización en todas las modalidades de trabajo (presencial, trabajo en casa, teletrabajo o trabajo remoto).',
    declaration: 'La organización garantiza el derecho de todos los colaboradores a no tener contacto con herramientas o requerimientos laborales fuera de la jornada ordinaria de trabajo.',
    commitments: [
      {
        id: 'desc-comp-01',
        code: 'COMP-DESC-01',
        title: 'Respeto de la Jornada Laboral, Descansos, Licencias y Vacaciones',
        description: 'Abstenerse de formular órdenes, requerimientos o comunicaciones laborales por fuera del horario de trabajo, durante fines de semana, días festivos, permisos, incapacidades o vacaciones, salvo situaciones de fuerza mayor.',
        isMandatoryLegal: true,
        legalArticle: 'Ley 2191 de 2022 Art. 3 y Art. 4',
        isActive: true
      },
      {
        id: 'desc-comp-02',
        code: 'COMP-DESC-02',
        title: 'Mecanismos de Prevención y Atención de Inobservancias',
        description: 'Habilitar canales internos a través de Talento Humano y el Comité de Convivencia Laboral para tramitar cualquier inquietud o vulneración del derecho a la desconexión laboral.',
        isMandatoryLegal: true,
        legalArticle: 'Ley 2191 de 2022 Art. 5',
        isActive: true
      }
    ],
    closingStatement: 'La Gerencia General velará por el cumplimiento efectivo de esta Política en todos los niveles de liderazgo y supervisión, divulgándola a todos los trabajadores de la organización.',
    legalReference: 'LEY 2191 DE 2022 • RESOLUCIÓN 2764 DE 2022 • DECRETO 1072 DE 2015',
    version: '01',
    isActive: true
  },
  {
    code: 'POL-AMB-01',
    title: 'Política de Gestión Ambiental y Uso Eficiente de Recursos',
    category: 'Ambiental',
    introduction: 'En nuestra organización, la Gerencia General asume el compromiso de desarrollar sus operaciones de manera sostenible y armónica con el medio ambiente, previniendo la contaminación y mitigando los impactos ambientales.',
    scope: 'Aplica a todas las sedes operativas, administrativas, procesos, trabajadores directos, proveedores y contratistas de la organización.',
    declaration: 'La organización promueve el uso eficiente de los recursos naturales, la gestión integral de residuos y el cumplimiento de la legislación ambiental aplicable.',
    commitments: [
      {
        id: 'amb-comp-01',
        code: 'COMP-AMB-01',
        title: 'Uso Eficiente de Agua, Energía e Insumos',
        description: 'Implementar buenas prácticas operativas y administrativas para optimizar el consumo de energía eléctrica, agua potable y papel en todos los centros de trabajo.',
        isMandatoryLegal: true,
        legalArticle: 'Decreto 1076 de 2015 e ISO 14001:2015',
        isActive: true
      },
      {
        id: 'amb-comp-02',
        code: 'COMP-AMB-02',
        title: 'Separación en la Fuente y Gestión Integral de Residuos',
        description: 'Garantizar la adecuada clasificación, almacenamiento y disposición final de los residuos aprovechables, no aprovechables y peligrosos conforme al código nacional de colores.',
        isMandatoryLegal: true,
        legalArticle: 'Resolución 2184 de 2019 y Decreto 1076 de 2015',
        isActive: true
      }
    ],
    closingStatement: 'Para el cumplimiento de esta Política Ambiental, la Gerencia General asignará los recursos necesarios y fomentará la cultura ambiental en todos los colaboradores y partes interesadas.',
    legalReference: 'DECRETO 1076 DE 2015 • RESOLUCIÓN 2184 DE 2019 • ISO 14001:2015',
    version: '01',
    isActive: true
  }
];

export const INITIAL_POLICY_COMMITMENTS: SstPolicyCommitment[] = [
  {
    id: 'comp-01',
    code: 'COMP-01',
    title: 'Identificación y Control de Peligros y Riesgos',
    description: 'Identificar los peligros, evaluar y valorar los riesgos y establecer los respectivos controles en todos los centros de trabajo y procesos operativos, priorizando la eliminación y sustitución.',
    isMandatoryLegal: true,
    legalArticle: 'Decreto 1072 de 2015 Art. 2.2.4.6.6 Numeral 1',
    isActive: true
  },
  {
    id: 'comp-02',
    code: 'COMP-02',
    title: 'Protección de los Trabajadores y Mejora Continua',
    description: 'Proteger la seguridad y salud de todos los trabajadores mediante la mejora continua del Sistema de Gestión de la Seguridad y Salud en el Trabajo (SG-SST) y el fomento del bienestar integral.',
    isMandatoryLegal: true,
    legalArticle: 'Decreto 1072 de 2015 Art. 2.2.4.6.6 Numeral 2',
    isActive: true
  },
  {
    id: 'comp-03',
    code: 'COMP-03',
    title: 'Cumplimiento de la Normatividad Legal Vigente',
    description: 'Cumplir con la normatividad nacional vigente aplicable en materia de riesgos laborales, estándares mínimos de la Resolución 0312 de 2019 y demás directrices que la organización suscriba.',
    isMandatoryLegal: true,
    legalArticle: 'Decreto 1072 de 2015 Art. 2.2.4.6.6 Numeral 3',
    isActive: true
  },
  {
    id: 'comp-04',
    code: 'COMP-04',
    title: 'Prevención de Consumo de Alcohol, Tabaco y Sustancias Psicoactivas',
    description: 'Promover estilos de vida y de trabajo saludables prohibiendo el porte, consumo o permanencia bajo los efectos de alcohol, tabaco o sustancias psicoactivas durante la jornada laboral.',
    isMandatoryLegal: false,
    legalArticle: 'Resolución 1075 de 1992 y Circular 038 de 2010',
    isActive: true
  },
  {
    id: 'comp-05',
    code: 'COMP-05',
    title: 'Articulación con Seguridad Vial, Convivencia y Medio Ambiente',
    description: 'Articular la gestión de seguridad y salud con el Plan Estratégico de Seguridad Vial (PESV), la prevención del acoso laboral (Res. 3461 de 2025 / Ley 1010 de 2006) y la sostenibilidad ambiental.',
    isMandatoryLegal: false,
    legalArticle: 'Resolución 40595 de 2022 y Resolución 3461 de 2025',
    isActive: true
  }
];

export const INITIAL_SST_POLICY: SstPolicyDocument = {
  id: 'pol-sst-01',
  version: '01',
  status: 'BORRADOR',
  companyName: 'Mi Empresa',
  nit: '',
  economicActivity: 'Actividades empresariales y de servicios',
  workCentersDescription: 'Sede Principal',
  introduction: 'En nuestra organización, la Gerencia General reconoce que el recurso humano constituye el activo más valioso. Por ello, asume el liderazgo y el compromiso formal de proporcionar condiciones de trabajo seguras y saludables para prevenir lesiones, accidentes y deterioro de la salud en el trabajo.',
  scope: 'Esta política aplica a todos los centros de trabajo de la compañía, sedes operativas, trabajadores directos, contratistas y visitantes sin excepción.',
  commitments: INITIAL_POLICY_COMMITMENTS,
  closingStatement: 'Para el cumplimiento de esta Política, la Gerencia General se compromete a destinar los recursos financieros, humanos, técnicos y físicos necesarios. Así mismo, la presente Política será comunicada formalmente al COPASST / Vigía, divulgada a todos los trabajadores y estará disponible para las partes interesadas.',
  issuedDate: '2026-01-15',
  lastRevisionDate: '2026-01-15',
  nextRevisionDeadline: '2027-01-15',
  signedByLegalRep: false,
  legalRepName: 'Representante Legal',
  legalRepDoc: '',
  signedAt: '',
  leaderSstName: 'Responsable SST',
  leaderSstLicense: '',
  leaderSstEndorsed: false,
  socializedWithCopasst: false,
  socializedWithWorkers: false,
  revisionHistory: [
    {
      id: 'rev-01',
      revisionNumber: '01',
      revisionDate: '2026-01-15',
      reviewedBy: 'Gerencia General & Responsable SST',
      role: 'Dirección & SST',
      changesSummary: 'Emisión de la política del SG-SST conforme al Decreto 1072 de 2015.',
      status: 'ACTUALIZADA_CON_CAMBIOS'
    }
  ],
  additionalPolicies: [
    {
      ...ADDITIONAL_POLICY_TEMPLATES[0],
      id: 'pol-add-spa-01',
      code: 'PO-SGSST-GEN-002',
      issuedDate: '2026-01-15',
      signedByLegalRep: false,
      signedAt: ''
    }
  ]
};

export const INITIAL_SST_OBJECTIVES: SstObjectiveItem[] = [
  {
    id: 'obj-01',
    code: 'OBJ-01',
    name: 'Reducir la tasa de accidentalidad',
    description: 'Disminuir la ocurrencia de accidentes de trabajo en las operaciones de carga, transporte y bodega.',
    targetDescription: 'Reducir en un 20% la tasa de accidentalidad con respecto al año anterior.',
    policyCommitmentId: 'comp-01',
    policyCommitmentTitle: 'Identificación y Control de Peligros y Riesgos (COMP-01)',
    responsible: 'Líder SG-SST',
    period: '2026',
    baseline: 'Tasa IF 3.8 accidentes por 100 trabajadores en 2025',
    targetValue: 2.0,
    targetUnit: '% Reducción',
    targetDeadline: '2026-12-31',
    targetCriteria: 'SUPERAR_VALOR',
    frequency: 'TRIMESTRAL',
    status: 'EN_AVANCE',
    observations: 'Disminución continua de la accidentalidad con controles preventivos en bodega y ruta.',
    indicators: [
      {
        id: 'ind-01',
        name: 'Índice de Frecuencia de Accidentes de Trabajo (IF)',
        type: 'RESULTADO',
        formula: '(No. Accidentes en el periodo / Horas Hombre Trabajadas) * 240.000',
        target: '<= 2.0',
        currentResult: '1.45'
      },
      {
        id: 'ind-02',
        name: 'Índice de Severidad de Accidentes de Trabajo (IS)',
        type: 'RESULTADO',
        formula: '(No. Días perdidos y cargados / Horas Hombre Trabajadas) * 240.000',
        target: '<= 15 días',
        currentResult: '6.2 días'
      }
    ],
    relatedPrograms: [
      'Matriz GTC 45 de Peligros',
      'Inspecciones Preoperacionales de Vehículos',
      'COPASST - Investigación de Incidentes'
    ],
    followUps: [
      {
        id: 'fu-01-01',
        periodEvaluated: 'Q1 2026 (Ene - Mar)',
        evaluatedAt: '2026-04-02',
        actualValue: 1.45,
        targetExpected: 2.0,
        progressPercentage: 85,
        calculatedStatus: 'EN_AVANCE',
        observations: 'Durante el primer trimestre se registraron incidentes menores sin días de incapacidad.',
        evidenceTitle: 'Informe Estadístico de Siniestralidad ARL Q1 2026',
        responsibleName: 'Líder SG-SST'
      }
    ],
    deviations: [],
    sourceModule: {
      moduleKey: 'ATEL',
      moduleName: 'Módulo ATEL & Estadísticas (Estándar 3.2.1)',
      metricName: 'Tasa de Accidentalidad Consolidada (IF) & Cero Fatalidades',
      autoFed: true,
      lastSyncValue: 1.45,
      syncNote: 'Sincronizado en tiempo real desde el registro e investigación de incidentes laborales.'
    },
    createdAt: '2026-01-16',
    updatedAt: '2026-04-02'
  },
  {
    id: 'obj-02',
    code: 'OBJ-02',
    name: 'Prevenir enfermedades laborales',
    description: 'Disminuir la aparición de enfermedades laborales relacionadas con factores de riesgo ergonómico.',
    targetDescription: 'Mantener en 0 los casos nuevos de enfermedades laborales.',
    policyCommitmentId: 'comp-02',
    policyCommitmentTitle: 'Protección de los Trabajadores y Mejora Continua (COMP-02)',
    responsible: 'Área de Talento Humano',
    period: '2026',
    baseline: '0 casos calificados en 2025',
    targetValue: 0,
    targetUnit: 'Casos',
    targetDeadline: '2026-12-31',
    targetCriteria: 'MANTENER_DEBAJO',
    frequency: 'SEMESTRAL',
    status: 'CUMPLIDO',
    observations: 'Cero casos nuevos de enfermedades laborales reportados en las jornadas médicas ocupacionales.',
    indicators: [
      {
        id: 'ind-03',
        name: 'Tasa de Incidencia de Enfermedad Laboral',
        type: 'RESULTADO',
        formula: '(No. Casos nuevos de EL en el año / Promedio de trabajadores) * 100.000',
        target: '0 casos',
        currentResult: '0'
      }
    ],
    relatedPrograms: [
      'Sistema de Vigilancia Epidemiológica Osteomuscular',
      'Exámenes Médicos Ocupacionales Periódicos',
      'Pausas Activas y Ergonomía'
    ],
    followUps: [
      {
        id: 'fu-02-01',
        periodEvaluated: 'Q1 2026 (Ene - Mar)',
        evaluatedAt: '2026-03-31',
        actualValue: 0,
        targetExpected: 0,
        progressPercentage: 100,
        calculatedStatus: 'CUMPLIDO',
        observations: 'Conceptos de aptitud médica radicados sin diagnósticos de patologías laborales.',
        evidenceTitle: 'Informe Epidemiológico Ocupacional Q1',
        responsibleName: 'Área de Talento Humano'
      }
    ],
    deviations: [],
    sourceModule: {
      moduleKey: 'HEALTH',
      moduleName: 'Gestión de la Salud y Medicina Laboral (Estándar 3.1.1)',
      metricName: 'Incidencia de Enfermedades Laborales',
      autoFed: true,
      lastSyncValue: 0,
      syncNote: 'Alimentado desde los exámenes periódicos y diagnósticos de salud ocupacional.'
    },
    createdAt: '2026-01-16',
    updatedAt: '2026-03-31'
  },
  {
    id: 'obj-03',
    code: 'OBJ-03',
    name: 'Fortalecer la cultura de autocuidado',
    description: 'Incrementar la participación de los trabajadores en actividades de promoción y prevención.',
    targetDescription: 'Lograr una participación mínima del 90% en las actividades programadas.',
    policyCommitmentId: 'comp-04',
    policyCommitmentTitle: 'Prevención de Consumo de Alcohol, Tabaco y Sustancias (COMP-04)',
    responsible: 'Comité de Convivencia',
    period: '2026',
    baseline: '78% de participación en 2025',
    targetValue: 90.0,
    targetUnit: '% Participación',
    targetDeadline: '2026-12-31',
    targetCriteria: 'SUPERAR_VALOR',
    frequency: 'TRIMESTRAL',
    status: 'EN_PROCESO',
    observations: 'Talleres de autocuidado y convivencia ejecutados con alta acogida.',
    indicators: [
      {
        id: 'ind-04',
        name: 'Porcentaje de Participación en Actividades de Prevención',
        type: 'PROCESO',
        formula: '(Trabajadores participantes / Total convocados) * 100',
        target: '>= 90%',
        currentResult: '88.5%'
      }
    ],
    relatedPrograms: [
      'Plan Anual de Capacitación y Sensibilización',
      'Comité de Convivencia Laboral',
      'Jornadas de Bienestar y Salud Mental'
    ],
    followUps: [
      {
        id: 'fu-03-01',
        periodEvaluated: 'Q1 2026',
        evaluatedAt: '2026-03-25',
        actualValue: 88.5,
        targetExpected: 90.0,
        progressPercentage: 98,
        calculatedStatus: 'EN_PROCESO',
        observations: 'Jornadas de sensibilización en sedes operativas en curso.',
        evidenceTitle: 'Planillas de Asistencia a Talleres de Autocuidado',
        responsibleName: 'Comité de Convivencia'
      }
    ],
    deviations: [],
    sourceModule: {
      moduleKey: 'TRAINING',
      moduleName: 'Módulo de Capacitación y Cultura Preventiva (Estándar 1.2.1)',
      metricName: 'Participación en Jornadas de Promoción y Prevención',
      autoFed: true,
      lastSyncValue: 88.5,
      syncNote: 'Alimentado desde planillas de participación y actividades del CCL.'
    },
    createdAt: '2026-01-16',
    updatedAt: '2026-03-25'
  },
  {
    id: 'obj-04',
    code: 'OBJ-04',
    name: 'Mejorar la gestión de riesgos prioritarios',
    description: 'Implementar controles efectivos en los riesgos críticos identificados en la Matriz GTC 45.',
    targetDescription: 'Implementar el 100% de los controles programados para los riesgos críticos.',
    policyCommitmentId: 'comp-01',
    policyCommitmentTitle: 'Identificación y Control de Peligros y Riesgos (COMP-01)',
    responsible: 'Líder de Operaciones',
    period: '2026',
    baseline: '72% de controles implementados en 2025',
    targetValue: 100.0,
    targetUnit: '% Controles',
    targetDeadline: '2026-12-31',
    targetCriteria: 'SUPERAR_VALOR',
    frequency: 'TRIMESTRAL',
    status: 'EN_RIESGO',
    observations: 'Retrasos en la adquisición de guardas y sensores de proximidad para montacargas.',
    indicators: [
      {
        id: 'ind-05',
        name: 'Eficacia de Controles en Riesgos Críticos',
        type: 'PROCESO',
        formula: '(Controles implementados / Controles formulados) * 100',
        target: '100%',
        currentResult: '64.2%'
      }
    ],
    relatedPrograms: [
      'Matriz de Identificación de Peligros GTC 45',
      'Inspecciones de Seguridad en Áreas Críticas',
      'Plan de Acción Correctivo ACPM'
    ],
    followUps: [
      {
        id: 'fu-04-01',
        periodEvaluated: 'Q1 2026',
        evaluatedAt: '2026-04-05',
        actualValue: 64.2,
        targetExpected: 100.0,
        progressPercentage: 64,
        calculatedStatus: 'EN_RIESGO',
        observations: 'Controles de ingeniería en taller mecánico pendientes por entrega de repuestos.',
        evidenceTitle: 'Matriz GTC 45 y Seguimiento de Controles',
        responsibleName: 'Líder de Operaciones'
      }
    ],
    deviations: [],
    sourceModule: {
      moduleKey: 'MATRIX',
      moduleName: 'Matriz de Peligros y Riesgos GTC 45 (Estándar 4.1.1)',
      metricName: 'Implementación de Controles en Riesgos Críticos',
      autoFed: true,
      lastSyncValue: 64.2,
      syncNote: 'Alimentado desde la verificación de controles operacionales en matriz IPEVR.'
    },
    createdAt: '2026-01-16',
    updatedAt: '2026-04-05'
  },
  {
    id: 'obj-05',
    code: 'OBJ-05',
    name: 'Cumplir la normatividad en SST',
    description: 'Mantener el cumplimiento de los requisitos legales aplicables al SG-SST.',
    targetDescription: 'Cumplir el 100% de los requisitos legales identificados.',
    policyCommitmentId: 'comp-03',
    policyCommitmentTitle: 'Cumplimiento de la Normatividad Legal Vigente (COMP-03)',
    responsible: 'Líder SG-SST',
    period: '2026',
    baseline: '92.5% de cumplimiento en auditoría 2025',
    targetValue: 100.0,
    targetUnit: '% Cumplimiento',
    targetDeadline: '2026-12-31',
    targetCriteria: 'SUPERAR_VALOR',
    frequency: 'SEMESTRAL',
    status: 'SIN_INICIAR',
    observations: 'Auditoría legal programada para el segundo semestre de la vigencia.',
    indicators: [
      {
        id: 'ind-06',
        name: 'Cumplimiento de Requisitos Legales Aplicables',
        type: 'ESTRUCTURA',
        formula: '(Normas cumplidas / Total normas aplicables) * 100',
        target: '100%',
        currentResult: 'Pendiente'
      }
    ],
    relatedPrograms: [
      'Matriz de Requisitos Legales SST',
      'Auditoría Anual de Estándares Mínimos Res. 0312/2019'
    ],
    followUps: [],
    deviations: [],
    sourceModule: {
      moduleKey: 'LEGAL_MATRIX',
      moduleName: 'Matriz de Requisitos Legales (Estándar 2.7.1)',
      metricName: 'Porcentaje de Cumplimiento Normativo',
      autoFed: true,
      lastSyncValue: 97.4,
      syncNote: 'Calculado automáticamente sobre el total de normas vigentes evaluadas como conformes.'
    },
    createdAt: '2026-01-16',
    updatedAt: '2026-01-16'
  }
];
