// ============================================================================
// Datos y Métodos del Módulo de Archivo y Retención Documental (Estándar 2.2.1)
// Decreto 1072 de 2015 Art. 2.2.4.6.12 y 2.2.4.6.13 • Resolución 0312 de 2019
// ============================================================================

import {
  DocumentTypeCatalogItem,
  DocumentProcessCatalogItem,
  DocumentRetentionRule,
  ControlledDocument,
  DocumentControlProcedure,
  DocumentMasterMetrics,
  DocumentManagementState,
  ManagementSystemType
} from '@/types/document-management';

// ----------------------------------------------------------------------------
// 1. CATÁLOGO INICIAL DE TIPOS DOCUMENTALES (Jerarquía Lógica Documental)
// ----------------------------------------------------------------------------
export const DEFAULT_DOCUMENT_TYPES: DocumentTypeCatalogItem[] = [
  { code: 'PO', name: 'Política', description: 'Directrices formales y compromisos de la alta dirección', isDefault: true },
  { code: 'PR', name: 'Procedimiento', description: 'Documentos que especifican la forma estandarizada de llevar a cabo un proceso del SG-SST', isDefault: true },
  { code: 'PL', name: 'Plan', description: 'Documentos que establecen la planificación operativa, anual, presupuestal o de emergencias', isDefault: true },
  { code: 'PG', name: 'Programa', description: 'Conjunto estructurado de actividades de gestión con objetivos, metas e indicadores', isDefault: true },
  { code: 'MT', name: 'Matriz', description: 'Herramientas tabulares de identificación, evaluación y valoración técnica y legal', isDefault: true },
  { code: 'FT', name: 'Formato', description: 'Plantillas y formularios estandarizados para captura de registros y evidencias', isDefault: true },
  { code: 'AC', name: 'Acta', description: 'Actas formales de conformación, posesión, reunión y decisiones de comités', isDefault: true },
  { code: 'RG', name: 'Registro', description: 'Evidencias objetivas de actividades ejecutadas y resultados obtenidos', isDefault: true },
  { code: 'IF', name: 'Informe', description: 'Reportes técnicos, diagnósticos, resultados de auditoría y rendición de cuentas', isDefault: true },
  { code: 'IN', name: 'Instructivo', description: 'Guías paso a paso de ejecución de tareas operativas específicas', isDefault: true },
  { code: 'MN', name: 'Manual', description: 'Compendios normativos, reglamentos internos y directrices del sistema', isDefault: true },
  { code: 'LC', name: 'Lista de Chequeo', description: 'Listas de verificación estructuradas para inspecciones y control operativo', isDefault: true }
];

// Orden jerárquico oficial por tipo documental para mantener siempre estructurado el Listado Maestro
export const DOCUMENT_TYPE_HIERARCHY_ORDER: Record<string, number> = {
  PO: 1, // 1. Políticas
  MN: 2, // 2. Manuales
  PR: 3, // 3. Procedimientos
  PL: 4, // 4. Planes
  PG: 5, // 5. Programas
  MT: 6, // 6. Matrices
  IN: 7, // 7. Instructivos
  FT: 8, // 8. Formatos
  LC: 9, // 9. Listas de Chequeo
  AC: 10, // 10. Actas
  IF: 11, // 11. Informes
  RG: 12  // 12. Registros
};

// ----------------------------------------------------------------------------
// 2. CATÁLOGO INICIAL DE PROCESOS (Configurable por la empresa)
// ----------------------------------------------------------------------------
export const DEFAULT_DOCUMENT_PROCESSES: DocumentProcessCatalogItem[] = [
  { code: 'GEN', name: 'General y Dirección', description: 'Gestión general, transversal y de dirección del SG-SST', isDefault: true },
  { code: 'PLA', name: 'Planificación', description: 'Plan de trabajo anual, asignación de recursos y presupuestos', isDefault: true },
  { code: 'IND', name: 'Objetivos e Indicadores', description: 'Medición de objetivos e indicadores de estructura, proceso y resultado', isDefault: true },
  { code: 'LEG', name: 'Requisitos Legales', description: 'Identificación y evaluación de cumplimiento normativo', isDefault: true },
  { code: 'COM', name: 'Comunicación y Participación', description: 'Mecanismos de comunicación interna, externa y reporte de condiciones', isDefault: true },
  { code: 'PRO', name: 'Compras y Contratistas', description: 'Adquisiciones, evaluación de proveedores y gestión de contratistas SST', isDefault: true },
  { code: 'CAM', name: 'Gestión del Cambio', description: 'Evaluación de impacto SST en cambios internos, tecnológicos o normativos', isDefault: true },
  { code: 'COP', name: 'COPASST / Vigía SST', description: 'Comité Paritario de Seguridad y Salud en el Trabajo', isDefault: true },
  { code: 'CCL', name: 'Convivencia Laboral', description: 'Comité de Convivencia Laboral y prevención de acoso (Res. 3461)', isDefault: true },
  { code: 'CAP', name: 'Capacitación', description: 'Formación, inducción, entrenamiento y aula virtual', isDefault: true },
  { code: 'MED', name: 'Medicina del Trabajo', description: 'Evaluaciones médicas ocupacionales y custodia médica', isDefault: true },
  { code: 'PVE', name: 'Vigilancia Epidemiológica', description: 'Programas de salud, ausentismo y vigilancia médica en el trabajo', isDefault: true },
  { code: 'ACC', name: 'Accidentes e Incidentes', description: 'Reporte e investigación de eventos ATEL', isDefault: true },
  { code: 'PEL', name: 'Peligros y Riesgos', description: 'Identificación de peligros y valoración GTC 45', isDefault: true },
  { code: 'INS', name: 'Inspecciones y Control', description: 'Inspecciones de seguridad, instalaciones, máquinas y equipos', isDefault: true },
  { code: 'EPP', name: 'Elementos de Protección', description: 'Suministro, dotación y uso de EPP', isDefault: true },
  { code: 'EME', name: 'Emergencias', description: 'Prevención, preparación y respuesta ante emergencias', isDefault: true },
  { code: 'AUD', name: 'Auditorías y Revisión', description: 'Auditorías internas, externas y revisión por la dirección', isDefault: true },
  { code: 'MEJ', name: 'Mejoramiento Continuo', description: 'Acciones correctivas, preventivas, de mejora (ACPM) y planes de mejoramiento', isDefault: true }
];

// ----------------------------------------------------------------------------
// 3. REGLAS LEGALES DE RETENCIÓN DOCUMENTAL (Decreto 1072 Art. 2.2.4.6.13)
// ----------------------------------------------------------------------------
export const DEFAULT_RETENTION_RULES: DocumentRetentionRule[] = [
  {
    id: 'ret-20-med',
    categoryName: 'Evaluaciones Médicas Ocupacionales y Perfil Sociodemográfico',
    description: 'Historias clínicas ocupacionales, conceptos de aptitud médica de ingreso, periódicos y de retiro, perfiles sociodemográficos.',
    retentionYears: 20,
    retentionStartRule: 'A partir del cese de la relación laboral del trabajador con la empresa',
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numeral 1 • Res. 2346 de 2007',
    custodianRole: 'Médico Especialista en SST / IPS Ocupacional Proveedora',
    confidentiality: 'MEDICA_RESTRINGIDA',
    mandatoryByDec1072_20Years: true,
    associatedTypes: ['FT', 'RG', 'IF']
  },
  {
    id: 'ret-20-hig',
    categoryName: 'Monitoreo Ambiental y Mediciones Higiénicas',
    description: 'Resultados de mediciones y monitoreo a los ambientes de trabajo (ruido, iluminación, material particulado, gases, vibración).',
    retentionYears: 20,
    retentionStartRule: 'A partir de la fecha de realización de la medición higiénica',
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numeral 2',
    custodianRole: 'Líder SG-SST / Especialista Higienista',
    confidentiality: 'INTERNO',
    mandatoryByDec1072_20Years: true,
    associatedTypes: ['IF', 'RG', 'MT']
  },
  {
    id: 'ret-20-cap',
    categoryName: 'Registros de Capacitación, Inducción y Entrenamiento en SST',
    description: 'Listados de asistencia, actas de inducción, evaluaciones de conocimientos del aula virtual y certificados expedidos.',
    retentionYears: 20,
    retentionStartRule: 'A partir del cese de la relación laboral del colaborador capacitado',
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numeral 3',
    custodianRole: 'Líder SG-SST / Gestión Humana',
    confidentiality: 'INTERNO',
    mandatoryByDec1072_20Years: true,
    associatedTypes: ['PG', 'FT', 'RG', 'AC']
  },
  {
    id: 'ret-20-epp',
    categoryName: 'Registro de Suministro de Elementos de Protección Personal (EPP)',
    description: 'Actas firmadas de entrega de dotación, fichas técnicas de homologación de EPP y reposición.',
    retentionYears: 20,
    retentionStartRule: 'A partir del cese de la relación laboral del trabajador',
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numeral 4',
    custodianRole: 'Líder SG-SST / Almacén',
    confidentiality: 'INTERNO',
    mandatoryByDec1072_20Years: true,
    associatedTypes: ['FT', 'RG']
  },
  {
    id: 'ret-20-atel',
    categoryName: 'Investigación de Incidentes, Accidentes de Trabajo y Enfermedades (ATEL)',
    description: 'Formatos FURAT/FUREL, informes de investigación de accidentes graves, actas de equipo investigador y planes de acción.',
    retentionYears: 20,
    retentionStartRule: 'A partir de la fecha de ocurrencia del evento o calificación de origen',
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numeral 5 • Res. 1401 de 2007',
    custodianRole: 'Líder SG-SST / COPASST',
    confidentiality: 'CONFIDENCIAL',
    mandatoryByDec1072_20Years: true,
    associatedTypes: ['PR', 'IF', 'RG', 'AC']
  },
  {
    id: 'ret-05-com',
    categoryName: 'Políticas, Procedimientos, Actas de Comités y Auditorías Internas',
    description: 'Políticas firmadas, procedimientos estructurales, actas del COPASST y CCL, informes de auditorías y revisiones por la alta dirección.',
    retentionYears: 5,
    retentionStartRule: 'A partir de la fecha de aprobación del documento',
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.12 • Res. 0312 de 2019 Estándar 2.2.1',
    custodianRole: 'Presidente COPASST / Presidente CCL / Líder SST',
    confidentiality: 'INTERNO',
    mandatoryByDec1072_20Years: false,
    associatedTypes: ['PO', 'PR', 'AC', 'IF']
  },
  {
    id: 'ret-01-anual',
    categoryName: 'Planes Operativos, Presupuestos y Fichas Anuales',
    description: 'Plan de trabajo anual del SG-SST, presupuesto integrado, cronograma anual de capacitación e informe anual de gestión.',
    retentionYears: 5,
    retentionStartRule: 'Vigencia durante el año fiscal correspondiente + 5 años en archivo histórico',
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 Numeral 7 y Art. 2.2.4.6.17',
    custodianRole: 'Líder SG-SST / Gerencia General',
    confidentiality: 'INTERNO',
    mandatoryByDec1072_20Years: false,
    associatedTypes: ['PL', 'PG']
  }
];

// ----------------------------------------------------------------------------
// 4. PROCEDIMIENTO OFICIAL DE CONTROL DOCUMENTAL (19 SECCIONES EDITABLES)
// ----------------------------------------------------------------------------
export const DEFAULT_CONTROL_PROCEDURE: DocumentControlProcedure = {
  documentCode: 'PR-SGSST-GEN-001',
  code: 'PR-SGSST-GEN-001',
  title: 'Procedimiento para el Control, Conservación y Retención Documental',
  version: '001',
  issueDate: '2026-01-15',
  lastReviewDate: '2026-01-15',
  lastUpdatedAt: '2026-01-15',
  status: 'VIGENTE',
  preparedBy: {
    name: 'Responsable del SG-SST',
    role: 'Líder SG-SST',
    date: '2026-01-10',
    signatureText: 'Revisión Técnica Cumplida'
  },
  reviewedBy: {
    name: 'Representante del COPASST / Vigía SST',
    role: 'COPASST / Vigía SST',
    date: '2026-01-12',
    signatureText: 'Revisión Paritaria Conforme'
  },
  approvedBy: {
    name: 'Representante Legal',
    role: 'Representante Legal / Gerente General',
    date: '2026-01-15',
    signatureText: 'Aprobado Formalmente'
  },
  sections: [
    {
      id: 'sec-1',
      number: '1',
      title: 'Portada e Identificación Institucional',
      content: 'Este procedimiento establece los lineamientos obligatorios para la identificación, elaboración, revisión, aprobación, distribución, consulta, conservación y disposición final de la información documentada del Sistema de Gestión de Seguridad y Salud en el Trabajo (SG-SST), así como los sistemas integrados de la organización.'
    },
    {
      id: 'sec-2',
      number: '2',
      title: 'Código Documental Oficial',
      content: 'El presente documento se encuentra identificado bajo el código controlado PR-SGSST-GEN-001, correspondiente a un Procedimiento (PR) del Sistema de Gestión de Seguridad y Salud en el Trabajo (SGSST), Proceso General (GEN), con consecutivo 001.'
    },
    {
      id: 'sec-3',
      number: '3',
      title: 'Versión y Fecha de Emisión',
      content: 'Versión Oficial: 001. Fecha de Emisión: 15 de enero de 2026. Este documento sustituye cualquier borrador o instrucción previa no controlada.'
    },
    {
      id: 'sec-4',
      number: '4',
      title: 'Objetivo',
      content: 'Establecer y mantener un sistema estructurado de control y custodia documental que asegure que todos los documentos y registros requeridos por el Decreto 1072 de 2015, la Resolución 0312 de 2019 y las normas aplicables se encuentren debidamente identificados, actualizados, legibles, protegidos contra deterioro o pérdida y conservados durante los plazos legalmente exigidos.'
    },
    {
      id: 'sec-5',
      number: '5',
      title: 'Alcance',
      content: 'Este procedimiento aplica a la totalidad de documentos internos (políticas, manuales, procedimientos, planes, programas, matrices, formatos) y registros de ejecución generados en todos los procesos, centros de trabajo y niveles de la organización, así como a los documentos de origen externo aplicables.'
    },
    {
      id: 'sec-6',
      number: '6',
      title: 'Referencias Normativas',
      content: '1. Decreto 1072 de 2015, Artículos 2.2.4.6.12 (Documentación) y 2.2.4.6.13 (Conservación de los documentos por 20 años).\n2. Resolución 0312 de 2019, Estándar 2.2.1 (Archivo y Retención Documental del SG-SST).\n3. Norma ISO 9001:2015 / ISO 45001:2018, Numeral 7.5 (Información documentada).\n4. Ley 1581 de 2012 y Decreto 1377 de 2013 (Protección de datos personales y confidencialidad médica).'
    },
    {
      id: 'sec-7',
      number: '7',
      title: 'Términos y Definiciones',
      content: '• Documento: Información y su medio de soporte.\n• Documento Controlado: Documento formal que ha superado el ciclo de revisión y aprobación, sometido a control de cambios y registrado en el Listado Maestro.\n• Registro: Documento que presenta resultados obtenidos o proporcionan evidencia objetiva de actividades desempeñadas.\n• Documento Obsoleto: Documento que ha perdido vigencia debido a una modificación o reemplazo por una versión superior.\n• Retención Documental: Periodo de tiempo que un documento o registro debe ser conservado antes de su disposición final.'
    },
    {
      id: 'sec-8',
      number: '8',
      title: 'Responsabilidades y Autoridades',
      content: '• Gerencia General: Aprobar los documentos de primer nivel (políticas, manuales, presupuestos) y garantizar los recursos técnicos y físicos para la custodia documental.\n• Líder SG-SST: Administrar el Listado Maestro Documental, codificar documentos, coordinar revisiones periódicas y asegurar la integridad de los respaldos digitales y físicos.\n• COPASST y Comités: Revisar y firmar las actas y registros propios de sus funciones.\n• Colaboradores: Utilizar exclusivamente las versiones vigentes disponibles en AGAE SOLUTIONS y abstenerse de reproducir copias no controladas.'
    },
    {
      id: 'sec-9',
      number: '9',
      title: 'Estructura de Codificación Documental',
      content: 'Todos los documentos del sistema se identifican mediante una estructura estandarizada y jerárquica de cuatro bloques:\n[TIPO DOCUMENTAL]-[SISTEMA DE GESTIÓN]-[PROCESO]-[CONSECUTIVO DE SERIE]\n• PO: Políticas de Alta Dirección (PO-SGSST-GEN-001, 002...)\n• PR: Procedimientos Estructurales (PR-SGSST-GEN-001 al 010...)\n• PL / PG: Planes y Programas (PL-SGSST-PLA-001... / PG-SGSST-CAP-001...)\n• MT: Matrices Técnicas y Legales (MT-SGSST-LEG-001, MT-SGSST-PEL-002...)\n• FT: Formatos y Registros Estandarizados (FT-SGSST-GEN-001 al 010...)'
    },
    {
      id: 'sec-10',
      number: '10',
      title: 'Elaboración, Revisión y Aprobación de Documentos',
      content: '1. Elaboración: Realizada por el líder del proceso correspondiente o especialista técnico.\n2. Revisión: Efectuada por el Líder SG-SST o comité respectivo para validar consistencia técnica y legal.\n3. Aprobación: Ejecutada por la Alta Dirección o cargo delegado antes de la publicación oficial.\nNingún documento adquiere estado de "Vigente" sin haber completado las firmas o validaciones del flujo.'
    },
    {
      id: 'sec-11',
      number: '11',
      title: 'Control de Versiones y Modificaciones',
      content: 'Las versiones se identifican numéricamente con tres dígitos iniciando en 001. Cuando un documento vigente sufre una actualización técnica, su código base permanece inalterable y la versión se incrementa (ej. 001 -> 002). Cada cambio debe registrarse en la tabla de historial de modificaciones indicando motivo, fecha y aprobador.'
    },
    {
      id: 'sec-12',
      number: '12',
      title: 'Distribución y Control de Acceso',
      content: 'La distribución oficial se efectúa de manera digital y centralizada a través del Repositorio Documental de AGAE SOLUTIONS. Cualquier impresión en papel tiene la consideración de "COPIA NO CONTROLADA" a menos que contenga el sello o firma original de vigencia. Los usuarios acceden conforme a sus privilegios de rol.'
    },
    {
      id: 'sec-13',
      number: '13',
      title: 'Control de Documentos de Origen Externo',
      content: 'Los documentos externos requeridos para la operación (normas técnicas ICONTEC, manuales de maquinaria de fabricantes, hojas de datos de seguridad SDS, resoluciones del Ministerio) se registran en el Listado Maestro identificando su fuente, versión, fecha de recepción y custodio interno.'
    },
    {
      id: 'sec-14',
      number: '14',
      title: 'Identificación y Retiro de Documentos Obsoletos',
      content: 'Al aprobarse una nueva versión de un documento, la versión anterior pasa automáticamente al estado "OBSOLETO". El sistema AGAE SOLUTIONS bloquea su descarga operativa y conserva el archivo en el repositorio histórico con la marca de agua de obsolescencia para fines exclusivos de auditoría y trazabilidad.'
    },
    {
      id: 'sec-15',
      number: '15',
      title: 'Organización y Almacenamiento Físico y Digital',
      content: '• Archivo Digital: Alojado en infraestructura en la nube con cifrado SSL/TLS, réplicas geográficas y control de versiones.\n• Archivo Físico: Para actas con firmas manuscritas o documentos legales en papel, se organizan en carpetas AZ rotuladas, en recinto seco, ventilado, libre de humedad y con control de acceso restringido.'
    },
    {
      id: 'sec-16',
      number: '16',
      title: 'Protección, Respaldo y Recuperación (Backups)',
      content: 'Se ejecutan copias de seguridad automáticas diarias e incrementales en la plataforma AGAE SOLUTIONS, garantizando un punto de recuperación (RPO) menor a 24 horas y una prueba periódica semestral de restauración de datos para certificar la integridad de los registros ante incidentes cibernéticos o fallas de hardware.'
    },
    {
      id: 'sec-17',
      number: '17',
      title: 'Conservación y Retención Documental (Regla de los 20 Años)',
      content: 'En cumplimiento estricto del Artículo 2.2.4.6.13 del Decreto 1072 de 2015, los siguientes registros deben conservarse de manera obligatoria durante un periodo mínimo de veinte (20) años, contados a partir del momento en que cese la relación laboral del trabajador con la empresa:\n1. Resultados de evaluaciones médicas ocupacionales y perfil sociodemográfico.\n2. Resultados de mediciones y monitoreo a los ambientes de trabajo e higiene.\n3. Registros de las actividades de capacitación, formación y entrenamiento en SST.\n4. Registro de suministro de elementos de protección personal (EPP).\n5. Investigaciones de incidentes, accidentes de trabajo y enfermedades laborales.\nLos demás documentos administrativos se conservan conforme a la tabla de retención específica (1 a 5 años).'
    },
    {
      id: 'sec-18',
      number: '18',
      title: 'Disposición Final de Documentos y Registros',
      content: 'Cumplido el periodo de retención legal y verificado que no existan litigios o requerimientos pendientes ante la ARL o el Ministerio del Trabajo, se podrá autorizar la disposición final (depuración o destrucción física certificada con acta) previo visto bueno de la Gerencia y la Asesoría Jurídica de la empresa.'
    },
    {
      id: 'sec-19',
      number: '19',
      title: 'Control de Información Confidencial y Datos Sensibles',
      content: 'Las historias clínicas ocupacionales y exámenes médicos gozan de reserva legal estricta y se encuentran bajo custodia exclusiva del médico especialista o IPS. AGAE SOLUTIONS restringe el acceso a estos registros únicamente a personal médico autorizado. Los datos de identificación y afiliación de los trabajadores se tratan conforme a la Ley de Protección de Datos Personales.'
    }
  ]
};

// ----------------------------------------------------------------------------
// 5. LISTADO MAESTRO INSTITUCIONAL ORGANIZADO POR JERARQUÍA Y TIPO DOCUMENTAL
//    1. Políticas (PO) -> 2. Procedimientos (PR) -> 3. Planes y Programas (PL/PG)
//    -> 4. Matrices (MT) -> 5. Formatos Controlados (FT)
// ----------------------------------------------------------------------------
export const DEFAULT_CONTROLLED_DOCUMENTS: ControlledDocument[] = [
  // ==========================================================================
  // I. POLÍTICAS DEL SISTEMA DE GESTIÓN (PO-SGSST-...)
  // ==========================================================================
  {
    id: 'doc-po-001',
    code: 'PO-SGSST-GEN-001',
    title: 'Política Integral del Sistema de Gestión de Seguridad y Salud en el Trabajo (SG-SST)',
    system: 'SGSST',
    processCode: 'GEN',
    processName: 'General y Dirección',
    typeCode: 'PO',
    typeName: 'Política',
    originModule: '2.1.1 Política SG-SST',
    responsibleRole: 'Representante Legal / Gerencia General',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-10',
    approvedDate: '2026-01-15',
    lastUpdatedDate: '2026-01-15',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'HIBRIDO',
    physicalLocation: 'Cartelera Sede Principal / Repositorio Digital AGAE',
    digitalPath: '/documentos/PO-SGSST-GEN-001.pdf',
    originRouteTab: 'sst',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.5, 2.2.4.6.6 y Res. 0312 Estándar 2.1.1',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'PUBLICO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-15',
        approvedBy: 'Representante Legal',
        changeSummary: 'Emisión oficial de la Política Integral del SG-SST en plataforma',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-po-002',
    code: 'PO-SGSST-GEN-002',
    title: 'Política de Prevención del Consumo de Alcohol, Tabaco y Sustancias Psicoactivas',
    system: 'SGSST',
    processCode: 'GEN',
    processName: 'General y Dirección',
    typeCode: 'PO',
    typeName: 'Política',
    originModule: '2.1.1 Política SG-SST',
    responsibleRole: 'Representante Legal / Gerencia General',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-10',
    approvedDate: '2026-01-15',
    lastUpdatedDate: '2026-01-15',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    physicalLocation: 'Repositorio Digital Central AGAE',
    digitalPath: '/documentos/PO-SGSST-GEN-002.pdf',
    originRouteTab: 'sst',
    retentionYears: 5,
    retentionLegalBasis: 'Res. 1075 de 1992 • Dec. 1072/15 Art. 2.2.4.6.5',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'PUBLICO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-15',
        approvedBy: 'Representante Legal',
        changeSummary: 'Adopción de directriz de entornos laborales libres de alcohol y sustancias psicoactivas',
        status: 'VIGENTE'
      }
    ]
  },

  // ==========================================================================
  // II. PROCEDIMIENTOS ESTRUCTURALES DEL SG-SST (PR-SGSST-... 001 al 010)
  // ==========================================================================
  {
    id: 'doc-001',
    code: 'PR-SGSST-GEN-001',
    title: 'Procedimiento para el Control, Conservación y Retención Documental del SG-SST',
    system: 'SGSST',
    processCode: 'GEN',
    processName: 'General y Dirección',
    typeCode: 'PR',
    typeName: 'Procedimiento',
    originModule: '2.2.1 Archivo y Retención Documental',
    responsibleRole: 'Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-15',
    approvedDate: '2026-01-15',
    lastUpdatedDate: '2026-01-15',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    digitalPath: '/documentos/PR-SGSST-GEN-001.pdf',
    originRouteTab: 'sst',
    retentionYears: 20,
    retentionLegalBasis: 'Dec. 1072/15 Arts. 2.2.4.6.12 y 2.2.4.6.13 • Res. 0312 Estándar 2.2.1',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-15',
        approvedBy: 'Representante Legal',
        changeSummary: 'Emisión oficial del procedimiento de control y retención documental de 19 secciones',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-pr-002',
    code: 'PR-SGSST-LEG-002',
    title: 'Procedimiento para la Identificación, Evaluación y Actualización de Requisitos Legales',
    system: 'SGSST',
    processCode: 'LEG',
    processName: 'Requisitos Legales',
    typeCode: 'PR',
    typeName: 'Procedimiento',
    originModule: '2.4.1 Matriz Legal',
    responsibleRole: 'Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-16',
    approvedDate: '2026-01-18',
    lastUpdatedDate: '2026-01-18',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    digitalPath: '/documentos/PR-SGSST-LEG-002.pdf',
    originRouteTab: 'sst',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.8 Num. 5 y Art. 2.2.4.6.12 Num. 15 • Estándar 2.4.1',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-18',
        approvedBy: 'Representante Legal',
        changeSummary: 'Procedimiento institucional para seguimiento normativo en riesgos laborales',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-pr-003',
    code: 'PR-SGSST-COM-003',
    title: 'Procedimiento de Comunicación, Participación, Consulta y Reporte de Condiciones SST',
    system: 'SGSST',
    processCode: 'COM',
    processName: 'Comunicación y Participación',
    typeCode: 'PR',
    typeName: 'Procedimiento',
    originModule: '2.5.1 Comunicación y Reportes QR',
    responsibleRole: 'Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-16',
    approvedDate: '2026-01-18',
    lastUpdatedDate: '2026-01-18',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    digitalPath: '/documentos/PR-SGSST-COM-003.pdf',
    originRouteTab: 'sst',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.14 • Res. 0312 Estándar 2.5.1',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-18',
        approvedBy: 'Representante Legal',
        changeSummary: 'Mecanismos de comunicación interna, externa y autorreporte de condiciones inseguras',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-pr-004',
    code: 'PR-SGSST-PRO-004',
    title: 'Procedimiento de Adquisiciones, Compras y Gestión de Proveedores y Contratistas en SST',
    system: 'SGSST',
    processCode: 'PRO',
    processName: 'Compras y Contratistas',
    typeCode: 'PR',
    typeName: 'Procedimiento',
    originModule: '2.6.1 / 2.7.1 Compras y Contratistas',
    responsibleRole: 'Líder SG-SST / Compras',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-17',
    approvedDate: '2026-01-19',
    lastUpdatedDate: '2026-01-19',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    digitalPath: '/documentos/PR-SGSST-PRO-004.pdf',
    originRouteTab: 'sst',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Arts. 2.2.4.6.27 y 2.2.4.6.28 • Res. 0312 Estándares 2.6.1 y 2.7.1',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-19',
        approvedBy: 'Representante Legal',
        changeSummary: 'Especificaciones SST en compras, selección y evaluación de contratistas',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-pr-005',
    code: 'PR-SGSST-CAM-005',
    title: 'Procedimiento para la Gestión del Cambio y Evaluación de Impacto en SST',
    system: 'SGSST',
    processCode: 'CAM',
    processName: 'Gestión del Cambio',
    typeCode: 'PR',
    typeName: 'Procedimiento',
    originModule: '2.8.1 Gestión del Cambio',
    responsibleRole: 'Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-18',
    approvedDate: '2026-01-20',
    lastUpdatedDate: '2026-01-20',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    digitalPath: '/documentos/PR-SGSST-CAM-005.pdf',
    originRouteTab: 'sst',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.26 • Res. 0312 Estándar 2.8.1',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-20',
        approvedBy: 'Representante Legal',
        changeSummary: 'Metodología de identificación de peligros ante cambios internos y normativos',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-pr-006',
    code: 'PR-SGSST-MED-006',
    title: 'Procedimiento de Evaluaciones Médicas Ocupacionales, Restricciones y Custodia Clínica',
    system: 'SGSST',
    processCode: 'MED',
    processName: 'Medicina del Trabajo',
    typeCode: 'PR',
    typeName: 'Procedimiento',
    originModule: '3.1.4 Evaluaciones Médicas Ocupacionales',
    responsibleRole: 'Líder SG-SST / Médico Ocupacional',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-18',
    approvedDate: '2026-01-20',
    lastUpdatedDate: '2026-01-20',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    digitalPath: '/documentos/PR-SGSST-MED-006.pdf',
    originRouteTab: 'sst',
    retentionYears: 20,
    retentionLegalBasis: 'Res. 2346 de 2007 • Dec. 1072/15 Art. 2.2.4.6.13 Num. 1 y Art. 2.2.4.6.24',
    retentionStartEvent: 'CESE_LABORAL',
    confidentiality: 'MEDICA_RESTRINGIDA',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-20',
        approvedBy: 'Representante Legal',
        changeSummary: 'Lineamientos de exámenes médicos, profesiograma y reserva de historias clínicas a 20 años',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-pr-007',
    code: 'PR-SGSST-ACC-007',
    title: 'Procedimiento para el Reporte e Investigación de Incidentes, Accidentes de Trabajo y Enfermedad Laboral (ATEL)',
    system: 'SGSST',
    processCode: 'ACC',
    processName: 'Accidentes e Incidentes',
    typeCode: 'PR',
    typeName: 'Procedimiento',
    originModule: '3.2.1 Investigación ATEL',
    responsibleRole: 'Líder SG-SST / Equipo Investigador',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-19',
    approvedDate: '2026-01-21',
    lastUpdatedDate: '2026-01-21',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    digitalPath: '/documentos/PR-SGSST-ACC-007.pdf',
    originRouteTab: 'sst',
    retentionYears: 20,
    retentionLegalBasis: 'Res. 1401 de 2007 • Dec. 1072/15 Art. 2.2.4.6.13 Num. 5 y Art. 2.2.4.6.32',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'CONFIDENCIAL',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-21',
        approvedBy: 'Representante Legal',
        changeSummary: 'Reporte FURAT/FUREL en 2 días hábiles e investigación causal en 15 días calendario',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-pr-008',
    code: 'PR-SGSST-PEL-008',
    title: 'Procedimiento Metodológico para la Identificación de Peligros, Evaluación y Valoración de Riesgos (GTC 45)',
    system: 'SGSST',
    processCode: 'PEL',
    processName: 'Peligros y Riesgos',
    typeCode: 'PR',
    typeName: 'Procedimiento',
    originModule: '4.1.1 Metodología GTC 45',
    responsibleRole: 'Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-20',
    approvedDate: '2026-01-22',
    lastUpdatedDate: '2026-01-22',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    digitalPath: '/documentos/PR-SGSST-PEL-008.pdf',
    originRouteTab: 'riesgos',
    retentionYears: 20,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.15 y Art. 2.2.4.6.23 • Res. 0312 Estándar 4.1.1',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-22',
        approvedBy: 'Representante Legal',
        changeSummary: 'Metodología sistemática GTC 45:2012 y jerarquía de controles',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-pr-009',
    code: 'PR-SGSST-AUD-009',
    title: 'Procedimiento de Auditoría Interna Anual del SG-SST y Revisión por la Alta Dirección',
    system: 'SGSST',
    processCode: 'AUD',
    processName: 'Auditorías y Revisión',
    typeCode: 'PR',
    typeName: 'Procedimiento',
    originModule: '6.1.2 Auditoría Anual SG-SST',
    responsibleRole: 'Líder SG-SST / Alta Dirección',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-21',
    approvedDate: '2026-01-24',
    lastUpdatedDate: '2026-01-24',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    digitalPath: '/documentos/PR-SGSST-AUD-009.pdf',
    originRouteTab: 'indicadores',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Arts. 2.2.4.6.29 al 2.2.4.6.31 • Res. 0312 Estándares 6.1.2 al 6.1.4',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-24',
        approvedBy: 'Representante Legal',
        changeSummary: 'Planificación de auditoría anual con participación del COPASST y revisión gerencial',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-017',
    code: 'PR-SGSST-MEJ-010',
    title: 'Procedimiento para la Gestión de Acciones Preventivas, Correctivas y de Mejora Continua (ACPM)',
    system: 'SGSST',
    processCode: 'MEJ',
    processName: 'Mejoramiento Continuo',
    typeCode: 'PR',
    typeName: 'Procedimiento',
    originModule: '7.1.1 Acciones Correctivas y Preventivas',
    responsibleRole: 'Líder SG-SST / Responsable HSEQ',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-22',
    approvedDate: '2026-01-25',
    lastUpdatedDate: '2026-01-25',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    digitalPath: '/documentos/PR-SGSST-MEJ-010.pdf',
    originRouteTab: 'acpm',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.33 y 2.2.4.6.34 • Res. 0312/19 Estándar 7.1.1',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-25',
        approvedBy: 'Representante Legal',
        changeSummary: 'Tratamiento de hallazgos, análisis de causa raíz (5 Porqués / Ishikawa) y cierre de eficacia',
        status: 'VIGENTE'
      }
    ]
  },

  // ==========================================================================
  // III. PLANES Y PROGRAMAS DEL SG-SST (PL-SGSST-... / PG-SGSST-...)
  // ==========================================================================
  {
    id: 'doc-pl-001',
    code: 'PL-SGSST-PLA-001',
    title: 'Plan Anual de Trabajo del SG-SST con Metas, Responsables, Recursos y Cronograma',
    system: 'SGSST',
    processCode: 'PLA',
    processName: 'Planificación',
    typeCode: 'PL',
    typeName: 'Plan',
    originModule: '2.1.4 Plan Anual de Trabajo',
    responsibleRole: 'Líder SG-SST / Representante Legal',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-10',
    approvedDate: '2026-01-15',
    lastUpdatedDate: '2026-01-15',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    originRouteTab: 'sst',
    retentionYears: 20,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.8 Num. 7 y Art. 2.2.4.6.12 Num. 5 • Estándar 2.1.4',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-15',
        approvedBy: 'Representante Legal',
        changeSummary: 'Cronograma oficial del Plan Anual de Trabajo del SG-SST',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-006',
    code: 'PL-SGSST-PLA-002',
    title: 'Plan de Presupuesto Anual de Recursos Financieros, Técnicos y Humanos del SG-SST',
    system: 'SGSST',
    processCode: 'PLA',
    processName: 'Planificación',
    typeCode: 'PL',
    typeName: 'Plan',
    originModule: '1.1.3 Presupuesto SST',
    responsibleRole: 'Gerencia General / Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-10',
    approvedDate: '2026-01-14',
    lastUpdatedDate: '2026-01-14',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    originRouteTab: 'sst',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.8 Numeral 4 • Res. 0312 Estándar 1.1.3',
    retentionStartEvent: 'CIERRE_ANUAL',
    confidentiality: 'CONFIDENCIAL',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-14',
        approvedBy: 'Representante Legal',
        changeSummary: 'Asignación y seguimiento de recursos financieros, técnicos y humanos para el SG-SST',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-003',
    code: 'PL-SGSST-IND-003',
    title: 'Plan de Objetivos y Fichas Técnicas de Indicadores del SG-SST (Estructura, Proceso y Resultado)',
    system: 'SGSST',
    processCode: 'IND',
    processName: 'Objetivos e Indicadores',
    typeCode: 'PL',
    typeName: 'Plan',
    originModule: '2.1.2 Objetivos del SG-SST',
    responsibleRole: 'Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-18',
    approvedDate: '2026-01-20',
    lastUpdatedDate: '2026-01-20',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    originRouteTab: 'sst',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Arts. 2.2.4.6.18 al 2.2.4.6.22 • Res. 0312 Estándares 2.1.2 y 6.1.1',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-20',
        approvedBy: 'Representante Legal',
        changeSummary: 'Definición de objetivos medibles y fichas técnicas de indicadores del SG-SST',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-016',
    code: 'PL-SGSST-EME-004',
    title: 'Plan de Prevención, Preparación y Respuesta ante Emergencias y Contingencias',
    system: 'SGSST',
    processCode: 'EME',
    processName: 'Emergencias',
    typeCode: 'PL',
    typeName: 'Plan',
    originModule: '5.1.1 Plan de Emergencias',
    responsibleRole: 'Líder SG-SST / Brigada de Emergencias',
    authorName: 'Responsable del SG-SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-10',
    approvedDate: '2026-01-15',
    lastUpdatedDate: '2026-01-15',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'HIBRIDO',
    physicalLocation: 'Sede Principal / Repositorio Digital AGAE',
    originRouteTab: 'sst',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.25 • Res. 0312 Estándares 5.1.1 y 5.1.2',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-15',
        approvedBy: 'Representante Legal',
        changeSummary: 'Análisis de amenazas, vulnerabilidad, PONs, brigada y simulacros',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-011',
    code: 'PG-SGSST-CAP-001',
    title: 'Programa Anual de Capacitación, Entrenamiento, Inducción y Reinducción en SST',
    system: 'SGSST',
    processCode: 'CAP',
    processName: 'Capacitación',
    typeCode: 'PG',
    typeName: 'Programa',
    originModule: '1.2 Capacitación & Aula Virtual',
    responsibleRole: 'Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-08',
    approvedDate: '2026-01-12',
    lastUpdatedDate: '2026-01-12',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    originRouteTab: 'capacitacion',
    retentionYears: 20,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.11 y Art. 2.2.4.6.13 Numeral 3 • Estándar 1.2.1',
    retentionStartEvent: 'CESE_LABORAL',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-12',
        approvedBy: 'Representante Legal',
        changeSummary: 'Programa anual de formación, inducción y reinducción por cargos y riesgos',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-pg-002',
    code: 'PG-SGSST-PVE-002',
    title: 'Programa de Vigilancia Epidemiológica, Prevención en Salud y Control de Ausentismo',
    system: 'SGSST',
    processCode: 'PVE',
    processName: 'Vigilancia Epidemiológica',
    typeCode: 'PG',
    typeName: 'Programa',
    originModule: '3.3 Vigilancia Epidemiológica',
    responsibleRole: 'Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-15',
    approvedDate: '2026-01-18',
    lastUpdatedDate: '2026-01-18',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    originRouteTab: 'sst',
    retentionYears: 20,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.12 Num. 12 y Art. 2.2.4.6.13 • Estándares 3.1.7 y 3.3.1',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-18',
        approvedBy: 'Representante Legal',
        changeSummary: 'Seguimiento de indicadores epidemiológicos, estilos de vida saludable y ausentismo',
        status: 'VIGENTE'
      }
    ]
  },

  // ==========================================================================
  // IV. MATRICES TÉCNICAS Y LEGALES DEL SG-SST (MT-SGSST-...)
  // ==========================================================================
  {
    id: 'doc-007',
    code: 'MT-SGSST-LEG-001',
    title: 'Matriz de Identificación y Evaluación de Requisitos Legales del SG-SST',
    system: 'SGSST',
    processCode: 'LEG',
    processName: 'Requisitos Legales',
    typeCode: 'MT',
    typeName: 'Matriz',
    originModule: '2.4.1 Matriz Legal',
    responsibleRole: 'Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-20',
    approvedDate: '2026-01-22',
    lastUpdatedDate: '2026-01-22',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    originRouteTab: 'sst',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.12 Numeral 15 • Res. 0312 Estándar 2.4.1',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-22',
        approvedBy: 'Representante Legal',
        changeSummary: 'Matriz normativa aplicable al sector económico de la organización',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-008',
    code: 'MT-SGSST-PEL-002',
    title: 'Matriz de Identificación de Peligros, Evaluación y Valoración de Riesgos (IPEVR - GTC 45)',
    system: 'SGSST',
    processCode: 'PEL',
    processName: 'Peligros y Riesgos',
    typeCode: 'MT',
    typeName: 'Matriz',
    originModule: '4.1.2 Matriz GTC 45',
    responsibleRole: 'Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    reviewerName: 'COPASST / Vigía SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-15',
    approvedDate: '2026-01-20',
    lastUpdatedDate: '2026-01-20',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    originRouteTab: 'riesgos',
    retentionYears: 20,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.12 y 2.2.4.6.15 • Res. 0312 Estándar 4.1.2',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-20',
        approvedBy: 'Representante Legal',
        changeSummary: 'Valoración integral de peligros por procesos y jerarquía de controles',
        status: 'VIGENTE'
      }
    ]
  },

  // ==========================================================================
  // V. FORMATOS Y ACTAS CONTROLADAS DEL SG-SST (FT-SGSST-... 001 al 010)
  // ==========================================================================
  {
    id: 'doc-005',
    code: 'FT-SGSST-GEN-001',
    title: 'Formato Carta Oficial de Asignación del Responsable del SG-SST',
    system: 'SGSST',
    processCode: 'GEN',
    processName: 'General y Dirección',
    typeCode: 'FT',
    typeName: 'Formato',
    originModule: '1.1.1 Responsable SG-SST',
    responsibleRole: 'Representante Legal / Gerencia General',
    authorName: 'Representante Legal',
    approverName: 'Representante Legal',
    createdDate: '2026-01-05',
    approvedDate: '2026-01-08',
    lastUpdatedDate: '2026-01-08',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'HIBRIDO',
    physicalLocation: 'Expediente Responsable SG-SST',
    originRouteTab: 'sst',
    retentionYears: 20,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.8 Num. 2 y 10 • Res. 0312 Estándar 1.1.1',
    retentionStartEvent: 'CESE_LABORAL',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-08',
        approvedBy: 'Representante Legal',
        changeSummary: 'Formato oficial de designación del líder del SG-SST con verificación de licencia y curso 50h/20h',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-004',
    code: 'FT-SGSST-GEN-002',
    title: 'Formato de Evaluación Inicial del SG-SST (Autoevaluación de Estándares Mínimos Res. 0312)',
    system: 'SGSST',
    processCode: 'GEN',
    processName: 'General y Dirección',
    typeCode: 'FT',
    typeName: 'Formato',
    originModule: '2.1.3 Evaluación Inicial Dec. 1072',
    responsibleRole: 'Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-25',
    approvedDate: '2026-01-28',
    lastUpdatedDate: '2026-01-28',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    originRouteTab: 'sst',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.16 • Res. 0312 de 2019 Art. 27 y Estándar 2.1.3',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-28',
        approvedBy: 'Representante Legal',
        changeSummary: 'Formato normativo de autoevaluación de estándares mínimos y plan de mejora inicial',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-ft-003',
    code: 'FT-SGSST-GEN-003',
    title: 'Formato de Rendición de Cuentas Anual sobre el Desempeño en el SG-SST',
    system: 'SGSST',
    processCode: 'GEN',
    processName: 'General y Dirección',
    typeCode: 'FT',
    typeName: 'Formato',
    originModule: '2.3.1 Rendición de Cuentas',
    responsibleRole: 'Líder SG-SST / Responsables con Rol SST',
    authorName: 'Responsable del SG-SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-20',
    approvedDate: '2026-01-25',
    lastUpdatedDate: '2026-01-25',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    originRouteTab: 'sst',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.8 Numeral 3 • Res. 0312 Estándar 2.3.1',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-25',
        approvedBy: 'Representante Legal',
        changeSummary: 'Checklist individual y consolidado de rendición de cuentas por cargo con rol SST',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-009',
    code: 'FT-SGSST-COP-004',
    title: 'Formato de Acta de Conformación, Elección y Reuniones Mensuales del COPASST / Vigía SST',
    system: 'SGSST',
    processCode: 'COP',
    processName: 'COPASST / Vigía SST',
    typeCode: 'FT',
    typeName: 'Formato',
    originModule: '1.1.6 Conformación COPASST',
    responsibleRole: 'Presidente y Secretario COPASST / Vigía SST',
    authorName: 'Responsable del SG-SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-10',
    approvedDate: '2026-01-11',
    lastUpdatedDate: '2026-01-11',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'HIBRIDO',
    physicalLocation: 'Archivo Digital COPASST / Libro de Actas',
    originRouteTab: 'sst',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.12 Numeral 7 • Res. 2013 de 1986 • Estándares 1.1.6 y 1.1.7',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-11',
        approvedBy: 'Representante Legal',
        changeSummary: 'Formato oficial de convocatoria, elección, acta de constitución y actas mensuales COPASST',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-010',
    code: 'FT-SGSST-CCL-005',
    title: 'Formato de Acta de Constitución y Reuniones Trimestrales del Comité de Convivencia Laboral (CCL)',
    system: 'SGSST',
    processCode: 'CCL',
    processName: 'Convivencia Laboral',
    typeCode: 'FT',
    typeName: 'Formato',
    originModule: '1.1.8 Convivencia (CCL)',
    responsibleRole: 'Presidente y Secretario CCL',
    authorName: 'Responsable del SG-SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-12',
    approvedDate: '2026-01-14',
    lastUpdatedDate: '2026-01-14',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'HIBRIDO',
    physicalLocation: 'Archivo Confidencial CCL',
    originRouteTab: 'sst',
    retentionYears: 5,
    retentionLegalBasis: 'Res. 652 y 1356 de 2012 • Ley 1010 de 2006 • Estándar 1.1.8',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'CONFIDENCIAL',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-14',
        approvedBy: 'Representante Legal',
        changeSummary: 'Formato de constitución, acuerdos de confidencialidad y actas trimestrales del CCL',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-012',
    code: 'FT-SGSST-CAP-006',
    title: 'Formato de Registro de Asistencia, Inducción y Certificación de Capacitación en SST',
    system: 'SGSST',
    processCode: 'CAP',
    processName: 'Capacitación',
    typeCode: 'FT',
    typeName: 'Formato',
    originModule: '1.2 Capacitación (Aula Virtual)',
    responsibleRole: 'Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-20',
    approvedDate: '2026-01-20',
    lastUpdatedDate: '2026-01-20',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    originRouteTab: 'capacitacion',
    retentionYears: 20,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.13 Numeral 3 (20 años obligatorios) • Estándares 1.2.1 y 1.2.2',
    retentionStartEvent: 'CESE_LABORAL',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-20',
        approvedBy: 'Representante Legal',
        changeSummary: 'Planilla oficial de asistencia a capacitaciones y constancia de inducción/reinducción',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-013',
    code: 'FT-SGSST-MED-007',
    title: 'Formato Consolidado de Evaluaciones Médicas Ocupacionales y Perfil Sociodemográfico',
    system: 'SGSST',
    processCode: 'MED',
    processName: 'Medicina del Trabajo',
    typeCode: 'FT',
    typeName: 'Formato',
    originModule: '3.1.4 Evaluaciones Médicas Ocupacionales',
    responsibleRole: 'Médico Especialista SST / Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-15',
    approvedDate: '2026-01-18',
    lastUpdatedDate: '2026-01-18',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    originRouteTab: 'sst',
    retentionYears: 20,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.13 Numeral 1 (20 años posteriores al cese)',
    retentionStartEvent: 'CESE_LABORAL',
    confidentiality: 'MEDICA_RESTRINGIDA',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-18',
        approvedBy: 'Representante Legal',
        changeSummary: 'Control de conceptos de aptitud médica, restricciones y descripción sociodemográfica',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-014',
    code: 'FT-SGSST-EPP-008',
    title: 'Formato de Entrega, Reposición y Dotación de Elementos de Protección Personal (EPP)',
    system: 'SGSST',
    processCode: 'EPP',
    processName: 'Elementos de Protección',
    typeCode: 'FT',
    typeName: 'Formato',
    originModule: 'Expediente Digital de Trabajadores',
    responsibleRole: 'Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-20',
    approvedDate: '2026-01-20',
    lastUpdatedDate: '2026-01-20',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    originRouteTab: 'workers',
    retentionYears: 20,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.13 Numeral 4 (20 años posteriores al cese) • Estándar 4.2.6',
    retentionStartEvent: 'CESE_LABORAL',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-20',
        approvedBy: 'Representante Legal',
        changeSummary: 'Formato individual de constancia firmada de suministro y reposición de EPP',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-015',
    code: 'FT-SGSST-INS-009',
    title: 'Formato Lista de Chequeo para Inspecciones de Seguridad, Instalaciones, Máquinas y Equipos',
    system: 'SGSST',
    processCode: 'INS',
    processName: 'Inspecciones y Control',
    typeCode: 'FT',
    typeName: 'Formato',
    originModule: '4.1.4 Inspecciones y Mantenimiento',
    responsibleRole: 'Líder SG-SST / COPASST',
    authorName: 'Responsable del SG-SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-15',
    approvedDate: '2026-01-18',
    lastUpdatedDate: '2026-01-18',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    originRouteTab: 'inspecciones',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.24 • Res. 0312 Estándares 4.2.4 y 4.2.5',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-18',
        approvedBy: 'Representante Legal',
        changeSummary: 'Formatos de inspección locativa, extintores, botiquines, equipos y mantenimiento preventivo',
        status: 'VIGENTE'
      }
    ]
  },
  {
    id: 'doc-018',
    code: 'FT-SGSST-MEJ-010',
    title: 'Formato Matriz de Acciones Preventivas, Correctivas y de Mejora (ACPM)',
    system: 'SGSST',
    processCode: 'MEJ',
    processName: 'Mejoramiento Continuo',
    typeCode: 'FT',
    typeName: 'Formato',
    originModule: '7.1.1 Matriz Central ACPM',
    responsibleRole: 'Líder SG-SST',
    authorName: 'Responsable del SG-SST',
    approverName: 'Representante Legal',
    createdDate: '2026-01-22',
    approvedDate: '2026-01-25',
    lastUpdatedDate: '2026-01-25',
    currentVersion: '001',
    status: 'VIGENTE',
    storageSupport: 'DIGITAL_CLOUD',
    digitalPath: '/documentos/FT-SGSST-MEJ-010.pdf',
    originRouteTab: 'acpm',
    retentionYears: 5,
    retentionLegalBasis: 'Dec. 1072/15 Art. 2.2.4.6.33 y 2.2.4.6.34 • Res. 0312/19 Art. 30 y Estándar 7.1.1',
    retentionStartEvent: 'FECHA_EMISION',
    confidentiality: 'INTERNO',
    isControlledDocument: true,
    versionHistory: [
      {
        version: '001',
        approvedDate: '2026-01-25',
        approvedBy: 'Representante Legal',
        changeSummary: 'Formato estandarizado de seguimiento a hallazgos, causas raíz y cierre de eficacia ACPM',
        status: 'VIGENTE'
      }
    ]
  }
];

// ----------------------------------------------------------------------------
// 6. CÁLCULO DE MÉTRICAS DEL LISTADO MAESTRO DOCUMENTAL
// ----------------------------------------------------------------------------
export const calculateDocumentMetrics = (documents: ControlledDocument[]): DocumentMasterMetrics => {
  const total = documents.length;
  const active = documents.filter(d => d.status === 'VIGENTE').length;
  const inDraft = documents.filter(d => d.status === 'EN_ELABORACION').length;
  const pending = documents.filter(d => d.status === 'PENDIENTE_REVISION' || d.status === 'PENDIENTE_APROBACION').length;
  const obsolete = documents.filter(d => d.status === 'OBSOLETO').length;
  const external = documents.filter(d => Boolean(d.isExternalDocument || d.isExternal)).length;
  const twentyYears = documents.filter(d => d.retentionYears >= 20 || Boolean(d.isMandatory20Years)).length;

  const compliancePercentage = total > 0 ? Math.round((active / total) * 100) : 0;

  return {
    totalDocuments: total,
    activeDocuments: active,
    inDraftDocuments: inDraft,
    draftDocuments: inDraft,
    pendingApprovalDocuments: pending,
    obsoleteDocuments: obsolete,
    externalDocuments: external,
    twentyYearsRetentionDocuments: twentyYears,
    mandatory20YearsCount: twentyYears,
    compliancePercentage
  };
};

// ----------------------------------------------------------------------------
// 7. GENERADOR AUTOMÁTICO Y ESTRUCTURADO DE CÓDIGOS DOCUMENTALES
//    Secuencia lógica por Tipo Documental + Sistema ([TIPO]-[SISTEMA]-[PROCESO]-[SEQ])
// ----------------------------------------------------------------------------
export const generateNextDocumentCode = (
  typeCode: string,
  systemCode: ManagementSystemType,
  processCode: string,
  existingDocs: ControlledDocument[],
  customConsecutive?: number
): string => {
  const cleanType = typeCode.toUpperCase();
  const cleanSystem = systemCode.toUpperCase();
  const cleanProcess = processCode.toUpperCase();
  const fullPrefix = `${cleanType}-${cleanSystem}-${cleanProcess}`;
  const typeSystemPrefix = `${cleanType}-${cleanSystem}-`;

  if (customConsecutive && customConsecutive > 0) {
    return `${fullPrefix}-${customConsecutive.toString().padStart(3, '0')}`;
  }

  // Buscar el mayor consecutivo dentro de la misma categoría documental (ej: PO-SGSST-..., PR-SGSST-..., FT-SGSST-...)
  // para mantener un orden secuencial estructurado sin repetir consecutivos por tipo
  const matchingSeries = existingDocs.filter(d => (d.code || '').toUpperCase().startsWith(typeSystemPrefix));

  let maxSeq = 0;
  matchingSeries.forEach(d => {
    const parts = d.code.split('-');
    const seqStr = parts[parts.length - 1];
    const seqNum = parseInt(seqStr, 10);
    if (!isNaN(seqNum) && seqNum > maxSeq) {
      maxSeq = seqNum;
    }
  });

  const nextSeq = (maxSeq + 1).toString().padStart(3, '0');
  return `${fullPrefix}-${nextSeq}`;
};

// ----------------------------------------------------------------------------
// 8. CONSTRUCTOR DE LISTADO MAESTRO INSTITUCIONAL PARA EMPRESAS CLIENTES
// ----------------------------------------------------------------------------
export function createCleanInstitutionalDocuments(
  sstLeaderName?: string,
  legalRepName?: string
): ControlledDocument[] {
  const cleanLeader = sstLeaderName?.trim() || 'Responsable del SG-SST';
  const cleanLegal = legalRepName?.trim() || 'Representante Legal';

  return DEFAULT_CONTROLLED_DOCUMENTS.map(d => {
    const isLegalResponsible =
      d.typeCode === 'PO' ||
      d.code === 'FT-SGSST-GEN-001' ||
      d.code === 'PL-SGSST-PLA-002';

    return {
      ...d,
      processId: d.processCode,
      documentTypeId: d.typeCode,
      responsibleRole: isLegalResponsible ? cleanLegal : cleanLeader,
      responsible: isLegalResponsible ? cleanLegal : cleanLeader,
      authorName: cleanLeader,
      approverName: cleanLegal,
      createdAt: d.createdDate,
      updatedAt: d.lastUpdatedDate,
      retentionBasis: d.retentionLegalBasis,
      isMandatory20Years: d.retentionYears >= 20,
      isExternal: Boolean(d.isExternalDocument),
      versionHistory: d.versionHistory.map(vh => ({
        ...vh,
        approvedBy: cleanLegal
      }))
    };
  });
}

// ----------------------------------------------------------------------------
// 9. ESTADO INICIAL DEL GESTOR DOCUMENTAL
// ----------------------------------------------------------------------------
export const INITIAL_DOCUMENT_MANAGEMENT_STATE: DocumentManagementState = {
  procedure: DEFAULT_CONTROL_PROCEDURE,
  documents: createCleanInstitutionalDocuments(),
  typeCatalog: DEFAULT_DOCUMENT_TYPES.map(t => ({ ...t, id: t.code, prefix: t.code, isActive: true })),
  typesCatalog: DEFAULT_DOCUMENT_TYPES.map(t => ({ ...t, id: t.code, prefix: t.code, isActive: true })),
  processCatalog: DEFAULT_DOCUMENT_PROCESSES.map(p => ({ ...p, id: p.code, isActive: true })),
  processesCatalog: DEFAULT_DOCUMENT_PROCESSES.map(p => ({ ...p, id: p.code, isActive: true })),
  retentionRules: DEFAULT_RETENTION_RULES.map(r => ({ ...r, category: r.categoryName, computationStart: r.retentionStartRule, custodian: r.custodianRole })),
  lastSequentialMap: {},
  status: 'APROBADO_VIGENTE',
  updatedAt: '2026-01-28',
  metrics: calculateDocumentMetrics(DEFAULT_CONTROLLED_DOCUMENTS)
};
