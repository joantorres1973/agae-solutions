// src/lib/hazards-identification-mock.ts
import {
  Gtc45HazardItem,
  UnsafeConditionReport,
  MatrixRevisionLog,
  ChemicalSgaProduct,
  IndustrialHygieneMeasurement,
  HazardsIdentificationProcedure,
  DeficiencyLevelValue,
  ExposureLevelValue,
  ConsequenceLevelValue,
  ProbabilityInterpretation,
  RiskLevelInterpretation,
  RiskAcceptability
} from '@/types/hazards-identification';

/**
 * Función matemática oficial según Guía Técnica Colombiana GTC 45 (Segunda Actualización)
 */
export function calculateGtc45Risk(
  nd: DeficiencyLevelValue,
  ne: ExposureLevelValue,
  nc: ConsequenceLevelValue
): {
  np: number;
  probInterpretation: ProbabilityInterpretation;
  nr: number;
  riskInterpretation: RiskLevelInterpretation;
  acceptability: RiskAcceptability;
} {
  const np = nd * ne;
  let probInterpretation: ProbabilityInterpretation = 'BAJO';

  if (np >= 24) {
    probInterpretation = 'MUY_ALTO';
  } else if (np >= 10) {
    probInterpretation = 'ALTO';
  } else if (np >= 6) {
    probInterpretation = 'MEDIO';
  } else {
    probInterpretation = 'BAJO';
  }

  const nr = np * nc;
  let riskInterpretation: RiskLevelInterpretation = 'IV';
  let acceptability: RiskAcceptability = 'ACEPTABLE';

  if (nr >= 600) {
    riskInterpretation = 'I';
    acceptability = 'NO_ACEPTABLE';
  } else if (nr >= 150) {
    riskInterpretation = 'II';
    acceptability = 'NO_ACEPTABLE_O_ACEPTABLE_CON_CONTROL_ESPECIFICO';
  } else if (nr >= 40) {
    riskInterpretation = 'III';
    acceptability = 'MEJORABLE';
  } else {
    riskInterpretation = 'IV';
    acceptability = 'ACEPTABLE';
  }

  return { np, probInterpretation, nr, riskInterpretation, acceptability };
}

/**
 * 1. Peligros de la Matriz IPEVR (GTC 45) - Estándar 4.1.1
 */
export const initialGtc45Hazards: Gtc45HazardItem[] = [
  {
    id: 'gtc-001',
    code: 'PEL-TRA-001',
    process: 'Transporte y Distribución Nacional',
    zone: 'Carreteras Nacionales / Corredor Bogotá-Buenaventura',
    activity: 'Conducción de tractocamiones de carga pesada',
    task: 'Transporte intermunicipal en trayectos prolongados y nocturnos',
    isRoutine: true,
    classification: 'CONDICIONES_SEGURIDAD',
    hazardDescription: 'Riesgo público y vial: Colisiones, volcamiento de tractomula, fallas mecánicas de terceros, micro-sueño y estado vial crítico.',
    possibleEffects: 'Politramautismos graves, fracturas múltiples, trauma craneoencefálico, fallecimiento de conductor y terceros, daños a la carga y al activo.',
    existingControls: {
      source: 'Mantenimiento preventivo quincenal de flota, telemetría GPS con sensores ADAS anticolisión.',
      medium: 'Planificación de rutas seguras con puntos de descanso autorizados cada 4 horas.',
      worker: 'Capacitación en manejo defensivo, política de prevención de fatiga, pausas activas obligatorias.'
    },
    deficiencyLevel: 6,
    exposureLevel: 4,
    probabilityLevel: 24,
    probabilityInterpretation: 'MUY_ALTO',
    consequenceLevel: 100,
    riskLevel: 2400,
    riskInterpretation: 'I',
    acceptability: 'NO_ACEPTABLE',
    exposedCount: { plant: 42, contractors: 8, temporary: 0, total: 50 },
    worstConsequence: 'Muerte del conductor, terceros y pérdida total del equipo de transporte.',
    associatedLegalRequirement: 'Ley 1503 de 2011, Res. 40595 de 2022 (PESV Paso 6 y 13), Decreto 1072 Art. 2.2.4.6.15.',
    interventionMeasures: {
      elimination: 'No viable por naturaleza del objeto social de transporte de carga.',
      substitution: 'Renovación paulatina de flota por vehículos con freno autónomo de emergencia (AEB).',
      engineeringControls: 'Instalación de cámaras de fatiga con inteligencia artificial en cabina conectadas a central de monitoreo 24/7.',
      administrativeControls: 'Límite estricto de 8h de conducción diaria, relevo de tripulación en trayectos superiores a 400 km, descansos de 45 min.',
      epp: 'Cinturón de seguridad de tres puntos certificado, calzado de seguridad dieléctrico con puntera.'
    },
    evaluatorName: 'Ing. Carlos Mendoza (Lic. SST 4512-VALLE)',
    evaluationDate: '2026-01-15',
    lastReviewDate: '2026-02-18',
    status: 'CONTROLADO'
  },
  {
    id: 'gtc-002',
    code: 'PEL-MAN-002',
    process: 'Mantenimiento y Alistamiento Mecánico',
    zone: 'Taller Central / Fosa de Engrase y Alineación',
    activity: 'Inspección de sistemas de frenos neumáticos y tren motriz',
    task: 'Desmonte de llantas de tracción duales y tambores de freno con taladro neumático',
    isRoutine: true,
    classification: 'FISICO',
    hazardDescription: 'Ruido continuo y de impacto generado por compresores industriales y pistolas neumáticas de impacto de 1 pulgada.',
    possibleEffects: 'Hipoacusia neurosensorial bilateral inducida por ruido (HNIR), acúfenos, fatiga auditiva, estrés ocupacional.',
    existingControls: {
      source: 'Mantenimiento y lubricación de compresores y herramientas de torque neumático.',
      medium: 'Distanciamiento entre puestos de llanteo y zona de motores.',
      worker: 'Protectores auditivos de inserción de silicona premoldeada (NRR 25 dB).'
    },
    deficiencyLevel: 6,
    exposureLevel: 3,
    probabilityLevel: 18,
    probabilityInterpretation: 'ALTO',
    consequenceLevel: 25,
    riskLevel: 450,
    riskInterpretation: 'II',
    acceptability: 'NO_ACEPTABLE_O_ACEPTABLE_CON_CONTROL_ESPECIFICO',
    exposedCount: { plant: 12, contractors: 4, temporary: 0, total: 16 },
    worstConsequence: 'Pérdida permanente de la capacidad laboral por sordera profesional (CIE-10 H83.3 / H90.3).',
    associatedLegalRequirement: 'Resolución 1792 de 1990 (Límite 85 dBA para 8h), Res. 2400 de 1979 Art. 88-96, Dec. 1072 Art. 2.2.4.6.24.',
    interventionMeasures: {
      engineeringControls: 'Cabina insonorizada para el compresor de aire principal con silenciadores de escape.',
      administrativeControls: 'Rotación del personal en banco de llanteo (máximo 2h continuas de exposición a pistola neumática), dosimetría semestral.',
      epp: 'Protección auditiva tipo copa acoplable a casco NRR 29 dB combinada con tapón de inserción (doble protección para >100 dBA).'
    },
    evaluatorName: 'Dra. Patricia Gómez (Esp. Higiene Industrial Lic. 7844-BOG)',
    evaluationDate: '2026-01-20',
    lastReviewDate: '2026-02-10',
    status: 'CONTROLADO'
  },
  {
    id: 'gtc-003',
    code: 'PEL-LOG-003',
    process: 'Almacenamiento y Operaciones de Bodega',
    zone: 'Bodega Principal / Centro Logístico de Distribución',
    activity: 'Manipulación de mercancías y preparación de pedidos (picking/packing)',
    task: 'Levantamiento y cargue manual de bultos y cajas de repuestos pesados (>25 kg)',
    isRoutine: true,
    classification: 'BIOMECANICO',
    hazardDescription: 'Carga física dinámica: Levantamiento manual de cargas pesadas, flexión repetitiva de tronco, sobreesfuerzos musculares y posturas forzadas.',
    possibleEffects: 'Lumbalgia mecánica aguda y crónica, hernia discal lumbar L4-L5/S1, espasmos paravertebrales, síndrome del manguito rotador.',
    existingControls: {
      source: 'Carretillas manuales y gatos hidráulicos disponibles en bodega.',
      medium: 'Pasillos despejados y señalización de capacidades máximas de estantería.',
      worker: 'Capacitación en higiene postural y técnica de levantamiento con rodillas.'
    },
    deficiencyLevel: 6,
    exposureLevel: 3,
    probabilityLevel: 18,
    probabilityInterpretation: 'ALTO',
    consequenceLevel: 25,
    riskLevel: 450,
    riskInterpretation: 'II',
    acceptability: 'NO_ACEPTABLE_O_ACEPTABLE_CON_CONTROL_ESPECIFICO',
    exposedCount: { plant: 24, contractors: 6, temporary: 4, total: 34 },
    worstConsequence: 'Discopatía degenerativa con restricción laboral permanente y pérdida de capacidad laboral.',
    associatedLegalRequirement: 'Resolución 2400 de 1979 Art. 388-397 (Límite 25 kg varones, 12.5 kg mujeres), Decreto 1072 Art. 2.2.4.6.15.',
    interventionMeasures: {
      substitution: 'Sustitución de embalajes de 40 kg por presentaciones máximas fraccionadas de 20 kg.',
      engineeringControls: 'Adquisición de mesa elevadora tipo tijera neumática y transpaletas eléctricas asistidas.',
      administrativeControls: 'Pausas biomecánicas activas supervisadas 2 veces al día (10 am y 3 pm), rotación de puestos.',
      epp: 'Guantes de alta adherencia con refuerzo en palma antideslizante, faja biomecánica ergonómica certificada.'
    },
    evaluatorName: 'Fisioterapeuta Andrea Castro (Esp. Ergonomía)',
    evaluationDate: '2026-01-25',
    lastReviewDate: '2026-03-01',
    status: 'CONTROLADO'
  },
  {
    id: 'gtc-004',
    code: 'PEL-QUI-004',
    process: 'Mantenimiento y Limpieza Industrial',
    zone: 'Área de Lavado y Desengrase Mecánico',
    activity: 'Desengrase de piezas de motor y transmisiones diésel',
    task: 'Aplicación por aspersión y brocha de desengrasante solvente de alta evaporación',
    isRoutine: true,
    classification: 'QUIMICO',
    hazardDescription: 'Líquidos, vapores y aerosoles de solvente hidrocarburo aromático: Inhalación de vapores orgánicos y contacto dérmico continuo.',
    possibleEffects: 'Dermatitis por contacto irritativa y alérgica, cefaleas, mareos, irritación ocular y respiratoria, toxicidad hepática crónica.',
    existingControls: {
      source: 'Recipientes con tapa hermética de seguridad antichispa.',
      medium: 'Zona abierta con ventilación natural perimetral.',
      worker: 'Uso de guantes de nitrilo y respirador media cara con cartuchos para vapores orgánicos.'
    },
    deficiencyLevel: 6,
    exposureLevel: 2,
    probabilityLevel: 12,
    probabilityInterpretation: 'ALTO',
    consequenceLevel: 25,
    riskLevel: 300,
    riskInterpretation: 'II',
    acceptability: 'NO_ACEPTABLE_O_ACEPTABLE_CON_CONTROL_ESPECIFICO',
    exposedCount: { plant: 6, contractors: 2, temporary: 0, total: 8 },
    worstConsequence: 'Enfermedad laboral por intoxicación crónica o dermatitis severa con pérdida de capacidad.',
    associatedLegalRequirement: 'Decreto 1496 de 2018 (SGA), Res. 773 de 2021, Ley 55 de 1993, Decreto 1072 Art. 2.2.4.6.15.',
    interventionMeasures: {
      substitution: 'Sustitución de solvente a base de nafta por desengrasante biodegradable base agua no inflamable pH neutro.',
      engineeringControls: 'Instalación de cabina de lavado con recirculación y extracción localizada con filtro de carbón activado.',
      administrativeControls: 'FDS disponible en el puesto, etiquetado SGA obligatorio, inspección mensual de EPP.',
      epp: 'Respirador 3M serie 6000 con cartuchos 6001 (Vapores Orgánicos), guantes de nitrilo calibre 15 mil, monogafas químicas.'
    },
    evaluatorName: 'Ing. Químico Fernando Rincón (Esp. Toxicología Laboral)',
    evaluationDate: '2026-01-28',
    lastReviewDate: '2026-02-25',
    status: 'CONTROLADO'
  },
  {
    id: 'gtc-005',
    code: 'PEL-ALT-005',
    process: 'Infraestructura y Mantenimiento Locativo',
    zone: 'Cubiertas de Bodegas y Racks de Almacenamiento',
    activity: 'Trabajo en alturas en mantenimiento de techos, luminarias y estanterías (>2.0 metros)',
    task: 'Inspección de canaletas de lluvia y cambio de reflectores LED industriales a 7 metros de altura',
    isRoutine: false,
    classification: 'CONDICIONES_SEGURIDAD',
    hazardDescription: 'Trabajo en alturas: Caída a diferente nivel por resbalón, colapso de teja traslúcida o falla en línea de vida.',
    possibleEffects: 'Trauma raquimedular, politraumatismos severos, incapacidad permanente total o muerte.',
    existingControls: {
      source: 'Línea de vida horizontal certificada instalada en cumbrera.',
      medium: 'Señalización y acordonamiento de zona inferior contra caída de objetos.',
      worker: 'Personal con curso vigente de Coordinador y Trabajador Autorizado de Alturas (Res. 4272/21).'
    },
    deficiencyLevel: 6,
    exposureLevel: 2,
    probabilityLevel: 12,
    probabilityInterpretation: 'ALTO',
    consequenceLevel: 100,
    riskLevel: 1200,
    riskInterpretation: 'I',
    acceptability: 'NO_ACEPTABLE',
    exposedCount: { plant: 4, contractors: 6, temporary: 0, total: 10 },
    worstConsequence: 'Muerte instantánea por impacto contra piso de concreto desde 7 metros.',
    associatedLegalRequirement: 'Resolución 4272 de 2021 (Reglamento de Seguridad para Trabajos en Alturas), Dec. 1072 Art. 2.2.4.6.24.',
    interventionMeasures: {
      elimination: 'Utilización de pértigas telescópicas para cambio de luminarias desde el nivel del suelo donde aplique.',
      engineeringControls: 'Pasarela técnica con barandas perimetrales certificadas y malla anticaída bajo tejas traslúcidas.',
      administrativeControls: 'Permiso de trabajo en alturas obligatorio (PTA), lista de chequeo preoperacional de arnés y eslinga, acompañamiento de rescatista.',
      epp: 'Arnés de cuerpo entero dieléctrico de 4 argollas ANSI Z359.11, eslinga en Y con absorbedor de choque, casco con barbuquejo de 3 puntos.'
    },
    evaluatorName: 'Coordinador de Alturas Lic. 9021-CALI',
    evaluationDate: '2026-02-05',
    lastReviewDate: '2026-03-05',
    status: 'CONTROLADO'
  },
  {
    id: 'gtc-006',
    code: 'PEL-PSI-006',
    process: 'Gestión Administrativa y Comercial',
    zone: 'Oficinas Administrativas y Central de Monitoreo',
    activity: 'Despacho de carga, atención de clientes y servicio 24/7',
    task: 'Gestión de novedades de ruta, monitoreo continuo de alarmas y presión por tiempos de entrega',
    isRoutine: true,
    classification: 'PSICOSOCIAL',
    hazardDescription: 'Carga mental, demandas emocionales, jornadas de trabajo extensas en turnos rotativos y alta responsabilidad por valor de la carga.',
    possibleEffects: 'Síndrome de Burnout (agotamiento crónico), trastornos del sueño, ansiedad, hipertensión reactiva, cefalea tensional.',
    existingControls: {
      source: 'Distribución de turnos en turnos rotativos de 8 horas con descansos dominicales.',
      medium: 'Puestos de trabajo climatizados y aislados de ruidos operativos.',
      worker: 'Capacitaciones del Comité de Convivencia Laboral en manejo del estrés y comunicación asertiva.'
    },
    deficiencyLevel: 2,
    exposureLevel: 3,
    probabilityLevel: 6,
    probabilityInterpretation: 'MEDIO',
    consequenceLevel: 25,
    riskLevel: 150,
    riskInterpretation: 'II',
    acceptability: 'NO_ACEPTABLE_O_ACEPTABLE_CON_CONTROL_ESPECIFICO',
    exposedCount: { plant: 18, contractors: 0, temporary: 2, total: 20 },
    worstConsequence: 'Episodio depresivo mayor con incapacidad prolongada o renuncia de personal clave.',
    associatedLegalRequirement: 'Resolución 2764 de 2022 (Batería de Instrumentos de Riesgo Psicosocial), Res. 3461 de 2025 (Prevención Acoso Laboral).',
    interventionMeasures: {
      engineeringControls: 'Optimización de pantallas de monitoreo antirreflejo y aislamiento acústico de la central.',
      administrativeControls: 'Aplicación anual de la batería psicosocial avalada por MinTrabajo, programa de desconexión laboral efectiva (Ley 2191/22).',
      epp: 'No aplica para factor psicosocial.'
    },
    evaluatorName: 'Psicóloga Especialista SST Lic. 3314-ANTIOQUIA',
    evaluationDate: '2026-02-12',
    lastReviewDate: '2026-03-08',
    status: 'CONTROLADO'
  },
  {
    id: 'gtc-007',
    code: 'PEL-ELE-007',
    process: 'Operaciones de Carga y Mantenimiento',
    zone: 'Subestación Eléctrica y Cuarto de Baterías de Montacargas',
    activity: 'Recarga de bancos de baterías industriales y tableros de potencia',
    task: 'Conexión y desconexión de cables de alta corriente (48V / 800Ah) y mantenimiento de tableros 440V',
    isRoutine: true,
    classification: 'CONDICIONES_SEGURIDAD',
    hazardDescription: 'Riesgo eléctrico: Contacto directo o indirecto con conductores energizados, arco eléctrico y chispa en presencia de hidrógeno.',
    possibleEffects: 'Electrocución, quemaduras de tercer grado por arco eléctrico, fibrilación ventricular, explosión por acumulación de gas hidrógeno.',
    existingControls: {
      source: 'Extractores a prueba de explosión (clase I div 1) en cuarto de baterías.',
      medium: 'Tableros cerrados con cerradura de seguridad y señalización de peligro RETIE.',
      worker: 'Personal técnico electricista con tarjeta CONALREC y procedimiento LOTO.'
    },
    deficiencyLevel: 6,
    exposureLevel: 2,
    probabilityLevel: 12,
    probabilityInterpretation: 'ALTO',
    consequenceLevel: 60,
    riskLevel: 720,
    riskInterpretation: 'I',
    acceptability: 'NO_ACEPTABLE',
    exposedCount: { plant: 5, contractors: 3, temporary: 0, total: 8 },
    worstConsequence: 'Muerte por choque eléctrico o quemaduras extensas con secuelas permanentes.',
    associatedLegalRequirement: 'RETIE (Reglamento Técnico de Instalaciones Eléctricas), Res. 5018 de 2019 (Seguridad en Sector Eléctrico), Dec. 1072.',
    interventionMeasures: {
      engineeringControls: 'Instalación de sensores de hidrógeno con alarma sonora y enclavamiento de ventilación forzada.',
      administrativeControls: 'Procedimiento de Bloqueo y Etiquetado (LOTO) estricto de 6 pasos, permiso de trabajo en caliente y eléctrico.',
      epp: 'Careta de protección contra arco eléctrico cal/cm² 12, guantes dieléctricos Clase 00 y Clase 1 con sobreguantes de cuero, traje ignífugo NFPA 70E.'
    },
    evaluatorName: 'Ing. Electricista Hernando Silva (Lic. SST 1102)',
    evaluationDate: '2026-02-15',
    lastReviewDate: '2026-03-12',
    status: 'CONTROLADO'
  },
  {
    id: 'gtc-008',
    code: 'PEL-BIO-008',
    process: 'Saneamiento, Aseo y Servicios Generales',
    zone: 'Baterías Sanitarias, Cafetería y Manejo de Basuras',
    activity: 'Limpieza y desinfección de baños y recolección de residuos RESPEL',
    task: 'Limpieza de sanitarios y recolección de bolsas rojas de residuos biológicos',
    isRoutine: true,
    classification: 'BIOLOGICO',
    hazardDescription: 'Exposición a microorganismos patógenos (bacterias, virus, hongos) y fluidos corporales.',
    possibleEffects: 'Gastroenteritis bacteriana, hepatitis A, infecciones dérmicas, conjuntivitis infecciosa.',
    existingControls: {
      source: 'Desinfectantes de grado hospitalario con amonio cuaternario quinta generación.',
      medium: 'Dispensadores automáticos de jabón y papel toalla, canecas de pedal.',
      worker: 'Esquema de vacunación ocupacional completo (Hepatitis B, Tétanos, Influenza).'
    },
    deficiencyLevel: 2,
    exposureLevel: 3,
    probabilityLevel: 6,
    probabilityInterpretation: 'MEDIO',
    consequenceLevel: 10,
    riskLevel: 60,
    riskInterpretation: 'III',
    acceptability: 'MEJORABLE',
    exposedCount: { plant: 6, contractors: 2, temporary: 0, total: 8 },
    worstConsequence: 'Infección sistémica con hospitalización de 5 a 10 días.',
    associatedLegalRequirement: 'Resolución 2400 de 1979 Art. 17 al 38, Decreto 1072 Art. 2.2.4.6.15.',
    interventionMeasures: {
      engineeringControls: 'Ventilación mecánica forzada en baterías sanitarias interiores con renovación de aire.',
      administrativeControls: 'Protocolo de bioseguridad y código nacional de colores para bolsas de residuos Res. 2184/19.',
      epp: 'Guantes de caucho calibre 35 caña alta, delantal plástico impermeable, tapabocas termosellado y gafas de seguridad.'
    },
    evaluatorName: 'Líder SST Lic. 4512-VALLE',
    evaluationDate: '2026-02-20',
    lastReviewDate: '2026-03-15',
    status: 'CONTROLADO'
  }
];

/**
 * 2. Reportes de Condiciones y Actos Inseguros por Trabajadores (Estándar 4.1.2)
 */
export const initialUnsafeReports: UnsafeConditionReport[] = [
  {
    id: 'rep-001',
    consecutive: 'REP-2026-001',
    reportDate: '2026-02-03',
    reportedBy: 'Jhonathan Rivas Morales',
    reporterRole: 'Conductor de Tractocamión',
    reporterDocId: 'CC 79.845.120',
    locationArea: 'Patio de Maniobras No. 2 - Rampa de Salida',
    reportType: 'CONDICION_INSEGURA',
    hazardClassification: 'CONDICIONES_SEGURIDAD',
    description: 'Bache profundo con acumulación de agua y aceite en la rampa de acceso norte, que provoca que las llantas de tracción patinen al arrancar con carga pesada.',
    potentialConsequence: 'Riesgo de colisión contra la báscula de pesaje o volcamiento leve de remolque al perder adherencia.',
    severity: 'ALTA',
    status: 'CERRADO_EFECTIVO',
    copasstReviewDate: '2026-02-05',
    copasstConcept: 'COPASST verifica en campo. Se constata fuga de aceite de un vehículo visitante y deterioro del asfalto. Se ordena asfalto frío y canaleta de contención.',
    copasstActaNumber: 'Acta COPASST Ordinaria No. 02-2026',
    actionPlanDescription: 'Reparación con mezcla asfáltica en caliente y aplicación de material absorbente biodegradable.',
    assignedResponsible: 'Jefe de Mantenimiento Locativo',
    targetClosureDate: '2026-02-12',
    closedDate: '2026-02-10',
    linkedAcpmId: 'ACPM-2026-014'
  },
  {
    id: 'rep-002',
    consecutive: 'REP-2026-002',
    reportDate: '2026-02-14',
    reportedBy: 'Mariluz Henao Restrepo',
    reporterRole: 'Auxiliar de Picking y Almacén',
    reporterDocId: 'CC 52.631.980',
    locationArea: 'Bodega Central - Pasillo de Estantería D4',
    reportType: 'CONDICION_INSEGURA',
    hazardClassification: 'CONDICIONES_SEGURIDAD',
    description: 'Puntal de la estantería rack nivel 3 con abolladura severa por impacto de montacargas, con pandeo visible en la viga horizontal de carga.',
    potentialConsequence: 'Colapso progresivo de la estantería con caída de 2 toneladas de cajas sobre trabajadores del pasillo.',
    severity: 'ALTA',
    status: 'CERRADO_EFECTIVO',
    copasstReviewDate: '2026-02-15',
    copasstConcept: 'COPASST ordena descarga inmediata de la bahía D4 y acordonamiento preventivo con cinta de peligro.',
    copasstActaNumber: 'Acta COPASST Extraordinaria No. 01-2026',
    actionPlanDescription: 'Sustitución del puntal deformado e instalación de protectores metálicos de columna fijados a piso con anclaje químico.',
    assignedResponsible: 'Coordinador de Infraestructura',
    targetClosureDate: '2026-02-20',
    closedDate: '2026-02-19',
    linkedAcpmId: 'ACPM-2026-018'
  },
  {
    id: 'rep-003',
    consecutive: 'REP-2026-02-28',
    reportDate: '2026-02-28',
    reportedBy: 'Oscar David Murillo',
    reporterRole: 'Mecánico de Mantenimiento',
    reporterDocId: 'CC 98.412.304',
    locationArea: 'Taller de Motores - Banco de Trabajo No. 1',
    reportType: 'ACTO_INSEGURO',
    hazardClassification: 'CONDICIONES_SEGURIDAD',
    description: 'Trabajador contratista de torno operaba esmeril de banco sin la guarda de protección angular y sin usar careta facial completa.',
    potentialConsequence: 'Proyección violenta de fragmentos de disco abrasivo a alta velocidad contra el rostro u ojos del operador.',
    severity: 'ALTA',
    status: 'CERRADO_EFECTIVO',
    copasstReviewDate: '2026-03-02',
    copasstConcept: 'Intervención inmediata: Se suspende la labor del contratista, se reinstala guarda fija y se exige careta de policarbonato certificada ANSI Z87.1.',
    copasstActaNumber: 'Acta COPASST Ordinaria No. 03-2026',
    actionPlanDescription: 'Retroalimentación de seguridad al proveedor contratista y reinducción en normas críticas del SG-SST.',
    assignedResponsible: 'Supervisor de Taller',
    targetClosureDate: '2026-03-05',
    closedDate: '2026-03-04',
    linkedAcpmId: 'ACPM-2026-022'
  },
  {
    id: 'rep-004',
    consecutive: 'REP-2026-004',
    reportDate: '2026-03-08',
    reportedBy: 'Leidy Tatiana Beltrán',
    reporterRole: 'Operadora de Montacargas Eléctrico',
    reporterDocId: 'CC 1.018.445.678',
    locationArea: 'Zona de Carga de Baterías - Cuarto de Potencia',
    reportType: 'CONDICION_INSEGURA',
    hazardClassification: 'QUIMICO',
    description: 'Ducha de emergencia y lavaojos presenta fuga continua en válvula y presión de agua insuficiente al activar la palanca de emergencia.',
    potentialConsequence: 'Imposibilidad de realizar lavado ocular de emergencia en caso de salpicadura de ácido sulfúrico de batería.',
    severity: 'ALTA',
    status: 'EN_INTERVENCION',
    copasstReviewDate: '2026-03-10',
    copasstConcept: 'COPASST verifica caudal de agua: solo alcanza 15 L/min (norma ANSI Z358.1 exige mínimo 75.7 L/min). Se requiere cambio de válvula y purga de red.',
    copasstActaNumber: 'Acta COPASST Ordinaria No. 03-2026',
    actionPlanDescription: 'Cambio de tubería galvanizada a 1 pulgada y sustitución de válvula de apertura rápida por acero inoxidable.',
    assignedResponsible: 'Técnico de Mantenimiento Hidráulico',
    targetClosureDate: '2026-03-20',
    linkedAcpmId: 'ACPM-2026-028'
  },
  {
    id: 'rep-005',
    consecutive: 'REP-2026-005',
    reportDate: '2026-03-14',
    reportedBy: 'Andrés Felipe Caicedo',
    reporterRole: 'Despachador Nocturno',
    reporterDocId: 'CC 80.125.790',
    locationArea: 'Muelle de Carga Exterior Bahías 5 a 8',
    reportType: 'CONDICION_INSEGURA',
    hazardClassification: 'FISICO',
    description: 'Tres reflectores del muelle exterior fundidos. Durante el turno de 10 pm a 5 am la visibilidad es casi nula para acoplar la rampa niveladora.',
    potentialConsequence: 'Caída de montacargas al vacío entre el muelle y el remolque por cálculo erróneo del borde.',
    severity: 'MEDIA',
    status: 'EN_INTERVENCION',
    copasstReviewDate: '2026-03-16',
    copasstConcept: 'COPASST prioriza la compra de reflectores LED de 200W con sensor de fotocelda.',
    copasstActaNumber: 'Acta COPASST Ordinaria No. 03-2026',
    actionPlanDescription: 'Instalación de iluminación LED de alta potencia y pintura amarilla reflectiva de bordes de muelle.',
    assignedResponsible: 'Electricista de Turno',
    targetClosureDate: '2026-03-25'
  },
  {
    id: 'rep-006',
    consecutive: 'REP-2026-006',
    reportDate: '2026-03-20',
    reportedBy: 'Gladys Amparo Duque',
    reporterRole: 'Analista de Facturación y Cuentas',
    reporterDocId: 'CC 43.190.220',
    locationArea: 'Oficinas Administrativas Piso 2',
    reportType: 'SUGERENCIA_PREVENTIVA',
    hazardClassification: 'BIOMECANICO',
    description: 'Sillas ergonómicas de digitación tienen el pistón hidráulico desgastado y no retienen la altura adecuada, causando dolor cervical a los auxiliares.',
    potentialConsequence: 'Desarrollo de espasmos trapecio-cervicales y tendinitis de hombro por mala postura sostenida.',
    severity: 'BAJA',
    status: 'REGISTRADO',
    copasstReviewDate: '2026-03-22',
    copasstConcept: 'COPASST programa inspección ergonómica de los 14 puestos administrativos en la próxima reunión.',
    copasstActaNumber: 'Programada Acta No. 04-2026',
    actionPlanDescription: 'Mantenimiento y cambio de pistones neumáticos y ajuste de apoyabrazos.',
    assignedResponsible: 'Líder SST',
    targetClosureDate: '2026-04-10'
  }
];

/**
 * 3. Historial de Actualizaciones Obligatorias de la Matriz (Estándar 4.1.2)
 */
export const initialRevisionLogs: MatrixRevisionLog[] = [
  {
    id: 'rev-001',
    revisionCode: 'REV-IPEVR-2026-01',
    revisionDate: '2026-01-15',
    triggerType: 'REVISION_ANUAL_OBLIGATORIA',
    triggerDescription: 'Revisión anual integral del SG-SST conforme al Decreto 1072 de 2015 Art. 2.2.4.6.15. Actualización completa de todas las sedes y procesos.',
    hazardsAddedCount: 14,
    hazardsModifiedCount: 8,
    participants: {
      sstLeaderName: 'Ing. Carlos Mendoza (Lic. 4512-VALLE)',
      copasstRepresentativeName: 'Javier Ramírez (Presidente COPASST)',
      areaManagerName: 'Dra. María Elena Restrepo (Gerente de Operaciones)'
    },
    copasstActaRef: 'Acta COPASST Ordinaria No. 01-2026',
    generalConclusions: 'Matriz consolidada con 38 peligros evaluados. Se priorizaron 6 peligros en Nivel I (Crítico) asociados a transporte de carretera y alturas.',
    approvalStatus: 'APROBADA'
  },
  {
    id: 'rev-002',
    revisionCode: 'REV-IPEVR-2026-02',
    revisionDate: '2026-02-18',
    triggerType: 'ACCIDENTE_GRAVE_MORTAL',
    triggerDescription: 'Actualización obligatoria tras investigación técnica del accidente de trabajo AT-2026-001 (Caída desde rampa de descarga de tractomula - Res. 1401/07).',
    linkedReferenceCode: 'FURAT-2026-001 / INV-AT-2026-001',
    hazardsAddedCount: 2,
    hazardsModifiedCount: 3,
    participants: {
      sstLeaderName: 'Ing. Carlos Mendoza (Lic. 4512-VALLE)',
      copasstRepresentativeName: 'Javier Ramírez (Presidente COPASST)',
      areaManagerName: 'Ing. Mateo Gómez (Jefe de Taller)'
    },
    copasstActaRef: 'Acta COPASST Extraordinaria No. 01-2026',
    generalConclusions: 'Se recalificó el peligro PEL-TRA-001 y se agregaron controles de ingeniería para barandilla de acople y calzado con suela antideslizante SRC.',
    approvalStatus: 'APROBADA'
  },
  {
    id: 'rev-003',
    revisionCode: 'REV-IPEVR-2026-03',
    revisionDate: '2026-03-05',
    triggerType: 'CAMBIO_PROCESO_INSTALACIONES_MOC',
    triggerDescription: 'Gestión del cambio MOC-2026-001 por instalación de nuevo sistema automatizado de pesaje dinámico y sustitución de compresores en patio.',
    linkedReferenceCode: 'MOC-2026-001',
    hazardsAddedCount: 3,
    hazardsModifiedCount: 1,
    participants: {
      sstLeaderName: 'Ing. Carlos Mendoza (Lic. 4512-VALLE)',
      copasstRepresentativeName: 'Javier Ramírez (Presidente COPASST)',
      areaManagerName: 'Arq. Roberto Valencia (Contratista de Obra)'
    },
    copasstActaRef: 'Acta COPASST Ordinaria No. 03-2026',
    generalConclusions: 'Se identificaron riesgos de atrapamiento y ruido en la nueva zona de pesaje. Se incorporaron paradas de emergencia cableadas y guardas.',
    approvalStatus: 'APROBADA'
  }
];

/**
 * 4. Inventario Químico bajo SGA / GHS (Estándar 4.1.3 - Dec. 1496/18 y Res. 773/21)
 */
export const initialChemicalProducts: ChemicalSgaProduct[] = [
  {
    id: 'quim-001',
    internalCode: 'QUIM-SGA-001',
    commercialName: 'Solvente Desengrasante Dieléctrico Safety-Clean',
    chemicalName: 'Destilados de petróleo ligeros tratados con hidrógeno (Nafta solvente)',
    casNumber: '64742-47-8',
    manufacturerOrSupplier: 'Químicos Industriales Andinos S.A.S.',
    physicalState: 'LIQUIDO',
    storageLocation: 'Bodega de Químicos - Estante 2 y Taller Central',
    currentStock: 45,
    stockUnit: 'GALONES',
    signalWord: 'PELIGRO',
    pictograms: ['GHS02_INFLAMABLE', 'GHS07_IRRITACION_NOCIVO', 'GHS08_PELIGRO_SALUD_CMR'],
    hazardStatementsH: [
      'H226: Líquidos y vapores inflamables',
      'H304: Puede ser mortal en caso de ingestión y penetración en las vías respiratorias',
      'H315: Provoca irritación cutánea',
      'H336: Puede provocar somnolencia o vértigo',
      'H351: Se sospecha que provoca cáncer (IARC 2B)'
    ],
    precautionaryStatementsP: [
      'P210: Mantener alejado del calor, chispas, llamas al descubierto',
      'P261: Evitar respirar vapores/aerosoles',
      'P280: Usar guantes de nitrilo, ropa de protección y gafas de seguridad',
      'P301+P310: EN CASO DE INGESTIÓN: Llamar inmediatamente a un centro de toxicología',
      'P403+P235: Almacenar en lugar bien ventilado. Mantener fresco'
    ],
    iarcCategory: 'GRUPO_2B_POSIBLE_CARCINOGENO',
    isMutagenicOrReprotoxic: false,
    isHighAcuteToxicity: false,
    fdsStatus: 'VIGENTE_16_SECCIONES',
    fdsRevisionDate: '2025-08-10',
    fdsExpiryDate: '2030-08-10',
    unClass: 'CLASE_3_LIQUIDOS_INFLAMABLES',
    incompatibleClasses: ['CLASE_5_COMBURENTES_PEROXIDOS', 'CLASE_1_EXPLOSIVOS'],
    requiredEpp: ['Respirador 3M media cara con cartuchos 6001 (Vapores)', 'Guantes de nitrilo calibre 15', 'Monogafas químicas anti-empañantes'],
    emergencyFirstAid: 'Inhalación: Llevar al aire libre. Piel: Lavar con abundante agua por 15 min. Ojos: Lavado en lavaojos 15 min. No inducir el vómito.',
    spillControlProtocol: 'Eliminar fuentes de ignición. Absorber con vermiculita o arena seca. Disponer como residuo RESPEL en bolsa roja rotulada.',
    status: 'USO_RESTRINGIDO'
  },
  {
    id: 'quim-002',
    internalCode: 'QUIM-SGA-002',
    commercialName: 'Desengrasante Cáustico para Chasis Heavy-Degreaser',
    chemicalName: 'Hidróxido de sodio en solución acuosa al 15% con tensioactivos no iónicos',
    casNumber: '1310-73-2',
    manufacturerOrSupplier: 'Ecolab Colombia S.A.S.',
    physicalState: 'LIQUIDO',
    storageLocation: 'Zona de Lavado Pesado - Dique de retención',
    currentStock: 120,
    stockUnit: 'GALONES',
    signalWord: 'PELIGRO',
    pictograms: ['GHS05_CORROSIVO', 'GHS07_IRRITACION_NOCIVO'],
    hazardStatementsH: [
      'H314: Provoca quemaduras graves en la piel y lesiones oculares graves',
      'H290: Puede ser corrosivo para los metales',
      'H302: Nocivo en caso de ingestión'
    ],
    precautionaryStatementsP: [
      'P260: No respirar el polvo/el humo/el gas/la niebla/los vapores/el aerosol',
      'P264: Lavarse concienzudamente tras la manipulación',
      'P280: Llevar guantes de neopreno/prendas de protección/gafas y máscara de protección facial',
      'P305+P351+P338: EN CASO DE CONTACTO CON LOS OJOS: Enjuagar con agua cuidadosamente durante varios minutos'
    ],
    iarcCategory: 'NO_APLICA',
    isMutagenicOrReprotoxic: false,
    isHighAcuteToxicity: true,
    fdsStatus: 'VIGENTE_16_SECCIONES',
    fdsRevisionDate: '2025-05-14',
    fdsExpiryDate: '2030-05-14',
    unClass: 'CLASE_8_CORROSIVOS',
    incompatibleClasses: ['CLASE_3_LIQUIDOS_INFLAMABLES', 'CLASE_4_SOLIDOS_INFLAMABLES'],
    requiredEpp: ['Careta de protección facial completa con visor de policarbonato', 'Delantal de PVC impermeable', 'Guantes de neopreno caña larga', 'Botas de caucho con puntera'],
    emergencyFirstAid: 'Contacto ocular/dérmico: Irrigación inmediata en ducha de emergencia mínimo 20 minutos sin frotar. Atención médica urgente.',
    spillControlProtocol: 'Contener con dique absorbente neutro. Neutralizar con ácido cítrico diluido bajo monitoreo de pH (6-8). Entregar a gestor RESPEL.',
    status: 'AUTORIZADO_USO'
  },
  {
    id: 'quim-003',
    internalCode: 'QUIM-SGA-003',
    commercialName: 'Aceite Lubricante de Motor Diésel 15W-40 Mobil Delvac',
    chemicalName: 'Aceites base minerales altamente refinados con aditivos de zinc (ZDDP)',
    casNumber: '64742-54-7',
    manufacturerOrSupplier: 'Terpel / ExxonMobil Colombia',
    physicalState: 'LIQUIDO',
    storageLocation: 'Almacén de Lubricantes - Dique Antiderrame',
    currentStock: 250,
    stockUnit: 'GALONES',
    signalWord: 'ATENCION',
    pictograms: ['GHS07_IRRITACION_NOCIVO'],
    hazardStatementsH: [
      'H316: Provoca una leve irritación cutánea',
      'H413: Puede ser nocivo para los organismos acuáticos con efectos nocivos duraderos'
    ],
    precautionaryStatementsP: [
      'P273: Evitar su liberación al medio ambiente',
      'P280: Llevar guantes de protección de nitrilo',
      'P501: Eliminar el contenido/recipiente en estación de acopio RESPEL'
    ],
    iarcCategory: 'GRUPO_3_NO_CLASIFICABLE',
    isMutagenicOrReprotoxic: false,
    isHighAcuteToxicity: false,
    fdsStatus: 'VIGENTE_16_SECCIONES',
    fdsRevisionDate: '2025-03-20',
    fdsExpiryDate: '2030-03-20',
    unClass: 'CLASE_9_MISCELANEOS',
    incompatibleClasses: ['CLASE_5_COMBURENTES_PEROXIDOS'],
    requiredEpp: ['Guantes de nitrilo desechables', 'Gafas de seguridad con protección lateral', 'Calzado dieléctrico con suela resistente a hidrocarburos'],
    emergencyFirstAid: 'Piel: Lavar con agua y jabón desengrasante. Ojos: Lavar con agua 15 min.',
    spillControlProtocol: 'Telas y cordones oleofílicos hidrofóbicos. Depositar en caneca metálica rotulada "Aceite Usado".',
    status: 'AUTORIZADO_USO'
  },
  {
    id: 'quim-004',
    internalCode: 'QUIM-SGA-004',
    commercialName: 'Gas Propano Licuado GLP (Combustible de Montacargas)',
    chemicalName: 'Propano (95%) con etano y butano olorizado con etilmercaptano',
    casNumber: '74-98-6',
    manufacturerOrSupplier: 'Chilco Gas / Gas País S.A.',
    physicalState: 'GAS',
    storageLocation: 'Jaula Exterior Enrejada - Patio Norte',
    currentStock: 12,
    stockUnit: 'CILINDROS',
    signalWord: 'PELIGRO',
    pictograms: ['GHS02_INFLAMABLE', 'GHS04_GAS_PRESION'],
    hazardStatementsH: [
      'H220: Gas extremadamente inflamable',
      'H280: Contiene gas a presión; peligro de explosión en caso de calentamiento'
    ],
    precautionaryStatementsP: [
      'P210: Mantener alejado del calor, chispas, llamas abiertas',
      'P377: Fuga de gas con llama: No apagar si no se puede cortar el escape',
      'P410+P403: Proteger de la luz solar. Almacenar en lugar bien ventilado'
    ],
    iarcCategory: 'NO_APLICA',
    isMutagenicOrReprotoxic: false,
    isHighAcuteToxicity: false,
    fdsStatus: 'VIGENTE_16_SECCIONES',
    fdsRevisionDate: '2024-11-05',
    fdsExpiryDate: '2029-11-05',
    unClass: 'CLASE_2_GASES',
    incompatibleClasses: ['CLASE_5_COMBURENTES_PEROXIDOS', 'CLASE_1_EXPLOSIVOS', 'CLASE_3_LIQUIDOS_INFLAMABLES'],
    requiredEpp: ['Guantes de carnaza criogénica para recambio de cilindro', 'Gafas de seguridad', 'Calzado antiestático'],
    emergencyFirstAid: 'Contacto con gas líquido en expansión (quemadura por congelación): Lavar con agua tibia (no caliente). No frotar.',
    spillControlProtocol: 'Evacuar el área 100 metros a la redonda. Cortar válvula si es seguro. No accionar interruptores eléctricos.',
    status: 'AUTORIZADO_USO'
  },
  {
    id: 'quim-005',
    internalCode: 'QUIM-SGA-005',
    commercialName: 'Gas Refrigerante Ecológico R-134a para Cabinas',
    chemicalName: '1,1,1,2-Tetrafluoroetano',
    casNumber: '811-97-2',
    manufacturerOrSupplier: 'Chemours Colombia S.A.S.',
    physicalState: 'GAS',
    storageLocation: 'Taller de Climatización - Armario Metálico',
    currentStock: 4,
    stockUnit: 'CILINDROS',
    signalWord: 'ATENCION',
    pictograms: ['GHS04_GAS_PRESION'],
    hazardStatementsH: [
      'H280: Contiene gas a presión; peligro de explosión en caso de calentamiento'
    ],
    precautionaryStatementsP: [
      'P410+P403: Proteger de la luz solar. Almacenar en lugar bien ventilado'
    ],
    iarcCategory: 'GRUPO_3_NO_CLASIFICABLE',
    isMutagenicOrReprotoxic: false,
    isHighAcuteToxicity: false,
    fdsStatus: 'VIGENTE_16_SECCIONES',
    fdsRevisionDate: '2025-01-18',
    fdsExpiryDate: '2030-01-18',
    unClass: 'CLASE_2_GASES',
    incompatibleClasses: ['CLASE_1_EXPLOSIVOS'],
    requiredEpp: ['Guantes de protección térmica', 'Gafas de seguridad cerradas'],
    emergencyFirstAid: 'Inhalación: Aire fresco. Salpicadura: Enjuagar con agua tibia de inmediato.',
    spillControlProtocol: 'Ventilar recinto cerrado. Disipar al ambiente exterior si el escape es menor.',
    status: 'AUTORIZADO_USO'
  }
];

/**
 * 5. Mediciones Ambientales e Higiene Ocupacional (Estándar 4.1.4)
 */
export const initialHygieneMeasurements: IndustrialHygieneMeasurement[] = [
  {
    id: 'hig-001',
    reportCode: 'HIG-2026-RUIDO-01',
    measurementDate: '2026-02-12',
    agentType: 'RUIDO_DOSIMETRIA',
    assessedArea: 'Taller Mecánico Central - Banco de Llanteo y Frenos',
    assessedJobPosition: 'Mecánico de Frenos y Llantas Pesadas',
    exposedWorkersCount: 8,
    dailyExposureHours: 8,
    instrumentModel: 'Dosímetro de Ruido Personal Cirrus doseBadge5 CR:120A (Clase 1)',
    instrumentSerial: 'DB5-884102',
    onacCertificateNumber: 'CERT-ONAC-CAL-2025-11094',
    calibrationDate: '2025-09-15',
    calibrationValidUntil: '2026-09-15',
    appliedMethodology: 'ISO 9612:2009 (Estrategia basada en la tarea) y Resolución 1792 de 1990',
    measuredValue: 88.6,
    measurementUnit: 'dBA (TWA 8h)',
    regulatoryPermissibleLimitTlv: 85.0,
    calculatedDosePercent: 165.2,
    riskLevel: 'CRITICO_SUPERA_TLV',
    technicalInterpretation: 'El nivel sonoro continuo equivalente ponderado A (LAeq,8h) supera en 3.6 dBA el Valor Límite Permisible (TLV) de 85 dBA establecido en la Resolución 1792 de 1990, con una dosis de ruido del 165.2% (criterio OSHA/MinTrabajo factor de duplicación q=5). El nivel pico alcanzó 134.2 dBC durante el uso de pistola neumática.',
    engineeringRecommendations: [
      'Instalar silenciadores neumáticos de escape tipo sinterizado en las pistolas de impacto de 1 pulgada.',
      'Aislar acústicamente el compresor secundario con panel fonoabsorbente de lana mineral de 50 mm con densidad 40 kg/m³.',
      'Reemplazar mangueras con fugas de aire que generan ruidos continuos de silbido a alta frecuencia.'
    ],
    administrativeRecommendations: [
      'Incluir a los 8 mecánicos en el Programa de Vigilancia Epidemiológica (PVE) para Conservación Auditiva.',
      'Realizar audiometría tonal clínica con reposo auditivo previo de 14 horas cada 6 meses.',
      'Limitar el tiempo de operación continua de herramientas de impacto a máximo 3.5 horas por jornada mediante rotación de puesto.'
    ],
    recommendedEppAttenuator: 'Protección auditiva tipo copa acoplable a casco 3M Peltor X4A (NRR 27 dB) combinada con tapón premoldeado 1270 (NRR 24 dB), logrando una atenuación efectiva calculada de 32 dBA en oído.',
    hygienistName: 'Ing. María Paula Restrepo (Esp. Higiene Industrial)',
    hygienistLicense: 'Licencia SST No. 7844-BOGOTÁ',
    accreditedLaboratoryName: 'Laboratorio de Metrología e Higiene Acústica del Valle S.A.S. (Acreditado ONAC 19-LAB-042)',
    status: 'EN_SEGUIMIENTO_ACPM'
  },
  {
    id: 'hig-002',
    reportCode: 'HIG-2026-LUX-02',
    measurementDate: '2026-02-18',
    agentType: 'ILUMINACION_LUXOMETRIA',
    assessedArea: 'Bodega Principal - Pasillos de Almacenamiento y Estanterías Altas',
    assessedJobPosition: 'Auxiliares de Bodega y Montacarguistas',
    exposedWorkersCount: 22,
    dailyExposureHours: 8,
    instrumentModel: 'Luxómetro Digital Profesional Testo 540 con fotodiodo de silicio',
    instrumentSerial: 'TESTO-540-9921',
    onacCertificateNumber: 'CERT-ONAC-CAL-2025-08144',
    calibrationDate: '2025-07-22',
    calibrationValidUntil: '2026-07-22',
    appliedMethodology: 'RETILAP (Sección 410 - Niveles de Iluminancia) y Resolución 2400 de 1979 Art. 79-87',
    measuredValue: 142.0,
    measurementUnit: 'Lux (promedio en plano de trabajo a 0.85 m)',
    regulatoryPermissibleLimitTlv: 200.0,
    riskLevel: 'MEDIO_ALERTA',
    technicalInterpretation: 'El nivel medio de iluminación en los pasillos de estantería D3 y D4 arrojó 142 Lux, valor inferior al mínimo normativo exigido por RETILAP y Res. 2400/79 (200 Lux para bodegas de carga pesada con tránsito peatonal y de maquinaria). Adicionalmente se evidenció uniformidad deficiente (U0 = 0.32, mínimo exigido 0.40) generando zonas de sombra críticas.',
    engineeringRecommendations: [
      'Reemplazar 8 campanas de halogenuro metálico de 400W por luminarias lineales LED industriales High Bay de 150W con ópticas elípticas de 60°x90°.',
      'Limpiar difusores y reflectores de luminarias existentes que presentan 35% de pérdida lumínica por acumulación de polvo.',
      'Pintar franjas reflectivas blancas en los costados de las estanterías para incrementar la reflectancia lumínica del recinto.'
    ],
    administrativeRecommendations: [
      'Establecer cronograma bimestral de limpieza de luminarias y reposición inmediata de bombillos fundidos.',
      'Prohibir el apilamiento de pallets por encima del nivel de las luminarias que bloqueen el cono de luz.'
    ],
    recommendedEppAttenuator: 'No aplica atenuador. Se recomienda uso de linternas frontales LED recargables en cascos para labores de inspección en rincones profundos.',
    hygienistName: 'Ing. Alejandro Vega (Esp. Seguridad Industrial)',
    hygienistLicense: 'Licencia SST No. 6210-CUNDINAMARCA',
    accreditedLaboratoryName: 'Ingeniería y Mediciones Ambientales de Colombia Ltda. (Acreditado ONAC 17-LAB-019)',
    status: 'EN_SEGUIMIENTO_ACPM'
  },
  {
    id: 'hig-003',
    reportCode: 'HIG-2026-MAT-03',
    measurementDate: '2026-02-25',
    agentType: 'MATERIAL_PARTICULADO_PM10_PM25',
    assessedArea: 'Patio de Maniobras y Rampa de Carga Exterior',
    assessedJobPosition: 'Controlador de Patio y Despachadores',
    exposedWorkersCount: 6,
    dailyExposureHours: 8,
    instrumentModel: 'Monitor de Aerosoles en Tiempo Real DustTrak DRX 8533 (PM1, PM2.5, PM10)',
    instrumentSerial: 'TSI-DRX-44120',
    onacCertificateNumber: 'CERT-ONAC-CAL-2025-14920',
    calibrationDate: '2025-10-10',
    calibrationValidUntil: '2026-10-10',
    appliedMethodology: 'Método NIOSH 0500 (Partículas no reguladas de otra forma) y TLV de la ACGIH 2025',
    measuredValue: 1.84,
    measurementUnit: 'mg/m³ (Fracción Inhalable TWA 8h)',
    regulatoryPermissibleLimitTlv: 10.0,
    riskLevel: 'BAJO_CONFORME',
    technicalInterpretation: 'La concentración de material particulado total e inhalable se encuentra sustancialmente por debajo del TLV-TWA de la ACGIH (10 mg/m³ para fracción inhalable y 3 mg/m³ para fracción respirable). El nivel máximo puntual fue de 2.45 mg/m³ durante el despegue de vehículos pesados en piso seco sin asfalto.',
    engineeringRecommendations: [
      'Pavimentar en concreto rígido o asfalto el tramo de 120 metros de acceso este que actualmente es de afirmado.',
      'Implementar sistema de aspersión de agua con boquillas pulverizadoras en periodos secos para abatir el polvo en suspensión.'
    ],
    administrativeRecommendations: [
      'Mantener límite estricto de velocidad a 10 km/h en todas las zonas internas de la empresa mediante reductores de velocidad.',
      'Limpieza y barrido húmedo interdiario de los patios de maniobra.'
    ],
    recommendedEppAttenuator: 'Respirador desechable para partículas N95 (3M 8210) con sello facial para días secos y de alto flujo vehicular.',
    hygienistName: 'Químico Ambiental Jorge Eduardo Cárdenas',
    hygienistLicense: 'Licencia SST No. 9155-ANTIOQUIA',
    accreditedLaboratoryName: 'BioAmbiente Laboratorios Certificados S.A.S. (Acreditado ONAC 20-LAB-055)',
    status: 'EMITIDO_VIGENTE'
  },
  {
    id: 'hig-004',
    reportCode: 'HIG-2026-GAS-04',
    measurementDate: '2026-03-02',
    agentType: 'GASES_VAPORES_COMBUSTION',
    assessedArea: 'Bahía de Carga y Descarga de Bodega Principal',
    assessedJobPosition: 'Operadores de Montacargas a Gas GLP y Estibadores',
    exposedWorkersCount: 14,
    dailyExposureHours: 8,
    instrumentModel: 'Detector Multigas Portátil Industrial Scientific Ventis MX4 (CO, H2S, O2, LEL)',
    instrumentSerial: 'VENTIS-MX4-7719',
    onacCertificateNumber: 'CERT-ONAC-CAL-2025-12001',
    calibrationDate: '2025-11-02',
    calibrationValidUntil: '2026-11-02',
    appliedMethodology: 'Norma OSHA 29 CFR 1910.1000 y Límites Permisibles ACGIH para Monóxido de Carbono (CO)',
    measuredValue: 12.0,
    measurementUnit: 'ppm de Monóxido de Carbono (CO)',
    regulatoryPermissibleLimitTlv: 25.0,
    riskLevel: 'BAJO_CONFORME',
    technicalInterpretation: 'La concentración promedio de monóxido de carbono (CO) fue de 12 ppm, inferior al TLV-TWA de 25 ppm (ACGIH / MinTrabajo). Durante horas pico de descargue simultáneo con 3 montacargas a gas en bodega cerrada se registraron picos temporales de 21 ppm, cercanos al límite de alerta.',
    engineeringRecommendations: [
      'Mantener abiertos permanentemente los portones laterales de ventilación cruzada durante la operación de montacargas.',
      'Instalar sistema de inyección y extracción de aire forzado automatizado con sensor de monóxido de carbono en la zona de embalaje.'
    ],
    administrativeRecommendations: [
      'Sincronización y afinación bimestral de los sistemas de combustión de los montacargas a gas con análisis de gases de escape.',
      'Planificar la sustitución progresiva de montacargas de combustión GLP por montacargas eléctricos de batería de litio para trabajo interior.'
    ],
    recommendedEppAttenuator: 'No se requiere equipo de respiración autónomo. Mantener detectores fijos de CO en muelle.',
    hygienistName: 'Ing. María Paula Restrepo (Esp. Higiene Industrial)',
    hygienistLicense: 'Licencia SST No. 7844-BOGOTÁ',
    accreditedLaboratoryName: 'Laboratorio de Metrología e Higiene Acústica del Valle S.A.S. (Acreditado ONAC 19-LAB-042)',
    status: 'EMITIDO_VIGENTE'
  }
];

/**
 * 6. Procedimiento Documentado Oficial de 18 Secciones (PR-SGSST-PEL-001)
 * Cumple Decreto 1072 de 2015 Art. 2.2.4.6.15, Art. 2.2.4.6.24 y Res. 0312 Estándares 4.1.1 al 4.1.4
 */
export const initialHazardsProcedure: HazardsIdentificationProcedure = {
  code: 'PR-SGSST-PEL-001',
  title: 'Procedimiento Oficial para la Identificación de Peligros, Evaluación y Valoración de Riesgos (GTC 45), Gestión del Riesgo Químico (SGA) y Mediciones Ambientales Higiénicas',
  version: '2.0',
  approvalDate: '2026-01-20',
  sections: [
    {
      id: 1,
      title: '1. Objeto',
      content: 'Establecer los lineamientos metodológicos, técnicos y organizacionales para identificar sistemáticamente los peligros, evaluar y valorar los riesgos de seguridad y salud en el trabajo mediante la Guía Técnica Colombiana GTC 45, implementar el Sistema Globalmente Armonizado (SGA) para sustancias químicas y ejecutar las mediciones ambientales de higiene ocupacional, determinando las medidas jerarquizadas de prevención y control para proteger la vida e integridad de todos los trabajadores.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.15 y Resolución 0312 de 2019 Estándar 4.1.1',
      isCustomized: false
    },
    {
      id: 2,
      title: '2. Alcance',
      content: 'Aplica a la totalidad de centros de trabajo, sedes operativas, bodegas, patios de maniobras, talleres de mantenimiento, oficinas administrativas y rutas de transporte nacional de la organización, abarcando el 100% de las actividades rutinarias y no rutinarias desarrolladas por trabajadores directos, personal temporal, contratistas, transportadores tercerizados y visitantes.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.15 y Art. 2.2.4.6.28',
      isCustomized: false
    },
    {
      id: 3,
      title: '3. Marco Legal y Normativo',
      content: 'El presente procedimiento se fundamenta de manera estricta en el Decreto Único Reglamentario 1072 de 2015 (Artículos 2.2.4.6.15, 2.2.4.6.24 y 2.2.4.6.13); Resolución 0312 de 2019 Estándares Mínimos 4.1.1, 4.1.2, 4.1.3 y 4.1.4; Guía Técnica Colombiana GTC 45 (Segunda Actualización del ICONTEC); Decreto 1496 de 2018 y Resolución 773 de 2021 (Sistema Globalmente Armonizado SGA); Resolución 2400 de 1979 (Estatuto de Seguridad e Higiene); Resolución 1792 de 1990 (Valores límites permisibles para ruido); RETILAP (Reglamento Técnico de Iluminación); y Resolución 4272 de 2021 (Seguridad para trabajos en alturas).',
      legalBasis: 'Constitución Política Art. 25, Ley 9 de 1979, Decreto 1072 de 2015',
      isCustomized: false
    },
    {
      id: 4,
      title: '4. Definiciones y Terminología Técnica',
      content: 'Peligro: Fuente, situación o acto con potencial de causar daño en la salud de los trabajadores o a los activos. Riesgo: Combinación de la probabilidad de que ocurra una o más exposiciones a eventos peligrosos y la severidad del daño. Consecuencia: Resultado de un evento expresado cualitativa o cuantitativamente. Nivel de Deficiencia (ND): Magnitud de la vinculación entre los factores de riesgo y la probabilidad. Nivel de Exposición (NE): Situación de exposición a un peligro. Nivel de Probabilidad (NP = ND x NE). Nivel de Consecuencia (NC). Nivel de Riesgo (NR = NP x NC). Sistema Globalmente Armonizado (SGA): Sistema internacional de clasificación y etiquetado de productos químicos con FDS de 16 secciones. Higiene Industrial: Disciplina dedicada a la anticipación, reconocimiento, evaluación y control de factores ambientales que pueden causar enfermedades laborales.',
      legalBasis: 'GTC 45 Segunda Actualización, Decreto 1072 Art. 2.2.4.6.2',
      isCustomized: false
    },
    {
      id: 5,
      title: '5. Roles y Responsabilidades en la Gestión de Peligros',
      content: 'Gerencia General: Proveer los recursos financieros y tecnológicos para la adquisición de controles de ingeniería, monitoreos higiénicos y EPP. Líder del SG-SST (con licencia vigente): Diseñar, mantener y liderar la matriz IPEVR bajo GTC 45, coordinar las mediciones higiénicas y custodiar el inventario químico SGA. Jefes de Área y Supervisores: Garantizar la aplicación de controles en campo, autorizar permisos de trabajo de alto riesgo y reportar cambios en procesos. Trabajadores y Contratistas: Participar activamente en la identificación de peligros, reportar oportunamente actos y condiciones inseguras y utilizar obligatoriamente los EPP asignados. COPASST / Vigía de SST: Participar en las actualizaciones de la matriz, inspeccionar puestos de trabajo, revisar los reportes de los trabajadores y avalar los planes de intervención.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 y Art. 2.2.4.6.10',
      isCustomized: false
    },
    {
      id: 6,
      title: '6. Metodología Sistemática de Identificación de Peligros (GTC 45)',
      content: 'La organización adopta como metodología oficial la Guía Técnica Colombiana GTC 45 (ICONTEC Segunda Actualización). El proceso comprende: 1. Caracterización del proceso, zona, actividad y tarea (rutinaria / no rutinaria); 2. Identificación del peligro y efectos posibles clasificándolos en Biológico, Físico, Químico, Psicosocial, Biomecánico, Condiciones de Seguridad o Fenómenos Naturales; 3. Registro de controles existentes en la fuente, en el medio y en el trabajador; 4. Asignación numérica del Nivel de Deficiencia (ND: 0, 2, 6, 10) y Nivel de Exposición (NE: 1, 2, 3, 4); 5. Cálculo del Nivel de Probabilidad (NP = ND x NE) e interpretación (MA, A, M, B); 6. Asignación del Nivel de Consecuencia (NC: 10, 25, 60, 100); 7. Cálculo del Nivel de Riesgo (NR = NP x NC); 8. Interpretación en Niveles I, II, III o IV y Aceptabilidad.',
      legalBasis: 'Decreto 1072 Art. 2.2.4.6.15 y Resolución 0312 Art. 30',
      isCustomized: false
    },
    {
      id: 7,
      title: '7. Criterios de Aceptabilidad del Riesgo y Priorización',
      content: 'Nivel I (NR 600 - 4000): Situación crítica con riesgo NO ACEPTABLE. Requiere intervención inmediata, suspensión provisional de la tarea si no hay control efectivo y plan de choque en máximo 24 horas. Nivel II (NR 150 - 500): Riesgo NO ACEPTABLE O ACEPTABLE CON CONTROL ESPECÍFICO. Requiere corrección prioritaria en un plazo no mayor a 15 días calendario. Nivel III (NR 40 - 120): Riesgo MEJORABLE. Requiere acciones preventivas programadas dentro del Plan de Trabajo Anual. Nivel IV (NR 20): Riesgo ACEPTABLE. Mantener las medidas de control existentes con seguimiento periódico.',
      legalBasis: 'GTC 45 Numeral 3.3 y Decreto 1072 Art. 2.2.4.6.15',
      isCustomized: false
    },
    {
      id: 8,
      title: '8. Jerarquía de Medidas de Prevención y Control',
      content: 'Toda medida de intervención para mitigar los riesgos evaluados debe implementarse obligatoriamente siguiendo la jerarquía estricta estipulada en el Artículo 2.2.4.6.24 del Decreto 1072: 1. Eliminación (suprimir radicalmente el peligro); 2. Sustitución (reemplazar por un producto, sustancia o proceso de menor peligro); 3. Controles de Ingeniería (aislamientos acústicos, guardas fijas, ventilación localizada, plataformas certificadas); 4. Controles Administrativos y Señalización (procedimientos de trabajo seguro, permisos de trabajo crítico, rotación de personal, señalética de advertencia); 5. Equipos y Elementos de Protección Personal (EPP con certificación técnica de calidad, como última barrera de defensa). Queda terminantemente prohibido mitigar un riesgo Nivel I únicamente con EPP sin agotar las etapas previas.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.24',
      isCustomized: false
    },
    {
      id: 9,
      title: '9. Mecanismos de Participación de los Trabajadores (Estándar 4.1.2)',
      content: 'Conforme al Parágrafo 1 del Artículo 2.2.4.6.15 del Decreto 1072, la organización garantiza la participación activa de todos los trabajadores mediante: 1. Formato digital y físico de Reporte de Actos y Condiciones Inseguras accesible a todos los niveles operativos y contratistas; 2. Tarjetas de observación preventiva de seguridad en campo; 3. Sesiones mensuales del COPASST / Vigía de SST donde se analizan los reportes recibidos y se emiten conceptos vinculantes; 4. Derecho a rehusarse a trabajar ante peligro inminente no controlado sin represalias laborales.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.15 Parágrafo 1',
      isCustomized: false
    },
    {
      id: 10,
      title: '10. Gatilladores de Actualización Obligatoria de la Matriz (Estándar 4.1.2)',
      content: 'La Matriz IPEVR bajo GTC 45 debe revisarse formalmente como mínimo una (1) vez al año. Sin embargo, su actualización es obligatoria e inmediata ante cualquiera de los siguientes tres gatilladores normativos: a) Ocurrencia de un accidente de trabajo mortal o grave (Resolución 1401 de 2007) para incorporar las causas raíz identificadas; b) Implementación de cualquier cambio en procesos, instalaciones, maquinaria o materias primas mediante el Procedimiento de Gestión del Cambio (MOC - Estándar 2.8.1); c) Resultados de mediciones ambientales higiénicas que evidencien superación de los Valores Límites Permisibles (TLV). Toda actualización debe constar en acta del COPASST.',
      legalBasis: 'Decreto 1072 Art. 2.2.4.6.15 y Resolución 0312 Estándar 4.1.2',
      isCustomized: false
    },
    {
      id: 11,
      title: '11. Gestión Integral del Riesgo Químico y SGA (Estándar 4.1.3)',
      content: 'En cumplimiento del Decreto 1496 de 2018 y la Resolución 773 de 2021, la empresa implementa el Sistema Globalmente Armonizado (SGA) para todas las sustancias químicas puras y mezclas: 1. Mantenimiento del inventario químico digital actualizado; 2. Identificación y registro especial de sustancias cancerígenas (IARC Grupos 1, 2A y 2B), mutagénicas o tóxicas para la reproducción; 3. Disposición de Fichas de Datos de Seguridad (FDS / MSDS) de 16 secciones obligatorias, en idioma español y con vigencia menor a 5 años; 4. Etiquetado normalizado SGA de envases originales y de trasvase con pictogramas, palabras de advertencia (PELIGRO / ATENCIÓN) y frases H y P; 5. Almacenamiento seguro bajo Matriz de Compatibilidad Química de Naciones Unidas.',
      legalBasis: 'Decreto 1496 de 2018, Res. 773 de 2021 y Ley 55 de 1993',
      isCustomized: false
    },
    {
      id: 12,
      title: '12. Mediciones Ambientales e Higiene Ocupacional (Estándar 4.1.4)',
      content: 'De acuerdo con el Artículo 2.2.4.6.24 del Decreto 1072, la empresa ejecuta mediciones cuantitativas ambientales periódicas para agentes físicos (sonometrías, dosimetrías de ruido, luxometrías de iluminación, estrés térmico) y químicos (material particulado PM10/PM2.5, vapores orgánicos, gases de combustión). Toda medición debe ser realizada por laboratorios o profesionales con calibración vigente de equipos acreditada ante el ONAC (Organismo Nacional de Acreditación de Colombia) y Licencia en Salud Ocupacional con alcance en Higiene Industrial.',
      legalBasis: 'Decreto 1072 Art. 2.2.4.6.24, Res. 1792 de 1990 y Res. 2400 de 1979',
      isCustomized: false
    },
    {
      id: 13,
      title: '13. Articulación con los Sistemas de Vigilancia Epidemiológica (PVE)',
      content: 'Los resultados de la matriz de peligros y de las mediciones higiénicas alimentan directamente los Sistemas de Vigilancia Epidemiológica de la empresa: 1. Las dosimetrías con niveles >85 dBA alimentan el PVE de Conservación Auditiva; 2. La identificación de riesgos químicos alimenta el PVE de Riesgo Químico y Toxicología; 3. La valoración biomecánica alimenta el PVE Osteomuscular. Todo trabajador expuesto a niveles superiores al 50% del TLV (Nivel de Acción) debe ser incluido en vigilancia médica específica con exámenes periódicos de paraclínicos.',
      legalBasis: 'Decreto 1072 Art. 2.2.4.6.22 y Resolución 0312 Estándar 3.1.5',
      isCustomized: false
    },
    {
      id: 14,
      title: '14. Vinculación con Acciones Correctivas y Preventivas (ACPM)',
      content: 'Todo peligro calificado en Nivel I o Nivel II, todo reporte de condición insegura de severidad alta y toda medición ambiental que supere el Valor Límite Permisible (TLV) genera automáticamente la apertura de una Acción Correctiva o Preventiva (ACPM) en el sistema, con designación de responsable, presupuesto asignado, fecha de ejecución y verificación de eficacia técnica antes de su cierre.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.33 y Art. 2.2.4.6.34',
      isCustomized: false
    },
    {
      id: 15,
      title: '15. Control Operacional para Tareas de Alto Riesgo',
      content: 'Para tareas con peligros de alta criticidad (trabajo en alturas >2.0m, espacios confinados, caliente/soldadura, energías peligrosas LOTO e izaje de cargas), es de carácter obligatorio la emisión de un Permiso de Trabajo Seguro (PTA), lista de verificación preoperacional de equipos y EPP, inspección de condiciones meteorológicas y presencia de personal debidamente certificado y capacitado.',
      legalBasis: 'Resolución 4272 de 2021 y Decreto 1072 Art. 2.2.4.6.24',
      isCustomized: false
    },
    {
      id: 16,
      title: '16. Capacitación y Entrenamiento en Peligros y Riesgos',
      content: 'Todos los trabajadores, independientemente de su modalidad contractual, deben recibir inducción y capacitación específica sobre los peligros y riesgos identificados en sus puestos de trabajo, interpretación básica de etiquetas SGA, uso adecuado y mantenimiento de EPP y procedimiento para reportar condiciones inseguras, evaluando la eficacia del entrenamiento.',
      legalBasis: 'Decreto 1072 Art. 2.2.4.6.11 y Resolución 0312 Estándar 1.2.1',
      isCustomized: false
    },
    {
      id: 17,
      title: '17. Auditoría, Indicadores y Rendición de Cuentas',
      content: 'El cumplimiento de las medidas de intervención propuestas en la Matriz GTC 45 se evalúa trimestralmente mediante los siguientes indicadores oficiales: 1. Cobertura de Peligros Intervenidos = (No. Peligros con controles ejecutados / Total peligros Nivel I y II) x 100; 2. Eficacia de Reportes de Trabajadores = (No. Reportes de condiciones inseguras cerrados / Total reportes radicados) x 100; 3. Cumplimiento de Monitoreos Higiénicos = (No. Mediciones ambientales ejecutadas / Total programadas) x 100. Los resultados son reportados en la Rendición de Cuentas Anual.',
      legalBasis: 'Decreto 1072 Art. 2.2.4.6.21, Art. 2.2.4.6.30 y Art. 2.2.4.6.31',
      isCustomized: false
    },
    {
      id: 18,
      title: '18. Conservación y Custodia Documental a 20 Años',
      content: 'En estricto cumplimiento del Artículo 2.2.4.6.13 del Decreto 1072 de 2015, la Matriz IPEVR bajo GTC 45, los reportes de actos y condiciones inseguras, las actas de revisión del COPASST, el inventario químico SGA, las fichas FDS y los informes técnicos de mediciones ambientales higiénicas deben ser conservados por el empleador por un periodo mínimo de veinte (20) años, contados a partir del cese de la relación laboral del trabajador expuesto. Estos documentos deben reposar en el Repositorio Documental Central con respaldo digital encriptado, garantizando su legibilidad, integridad y disponibilidad ante el Ministerio del Trabajo y las autoridades judiciales.',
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
      signatureHash: 'SHA256-REP-GOMEZ-889102-GTC45-2026'
    },
    sstLeader: {
      name: 'Ing. Carlos Mendoza Vélez',
      role: 'Líder del SG-SST',
      license: 'Licencia SST No. 4512-VALLE (Vigencia 2028)',
      signed: true,
      date: '2026-01-20',
      signatureHash: 'SHA256-SST-MENDOZA-4512-GTC45-2026'
    },
    copasstPresident: {
      name: 'Javier Ramírez Ochoa',
      role: 'Presidente del COPASST',
      signed: true,
      date: '2026-01-20',
      signatureHash: 'SHA256-COP-RAMIREZ-771402-GTC45-2026'
    }
  },
  archivedTo20YearsRepository: true,
  repositoryRecordId: 'REC-GTC45-2026-001'
};
