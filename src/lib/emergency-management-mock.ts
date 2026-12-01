// src/lib/emergency-management-mock.ts
import {
  ThreatIdentificationItem,
  ThreatVulnerabilityMatrixItem,
  EmergencyOperationProcedure,
  EvacuationRoutePlan,
  BrigadeMember,
  BrigadeTrainingCourse,
  EmergencyResourceItem,
  EmergencyDrillRecord,
  EmergencyManagementProcedure
} from '@/types/emergency-management';

/**
 * 1. Análisis de Amenazas y Vulnerabilidad (Estándar 5.1.1 - Dec. 1072 Art. 2.2.4.6.25)
 */
export const initialThreats: ThreatIdentificationItem[] = [
  {
    id: 'amn-001',
    code: 'AMN-NAT-01',
    name: 'Movimiento Sísmico / Terremoto',
    origin: 'NATURAL',
    internalOrExternal: 'EXTERNO',
    description: 'Liberación súbita de energía telúrica por la actividad tectónica de la zona de subducción del Pacífico y el sistema de fallas Romeral y Silvia-Pijao, con potencial de afectación estructural en naves industriales y caída de elementos no estructurales.',
    historicalPrecedents: 'Sismos de 1999 (Eje Cafetero Mw 6.2) y 2012 (La Vega Cauca Mw 7.3) con vibración sentida grado VI en la escala de Mercalli Modificada en la sede.',
    rating: 'PROBABLE',
    sourceOfInformation: 'Servicio Geológico Colombiano (SGC) y Plan Municipal de Gestión del Riesgo.'
  },
  {
    id: 'amn-002',
    code: 'AMN-TEC-02',
    name: 'Incendio Estructural y Conflagración',
    origin: 'TECNOLOGICA',
    internalOrExternal: 'INTERNO',
    description: 'Inicio y propagación de fuego en bodega de almacenamiento por carga combustible mixta (estibas de madera, cartón corrugado, llantas de repuesto) o en taller de mantenimiento por presencia de solventes, lubricantes diésel y trabajos de soldadura.',
    historicalPrecedents: 'Amago de fuego controlado en fosa de cambio de aceite en octubre de 2024 por colilla en material absorbente; extinguido en 2 minutos con extintor PQS.',
    rating: 'PROBABLE',
    sourceOfInformation: 'Inspecciones técnicas de seguridad y carga calorífica NFPA 557.'
  },
  {
    id: 'amn-003',
    code: 'AMN-TEC-03',
    name: 'Fuga de Gas Licuado de Petróleo (GLP)',
    origin: 'TECNOLOGICA',
    internalOrExternal: 'INTERNO',
    description: 'Escape accidental de vapor de GLP por ruptura de mangueras, falla de regulador de presión o mal acople en cilindros de 40 lbs de los montacargas en el patio de maniobras, generando atmósfera explosiva inflamable.',
    historicalPrecedents: 'Fuga menor detectada en válvula de conexión rápida de montacargas No. 2 en enero de 2025; sellada preventivamente sin ignición.',
    rating: 'POSIBLE',
    sourceOfInformation: 'Fichas de mantenimiento y hojas de seguridad FDS de gas licuado.'
  },
  {
    id: 'amn-004',
    code: 'AMN-TEC-04',
    name: 'Derrame de Hidrocarburos y Sustancias Químicas',
    origin: 'TECNOLOGICA',
    internalOrExternal: 'INTERNO',
    description: 'Pérdida de contención de aceite lubricante diésel, líquido de frenos o refrigerante etilenglicol durante operaciones de trasegado o almacenamiento en tanques de 55 galones.',
    historicalPrecedents: 'Derrame de 15 galones de aceite de transmisión en área de fosa en agosto de 2025; contenido con kit ambiental de arenas absorbentes.',
    rating: 'PROBABLE',
    sourceOfInformation: 'Matriz de compatibilidad química y registros ambientales PGIRS.'
  },
  {
    id: 'amn-005',
    code: 'AMN-SOC-05',
    name: 'Atentado, Asalto a Mano Armada o Asonada Social',
    origin: 'SOCIAL',
    internalOrExternal: 'EXTERNO',
    description: 'Acciones delictivas violentas, intento de hurto armado a conductores o instalaciones, o bloqueos y disturbios en la vía arterial de acceso a la zona industrial.',
    historicalPrecedents: 'Bloqueos viales durante paros cívicos y un intento de intrusión perimetral frustrado por vigilancia privada en 2024.',
    rating: 'POSIBLE',
    sourceOfInformation: 'Reportes de seguridad de la Policía Nacional y gremios de transporte.'
  },
  {
    id: 'amn-006',
    code: 'AMN-NAT-06',
    name: 'Vendaval, Lluvias Torrenciales e Inundación Pluvial',
    origin: 'NATURAL',
    internalOrExternal: 'EXTERNO',
    description: 'Precipitaciones intensas con vientos huracanados superiores a 60 km/h que causen levantamiento de láminas de cubierta, colapso de canaletas de lluvia e ingreso de agua a bodegas bajas.',
    historicalPrecedents: 'Vendaval de noviembre de 2024 con desprendimiento de 4 tejas plásticas y filtración de agua en zona de descargue.',
    rating: 'PROBABLE',
    sourceOfInformation: 'IDEAM y estaciones meteorológicas regionales.'
  }
];

export const initialVulnerabilityMatrix: ThreatVulnerabilityMatrixItem[] = [
  {
    id: 'vuln-001',
    threatCode: 'AMN-NAT-01',
    threatName: 'Movimiento Sísmico / Terremoto',
    threatOrigin: 'NATURAL',
    threatRating: 'PROBABLE',
    vulnerabilityPeople: 'VERDE_BUENO',
    vulnerabilityResources: 'AMARILLO_REGULAR',
    vulnerabilitySystems: 'VERDE_BUENO',
    diamondColorSummary: '2 Verde, 1 Amarillo',
    overallRiskLevel: 'MEDIO',
    requiredActionSummary: 'Reforzar anclajes de estanterías industriales pesadas y señalización fotoluminiscente en rutas de evacuación.'
  },
  {
    id: 'vuln-002',
    threatCode: 'AMN-TEC-02',
    threatName: 'Incendio Estructural y Conflagración',
    threatOrigin: 'TECNOLOGICA',
    threatRating: 'PROBABLE',
    vulnerabilityPeople: 'VERDE_BUENO',
    vulnerabilityResources: 'VERDE_BUENO',
    vulnerabilitySystems: 'VERDE_BUENO',
    diamondColorSummary: '3 Verde',
    overallRiskLevel: 'MEDIO',
    requiredActionSummary: 'Mantener gabinetes contraincendio presurizados a 100 PSI e inspecciones mensuales NFPA 10 a los 24 extintores.'
  },
  {
    id: 'vuln-003',
    threatCode: 'AMN-TEC-03',
    threatName: 'Fuga de Gas Licuado de Petróleo (GLP)',
    threatOrigin: 'TECNOLOGICA',
    threatRating: 'POSIBLE',
    vulnerabilityPeople: 'VERDE_BUENO',
    vulnerabilityResources: 'VERDE_BUENO',
    vulnerabilitySystems: 'VERDE_BUENO',
    diamondColorSummary: '3 Verde',
    overallRiskLevel: 'BAJO',
    requiredActionSummary: 'Inspección de detector portátil de gases inflamables (LEL) y ventilación natural permanente en patio de tanques.'
  },
  {
    id: 'vuln-004',
    threatCode: 'AMN-TEC-04',
    threatName: 'Derrame de Hidrocarburos y Sustancias Químicas',
    threatOrigin: 'TECNOLOGICA',
    threatRating: 'PROBABLE',
    vulnerabilityPeople: 'VERDE_BUENO',
    vulnerabilityResources: 'VERDE_BUENO',
    vulnerabilitySystems: 'VERDE_BUENO',
    diamondColorSummary: '3 Verde',
    overallRiskLevel: 'MEDIO',
    requiredActionSummary: 'Inspeccionar diques de contención de 110% de capacidad y dotación completa de los dos kits antiderrame.'
  },
  {
    id: 'vuln-005',
    threatCode: 'AMN-SOC-05',
    threatName: 'Atentado, Asalto a Mano Armada o Asonada Social',
    threatOrigin: 'SOCIAL',
    threatRating: 'POSIBLE',
    vulnerabilityPeople: 'AMARILLO_REGULAR',
    vulnerabilityResources: 'AMARILLO_REGULAR',
    vulnerabilitySystems: 'VERDE_BUENO',
    diamondColorSummary: '1 Verde, 2 Amarillo',
    overallRiskLevel: 'MEDIO',
    requiredActionSummary: 'Protocolo de cierre de portones blindados, botón de pánico enlazado al CAD de Policía Nacional y simulacro de repliegue pasivo.'
  },
  {
    id: 'vuln-006',
    threatCode: 'AMN-NAT-06',
    threatName: 'Vendaval, Lluvias Torrenciales e Inundación Pluvial',
    threatOrigin: 'NATURAL',
    threatRating: 'PROBABLE',
    vulnerabilityPeople: 'VERDE_BUENO',
    vulnerabilityResources: 'AMARILLO_REGULAR',
    vulnerabilitySystems: 'VERDE_BUENO',
    diamondColorSummary: '2 Verde, 1 Amarillo',
    overallRiskLevel: 'MEDIO',
    requiredActionSummary: 'Limpieza bimensual de canaletas pluviales de 20 pulgadas y verificación de bombas sumergibles de achique en fosa.'
  }
];

export const initialPons: EmergencyOperationProcedure[] = [
  {
    id: 'pon-001',
    code: 'PON-SIS-001',
    title: 'Procedimiento Operativo Normalizado para Evacuación ante Movimientos Sísmicos',
    threatRef: 'AMN-NAT-01',
    version: 'V001',
    approvedDate: '2026-01-20',
    steps: [
      {
        phase: 'ANTES_PREVENCION',
        actionOrder: 1,
        actionTitle: 'Inspección de Rutas y Salidas',
        instruction: 'Verificar diariamente que las salidas de emergencia y pasillos principales estén 100% libres de obstáculos y con barras antipánico operativas.',
        responsibleRole: 'Líder de Evacuación y Rescate'
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 2,
        actionTitle: 'Comando de Repliegue y Protección Pasiva',
        instruction: 'Al iniciar el movimiento sísmico: "¡AGÁCHESE, CÚBRASE Y AGÁRRESE!". No evacuar durante el temblor. Protegerse bajo mesas sólidas o junto a columnas estructurales, alejándose de vidrios y estanterías.',
        responsibleRole: 'Todo el Personal / Brigadistas de Piso'
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 3,
        actionTitle: 'Activación de Alarma y Evacuación Ordenada',
        instruction: 'Una vez cesa la vibración, el Jefe de Brigada emite señal sonora de evacuación continua. Evacuar caminando rápido sin correr, en fila india por el costado derecho de la ruta señalizada.',
        responsibleRole: 'Jefe de Brigada / Brigadistas'
      },
      {
        phase: 'DESPUES_RECUPERACION',
        actionOrder: 4,
        actionTitle: 'Conteo y Censo en Punto de Encuentro',
        instruction: 'En el Punto de Encuentro Bahía Sur, cada supervisor pasa lista física contrastando con el registro de ingreso biometrico de la portería. Reportar novedades al Jefe de Emergencias.',
        responsibleRole: 'Supervisores de Área y Brigada'
      },
      {
        phase: 'DESPUES_RECUPERACION',
        actionOrder: 5,
        actionTitle: 'Evaluación Técnica Estructural',
        instruction: 'Ingeniero civil o técnico evaluador calificado inspecciona grietas diagonales, columnas y redes de gas antes de autorizar el reingreso a instalaciones.',
        responsibleRole: 'Comité de Emergencias / Mantenimiento'
      }
    ],
    emergencyContacts: [
      { entity: 'Línea Única de Seguridad y Emergencias', phone: '123' },
      { entity: 'Cuerpo de Bomberos Voluntarios', phone: '119 / (602) 884-1111' },
      { entity: 'Cruz Roja Colombiana Seccional Valle', phone: '132 / (602) 518-4200' },
      { entity: 'Defensa Civil Colombiana', phone: '144 / (602) 668-2323' }
    ],
    status: 'VIGENTE'
  },
  {
    id: 'pon-002',
    code: 'PON-INC-002',
    title: 'Procedimiento Operativo Normalizado para Control de Conflagraciones e Incendios',
    threatRef: 'AMN-TEC-02',
    version: 'V001',
    approvedDate: '2026-01-20',
    steps: [
      {
        phase: 'ANTES_PREVENCION',
        actionOrder: 1,
        actionTitle: 'Monitoreo de Fuentes de Ignición y Extintores',
        instruction: 'Inspeccionar mensualmente la presión de extintores portátiles según NFPA 10 y verificar orden y aseo en áreas de solventes.',
        responsibleRole: 'Líder Contraincendios'
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 2,
        actionTitle: 'Detección, Alarma y Corte Energético',
        instruction: 'Quien detecte el fuego da aviso a viva voz: "¡FUEGO EN [Área]!" y activa pulsador manual. El electricista de turno desenergiza el tablero general del sector.',
        responsibleRole: 'Testigo / Electricista'
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 3,
        actionTitle: 'Ataque Inicial con Extintores Portátiles',
        instruction: 'Si el fuego es incipiente (conato), dos brigadistas atacan con extintores PQS o Solkaflam a favor del viento, dirigiendo la descarga a la base de la llama en movimiento de vaivén.',
        responsibleRole: 'Brigadistas Contraincendios'
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 4,
        actionTitle: 'Llamada de Apoyo a Bomberos y Evacuación Total',
        instruction: 'Si el fuego supera la capacidad de extintores (fuego declarado), evacuar inmediatamente el área, cerrar puertas para retardar propagación y contactar a Bomberos 119.',
        responsibleRole: 'Jefe de Brigada'
      },
      {
        phase: 'DESPUES_RECUPERACION',
        actionOrder: 5,
        actionTitle: 'Inspección de Rescoldos y Recarga Inmediata',
        instruction: 'Vigilar el área enfriada para prevenir reignición y enviar de inmediato los extintores descargados a recarga y certificación.',
        responsibleRole: 'Líder Contraincendios y Líder SST'
      }
    ],
    emergencyContacts: [
      { entity: 'Cuerpo de Bomberos Estación Central', phone: '119 / (602) 884-1111' },
      { entity: 'Empresas Municipales de Servicios Públicos (Acueducto)', phone: '177' },
      { entity: 'ARL Positiva Urgencias Médicas', phone: '018000-111-170' }
    ],
    status: 'VIGENTE'
  },
  {
    id: 'pon-003',
    code: 'PON-QUI-003',
    title: 'Procedimiento Operativo Normalizado para Fugas de Gas y Derrames Químicos',
    threatRef: 'AMN-TEC-03',
    version: 'V001',
    approvedDate: '2026-01-22',
    steps: [
      {
        phase: 'ANTES_PREVENCION',
        actionOrder: 1,
        actionTitle: 'Disponibilidad de Kits Antiderrame',
        instruction: 'Verificar existencia de cordones absorbentes hidrofóbicos, paños oleofílicos, palas antichispa y bolsas rojas de RESPEL en el taller.',
        responsibleRole: 'Líder SST y Supervisor de Taller'
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 2,
        actionTitle: 'Aislamiento del Área y Ventilación',
        instruction: 'Evacuar el área en un radio de 15 metros. Prohibir encendido de motores, luces o celulares que generen chispa.',
        responsibleRole: 'Brigada de Emergencias'
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 3,
        actionTitle: 'Contención con Barreras Absorbentes',
        instruction: 'Con guantes de nitrilo y protección respiratoria con cartuchos para vapores, rodear el derrame con cordones absorbentes evitando que ingrese al alcantarillado.',
        responsibleRole: 'Brigada Operativa'
      },
      {
        phase: 'DESPUES_RECUPERACION',
        actionOrder: 4,
        actionTitle: 'Recolección y Disposición como RESPEL',
        instruction: 'Recoger el material impregnado con palas plásticas antichispa, depositarlo en caneca rotulada con pictograma SGA y gestionar disposición final con gestor ambiental autorizado.',
        responsibleRole: 'Líder Ambiental y SST'
      }
    ],
    emergencyContacts: [
      { entity: 'Cuerpo de Bomberos Especialidad HazMat', phone: '119' },
      { entity: 'Línea de Toxicología CISPROQUIM', phone: '018000-916-012' }
    ],
    status: 'VIGENTE'
  }
];

export const initialEvacuationPlans: EvacuationRoutePlan[] = [
  {
    id: 'eva-001',
    headquartersOrSite: 'Sede Principal Cali - Zona Industrial Acopi',
    areaLocation: 'Nave Central de Bodegas y Talleres',
    assemblyPointName: 'Punto de Encuentro 1 - Bahía Exterior Sur',
    assemblyPointCapacity: 120,
    totalOccupantsAvg: 75,
    primaryRouteDescription: 'Salida por el pasillo central demarcado hacia el portón peatonal sur de 2.40 metros de ancho.',
    secondaryRouteDescription: 'Ruta alterna por la compuerta de emergencia norte hacia el patio de maniobras pavimentado.',
    emergencyExitsCount: 3,
    signageStatus: 'CONFORME_FOTOLUMINISCENTE',
    alarmSystemType: 'SIRENA_CONTINUA_Y_ESTROBOSCOPICA',
    lastInspectionDate: '2026-02-15'
  },
  {
    id: 'eva-002',
    headquartersOrSite: 'Sede Principal Cali - Edificio Administrativo',
    areaLocation: 'Oficinas Administrativas Pisos 1 y 2',
    assemblyPointName: 'Punto de Encuentro 2 - Zona Verde Portería Principal',
    assemblyPointCapacity: 60,
    totalOccupantsAvg: 32,
    primaryRouteDescription: 'Descenso por escalera principal con pasamanos dobles hacia la puerta principal de cristal con apertura hacia afuera.',
    secondaryRouteDescription: 'Escalera metálica de emergencia exterior posterior hacia el parqueadero de visitantes.',
    emergencyExitsCount: 2,
    signageStatus: 'CONFORME_FOTOLUMINISCENTE',
    alarmSystemType: 'SIRENA_CONTINUA_Y_ESTROBOSCOPICA',
    lastInspectionDate: '2026-02-15'
  }
];

/**
 * 2. Brigada de Emergencias Conformada, Dotada y Capacitada (Estándar 5.1.2)
 */
export const initialBrigadeMembers: BrigadeMember[] = [
  {
    id: 'brg-001',
    workerIdRef: 'wrk-001',
    fullName: 'Marcela Rincón Ortiz',
    docNumber: 'CC 1.020.784.952',
    corporateRole: 'Líder HSEQ & Coordinadora SG-SST',
    brigadeRole: 'JEFE_DE_BRIGADA',
    headquarters: 'Sede Principal Cali',
    shift: 'DIURNO',
    medicalFitnessStatus: 'APTO_CLINICO',
    medicalCertificateDate: '2025-11-12',
    contactPhone: '315 780 4412',
    trainingsCompleted: [
      'Sistema Comando de Incidentes SCI-100',
      'Soporte Vital Básico y Primeros Auxilios 40h',
      'Control de Fuego con Mangueras y Extintores',
      'Evacuación y Técnicas de Rescate Básico'
    ],
    equipmentAssigned: [
      'Chaleco reflectivo blanco de Jefe de Brigada',
      'Radio transceptor VHF canal de emergencia',
      'Megáfono portátil de 25W',
      'Casco de seguridad de rescate con barbiquejo'
    ],
    joinedDate: '2023-03-01',
    isActive: true
  },
  {
    id: 'brg-002',
    workerIdRef: 'wrk-005',
    fullName: 'Mariana Restrepo Morales',
    docNumber: 'CC 1.036.920.145',
    corporateRole: 'Analista de Gestión Ambiental y Huella de Carbono',
    brigadeRole: 'LIDER_PRIMEROS_AUXILIOS',
    headquarters: 'Sede Principal Cali',
    shift: 'DIURNO',
    medicalFitnessStatus: 'APTO_CLINICO',
    medicalCertificateDate: '2025-10-18',
    contactPhone: '318 445 9920',
    trainingsCompleted: [
      'Primeros Auxilios Avanzados y Manejo de Trauma (Cruz Roja 40h)',
      'Inmovilización de Paciente y Uso de Camilla Miller',
      'Reanimación Cardiopulmonar (RCP) y Desfibrilador Externo DEA'
    ],
    equipmentAssigned: [
      'Chaleco reflectivo rojo de Primeros Auxilios',
      'Botiquín tipo canguro con guantes y gasas estériles',
      'Tijeras de trauma y linterna pupilar',
      'Guantes de nitrilo reforzados'
    ],
    joinedDate: '2023-06-15',
    isActive: true
  },
  {
    id: 'brg-003',
    workerIdRef: 'wrk-003',
    fullName: 'Andrés Felipe Gómez Restrepo',
    docNumber: 'CC 1.018.993.411',
    corporateRole: 'Supervisor de Operaciones y Mantenimiento de Bodega',
    brigadeRole: 'LIDER_CONTRAINCENDIOS',
    headquarters: 'Sede Principal Cali',
    shift: 'ROTATIVO',
    medicalFitnessStatus: 'APTO_CLINICO',
    medicalCertificateDate: '2025-09-20',
    contactPhone: '310 998 1234',
    trainingsCompleted: [
      'Control de Incendios en Líquidos Inflamables (Bomberos 32h)',
      'Manejo de Redes Contraincendio y Mangueras de 1.5"',
      'Inspección y Pruebas NFPA 10 de Extintores'
    ],
    equipmentAssigned: [
      'Chaleco reflectivo amarillo Contraincendios',
      'Guantes de cuero hidrófugo tipo bombero',
      'Monogafas de seguridad anti-humo',
      'Llave para coples de manguera'
    ],
    joinedDate: '2022-08-10',
    isActive: true
  },
  {
    id: 'brg-004',
    workerIdRef: 'wrk-002',
    fullName: 'Carlos Mario Mendoza Beltrán',
    docNumber: 'CC 71.284.912',
    corporateRole: 'Conductor de Carga Pesada - Tractocamión',
    brigadeRole: 'LIDER_EVACUACION_Y_RESCATE',
    headquarters: 'Sede Principal Cali',
    shift: 'ROTATIVO',
    medicalFitnessStatus: 'APTO_CLINICO',
    medicalCertificateDate: '2025-11-05',
    contactPhone: '314 551 7788',
    trainingsCompleted: [
      'Técnicas de Evacuación Masiva y Guía de Multitudes',
      'Censo y Control en Puntos de Encuentro',
      'Primeros Auxilios Básicos'
    ],
    equipmentAssigned: [
      'Chaleco reflectivo verde Evacuación',
      'Silbato náutico de alta potencia',
      'Paleta pare/siga reflectiva',
      'Linterna LED recargable de alta intensidad'
    ],
    joinedDate: '2024-01-15',
    isActive: true
  },
  {
    id: 'brg-005',
    workerIdRef: 'wrk-006',
    fullName: 'Carlos Alberto Mendoza Gutiérrez',
    docNumber: 'CC 79.654.321',
    corporateRole: 'Director de Operaciones Logísticas y Transporte',
    brigadeRole: 'BRIGADISTA_OPERATIVO',
    headquarters: 'Sede Principal Cali',
    shift: 'DIURNO',
    medicalFitnessStatus: 'APTO_CLINICO',
    medicalCertificateDate: '2025-08-14',
    contactPhone: '316 223 8841',
    trainingsCompleted: [
      'Primeros Auxilios Básicos 20h',
      'Uso y Manejo de Extintores Portátiles'
    ],
    equipmentAssigned: [
      'Chaleco reflectivo naranja Brigada',
      'Casco de protección con barbuquejo',
      'Silbato de emergencia'
    ],
    joinedDate: '2024-04-10',
    isActive: true
  },
  {
    id: 'brg-006',
    workerIdRef: 'wrk-004',
    fullName: 'Fernando Ortiz Salazar',
    docNumber: 'CC 79.845.120',
    corporateRole: 'Gerente General & Representante Legal',
    brigadeRole: 'BRIGADISTA_OPERATIVO',
    headquarters: 'Sede Principal Cali',
    shift: 'DIURNO',
    medicalFitnessStatus: 'APTO_CLINICO',
    medicalCertificateDate: '2025-08-15',
    contactPhone: '317 665 4410',
    trainingsCompleted: [
      'Primeros Auxilios Básicos 20h',
      'Manejo de Derrames Químicos y Kit Ambiental'
    ],
    equipmentAssigned: [
      'Chaleco reflectivo naranja Brigada',
      'Guantes de protección',
      'Silbato de emergencia'
    ],
    joinedDate: '2024-05-02',
    isActive: true
  }
];

export const initialBrigadeTrainings: BrigadeTrainingCourse[] = [
  {
    id: 'cap-brg-001',
    code: 'CAP-BRG-2025-01',
    courseName: 'Soporte Vital Básico, Reanimación Cardiopulmonar (RCP) y Control de Hemorragias',
    durationHours: 16,
    trainingEntity: 'Cruz Roja Colombiana Seccional Valle',
    instructorName: 'Dr. Fernando Salazar (Médico Especialista en Trauma)',
    executionDate: '2025-10-24',
    participantsCount: 8,
    approvalPercentage: 100,
    certificateRef: 'CERT-CRUZROJA-SVB-2025-8841'
  },
  {
    id: 'cap-brg-002',
    code: 'CAP-BRG-2025-02',
    courseName: 'Técnicas de Control de Incendios en Campo de Entrenamiento con Fuego Real',
    durationHours: 16,
    trainingEntity: 'Cuerpo de Bomberos Voluntarios de Cali',
    instructorName: 'Capitán Roberto J. Valencia (Bomberos Cali)',
    executionDate: '2025-11-18',
    participantsCount: 8,
    approvalPercentage: 100,
    certificateRef: 'CERT-BOMBEROS-INC-2025-9912'
  },
  {
    id: 'cap-brg-003',
    code: 'CAP-BRG-2026-03',
    courseName: 'Evacuación de Instalaciones y Sistema Comando de Incidentes (SCI Básico)',
    durationHours: 8,
    trainingEntity: 'ARL Positiva Compañía de Seguros / Consultoría Especializada',
    instructorName: 'Ing. Especialista en Emergencias Liliana Roldán',
    executionDate: '2026-02-06',
    participantsCount: 8,
    approvalPercentage: 100,
    certificateRef: 'CERT-ARL-SCI-2026-0422'
  }
];

export const initialEmergencyResources: EmergencyResourceItem[] = [
  {
    id: 'res-001',
    code: 'EXT-BOD-01',
    type: 'EXTINTOR_PORTATIL',
    location: 'Bodega Principal - Columna C-4',
    technicalSpecs: 'Extintor Polvo Químico Seco (PQS) Multipropósito ABC de 20 lbs con manómetro de presión, válvula de bronce y cilindro en lámina de acero.',
    inspectionFrequencyDays: 30,
    lastInspectionDate: '2026-02-18',
    nextInspectionDueDate: '2026-03-18',
    expiryOrHydrotestDate: '2026-11-15',
    operationalStatus: 'OPERATIVO_CONFORME',
    responsibleInspector: 'Ing. Carlos Mendoza (Líder SST)'
  },
  {
    id: 'res-002',
    code: 'EXT-TAL-02',
    type: 'EXTINTOR_PORTATIL',
    location: 'Taller de Mantenimiento - Bahía de Soldadura',
    technicalSpecs: 'Extintor Solkaflam 123 (Agente Limpio) de 3700 gramos, especial para equipos electrónicos y tableros sin dejar residuos corrosivos.',
    inspectionFrequencyDays: 30,
    lastInspectionDate: '2026-02-18',
    nextInspectionDueDate: '2026-03-18',
    expiryOrHydrotestDate: '2026-12-10',
    operationalStatus: 'OPERATIVO_CONFORME',
    responsibleInspector: 'Andrés Felipe Gómez Restrepo (Líder Contraincendios)'
  },
  {
    id: 'res-003',
    code: 'EXT-ROD-03',
    type: 'EXTINTOR_PORTATIL',
    location: 'Patio de Maniobras - Estación de Combustible',
    technicalSpecs: 'Extintor Rodante Satélite PQS de 150 lbs con manguera de 15 metros y carro de transporte de dos ruedas neumáticas.',
    inspectionFrequencyDays: 30,
    lastInspectionDate: '2026-02-18',
    nextInspectionDueDate: '2026-03-18',
    expiryOrHydrotestDate: '2026-10-30',
    operationalStatus: 'OPERATIVO_CONFORME',
    responsibleInspector: 'Andrés Felipe Gómez Restrepo (Líder Contraincendios)'
  },
  {
    id: 'res-004',
    code: 'BOT-MED-01',
    type: 'BOTIQUIN_PRIMEROS_AUXILIOS',
    location: 'Enfermería / Pasillo Principal Piso 1',
    technicalSpecs: 'Botiquín Tipo B reglamentario según Resolución 0705 de 2007: gasas estériles, apósitos, vendas elásticas, suero fisiológico, microporo, inmovilizadores y tensiómetro.',
    inspectionFrequencyDays: 30,
    lastInspectionDate: '2026-02-20',
    nextInspectionDueDate: '2026-03-20',
    expiryOrHydrotestDate: '2027-01-30',
    operationalStatus: 'OPERATIVO_CONFORME',
    responsibleInspector: 'Mariana Restrepo Morales (Líder Primeros Auxilios)'
  },
  {
    id: 'res-005',
    code: 'CAM-RES-01',
    type: 'CAMILLA_RIGIDA_MILLER',
    location: 'Pared Exterior Taller Central',
    technicalSpecs: 'Camilla plástica espinal larga de alta resistencia en polietileno con arnés de sujeción tipo araña reflectivo e inmovilizador de cabeza lateral tipo bloque.',
    inspectionFrequencyDays: 30,
    lastInspectionDate: '2026-02-20',
    nextInspectionDueDate: '2026-03-20',
    expiryOrHydrotestDate: '2028-05-15',
    operationalStatus: 'OPERATIVO_CONFORME',
    responsibleInspector: 'Mariana Restrepo Morales (Líder Primeros Auxilios)'
  },
  {
    id: 'res-006',
    code: 'ALA-SIS-01',
    type: 'SISTEMA_ALARMA',
    location: 'Panel Central en Portería Principal con Repetidor en Taller',
    technicalSpecs: 'Sistema de alarma audiovisual de emergencia con sirena de 110 dBA a 1 metro, luz estroboscópica roja intermitente y batería de respaldo de 24 horas.',
    inspectionFrequencyDays: 30,
    lastInspectionDate: '2026-02-15',
    nextInspectionDueDate: '2026-03-15',
    expiryOrHydrotestDate: '2027-06-30',
    operationalStatus: 'OPERATIVO_CONFORME',
    responsibleInspector: 'Ing. Carlos Mendoza (Líder SST)'
  }
];

/**
 * 3. Simulacros Anuales de Emergencia y Evacuación (Estándar 5.1.3 - Dec. 1072 Art. 2.2.4.6.25 Parágrafo 2)
 */
export const initialEmergencyDrills: EmergencyDrillRecord[] = [
  {
    id: 'dril-001',
    consecutive: 'SIM-2025-001',
    drillDate: '2025-10-22',
    headquarters: 'Sede Principal Cali - Zona Industrial Acopi',
    simulatedScenario: 'Participación en el Simulacro Nacional de Respuesta a Emergencias de la UNGRD: Sismo de magnitud 6.8 con amago de fuego derivado de cortocircuito en tablero de taller y una persona atrapada con simulación de trauma.',
    announcementType: 'AVISADO',
    startTime: '09:00:00',
    evacuationAlarmTime: '09:00:20',
    allEvacuatedTime: '09:03:45',
    totalEvacuationMinutes: 3.42,
    expectedEvacuationMinutesGoal: 4.0,
    totalPeopleEvacuated: 74,
    missingPeopleCount: 0,
    participantGroups: [
      { groupName: 'Personal Administrativo', evacuatedCount: 28 },
      { groupName: 'Operarios de Bodega y Almacén', evacuatedCount: 24 },
      { groupName: 'Mecánicos de Taller', evacuatedCount: 12 },
      { groupName: 'Conductores y Visitantes Externos', evacuatedCount: 10 }
    ],
    brigadeResponseScore: 95,
    communicationSystemsScore: 92,
    evacuationRoutesScore: 98,
    assemblyPointConductScore: 94,
    overallDrillScore: 94.8,
    findingsAndObservations: [
      'Respuesta ágil y coordinada de la brigada: alarma activada en 20 segundos.',
      'Evacuación total completada en 3 minutos y 25 segundos tras la alarma, cumpliendo con la meta de menos de 4 minutos.',
      'Excelente atención y rescate simulado del trabajador con camilla Miller en 2 minutos y 10 segundos.',
      'Oportunidad de mejora: Dos visitantes no identificaron de inmediato la ruta alterna hacia la Bahía Sur.'
    ],
    correctiveActionsRequired: [
      'Instalar señal fotoluminiscente de ruta de evacuación adicional en la sala de espera de conductores.',
      'Reforzar la inducción de 2 minutos sobre emergencias a todo visitante en la garita de portería.'
    ],
    linkedAcpmId: 'ACPM-2025-084',
    copasstObserverName: 'Andrés Felipe Gómez Restrepo (COPASST)',
    sstLeaderName: 'Ing. Carlos Mendoza Vélez (Líder SG-SST)',
    externalObserverAgency: 'Defensa Civil Colombiana / Asesor ARL Positiva',
    evaluationReportUrl: 'https://storage.agaesolutions.com/sst/simulacros/INFORME_SIM_2025_NACIONAL.pdf',
    status: 'EVALUADO_CONFORME'
  }
];

/**
 * 4. Procedimiento Institucional Oficial de 18 Secciones (PR-SGSST-EME-001)
 */
export const initialEmergencyProcedure: EmergencyManagementProcedure = {
  code: 'PR-SGSST-EME-001',
  title: 'Procedimiento Oficial para la Prevención, Preparación y Respuesta ante Emergencias, Organización de Brigadas y Evaluación de Simulacros',
  version: 'V001',
  approvalDate: '2026-01-20',
  sections: [
    {
      id: 1,
      title: '1. Objeto',
      content: 'Establecer los lineamientos técnicos, operativos y estratégicos para identificar amenazas, evaluar la vulnerabilidad, estructurar los Procedimientos Operativos Normalizados (PON), conformar y dotar la brigada de emergencias, realizar inspecciones rigurosas a los sistemas de protección contra incendios y ejecutar simulacros anuales evaluados, garantizando la preservación de la vida, la integridad física de los colaboradores y la continuidad del negocio ante cualquier situación de desastre o emergencia.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 y Resolución 0312 de 2019 Estándar 5.1.1',
      isCustomized: false
    },
    {
      id: 2,
      title: '2. Alcance',
      content: 'Aplica a todas las sedes, centros de trabajo, bodegas, talleres, patios de maniobras, vehículos de transporte y cubiertas de la organización, con cobertura absoluta a la totalidad de los trabajadores directos, personal en misión, contratistas, proveedores, transportadores y visitantes presentes en cualquier turno laboral.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 y Art. 2.2.4.6.28',
      isCustomized: false
    },
    {
      id: 3,
      title: '3. Marco Legal y Normativo',
      content: 'Este procedimiento se formula en estricto cumplimiento del Decreto 1072 de 2015 Artículo 2.2.4.6.25 y Art. 2.2.4.6.13; Resolución 0312 de 2019 Estándares 5.1.1, 5.1.2 y 5.1.3 (10.0% del SG-SST); Ley 1523 de 2012 (Política Nacional de Gestión del Riesgo de Desastres); Resolución 2400 de 1979 Título VI (Prevención y Extinción de Incendios); Resolución 0705 de 2007 (Dotación de Botiquines); Norma Técnica Colombiana NTC 2885 (Equivalente NFPA 10 para Extintores Portátiles) y Norma NFPA 600 (Organización de Brigadas Industriales).',
      legalBasis: 'Decreto 1072/15 Art. 2.2.4.6.25, Ley 1523 de 2012, Res. 0312 de 2019',
      isCustomized: false
    },
    {
      id: 4,
      title: '4. Definiciones Técnicas',
      content: 'Para la correcta interpretación de este plan se adoptan las definiciones normativas de: Amenaza, Vulnerabilidad, Riesgo de Emergencia, Conato de Fuego, Fuego Declarado, Procedimiento Operativo Normalizado (PON), Punto de Encuentro, Sistema Comando de Incidentes (SCI), Triage Básico y Brigada de Emergencia Integral.',
      legalBasis: 'Ley 1523 de 2012 y NFPA 1600',
      isCustomized: false
    },
    {
      id: 5,
      title: '5. Identificación y Calificación de Amenazas',
      content: 'La empresa clasifica sus amenazas en tres orígenes fundamentales: Naturales (sismo, vendavales, tormentas eléctricas), Tecnológicas (incendios estructurales, explosión por GLP, derrames químicos, falla eléctrica) y Sociales (atentados, asonadas, hurto armado). Cada amenaza se evalúa con una frecuencia histórica calificada en Posible, Probable o Inminente con actualización anual o post-incidente.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Numerales 1 y 2',
      isCustomized: false
    },
    {
      id: 6,
      title: '6. Análisis de Vulnerabilidad en Tres Dimensiones',
      content: 'Se evalúa cuantitativamente la vulnerabilidad en tres elementos: 1) Personas (organización, capacitación, dotación); 2) Recursos (materiales, edificaciones, equipos de protección contra incendio y rescate); 3) Sistemas y Procesos (servicios públicos, planes alternos, telecomunicaciones). Se genera el Diamante de Riesgo y la Matriz de Colores conforme a la metodología de la Dirección Nacional para la Gestión del Riesgo.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Numerales 3 y 4',
      isCustomized: false
    },
    {
      id: 7,
      title: '7. Estructura Organizacional de Emergencias y Sistema Comando de Incidentes (SCI)',
      content: 'La organización adopta el Sistema Comando de Incidentes (SCI), encabezado por el Representante Legal como Director del Puesto de Mando Unificado (PMU), el Líder del SG-SST como Coordinador Técnico y el Jefe de Brigada como Comandante de Escena en el terreno operacional.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Numeral 5 y Ley 1523 de 2012',
      isCustomized: false
    },
    {
      id: 8,
      title: '8. Procedimientos Operativos Normalizados (PON) por Amenaza Específica',
      content: 'Se formalizan y socializan los PON específicos para: Sismo (PON-SIS-001), Incendio Estructural (PON-INC-002), Evacuación General (PON-EVA-003), Fuga de Gas y Derrame Químico (PON-QUI-004) y Atención de Lesionados (PON-MED-005), detallando las acciones precisas en las fases Antes, Durante y Después.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Numeral 7',
      isCustomized: false
    },
    {
      id: 9,
      title: '9. Plan de Evacuación, Señalización y Puntos de Encuentro Certificados',
      content: 'Se establecen rutas primarias y alternas con planos arquitectónicos fijados en sitios visibles, señalización fotoluminiscente conforme a la NTC 1461, luces de emergencia autónomas por 90 minutos y dos Puntos de Encuentro exteriores debidamente delimitados libres de riesgos aéreos.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Numeral 8',
      isCustomized: false
    },
    {
      id: 10,
      title: '10. Conformación, Perfil y Dotación de la Brigada de Emergencias',
      content: 'La Brigada de Emergencias es voluntaria, con representatividad en todos los turnos de trabajo, constituida formalmente mediante acta y dotada de chalecos distintivos por especialidad, radios bidireccionales, megáfonos, linternas antichispa y botiquines portátiles.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Numeral 11 y Res. 0312 Estándar 5.1.2',
      isCustomized: false
    },
    {
      id: 11,
      title: '11. Programa de Capacitación y Entrenamiento de Brigadistas',
      content: 'Los brigadistas reciben mínimo 32 horas de formación anual certificada por entidades idóneas (Cuerpo de Bomberos, Cruz Roja, Defensa Civil o ARL) en primeros auxilios, control de incendios en campo de fuego real y técnicas de evacuación con reanimación cardiopulmonar.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Numeral 11',
      isCustomized: false
    },
    {
      id: 12,
      title: '12. Inventario, Inspección y Mantenimiento de Equipos de Emergencia',
      content: 'Todos los extintores se inspeccionan mensualmente conforme a la NTC 2885 / NFPA 10 registrando presión, precintos y fecha de recarga anual. Los botiquines Tipo B se inspeccionan para reponer vencimientos según Res. 0705/07, y los sistemas de alarma se someten a pruebas auditivas trimestrales.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Numeral 6 y NTC 2885',
      isCustomized: false
    },
    {
      id: 13,
      title: '13. Planeación, Ejecución y Evaluación de Simulacros Anuales',
      content: 'En cumplimiento del Parágrafo 2 del Artículo 2.2.4.6.25 del Decreto 1072 de 2015, se realiza obligatoriamente como mínimo un (1) simulacro de emergencia al año con participación de todo el personal, elaborando un informe técnico con cronometraje, censo de evacuados y plan de mejora derivado a la Matriz ACPM.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Parágrafo 2 y Res. 0312 Estándar 5.1.3',
      isCustomized: false
    },
    {
      id: 14,
      title: '14. Articulación y Coordinación con Organismos de Socorro Locales',
      content: 'Se mantiene canal de comunicación directo y actualizado con el Cuerpo de Bomberos de Cali, Policía Nacional (Línea 123), Cruz Roja, Defensa Civil y Centro Regulador de Urgencias y Emergencias (CRUE) para articulación en caso de contingencias de Nivel II o III.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Numeral 9',
      isCustomized: false
    },
    {
      id: 15,
      title: '15. Sistema de Notificación, Alarmas y Comunicaciones de Crisis',
      content: 'Se establece un código sonoro estandarizado: 1) Sirena intermitente: Alerta / Alistamiento de Brigada; 2) Sirena continua por más de 15 segundos: Evacuación Inmediata obligatoria. Las comunicaciones hacia medios de prensa o familiares son canalizadas exclusivamente por el Representante Legal.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Numeral 10',
      isCustomized: false
    },
    {
      id: 16,
      title: '16. Procedimiento para el Retorno Seguro a la Normalidad',
      content: 'El reingreso a las áreas evacuadas solo puede ser autorizado por el Jefe de Emergencias previa emisión del informe técnico de habitabilidad segura emitido por los organismos de socorro y la brigada de emergencias.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Numeral 12',
      isCustomized: false
    },
    {
      id: 17,
      title: '17. Auditoría, Revisión y Rendición de Cuentas del Plan de Emergencias',
      content: 'El Plan de Emergencias se revisa de manera obligatoria anualmente o inmediatamente después de cualquier simulacro o evento real, presentando los resultados ante la Alta Dirección y el COPASST en la rendición de cuentas anual.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.30 y Art. 2.2.4.6.31',
      isCustomized: false
    },
    {
      id: 18,
      title: '18. Conservación y Custodia Documental a 20 Años',
      content: 'Conforme al Artículo 2.2.4.6.13 del Decreto 1072 de 2015, los planes de emergencias, los análisis de vulnerabilidad históricos, las actas de conformación de brigadas con sus certificados de entrenamiento y los informes de evaluación de simulacros anuales deben custodiarse y conservarse por un lapso mínimo de veinte (20) años en el Repositorio Documental Central con copia de respaldo inalterable.',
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
      signatureHash: 'SHA256-REP-GOMEZ-991204-EME-2026'
    },
    sstLeader: {
      name: 'Ing. Carlos Mendoza Vélez',
      role: 'Líder del SG-SST',
      license: 'Licencia SST No. 4512-VALLE (Vigencia 2028)',
      signed: true,
      date: '2026-01-20',
      signatureHash: 'SHA256-SST-MENDOZA-4512-EME-2026'
    },
    copasstPresident: {
      name: 'Javier Ramírez Ochoa',
      role: 'Presidente del COPASST',
      signed: true,
      date: '2026-01-20',
      signatureHash: 'SHA256-COP-RAMIREZ-771402-EME-2026'
    }
  },
  archivedTo20YearsRepository: true,
  repositoryRecordId: 'REC-EME-2026-001'
};
