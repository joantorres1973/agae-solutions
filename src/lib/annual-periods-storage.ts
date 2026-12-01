// src/lib/annual-periods-storage.ts
import {
  AnnualPeriodModificationLog,
  AnnualPeriodRecord,
  CompanyAnnualPeriodsState
} from '@/types/annual-periods';

const STORAGE_PREFIX = 'agae_annual_periods_v1_';

export function createDefaultPeriodRecord(
  organizationId: string,
  year: number,
  openedBy: string,
  status: AnnualPeriodRecord['status'] = 'ACTIVO'
): AnnualPeriodRecord {
  return {
    id: `period-${organizationId}-${year}`,
    organizationId,
    year,
    label: `Vigencia ${year}`,
    startDate: `${year}-01-01`,
    endDate: `${year}-12-31`,
    status,
    openedAt: new Date().toISOString(),
    openedBy,
    approvedReportSnapshots: [],
    carriedOverItems: []
  };
}

export function loadCompanyAnnualPeriods(
  organizationId: string,
  defaultResponsible = 'Responsable SG-SST'
): CompanyAnnualPeriodsState {
  const currentYear = new Date().getFullYear();
  if (typeof window === 'undefined') {
    return {
      organizationId,
      activeYear: currentYear,
      periods: [createDefaultPeriodRecord(organizationId, currentYear, defaultResponsible, 'ACTIVO')],
      traceabilityLog: []
    };
  }
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${organizationId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as CompanyAnnualPeriodsState;
      if (parsed && Array.isArray(parsed.periods) && parsed.periods.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }

  const initialLog: AnnualPeriodModificationLog = {
    id: `log-init-${Date.now()}`,
    timestamp: new Date().toISOString(),
    periodYear: currentYear,
    action: 'APERTURA_PERIODO',
    description: `Inicialización del periodo anual ${currentYear} sin pérdida de registros maestros.`,
    responsibleName: defaultResponsible
  };

  const initialState: CompanyAnnualPeriodsState = {
    organizationId,
    activeYear: currentYear,
    periods: [createDefaultPeriodRecord(organizationId, currentYear, defaultResponsible, 'ACTIVO')],
    traceabilityLog: [initialLog]
  };
  saveCompanyAnnualPeriods(organizationId, initialState);
  return initialState;
}

export function saveCompanyAnnualPeriods(
  organizationId: string,
  state: CompanyAnnualPeriodsState
): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${organizationId}`, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}
