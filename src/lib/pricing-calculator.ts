import type { ModuleType } from '@/types';
import { huellaCarbonoEnPlan, HUELLA_CARBONO_PRECIO_MES, chargeableModules } from './plan-rules';

export type ServiceModality = 'SOLO_SOFTWARE' | 'SOFTWARE_TERCERIZACION';
export type ServiceOptionId = 'SST' | 'PESV' | 'AMBIENTAL' | 'ISO';

export interface ExtraOutsourcingItem {
  id: ServiceOptionId;
  system: string;
  costCop: number;
}

export interface SoftwarePricingConfig {
  microMensual: number;
  microAnual: number;
  pymeMensual: number;
  pymeAnual: number;
  empresarialMensual: number;
  empresarialAnual: number;
  granEmpresaMensual: number;
  integralMicroMensual: number;
  integralMicroAnual: number;
  integralPymeMensual: number;
  integralPymeAnual: number;
  annualDiscountPercent: number;
  updatedAt?: string | null;
}

export const DEFAULT_SOFTWARE_PRICING: SoftwarePricingConfig = {
  microMensual: 278900,
  microAnual: 3010200,
  pymeMensual: 398900,
  pymeAnual: 4308120,
  empresarialMensual: 598900,
  empresarialAnual: 6468120,
  granEmpresaMensual: 750000,
  integralMicroMensual: 1100000,
  integralMicroAnual: 11880000,
  integralPymeMensual: 2200000,
  integralPymeAnual: 23760000,
  annualDiscountPercent: 10,
  updatedAt: null
};

export async function fetchSoftwarePricingConfig(): Promise<SoftwarePricingConfig> {
  if (typeof window === 'undefined') return DEFAULT_SOFTWARE_PRICING;
  try {
    const res = await fetch('/api/precios-admin.php', { cache: 'no-store' });
    if (!res.ok) return DEFAULT_SOFTWARE_PRICING;
    const data = await res.json();
    if (data?.ok && data.precios) {
      return { ...DEFAULT_SOFTWARE_PRICING, ...data.precios };
    }
  } catch {
    // Fallback silencioso a valores por defecto
  }
  return DEFAULT_SOFTWARE_PRICING;
}

export function formatCopDot(amount: number): string {
  return '$' + Math.round(Number(amount) || 0).toLocaleString('es-CO');
}

export interface QuotePricingParams {
  workers: number;
  riskClass: number; // 1 to 5
  serviceModality: ServiceModality;
  selectedModules: ModuleType[];
  outsourcedSystems?: ServiceOptionId[];
  billingCycle?: 'MENSUAL' | 'ANUAL';
  pricingOverrides?: Partial<SoftwarePricingConfig> | null;
}

export interface QuotePricingBreakdown {
  workers: number;
  riskClass: number;
  serviceModality: ServiceModality;
  billingCycle: 'MENSUAL' | 'ANUAL';
  requiresCustomAdvisorQuote: boolean;
  sizeCategory: string;

  // Solo Software breakdown
  softwareBasePerModule: number;
  modulesCount: number;
  softwareSubtotal: number;
  multiModuleDiscountPercent: number; // 0, 10, 20, 30
  multiModuleDiscountCop: number;
  soloSoftwareMonthlyNet: number;
  soloSoftwarePerModuleEffective: number;

  // Outsourcing breakdown
  hours: number;
  hourlyRate: number;
  outsourcingHoursCost: number;
  internalSoftwareCost: number;
  basePlanTotal: number;
  extraOutsourcingCost: number;
  extraOutsourcingBreakdown: ExtraOutsourcingItem[];
  tierName: string;
  visitsLabel: string;
  outsourcingMonthlyNet: number;

  // Huella de carbono
  huellaCarbono: {
    habilitada: boolean;
    incluidaSinCosto: boolean;
    costoMes: number;
    motivo: string;
  };

  // Base neta mensual consolidada (antes de IVA y antes de descuento anual)
  subtotalMonthlyNet: number;

  // Descuento Pago Anual Anticipado (20% si aplica)
  annualDiscountPercent: number; // 20 o 0
  annualDiscountCop: number;

  // Montos del ciclo seleccionado
  netForCycle: number; // Mensual o Anual Neto (sin IVA)
  ivaRate: number; // 0.19
  ivaCop: number;
  totalWithIva: number; // Total a pagar en el ciclo seleccionado (con IVA)

  // Equivalentes mensuales (para comparativa clara)
  effectiveMonthlyNet: number;
  effectiveMonthlyIva: number;
  effectiveMonthlyTotalWithIva: number;

  // Campos de compatibilidad directa con Wizard
  totalMonthly: number;
  discountPercent: number;
  softwareCost: number;
  softwareDiscount: number;
  softwareTotal: number;
  totalAnnual: number;
}

/**
 * Determina la tarifa base por módulo según número de trabajadores y clase de riesgo ARL (Dec. 1072 / Res. 0312).
 * Empresas de Riesgo IV o V cobran tarifa de 60 estándares (Empresarial, máx 100 trabajadores) sin importar si tienen 5 o 20+ trabajadores.
 */
export function getSoftwareBasePerModule(
  workers: number,
  riskClass = 1,
  overrides?: Partial<SoftwarePricingConfig> | null
): { basePrice: number; sizeCategory: string } {
  const w = Math.max(1, workers || 1);
  const r = Math.min(5, Math.max(1, riskClass || 1));
  if (w > 200) {
    return {
      basePrice: overrides?.granEmpresaMensual && overrides.granEmpresaMensual > 0 ? overrides.granEmpresaMensual : 750000,
      sizeCategory: 'Gran Empresa (> 200 trabajadores)'
    };
  }
  if (r >= 4 || w > 50) {
    return {
      basePrice: overrides?.empresarialMensual && overrides.empresarialMensual > 0 ? overrides.empresarialMensual : 550000,
      sizeCategory:
        r >= 4
          ? `Riesgo ${r === 4 ? 'IV' : 'V'} · 60 Estándares (hasta 100 trabajadores)`
          : 'Empresarial (51 a 100 trabajadores · 60 Estándares)'
    };
  }
  if (w > 10) {
    return {
      basePrice: overrides?.pymeMensual && overrides.pymeMensual > 0 ? overrides.pymeMensual : 380000,
      sizeCategory: 'Pequeña / Pyme (11 a 50 trabajadores · 21 Estándares)'
    };
  }
  return {
    basePrice: overrides?.microMensual && overrides.microMensual > 0 ? overrides.microMensual : 250000,
    sizeCategory: 'Microempresa (1 a 10 trabajadores · 7 Estándares)'
  };
}

/**
 * Descuento multi-módulo según número de módulos contratados.
 * 1 módulo: 0% | 2 módulos: 10% | 3 módulos: 20% | 4+ módulos: 30%
 */
export function getMultiModuleDiscountPercent(modulesCount: number): number {
  if (modulesCount >= 4) return 30;
  if (modulesCount === 3) return 20;
  if (modulesCount === 2) return 10;
  return 0; // 1 módulo NO tiene descuento multi-módulo
}

/**
 * Configuración del acompañamiento presencial HSEQ según criticidad y tamaño.
 */
export function getOutsourcingTier(workers: number, riskClass: number) {
  const w = Math.max(1, workers || 1);
  const r = Math.min(5, Math.max(1, riskClass || 1));
  const riskRoman = ['I', 'II', 'III', 'IV', 'V'][r - 1] || `${r}`;
  const requiresCustomAdvisorQuote = r >= 4 && w > 50;

  if (requiresCustomAdvisorQuote) {
    return {
      requiresCustomAdvisorQuote: true,
      hours: 64,
      hourlyRate: 95000,
      internalSoftwareCost: 550000,
      tierName: `Riesgo ${riskRoman} (> 50 trabajadores) · Requiere Asesor HSEQ`,
      visitsLabel: 'A convenir con Asesor Especialista HSEQ'
    };
  }

  if (r >= 4 || w > 50) {
    return {
      requiresCustomAdvisorQuote: false,
      hours: 48,
      hourlyRate: 85000,
      internalSoftwareCost: 380000,
      tierName: `Riesgo ${riskRoman} (1 a 50 trabajadores)`,
      visitsLabel: '12 visitas de 4h al mes (3 visitas/semana)'
    };
  }

  if (w > 10) {
    return {
      requiresCustomAdvisorQuote: false,
      hours: 32,
      hourlyRate: 75000,
      internalSoftwareCost: 250000,
      tierName: `Riesgo ${riskRoman} (11 a 50 trabajadores)`,
      visitsLabel: '8 visitas de 4h al mes (2 visitas/semana)'
    };
  }

  return {
    requiresCustomAdvisorQuote: false,
    hours: 24,
    hourlyRate: 55000,
    internalSoftwareCost: 200000,
    tierName: `Riesgo ${riskRoman} (≤ 10 trabajadores)`,
    visitsLabel: '6 visitas de 4h al mes (1-2 visitas/semana)'
  };
}

/**
 * Costos de sistemas adicionales tercerizados.
 */
export const OUTSOURCED_SYSTEMS_RATES: Record<ServiceOptionId, { system: string; costCop: number }> = {
  SST: { system: 'Tercerización SG-SST (Dirección Técnica)', costCop: 0 }, // Incluido en plan base
  PESV: { system: 'Acompañamiento Plan Estratégico Vial (PESV)', costCop: 320000 },
  AMBIENTAL: { system: 'Acompañamiento Gestión Ambiental & PGIRS', costCop: 300000 },
  ISO: { system: 'Auditoría & Acompañamiento Sistemas ISO', costCop: 420000 }
};

/**
 * Calculador único y universal de tarifas de AGAE.
 * Fuente única de verdad compartida entre la Cotización (Wizard) y la Pasarela de Pagos (Checkout).
 */
export function calculateQuotePricing(params: QuotePricingParams): QuotePricingBreakdown {
  const {
    workers = 10,
    riskClass = 1,
    serviceModality = 'SOLO_SOFTWARE',
    selectedModules = ['SST'],
    outsourcedSystems = ['SST'],
    billingCycle = 'MENSUAL',
    pricingOverrides = null
  } = params;

  const w = Math.max(1, workers || 10);
  const r = Math.min(5, Math.max(1, riskClass || 1));

  // 1. Tarifa base según tamaño de empresa y clase de riesgo (Riesgo IV/V -> 60 estándares)
  const { basePrice: softwareBasePerModule, sizeCategory } = getSoftwareBasePerModule(w, r, pricingOverrides);

  // Huella de carbono regla comercial
  const huella = huellaCarbonoEnPlan(selectedModules);
  const huellaCostoMes = huella.habilitada && !huella.incluidaSinCosto ? HUELLA_CARBONO_PRECIO_MES : 0;

  // Módulos facturables (excluyendo huella para contar módulos de gestión)
  const billableMods = chargeableModules(selectedModules).filter(m => m !== 'HUELLA_CARBONO');
  const modulesCount = Math.max(1, billableMods.length);

  // Descuento multi-módulo (0%, 10%, 20%, 30%)
  const multiModuleDiscountPercent = getMultiModuleDiscountPercent(modulesCount);
  const softwareSubtotal = (modulesCount * softwareBasePerModule) + huellaCostoMes;
  const multiModuleDiscountCop = Math.round((modulesCount * softwareBasePerModule) * (multiModuleDiscountPercent / 100));
  const soloSoftwareMonthlyNet = softwareSubtotal - multiModuleDiscountCop;
  const soloSoftwarePerModuleEffective = Math.round(soloSoftwareMonthlyNet / modulesCount);

  // 2. Tercerización presencial
  const outTier = getOutsourcingTier(w, r);
  const outsourcingHoursCost = outTier.hours * outTier.hourlyRate;
  const basePlanTotal = outsourcingHoursCost; // Software bonificado al 100%

  let extraOutsourcingCost = 0;
  const extraOutsourcingBreakdown: ExtraOutsourcingItem[] = [];

  if (serviceModality === 'SOFTWARE_TERCERIZACION') {
    outsourcedSystems.forEach(sysId => {
      if (sysId !== 'SST' && OUTSOURCED_SYSTEMS_RATES[sysId]) {
        const item = OUTSOURCED_SYSTEMS_RATES[sysId];
        extraOutsourcingCost += item.costCop;
        extraOutsourcingBreakdown.push({ id: sysId, system: item.system, costCop: item.costCop });
      }
    });
  }

  const outsourcingMonthlyNet = basePlanTotal + extraOutsourcingCost;

  // 3. Monto mensual neto consolidado
  const subtotalMonthlyNet = serviceModality === 'SOFTWARE_TERCERIZACION'
    ? outsourcingMonthlyNet
    : soloSoftwareMonthlyNet;

  // 4. Ciclo de facturación (Mensual vs Anual Anticipado con 20% descuento)
  const annualDiscountPercent = billingCycle === 'ANUAL' ? 20 : 0;
  const annualDiscountRate = annualDiscountPercent / 100;

  let netForCycle = subtotalMonthlyNet;
  let annualDiscountCop = 0;

  if (billingCycle === 'ANUAL') {
    const fullYearNet = subtotalMonthlyNet * 12;
    annualDiscountCop = Math.round(fullYearNet * annualDiscountRate);
    netForCycle = fullYearNet - annualDiscountCop;
  }

  // 5. IVA (19% Factura Electrónica DIAN)
  const ivaRate = 0.19;
  const ivaCop = Math.round(netForCycle * ivaRate);
  const totalWithIva = netForCycle + ivaCop;

  // Equivalentes mensuales
  const effectiveMonthlyNet = billingCycle === 'ANUAL' ? Math.round(netForCycle / 12) : netForCycle;
  const effectiveMonthlyIva = billingCycle === 'ANUAL' ? Math.round(ivaCop / 12) : ivaCop;
  const effectiveMonthlyTotalWithIva = billingCycle === 'ANUAL' ? Math.round(totalWithIva / 12) : totalWithIva;

  return {
    workers: w,
    riskClass: r,
    serviceModality,
    billingCycle,
    requiresCustomAdvisorQuote: outTier.requiresCustomAdvisorQuote,
    sizeCategory,
    softwareBasePerModule,
    modulesCount,
    softwareSubtotal,
    multiModuleDiscountPercent,
    multiModuleDiscountCop,
    soloSoftwareMonthlyNet,
    soloSoftwarePerModuleEffective,
    hours: outTier.hours,
    hourlyRate: outTier.hourlyRate,
    outsourcingHoursCost,
    internalSoftwareCost: outTier.internalSoftwareCost,
    basePlanTotal,
    extraOutsourcingCost,
    extraOutsourcingBreakdown,
    tierName: outTier.tierName,
    visitsLabel: outTier.visitsLabel,
    outsourcingMonthlyNet,
    huellaCarbono: {
      habilitada: huella.habilitada,
      incluidaSinCosto: huella.incluidaSinCosto,
      costoMes: huellaCostoMes,
      motivo: huella.motivo
    },
    subtotalMonthlyNet,
    annualDiscountPercent,
    annualDiscountCop,
    netForCycle,
    ivaRate,
    ivaCop,
    totalWithIva,
    effectiveMonthlyNet,
    effectiveMonthlyIva,
    effectiveMonthlyTotalWithIva,

    // Compatibilidad directa
    totalMonthly: subtotalMonthlyNet,
    discountPercent: multiModuleDiscountPercent,
    softwareCost: serviceModality === 'SOFTWARE_TERCERIZACION' ? outTier.internalSoftwareCost : softwareSubtotal,
    softwareDiscount: serviceModality === 'SOFTWARE_TERCERIZACION' ? outTier.internalSoftwareCost : multiModuleDiscountCop,
    softwareTotal: serviceModality === 'SOFTWARE_TERCERIZACION' ? 0 : soloSoftwareMonthlyNet,
    totalAnnual: subtotalMonthlyNet * 12
  };
}
