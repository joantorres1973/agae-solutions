import type { ModuleType } from '@/types';

/**
 * Reglas comerciales del plan AGAE Integral 360+.
 * Calculadora de huella de carbono (con informe PDF de emisiones):
 *  - Incluida sin costo con ISO 14001, o con Gestión Ambiental + al menos otro módulo.
 *  - También se vende sola, como producto independiente (módulo HUELLA_CARBONO).
 */

/** Precio mensual de la calculadora de huella de carbono como producto independiente (COP). Ajústalo aquí. */
export const HUELLA_CARBONO_PRECIO_MES = 180000;

export const MODULE_LABELS: Record<ModuleType, string> = {
  SST: 'SG-SST',
  ENVIRONMENTAL: 'Gestión Ambiental',
  PESV: 'Seguridad Vial (PESV)',
  ISO_9001: 'ISO 9001',
  ISO_14001: 'ISO 14001',
  ISO_45001: 'ISO 45001',
  HUELLA_CARBONO: 'Calculadora de Huella de Carbono',
  TRANSVERSAL: 'Transversal',
};

/** Modules that count towards the plan size (the standalone calculator is not a management module). */
const countBillableModules = (modules: ModuleType[] = []) =>
  (Array.isArray(modules) ? modules : []).filter(m => m !== 'TRANSVERSAL' && m !== 'HUELLA_CARBONO').length;

export interface HuellaEnPlan {
  /** La calculadora queda habilitada en la plataforma. */
  habilitada: boolean;
  /** Incluida sin costo por las reglas del plan (no se cobra aparte). */
  incluidaSinCosto: boolean;
  motivo: string;
}

export function huellaCarbonoEnPlan(modules: ModuleType[] = []): HuellaEnPlan {
  const safeModules = Array.isArray(modules) ? modules : [];
  if (safeModules.includes('ISO_14001')) {
    return { habilitada: true, incluidaSinCosto: true, motivo: 'Incluida sin costo con ISO 14001.' };
  }
  if (safeModules.includes('ENVIRONMENTAL') && countBillableModules(safeModules) >= 2) {
    return { habilitada: true, incluidaSinCosto: true, motivo: 'Incluida sin costo por contratar Gestión Ambiental junto con otro módulo.' };
  }
  if (safeModules.includes('HUELLA_CARBONO')) {
    return { habilitada: true, incluidaSinCosto: false, motivo: 'Contratada como producto independiente, con informe PDF de emisiones.' };
  }
  return {
    habilitada: false,
    incluidaSinCosto: false,
    motivo: 'No incluida. Se incluye sin costo con Gestión Ambiental + otro módulo o con ISO 14001, y también se puede contratar sola.',
  };
}

/** Modules that are actually charged: the standalone calculator is free when the plan already includes it. */
export const chargeableModules = (modules: ModuleType[] = []) => {
  const safe = Array.isArray(modules) ? modules : [];
  return huellaCarbonoEnPlan(safe.filter(m => m !== 'HUELLA_CARBONO')).incluidaSinCosto
    ? safe.filter(m => m !== 'HUELLA_CARBONO')
    : safe;
};

/** Plan gives access to waste, aspects and the rest of the environmental module (not only the calculator). */
export const hasEnvironmentalCore = (modules?: ModuleType[] | null) => {
  const safe = Array.isArray(modules) ? modules : [];
  return safe.includes('ENVIRONMENTAL') || safe.includes('ISO_14001');
};

/** Módulo(s) del plan que dan acceso a cada sección de la plataforma. */
const TAB_MODULES: Record<string, ModuleType[]> = {
  sst: ['SST'],
  environmental: ['ENVIRONMENTAL', 'ISO_14001', 'HUELLA_CARBONO'],
  ambiental: ['ENVIRONMENTAL', 'ISO_14001', 'HUELLA_CARBONO'],
  pesv: ['PESV'],
  iso: ['ISO_9001', 'ISO_14001', 'ISO_45001'],
};

export const tabModuleLabel = (tab: string) =>
  ({ sst: 'SG-SST', environmental: 'Gestión Ambiental', ambiental: 'Gestión Ambiental', pesv: 'Seguridad Vial (PESV)', iso: 'Sistemas ISO' } as Record<string, string>)[tab];

/** true when the section belongs to a module the organization did not contract. */
export const isTabOutsidePlan = (tab: string, activeModules?: ModuleType[] | null) => {
  const safe = Array.isArray(activeModules) ? activeModules : [];
  const required = TAB_MODULES[tab];
  return !!required && !required.some(m => safe.includes(m));
};

/** Nombre del plan contratado para mostrar, p. ej. "plan SG-SST" o "plan SG-SST + PESV". */
export const planName = (activeModules?: ModuleType[] | null) => {
  const safe = Array.isArray(activeModules) ? activeModules : [];
  const names = safe.filter(m => m !== 'TRANSVERSAL').map(m => MODULE_LABELS[m]);
  return names.length ? `plan ${names.join(' + ')}` : 'plan actual';
};

export interface PlanLimitsConfig {
  standardsCount: 7 | 21 | 60;
  planLabel: string;
  minWorkers: number;
  maxWorkers: number;
  allowedRiskClasses: Array<1 | 2 | 3 | 4 | 5>;
  allowsHighRisk: boolean;
}

/**
 * Límites operativos de trabajadores y clases de riesgo ARL según el plan contratado (7, 21 o 60 estándares).
 * - Plan Micro (7 estándares): hasta 10 trabajadores, solo Riesgo I, II y III.
 * - Plan Pyme (21 estándares): de 11 a 50 trabajadores (máx. 50), solo Riesgo I, II y III.
 * - Plan Empresarial (60 estándares) o Riesgo IV/V: hasta 100 trabajadores, cualquier riesgo (I–V).
 */
export function getPlanLimits(
  standardsCount?: number | null,
  riskClass?: number | null
): PlanLimitsConfig {
  const r = Number(riskClass || 1);
  const s = Number(standardsCount || 7);

  if (r >= 4 || s >= 60) {
    return {
      standardsCount: 60,
      planLabel: 'Plan Empresarial (60 Estándares)',
      minWorkers: 1,
      maxWorkers: 100,
      allowedRiskClasses: [1, 2, 3, 4, 5],
      allowsHighRisk: true,
    };
  }

  if (s >= 21) {
    return {
      standardsCount: 21,
      planLabel: 'Plan Pyme (21 Estándares)',
      minWorkers: 11,
      maxWorkers: 50,
      allowedRiskClasses: [1, 2, 3],
      allowsHighRisk: false,
    };
  }

  return {
    standardsCount: 7,
    planLabel: 'Plan Micro (7 Estándares)',
    minWorkers: 1,
    maxWorkers: 10,
    allowedRiskClasses: [1, 2, 3],
    allowsHighRisk: false,
  };
}
