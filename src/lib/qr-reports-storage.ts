import { SstQrReport } from '@/types/communication';
import { Finding } from '@/types';
import { normalizeNitKey, getSessionTenantKey } from './characterization-draft';
import { authHeaders } from './auth-token';

export const QR_REPORTS_STORAGE_KEY = 'agae_qr_public_reports_v1';
export const CORE_STATE_STORAGE_KEY = 'agae_solutions_core_state_v1';
export const REPORTS_API_URL = '/api/reportes.php';

/**
 * Obtiene el identificador de tenant (NIT o nombre normalizado de la empresa activa)
 * para aislar los reportes QR y la base de datos por organización cliente.
 */
/**
 * Llave de la empresa de la sesión iniciada en este navegador: la MISMA con la que la empresa guarda sus
 * datos (getSessionTenantKey) y con la que el servidor reconoce la sesión (tenantClaveDeSesion).
 */
export function resolveSessionTenantId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const sessionRaw =
      sessionStorage.getItem('agae360-dev-session') ||
      localStorage.getItem('agae360-dev-session');
    if (sessionRaw) {
      const sess = JSON.parse(sessionRaw);
      if (sess && typeof sess === 'object') return getSessionTenantKey(sess);
    }
  } catch { }
  return '';
}

/**
 * Empresa que va en los enlaces públicos (?nit=…): Aula Virtual, elecciones COPASST/CCL, encuestas.
 * Debe ser la llave con la que la empresa guarda sus datos. En cuentas SIN NIT (p. ej. usuario "prueba2")
 * esa llave no es el NIT de la organización: antes los enlaces llevaban el NIT y no encontraban la empresa.
 */
export function publicLinkTenantKey(organizationNit?: string | null): string {
  return resolveSessionTenantId() || normalizeNitKey(organizationNit) || '';
}

export function resolveCurrentTenantId(): string {
  if (typeof window === 'undefined') return 'default';
  try {
    const params = new URLSearchParams(window.location.search);
    const urlTenant = params.get('nit') || params.get('tenant') || params.get('empresa');
    if (urlTenant && urlTenant.trim()) {
      return normalizeNitKey(urlTenant) || urlTenant.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    }

    const sessionKey = resolveSessionTenantId();
    if (sessionKey) return sessionKey;

    const draftRaw = localStorage.getItem('agae-caracterizacion-borrador-v1');
    if (draftRaw) {
      const draft = JSON.parse(draftRaw);
      const nit = draft?.characterization?.identification?.nit;
      const razon = draft?.characterization?.identification?.razonSocial;
      if (nit) return normalizeNitKey(nit);
      if (razon) return String(razon).toLowerCase().replace(/[^a-z0-9]/g, '');
    }
  } catch {}
  return 'default';
}

export function resolveCurrentCompanyKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    const sessionRaw =
      sessionStorage.getItem('agae360-dev-session') ||
      localStorage.getItem('agae360-dev-session');
    if (sessionRaw) {
      const sess = JSON.parse(sessionRaw);
      if (sess?.empresa) {
        return String(sess.empresa).toLowerCase().replace(/[^a-z0-9]/g, '');
      }
    }
    const draftRaw = localStorage.getItem('agae-caracterizacion-borrador-v1');
    if (draftRaw) {
      const draft = JSON.parse(draftRaw);
      const razon = draft?.characterization?.identification?.razonSocial;
      if (razon) return String(razon).toLowerCase().replace(/[^a-z0-9]/g, '');
    }
  } catch {}
  return '';
}

export function getPublicQrReports(customCompanyName?: string): SstQrReport[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(QR_REPORTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const isClean = localStorage.getItem('agae_is_clean_client_env') !== 'false';
    const currentTenant = resolveCurrentTenantId();
    const currentCompanyKey = customCompanyName
      ? customCompanyName.toLowerCase().replace(/[^a-z0-9]/g, '')
      : resolveCurrentCompanyKey();
    return parsed.filter((r: any) => {
      if (!r) return false;
      if (
        isClean &&
        (['rep-001', 'rep-002', 'rep-003', 'rep-004', 'rep-005'].includes(r.id) ||
          ['REP-2026-001', 'REP-2026-002', 'REP-2026-02-28', 'REP-2026-003', 'REP-2026-004', 'REP-2026-005'].includes(r.consecutive))
      ) {
        return false;
      }
      if (r.tenantId && currentTenant !== 'default' && r.tenantId !== currentTenant) {
        const repCompanyKey = String(r.companyName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (currentCompanyKey && (r.tenantId === currentCompanyKey || repCompanyKey === currentCompanyKey)) {
          return true;
        }
        return false;
      }
      return true;
    });
  } catch (e) {
    console.warn('Error reading public QR reports from storage:', e);
    return [];
  }
}

export function savePublicQrReport(report: SstQrReport): void {
  if (typeof window === 'undefined') return;
  try {
    const tenantId = (report as any).tenantId || resolveCurrentTenantId();
    const enrichedReport = { ...report, tenantId } as SstQrReport;
    const current = getPublicQrReports();
    const updated = [enrichedReport, ...current.filter(r => r.id !== enrichedReport.id)];
    localStorage.setItem(QR_REPORTS_STORAGE_KEY, JSON.stringify(updated));

    // Inject finding into core state so that "Hallazgos por Origen" (REPORTE_QR) reflects it
    try {
      const coreRaw = localStorage.getItem(CORE_STATE_STORAGE_KEY);
      const core = coreRaw ? JSON.parse(coreRaw) : {};
      const findings: Finding[] = Array.isArray(core.findings) ? core.findings : [];

      const newFinding: Finding = {
        id: `find-${enrichedReport.id}`,
        code: enrichedReport.consecutive,
        title: `${enrichedReport.reportType.replace(/_/g, ' ')}: ${enrichedReport.description.slice(0, 90)}`,
        originModule: 'SST',
        originType: 'REPORTE_QR',
        originDetail: `Reporte Móvil QR - ${enrichedReport.siteName} (${enrichedReport.location})`,
        siteName: enrichedReport.siteName,
        processName: 'Operaciones / SST',
        severity:
          enrichedReport.priority === 'CRITICA_INMEDIATA'
            ? 'CRITICA'
            : enrichedReport.priority === 'ALTA'
            ? 'MAYOR'
            : enrichedReport.priority === 'MEDIA'
            ? 'MENOR'
            : 'OBSERVACION',
        description: enrichedReport.description,
        reportedBy: enrichedReport.isAnonymous
          ? 'Colaborador Anónimo (QR)'
          : enrichedReport.reporterName || 'Colaborador QR',
        createdAt: enrichedReport.reportDate,
        status: 'ABIERTO',
        legalCriterion: 'Decreto 1072 de 2015 Art. 2.2.4.6.14',
        photos: enrichedReport.evidencePhotoUrl ? [enrichedReport.evidencePhotoUrl] : []
      };

      if (!findings.some(f => f.code === enrichedReport.consecutive)) {
        core.findings = [newFinding, ...findings];
        core.savedAt = new Date().toISOString();
        localStorage.setItem(CORE_STATE_STORAGE_KEY, JSON.stringify(core));
      }
    } catch (err) {
      console.warn('Error sync finding to core state:', err);
    }

    // Trigger local & window broadcast
    window.dispatchEvent(new CustomEvent('agae-qr-report-submitted', { detail: enrichedReport }));

    // Sincronizar exclusivamente con el servidor seguro en DonWeb (sin canales públicos externos)
    pushPublicQrReportToServer(enrichedReport).catch(err => {
      console.warn('No se pudo enviar reporte QR al servidor:', err);
    });
  } catch (e) {
    console.error('Error saving public QR report:', e);
  }
}

export async function pushPublicQrReportToServer(report: SstQrReport): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const tenantId = (report as any).tenantId || resolveCurrentTenantId();

  try {
    const res = await fetch(`${REPORTS_API_URL}?accion=guardar&tenant=${encodeURIComponent(tenantId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ report: { ...report, tenantId }, tenantId })
    });
    if (res.ok) {
      const data = await res.json();
      return !!data.ok;
    }
  } catch (err) {
    console.warn('Servidor DonWeb PHP de reportes no alcanzable (modo offline/local):', err);
  }

  return false;
}

export async function syncPublicQrReportsWithServer(
  customNit?: string,
  customCompanyName?: string
): Promise<{
  updated: boolean;
  count: number;
  reports: SstQrReport[];
}> {
  if (typeof window === 'undefined') {
    return { updated: false, count: 0, reports: [] };
  }

  const tenantId = customNit ? normalizeNitKey(customNit) : resolveCurrentTenantId();
  const companyKey = customCompanyName
    ? customCompanyName.toLowerCase().replace(/[^a-z0-9]/g, '')
    : resolveCurrentCompanyKey();
  let serverReports: SstQrReport[] = [];

  try {
    const empresaParam = companyKey ? `&empresa=${encodeURIComponent(companyKey)}` : '';
    const res = await fetch(
      `${REPORTS_API_URL}?accion=listar&tenant=${encodeURIComponent(tenantId)}${empresaParam}`,
      { cache: 'no-store', headers: authHeaders() }
    );
    if (res.ok) {
      const data = await res.json();
      if (data.ok && Array.isArray(data.reports)) {
        serverReports = data.reports.filter((r: any) => {
          if (!r) return false;
          if (r.tenantId && tenantId !== 'default' && r.tenantId !== tenantId) {
            const repCompanyKey = String(r.companyName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            if (companyKey && (r.tenantId === companyKey || repCompanyKey === companyKey)) {
              return true;
            }
            return false;
          }
          return true;
        });
      }
    }
  } catch {
    // PHP no disponible en local
  }

  const localReports = getPublicQrReports(customCompanyName);
  const localIds = new Set(localReports.map(r => r.id));
  const localConsecutives = new Set(localReports.map(r => r.consecutive));

  const newFromServer = serverReports.filter(
    r => !localIds.has(r.id) && !localConsecutives.has(r.consecutive)
  );

  if (newFromServer.length > 0) {
    const merged = [...newFromServer, ...localReports];
    localStorage.setItem(QR_REPORTS_STORAGE_KEY, JSON.stringify(merged));

    try {
      const coreRaw = localStorage.getItem(CORE_STATE_STORAGE_KEY);
      const core = coreRaw ? JSON.parse(coreRaw) : {};
      const findings: Finding[] = Array.isArray(core.findings) ? core.findings : [];
      const existingCodes = new Set(findings.map(f => f.code));

      const newFindings: Finding[] = newFromServer
        .filter(r => !existingCodes.has(r.consecutive))
        .map(report => ({
          id: `find-${report.id}`,
          code: report.consecutive,
          title: `${report.reportType.replace(/_/g, ' ')}: ${report.description.slice(0, 90)}`,
          originModule: 'SST',
          originType: 'REPORTE_QR',
          originDetail: `Reporte Móvil QR - ${report.siteName} (${report.location})`,
          siteName: report.siteName,
          processName: 'Operaciones / SST',
          severity:
            report.priority === 'CRITICA_INMEDIATA'
              ? 'CRITICA'
              : report.priority === 'ALTA'
              ? 'MAYOR'
              : report.priority === 'MEDIA'
              ? 'MENOR'
              : 'OBSERVACION',
          description: report.description,
          reportedBy: report.isAnonymous
            ? 'Colaborador Anónimo (QR)'
            : report.reporterName || 'Colaborador QR',
          createdAt: report.reportDate,
          status: 'ABIERTO',
          legalCriterion: 'Decreto 1072 de 2015 Art. 2.2.4.6.14',
          photos: report.evidencePhotoUrl ? [report.evidencePhotoUrl] : []
        }));

      if (newFindings.length > 0) {
        core.findings = [...newFindings, ...findings];
        core.savedAt = new Date().toISOString();
        localStorage.setItem(CORE_STATE_STORAGE_KEY, JSON.stringify(core));
      }
    } catch (err) {
      console.warn('Error sincronizando hallazgos remotos a core state:', err);
    }

    newFromServer.forEach(report => {
      window.dispatchEvent(new CustomEvent('agae-qr-report-submitted', { detail: report }));
    });
    window.dispatchEvent(
      new CustomEvent('agae-qr-reports-synced', {
        detail: { reports: merged, newReports: newFromServer }
      })
    );

    return { updated: true, count: newFromServer.length, reports: merged };
  }

  return { updated: false, count: 0, reports: localReports };
}
