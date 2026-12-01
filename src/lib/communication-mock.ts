import {
  CommunicationStakeholder,
  CommunicationChannel,
  CommunicationMatrixItem,
  SstQrReport,
  CommunicationProcedure,
  CommunicationEffectivenessEvaluation,
  CommunicationMetrics,
  CommunicationState,
  QrReportType,
  QrReportStatus
} from '@/types/communication';

export const initialCommunicationStakeholders: CommunicationStakeholder[] = [
  // --- PARTES INTERNAS ---
  {
    id: 'stk-int-01',
    name: 'Alta Dirección / Representante Legal',
    type: 'INTERNA',
    category: 'Alta Dirección',
    contactPerson: 'Lic. Fernando Ortiz Salazar',
    email: 'gerencia@agaesolutions.com',
    phone: '+57 (1) 745-9000 Ext. 101',
    isActive: true,
    description: 'Decisiones estratégicas, asignación de recursos, aprobación de política y rendición de cuentas.'
  },
  {
    id: 'stk-int-02',
    name: 'Responsable del SG-SST',
    type: 'INTERNA',
    category: 'Líder SST',
    contactPerson: 'Ing. Marcela Rincón Ortiz',
    email: 'sst@agaesolutions.com',
    phone: '+57 (1) 745-9000 Ext. 204',
    isActive: true,
    description: 'Coordinación, ejecución técnica, consolidación de reportes y articulación de planes de acción.'
  },
  {
    id: 'stk-int-03',
    name: 'Trabajadores Directos y Operativos',
    type: 'INTERNA',
    category: 'Trabajadores',
    contactPerson: 'Representantes de Trabajadores',
    email: 'comunicacion.interna@agaesolutions.com',
    isActive: true,
    description: 'Población laboral en sedes y frentes de trabajo; reporte de actos/condiciones y participación activa.'
  },
  {
    id: 'stk-int-04',
    name: 'COPASST (Comité Paritario de SST)',
    type: 'INTERNA',
    category: 'Comité Paritario',
    contactPerson: 'Presidente / Secretario COPASST',
    email: 'copasst@agaesolutions.com',
    isActive: true,
    description: 'Inspecciones periódicas, investigación de accidentes, consulta de políticas y seguimiento de compromisos.'
  },
  {
    id: 'stk-int-05',
    name: 'Comité de Convivencia Laboral (CCL)',
    type: 'INTERNA',
    category: 'Comité de Convivencia',
    contactPerson: 'Presidente CCL',
    email: 'convivencia@agaesolutions.com',
    isActive: true,
    description: 'Prevención de acoso laboral, mediación de conflictos y fomento del ambiente laboral armonioso (Res. 3461/2025).'
  },
  {
    id: 'stk-int-06',
    name: 'Brigada de Emergencias y Primeros Auxilios',
    type: 'INTERNA',
    category: 'Brigada de Emergencias',
    contactPerson: 'Jefe de Brigada',
    email: 'brigada@agaesolutions.com',
    isActive: true,
    description: 'Atención inicial de emergencias, simulacros, evacuación, inspección de extintores y botiquines.'
  },
  {
    id: 'stk-int-07',
    name: 'Jefes de Área, Coordinadores y Supervisores',
    type: 'INTERNA',
    category: 'Líderes de Proceso',
    contactPerson: 'Líderes de Operaciones, Logística y Talento Humano',
    email: 'lideres.proceso@agaesolutions.com',
    isActive: true,
    description: 'Supervisión en campo de medidas de SST, permisos de trabajo de alto riesgo y corrección inmediata.'
  },
  {
    id: 'stk-int-08',
    name: 'Personal Nuevo y en Misión Temporal',
    type: 'INTERNA',
    category: 'Personal Nuevo',
    contactPerson: 'Coordinador de Gestión Humana',
    email: 'induccion@agaesolutions.com',
    isActive: true,
    description: 'Proceso de inducción en SST, entrega de EPP y conocimiento de canales de emergencia y reporte.'
  },

  // --- PARTES EXTERNAS ---
  {
    id: 'stk-ext-01',
    name: 'Contratistas y Subcontratistas en Sede',
    type: 'EXTERNA',
    category: 'Contratistas',
    contactPerson: 'Supervisores de Contratos',
    email: 'contratistas@agaesolutions.com',
    isActive: true,
    description: 'Personal externo que ejecuta labores de mantenimiento, obra o servicios especializados en instalaciones.'
  },
  {
    id: 'stk-ext-02',
    name: 'Proveedores de Bienes y Servicios Críticos',
    type: 'EXTERNA',
    category: 'Proveedores',
    contactPerson: 'Área de Compras y Suministros',
    email: 'proveedores@agaesolutions.com',
    isActive: true,
    description: 'Suministro de EPP certificados, fichas técnicas, hojas de seguridad SGA de químicos y mantenimientos.'
  },
  {
    id: 'stk-ext-03',
    name: 'Visitantes, Clientes y Terceros Autorizados',
    type: 'EXTERNA',
    category: 'Visitantes',
    contactPerson: 'Recepción y Seguridad Física',
    email: 'recepcion@agaesolutions.com',
    isActive: true,
    description: 'Personas que ingresan transitoriamente a las sedes de la organización; requieren inducción de ingreso y QR de reporte.'
  },
  {
    id: 'stk-ext-04',
    name: 'Administradora de Riesgos Laborales (ARL Sura)',
    type: 'EXTERNA',
    category: 'ARL',
    contactPerson: 'Asesor Técnico Asignado ARL',
    email: 'asesoria.arl@sura.com.co',
    phone: '01 8000 511 414',
    isActive: true,
    description: 'Asesoría técnica, programas de capacitación, reporte de AT/EL e informes de auditoría legal.'
  },
  {
    id: 'stk-ext-05',
    name: 'Ministerio del Trabajo y Entidades de Vigilancia',
    type: 'EXTERNA',
    category: 'Autoridades y Control',
    contactPerson: 'Dirección Territorial Bogotá / MinTrabajo',
    email: 'notificaciones@mintrabajo.gov.co',
    phone: '+57 (1) 377-9999',
    isActive: true,
    description: 'Reporte legal de accidentes mortales/graves, radicación de estándares mínimos y atención a requerimientos.'
  },
  {
    id: 'stk-ext-06',
    name: 'Comunidad Vecina y Entidades de Socorro (Bomberos/Cruz Roja)',
    type: 'EXTERNA',
    category: 'Comunidad y Socorro',
    contactPerson: 'Estación de Bomberos Local / Policía del Cuadrante',
    email: 'emergencias.locales@bomberos.gov.co',
    phone: '123 / 119',
    isActive: true,
    description: 'Coordinación de planes de ayuda mutua, respuesta a contingencias externas y prevención comunitaria.'
  }
];

export const initialCommunicationChannels: CommunicationChannel[] = [
  {
    id: 'chn-01',
    name: 'Código QR de Reportes Móviles SST (Público / Ágil)',
    type: 'MOVIL',
    description: 'Formulario web responsive accesible desde celular sin usuario ni clave; genera radicado consecutivo inmediato y permite fotos.',
    isActive: true,
    supportsEvidence: true
  },
  {
    id: 'chn-02',
    name: 'Correo Electrónico Institucional y Circulares',
    type: 'DIGITAL',
    description: 'Envío formal de políticas, boletines informativos, convocatorias y respuestas documentadas a partes interesadas.',
    isActive: true,
    supportsEvidence: true
  },
  {
    id: 'chn-03',
    name: 'Carteleras Físicas y Puntos Informativos SST',
    type: 'DOCUMENTAL',
    description: 'Ubicadas en accesos de sedes, comedores y áreas de descanso con código QR impreso, política, comité y números de socorro.',
    isActive: true,
    supportsEvidence: true
  },
  {
    id: 'chn-04',
    name: 'Reuniones Mensuales de Comités (COPASST / CCL)',
    type: 'PRESENCIAL',
    description: 'Sesiones ordinarias y extraordinarias con actas formalizadas, compromisos y seguimiento de hallazgos.',
    isActive: true,
    supportsEvidence: true
  },
  {
    id: 'chn-05',
    name: 'Capacitaciones, Charlas de 5 Minutos e Inducciones',
    type: 'PRESENCIAL',
    description: 'Espacios formativos presenciales y virtuales con listas de asistencia y evaluaciones de comprensión.',
    isActive: true,
    supportsEvidence: true
  },
  {
    id: 'chn-06',
    name: 'Portal Documental / Intranet AGAE SOLUTIONS',
    type: 'DIGITAL',
    description: 'Repositorio centralizado con versiones vigentes de procedimientos, matrices, manuales y formatos controlados.',
    isActive: true,
    supportsEvidence: true
  },
  {
    id: 'chn-07',
    name: 'WhatsApp Corporativo / Mensajería Inmediata SST',
    type: 'DIGITAL',
    description: 'Canal ágil para alertas meteorológicas, recordatorios de simulacros, difusiones preventivas y reportes preliminares.',
    isActive: true,
    supportsEvidence: true
  },
  {
    id: 'chn-08',
    name: 'Buzón Físico / Digital de Sugerencias y Reportes',
    type: 'DOCUMENTAL',
    description: 'Buzones rotulados con apertura mensual documentada mediante acta del COPASST / Vigía.',
    isActive: true,
    supportsEvidence: true
  },
  {
    id: 'chn-09',
    name: 'Línea Telefónica Directa de Emergencias',
    type: 'OTRO',
    description: 'Línea de comunicación de alta disponibilidad para notificación de accidentes graves y activación de brigada.',
    isActive: true,
    supportsEvidence: false
  }
];

export const initialCommunicationMatrix: CommunicationMatrixItem[] = [
  {
    id: 'mat-001',
    code: 'COM-INT-001',
    type: 'INTERNA',
    stakeholderId: 'stk-int-03',
    stakeholderName: 'Trabajadores Directos y Operativos',
    targetAudience: '100% de los trabajadores en todas las sedes y turnos',
    topic: 'Política, Objetivos y Compromisos del SG-SST',
    objective: 'Dar a conocer las directrices fundamentales de SST y asegurar el compromiso individual con la prevención.',
    senderResponsible: 'Representante Legal / Responsable del SG-SST',
    recipient: 'Todos los colaboradores',
    channelId: 'chn-03',
    channelName: 'Carteleras Físicas e Inducción',
    frequency: 'ANUAL',
    scheduledDate: '2026-01-20',
    executionDate: '2026-01-22',
    executorResponsible: 'Responsable del SG-SST',
    evidenceCustodianResponsible: 'Responsable del SG-SST (Archivo Central 20 años)',
    expectedEvidence: 'Registros de divulgación de política firmados, publicación fotográfica en carteleras y boletín #01.',
    relatedAgaeModule: 'Política y Objetivos (2.1.1)',
    status: 'EJECUTADA',
    evidenceUrl: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&q=80',
    evidenceDescription: 'Publicación en carteleras de Sede Principal y Planta, más envío por correo masivo a colaboradores con acuse de recibo.',
    observations: 'Revisada y ratificada en enero de 2026.',
    updatedAt: '2026-01-22 16:30',
    isActive: true
  },
  {
    id: 'mat-002',
    code: 'COM-INT-002',
    type: 'INTERNA',
    stakeholderId: 'stk-int-03',
    stakeholderName: 'Trabajadores Directos y Operativos',
    targetAudience: 'Personal operativo expuesto a riesgos mecánicos, químicos y alturas',
    topic: 'Identificación de Peligros, Evaluación de Riesgos y Controles (GTC 45)',
    objective: 'Socializar los peligros identificados en los puestos de trabajo y las medidas de control adoptadas.',
    senderResponsible: 'Responsable del SG-SST / Líderes de Área',
    recipient: 'Personal de planta y centros logísticos',
    channelId: 'chn-05',
    channelName: 'Charlas de 5 Minutos y Capacitaciones',
    frequency: 'SEMESTRAL',
    scheduledDate: '2026-03-15',
    executionDate: '2026-03-18',
    executorResponsible: 'Líderes de Área / SST',
    evidenceCustodianResponsible: 'Responsable del SG-SST',
    expectedEvidence: 'Listados de asistencia a charlas de seguridad, formato de socialización GTC 45 firmado y cartillas.',
    relatedAgaeModule: 'Matriz de Peligros GTC 45 (4.1.1)',
    status: 'EJECUTADA',
    evidenceUrl: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&q=80',
    evidenceDescription: 'Socialización realizada en turnos diurno y nocturno con participación de 142 trabajadores.',
    observations: 'Se reforzó el uso del QR para reporte de condiciones inseguras detectadas.',
    updatedAt: '2026-03-18 11:20',
    isActive: true
  },
  {
    id: 'mat-003',
    code: 'COM-INT-003',
    type: 'INTERNA',
    stakeholderId: 'stk-int-01',
    stakeholderName: 'Alta Dirección / Representante Legal',
    targetAudience: 'Gerencia General, Junta Directiva y COPASST',
    topic: 'Rendición de Cuentas sobre el Desempeño del SG-SST y Plan Anual de Trabajo',
    objective: 'Presentar avances del Plan Anual, ejecución presupuestal, accidentalidad y eficacia de controles.',
    senderResponsible: 'Responsable del SG-SST',
    recipient: 'Alta Dirección y COPASST',
    channelId: 'chn-04',
    channelName: 'Reunión Extraordinaria y Presentación Ejecutiva',
    frequency: 'SEMESTRAL',
    scheduledDate: '2026-06-30',
    executorResponsible: 'Responsable del SG-SST',
    evidenceCustodianResponsible: 'Responsable del SG-SST',
    expectedEvidence: 'Acta de Rendición de Cuentas firmada con anexos de indicadores y tablero gerencial.',
    relatedAgaeModule: 'Rendición de Cuentas (2.3.1) y Plan de Trabajo (2.2.1)',
    status: 'PROGRAMADA',
    observations: 'Cierre del primer semestre 2026 programado.',
    updatedAt: '2026-02-01 09:00',
    isActive: true
  },
  {
    id: 'mat-004',
    code: 'COM-INT-004',
    type: 'INTERNA',
    stakeholderId: 'stk-int-04',
    stakeholderName: 'COPASST (Comité Paritario de SST)',
    targetAudience: 'Miembros principales y suplentes del comité',
    topic: 'Lecciones Aprendidas de Incidentes y Accidentes de Trabajo',
    objective: 'Divulgar causas de incidentes ocurridos y medidas preventivas para evitar su repetición.',
    senderResponsible: 'Equipo Investigador / Responsable SST',
    recipient: 'COPASST y jefaturas de área',
    channelId: 'chn-04',
    channelName: 'Sesión Ordinaria COPASST y Flash Informativo',
    frequency: 'CUANDO_OCURRA',
    scheduledDate: '2026-04-10',
    executionDate: '2026-04-12',
    executorResponsible: 'Presidente COPASST / Responsable SST',
    evidenceCustodianResponsible: 'Secretario COPASST / SST',
    expectedEvidence: 'Flash de seguridad publicado en carteleras y acta de sesión ordinaria con análisis de causa.',
    relatedAgaeModule: 'Investigación de Accidentes (3.2.1) y COPASST (1.1.4)',
    status: 'EJECUTADA',
    evidenceDescription: 'Flash Informativo divulgado tras incidente por piso resbaloso en bodega.',
    observations: 'Se derivó acción preventiva en ACPM para mantenimiento de drenajes.',
    updatedAt: '2026-04-12 17:45',
    isActive: true
  },
  {
    id: 'mat-005',
    code: 'COM-INT-005',
    type: 'INTERNA',
    stakeholderId: 'stk-int-03',
    stakeholderName: 'Trabajadores Directos y Operativos',
    targetAudience: 'Totalidad de trabajadores, contratistas y visitantes presentes',
    topic: 'Mecanismo de Reporte Inmediato de Peligros y Condiciones Inseguras mediante QR',
    objective: 'Capacitar a todo el personal en el escaneo del QR móvil y la importancia del reporte oportuno.',
    senderResponsible: 'Responsable del SG-SST',
    recipient: 'Todos los trabajadores',
    channelId: 'chn-01',
    channelName: 'Código QR de Reportes Móviles y Carteleras',
    frequency: 'PERMANENTE',
    scheduledDate: '2026-01-15',
    executionDate: '2026-01-15',
    executorResponsible: 'Responsable del SG-SST',
    evidenceCustodianResponsible: 'Responsable del SG-SST',
    expectedEvidence: 'Afiches de QR ubicados en 12 frentes de trabajo, registro de pruebas de reporte y tutorial móvil.',
    relatedAgaeModule: 'Centro de Reportes QR (2.5.1) e Inspecciones',
    status: 'EJECUTADA',
    evidenceUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80',
    evidenceDescription: 'QRs impresos y plastificados en carteleras, áreas de empaque, cafetería y recepción.',
    observations: 'Canal en operación continua 24/7.',
    updatedAt: '2026-01-15 14:00',
    isActive: true
  },
  {
    id: 'mat-006',
    code: 'COM-INT-006',
    type: 'INTERNA',
    stakeholderId: 'stk-int-06',
    stakeholderName: 'Brigada de Emergencias y Primeros Auxilios',
    targetAudience: 'Brigadistas, coordinadores de evacuación y directores de simulacro',
    topic: 'Plan de Evacuación, Simulacro Nacional y Rutas de Escape',
    objective: 'Socializar procedimientos operativos normalizados (PONs) y coordinar el ejercicio de evacuación.',
    senderResponsible: 'Jefe de Brigada / Responsable SST',
    recipient: 'Brigadistas y líderes de piso',
    channelId: 'chn-05',
    channelName: 'Taller Práctico y Pruebas de Sirena',
    frequency: 'SEMESTRAL',
    scheduledDate: '2026-05-20',
    executorResponsible: 'Líder de Brigada',
    evidenceCustodianResponsible: 'Responsable del SG-SST',
    expectedEvidence: 'Acta de planeación de simulacro, planos de evacuación actualizados y cronograma.',
    relatedAgaeModule: 'Plan de Emergencias (5.1.1)',
    status: 'PROGRAMADA',
    observations: 'Coordinado con simulacro distrital.',
    updatedAt: '2026-02-15 10:00',
    isActive: true
  },
  {
    id: 'mat-007',
    code: 'COM-EXT-001',
    type: 'EXTERNA',
    stakeholderId: 'stk-ext-01',
    stakeholderName: 'Contratistas y Subcontratistas en Sede',
    targetAudience: 'Empresas contratistas de mantenimiento, aseo, vigilancia y obras civiles',
    topic: 'Manual de SST para Contratistas, Pago de Seguridad Social y Permisos de Alto Riesgo',
    objective: 'Exigir el cumplimiento estricto de estándares legales antes del inicio de labores en frentes de trabajo.',
    senderResponsible: 'Responsable del SG-SST / Área de Compras',
    recipient: 'Representantes legales y supervisores de contratistas',
    channelId: 'chn-02',
    channelName: 'Correo Electrónico e Inducción de Ingreso',
    frequency: 'PERMANENTE',
    scheduledDate: '2026-01-10',
    executionDate: '2026-01-12',
    executorResponsible: 'Responsable SST / Supervisores de Contrato',
    evidenceCustodianResponsible: 'Responsable del SG-SST',
    expectedEvidence: 'Planillas PILA verificadas, inducciones de contratistas registradas y firmas de compromiso de SST.',
    relatedAgaeModule: 'Gestión de Contratistas (2.6.1) y PILA (1.1.3)',
    status: 'EJECUTADA',
    evidenceDescription: '18 empresas contratistas notificadas y vinculadas con validación previa de ARL nivel de riesgo.',
    observations: 'Auditoría mensual a planillas PILA activa.',
    updatedAt: '2026-01-12 18:00',
    isActive: true
  },
  {
    id: 'mat-008',
    code: 'COM-EXT-002',
    type: 'EXTERNA',
    stakeholderId: 'stk-ext-04',
    stakeholderName: 'Administradora de Riesgos Laborales (ARL Sura)',
    targetAudience: 'Área técnica y médica de la ARL',
    topic: 'Reporte Legal de Accidentes de Trabajo (FURAT) e Investigaciones Técnicas',
    objective: 'Reportar eventos dentro de los dos (2) días hábiles siguientes y remitir informe técnico de investigación.',
    senderResponsible: 'Responsable del SG-SST',
    recipient: 'ARL Sura',
    channelId: 'chn-02',
    channelName: 'Portal Virtual ARL y Correo Electrónico',
    frequency: 'CUANDO_OCURRA',
    scheduledDate: '2026-04-15',
    executionDate: '2026-04-16',
    executorResponsible: 'Responsable del SG-SST',
    evidenceCustodianResponsible: 'Responsable del SG-SST',
    expectedEvidence: 'Radicado FURAT electrónico, soporte de envío de investigación en formato oficial de 15 días.',
    relatedAgaeModule: 'Investigación de Accidentes (3.2.1)',
    status: 'EJECUTADA',
    evidenceDescription: 'Radicado FURAT #2026-09817 remitido oportunamente a la ARL.',
    observations: 'Cumplimiento dentro de las 48 horas de ley.',
    updatedAt: '2026-04-16 15:30',
    isActive: true
  },
  {
    id: 'mat-009',
    code: 'COM-EXT-003',
    type: 'EXTERNA',
    stakeholderId: 'stk-ext-03',
    stakeholderName: 'Visitantes, Clientes y Terceros Autorizados',
    targetAudience: 'Visitantes que ingresan a frentes de trabajo o áreas administrativas',
    topic: 'Folleto de Seguridad, Rutas de Evacuación y Prohibición de Tránsito no Autorizado',
    objective: 'Asegurar que los visitantes conozcan normas básicas de seguridad y el punto de encuentro en caso de alarma.',
    senderResponsible: 'Personal de Recepción y Vigilancia',
    recipient: 'Visitantes individuales',
    channelId: 'chn-03',
    channelName: 'Folleto Impreso de Ingreso y Escarapela con QR',
    frequency: 'PERMANENTE',
    scheduledDate: '2026-01-05',
    executionDate: '2026-01-05',
    executorResponsible: 'Recepción',
    evidenceCustodianResponsible: 'Responsable del SG-SST',
    expectedEvidence: 'Libro de registro de visitantes firmado con confirmación de lectura de normas de SST.',
    relatedAgaeModule: 'Procedimiento de Comunicación (2.5.1)',
    status: 'EJECUTADA',
    evidenceDescription: 'Folleto entregado en recepción a todo visitante junto con escarapela.',
    observations: 'Procedimiento estandarizado en recepción.',
    updatedAt: '2026-01-05 08:30',
    isActive: true
  },
  {
    id: 'mat-010',
    code: 'COM-EXT-004',
    type: 'EXTERNA',
    stakeholderId: 'stk-ext-05',
    stakeholderName: 'Ministerio del Trabajo y Entidades de Vigilancia',
    targetAudience: 'Inspectores de Trabajo y Seguridad Social',
    topic: 'Radicación de Autoevaluación de Estándares Mínimos (Res. 0312 de 2019)',
    objective: 'Cumplir con el reporte anual oficial de estándares mínimos en el aplicativo web de MinTrabajo.',
    senderResponsible: 'Representante Legal / Responsable del SG-SST',
    recipient: 'Fondo de Riesgos Laborales / MinTrabajo',
    channelId: 'chn-06',
    channelName: 'Plataforma Oficial Web MinTrabajo',
    frequency: 'ANUAL',
    scheduledDate: '2026-01-30',
    executionDate: '2026-01-29',
    executorResponsible: 'Responsable del SG-SST',
    evidenceCustodianResponsible: 'Responsable del SG-SST',
    expectedEvidence: 'Constancia oficial de radicación emitida por la plataforma de MinTrabajo con puntaje obtenido.',
    relatedAgaeModule: 'Evaluación Inicial (2.1.3)',
    status: 'EJECUTADA',
    evidenceUrl: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&q=80',
    evidenceDescription: 'Radicación anual efectuada con calificación del 92.5% (Cumplimiento Aceptable).',
    observations: 'Certificado de registro archivado formalmente.',
    updatedAt: '2026-01-29 17:00',
    isActive: true
  }
];

export const initialCommunicationProcedure: CommunicationProcedure = {
  code: 'PR-SGSST-COM-001',
  version: '1.0',
  title: 'Procedimiento de Mecanismos de Comunicación Interna y Externa en SST',
  effectiveDate: '2026-01-15',
  status: 'APROBADO',
  reviewedBy: 'Ing. Marcela Rincón Ortiz (Especialista en SST - Lic. 08941)',
  reviewDate: '2026-01-14',
  approvedBy: 'Lic. Fernando Ortiz Salazar (Representante Legal)',
  approvalDate: '2026-01-15',
  sections: [
    {
      id: 'sec-01',
      number: '1',
      title: 'Objetivo',
      content: 'Establecer, documentar, implementar y mantener mecanismos eficaces de comunicación interna y externa en Seguridad y Salud en el Trabajo para AGAE SOLUTIONS, garantizando la recepción, trámite, análisis y respuesta oportuna de inquietudes, ideas, peligros, actos, condiciones inseguras y sugerencias de los trabajadores y partes interesadas, en estricto cumplimiento del Decreto 1072 de 2015 (Art. 2.2.4.6.14) y la Resolución 0312 de 2019 (Estándar 2.5.1).',
      defaultContent: 'Establecer, documentar, implementar y mantener mecanismos eficaces de comunicación interna y externa en Seguridad y Salud en el Trabajo para AGAE SOLUTIONS, garantizando la recepción, trámite, análisis y respuesta oportuna de inquietudes, ideas, peligros, actos, condiciones inseguras y sugerencias de los trabajadores y partes interesadas, en estricto cumplimiento del Decreto 1072 de 2015 (Art. 2.2.4.6.14) y la Resolución 0312 de 2019 (Estándar 2.5.1).',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-02',
      number: '2',
      title: 'Alcance',
      content: 'Aplica a todas las sedes, centros de trabajo, procesos, actividades operativas y administrativas de la organización, cubriendo a todos los trabajadores directos, personal en misión, contratistas, subcontratistas, proveedores, clientes, visitantes y autoridades públicas.',
      defaultContent: 'Aplica a todas las sedes, centros de trabajo, procesos, actividades operativas y administrativas de la organización, cubriendo a todos los trabajadores directos, personal en misión, contratistas, subcontratistas, proveedores, clientes, visitantes y autoridades públicas.',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-03',
      number: '3',
      title: 'Referencias Normativas',
      content: '• Decreto Único Reglamentario 1072 de 2015: Artículo 2.2.4.6.14 (Comunicación en el SG-SST), Artículo 2.2.4.6.13 (Conservación de documentos 20 años) y Artículo 2.2.4.6.26 (Gestión del cambio).\n• Resolución 0312 de 2019: Estándar 2.5.1 (Mecanismos de comunicación interna y externa en SST).\n• Ley 1581 de 2012 y Decreto 1377 de 2013: Régimen General de Protección de Datos Personales (Habeas Data).\n• Resolución 3461 de 2025: Comité de Convivencia Laboral y canales confidenciales.\n• Resolución 2400 de 1979: Estatuto de Seguridad Industrial.',
      defaultContent: '• Decreto Único Reglamentario 1072 de 2015: Artículo 2.2.4.6.14 (Comunicación en el SG-SST), Artículo 2.2.4.6.13 (Conservación de documentos 20 años) y Artículo 2.2.4.6.26 (Gestión del cambio).\n• Resolución 0312 de 2019: Estándar 2.5.1 (Mecanismos de comunicación interna y externa en SST).\n• Ley 1581 de 2012 y Decreto 1377 de 2013: Régimen General de Protección de Datos Personales (Habeas Data).\n• Resolución 3461 de 2025: Comité de Convivencia Laboral y canales confidenciales.\n• Resolución 2400 de 1979: Estatuto de Seguridad Industrial.',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-04',
      number: '4',
      title: 'Definiciones Clave',
      content: '• Comunicación Interna: Intercambio de información sobre SST entre los diferentes niveles, áreas y personas de la empresa (trabajadores, comités, gerencia).\n• Comunicación Externa: Flujo de información entre la empresa y partes externas (ARL, contratistas, autoridades, comunidad, clientes).\n• Acto Inseguro: Comportamiento humano que se aparta de una norma de seguridad aceptada y puede generar un incidente o accidente.\n• Condición Insegura: Situación física en el entorno laboral (instalaciones, equipos, orden y aseo) que puede desencadenar un accidente.\n• Peligro: Fuente, situación o acto con potencial de causar daño en la salud de los trabajadores o daño a la propiedad.\n• Incidente de Trabajo: Suceso acaecido en el curso del trabajo o en relación con este, que tuvo el potencial de ser un accidente, en el que hubo personas involucradas sin que sufrieran lesiones.',
      defaultContent: '• Comunicación Interna: Intercambio de información sobre SST entre los diferentes niveles, áreas y personas de la empresa (trabajadores, comités, gerencia).\n• Comunicación Externa: Flujo de información entre la empresa y partes externas (ARL, contratistas, autoridades, comunidad, clientes).\n• Acto Inseguro: Comportamiento humano que se aparta de una norma de seguridad aceptada y puede generar un incidente o accidente.\n• Condición Insegura: Situación física en el entorno laboral (instalaciones, equipos, orden y aseo) que puede desencadenar un accidente.\n• Peligro: Fuente, situación o acto con potencial de causar daño en la salud de los trabajadores o daño a la propiedad.\n• Incidente de Trabajo: Suceso acaecido en el curso del trabajo o en relación con este, que tuvo el potencial de ser un accidente, en el que hubo personas involucradas sin que sufrieran lesiones.',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-05',
      number: '5',
      title: 'Responsabilidades en el Sistema de Comunicación',
      content: '• Alta Dirección: Garantizar los recursos financieros, tecnológicos y humanos para mantener los canales de comunicación y revisar los resultados de eficacia anualmente.\n• Responsable del SG-SST: Administrar la Matriz de Comunicaciones, coordinar la bandeja de reportes QR, emitir respuestas a los reportantes, derivar acciones a la matriz central de ACPM y conservar las evidencias.\n• COPASST / Vigía de SST: Conocer los reportes de actos y condiciones inseguras, participar en las inspecciones, tramitar inquietudes de los trabajadores y verificar la eficacia de los canales.\n• Jefes y Supervisores de Área: Atender y dar solución inmediata a condiciones inseguras en su área, fomentar el uso del reporte por QR y facilitar la participación de sus colaboradores.\n• Trabajadores y Contratistas: Notificar oportunamente cualquier acto, condición insegura, incidente o peligro que observe en su entorno mediante el código QR o canal habilitado.',
      defaultContent: '• Alta Dirección: Garantizar los recursos financieros, tecnológicos y humanos para mantener los canales de comunicación y revisar los resultados de eficacia anualmente.\n• Responsable del SG-SST: Administrar la Matriz de Comunicaciones, coordinar la bandeja de reportes QR, emitir respuestas a los reportantes, derivar acciones a la matriz central de ACPM y conservar las evidencias.\n• COPASST / Vigía de SST: Conocer los reportes de actos y condiciones inseguras, participar en las inspecciones, tramitar inquietudes de los trabajadores y verificar la eficacia de los canales.\n• Jefes y Supervisores de Área: Atender y dar solución inmediata a condiciones inseguras en su área, fomentar el uso del reporte por QR y facilitar la participación de sus colaboradores.\n• Trabajadores y Contratistas: Notificar oportunamente cualquier acto, condición insegura, incidente o peligro que observe en su entorno mediante el código QR o canal habilitado.',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-06',
      number: '6',
      title: 'Identificación de Necesidades de Comunicación y Partes Interesadas',
      content: 'La organización mantiene actualizado el catálogo de partes interesadas internas y externas, evaluando periódicamente sus necesidades de información, expectativas de consulta y requisitos normativos específicos. Esta identificación se articula con la Matriz de Requisitos Legales (2.4.1) y la Matriz de Peligros GTC 45 (4.1.1).',
      defaultContent: 'La organización mantiene actualizado el catálogo de partes interesadas internas y externas, evaluando periódicamente sus necesidades de información, expectativas de consulta y requisitos normativos específicos. Esta identificación se articula con la Matriz de Requisitos Legales (2.4.1) y la Matriz de Peligros GTC 45 (4.1.1).',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-07',
      number: '7',
      title: 'Canales y Medios de Comunicación Disponibles',
      content: 'Se establecen canales formales adaptados al perfil sociodemográfico de los trabajadores:\n1. Código QR público en carteleras y puestos de trabajo.\n2. Correo institucional (sst@agaesolutions.com).\n3. Carteleras físicas informativas y pantallas digitales en zonas comunes.\n4. Reuniones mensuales del COPASST y Comités de Seguridad.\n5. Charlas de seguridad de 5 minutos al inicio de jornada.\n6. Portal documental en línea de AGAE SOLUTIONS.\n7. Buzones físicos de sugerencias con apertura mensual documentada.',
      defaultContent: 'Se establecen canales formales adaptados al perfil sociodemográfico de los trabajadores:\n1. Código QR público en carteleras y puestos de trabajo.\n2. Correo institucional (sst@agaesolutions.com).\n3. Carteleras físicas informativas y pantallas digitales en zonas comunes.\n4. Reuniones mensuales del COPASST y Comités de Seguridad.\n5. Charlas de seguridad de 5 minutos al inicio de jornada.\n6. Portal documental en línea de AGAE SOLUTIONS.\n7. Buzones físicos de sugerencias con apertura mensual documentada.',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-08',
      number: '8',
      title: 'Procedimiento de Comunicación Interna',
      content: 'Toda comunicación interna debe responder a las siguientes preguntas metodológicas:\n• ¿QUÉ se comunica?: Tema, objetivo y mensaje claro.\n• ¿QUIÉN comunica?: Emisor formal autorizado (Gerencia, Líder SST, Líder de Proceso).\n• ¿A QUIÉN se comunica?: Grupo objetivo o población destinataria específica.\n• ¿POR CUÁL CANAL?: Medio oficial pertinente para garantizar el alcance.\n• ¿CUÁNDO se comunica?: Frecuencia, periodicidad o momento del ciclo SG-SST.\n• ¿QUIÉN CONSERVA LA EVIDENCIA?: Responsable de archivo y medio de custodia.',
      defaultContent: 'Toda comunicación interna debe responder a las siguientes preguntas metodológicas:\n• ¿QUÉ se comunica?: Tema, objetivo y mensaje claro.\n• ¿QUIÉN comunica?: Emisor formal autorizado (Gerencia, Líder SST, Líder de Proceso).\n• ¿A QUIÉN se comunica?: Grupo objetivo o población destinataria específica.\n• ¿POR CUÁL CANAL?: Medio oficial pertinente para garantizar el alcance.\n• ¿CUÁNDO se comunica?: Frecuencia, periodicidad o momento del ciclo SG-SST.\n• ¿QUIÉN CONSERVA LA EVIDENCIA?: Responsable de archivo y medio de custodia.',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-09',
      number: '9',
      title: 'Procedimiento de Comunicación Externa y Relacionamiento Institucional',
      content: 'Las comunicaciones externas con ARL, MinTrabajo, autoridades sanitarias, ambientales y comunidad deben ser centralizadas por el Responsable del SG-SST y la Gerencia General. Toda solicitud formal recibida debe ser radicada con fecha, hora, asunto y asignada con plazo máximo legal de respuesta (máximo 10 a 15 días hábiles según Código de Procedimiento Administrativo y Contencioso Administrativo).',
      defaultContent: 'Las comunicaciones externas con ARL, MinTrabajo, autoridades sanitarias, ambientales y comunidad deben ser centralizadas por el Responsable del SG-SST y la Gerencia General. Toda solicitud formal recibida debe ser radicada con fecha, hora, asunto y asignada con plazo máximo legal de respuesta (máximo 10 a 15 días hábiles según Código de Procedimiento Administrativo y Contencioso Administrativo).',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-10',
      number: '10',
      title: 'Recepción, Registro, Análisis y Plazos de Respuesta',
      content: 'Toda comunicación o reporte recibido es ingresado al registro centralizado con código consecutivo. Los plazos estándar para respuesta y tratamiento son:\n• Riesgo Grave e Inminente: Intervención inmediata (máximo 2 a 4 horas).\n• Reportes QR de prioridad Alta: Evaluación dentro de las 24 horas hábiles.\n• Reportes QR de prioridad Media: Evaluación dentro de las 72 horas hábiles.\n• Sugerencias y solicitudes ordinarias: Respuesta formal en máximo 10 días calendario.\nLa respuesta debe comunicarse al reportante si dejó datos de contacto autorizados.',
      defaultContent: 'Toda comunicación o reporte recibido es ingresado al registro centralizado con código consecutivo. Los plazos estándar para respuesta y tratamiento son:\n• Riesgo Grave e Inminente: Intervención inmediata (máximo 2 a 4 horas).\n• Reportes QR de prioridad Alta: Evaluación dentro de las 24 horas hábiles.\n• Reportes QR de prioridad Media: Evaluación dentro de las 72 horas hábiles.\n• Sugerencias y solicitudes ordinarias: Respuesta formal en máximo 10 días calendario.\nLa respuesta debe comunicarse al reportante si dejó datos de contacto autorizados.',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-11',
      number: '11',
      title: 'Mecanismos de Participación y Consulta de los Trabajadores',
      content: 'En cumplimiento del artículo 2.2.4.6.14 Parágrafo 1 del Decreto 1072 de 2015, los trabajadores son consultados activamente en la formulación de políticas, identificación de peligros, elección del COPASST, planeación de capacitaciones y evaluación del desempeño. El COPASST sesiona mensualmente y revisa los reportes recibidos para proponer medidas correctivas.',
      defaultContent: 'En cumplimiento del artículo 2.2.4.6.14 Parágrafo 1 del Decreto 1072 de 2015, los trabajadores son consultados activamente en la formulación de políticas, identificación de peligros, elección del COPASST, planeación de capacitaciones y evaluación del desempeño. El COPASST sesiona mensualmente y revisa los reportes recibidos para proponer medidas correctivas.',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-12',
      number: '12',
      title: 'Centro de Reportes Móviles SST mediante Código QR',
      content: 'Se habilita un código QR único para cada empresa y sede de trabajo. Al ser escaneado con la cámara de cualquier teléfono celular inteligente:\n• Abre un formulario web optimizado para dispositivos móviles sin exigir inicio de sesión ni registro de contraseñas.\n• Asocia automáticamente la empresa y la sede correspondiente.\n• Permite seleccionar el tipo de reporte (Acto inseguro, Condición insegura, Peligro identificado, Incidente, Accidente, Sugerencia de mejora).\n• Permite capturar y adjuntar fotografía del lugar o situación de manera opcional.\n• Ofrece la opción de reporte anónimo o con datos de contacto para retroalimentación.\n• Genera un número consecutivo único de radicado (ejemplo: REP-2026-001) y mensaje de recepción.',
      defaultContent: 'Se habilita un código QR único para cada empresa y sede de trabajo. Al ser escaneado con la cámara de cualquier teléfono celular inteligente:\n• Abre un formulario web optimizado para dispositivos móviles sin exigir inicio de sesión ni registro de contraseñas.\n• Asocia automáticamente la empresa y la sede correspondiente.\n• Permite seleccionar el tipo de reporte (Acto inseguro, Condición insegura, Peligro identificado, Incidente, Accidente, Sugerencia de mejora).\n• Permite capturar y adjuntar fotografía del lugar o situación de manera opcional.\n• Ofrece la opción de reporte anónimo o con datos de contacto para retroalimentación.\n• Genera un número consecutivo único de radicado (ejemplo: REP-2026-001) y mensaje de recepción.',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-13',
      number: '13',
      title: 'Tratamiento, Priorización e Integración con la Matriz Central de ACPM',
      content: 'El Responsable del SG-SST evalúa cada reporte en la bandeja administrativa. Si el análisis técnico determina que el hallazgo es recurrente, sistemático o de alto impacto potencial:\n• Se selecciona la opción "Generar acción en ACPM".\n• El sistema transmite la información del reporte a la única Matriz Central de ACPM de AGAE SOLUTIONS (código consecutivo, radicado, sede, descripción, fotos, responsable).\n• Se vincula bidireccionalmente el ID de la ACPM con el reporte original.\n• El estado de avance y cierre de la ACPM se refleja en el reporte.\n• Ningún reporte se cerrará simplemente por abrir una ACPM; su cierre formal requerirá la comprobación de la solución efectiva y verificación de eficacia.',
      defaultContent: 'El Responsable del SG-SST evalúa cada reporte en la bandeja administrativa. Si el análisis técnico determina que el hallazgo es recurrente, sistemático o de alto impacto potencial:\n• Se selecciona la opción "Generar acción en ACPM".\n• El sistema transmite la información del reporte a la única Matriz Central de ACPM de AGAE SOLUTIONS (código consecutivo, radicado, sede, descripción, fotos, responsable).\n• Se vincula bidireccionalmente el ID de la ACPM con el reporte original.\n• El estado de avance y cierre de la ACPM se refleja en el reporte.\n• Ningún reporte se cerrará simplemente por abrir una ACPM; su cierre formal requerirá la comprobación de la solución efectiva y verificación de eficacia.',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-14',
      number: '14',
      title: 'Protocolo Diferenciado ante Riesgo Grave e Inminente y Emergencias',
      content: 'El formulario de reporte QR y los afiches físicos advierten expresamente: "ESTE FORMULARIO NO REEMPLAZA LA ATENCIÓN INMEDIATA DE EMERGENCIAS MÉDICAS O INCENDIOS".\nAnte una situación de riesgo grave e inminente para la vida o integridad física:\n1. El trabajador debe detener la labor de inmediato y alejarse de la zona de peligro (derecho a detener el trabajo peligroso).\n2. Notificar inmediatamente por vía telefónica o radial a la brigada de emergencia o supervisor de piso.\n3. Se activan los números de emergencia (123, Bomberos, ARL Sura).\n4. El reporte QR se diligencia posteriormente para documentar la lección aprendida y gestionar la ACPM requerida.',
      defaultContent: 'El formulario de reporte QR y los afiches físicos advierten expresamente: "ESTE FORMULARIO NO REEMPLAZA LA ATENCIÓN INMEDIATA DE EMERGENCIAS MÉDICAS O INCENDIOS".\nAnte una situación de riesgo grave e inminente para la vida o integridad física:\n1. El trabajador debe detener la labor de inmediato y alejarse de la zona de peligro (derecho a detener el trabajo peligroso).\n2. Notificar inmediatamente por vía telefónica o radial a la brigada de emergencia o supervisor de piso.\n3. Se activan los números de emergencia (123, Bomberos, ARL Sura).\n4. El reporte QR se diligencia posteriormente para documentar la lección aprendida y gestionar la ACPM requerida.',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-15',
      number: '15',
      title: 'Conservación de Evidencias y Retención Documental',
      content: 'Conforme al Artículo 2.2.4.6.13 del Decreto 1072 de 2015, todas las actas de comités, matriz de comunicaciones, evidencias de divulgación, registros de entrega de información y reportes de investigación se conservan digitalmente durante un periodo mínimo de veinte (20) años contados a partir del cese de la relación laboral o del ejercicio del periodo evaluado, integrándose al Módulo de Archivo Central (Estándar 2.2.1).',
      defaultContent: 'Conforme al Artículo 2.2.4.6.13 del Decreto 1072 de 2015, todas las actas de comités, matriz de comunicaciones, evidencias de divulgación, registros de entrega de información y reportes de investigación se conservan digitalmente durante un periodo mínimo de veinte (20) años contados a partir del cese de la relación laboral o del ejercicio del periodo evaluado, integrándose al Módulo de Archivo Central (Estándar 2.2.1).',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-16',
      number: '16',
      title: 'Protección de Datos Personales, Tratamiento Ético y Confidencialidad',
      content: 'Los datos de contacto recolectados en los formularios de reporte están amparados por la Ley 1581 de 2012 de Protección de Datos Personales. La organización garantiza que no habrá represalias contra ningún trabajador que reporte condiciones de riesgo, actos inseguros o incidentes de buena fe. Las comunicaciones dirigidas al Comité de Convivencia Laboral gozan de estricta reserva legal y expediente separado conforme a la Res. 3461 de 2025.',
      defaultContent: 'Los datos de contacto recolectados en los formularios de reporte están amparados por la Ley 1581 de 2012 de Protección de Datos Personales. La organización garantiza que no habrá represalias contra ningún trabajador que reporte condiciones de riesgo, actos inseguros o incidentes de buena fe. Las comunicaciones dirigidas al Comité de Convivencia Laboral gozan de estricta reserva legal y expediente separado conforme a la Res. 3461 de 2025.',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-17',
      number: '17',
      title: 'Medición y Evaluación Periódica de la Eficacia de los Mecanismos',
      content: 'Anualmente o semestralmente, el Responsable del SG-SST aplica encuestas de percepción y pruebas muestrales de comprensión a los trabajadores para determinar:\n1. Nivel de conocimiento de los canales de comunicación y código QR.\n2. Facilidad de acceso y confianza en el mecanismo de reporte.\n3. Percepción sobre la oportunidad y calidad de las respuestas brindadas.\n4. Comprensión real de los temas divulgados (política, peligros, emergencias).\nUn mecanismo no se considera eficaz por el mero hecho de haberse emitido o publicado un comunicado; debe verificarse su impacto preventivo y comprensión.',
      defaultContent: 'Anualmente o semestralmente, el Responsable del SG-SST aplica encuestas de percepción y pruebas muestrales de comprensión a los trabajadores para determinar:\n1. Nivel de conocimiento de los canales de comunicación y código QR.\n2. Facilidad de acceso y confianza en el mecanismo de reporte.\n3. Percepción sobre la oportunidad y calidad de las respuestas brindadas.\n4. Comprensión real de los temas divulgados (política, peligros, emergencias).\nUn mecanismo no se considera eficaz por el mero hecho de haberse emitido o publicado un comunicado; debe verificarse su impacto preventivo y comprensión.',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    },
    {
      id: 'sec-18',
      number: '18',
      title: 'Control de Cambios y Aprobaciones del Procedimiento',
      content: 'Cualquier modificación al presente documento debe ser registrada en la tabla de control de cambios, revisada por el Responsable del SG-SST y aprobada por la Gerencia General antes de su publicación en el listado maestro de documentos controlados.',
      defaultContent: 'Cualquier modificación al presente documento debe ser registrada en la tabla de control de cambios, revisada por el Responsable del SG-SST y aprobada por la Gerencia General antes de su publicación en el listado maestro de documentos controlados.',
      isEdited: false,
      updatedAt: '2026-01-15 08:00'
    }
  ]
};

export const initialQrReports: SstQrReport[] = [
  {
    id: 'rep-001',
    consecutive: 'REP-2026-001',
    companyId: 'org-01',
    companyName: 'AGAE SOLUTIONS S.A.S.',
    siteId: 'site-01',
    siteName: 'Sede Principal Bogotá',
    reportDate: '2026-03-02 09:15',
    reportType: 'CONDICION_INSEGURA',
    location: 'Área de Almacén y Empaque - Pasillo Central 2',
    description: 'Cables eléctricos de canaleta de potencia sueltos y sobre el piso, expuestos al paso peatonal y carretillas manuales.',
    affectedPeople: 'Operarios de bodega y personal de logística (aprox. 8 personas)',
    estimatedRisk: 'ALTO',
    immediateActionTaken: 'Se acordonó preventivamente con cinta de peligro amarilla y se informó al supervisor de mantenimiento.',
    evidencePhotoUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80',
    isAnonymous: false,
    reporterName: 'Carlos Eduardo Gómez',
    reporterPhone: '315 789 4521',
    reporterEmail: 'carlos.gomez@agaesolutions.com',
    reporterRole: 'Operario de Almacén',
    priority: 'ALTA',
    status: 'VINCULADO_ACPM',
    assignedResponsible: 'Ing. Mantenimiento Eléctrico',
    assignedDate: '2026-03-02 10:30',
    dueDate: '2026-03-05',
    isGraveOrImminentRisk: false,
    requiresImmediateCorrection: true,
    requiresInspection: true,
    requiresHazardMatrixReview: false,
    requiresFormalInvestigation: false,
    requiresAcpm: true,
    linkedAcpmId: 'acpm-02',
    linkedAcpmCode: 'ACPM-2026-002',
    internalNotes: [
      {
        id: 'note-01',
        author: 'Ing. Marcela Rincón (SST)',
        date: '2026-03-02 10:00',
        comment: 'Reporte validado en campo. Se derivó acción a la matriz central de ACPM para canalización definitiva.'
      }
    ],
    updatedAt: '2026-03-02 10:30'
  },
  {
    id: 'rep-002',
    consecutive: 'REP-2026-002',
    companyId: 'org-01',
    companyName: 'AGAE SOLUTIONS S.A.S.',
    siteId: 'site-02',
    siteName: 'Planta de Operaciones Funza',
    reportDate: '2026-03-10 14:40',
    reportType: 'ACTO_INSEGURO',
    location: 'Muelle de Carga y Descarga #3',
    description: 'Conductor de vehículo de carga tercerizado transitando sobre plataforma de muelle sin casco ni calzado de seguridad durante maniobra de montacargas.',
    affectedPeople: 'Conductor y cuadrilla de cargue',
    estimatedRisk: 'ALTO',
    immediateActionTaken: 'El auxiliar de recibo detuvo la maniobra y exigió la colocación de EPP antes de reanudar el descargue.',
    evidencePhotoUrl: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&q=80',
    isAnonymous: true,
    priority: 'ALTA',
    status: 'ATENDIDO_PENDIENTE_VERIFICACION',
    assignedResponsible: 'Coordinador de Logística y Despachos',
    assignedDate: '2026-03-10 15:10',
    dueDate: '2026-03-12',
    isGraveOrImminentRisk: false,
    requiresImmediateCorrection: true,
    requiresInspection: false,
    requiresHazardMatrixReview: false,
    requiresFormalInvestigation: false,
    requiresAcpm: false,
    internalNotes: [
      {
        id: 'note-02',
        author: 'Ing. Marcela Rincón (SST)',
        date: '2026-03-10 16:00',
        comment: 'Se remitió llamado de atención a la empresa transportadora contratista recordando el protocolo de ingreso de conductores.'
      }
    ],
    updatedAt: '2026-03-11 08:30'
  },
  {
    id: 'rep-003',
    consecutive: 'REP-2026-003',
    companyId: 'org-01',
    companyName: 'AGAE SOLUTIONS S.A.S.',
    siteId: 'site-01',
    siteName: 'Sede Principal Bogotá',
    reportDate: '2026-03-18 11:20',
    reportType: 'PROPUESTA_MEJORA',
    location: 'Escaleras de Acceso Torre A (Pisos 1 al 3)',
    description: 'Instalar cintas antideslizantes fotoluminiscentes en los bordes de los escalones y mejorar el contraste visual para evitar tropiezos en caso de corte de energía.',
    affectedPeople: 'Todos los colaboradores y visitantes de la sede',
    estimatedRisk: 'MEDIO',
    isAnonymous: false,
    reporterName: 'Carolina Méndez',
    reporterPhone: '320 456 7812',
    reporterEmail: 'carolina.mendez@agaesolutions.com',
    reporterRole: 'Analista de Talento Humano',
    priority: 'MEDIA',
    status: 'EN_GESTION',
    assignedResponsible: 'Líder de Servicios Generales',
    assignedDate: '2026-03-19 09:00',
    dueDate: '2026-04-15',
    isGraveOrImminentRisk: false,
    requiresImmediateCorrection: false,
    requiresInspection: true,
    requiresHazardMatrixReview: false,
    requiresFormalInvestigation: false,
    requiresAcpm: false,
    internalNotes: [
      {
        id: 'note-03',
        author: 'Líder Servicios Generales',
        date: '2026-03-19 14:00',
        comment: 'Propuesta aprobada. Se incluyó cotización de 35 metros lineales de cinta antideslizante con entrega la próxima semana.'
      }
    ],
    updatedAt: '2026-03-19 14:00'
  },
  {
    id: 'rep-004',
    consecutive: 'REP-2026-004',
    companyId: 'org-01',
    companyName: 'AGAE SOLUTIONS S.A.S.',
    siteId: 'site-02',
    siteName: 'Planta de Operaciones Funza',
    reportDate: '2026-03-25 16:05',
    reportType: 'PELIGRO_IDENTIFICADO',
    location: 'Zona de Mezclado de Solventes - Taller de Mantenimiento',
    description: 'Falta de rótulos del Sistema Globalmente Armonizado (SGA) en tres recipientes secundarios de desengrasante industrial.',
    affectedPeople: 'Mecánicos y auxiliares de mantenimiento (4 personas)',
    estimatedRisk: 'ALTO',
    immediateActionTaken: 'Se identificaron provisionalmente con marcador industrial a la espera de etiquetas oficiales con pictogramas SGA.',
    evidencePhotoUrl: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&q=80',
    isAnonymous: false,
    reporterName: 'Jorge Ramírez',
    reporterPhone: '310 987 6543',
    reporterEmail: 'jorge.ramirez@agaesolutions.com',
    reporterRole: 'Mecánico de Mantenimiento',
    priority: 'ALTA',
    status: 'CERRADO',
    assignedResponsible: 'Responsable del SG-SST',
    assignedDate: '2026-03-26 08:00',
    dueDate: '2026-03-27',
    closedAt: '2026-03-27 15:00',
    closureJustification: 'Se imprimieron e instalaron las etiquetas normalizadas SGA con ficha de datos de seguridad en el puesto.',
    isGraveOrImminentRisk: false,
    requiresImmediateCorrection: true,
    requiresInspection: true,
    requiresHazardMatrixReview: false,
    requiresFormalInvestigation: false,
    requiresAcpm: false,
    internalNotes: [
      {
        id: 'note-04',
        author: 'Ing. Marcela Rincón',
        date: '2026-03-27 15:00',
        comment: 'Cerrado con soporte fotográfico de etiquetas SGA instaladas.'
      }
    ],
    updatedAt: '2026-03-27 15:00'
  },
  {
    id: 'rep-005',
    consecutive: 'REP-2026-005',
    companyId: 'org-01',
    companyName: 'AGAE SOLUTIONS S.A.S.',
    siteId: 'site-01',
    siteName: 'Sede Principal Bogotá',
    reportDate: '2026-04-02 08:30',
    reportType: 'INCIDENTE_TRABAJO',
    location: 'Cafetería y Área de Descanso',
    description: 'Colaboradora resbaló levemente debido a piso húmedo sin señal de prevención ("Piso Húmedo"), logrando sostenerse de la baranda sin sufrir caída ni lesiones corporales.',
    affectedPeople: 'Colaboradora de recepción',
    estimatedRisk: 'MEDIO',
    immediateActionTaken: 'Se solicitó al personal de limpieza colocar de inmediato el cono de advertencia de piso húmedo.',
    isAnonymous: false,
    reporterName: 'Diana Paola Silva',
    reporterPhone: '318 234 5678',
    reporterEmail: 'diana.silva@agaesolutions.com',
    reporterRole: 'Recepcionista',
    priority: 'MEDIA',
    status: 'EN_EVALUACION',
    assignedResponsible: 'Supervisor de Servicios Generales',
    assignedDate: '2026-04-02 09:30',
    dueDate: '2026-04-05',
    isGraveOrImminentRisk: false,
    requiresImmediateCorrection: true,
    requiresInspection: true,
    requiresHazardMatrixReview: false,
    requiresFormalInvestigation: false,
    requiresAcpm: false,
    internalNotes: [
      {
        id: 'note-05',
        author: 'Ing. Marcela Rincón',
        date: '2026-04-02 10:00',
        comment: 'Se programó retroalimentación con la empresa de aseo sobre protocolo de señalización antes del trapeado.'
      }
    ],
    updatedAt: '2026-04-02 10:00'
  }
];

export const initialCommunicationEvaluations: CommunicationEffectivenessEvaluation[] = [
  {
    id: 'eval-001',
    date: '2026-02-28',
    mechanismEvaluated: 'Código QR de Reportes Móviles y Carteleras Informativas',
    consultedPopulation: 'Muestra representativa de trabajadores operativos y contratistas',
    sampleSize: 64,
    evaluationMethod: 'Encuesta breve digital por formulario móvil (5 preguntas de percepción y prueba de escaneo)',
    scorePercent: 88.5,
    identifiedDifficulties: 'Algunos trabajadores nuevos de bodega manifestaron no haber visto los afiches con QR durante su primera semana.',
    workerFeedback: 'La mayoría destacó que el formulario es muy rápido de llenar desde el celular y que valoran la opción de anonimato.',
    opportunitiesForImprovement: 'Incluir la entrega de un carné o adhesivo con el QR a cada trabajador en la inducción.',
    derivedActions: 'Se instalaron 4 afiches adicionales en comedor y se incorporó el QR en la carpeta de inducción de talento humano.',
    responsibleName: 'Ing. Marcela Rincón Ortiz',
    followUpDate: '2026-08-30'
  },
  {
    id: 'eval-002',
    date: '2025-11-20',
    mechanismEvaluated: 'Charlas de Seguridad de 5 Minutos y Correos Informativos',
    consultedPopulation: 'Personal administrativo y de supervisión',
    sampleSize: 42,
    evaluationMethod: 'Cuestionario de comprensión sobre Política de SST y rutas de emergencia',
    scorePercent: 91.0,
    identifiedDifficulties: 'Saturación en bandejas de entrada de correo electrónico institucional.',
    workerFeedback: 'Prefieren videos cortos y cápsulas visuales por WhatsApp corporativo que correos extensos.',
    opportunitiesForImprovement: 'Crear cápsulas visuales infográficas bimensuales.',
    derivedActions: 'Implementación del canal WhatsApp SST con cápsulas de video de 60 segundos.',
    responsibleName: 'Ing. Marcela Rincón Ortiz',
    followUpDate: '2026-05-30'
  }
];

export function calculateCommunicationMetrics(state: CommunicationState): CommunicationMetrics {
  const { matrix, reports, evaluations } = state;

  const totalScheduled = matrix.length;
  const totalExecuted = matrix.filter(m => m.status === 'EJECUTADA').length;
  const totalOverdue = matrix.filter(m => m.status === 'VENCIDA').length;
  const executionRate = totalScheduled > 0 ? Math.round((totalExecuted / totalScheduled) * 100) : 0;

  const totalReports = reports.length;

  const reportsByType: Record<QrReportType, number> = {
    ACTO_INSEGURO: 0,
    CONDICION_INSEGURA: 0,
    PELIGRO_IDENTIFICADO: 0,
    INCIDENTE_TRABAJO: 0,
    ACCIDENTE_TRABAJO: 0,
    ENFERMEDAD_LABORAL: 0,
    PROPUESTA_MEJORA: 0,
    OTRO_SST: 0
  };

  const reportsByStatus: Record<QrReportStatus, number> = {
    RECIBIDO: 0,
    PENDIENTE_REVISION: 0,
    EN_EVALUACION: 0,
    REQUIERE_ATENCION_INMEDIATA: 0,
    EN_GESTION: 0,
    VINCULADO_ACPM: 0,
    ATENDIDO_PENDIENTE_VERIFICACION: 0,
    CERRADO: 0,
    NO_PROCEDE: 0
  };

  let immediateAttentionCount = 0;
  let linkedToAcpmCount = 0;
  let closedOrAttendedCount = 0;

  reports.forEach(r => {
    if (reportsByType[r.reportType] !== undefined) {
      reportsByType[r.reportType]++;
    }
    if (reportsByStatus[r.status] !== undefined) {
      reportsByStatus[r.status]++;
    }
    if (r.priority === 'CRITICA_INMEDIATA' || r.status === 'REQUIERE_ATENCION_INMEDIATA' || r.isGraveOrImminentRisk) {
      immediateAttentionCount++;
    }
    if (r.linkedAcpmId || r.status === 'VINCULADO_ACPM') {
      linkedToAcpmCount++;
    }
    if (r.status === 'CERRADO' || r.status === 'ATENDIDO_PENDIENTE_VERIFICACION' || r.status === 'VINCULADO_ACPM') {
      closedOrAttendedCount++;
    }
  });

  const reportsPendingReview = reports.filter(r => r.status === 'RECIBIDO' || r.status === 'PENDIENTE_REVISION').length;
  const onTimeAttentionPercent = totalReports > 0 ? Math.round((closedOrAttendedCount / totalReports) * 100) : 100;

  const overallEffectivenessScore = evaluations.length > 0
    ? Math.round(evaluations.reduce((acc, curr) => acc + curr.scorePercent, 0) / evaluations.length)
    : 85;

  return {
    totalScheduled,
    totalExecuted,
    totalOverdue,
    executionRate,
    totalReports,
    reportsByType,
    reportsByStatus,
    reportsPendingReview,
    reportsImmediateAttention: immediateAttentionCount,
    reportsLinkedToAcpm: linkedToAcpmCount,
    averageAttentionHours: 18.5,
    onTimeAttentionPercent,
    overallEffectivenessScore
  };
}

export const initialCommunicationState: CommunicationState = {
  matrix: initialCommunicationMatrix,
  stakeholders: initialCommunicationStakeholders,
  channels: initialCommunicationChannels,
  reports: initialQrReports,
  procedure: initialCommunicationProcedure,
  evaluations: initialCommunicationEvaluations,
  lastUpdated: '2026-04-02 10:00'
};
