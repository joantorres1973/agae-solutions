// src/lib/pat-resolver.ts
// Motor de Interconexión Automática del SG-SST:
// Conecta actividades de Mi Gestión con el Plan Anual de Trabajo (PAT - Estándar 2.1.4)
// y los módulos operativos oficiales (COPASST, Inspecciones, Capacitación, ACPM, etc.)

import { AnnualPlanCategory, LinkedModuleReference } from '@/types/annual-work-plan';

export interface ResolvedPatModuleLink {
  category: AnnualPlanCategory;
  categoryLabel: string;
  linkedModule: LinkedModuleReference;
  targetTab: string;
  targetSubTab?: string;
  displayModule: string;
  displaySubtitle: string;
  legalBasis: string;
  objective: string;
  methodology: string;
  verificationCriterion: string;
  expectedEvidences: string;
}

export function resolvePatCategoryAndModule(
  type?: string,
  linkedCode?: string,
  module?: string
): ResolvedPatModuleLink {
  const code = (linkedCode || '').trim();
  const rawType = (type || '').toUpperCase();
  const rawModule = (module || 'SST').toUpperCase();

  // 1. COPASST / Vigía (Estándares 1.1.6, 1.1.7)
  if (
    code.startsWith('1.1.6') ||
    code.startsWith('1.1.7') ||
    code.toLowerCase().includes('copasst') ||
    code.toLowerCase().includes('vigia')
  ) {
    return {
      category: 'COMITES_PARTICIPACION',
      categoryLabel: 'Comités de Participación (COPASST / Vigía)',
      linkedModule: { code: 'COMMITTEES', label: 'COPASST / Vigía (1.1.6)' },
      targetTab: 'sst',
      targetSubTab: 'COMMITTEES',
      displayModule: 'COPASST / Vigía',
      displaySubtitle: `Comités Paritarios • Estándar ${code || '1.1.6'}`,
      legalBasis: 'Resolución 0312 de 2019 Estándar 1.1.6 y Decreto 1072 de 2015 Art. 2.2.4.6.12 num 10',
      objective: 'Garantizar el funcionamiento activo, reuniones mensuales y verificación de compromisos del COPASST / Vigía de SST.',
      methodology: 'Sesión ordinaria/extraordinaria de comité con orden del día, verificación de quórum y acta suscrita.',
      verificationCriterion: 'Actas mensuales firmadas al 100% y cumplimiento del cronograma de reuniones.',
      expectedEvidences: 'Acta de reunión mensual firmada por representantes de trabajadores y empleador con plan de compromisos.'
    };
  }

  // 2. Comité de Convivencia Laboral (Estándar 1.1.8)
  if (
    code.startsWith('1.1.8') ||
    code.toLowerCase().includes('convivencia') ||
    code.toLowerCase().includes('ccl')
  ) {
    return {
      category: 'COMITES_PARTICIPACION',
      categoryLabel: 'Comités de Participación (Comité Convivencia Laboral)',
      linkedModule: { code: 'CCL', label: 'Comité Convivencia Laboral (1.1.8)' },
      targetTab: 'sst',
      targetSubTab: 'CCL',
      displayModule: 'Convivencia Laboral',
      displaySubtitle: `Comité de Convivencia • Estándar ${code || '1.1.8'}`,
      legalBasis: 'Resolución 652 de 2012, Resolución 1356 de 2012 y Resolución 0312 de 2019 Estándar 1.1.8',
      objective: 'Fomentar un clima laboral armónico, preventivo y tramitar quejas que puedan constituir acoso laboral.',
      methodology: 'Reuniones trimestrales ordinarias, seguimiento confidencial de casos y talleres de clima organizacional.',
      verificationCriterion: 'Reuniones periódicas registradas en actas y confidencialidad garantizada.',
      expectedEvidences: 'Actas de reunión del Comité de Convivencia Laboral debidamente suscritas por los miembros.'
    };
  }

  // 3. Capacitación & Entrenamiento (Estándares 2.1.2, 1.2.1, 2.1.3)
  if (
    code.startsWith('2.1.2') ||
    code.startsWith('1.2.1') ||
    code.startsWith('2.1.3') ||
    rawType === 'CAPACITACION' ||
    code.toLowerCase().includes('capacitac') ||
    code.toLowerCase().includes('induccion')
  ) {
    return {
      category: 'CAPACITACION_ENTRENAMIENTO',
      categoryLabel: 'Capacitación y Entrenamiento en SST',
      linkedModule: { code: 'TRAINING', label: 'Capacitaciones & Inducción (2.1.2)' },
      targetTab: 'capacitacion',
      targetSubTab: 'TRAINING',
      displayModule: 'Capacitación',
      displaySubtitle: `Programa de Capacitación • Estándar ${code || '2.1.2'}`,
      legalBasis: 'Resolución 0312 de 2019 Estándar 2.1.2 y Decreto 1072 de 2015 Art. 2.2.4.6.11',
      objective: 'Fortalecer competencias, conocimientos técnicos y hábitos de trabajo seguro en la población trabajadora.',
      methodology: 'Taller teórico-práctico presencial/virtual con evaluación formativa y firma de asistencia.',
      verificationCriterion: 'Cobertura >= 85% de trabajadores convocados y calificación promedio aprobatoria >= 80%.',
      expectedEvidences: 'Lista de asistencia con firmas autógrafas/digitales, registros de evaluación y memorias.'
    };
  }

  // 4. Inspecciones Planeadas de Seguridad (Estándares 4.1.1, 4.2.4, 4.2.1)
  if (
    code.startsWith('4.1.1') ||
    code.startsWith('4.2.4') ||
    code.startsWith('4.2.1') ||
    rawType === 'INSPECCION' ||
    code.toLowerCase().includes('inspec')
  ) {
    return {
      category: 'INSPECCIONES_SEGURIDAD',
      categoryLabel: 'Inspecciones Planeadas de Seguridad',
      linkedModule: { code: 'INSPECTIONS', label: 'Inspecciones Planeadas (4.1.1)' },
      targetTab: 'inspecciones',
      targetSubTab: 'INSPECTIONS',
      displayModule: 'Inspecciones',
      displaySubtitle: `Inspección de Seguridad • Estándar ${code || '4.1.1'}`,
      legalBasis: 'Resolución 0312 de 2019 Estándar 4.1.1 y Decreto 1072 de 2015 Art. 2.2.4.6.12 num 14',
      objective: 'Detectar sistemáticamente actos y condiciones subestándar en instalaciones, máquinas, herramientas y puestos.',
      methodology: 'Recorrido técnico sistemático con lista de chequeo digital móvil y toma de evidencia fotográfica.',
      verificationCriterion: 'Ejecución del 100% de la inspección programada y gestión de hallazgos en ACPM.',
      expectedEvidences: 'Informe técnico de inspección firmado con registro fotográfico georreferenciado y hallazgos.'
    };
  }

  // 5. Mejora Continua y Acciones Correctivas (Estándares 7.1.1 al 7.1.4)
  if (
    code.startsWith('7.1.1') ||
    code.startsWith('7.1.2') ||
    code.startsWith('7.1.3') ||
    code.startsWith('7.1.4') ||
    rawType === 'ACPM' ||
    code.toLowerCase().includes('mejora') ||
    code.toLowerCase().includes('correctiv')
  ) {
    return {
      category: 'MEJORA_CONTINUA_ACPM',
      categoryLabel: 'Mejora Continua y Acciones ACPM',
      linkedModule: { code: 'IMPROVEMENT', label: 'Mejora Continua & ACPM (7.1.1)' },
      targetTab: 'acpm',
      targetSubTab: 'IMPROVEMENT',
      displayModule: 'ACPM / Mejora',
      displaySubtitle: `Mejora Continua • Estándar ${code || '7.1.1'}`,
      legalBasis: 'Resolución 0312 de 2019 Estándar 7.1.1 y Decreto 1072 de 2015 Art. 2.2.4.6.33 y 2.2.4.6.34',
      objective: 'Cerrar desviaciones, no conformidades y oportunidades de mejora identificadas en auditorías e inspecciones.',
      methodology: 'Análisis de causa raíz con metodología 5 Porqués / Diagrama de Ishikawa y formulación de acciones.',
      verificationCriterion: 'Eficacia verificada a los 30/60 días sin recurrencia del evento causal.',
      expectedEvidences: 'Ficha de acción preventiva/correctiva/mejora con evidencias de cierre y verificación de eficacia.'
    };
  }

  // 6. Matriz de Peligros y Valoración de Riesgos GTC-45 (Estándares 4.1.2, 4.1.3)
  if (
    code.startsWith('4.1.2') ||
    code.startsWith('4.1.3') ||
    code.startsWith('4.1.4') ||
    code.toLowerCase().includes('gtc45') ||
    code.toLowerCase().includes('matriz') ||
    code.toLowerCase().includes('peligro') ||
    code.toLowerCase().includes('riesgo')
  ) {
    return {
      category: 'PELIGROS_RIESGOS_GTC45',
      categoryLabel: 'Identificación de Peligros y Valoración de Riesgos',
      linkedModule: { code: 'MATRIX', label: 'Matriz Peligros / IPEVR (4.1.2)' },
      targetTab: 'riesgos',
      targetSubTab: 'MATRIX',
      displayModule: 'Matriz IPEVR',
      displaySubtitle: `Identificación de Peligros • Estándar ${code || '4.1.2'}`,
      legalBasis: 'Resolución 0312 de 2019 Estándar 4.1.2 y Decreto 1072 de 2015 Art. 2.2.4.6.15',
      objective: 'Identificar peligros en todas las actividades, valorar riesgos y determinar medidas de intervención jerárquicas.',
      methodology: 'Metodología GTC 45:2012 con participación de trabajadores y revisión de puestos críticos.',
      verificationCriterion: 'Matriz actualizada al 100% de los puestos de trabajo y validada por el Responsable del SG-SST.',
      expectedEvidences: 'Matriz IPEVR en formato técnico firmada, con jerarquía de controles y socializada al personal.'
    };
  }

  // 7. Preparación, Prevención y Respuesta ante Emergencias (Estándar 5.1.1)
  if (
    code.startsWith('5.1.1') ||
    code.startsWith('5.1.2') ||
    code.toLowerCase().includes('emergenc') ||
    code.toLowerCase().includes('simulacro') ||
    code.toLowerCase().includes('brigada')
  ) {
    return {
      category: 'EMERGENCIAS_PREPARACION',
      categoryLabel: 'Prevención, Preparación y Respuesta ante Emergencias',
      linkedModule: { code: 'EMERGENCY', label: 'Plan de Emergencias (5.1.1)' },
      targetTab: 'sst',
      targetSubTab: 'EMERGENCY',
      displayModule: 'Emergencias',
      displaySubtitle: `Plan de Emergencias • Estándar ${code || '5.1.1'}`,
      legalBasis: 'Resolución 0312 de 2019 Estándar 5.1.1 y Decreto 1072 de 2015 Art. 2.2.4.6.25',
      objective: 'Garantizar la preparación operativa de las brigadas y el plan de contingencia ante eventos adversos.',
      methodology: 'Entrenamiento teórico-práctico de brigadistas, inspección de rutas y/o simulacro de evacuación.',
      verificationCriterion: 'Brigada entrenada y tiempo de respuesta en simulacro dentro de los parámetros esperados.',
      expectedEvidences: 'Informe técnico de simulacro, actas de conformación de brigada y certificados de capacitación.'
    };
  }

  // 8. Medicina Preventiva, del Trabajo y SVE (Estándares 3.1.1, 3.1.2, 3.2.1, 3.3.1)
  if (
    code.startsWith('3.1.1') ||
    code.startsWith('3.2.1') ||
    code.startsWith('3.3.1') ||
    code.startsWith('3.1.4') ||
    code.toLowerCase().includes('salud') ||
    code.toLowerCase().includes('medicina') ||
    code.toLowerCase().includes('profesiograma')
  ) {
    return {
      category: 'MEDICINA_SALUD_PREVENCION',
      categoryLabel: 'Medicina Preventiva y del Trabajo',
      linkedModule: { code: 'HEALTH', label: 'Medicina Laboral & SVE (3.1.1)' },
      targetTab: 'sst',
      targetSubTab: 'HEALTH',
      displayModule: 'Medicina y Salud',
      displaySubtitle: `Medicina y Salud • Estándar ${code || '3.1.1'}`,
      legalBasis: 'Resolución 0312 de 2019 Estándar 3.1.1 y Decreto 1072 de 2015 Art. 2.2.4.6.24',
      objective: 'Monitorear la salud ocupacional, realizar exámenes médicos periódicos y vigilar factores de riesgo biológico/ergonómico.',
      methodology: 'Profesiogramas por cargo, jornadas de exámenes ocupacionales y análisis de conceptos de aptitud.',
      verificationCriterion: '100% de trabajadores evaluados con certificado médico y recomendaciones implementadas.',
      expectedEvidences: 'Diagnóstico general de salud consolidado por IPS y custodia documental de historias clínicas.'
    };
  }

  // 9. Auditoría y Revisión por la Alta Dirección (Estándar 6.1.1)
  if (
    code.startsWith('6.1.1') ||
    code.startsWith('6.1.2') ||
    code.startsWith('6.1.3') ||
    code.startsWith('6.1.4') ||
    rawType === 'AUDITORIA' ||
    code.toLowerCase().includes('auditor') ||
    code.toLowerCase().includes('direccion')
  ) {
    return {
      category: 'AUDITORIA_REVISION_DIRECCION',
      categoryLabel: 'Auditoría y Revisión por la Alta Dirección',
      linkedModule: { code: 'VERIFICATION', label: 'Auditoría & Revisión Directiva (6.1.1)' },
      targetTab: 'sst',
      targetSubTab: 'VERIFICATION',
      displayModule: 'Auditoría SST',
      displaySubtitle: `Auditoría y Revisión • Estándar ${code || '6.1.1'}`,
      legalBasis: 'Resolución 0312 de 2019 Estándar 6.1.1 y Decreto 1072 de 2015 Art. 2.2.4.6.29 al 31',
      objective: 'Evaluar el grado de cumplimiento, eficacia y desempeño del SG-SST mediante auditoría anual planificada.',
      methodology: 'Auditoría interna integral con listas de verificación, muestreo de evidencias y entrevistas.',
      verificationCriterion: 'Informe formal presentado ante la Alta Dirección y formulación de planes de acción.',
      expectedEvidences: 'Plan de auditoría, informe final con hallazgos y acta de revisión firmada por Gerencia.'
    };
  }

  // 10. Matriz de Requisitos Legales (Estándar 2.7.1)
  if (code.startsWith('2.7.1') || code.toLowerCase().includes('legal')) {
    return {
      category: 'REQUISITOS_LEGALES',
      categoryLabel: 'Requisitos Legales y Normativos',
      linkedModule: { code: 'LEGAL_MATRIX', label: 'Matriz Legal (2.7.1)' },
      targetTab: 'sst',
      targetSubTab: 'LEGAL_MATRIX',
      displayModule: 'Matriz Legal',
      displaySubtitle: `Requisitos Legales • Estándar ${code || '2.7.1'}`,
      legalBasis: 'Resolución 0312 de 2019 Estándar 2.7.1 y Decreto 1072 de 2015 Art. 2.2.4.6.12 num 15',
      objective: 'Mantener identificada, clasificada y evaluada la totalidad de la normatividad legal en SST aplicable.',
      methodology: 'Revisión periódica de boletines oficiales, calificación de cumplimiento y soportes de evidencia.',
      verificationCriterion: 'Porcentaje de cumplimiento legal >= 90% y planes de acción para normas en proceso.',
      expectedEvidences: 'Matriz legal actualizada con evaluación de cumplimiento y soportes archivados.'
    };
  }

  // 11. Indicadores del SG-SST (Estándar 3.1.2)
  if (
    code.startsWith('3.1.2') ||
    code.startsWith('4.2.5') ||
    code.toLowerCase().includes('indicador') ||
    code.toLowerCase().includes('metas')
  ) {
    return {
      category: 'INDICADORES_OBJETIVOS',
      categoryLabel: 'Medición, Indicadores y Objetivos de SST',
      linkedModule: { code: 'EPIDEMIOLOGY', label: 'Indicadores Mínimos (3.1.2)' },
      targetTab: 'sst',
      targetSubTab: 'EPIDEMIOLOGY',
      displayModule: 'Indicadores SST',
      displaySubtitle: `Gestión de Indicadores • Estándar ${code || '3.1.2'}`,
      legalBasis: 'Resolución 0312 de 2019 Estándar 3.1.2 y Decreto 1072 de 2015 Art. 2.2.4.6.19 al 22',
      objective: 'Monitorear la evolución y resultado de las metas del SG-SST mediante indicadores de estructura, proceso y resultado.',
      methodology: 'Consolidación mensual de estadísticas de accidentalidad, enfermedad y ejecución del plan de trabajo.',
      verificationCriterion: 'Fichas técnicas de indicadores diligenciadas y analizadas con el COPASST.',
      expectedEvidences: 'Informe mensual de indicadores de severidad, frecuencia, ausentismo y cumplimiento del PAT.'
    };
  }

  // 12. Mantenimiento Preventivo y Correctivo
  if (rawType === 'MANTENIMIENTO' || code.toLowerCase().includes('mantenimiento')) {
    return {
      category: 'INSPECCIONES_SEGURIDAD',
      categoryLabel: 'Mantenimiento Preventivo y Condiciones de Seguridad',
      linkedModule: { code: 'DOCUMENTATION', label: 'Mantenimiento Preventivo' },
      targetTab: 'sst',
      targetSubTab: 'DOCUMENTATION',
      displayModule: 'Mantenimiento',
      displaySubtitle: 'Mantenimiento Preventivo • SG-SST',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.24 num 2 y Res. 0312 de 2019 Estándar 4.1.1',
      objective: 'Garantizar el óptimo estado de conservación y operatividad segura de maquinaria, equipos e instalaciones.',
      methodology: 'Ejecución técnica según cronograma de mantenimiento y especificaciones del fabricante.',
      verificationCriterion: 'Órdenes de mantenimiento ejecutadas en fecha con pruebas funcionales aprobadas.',
      expectedEvidences: 'Órdenes de trabajo técnicas firmadas con reporte de repuestos y calibraciones realizadas.'
    };
  }

  // 13. Sistemas externos: PESV
  if (rawModule === 'PESV') {
    return {
      category: 'ACTIVIDADES_ADICIONALES_EVAL_INICIAL',
      categoryLabel: 'Plan Estratégico de Seguridad Vial (PESV)',
      linkedModule: { code: 'DOCUMENTATION', label: 'Seguridad Vial (PESV)' },
      targetTab: 'pesv',
      displayModule: 'Activos / PESV',
      displaySubtitle: 'Plan Estratégico de Seguridad Vial (Res. 40595/22)',
      legalBasis: 'Resolución 40595 de 2022 y Ley 1503 de 2011',
      objective: 'Prevenir la ocurrencia de accidentes viales en desplazamientos misionales y laborales in itinere.',
      methodology: 'Inspección preoperacional diaria de vehículos y capacitación continua a conductores.',
      verificationCriterion: 'Cumplimiento de los 24 pasos del PESV según nivel de aplicación de la empresa.',
      expectedEvidences: 'Hojas de vida de vehículos, listas preoperacionales y registros de inspección técnico-mecánica.'
    };
  }

  // 14. Sistemas externos: Ambiental
  if (rawModule === 'ENVIRONMENTAL') {
    return {
      category: 'ACTIVIDADES_ADICIONALES_EVAL_INICIAL',
      categoryLabel: 'Gestión Ambiental y Sostenibilidad',
      linkedModule: { code: 'DOCUMENTATION', label: 'Gestión Ambiental' },
      targetTab: 'ambiental',
      displayModule: 'Gestión Ambiental',
      displaySubtitle: 'Gestión de Residuos, Huella de Carbono y Recursos (ISO 14001)',
      legalBasis: 'Decreto 1076 de 2015 y Norma Técnica ISO 14001:2015',
      objective: 'Reducir la huella de carbono, optimizar residuos y garantizar cumplimiento de vertimientos/emisiones.',
      methodology: 'Monitoreo de consumos de agua/energía, pesaje mensual de PGIRS y disposición certificada.',
      verificationCriterion: '100% de residuos peligrosos entregados a gestores autorizados con certificado.',
      expectedEvidences: 'Manifiestos de recolección de RESPEL, actas de destrucción y planillas de pesaje PGIRS.'
    };
  }

  // 15. Sistemas externos: ISO / Calidad
  if (rawModule.startsWith('ISO')) {
    return {
      category: 'ORGANIZACION_ADMINISTRACION',
      categoryLabel: 'Sistemas Integrados de Gestión (ISO)',
      linkedModule: { code: 'DOCUMENTATION', label: 'Sistemas ISO' },
      targetTab: 'iso',
      displayModule: 'Sistemas ISO',
      displaySubtitle: 'Gestión de la Calidad y Procesos (ISO 9001 / 45001)',
      legalBasis: 'Normas ISO 9001:2015 e ISO 45001:2018',
      objective: 'Garantizar la satisfacción de clientes y partes interesadas mediante procesos estandarizados.',
      methodology: 'Ciclo PHVA, control de procesos operativos y análisis de riesgos organizacionales.',
      verificationCriterion: 'Eficacia de los procesos y conformidad con los requisitos de la norma.',
      expectedEvidences: 'Procedimientos formalizados, registros de liberación y actas de comité de calidad.'
    };
  }

  // 16. Default: Plan Anual de Trabajo SG-SST (Estándar 2.1.4)
  return {
    category: 'ORGANIZACION_ADMINISTRACION',
    categoryLabel: 'Plan Anual de Trabajo (Estándar 2.1.4)',
    linkedModule: { code: 'DOCUMENTATION', label: 'Plan Anual de Trabajo (2.1.4)' },
    targetTab: 'sst',
    targetSubTab: 'ANNUAL_PLAN',
    displayModule: 'Plan Anual',
    displaySubtitle: `Plan Anual SST • Estándar ${code || '2.1.4'}`,
    legalBasis: 'Resolución 0312 de 2019 Estándar 2.1.4 y Decreto 1072 de 2015 Art. 2.2.4.6.8 num 7',
    objective: 'Planear y ejecutar el cronograma anual de actividades para la prevención de riesgos y mejora del SG-SST.',
    methodology: 'Planificación anual basada en prioridades, recursos aprobados y metas de la vigencia.',
    verificationCriterion: 'Cumplimiento del cronograma mensual con evidencias documentales auditables.',
    expectedEvidences: 'Registro documental de la actividad formalizado y archivado con visto bueno del responsable.'
  };
}
