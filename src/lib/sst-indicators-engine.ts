// src/lib/sst-indicators-engine.ts
import {
  MasterWorker,
  AtelGlobalState,
  EpidemiologyGlobalState,
  OccupationalHealthState,
  TrainingGlobalState,
  AnnualWorkPlanDocument,
  AnnualPlanCalculatedMetrics,
  AcpmAction
} from '@/types';
import { PreventionControlsGlobalState } from '@/types/prevention-controls';

export type IndicatorCalculationState =
  | 'CALCULADO'
  | 'INFORMACION_INCOMPLETA'
  | 'SIN_REGISTROS'
  | 'NO_APLICA';

export type IndicatorComplianceStatus = 'EN_META' | 'EN_ALERTA' | 'CRITICO' | 'SIN_DATOS';

export type IndicatorNormativePeriodicity = 'MENSUAL' | 'BIMESTRAL' | 'TRIMESTRAL' | 'SEMESTRAL' | 'ANUAL';

export interface IndicatorTraceabilityItem {
  id: string;
  code: string;
  date: string;
  moduleName: string;
  description: string;
  valueContributed: string;
  roleInFormula: 'NUMERADOR' | 'DENOMINADOR';
}

export interface IndicatorVariableDetail {
  symbol: string;
  name: string;
  description: string;
  sourceModule: string;
  value: number | null;
  unit: string;
}

export interface AbsenteeismWorkerScheduleDetail {
  workerId: string;
  workerName: string;
  docNumber: string;
  scheduleLabel: string;
  scheduledDays: number;
  missingSchedule: boolean;
}

export interface AbsenteeismCalculationBreakdown {
  periodKey: string;
  periodLabel: string;
  workersIncludedCount: number;
  medicalAbsenceDays: number;
  totalScheduledDays: number;
  percentageResult: number | null;
  holidaysExcludedCount: number;
  workerDetails: AbsenteeismWorkerScheduleDetail[];
  missingScheduleWorkers: Array<{ workerId: string; workerName: string; docNumber: string }>;
  manualOverrideUsed?: {
    days: number;
    justification: string;
    responsible: string;
    updatedAt: string;
  };
}

export interface IndicatorPeriodCalculation {
  periodKey: string; // ej: '2026-11', '2026-Q1', '2026'
  periodLabel: string; // ej: 'Noviembre 2026', 'Q1 2026', 'Vigencia 2026'
  numeratorValue: number | null;
  denominatorValue: number | null;
  constantMultiplier: number;
  calculatedValue: number | null;
  calcState: IndicatorCalculationState;
  calcStateLabel: 'Calculado' | 'Información incompleta' | 'Sin registros' | 'No aplica';
  calcStateReason: string;
  complianceStatus: IndicatorComplianceStatus;
  complianceLabel: string;
  isCompliant: boolean; // Solo true cuando calcState === 'CALCULADO' y cumple la meta
  traceabilityItems: IndicatorTraceabilityItem[];
  absenteeismBreakdown?: AbsenteeismCalculationBreakdown;
  zeroEventsConfirmedBy?: string;
  zeroEventsConfirmedAt?: string;
}

export interface IndicatorAnalysisEntry {
  indicatorId: string;
  periodKey: string;
  analysisText: string;
  causesSummary?: string;
  actionRequired?: string;
  responsibleName: string;
  updatedAt: string;
  linkedAcpmCode?: string;
}

export interface IndicatorConfigOverride {
  indicatorId: string;
  targetGoal: number;
  targetOperator: '<=' | '>=' | '=';
  additionalPeriodicity?: IndicatorNormativePeriodicity | 'NINGUNA';
  responsibleRole?: string;
  workingDaysPerMonth?: number; // Por defecto 24 días laborales/mes para Ausentismo
  chargedDaysByMonth?: Record<string, number>; // Días cargados (Res. 0312 Art. 30 - Severidad AT) por YYYY-MM
  manualScheduledDaysByPeriod?: Record<
    string,
    { days: number; justification: string; responsible: string; updatedAt: string }
  >;
}

export interface ProcessIndicatorCatalogItem {
  id: string;
  code: string;
  name: string;
  standardRef: string;
  normativeReference: string;
  category: 'PROCESO' | 'ESTRUCTURA' | 'RESULTADO';
  normativePeriodicity: IndicatorNormativePeriodicity;
  defaultTargetGoal: number;
  defaultTargetOperator: '<=' | '>=' | '=';
  unitLabel: string;
  formula: string;
  numeratorLabel: string;
  denominatorLabel: string;
  constantMultiplier: number;
  definition: string;
  interpretationTemplate: string;
  sourceModules: string[];
  defaultResponsible: string;
}

export const ADDITIONAL_PROCESS_INDICATORS_CATALOG: ProcessIndicatorCatalogItem[] = [
  {
    id: 'ind-proc-mant',
    code: 'IND-PROC-03',
    name: 'Cumplimiento de mantenimiento preventivo y correctivo',
    standardRef: 'Estándar 4.2.5',
    normativeReference: 'Dec. 1072 de 2015 Art. 2.2.4.6.24 / Res. 0312 Est. 4.2.5',
    category: 'PROCESO',
    normativePeriodicity: 'TRIMESTRAL',
    defaultTargetGoal: 90,
    defaultTargetOperator: '>=',
    unitLabel: '%',
    formula: '(N° de órdenes de mantenimiento ejecutadas en el período / N° total de órdenes de mantenimiento programadas en el período) × 100',
    numeratorLabel: 'Órdenes de mantenimiento ejecutadas y validadas en el período',
    denominatorLabel: 'Total de órdenes de mantenimiento programadas en el período',
    constantMultiplier: 100,
    definition: 'Mide el cumplimiento oportuno de los mantenimientos preventivos, correctivos y predictivos de instalaciones, máquinas y equipos conectados con el módulo de Activos.',
    interpretationTemplate: 'En el período evaluado se ejecutó el {VAL}% de las órdenes de mantenimiento programadas ({NUM} de {DEN}).',
    sourceModules: ['Mantenimiento de Instalaciones y Equipos (4.2.5)', 'Inventario de Activos'],
    defaultResponsible: 'Responsable del SG-SST / Líder de Mantenimiento'
  },
  {
    id: 'ind-proc-insp',
    code: 'IND-PROC-04',
    name: 'Cumplimiento del programa de inspecciones de seguridad',
    standardRef: 'Estándar 4.2.4',
    normativeReference: 'Dec. 1072 de 2015 Art. 2.2.4.6.24 / Res. 0312 Est. 4.2.4',
    category: 'PROCESO',
    normativePeriodicity: 'TRIMESTRAL',
    defaultTargetGoal: 90,
    defaultTargetOperator: '>=',
    unitLabel: '%',
    formula: '(N° de inspecciones cerradas o ejecutadas conformes en el período / N° total de inspecciones registradas o programadas en el período) × 100',
    numeratorLabel: 'Inspecciones ejecutadas con cierre o gestión de hallazgos',
    denominatorLabel: 'Total de inspecciones planeadas/registradas en el período',
    constantMultiplier: 100,
    definition: 'Evalúa la ejecución efectiva de las inspecciones sistemáticas a instalaciones, maquinaria, equipos de emergencia y saneamiento básico.',
    interpretationTemplate: 'En el período evaluado se alcanzó un {VAL}% de cumplimiento en las inspecciones de seguridad ({NUM} de {DEN}).',
    sourceModules: ['Inspecciones de Seguridad (4.2.4)', 'Higiene y Saneamiento (3.1.8 / 3.1.9)'],
    defaultResponsible: 'Responsable del SG-SST / COPASST'
  },
  {
    id: 'ind-proc-acpm',
    code: 'IND-PROC-05',
    name: 'Eficacia y cierre de acciones correctivas, preventivas y de mejora (ACPM)',
    standardRef: 'Estándar 7.1.1',
    normativeReference: 'Dec. 1072 de 2015 Art. 2.2.4.6.33 y 2.2.4.6.34',
    category: 'PROCESO',
    normativePeriodicity: 'TRIMESTRAL',
    defaultTargetGoal: 85,
    defaultTargetOperator: '>=',
    unitLabel: '%',
    formula: '(N° de acciones ACPM cerradas eficazmente en el período / N° total de acciones ACPM con compromiso en el período) × 100',
    numeratorLabel: 'Acciones ACPM cerradas y verificadas en el período',
    denominatorLabel: 'Total de acciones ACPM exigibles en el período',
    constantMultiplier: 100,
    definition: 'Mide la eficacia del cierre oportuno de las acciones correctivas, preventivas y de mejora derivadas de auditorías, inspecciones, ATEL y revisiones.',
    interpretationTemplate: 'Se cerraron eficazmente el {VAL}% de las acciones ACPM programadas para el período ({NUM} de {DEN}).',
    sourceModules: ['Módulo Central de Acciones (ACPM)'],
    defaultResponsible: 'Responsable del SG-SST'
  },
  {
    id: 'ind-proc-atel',
    code: 'IND-PROC-06',
    name: 'Cumplimiento en investigación de incidentes, accidentes y enfermedades laborales',
    standardRef: 'Estándar 3.2.2',
    normativeReference: 'Resolución 1401 de 2007 / Res. 0312 Est. 3.2.2',
    category: 'PROCESO',
    normativePeriodicity: 'TRIMESTRAL',
    defaultTargetGoal: 100,
    defaultTargetOperator: '=',
    unitLabel: '%',
    formula: '(N° de eventos ATEL investigados por el equipo investigador / N° total de eventos ATEL reportados en el período) × 100',
    numeratorLabel: 'Eventos ATEL con investigación finalizada o cerrada',
    denominatorLabel: 'Total de eventos ATEL ocurridos en el período',
    constantMultiplier: 100,
    definition: 'Verifica que el 100% de los incidentes, accidentes de trabajo y enfermedades laborales ocurridos cuenten con investigación técnica documentada.',
    interpretationTemplate: 'El {VAL}% de los eventos ATEL del período cuentan con investigación oficial completada ({NUM} de {DEN}).',
    sourceModules: ['Módulo de Investigación ATEL (3.2.1 - 3.2.3)'],
    defaultResponsible: 'Equipo Investigador / Líder del SG-SST'
  }
];

export const MONTH_NAMES_ES: Record<number, string> = {
  1: 'Enero',
  2: 'Febrero',
  3: 'Marzo',
  4: 'Abril',
  5: 'Mayo',
  6: 'Junio',
  7: 'Julio',
  8: 'Agosto',
  9: 'Septiembre',
  10: 'Octubre',
  11: 'Noviembre',
  12: 'Diciembre'
};

export const QUARTER_MONTHS_MAP: Record<'Q1' | 'Q2' | 'Q3' | 'Q4', number[]> = {
  Q1: [1, 2, 3],
  Q2: [4, 5, 6],
  Q3: [7, 8, 9],
  Q4: [10, 11, 12]
};

export function getCalcStateLabel(
  state: IndicatorCalculationState
): 'Calculado' | 'Información incompleta' | 'Sin registros' | 'No aplica' {
  switch (state) {
    case 'CALCULADO':
      return 'Calculado';
    case 'INFORMACION_INCOMPLETA':
      return 'Información incompleta';
    case 'SIN_REGISTROS':
      return 'Sin registros';
    case 'NO_APLICA':
      return 'No aplica';
  }
}

export function evaluateIndicatorCompliance(
  calcState: IndicatorCalculationState,
  value: number | null,
  targetGoal: number,
  operator: '<=' | '>=' | '='
): {
  complianceStatus: IndicatorComplianceStatus;
  complianceLabel: string;
  isCompliant: boolean;
} {
  // Regla crítica: No considerar un indicador cumplido únicamente porque está creado o habilitado,
  // ni cuando su estado sea Información incompleta, Sin registros o No aplica.
  if (calcState !== 'CALCULADO' || value === null || Number.isNaN(value)) {
    return {
      complianceStatus: 'SIN_DATOS',
      complianceLabel: getCalcStateLabel(calcState),
      isCompliant: false
    };
  }

  if (operator === '<=') {
    if (value <= targetGoal) {
      return { complianceStatus: 'EN_META', complianceLabel: 'Cumple meta', isCompliant: true };
    }
    if (value <= (targetGoal === 0 ? 1 : targetGoal * 1.25)) {
      return { complianceStatus: 'EN_ALERTA', complianceLabel: 'En alerta', isCompliant: false };
    }
    return { complianceStatus: 'CRITICO', complianceLabel: 'Fuera de meta', isCompliant: false };
  }

  if (operator === '>=') {
    if (value >= targetGoal) {
      return { complianceStatus: 'EN_META', complianceLabel: 'Cumple meta', isCompliant: true };
    }
    if (value >= targetGoal * 0.8) {
      return { complianceStatus: 'EN_ALERTA', complianceLabel: 'En alerta', isCompliant: false };
    }
    return { complianceStatus: 'CRITICO', complianceLabel: 'Fuera de meta', isCompliant: false };
  }

  // operator === '='
  if (Math.abs(value - targetGoal) < 0.0001) {
    return { complianceStatus: 'EN_META', complianceLabel: 'Cumple meta', isCompliant: true };
  }
  return { complianceStatus: 'CRITICO', complianceLabel: 'Fuera de meta', isCompliant: false };
}

/**
 * Obtiene los trabajadores activos en un mes (YYYY-MM) o año (YYYY) específico,
 * verificando fecha de ingreso y retiro cuando estén registradas.
 */
export function getActiveWorkersForPeriod(
  workers: MasterWorker[],
  yearStr: string,
  monthNum?: number
): MasterWorker[] {
  if (!Array.isArray(workers) || workers.length === 0) return [];

  const year = Number(yearStr);
  const periodStart = monthNum
    ? `${yearStr}-${String(monthNum).padStart(2, '0')}-01`
    : `${yearStr}-01-01`;
  const lastDay = monthNum ? new Date(year, monthNum, 0).getDate() : 31;
  const periodEnd = monthNum
    ? `${yearStr}-${String(monthNum).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`
    : `${yearStr}-12-31`;

  return workers.filter(w => {
    // Si tiene fecha de ingreso posterior al fin del período, aún no estaba vinculado
    const hireDate = w.hireDate || '';
    if (hireDate && /^\d{4}-\d{2}-\d{2}/.test(hireDate) && hireDate > periodEnd) {
      return false;
    }
    // Si está inactivo y su fecha de retiro fue previa al inicio del período
    const retirementDate = (w as any).retirementDate || '';
    if (w.status === 'INACTIVO' && retirementDate && /^\d{4}-\d{2}-\d{2}/.test(retirementDate) && retirementDate < periodStart) {
      return false;
    }
    if (w.status === 'INACTIVO' && !retirementDate) {
      return false;
    }
    return true;
  });
}

export interface IndicatorsEngineContext {
  workers: MasterWorker[];
  atelGlobalState: AtelGlobalState;
  epidemiologyGlobalState: EpidemiologyGlobalState;
  occupationalHealthState?: OccupationalHealthState;
  trainingState: TrainingGlobalState;
  annualWorkPlanDocument: AnnualWorkPlanDocument;
  annualPlanMetrics?: AnnualPlanCalculatedMetrics;
  preventionControlsGlobalState?: PreventionControlsGlobalState;
  acpmActions?: AcpmAction[];
  configOverrides: Record<string, IndicatorConfigOverride>;
  zeroEventsValidations: Record<string, { confirmedBy: string; confirmedAt: string; notes?: string }>;
}

/**
 * Calcula un indicador para un período específico (`periodKey`), devolviendo:
 * - Valor calculado o null (sin inventar ceros ni porcentajes cuando falten datos o denominador = 0)
 * - Estado exacto: CALCULADO, INFORMACION_INCOMPLETA, SIN_REGISTROS, NO_APLICA
 * - Trazabilidad completa de registros que integran numerador y denominador
 */
export function calculateIndicatorForPeriod(
  indicatorId: string,
  periodKey: string, // '2026-11', '2026-Q1', '2026'
  ctx: IndicatorsEngineContext
): IndicatorPeriodCalculation {
  const override = ctx.configOverrides[indicatorId];
  const zeroValidationKey = `${indicatorId}__${periodKey}`;
  const zeroValidation = ctx.zeroEventsValidations[zeroValidationKey];

  // Parseo del periodKey
  let yearStr = '2026';
  let monthNum: number | undefined;
  let quarterKey: 'Q1' | 'Q2' | 'Q3' | 'Q4' | undefined;
  let periodLabel = periodKey;

  if (/^\d{4}-\d{2}$/.test(periodKey)) {
    const [y, m] = periodKey.split('-');
    yearStr = y;
    monthNum = Number(m);
    periodLabel = `${MONTH_NAMES_ES[monthNum] || m} ${yearStr}`;
  } else if (/^\d{4}-Q[1-4]$/.test(periodKey)) {
    const [y, q] = periodKey.split('-');
    yearStr = y;
    quarterKey = q as 'Q1' | 'Q2' | 'Q3' | 'Q4';
    periodLabel = `${quarterKey} ${yearStr}`;
  } else if (/^\d{4}$/.test(periodKey)) {
    yearStr = periodKey;
    periodLabel = `Vigencia ${yearStr}`;
  }

  const activeWorkers = getActiveWorkersForPeriod(ctx.workers, yearStr, monthNum);
  const totalWorkers = activeWorkers.length;

  const buildWorkerTraceability = (limit = 15): IndicatorTraceabilityItem[] =>
    activeWorkers.slice(0, limit).map(w => ({
      id: `tr-wrk-${w.id}`,
      code: w.docNumber || w.id,
      date: w.hireDate || yearStr,
      moduleName: 'Trabajadores (Base Maestra)',
      description: `${w.firstName} ${w.lastName} — ${w.position || 'Colaborador'} (${w.area || 'General'})`,
      valueContributed: '1 trabajador activo',
      roleInFormula: 'DENOMINADOR'
    }));

  // =========================================================================
  // 1. FRECUENCIA DE ACCIDENTALIDAD (IND-0312-01) - MENSUAL (o período adicional)
  // Fórmula: (N° de accidentes de trabajo en el mes / N° de trabajadores en el mes) * 100
  // =========================================================================
  if (indicatorId === 'ind-auto-01') {
    const targetGoal = override?.targetGoal ?? 2.0;
    const targetOperator = override?.targetOperator ?? '<=';
    const allAtRecords = (ctx.atelGlobalState?.records || []).filter(
      r => r.eventType === 'ACCIDENTE_TRABAJO'
    );

    const periodAtRecords = allAtRecords.filter(r => {
      if (!r.eventDate) return false;
      if (monthNum) {
        return r.eventDate.startsWith(`${yearStr}-${String(monthNum).padStart(2, '0')}`);
      }
      if (quarterKey) {
        const m = Number(r.eventDate.slice(5, 7));
        return r.eventDate.startsWith(yearStr) && QUARTER_MONTHS_MAP[quarterKey].includes(m);
      }
      return r.eventDate.startsWith(yearStr);
    });

    const traceability: IndicatorTraceabilityItem[] = [
      ...periodAtRecords.map(r => ({
        id: `tr-at-${r.id}`,
        code: r.code,
        date: r.eventDate,
        moduleName: 'ATEL (Accidentes de Trabajo)',
        description: `${r.workerName} — ${r.area || 'Área operativa'} (${r.severity})`,
        valueContributed: '1 accidente de trabajo',
        roleInFormula: 'NUMERADOR' as const
      })),
      ...buildWorkerTraceability()
    ];

    if (totalWorkers === 0) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: periodAtRecords.length,
        denominatorValue: 0,
        constantMultiplier: 100,
        calculatedValue: null,
        calcState: 'INFORMACION_INCOMPLETA',
        calcStateLabel: 'Información incompleta',
        calcStateReason: 'Denominador en cero: No existen trabajadores activos vinculados en el módulo de Trabajadores para el período evaluado.',
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Información incompleta',
        isCompliant: false,
        traceabilityItems: traceability
      };
    }

    if (periodAtRecords.length === 0 && !zeroValidation) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: null,
        denominatorValue: totalWorkers,
        constantMultiplier: 100,
        calculatedValue: null,
        calcState: 'SIN_REGISTROS',
        calcStateLabel: 'Sin registros',
        calcStateReason: `No hay accidentes de trabajo registrados en ${periodLabel} ni confirmación de cierre del período en cero eventos.`,
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Sin registros',
        isCompliant: false,
        traceabilityItems: traceability
      };
    }

    const numVal = periodAtRecords.length;
    const calcVal = Number(((numVal / totalWorkers) * 100).toFixed(2));
    const comp = evaluateIndicatorCompliance('CALCULADO', calcVal, targetGoal, targetOperator);

    return {
      periodKey,
      periodLabel,
      numeratorValue: numVal,
      denominatorValue: totalWorkers,
      constantMultiplier: 100,
      calculatedValue: calcVal,
      calcState: 'CALCULADO',
      calcStateLabel: 'Calculado',
      calcStateReason: zeroValidation
        ? `Período validado con 0 accidentes por ${zeroValidation.confirmedBy} (${zeroValidation.confirmedAt}).`
        : `Calculado automáticamente con ${numVal} AT y ${totalWorkers} trabajadores activos.`,
      complianceStatus: comp.complianceStatus,
      complianceLabel: comp.complianceLabel,
      isCompliant: comp.isCompliant,
      traceabilityItems: traceability,
      zeroEventsConfirmedBy: zeroValidation?.confirmedBy,
      zeroEventsConfirmedAt: zeroValidation?.confirmedAt
    };
  }

  // =========================================================================
  // 2. SEVERIDAD DE ACCIDENTALIDAD (IND-0312-02) - MENSUAL
  // Fórmula: ((N° días de incapacidad por AT en el mes + N° días cargados en el mes) / N° trabajadores en el mes) * 100
  // =========================================================================
  if (indicatorId === 'ind-auto-02') {
    const targetGoal = override?.targetGoal ?? 20;
    const targetOperator = override?.targetOperator ?? '<=';
    const chargedDays = override?.chargedDaysByMonth?.[periodKey] ?? 0;

    const allAtRecords = (ctx.atelGlobalState?.records || []).filter(
      r => r.eventType === 'ACCIDENTE_TRABAJO'
    );

    const periodAtRecords = allAtRecords.filter(r => {
      if (!r.eventDate) return false;
      if (monthNum) {
        return r.eventDate.startsWith(`${yearStr}-${String(monthNum).padStart(2, '0')}`);
      }
      if (quarterKey) {
        const m = Number(r.eventDate.slice(5, 7));
        return r.eventDate.startsWith(yearStr) && QUARTER_MONTHS_MAP[quarterKey].includes(m);
      }
      return r.eventDate.startsWith(yearStr);
    });

    // También consultar incapacidades por ACCIDENTE_TRABAJO en Ausentismo no duplicadas con ATEL
    const atAbsenteeism = (ctx.epidemiologyGlobalState?.absenteeismRecords || []).filter(a => {
      if (a.contingencyType !== 'ACCIDENTE_TRABAJO' || !a.startDate) return false;
      const matchesPeriod = monthNum
        ? a.startDate.startsWith(`${yearStr}-${String(monthNum).padStart(2, '0')}`)
        : quarterKey
          ? a.startDate.startsWith(yearStr) && QUARTER_MONTHS_MAP[quarterKey].includes(Number(a.startDate.slice(5, 7)))
          : a.startDate.startsWith(yearStr);
      if (!matchesPeriod) return false;
      const alreadyInAtel = periodAtRecords.some(
        r => r.documentNumber === a.documentNumber && r.eventDate === a.startDate
      );
      return !alreadyInAtel;
    });

    const daysFromAtel = periodAtRecords.reduce((acc, r) => acc + (Number(r.daysOfDisability) || 0), 0);
    const daysFromAbs = atAbsenteeism.reduce((acc, a) => acc + (Number(a.daysOfAbsence) || 0), 0);
    const totalDaysLost = daysFromAtel + daysFromAbs + chargedDays;

    const traceability: IndicatorTraceabilityItem[] = [
      ...periodAtRecords.map(r => ({
        id: `tr-sev-at-${r.id}`,
        code: r.code,
        date: r.eventDate,
        moduleName: 'ATEL (Días de Incapacidad AT)',
        description: `${r.workerName} — ${r.furatDetails?.eventNarrative?.slice(0, 70) || r.furatDetails?.injuryType || 'Accidente de trabajo'}`,
        valueContributed: `${Number(r.daysOfDisability) || 0} días de incapacidad`,
        roleInFormula: 'NUMERADOR' as const
      })),
      ...atAbsenteeism.map(a => ({
        id: `tr-sev-abs-${a.id}`,
        code: a.code,
        date: a.startDate,
        moduleName: 'Incapacidades Médicas (Origen AT)',
        description: `${a.workerName} — ${a.cie10Diagnosis}`,
        valueContributed: `${Number(a.daysOfAbsence) || 0} días de incapacidad AT`,
        roleInFormula: 'NUMERADOR' as const
      })),
      ...(chargedDays > 0
        ? [
            {
              id: `tr-sev-charged-${periodKey}`,
              code: `CARG-${periodKey}`,
              date: periodKey,
              moduleName: 'Configuración Técnica Res. 0312',
              description: 'Días cargados por pérdida de capacidad laboral o evento grave',
              valueContributed: `${chargedDays} días cargados`,
              roleInFormula: 'NUMERADOR' as const
            }
          ]
        : []),
      ...buildWorkerTraceability()
    ];

    if (totalWorkers === 0) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: totalDaysLost,
        denominatorValue: 0,
        constantMultiplier: 100,
        calculatedValue: null,
        calcState: 'INFORMACION_INCOMPLETA',
        calcStateLabel: 'Información incompleta',
        calcStateReason: 'Denominador en cero: No existen trabajadores activos en el módulo de Trabajadores para el período.',
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Información incompleta',
        isCompliant: false,
        traceabilityItems: traceability
      };
    }

    if (periodAtRecords.length === 0 && atAbsenteeism.length === 0 && chargedDays === 0 && !zeroValidation) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: null,
        denominatorValue: totalWorkers,
        constantMultiplier: 100,
        calculatedValue: null,
        calcState: 'SIN_REGISTROS',
        calcStateLabel: 'Sin registros',
        calcStateReason: `No existen registros de incapacidad por accidente de trabajo ni accidentes reportados en ${periodLabel}.`,
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Sin registros',
        isCompliant: false,
        traceabilityItems: traceability
      };
    }

    const calcVal = Number(((totalDaysLost / totalWorkers) * 100).toFixed(2));
    const comp = evaluateIndicatorCompliance('CALCULADO', calcVal, targetGoal, targetOperator);

    return {
      periodKey,
      periodLabel,
      numeratorValue: totalDaysLost,
      denominatorValue: totalWorkers,
      constantMultiplier: 100,
      calculatedValue: calcVal,
      calcState: 'CALCULADO',
      calcStateLabel: 'Calculado',
      calcStateReason: zeroValidation
        ? `Período validado con 0 días perdidos por ${zeroValidation.confirmedBy} (${zeroValidation.confirmedAt}).`
        : `Calculado con ${totalDaysLost} días (${daysFromAtel + daysFromAbs} incapacidad + ${chargedDays} cargados) sobre ${totalWorkers} trabajadores.`,
      complianceStatus: comp.complianceStatus,
      complianceLabel: comp.complianceLabel,
      isCompliant: comp.isCompliant,
      traceabilityItems: traceability,
      zeroEventsConfirmedBy: zeroValidation?.confirmedBy,
      zeroEventsConfirmedAt: zeroValidation?.confirmedAt
    };
  }

  // =========================================================================
  // 3. PROPORCIÓN DE ACCIDENTES DE TRABAJO MORTALES (IND-0312-03) - ANUAL
  // Fórmula: (N° de AT mortales en el año / Total de AT en el año) * 100
  // Regla estricta: Si Total AT en el año === 0 -> Denominador = 0 -> NO_APLICA
  // =========================================================================
  if (indicatorId === 'ind-auto-03') {
    const targetGoal = override?.targetGoal ?? 0;
    const targetOperator = override?.targetOperator ?? '=';

    const allAtInPeriod = (ctx.atelGlobalState?.records || []).filter(r => {
      if (r.eventType !== 'ACCIDENTE_TRABAJO' || !r.eventDate) return false;
      if (monthNum) return r.eventDate.startsWith(`${yearStr}-${String(monthNum).padStart(2, '0')}`);
      if (quarterKey) {
        const m = Number(r.eventDate.slice(5, 7));
        return r.eventDate.startsWith(yearStr) && QUARTER_MONTHS_MAP[quarterKey].includes(m);
      }
      return r.eventDate.startsWith(yearStr);
    });

    const fatalAtInPeriod = allAtInPeriod.filter(r => r.severity === 'MORTAL');

    const traceability: IndicatorTraceabilityItem[] = allAtInPeriod.map(r => ({
      id: `tr-mort-${r.id}`,
      code: r.code,
      date: r.eventDate,
      moduleName: 'ATEL (Accidentes de Trabajo)',
      description: `${r.workerName} — Severidad: ${r.severity} (${r.area || 'General'})`,
      valueContributed: r.severity === 'MORTAL' ? '1 AT Mortal (Numerador y Denominador)' : '1 AT No Mortal (Denominador)',
      roleInFormula: r.severity === 'MORTAL' ? 'NUMERADOR' : 'DENOMINADOR'
    }));

    if (allAtInPeriod.length === 0) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: 0,
        denominatorValue: 0,
        constantMultiplier: 100,
        calculatedValue: null,
        calcState: 'NO_APLICA',
        calcStateLabel: 'No aplica',
        calcStateReason: `No aplica en ${periodLabel}: El denominador (Total de accidentes de trabajo en el período) es 0. No se divide entre cero ni se inventa 0%.`,
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'No aplica',
        isCompliant: false,
        traceabilityItems: []
      };
    }

    const calcVal = Number(((fatalAtInPeriod.length / allAtInPeriod.length) * 100).toFixed(2));
    const comp = evaluateIndicatorCompliance('CALCULADO', calcVal, targetGoal, targetOperator);

    return {
      periodKey,
      periodLabel,
      numeratorValue: fatalAtInPeriod.length,
      denominatorValue: allAtInPeriod.length,
      constantMultiplier: 100,
      calculatedValue: calcVal,
      calcState: 'CALCULADO',
      calcStateLabel: 'Calculado',
      calcStateReason: `Calculado sobre ${allAtInPeriod.length} accidente(s) de trabajo registrados en ${periodLabel} (${fatalAtInPeriod.length} mortales).`,
      complianceStatus: comp.complianceStatus,
      complianceLabel: comp.complianceLabel,
      isCompliant: comp.isCompliant,
      traceabilityItems: traceability
    };
  }

  // =========================================================================
  // 4. PREVALENCIA DE LA ENFERMEDAD LABORAL (IND-0312-04) - ANUAL
  // Fórmula: (N° de casos nuevos y antiguos de EL en el período Z / Promedio de trabajadores en el período Z) * 100.000
  // =========================================================================
  if (indicatorId === 'ind-auto-04') {
    const targetGoal = override?.targetGoal ?? 10;
    const targetOperator = override?.targetOperator ?? '<=';
    const periodEnd = monthNum
      ? `${yearStr}-${String(monthNum).padStart(2, '0')}-31`
      : quarterKey
        ? `${yearStr}-${String(QUARTER_MONTHS_MAP[quarterKey][2]).padStart(2, '0')}-31`
        : `${yearStr}-12-31`;

    // Casos nuevos y antiguos (eventDate <= fin del período) en ATEL
    const elAtelCases = (ctx.atelGlobalState?.records || []).filter(
      r => r.eventType === 'ENFERMEDAD_LABORAL' && (!r.eventDate || r.eventDate <= periodEnd)
    );

    // Casos en Medicina Laboral (restricciones/casos de origen ENFERMEDAD_LABORAL) no duplicados
    const elRestrictions = (ctx.occupationalHealthState?.restrictions || []).filter(res => {
      if ((res as any).origin !== 'ENFERMEDAD_LABORAL') return false;
      const issueDate = (res as any).issueDate || (res as any).startDate || '';
      if (issueDate && issueDate > periodEnd) return false;
      const dup = elAtelCases.some(
        c => c.documentNumber === (res as any).documentNumber || c.workerName === (res as any).workerName
      );
      return !dup;
    });

    const totalElCases = elAtelCases.length + elRestrictions.length;

    const traceability: IndicatorTraceabilityItem[] = [
      ...elAtelCases.map(c => ({
        id: `tr-prev-atel-${c.id}`,
        code: c.code,
        date: c.eventDate,
        moduleName: 'ATEL (Enfermedad Laboral)',
        description: `${c.workerName} — ${c.furatDetails?.injuryType || c.furatDetails?.eventNarrative?.slice(0, 70) || 'Caso calificado EL'} (${c.eventDate?.startsWith(yearStr) ? 'Caso nuevo' : 'Caso antiguo'})`,
        valueContributed: '1 caso de Enfermedad Laboral',
        roleInFormula: 'NUMERADOR' as const
      })),
      ...elRestrictions.map(r => ({
        id: `tr-prev-med-${r.id}`,
        code: `MED-${r.id}`,
        date: (r as any).issueDate || yearStr,
        moduleName: 'Medicina Laboral (Seguimiento EL)',
        description: `${(r as any).workerName || 'Trabajador'} — ${(r as any).diagnosis || 'Patología laboral'}`,
        valueContributed: '1 caso de Enfermedad Laboral',
        roleInFormula: 'NUMERADOR' as const
      })),
      ...buildWorkerTraceability()
    ];

    if (totalWorkers === 0) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: totalElCases,
        denominatorValue: 0,
        constantMultiplier: 100000,
        calculatedValue: null,
        calcState: 'INFORMACION_INCOMPLETA',
        calcStateLabel: 'Información incompleta',
        calcStateReason: 'Denominador en cero: No hay trabajadores activos registrados en la Base Maestra para calcular el promedio de trabajadores.',
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Información incompleta',
        isCompliant: false,
        traceabilityItems: traceability
      };
    }

    if (totalElCases === 0 && !zeroValidation) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: null,
        denominatorValue: totalWorkers,
        constantMultiplier: 100000,
        calculatedValue: null,
        calcState: 'SIN_REGISTROS',
        calcStateLabel: 'Sin registros',
        calcStateReason: `No existen casos antiguos ni nuevos de enfermedad laboral registrados hasta ${periodLabel}, ni validación de cierre en 0 casos.`,
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Sin registros',
        isCompliant: false,
        traceabilityItems: traceability
      };
    }

    const calcVal = Number(((totalElCases / totalWorkers) * 100000).toFixed(1));
    const comp = evaluateIndicatorCompliance('CALCULADO', calcVal, targetGoal, targetOperator);

    return {
      periodKey,
      periodLabel,
      numeratorValue: totalElCases,
      denominatorValue: totalWorkers,
      constantMultiplier: 100000,
      calculatedValue: calcVal,
      calcState: 'CALCULADO',
      calcStateLabel: 'Calculado',
      calcStateReason: zeroValidation
        ? `Período validado con 0 casos prevalentes de EL por ${zeroValidation.confirmedBy} (${zeroValidation.confirmedAt}).`
        : `Calculado con ${totalElCases} caso(s) nuevos y antiguos de EL sobre ${totalWorkers} trabajadores.`,
      complianceStatus: comp.complianceStatus,
      complianceLabel: comp.complianceLabel,
      isCompliant: comp.isCompliant,
      traceabilityItems: traceability,
      zeroEventsConfirmedBy: zeroValidation?.confirmedBy,
      zeroEventsConfirmedAt: zeroValidation?.confirmedAt
    };
  }

  // =========================================================================
  // 5. INCIDENCIA DE LA ENFERMEDAD LABORAL (IND-0312-05) - ANUAL
  // Fórmula: (N° de casos nuevos de EL en el período Z / Promedio de trabajadores en el período Z) * 100.000
  // =========================================================================
  if (indicatorId === 'ind-auto-05') {
    const targetGoal = override?.targetGoal ?? 5;
    const targetOperator = override?.targetOperator ?? '<=';

    const newElCases = (ctx.atelGlobalState?.records || []).filter(r => {
      if (r.eventType !== 'ENFERMEDAD_LABORAL' || !r.eventDate) return false;
      if (monthNum) return r.eventDate.startsWith(`${yearStr}-${String(monthNum).padStart(2, '0')}`);
      if (quarterKey) {
        const m = Number(r.eventDate.slice(5, 7));
        return r.eventDate.startsWith(yearStr) && QUARTER_MONTHS_MAP[quarterKey].includes(m);
      }
      return r.eventDate.startsWith(yearStr);
    });

    const traceability: IndicatorTraceabilityItem[] = [
      ...newElCases.map(c => ({
        id: `tr-inc-atel-${c.id}`,
        code: c.code,
        date: c.eventDate,
        moduleName: 'ATEL (Enfermedad Laboral Nueva)',
        description: `${c.workerName} — ${c.furatDetails?.injuryType || c.furatDetails?.eventNarrative?.slice(0, 70) || 'Caso nuevo calificado EL'}`,
        valueContributed: '1 caso nuevo de Enfermedad Laboral',
        roleInFormula: 'NUMERADOR' as const
      })),
      ...buildWorkerTraceability()
    ];

    if (totalWorkers === 0) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: newElCases.length,
        denominatorValue: 0,
        constantMultiplier: 100000,
        calculatedValue: null,
        calcState: 'INFORMACION_INCOMPLETA',
        calcStateLabel: 'Información incompleta',
        calcStateReason: 'Denominador en cero: No hay trabajadores activos registrados en la Base Maestra para el período.',
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Información incompleta',
        isCompliant: false,
        traceabilityItems: traceability
      };
    }

    if (newElCases.length === 0 && !zeroValidation) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: null,
        denominatorValue: totalWorkers,
        constantMultiplier: 100000,
        calculatedValue: null,
        calcState: 'SIN_REGISTROS',
        calcStateLabel: 'Sin registros',
        calcStateReason: `No existen casos nuevos de enfermedad laboral registrados en ${periodLabel}, ni validación de cierre en 0 casos.`,
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Sin registros',
        isCompliant: false,
        traceabilityItems: traceability
      };
    }

    const calcVal = Number(((newElCases.length / totalWorkers) * 100000).toFixed(1));
    const comp = evaluateIndicatorCompliance('CALCULADO', calcVal, targetGoal, targetOperator);

    return {
      periodKey,
      periodLabel,
      numeratorValue: newElCases.length,
      denominatorValue: totalWorkers,
      constantMultiplier: 100000,
      calculatedValue: calcVal,
      calcState: 'CALCULADO',
      calcStateLabel: 'Calculado',
      calcStateReason: zeroValidation
        ? `Período validado con 0 casos nuevos de EL por ${zeroValidation.confirmedBy} (${zeroValidation.confirmedAt}).`
        : `Calculado con ${newElCases.length} caso(s) nuevo(s) de EL sobre ${totalWorkers} trabajadores.`,
      complianceStatus: comp.complianceStatus,
      complianceLabel: comp.complianceLabel,
      isCompliant: comp.isCompliant,
      traceabilityItems: traceability,
      zeroEventsConfirmedBy: zeroValidation?.confirmedBy,
      zeroEventsConfirmedAt: zeroValidation?.confirmedAt
    };
  }

  // =========================================================================
  // 6. AUSENTISMO POR CAUSA MÉDICA (IND-0312-06) - MENSUAL
  // Fórmula: (N° de días de ausencia por incapacidad laboral o común en el mes / N° de días de trabajo programados en el mes) * 100
  // Denominador calculado desde Base Maestra de Trabajadores (jornada, festivos, ingreso/retiro e historial).
  // =========================================================================
  if (indicatorId === 'ind-auto-06') {
    const targetGoal = override?.targetGoal ?? 3.0;
    const targetOperator = override?.targetOperator ?? '<=';
    const manualPeriodOverride = override?.manualScheduledDaysByPeriod?.[periodKey];

    // Calcular fechas límite del período
    const startMonth = monthNum ? monthNum : quarterKey ? QUARTER_MONTHS_MAP[quarterKey][0] : 1;
    const endMonth = monthNum ? monthNum : quarterKey ? QUARTER_MONTHS_MAP[quarterKey][2] : 12;
    const periodStartStr = `${yearStr}-${String(startMonth).padStart(2, '0')}-01`;
    const lastDayOfEndMonth = new Date(Number(yearStr), endMonth, 0).getDate();
    const periodEndStr = `${yearStr}-${String(endMonth).padStart(2, '0')}-${String(lastDayOfEndMonth).padStart(2, '0')}`;

    // Festivos oficiales de Colombia (fijos + Ley Emiliani + Pascua)
    const getColombianHolidaysForYear = (yr: number): Set<string> => {
      const fmt = (d: Date) =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const nextMonday = (m: number, day: number) => {
        const dt = new Date(yr, m - 1, day);
        const dow = dt.getDay();
        if (dow === 1) return dt;
        const diff = dow === 0 ? 1 : 8 - dow;
        dt.setDate(dt.getDate() + diff);
        return dt;
      };
      // Algoritmo de Pascua (Butcher)
      const a = yr % 19;
      const b = Math.floor(yr / 100);
      const c = yr % 100;
      const d = Math.floor(b / 4);
      const e = b % 4;
      const f = Math.floor((b + 8) / 25);
      const g = Math.floor((b - f + 1) / 3);
      const h = (19 * a + b - d - g + 15) % 30;
      const i = Math.floor(c / 4);
      const k = c % 4;
      const l = (32 + 2 * e + 2 * i - h - k) % 7;
      const m = Math.floor((a + 11 * h + 22 * l) / 451);
      const easterMonth = Math.floor((h + l - 7 * m + 114) / 31);
      const easterDay = ((h + l - 7 * m + 114) % 31) + 1;
      const easter = new Date(yr, easterMonth - 1, easterDay);
      const addDays = (base: Date, days: number) => {
        const nd = new Date(base);
        nd.setDate(nd.getDate() + days);
        return nd;
      };

      const set = new Set<string>([
        `${yr}-01-01`, // Año Nuevo
        `${yr}-05-01`, // Día del Trabajo
        `${yr}-07-20`, // Independencia
        `${yr}-08-07`, // Batalla de Boyacá
        `${yr}-12-08`, // Inmaculada Concepción
        `${yr}-12-25`, // Navidad
        fmt(nextMonday(1, 6)),   // Reyes Magos
        fmt(nextMonday(3, 19)),  // San José
        fmt(nextMonday(6, 29)),  // San Pedro y San Pablo
        fmt(nextMonday(8, 15)),  // Asunción
        fmt(nextMonday(10, 12)), // Día de la Raza
        fmt(nextMonday(11, 1)),  // Todos los Santos
        fmt(nextMonday(11, 11)), // Independencia de Cartagena
        fmt(addDays(easter, -3)), // Jueves Santo
        fmt(addDays(easter, -2)), // Viernes Santo
        fmt(addDays(easter, 43)), // Ascensión (Lunes)
        fmt(addDays(easter, 64)), // Corpus Christi (Lunes)
        fmt(addDays(easter, 71))  // Sagrado Corazón (Lunes)
      ]);
      return set;
    };

    const holidays = getColombianHolidaysForYear(Number(yearStr));
    const DOW_CODE: Array<'DOM' | 'LUN' | 'MAR' | 'MIE' | 'JUE' | 'VIE' | 'SAB'> = [
      'DOM',
      'LUN',
      'MAR',
      'MIE',
      'JUE',
      'VIE',
      'SAB'
    ];

    const periodWorkers = (ctx.workers || []).filter(w => {
      if (w.hireDate && w.hireDate > periodEndStr) return false;
      if (w.terminationDate && w.terminationDate < periodStartStr) return false;
      if (!w.terminationDate && w.status === 'INACTIVO') return false;
      return true;
    });

    const workerDetails: AbsenteeismWorkerScheduleDetail[] = [];
    const missingScheduleWorkers: Array<{ workerId: string; workerName: string; docNumber: string }> = [];
    let holidaysExcludedCount = 0;

    if (!manualPeriodOverride) {
      for (const w of periodWorkers) {
        const fullName = `${w.firstName} ${w.lastName}`.trim();
        const hasHistory = Boolean(w.workScheduleHistory && w.workScheduleHistory.length > 0);
        const defaultDays =
          w.habitualWorkDays && w.habitualWorkDays.length > 0
            ? w.habitualWorkDays
            : w.workScheduleType === 'LUNES_VIERNES'
              ? (['LUN', 'MAR', 'MIE', 'JUE', 'VIE'] as const)
              : w.workScheduleType === 'LUNES_SABADO'
                ? (['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB'] as const)
                : [];

        if (!w.workScheduleType && defaultDays.length === 0 && !hasHistory) {
          missingScheduleWorkers.push({ workerId: w.id, workerName: fullName, docNumber: w.docNumber });
          workerDetails.push({
            workerId: w.id,
            workerName: fullName,
            docNumber: w.docNumber,
            scheduleLabel: 'Pendiente de asignar jornada',
            scheduledDays: 0,
            missingSchedule: true
          });
          continue;
        }

        if (w.workScheduleType === 'TURNOS_ROTATIVOS' && defaultDays.length === 0 && !hasHistory) {
          missingScheduleWorkers.push({ workerId: w.id, workerName: fullName, docNumber: w.docNumber });
          workerDetails.push({
            workerId: w.id,
            workerName: fullName,
            docNumber: w.docNumber,
            scheduleLabel: 'Turnos rotativos (sin días definidos)',
            scheduledDays: 0,
            missingSchedule: true
          });
          continue;
        }

        const effStart = w.hireDate && w.hireDate > periodStartStr ? w.hireDate : periodStartStr;
        const effEnd = w.terminationDate && w.terminationDate < periodEndStr ? w.terminationDate : periodEndStr;

        const sortedHistory = [...(w.workScheduleHistory || [])].sort((a, b) =>
          a.effectiveDate.localeCompare(b.effectiveDate)
        );

        let workerDays = 0;
        const cursor = new Date(`${effStart}T00:00:00`);
        const endDt = new Date(`${effEnd}T00:00:00`);
        while (cursor <= endDt) {
          const dayStr = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(
            cursor.getDate()
          ).padStart(2, '0')}`;
          const dowCode = DOW_CODE[cursor.getDay()];

          let activeScheduleType = w.workScheduleType;
          let activeWorkDays: readonly string[] = defaultDays;

          for (const h of sortedHistory) {
            if (h.effectiveDate <= dayStr) {
              activeScheduleType = h.scheduleType;
              activeWorkDays = h.workDays;
            }
          }

          if (activeWorkDays.includes(dowCode)) {
            const isHoliday = holidays.has(dayStr);
            if (isHoliday && activeScheduleType !== 'TURNOS_ROTATIVOS') {
              holidaysExcludedCount += 1;
            } else {
              workerDays += 1;
            }
          }
          cursor.setDate(cursor.getDate() + 1);
        }

        const labelMap: Record<string, string> = {
          LUNES_VIERNES: 'Lunes a viernes',
          LUNES_SABADO: 'Lunes a sábado',
          TURNOS_ROTATIVOS: 'Turnos rotativos',
          OTRA: 'Jornada personalizada'
        };

        workerDetails.push({
          workerId: w.id,
          workerName: fullName,
          docNumber: w.docNumber,
          scheduleLabel: `${labelMap[w.workScheduleType || 'OTRA'] || 'Personalizada'} (${w.hoursPerDay ?? 8}h/día)`,
          scheduledDays: workerDays,
          missingSchedule: false
        });
      }
    }

    const scheduledWorkDays = manualPeriodOverride
      ? manualPeriodOverride.days
      : workerDetails.reduce((acc, wd) => acc + wd.scheduledDays, 0);

    // Solo incluir ausencias por causa médica o accidente/enfermedad laboral (Res. 0312 Art. 30).
    // Permisos, licencias y "OTRA" categoría se conservan en el módulo pero NO se miden en este indicador.
    const MEDICAL_CAUSE_TYPES = new Set(['ENFERMEDAD_COMUN', 'ACCIDENTE_TRABAJO', 'ENFERMEDAD_LABORAL']);
    const absRecords = (ctx.epidemiologyGlobalState?.absenteeismRecords || []).filter(a => {
      if (!a.startDate || a.recordStatus === 'ANULADA') return false;
      if (!MEDICAL_CAUSE_TYPES.has(a.contingencyType)) return false;
      if (monthNum) return a.startDate.startsWith(`${yearStr}-${String(monthNum).padStart(2, '0')}`);
      if (quarterKey) {
        const m = Number(a.startDate.slice(5, 7));
        return a.startDate.startsWith(yearStr) && QUARTER_MONTHS_MAP[quarterKey].includes(m);
      }
      return a.startDate.startsWith(yearStr);
    });

    // También incluir días de incapacidad registrados en ATEL (AT o EL) no duplicados en Ausentismo
    const atelWithDisability = (ctx.atelGlobalState?.records || []).filter(r => {
      if (!r.eventDate || !(Number(r.daysOfDisability) > 0)) return false;
      const inPeriod = monthNum
        ? r.eventDate.startsWith(`${yearStr}-${String(monthNum).padStart(2, '0')}`)
        : quarterKey
          ? r.eventDate.startsWith(yearStr) && QUARTER_MONTHS_MAP[quarterKey].includes(Number(r.eventDate.slice(5, 7)))
          : r.eventDate.startsWith(yearStr);
      if (!inPeriod) return false;
      const dup = absRecords.some(
        a => a.documentNumber === r.documentNumber && a.startDate === r.eventDate
      );
      return !dup;
    });

    const daysFromAbsModule = absRecords.reduce((acc, a) => acc + (Number(a.daysOfAbsence) || 0), 0);
    const daysFromAtelModule = atelWithDisability.reduce((acc, r) => acc + (Number(r.daysOfDisability) || 0), 0);
    const totalAbsenceDays = daysFromAbsModule + daysFromAtelModule;

    const breakdown: AbsenteeismCalculationBreakdown = {
      periodKey,
      periodLabel,
      workersIncludedCount: periodWorkers.length,
      medicalAbsenceDays: totalAbsenceDays,
      totalScheduledDays: scheduledWorkDays,
      percentageResult:
        !manualPeriodOverride && missingScheduleWorkers.length > 0
          ? null
          : scheduledWorkDays > 0
            ? Number(((totalAbsenceDays / scheduledWorkDays) * 100).toFixed(2))
            : null,
      holidaysExcludedCount,
      workerDetails,
      missingScheduleWorkers,
      manualOverrideUsed: manualPeriodOverride
    };

    const traceability: IndicatorTraceabilityItem[] = [
      ...absRecords.map(a => ({
        id: `tr-aus-abs-${a.id}`,
        code: a.code,
        date: a.startDate,
        moduleName: 'Incapacidades y Ausentismo (Gestión de Salud)',
        description: `${a.workerName} — ${a.contingencyType.replace(/_/g, ' ')} (${a.issuingEntity || 'Entidad por precisar'})`,
        valueContributed: `${a.daysOfAbsence} días de ausencia`,
        roleInFormula: 'NUMERADOR' as const
      })),
      ...atelWithDisability.map(r => ({
        id: `tr-aus-atel-${r.id}`,
        code: r.code,
        date: r.eventDate,
        moduleName: 'ATEL (Incapacidad Laboral)',
        description: `${r.workerName} — ${r.eventType.replace('_', ' ')} (${r.area || 'General'})`,
        valueContributed: `${r.daysOfDisability} días de incapacidad`,
        roleInFormula: 'NUMERADOR' as const
      })),
      ...(manualPeriodOverride
        ? [
            {
              id: `tr-aus-den-manual-${periodKey}`,
              code: `JOR-MAN-${periodKey}`,
              date: periodKey,
              moduleName: 'Jornadas Variables / Ajuste Manual',
              description: `${manualPeriodOverride.justification} (Reg: ${manualPeriodOverride.responsible})`,
              valueContributed: `${manualPeriodOverride.days} días programados`,
              roleInFormula: 'DENOMINADOR' as const
            }
          ]
        : periodWorkers.length > 0
          ? [
              {
                id: `tr-aus-den-${periodKey}`,
                code: `NOM-${periodKey}`,
                date: periodKey,
                moduleName: 'Base Maestra de Trabajadores (Jornadas)',
                description: `${periodWorkers.length} trabajadores activos • Días laborables según jornada y festivos`,
                valueContributed: `${scheduledWorkDays} días programados`,
                roleInFormula: 'DENOMINADOR' as const
              }
            ]
          : [])
    ];

    if (!manualPeriodOverride && missingScheduleWorkers.length > 0) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: totalAbsenceDays,
        denominatorValue: scheduledWorkDays > 0 ? scheduledWorkDays : null,
        constantMultiplier: 100,
        calculatedValue: null,
        calcState: 'INFORMACION_INCOMPLETA',
        calcStateLabel: 'Información incompleta',
        calcStateReason: `Información incompleta: faltan jornadas laborales asignadas en ${missingScheduleWorkers.length} trabajador(es): ${missingScheduleWorkers
          .slice(0, 5)
          .map(w => w.workerName)
          .join(', ')}${missingScheduleWorkers.length > 5 ? '...' : ''}.`,
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Información incompleta',
        isCompliant: false,
        traceabilityItems: traceability,
        absenteeismBreakdown: breakdown
      };
    }

    if (periodWorkers.length === 0 || scheduledWorkDays === 0) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: totalAbsenceDays,
        denominatorValue: 0,
        constantMultiplier: 100,
        calculatedValue: null,
        calcState: 'INFORMACION_INCOMPLETA',
        calcStateLabel: 'Información incompleta',
        calcStateReason: 'Denominador en cero: No hay trabajadores activos o días laborales programados configurados para el período.',
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Información incompleta',
        isCompliant: false,
        traceabilityItems: traceability,
        absenteeismBreakdown: breakdown
      };
    }

    const incompleteAbsRecords = absRecords.filter(a => !(Number(a.daysOfAbsence) > 0) || !a.endDate);
    if (incompleteAbsRecords.length > 0) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: totalAbsenceDays,
        denominatorValue: scheduledWorkDays,
        constantMultiplier: 100,
        calculatedValue: null,
        calcState: 'INFORMACION_INCOMPLETA',
        calcStateLabel: 'Información incompleta',
        calcStateReason: `Existen ${incompleteAbsRecords.length} registro(s) de incapacidad en ${periodLabel} sin número de días válido o sin fecha de finalización (${incompleteAbsRecords.map(r => r.code).join(', ')}).`,
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Información incompleta',
        isCompliant: false,
        traceabilityItems: traceability,
        absenteeismBreakdown: breakdown
      };
    }

    if (absRecords.length === 0 && atelWithDisability.length === 0 && !zeroValidation) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: null,
        denominatorValue: scheduledWorkDays,
        constantMultiplier: 100,
        calculatedValue: null,
        calcState: 'SIN_REGISTROS',
        calcStateLabel: 'Sin registros',
        calcStateReason: `No existen incapacidades médicas (comunes o laborales) registradas en ${periodLabel} ni validación de período con 0 ausencias.`,
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Sin registros',
        isCompliant: false,
        traceabilityItems: traceability,
        absenteeismBreakdown: breakdown
      };
    }

    const calcVal = Number(((totalAbsenceDays / scheduledWorkDays) * 100).toFixed(2));
    const comp = evaluateIndicatorCompliance('CALCULADO', calcVal, targetGoal, targetOperator);

    return {
      periodKey,
      periodLabel,
      numeratorValue: totalAbsenceDays,
      denominatorValue: scheduledWorkDays,
      constantMultiplier: 100,
      calculatedValue: calcVal,
      calcState: 'CALCULADO',
      calcStateLabel: 'Calculado',
      calcStateReason: zeroValidation
        ? `Período validado con 0 días de incapacidad por ${zeroValidation.confirmedBy} (${zeroValidation.confirmedAt}).`
        : manualPeriodOverride
          ? `Calculado con ${totalAbsenceDays} días de incapacidad sobre ${scheduledWorkDays} días programados (ajuste manual para jornadas variables por ${manualPeriodOverride.responsible}).`
          : `Calculado con ${totalAbsenceDays} días de incapacidad médica sobre ${scheduledWorkDays} días programados (${periodWorkers.length} trabajadores según jornada y festivos).`,
      complianceStatus: comp.complianceStatus,
      complianceLabel: comp.complianceLabel,
      isCompliant: comp.isCompliant,
      traceabilityItems: traceability,
      absenteeismBreakdown: breakdown,
      zeroEventsConfirmedBy: zeroValidation?.confirmedBy,
      zeroEventsConfirmedAt: zeroValidation?.confirmedAt
    };
  }

  // =========================================================================
  // 7. CUMPLIMIENTO DEL PLAN DE CAPACITACIÓN (IND-GES-01) - TRIMESTRAL
  // Fórmula: (N° de capacitaciones ejecutadas en el período / N° de capacitaciones programadas en el período) * 100
  // Regla estricta: Si programadas === 0 -> SIN_REGISTROS (nunca 100% ni 0%)
  // =========================================================================
  if (indicatorId === 'ind-auto-07') {
    const targetGoal = override?.targetGoal ?? 90;
    const targetOperator = override?.targetOperator ?? '>=';
    const planActivities = ctx.trainingState?.planActivities || [];

    const filteredTrainings = planActivities.filter(a => {
      // Verificar año si tiene scheduledDate
      if (a.scheduledDate && /^\d{4}/.test(a.scheduledDate) && !a.scheduledDate.startsWith(yearStr)) {
        return false;
      }
      if (monthNum) {
        return a.scheduledMonth === monthNum;
      }
      if (quarterKey) {
        return QUARTER_MONTHS_MAP[quarterKey].includes(a.scheduledMonth);
      }
      return true;
    });

    const executedTrainings = filteredTrainings.filter(
      a => a.status === 'EJECUTADA' || a.status === 'CERRADA'
    );

    const traceability: IndicatorTraceabilityItem[] = filteredTrainings.map(a => {
      const isExec = a.status === 'EJECUTADA' || a.status === 'CERRADA';
      return {
        id: `tr-cap-${a.id}`,
        code: a.code || a.id,
        date: a.actualDate || a.scheduledDate || `${yearStr}-${String(a.scheduledMonth).padStart(2, '0')}`,
        moduleName: 'Capacitación SST (Estándar 1.2.1)',
        description: `${a.topic} — Estado: ${a.status}`,
        valueContributed: isExec ? 'Ejecutada (Numerador y Denominador)' : 'Programada pendiente (Denominador)',
        roleInFormula: isExec ? 'NUMERADOR' : 'DENOMINADOR'
      };
    });

    if (filteredTrainings.length === 0) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: 0,
        denominatorValue: 0,
        constantMultiplier: 100,
        calculatedValue: null,
        calcState: 'SIN_REGISTROS',
        calcStateLabel: 'Sin registros',
        calcStateReason: `No existen capacitaciones programadas en el Plan de Capacitación para ${periodLabel} (denominador = 0).`,
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Sin registros',
        isCompliant: false,
        traceabilityItems: []
      };
    }

    const calcVal = Number(((executedTrainings.length / filteredTrainings.length) * 100).toFixed(1));
    const comp = evaluateIndicatorCompliance('CALCULADO', calcVal, targetGoal, targetOperator);

    return {
      periodKey,
      periodLabel,
      numeratorValue: executedTrainings.length,
      denominatorValue: filteredTrainings.length,
      constantMultiplier: 100,
      calculatedValue: calcVal,
      calcState: 'CALCULADO',
      calcStateLabel: 'Calculado',
      calcStateReason: `Calculado con ${executedTrainings.length} capacitaciones ejecutadas de ${filteredTrainings.length} programadas en ${periodLabel}.`,
      complianceStatus: comp.complianceStatus,
      complianceLabel: comp.complianceLabel,
      isCompliant: comp.isCompliant,
      traceabilityItems: traceability
    };
  }

  // =========================================================================
  // 8. EJECUCIÓN DEL PLAN ANUAL DE TRABAJO (IND-GES-02) - TRIMESTRAL
  // Fórmula: (N° de actividades ejecutadas/verificadas del PAT en el período / N° de actividades programadas en el período) * 100
  // Regla estricta: Si programadas === 0 -> SIN_REGISTROS (nunca forzar 16/16 ni 100%)
  // =========================================================================
  if (indicatorId === 'ind-auto-08') {
    const targetGoal = override?.targetGoal ?? 90;
    const targetOperator = override?.targetOperator ?? '>=';
    const patYear = String(ctx.annualWorkPlanDocument?.year || '2026');
    const patActivities = patYear === yearStr ? ctx.annualWorkPlanDocument?.activities || [] : [];

    const traceability: IndicatorTraceabilityItem[] = [];
    let patPlanned = 0;
    let patExecuted = 0;

    patActivities.forEach(act => {
      (act.monthlyOccurrences || []).forEach(occ => {
        if (occ.status === 'CANCELADA') return;
        const matchesMonth = monthNum
          ? occ.month === monthNum
          : quarterKey
            ? QUARTER_MONTHS_MAP[quarterKey].includes(occ.month)
            : true;
        if (!matchesMonth) return;

        patPlanned += 1;
        const isDone = occ.status === 'CUMPLIDA_VERIFICADA' || occ.status === 'EJECUTADA_PENDIENTE_VERIFICACION' || !!occ.executionDate;
        if (isDone) {
          patExecuted += 1;
        }
        traceability.push({
          id: `tr-pat-${act.id}-${occ.month}`,
          code: act.code || `PAT-M${occ.month}`,
          date: occ.executionDate || `${yearStr}-${String(occ.month).padStart(2, '0')}`,
          moduleName: 'Plan Anual de Trabajo (2.4.1)',
          description: `${act.title} (${MONTH_NAMES_ES[occ.month] || occ.month}) — Estado: ${occ.status}`,
          valueContributed: isDone ? 'Actividad cumplida (Numerador y Denominador)' : 'Actividad programada (Denominador)',
          roleInFormula: (isDone ? 'NUMERADOR' : 'DENOMINADOR') as 'NUMERADOR' | 'DENOMINADOR'
        });
      });
    });

    if (patPlanned === 0) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: 0,
        denominatorValue: 0,
        constantMultiplier: 100,
        calculatedValue: null,
        calcState: 'SIN_REGISTROS',
        calcStateLabel: 'Sin registros',
        calcStateReason: `No existen actividades programadas en el Plan Anual de Trabajo para ${periodLabel} (denominador = 0).`,
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Sin registros',
        isCompliant: false,
        traceabilityItems: []
      };
    }

    const calcVal = Number(((patExecuted / patPlanned) * 100).toFixed(1));
    const comp = evaluateIndicatorCompliance('CALCULADO', calcVal, targetGoal, targetOperator);

    return {
      periodKey,
      periodLabel,
      numeratorValue: patExecuted,
      denominatorValue: patPlanned,
      constantMultiplier: 100,
      calculatedValue: calcVal,
      calcState: 'CALCULADO',
      calcStateLabel: 'Calculado',
      calcStateReason: `Calculado con ${patExecuted} actividades cumplidas de ${patPlanned} programadas en ${periodLabel}.`,
      complianceStatus: comp.complianceStatus,
      complianceLabel: comp.complianceLabel,
      isCompliant: comp.isCompliant,
      traceabilityItems: traceability
    };
  }

  // =========================================================================
  // 9. PROCESO ADICIONAL: CUMPLIMIENTO DE MANTENIMIENTO (ind-proc-mant)
  // =========================================================================
  if (indicatorId === 'ind-proc-mant') {
    const targetGoal = override?.targetGoal ?? 90;
    const targetOperator = override?.targetOperator ?? '>=';
    const allOrders = ctx.preventionControlsGlobalState?.maintenanceOrders || [];

    const periodOrders = allOrders.filter(o => {
      const refDate = o.scheduledDate || o.executionDate || o.creationDate || '';
      if (!refDate) return false;
      if (monthNum) return refDate.startsWith(`${yearStr}-${String(monthNum).padStart(2, '0')}`);
      if (quarterKey) {
        const m = Number(refDate.slice(5, 7));
        return refDate.startsWith(yearStr) && QUARTER_MONTHS_MAP[quarterKey].includes(m);
      }
      return refDate.startsWith(yearStr);
    });

    const executedOrders = periodOrders.filter(o => o.status === 'EJECUTADA_CONFORME');
    const traceability: IndicatorTraceabilityItem[] = periodOrders.map(o => ({
      id: `tr-mant-${o.id}`,
      code: o.orderNumber,
      date: o.executionDate || o.scheduledDate || o.creationDate,
      moduleName: 'Mantenimiento de Equipos e Instalaciones (4.2.5)',
      description: `${o.assetName} (${o.type}) — Estado: ${o.status}`,
      valueContributed: o.status === 'EJECUTADA_CONFORME' ? 'OT Ejecutada (Numerador y Denominador)' : 'OT Programada (Denominador)',
      roleInFormula: o.status === 'EJECUTADA_CONFORME' ? 'NUMERADOR' : 'DENOMINADOR'
    }));

    if (periodOrders.length === 0) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: 0,
        denominatorValue: 0,
        constantMultiplier: 100,
        calculatedValue: null,
        calcState: 'SIN_REGISTROS',
        calcStateLabel: 'Sin registros',
        calcStateReason: `No existen órdenes de mantenimiento programadas o registradas en ${periodLabel}.`,
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Sin registros',
        isCompliant: false,
        traceabilityItems: []
      };
    }

    const calcVal = Number(((executedOrders.length / periodOrders.length) * 100).toFixed(1));
    const comp = evaluateIndicatorCompliance('CALCULADO', calcVal, targetGoal, targetOperator);

    return {
      periodKey,
      periodLabel,
      numeratorValue: executedOrders.length,
      denominatorValue: periodOrders.length,
      constantMultiplier: 100,
      calculatedValue: calcVal,
      calcState: 'CALCULADO',
      calcStateLabel: 'Calculado',
      calcStateReason: `Calculado con ${executedOrders.length} OT ejecutadas de ${periodOrders.length} programadas en ${periodLabel}.`,
      complianceStatus: comp.complianceStatus,
      complianceLabel: comp.complianceLabel,
      isCompliant: comp.isCompliant,
      traceabilityItems: traceability
    };
  }

  // =========================================================================
  // 10. PROCESO ADICIONAL: INSPECCIONES DE SEGURIDAD (ind-proc-insp)
  // =========================================================================
  if (indicatorId === 'ind-proc-insp') {
    const targetGoal = override?.targetGoal ?? 90;
    const targetOperator = override?.targetOperator ?? '>=';
    const safetyInsps = (ctx.preventionControlsGlobalState?.safetyInspections || []).filter(i => {
      if (!i.inspectionDate) return false;
      if (monthNum) return i.inspectionDate.startsWith(`${yearStr}-${String(monthNum).padStart(2, '0')}`);
      if (quarterKey) {
        const m = Number(i.inspectionDate.slice(5, 7));
        return i.inspectionDate.startsWith(yearStr) && QUARTER_MONTHS_MAP[quarterKey].includes(m);
      }
      return i.inspectionDate.startsWith(yearStr);
    });

    const hygieneInsps = (ctx.occupationalHealthState?.hygiene || []).filter(h => {
      if (!h.inspectionDate) return false;
      if (monthNum) return h.inspectionDate.startsWith(`${yearStr}-${String(monthNum).padStart(2, '0')}`);
      if (quarterKey) {
        const m = Number(h.inspectionDate.slice(5, 7));
        return h.inspectionDate.startsWith(yearStr) && QUARTER_MONTHS_MAP[quarterKey].includes(m);
      }
      return h.inspectionDate.startsWith(yearStr);
    });

    const totalInsps = safetyInsps.length + hygieneInsps.length;
    const completedSafety = safetyInsps.filter(
      i => i.status === 'EJECUTADA_CONFORME' || i.status === 'CERRADA_EFECTIVA'
    ).length;
    const completedHygiene = hygieneInsps.length;
    const totalCompleted = completedSafety + completedHygiene;

    const traceability: IndicatorTraceabilityItem[] = [
      ...safetyInsps.map(i => ({
        id: `tr-insp-${i.id}`,
        code: i.consecutive,
        date: i.inspectionDate,
        moduleName: 'Inspecciones de Seguridad (4.2.4)',
        description: `${i.areaLocation} (${i.category}) — Estado: ${i.status}`,
        valueContributed:
          i.status === 'EJECUTADA_CONFORME' || i.status === 'CERRADA_EFECTIVA'
            ? 'Inspección conforme/cerrada (Numerador)'
            : 'Inspección con hallazgos abiertos (Denominador)',
        roleInFormula:
          (i.status === 'EJECUTADA_CONFORME' || i.status === 'CERRADA_EFECTIVA' ? 'NUMERADOR' : 'DENOMINADOR') as 'NUMERADOR' | 'DENOMINADOR'
      })),
      ...hygieneInsps.map(h => ({
        id: `tr-hig-${h.id}`,
        code: h.id,
        date: h.inspectionDate,
        moduleName: 'Higiene y Saneamiento (3.1.8)',
        description: `${h.siteName} — Condición: ${h.hygieneCondition} (Inspector: ${h.inspector})`,
        valueContributed: 'Inspección ejecutada (Numerador)',
        roleInFormula: 'NUMERADOR' as const
      }))
    ];

    if (totalInsps === 0) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: 0,
        denominatorValue: 0,
        constantMultiplier: 100,
        calculatedValue: null,
        calcState: 'SIN_REGISTROS',
        calcStateLabel: 'Sin registros',
        calcStateReason: `No existen inspecciones registradas en ${periodLabel}.`,
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Sin registros',
        isCompliant: false,
        traceabilityItems: []
      };
    }

    const calcVal = Number(((totalCompleted / totalInsps) * 100).toFixed(1));
    const comp = evaluateIndicatorCompliance('CALCULADO', calcVal, targetGoal, targetOperator);

    return {
      periodKey,
      periodLabel,
      numeratorValue: totalCompleted,
      denominatorValue: totalInsps,
      constantMultiplier: 100,
      calculatedValue: calcVal,
      calcState: 'CALCULADO',
      calcStateLabel: 'Calculado',
      calcStateReason: `Calculado con ${totalCompleted} inspecciones cerradas/conformes de ${totalInsps} registradas en ${periodLabel}.`,
      complianceStatus: comp.complianceStatus,
      complianceLabel: comp.complianceLabel,
      isCompliant: comp.isCompliant,
      traceabilityItems: traceability
    };
  }

  // =========================================================================
  // 11. PROCESO ADICIONAL: EFICACIA Y CIERRE ACPM (ind-proc-acpm)
  // =========================================================================
  if (indicatorId === 'ind-proc-acpm') {
    const targetGoal = override?.targetGoal ?? 85;
    const targetOperator = override?.targetOperator ?? '>=';
    const allAcpm = (ctx.acpmActions || []).filter(a => {
      const refDate = a.dueDate || a.openDate || '';
      if (!refDate) return true;
      if (monthNum) return refDate.startsWith(`${yearStr}-${String(monthNum).padStart(2, '0')}`);
      if (quarterKey) {
        const m = Number(refDate.slice(5, 7));
        return refDate.startsWith(yearStr) && QUARTER_MONTHS_MAP[quarterKey].includes(m);
      }
      return refDate.startsWith(yearStr);
    });

    const closedAcpm = allAcpm.filter(a => a.status === 'CERRADA');
    const traceability: IndicatorTraceabilityItem[] = allAcpm.map(a => ({
      id: `tr-acpm-${a.id}`,
      code: a.code,
      date: a.dueDate || a.openDate || yearStr,
      moduleName: 'Acciones Correctivas y Preventivas (ACPM)',
      description: `${a.title || a.correctiveAction?.slice(0, 65) || 'Acción de mejora'} — Estado: ${a.status}`,
      valueContributed:
        a.status === 'CERRADA'
          ? 'ACPM cerrada y conforme (Numerador)'
          : 'ACPM abierta/en gestión (Denominador)',
      roleInFormula: (a.status === 'CERRADA' ? 'NUMERADOR' : 'DENOMINADOR') as 'NUMERADOR' | 'DENOMINADOR'
    }));

    if (allAcpm.length === 0) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: 0,
        denominatorValue: 0,
        constantMultiplier: 100,
        calculatedValue: null,
        calcState: 'SIN_REGISTROS',
        calcStateLabel: 'Sin registros',
        calcStateReason: `No existen acciones ACPM con compromiso en ${periodLabel}.`,
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'Sin registros',
        isCompliant: false,
        traceabilityItems: []
      };
    }

    const calcVal = Number(((closedAcpm.length / allAcpm.length) * 100).toFixed(1));
    const comp = evaluateIndicatorCompliance('CALCULADO', calcVal, targetGoal, targetOperator);

    return {
      periodKey,
      periodLabel,
      numeratorValue: closedAcpm.length,
      denominatorValue: allAcpm.length,
      constantMultiplier: 100,
      calculatedValue: calcVal,
      calcState: 'CALCULADO',
      calcStateLabel: 'Calculado',
      calcStateReason: `Calculado con ${closedAcpm.length} acciones ACPM cerradas de ${allAcpm.length} programadas en ${periodLabel}.`,
      complianceStatus: comp.complianceStatus,
      complianceLabel: comp.complianceLabel,
      isCompliant: comp.isCompliant,
      traceabilityItems: traceability
    };
  }

  // =========================================================================
  // 12. PROCESO ADICIONAL: INVESTIGACIÓN DE INCIDENTES Y ATEL (ind-proc-atel)
  // =========================================================================
  if (indicatorId === 'ind-proc-atel') {
    const targetGoal = override?.targetGoal ?? 100;
    const targetOperator = override?.targetOperator ?? '=';
    const eventsInPeriod = (ctx.atelGlobalState?.records || []).filter(r => {
      if (!r.eventDate) return false;
      if (monthNum) return r.eventDate.startsWith(`${yearStr}-${String(monthNum).padStart(2, '0')}`);
      if (quarterKey) {
        const m = Number(r.eventDate.slice(5, 7));
        return r.eventDate.startsWith(yearStr) && QUARTER_MONTHS_MAP[quarterKey].includes(m);
      }
      return r.eventDate.startsWith(yearStr);
    });

    const investigatedEvents = eventsInPeriod.filter(
      r => r.investigationStatus === 'INVESTIGACION_FINALIZADA' || r.investigationStatus === 'CASO_CERRADO'
    );

    const traceability: IndicatorTraceabilityItem[] = eventsInPeriod.map(r => {
      const done =
        r.investigationStatus === 'INVESTIGACION_FINALIZADA' || r.investigationStatus === 'CASO_CERRADO';
      return {
        id: `tr-inv-${r.id}`,
        code: r.code,
        date: r.eventDate,
        moduleName: 'Investigación ATEL (3.2.2)',
        description: `${r.workerName} (${r.eventType}) — Estado Inv.: ${r.investigationStatus}`,
        valueContributed: done ? 'Investigación completada (Numerador)' : 'Investigación pendiente (Denominador)',
        roleInFormula: done ? 'NUMERADOR' : 'DENOMINADOR'
      };
    });

    if (eventsInPeriod.length === 0) {
      return {
        periodKey,
        periodLabel,
        numeratorValue: 0,
        denominatorValue: 0,
        constantMultiplier: 100,
        calculatedValue: null,
        calcState: 'NO_APLICA',
        calcStateLabel: 'No aplica',
        calcStateReason: `No aplica en ${periodLabel}: No se presentaron incidentes, accidentes ni enfermedades laborales que investigar (denominador = 0).`,
        complianceStatus: 'SIN_DATOS',
        complianceLabel: 'No aplica',
        isCompliant: false,
        traceabilityItems: []
      };
    }

    const calcVal = Number(((investigatedEvents.length / eventsInPeriod.length) * 100).toFixed(1));
    const comp = evaluateIndicatorCompliance('CALCULADO', calcVal, targetGoal, targetOperator);

    return {
      periodKey,
      periodLabel,
      numeratorValue: investigatedEvents.length,
      denominatorValue: eventsInPeriod.length,
      constantMultiplier: 100,
      calculatedValue: calcVal,
      calcState: 'CALCULADO',
      calcStateLabel: 'Calculado',
      calcStateReason: `Calculado con ${investigatedEvents.length} eventos investigados de ${eventsInPeriod.length} ocurridos en ${periodLabel}.`,
      complianceStatus: comp.complianceStatus,
      complianceLabel: comp.complianceLabel,
      isCompliant: comp.isCompliant,
      traceabilityItems: traceability
    };
  }

  return {
    periodKey,
    periodLabel,
    numeratorValue: null,
    denominatorValue: null,
    constantMultiplier: 100,
    calculatedValue: null,
    calcState: 'SIN_REGISTROS',
    calcStateLabel: 'Sin registros',
    calcStateReason: 'Sin registros para el período seleccionado.',
    complianceStatus: 'SIN_DATOS',
    complianceLabel: 'Sin registros',
    isCompliant: false,
    traceabilityItems: []
  };
}

/**
 * Genera automáticamente la serie histórica por períodos reales según la periodicidad
 * del indicador (12 meses para MENSUAL, 4 trimestres para TRIMESTRAL, vigencias para ANUAL).
 */
export function buildIndicatorHistoricalSeries(
  indicatorId: string,
  normativePeriodicity: IndicatorNormativePeriodicity,
  selectedYear: string,
  ctx: IndicatorsEngineContext
): IndicatorPeriodCalculation[] {
  if (normativePeriodicity === 'MENSUAL') {
    const results: IndicatorPeriodCalculation[] = [];
    for (let m = 1; m <= 12; m++) {
      const key = `${selectedYear}-${String(m).padStart(2, '0')}`;
      results.push(calculateIndicatorForPeriod(indicatorId, key, ctx));
    }
    return results;
  }

  if (normativePeriodicity === 'TRIMESTRAL' || normativePeriodicity === 'BIMESTRAL' || normativePeriodicity === 'SEMESTRAL') {
    const quarters: ('Q1' | 'Q2' | 'Q3' | 'Q4')[] = ['Q1', 'Q2', 'Q3', 'Q4'];
    return quarters.map(q => calculateIndicatorForPeriod(indicatorId, `${selectedYear}-${q}`, ctx));
  }

  // ANUAL
  const prevYear = String(Number(selectedYear) - 1);
  return [
    calculateIndicatorForPeriod(indicatorId, prevYear, ctx),
    calculateIndicatorForPeriod(indicatorId, selectedYear, ctx)
  ];
}

