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
  RiskAcceptability,
  HazardClassificationType
} from '@/types/hazards-identification';
import { CompanyCharacterization } from '@/types/characterization';
import { Process } from '@/types';
// Tipos GTC 45

export interface Gtc45DeficiencyDefinition {
  value: DeficiencyLevelValue;
  code: string;
  name: string;
  description: string;
}

export const GTC45_DEFICIENCY_TABLE: Gtc45DeficiencyDefinition[] = [
  {
    value: 10,
    code: 'MA',
    name: '10 - Muy Alto (MA)',
    description: 'Se ha(n) detectado peligro(s) que determina(n) como muy posible la generación de incidentes o la eficacia del conjunto de medidas preventivas existentes respecto al riesgo es nula o no existe, o ambos.'
  },
  {
    value: 6,
    code: 'A',
    name: '6 - Alto (A)',
    description: 'Se ha detectado algún peligro que puede dar lugar a incidentes significativos, o la eficacia del conjunto de medidas preventivas existentes es moderada, o ambos.'
  },
  {
    value: 2,
    code: 'M',
    name: '2 - Medio (M)',
    description: 'Se han detectado peligros que pueden dar lugar a incidentes poco significativos o de menor importancia, o la eficacia del conjunto de medidas preventivas existentes es moderada, o ambos.'
  },
  {
    value: 0,
    code: 'B',
    name: '0 - Bajo (B)',
    description: 'No se ha detectado deficiencia alguna, o la eficacia del conjunto de medidas preventivas existentes es alta, o ambos. El detalle o la medida preventiva se mantiene y perfecciona.'
  }
];

export interface Gtc45ExposureDefinition {
  value: ExposureLevelValue;
  code: string;
  name: string;
  description: string;
}

export const GTC45_EXPOSURE_TABLE: Gtc45ExposureDefinition[] = [
  {
    value: 4,
    code: 'EC',
    name: '4 - Continua (EC)',
    description: 'La situación de exposición se presenta sin interrupción o varias veces con tiempo prolongado durante la jornada laboral.'
  },
  {
    value: 3,
    code: 'EF',
    name: '3 - Frecuente (EF)',
    description: 'La situación de exposición se presenta varias veces durante la jornada laboral por tiempos cortos.'
  },
  {
    value: 2,
    code: 'EO',
    name: '2 - Ocasional (EO)',
    description: 'La situación de exposición se presenta alguna vez durante la jornada laboral y por un periodo de tiempo corto.'
  },
  {
    value: 1,
    code: 'EE',
    name: '1 - Esporádica (EE)',
    description: 'La situación de exposición se presenta de manera eventual o irregular.'
  }
];

export interface Gtc45ConsequenceDefinition {
  value: ConsequenceLevelValue;
  code: string;
  name: string;
  description: string;
}

export const GTC45_CONSEQUENCE_TABLE: Gtc45ConsequenceDefinition[] = [
  {
    value: 100,
    code: 'M',
    name: '100 - Mortal o Catastrófico (M)',
    description: 'Muerte(s) o daños irreparables de magnitud catastrófica.'
  },
  {
    value: 60,
    code: 'MG',
    name: '60 - Muy Grave (MG)',
    description: 'Lesiones o enfermedades graves irreparables (incapacidad permanente parcial o invalidez).'
  },
  {
    value: 25,
    code: 'G',
    name: '25 - Grave (G)',
    description: 'Lesiones o enfermedades con incapacidad laboral temporal (ILT).'
  },
  {
    value: 10,
    code: 'L',
    name: '10 - Leve (L)',
    description: 'Lesiones o enfermedades que no requieren incapacidad médica.'
  }
];

export interface Gtc45CalculationResult {
  np: number;
  probInterpretation: ProbabilityInterpretation;
  probLabel: string;
  probMeaning: string;
  nr: number;
  riskInterpretation: RiskLevelInterpretation;
  riskLabel: string;
  interventionMeaning: string;
  acceptability: RiskAcceptability;
  acceptabilityLabel: string;
  formulaNp: string;
  formulaNr: string;
  explanation: string;
}

/**
 * Función matemática oficial según Guía Técnica Colombiana GTC 45 (Segunda Actualización)
 * Tablas 1, 2, 3, 4, 5, 6, 7 y 8
 */
export function calculateGtc45Risk(
  nd: DeficiencyLevelValue,
  ne: ExposureLevelValue,
  nc: ConsequenceLevelValue
): Gtc45CalculationResult {
  const np = nd * ne;
  let probInterpretation: ProbabilityInterpretation = 'BAJO';
  let probLabel = 'Bajo (B)';
  let probMeaning = 'Situación mejorable con exposición ocasional o esporádica, o situación sin anomalía destacable. No es esperable que se materialice el riesgo, aunque puede ser concebible.';

  if (np >= 24) {
    probInterpretation = 'MUY_ALTO';
    probLabel = 'Muy Alto (MA)';
    probMeaning = 'Situación deficiente con exposición continua, o muy deficiente con exposición frecuente. Normalmente la materialización del riesgo ocurre con frecuencia.';
  } else if (np >= 10) {
    probInterpretation = 'ALTO';
    probLabel = 'Alto (A)';
    probMeaning = 'Situación deficiente con exposición frecuente u ocasional, o bien situación muy deficiente con exposición ocasional o esporádica. La materialización del riesgo es posible que suceda varias veces en la vida laboral.';
  } else if (np >= 6) {
    probInterpretation = 'MEDIO';
    probLabel = 'Medio (M)';
    probMeaning = 'Situación deficiente con exposición esporádica, o bien situación mejorable con exposición continuada o frecuente. Es posible que suceda el daño alguna vez.';
  } else {
    probInterpretation = 'BAJO';
    probLabel = 'Bajo (B)';
    probMeaning = 'Situación mejorable con exposición ocasional o esporádica, o sin anomalía destacable. No es esperable que se materialice el riesgo.';
  }

  const nr = np * nc;
  let riskInterpretation: RiskLevelInterpretation = 'IV';
  let riskLabel = 'Nivel IV';
  let acceptability: RiskAcceptability = 'ACEPTABLE';
  let acceptabilityLabel = 'Aceptable';
  let interventionMeaning = 'Mantener las medidas de control existentes, pero se deberían considerar soluciones o mejoras y se deben hacer comprobaciones periódicas.';

  if (nr >= 600) {
    riskInterpretation = 'I';
    riskLabel = 'Nivel I (4000 - 600)';
    acceptability = 'NO_ACEPTABLE';
    acceptabilityLabel = 'No Aceptable';
    interventionMeaning = 'Situación crítica. Suspender actividades inmediatamente hasta que el riesgo esté bajo control. Intervención urgente y prioritaria.';
  } else if (nr >= 150) {
    riskInterpretation = 'II';
    riskLabel = 'Nivel II (500 - 150)';
    acceptability = 'NO_ACEPTABLE_O_ACEPTABLE_CON_CONTROL_ESPECIFICO';
    acceptabilityLabel = 'No Aceptable o Aceptable con control específico';
    interventionMeaning = 'Corregir y adoptar medidas de control de inmediato. Consignar justificación técnica de la intervención.';
  } else if (nr >= 40) {
    riskInterpretation = 'III';
    riskLabel = 'Nivel III (120 - 40)';
    acceptability = 'MEJORABLE';
    acceptabilityLabel = 'Mejorable';
    interventionMeaning = 'Mejorar si es posible. Sería conveniente justificar la intervención técnica y su rentabilidad.';
  } else {
    riskInterpretation = 'IV';
    riskLabel = 'Nivel IV (20 o menor)';
    acceptability = 'ACEPTABLE';
    acceptabilityLabel = 'Aceptable';
    interventionMeaning = 'Mantener las medidas de control existentes. Realizar comprobaciones periódicas para asegurar que no se degrada el control.';
  }

  const formulaNp = `NP = ND (${nd}) × NE (${ne}) = ${np}`;
  const formulaNr = `NR = NP (${np}) × NC (${nc}) = ${nr}`;
  const explanation = `${formulaNp} [${probLabel}]. ${formulaNr} [${riskLabel} - ${acceptabilityLabel}]. ${interventionMeaning}`;

  return {
    np,
    probInterpretation,
    probLabel,
    probMeaning,
    nr,
    riskInterpretation,
    riskLabel,
    interventionMeaning,
    acceptability,
    acceptabilityLabel,
    formulaNp,
    formulaNr,
    explanation
  };
}

/**
 * 1. Peligros de la Matriz IPEVR (GTC 45) - Estándar 4.1.1
 */
export const initialGtc45Hazards: Gtc45HazardItem[] = [
  {
    id: 'gtc-001',
    code: 'PEL-TRA-001',
    process: 'Transporte y distribución',
    zone: 'Carreteras Nacionales / Corredor Bogotá-Buenaventura',
    activity: 'Conducción de tractocamiones',
    task: 'Transporte intermunicipal en trayectos prolongados y nocturnos',
    isRoutine: true,
    exposedRole: 'Conductores de Tractocamión / Transporte Pesado',
    classification: 'CONDICIONES_SEGURIDAD',
    hazardTitle: 'Seguridad vial',
    classificationLabel: 'Condiciones de seguridad',
    mainRisk: 'Colisión / volcamiento',
    possibleEffectsShort: '(Muerte, lesiones graves)',
    controlStatus: 'VERIFICADA',
    actionsCount: 2,
    displayNr: 100,
    hazardDescription: 'Riesgo público y vial: Colisiones, volcamiento de tractomula, fallas mecánicas de terceros, micro-sueño y estado vial crítico.',
    possibleEffects: 'Politramautismos graves, fracturas múltiples, trauma craneoencefálico, fallecimiento de conductor y terceros, daños a la carga y al activo.',
    existingControls: {
      source: 'Mantenimiento preventivo quincenal de flota, telemetría GPS con sensores ADAS anticolisión.',
      medium: 'Planificación de rutas seguras con puntos de descanso autorizados cada 4 horas.',
      worker: 'Capacitación en manejo defensivo, política de prevención de fatiga, pausas activas obligatorias.'
    },
    existingControlsDetails: [
      {
        type: 'FUENTE',
        description: 'Mantenimiento preventivo quincenal de flota y telemetría satelital GPS con alertas de exceso de velocidad.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Hojas de vida de vehículos y registros de taller bimestrales'
      },
      {
        type: 'MEDIO',
        description: 'Planificación de rutas seguras y paradas obligatorias en paraderos auditados.',
        status: 'IMPLEMENTADO_PARCIAL',
        evidence: 'Plan de ruta en plataforma de monitoreo y bitácoras de despacho'
      },
      {
        type: 'INDIVIDUO',
        description: 'Capacitación en manejo defensivo, política de cero fatiga y pausas activas.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Certificados de escuela de conducción y firmas de asistencia'
      }
    ],
    deficiencyLevel: 6,
    exposureLevel: 4,
    probabilityLevel: 24,
    probabilityInterpretation: 'MUY_ALTO',
    consequenceLevel: 100,
    riskLevel: 100,
    riskInterpretation: 'I',
    acceptability: 'NO_ACEPTABLE',
    exposedCount: { plant: 42, contractors: 8, temporary: 0, total: 50 },
    worstConsequence: 'Muerte del conductor, terceros y pérdida total del equipo de transporte.',
    hasSpecificLegalRequirement: true,
    associatedLegalRequirement: 'Ley 1503 de 2011, Res. 40595 de 2022 (PESV Paso 6 y 13), Decreto 1072 Art. 2.2.4.6.15.',
    interventionMeasures: {
      elimination: 'No viable por naturaleza del objeto social de transporte de carga.',
      substitution: 'Renovación paulatina de flota por vehículos con freno autónomo de emergencia (AEB).',
      engineeringControls: 'Instalación de cámaras de fatiga con inteligencia artificial en cabina conectadas a central de monitoreo 24/7.',
      administrativeControls: 'Límite estricto de 8h de conducción diaria, relevo de tripulación en trayectos superiores a 400 km, descansos de 45 min.',
      epp: 'Cinturón de seguridad de tres puntos certificado, calzado de seguridad dieléctrico con puntera.'
    },
    interventionMeasuresDetails: [
      {
        hierarchyType: 'ELIMINACION',
        proposedMeasure: 'No viable por naturaleza del objeto social de transporte de carga pesada.',
        responsible: 'Gerencia de Operaciones',
        targetDate: '2026-12-31',
        status: 'DESCARTADA',
        evidence: 'Acta técnica de viabilidad operativa'
      },
      {
        hierarchyType: 'SUSTITUCION',
        proposedMeasure: 'Renovación gradual de flota por cabezotes con frenado autónomo de emergencia (AEB).',
        responsible: 'Gerencia Financiera y Flota',
        targetDate: '2026-11-30',
        status: 'EN_EJECUCION',
        evidence: 'Orden de compra leasing vehicular con Kenworth/Volvo'
      },
      {
        hierarchyType: 'CONTROLES_INGENIERIA',
        proposedMeasure: 'Instalación de cámaras DSM con IA para detección de somnolencia y distracción en cabina.',
        responsible: 'Jefe de Mantenimiento y Telemática',
        targetDate: '2026-03-31',
        status: 'IMPLEMENTADA_VERIFICADA',
        evidence: 'Acta de instalación en 50 cabezotes y reporte de conexión a central 24/7'
      },
      {
        hierarchyType: 'CONTROLES_ADMINISTRATIVOS',
        proposedMeasure: 'Límite estricto de 8 horas de conducción y relevos programados cada 400 km.',
        responsible: 'Director de Seguridad Vial PESV',
        targetDate: '2026-02-15',
        status: 'IMPLEMENTADA_VERIFICADA',
        evidence: 'Auditoría mensual de tacógrafos y planillas de relevo'
      },
      {
        hierarchyType: 'EPP',
        proposedMeasure: 'Cinturón de seguridad de 3 puntos retráctil de alta inercia y chaleco reflectivo clase 3.',
        responsible: 'Coordinador SST',
        targetDate: '2026-01-30',
        status: 'IMPLEMENTADA_VERIFICADA',
        evidence: 'Planilla de entrega con registro biométrico'
      }
    ],
    evaluatorName: 'Ing. Carlos Mendoza',
    evaluatorLicense: 'Lic. SST 4512-VALLE',
    workerParticipation: 'Consulta directa en comités de ruta y aval formal del COPASST (Acta Extraordinaria 01-2026)',
    evaluationDate: '2026-01-15',
    lastReviewDate: '2026-02-18',
    nextReviewDate: '2027-01-15',
    revisionReason: 'Revisión anual obligatoria y verificación de efectividad del plan PESV Paso 13',
    status: 'CONTROLADO',
    residualEvaluation: {
      evaluationDate: '2026-02-18',
      evaluatorName: 'Ing. Carlos Mendoza',
      evaluatorLicense: 'Lic. SST 4512-VALLE',
      implementedControlsSummary: 'Cámaras IA DSM operativas en el 100% de la flota, control de relevos cada 400 km y monitoreo activo de fatiga satelital.',
      deficiencyLevel: 2,
      exposureLevel: 4,
      probabilityLevel: 8,
      probabilityInterpretation: 'MEDIO',
      consequenceLevel: 25,
      riskLevel: 32,
      riskInterpretation: 'II',
      acceptability: 'NO_ACEPTABLE_O_ACEPTABLE_CON_CONTROL_ESPECIFICO',
      effectiveness: 'ALTA_EFICAZ',
      justification: 'Al verificar la operatividad de las cámaras de fatiga y la política de relevos, la deficiencia se reduce de 6 a 2 y el riesgo residual se reduce a NR 32 (Nivel Medio bajo control riguroso).'
    }
  },
  {
    id: 'gtc-002',
    code: 'PEL-OFI-002',
    process: 'Administrativo',
    zone: 'Oficinas Administrativas / Sedes Operativas',
    activity: 'Trabajo con pantallas',
    task: 'Digitación prolongada, análisis de datos y servicio al cliente en puestos PVD',
    isRoutine: true,
    exposedRole: 'Auxiliares Administrativos y Digitadores',
    classification: 'BIOMECANICO',
    hazardTitle: 'Biomecánico',
    classificationLabel: 'Sobre esfuerzo',
    mainRisk: 'DME',
    possibleEffectsShort: 'Lesiones osteomusculares',
    controlStatus: 'VERIFICADA',
    actionsCount: 1,
    displayNr: 18,
    hazardDescription: 'Postura sedente mantenida prolongada, movimientos repetitivos de miembros superiores y exigencia visual frente a pantallas de visualización de datos.',
    possibleEffects: 'Desórdenes musculoesqueléticos (DME), síndrome de túnel del carpo, cervicalgia tensional y fatiga visual.',
    existingControls: {
      source: 'Mobiliario ergonómico con sillas ajustables y apoyabrazos.',
      medium: 'Iluminación natural complementada con luminarias LED antideslumbrantes.',
      worker: 'Pausas activas visuales y osteomusculares dos veces al día.'
    },
    existingControlsDetails: [
      {
        type: 'FUENTE',
        description: 'Sillas ergonómicas regulables en altura con soporte lumbar certificado.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Fichas técnicas y certificados ergonómicos de compra'
      },
      {
        type: 'MEDIO',
        description: 'Distribución espacial adecuada y filtros antirreflejo en monitores.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Inspección de puestos de trabajo ergonómicos'
      },
      {
        type: 'INDIVIDUO',
        description: 'Capacitación en higiene postural y software de recordatorio de pausas activas.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Registros de asistencia y reportes del software de pausas activas'
      }
    ],
    deficiencyLevel: 2,
    exposureLevel: 3,
    probabilityLevel: 6,
    probabilityInterpretation: 'MEDIO',
    consequenceLevel: 10,
    riskLevel: 18,
    riskInterpretation: 'III',
    acceptability: 'MEJORABLE',
    exposedCount: { plant: 18, contractors: 2, temporary: 0, total: 20 },
    worstConsequence: 'Incapacidad prolongada por síndrome de túnel del carpo o discopatía cervical.',
    hasSpecificLegalRequirement: true,
    associatedLegalRequirement: 'Resolución 2400 de 1979 Art. 388-397, Decreto 1072 Art. 2.2.4.6.15.',
    interventionMeasures: {
      engineeringControls: 'Soportes graduables para portátiles y teclados externos ergonómicos.',
      administrativeControls: 'Programa de vigilancia epidemiológica osteomuscular y exámenes ocupacionales osteomusculares periódicos.',
      epp: 'Lentes con filtro de luz azul para usuarios de pantallas.'
    },
    interventionMeasuresDetails: [
      {
        hierarchyType: 'CONTROLES_INGENIERIA',
        proposedMeasure: 'Instalación de brazos articulados para pantallas y reposapiés ergonómicos.',
        responsible: 'Coordinador SST',
        targetDate: '2026-02-15',
        status: 'IMPLEMENTADA_VERIFICADA',
        evidence: 'Acta de entrega e instalación de periféricos ergonómicos'
      }
    ],
    evaluatorName: 'Fisioterapeuta Andrea Castro',
    evaluatorLicense: 'Esp. Ergonomía Lic. 9934-CUN',
    workerParticipation: 'Inspecciones ergonómicas conjuntas con delegados COPASST',
    evaluationDate: '2026-01-20',
    lastReviewDate: '2026-02-15',
    nextReviewDate: '2027-01-20',
    revisionReason: 'Revisión anual y evaluación de puestos con PVD',
    status: 'CONTROLADO',
    residualEvaluation: {
      evaluationDate: '2026-02-15',
      evaluatorName: 'Fisioterapeuta Andrea Castro',
      evaluatorLicense: 'Esp. Ergonomía Lic. 9934-CUN',
      implementedControlsSummary: 'Brazos articulados instalados al 100%, pausas activas sistematizadas y reposapiés entregados.',
      deficiencyLevel: 0,
      exposureLevel: 2,
      probabilityLevel: 2,
      probabilityInterpretation: 'BAJO',
      consequenceLevel: 10,
      riskLevel: 4,
      riskInterpretation: 'IV',
      acceptability: 'ACEPTABLE',
      effectiveness: 'ALTA_EFICAZ',
      justification: 'Al verificar la adecuación biomecánica completa y la adherencia del 95% a pausas activas, el riesgo residual se reduce a NR 4 (Nivel Bajo - Aceptable).'
    }
  },
  {
    id: 'gtc-003',
    code: 'PEL-BOD-003',
    process: 'Almacenamiento',
    zone: 'Bodega Principal / Centro Logístico de Distribución',
    activity: 'Manipulación de cargas',
    task: 'Levantamiento y cargue manual de bultos y cajas de repuestos pesados (>25 kg)',
    isRoutine: true,
    exposedRole: 'Auxiliares de Bodega y Operarios de Despacho',
    classification: 'BIOMECANICO',
    hazardTitle: 'Biomecánico',
    classificationLabel: 'Sobre esfuerzo',
    mainRisk: 'Lesiones osteomusculares',
    possibleEffectsShort: 'Lumbalgia y fatiga osteomuscular',
    controlStatus: 'EN_EJECUCION',
    actionsCount: 3,
    displayNr: 40,
    hazardDescription: 'Carga física dinámica: Levantamiento manual de cargas pesadas, flexión repetitiva de tronco, sobreesfuerzos musculares y posturas forzadas.',
    possibleEffects: 'Lumbalgia mecánica aguda y crónica, hernia discal lumbar L4-L5/S1, espasmos paravertebrales, síndrome del manguito rotador.',
    existingControls: {
      source: 'Carretillas manuales y gatos hidráulicos disponibles en bodega.',
      medium: 'Pasillos despejados y señalización de capacidades máximas de estantería.',
      worker: 'Capacitación en higiene postural y técnica de levantamiento con rodillas.'
    },
    existingControlsDetails: [
      {
        type: 'FUENTE',
        description: 'Carretillas manuales y transpaletas hidráulicas en pasillos.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Inventario de activos de bodega y mantenimiento trimestral'
      },
      {
        type: 'MEDIO',
        description: 'Señalización de capacidad portante en estanterías y demarcación de zonas.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Registro fotográfico de señalización industrial'
      },
      {
        type: 'INDIVIDUO',
        description: 'Capacitación en higiene postural y técnica de levantamiento seguro.',
        status: 'IMPLEMENTADO_PARCIAL',
        evidence: 'Planilla de capacitación presencial con 24 operarios'
      }
    ],
    deficiencyLevel: 6,
    exposureLevel: 3,
    probabilityLevel: 12,
    probabilityInterpretation: 'ALTO',
    consequenceLevel: 25,
    riskLevel: 40,
    riskInterpretation: 'II',
    acceptability: 'NO_ACEPTABLE_O_ACEPTABLE_CON_CONTROL_ESPECIFICO',
    exposedCount: { plant: 24, contractors: 6, temporary: 4, total: 34 },
    worstConsequence: 'Discopatía degenerativa con restricción laboral permanente y pérdida de capacidad laboral.',
    hasSpecificLegalRequirement: true,
    associatedLegalRequirement: 'Resolución 2400 de 1979 Art. 388-397 (Límite 25 kg varones, 12.5 kg mujeres), Decreto 1072 Art. 2.2.4.6.15.',
    interventionMeasures: {
      substitution: 'Sustitución de embalajes de 40 kg por presentaciones máximas fraccionadas de 20 kg.',
      engineeringControls: 'Adquisición de mesa elevadora tipo tijera neumática y transpaletas eléctricas asistidas.',
      administrativeControls: 'Pausas biomecánicas activas supervisadas 2 veces al día (10 am y 3 pm), rotación de puestos.',
      epp: 'Guantes de alta adherencia con refuerzo en palma antideslizante, faja biomecánica ergonómica certificada.'
    },
    interventionMeasuresDetails: [
      {
        hierarchyType: 'SUSTITUCION',
        proposedMeasure: 'Fraccionamiento de bultos a presentaciones máximas de 20 kg con proveedores.',
        responsible: 'Jefe de Compras',
        targetDate: '2026-04-30',
        status: 'EN_EJECUCION',
        evidence: 'Acuerdo comercial con proveedores mayoristas'
      },
      {
        hierarchyType: 'CONTROLES_INGENIERIA',
        proposedMeasure: 'Mesa elevadora tipo tijera hidráulica para zona de empaque.',
        responsible: 'Jefe de Mantenimiento',
        targetDate: '2026-03-31',
        status: 'EN_EJECUCION',
        evidence: 'Cotización aprobada por Gerencia'
      },
      {
        hierarchyType: 'CONTROLES_ADMINISTRATIVOS',
        proposedMeasure: 'Pausas osteomusculares dirigidas por fisioterapeuta.',
        responsible: 'Coordinador SST',
        targetDate: '2026-02-28',
        status: 'IMPLEMENTADA_VERIFICADA',
        evidence: 'Cronograma y firmas diarias de asistencia'
      }
    ],
    evaluatorName: 'Fisioterapeuta Andrea Castro',
    evaluatorLicense: 'Esp. Ergonomía Lic. 9934-CUN',
    workerParticipation: 'Inspección ergonómica participativa con los operarios de bodega y delegados COPASST',
    evaluationDate: '2026-01-25',
    lastReviewDate: '2026-03-01',
    nextReviewDate: '2027-01-25',
    revisionReason: 'Actualización anual y seguimiento a síntomas osteomusculares reportados',
    status: 'EN_REVISION',
    residualEvaluation: {
      evaluationDate: '2026-03-01',
      evaluatorName: 'Fisioterapeuta Andrea Castro',
      evaluatorLicense: 'Esp. Ergonomía Lic. 9934-CUN',
      implementedControlsSummary: 'Pausas activas implementadas y transpaletas hidráulicas en operación.',
      deficiencyLevel: 2,
      exposureLevel: 2,
      probabilityLevel: 4,
      probabilityInterpretation: 'BAJO',
      consequenceLevel: 10,
      riskLevel: 8,
      riskInterpretation: 'IV',
      acceptability: 'ACEPTABLE',
      effectiveness: 'ALTA_EFICAZ',
      justification: 'Al disminuir la frecuencia de levantamiento y controlar el peso unitario, el riesgo residual se reduce a NR 8 (Nivel Bajo).'
    }
  },
  {
    id: 'gtc-004',
    code: 'PEL-MAQ-004',
    process: 'Operación de equipo',
    zone: 'Patios de Maniobra y Plataformas de Cargue',
    activity: 'Uso de montacargas',
    task: 'Traslado, estibado y desestibado de pallets de carga pesada con montacargas a combustión y eléctrico',
    isRoutine: true,
    exposedRole: 'Operadores de Montacargas y Peatones en Patio',
    classification: 'CONDICIONES_SEGURIDAD',
    hazardTitle: 'Mecánico',
    classificationLabel: 'Condiciones de seguridad',
    mainRisk: 'Atrapamiento',
    possibleEffectsShort: '(Fracturas, lesiones graves)',
    controlStatus: 'IMPLEMENTADA',
    actionsCount: 2,
    displayNr: 60,
    hazardDescription: 'Riesgo mecánico y de atropellamiento: Circulación de montacargas en áreas compartidas con peatones, puntos ciegos, volcamiento por exceso de carga y atrapamiento en mástil.',
    possibleEffects: 'Atrapamiento de extremidades, politraumatismos, fracturas graves, aplastamiento y fatalidad por volcamiento.',
    existingControls: {
      source: 'Mantenimiento preventivo quincenal de montacargas, sensor de presencia en asiento.',
      medium: 'Demarcación de senderos peatonales y espejos convexos en esquinas ciegas.',
      worker: 'Licencia de conducción C2 y certificación de competencias laborales en operación de montacargas.'
    },
    existingControlsDetails: [
      {
        type: 'FUENTE',
        description: 'Alarma de reversa, baliza estroboscópica y luz azul de seguridad (blue spot) en reversa.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Inspección preoperacional diaria de montacargas'
      },
      {
        type: 'MEDIO',
        description: 'Senderos peatonales segregados con barandas amarillas de contención.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Registro fotográfico de adecuación de patio'
      },
      {
        type: 'INDIVIDUO',
        description: 'Operadores certificados bajo norma de competencia laboral SENA.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Certificados SENA vigentes de operadores'
      }
    ],
    deficiencyLevel: 6,
    exposureLevel: 3,
    probabilityLevel: 18,
    probabilityInterpretation: 'ALTO',
    consequenceLevel: 60,
    riskLevel: 60,
    riskInterpretation: 'I',
    acceptability: 'NO_ACEPTABLE',
    exposedCount: { plant: 15, contractors: 3, temporary: 0, total: 18 },
    worstConsequence: 'Aplastamiento mortal por volcamiento de equipo o impacto con peatón.',
    hasSpecificLegalRequirement: true,
    associatedLegalRequirement: 'Resolución 2400 de 1979 Art. 398-447, Decreto 1072 Art. 2.2.4.6.15.',
    interventionMeasures: {
      engineeringControls: 'Instalación de sistema anticolisión por radar perimetral que reduce automáticamente la velocidad ante obstáculos.',
      administrativeControls: 'Límite estricto de velocidad a 10 km/h en interiores, zonas peatonales exclusivas.',
      epp: 'Chaleco reflectivo clase 2 para todo el personal y calzado con puntera de acero.'
    },
    interventionMeasuresDetails: [
      {
        hierarchyType: 'CONTROLES_INGENIERIA',
        proposedMeasure: 'Radar perimetral anticolisión con frenado automático en 4 montacargas.',
        responsible: 'Jefe de Mantenimiento',
        targetDate: '2026-02-28',
        status: 'IMPLEMENTADA_VERIFICADA',
        evidence: 'Acta de entrega técnica de radares instalados'
      },
      {
        hierarchyType: 'CONTROLES_ADMINISTRATIVOS',
        proposedMeasure: 'Plan de tráfico interno con señalización vertical y horizontal reglamentaria.',
        responsible: 'Coordinador SST',
        targetDate: '2026-01-30',
        status: 'IMPLEMENTADA_VERIFICADA',
        evidence: 'Auditoría de cumplimiento de plan de tráfico'
      }
    ],
    evaluatorName: 'Ing. Carlos Mendoza',
    evaluatorLicense: 'Lic. SST 4512-VALLE',
    workerParticipation: 'Verificación en comité de seguridad vial y aval COPASST',
    evaluationDate: '2026-01-22',
    lastReviewDate: '2026-02-20',
    nextReviewDate: '2027-01-22',
    revisionReason: 'Revisión anual y evaluación de riesgos mecánicos',
    status: 'CONTROLADO',
    residualEvaluation: {
      evaluationDate: '2026-02-20',
      evaluatorName: 'Ing. Carlos Mendoza',
      evaluatorLicense: 'Lic. SST 4512-VALLE',
      implementedControlsSummary: 'Radares anticolisión operando al 100% y plan de tráfico segregado.',
      deficiencyLevel: 2,
      exposureLevel: 3,
      probabilityLevel: 6,
      probabilityInterpretation: 'MEDIO',
      consequenceLevel: 25,
      riskLevel: 18,
      riskInterpretation: 'II',
      acceptability: 'NO_ACEPTABLE_O_ACEPTABLE_CON_CONTROL_ESPECIFICO',
      effectiveness: 'ALTA_EFICAZ',
      justification: 'Al operar los radares anticolisión y la segregación peatonal, el riesgo residual se reduce a NR 18 (Nivel Medio bajo control riguroso).'
    }
  },
  {
    id: 'gtc-005',
    code: 'PEL-QUI-005',
    process: 'Mantenimiento',
    zone: 'Área de Lavado y Desengrase Mecánico',
    activity: 'Manejo de productos químicos',
    task: 'Aplicación por aspersión y brocha de desengrasantes y solventes industriales',
    isRoutine: true,
    exposedRole: 'Operarios de Mantenimiento y Auxiliares Mecánicos',
    classification: 'QUIMICO',
    hazardTitle: 'Químico',
    classificationLabel: 'Condiciones de salud',
    mainRisk: 'Intoxicación',
    possibleEffectsShort: '(Afecciones respiratorias)',
    controlStatus: 'VERIFICADA',
    actionsCount: 1,
    displayNr: 60,
    hazardDescription: 'Líquidos, vapores y aerosoles de solvente hidrocarburo: Inhalación de vapores orgánicos y contacto dérmico con riesgo de intoxicación y dermatitis.',
    possibleEffects: 'Intoxicación aguda y crónica, afecciones respiratorias, cefaleas, dermatitis de contacto irritativa.',
    existingControls: {
      source: 'Recipientes de seguridad con arrestador de llama y cierre automático.',
      medium: 'Cabina con ventilación forzada y extracción localizada.',
      worker: 'Respirador con cartuchos para vapores orgánicos y guantes de nitrilo.'
    },
    existingControlsDetails: [
      {
        type: 'FUENTE',
        description: 'Sustitución gradual por desengrasante biodegradable base agua con FDS según SGA.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Ficha de datos de seguridad FDS según SGA Res. 773/21'
      },
      {
        type: 'MEDIO',
        description: 'Extracción localizada sobre la batea de lavado con filtro de carbón.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Prueba de flujo y mantenimiento de filtros'
      },
      {
        type: 'INDIVIDUO',
        description: 'Capacitación en interpretación de pictogramas SGA y matriz de compatibilidad.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Evaluaciones de conocimiento aprobadas al 100%'
      }
    ],
    deficiencyLevel: 6,
    exposureLevel: 3,
    probabilityLevel: 18,
    probabilityInterpretation: 'ALTO',
    consequenceLevel: 60,
    riskLevel: 60,
    riskInterpretation: 'I',
    acceptability: 'NO_ACEPTABLE',
    exposedCount: { plant: 8, contractors: 2, temporary: 0, total: 10 },
    worstConsequence: 'Intoxicación sistémica aguda o enfermedad respiratoria ocupacional.',
    hasSpecificLegalRequirement: true,
    associatedLegalRequirement: 'Decreto 1496 de 2018 (SGA), Res. 773 de 2021, Ley 55 de 1993, Dec. 1072 Art. 2.2.4.6.15.',
    interventionMeasures: {
      substitution: 'Sustitución por desengrasante biológico base agua sin COVs.',
      engineeringControls: 'Cabina cerrada de lavado automático con recirculación de fluido.',
      administrativeControls: 'Rotulación SGA en todos los envases secundarios y matriz de compatibilidad química.',
      epp: 'Respirador 3M media cara con cartuchos 6001, guantes de nitrilo verde calibre 15 y gafas químicas.'
    },
    interventionMeasuresDetails: [
      {
        hierarchyType: 'SUSTITUCION',
        proposedMeasure: 'Reemplazo del 100% de solventes clorados por desengrasantes acuosos biodegradables.',
        responsible: 'Jefe de Mantenimiento Químico',
        targetDate: '2026-02-15',
        status: 'IMPLEMENTADA_VERIFICADA',
        evidence: 'Certificado de eliminación de solventes clorados y nueva FDS'
      }
    ],
    evaluatorName: 'Ing. Químico Fernando Rincón',
    evaluatorLicense: 'Esp. Toxicología Laboral Lic. 8812-VALLE',
    workerParticipation: 'Socialización de pictogramas SGA con trabajadores de taller',
    evaluationDate: '2026-01-28',
    lastReviewDate: '2026-02-18',
    nextReviewDate: '2027-01-28',
    revisionReason: 'Ajuste normativo según Resolución 773 de 2021 (SGA)',
    status: 'CONTROLADO',
    residualEvaluation: {
      evaluationDate: '2026-02-18',
      evaluatorName: 'Ing. Químico Fernando Rincón',
      evaluatorLicense: 'Esp. Toxicología Laboral Lic. 8812-VALLE',
      implementedControlsSummary: 'Sustitución completada por producto base agua y rotulación SGA verificada.',
      deficiencyLevel: 2,
      exposureLevel: 2,
      probabilityLevel: 4,
      probabilityInterpretation: 'BAJO',
      consequenceLevel: 10,
      riskLevel: 8,
      riskInterpretation: 'IV',
      acceptability: 'ACEPTABLE',
      effectiveness: 'ALTA_EFICAZ',
      justification: 'Al sustituir el solvente por desengrasante base agua, el riesgo químico residual disminuye drásticamente a NR 8 (Nivel Bajo - Aceptable).'
    }
  },
  {
    id: 'gtc-006',
    code: 'PEL-ELC-006',
    process: 'Infraestructura',
    zone: 'Subestación Eléctrica y Tableros de Distribución',
    activity: 'Tableros eléctricos',
    task: 'Mantenimiento preventivo, maniobras de corte y verificación de cargas en tableros de 440V/220V',
    isRoutine: true,
    exposedRole: 'Técnicos Electricistas Industriales',
    classification: 'CONDICIONES_SEGURIDAD',
    hazardTitle: 'Eléctrico',
    classificationLabel: 'Condiciones de seguridad',
    mainRisk: 'Contacto eléctrico',
    possibleEffectsShort: '(Quemaduras, muerte)',
    controlStatus: 'EN_EJECUCION',
    actionsCount: 2,
    displayNr: 100,
    hazardDescription: 'Riesgo eléctrico de alta y media tensión: Contacto directo o indirecto con conductores energizados, arco eléctrico por cortocircuito y sobrecarga de circuitos.',
    possibleEffects: 'Electrocución, fibrilación ventricular, quemaduras graves de segundo y tercer grado por arco eléctrico, fallecimiento.',
    existingControls: {
      source: 'Disyuntores termomagnéticos y protecciones diferenciales calibradas.',
      medium: 'Puertas de tableros cerradas bajo llave, señalización RETIE de peligro alta tensión.',
      worker: 'Técnicos certificados con matrícula CONALTEL y uso de herramientas aisladas 1000V.'
    },
    existingControlsDetails: [
      {
        type: 'FUENTE',
        description: 'Mantenimiento termográfico semestral para detectar puntos calientes.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Informe de termografía infrarroja No. TERM-2026-01'
      },
      {
        type: 'MEDIO',
        description: 'Tapetes dieléctricos Clase 2 frente a todos los tableros de potencia.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Fichas técnicas y fotos de tapetes certificados'
      },
      {
        type: 'INDIVIDUO',
        description: 'Protocolo de las 5 Reglas de Oro y candados de consignación LOTO.',
        status: 'IMPLEMENTADO_PARCIAL',
        evidence: 'Estaciones de bloqueo LOTO en proceso de estandarización'
      }
    ],
    deficiencyLevel: 6,
    exposureLevel: 4,
    probabilityLevel: 24,
    probabilityInterpretation: 'MUY_ALTO',
    consequenceLevel: 100,
    riskLevel: 100,
    riskInterpretation: 'I',
    acceptability: 'NO_ACEPTABLE',
    exposedCount: { plant: 6, contractors: 2, temporary: 0, total: 8 },
    worstConsequence: 'Muerte instantánea por electrocución o choque eléctrico.',
    hasSpecificLegalRequirement: true,
    associatedLegalRequirement: 'RETIE, Resolución 5018 de 2019, Decreto 1072 Art. 2.2.4.6.15.',
    interventionMeasures: {
      engineeringControls: 'Instalación de barreras aislantes IP2X contra contacto accidental al interior de tableros.',
      administrativeControls: 'Permiso de trabajo eléctrico con lista de chequeo de 5 reglas de oro y LOTO obligatorio.',
      epp: 'Careta de protección contra arco eléctrico 12 cal/cm², guantes dieléctricos Clase 0 y traje ignífugo NFPA 70E.'
    },
    interventionMeasuresDetails: [
      {
        hierarchyType: 'CONTROLES_INGENIERIA',
        proposedMeasure: 'Instalación de acrílicos de protección interior IP2X en 12 tableros principales.',
        responsible: 'Jefe de Infraestructura Eléctrica',
        targetDate: '2026-03-31',
        status: 'EN_EJECUCION',
        evidence: 'Orden de trabajo y compra de acrílicos policarbonato'
      },
      {
        hierarchyType: 'CONTROLES_ADMINISTRATIVOS',
        proposedMeasure: 'Certificación de todo el equipo técnico en Res. 5018/19 de seguridad eléctrica.',
        responsible: 'Coordinador SST',
        targetDate: '2026-02-28',
        status: 'IMPLEMENTADA_VERIFICADA',
        evidence: 'Certificados de capacitación de 40 horas en seguridad eléctrica'
      }
    ],
    evaluatorName: 'Ing. Electricista Hernando Silva',
    evaluatorLicense: 'Lic. SST 1102-VALLE',
    workerParticipation: 'Inspección de herramientas aisladas y verificación LOTO con electricistas',
    evaluationDate: '2026-02-01',
    lastReviewDate: '2026-02-25',
    nextReviewDate: '2027-02-01',
    revisionReason: 'Auditoría RETIE y actualización de matriz de riesgo eléctrico',
    status: 'EN_REVISION',
    residualEvaluation: {
      evaluationDate: '2026-02-25',
      evaluatorName: 'Ing. Electricista Hernando Silva',
      evaluatorLicense: 'Lic. SST 1102-VALLE',
      implementedControlsSummary: 'Procedimiento LOTO reforzado y EPP para arco eléctrico dotado al 100%.',
      deficiencyLevel: 2,
      exposureLevel: 3,
      probabilityLevel: 6,
      probabilityInterpretation: 'MEDIO',
      consequenceLevel: 25,
      riskLevel: 18,
      riskInterpretation: 'II',
      acceptability: 'NO_ACEPTABLE_O_ACEPTABLE_CON_CONTROL_ESPECIFICO',
      effectiveness: 'ALTA_EFICAZ',
      justification: 'Con la implementación estricta de las 5 reglas de oro y LOTO, el riesgo residual se reduce a NR 18 (Nivel Medio bajo control específico).'
    }
  },
  {
    id: 'gtc-007',
    code: 'PEL-LOC-007',
    process: 'Instalaciones',
    zone: 'Zonas Comunes, Pasillos y Escaleras',
    activity: 'Desplazamiento en áreas comunes',
    task: 'Tránsito peatonal de personal administrativo y operativo por pasillos, rampas y accesos peatonales',
    isRoutine: true,
    exposedRole: 'Todos los trabajadores y visitantes',
    classification: 'CONDICIONES_SEGURIDAD',
    hazardTitle: 'Locativo',
    classificationLabel: 'Condiciones de seguridad',
    mainRisk: 'Caídas al mismo nivel',
    possibleEffectsShort: '(Fracturas, lesiones)',
    controlStatus: 'IMPLEMENTADA',
    actionsCount: 1,
    displayNr: 18,
    hazardDescription: 'Condiciones de superficie de tránsito: Desniveles, pisos húmedos por limpieza, cables sueltos u obstáculos en vías peatonales que generan tropiezos y resbalones.',
    possibleEffects: 'Caídas al mismo nivel, esguinces, fracturas de tobillo/muñeca, contusiones y heridas.',
    existingControls: {
      source: 'Pisos con acabado antideslizante y cintas abrasivas en bordes de escalones.',
      medium: 'Señalización de piso húmedo durante labores de aseo y pasillos libres de obstáculos.',
      worker: 'Calzado de seguridad antideslizante con suela de poliuretano.'
    },
    existingControlsDetails: [
      {
        type: 'FUENTE',
        description: 'Cintas antideslizantes fotoluminiscentes en huellas de escaleras.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Registro fotográfico de señalización de escaleras'
      },
      {
        type: 'MEDIO',
        description: 'Protocolo de señalización móvil de piso húmedo por cuadrilla de aseo.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Inspección de orden y aseo 5S quincenal'
      },
      {
        type: 'INDIVIDUO',
        description: 'Uso de calzado cerrado con suela antideslizante certificado.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Planilla de entrega de dotación normativa'
      }
    ],
    deficiencyLevel: 2,
    exposureLevel: 3,
    probabilityLevel: 6,
    probabilityInterpretation: 'MEDIO',
    consequenceLevel: 25,
    riskLevel: 18,
    riskInterpretation: 'III',
    acceptability: 'MEJORABLE',
    exposedCount: { plant: 60, contractors: 15, temporary: 5, total: 80 },
    worstConsequence: 'Fractura que requiera reducción quirúrgica e incapacidad de más de 30 días.',
    hasSpecificLegalRequirement: true,
    associatedLegalRequirement: 'Resolución 2400 de 1979 Art. 17-38, Decreto 1072 Art. 2.2.4.6.15.',
    interventionMeasures: {
      engineeringControls: 'Instalación de pasamanos dobles en rampas y canaletas de piso para cableado eléctrico.',
      administrativeControls: 'Campaña pedagógica de cero distracciones con celulares al caminar por escaleras.',
      epp: 'Calzado con suela de nitrilo antideslizante certificada bajo norma ASTM F2413.'
    },
    interventionMeasuresDetails: [
      {
        hierarchyType: 'CONTROLES_INGENIERIA',
        proposedMeasure: 'Instalación de pasamanos continuos y canalización subterránea de cables.',
        responsible: 'Jefe de Mantenimiento Locativo',
        targetDate: '2026-02-15',
        status: 'IMPLEMENTADA_VERIFICADA',
        evidence: 'Acta de finalización de obras locativas'
      }
    ],
    evaluatorName: 'Ing. Carlos Mendoza',
    evaluatorLicense: 'Lic. SST 4512-VALLE',
    workerParticipation: 'Reportes de inspección de seguridad realizados por brigadistas y COPASST',
    evaluationDate: '2026-01-30',
    lastReviewDate: '2026-02-22',
    nextReviewDate: '2027-01-30',
    revisionReason: 'Inspección locativa trimestral',
    status: 'CONTROLADO',
    residualEvaluation: {
      evaluationDate: '2026-02-22',
      evaluatorName: 'Ing. Carlos Mendoza',
      evaluatorLicense: 'Lic. SST 4512-VALLE',
      implementedControlsSummary: 'Pasamanos instalados y canaletas de piso libres de cables.',
      deficiencyLevel: 0,
      exposureLevel: 2,
      probabilityLevel: 2,
      probabilityInterpretation: 'BAJO',
      consequenceLevel: 10,
      riskLevel: 4,
      riskInterpretation: 'IV',
      acceptability: 'ACEPTABLE',
      effectiveness: 'ALTA_EFICAZ',
      justification: 'Al eliminar obstáculos de piso e instalar pasamanos, el riesgo residual se reduce a NR 4 (Nivel Bajo - Aceptable).'
    }
  },
  {
    id: 'gtc-008',
    code: 'PEL-INC-008',
    process: 'Todos los procesos',
    zone: 'Todas las Sedes, Bodegas y Oficinas',
    activity: 'Incendio',
    task: 'Prevención, detección y respuesta temprana ante emergencias por conflagración o incendio industrial',
    isRoutine: true,
    exposedRole: 'Todos los trabajadores y brigadistas',
    classification: 'FENOMENOS_NATURALES',
    hazardTitle: 'Fenómenos naturales',
    classificationLabel: 'Condiciones de seguridad',
    mainRisk: 'Quemaduras / asfixia',
    possibleEffectsShort: '(Quemaduras / asfixia)',
    controlStatus: 'VERIFICADA',
    actionsCount: 3,
    displayNr: 60,
    hazardDescription: 'Incendio estructural o químico: Presencia de combustibles, embalajes de cartón, instalaciones eléctricas y solventes con potencial de ignición rápida y propagación.',
    possibleEffects: 'Quemaduras térmicas de segundo y tercer grado, asfixia por inhalación de monóxido y gases tóxicos, fatalidad múltiple y destrucción de infraestructura.',
    existingControls: {
      source: 'Almacenamiento de líquidos inflamables en gabinetes certificados NFPA 30.',
      medium: 'Red de extintores multipropósito ABC y Solkaflam, detectores fotoeléctricos de humo.',
      worker: 'Brigada de emergencia capacitada en control de incendios y evacuación.'
    },
    existingControlsDetails: [
      {
        type: 'FUENTE',
        description: 'Inspección mensual del 100% de extintores y recarga anual certificada.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Hojas de vida de extintores y certificados de recarga con empresa autorizada'
      },
      {
        type: 'MEDIO',
        description: 'Sistema de alarma sonora y lumínica y lámparas de emergencia en salidas.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Pruebas periódicas de alarmas y plan de evacuación'
      },
      {
        type: 'INDIVIDUO',
        description: 'Brigada de emergencia de 18 integrantes con curso de 40 horas con Bomberos.',
        status: 'IMPLEMENTADO_TOTAL',
        evidence: 'Certificados expedidos por el Cuerpo de Bomberos Voluntarios'
      }
    ],
    deficiencyLevel: 6,
    exposureLevel: 3,
    probabilityLevel: 18,
    probabilityInterpretation: 'ALTO',
    consequenceLevel: 60,
    riskLevel: 60,
    riskInterpretation: 'I',
    acceptability: 'NO_ACEPTABLE',
    exposedCount: { plant: 85, contractors: 20, temporary: 5, total: 110 },
    worstConsequence: 'Muerte múltiple por atrapamiento o asfixia en conflagración industrial.',
    hasSpecificLegalRequirement: true,
    associatedLegalRequirement: 'Resolución 2400 de 1979 Art. 205-234, Decreto 1072 Art. 2.2.4.6.25 (Plan de Emergencias).',
    interventionMeasures: {
      engineeringControls: 'Instalación de sistema de rociadores automáticos (sprinklers) en bodega principal y bomba contra incendios diésel.',
      administrativeControls: 'Simulacro nacional anual de evacuación y actualización de plan de emergencias con análisis de vulnerabilidad.',
      epp: 'Trajes de bombero para brigadistas con equipo de respiración autónoma (ERA).'
    },
    interventionMeasuresDetails: [
      {
        hierarchyType: 'CONTROLES_INGENIERIA',
        proposedMeasure: 'Mantenimiento y certificación de la red hidráulica contra incendios.',
        responsible: 'Jefe de Infraestructura',
        targetDate: '2026-03-15',
        status: 'IMPLEMENTADA_VERIFICADA',
        evidence: 'Certificado de prueba hidrostática de mangueras y red de gabinetes'
      },
      {
        hierarchyType: 'CONTROLES_ADMINISTRATIVOS',
        proposedMeasure: 'Simulacro anual de evacuación con participación del 100% del personal.',
        responsible: 'Comandante de Brigada y SST',
        targetDate: '2026-10-15',
        status: 'IMPLEMENTADA_VERIFICADA',
        evidence: 'Informe técnico de simulacro con tiempos de evacuación'
      },
      {
        hierarchyType: 'EPP',
        proposedMeasure: 'Dotación de 4 equipos de respiración autónoma (ERA) Scott 4.5.',
        responsible: 'Coordinador SST',
        targetDate: '2026-02-10',
        status: 'IMPLEMENTADA_VERIFICADA',
        evidence: 'Fichas técnicas y acta de entrega a la brigada'
      }
    ],
    evaluatorName: 'Capitán de Bomberos Consultor SST',
    evaluatorLicense: 'Esp. Gestión del Riesgo Lic. 5501-VALLE',
    workerParticipation: 'Participación en brigada de emergencias y comités COPASST',
    evaluationDate: '2026-02-05',
    lastReviewDate: '2026-02-28',
    nextReviewDate: '2027-02-05',
    revisionReason: 'Actualización del Plan de Prevención, Preparación y Respuesta ante Emergencias',
    status: 'CONTROLADO',
    residualEvaluation: {
      evaluationDate: '2026-02-28',
      evaluatorName: 'Capitán de Bomberos Consultor SST',
      evaluatorLicense: 'Esp. Gestión del Riesgo Lic. 5501-VALLE',
      implementedControlsSummary: 'Red contra incendios certificada, 4 ERAs operativos y brigada entrenada.',
      deficiencyLevel: 2,
      exposureLevel: 3,
      probabilityLevel: 6,
      probabilityInterpretation: 'MEDIO',
      consequenceLevel: 25,
      riskLevel: 18,
      riskInterpretation: 'II',
      acceptability: 'NO_ACEPTABLE_O_ACEPTABLE_CON_CONTROL_ESPECIFICO',
      effectiveness: 'ALTA_EFICAZ',
      justification: 'Al certificar la red contra incendios y disponer de brigadistas equipados con ERA, el riesgo residual se reduce a NR 18 (Nivel Medio bajo control específico).'
    }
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
    linkedAcpmId: 'ACPM-2026-014',
    closureAnalysis: 'Verificación técnica en campo con prueba de tracción y adherencia vehicular. El bache fue rellenado y compactado con mezcla asfáltica densa en caliente (MDC-19) y sellado con emulsión asfáltica. Se eliminó el riesgo de patinaje y desestabilización de tractomulas hacia la báscula.',
    closureEvidenceUrl: 'https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=600&q=80',
    closureEvidenceName: 'evidencia-reparacion-asfalto-rampa.jpg',
    closureVerifiedBy: 'Ing. Carlos Mendoza (Líder SST) y Presidente COPASST'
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
    linkedAcpmId: 'ACPM-2026-018',
    closureAnalysis: 'Reemplazo estructural completo del puntal afectado por perfil de acero estructural certificado calibre 12, con fijación mediante anclaje químico epóxico de 5/8". Se instalaron defensas de protección perimetral contra impactos de montacargas y se certificó capacidad de carga de 2.000 kg por nivel.',
    closureEvidenceUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=600&q=80',
    closureEvidenceName: 'inspeccion-final-puntal-reemplazado.jpg',
    closureVerifiedBy: 'Presidente COPASST y Coordinador de Infraestructura'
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
    fdsFileName: 'FDS-SafetyClean-Solvente-Dielectrico-16Sec.pdf',
    fdsFileSize: '1.4 MB',
    fdsUploadedAt: '2025-08-10',
    fdsUploadedBy: 'Ing. Químico Especialista SST',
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
    fdsFileName: 'FDS-Ecolab-HeavyDegreaser-NaOH.pdf',
    fdsFileSize: '2.1 MB',
    fdsUploadedAt: '2025-05-14',
    fdsUploadedBy: 'Líder HSEQ',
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
    fdsFileName: 'FDS-Mobil-Delvac-15W40-Diesel.pdf',
    fdsFileSize: '980 KB',
    fdsUploadedAt: '2025-03-20',
    fdsUploadedBy: 'Líder HSEQ',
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
    fdsFileName: 'FDS-Gas-Propano-GLP-Chilco.pdf',
    fdsFileSize: '1.8 MB',
    fdsUploadedAt: '2024-11-05',
    fdsUploadedBy: 'Coordinador de Almacén',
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
    fdsFileName: 'FDS-Chemours-R134a-Refrigerante.pdf',
    fdsFileSize: '1.1 MB',
    fdsUploadedAt: '2025-01-18',
    fdsUploadedBy: 'Técnico de Mantenimiento',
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
    status: 'EN_SEGUIMIENTO_ACPM',
    attachedReportFileName: 'INFORME-HIG-2026-RUIDO-01_LAB-VALLE.pdf',
    attachedReportFileSize: '2.8 MB',
    attachedReportUploadDate: '2026-02-12'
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
    status: 'EN_SEGUIMIENTO_ACPM',
    attachedReportFileName: 'ESTUDIO-LUXOMETRIA-RETILAP-HIG-02.pdf',
    attachedReportFileSize: '1.9 MB',
    attachedReportUploadDate: '2026-02-18'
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
    status: 'EMITIDO_VIGENTE',
    attachedReportFileName: 'MONITOREO-PARTICULAS-NIOSH-0500.pdf',
    attachedReportFileSize: '3.1 MB',
    attachedReportUploadDate: '2026-02-25'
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
    status: 'EMITIDO_VIGENTE',
    attachedReportFileName: 'INFORME-GASES-COMBUSTION-HIG-04.pdf',
    attachedReportFileSize: '2.4 MB',
    attachedReportUploadDate: '2026-03-02'
  }
];

/**
 * 6. Procedimiento Documentado Oficial de 18 Secciones (PR-SGSST-PEL-001)
 * Cumple Decreto 1072 de 2015 Art. 2.2.4.6.15, Art. 2.2.4.6.24 y Res. 0312 Estándares 4.1.1 al 4.1.4
 */
export const initialHazardsProcedure: HazardsIdentificationProcedure = {
  code: 'PR-SGSST-PEL-001',
  title: 'Procedimiento Oficial para la Identificación de Peligros, Evaluación y Valoración de Riesgos (GTC 45), Gestión del Riesgo Químico (SGA) y Mediciones Ambientales Higiénicas',
  version: 'V001',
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
      name: 'Andrés Felipe Gómez Restrepo',
      role: 'Presidente del COPASST',
      signed: true,
      date: '2026-01-20',
      signatureHash: 'SHA256-COP-RAMIREZ-771402-GTC45-2026'
    }
  },
  archivedTo20YearsRepository: true,
  repositoryRecordId: 'REC-GTC45-2026-001'
};

/**
 * Normaliza texto quitando tildes y pasando a minúsculas para coincidencia semántica de áreas y actividad económica
 */
function normalizeAreaText(text?: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Construye los procesos vinculados a las áreas definidas por la organización,
 * la caracterización y la actividad económica.
 */
export function buildSuggestedProcessesFromCharacterization(
  char?: any,
  existingProcesses?: Process[] | null,
  definedAreas?: string[] | null
): Process[] {
  const cleanAreas = (definedAreas || [])
    .map(a => (a || '').trim())
    .filter(Boolean);

  // Si la organización ya definió sus áreas y departamentos corporativos, construir/sincronizar procesos desde dichas áreas
  if (cleanAreas.length > 0) {
    return cleanAreas.map((areaName, idx) => {
      const norm = normalizeAreaText(areaName);
      let type: Process['type'] = 'MISIONAL';
      if (/gerenc|direcc|estrateg|presidenc/.test(norm) && !/hseq|sst|operac/.test(norm)) {
        type = 'ESTRATEGICO';
      } else if (/hseq|sst|calidad|auditor|control interno|mejora/.test(norm)) {
        type = 'EVALUACION';
      } else if (/administrat|financier|contab|talento|recursos humanos|rrhh|mantenimient|sistemas|ti\b|compras|juridic/.test(norm)) {
        type = 'APOYO';
      }
      const prefix = areaName
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 3)
        .toUpperCase() || `P${idx + 1}`;
      return {
        id: `proc-area-${idx + 1}`,
        code: `PR-${prefix}-${String(idx + 1).padStart(2, '0')}`,
        name: areaName,
        type,
        leader: `Responsable de ${areaName}`,
        description: `Proceso y gestión operativa del área corporativa ${areaName}.`
      };
    });
  }

  const validExisting = (existingProcesses || []).filter(
    p => p && p.name && !p.id?.startsWith('proc-stk-')
  );
  if (validExisting.length >= 2) {
    return validExisting;
  }

  const sector = char?.identification?.sectorEconomico || 'SERVICIOS';
  const activity = char?.identification?.actividadEconomicaPrincipal || 'Operación Principal';
  const repName = char?.identification?.representanteLegal || 'Gerencia General';

  const processes: Process[] = [
    {
      id: 'proc-char-dir',
      code: 'PR-DIR',
      name: 'Dirección y Gestión Administrativa',
      type: 'ESTRATEGICO',
      leader: repName,
      description: 'Direccionamiento estratégico, planificación administrativa, compras y gestión documental.'
    }
  ];

  // Proceso misional principal según sector y actividad económica
  if (sector === 'COMERCIO') {
    processes.push({
      id: 'proc-char-mis',
      code: 'PR-COM',
      name: 'Gestión Comercial, Ventas y Atención al Cliente',
      type: 'MISIONAL',
      leader: 'Coordinación Comercial',
      description: `Comercialización, atención al público y despacho asociado a: ${activity}.`
    });
  } else if (sector === 'MANUFACTURA') {
    processes.push({
      id: 'proc-char-mis',
      code: 'PR-PRO',
      name: 'Producción, Transformación y Ensamble',
      type: 'MISIONAL',
      leader: 'Jefe de Producción / Planta',
      description: `Operación productiva y transformación industrial: ${activity}.`
    });
  } else if (sector === 'CONSTRUCCION') {
    processes.push({
      id: 'proc-char-mis',
      code: 'PR-OBR',
      name: 'Ejecución de Obras Civiles y Proyectos',
      type: 'MISIONAL',
      leader: 'Residente / Director de Obra',
      description: `Actividades constructivas, adecuación e ingeniería: ${activity}.`
    });
  } else if (sector === 'TRANSPORTE' || sector === 'LOGISTICA') {
    processes.push({
      id: 'proc-char-mis',
      code: 'PR-LOG',
      name: 'Operación Logística y Transporte',
      type: 'MISIONAL',
      leader: 'Coordinación de Operaciones y Ruta',
      description: `Coordinación de transporte, distribución y almacenamiento: ${activity}.`
    });
  } else if (sector === 'SALUD') {
    processes.push({
      id: 'proc-char-mis',
      code: 'PR-SAL',
      name: 'Atención en Salud y Servicios Asistenciales',
      type: 'MISIONAL',
      leader: 'Dirección Científica / Asistencial',
      description: `Prestación de servicios de salud y atención a pacientes: ${activity}.`
    });
  } else if (sector === 'AGROPECUARIO') {
    processes.push({
      id: 'proc-char-mis',
      code: 'PR-AGR',
      name: 'Producción Agrícola y Pecuaria en Campo',
      type: 'MISIONAL',
      leader: 'Mayordomo / Coordinador de Campo',
      description: `Labores de cultivo, cosecha, cría o manejo agropecuario: ${activity}.`
    });
  } else if (sector === 'TECNOLOGIA') {
    processes.push({
      id: 'proc-char-mis',
      code: 'PR-TEC',
      name: 'Desarrollo Tecnológico, Soporte y Servicios TI',
      type: 'MISIONAL',
      leader: 'Líder Técnico / Operaciones TI',
      description: `Desarrollo de software, consultoría tecnológica y soporte: ${activity}.`
    });
  } else if (sector === 'ALOJAMIENTO_ALIMENTACION') {
    processes.push({
      id: 'proc-char-mis',
      code: 'PR-GAS',
      name: 'Preparación de Alimentos, Alojamiento y Servicio',
      type: 'MISIONAL',
      leader: 'Jefe de Cocina / Operaciones',
      description: `Operación gastronómica, servicio a la mesa o alojamiento: ${activity}.`
    });
  } else {
    processes.push({
      id: 'proc-char-mis',
      code: 'PR-SRV',
      name: 'Operaciones y Prestación del Servicio',
      type: 'MISIONAL',
      leader: 'Líder Operativo',
      description: `Ejecución misional de la actividad económica: ${activity}.`
    });
  }

  // Procesos operativos complementarios según banderas de caracterización
  if (char?.operational?.actividadesLogisticas || char?.operational?.distribucion) {
    processes.push({
      id: 'proc-char-bod',
      code: 'PR-BOD',
      name: 'Almacenamiento, Bodega y Despachos',
      type: 'APOYO',
      leader: 'Encargado de Bodega / Inventarios',
      description: 'Recepción de insumos, manejo de inventarios, cargue y despacho.'
    });
  }

  if (char?.operational?.actividadesMantenimiento || char?.highRisk?.manejoMaquinaria || char?.highRisk?.manejoEquipos) {
    processes.push({
      id: 'proc-char-mnt',
      code: 'PR-MNT',
      name: 'Mantenimiento e Infraestructura',
      type: 'APOYO',
      leader: 'Responsable de Mantenimiento',
      description: 'Mantenimiento preventivo y correctivo de instalaciones, equipos y herramientas.'
    });
  }

  processes.push({
    id: 'proc-char-sst',
    code: 'PR-SST',
    name: 'Talento Humano y Gestión SST',
    type: 'APOYO',
    leader: 'Responsable SG-SST',
    description: 'Administración de personal, capacitación, bienestar y seguridad y salud en el trabajo.'
  });

  return processes;
}

export interface AreaHazardSeed {
  code: string;
  process: string;
  zone: string;
  activity: string;
  task: string;
  exposedRole: string;
  classification: HazardClassificationType;
  hazardTitle: string;
  classificationLabel: string;
  mainRisk: string;
  possibleEffectsShort: string;
  hazardDescription: string;
  possibleEffects: string;
  worstConsequence: string;
  nd: DeficiencyLevelValue;
  ne: ExposureLevelValue;
  nc: ConsequenceLevelValue;
  sourceControl: string;
  mediumControl: string;
  workerControl: string;
  legalReq: string;
  engineeringMeasure: string;
  adminMeasure: string;
  eppMeasure: string;
}

/**
 * Determina el peligro GTC 45 más pertinente y técnico para un Área o Proceso específico
 * en función de la naturaleza del área y de la actividad económica de la organización.
 * Nunca sugiere riesgos al azar: cada área tiene un perfil técnico coherente.
 */
export function buildAreaSpecificHazardSeed(
  areaName: string,
  index: number,
  options?: {
    economicActivity?: string;
    ciiuCode?: string;
    sector?: string;
    mainSiteName?: string;
    variant?: 'PRIMARY' | 'SECONDARY';
  }
): AreaHazardSeed {
  const cleanArea = (areaName || 'Operaciones').trim();
  const normArea = normalizeAreaText(cleanArea);
  const rawActivity = (options?.economicActivity || '').trim();
  const ciiuCode = (options?.ciiuCode || '').trim();
  const normActivity = normalizeAreaText(rawActivity);
  const mainSiteName = options?.mainSiteName || 'Sede Principal';
  const code = `PEL-${String(index + 1).padStart(3, '0')}`;
  const variant = options?.variant || 'PRIMARY';

  const activityContextLabel = rawActivity
    ? ` (${rawActivity}${ciiuCode ? ` - CIIU ${ciiuCode}` : ''})`
    : '';

  // 1. ÁREA DE IMPRESIÓN / ARTES GRÁFICAS / LITOGRAFÍA / PREPRENSA / PLOTTER / EDITORIAL / SERIGRAFÍA
  if (/impresion|litograf|grafic|plotter|serigraf|preprensa|encuadern|editorial|acabado|flexograf|rotativ/.test(normArea)) {
    if (variant === 'SECONDARY') {
      return {
        code,
        process: cleanArea,
        zone: `${mainSiteName} - Taller / Zona de ${cleanArea}`,
        activity: `Corte, guillotinado, refilado y acabado de material impreso en ${cleanArea}`,
        task: 'Operación de guillotinas, troqueladoras, plegadoras y rodillos de impresión',
        exposedRole: `Operarios de ${cleanArea} y Acabados`,
        classification: 'CONDICIONES_SEGURIDAD',
        hazardTitle: 'Mecánico (Rodillos, guillotinas y elementos de corte)',
        classificationLabel: 'Condiciones de seguridad',
        mainRisk: 'Atrapamiento en rodillos o cortes severos en manos',
        possibleEffectsShort: '(Heridas cortantes, atrapamiento, amputación)',
        hazardDescription: `Contacto con rodillos en movimiento, cuchillas de guillotina y sistemas de arrastre de papel/sustrato durante labores de ${cleanArea}.`,
        possibleEffects: 'Heridas cortopunzantes, laceraciones, atrapamiento de dedos o manos y contusiones.',
        worstConsequence: 'Amputación traumática de falanges o lesión severa de miembro superior.',
        nd: 6,
        ne: 3,
        nc: 60,
        sourceControl: 'Doble comando bimanual y guardas protectoras en guillotinas y prensas por verificar.',
        mediumControl: 'Demarcación de zona operativa de máquinas e iluminación focalizada.',
        workerControl: 'Capacitación en operación segura de prensas/guillotinas y bloqueo LOTO en limpieza de rodillos.',
        legalReq: 'Resolución 2400 de 1979 Arts. 266-295, Decreto 1072 de 2015 Art. 2.2.4.6.24.',
        engineeringMeasure: 'Sensores fotoeléctricos de barrera en guillotinas, guardas fijas en rodillos y parada de emergencia.',
        adminMeasure: 'Estándar de seguridad para limpieza de rodillos con máquina desenergizada (LOTO) e inspección preoperacional.',
        eppMeasure: 'Guantes anticorte en cambio de cuchillas, gafas de seguridad y calzado con puntera.'
      };
    }
    return {
      code,
      process: cleanArea,
      zone: `${mainSiteName} - Área de ${cleanArea}`,
      activity: `Operación de máquinas de impresión, manejo de tintas, solventes y limpieza de rodillos`,
      task: 'Alistamiento de prensa/impresoras, dosificación de tintas, lavado de mantillas/rodillos y control de tiraje',
      exposedRole: `Impresores, Auxiliares y Operarios de ${cleanArea}`,
      classification: 'QUIMICO',
      hazardTitle: 'Químico (Tintas, solventes y vapores orgánicos)',
      classificationLabel: 'Químico',
      mainRisk: 'Inhalación de vapores orgánicos y dermatitis de contacto',
      possibleEffectsShort: '(Irritación respiratoria, dermatitis, cefalea)',
      hazardDescription: `Exposición a vapores orgánicos volátiles (COV), contacto dérmico con tintas, alcohol isopropílico, solventes limpiadores y reveladores en el área de ${cleanArea}.`,
      possibleEffects: 'Dermatitis de contacto irritativa o alérgica, irritación de vías respiratorias y mucosas, cefalea y fatiga por inhalación de vapores.',
      worstConsequence: 'Intoxicación ocupacional por solventes orgánicos o afectación respiratoria/dérmica crónica.',
      nd: 6,
      ne: 3,
      nc: 25,
      sourceControl: 'Recipientes cerrados y rotulados bajo el Sistema Globalmente Armonizado (SGA).',
      mediumControl: 'Ventilación y extracción en zona de impresión y almacenamiento de tintas.',
      workerControl: 'Socialización de Fichas de Datos de Seguridad (FDS) y uso de EPP químico.',
      legalReq: 'Decreto 1496 de 2018 (SGA), Resolución 773 de 2021, Ley 55 de 1993, Decreto 1072 de 2015.',
      engineeringMeasure: 'Extracción localizada de vapores en zona de impresión y gabinete ventilado para solventes e inflamables.',
      adminMeasure: 'Inventario químico SGA actualizado, FDS de 16 secciones en puesto de trabajo y matriz de compatibilidad.',
      eppMeasure: 'Guantes de nitrilo de caña larga resistentes a solventes, respirador media cara para vapores orgánicos y gafas de seguridad.'
    };
  }

  // 2. ÁREA DE DISEÑO / DISEÑO GRÁFICO / CREATIVO / PREPRENSA DIGITAL / PUBLICIDAD / ARQUITECTURA / TI / SISTEMAS / DESARROLLO
  if (/diseno|creativ|publicid|diagramac|ilustrac|arquitect|sistemas|tecnolog|software|desarroll|programac|multimedia|audiovisual|marketing digital/.test(normArea)) {
    if (variant === 'SECONDARY') {
      return {
        code,
        process: cleanArea,
        zone: `${mainSiteName} - Estaciones de ${cleanArea}`,
        activity: `Cumplimiento de entregas, atención de requerimientos y trabajo cognitivo continuo en ${cleanArea}`,
        task: 'Gestión simultánea de proyectos, ajustes de última hora y trabajo sostenido frente a pantallas',
        exposedRole: `Diseñadores y Profesionales de ${cleanArea}`,
        classification: 'PSICOSOCIAL',
        hazardTitle: 'Psicosocial (Carga mental y demandas de tiempo en entregas)',
        classificationLabel: 'Psicosocial',
        mainRisk: 'Estrés laboral y fatiga cognitiva',
        possibleEffectsShort: '(Fatiga mental, cefalea tensional, ansiedad)',
        hazardDescription: `Exposición a alta carga cognitiva, plazos ajustados de entrega y presión operativa en el área de ${cleanArea}.`,
        possibleEffects: 'Fatiga mental, cefalea tensional, irritabilidad y alteración del patrón de sueño.',
        worstConsequence: 'Síndrome de agotamiento laboral (burnout) o trastorno de ansiedad.',
        nd: 2,
        ne: 3,
        nc: 25,
        sourceControl: 'Planificación de cronogramas de entrega y distribución de cargas de trabajo.',
        mediumControl: 'Pausas activas mentales y canales claros de priorización de solicitudes.',
        workerControl: 'Gestión del tiempo y participación en el programa de riesgo psicosocial.',
        legalReq: 'Resolución 2646 de 2008, Resolución 2764 de 2022, Decreto 1072 de 2015.',
        engineeringMeasure: 'Flujos digitales de aprobación y tableros de seguimiento de proyectos.',
        adminMeasure: 'Batería de riesgo psicosocial, pausas de desconexión y planificación semanal.',
        eppMeasure: 'No aplica EPP; control administrativo y organizacional.'
      };
    }
    return {
      code,
      process: cleanArea,
      zone: `${mainSiteName} - Estaciones de ${cleanArea}`,
      activity: `Diseño gráfico/técnico, diagramación, preprensa digital y trabajo en pantallas de visualización (PVD)`,
      task: 'Uso prolongado de estación gráfica, doble monitor, mouse/tableta digitalizadora y revisión de artes',
      exposedRole: `Diseñadores y Profesionales de ${cleanArea}`,
      classification: 'BIOMECANICO',
      hazardTitle: 'Biomecánico y Visual (Movimientos repetitivos y pantallas PVD)',
      classificationLabel: 'Biomecánico',
      mainRisk: 'Síndrome del túnel carpiano, cervicalgia y fatiga visual',
      possibleEffectsShort: '(Túnel carpiano, tendinitis de muñeca, fatiga visual)',
      hazardDescription: `Postura sedente mantenida, movimientos repetitivos de precisión en mano-muñeca y exigencia visual continua frente a monitores de alta resolución en el área de ${cleanArea}.`,
      possibleEffects: 'Síndrome del túnel carpiano, tendinitis de flexo-extensores de muñeca, cervicalgia, dorsolumbalgia y astenopía (fatiga visual).',
      worstConsequence: 'Neuropatía por atrapamiento del nervio mediano (túnel carpiano) con requerimiento quirúrgico o incapacidad.',
      nd: 2,
      ne: 4,
      nc: 25,
      sourceControl: 'Monitores regulables en altura y mobiliario de trabajo por verificar ergonómicamente.',
      mediumControl: 'Iluminación controlada sin reflejos directos sobre las pantallas de diseño.',
      workerControl: 'Pausas activas visuales y osteomusculares durante la jornada.',
      legalReq: 'Resolución 2400 de 1979, Decreto 1072 de 2015 Art. 2.2.4.6.15, GATISO DME de Miembro Superior.',
      engineeringMeasure: 'Dotación de sillas ergonómicas ajustables, soporte elevador de monitores y mouse/apoyamuñecas ergonómico.',
      adminMeasure: 'Inspección ergonómica de puestos de diseño, regla visual 20-20-20 y programa de vigilancia epidemiológica DME.',
      eppMeasure: 'No aplica EPP industrial; control ergonómico y filtro antirreflejo en pantallas.'
    };
  }

  // 3. ÁREA DE PRODUCCIÓN / PLANTA / MANUFACTURA / FABRICACIÓN / ENSAMBLE / TALLER / TRANSFORMACIÓN
  if (/producc|planta|manufactur|fabricac|ensambl|taller|transformac|industrial|maquinaria|proceso productivo|confecc|metal|mader|plasti/.test(normArea)) {
    if (variant === 'SECONDARY') {
      return {
        code,
        process: cleanArea,
        zone: `${mainSiteName} - Planta de ${cleanArea}`,
        activity: `Operación continua de equipos y maquinaria en ${cleanArea}`,
        task: 'Permanencia y operación en planta con generación de ruido e iluminación industrial',
        exposedRole: `Operarios y Supervisores de ${cleanArea}`,
        classification: 'FISICO',
        hazardTitle: 'Físico (Ruido industrial e iluminación en planta)',
        classificationLabel: 'Físico',
        mainRisk: 'Fatiga auditiva e hipoacusia neurosensorial',
        possibleEffectsShort: '(Hipoacusia, tinnitus, cefalea, fatiga)',
        hazardDescription: `Exposición a ruido continuo o intermitente generado por motores, compresores y maquinaria operativa en el área de ${cleanArea}.`,
        possibleEffects: 'Fatiga auditiva, acúfenos (tinnitus), cefalea, estrés ocupacional y disminución progresiva de la agudeza auditiva.',
        worstConsequence: 'Hipoacusia neurosensorial inducida por ruido de origen laboral.',
        nd: 2,
        ne: 3,
        nc: 25,
        sourceControl: 'Mantenimiento preventivo y lubricación periódica de maquinaria de planta.',
        mediumControl: 'Distribución de equipos e iluminación LED industrial.',
        workerControl: 'Uso obligatorio de protección auditiva en zonas de planta.',
        legalReq: 'Resolución 1792 de 1990, Resolución 2400 de 1979 Arts. 88-92, GATISO Hipoacusia.',
        engineeringMeasure: 'Anclajes antivibratorios en maquinaria, mantenimiento de rodamientos y cerramiento de fuentes ruidosas.',
        adminMeasure: 'Señalización de zonas con ruido > 80 dBA, audiometrías periódicas y rotación de exposición.',
        eppMeasure: 'Protectores auditivos tipo copa o inserción certificados (NRR >= 25 dB).'
      };
    }
    return {
      code,
      process: cleanArea,
      zone: `${mainSiteName} - Planta / Área de ${cleanArea}`,
      activity: `Operación de maquinaria, transformación de insumos, corte y ensamble en ${cleanArea}`,
      task: 'Manejo de equipos de planta, herramientas mecánicas/eléctricas y abastecimiento de línea',
      exposedRole: `Operarios y Técnicos de ${cleanArea}`,
      classification: 'CONDICIONES_SEGURIDAD',
      hazardTitle: 'Mecánico (Maquinaria, partes en movimiento y herramientas)',
      classificationLabel: 'Condiciones de seguridad',
      mainRisk: 'Atrapamiento, cortes, golpes o proyección de partículas',
      possibleEffectsShort: '(Heridas, laceraciones, atrapamiento, trauma ocular)',
      hazardDescription: `Contacto con partes móviles de maquinaria, puntos de pellizco, herramientas de corte o potencia y proyección de partículas en las operaciones de ${cleanArea}${activityContextLabel}.`,
      possibleEffects: 'Heridas abiertas, cortes, atrapamiento de extremidades, contusiones y lesiones oculares.',
      worstConsequence: 'Amputación traumática de dedos/mano o trauma ocular severo.',
      nd: 6,
      ne: 3,
      nc: 60,
      sourceControl: 'Guardas de seguridad en partes móviles y paros de emergencia en maquinaria por verificar.',
      mediumControl: 'Demarcación amarilla de zonas operativas y pasillos de planta.',
      workerControl: 'Inducción operativa en manejo seguro de máquinas y uso de EPP.',
      legalReq: 'Resolución 2400 de 1979 Título VIII, Decreto 1072 de 2015 Art. 2.2.4.6.24.',
      engineeringMeasure: 'Instalación y verificación de guardas fijas/interlocks en maquinaria y paradas de emergencia tipo hongo.',
      adminMeasure: 'Inspección preoperacional de máquinas, procedimiento de bloqueo y etiquetado (LOTO) y estándares de trabajo seguro.',
      eppMeasure: 'Gafas de seguridad ANSI Z87.1, guantes de seguridad acordes a la tarea, calzado con puntera y protección auditiva.'
    };
  }

  // 4. ÁREA DE OPERACIONES Y LOGÍSTICA / LOGÍSTICA / BODEGA / ALMACÉN / DESPACHOS / DISTRIBUCIÓN / TRANSPORTE / INVENTARIOS
  if (/logistic|bodega|almacen|despach|distribuc|transporte|inventario|empaque|embalaje|abastecimient|carga|flota|mensajer/.test(normArea)) {
    if (variant === 'SECONDARY') {
      return {
        code,
        process: cleanArea,
        zone: `Vías de circulación / Zona de Cargue y Despacho (${cleanArea})`,
        activity: `Despacho, transporte, entrega de pedidos y desplazamientos logísticos en ${cleanArea}`,
        task: 'Cargue/descargue de vehículos, movilización en ruta de entrega y diligencias operativas',
        exposedRole: `Personal de ${cleanArea}, Conductores y Auxiliares de Despacho`,
        classification: 'CONDICIONES_SEGURIDAD',
        hazardTitle: 'Público y Seguridad Vial (Despachos y desplazamientos)',
        classificationLabel: 'Condiciones de seguridad',
        mainRisk: 'Accidente de tránsito en ruta o incidente en maniobra de cargue',
        possibleEffectsShort: '(Politraumatismos, contusiones, lesiones viales)',
        hazardDescription: `Exposición a accidentes de tránsito, maniobras en zona de cargue/descargue y riesgo público durante la distribución y entrega de mercancías o insumos de ${cleanArea}.`,
        possibleEffects: 'Contusiones, esguinces, fracturas, politraumatismos por siniestro vial y estrés agudo.',
        worstConsequence: 'Lesiones graves o fallecimiento por accidente de tránsito en misión.',
        nd: 2,
        ne: 3,
        nc: 60,
        sourceControl: 'Inspección preoperacional vehicular y mantenimiento preventivo.',
        mediumControl: 'Planificación de rutas de entrega y señalización en zona de cargue.',
        workerControl: 'Capacitación en seguridad vial, manejo defensivo y prevención de riesgo público.',
        legalReq: 'Ley 1503 de 2011, Resolución 40595 de 2022 (PESV), Decreto 1072 de 2015 Art. 2.2.4.6.15.',
        engineeringMeasure: 'Mantenimiento preventivo de vehículos de reparto, sensores de reversa y demarcación de bahías de carga.',
        adminMeasure: 'Verificación preoperacional diaria, control de velocidades y protocolo de seguridad en entregas.',
        eppMeasure: 'Calzado de seguridad antideslizante con puntera y chaleco reflectivo en zonas de cargue/vía.'
      };
    }
    return {
      code,
      process: cleanArea,
      zone: `${mainSiteName} - Bodega, Almacenamiento y Despachos (${cleanArea})`,
      activity: `Recepción de insumos, almacenamiento en estanterías, alistamiento, empaque y despacho en ${cleanArea}`,
      task: 'Levantamiento manual de cajas/insumos, transporte en carretilla/estibador y organización de mercancía',
      exposedRole: `Coordinadores y Auxiliares de ${cleanArea}`,
      classification: 'BIOMECANICO',
      hazardTitle: 'Biomecánico y Locativo (Manipulación de cargas y bodegaje)',
      classificationLabel: 'Biomecánico',
      mainRisk: 'Sobreesfuerzo lumbar, lesiones osteomusculares y caída de objetos',
      possibleEffectsShort: '(Lumbalgia aguda, esguinces, contusiones por caída de carga)',
      hazardDescription: `Manipulación manual de cargas (levantamiento, empuje y tracción de cajas, bobinas o paquetes), posturas forzadas y almacenamiento en estanterías en el área de ${cleanArea}.`,
      possibleEffects: 'Lumbalgia mecanopostural, desgarros musculares, hernias discales, esguinces y contusiones por caída de materiales mal apilados.',
      worstConsequence: 'Hernia discal lumbar o fractura por caída de carga desde estantería.',
      nd: 6,
      ne: 3,
      nc: 25,
      sourceControl: 'Uso de carretillas/estibadores hidráulicos y estanterías metálicas por verificar anclaje.',
      mediumControl: 'Demarcación de pasillos de bodega y límites de altura de apilamiento.',
      workerControl: 'Capacitación en levantamiento seguro de cargas (máx. 25 kg hombres / 12.5 kg mujeres).',
      legalReq: 'Resolución 2400 de 1979 Arts. 388-397, Decreto 1072 de 2015 Art. 2.2.4.6.24, GATISO DME.',
      engineeringMeasure: 'Anclaje estructural de estanterías a muro/piso, señalización de carga máxima por nivel y ayudas mecánicas.',
      adminMeasure: 'Programa de higiene postural y manejo de cargas, inspecciones locativas de bodega y orden y aseo (5S).',
      eppMeasure: 'Botas de seguridad con puntera reforzada y guantes de agarre antideslizante.'
    };
  }

  // 5. ÁREA DE DIRECCIÓN HSEQ / HSEQ / SST / SEGURIDAD Y SALUD / CALIDAD / AMBIENTAL / BRIGADA
  if (/hseq|sst|seguridad y salud|calidad|ambiental|prevencion|riesgos laborales|salud ocupacional|auditor|control interno/.test(normArea)) {
    if (variant === 'SECONDARY') {
      return {
        code,
        process: cleanArea,
        zone: `${mainSiteName} - Todas las instalaciones y entorno operativo`,
        activity: `Preparación y respuesta ante emergencias, simulacros y seguridad física coordinada por ${cleanArea}`,
        task: 'Atención de conatos de incendio, sismos, evacuación y primeros auxilios en las instalaciones',
        exposedRole: 'Todos los trabajadores, contratistas, visitantes y Brigada de Emergencias',
        classification: 'FENOMENOS_NATURALES',
        hazardTitle: 'Fenómenos naturales y emergencias (Sismo, incendio o vendaval)',
        classificationLabel: 'Fenómenos naturales',
        mainRisk: 'Sismo, conato de incendio o emergencia estructural',
        possibleEffectsShort: '(Traumatismos, atrapamiento, quemaduras, pánico)',
        hazardDescription: `Exposición a movimientos sísmicos, fallas estructurales o conatos de incendio en las instalaciones de la organización bajo vigilancia de ${cleanArea}.`,
        possibleEffects: 'Contusiones, fracturas, quemaduras, inhalación de humo y crisis de ansiedad durante evacuación.',
        worstConsequence: 'Lesiones graves múltiples o pérdida de vidas por emergencia estructural o incendio.',
        nd: 2,
        ne: 2,
        nc: 60,
        sourceControl: 'Aseguramiento de estanterías y mantenimiento de redes eléctricas.',
        mediumControl: 'Extintores multipropósito recargados, señalización de rutas de evacuación, alarma y botiquín.',
        workerControl: 'Brigada de emergencias conformada y ejecución de simulacro anual.',
        legalReq: 'Decreto 1072 de 2015 Art. 2.2.4.6.25, Ley 1523 de 2012, Resolución 2400 de 1979.',
        engineeringMeasure: 'Anclaje de elementos no estructurales, iluminación de emergencia y gabinetes/extintores señalizados.',
        adminMeasure: 'Plan de Prevención, Preparación y Respuesta ante Emergencias actualizado e inspecciones mensuales de extintores y botiquines.',
        eppMeasure: 'Dotación de brigada de emergencias (chaleco identificativo, guantes de nitrilo, pito, linterna y botiquín).'
      };
    }
    return {
      code,
      process: cleanArea,
      zone: `${mainSiteName} - Oficina y Recorridos Operativos de ${cleanArea}`,
      activity: `Coordinación del SG-SST/HSEQ, inspecciones de seguridad en áreas operativas, auditorías y gestión de emergencias`,
      task: 'Recorridos de inspección en planta/bodega, verificación de controles, capacitación e investigación de incidentes',
      exposedRole: `Líder / Coordinador y Profesionales de ${cleanArea}`,
      classification: 'PSICOSOCIAL',
      hazardTitle: 'Psicosocial y Locativo (Gestión de cumplimiento SST e inspecciones en planta)',
      classificationLabel: 'Psicosocial',
      mainRisk: 'Carga mental por responsabilidad legal y exposición en recorridos operativos',
      possibleEffectsShort: '(Estrés laboral, cefalea tensional, caídas a nivel en recorridos)',
      hazardDescription: `Demandas cuantitativas y de responsabilidad legal en la dirección de ${cleanArea}, atención de auditorías/emergencias y desplazamiento por áreas operativas durante inspecciones de seguridad.`,
      possibleEffects: 'Estrés ocupacional, fatiga mental, cefalea tensional y riesgo de tropiezos o caídas a nivel durante inspecciones en planta.',
      worstConsequence: 'Trastorno derivado del estrés laboral o lesión osteomuscular por caída en recorrido de inspección.',
      nd: 2,
      ne: 3,
      nc: 25,
      sourceControl: 'Planificación anual de trabajo SG-SST y distribución de responsabilidades por niveles.',
      mediumControl: 'Señalización de áreas operativas y canales de comunicación con la Alta Dirección y COPASST.',
      workerControl: 'Autocuidado, uso de EPP al ingresar a áreas operativas y batería de riesgo psicosocial.',
      legalReq: 'Resolución 2646 de 2008, Resolución 2764 de 2022, Decreto 1072 de 2015 Art. 2.2.4.6.8.',
      engineeringMeasure: 'Herramientas digitales de gestión SST y demarcación segura de pasillos de inspección en planta.',
      adminMeasure: 'Ejecución del programa de riesgo psicosocial, Comité de Convivencia Laboral y uso de EPP durante inspecciones.',
      eppMeasure: 'Calzado de seguridad, gafas y protección auditiva al realizar inspecciones en áreas de producción/operación.'
    };
  }

  // 6. ÁREA DE MANTENIMIENTO / INFRAESTRUCTURA / SERVICIOS GENERALES / ASEO
  if (/mantenimient|infraestruct|servicios generales|aseo|limpieza|locativ|electric|instalacion/.test(normArea)) {
    if (variant === 'SECONDARY') {
      return {
        code,
        process: cleanArea,
        zone: `${mainSiteName} - Áreas generales y cuartos de insumos (${cleanArea})`,
        activity: `Manipulación de productos de limpieza, desinfectantes, lubricantes o pinturas en ${cleanArea}`,
        task: 'Preparación de diluciones, limpieza de superficies, desengrase y mantenimiento locativo',
        exposedRole: `Técnicos y Auxiliares de ${cleanArea}`,
        classification: 'QUIMICO',
        hazardTitle: 'Químico (Insumos de aseo, desinfectantes y solventes de mantenimiento)',
        classificationLabel: 'Químico',
        mainRisk: 'Dermatitis de contacto e irritación de vías respiratorias/oculares',
        possibleEffectsShort: '(Dermatitis, irritación ocular, irritación nasal)',
        hazardDescription: `Contacto dérmico o inhalación de vapores por uso de hipoclorito, desengrasantes, solventes o pinturas en labores de ${cleanArea}.`,
        possibleEffects: 'Dermatitis irritativa, irritación de mucosas, ardor ocular y tos.',
        worstConsequence: 'Quemadura química dérmica/ocular o intoxicación por mezcla incompatible de químicos.',
        nd: 6,
        ne: 3,
        nc: 25,
        sourceControl: 'Envases rotulados según SGA y prohibición de mezclas incompatibles.',
        mediumControl: 'Ventilación de espacios cerrados durante aplicación de productos químicos.',
        workerControl: 'Consulta de FDS y uso obligatorio de guantes y gafas de protección.',
        legalReq: 'Decreto 1496 de 2018 (SGA), Resolución 773 de 2021, Ley 55 de 1993.',
        engineeringMeasure: 'Almacenamiento ventilado y dosificadores cerrados para químicos de aseo/mantenimiento.',
        adminMeasure: 'Inventario químico SGA, FDS de 16 secciones y matriz de compatibilidad.',
        eppMeasure: 'Guantes de caucho/nitrilo, gafas de seguridad y mascarilla según FDS.'
      };
    }
    return {
      code,
      process: cleanArea,
      zone: `${mainSiteName} - Cuartos técnicos, instalaciones y áreas de ${cleanArea}`,
      activity: `Mantenimiento preventivo y correctivo de instalaciones, redes eléctricas, equipos y orden/aseo`,
      task: 'Revisión de tableros eléctricos, reparaciones locativas, uso de herramientas y manipulación de insumos de limpieza',
      exposedRole: `Técnicos y Auxiliares de ${cleanArea}`,
      classification: 'CONDICIONES_SEGURIDAD',
      hazardTitle: 'Eléctrico y Locativo (Baja tensión, herramientas e instalaciones)',
      classificationLabel: 'Condiciones de seguridad',
      mainRisk: 'Contacto eléctrico, cortocircuito o caídas a nivel/alturas',
      possibleEffectsShort: '(Electrización, quemaduras, heridas, esguinces)',
      hazardDescription: `Contacto directo o indirecto con energía eléctrica de baja tensión, uso de herramientas manuales/eléctricas y trabajo sobre superficies húmedas o escaleras en labores de ${cleanArea}.`,
      possibleEffects: 'Choque eléctrico, quemaduras por arco o contacto, heridas en manos, resbalones y esguinces.',
      worstConsequence: 'Electrocución o fractura grave por caída durante labor de mantenimiento.',
      nd: 6,
      ne: 2,
      nc: 60,
      sourceControl: 'Tableros eléctricos con interruptores termomagnéticos y puesta a tierra.',
      mediumControl: 'Señalización de riesgo eléctrico y demarcación de área en mantenimiento.',
      workerControl: 'Aplicación de las 5 reglas de oro, bloqueo LOTO y uso de EPP dieléctrico.',
      legalReq: 'RETIE (Resolución 90708 de 2013), Resolución 5018 de 2019, Resolución 2400 de 1979.',
      engineeringMeasure: 'Canalización de cableado, tapas acrílicas de protección en tableros y puesta a tierra certificada.',
      adminMeasure: 'Procedimiento de bloqueo y etiquetado (LOTO), inspección de herramientas y permiso de trabajo.',
      eppMeasure: 'Guantes dieléctricos, botas dieléctricas con puntera y gafas de seguridad.'
    };
  }

  // 7. ÁREA COMERCIAL / VENTAS / MERCADEO / SERVICIO AL CLIENTE / ATENCIÓN AL USUARIO
  if (/comercial|venta|mercadeo|marketing|cliente|asesor|licitac|negoci/.test(normArea)) {
    return {
      code,
      process: cleanArea,
      zone: `${mainSiteName} - Área de ${cleanArea} y Visitas Externas`,
      activity: `Gestión comercial, atención a clientes, cotizaciones y visitas externas en ${cleanArea}`,
      task: 'Desplazamientos urbanos a clientes, atención presencial/telefónica y cumplimiento de metas comerciales',
      exposedRole: `Ejecutivos y Asesores de ${cleanArea}`,
      classification: 'CONDICIONES_SEGURIDAD',
      hazardTitle: 'Público y Tránsito en gestión comercial',
      classificationLabel: 'Condiciones de seguridad',
      mainRisk: 'Accidente vial en desplazamiento o evento de riesgo público',
      possibleEffectsShort: '(Lesiones por accidente vial, contusiones, estrés agudo)',
      hazardDescription: `Exposición a accidentes de tránsito como peatón, pasajero o conductor y situaciones de orden público durante visitas a clientes y gestión externa del área de ${cleanArea}.`,
      possibleEffects: 'Contusiones, esguinces, fracturas por incidente vial y trauma psicológico agudo por hurto o agresión.',
      worstConsequence: 'Lesiones graves por siniestro vial o agresión en vía pública.',
      nd: 2,
      ne: 3,
      nc: 60,
      sourceControl: 'Programación de visitas en horarios diurnos y zonas seguras.',
      mediumControl: 'Comunicación móvil permanente y directorio de emergencias.',
      workerControl: 'Capacitación en autocuidado, prevención de riesgo público y seguridad vial.',
      legalReq: 'Decreto 1072 de 2015 Art. 2.2.4.6.15, Ley 1503 de 2011.',
      engineeringMeasure: 'Sistemas de pago y facturación digital para evitar porte de efectivo.',
      adminMeasure: 'Protocolo de prevención de riesgo público y reporte de desplazamientos comerciales.',
      eppMeasure: 'Calzado seguro para desplazamiento y elementos de seguridad vial cuando aplique.'
    };
  }

  // 8. ÁREA ACADÉMICA / DOCENCIA / PEDAGÓGICA / COORDINACIÓN ESCOLAR
  if (/docenc|academ|pedagog|escolar|aula|profesor|preescolar|primaria|bachiller|rector|estudiant/.test(normArea)) {
    return {
      code,
      process: cleanArea,
      zone: `${mainSiteName} - Aulas y Espacios Académicos (${cleanArea})`,
      activity: `Formación académica, dirección de grupo y actividades pedagógicas en ${cleanArea}`,
      task: 'Proyección continua de la voz en clase, postura bípeda/sedente alternada y acompañamiento de estudiantes',
      exposedRole: `Docentes y Personal de ${cleanArea}`,
      classification: 'BIOMECANICO',
      hazardTitle: 'Biomecánico y Esfuerzo Vocal (Uso intensivo de la voz y postura en aula)',
      classificationLabel: 'Biomecánico / Físico',
      mainRisk: 'Disfonía ocupacional y fatiga osteomuscular',
      possibleEffectsShort: '(Disfonía, fatiga vocal, dolor dorsolumbar)',
      hazardDescription: `Uso prolongado de la voz en ambientes de aula, postura bípeda mantenida y demandas emocionales/pedagógicas en el área de ${cleanArea}.`,
      possibleEffects: 'Disfonía funcional, laringitis crónica, nódulos en cuerdas vocales, fatiga en miembros inferiores y lumbalgia.',
      worstConsequence: 'Patología crónica de la voz (disfonía ocupacional) con restricción o incapacidad laboral.',
      nd: 2,
      ne: 4,
      nc: 25,
      sourceControl: 'Acondicionamiento básico de aulas y pausas entre bloques de clase.',
      mediumControl: 'Ventilación e iluminación natural en salones de clase.',
      workerControl: 'Pausas de hidratación laríngea y técnica de higiene vocal.',
      legalReq: 'Decreto 1072 de 2015 Art. 2.2.4.6.15, Decreto 1477 de 2014 (Tabla de Enfermedades Laborales).',
      engineeringMeasure: 'Dotación de amplificadores portátiles de voz para salones amplios y sillas ergonómicas docentes.',
      adminMeasure: 'Programa de vigilancia epidemiológica de conservación de la voz e hidratación permanente.',
      eppMeasure: 'Amplificador de voz personal cuando la carga vocal o el tamaño del grupo lo requiera.'
    };
  }

  // 9. ÁREA ASISTENCIAL / SALUD / ENFERMERÍA / CONSULTORIO / LABORATORIO / ODONTOLOGÍA
  if (/salud|asistencial|enfermer|medic|odontolog|laboratorio|farmacia|clinic|terapia|paciente/.test(normArea)) {
    return {
      code,
      process: cleanArea,
      zone: `${mainSiteName} - Área Asistencial / ${cleanArea}`,
      activity: `Atención de usuarios/pacientes, procedimientos y manejo de residuos en ${cleanArea}`,
      task: 'Contacto con fluidos corporales, microorganismos, muestras o instrumental cortopunzante',
      exposedRole: `Personal Asistencial de ${cleanArea}`,
      classification: 'BIOLOGICO',
      hazardTitle: 'Biológico (Fluidos corporales, microorganismos y cortopunzantes)',
      classificationLabel: 'Biológico',
      mainRisk: 'Infecciones ocupacionales o accidente por punción',
      possibleEffectsShort: '(Enfermedades infecciosas, heridas por punción)',
      hazardDescription: `Exposición a virus, bacterias, hongos, aerosoles o fluidos biológicos durante las actividades de ${cleanArea}.`,
      possibleEffects: 'Infecciones respiratorias o dérmicas, accidentes de trabajo por riesgo biológico y reacciones alérgicas.',
      worstConsequence: 'Enfermedad infecciosa ocupacional severa por accidente biológico.',
      nd: 6,
      ne: 3,
      nc: 25,
      sourceControl: 'Guardianes de seguridad para cortopunzantes y segregación de residuos.',
      mediumControl: 'Protocolos de esterilización, desinfección y ventilación de áreas.',
      workerControl: 'Esquemas de vacunación completos (Hepatitis B, Tétanos) e higiene de manos.',
      legalReq: 'Decreto 1072 de 2015 Art. 2.2.4.6.24, Resolución 2184 de 2019, Manual de Bioseguridad MinSalud.',
      engineeringMeasure: 'Lavamanos de accionamiento no manual, dispensadores y contenedores biosanitarios.',
      adminMeasure: 'Protocolo de bioseguridad, ruta sanitaria y procedimiento de actuación ante accidente biológico.',
      eppMeasure: 'Guantes de nitrilo/látex, mascarilla quirúrgica o N95, gafas de protección y bata antifluidos.'
    };
  }

  // 10. ÁREA DE COCINA / ALIMENTOS / CAFETERÍA / RESTAURANTE / GASTRONOMÍA
  if (/cocina|aliment|restaurante|cafeteria|gastronom|panader|comedor/.test(normArea)) {
    return {
      code,
      process: cleanArea,
      zone: `${mainSiteName} - Zona de ${cleanArea}`,
      activity: `Preparación, cocción, porcionado y servicio de alimentos en ${cleanArea}`,
      task: 'Manejo de estufas/hornos, recipientes calientes, cuchillos y pisos húmedos',
      exposedRole: `Personal de ${cleanArea}`,
      classification: 'CONDICIONES_SEGURIDAD',
      hazardTitle: 'Mecánico y Térmico (Utensilios de corte y superficies calientes)',
      classificationLabel: 'Condiciones de seguridad / Físico',
      mainRisk: 'Cortes en manos, quemaduras térmicas y resbalones',
      possibleEffectsShort: '(Heridas cortantes, quemaduras de 1° y 2° grado)',
      hazardDescription: `Manipulación de cuchillos, equipos de corte, contacto con superficies o líquidos a alta temperatura y tránsito por pisos húmedos en ${cleanArea}.`,
      possibleEffects: 'Heridas cortantes en dedos y manos, quemaduras térmicas por vapor/aceite y caídas a nivel.',
      worstConsequence: 'Quemadura extensa de segundo/tercer grado o herida profunda en miembro superior.',
      nd: 6,
      ne: 3,
      nc: 25,
      sourceControl: 'Mantenimiento de equipos de cocción y mangos aislantes.',
      mediumControl: 'Campanas de extracción de vapores y pisos con rejilla/antideslizante.',
      workerControl: 'Capacitación en manipulación segura de alimentos, corte y prevención de quemaduras.',
      legalReq: 'Resolución 2400 de 1979, Resolución 2674 de 2013, Decreto 1072 de 2015.',
      engineeringMeasure: 'Guardas en equipos de corte/procesamiento y sistemas de extracción térmica.',
      adminMeasure: 'Estándar de orden y secado inmediato de pisos e inspección de redes de gas.',
      eppMeasure: 'Guante de malla anticorte para porcionado, guantes térmicos, delantal impermeable y calzado antideslizante cerrado.'
    };
  }

  // 11. ÁREA ADMINISTRATIVA / FINANCIERA / CONTABILIDAD / GERENCIA / TALENTO HUMANO / RECURSOS HUMANOS / RECEPCIÓN
  if (/administrat|financier|contab|gerenc|direcc|talento|recursos humanos|rrhh|nomina|cartera|recepcion|secretar|juridic|compras|archivo|oficina/.test(normArea)) {
    if (variant === 'SECONDARY') {
      return {
        code,
        process: cleanArea,
        zone: `${mainSiteName} - Oficinas y Puestos de ${cleanArea}`,
        activity: `Conexión de equipos de cómputo, impresoras de oficina y tránsito en instalaciones de ${cleanArea}`,
        task: 'Uso diario de instalaciones eléctricas de baja tensión y desplazamiento por pasillos/escaleras',
        exposedRole: `Personal de ${cleanArea} y Visitantes`,
        classification: 'CONDICIONES_SEGURIDAD',
        hazardTitle: 'Locativo y Eléctrico (Superficies de tránsito y conexiones en oficina)',
        classificationLabel: 'Condiciones de seguridad',
        mainRisk: 'Caídas al mismo o distinto nivel y sobrecarga eléctrica',
        possibleEffectsShort: '(Esguinces, contusiones, cortocircuito)',
        hazardDescription: `Tránsito por pisos, escaleras y áreas de archivo, así como uso de tomacorrientes y equipos electrónicos en el área de ${cleanArea}.`,
        possibleEffects: 'Tropiezos, resbalones, esguinces de tobillo, contusiones y riesgo de conato por sobrecarga de multitomas.',
        worstConsequence: 'Fractura por caída en escaleras o choque eléctrico en baja tensión.',
        nd: 2,
        ne: 3,
        nc: 25,
        sourceControl: 'Canalización de cables en puestos de trabajo y pasamanos en escaleras.',
        mediumControl: 'Señalización preventiva de piso húmedo e iluminación de áreas comunes.',
        workerControl: 'Campañas de orden y aseo (5S), no sobrecargar tomas y desplazamiento seguro.',
        legalReq: 'Resolución 2400 de 1979 Título II, RETIE (Resolución 90708 de 2013), Decreto 1072 de 2015.',
        engineeringMeasure: 'Cintas antideslizantes en escaleras, organización de cableado en escritorios y anclaje de archivadores.',
        adminMeasure: 'Inspecciones locativas periódicas y programa de orden y aseo en oficinas.',
        eppMeasure: 'Calzado cerrado con suela antideslizante.'
      };
    }
    return {
      code,
      process: cleanArea,
      zone: `${mainSiteName} - Oficinas de ${cleanArea}`,
      activity: `Gestión administrativa, facturación, control documental y atención en ${cleanArea}`,
      task: 'Trabajo prolongado en escritorio, digitación y uso de pantallas de visualización de datos (PVD)',
      exposedRole: `Personal de ${cleanArea}`,
      classification: 'BIOMECANICO',
      hazardTitle: 'Biomecánico (Postura sedente prolongada y digitación en PVD)',
      classificationLabel: 'Biomecánico',
      mainRisk: 'Desórdenes musculoesqueléticos (DME) y fatiga visual',
      possibleEffectsShort: '(Cervicalgia, lumbalgia, síndrome de túnel carpiano)',
      hazardDescription: `Postura sedente prolongada y movimientos repetitivos de miembros superiores por uso continuo de computador y teclado en las labores del área ${cleanArea}${activityContextLabel}.`,
      possibleEffects: 'Desórdenes musculoesqueléticos (DME), síndrome del túnel carpiano, cervicalgia, lumbalgia mecánica y fatiga visual.',
      worstConsequence: 'Hernia discal o síndrome del túnel carpiano con incapacidad laboral temporal.',
      nd: 2,
      ne: 3,
      nc: 25,
      sourceControl: 'Verificación de mobiliario de oficina y sillas ergonómicas por profesional SST.',
      mediumControl: 'Iluminación general adecuada en puestos de trabajo administrativos.',
      workerControl: 'Pausas activas diarias y capacitación en higiene postural.',
      legalReq: 'Resolución 2400 de 1979, Decreto 1072 de 2015 Art. 2.2.4.6.15, GATISO DME.',
      engineeringMeasure: 'Adecuación ergonómica de puestos de trabajo (sillas graduables, apoyapiés y elevadores de pantalla).',
      adminMeasure: 'Programa de pausas activas diarias, inspecciones ergonómicas y capacitación en higiene postural.',
      eppMeasure: 'No aplica para labor administrativa de oficina.'
    };
  }

  // 12. ÁREA OPERATIVA GENERAL O PERSONALIZADA: adapta el riesgo a la Actividad Económica de la organización
  if (/construcc|obra|ingenier|civil|montaje|instalacion/.test(`${normArea} ${normActivity}`)) {
    return {
      code,
      process: cleanArea,
      zone: `${mainSiteName} - Frente Operativo de ${cleanArea}`,
      activity: `Ejecución técnica y operativa en ${cleanArea}${activityContextLabel}`,
      task: 'Manejo de herramientas, equipos, estructuras y desplazamiento en frente de trabajo',
      exposedRole: `Personal Operativo y Técnico de ${cleanArea}`,
      classification: 'CONDICIONES_SEGURIDAD',
      hazardTitle: 'Mecánico y Locativo (Operación de herramientas y condiciones de área)',
      classificationLabel: 'Condiciones de seguridad',
      mainRisk: 'Golpes, cortes, caídas y atrapamiento',
      possibleEffectsShort: '(Heridas, contusiones, esguinces, fracturas)',
      hazardDescription: `Operación de herramientas manuales o eléctricas, manipulación de materiales y tránsito por superficies de trabajo en el área de ${cleanArea}${activityContextLabel}.`,
      possibleEffects: 'Heridas, contusiones, atrapamientos, proyección de partículas y caídas a nivel o distinto nivel.',
      worstConsequence: 'Fractura severa, amputación traumática o trauma craneoencefálico.',
      nd: 6,
      ne: 3,
      nc: 60,
      sourceControl: 'Inspección preoperacional de herramientas y equipos.',
      mediumControl: 'Señalización y demarcación del área operativa.',
      workerControl: 'Capacitación técnica y uso permanente de EPP certificados.',
      legalReq: 'Resolución 2400 de 1979, Resolución 4272 de 2021, Decreto 1072 de 2015 Art. 2.2.4.6.24.',
      engineeringMeasure: 'Guardas de seguridad en equipos y sistemas de acceso certificados.',
      adminMeasure: 'Estándares de trabajo seguro, permisos de trabajo e inspecciones preoperacionales.',
      eppMeasure: 'Casco de seguridad, gafas ANSI Z87.1, guantes de seguridad y botas con puntera.'
    };
  }

  // Fallback contextualizado para cualquier otra área definida por la organización
  if (variant === 'SECONDARY') {
    return {
      code,
      process: cleanArea,
      zone: `${mainSiteName} - Instalaciones de ${cleanArea}`,
      activity: `Tránsito interno, uso de equipos eléctricos y condiciones locativas en ${cleanArea}`,
      task: `Desplazamientos en pasillos/escaleras y conexión de equipos eléctricos en ${cleanArea}`,
      exposedRole: `Trabajadores del área de ${cleanArea}`,
      classification: 'CONDICIONES_SEGURIDAD',
      hazardTitle: 'Locativo y Eléctrico (Superficies de tránsito y equipos en área)',
      classificationLabel: 'Condiciones de seguridad',
      mainRisk: 'Caídas al mismo nivel y contacto eléctrico en baja tensión',
      possibleEffectsShort: '(Esguinces, contusiones, cortocircuito)',
      hazardDescription: `Condiciones de pisos, orden y aseo, almacenamiento y conexiones eléctricas durante las labores del área de ${cleanArea}${activityContextLabel}.`,
      possibleEffects: 'Resbalones, tropiezos, esguinces, contusiones y choques eléctricos menores.',
      worstConsequence: 'Fractura por caída o conato de incendio por falla eléctrica.',
      nd: 2,
      ne: 3,
      nc: 25,
      sourceControl: 'Mantenimiento de pisos, canalización de cables y tableros eléctricos protegidos.',
      mediumControl: 'Señalización preventiva, iluminación adecuada y orden y aseo (5S).',
      workerControl: 'Inspecciones locativas periódicas y reporte inmediato de condiciones inseguras.',
      legalReq: 'Resolución 2400 de 1979, RETIE (Res. 90708 de 2013), Decreto 1072 de 2015.',
      engineeringMeasure: 'Cintas antideslizantes, organización de cableado y señalización de seguridad.',
      adminMeasure: 'Programa de inspecciones locativas periódicas y mantenimiento preventivo.',
      eppMeasure: 'Calzado cerrado con suela antideslizante acorde a la labor.'
    };
  }
  return {
    code,
    process: cleanArea,
    zone: `${mainSiteName} - Área de ${cleanArea}`,
    activity: `Ejecución de actividades operativas y de gestión en ${cleanArea}${rawActivity ? ` (${rawActivity.slice(0, 50)})` : ''}`,
    task: `Desarrollo de funciones propias del área de ${cleanArea}, uso de equipos y desplazamientos internos`,
    exposedRole: `Trabajadores del área de ${cleanArea}`,
    classification: 'BIOMECANICO',
    hazardTitle: 'Biomecánico y Condiciones de la Tarea (Posturas y carga operativa)',
    classificationLabel: 'Biomecánico',
    mainRisk: 'Fatiga osteomuscular y sobreesfuerzo postural',
    possibleEffectsShort: '(Dolor dorsolumbar, espasmos musculares, fatiga)',
    hazardDescription: `Posturas mantenidas, movimientos repetitivos y desplazamientos operativos durante el desarrollo de las actividades del área de ${cleanArea}${activityContextLabel}.`,
    possibleEffects: 'Espasmos musculares, dolor dorsolumbar, cervicalgia, tendinitis y fatiga física.',
    worstConsequence: 'Lesión osteomuscular con incapacidad laboral temporal.',
    nd: 2,
    ne: 3,
    nc: 25,
    sourceControl: 'Adecuación de estaciones de trabajo y herramientas del área.',
    mediumControl: 'Condiciones de iluminación, ventilación y orden en el puesto de trabajo.',
    workerControl: 'Pausas activas, alternancia postural e inducción SST.',
    legalReq: 'Decreto 1072 de 2015 Art. 2.2.4.6.15, Resolución 2400 de 1979, GATISO DME.',
    engineeringMeasure: 'Adecuación ergonómica de puestos y elementos de trabajo en el área.',
    adminMeasure: 'Programa de pausas activas, capacitación en higiene postural e inspecciones periódicas.',
    eppMeasure: 'Elementos de protección personal acordes a la labor específica del área.'
  };
}

export interface IpevrConfigurationMissingField {
  key: 'ciiu' | 'riskLevel' | 'economicActivity' | 'sites' | 'areas';
  label: string;
  detail: string;
}

export interface IpevrConfigurationValidation {
  isComplete: boolean;
  missingFields: IpevrConfigurationMissingField[];
  summary: {
    ciiuCode: string;
    economicActivity: string;
    riskLevelArl: number | null;
    sitesCount: number;
    siteNames: string[];
    areasCount: number;
    areaNames: string[];
  };
}

/**
 * Valida que la configuración de la organización esté completa antes de sugerir
 * peligros y riesgos en la Matriz IPEVR (GTC 45):
 * Código CIIU, Nivel de Riesgo ARL, Actividad Económica, Sedes y Áreas/Departamentos.
 */
export function validateIpevrConfigurationReadiness(
  org?: {
    ciiu?: string;
    economicActivity?: string;
    riskLevelArl?: number;
    sites?: Array<{ name?: string; nombre?: string }>;
    areas?: string[];
  } | null,
  char?: any
): IpevrConfigurationValidation {
  const rawCiiu = (org?.ciiu || char?.identification?.codigoCiiu || '').trim();
  const ciiuCode = rawCiiu.split(' - ')[0].trim();

  const economicActivity = (
    (org?.economicActivity || '').trim() ||
    (rawCiiu.includes(' - ') ? rawCiiu.split(' - ').slice(1).join(' - ').trim() : '') ||
    (char?.identification?.actividadEconomicaPrincipal || '').trim()
  );

  const rawRisk = org?.riskLevelArl ?? char?.identification?.claseRiesgoArl ?? char?.sst?.claseRiesgoArl;
  const parsedRisk = typeof rawRisk === 'string'
    ? (rawRisk === 'I' ? 1 : rawRisk === 'II' ? 2 : rawRisk === 'III' ? 3 : rawRisk === 'IV' ? 4 : rawRisk === 'V' ? 5 : Number(rawRisk))
    : Number(rawRisk);
  const riskLevelArl = Number.isFinite(parsedRisk) && parsedRisk >= 1 && parsedRisk <= 5 ? parsedRisk : null;

  const rawSites = (org?.sites && org.sites.length > 0 ? org.sites : char?.sites) || [];
  const siteNames: string[] = rawSites
    .map((s: any) => (s?.name || s?.nombre || '').trim())
    .filter(Boolean);

  const areaNames: string[] = (org?.areas || [])
    .map(a => (a || '').trim())
    .filter(Boolean);

  const missingFields: IpevrConfigurationMissingField[] = [];
  if (!ciiuCode) {
    missingFields.push({
      key: 'ciiu',
      label: 'Código CIIU',
      detail: 'Registre el código CIIU de la actividad económica principal.'
    });
  }
  if (!riskLevelArl) {
    missingFields.push({
      key: 'riskLevel',
      label: 'Nivel de riesgo (ARL)',
      detail: 'Defina la clase de riesgo ARL (I a V / 1 a 5) de la organización.'
    });
  }
  if (!economicActivity) {
    missingFields.push({
      key: 'economicActivity',
      label: 'Actividad económica',
      detail: 'Especifique la actividad económica principal de la empresa.'
    });
  }
  if (siteNames.length === 0) {
    missingFields.push({
      key: 'sites',
      label: 'Sedes',
      detail: 'Configure al menos una sede o centro de trabajo.'
    });
  }
  if (areaNames.length === 0) {
    missingFields.push({
      key: 'areas',
      label: 'Áreas y/o departamentos',
      detail: 'Registre las áreas o departamentos de la empresa para asociar los peligros.'
    });
  }

  return {
    isComplete: missingFields.length === 0,
    missingFields,
    summary: {
      ciiuCode,
      economicActivity,
      riskLevelArl,
      sitesCount: siteNames.length,
      siteNames,
      areasCount: areaNames.length,
      areaNames
    }
  };
}

/**
 * Genera los peligros sugeridos en la Matriz IPEVR (GTC 45) garantizando que:
 * 1. La configuración previa esté validada (CIIU, nivel de riesgo, actividad económica, sedes y áreas/departamentos).
 * 2. Los procesos coincidan EXACTAMENTE con las Áreas y Departamentos definidos por la organización.
 * 3. Se sugieran todos los riesgos pertinentes (sin limitarse a 8: 10, 15 o más según condiciones) para que el profesional SST valide cuáles deja o retira.
 */
export function generateSuggestedHazardsForCharacterization(
  char?: any,
  orgProcesses?: Process[] | null,
  definedAreas?: string[] | null,
  orgContext?: {
    economicActivity?: string;
    ciiu?: string;
    name?: string;
    employeeCount?: number;
    contractorCount?: number;
    mainSiteName?: string;
    riskLevelArl?: number;
    sites?: Array<{ name?: string; nombre?: string; city?: string }>;
  }
): Gtc45HazardItem[] {
  // 1. Validar que la configuración requerida esté completa antes de sugerir peligros
  const validation = validateIpevrConfigurationReadiness(
    {
      ciiu: orgContext?.ciiu,
      economicActivity: orgContext?.economicActivity,
      riskLevelArl: orgContext?.riskLevelArl,
      sites: orgContext?.sites || (orgContext?.mainSiteName ? [{ name: orgContext.mainSiteName }] : undefined),
      areas: definedAreas || undefined
    },
    char
  );

  if (!validation.isComplete) {
    return [];
  }

  const cleanDefinedAreas = validation.summary.areaNames;
  const processes = buildSuggestedProcessesFromCharacterization(char, orgProcesses, cleanDefinedAreas);

  // Lista maestra de nombres de áreas/procesos que DEBEN usarse en la columna "Proceso" de la Matriz de Riesgos
  const targetAreaNames: string[] =
    cleanDefinedAreas.length > 0
      ? cleanDefinedAreas
      : processes.map(p => p.name).filter(Boolean);

  const ciiuCode = validation.summary.ciiuCode;
  let activityName = validation.summary.economicActivity || 'Operación empresarial';
  const riskLevelArl = validation.summary.riskLevelArl || 1;
  const siteNames = validation.summary.siteNames;
  const mainSiteName = siteNames[0] || orgContext?.mainSiteName || 'Sede Principal';

  // Si las áreas incluyen Impresión, Producción y Diseño pero la actividad económica quedó con un texto antiguo no relacionado (ej. "Educación básica primaria"),
  // evitamos inyectar ese texto discordante en áreas industriales/gráficas
  const joinedAreasNorm = normalizeAreaText(targetAreaNames.join(' '));
  const normAct = normalizeAreaText(activityName);
  if (
    /impresion|producc|diseno/.test(joinedAreasNorm) &&
    /educac|primaria|preescolar|colegi/.test(normAct) &&
    !/docenc|academ|aula|escolar/.test(joinedAreasNorm)
  ) {
    activityName = 'Diseño, Impresión, Producción y Operaciones';
  }

  const sector = char?.identification?.sectorEconomico || 'SERVICIOS';
  const totalWorkers = Math.max(1, orgContext?.employeeCount || char?.size?.totalTrabajadores || 1);
  const directWorkers = Math.max(1, orgContext?.employeeCount || char?.size?.trabajadoresDirectos || totalWorkers);
  const contractors = Math.max(0, orgContext?.contractorCount ?? char?.size?.contratistas ?? 0);
  const todayIso = new Date().toISOString().substring(0, 10);
  const nextYearIso = `${new Date().getFullYear() + 1}-${todayIso.substring(5, 10)}`;

  const seeds: AreaHazardSeed[] = [];
  const seenKeys = new Set<string>();

  const pushSeedIfUnique = (seed: AreaHazardSeed) => {
    const key = `${normalizeAreaText(seed.process)}::${seed.classification}::${normalizeAreaText(seed.hazardTitle)}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      seeds.push(seed);
    }
  };

  const findBestArea = (pattern: RegExp, fallbackIdx = 0): string => {
    const found = targetAreaNames.find(a => pattern.test(normalizeAreaText(a)));
    return found || targetAreaNames[fallbackIdx % targetAreaNames.length] || 'Administrativo';
  };

  // 2. Generar peligro PRIMARY y SECONDARY específico para CADA Área/Departamento definido por la organización
  // (Sin límite artificial de 8: si hay múltiples áreas y condiciones, se sugieren todas las pertinentes)
  targetAreaNames.forEach((areaName, idx) => {
    const siteForArea = siteNames[idx % siteNames.length] || mainSiteName;
    pushSeedIfUnique(
      buildAreaSpecificHazardSeed(areaName, seeds.length, {
        economicActivity: activityName,
        ciiuCode,
        sector,
        mainSiteName: siteForArea,
        variant: 'PRIMARY'
      })
    );

    const secondarySeed = buildAreaSpecificHazardSeed(areaName, seeds.length, {
      economicActivity: activityName,
      ciiuCode,
      sector,
      mainSiteName: siteForArea,
      variant: 'SECONDARY'
    });
    pushSeedIfUnique(secondarySeed);
  });

  // 3. Riesgos transversales obligatorios y condicionados por CIIU, Nivel de Riesgo ARL, Actividad Económica y Sedes
  const hseqOrAdminArea = findBestArea(/hseq|sst|seguridad|administrat|gerenc|direcc/, 0);
  const adminArea = findBestArea(/administrat|financier|contab|talento|rrhh|gerenc|direcc/, 0);
  const opOrMaintArea = findBestArea(/mantenimient|producc|operacion|planta|logistic|bodega/, 0);

  // 3A. Emergencias / Fenómenos Naturales (Decreto 1072 Art. 2.2.4.6.25 - obligatorio en toda empresa)
  if (!seeds.some(s => s.classification === 'FENOMENOS_NATURALES')) {
    pushSeedIfUnique(
      buildAreaSpecificHazardSeed(hseqOrAdminArea, seeds.length, {
        economicActivity: activityName,
        ciiuCode,
        sector,
        mainSiteName,
        variant: 'SECONDARY'
      })
    );
  }

  // 3B. Riesgo Psicosocial (Resolución 2764 de 2022 - obligatorio en toda organización)
  if (!seeds.some(s => s.classification === 'PSICOSOCIAL')) {
    pushSeedIfUnique({
      code: `PEL-${String(seeds.length + 1).padStart(3, '0')}`,
      process: adminArea,
      zone: `${mainSiteName} - Todas las áreas (${adminArea})`,
      activity: `Gestión del clima laboral, carga mental, ritmo de trabajo y relaciones interpersonales (${activityName})`,
      task: 'Cumplimiento de metas, atención de requerimientos y jornadas laborales',
      exposedRole: 'Todos los trabajadores de la organización',
      classification: 'PSICOSOCIAL',
      hazardTitle: 'Psicosocial (Gestión organizacional, carga mental y demandas de la tarea)',
      classificationLabel: 'Psicosocial',
      mainRisk: 'Estrés laboral, síndrome de burnout y fatiga mental',
      possibleEffectsShort: '(Estrés ocupacional, cefalea tensional, trastornos del sueño)',
      hazardDescription: `Exposición a demandas cuantitativas, carga mental, jornadas y condiciones de la tarea asociadas a ${activityName} (CIIU ${ciiuCode}, Riesgo ARL ${riskLevelArl}).`,
      possibleEffects: 'Estrés ocupacional, fatiga mental, cefalea tensional, ansiedad y alteraciones del sueño.',
      worstConsequence: 'Patología derivada del estrés laboral o afectación psicosocial crónica.',
      nd: riskLevelArl >= 4 ? 6 : 2,
      ne: 3,
      nc: 25,
      sourceControl: 'Definición de roles, manuales de funciones y planificación de cargas de trabajo.',
      mediumControl: 'Canales de comunicación interna y Comité de Convivencia Laboral activo.',
      workerControl: 'Aplicación de Batería de Riesgo Psicosocial y pausas de recuperación.',
      legalReq: 'Resolución 2646 de 2008, Resolución 2764 de 2022, Decreto 1072 de 2015.',
      engineeringMeasure: 'Herramientas de gestión y distribución equilibrada de cargas operativas.',
      adminMeasure: 'Programa de vigilancia epidemiológica de riesgo psicosocial y actividades de bienestar.',
      eppMeasure: 'No aplica EPP; intervención organizacional y psicosocial.'
    });
  }

  // 3C. Riesgo Biológico general / Pandemia / Condiciones sanitarias (en toda empresa con personal presencial o múltiples sedes)
  if (!seeds.some(s => s.classification === 'BIOLOGICO')) {
    pushSeedIfUnique({
      code: `PEL-${String(seeds.length + 1).padStart(3, '0')}`,
      process: hseqOrAdminArea,
      zone: `${mainSiteName} - Áreas comunes y puestos de trabajo`,
      activity: `Interacción presencial de personal, atención de público y uso de áreas comunes en ${activityName}`,
      task: 'Contacto interpersonal, manipulación de superficies compartidas e instalaciones sanitarias',
      exposedRole: 'Trabajadores presenciales, contratistas y visitantes',
      classification: 'BIOLOGICO',
      hazardTitle: 'Biológico (Microorganismos, virus y bacterias en ambientes laborales)',
      classificationLabel: 'Biológico',
      mainRisk: 'Infecciones respiratorias o gastrointestinales de origen común/laboral',
      possibleEffectsShort: '(Infecciones respiratorias, ausentismo, alergias)',
      hazardDescription: `Exposición a agentes biológicos (virus, bacterias, hongos) en ambientes cerrados, atención de usuarios o instalaciones sanitarias de ${siteNames.join(', ')}.`,
      possibleEffects: 'Infecciones respiratorias agudas, reacciones alérgicas y malestar general.',
      worstConsequence: 'Brotes infecciosos laborales con incapacidad temporal colectiva.',
      nd: 2,
      ne: 3,
      nc: 10,
      sourceControl: 'Limpieza y desinfección periódica de áreas comunes y sistemas de ventilación.',
      mediumControl: 'Estaciones de lavado de manos y suministro permanente de agua potable y jabón.',
      workerControl: 'Protocolo de etiqueta respiratoria, higiene de manos y reporte de síntomas.',
      legalReq: 'Resolución 2400 de 1979, Decreto 1072 de 2015 Art. 2.2.4.6.24.',
      engineeringMeasure: 'Ventilación natural o mecánica adecuada en oficinas y áreas operativas.',
      adminMeasure: 'Programa de orden, aseo y desinfección periódica de instalaciones.',
      eppMeasure: 'Tapabocas y guantes desechables cuando se presenten síntomas o labores de limpieza.'
    });
  }

  // 3D. Riesgo Químico por actividad, CIIU, Nivel de riesgo o manejo de insumos químicos/aseo
  const hasChemicalContext =
    /quimic|impres|litograf|pintur|solvent|manufactur|laborat|salud|aseo|limpiez|agric|agro|construcc|plasti|metal/.test(normAct) ||
    char?.operational?.manejaQuimicos ||
    riskLevelArl >= 3;
  if (hasChemicalContext && !seeds.some(s => s.classification === 'QUIMICO')) {
    pushSeedIfUnique({
      code: `PEL-${String(seeds.length + 1).padStart(3, '0')}`,
      process: opOrMaintArea,
      zone: `${mainSiteName} - Almacenamiento y uso de insumos (${opOrMaintArea})`,
      activity: `Manipulación y almacenamiento de sustancias químicas, insumos de proceso o productos de limpieza`,
      task: 'Trasvase, dosificación, aplicación y almacenamiento de productos químicos',
      exposedRole: `Personal de ${opOrMaintArea} y Servicios Generales`,
      classification: 'QUIMICO',
      hazardTitle: 'Químico (Sustancias, vapores, material particulado o productos de aseo)',
      classificationLabel: 'Químico',
      mainRisk: 'Irritación de vías respiratorias, quemadura química o dermatitis',
      possibleEffectsShort: '(Dermatitis de contacto, irritación ocular/respiratoria)',
      hazardDescription: `Manipulación de sustancias químicas o material particulado asociado a ${activityName} (CIIU ${ciiuCode}).`,
      possibleEffects: 'Dermatitis de contacto, irritación ocular, cefalea e irritación respiratoria.',
      worstConsequence: 'Intoxicación aguda o quemadura química severa por contacto/inhalación.',
      nd: riskLevelArl >= 4 ? 6 : 2,
      ne: 3,
      nc: 25,
      sourceControl: 'Envases originales debidamente rotulados bajo Sistema Globalmente Armonizado (SGA).',
      mediumControl: 'Ventilación adecuada y matriz de compatibilidad química en almacenamiento.',
      workerControl: 'Capacitación en lectura de FDS (16 secciones) y prohibición de reenvase sin rótulo.',
      legalReq: 'Decreto 1496 de 2018 (SGA), Resolución 773 de 2021, Ley 55 de 1993.',
      engineeringMeasure: 'Dique de contención / bandeja antiderrames y ventilación en cuarto de insumos.',
      adminMeasure: 'Inventario químico actualizado, FDS disponibles en sitio y kit antiderrames.',
      eppMeasure: 'Guantes de nitrilo, gafas de seguridad y protección respiratoria según FDS.'
    });
  }

  // 3E. Riesgo Público y Seguridad Vial cuando hay Nivel de Riesgo >= 3, vehículos, múltiples sedes o actividad comercial/logística
  const hasMobilityOrMultiSite =
    siteNames.length > 1 ||
    riskLevelArl >= 3 ||
    !!char?.operational?.tieneVehiculos ||
    /transporte|logistic|mensaj|comercial|venta|domicil|construcc|servicio/.test(normAct);
  if (hasMobilityOrMultiSite && !seeds.some(s => /vial|transito|publico/i.test(s.hazardTitle))) {
    const mobilityArea = findBestArea(/logistic|comercial|transporte|despach|operacion|administrat/, 0);
    pushSeedIfUnique({
      code: `PEL-${String(seeds.length + 1).padStart(3, '0')}`,
      process: mobilityArea,
      zone: siteNames.length > 1 ? `Desplazamientos entre sedes (${siteNames.join(' - ')}) y vía pública` : `Vías externas y entorno de ${mainSiteName}`,
      activity: `Desplazamientos laborales, diligencias externas${siteNames.length > 1 ? ' y traslados entre sedes' : ''}`,
      task: 'Movilización como peatón, pasajero o conductor en misión laboral',
      exposedRole: `Personal operativo, comercial y administrativo en desplazamiento`,
      classification: 'CONDICIONES_SEGURIDAD',
      hazardTitle: 'Seguridad Vial y Riesgo Público (Desplazamientos en misión)',
      classificationLabel: 'Condiciones de seguridad',
      mainRisk: 'Accidente de tránsito o evento de seguridad pública en vía',
      possibleEffectsShort: '(Politraumatismos, fracturas, estrés postraumático)',
      hazardDescription: `Exposición a siniestros viales y riesgo público durante traslados externos${siteNames.length > 1 ? ` entre las sedes (${siteNames.join(', ')})` : ''} para ${activityName}.`,
      possibleEffects: 'Contusiones, esguinces, fracturas, politraumatismos y afectación emocional por hurto.',
      worstConsequence: 'Lesión grave o fatalidad por accidente de tránsito en misión.',
      nd: riskLevelArl >= 4 ? 6 : 2,
      ne: 3,
      nc: 60,
      sourceControl: 'Política de seguridad vial y programación de rutas seguras.',
      mediumControl: 'Comunicación constante y verificación documental de vehículos.',
      workerControl: 'Capacitación en manejo defensivo, peatón seguro y prevención de riesgo público.',
      legalReq: 'Ley 1503 de 2011, Resolución 40595 de 2022 (PESV), Decreto 1072 de 2015.',
      engineeringMeasure: 'Mantenimiento preventivo vehicular y dispositivos de seguridad activa/pasiva.',
      adminMeasure: 'Inspección preoperacional de vehículos y protocolo de reporte de desplazamientos.',
      eppMeasure: 'Calzado seguro para desplazamiento y elementos reflectivos cuando aplique.'
    });
  }

  // 3F. Cobertura explícita de sedes adicionales si la empresa tiene más de 1 sede configurada
  if (siteNames.length > 1) {
    siteNames.slice(1).forEach((extraSite, siteIdx) => {
      const targetArea = targetAreaNames[siteIdx % targetAreaNames.length] || hseqOrAdminArea;
      pushSeedIfUnique({
        code: `PEL-${String(seeds.length + 1).padStart(3, '0')}`,
        process: targetArea,
        zone: `${extraSite} - Instalaciones y áreas de trabajo`,
        activity: `Operación diaria y condiciones locativas/eléctricas en ${extraSite}`,
        task: `Tránsito interno, uso de equipos eléctricos y preparación ante emergencias en ${extraSite}`,
        exposedRole: `Trabajadores y visitantes de ${extraSite}`,
        classification: 'CONDICIONES_SEGURIDAD',
        hazardTitle: `Locativo y Eléctrico en sede (${extraSite})`,
        classificationLabel: 'Condiciones de seguridad',
        mainRisk: 'Caídas al mismo/distinto nivel, contacto eléctrico o emergencia locativa',
        possibleEffectsShort: '(Esguinces, contusiones, cortocircuito)',
        hazardDescription: `Condiciones de pisos, escaleras, señalización, redes eléctricas de baja tensión y rutas de evacuación en la sede ${extraSite}.`,
        possibleEffects: 'Resbalones, tropiezos, esguinces, contusiones y riesgo eléctrico menor.',
        worstConsequence: 'Fractura por caída en escaleras o conato de incendio eléctrico.',
        nd: 2,
        ne: 3,
        nc: 25,
        sourceControl: 'Mantenimiento locativo, cintas antideslizantes y tableros eléctricos señalizados.',
        mediumControl: 'Extintores vigentes, botiquín y rutas de evacuación demarcadas en la sede.',
        workerControl: 'Inspecciones locativas periódicas y cumplimiento de normas de orden y aseo.',
        legalReq: 'Resolución 2400 de 1979, RETIE (Res. 90708 de 2013), Decreto 1072 de 2015.',
        engineeringMeasure: 'Señalización de seguridad, pasamanos y protección de tableros eléctricos.',
        adminMeasure: 'Programa de inspecciones locativas y plan de emergencias específico para la sede.',
        eppMeasure: 'Calzado antideslizante acorde a las actividades de la sede.'
      });
    });
  }

  // 3G. Riesgo Crítico / Tareas de Alto Riesgo cuando el Nivel de Riesgo ARL es 4 o 5 o hay trabajo en alturas/construcción/industria
  const hasHighRiskContext =
    riskLevelArl >= 4 ||
    !!char?.highRisk?.trabajoAlturas ||
    /construcc|altur|electric|miner|metal|montaje|energ/.test(normAct);
  if (hasHighRiskContext && !seeds.some(s => /alturas|energias|electrico y locativo/i.test(s.hazardTitle))) {
    pushSeedIfUnique({
      code: `PEL-${String(seeds.length + 1).padStart(3, '0')}`,
      process: opOrMaintArea,
      zone: `${mainSiteName} - Zonas de intervención técnica (${opOrMaintArea})`,
      activity: `Actividades críticas de mantenimiento, montaje o trabajo en alturas (> 2.0 m) según Riesgo ARL ${riskLevelArl}`,
      task: 'Uso de escaleras/andamios, intervención de equipos energizados o maniobras críticas',
      exposedRole: `Personal técnico y operativo autorizado de ${opOrMaintArea}`,
      classification: 'CONDICIONES_SEGURIDAD',
      hazardTitle: 'Trabajo en Alturas y Energías Peligrosas (Tarea de Alto Riesgo)',
      classificationLabel: 'Condiciones de seguridad',
      mainRisk: 'Caída de diferente nivel o contacto con energía peligrosa',
      possibleEffectsShort: '(Politraumatismos severos, fracturas, electrocución)',
      hazardDescription: `Ejecución de tareas críticas de alto riesgo asociadas al nivel ARL ${riskLevelArl} y actividad económica ${activityName} (CIIU ${ciiuCode}).`,
      possibleEffects: 'Trauma craneoencefálico, fracturas múltiples, politraumatismos o choque eléctrico.',
      worstConsequence: 'Incapacidad permanente o fatalidad por caída de altura o electrocución.',
      nd: 6,
      ne: 2,
      nc: 100,
      sourceControl: 'Equipos certificados de protección contra caídas y dispositivos de bloqueo LOTO.',
      mediumControl: 'Permisos de trabajo de alto riesgo, delimitación de zona y lista de chequeo.',
      workerControl: 'Certificación vigente de Trabajo Seguro en Alturas y competencia técnica.',
      legalReq: 'Resolución 4272 de 2021 (Alturas), Resolución 5018 de 2019, Decreto 1072 de 2015.',
      engineeringMeasure: 'Puntos de anclaje certificados, líneas de vida y sistemas de puesta a tierra.',
      adminMeasure: 'Permiso de trabajo obligatorio, AST previo y supervisión permanente de tareas críticas.',
      eppMeasure: 'Arnés de cuerpo completo certificado, eslinga con absorbedor, casco con barbuquejo y guantes dieléctricos.'
    });
  }

  // 4. Garantizar códigos consecutivos limpios PEL-001..PEL-0NN SIN límite de 8
  return seeds.map((s, idx) => {
    const calc = calculateGtc45Risk(s.nd, s.ne, s.nc);
    const formattedCode = `PEL-${String(idx + 1).padStart(3, '0')}`;
    return {
      id: `gtc-sug-${idx + 1}`,
      code: formattedCode,
      process: s.process,
      zone: s.zone,
      activity: s.activity,
      task: s.task,
      isRoutine: true,
      exposedRole: s.exposedRole,
      classification: s.classification,
      hazardTitle: s.hazardTitle,
      classificationLabel: s.classificationLabel,
      mainRisk: s.mainRisk,
      possibleEffectsShort: s.possibleEffectsShort,
      controlStatus: 'EN_EJECUCION',
      actionsCount: 2,
      displayNr: calc.nr,
      hazardDescription: s.hazardDescription,
      possibleEffects: s.possibleEffects,
      existingControls: {
        source: s.sourceControl,
        medium: s.mediumControl,
        worker: s.workerControl
      },
      existingControlsDetails: [
        {
          type: 'FUENTE',
          description: s.sourceControl,
          status: 'IMPLEMENTADO_PARCIAL',
          evidence: 'Pendiente verificación en campo por profesional SST'
        },
        {
          type: 'MEDIO',
          description: s.mediumControl,
          status: 'IMPLEMENTADO_PARCIAL',
          evidence: 'Pendiente verificación en campo por profesional SST'
        },
        {
          type: 'INDIVIDUO',
          description: s.workerControl,
          status: 'IMPLEMENTADO_PARCIAL',
          evidence: 'Pendiente registro de asistencia / entrega'
        }
      ],
      deficiencyLevel: s.nd,
      exposureLevel: s.ne,
      probabilityLevel: calc.np,
      probabilityInterpretation: calc.probInterpretation,
      consequenceLevel: s.nc,
      riskLevel: calc.nr,
      riskInterpretation: calc.riskInterpretation,
      acceptability: calc.acceptability,
      exposedCount: {
        plant: directWorkers,
        contractors: contractors,
        temporary: 0,
        total: directWorkers + contractors
      },
      worstConsequence: s.worstConsequence,
      hasSpecificLegalRequirement: true,
      associatedLegalRequirement: s.legalReq,
      interventionMeasures: {
        elimination: 'No aplicable por naturaleza de la actividad.',
        substitution: 'Evaluar alternativas de menor exposición durante validación técnica.',
        engineeringControls: s.engineeringMeasure,
        administrativeControls: s.adminMeasure,
        epp: s.eppMeasure
      },
      interventionMeasuresDetails: [
        {
          hierarchyType: 'CONTROLES_INGENIERIA',
          proposedMeasure: s.engineeringMeasure,
          responsible: 'Responsable SG-SST / Gerencia',
          targetDate: nextYearIso,
          status: 'PENDIENTE',
          evidence: 'Pendiente validación por el profesional SST'
        },
        {
          hierarchyType: 'CONTROLES_ADMINISTRATIVOS',
          proposedMeasure: s.adminMeasure,
          responsible: 'Responsable SG-SST',
          targetDate: nextYearIso,
          status: 'PENDIENTE',
          evidence: 'Pendiente validación por el profesional SST'
        },
        ...(s.eppMeasure && !(s.eppMeasure || '').toLowerCase().includes('no aplica')
          ? [{
            hierarchyType: 'EPP' as const,
            proposedMeasure: s.eppMeasure,
            responsible: 'Responsable SG-SST',
            targetDate: nextYearIso,
            status: 'PENDIENTE' as const,
            evidence: 'Pendiente validación por el profesional SST'
          }]
          : [])
      ],
      evaluatorName: 'Sugerido por Área y Actividad Económica (Pendiente Validación Profesional)',
      evaluatorLicense: 'Por registrar',
      workerParticipation: 'Sugerido según configuración validada (CIIU, Nivel de Riesgo, Sedes y Áreas) — Requiere validación del profesional SST',
      evaluationDate: todayIso,
      lastReviewDate: todayIso,
      nextReviewDate: nextYearIso,
      revisionReason: `Peligro sugerido automáticamente para "${s.process}" (CIIU ${ciiuCode}, Riesgo ARL ${riskLevelArl})`,
      status: 'EN_REVISION'
    };
  });
};
export const __hazardsSuggestionsReady = {
  ok: true
};
