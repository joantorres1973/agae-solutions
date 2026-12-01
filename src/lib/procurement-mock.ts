import {
  ProcurementContractorsState,
  ProcurementRequisition,
  EppHomologationItem,
  ChemicalProductEvaluation,
  ContractorCompany,
  HighRiskWorkPermit,
  ContractorPerformanceEvaluation,
  ProcurementProcedureSection,
  ThirdPartyType,
  ThirdPartyDynamicCriterion
} from '@/types/procurement';

export function buildDynamicCriteriaForThirdParty(params: {
  thirdPartyType: ThirdPartyType;
  entersFacilities: boolean;
  hasWorkersOnSite: boolean;
  performsHighRiskTasks: boolean;
  serviceCategory?: string;
  activityDescription?: string;
}): ThirdPartyDynamicCriterion[] {
  const criteria: ThirdPartyDynamicCriterion[] = [];
  const textContext = `${params.serviceCategory || ''} ${params.activityDescription || ''}`.toLowerCase();
  const involvesChemicals =
    textContext.includes('químic') ||
    textContext.includes('quimic') ||
    textContext.includes('aseo') ||
    textContext.includes('fumig') ||
    textContext.includes('pintur') ||
    textContext.includes('solvent') ||
    textContext.includes('desinfec') ||
    textContext.includes('refrigerant');

  // 1. Criterios para Proveedores de Bienes
  if (params.thirdPartyType === 'PROVEEDOR_BIENES') {
    criteria.push({
      id: 'crit-bienes-cert',
      category: 'SST_BIENES',
      requirement: 'Ficha técnica en español y certificado de conformidad / calidad del producto (normas NTC, ANSI, ISO, NIOSH o RETIE según aplique)',
      legalBasis: 'Dec. 1072/2015 Art. 2.2.4.6.27',
      compliance: 'CUMPLE',
      evidenceText: 'Fichas técnicas y sellos de certificación adjuntos',
      observations: 'Requisito esencial para adquisición de insumos, equipos o EPP.'
    });

    criteria.push({
      id: 'crit-bienes-garantia',
      category: 'CONDICIONES_SEGURIDAD',
      requirement: 'Condiciones seguras de empaque, rotulado, transporte, entrega y garantía por defectos de fabricación',
      legalBasis: 'Dec. 1072/2015 Art. 2.2.4.6.27',
      compliance: 'CUMPLE',
      evidenceText: 'Protocolo de despacho y recepción segura en almacén',
      observations: ''
    });

    if (involvesChemicals) {
      criteria.push({
        id: 'crit-bienes-fds',
        category: 'PELIGROS_CONTROLES',
        requirement: 'Ficha de Datos de Seguridad (FDS) vigente en español con las 16 secciones y etiquetado SGA (Decreto 1496 de 2018)',
        legalBasis: 'Dec. 1496/2018 y Ley 55 de 1993',
        compliance: 'CUMPLE',
        evidenceText: 'FDS de 16 secciones validada',
        observations: 'Aplica por suministro de productos químicos o de aseo.'
      });
    }
  }

  // 2. Criterios cuando es Proveedor de Servicios o Contratista, o cuando ingresa a instalaciones / tiene trabajadores
  if (
    params.thirdPartyType === 'PROVEEDOR_SERVICIOS' ||
    params.thirdPartyType === 'CONTRATISTA' ||
    params.entersFacilities ||
    params.hasWorkersOnSite
  ) {
    criteria.push({
      id: 'crit-sgsst-cert',
      category: 'SST_GENERAL',
      requirement: 'Certificado de evaluación de Estándares Mínimos del SG-SST (Res. 0312 de 2019) emitido por ARL o profesional con licencia SST vigente',
      legalBasis: 'Dec. 1072/2015 Art. 2.2.4.6.28 Num. 1 y Res. 0312/2019',
      compliance: 'CUMPLE',
      evidenceText: 'Certificación ARL Estándares Mínimos vigente',
      observations: ''
    });

    if (params.hasWorkersOnSite || params.entersFacilities) {
      criteria.push({
        id: 'crit-seg-social',
        category: 'SEGURIDAD_SOCIAL',
        requirement: 'Afiliación y pago vigente de Seguridad Social Integral (Planilla PILA: Salud EPS, Pensión AFP y ARL acorde al nivel de riesgo de la actividad)',
        legalBasis: 'Dec. 1072/2015 Art. 2.2.4.6.28 Num. 3 y Ley 1562/2012',
        compliance: 'CUMPLE',
        evidenceText: 'Planilla PILA pagada del mes en curso y certificados ARL',
        observations: ''
      });
    }

    criteria.push({
      id: 'crit-peligros-controles',
      category: 'PELIGROS_CONTROLES',
      requirement: 'Identificación de peligros, evaluación de riesgos y determinación de controles operacionales para el servicio o actividad contratada',
      legalBasis: 'Dec. 1072/2015 Art. 2.2.4.6.15 y Art. 2.2.4.6.28',
      compliance: 'CUMPLE',
      evidenceText: 'Matriz de peligros / análisis de riesgos de la actividad',
      observations: ''
    });

    criteria.push({
      id: 'crit-competencias-med',
      category: 'COMPETENCIAS',
      requirement: 'Competencias técnicas del personal, certificados de aptitud médica ocupacional vigentes y suministro de EPP acordes al riesgo',
      legalBasis: 'Res. 2346/2007 y Dec. 1072/2015 Art. 2.2.4.6.24',
      compliance: 'CUMPLE',
      evidenceText: 'Conceptos médicos de aptitud y registro de entrega de EPP',
      observations: ''
    });

    if (params.entersFacilities) {
      criteria.push({
        id: 'crit-induccion-condiciones',
        category: 'CONDICIONES_SEGURIDAD',
        requirement: 'Inducción SST, aceptación del Manual de Contratistas y compromiso de reporte inmediato de incidentes/accidentes de trabajo',
        legalBasis: 'Dec. 1072/2015 Art. 2.2.4.6.28 Num. 4, 5 y 6',
        compliance: 'CUMPLE',
        evidenceText: 'Acta firmada de Manual de Contratistas e inducción SST',
        observations: ''
      });
    }

    if (involvesChemicals) {
      criteria.push({
        id: 'crit-serv-quimicos',
        category: 'PELIGROS_CONTROLES',
        requirement: 'Fichas de Datos de Seguridad (FDS - SGA) de sustancias químicas empleadas en el servicio y protocolo de manejo de derrames',
        legalBasis: 'Dec. 1496 de 2018',
        compliance: 'CUMPLE',
        evidenceText: 'FDS de productos utilizados durante el servicio',
        observations: ''
      });
    }
  }

  // 3. Criterios exclusivos para Actividades de Alto Riesgo
  if (params.performsHighRiskTasks) {
    criteria.push({
      id: 'crit-alto-riesgo-cert',
      category: 'ALTO_RIESGO',
      requirement: 'Certificados de competencia vigentes para Tareas de Alto Riesgo (Alturas Res. 4272/2021, Espacios Confinados Res. 0491/2020, CONTE/RETIE o Caliente) y aptitud médica específica',
      legalBasis: 'Res. 4272 de 2021 / Res. 0491 de 2020 / RETIE',
      compliance: 'CUMPLE',
      evidenceText: 'Certificados de reentrenamiento en alturas / confinados / CONTE vigentes',
      observations: 'Exigible únicamente a terceros que ejecutan tareas críticas de alto riesgo.'
    });

    criteria.push({
      id: 'crit-alto-riesgo-pts',
      category: 'ALTO_RIESGO',
      requirement: 'Análisis de Trabajo Seguro (ATS), Permiso de Trabajo Seguro (PTS), equipos certificados anticaídas/bloqueo LOTO y Plan de Rescate Operativo',
      legalBasis: 'Dec. 1072/2015 Art. 2.2.4.6.28 y Res. 4272/2021',
      compliance: 'CUMPLE',
      evidenceText: 'Formato ATS/PTS, hojas de vida de equipos críticos y plan de rescate',
      observations: ''
    });
  }

  return criteria;
}

export const initialProcurementRequisitions: ProcurementRequisition[] = [
  {
    id: 'req-001',
    consecutive: 'REQ-SST-2026-001',
    title: 'Lote de Arnés Dieléctrico de 4 Puntos y Eslingas de Doble Terminal con Absorbedor',
    category: 'EPP',
    requestDate: '2026-03-02',
    department: 'Mantenimiento e Infraestructura',
    requestedBy: 'Ing. Carlos H. Murillo (Jefe Mantenimiento)',
    quantity: '6 arneses y 6 eslingas',
    priority: 'ALTA',
    responsibleSst: 'Marcela Rincón Ortiz (Responsable SG-SST)',
    requestStatus: 'ENTREGADO',
    deliveryDate: '2026-03-12',
    deliveryNotes: 'Entregado completo en almacén e inspeccionado por SST. Números de serie y certificados ANSI Z359.11 verificados.',
    generalObservations: 'Solicitud enviada por correo del líder de Mantenimiento; ticket remitido a Compras el 02/03/2026.',
    supplierProposed: '3M Colombia / MSA Safety Solutions',
    estimatedBudget: 4850000,
    description: 'Reposición programada de equipos para trabajo en alturas según plan de mantenimiento preventivo y de inspección anual de sistemas anticaídas.',
    sstTechnicalRequirements: [
      'Certificación bajo norma ANSI/ASSE Z359.11-2021 y Resolución 4272 de 2021.',
      'Herrajes con recubrimiento no conductor (dieléctrico 9 kV) para protección ante arco eléctrico.',
      'Indicador de impacto visible y etiqueta de trazabilidad protegida con fecha de fabricación 2026.',
      'Ficha técnica y manual en español con certificado de conformidad del fabricante.'
    ],
    requiresSafetyDataSheet: false,
    requiresEppHomologation: true,
    requiresMachineGuardsCheck: false,
    requiresNoiseVibrationCheck: false,
    requiresSpecialTraining: true,
    sstConcept: 'APROBADO',
    sstEvaluatorName: 'Marcela Rincón Ortiz',
    sstEvaluatorLicense: 'SST-Lic-2022-8491 Valle',
    sstEvaluationDate: '2026-03-04',
    sstConceptObservations: 'Los equipos cumplen a cabalidad con la ficha técnica homologada HOM-EPP-004 y Res. 4272/21.',
    physicalVerificationStatus: 'CONFORME',
    physicalVerificationDate: '2026-03-12',
    physicalVerificationNotes: 'Recibidos 6 arneses y 6 eslingas. Verificados números de serie, etiquetas intactas y certificados vigentes.'
  },
  {
    id: 'req-002',
    consecutive: 'REQ-SST-2026-002',
    title: 'Desengrasante Industrial Biodegradable y Kit de Control de Derrames Químicos',
    category: 'SUSTANCIAS_QUIMICAS',
    requestDate: '2026-03-10',
    department: 'Operaciones y Taller Central',
    requestedBy: 'Luis Fernando Orozco (Supervisor de Planta)',
    quantity: '5 garrafas x 20L + 2 Kits de derrames',
    priority: 'MEDIA',
    responsibleSst: 'Marcela Rincón Ortiz (Responsable SG-SST)',
    requestStatus: 'ENTREGADO',
    deliveryDate: '2026-03-18',
    deliveryNotes: 'Envases rotulados conforme al SGA y FDS de 16 secciones ubicadas en estante de seguridad.',
    generalObservations: 'Ticket PDF enviado a Compras y gestionado oportunamente.',
    supplierProposed: 'Químicos y Solventes Industriales del Valle S.A.S.',
    estimatedBudget: 2150000,
    description: 'Suministro de desengrasante biodegradable de alta rigidez dieléctrica y kit ambiental/SST de contención para taller.',
    sstTechnicalRequirements: [
      'Ficha de Datos de Seguridad (FDS) en español con las 16 secciones del Sistema Globalmente Armonizado (SGA Dec. 1496/18).',
      'Etiquetado en envases conforme a la norma SGA con pictogramas legibles y consejos de prudencia.',
      'Punto de inflamación superior a 62 °C (no inflamable a temperatura ambiente de trabajo).',
      'Compatibilidad con guantes de nitrilo y ausencia de solventes halogenados o benceno.'
    ],
    requiresSafetyDataSheet: true,
    requiresEppHomologation: false,
    requiresMachineGuardsCheck: false,
    requiresNoiseVibrationCheck: false,
    requiresSpecialTraining: true,
    sstConcept: 'APROBADO',
    sstEvaluatorName: 'Marcela Rincón Ortiz',
    sstEvaluatorLicense: 'SST-Lic-2022-8491 Valle',
    sstEvaluationDate: '2026-03-11',
    sstConceptObservations: 'FDS revisada y validada en las 16 secciones. Se actualizó la Matriz de Sustancias Químicas.',
    physicalVerificationStatus: 'CONFORME',
    physicalVerificationDate: '2026-03-18',
    physicalVerificationNotes: 'Envases rotulados conforme al SGA. Hojas de seguridad impresas y ubicadas en el punto de uso.'
  },
  {
    id: 'req-003',
    consecutive: 'REQ-SST-2026-003',
    title: 'Guarda de Protección Acrílica y Sistema de Extracción de Partículas para Sierra de Banco',
    category: 'MAQUINARIA_EQUIPOS',
    requestDate: '2026-03-22',
    department: 'Mantenimiento General',
    requestedBy: 'Carlos Murillo (Líder de Área)',
    quantity: '1 unidad completa con colector',
    priority: 'ALTA',
    responsibleSst: 'Marcela Rincón Ortiz (Responsable SG-SST)',
    requestStatus: 'EN_GESTION',
    generalObservations: 'Ticket PDF enviado al área de Compras. En proceso de adquisición e instalación técnica por el proveedor.',
    supplierProposed: 'Maquinaria y Herramientas Industriales S.A.',
    estimatedBudget: 8900000,
    description: 'Adecuación de seguridad mecánica y control en la fuente de material particulado y riesgo mecánico en taller.',
    sstTechnicalRequirements: [
      'Guarda de protección fija autoajustable sobre el disco de corte y cuchilla divisoria antiretroceso.',
      'Pulsador de parada de emergencia tipo hongo accesible y microswitch de bloqueo en compuertas.',
      'Sistema de aspiración y colector de virutas para control de polvo respirable.',
      'Nivel de emisión sonora certificado inferior a 82 dBA en carga vacía.',
      'Manual de operación y mantenimiento en español.'
    ],
    requiresSafetyDataSheet: false,
    requiresEppHomologation: false,
    requiresMachineGuardsCheck: true,
    requiresNoiseVibrationCheck: true,
    requiresSpecialTraining: true,
    sstConcept: 'APROBADO_CONDICIONADO',
    sstEvaluatorName: 'Marcela Rincón Ortiz',
    sstEvaluatorLicense: 'SST-Lic-2022-8491 Valle',
    sstEvaluationDate: '2026-03-24',
    sstConceptObservations: 'En gestión con Compras; requiere capacitación al operador al momento de la entrega.',
    physicalVerificationStatus: 'PENDIENTE',
    physicalVerificationDate: undefined,
    physicalVerificationNotes: 'Pendiente entrega e inspección técnica pre-operacional conjunta con COPASST.'
  },
  {
    id: 'req-004',
    consecutive: 'REQ-SST-2026-004',
    title: 'Dotación de Calzado de Seguridad Dieléctrico con Puntera No Metálica (Composite)',
    category: 'EPP',
    requestDate: '2026-03-28',
    department: 'Operaciones y Logística',
    requestedBy: 'Jeimy Torres (Directora Administrativa)',
    quantity: '45 pares (tallas 37 a 43)',
    priority: 'MEDIA',
    responsibleSst: 'Marcela Rincón Ortiz (Responsable SG-SST)',
    requestStatus: 'SOLICITADO',
    generalObservations: 'Requisición registrada por SST a partir de solicitud por correo electrónico; lista para remitir ticket a Compras.',
    supplierProposed: 'Calzado Croydon Colombia / Calzado Robusta',
    estimatedBudget: 6200000,
    description: 'Dotación programada de calzado de seguridad dieléctrico para personal operativo y de mantenimiento.',
    sstTechnicalRequirements: [
      'Certificación bajo norma técnica colombiana NTC ISO 20345 / ASTM F2413.',
      'Puntera de composite con resistencia de impacto a 200 Joules y compresión de 15 kN.',
      'Suela de poliuretano doble densidad antideslizante con resistencia a hidrocarburos y dieléctrica a 18 kV.',
      'Plantilla anatómica antibacteriana y transpirable.'
    ],
    requiresSafetyDataSheet: false,
    requiresEppHomologation: true,
    requiresMachineGuardsCheck: false,
    requiresNoiseVibrationCheck: false,
    requiresSpecialTraining: false,
    sstConcept: 'APROBADO',
    sstEvaluatorName: 'Marcela Rincón Ortiz',
    sstEvaluatorLicense: 'SST-Lic-2022-8491 Valle',
    sstEvaluationDate: '2026-03-30',
    sstConceptObservations: 'Referencia homologada en Matriz HOM-EPP-005.',
    physicalVerificationStatus: 'PENDIENTE'
  },
  {
    id: 'req-005',
    consecutive: 'REQ-SST-2026-005',
    title: 'Lote de Lámparas Halógenas de Descarga de Alta Intensidad para Bodega',
    category: 'INFRAESTRUCTURA',
    requestDate: '2026-04-01',
    department: 'Almacén y Bodega',
    requestedBy: 'Andrés Felipe Morales (Jefe de Bodega)',
    quantity: '12 luminarias industriales',
    priority: 'BAJA',
    responsibleSst: 'Marcela Rincón Ortiz (Responsable SG-SST)',
    requestStatus: 'CANCELADO',
    generalObservations: 'Cancelada por recomendación técnica de SST: se sustituye por luminarias LED IP65 libres de vapor de mercurio y baja carga térmica.',
    supplierProposed: 'Iluminación y Eléctricos Express',
    estimatedBudget: 1800000,
    description: 'Cambio de luminarias en zona de pasillos de bodega de materiales para garantizar confort visual (300 Lux).',
    sstTechnicalRequirements: [
      'Cumplimiento con RETILAP (Reglamento Técnico de Iluminación y Alumbrado Público).',
      'Emisión térmica controlada y ausencia de mercurio vapor en caso de rotura.',
      'Eficiencia lumínica mínima para garantizar 300 Lux en pasillos según Resolución 2400 de 1979.'
    ],
    requiresSafetyDataSheet: false,
    requiresEppHomologation: false,
    requiresMachineGuardsCheck: false,
    requiresNoiseVibrationCheck: false,
    requiresSpecialTraining: false,
    sstConcept: 'RECHAZADO',
    sstEvaluatorName: 'Marcela Rincón Ortiz',
    sstEvaluatorLicense: 'SST-Lic-2022-8491 Valle',
    sstEvaluationDate: '2026-04-02',
    sstConceptObservations: 'Cancelado por riesgo térmico elevado y presencia de vapor de mercurio. Se reemplaza por paneles LED IP65.',
    physicalVerificationStatus: 'NO_CONFORME',
    physicalVerificationNotes: 'Solicitud reemplazada por especificación LED segura.'
  }
];

export const initialEppHomologations: EppHomologationItem[] = [
  {
    id: 'hom-001',
    code: 'HOM-EPP-001',
    eppName: 'Casco de Seguridad Industrial Tipo II Clase E Dieléctrico con Barbuquejo de 3 Puntos',
    protectionArea: 'CABEZA',
    technicalNorm: 'ANSI/ISEA Z89.1-2014 Tipo II Clase E / NTC 1523',
    technicalSpecs: 'Fabricado en polietileno de alta densidad (HDPE), resistencia dieléctrica hasta 20.000 V, suspensión tipo rachet de 4 apoyos, barbuquejo con mentonera no conductora.',
    approvedBrands: ['MSA V-Gard', '3M SecureFit H-700', 'Steelpro Mountain'],
    maximumLifespanMonths: 36,
    inspectionFrequency: 'DIARIA',
    hazardTarget: 'Impacto superior y lateral, caída de objetos, contacto eléctrico accidental.',
    status: 'HOMOLOGADO',
    lastReviewDate: '2026-01-15'
  },
  {
    id: 'hom-002',
    code: 'HOM-EPP-002',
    eppName: 'Gafas de Seguridad Anti-Empañantes con Protección UV y Resistencia de Alto Impacto',
    protectionArea: 'OJOS_ROSTRO',
    technicalNorm: 'ANSI Z87.1-2020 / EN 166',
    technicalSpecs: 'Lente de policarbonato ópticamente neutro con recubrimiento DX anti-ralladura y anti-empañante Scotchgard, patillas acolchadas ajustables, filtro UV 99.9%.',
    approvedBrands: ['3M Virtua Plus', 'UVEX Genesis', 'Honeywell A800'],
    maximumLifespanMonths: 12,
    inspectionFrequency: 'DIARIA',
    hazardTarget: 'Proyección de partículas a alta velocidad, salpicaduras leves, radiación UV.',
    status: 'HOMOLOGADO',
    lastReviewDate: '2026-01-15'
  },
  {
    id: 'hom-003',
    code: 'HOM-EPP-003',
    eppName: 'Protector Auditivo Tipo Copa para Casco NRR 27 dB',
    protectionArea: 'AUDITIVA',
    technicalNorm: 'ANSI S3.19-1974 / NTC 2272',
    technicalSpecs: 'Copas de ABS con almohadillas rellenas de espuma viscoelástica, brazos de acero inoxidable adaptables al slot del casco dieléctrico, reducción de ruido NRR 27 dB.',
    approvedBrands: ['3M Peltor Optime 105', 'Howard Leight Viking', 'Bilsom Thunder'],
    maximumLifespanMonths: 24,
    inspectionFrequency: 'SEMANAL',
    hazardTarget: 'Exposición a niveles de presión sonora continuos e intermitentes > 85 dBA.',
    status: 'HOMOLOGADO',
    lastReviewDate: '2026-01-20'
  },
  {
    id: 'hom-004',
    code: 'HOM-EPP-004',
    eppName: 'Arnés Multipropósito Estilo H de 4 Argollas Dieléctricas con Indicador de Caída',
    protectionArea: 'ALTURAS_ANTICAIDAS',
    technicalNorm: 'ANSI/ASSE Z359.11-2021 / Res. 4272 de 2021',
    technicalSpecs: 'Reatas en poliéster de 45 mm con resistencia a rotura de 5.000 lbf, argollas recubiertas con polímero dieléctrico de 9 kV, hebillas de conexión rápida en pecho y piernas, faja lumbar ergonómica.',
    approvedBrands: ['MSA Workman Dielectric', '3M DBI-SALA ExoFit', 'Armadura SafePro'],
    maximumLifespanMonths: 60,
    inspectionFrequency: 'DIARIA',
    hazardTarget: 'Caídas de distinto nivel en labores en alturas sobre 2.0 metros.',
    status: 'HOMOLOGADO',
    lastReviewDate: '2026-02-10'
  },
  {
    id: 'hom-005',
    code: 'HOM-EPP-005',
    eppName: 'Calzado de Seguridad Dieléctrico Tipo Bota con Puntera de Composite',
    protectionArea: 'PIES',
    technicalNorm: 'ASTM F2413-18 / NTC ISO 20345:2014',
    technicalSpecs: 'Cuero nobuck hidrofugado calibre 1.8-2.0 mm, puntera no metálica de policarbonato/fibra resistente a 200 J, suela en poliuretano bidensidad inyectada directamente, resistencia dieléctrica 18.000 V a 60 Hz.',
    approvedBrands: ['Croydon Ranger Dieléctrica', 'Robusta Arpon', 'Bata Industrials Bickz'],
    maximumLifespanMonths: 12,
    inspectionFrequency: 'MENSUAL',
    hazardTarget: 'Compresión e impacto por caída de objetos, choque eléctrico, resbalones.',
    status: 'HOMOLOGADO',
    lastReviewDate: '2026-02-15'
  }
];

export const initialChemicalEvaluations: ChemicalProductEvaluation[] = [
  {
    id: 'chem-001',
    commercialName: 'Solv-Clean Industrial 400',
    chemicalName: 'Hidrocarburos alifáticos y nafta desulfurada',
    casNumber: '64742-88-7',
    unNumber: 'UN 1268',
    ghsClassification: 'Líquidos inflamables Cat. 4, Toxicidad específica por aspiración Cat. 1, Irritación cutánea Cat. 2',
    hazardPictograms: ['INFLAMABLE', 'IRRITANTE', 'CARCINOGENO'],
    safetyDataSheetAvailable: true,
    sdsIssueDate: '2025-11-20',
    sdsVersion: '004 (SGA)',
    storageIncompatibilities: 'Incompatible con agentes oxidantes fuertes, ácidos minerales concentrados y fuentes de ignición directa.',
    requiredEpp: ['Guantes de Nitrilo 15 mil', 'Monogafas herméticas ANSI Z87.1', 'Respirador con cartucho para vapores orgánicos 3M 6001'],
    firstAidKeyMeasure: 'En caso de ingestión NO provocar el vómito debido al peligro de aspiración pulmonar. Trasladar a centro médico de inmediato.',
    status: 'AUTORIZADO'
  },
  {
    id: 'chem-002',
    commercialName: 'Hipoclorito de Sodio al 13% Grado Industrial',
    chemicalName: 'Hipoclorito de Sodio en solución acuosa',
    casNumber: '7681-52-9',
    unNumber: 'UN 1791',
    ghsClassification: 'Corrosivo para metales Cat. 1, Corrosión cutánea Cat. 1B, Lesiones oculares graves Cat. 1, Toxicidad acuática aguda Cat. 1',
    hazardPictograms: ['CORROSIVO', 'MEDIO_AMBIENTE'],
    safetyDataSheetAvailable: true,
    sdsIssueDate: '2025-08-14',
    sdsVersion: '003 (SGA)',
    storageIncompatibilities: 'Incompatible con ácidos (libera gas cloro tóxico gaseoso), amoniaco, peróxidos y metales pesados.',
    requiredEpp: ['Guantes de Neopreno o PVC de manga larga', 'Careta facial de policarbonato con gafas', 'Delantal impermeable de PVC', 'Botas de caucho caña alta'],
    firstAidKeyMeasure: 'Enjuagar ojos y piel inmediatamente con abundante agua corriente en ducha de emergencia mínimo por 15 minutos.',
    status: 'AUTORIZADO'
  },
  {
    id: 'chem-003',
    commercialName: 'Aceite Hidráulico Sintético ISO VG 68',
    chemicalName: 'Mezcla de aceites minerales altamente refinados y aditivos antidesgaste',
    casNumber: '64742-54-7',
    unNumber: 'No clasificado como mercancía peligrosa para transporte',
    ghsClassification: 'Toxicidad acuática crónica Cat. 3',
    hazardPictograms: ['MEDIO_AMBIENTE'],
    safetyDataSheetAvailable: true,
    sdsIssueDate: '2025-09-02',
    sdsVersion: '002 (SGA)',
    storageIncompatibilities: 'Oxidantes fuertes, fuego abierto.',
    requiredEpp: ['Guantes de nitrilo resistente a aceites', 'Gafas de seguridad', 'Calzado con suela antideslizante resistente a hidrocarburos'],
    firstAidKeyMeasure: 'Lavar la piel con agua y jabón neutro. En caso de inyección a alta presión acudir de urgencia a cirugía.',
    status: 'AUTORIZADO'
  }
];

export const initialContractorCompanies: ContractorCompany[] = [
  {
    id: 'ctr-001',
    nit: '900.542.118-4',
    companyName: 'Ingeniería Eléctrica y Redes del Valle S.A.S.',
    legalRepresentative: 'Ing. Rodrigo Mendoza Cifuentes',
    contactEmail: 'gerencia@ingelectricavalle.com.co',
    contactPhone: '+57 (602) 660-8420 / 315-7890123',
    serviceCategory: 'Mantenimiento Eléctrico y Subestaciones',
    activityDescription: 'Mantenimiento preventivo y correctivo de tableros eléctricos, transformadores, sistemas de puesta a tierra y redes de media tensión.',
    arlClass: 'CLASE_V',
    status: 'ACTIVO',
    inductionDelivered: true,
    manualDeliveredAndSigned: true,
    rcePolicyNumber: 'POL-SEGUROS-ESTADO-882190',
    rcePolicyExpiration: '2026-11-30',
    lastSstAuditScore: 94,
    lastAuditDate: '2026-02-18',
    observations: 'Excelente cumplimiento documental, personal con certificaciones CONALTE y curso de alturas avanzado vigente.',
    thirdPartyType: 'CONTRATISTA',
    entersFacilities: true,
    hasWorkersOnSite: true,
    performsHighRiskTasks: true,
    highRiskTypes: ['ENERGIA_PELIGROSA', 'ALTURAS'],
    evaluationResult: 'APROBADO',
    evaluationJustification: 'Cumple el 100% de los criterios aplicables a contratista con ingreso a planta y tareas de alto riesgo (Eléctrico RETIE / Alturas Res. 4272).',
    evaluatedBy: 'Marcela Rincón Ortiz (Responsable SG-SST)',
    evaluatedAt: '2026-02-18',
    nextReevaluationDate: '2026-08-18',
    dynamicCriteria: buildDynamicCriteriaForThirdParty({
      thirdPartyType: 'CONTRATISTA',
      entersFacilities: true,
      hasWorkersOnSite: true,
      performsHighRiskTasks: true,
      serviceCategory: 'Mantenimiento Eléctrico y Subestaciones',
      activityDescription: 'Mantenimiento preventivo y correctivo de tableros eléctricos y redes de media tensión.'
    }),
    documents: [
      { id: 'doc-c1-1', name: 'Certificado Estándares Mínimos SG-SST ARL SURA (96%)', type: 'CERTIFICADO_SGSST', issueDate: '2026-01-15', expirationDate: '2027-01-15', fileReference: 'Cert_ARL_SURA_IngElectrica_2026.pdf', verified: true },
      { id: 'doc-c1-2', name: 'Planilla PILA Seguridad Social Integral (Riesgo V)', type: 'PILA_SEGURIDAD_SOCIAL', issueDate: '2026-03-04', expirationDate: '2026-04-10', fileReference: 'PILA_Marzo2026_IngElectrica.pdf', verified: true },
      { id: 'doc-c1-3', name: 'Matrículas Profesionales CONTE y Certificados Alturas Res. 4272', type: 'COMPETENCIAS_ALTO_RIESGO', issueDate: '2025-09-14', expirationDate: '2026-09-14', fileReference: 'Cert_CONTE_Alturas_Cuadrilla.pdf', verified: true }
    ],
    commitments: [],
    approvalHistory: [
      {
        id: 'hist-c1-1',
        date: '2026-02-18',
        eventType: 'APROBACION',
        result: 'APROBADO',
        score: 94,
        evaluator: 'Marcela Rincón Ortiz',
        summary: 'Evaluación SST inicial y reevaluación semestral aprobada sin hallazgos críticos. Personal certificado en riesgo eléctrico y alturas.'
      }
    ],
    workers: [
      {
        id: 'c-wrk-001',
        fullName: 'Carlos Mario Mendoza Beltrán',
        documentType: 'CC',
        documentNumber: '14.892.411',
        jobTitle: 'Técnico Electricista Líder de Cuadrilla',
        epsName: 'Sanitas EPS',
        afpName: 'Porvenir',
        arlName: 'SURA Seguros de Vida S.A.',
        arlRiskLevel: 5,
        pilaVerificationStatus: 'VIGENTE',
        pilaLastPeriod: '2026-03',
        heightWorkCertified: true,
        heightCertExpiration: '2026-09-14',
        confinedSpaceCertified: false,
        medicalFitnessStatus: 'APTO',
        medicalExamExpirationDate: '2026-10-20',
        inductionDate: '2026-01-12'
      },
      {
        id: 'c-wrk-002',
        fullName: 'Jhonathan David Quintero Gómez',
        documentType: 'CC',
        documentNumber: '1.144.182.903',
        jobTitle: 'Auxiliar Técnico Electricista',
        epsName: 'Compensar EPS',
        afpName: 'Protección',
        arlName: 'SURA Seguros de Vida S.A.',
        arlRiskLevel: 5,
        pilaVerificationStatus: 'VIGENTE',
        pilaLastPeriod: '2026-03',
        heightWorkCertified: true,
        heightCertExpiration: '2026-11-05',
        confinedSpaceCertified: false,
        medicalFitnessStatus: 'APTO',
        medicalExamExpirationDate: '2026-11-15',
        inductionDate: '2026-01-12'
      }
    ]
  },
  {
    id: 'ctr-002',
    nit: '800.231.905-1',
    companyName: 'Servicios Integrales de Aseo y Cafetería Limpieza Total Ltda.',
    legalRepresentative: 'Gladys Elena Cárdenas Mora',
    contactEmail: 'operaciones@limpiezatotal.com.co',
    contactPhone: '+57 (602) 441-2980 / 310-4521190',
    serviceCategory: 'Servicios de Aseo y Cafetería',
    activityDescription: 'Servicio tercerizado de limpieza, desinfección de áreas comunes, oficinas y manejo de residuos sólidos ordinarios.',
    arlClass: 'CLASE_I',
    status: 'ACTIVO',
    inductionDelivered: true,
    manualDeliveredAndSigned: true,
    rcePolicyNumber: 'POL-SURAMERICANA-441098',
    rcePolicyExpiration: '2026-08-15',
    lastSstAuditScore: 88,
    lastAuditDate: '2026-01-25',
    observations: 'Planilla PILA al día. No realiza tareas de alto riesgo; aplica control de productos de aseo (SGA) y ergonomía.',
    thirdPartyType: 'PROVEEDOR_SERVICIOS',
    entersFacilities: true,
    hasWorkersOnSite: true,
    performsHighRiskTasks: false,
    highRiskTypes: [],
    evaluationResult: 'APROBADO',
    evaluationJustification: 'Cumple requisitos de seguridad social, inducción SST y manejo seguro de insumos de limpieza biodegradables (SGA). No aplican requisitos de alto riesgo.',
    evaluatedBy: 'Marcela Rincón Ortiz (Responsable SG-SST)',
    evaluatedAt: '2026-01-25',
    nextReevaluationDate: '2026-07-25',
    dynamicCriteria: buildDynamicCriteriaForThirdParty({
      thirdPartyType: 'PROVEEDOR_SERVICIOS',
      entersFacilities: true,
      hasWorkersOnSite: true,
      performsHighRiskTasks: false,
      serviceCategory: 'Servicios de Aseo y Cafetería',
      activityDescription: 'Servicio tercerizado de limpieza y desinfección de áreas comunes.'
    }),
    documents: [
      { id: 'doc-c2-1', name: 'Certificado ARL Positiva Estándares Mínimos SG-SST', type: 'CERTIFICADO_SGSST', issueDate: '2026-01-10', expirationDate: '2027-01-10', fileReference: 'ARL_Positiva_LimpiezaTotal.pdf', verified: true },
      { id: 'doc-c2-2', name: 'Fichas de Datos de Seguridad (FDS) Insumos de Aseo', type: 'FDS_QUIMICOS', issueDate: '2025-11-01', expirationDate: '2026-11-01', fileReference: 'Carpeta_FDS_Aseo_SGA.pdf', verified: true }
    ],
    commitments: [
      {
        id: 'com-c2-1',
        description: 'Reforzar charla de pausas activas y rotulado secundario de envases atomizadores de desinfección.',
        responsible: 'Gladys Elena Cárdenas Mora',
        dueDate: '2026-04-20',
        status: 'EN_PROCESO'
      }
    ],
    approvalHistory: [
      {
        id: 'hist-c2-1',
        date: '2026-01-25',
        eventType: 'APROBACION',
        result: 'APROBADO',
        score: 88,
        evaluator: 'Marcela Rincón Ortiz',
        summary: 'Proveedor de servicios aprobado para operación continua en instalaciones.'
      }
    ],
    workers: [
      {
        id: 'c-wrk-003',
        fullName: 'Mariana Restrepo Morales',
        documentType: 'CC',
        documentNumber: '38.871.204',
        jobTitle: 'Operaria de Limpieza y Cafetería',
        epsName: 'Nueva EPS',
        afpName: 'Colpensiones',
        arlName: 'Positiva Compañía de Seguros',
        arlRiskLevel: 1,
        pilaVerificationStatus: 'VIGENTE',
        pilaLastPeriod: '2026-03',
        heightWorkCertified: false,
        confinedSpaceCertified: false,
        medicalFitnessStatus: 'APTO',
        medicalExamExpirationDate: '2026-07-28',
        inductionDate: '2026-01-08'
      },
      {
        id: 'c-wrk-004',
        fullName: 'Sandra Patricia Perea Moreno',
        documentType: 'CC',
        documentNumber: '66.912.440',
        jobTitle: 'Operaria de Limpieza de Áreas Comunes',
        epsName: 'Coosalud EPS',
        afpName: 'Porvenir',
        arlName: 'Positiva Compañía de Seguros',
        arlRiskLevel: 1,
        pilaVerificationStatus: 'VIGENTE',
        pilaLastPeriod: '2026-03',
        heightWorkCertified: false,
        confinedSpaceCertified: false,
        medicalFitnessStatus: 'APTO',
        medicalExamExpirationDate: '2026-08-10',
        inductionDate: '2026-01-08'
      }
    ]
  },
  {
    id: 'ctr-003',
    nit: '901.129.447-9',
    companyName: 'Construcciones y Montajes Civiles de Occidente S.A.S.',
    legalRepresentative: 'Arq. Mauricio Tascón Velásquez',
    contactEmail: 'proyectos@montajesoccidente.com',
    contactPhone: '+57 (602) 554-1290 / 318-6320914',
    serviceCategory: 'Obras Civiles y Adecuaciones Locativas',
    activityDescription: 'Reparación de cubiertas, albañilería, pintura en fachadas, adecuación de pisos y estructuras metálicas.',
    arlClass: 'CLASE_V',
    status: 'EN_EVALUACION',
    inductionDelivered: true,
    manualDeliveredAndSigned: true,
    rcePolicyNumber: 'POL-AXA-COLPATRIA-1092834',
    rcePolicyExpiration: '2026-05-20',
    lastSstAuditScore: 78,
    lastAuditDate: '2026-03-15',
    observations: 'Aprobado con restricciones: El ayudante Brayan Castillo tiene el certificado de alturas vencido y solo puede realizar labores a nivel de piso hasta presentar reentrenamiento.',
    thirdPartyType: 'CONTRATISTA',
    entersFacilities: true,
    hasWorkersOnSite: true,
    performsHighRiskTasks: true,
    highRiskTypes: ['ALTURAS', 'TRABAJO_EN_CALIENTE'],
    evaluationResult: 'APROBADO_CON_RESTRICCIONES',
    evaluationJustification: 'Se autoriza únicamente para labores a nivel de piso y con el oficial certificado Alexander Morales en cubierta. Restricción de ascenso para ayudante hasta renovar curso Res. 4272/2021.',
    evaluatedBy: 'Marcela Rincón Ortiz (Responsable SG-SST)',
    evaluatedAt: '2026-03-15',
    nextReevaluationDate: '2026-06-15',
    dynamicCriteria: buildDynamicCriteriaForThirdParty({
      thirdPartyType: 'CONTRATISTA',
      entersFacilities: true,
      hasWorkersOnSite: true,
      performsHighRiskTasks: true,
      serviceCategory: 'Obras Civiles y Adecuaciones Locativas',
      activityDescription: 'Reparación de cubiertas, albañilería y pintura en fachadas.'
    }).map(c =>
      c.id === 'crit-alto-riesgo-cert'
        ? {
          ...c,
          compliance: 'NO_CUMPLE',
          observations: '1 de los 2 trabajadores presenta curso de reentrenamiento en alturas vencido (restringido de subir a cubierta).'
        }
        : c
    ),
    documents: [
      { id: 'doc-c3-1', name: 'Certificado SG-SST ARL Bolívar (82%)', type: 'CERTIFICADO_SGSST', issueDate: '2026-01-20', expirationDate: '2027-01-20', fileReference: 'ARL_Bolivar_MontajesOccidente.pdf', verified: true },
      { id: 'doc-c3-2', name: 'Póliza RCE Contratistas AXA Colpatria', type: 'POLIZA_RCE', issueDate: '2025-05-20', expirationDate: '2026-05-20', fileReference: 'Poliza_AXA_1092834.pdf', verified: true },
      { id: 'doc-c3-3', name: 'Certificado Reentrenamiento Alturas - Brayan Castillo', type: 'CERTIFICADO_ALTURAS', issueDate: '2025-02-15', expirationDate: '2026-02-15', fileReference: 'Alturas_BrayanCastillo_Vencido.pdf', verified: false }
    ],
    commitments: [
      {
        id: 'com-c3-1',
        description: 'Radicar certificado vigente de reentrenamiento en Trabajo en Alturas (Res. 4272/2021) del trabajador Brayan Castillo y formato de inspección pre-uso de arneses.',
        responsible: 'Arq. Mauricio Tascón Velásquez',
        dueDate: '2026-04-15',
        status: 'PENDIENTE',
        associatedAcpmId: 'acpm-ctr-003-2026'
      }
    ],
    approvalHistory: [
      {
        id: 'hist-c3-1',
        date: '2026-03-15',
        eventType: 'RESTRICCION',
        result: 'APROBADO_CON_RESTRICCIONES',
        score: 78,
        evaluator: 'Marcela Rincón Ortiz',
        summary: 'Aprobado con restricciones operativas por certificado de alturas vencido de un ayudante e incidente menor sin lesión.'
      }
    ],
    workers: [
      {
        id: 'c-wrk-005',
        fullName: 'Alexander Morales Ospina',
        documentType: 'CC',
        documentNumber: '94.512.809',
        jobTitle: 'Oficial de Obra Civil y Alturas',
        epsName: 'Sanitas EPS',
        afpName: 'Protección',
        arlName: 'Seguros Bolívar S.A.',
        arlRiskLevel: 5,
        pilaVerificationStatus: 'VIGENTE',
        pilaLastPeriod: '2026-03',
        heightWorkCertified: true,
        heightCertExpiration: '2026-08-30',
        confinedSpaceCertified: false,
        medicalFitnessStatus: 'APTO',
        medicalExamExpirationDate: '2026-08-15',
        inductionDate: '2026-02-01'
      },
      {
        id: 'c-wrk-006',
        fullName: 'Brayan Steven Castillo Riascos',
        documentType: 'CC',
        documentNumber: '1.144.092.331',
        jobTitle: 'Ayudante de Construcción',
        epsName: 'Emssanar EPS',
        afpName: 'Porvenir',
        arlName: 'Seguros Bolívar S.A.',
        arlRiskLevel: 5,
        pilaVerificationStatus: 'VIGENTE',
        pilaLastPeriod: '2026-03',
        heightWorkCertified: false, // Vencido
        heightCertExpiration: '2026-02-15',
        confinedSpaceCertified: false,
        medicalFitnessStatus: 'APTO_CON_RESTRICCIONES',
        medicalExamExpirationDate: '2026-05-10',
        inductionDate: '2026-02-01'
      }
    ]
  },
  {
    id: 'ctr-004',
    nit: '900.871.302-3',
    companyName: 'Mantenimiento Técnico de Climatización y Aires S.A.S.',
    legalRepresentative: 'Ing. Fabio Nelson Echeverry',
    contactEmail: 'servicio@climatizaciontotal.com',
    contactPhone: '+57 (602) 339-4411 / 312-8874102',
    serviceCategory: 'Mantenimiento HVAC y Cuartos Fríos',
    activityDescription: 'Mantenimiento de sistemas de aire acondicionado central, minisplit y cámaras de refrigeración.',
    arlClass: 'CLASE_III',
    status: 'ACTIVO',
    inductionDelivered: true,
    manualDeliveredAndSigned: true,
    rcePolicyNumber: 'POL-ALLIANZ-309182',
    rcePolicyExpiration: '2026-10-10',
    lastSstAuditScore: 92,
    lastAuditDate: '2026-02-10',
    observations: 'Proveedor de servicios especializados con certificación en manejo seguro de gases refrigerantes ecológicos R-410A y R-32.',
    thirdPartyType: 'PROVEEDOR_SERVICIOS',
    entersFacilities: true,
    hasWorkersOnSite: true,
    performsHighRiskTasks: true,
    highRiskTypes: ['ALTURAS', 'ESPACIOS_CONFINADOS'],
    evaluationResult: 'APROBADO',
    evaluationJustification: 'Cumple criterios de seguridad social, competencias técnicas HVAC, FDS de gases refrigerantes y certificados de alturas/espacios confinados.',
    evaluatedBy: 'Marcela Rincón Ortiz (Responsable SG-SST)',
    evaluatedAt: '2026-02-10',
    nextReevaluationDate: '2026-08-10',
    dynamicCriteria: buildDynamicCriteriaForThirdParty({
      thirdPartyType: 'PROVEEDOR_SERVICIOS',
      entersFacilities: true,
      hasWorkersOnSite: true,
      performsHighRiskTasks: true,
      serviceCategory: 'Mantenimiento HVAC y Cuartos Fríos',
      activityDescription: 'Mantenimiento de sistemas de aire acondicionado y gases refrigerantes.'
    }),
    documents: [
      { id: 'doc-c4-1', name: 'Certificado Estándares Mínimos ARL SURA (92%)', type: 'CERTIFICADO_SGSST', issueDate: '2026-01-18', expirationDate: '2027-01-18', fileReference: 'ARL_SURA_Climatizacion.pdf', verified: true },
      { id: 'doc-c4-2', name: 'Certificado Alturas y Espacios Confinados - Técnico HVAC', type: 'COMPETENCIAS_ALTO_RIESGO', issueDate: '2025-10-18', expirationDate: '2026-10-18', fileReference: 'Cert_Alturas_Confinados_Edilberto.pdf', verified: true }
    ],
    commitments: [],
    approvalHistory: [
      {
        id: 'hist-c4-1',
        date: '2026-02-10',
        eventType: 'APROBACION',
        result: 'APROBADO',
        score: 92,
        evaluator: 'Marcela Rincón Ortiz',
        summary: 'Evaluación SST aprobada satisfactoriamente.'
      }
    ],
    workers: [
      {
        id: 'c-wrk-007',
        fullName: 'Edilberto Rentería Palacios',
        documentType: 'CC',
        documentNumber: '16.782.904',
        jobTitle: 'Técnico Especialista en Climatización',
        epsName: 'Sura EPS',
        afpName: 'Protección',
        arlName: 'SURA Seguros de Vida S.A.',
        arlRiskLevel: 3,
        pilaVerificationStatus: 'VIGENTE',
        pilaLastPeriod: '2026-03',
        heightWorkCertified: true,
        heightCertExpiration: '2026-10-18',
        confinedSpaceCertified: true,
        medicalFitnessStatus: 'APTO',
        medicalExamExpirationDate: '2026-09-30',
        inductionDate: '2026-01-15'
      }
    ]
  },
  {
    id: 'ctr-005',
    nit: '890.903.412-6',
    companyName: 'Suministros y Equipos de Protección Industrial S.A.S. (Distribuidor 3M / MSA)',
    legalRepresentative: 'Dra. Carolina Mejía Restrepo',
    contactEmail: 'ventascorporativas@suministrosepp.com.co',
    contactPhone: '+57 (601) 742-8890 / 316-5409981',
    serviceCategory: 'Suministro de EPP y Equipos de Seguridad Industrial',
    activityDescription: 'Comercialización y despacho de Elementos de Protección Personal (EPP) certificados, equipos anticaídas, señalización y kits de emergencia (entrega en recepción sin cuadrilla en planta).',
    arlClass: 'CLASE_I',
    status: 'ACTIVO',
    inductionDelivered: false,
    manualDeliveredAndSigned: false,
    rcePolicyNumber: 'No requerido (Proveedor de Bienes sin obra en sitio)',
    rcePolicyExpiration: '2027-01-01',
    lastSstAuditScore: 98,
    lastAuditDate: '2026-02-05',
    observations: 'Proveedor de bienes evaluado exclusivamente por fichas técnicas en español, sellos de certificación ANSI/NTC/NIOSH y garantías de calidad.',
    thirdPartyType: 'PROVEEDOR_BIENES',
    entersFacilities: false,
    hasWorkersOnSite: false,
    performsHighRiskTasks: false,
    highRiskTypes: [],
    evaluationResult: 'APROBADO',
    evaluationJustification: 'Aprobado como Proveedor de Bienes SST: presenta fichas técnicas en español, certificados de conformidad ANSI Z359.11 / Z87.1 / NTC ISO 20345 y trazabilidad de lote. No requiere planillas de cuadrilla ni permisos de trabajo.',
    evaluatedBy: 'Marcela Rincón Ortiz (Responsable SG-SST)',
    evaluatedAt: '2026-02-05',
    nextReevaluationDate: '2027-02-05',
    dynamicCriteria: buildDynamicCriteriaForThirdParty({
      thirdPartyType: 'PROVEEDOR_BIENES',
      entersFacilities: false,
      hasWorkersOnSite: false,
      performsHighRiskTasks: false,
      serviceCategory: 'Suministro de EPP y Equipos de Seguridad Industrial',
      activityDescription: 'Comercialización y despacho de Elementos de Protección Personal certificados.'
    }),
    documents: [
      { id: 'doc-c5-1', name: 'Certificados de Conformidad ANSI / NTC y Fichas Técnicas en Español', type: 'FICHA_TECNICA_CERTIFICADO', issueDate: '2026-01-10', expirationDate: '2027-01-10', fileReference: 'Dossier_Certificados_3M_MSA_2026.pdf', verified: true }
    ],
    commitments: [],
    approvalHistory: [
      {
        id: 'hist-c5-1',
        date: '2026-02-05',
        eventType: 'APROBACION',
        result: 'APROBADO',
        score: 98,
        evaluator: 'Marcela Rincón Ortiz',
        summary: 'Proveedor de bienes homologado por cumplimiento técnico de certificaciones de producto.'
      }
    ],
    workers: []
  }
];

export const initialHighRiskWorkPermits: HighRiskWorkPermit[] = [
  {
    id: 'pts-001',
    consecutive: 'PTS-ALT-2026-042',
    contractorId: 'ctr-003',
    contractorName: 'Construcciones y Montajes Civiles de Occidente S.A.S.',
    workType: 'ALTURAS',
    location: 'Sede Principal - Edificio Administrativo',
    exactArea: 'Cubierta superior y canoas de drenaje pluvial (Cota +8.5 metros)',
    startDate: '2026-04-06 08:00',
    endDate: '2026-04-06 17:00',
    executorWorkers: ['Alexander Morales Ospina (CC 94.512.809)'],
    safetyChecklist: [
      { item: 'Inspección de pre-uso de arnés, eslingas de restricción y absorbedores de impacto sin cortes ni deformaciones.', verified: true },
      { item: 'Puntos de anclaje certificados con resistencia mínima de 5.000 lbf verificados por coordinador de alturas.', verified: true },
      { item: 'Línea de vida horizontal de cable de acero tensionada correctamente.', verified: true },
      { item: 'Condiciones climáticas favorables (ausencia de lluvia, humedad excesiva o vientos > 30 km/h).', verified: true },
      { item: 'Delimitación y señalización perimetral de la zona de caída en nivel inferior con cinta y conos.', verified: true },
      { item: 'Casco con barbuquejo de 3 puntos asegurado y calzado con suela antideslizante.', verified: true },
      { item: 'Plan de rescate en alturas disponible con personal brigadista alertado.', verified: true }
    ],
    atmosphericTestDone: false,
    rescuePlanAvailable: true,
    sstSupervisorName: 'Marcela Rincón Ortiz (Coordinadora de Alturas)',
    status: 'VIGENTE'
  },
  {
    id: 'pts-002',
    consecutive: 'PTS-ELE-2026-043',
    contractorId: 'ctr-001',
    contractorName: 'Ingeniería Eléctrica y Redes del Valle S.A.S.',
    workType: 'ENERGIA_PELIGROSA',
    location: 'Subestación Eléctrica Principal - Cuarto de Transformadores',
    exactArea: 'Tablero General de Acometidas 13.2 kV a 440V',
    startDate: '2026-04-07 07:00',
    endDate: '2026-04-07 14:00',
    executorWorkers: ['Carlos Mario Mendoza Beltrán', 'Andrés Felipe Gómez Restrepo'],
    safetyChecklist: [
      { item: 'Aplicación estricta de las 5 Reglas de Oro RETIE: corte visible, bloqueo/etiquetado LOTO, verificación de ausencia de tensión, puesta a tierra y señalización.', verified: true },
      { item: 'Uso de candados de bloqueo y tarjetas de señalización LOTO personalizadas.', verified: true },
      { item: 'Detector de tensión acústico y luminoso calibrado y probado antes de su aplicación.', verified: true },
      { item: 'Guantes dieléctricos Clase 2 con protector de cuero y tapete aislante dieléctrico de 20 kV.', verified: true },
      { item: 'Pértiga telescópica de fibra de vidrio certificada para maniobras en media tensión.', verified: true },
      { item: 'Extintor de CO2 rodante ubicado en el acceso a la subestación.', verified: true }
    ],
    rescuePlanAvailable: true,
    sstSupervisorName: 'Marcela Rincón Ortiz / Carlos Murillo',
    status: 'VIGENTE'
  }
];

export const initialContractorEvaluations: ContractorPerformanceEvaluation[] = [
  {
    id: 'eval-001',
    consecutive: 'EVAL-CTR-2026-015',
    contractorId: 'ctr-001',
    contractorName: 'Ingeniería Eléctrica y Redes del Valle S.A.S.',
    evaluationDate: '2026-02-18',
    evaluatedPeriod: 'Segundo Semestre 2025 / Primer Bimestre 2026',
    evaluatorName: 'Marcela Rincón Ortiz',
    evaluatorRole: 'Responsable SG-SST',
    criteria: [
      { criteriaId: 'c-1', name: 'Afiliación y Pago Oportuno de PILA (100% de la cuadrilla en Clase V)', weight: 25, scoreAchieved: 100, notes: 'Planillas radicadas puntualmente los primeros 5 días hábiles del mes.' },
      { criteriaId: 'c-2', name: 'Dotación, Uso y Calidad de EPP Dieléctricos Homologados', weight: 20, scoreAchieved: 95, notes: 'Guantes y careta arc flash en perfecto estado y certificados.' },
      { criteriaId: 'c-3', name: 'Gestión y Cumplimiento de Permisos de Trabajo de Alto Riesgo LOTO', weight: 20, scoreAchieved: 90, notes: 'Cumplimiento cabal de las 5 reglas de oro RETIE en todas las intervenciones.' },
      { criteriaId: 'c-4', name: 'Índice de Accidentalidad e Incidentes (Cero accidentes reportados)', weight: 20, scoreAchieved: 100, notes: 'Cero accidentes de trabajo en el periodo evaluado.' },
      { criteriaId: 'c-5', name: 'Asistencia y Participación en Inducción y Reuniones de Coordinación SST', weight: 15, scoreAchieved: 85, notes: 'Asistencia regular; se recomienda mayor anticipación en envío de certificados de personal nuevo.' }
    ],
    totalScore: 94.25,
    rating: 'EXCELENTE',
    accidentsInPeriod: 0,
    recommendations: 'Mantener el excelente estándar de control operacional. Proveedor altamente recomendado para continuidad contractual.',
    requiresAcpm: false,
    nextEvaluationDate: '2026-08-18'
  },
  {
    id: 'eval-002',
    consecutive: 'EVAL-CTR-2026-016',
    contractorId: 'ctr-003',
    contractorName: 'Construcciones y Montajes Civiles de Occidente S.A.S.',
    evaluationDate: '2026-03-15',
    evaluatedPeriod: 'Primer Trimestre 2026',
    evaluatorName: 'Marcela Rincón Ortiz',
    evaluatorRole: 'Responsable SG-SST',
    criteria: [
      { criteriaId: 'c-1', name: 'Afiliación y Pago Oportuno de PILA (100% trabajadores en Riesgo V)', weight: 25, scoreAchieved: 90, notes: 'Planilla paga pero radicada tardíamente en dos ocasiones.' },
      { criteriaId: 'c-2', name: 'Dotación y Calidad de EPP Anticaídas y Cascos de Seguridad', weight: 20, scoreAchieved: 75, notes: 'Un operario presentó arnés con etiqueta ilegible y se ordenó su retiro inmediato.' },
      { criteriaId: 'c-3', name: 'Gestión y Diligenciamiento de Permisos de Trabajo en Alturas', weight: 20, scoreAchieved: 80, notes: 'Se detectó que pretendían iniciar labores antes de la firma del supervisor SST.' },
      { criteriaId: 'c-4', name: 'Índice de Accidentalidad e Incidentes', weight: 20, scoreAchieved: 85, notes: 'Un incidente sin lesión por caída de herramienta de mano en zona no señalizada.' },
      { criteriaId: 'c-5', name: 'Certificados de Alturas y Aptitud Médica Vigentes', weight: 15, scoreAchieved: 55, notes: 'Un ayudante tenía el curso de alturas vencido desde febrero y se suspendió su labor.' }
    ],
    totalScore: 78.25,
    rating: 'CONDICIONADO',
    accidentsInPeriod: 0,
    recommendations: 'Se condiciona el ingreso a la actualización inmediata del curso de alturas de todo el personal y a la presentación del plan de inspección diaria de EPP.',
    requiresAcpm: true,
    associatedAcpmId: 'acpm-ctr-003-2026',
    nextEvaluationDate: '2026-06-15'
  }
];

export const initialProcurementProcedureSections: ProcurementProcedureSection[] = [
  {
    id: 'proc-sec-01',
    numeral: '1. OBJETIVO',
    title: 'Objetivo General del Procedimiento',
    content: 'Establecer, documentar e implementar los lineamientos obligatorios para garantizar que en todas las adquisiciones de bienes, productos, materias primas, maquinarias, equipos y servicios, así como en la selección, contratación, seguimiento y evaluación de proveedores y contratistas, se identifiquen, evalúen e incorporen de manera sistemática los requisitos de Seguridad y Salud en el Trabajo (SST), asegurando el estricto cumplimiento del Decreto 1072 de 2015 (Artículos 2.2.4.6.27 y 2.2.4.6.28) y la Resolución 0312 de 2019 (Estándares 2.6.1 y 2.7.1).',
    defaultContent: 'Establecer, documentar e implementar los lineamientos obligatorios para garantizar que en todas las adquisiciones de bienes, productos, materias primas, maquinarias, equipos y servicios, así como en la selección, contratación, seguimiento y evaluación de proveedores y contratistas, se identifiquen, evalúen e incorporen de manera sistemática los requisitos de Seguridad y Salud en el Trabajo (SST), asegurando el estricto cumplimiento del Decreto 1072 de 2015 (Artículos 2.2.4.6.27 y 2.2.4.6.28) y la Resolución 0312 de 2019 (Estándares 2.6.1 y 2.7.1).',
    isEdited: false,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.27 y Art. 2.2.4.6.28; Res. 0312 de 2019 Estándares 2.6.1 y 2.7.1.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-02',
    numeral: '2. ALCANCE',
    title: 'Campo de Aplicación',
    content: 'Este procedimiento aplica a todas las áreas, sedes operativas, procesos de compra y contrataciones de AGAE SOLUTIONS S.A.S. Cubre la adquisición de Equipos de Protección Personal (EPP), maquinaria, herramientas, sustancias químicas, insumos de aseo y mantenimiento, infraestructura locativa, así como a todos los contratistas independientes, subcontratistas, proveedores y trabajadores en misión que desarrollen actividades en instalaciones de la empresa o bajo su control operacional.',
    defaultContent: 'Este procedimiento aplica a todas las áreas, sedes operativas, procesos de compra y contrataciones de AGAE SOLUTIONS S.A.S. Cubre la adquisición de Equipos de Protección Personal (EPP), maquinaria, herramientas, sustancias químicas, insumos de aseo y mantenimiento, infraestructura locativa, así como a todos los contratistas independientes, subcontratistas, proveedores y trabajadores en misión que desarrollen actividades en instalaciones de la empresa o bajo su control operacional.',
    isEdited: false,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.28 Numeral 1.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-03',
    numeral: '3. DEFINICIONES',
    title: 'Marco Conceptual y Términos Técnicos',
    content: 'Adquisición en SST: Proceso de compra o contratación donde se determinan los requerimientos técnicos y preventivos necesarios para no introducir nuevos peligros o agravar los existentes en el lugar de trabajo.\nContratista: Persona natural o jurídica que asume contractualmente la ejecución de una labor o servicio con sus propios medios y trabajadores.\nHomologación de EPP: Proceso técnico mediante el cual el Responsable de SST valida que un elemento de protección cumple con normas nacionales o internacionales (ANSI, EN, NTC, NIOSH).\nFicha de Datos de Seguridad (FDS): Documento técnico de 16 secciones conforme al Sistema Globalmente Armonizado (SGA) que detalla los peligros de una sustancia química, medidas de primeros auxilios y control de derrames.\nPlanilla Integrada de Liquidación de Aportes (PILA): Mecanismo oficial de verificación del pago de aportes a Salud (EPS), Pensión (AFP) y Riesgos Laborales (ARL).',
    defaultContent: 'Adquisición en SST: Proceso de compra o contratación donde se determinan los requerimientos técnicos y preventivos necesarios para no introducir nuevos peligros o agravar los existentes en el lugar de trabajo.\nContratista: Persona natural o jurídica que asume contractualmente la ejecución de una labor o servicio con sus propios medios y trabajadores.\nHomologación de EPP: Proceso técnico mediante el cual el Responsable de SST valida que un elemento de protección cumple con normas nacionales o internacionales (ANSI, EN, NTC, NIOSH).\nFicha de Datos de Seguridad (FDS): Documento técnico de 16 secciones conforme al Sistema Globalmente Armonizado (SGA) que detalla los peligros de una sustancia química, medidas de primeros auxilios y control de derrames.\nPlanilla Integrada de Liquidación de Aportes (PILA): Mecanismo oficial de verificación del pago de aportes a Salud (EPS), Pensión (AFP) y Riesgos Laborales (ARL).',
    isEdited: false,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.2; Decreto 1496 de 2018 (SGA).',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-04',
    numeral: '4. RESPONSABILIDADES',
    title: 'Roles en el Proceso de Adquisiciones y Contratistas',
    content: '• Gerencia General: Aprobar recursos financieros para compras que cumplan especificaciones de SST y exigir el cumplimiento de este procedimiento.\n• Responsable del SG-SST: Emitir concepto técnico previo a la compra de productos o servicios con impacto en SST, homologar EPP, verificar FDS, validar requisitos de contratistas y liderar auditorías periódicas.\n• Área de Compras / Administrativa: Solicitar visto bueno previo de SST antes de generar órdenes de compra críticas y verificar certificados de calidad del proveedor.\n• Interventor / Supervisor de Contrato: Verificar la afiliación a seguridad social (PILA) de los contratistas antes del ingreso a obra o instalaciones, emitir permisos de trabajo y reportar no conformidades.\n• Proveedores y Contratistas: Suministrar fichas técnicas, capacitar a su personal, suministrar EPP homologados y cumplir estrictamente el Manual de SST para Contratistas.',
    defaultContent: '• Gerencia General: Aprobar recursos financieros para compras que cumplan especificaciones de SST y exigir el cumplimiento de este procedimiento.\n• Responsable del SG-SST: Emitir concepto técnico previo a la compra de productos o servicios con impacto en SST, homologar EPP, verificar FDS, validar requisitos de contratistas y liderar auditorías periódicas.\n• Área de Compras / Administrativa: Solicitar visto bueno previo de SST antes de generar órdenes de compra críticas y verificar certificados de calidad del proveedor.\n• Interventor / Supervisor de Contrato: Verificar la afiliación a seguridad social (PILA) de los contratistas antes del ingreso a obra o instalaciones, emitir permisos de trabajo y reportar no conformidades.\n• Proveedores y Contratistas: Suministrar fichas técnicas, capacitar a su personal, suministrar EPP homologados y cumplir estrictamente el Manual de SST para Contratistas.',
    isEdited: false,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 y Art. 2.2.4.6.28.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-05',
    numeral: '5. CRITERIOS DE SST EN REQUISICIONES DE COMPRA',
    title: 'Evaluación Técnica Previa a la Adquisición',
    content: 'Toda requisición de compra que involucre: a) Equipos de protección personal; b) Maquinarias, herramientas eléctricas o neumáticas; c) Sustancias químicas o solventes; d) Andamios, escaleras y equipos de alturas; e) Mobiliario ergonómico; f) Servicios de mantenimiento locativo o eléctrico, debe ser enviada al Responsable de SST para emisión del concepto previo obligatorio (APROBADO, APROBADO CONDICIONADO o RECHAZADO). Ningún pago o pedido de estas categorías podrá cursarse sin dicho visto bueno.',
    defaultContent: 'Toda requisición de compra que involucre: a) Equipos de protección personal; b) Maquinarias, herramientas eléctricas o neumáticas; c) Sustancias químicas o solventes; d) Andamios, escaleras y equipos de alturas; e) Mobiliario ergonómico; f) Servicios de mantenimiento locativo o eléctrico, debe ser enviada al Responsable de SST para emisión del concepto previo obligatorio (APROBADO, APROBADO CONDICIONADO o RECHAZADO). Ningún pago o pedido de estas categorías podrá cursarse sin dicho visto bueno.',
    isEdited: false,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.27 Párrafo 1.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-06',
    numeral: '6. PROTOCOLO DE HOMOLOGACIÓN DE EPP',
    title: 'Matriz de Elementos de Protección Homologados',
    content: 'El área de SST mantendrá actualizada la Matriz de Homologación de EPP (HOM-EPP). Todo EPP adquirido debe contar con certificado de conformidad de laboratorio acreditado bajo normas internacionales (ANSI, EN, NIOSH, ISO o NTC). Se prohíbe la compra de EPP que no figuren en la matriz de homologación o que carezcan de trazabilidad de lote y fecha de vencimiento.',
    defaultContent: 'El área de SST mantendrá actualizada la Matriz de Homologación de EPP (HOM-EPP). Todo EPP adquirido debe contar con certificado de conformidad de laboratorio acreditado bajo normas internacionales (ANSI, EN, NIOSH, ISO o NTC). Se prohíbe la compra de EPP que no figuren en la matriz de homologación o que carezcan de trazabilidad de lote y fecha de vencimiento.',
    isEdited: false,
    legalBasis: 'Resolución 2400 de 1979 Título IV; Decreto 1072 de 2015 Art. 2.2.4.6.24.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-07',
    numeral: '7. GESTIÓN DE SUSTANCIAS QUÍMICAS (SGA)',
    title: 'Control Previo de Insumos Químicos y FDS',
    content: 'Antes de autorizar la compra de cualquier producto químico, el proveedor debe suministrar la FDS oficial en español con las 16 secciones del Sistema Globalmente Armonizado (Decreto 1496 de 2018). El Responsable de SST evaluará la toxicidad, inflamabilidad, compatibilidad de almacenamiento, EPP requeridos y disponibilidad de botiquín/ducha lavaojos. Se priorizará siempre la sustitución de sustancias peligrosas por alternativas menos nocivas.',
    defaultContent: 'Antes de autorizar la compra de cualquier producto químico, el proveedor debe suministrar la FDS oficial en español con las 16 secciones del Sistema Globalmente Armonizado (Decreto 1496 de 2018). El Responsable de SST evaluará la toxicidad, inflamabilidad, compatibilidad de almacenamiento, EPP requeridos y disponibilidad de botiquín/ducha lavaojos. Se priorizará siempre la sustitución de sustancias peligrosas por alternativas menos nocivas.',
    isEdited: false,
    legalBasis: 'Ley 55 de 1993; Decreto 1496 de 2018; Decreto 1072 de 2015 Art. 2.2.4.6.15.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-08',
    numeral: '8. INSPECCIÓN FÍSICA EN RECEPCIÓN DE ALMACÉN',
    title: 'Verificación en Bodega y Recepción Conforme',
    content: 'Al ingresar los bienes al almacén o taller, el almacenista junto con el Responsable de SST o un delegado del COPASST realizarán una inspección técnica física para verificar: correspondencia con la orden de compra, ausencia de daños o deformaciones, etiquetas y manuales en español, certificados de calibración vigentes y etiquetado SGA. En caso de no conformidad, se levantará acta de rechazo y el producto será aislado.',
    defaultContent: 'Al ingresar los bienes al almacén o taller, el almacenista junto con el Responsable de SST o un delegado del COPASST realizarán una inspección técnica física para verificar: correspondencia con la orden de compra, ausencia de daños o deformaciones, etiquetas y manuales en español, certificados de calibración vigentes y etiquetado SGA. En caso de no conformidad, se levantará acta de rechazo y el producto será aislado.',
    isEdited: false,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.27 Párrafo 2.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-09',
    numeral: '9. SELECCIÓN Y CONTRATACIÓN DE PROVEEDORES Y CONTRATISTAS',
    title: 'Requisitos Previos a la Firma Contractual',
    content: 'Todo contratista que preste servicios presenciales debe presentar previamente: a) Certificado de Existencia y Representación Legal; b) Afiliación vigente a ARL según la clase de riesgo de la labor (Riesgo I a V); c) Certificación de implementación del SG-SST emitida por su ARL o responsable de SST con licencia; d) Póliza de Responsabilidad Civil Extracontractual con amparo de contratistas; e) Matriz de identificación de peligros y valoración de riesgos específica para la labor contratada.',
    defaultContent: 'Todo contratista que preste servicios presenciales debe presentar previamente: a) Certificado de Existencia y Representación Legal; b) Afiliación vigente a ARL según la clase de riesgo de la labor (Riesgo I a V); c) Certificación de implementación del SG-SST emitida por su ARL o responsable de SST con licencia; d) Póliza de Responsabilidad Civil Extracontractual con amparo de contratistas; e) Matriz de identificación de peligros y valoración de riesgos específica para la labor contratada.',
    isEdited: false,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.28 Numerales 1 al 3.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-10',
    numeral: '10. MANUAL DE SST PARA CONTRATISTAS Y TRABAJADORES EN MISIÓN',
    title: 'Adopción Obligatoria del Manual y Compromisos',
    content: 'Todo contratista debe firmar el acta de entrega y compromiso del Manual de Seguridad y Salud en el Trabajo para Contratistas (MN-SGSST-CTR-001) antes de iniciar labores. Dicho manual consagra el deber de cumplir las normas de la empresa, política de no alcohol y drogas, uso obligatorio de EPP, reporte inmediato de incidentes y accidentes, y la potestad de AGAE SOLUTIONS de detener cualquier labor que represente peligro inminente.',
    defaultContent: 'Todo contratista debe firmar el acta de entrega y compromiso del Manual de Seguridad y Salud en el Trabajo para Contratistas (MN-SGSST-CTR-001) antes de iniciar labores. Dicho manual consagra el deber de cumplir las normas de la empresa, política de no alcohol y drogas, uso obligatorio de EPP, reporte inmediato de incidentes y accidentes, y la potestad de AGAE SOLUTIONS de detener cualquier labor que represente peligro inminente.',
    isEdited: false,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.28 Numeral 4.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-11',
    numeral: '11. INDUCCIÓN EN SST PARA CONTRATISTAS',
    title: 'Inducción de Seguridad Previa al Ingreso',
    content: 'Todo trabajador de empresa contratista, trabajador independiente o trabajador en misión debe recibir y aprobar la inducción institucional en SST antes del inicio de labores. La inducción cubrirá: política y objetivos de SST, plan de emergencias y evacuación, peligros específicos de la instalación, canales de comunicación y reporte de incidentes (código QR), y reglas de tolerancia cero.',
    defaultContent: 'Todo trabajador de empresa contratista, trabajador independiente o trabajador en misión debe recibir y aprobar la inducción institucional en SST antes del inicio de labores. La inducción cubrirá: política y objetivos de SST, plan de emergencias y evacuación, peligros específicos de la instalación, canales de comunicación y reporte de incidentes (código QR), y reglas de tolerancia cero.',
    isEdited: false,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.28 Numeral 5.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-12',
    numeral: '12. CONTROL DIARIO DE ACCESO Y VERIFICACIÓN PILA',
    title: 'Filtro de Seguridad Social en Portería / Acceso',
    content: 'En la portería o punto de acceso a instalaciones se verificará que cada trabajador del contratista cuente con: a) Planilla PILA vigente cancelada del mes en curso; b) ARL correspondiente a la clase de riesgo de la actividad; c) Examen médico de aptitud ocupacional vigente; d) Certificación de trabajo en alturas (Res. 4272/21) o espacios confinados si aplica. Trabajador que no figure en la planilla PILA o tenga documentos vencidos tendrá denegado el ingreso inmediatamente.',
    defaultContent: 'En la portería o punto de acceso a instalaciones se verificará que cada trabajador del contratista cuente con: a) Planilla PILA vigente cancelada del mes en curso; b) ARL correspondiente a la clase de riesgo de la actividad; c) Examen médico de aptitud ocupacional vigente; d) Certificación de trabajo en alturas (Res. 4272/21) o espacios confinados si aplica. Trabajador que no figure en la planilla PILA o tenga documentos vencidos tendrá denegado el ingreso inmediatamente.',
    isEdited: false,
    legalBasis: 'Ley 1562 de 2012 Art. 2; Decreto 1072 de 2015 Art. 2.2.4.6.28 Numeral 3.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-13',
    numeral: '13. PERMISOS DE TRABAJO PARA TAREAS DE ALTO RIESGO',
    title: 'Autorización Operacional de Tareas Críticas',
    content: 'Las labores ejecutadas por contratistas que involucren: trabajo en alturas (> 2.0 m), espacios confinados, energías peligrosas (eléctrica, vapor, hidráulica), trabajos en caliente (soldadura, corte) o izaje de cargas, requieren el diligenciamiento y firma del Permiso de Trabajo Seguro (PTS) previo al inicio de la jornada. El supervisor del contratista y el supervisor SST de AGAE SOLUTIONS verificarán in situ la lista de chequeo de seguridad y el plan de rescate.',
    defaultContent: 'Las labores ejecutadas por contratistas que involucren: trabajo en alturas (> 2.0 m), espacios confinados, energías peligrosas (eléctrica, vapor, hidráulica), trabajos en caliente (soldadura, corte) o izaje de cargas, requieren el diligenciamiento y firma del Permiso de Trabajo Seguro (PTS) previo al inicio de la jornada. El supervisor del contratista y el supervisor SST de AGAE SOLUTIONS verificarán in situ la lista de chequeo de seguridad y el plan de rescate.',
    isEdited: false,
    legalBasis: 'Resolución 4272 de 2021 (Alturas); Resolución 0491 de 2020 (Confinados); RETIE.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-14',
    numeral: '14. DERECHO DE SUSPENSIÓN DE LABORES',
    title: 'Potestad de Parada por Riesgo Inminente (Stop Work Authority)',
    content: 'Cualquier colaborador de AGAE SOLUTIONS, miembro del COPASST o supervisor de SST tiene la autoridad y el deber de ordenar la suspensión inmediata de cualquier labor ejecutada por un contratista si se evidencia un peligro inminente para la vida o integridad física (ej. trabajador en altura sin arnés conectado, ingreso a espacio confinado sin monitoreo de gases, intervención eléctrica sin bloqueo LOTO). La labor solo se reanudará cuando el peligro esté 100% controlado.',
    defaultContent: 'Cualquier colaborador de AGAE SOLUTIONS, miembro del COPASST o supervisor de SST tiene la autoridad y el deber de ordenar la suspensión inmediata de cualquier labor ejecutada por un contratista si se evidencia un peligro inminente para la vida o integridad física (ej. trabajador en altura sin arnés conectado, ingreso a espacio confinado sin monitoreo de gases, intervención eléctrica sin bloqueo LOTO). La labor solo se reanudará cuando el peligro esté 100% controlado.',
    isEdited: false,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.28 Numeral 6.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-15',
    numeral: '15. REPORTE E INVESTIGACIÓN DE ACCIDENTES E INCIDENTES',
    title: 'Protocolo de Notificación Inmediata y Co-Investigación',
    content: 'Todo incidente o accidente de trabajo ocurrido a personal del contratista debe ser reportado inmediatamente (máximo dentro de las 2 horas siguientes) al Responsable de SST de AGAE SOLUTIONS y a la ARL del contratista dentro de los dos (2) días hábiles siguientes (FURAT). El contratista debe remitir el informe final de investigación con análisis de causas básicas e inmediatas dentro de los 15 días calendario siguientes, integrando a un representante de AGAE SOLUTIONS en el equipo investigador.',
    defaultContent: 'Todo incidente o accidente de trabajo ocurrido a personal del contratista debe ser reportado inmediatamente (máximo dentro de las 2 horas siguientes) al Responsable de SST de AGAE SOLUTIONS y a la ARL del contratista dentro de los dos (2) días hábiles siguientes (FURAT). El contratista debe remitir el informe final de investigación con análisis de causas básicas e inmediatas dentro de los 15 días calendario siguientes, integrando a un representante de AGAE SOLUTIONS en el equipo investigador.',
    isEdited: false,
    legalBasis: 'Resolución 1401 de 2007; Decreto 1072 de 2015 Art. 2.2.4.6.32.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-16',
    numeral: '16. EVALUACIÓN Y REEVALUACIÓN PERIÓDICA DEL DESEMPEÑO EN SST',
    title: 'Auditoría y Calificación Integral de Contratistas',
    content: 'De forma periódica (al menos semestralmente o al cierre del contrato), el área de SST aplicará el Formato de Evaluación de Desempeño en SST a cada contratista. Los criterios evaluados incluirán: cumplimiento PILA (25%), uso y estado de EPP (20%), cumplimiento de permisos de trabajo (20%), accidentalidad e incidentes (20%) y asistencia a inducción/coordinación (15%). Puntajes inferiores a 80 puntos obligarán a la formulación de una Acción Correctiva (ACPM); puntajes inferiores a 60 causarán el bloqueo del proveedor.',
    defaultContent: 'De forma periódica (al menos semestralmente o al cierre del contrato), el área de SST aplicará el Formato de Evaluación de Desempeño en SST a cada contratista. Los criterios evaluados incluirán: cumplimiento PILA (25%), uso y estado de EPP (20%), cumplimiento de permisos de trabajo (20%), accidentalidad e incidentes (20%) y asistencia a inducción/coordinación (15%). Puntajes inferiores a 80 puntos obligarán a la formulación de una Acción Correctiva (ACPM); puntajes inferiores a 60 causarán el bloqueo del proveedor.',
    isEdited: false,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.28 Numeral 4; Res. 0312 de 2019 Estándar 2.7.1.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-17',
    numeral: '17. ARTICULACIÓN CON PLAN ANUAL Y MATRIZ ACPM',
    title: 'Planes de Acción y Mejoramiento Continuo',
    content: 'Toda no conformidad detectada en adquisiciones (productos defectuosos, falta de FDS) o en la gestión de contratistas (incumplimiento PILA, EPP vencidos, incidentes) se articulará automáticamente a la Matriz Central de Acciones Correctivas y Preventivas (ACPM) y al Plan Anual de Trabajo en SST, fijando responsable, plazo perentorio de cierre y verificación de eficacia.',
    defaultContent: 'Toda no conformidad detectada en adquisiciones (productos defectuosos, falta de FDS) o en la gestión de contratistas (incumplimiento PILA, EPP vencidos, incidentes) se articulará automáticamente a la Matriz Central de Acciones Correctivas y Preventivas (ACPM) y al Plan Anual de Trabajo en SST, fijando responsable, plazo perentorio de cierre y verificación de eficacia.',
    isEdited: false,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.33 y Art. 2.2.4.6.34.',
    updatedAt: '2026-03-01 08:00'
  },
  {
    id: 'proc-sec-18',
    numeral: '18. CONSERVACIÓN Y RETENCIÓN DOCUMENTAL (20 AÑOS)',
    title: 'Custodia Digital en Repositorio Central (Estándar 2.2.1)',
    content: 'Los registros de conceptos técnicos de compra, fichas de homologación de EPP, FDS de productos químicos, planillas PILA verificadas de contratistas, permisos de trabajo de alto riesgo e informes de evaluación de desempeño deben conservarse por un término mínimo de veinte (20) años contados a partir de su emisión, bajo custodia digital inalterable conforme al Artículo 2.2.4.6.13 del Decreto 1072 de 2015.',
    defaultContent: 'Los registros de conceptos técnicos de compra, fichas de homologación de EPP, FDS de productos químicos, planillas PILA verificadas de contratistas, permisos de trabajo de alto riesgo e informes de evaluación de desempeño deben conservarse por un término mínimo de veinte (20) años contados a partir de su emisión, bajo custodia digital inalterable conforme al Artículo 2.2.4.6.13 del Decreto 1072 de 2015.',
    isEdited: false,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numerales 1 y 2; Res. 0312 Estándar 2.2.1.',
    updatedAt: '2026-03-01 08:00'
  }
];

export function calculateProcurementMetrics(state: {
  requisitions: ProcurementRequisition[];
  contractors: ContractorCompany[];
  workPermits: HighRiskWorkPermit[];
  evaluations: ContractorPerformanceEvaluation[];
}): ProcurementContractorsState['metrics'] {
  const totalReq = state.requisitions.length;
  const approvedReq = state.requisitions.filter(r => r.sstConcept === 'APROBADO' || r.sstConcept === 'APROBADO_CONDICIONADO').length;
  const approvedReqPercent = totalReq > 0 ? Math.round((approvedReq / totalReq) * 100) : 0;

  const totalContractors = state.contractors.length;
  const activeContractors = state.contractors.filter(c => c.status === 'ACTIVO').length;

  // Calculo de trabajadores PILA compliant
  let totalWorkers = 0;
  let compliantWorkers = 0;
  state.contractors.forEach(c => {
    c.workers.forEach(w => {
      totalWorkers++;
      if (w.pilaVerificationStatus === 'VIGENTE') {
        compliantWorkers++;
      }
    });
  });
  const compliantPilaWorkersPercent = totalWorkers > 0 ? Math.round((compliantWorkers / totalWorkers) * 100) : 100;

  const activeHighRiskPermits = state.workPermits.filter(p => p.status === 'VIGENTE').length;

  const totalScores = state.evaluations.reduce((acc, curr) => acc + curr.totalScore, 0);
  const averageContractorSstScore = state.evaluations.length > 0 ? Math.round(totalScores / state.evaluations.length) : 85;

  return {
    totalRequisitions: totalReq,
    approvedRequisitionsPercent: approvedReqPercent,
    totalContractors,
    activeContractors,
    compliantPilaWorkersPercent,
    activeHighRiskPermits,
    averageContractorSstScore
  };
}

export const initialProcurementState: ProcurementContractorsState = {
  requisitions: initialProcurementRequisitions,
  eppHomologations: initialEppHomologations,
  chemicals: initialChemicalEvaluations,
  contractors: initialContractorCompanies,
  workPermits: initialHighRiskWorkPermits,
  evaluations: initialContractorEvaluations,
  procedure: {
    code: 'PR-SGSST-ADQ-001',
    version: '001',
    title: 'Procedimiento de Gestión de Compras, Adquisiciones, Proveedores y Contratistas en SST',
    status: 'APROBADO',
    responsibleName: 'Marcela Rincón Ortiz (Responsable SG-SST)',
    approvedBy: 'Fernando Ortiz Salazar (Gerente General)',
    approvalDate: '2026-03-01',
    versionHistory: [
      {
        version: '001',
        date: '2026-03-01',
        author: 'Marcela Rincón Ortiz (Responsable SG-SST)',
        changeReason: 'Emisión oficial inicial conforme a los Artículos 2.2.4.6.27 y 2.2.4.6.28 del Decreto 1072 de 2015 y Estándares 2.6.1 y 2.7.1 de la Resolución 0312 de 2019.'
      }
    ],
    sections: initialProcurementProcedureSections
  },
  metrics: calculateProcurementMetrics({
    requisitions: initialProcurementRequisitions,
    contractors: initialContractorCompanies,
    workPermits: initialHighRiskWorkPermits,
    evaluations: initialContractorEvaluations
  }),
  lastUpdated: '2026-04-06 10:00'
};
