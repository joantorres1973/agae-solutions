// src/lib/indicators-summary.ts
import {
  ADDITIONAL_PROCESS_INDICATORS_CATALOG,
  IndicatorsEngineContext,
  calculateIndicatorForPeriod,
  evaluateIndicatorCompliance
} from '@/lib/sst-indicators-engine';

export interface SidebarIndicatorSummaryItem {
  code: string;
  name: string;
  category: 'ESTRUCTURA' | 'PROCESO' | 'RESULTADO';
  value: number;
  goal: number;
  status: string;
}

export interface SidebarIndicatorsSummary {
  totalCount: number;
  structureCount: number;
  processCount: number;
  outcomeCount: number;
  compliantCount: number;
  alertCount: number;
  criticalCount: number;
  complianceRatePercent: number;
  structureAvg: number;
  processAvg: number;
  outcomeAvg: number;
  items: SidebarIndicatorSummaryItem[];
}

const CORE_META: Array<{
  id: string;
  code: string;
  name: string;
  category: 'ESTRUCTURA' | 'PROCESO' | 'RESULTADO';
  goal: number;
  operator: '<=' | '>=' | '=';
}> = [
  { id: 'ind-auto-01', code: 'IND-0312-01', name: 'Frecuencia de accidentalidad', category: 'RESULTADO', goal: 2.0, operator: '<=' },
  { id: 'ind-auto-02', code: 'IND-0312-02', name: 'Severidad de accidentalidad', category: 'RESULTADO', goal: 5.0, operator: '<=' },
  { id: 'ind-auto-03', code: 'IND-0312-03', name: 'Proporción de accidentes mortales', category: 'RESULTADO', goal: 0, operator: '=' },
  { id: 'ind-auto-04', code: 'IND-0312-04', name: 'Prevalencia de enfermedad laboral', category: 'RESULTADO', goal: 0, operator: '<=' },
  { id: 'ind-auto-05', code: 'IND-0312-05', name: 'Incidencia de enfermedad laboral', category: 'RESULTADO', goal: 0, operator: '<=' },
  { id: 'ind-auto-06', code: 'IND-0312-06', name: 'Ausentismo por causa médica', category: 'RESULTADO', goal: 3.0, operator: '<=' },
  { id: 'ind-auto-07', code: 'IND-GES-01', name: 'Cumplimiento del Plan de Capacitación', category: 'PROCESO', goal: 90, operator: '>=' },
  { id: 'ind-auto-08', code: 'IND-GES-02', name: 'Cumplimiento del Plan Anual de Trabajo', category: 'PROCESO', goal: 90, operator: '>=' }
];

export function getSidebarIndicatorsSummary(
  year: number | string,
  context: Omit<IndicatorsEngineContext, 'configOverrides' | 'zeroEventsValidations'>
): SidebarIndicatorsSummary {
  let overrides: Record<string, any> = {};
  let enabledAdditionalIds = ['ind-proc-mant', 'ind-proc-insp', 'ind-proc-acpm', 'ind-proc-atel'];
  let customIndicators: any[] = [];

  if (typeof window !== 'undefined') {
    try {
      const ov = localStorage.getItem('agae_indicator_config_overrides_v1');
      if (ov) overrides = JSON.parse(ov);
    } catch {
      // ignore
    }
    try {
      const en = localStorage.getItem('agae_enabled_process_indicators_v1');
      if (en) enabledAdditionalIds = JSON.parse(en);
    } catch {
      // ignore
    }
    try {
      const cu = localStorage.getItem('agae_custom_indicators_v1');
      if (cu) customIndicators = JSON.parse(cu);
    } catch {
      // ignore
    }
  }

  const fullContext: IndicatorsEngineContext = {
    ...context,
    configOverrides: overrides,
    zeroEventsValidations: {}
  };

  const periodKey = String(year);
  const items: SidebarIndicatorSummaryItem[] = [];

  CORE_META.forEach(def => {
    const ov = overrides[def.id];
    const goal = ov?.targetGoal ?? def.goal;
    const operator = ov?.targetOperator ?? def.operator;
    const calc = calculateIndicatorForPeriod(def.id, periodKey, fullContext);
    const val = calc.calcState === 'CALCULADO' && calc.calculatedValue !== null ? Number(calc.calculatedValue) : 0;
    const status = evaluateIndicatorCompliance(calc.calcState, calc.calculatedValue, goal, operator).complianceStatus;

    items.push({
      code: def.code,
      name: def.name,
      category: def.category,
      value: val,
      goal,
      status
    });
  });

  ADDITIONAL_PROCESS_INDICATORS_CATALOG.filter(c => enabledAdditionalIds.includes(c.id)).forEach(def => {
    const ov = overrides[def.id];
    const goal = ov?.targetGoal ?? def.defaultTargetGoal;
    const operator = ov?.targetOperator ?? def.defaultTargetOperator;
    const calc = calculateIndicatorForPeriod(def.id, periodKey, fullContext);
    const val = calc.calcState === 'CALCULADO' && calc.calculatedValue !== null ? Number(calc.calculatedValue) : 0;
    const status = evaluateIndicatorCompliance(calc.calcState, calc.calculatedValue, goal, operator).complianceStatus;

    items.push({
      code: def.code,
      name: def.name,
      category: def.category,
      value: val,
      goal,
      status
    });
  });

  customIndicators.forEach((ci: any) => {
    const val = Number(ci.latestValue) || 0;
    const goal = Number(ci.targetGoal) || 100;
    items.push({
      code: ci.code || 'IND-PERS',
      name: ci.name || 'Indicador personalizado',
      category: ci.category || 'PROCESO',
      value: val,
      goal,
      status: ci.latestStatus || 'EN_META'
    });
  });

  const struct = items.filter(i => i.category === 'ESTRUCTURA');
  const proc = items.filter(i => i.category === 'PROCESO');
  const out = items.filter(i => i.category === 'RESULTADO');

  const compliantCount = items.filter(i => i.status === 'EN_META' || i.status === 'CUMPLIDO').length;
  const alertCount = items.filter(i => i.status === 'EN_ALERTA').length;
  const criticalCount = items.filter(i => i.status === 'CRITICO' || i.status === 'DESVIADO_CRITICO').length;

  const avg = (arr: SidebarIndicatorSummaryItem[]) =>
    arr.length > 0 ? Math.round(arr.reduce((a, b) => a + b.value, 0) / arr.length) : 0;

  return {
    totalCount: items.length,
    structureCount: struct.length,
    processCount: proc.length,
    outcomeCount: out.length,
    compliantCount,
    alertCount,
    criticalCount,
    complianceRatePercent: items.length > 0 ? Number(((compliantCount / items.length) * 100).toFixed(1)) : 100,
    structureAvg: avg(struct),
    processAvg: avg(proc),
    outcomeAvg: avg(out),
    items
  };
}
