// src/lib/annual-work-plan-mock.ts
// Centro Operativo y Generador del Plan Anual de Trabajo SG-SST (Estándar 2.1.4)
import {
  AnnualPlanCategory,
  AnnualPlanActivityItem,
  AnnualWorkPlanDocument,
  AnnualPlanCalculatedMetrics,
  MonthScheduleItem,
  LegalRequirementType,
  ActivityPeriodicity
} from '@/types/annual-work-plan';

export const ANNUAL_PLAN_CATEGORY_INFO: Record<
  AnnualPlanCategory,
  { label: string; shortLabel: string; color: string; description: string }
> = {
  ORGANIZACION_ADMINISTRACION: {
    label: 'Organización y Administración del SG-SST',
    shortLabel: 'Organización & Admin',
    color: 'emerald',
    description: 'Estructuración institucional, diseño de políticas, asignación de roles y actualización del sistema.'
  },
  RESPONSABILIDADES_RECURSOS: {
    label: 'Asignación de Responsabilidades y Recursos',
    shortLabel: 'Responsabilidades & Recursos',
    color: 'blue',
    description: 'Rendición de cuentas, asignación formal de presupuesto y dotación de recursos físicos y tecnológicos.'
  },
  PELIGROS_RIESGOS_GTC45: {
    label: 'Identificación de Peligros, Evaluación y Valoración de Riesgos',
    shortLabel: 'Peligros & GTC 45',
    color: 'amber',
    description: 'Actualización de matriz GTC 45, mediciones higiénicas y priorización de controles jerárquicos.'
  },
  REQUISITOS_LEGALES: {
    label: 'Cumplimiento de Requisitos Legales',
    shortLabel: 'Requisitos Legales',
    color: 'indigo',
    description: 'Actualización y evaluación de cumplimiento de la Matriz Legal SST conforme a normas vigentes.'
  },
  CAPACITACION_ENTRENAMIENTO: {
    label: 'Capacitación, Inducción y Reinducción en SST',
    shortLabel: 'Capacitación & Inducción',
    color: 'purple',
    description: 'Programa anual de inducción, reinducción, cursos normativos de 50 horas y brigadistas.'
  },
  MEDICINA_SALUD_PREVENCION: {
    label: 'Medicina Preventiva y del Trabajo, Promoción y Prevención',
    shortLabel: 'Medicina Laboral & SVE',
    color: 'teal',
    description: 'Exámenes ocupacionales de ingreso, periódicos y retiro, sistemas de vigilancia epidemiológica y estilos de vida.'
  },
  INSPECCIONES_SEGURIDAD: {
    label: 'Inspecciones de Seguridad y Condiciones de Trabajo',
    shortLabel: 'Inspecciones de Seguridad',
    color: 'sky',
    description: 'Inspecciones planeadas de puestos, extintores, botiquines, EPP y orden/limpieza con el COPASST.'
  },
  EMERGENCIAS_PREPARACION: {
    label: 'Preparación, Prevención y Respuesta ante Emergencias',
    shortLabel: 'Emergencias & Brigada',
    color: 'rose',
    description: 'Planes de evacuación, dotación y entrenamiento de brigadistas, simulacros anuales evaluados.'
  },
  COMITES_PARTICIPACION: {
    label: 'Comités y Participación de los Trabajadores (COPASST / CCL)',
    shortLabel: 'COPASST & Convivencia',
    color: 'violet',
    description: 'Reuniones mensuales ordinarias, seguimiento a actas, comités de convivencia laboral y mecanismos de consulta.'
  },
  INVESTIGACION_ATEL: {
    label: 'Investigación de Incidentes, Accidentes y Enfermedades Laborales',
    shortLabel: 'Investigación ATEL',
    color: 'red',
    description: 'Reporte a ARL en 48 horas (FURAT), investigación con equipo investigador (Res. 1401) y lecciones aprendidas.'
  },
  INDICADORES_OBJETIVOS: {
    label: 'Seguimiento de Indicadores y Objetivos del SG-SST',
    shortLabel: 'Indicadores & Metas',
    color: 'cyan',
    description: 'Cálculo periódico de indicadores mínimos (Res. 0312 Art. 30) y de Estructura, Proceso y Resultado (Dec. 1072).'
  },
  AUDITORIA_REVISION_DIRECCION: {
    label: 'Auditoría Interna Anual y Revisión por la Alta Dirección',
    shortLabel: 'Auditoría & Alta Dirección',
    color: 'slate',
    description: 'Auditoría interna con participación del COPASST y rendición anual ante la Gerencia General.'
  },
  MEJORA_CONTINUA_ACPM: {
    label: 'Acciones Correctivas, Preventivas y de Mejora Continua (ACPM)',
    shortLabel: 'Mejora Continua ACPM',
    color: 'emerald',
    description: 'Gestión de no conformidades con análisis Ishikawa/5 Porqués y verificación sistemática de eficacia.'
  },
  ACTIVIDADES_ADICIONALES_EVAL_INICIAL: {
    label: 'Actividades Adicionales Derivadas de Evaluación Inicial',
    shortLabel: 'Planes Especiales / Brechas',
    color: 'orange',
    description: 'Cierre de brechas detectadas en la autoevaluación de estándares y requerimientos específicos de la empresa.'
  }
};

export const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export const MONTH_SHORT_NAMES = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
];

export const PERIODICITY_OPTIONS: Array<{
  value: ActivityPeriodicity;
  label: string;
  description: string;
  defaultMonths?: number[];
}> = [
  { value: 'UNICA', label: 'Única', description: 'Ejecución puntual en una única fecha programada' },
  { value: 'DIARIA', label: 'Diaria', description: 'Control u operación diaria recurrente' },
  { value: 'SEMANAL', label: 'Semanal', description: 'Ejecución semanal recurrente' },
  { value: 'MENSUAL', label: 'Mensual', description: '12 ejecuciones independientes en el año (Ene-Dic)', defaultMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  { value: 'BIMESTRAL', label: 'Bimestral', description: '6 ejecuciones independientes en el año (c/2 meses)', defaultMonths: [2, 4, 6, 8, 10, 12] },
  { value: 'TRIMESTRAL', label: 'Trimestral', description: '4 ejecuciones independientes en el año (c/3 meses)', defaultMonths: [3, 6, 9, 12] },
  { value: 'SEMESTRAL', label: 'Semestral', description: '2 ejecuciones independientes en el año (c/6 meses)', defaultMonths: [6, 12] },
  { value: 'ANUAL', label: 'Anual', description: 'Mínimo 1 ejecución anual en la vigencia' },
  { value: 'PERSONALIZADA', label: 'Personalizada', description: 'Fechas específicas seleccionadas por el profesional' }
];

export function formatPeriodicityLabel(periodicity: ActivityPeriodicity): string {
  if (periodicity === 'PUNTUAL' || periodicity === 'UNICA') return 'Única';
  const found = PERIODICITY_OPTIONS.find(o => o.value === periodicity);
  return found ? found.label : periodicity;
}

// Rango numérico de frecuencia (mayor valor = mayor frecuencia en el año)
export const PERIODICITY_FREQUENCY_RANK: Record<ActivityPeriodicity, number> = {
  DIARIA: 365,
  SEMANAL: 52,
  MENSUAL: 12,
  BIMESTRAL: 6,
  TRIMESTRAL: 4,
  SEMESTRAL: 2,
  ANUAL: 1,
  UNICA: 1,
  PUNTUAL: 1,
  PERSONALIZADA: 2
};

export interface LegalPeriodicityRule {
  minPeriodicity: ActivityPeriodicity;
  minOccurrencesPerYear: number;
  legalBasis: string;
  referenceText: string;
  strictEnforcement: boolean; // Si true, impide que el usuario configure una periodicidad inferior a la legal
}

export const LEGAL_PERIODICITY_RULES: Record<AnnualPlanCategory, LegalPeriodicityRule> = {
  ORGANIZACION_ADMINISTRACION: {
    minPeriodicity: 'ANUAL',
    minOccurrencesPerYear: 1,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.5 y Res. 0312 de 2019 Est. 2.1.1',
    referenceText: 'La Política y Objetivos del SG-SST deben revisarse como mínimo una (1) vez al año.',
    strictEnforcement: true
  },
  RESPONSABILIDADES_RECURSOS: {
    minPeriodicity: 'ANUAL',
    minOccurrencesPerYear: 1,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 num. 3 y Res. 0312 de 2019 Est. 2.6.1',
    referenceText: 'La rendición de cuentas del SG-SST y asignación de recursos debe realizarse como mínimo una (1) vez al año.',
    strictEnforcement: true
  },
  PELIGROS_RIESGOS_GTC45: {
    minPeriodicity: 'ANUAL',
    minOccurrencesPerYear: 1,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.15 y Res. 0312 de 2019 Est. 4.1.1',
    referenceText: 'La identificación de peligros y valoración de riesgos (IPERV) debe actualizarse como mínimo una (1) vez al año o ante accidentes mortales/cambios en procesos.',
    strictEnforcement: true
  },
  REQUISITOS_LEGALES: {
    minPeriodicity: 'ANUAL',
    minOccurrencesPerYear: 1,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.12 num. 15 y Res. 0312 de 2019 Est. 2.7.1',
    referenceText: 'La Matriz Legal debe actualizarse como mínimo anualmente y cuando se expidan nuevas disposiciones aplicables.',
    strictEnforcement: true
  },
  CAPACITACION_ENTRENAMIENTO: {
    minPeriodicity: 'ANUAL',
    minOccurrencesPerYear: 1,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.11 y Res. 0312 de 2019 Est. 1.2.1 - 1.2.2',
    referenceText: 'El programa de capacitación y la reinducción deben revisarse y ejecutarse mínimo una (1) vez al año con participación del COPASST.',
    strictEnforcement: false
  },
  MEDICINA_SALUD_PREVENCION: {
    minPeriodicity: 'ANUAL',
    minOccurrencesPerYear: 1,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.24, Res. 0312 de 2019 Est. 3.1.1-3.1.7 y Res. 1843 de 2025',
    referenceText: 'El diagnóstico de condiciones de salud y el seguimiento a programas de medicina preventiva y PVE deben evaluarse como mínimo anualmente.',
    strictEnforcement: false
  },
  INSPECCIONES_SEGURIDAD: {
    minPeriodicity: 'ANUAL',
    minOccurrencesPerYear: 1,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.24 y Res. 0312 de 2019 Est. 4.2.3',
    referenceText: 'Las inspecciones sistemáticas a instalaciones, maquinaria o equipos deben ejecutarse según el cronograma definido con participación del COPASST.',
    strictEnforcement: false
  },
  EMERGENCIAS_PREPARACION: {
    minPeriodicity: 'ANUAL',
    minOccurrencesPerYear: 1,
    legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 num. 11 y Res. 0312 de 2019 Est. 5.1.1',
    referenceText: 'Se deben realizar simulacros de prevención y respuesta ante emergencias como mínimo una (1) vez al año.',
    strictEnforcement: true
  },
  COMITES_PARTICIPACION: {
    minPeriodicity: 'TRIMESTRAL',
    minOccurrencesPerYear: 4,
    legalBasis: 'Res. 2013 de 1986 Art. 7 (COPASST: Mensual) y Res. 652/1356 de 2012 (CCL: Trimestral)',
    referenceText: 'Norma exigida: Reuniones ordinarias de COPASST mínimo MENSUAL (12/año) y Comité de Convivencia Laboral mínimo TRIMESTRAL (4/año).',
    strictEnforcement: true
  },
  INVESTIGACION_ATEL: {
    minPeriodicity: 'UNICA',
    minOccurrencesPerYear: 1,
    legalBasis: 'Resolución 1401 de 2007 Art. 4 y Decreto 1072 de 2015 Art. 2.2.4.6.32',
    referenceText: 'Plazo legal improrrogable: Investigar todos los incidentes y accidentes de trabajo dentro de los quince (15) días siguientes a su ocurrencia.',
    strictEnforcement: false
  },
  INDICADORES_OBJETIVOS: {
    minPeriodicity: 'ANUAL',
    minOccurrencesPerYear: 1,
    legalBasis: 'Resolución 0312 de 2019 Art. 30 y Decreto 1072 de 2015 Arts. 2.2.4.6.19 al 2.2.4.6.22',
    referenceText: 'Los 6 indicadores mínimos de SST deben evaluarse periódicamente y consolidarse como mínimo al cierre anual.',
    strictEnforcement: true
  },
  AUDITORIA_REVISION_DIRECCION: {
    minPeriodicity: 'ANUAL',
    minOccurrencesPerYear: 1,
    legalBasis: 'Decreto 1072 de 2015 Arts. 2.2.4.6.29 y 2.2.4.6.31 (Est. 6.1.2 y 6.1.3)',
    referenceText: 'La Auditoría Interna y la Revisión por la Alta Dirección deben realizarse como mínimo una (1) vez al año.',
    strictEnforcement: true
  },
  MEJORA_CONTINUA_ACPM: {
    minPeriodicity: 'UNICA',
    minOccurrencesPerYear: 1,
    legalBasis: 'Decreto 1072 de 2015 Arts. 2.2.4.6.33 y 2.2.4.6.34 (Est. 7.1.1)',
    referenceText: 'Las acciones preventivas, correctivas y de mejora deben ejecutarse y verificarse dentro de los plazos establecidos en el plan de acción.',
    strictEnforcement: false
  },
  ACTIVIDADES_ADICIONALES_EVAL_INICIAL: {
    minPeriodicity: 'ANUAL',
    minOccurrencesPerYear: 1,
    legalBasis: 'Resolución 0312 de 2019 Arts. 27 y 28',
    referenceText: 'La autoevaluación de Estándares Mínimos y su plan de mejoramiento deben elaborarse y registrarse anualmente.',
    strictEnforcement: true
  }
};

export function validateLegalPeriodicity(
  category: AnnualPlanCategory,
  periodicity: ActivityPeriodicity,
  scheduledMonthsCount: number = 1,
  customDatesCount: number = 0,
  titleHint: string = ''
): {
  isValid: boolean;
  rule: LegalPeriodicityRule;
  errorMessage?: string;
} {
  const rule = LEGAL_PERIODICITY_RULES[category] || LEGAL_PERIODICITY_RULES.ORGANIZACION_ADMINISTRACION;
  const upperTitle = titleHint.toUpperCase();

  // Caso especial: Reunión ordinaria de COPASST exige mínimo mensual (12 sesiones al año)
  if (category === 'COMITES_PARTICIPACION' && upperTitle.includes('COPASST')) {
    const isMonthlyOrHigher = ['MENSUAL', 'SEMANAL', 'DIARIA'].includes(periodicity) || (periodicity === 'PERSONALIZADA' && customDatesCount >= 12) || scheduledMonthsCount >= 12;
    if (!isMonthlyOrHigher) {
      return {
        isValid: false,
        rule,
        errorMessage: 'La Resolución 2013 de 1986 Art. 7 exige que el COPASST se reúna ordinariamente por lo menos una (1) vez al mes (frecuencia mínima: Mensual / 12 sesiones).'
      };
    }
  }

  // Caso especial: Comité de Convivencia Laboral exige mínimo trimestral (4 sesiones al año)
  if (category === 'COMITES_PARTICIPACION' && (upperTitle.includes('CONVIVENCIA') || upperTitle.includes('CCL'))) {
    const rank = PERIODICITY_FREQUENCY_RANK[periodicity] || 1;
    const effectiveCount = periodicity === 'PERSONALIZADA' ? customDatesCount : scheduledMonthsCount;
    if (rank < PERIODICITY_FREQUENCY_RANK.TRIMESTRAL && effectiveCount < 4) {
      return {
        isValid: false,
        rule,
        errorMessage: 'La Resolución 1356 de 2012 Art. 3 exige que el Comité de Convivencia Laboral (CCL) se reúna ordinariamente cada tres (3) meses (frecuencia mínima: Trimestral / 4 sesiones).'
      };
    }
  }

  if (rule.strictEnforcement) {
    const minRank = PERIODICITY_FREQUENCY_RANK[rule.minPeriodicity] || 1;
    const selectedRank = PERIODICITY_FREQUENCY_RANK[periodicity] || 1;
    const effectiveCount = periodicity === 'PERSONALIZADA' ? customDatesCount : scheduledMonthsCount;
    if (selectedRank < minRank && effectiveCount < rule.minOccurrencesPerYear) {
      return {
        isValid: false,
        rule,
        errorMessage: `Disposición legal (${rule.legalBasis}): La frecuencia seleccionada contradice el mínimo legal exigido (${formatPeriodicityLabel(rule.minPeriodicity)} - mínimo ${rule.minOccurrencesPerYear} ejecución(es) en el año).`
      };
    }
  }

  return { isValid: true, rule };
}

export function getSuggestedMonthsForPeriodicity(
  periodicity: ActivityPeriodicity,
  startDate?: string
): number[] {
  const startMonth = startDate
    ? Math.max(1, Math.min(12, parseInt(startDate.split('-')[1] || '1', 10) || 1))
    : new Date().getMonth() + 1;

  switch (periodicity) {
    case 'DIARIA':
    case 'SEMANAL':
    case 'MENSUAL':
      return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(m => m >= startMonth || startMonth === 1);
    case 'BIMESTRAL': {
      const parity = startMonth % 2;
      return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(m => m >= startMonth && m % 2 === parity);
    }
    case 'TRIMESTRAL': {
      const months: number[] = [];
      for (let m = startMonth; m <= 12; m += 3) months.push(m);
      return months.length > 0 ? months : [3, 6, 9, 12];
    }
    case 'SEMESTRAL': {
      const months: number[] = [];
      for (let m = startMonth; m <= 12; m += 6) months.push(m);
      return months.length > 0 ? months : [6, 12];
    }
    case 'ANUAL':
    case 'UNICA':
    case 'PUNTUAL':
      return [startMonth];
    case 'PERSONALIZADA':
      return [startMonth];
    default:
      return [startMonth];
  }
}

// Generador inteligente de ejecuciones independientes según la periodicidad configurada
export function generateOccurrencesForPeriodicity(params: {
  activityCode: string;
  periodicity: ActivityPeriodicity;
  startDate: string;
  endDate?: string;
  scheduledMonths?: number[];
  customScheduledDates?: string[];
  year?: number;
  originRecordId?: string;
}): MonthScheduleItem[] {
  const {
    activityCode,
    periodicity,
    startDate,
    scheduledMonths = [],
    customScheduledDates = [],
    year = 2026,
    originRecordId
  } = params;

  const baseDay = startDate && startDate.split('-')[2] ? startDate.split('-')[2] : '15';
  const startMonth = startDate && startDate.split('-')[1] ? parseInt(startDate.split('-')[1], 10) : 1;
  const codeSlug = activityCode.toLowerCase().replace(/[^a-z0-9]/g, '');

  // 1. Si es PERSONALIZADA y tiene fechas específicas definidas
  if (periodicity === 'PERSONALIZADA' && customScheduledDates.length > 0) {
    const sortedDates = Array.from(new Set(customScheduledDates.filter(Boolean))).sort();
    return sortedDates.map((dateStr, idx) => {
      const m = Math.max(1, Math.min(12, parseInt(dateStr.split('-')[1] || '1', 10) || 1));
      return {
        id: `occ-${codeSlug}-custom-${idx + 1}-${dateStr}`,
        month: m,
        monthName: MONTH_NAMES[m - 1],
        scheduledDate: dateStr,
        occurrenceIndex: idx + 1,
        periodLabel: `Fecha ${idx + 1} (${dateStr})`,
        status: 'PROGRAMADA',
        linkedModuleId: idx === 0 ? originRecordId : undefined,
        observations: `Ejecución independiente #${idx + 1} programada para ${dateStr}.`
      };
    });
  }

  // 2. Si es UNICA o PUNTUAL o ANUAL con una fecha única
  if (periodicity === 'UNICA' || periodicity === 'PUNTUAL') {
    const dateStr = startDate || `${year}-${String(startMonth).padStart(2, '0')}-${baseDay}`;
    const m = Math.max(1, Math.min(12, parseInt(dateStr.split('-')[1] || '1', 10) || 1));
    return [
      {
        id: `occ-${codeSlug}-unica-${dateStr}`,
        month: m,
        monthName: MONTH_NAMES[m - 1],
        scheduledDate: dateStr,
        occurrenceIndex: 1,
        periodLabel: `Ejecución Única (${dateStr})`,
        status: 'PROGRAMADA',
        linkedModuleId: originRecordId,
        observations: `Ejecución única programada para el ${dateStr}.`
      }
    ];
  }

  // 3. Para MENSUAL, BIMESTRAL, TRIMESTRAL, SEMESTRAL, ANUAL, SEMANAL, DIARIA:
  // Generamos una ocurrencia independiente por cada mes programado en el Plan Anual
  // (y conservamos la etiqueta de periodicidad para seguimiento en calendario)
  const targetMonths =
    scheduledMonths.length > 0
      ? Array.from(new Set(scheduledMonths)).sort((a, b) => a - b)
      : getSuggestedMonthsForPeriodicity(periodicity, startDate);

  return targetMonths.map((month, idx) => {
    const monthPadded = String(month).padStart(2, '0');
    const maxDay = month === 2 ? 28 : [4, 6, 9, 11].includes(month) ? 30 : 31;
    const dayNum = Math.min(maxDay, parseInt(baseDay, 10) || 15);
    const dayPadded = String(dayNum).padStart(2, '0');
    const scheduledDate =
      idx === 0 && startDate && parseInt(startDate.split('-')[1], 10) === month
        ? startDate
        : `${year}-${monthPadded}-${dayPadded}`;

    return {
      id: `occ-${codeSlug}-m${month}-${idx + 1}`,
      month,
      monthName: MONTH_NAMES[month - 1],
      scheduledDate,
      occurrenceIndex: idx + 1,
      periodLabel: `${formatPeriodicityLabel(periodicity)} - ${MONTH_NAMES[month - 1]}`,
      status: 'PROGRAMADA',
      linkedModuleId: idx === 0 ? originRecordId : undefined,
      observations: `Ejecución independiente (${formatPeriodicityLabel(periodicity)}) correspondiente a ${MONTH_NAMES[month - 1]} ${year}.`
    };
  });
}

// Helper para instanciar ocurrencias mensuales
export function generateMonthlyOccurrences(
  activityCode: string,
  scheduledMonths: number[],
  year: number = 2026,
  executionSimulatedUntilMonth: number = 9 // Hasta septiembre simulado como ejecutado
): MonthScheduleItem[] {
  return scheduledMonths.map(month => {
    const monthPadded = String(month).padStart(2, '0');
    const scheduledDate = `${year}-${monthPadded}-20`;
    const isPastOrCurrent = month <= executionSimulatedUntilMonth;

    return {
      id: `occ-${activityCode.toLowerCase()}-m${month}`,
      month,
      monthName: MONTH_NAMES[month - 1],
      scheduledDate,
      status: isPastOrCurrent ? 'CUMPLIDA_VERIFICADA' : 'PROGRAMADA',
      executionDate: isPastOrCurrent ? `${year}-${monthPadded}-18` : undefined,
      registeredBy: isPastOrCurrent ? 'Ing. Marcela Rincón Ortiz (Líder SG-SST)' : undefined,
      executionDescription: isPastOrCurrent ? `Ejecución oportuna de la actividad programada para el mes de ${MONTH_NAMES[month - 1]} conforme a procedimiento.` : undefined,
      evidenceFileName: isPastOrCurrent ? `REG-${activityCode}-2026-${monthPadded}.pdf` : undefined,
      evidenceUrl: isPastOrCurrent ? `/evidencias/pat/${activityCode}-M${monthPadded}.pdf` : undefined,
      verifiedBy: isPastOrCurrent ? 'COPASST / Lic. Fernando Ortiz Salazar' : undefined,
      verifiedDate: isPastOrCurrent ? `${year}-${monthPadded}-22` : undefined,
      observations: isPastOrCurrent ? 'Actividad ejecutada al 100% con registro documental archivado a 20 años.' : 'Pendiente según cronograma anual.'
    };
  });
}

// Catálogo maestro de 22 actividades sugeridas organizadas por las 14 categorías
export function createDefaultAnnualPlanActivities(year: number = 2026): AnnualPlanActivityItem[] {
  return [
    // 1. Organización y Administración
    {
      id: 'pat-act-001',
      code: 'PAT-001',
      category: 'ORGANIZACION_ADMINISTRACION',
      title: 'Actualización Anual y Socialización de la Política y Objetivos del SG-SST',
      description: 'Revisar formalmente la política y objetivos de SST con la Gerencia General, publicar en carteleras y firmar constancia de divulgación a trabajadores.',
      objective: 'Garantizar el conocimiento y compromiso del 100% de la organización con la política y objetivos del sistema.',
      legalBasis: 'Decreto 1072/15 Arts. 2.2.4.6.5, 2.2.4.6.6 y Res. 0312/19 Estándar 2.1.1',
      requirementType: 'OBLIGACION_LEGAL',
      applicabilityCondition: 'Universal para todas las empresas de cualquier sector y tamaño.',
      periodicity: 'ANUAL',
      primaryResponsible: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
      supportResponsible: 'Lic. Fernando Ortiz Salazar (Representante Legal)',
      startDate: `${year}-01-10`,
      endDate: `${year}-01-31`,
      scheduledMonths: [1],
      monthlyOccurrences: generateMonthlyOccurrences('PAT-001', [1], year, 9),
      methodology: 'Revisión en comité directivo, publicación física y digital, evaluación de comprensión.',
      resources: {
        human: 'Líder SG-SST y Gerente General',
        technical: 'Plataforma AGAE, Cartelera Digital y Formato FT-POL-001',
        financial: 350000
      },
      expectedEvidences: 'Política firmada por Representante Legal, acta de divulgación y lista de asistencia.',
      verificationCriterion: 'Documento vigente firmado y 100% de personal notificado.',
      priority: 'ALTA',
      linkedModule: { code: 'TRAINING', label: 'Módulo de Inducción & Capacitación', referenceId: 'cur-ind-01' },
      observations: 'Firmada y divulgada formalmente en enero 2026.',
      isActive: true,
      history: [
        { id: 'h-1', date: `${year}-01-10`, user: 'Ing. Marcela Rincón Ortiz', action: 'CREADA', detail: 'Programada para Enero 2026' },
        { id: 'h-2', date: `${year}-01-20`, user: 'Ing. Marcela Rincón Ortiz', action: 'VERIFICADA', detail: 'Firmada por Gerencia y divulgada' }
      ]
    },

    // 2. Asignación de Responsabilidades y Recursos
    {
      id: 'pat-act-002',
      code: 'PAT-002',
      category: 'RESPONSABILIDADES_RECURSOS',
      title: 'Asignación, Comunicación de Responsabilidades y Asignación de Presupuesto Anual',
      description: 'Emitir y firmar cartas de asignación de responsabilidades a todos los niveles de la empresa y asegurar partida presupuestal aprobada.',
      objective: 'Asegurar que cada rol conozca sus deberes y cuente con los recursos financieros y técnicos aprobados.',
      legalBasis: 'Decreto 1072/15 Art. 2.2.4.6.8 num 2 y Res. 0312/19 Estándares 1.1.2 y 1.1.3',
      requirementType: 'OBLIGACION_LEGAL',
      applicabilityCondition: 'Universal para todas las empresas.',
      periodicity: 'ANUAL',
      primaryResponsible: 'Lic. Fernando Ortiz Salazar (Representante Legal)',
      supportResponsible: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
      startDate: `${year}-01-15`,
      endDate: `${year}-02-15`,
      scheduledMonths: [2],
      monthlyOccurrences: generateMonthlyOccurrences('PAT-002', [2], year, 9),
      methodology: 'Firma de actas de compromiso individuales y balance presupuestal en junta.',
      resources: {
        human: 'Gerencia y Jefes de Área',
        technical: 'Formatos FT-RESP-001 y Matriz de Presupuesto',
        financial: 45000000
      },
      expectedEvidences: 'Matriz de asignación de responsabilidades firmada y presupuesto anual aprobado.',
      verificationCriterion: '100% de cartas firmadas y presupuesto con rubro ejecutado.',
      priority: 'ALTA',
      linkedModule: { code: 'DOCUMENTATION', label: 'Bóveda de Documentos 20 Años', referenceId: 'doc-pres-2026' },
      observations: 'Presupuesto de $45.000.000 COP aprobado y asignado en el módulo financiero.',
      isActive: true,
      history: [
        { id: 'h-3', date: `${year}-01-15`, user: 'Ing. Marcela Rincón Ortiz', action: 'CREADA', detail: 'Actividad programada en Febrero 2026' }
      ]
    },

    // 3. Peligros y Riesgos GTC 45
    {
      id: 'pat-act-003',
      code: 'PAT-003',
      category: 'PELIGROS_RIESGOS_GTC45',
      title: 'Actualización Integral de la Matriz de Identificación de Peligros y Valoración de Riesgos (GTC 45)',
      description: 'Inspeccionar todas las sedes y puestos de trabajo con participación de trabajadores y COPASST para actualizar la matriz GTC 45 y SGA.',
      objective: 'Identificar el 100% de los peligros biológicos, físicos, químicos, biomecánicos y de seguridad en la operación.',
      legalBasis: 'Decreto 1072/15 Art. 2.2.4.6.15 y Res. 0312/19 Estándar 4.1.1',
      requirementType: 'OBLIGACION_LEGAL',
      applicabilityCondition: 'Universal. Actualización mínima anual o ante cambios significativos/accidentes mortales.',
      periodicity: 'SEMESTRAL',
      primaryResponsible: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
      supportResponsible: 'Presidente COPASST',
      startDate: `${year}-03-01`,
      endDate: `${year}-09-30`,
      scheduledMonths: [3, 9],
      monthlyOccurrences: generateMonthlyOccurrences('PAT-003', [3, 9], year, 9),
      methodology: 'Recorridos de campo, encuestas de percepción y aplicación estricta de metodología GTC 45:2012.',
      resources: {
        human: 'Líder SG-SST, COPASST y Asesor Técnico ARL',
        technical: 'Módulo GTC 45 AGAE y Equipos de Medición de Campo',
        financial: 1200000
      },
      expectedEvidences: 'Matriz GTC 45 actualizada en la plataforma con firma de validación del COPASST.',
      verificationCriterion: 'Matriz vigente con 0 peligros no intervenidos con controles jerarquizados.',
      priority: 'ALTA',
      linkedModule: { code: 'MATRIX', label: 'Matriz de Peligros GTC 45', referenceId: 'mat-gtc45-2026' },
      observations: 'Actualización Q1 (Marzo) y Q3 (Septiembre) ejecutadas a satisfacción.',
      isActive: true,
      history: [
        { id: 'h-4', date: `${year}-03-01`, user: 'Ing. Marcela Rincón Ortiz', action: 'CREADA', detail: 'Programada en Marzo y Septiembre 2026' }
      ]
    },

    // 4. Cumplimiento de Requisitos Legales
    {
      id: 'pat-act-004',
      code: 'PAT-004',
      category: 'REQUISITOS_LEGALES',
      title: 'Evaluación Trimestral de Cumplimiento de la Matriz Legal SST',
      description: 'Revisión y verificación del grado de cumplimiento de las normas generales y específicas del sector aplicables a la empresa.',
      objective: 'Mantener el cumplimiento legal en un nivel superior al 95% y prevenir sanciones administrativas.',
      legalBasis: 'Decreto 1072/15 Art. 2.2.4.6.12 num 14 y Res. 0312/19 Estándar 2.4.1',
      requirementType: 'OBLIGACION_LEGAL',
      applicabilityCondition: 'Universal para todas las empresas.',
      periodicity: 'TRIMESTRAL',
      primaryResponsible: 'Abg. Especialista SST / Líder SG-SST',
      supportResponsible: 'Líder SG-SST',
      startDate: `${year}-03-15`,
      endDate: `${year}-12-15`,
      scheduledMonths: [3, 6, 9, 12],
      monthlyOccurrences: generateMonthlyOccurrences('PAT-004', [3, 6, 9, 12], year, 9),
      methodology: 'Auditoría documental y contrastación con el Diario Oficial y circulares ministeriales.',
      resources: {
        human: 'Asesor Jurídico SST',
        technical: 'Módulo Matriz Legal AGAE y Base Normativa Vigente',
        financial: 800000
      },
      expectedEvidences: 'Informe trimestral de evaluación legal con índice de cumplimiento documentado.',
      verificationCriterion: '100% de normas evaluadas y planes de acción formulados ante vacíos.',
      priority: 'ALTA',
      linkedModule: { code: 'LEGAL_MATRIX', label: 'Matriz Legal Interactiva', referenceId: 'leg-mat-2026' },
      observations: 'Marzo, Junio y Septiembre verificados al 100%. Diciembre programado.',
      isActive: true,
      history: [
        { id: 'h-5', date: `${year}-01-10`, user: 'Ing. Marcela Rincón Ortiz', action: 'CREADA', detail: 'Programada trimestralmente' }
      ]
    },

    // 5. Capacitación, Inducción y Reinducción
    {
      id: 'pat-act-005',
      code: 'PAT-005',
      category: 'CAPACITACION_ENTRENAMIENTO',
      title: 'Ejecución Mensual del Plan de Capacitación y Entrenamiento en SST',
      description: 'Desarrollo de cursos presenciales y virtuales sobre identificación de peligros, riesgo psicosocial, autocuidado, trabajo en alturas y ergonomía.',
      objective: 'Alcanzar una cobertura mínima del 90% de los trabajadores en los programas prioritarios de formación.',
      legalBasis: 'Decreto 1072/15 Art. 2.2.4.6.11 y Res. 0312/19 Estándares 1.2.1 y 1.2.2',
      requirementType: 'OBLIGACION_LEGAL',
      applicabilityCondition: 'Universal para todas las empresas.',
      periodicity: 'MENSUAL',
      primaryResponsible: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
      supportResponsible: 'Gestión Humana y ARL Sura',
      startDate: `${year}-01-01`,
      endDate: `${year}-12-31`,
      scheduledMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      monthlyOccurrences: generateMonthlyOccurrences('PAT-005', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], year, 9),
      methodology: 'Talleres teórico-prácticos, evaluaciones virtuales en el LMS y lecciones de 5 minutos.',
      resources: {
        human: 'Capacitadores de ARL y Profesionales SST',
        technical: 'Campus Virtual AGAE, Salón de Capacitaciones y Material Multimedia',
        financial: 3600000
      },
      expectedEvidences: 'Listados de asistencia digitales con firmas, evaluaciones de conocimiento y certificados.',
      verificationCriterion: 'Cumplimiento del cronograma formativo con asistencia >= 85%.',
      priority: 'ALTA',
      linkedModule: { code: 'TRAINING', label: 'Academia & Campus Virtual SST', referenceId: 'mod-train-all' },
      observations: '12 meses programados. Enero a Septiembre ejecutados con éxito.',
      isActive: true,
      history: [
        { id: 'h-6', date: `${year}-01-01`, user: 'Ing. Marcela Rincón Ortiz', action: 'CREADA', detail: 'Cronograma mensual de 12 ocurrencias generado' }
      ]
    },

    // 6. Medicina Preventiva y del Trabajo
    {
      id: 'pat-act-006',
      code: 'PAT-006',
      category: 'MEDICINA_SALUD_PREVENCION',
      title: 'Jornadas de Exámenes Médicos Ocupacionales Periódicos y Diagnóstico de Salud',
      description: 'Coordinar con la IPS laboral la realización de valoraciones médicas osteomusculares, optometrías y audiometrías al personal.',
      objective: 'Identificar precozmente alteraciones en la salud laboral y actualizar el profesiograma.',
      legalBasis: 'Decreto 1072/15 Art. 2.2.4.6.24, Res. 2346/07 y Res. 0312/19 Estándar 3.1.2',
      requirementType: 'OBLIGACION_LEGAL',
      applicabilityCondition: 'Universal para todos los trabajadores.',
      periodicity: 'SEMESTRAL',
      primaryResponsible: 'Dra. Viviana Gómez (Médica Ocupacional IPS)',
      supportResponsible: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
      startDate: `${year}-04-01`,
      endDate: `${year}-10-31`,
      scheduledMonths: [4, 10],
      monthlyOccurrences: generateMonthlyOccurrences('PAT-006', [4, 10], year, 9),
      methodology: 'Brigada de salud ocupacional con unidad móvil de IPS acreditada.',
      resources: {
        human: 'Médico especialista en SST, Optómetra y Fonoaudiólogo',
        technical: 'Consultorio IPS y Software de Custodia de Historias Clínicas',
        financial: 8400000
      },
      expectedEvidences: 'Certificados de aptitud médica laboral y documento consolidado de Diagnóstico de Condiciones de Salud.',
      verificationCriterion: '100% de trabajadores citados evaluados con concepto de aptitud emitido.',
      priority: 'ALTA',
      linkedModule: { code: 'HEALTH', label: 'Medicina Laboral & Salud Ocupacional', referenceId: 'salud-med-2026' },
      observations: 'Jornada de Abril culminada al 100%. Jornada de Octubre en ejecución.',
      isActive: true,
      history: [
        { id: 'h-7', date: `${year}-01-15`, user: 'Ing. Marcela Rincón Ortiz', action: 'CREADA', detail: 'Programada en Abril y Octubre 2026' }
      ]
    },

    // 7. Inspecciones de Seguridad
    {
      id: 'pat-act-007',
      code: 'PAT-007',
      category: 'INSPECCIONES_SEGURIDAD',
      title: 'Inspecciones Mensuales Planeadas de Seguridad, EPP, Extintores y Botiquines con COPASST',
      description: 'Recorrido técnico mensual para verificar estado de extintores, camillas, gabinetes, kit de derrames, orden y aseo y uso de EPP.',
      objective: 'Detectar actos y condiciones inseguras antes de que generen pérdidas o accidentes.',
      legalBasis: 'Decreto 1072/15 Art. 2.2.4.6.24 num 5 y Res. 0312/19 Estándar 4.2.3',
      requirementType: 'OBLIGACION_LEGAL',
      applicabilityCondition: 'Universal para todas las empresas.',
      periodicity: 'MENSUAL',
      primaryResponsible: 'Vigía / Comisión de Inspecciones COPASST',
      supportResponsible: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
      startDate: `${year}-01-01`,
      endDate: `${year}-12-31`,
      scheduledMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      monthlyOccurrences: generateMonthlyOccurrences('PAT-007', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], year, 9),
      methodology: 'Aplicación de lista de chequeo digital en tablet y registro fotográfico.',
      resources: {
        human: 'Miembros de COPASST asignados',
        technical: 'Módulo de Inspecciones AGAE y Formato FT-INSP-001',
        financial: 600000
      },
      expectedEvidences: 'Listas de chequeo diligenciadas, reportes fotográficos y planes de acción de hallazgos.',
      verificationCriterion: '12 inspecciones planeadas ejecutadas al año con cierre de hallazgos críticos.',
      priority: 'ALTA',
      linkedModule: { code: 'INSPECTIONS', label: 'Inspecciones & Prevención', referenceId: 'insp-planeadas-2026' },
      observations: 'Enero a Septiembre ejecutadas y avaladas por COPASST.',
      isActive: true,
      history: [
        { id: 'h-8', date: `${year}-01-01`, user: 'Ing. Marcela Rincón Ortiz', action: 'CREADA', detail: 'Programadas 12 inspecciones planeadas mensuales' }
      ]
    },

    // 8. Preparación y Respuesta ante Emergencias
    {
      id: 'pat-act-008',
      code: 'PAT-008',
      category: 'EMERGENCIAS_PREPARACION',
      title: 'Capacitación de Brigada y Ejecución del Simulacro Anual de Evacuación Evaluado',
      description: 'Entrenar a los brigadistas en primeros auxilios, control de fuego y evacuación, y participar en el Simulacro Nacional de Respuesta a Emergencias.',
      objective: 'Evaluar la efectividad del plan de emergencias y el tiempo de respuesta y evacuación total.',
      legalBasis: 'Decreto 1072/15 Art. 2.2.4.6.25 num 11 y Res. 0312/19 Estándar 5.1.3',
      requirementType: 'OBLIGACION_LEGAL',
      applicabilityCondition: 'Universal. Mínimo un simulacro anual evaluado.',
      periodicity: 'ANUAL',
      primaryResponsible: 'Comandante de Brigada / Líder SG-SST',
      supportResponsible: 'Cuerpo Oficial de Bomberos y ARL',
      startDate: `${year}-10-01`,
      endDate: `${year}-10-31`,
      scheduledMonths: [10],
      monthlyOccurrences: generateMonthlyOccurrences('PAT-008', [10], year, 9),
      methodology: 'Simulación de sismo e incendio con activación de alarma, conteo en punto de encuentro y evaluación técnica.',
      resources: {
        human: 'Brigadistas, Evaluadores externos y Trabajadores',
        technical: 'Megáfonos, Paletas de señalización, Cronómetros y Módulo de Emergencias AGAE',
        financial: 1800000
      },
      expectedEvidences: 'Guion del simulacro, informe técnico de evaluación, registro fotográfico y acta de mejoras.',
      verificationCriterion: 'Simulacro ejecutado en menos del tiempo estimado (<= 4 min) y evaluado con COPASST.',
      priority: 'ALTA',
      linkedModule: { code: 'EMERGENCY', label: 'Plan de Emergencias & Brigada', referenceId: 'sim-emerg-2026' },
      observations: 'Programado para Octubre 2026 articulado con el Simulacro Nacional.',
      isActive: true,
      history: [
        { id: 'h-9', date: `${year}-01-10`, user: 'Ing. Marcela Rincón Ortiz', action: 'CREADA', detail: 'Programado para Octubre 2026' }
      ]
    },

    // 9. Comités y Participación (COPASST y CCL)
    {
      id: 'pat-act-009',
      code: 'PAT-009',
      category: 'COMITES_PARTICIPACION',
      title: 'Sesiones Mensuales Ordinarias del COPASST y Trimestrales del CCL con Actas Formales',
      description: 'Realizar mensualmente la reunión reglamentaria del COPASST (mínimo 4 horas semanales de funcionamiento) y trimestral del CCL.',
      objective: 'Fomentar la participación activa de los trabajadores y el seguimiento formal a compromisos de seguridad.',
      legalBasis: 'Resolución 2013/86, Resolución 652/12 y Res. 0312/19 Estándares 1.1.6 y 1.1.8',
      requirementType: 'OBLIGACION_LEGAL',
      applicabilityCondition: 'COPASST (>10 trabajadores) o Vigía (<=10 trabajadores). CCL para todas las empresas.',
      periodicity: 'MENSUAL',
      primaryResponsible: 'Presidente y Secretario del COPASST',
      supportResponsible: 'Líder SG-SST',
      startDate: `${year}-01-01`,
      endDate: `${year}-12-31`,
      scheduledMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      monthlyOccurrences: generateMonthlyOccurrences('PAT-009', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], year, 9),
      methodology: 'Reunión híbrida con orden del día, revisión de accidentes, inspecciones y firma digital de actas.',
      resources: {
        human: 'Miembros principales y suplentes elegidos por votación',
        technical: 'Módulo COPASST y CCL AGAE',
        financial: 400000
      },
      expectedEvidences: '12 Actas mensuales del COPASST y 4 actas del Comité de Convivencia con firmas de todos los asistentes.',
      verificationCriterion: '100% de actas radicadas con seguimiento a tareas.',
      priority: 'ALTA',
      linkedModule: { code: 'COMMITTEES', label: 'Comité Paritario COPASST', referenceId: 'actas-copasst-2026' },
      observations: 'Actas 01 a 09 formalizadas y firmadas en el módulo de comités.',
      isActive: true,
      history: [
        { id: 'h-10', date: `${year}-01-01`, user: 'Ing. Marcela Rincón Ortiz', action: 'CREADA', detail: 'Cronograma de 12 reuniones mensuales configurado' }
      ]
    },

    // 10. Investigación ATEL
    {
      id: 'pat-act-010',
      code: 'PAT-010',
      category: 'INVESTIGACION_ATEL',
      title: 'Investigación Inmediata de Incidentes, Accidentes y Enfermedades Laborales con Res. 1401',
      description: 'Convocar al equipo investigador (Jefe de área, Líder SST y COPASST) dentro de los 15 días posteriores a cualquier siniestro laboral.',
      objective: 'Determinar causas básicas e inmediatas para evitar repeticiones y remitir a la ARL.',
      legalBasis: 'Resolución 1401/07 Arts. 4 y 7 y Res. 0312/19 Estándar 3.2.2',
      requirementType: 'OBLIGACION_LEGAL',
      applicabilityCondition: 'Universal. Activable ante cada evento presentado.',
      periodicity: 'TRIMESTRAL',
      primaryResponsible: 'Equipo Investigador de Accidentes',
      supportResponsible: 'Líder SG-SST',
      startDate: `${year}-03-01`,
      endDate: `${year}-12-31`,
      scheduledMonths: [3, 6, 9, 12],
      monthlyOccurrences: generateMonthlyOccurrences('PAT-010', [3, 6, 9, 12], year, 9),
      methodology: 'Metodología de Árbol de Causas e ILCI con análisis fotográfico y testimonios.',
      resources: {
        human: 'Equipo investigador tripartito',
        technical: 'Módulo ATEL AGAE con formatos FURAT y FUREL',
        financial: 500000
      },
      expectedEvidences: 'Informe técnico de investigación firmado y radicado en ARL dentro de los 15 días.',
      verificationCriterion: '100% de accidentes investigados con lecciones aprendidas socializadas.',
      priority: 'ALTA',
      linkedModule: { code: 'ATEL', label: 'Investigación de Accidentes ATEL', referenceId: 'atel-inv-2026' },
      observations: '0 accidentes mortales ni graves en la vigencia. Reportes leves investigados oportunamente.',
      isActive: true,
      history: [
        { id: 'h-11', date: `${year}-01-10`, user: 'Ing. Marcela Rincón Ortiz', action: 'CREADA', detail: 'Seguimiento trimestral a siniestralidad programado' }
      ]
    },

    // 11. Indicadores y Objetivos
    {
      id: 'pat-act-011',
      code: 'PAT-011',
      category: 'INDICADORES_OBJETIVOS',
      title: 'Cálculo, Análisis y Publicación de Indicadores Mínimos de SST (Res. 0312 Art. 30)',
      description: 'Medir la frecuencia, severidad de accidentalidad, proporción de accidentes mortales, prevalencia e incidencia de EL y ausentismo.',
      objective: 'Monitorear la evolución epidemiológica y técnica del SG-SST frente a las metas anuales fijadas.',
      legalBasis: 'Resolución 0312/19 Art. 30 y Decreto 1072/15 Arts. 2.2.4.6.19 al 2.2.4.6.22',
      requirementType: 'OBLIGACION_LEGAL',
      applicabilityCondition: 'Universal para todas las empresas.',
      periodicity: 'TRIMESTRAL',
      primaryResponsible: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
      supportResponsible: 'COPASST',
      startDate: `${year}-03-31`,
      endDate: `${year}-12-31`,
      scheduledMonths: [3, 6, 9, 12],
      monthlyOccurrences: generateMonthlyOccurrences('PAT-011', [3, 6, 9, 12], year, 9),
      methodology: 'Fórmulas matemáticas normativas, tabulación de horas hombre trabajadas y comparativo de tendencias.',
      resources: {
        human: 'Líder SG-SST',
        technical: 'Módulo Epidemiológico e Indicadores AGAE',
        financial: 300000
      },
      expectedEvidences: 'Fichas técnicas de indicadores calculadas y graficadas con análisis causal de desviaciones.',
      verificationCriterion: '100% de indicadores calculados en los cortes trimestrales.',
      priority: 'ALTA',
      linkedModule: { code: 'EPIDEMIOLOGY', label: 'Indicadores & Epidemiología', referenceId: 'ind-sgsst-2026' },
      observations: 'Q1, Q2 y Q3 consolidados con accidentalidad en zona de control (< 1.5%).',
      isActive: true,
      history: [
        { id: 'h-12', date: `${year}-01-15`, user: 'Ing. Marcela Rincón Ortiz', action: 'CREADA', detail: 'Fijado cálculo trimestral normativo' }
      ]
    },

    // 12. Auditoría y Revisión por la Dirección
    {
      id: 'pat-act-012',
      code: 'PAT-012',
      category: 'AUDITORIA_REVISION_DIRECCION',
      title: 'Auditoría Interna del SG-SST con COPASST y Revisión Anual por la Alta Dirección',
      description: 'Ejecutar el programa de auditoría interna de los 60 estándares y presentar informe final de rendición ante la Gerencia General.',
      objective: 'Evaluar la conformidad integral del SG-SST y determinar decisiones estratégicas de recursos y mejora para el año siguiente.',
      legalBasis: 'Decreto 1072/15 Arts. 2.2.4.6.29, 2.2.4.6.30, 2.2.4.6.31 y Res. 0312/19 Estándares 6.1.4 y 6.1.5',
      requirementType: 'OBLIGACION_LEGAL',
      applicabilityCondition: 'Universal. Mínimo una vez al año.',
      periodicity: 'ANUAL',
      primaryResponsible: 'Auditor Interno Certificado / Líder SG-SST',
      supportResponsible: 'Lic. Fernando Ortiz Salazar (Representante Legal)',
      startDate: `${year}-11-01`,
      endDate: `${year}-12-15`,
      scheduledMonths: [11, 12],
      monthlyOccurrences: generateMonthlyOccurrences('PAT-012', [11, 12], year, 9),
      methodology: 'Entrevistas, muestreo documental, recorrido de instalaciones y sesión plenaria de rendición de cuentas.',
      resources: {
        human: 'Auditor Líder y Gerente General',
        technical: 'Módulo de Verificación & Auditoría AGAE',
        financial: 2500000
      },
      expectedEvidences: 'Plan de auditoría, informe de auditoría interna firmado y Acta oficial de Revisión por la Alta Dirección.',
      verificationCriterion: 'Acta de revisión directiva firmada con los 22 ítems del Decreto 1072/15 evaluados.',
      priority: 'ALTA',
      linkedModule: { code: 'VERIFICATION', label: 'Verificación, Auditoría & Revisión Directiva', referenceId: 'aud-int-2026' },
      observations: 'Programada para Noviembre (Auditoría) y Diciembre (Revisión de Gerencia).',
      isActive: true,
      history: [
        { id: 'h-13', date: `${year}-01-10`, user: 'Ing. Marcela Rincón Ortiz', action: 'CREADA', detail: 'Programada para el cierre de vigencia' }
      ]
    },

    // 13. Mejora Continua y ACPM
    {
      id: 'pat-act-013',
      code: 'PAT-013',
      category: 'MEJORA_CONTINUA_ACPM',
      title: 'Seguimiento y Verificación Sistemática de Eficacia de la Matriz ACPM (Ishikawa / 5 Porqués)',
      description: 'Revisar la implementación de acciones correctivas de hallazgos de auditorías e inspecciones y evaluar eficacia a 30-90 días.',
      objective: 'Garantizar que las no conformidades no reincidan y cerrar el 100% de acciones formuladas.',
      legalBasis: 'Decreto 1072/15 Arts. 2.2.4.6.33, 2.2.4.6.34 y Res. 0312/19 Estándares 7.1.1 y 7.1.4',
      requirementType: 'OBLIGACION_LEGAL',
      applicabilityCondition: 'Universal para todas las empresas.',
      periodicity: 'BIMESTRAL',
      primaryResponsible: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
      supportResponsible: 'Jefes de Proceso y COPASST',
      startDate: `${year}-02-01`,
      endDate: `${year}-12-31`,
      scheduledMonths: [2, 4, 6, 8, 10, 12],
      monthlyOccurrences: generateMonthlyOccurrences('PAT-013', [2, 4, 6, 8, 10, 12], year, 9),
      methodology: 'Comités bimestrales de calidad y SST, revisión de evidencias fotográficas y re-inspección in situ.',
      resources: {
        human: 'Líder SG-SST y COPASST',
        technical: 'Módulo de Mejoramiento Continuo AGAE',
        financial: 450000
      },
      expectedEvidences: 'Matriz ACPM actualizada con análisis de causa raíz y actas de verificación de eficacia.',
      verificationCriterion: 'Índice de eficacia >= 90% y tasa de reincidencia del 0%.',
      priority: 'ALTA',
      linkedModule: { code: 'IMPROVEMENT', label: 'Mejoramiento Continuo & ACPM', referenceId: 'acpm-mat-2026' },
      observations: 'Febrero, Abril, Junio y Agosto cerradas con eficacia al 100%. Octubre y Diciembre programadas.',
      isActive: true,
      history: [
        { id: 'h-14', date: `${year}-01-10`, user: 'Ing. Marcela Rincón Ortiz', action: 'CREADA', detail: 'Configurado seguimiento bimestral' }
      ]
    },

    // 14. Actividades Adicionales y Derivadas de Evaluación Inicial
    {
      id: 'pat-act-014',
      code: 'PAT-014',
      category: 'ACTIVIDADES_ADICIONALES_EVAL_INICIAL',
      title: 'Implementación del Plan de Cierre de Brechas de la Autoevaluación de Estándares Mínimos',
      description: 'Ejecutar las acciones prioritarias concertadas con la ARL para alcanzar la calificación superior al 95% en los estándares mínimos.',
      objective: 'Cerrar el 100% de no conformidades derivadas de la autoevaluación inicial del sistema.',
      legalBasis: 'Resolución 0312/19 Arts. 25, 27 y Estándar 7.1.3',
      requirementType: 'CONDICIONAL_APLICABLE',
      applicabilityCondition: 'Empresas con autoevaluación anual radicada en el Fondo de Riesgos Laborales.',
      periodicity: 'SEMESTRAL',
      primaryResponsible: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
      supportResponsible: 'Asesor Técnico ARL Sura',
      startDate: `${year}-05-01`,
      endDate: `${year}-11-30`,
      scheduledMonths: [5, 11],
      monthlyOccurrences: generateMonthlyOccurrences('PAT-014', [5, 11], year, 9),
      methodology: 'Reuniones de seguimiento técnico con ARL y planes de trabajo por capítulo normativo.',
      resources: {
        human: 'Líder SG-SST y Asesor de Riesgos Laborales',
        technical: 'Módulo de Evaluación Inicial AGAE',
        financial: 900000
      },
      expectedEvidences: 'Informe de seguimiento radicado ante la ARL y constancia en el Fondo de Riesgos Laborales.',
      verificationCriterion: 'Avance del plan de mejora conforme al cronograma acordado con ARL.',
      priority: 'MEDIA',
      linkedModule: { code: 'EVALUATION', label: 'Evaluación Inicial de Estándares Mínimos', referenceId: 'eval-in-2026' },
      observations: 'Corte de Mayo cerrado con éxito. Corte de Noviembre en preparación.',
      isActive: true,
      history: [
        { id: 'h-15', date: `${year}-01-15`, user: 'Ing. Marcela Rincón Ortiz', action: 'CREADA', detail: 'Programado seguimiento semestral de brechas' }
      ]
    }
  ];
}

// Genera el documento institucional maestro
export function createDefaultAnnualWorkPlanDocument(year: number = 2026): AnnualWorkPlanDocument {
  const activities = createDefaultAnnualPlanActivities(year);

  return {
    id: `plan-anual-sgsst-${year}`,
    year,
    companyName: 'AGAE SOLUTIONS S.A.S.',
    companyNit: '901.482.391-7',
    economicActivity: 'Consultoría en Seguridad y Salud en el Trabajo, Ingeniería y Gestión Ambiental',
    riskClass: 'Clase I y III (Riesgo Administrativo y Operativo de Campo)',
    employeeCount: 48,
    version: 'V001',
    status: 'APROBADO_VIGENTE',
    generalObjectives: [
      'Identificar, evaluar y controlar los peligros y riesgos prioritarios en todas las operaciones de AGAE SOLUTIONS.',
      'Proteger la seguridad y salud de todos los trabajadores dependientes, contratistas y partes interesadas mediante la mejora continua.',
      'Cumplir la normatividad legal colombiana vigente aplicable en materia de riesgos laborales (Decreto 1072/15 y Res. 0312/19).',
      'Mantener cero (0) accidentes de trabajo graves o mortales y cero (0) enfermedades laborales diagnosticadas en la vigencia.'
    ],
    specificGoals: [
      'Alcanzar un porcentaje de cumplimiento igual o superior al 95% en la ejecución de las actividades del Plan Anual de Trabajo.',
      'Lograr una cobertura de capacitación superior al 90% en los programas prioritarios del sistema de gestión.',
      'Realizar el 100% de las inspecciones planeadas de seguridad y cerrar las acciones correctivas generadas.',
      'Mantener la calificación de la autoevaluación de Estándares Mínimos en nivel ACEPTABLE (> 95.0%).'
    ],
    preparationDate: `${year}-01-15`,
    sstLeaderSignature: {
      name: 'Ing. Marcela Rincón Ortiz',
      role: 'Responsable del SG-SST',
      licenseOrId: 'Lic. SST No. 109283-Bogotá / Res. 4502',
      signed: true,
      signedAt: `${year}-01-15T09:30:00Z`
    },
    copasstSignature: {
      name: 'Carlos Mendoza Arango',
      role: 'Presidente COPASST',
      signed: true,
      signedAt: `${year}-01-16T14:15:00Z`
    },
    employerSignature: {
      name: 'Lic. Fernando Ortiz Salazar',
      role: 'Representante Legal',
      licenseOrId: 'C.C. 79.432.109 de Bogotá',
      signed: true,
      signedAt: `${year}-01-18T16:00:00Z`
    },
    activities
  };
}

// Algoritmo transparente de cálculo conforme al numeral 8 del requerimiento
export function calculateAnnualPlanMetrics(
  plan: AnnualWorkPlanDocument,
  currentMonth: number = new Date().getMonth() + 1
): AnnualPlanCalculatedMetrics {
  const activeActivities = plan.activities.filter(a => a.isActive);

  let totalOccurrences = 0;
  let dueToDateOccurrences = 0;
  let verifiedToDateOccurrences = 0;
  let inProgressOccurrences = 0;
  let pendingVerificationOccurrences = 0;
  let overdueOccurrences = 0;

  // Breakdown records
  const categoryStats: Record<
    AnnualPlanCategory,
    { total: number; due: number; verified: number }
  > = {
    ORGANIZACION_ADMINISTRACION: { total: 0, due: 0, verified: 0 },
    RESPONSABILIDADES_RECURSOS: { total: 0, due: 0, verified: 0 },
    PELIGROS_RIESGOS_GTC45: { total: 0, due: 0, verified: 0 },
    REQUISITOS_LEGALES: { total: 0, due: 0, verified: 0 },
    CAPACITACION_ENTRENAMIENTO: { total: 0, due: 0, verified: 0 },
    MEDICINA_SALUD_PREVENCION: { total: 0, due: 0, verified: 0 },
    INSPECCIONES_SEGURIDAD: { total: 0, due: 0, verified: 0 },
    EMERGENCIAS_PREPARACION: { total: 0, due: 0, verified: 0 },
    COMITES_PARTICIPACION: { total: 0, due: 0, verified: 0 },
    INVESTIGACION_ATEL: { total: 0, due: 0, verified: 0 },
    INDICADORES_OBJETIVOS: { total: 0, due: 0, verified: 0 },
    AUDITORIA_REVISION_DIRECCION: { total: 0, due: 0, verified: 0 },
    MEJORA_CONTINUA_ACPM: { total: 0, due: 0, verified: 0 },
    ACTIVIDADES_ADICIONALES_EVAL_INICIAL: { total: 0, due: 0, verified: 0 }
  };

  const monthlyStats: Array<{
    month: number;
    monthName: string;
    scheduledCount: number;
    verifiedCount: number;
    overdueCount: number;
    pendingCount: number;
    compliancePercentage: number;
  }> = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    monthName: MONTH_NAMES[i],
    scheduledCount: 0,
    verifiedCount: 0,
    overdueCount: 0,
    pendingCount: 0,
    compliancePercentage: 0
  }));

  activeActivities.forEach(activity => {
    activity.monthlyOccurrences.forEach(occ => {
      // Ignorar canceladas de los denominadores si tienen justificación
      if (occ.status === 'CANCELADA') return;

      totalOccurrences += 1;
      const mIdx = occ.month - 1;
      if (monthlyStats[mIdx]) {
        monthlyStats[mIdx].scheduledCount += 1;
      }
      if (categoryStats[activity.category]) {
        categoryStats[activity.category].total += 1;
      }

      const isExecutedOrVerified =
        occ.status === 'CUMPLIDA_VERIFICADA' ||
        occ.status === 'EJECUTADA_PENDIENTE_VERIFICACION';
      const isDue = occ.month <= currentMonth || isExecutedOrVerified;
      if (isDue) {
        dueToDateOccurrences += 1;
        if (categoryStats[activity.category]) {
          categoryStats[activity.category].due += 1;
        }
      }

      if (occ.status === 'CUMPLIDA_VERIFICADA') {
        if (monthlyStats[mIdx]) monthlyStats[mIdx].verifiedCount += 1;
        verifiedToDateOccurrences += 1;
        if (categoryStats[activity.category]) {
          categoryStats[activity.category].verified += 1;
        }
      } else if (occ.status === 'EJECUTADA_PENDIENTE_VERIFICACION') {
        pendingVerificationOccurrences += 1;
        if (monthlyStats[mIdx]) monthlyStats[mIdx].verifiedCount += 1;
        verifiedToDateOccurrences += 1;
        if (categoryStats[activity.category]) {
          categoryStats[activity.category].verified += 1;
        }
      } else if (occ.status === 'EN_EJECUCION') {
        inProgressOccurrences += 1;
        if (monthlyStats[mIdx]) monthlyStats[mIdx].pendingCount += 1;
      } else if (occ.status === 'VENCIDA' || (occ.month < currentMonth && occ.status === 'PROGRAMADA')) {
        overdueOccurrences += 1;
        if (monthlyStats[mIdx]) monthlyStats[mIdx].overdueCount += 1;
      } else {
        if (monthlyStats[mIdx]) monthlyStats[mIdx].pendingCount += 1;
      }
    });
  });

  // Calcular porcentajes
  const compliancePercentageToDate =
    dueToDateOccurrences > 0
      ? Math.round((verifiedToDateOccurrences / dueToDateOccurrences) * 1000) / 10
      : 0;

  const annualProgressPercentage =
    totalOccurrences > 0
      ? Math.round((verifiedToDateOccurrences / totalOccurrences) * 1000) / 10
      : 0;

  // Monthly percentages
  monthlyStats.forEach(m => {
    m.compliancePercentage =
      m.scheduledCount > 0
        ? Math.round((m.verifiedCount / m.scheduledCount) * 1000) / 10
        : 0;
  });

  // Category breakdown
  const categoryBreakdown = Object.entries(categoryStats).reduce(
    (acc, [catKey, stats]) => {
      const key = catKey as AnnualPlanCategory;
      const perc =
        stats.due > 0
          ? Math.round((stats.verified / stats.due) * 1000) / 10
          : stats.total > 0 && stats.verified > 0
          ? 100
          : 0;

      acc[key] = {
        categoryName: ANNUAL_PLAN_CATEGORY_INFO[key]?.label || key,
        totalOccurrences: stats.total,
        dueOccurrences: stats.due,
        verifiedOccurrences: stats.verified,
        compliancePercentage: perc
      };
      return acc;
    },
    {} as AnnualPlanCalculatedMetrics['categoryBreakdown']
  );

  return {
    totalActivities: plan.activities.length,
    activeActivities: activeActivities.length,
    totalOccurrences,
    dueToDateOccurrences,
    verifiedToDateOccurrences,
    inProgressOccurrences,
    pendingVerificationOccurrences,
    overdueOccurrences,
    compliancePercentageToDate,
    annualProgressPercentage,
    hasDueActivities: dueToDateOccurrences > 0,
    categoryBreakdown,
    monthlyBreakdown: monthlyStats
  };
}
