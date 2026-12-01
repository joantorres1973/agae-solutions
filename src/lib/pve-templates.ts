// src/lib/pve-templates.ts
import {
  EpidemiologicalSurveillanceProgram,
  PveProgramActivity,
  PveRiskCategory,
  PveStructuredDocumentSections
} from '@/types/epidemiology-indicators';

export interface PveTemplatePreset {
  category: PveRiskCategory;
  shortLabel: string;
  defaultProgramName: string;
  defaultHazardSummary: string;
  examEmphasis: string[];
  buildSections: (ctx: {
    orgName: string;
    hazardSummary: string;
    targetRoles: string;
    targetWorkersCount: number;
    coveredWorkersCount: number;
    responsible: string;
    customObjective?: string;
  }) => PveStructuredDocumentSections;
  defaultActivities: Array<{
    title: string;
    measureType: PveProgramActivity['measureType'];
    interventionDescription: string;
  }>;
}

const COMMON_RESPONSIBILITIES = (responsible: string) =>
  `• Alta Dirección / Empleador: Garantizar y asignar los recursos humanos, técnicos y financieros necesarios para la implementación, ejecución y mejora continua del PVE.\n` +
  `• Responsable del SG-SST (${responsible}): Planificar, coordinar y hacer seguimiento al cronograma de actividades del PVE, consolidar los indicadores de cobertura, cumplimiento y eficacia, y gestionar las acciones preventivas/correctivas (ACPM).\n` +
  `• Médico Especialista en SST / IPS Ocupacional: Realizar las evaluaciones médicas ocupacionales (ingreso, periódicas, egreso) con énfasis en el factor de riesgo, emitir conceptos de aptitud, recomendaciones médicas y elaborar el diagnóstico de condiciones de salud consolidado.\n` +
  `• ARL (Administradora de Riesgos Laborales): Brindar asesoría técnica especializada, capacitación y acompañamiento en las intervenciones de higiene y ergonomía.\n` +
  `• COPASST / Vigía SST: Participar en las inspecciones planeadas, veeduría del cumplimiento de controles y divulgación de prácticas saludables.\n` +
  `• Trabajadores objeto del PVE: Asistir a las valoraciones médicas ocupacionales y capacitaciones programadas, cumplir las normas de seguridad, pausas e instrucciones de autocuidado y reportar oportunamente sintomatología o condiciones inseguras.`;

export function buildSuggestedPveSections(params: {
  category: PveRiskCategory;
  orgName?: string;
  hazardSummary?: string;
  targetRoles?: string;
  targetWorkersCount?: number;
  coveredWorkersCount?: number;
  responsible?: string;
  customObjective?: string;
}): PveStructuredDocumentSections {
  const org = params.orgName || 'la organización';
  const roles = params.targetRoles || 'Personal operativo y administrativo expuesto';
  const totalExp = params.targetWorkersCount || 15;
  const covExp = params.coveredWorkersCount ?? totalExp;
  const resp = params.responsible || 'Responsable del SG-SST';
  const hazardText = params.hazardSummary || 'exposición ocupacional identificada en la Matriz de Peligros GTC 45';

  switch (params.category) {
    case 'BIOMECANICO':
      return {
        objectives:
          `Objetivo General:\n` +
          `${params.customObjective || `Prevenir la aparición, agravamiento y secuelas de Desórdenes Musculoesqueléticos (DME) de columna vertebral y miembros superiores/inferiores derivados de la exposición a factores de riesgo biomecánico (${hazardText}) en los trabajadores de ${org}.`}\n\n` +
          `Objetivos Específicos:\n` +
          `1. Identificar y categorizar los cargos y puestos de trabajo con exposición a posturas prolongadas, movimientos repetitivos, esfuerzo o manipulación manual de cargas.\n` +
          `2. Realizar vigilancia periódica de las condiciones de salud osteomuscular mediante evaluaciones médicas ocupacionales con énfasis osteomuscular y encuestas de morbilidad sentida.\n` +
          `3. Implementar controles de ingeniería, adecuación ergonómica de puestos, ayudas mecánicas, higiene postural y pausas activas dirigidas.`,
        scope:
          `Aplica al 100% de los procesos, sedes y puestos de trabajo de ${org} donde se identifique exposición a peligro biomecánico (${hazardText}), cubriendo especialmente a los cargos: ${roles} (${totalExp} trabajadores expuestos, directos y contratistas).`,
        responsibilities: COMMON_RESPONSIBILITIES(resp),
        legalFramework:
          `• Decreto 1072 de 2015: Libro 2, Parte 2, Título 4, Capítulo 6 (Artículos 2.2.4.6.12, 2.2.4.6.22 y 2.2.4.6.24 sobre vigilancia de la salud y programas de vigilancia epidemiológica).\n` +
          `• Resolución 0312 de 2019: Estándares Mínimos del SG-SST (Estándares 3.1.1, 3.1.2, 3.1.3, 3.1.4 y 4.1.2).\n` +
          `• Resolución 1843 de 2025 / Resolución 2346 de 2007: Evaluaciones médicas ocupacionales y manejo de custodia de historias clínicas.\n` +
          `• Resolución 2400 de 1979 (Arts. 388 al 397): Límites y normas para levantamiento y manipulación manual de cargas.\n` +
          `• Guías de Atención Integral de Salud Ocupacional Basadas en la Evidencia (GATISO - Ministerio de la Protección Social): GATISO para Desórdenes Musculoesqueléticos (DME) de miembros superiores (STC, epicondilitis, enfermedad de De Quervain), GATISO para Dolor Lumbar Inespecífico y Enfermedad Discal (DLI-ED) y GATISO para Hombro Doloroso.\n` +
          `• Normas Técnicas Colombianas: NTC 5655 (Principios ergonómicos en el diseño de sistemas de trabajo) y NTC 5693 (Manipulación manual).`,
        conceptualFramework:
          `• Vigilancia Epidemiológica Ocupacional: Proceso sistemático de recolección, análisis e interpretación de información sobre las condiciones de salud osteomuscular y los factores de riesgo biomecánico en el trabajo para orientar medidas de prevención y control.\n` +
          `• Desórdenes Musculoesqueléticos (DME): Lesiones inflamatorias o degenerativas de músculos, tendones, articulaciones, ligamentos y nervios periféricos asociadas a sobrecarga mecánica laboral.\n` +
          `• Postura Prolongada: Mantenimiento de una misma postura principal (sedente o bípeda) durante el 75% o más de la jornada laboral.\n` +
          `• Movimientos Repetitivos: Ciclos de trabajo cortos o secuencias de gestos motores reiterados de extremidades superiores que generan fatiga tisular.\n` +
          `• Manipulación Manual de Cargas: Cualquier operación de transporte, levantamiento, empuje, tracción o sujeción de una carga por parte de uno o varios trabajadores.`,
        methodology:
          `El PVE Biomecánico se desarrolla bajo el ciclo PHVA:\n` +
          `1. PLANEAR (Identificación y Diagnóstico): Cruce de la Matriz de Peligros GTC 45 (${hazardText}) con los resultados consolidados de exámenes médicos ocupacionales con énfasis osteomuscular y ausentismo por causas CIE-10 del grupo M (sistema osteomuscular).\n` +
          `2. HACER (Intervención Ambiental y en las Personas): Inspecciones ergonómicas de puestos de trabajo (oficinas y áreas operativas), ajuste de mobiliario/alturas de trabajo, dotación de elementos ergonómicos, capacitación en higiene postural y levantamiento seguro de cargas, programa de pausas activas y seguimiento a recomendaciones médicas.\n` +
          `3. VERIFICAR (Seguimiento): Medición semestral y anual de los indicadores de cobertura de trabajadores evaluados, cumplimiento del cronograma de actividades e incidencia/prevalencia de sintomatología o patología osteomuscular.\n` +
          `4. ACTUAR (Mejora Continua): Formulación de acciones preventivas y correctivas (ACPM) y rediseño de procesos cuando se detecten casos sintomáticos o desviaciones.`,
        targetPopulationCharacteristics:
          `• Cargos y áreas incluidas en el PVE: ${roles}.\n` +
          `• Total población objeto expuesta: ${totalExp} trabajadores (Cubiertos actualmente: ${covExp} trabajadores).\n` +
          `• Caracterización de la exposición: Personal expuesto a ${hazardText}. Se clasifica la población en tres grupos de vigilancia: (a) Sanos expuestos (prevención primaria), (b) Sintomáticos o con hallazgos en examen periódico (prevención secundaria y ajuste de puesto), y (c) Casos con restricción o calificación en estudio/firme (seguimiento de recomendaciones y reintegro laboral).`,
        allocatedResources:
          `• Recursos Humanos: Responsable del SG-SST (${resp}), Profesional en Medicina del Trabajo de la IPS contratada, asesores en Ergonomía/Fisioterapia de la ARL y líderes de proceso.\n` +
          `• Recursos Técnicos y Locativos: Formatos de inspección ergonómica, listas de chequeo de puestos de trabajo, ayudas mecánicas, elementos de confort ergonómico (sillas ajustables, reposapiés, soportes de monitor) y sala de capacitación.\n` +
          `• Recursos Financieros: Partida asignada dentro del Presupuesto Anual del SG-SST para exámenes médicos periódicos con énfasis osteomuscular, adecuaciones ergonómicas y actividades de promoción y prevención.`,
        programEvaluation:
          `La eficacia del PVE se evalúa periódicamente (semestral y anual) mediante tres indicadores fundamentales:\n` +
          `1. Indicador de Cobertura: (N° de trabajadores expuestos cubiertos en el PVE / Total de trabajadores expuestos objeto del PVE) × 100. Meta: ≥ 90%.\n` +
          `2. Indicador de Cumplimiento: (N° de actividades del PVE ejecutadas en el periodo / Total de actividades programadas en el PVE) × 100. Meta: ≥ 90%.\n` +
          `3. Indicador de Impacto / Morbilidad (Incidencia y Prevalencia DME): Seguimiento a casos nuevos o antiguos de DME y reducción de ausentismo por causas osteomusculares.`
      };

    case 'FISICO_RUIDO':
      return {
        objectives:
          `Objetivo General:\n` +
          `${params.customObjective || `Prevenir la pérdida auditiva neurosensorial inducida por ruido ocupacional (Hipoacusia Neurosensorial - HNIR) en los trabajadores de ${org} expuestos a niveles de presión sonora iguales o superiores a 80 dB(A) TWA (${hazardText}).`}\n\n` +
          `Objetivos Específicos:\n` +
          `1. Cuantificar y monitorear los niveles de exposición a ruido mediante evaluaciones higiénicas ambientales (sonometrías y dosimetrías).\n` +
          `2. Realizar seguimiento periódico de la función auditiva de los trabajadores expuestos a través de audiometrías ocupacionales de ingreso, periódicas y de egreso.\n` +
          `3. Establecer controles de ingeniería en la fuente/medio, señalización de áreas ruidosas, capacitación y suministro de protección auditiva certificada (NRR acorde a la atenuación requerida).`,
        scope:
          `Aplica a todas las áreas operativas, talleres, plantas y procesos de ${org} con exposición a ruido continuo, intermitente o de impacto (${hazardText}), abarcando los cargos: ${roles} (${totalExp} trabajadores expuestos).`,
        responsibilities: COMMON_RESPONSIBILITIES(resp),
        legalFramework:
          `• Decreto 1072 de 2015 (Arts. 2.2.4.6.12, 2.2.4.6.22 y 2.2.4.6.24).\n` +
          `• Resolución 0312 de 2019 (Estándares Mínimos del SG-SST).\n` +
          `• Resolución 1792 de 1990: Valores límites permisibles para la exposición ocupacional al ruido en Colombia (85 dB(A) para 8 horas de exposición).\n` +
          `• Resolución 8321 de 1983 (Ministerio de Salud) y Resolución 2400 de 1979 (Arts. 88 al 96): Normas sobre protección y conservación de la audición.\n` +
          `• GATISO-HNIR: Guía de Atención Integral de Salud Ocupacional Basada en la Evidencia para Hipoacusia Neurosensorial Inducida por Ruido en el Lugar de Trabajo.\n` +
          `• Resolución 1843 de 2025 / Resolución 2346 de 2007: Evaluaciones médicas ocupacionales y audiometrías.`,
        conceptualFramework:
          `• Ruido Ocupacional: Sonido no deseado o molesto generado en el entorno laboral capaz de producir interferencia en la comunicación, fatiga auditiva o lesión coclear.\n` +
          `• Nivel Límite Permisible (TLV-TWA): Nivel de presión sonora ponderado en el tiempo (85 dB(A) para jornada de 8 horas con tasa de intercambio de 3 dB según criterio ACGIH / GATISO).\n` +
          `• Nivel de Acción: 80 dB(A), a partir del cual se deben iniciar acciones preventivas de vigilancia epidemiológica y conservación auditiva.\n` +
          `• Cambio del Umbral Auditivo Temporal (CUAT) y Permanente (CUAP): Descenso de la sensibilidad auditiva medido en la audiometría tonal frente a la audiometría base.\n` +
          `• Hipoacusia Neurosensorial Inducida por Ruido (HNIR): Disminución de la capacidad auditiva por lesión de las células ciliadas del oído interno secundaria a exposición prolongada a ruido.`,
        methodology:
          `1. PLANEAR: Identificación de fuentes generadoras de ruido en la Matriz GTC 45, revisión de mediciones ambientales (sonometría/dosimetría) y conformación de Grupos de Exposición Similar (GES).\n` +
          `2. HACER: Mantenimiento preventivo de maquinaria ruidosa, aislamiento acústico en fuente, señalización de uso obligatorio de protección auditiva, entrega y entrenamiento en uso/higiene de protectores auditivos (inserción o copa), y realización de audiometrías tonales con reposo auditivo previo.\n` +
          `3. VERIFICAR: Análisis comparativo de audiometrías periódicas frente a la línea base para detectar tempranamente cambios del umbral auditivo (CUAT/CUAP) y auditoría de uso efectivo de EPP auditivo.\n` +
          `4. ACTUAR: Reubicación o rotación de tiempos de exposición, ajuste de controles de ingeniería y apertura de ACPM ante niveles críticos o deterioro auditivo.`,
        targetPopulationCharacteristics:
          `• Cargos incluidos en los Grupos de Exposición Similar (GES): ${roles}.\n` +
          `• Total trabajadores expuestos objeto del PVE: ${totalExp} (Cubiertos actualmente: ${covExp}).\n` +
          `• Periodicidad de vigilancia audiométrica según dosis de exposición: Anual para exposiciones entre 82 y 99 dB(A) TWA; Semestral para exposiciones ≥ 100 dB(A) TWA.`,
        allocatedResources:
          `• Recursos Humanos: Responsable SG-SST (${resp}), Higienista Ocupacional con licencia SST, Médico Especialista SST / Fonoaudiólogo especialista en Audiología Ocupacional (IPS).\n` +
          `• Recursos Técnicos: Cabina sonoamortiguada certificada (en IPS), sonómetro/dosímetro calibrado, protectores auditivos certificados ANSI S3.19.\n` +
          `• Recursos Financieros: Presupuesto anual SG-SST para mediciones higiénicas de ruido, audiometrías periódicas y dotación de protección auditiva.`,
        programEvaluation:
          `1. Cobertura de Audiometrías: (Trabajadores expuestos con audiometría vigente / Total trabajadores expuestos en el PVE) × 100. Meta: 100%.\n` +
          `2. Cumplimiento del PVE: (Actividades ejecutadas / Actividades programadas) × 100. Meta: ≥ 90%.\n` +
          `3. Incidencia de CUAP / HNIR: 0% de casos nuevos de cambio permanente del umbral auditivo de origen laboral.`
      };

    case 'PSICOSOCIAL':
      return {
        objectives:
          `Objetivo General:\n` +
          `${params.customObjective || `Identificar, evaluar, prevenir, intervenir y monitorear permanentemente la exposición a factores de riesgo psicosocial intralaboral, extralaboral e individual en ${org} (${hazardText}), promoviendo la salud mental, el bienestar laboral y la prevención de patologías derivadas del estrés.`}\n\n` +
          `Objetivos Específicos:\n` +
          `1. Evaluar periódicamente los factores psicosociales mediante la Batería de Instrumentos del Ministerio del Trabajo.\n` +
          `2. Desarrollar acciones de promoción de la salud mental, liderazgo positivo, manejo del estrés, equilibrio vida-trabajo y prevención del acoso laboral en articulación con el Comité de Convivencia Laboral.\n` +
          `3. Realizar seguimiento y acompañamiento a los colaboradores expuestos a niveles altos o muy altos de riesgo psicosocial o con sintomatología asociada al estrés.`,
        scope:
          `Aplica al 100% de los trabajadores de ${org} en todos sus niveles jerárquicos, sedes y procesos (${roles}, total: ${totalExp} trabajadores).`,
        responsibilities: COMMON_RESPONSIBILITIES(resp) + `\n• Psicólogo Especialista en SST: Aplicar la batería de riesgo psicosocial, custodiar bajo reserva legal los resultados individuales y liderar los protocolos de intervención psicosocial.\n• Comité de Convivencia Laboral (CCL): Promover el buen trato, prevenir conductas de acoso laboral y tramitar oportunamente las quejas o sugerencias de convivencia.`,
        legalFramework:
          `• Resolución 2646 de 2008: Disposiciones y responsabilidades para la identificación, evaluación, prevención, intervención y monitoreo permanente de la exposición a factores de riesgo psicosocial en el trabajo y determinación del origen de patologías causadas por estrés ocupacional.\n` +
          `• Resolución 2764 de 2022: Adopción de la Batería de Instrumentos para la Evaluación de Factores de Riesgo Psicosocial, la Guía Técnica General y los Protocolos de Intervención del Ministerio del Trabajo.\n` +
          `• Ley 1010 de 2006 y Resolución 652 / 1356 de 2012: Prevención del acoso laboral y conformación del Comité de Convivencia Laboral.\n` +
          `• Ley 1616 de 2013 (Ley de Salud Mental) y Ley 2191 de 2022 (Ley de Desconexión Laboral).\n` +
          `• Decreto 1072 de 2015 y Resolución 0312 de 2019.`,
        conceptualFramework:
          `• Factores de Riesgo Psicosocial: Condiciones psicosociales cuya identificación y evaluación muestra efectos negativos en la salud de los trabajadores o en el trabajo.\n` +
          `• Condiciones Intralaborales: Características del trabajo y de la organización (demandas del trabajo, control sobre el trabajo, liderazgo y relaciones sociales, recompensas).\n` +
          `• Condiciones Extralaborales: Aspectos del entorno familiar, social y económico del trabajador (tiempo fuera del trabajo, desplazamientos, redes de apoyo).\n` +
          `• Estrés Ocupacional: Respuesta fisiológica, psicológica y conductual de un trabajador cuando intenta adaptarse a demandas laborales que superan sus recursos.\n` +
          `• Factores Protectores Psicosociales: Condiciones de trabajo que promueven la salud, la satisfacción y el desarrollo personal de los colaboradores.`,
        methodology:
          `1. PLANEAR: Revisión del diagnóstico de riesgo psicosocial (Batería Res. 2764/2022), análisis sociodemográfico, indicadores de ausentismo, rotación y clima organizacional.\n` +
          `2. HACER: Ejecución de los protocolos de intervención primaria y secundaria (talleres de manejo del estrés, comunicación asertiva, liderazgo respetuoso, desconexión laboral, pausas mentales, fortalecimiento del rol y claridad de funciones).\n` +
          `3. VERIFICAR: Seguimiento semestral a la cobertura de participación en talleres psicosociales, indicadores de ausentismo y evaluación de clima/convivencia.\n` +
          `4. ACTUAR: Ajustes organizacionales en cargas de trabajo, turnos o estilos de mando y planes de mejora individuales/colectivos bajo reserva profesional.`,
        targetPopulationCharacteristics:
          `• Población Objeto: ${roles} (${totalExp} trabajadores activos en la organización; cubiertos: ${covExp}).\n` +
          `• Priorización epidemiológica: Se priorizan las áreas o cargos con demandas cuantitativas, emocionales o de carga mental identificadas en la Matriz GTC 45 (${hazardText}), garantizando cobertura preventiva universal al 100% de la nómina.`,
        allocatedResources:
          `• Recursos Humanos: Psicólogo Especialista en SST con licencia vigente, Responsable SG-SST (${resp}), Gestión Humana, Comité de Convivencia Laboral y profesionales de apoyo de la ARL.\n` +
          `• Recursos Técnicos y Locativos: Instrumentos oficiales de la Batería del Ministerio del Trabajo, espacios confidenciales para atención y salas de formación.\n` +
          `• Recursos Financieros: Presupuesto anual SG-SST destinado a bienestar laboral, capacitación psicosocial y asesoría especializada.`,
        programEvaluation:
          `1. Cobertura de Intervención Psicosocial: (Trabajadores participantes en actividades del PVE Psicosocial / Total trabajadores objeto) × 100. Meta: ≥ 90%.\n` +
          `2. Cumplimiento del Cronograma: (Actividades psicosociales ejecutadas / Actividades programadas) × 100. Meta: ≥ 90%.\n` +
          `3. Incidencia de patologías derivadas del estrés calificadas como laborales: Meta 0%.`
      };

    case 'QUIMICO':
      return {
        objectives:
          `Objetivo General:\n` +
          `${params.customObjective || `Prevenir efectos tóxicos, respiratorios, dérmicos o sistémicos en la salud de los trabajadores de ${org} expuestos a sustancias y productos químicos (${hazardText}), mediante el control en la fuente, medio e individuo y el monitoreo biológico/médico periódico.`}\n\n` +
          `Objetivos Específicos:\n` +
          `1. Mantener actualizado el inventario de sustancias químicas, el etiquetado bajo el Sistema Globalmente Armonizado (SGA) y la disponibilidad de Fichas de Datos de Seguridad (FDS).\n` +
          `2. Vigilar las condiciones de salud respiratoria, dérmica y sistémica de los trabajadores expuestos mediante espirometrías y pruebas paraclínicas/toxicológicas según el profesiograma.\n` +
          `3. Garantizar la ventilación adecuada, procedimientos de manipulación segura y uso estricto de protección respiratoria y dérmica certificada.`,
        scope:
          `Aplica a los procesos, áreas de almacenamiento, producción, mantenimiento y aseo donde se manipulen, almacenen o utilicen productos químicos (${hazardText}), cubriendo a los cargos: ${roles} (${totalExp} trabajadores).`,
        responsibilities: COMMON_RESPONSIBILITIES(resp),
        legalFramework:
          `• Ley 55 de 1993: Seguridad en la utilización de los productos químicos en el trabajo.\n` +
          `• Decreto 1496 de 2018 y Resolución 0773 de 2021: Adopción e implementación del Sistema Globalmente Armonizado (SGA) de clasificación y etiquetado de productos químicos en los lugares de trabajo.\n` +
          `• Decreto 1072 de 2015 y Resolución 0312 de 2019 (Estándares 3.1.4 y 4.1.3).\n` +
          `• Resolución 2400 de 1979 (Arts. 153 al 169): Sustancias infecciosas y tóxicas, ventilación y control de contaminantes.\n` +
          `• GATISO para Asma Ocupacional, Neumoconiosis, Dermatitis de Contacto Ocupacional y Benceno/Solventes Orgánicos.`,
        conceptualFramework:
          `• Peligro Químico: Riesgo derivado de la exposición no controlada a agentes químicos en forma de gases, vapores, nieblas, humos, polvos o líquidos.\n` +
          `• Sistema Globalmente Armonizado (SGA): Sistema internacional estandarizado para clasificar los peligros químicos y comunicarlos mediante etiquetas y Fichas de Datos de Seguridad (FDS de 16 secciones).\n` +
          `• Valores Límite Permisibles (TLV-TWA / TLV-STEL): Concentraciones máximas de una sustancia química en el aire laboral por debajo de las cuales la mayoría de los trabajadores pueden exponerse sin sufrir efectos adversos (ACGIH).\n` +
          `• Vigilancia Médica y Biológica: Seguimiento clínico (espirometría, examen dermatológico y biomarcadores) para detectar precozmente exposición o efecto temprano.`,
        methodology:
          `1. PLANEAR: Caracterización del inventario químico, revisión de las FDS, identificación de vías de ingreso (inhalatoria, dérmica, digestiva) y definición de exámenes paraclínicos en el profesiograma.\n` +
          `2. HACER: Sustitución por productos menos peligrosos cuando sea viable, extracción/ventilación localizada, rotulado SGA de todos los envases, kits antiderrames, capacitación en manejo seguro de químicos y entrega de EPP (respiradores con cartucho/filtro específico, guantes de nitrilo/neopreno, gafas de seguridad).\n` +
          `3. VERIFICAR: Seguimiento a espirometrías y laboratorios periódicos, inspecciones de almacenamiento químico y verificación de cobertura del PVE.\n` +
          `4. ACTUAR: Implementación de controles adicionales o reubicación temporal ante alteraciones espirométricas o dermatológicas.`,
        targetPopulationCharacteristics:
          `• Cargos expuestos incluidos en el PVE: ${roles}.\n` +
          `• Total trabajadores objeto: ${totalExp} (Cubiertos: ${covExp}).\n` +
          `• Agentes y exposición identificada: ${hazardText}.`,
        allocatedResources:
          `• Recursos Humanos: Responsable SG-SST (${resp}), Médico Especialista SST, Higienista Industrial.\n` +
          `• Recursos Técnicos: Carpeta digital y física de FDS (16 secciones), etiquetas SGA, estaciones lavaojos, kits de contención de derrames y EPP certificados NIOSH/ANSI.\n` +
          `• Recursos Financieros: Presupuesto anual SG-SST para espirometrías, laboratorios clínicos, adecuación de almacenamiento y EPP especializado.`,
        programEvaluation:
          `1. Cobertura de Vigilancia Médica (Espirometrías / Paraclínicos): (Trabajadores expuestos evaluados / Total trabajadores expuestos) × 100. Meta: 100%.\n` +
          `2. Cumplimiento de Actividades del PVE Químico: (Actividades ejecutadas / Actividades programadas) × 100. Meta: ≥ 90%.\n` +
          `3. Incidencia de intoxicaciones agudas o enfermedades respiratorias/dérmicas laborales: Meta 0%.`
      };

    case 'VISUAL':
    case 'FISICO_ILUMINACION':
      return {
        objectives:
          `Objetivo General:\n` +
          `${params.customObjective || `Preservar la salud visual y prevenir la fatiga visual ocupacional (Síndrome Visual Informático y astenopia) en los trabajadores de ${org} expuestos a pantallas de visualización de datos (PVD), exigencia visual o condiciones de iluminación (${hazardText}).`}\n\n` +
          `Objetivos Específicos:\n` +
          `1. Verificar que los niveles de iluminación en los puestos de trabajo cumplan con los parámetros del RETILAP.\n` +
          `2. Realizar tamizaje visual periódico (visiometría / optometría ocupacional) a los trabajadores expuestos y hacer seguimiento a la corrección óptica formulada.\n` +
          `3. Promover hábitos de higiene visual, pausas visuales activas (regla 20-20-20) y adecuada ubicación de pantallas y luminarias.`,
        scope:
          `Aplica a todos los puestos de trabajo administrativos, de diseño, control de calidad y operativos de ${org} con exigencia visual o uso continuo de pantallas (${roles}, total: ${totalExp} trabajadores).`,
        responsibilities: COMMON_RESPONSIBILITIES(resp),
        legalFramework:
          `• Decreto 1072 de 2015 y Resolución 0312 de 2019.\n` +
          `• Resolución 2400 de 1979 (Arts. 79 al 87): Normas sobre iluminación suficiente y adecuada en los lugares de trabajo.\n` +
          `• Resolución 180540 de 2010 (Ministerio de Minas y Energía): Reglamento Técnico de Iluminación y Alumbrado Público (RETILAP - niveles de iluminancia lux por tipo de tarea).\n` +
          `• Resolución 1843 de 2025 / Resolución 2346 de 2007: Evaluaciones médicas y optometrías/visiometrías ocupacionales.`,
        conceptualFramework:
          `• Iluminancia (Lux): Flujo luminoso incidente sobre una superficie de trabajo por unidad de área.\n` +
          `• Fatiga Visual / Astenopia: Conjunto de síntomas oculares y visuales (ardor ocular, ojo seco, visión borrosa, cefalea frontal) derivados del esfuerzo acomodativo prolongado o deslumbramiento.\n` +
          `• Síndrome Visual Informático: Alteraciones visuales y oculares asociadas al uso prolongado de computadores y pantallas de visualización de datos.\n` +
          `• Defecto Refractivo No Corregido: Miopía, hipermetropía, astigmatismo o presbicia que requiere corrección óptica para el desempeño seguro de la labor.`,
        methodology:
          `1. PLANEAR: Identificación de puestos con alta exigencia visual (${hazardText}) y consolidación de hallazgos de visiometrías/optometrías del diagnóstico de salud.\n` +
          `2. HACER: Inspección de luminarias, control de reflejos y deslumbramientos en pantallas, mantenimiento y limpieza de luminarias, capacitación en higiene visual y pausas visuales, y seguimiento al uso de corrección óptica prescrita.\n` +
          `3. VERIFICAR: Seguimiento a cobertura de exámenes visuales periódicos y cumplimiento de recomendaciones optométricas.\n` +
          `4. ACTUAR: Adecuación de niveles de iluminación (luxometrías cuando se requiera) y remisión a EPS para corrección visual.`,
        targetPopulationCharacteristics:
          `• Cargos incluidos en el PVE Visual: ${roles}.\n` +
          `• Total trabajadores objeto: ${totalExp} (Cubiertos: ${covExp}).\n` +
          `• Condición de exposición: ${hazardText}.`,
        allocatedResources:
          `• Recursos Humanos: Responsable SG-SST (${resp}), Optómetra / Médico Especialista SST (IPS), área de mantenimiento locativo.\n` +
          `• Recursos Técnicos: Equipos de optometría/visiometría de la IPS, luminarias LED antideslumbrantes, filtros o ajustes de brillo en monitores.\n` +
          `• Recursos Financieros: Presupuesto anual SG-SST para exámenes periódicos con visiometría/optometría y mantenimiento de iluminación.`,
        programEvaluation:
          `1. Cobertura de Tamizaje Visual: (Trabajadores evaluados con visiometría/optometría / Total trabajadores objeto) × 100. Meta: ≥ 90%.\n` +
          `2. Cumplimiento del PVE Visual: (Actividades ejecutadas / Actividades programadas) × 100. Meta: ≥ 90%.\n` +
          `3. Seguimiento efectivo a trabajadores con recomendación de corrección óptica: Meta 100%.`
      };

    default:
      return {
        objectives:
          `Objetivo General:\n` +
          `${params.customObjective || `Prevenir la aparición de enfermedades laborales y alteraciones en la salud de los trabajadores de ${org} expuestos al factor de riesgo prioritario identificado (${hazardText}), mediante acciones sistemáticas de vigilancia médica, control de la exposición y promoción de la salud.`}\n\n` +
          `Objetivos Específicos:\n` +
          `1. Identificar y caracterizar los cargos, áreas y trabajadores expuestos al factor de riesgo prioritario.\n` +
          `2. Ejecutar medidas de intervención en la fuente, el medio y el individuo articuladas con la Matriz de Peligros GTC 45.\n` +
          `3. Realizar seguimiento periódico a las condiciones de salud e indicadores epidemiológicos del programa.`,
        scope:
          `Aplica a los procesos, áreas y centros de trabajo de ${org} donde se presenta exposición a ${hazardText}, cobijando a los cargos: ${roles} (${totalExp} trabajadores expuestos).`,
        responsibilities: COMMON_RESPONSIBILITIES(resp),
        legalFramework:
          `• Decreto 1072 de 2015: Libro 2, Parte 2, Título 4, Capítulo 6 (Artículos 2.2.4.6.12, 2.2.4.6.22 y 2.2.4.6.24).\n` +
          `• Resolución 0312 de 2019: Estándares Mínimos del SG-SST.\n` +
          `• Ley 1562 de 2012 y Decreto 1477 de 2014 (Tabla de Enfermedades Laborales).\n` +
          `• Resolución 1843 de 2025 / Resolución 2346 de 2007: Evaluaciones médicas ocupacionales.\n` +
          `• Resolución 2400 de 1979 (Estatuto de Seguridad Industrial) y Guías de Atención Integral de Salud Ocupacional (GATISO) aplicables.`,
        conceptualFramework:
          `• Programa de Vigilancia Epidemiológica (PVE): Estrategia sistemática y continua de recolección, análisis e interpretación de información de salud y exposición ocupacional para prevenir enfermedades laborales.\n` +
          `• Factor de Riesgo Prioritario: Condición ambiental, ergonómica, biológica, psicosocial o fisiológica capaz de producir efectos adversos en la salud de los trabajadores expuestos.\n` +
          `• Prevención Primaria, Secundaria y Terciaria: Acciones orientadas a controlar el peligro antes del daño (primaria), detectar precozmente alteraciones mediante tamizaje médico (secundaria) y acompañar la rehabilitación/reintegro (terciaria).`,
        methodology:
          `El PVE se estructura bajo el ciclo PHVA:\n` +
          `1. PLANEAR: Identificación del peligro en la Matriz GTC 45 (${hazardText}), definición de la población objeto y revisión del diagnóstico de condiciones de salud.\n` +
          `2. HACER: Ejecución de controles operativos, inspecciones de seguridad/salud, capacitación específica en prevención del riesgo y seguimiento a recomendaciones de exámenes médicos ocupacionales.\n` +
          `3. VERIFICAR: Evaluación periódica de los indicadores de cobertura, cumplimiento e incidencia/prevalencia.\n` +
          `4. ACTUAR: Adopción de medidas correctivas y preventivas (ACPM) para la mejora continua del programa.`,
        targetPopulationCharacteristics:
          `• Cargos y áreas objeto del estudio: ${roles}.\n` +
          `• Total trabajadores expuestos: ${totalExp} (Cubiertos actualmente: ${covExp}).\n` +
          `• Exposición vigilada: ${hazardText}.`,
        allocatedResources:
          `• Recursos Humanos: Responsable SG-SST (${resp}), Médico Especialista SST (IPS Ocupacional), asesores ARL y líderes de área.\n` +
          `• Recursos Técnicos y Locativos: Instrumentos de inspección, material de capacitación, elementos de protección personal y equipos de control.\n` +
          `• Recursos Financieros: Rubro asignado dentro del Presupuesto Anual del SG-SST.`,
        programEvaluation:
          `1. Cobertura del PVE: (N° de trabajadores expuestos cubiertos / Total de trabajadores expuestos objeto) × 100. Meta: ≥ 90%.\n` +
          `2. Cumplimiento del PVE: (N° de actividades ejecutadas / Total de actividades programadas) × 100. Meta: ≥ 90%.\n` +
          `3. Eficacia / Incidencia: Control de casos nuevos asociados al factor de riesgo vigilado.`
      };
  }
}

export function buildSuggestedPveActivities(params: {
  programId: string;
  category: PveRiskCategory;
  responsible: string;
  targetWorkersCount: number;
  linkedHazardId?: string;
}): PveProgramActivity[] {
  const year = new Date().getFullYear();
  const baseCount = params.targetWorkersCount || 15;

  const templatesByRisk: Record<
    PveRiskCategory,
    Array<{
      title: string;
      measureType: PveProgramActivity['measureType'];
      interventionDescription: string;
      monthOffset: string;
    }>
  > = {
    BIOMECANICO: [
      {
        title: 'Inspección ergonómica de puestos de trabajo y verificación de mobiliario/cargas',
        measureType: 'INSPECCION_PUESTO_TRABAJO',
        interventionDescription:
          'Verificación de condiciones posturales, alturas de plano de trabajo, sillas y ayudas mecánicas en áreas operativas y administrativas.',
        monthOffset: `${year}-03-15`
      },
      {
        title: 'Capacitación práctica en higiene postural, pausas activas y manejo de cargas',
        measureType: 'ADMINISTRATIVA_CAPACITACION',
        interventionDescription:
          'Entrenamiento en prevención de DME, estiramientos osteomusculares y técnica segura de levantamiento.',
        monthOffset: `${year}-05-20`
      },
      {
        title: 'Seguimiento a exámenes médicos periódicos con énfasis osteomuscular y recomendaciones',
        measureType: 'SEGUIMIENTO_EXAMENES_MEDICOS',
        interventionDescription:
          'Revisión de conceptos de aptitud, aplicación de recomendaciones médicas y evaluación de morbilidad sentida.',
        monthOffset: `${year}-08-15`
      }
    ],
    FISICO_RUIDO: [
      {
        title: 'Verificación de niveles de ruido ambiental y mantenimiento de fuentes sonoras',
        measureType: 'CONTROL_INGENIERIA_AMBIENTAL',
        interventionDescription:
          'Revisión de mediciones higiénicas (sonometría/dosimetría), mantenimiento preventivo de equipos y señalización de áreas.',
        monthOffset: `${year}-03-20`
      },
      {
        title: 'Capacitación en conservación auditiva y uso/cuidado de protección auditiva',
        measureType: 'ADMINISTRATIVA_CAPACITACION',
        interventionDescription:
          'Sensibilización sobre prevención de hipoacusia neurosensorial y ajuste correcto de protectores tipo copa/inserción.',
        monthOffset: `${year}-05-25`
      },
      {
        title: 'Seguimiento a audiometrías ocupacionales periódicas',
        measureType: 'SEGUIMIENTO_EXAMENES_MEDICOS',
        interventionDescription:
          'Control de cobertura de audiometrías tonales y seguimiento a trabajadores con recomendaciones auditivas.',
        monthOffset: `${year}-08-20`
      }
    ],
    FISICO_ILUMINACION: [
      {
        title: 'Inspección de niveles de iluminación, luminarias y control de reflejos en pantallas',
        measureType: 'CONTROL_INGENIERIA_AMBIENTAL',
        interventionDescription:
          'Verificación de iluminación en puestos de trabajo, limpieza/reposición de luminarias y ubicación ergonómica de monitores.',
        monthOffset: `${year}-04-10`
      },
      {
        title: 'Capacitación en higiene visual y pausas visuales activas (Regla 20-20-20)',
        measureType: 'ADMINISTRATIVA_CAPACITACION',
        interventionDescription:
          'Jornada de prevención de fatiga visual ocupacional y cuidado ocular.',
        monthOffset: `${year}-06-15`
      },
      {
        title: 'Seguimiento a visiometrías / optometrías ocupacionales y corrección óptica',
        measureType: 'SEGUIMIENTO_EXAMENES_MEDICOS',
        interventionDescription:
          'Verificación de uso de corrección visual formulada en los exámenes médicos periódicos.',
        monthOffset: `${year}-09-10`
      }
    ],
    VISUAL: [
      {
        title: 'Inspección de confort visual y ubicación de pantallas de visualización de datos (PVD)',
        measureType: 'INSPECCION_PUESTO_TRABAJO',
        interventionDescription:
          'Revisión de distancia visual, altura de monitor y ausencia de deslumbramiento directo o reflejado.',
        monthOffset: `${year}-04-10`
      },
      {
        title: 'Taller de salud visual, lubricación ocular y pausas visuales activas',
        measureType: 'ADMINISTRATIVA_CAPACITACION',
        interventionDescription:
          'Promoción de hábitos de descanso visual durante jornadas continuas frente a computador o tareas de precisión.',
        monthOffset: `${year}-06-15`
      },
      {
        title: 'Seguimiento a exámenes de optometría / visiometría ocupacional',
        measureType: 'SEGUIMIENTO_EXAMENES_MEDICOS',
        interventionDescription:
          'Verificación del cumplimiento de recomendaciones optométricas y uso permanente de lentes formulados.',
        monthOffset: `${year}-09-10`
      }
    ],
    PSICOSOCIAL: [
      {
        title: 'Aplicación y análisis de diagnóstico de factores de riesgo psicosocial',
        measureType: 'INTERVENCION_PSICOSOCIAL',
        interventionDescription:
          'Evaluación de condiciones intralaborales, extralaborales e individuales por psicólogo especialista en SST (Res. 2764/2022).',
        monthOffset: `${year}-04-15`
      },
      {
        title: 'Taller de manejo del estrés, comunicación asertiva y desconexión laboral',
        measureType: 'INTERVENCION_PSICOSOCIAL',
        interventionDescription:
          'Jornada de fortalecimiento de habilidades de afrontamiento, liderazgo positivo y prevención del acoso laboral con apoyo del CCL.',
        monthOffset: `${year}-06-20`
      },
      {
        title: 'Seguimiento a indicadores de clima laboral, convivencia y ausentismo',
        measureType: 'SEGUIMIENTO_EXAMENES_MEDICOS',
        interventionDescription:
          'Evaluación de efectividad de las acciones psicosociales y acompañamiento a casos prioritarios.',
        monthOffset: `${year}-09-25`
      }
    ],
    QUIMICO: [
      {
        title: 'Inspección de almacenamiento químico, etiquetado SGA y Fichas de Datos de Seguridad (FDS)',
        measureType: 'INSPECCION_PUESTO_TRABAJO',
        interventionDescription:
          'Verificación de compatibilidad química, ventilación, rotulado SGA (Res. 0773/2021) y disponibilidad de FDS de 16 secciones.',
        monthOffset: `${year}-03-25`
      },
      {
        title: 'Capacitación en riesgo químico, lectura de FDS y uso de protección respiratoria/dérmica',
        measureType: 'ADMINISTRATIVA_CAPACITACION',
        interventionDescription:
          'Entrenamiento práctico en manipulación segura de sustancias químicas y atención de derrames.',
        monthOffset: `${year}-06-10`
      },
      {
        title: 'Seguimiento a espirometrías y pruebas paraclínicas del personal expuesto',
        measureType: 'SEGUIMIENTO_EXAMENES_MEDICOS',
        interventionDescription:
          'Verificación de evaluaciones médicas periódicas con énfasis respiratorio/toxicológico.',
        monthOffset: `${year}-09-15`
      }
    ],
    BIOLOGICO: [
      {
        title: 'Inspección de protocolos de bioseguridad, orden, aseo y disposición de residuos',
        measureType: 'INSPECCION_PUESTO_TRABAJO',
        interventionDescription:
          'Verificación de condiciones sanitarias, lavado de manos, desinfección y uso de elementos de bioseguridad.',
        monthOffset: `${year}-04-05`
      },
      {
        title: 'Capacitación en prevención de riesgo biológico y autocuidado',
        measureType: 'ADMINISTRATIVA_CAPACITACION',
        interventionDescription:
          'Socialización de medidas de bioseguridad, esquemas de vacunación aplicables y reporte de incidentes.',
        monthOffset: `${year}-06-18`
      },
      {
        title: 'Seguimiento a exámenes médicos periódicos y esquemas preventivos',
        measureType: 'SEGUIMIENTO_EXAMENES_MEDICOS',
        interventionDescription:
          'Control de cobertura de evaluaciones médicas del personal expuesto.',
        monthOffset: `${year}-09-20`
      }
    ],
    CARDIOVASCULAR_METABOLICO: [
      {
        title: 'Jornada de tamizaje de riesgo cardiovascular y promoción de estilos de vida saludables',
        measureType: 'SEGUIMIENTO_EXAMENES_MEDICOS',
        interventionDescription:
          'Control de tensión arterial, IMC, perfil lipídico/glicemia según profesiograma y orientación médica.',
        monthOffset: `${year}-04-20`
      },
      {
        title: 'Capacitación en nutrición saludable, actividad física y prevención de tabaquismo',
        measureType: 'ADMINISTRATIVA_CAPACITACION',
        interventionDescription:
          'Sensibilización en hábitos saludables y prevención de enfermedades crónicas no transmisibles.',
        monthOffset: `${year}-07-15`
      }
    ],
    VOZ: [
      {
        title: 'Capacitación en higiene vocal y técnicas de proyección de la voz',
        measureType: 'ADMINISTRATIVA_CAPACITACION',
        interventionDescription:
          'Taller práctico de calentamiento vocal, hidratación y pausas vocales para cargos con uso continuo de la voz.',
        monthOffset: `${year}-04-25`
      },
      {
        title: 'Seguimiento médico foniátrico / ocupacional a trabajadores expuestos',
        measureType: 'SEGUIMIENTO_EXAMENES_MEDICOS',
        interventionDescription:
          'Revisión de sintomatología disfónica y aplicación de recomendaciones.',
        monthOffset: `${year}-08-25`
      }
    ],
    OTRO: [
      {
        title: 'Inspección preventiva y verificación de controles en puestos de trabajo expuestos',
        measureType: 'INSPECCION_PUESTO_TRABAJO',
        interventionDescription:
          'Verificación en campo de la aplicación de controles en la fuente, el medio y el individuo.',
        monthOffset: `${year}-04-15`
      },
      {
        title: 'Capacitación específica en prevención del factor de riesgo y autocuidado',
        measureType: 'ADMINISTRATIVA_CAPACITACION',
        interventionDescription:
          'Socialización de estándares seguros de trabajo y medidas preventivas.',
        monthOffset: `${year}-06-20`
      },
      {
        title: 'Seguimiento a evaluaciones médicas ocupacionales y recomendaciones',
        measureType: 'SEGUIMIENTO_EXAMENES_MEDICOS',
        interventionDescription:
          'Control de cobertura de exámenes médicos periódicos de la población objeto.',
        monthOffset: `${year}-09-15`
      }
    ]
  };

  const list = templatesByRisk[params.category] || templatesByRisk.OTRO;
  return list.map((item, idx) => ({
    id: `pve-act-init-${Date.now()}-${idx}`,
    programId: params.programId,
    title: item.title,
    measureType: item.measureType,
    interventionDescription: item.interventionDescription,
    scheduledDate: item.monthOffset,
    responsible: params.responsible,
    coveredWorkersCount: baseCount,
    status: 'PENDIENTE',
    linkedHazardId: params.linkedHazardId
  }));
}

/**
 * Garantiza que cualquier programa PVE (incluso creado antes de esta actualización)
 * cuente siempre con los 9 capítulos obligatorios completos para visualizar, editar e imprimir.
 */
export function resolvePveSections(
  program: EpidemiologicalSurveillanceProgram,
  orgName?: string
): PveStructuredDocumentSections {
  const defaults = buildSuggestedPveSections({
    category: program.riskCategory,
    orgName,
    hazardSummary: program.priorityHazardSummary,
    targetRoles: (program.targetPopulationRoles || []).join(', '),
    targetWorkersCount: program.targetWorkersCount,
    coveredWorkersCount: program.coveredWorkersCount,
    responsible: program.responsible,
    customObjective: program.objective
  });

  if (!program.pveSections) {
    return defaults;
  }

  return {
    objectives: program.pveSections.objectives || defaults.objectives,
    scope: program.pveSections.scope || defaults.scope,
    responsibilities: program.pveSections.responsibilities || defaults.responsibilities,
    legalFramework: program.pveSections.legalFramework || defaults.legalFramework,
    conceptualFramework: program.pveSections.conceptualFramework || defaults.conceptualFramework,
    methodology: program.pveSections.methodology || defaults.methodology,
    targetPopulationCharacteristics:
      program.pveSections.targetPopulationCharacteristics || defaults.targetPopulationCharacteristics,
    allocatedResources: program.pveSections.allocatedResources || defaults.allocatedResources,
    programEvaluation: program.pveSections.programEvaluation || defaults.programEvaluation
  };
}

