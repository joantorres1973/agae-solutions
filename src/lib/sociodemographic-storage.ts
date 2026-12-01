// src/lib/sociodemographic-storage.ts
/**
 * AGAE SOLUTIONS — Almacenamiento, Sincronización en Tiempo Real y Cálculo Automático
 * del Perfil Sociodemográfico y de Condiciones de Salud (Estándar 3.1.1 Res. 0312 de 2019 • Dec. 1072 Art. 2.2.4.6.12)
 */

import {
  MasterWorker,
  WorkerDocType,
  WorkerContractType,
  WorkerWorkShift,
  WorkerEducationLevel,
  WorkerSociodemographicData
} from '@/types/worker';
import {
  resolveOrganizationLogo,
  buildControlledDocumentHeaderHtml,
  buildControlledDocumentFooterHtml
} from '@/components/common/CompanyDocumentLogo';

const buildAgaeWatermarkHtml = () => `
  <div style="position:fixed;bottom:10px;right:16px;display:flex;align-items:center;gap:5px;opacity:0.25;font-size:8.5px;font-weight:700;color:#64748b;pointer-events:none;z-index:50;">
    <img src="/logo-agae.png" alt="AGAE" style="height:13px;width:auto;object-fit:contain;" onerror="this.style.display='none'" />
    <span>AGAE SOLUTIONS</span>
  </div>
`;

const buildCorporateHeaderHtml = (opts: {
  orgName: string;
  orgNit: string;
  orgLogoUrl?: string;
  docTitle: string;
  docSubtitle: string;
  docCode: string;
  docVersion: string;
  docDate: string;
  extraMetaLabel: string;
  extraMetaValue: string;
}) => {
  return buildControlledDocumentHeaderHtml({
    org: {
      name: opts.orgName,
      nit: opts.orgNit,
      logoUrl: opts.orgLogoUrl
    },
    code: opts.docCode,
    title: opts.docTitle,
    subtitle: opts.docSubtitle,
    version: opts.docVersion,
    date: opts.docDate,
    status: 'APROBADO',
    responsible: `${opts.extraMetaLabel}: ${opts.extraMetaValue}`,
    includeToolbar: true,
    toolbarLabel: `Documento Maestro Controlado (${opts.docCode})`
  });
};

export interface SociodemographicSurveyResponse {
  id: string;
  tenantId?: string;
  submittedAt: string;

  // 1. Identificación y Cargo
  docType: WorkerDocType;
  docNumber: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  email?: string;
  phone?: string;
  position: string;
  area: string;
  siteName: string;
  hireDate: string;
  contractType: WorkerContractType;
  workShift: WorkerWorkShift;
  educationLevel: WorkerEducationLevel;

  // 2. Variables Sociodemográficas, Familiares y Hábitos
  profile: WorkerSociodemographicData;
}

export const SOCIODEMO_STORAGE_KEY = 'agae_sst_sociodemographic_responses_v1';
export const SOCIODEMO_API_URL = '/api/sociodemografico.php';
export const CLOUD_RELAY_SOCIODEMO_TOPIC = 'https://ntfy.sh/agae_sst_sociodemo_relay_v1';

export function normalizeDocId(raw?: string): string {
  return (raw || '').replace(/[^0-9a-zA-Z]/g, '').trim().toLowerCase();
}

export function normalizeTenantNit(raw?: string): string {
  const clean = (raw || '').replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase();
  return clean || 'default';
}

export function getStoredSociodemographicResponses(tenantNit?: string): SociodemographicSurveyResponse[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SOCIODEMO_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    if (!tenantNit) return parsed;
    const tKey = normalizeTenantNit(tenantNit);
    return parsed.filter((r: SociodemographicSurveyResponse) => {
      const rKey = normalizeTenantNit(r.tenantId);
      if (tKey !== 'default') {
        return rKey === tKey;
      }
      return rKey === 'default';
    });
  } catch {
    return [];
  }
}

export function saveLocalSociodemographicResponses(responses: SociodemographicSurveyResponse[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SOCIODEMO_STORAGE_KEY, JSON.stringify(responses));
    window.dispatchEvent(new CustomEvent('agae-sociodemo-updated', { detail: responses }));
  } catch (e) {
    console.warn('Error guardando perfil sociodemográfico en localStorage:', e);
  }
}

export async function pushSociodemographicResponseToServer(
  response: SociodemographicSurveyResponse
): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  const allLocal = getStoredSociodemographicResponses();
  const docClean = normalizeDocId(response.docNumber);
  const tKey = normalizeTenantNit(response.tenantId);

  const existsIdx = allLocal.findIndex(
    (r) =>
      r.id === response.id ||
      (normalizeDocId(r.docNumber) === docClean && normalizeTenantNit(r.tenantId) === tKey)
  );

  const updated =
    existsIdx >= 0
      ? allLocal.map((r, i) => (i === existsIdx ? response : r))
      : [response, ...allLocal];

  saveLocalSociodemographicResponses(updated);

  let phpSuccess = false;
  let relaySuccess = false;

  try {
    const res = await fetch(`${SOCIODEMO_API_URL}?accion=guardar&tenant=${encodeURIComponent(tKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantId: tKey, response })
    });
    if (res.ok) {
      const data = await res.json();
      phpSuccess = !!data.ok;
    }
  } catch {
    // Modo local/offline
  }

  try {
    const relayRes = await fetch(CLOUD_RELAY_SOCIODEMO_TOPIC, {
      method: 'POST',
      headers: {
        Title: `Perfil Sociodemografico: ${response.firstName} ${response.lastName} (${response.docNumber})`,
        Priority: 'default',
        'X-Cache': 'yes',
        Tags: 'busts_in_silhouette,clipboard'
      },
      body: JSON.stringify({
        type: 'SOCIODEMO_SUBMITTED',
        tenantId: tKey,
        response,
        timestamp: new Date().toISOString()
      })
    });
    relaySuccess = relayRes.ok;
  } catch {
    // ignore
  }

  window.dispatchEvent(new CustomEvent('agae-sociodemo-submitted', { detail: response }));
  window.dispatchEvent(new Event('storage'));
  return phpSuccess || relaySuccess;
}

export async function syncSociodemographicWithServer(tenantNit?: string): Promise<{
  updated: boolean;
  responses: SociodemographicSurveyResponse[];
}> {
  if (typeof window === 'undefined') {
    return { updated: false, responses: [] };
  }

  const tKey = normalizeTenantNit(tenantNit);
  let serverResponses: SociodemographicSurveyResponse[] = [];

  try {
    const res = await fetch(`${SOCIODEMO_API_URL}?accion=listar&tenant=${encodeURIComponent(tKey)}`, {
      cache: 'no-store'
    });
    if (res.ok) {
      const data = await res.json();
      if (data.ok && Array.isArray(data.responses)) {
        serverResponses = data.responses;
      }
    }
  } catch {
    // ignore
  }

  try {
    const relayRes = await fetch(`${CLOUD_RELAY_SOCIODEMO_TOPIC}/json?poll=1&since=48h`, {
      cache: 'no-store'
    });
    if (relayRes.ok) {
      const text = await relayRes.text();
      const lines = text.trim().split('\n');
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const msg = JSON.parse(line);
          if (msg.event === 'message' && msg.message) {
            const payload = JSON.parse(msg.message);
            if (payload.type === 'SOCIODEMO_SUBMITTED' && payload.response) {
              const resp = payload.response as SociodemographicSurveyResponse;
              const respTenant = normalizeTenantNit(resp.tenantId || payload.tenantId);
              const matchesTenant = tKey !== 'default' ? respTenant === tKey : respTenant === 'default';
              if (matchesTenant) {
                const docC = normalizeDocId(resp.docNumber);
                if (!serverResponses.some((r) => normalizeDocId(r.docNumber) === docC)) {
                  serverResponses.push(resp);
                }
              }
            }
          }
        } catch {
          // ignore
        }
      }
    }
  } catch {
    // ignore
  }

  const allLocal = getStoredSociodemographicResponses();
  let changed = false;
  const merged = [...allLocal];

  for (const srv of serverResponses) {
    const docC = normalizeDocId(srv.docNumber);
    const srvTenant = normalizeTenantNit(srv.tenantId);
    const idx = merged.findIndex(
      (loc) =>
        loc.id === srv.id ||
        (normalizeDocId(loc.docNumber) === docC && normalizeTenantNit(loc.tenantId) === srvTenant)
    );
    if (idx === -1) {
      merged.unshift(srv);
      changed = true;
    } else if ((srv.submittedAt || '') > (merged[idx].submittedAt || '')) {
      merged[idx] = srv;
      changed = true;
    }
  }

  if (changed) {
    saveLocalSociodemographicResponses(merged);
  }

  return {
    updated: changed,
    responses: getStoredSociodemographicResponses(tenantNit)
  };
}

// ============================================================================
// FUNCIONES DE CÁLCULO DE EDAD, RANGO DE EDADES, ANTIGÜEDAD Y DISTRIBUCIONES
// ============================================================================

export function calculateWorkerAge(birthDate?: string): number | null {
  if (!birthDate) return null;
  const parsed = new Date(birthDate);
  if (isNaN(parsed.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - parsed.getFullYear();
  const m = now.getMonth() - parsed.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < parsed.getDate())) {
    age--;
  }
  return age >= 14 && age <= 100 ? age : null;
}

export function getAgeRangeLabel(age: number | null): string {
  if (age === null) return 'Sin fecha nac.';
  if (age <= 25) return '18 a 25 años';
  if (age <= 35) return '26 a 35 años';
  if (age <= 45) return '36 a 45 años';
  if (age <= 55) return '46 a 55 años';
  return 'Mayor de 55 años';
}

export function calculateSeniorityYears(hireDate?: string): number | null {
  if (!hireDate) return null;
  const parsed = new Date(hireDate);
  if (isNaN(parsed.getTime())) return null;
  const diffYears = (Date.now() - parsed.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
  return diffYears >= 0 ? Number(diffYears.toFixed(1)) : 0;
}

export function getSeniorityRangeLabel(years: number | null): string {
  if (years === null) return 'Por definir';
  if (years < 1) return 'Menos de 1 año';
  if (years <= 3) return '1 a 3 años';
  if (years <= 5) return '4 a 5 años';
  return 'Más de 5 años';
}

export interface DistributionBucket {
  label: string;
  count: number;
  percentage: number;
}

export interface ConsolidatedSociodemographicMetrics {
  totalWorkers: number;
  surveyedWorkers: number;
  responseCoveragePct: number;
  averageAge: number;
  headOfHouseholdCount: number;
  headOfHouseholdPct: number;
  ageDistribution: DistributionBucket[];
  genderDistribution: DistributionBucket[];
  educationDistribution: DistributionBucket[];
  seniorityDistribution: DistributionBucket[];
  maritalStatusDistribution: DistributionBucket[];
  stratumDistribution: DistributionBucket[];
  housingDistribution: DistributionBucket[];
  dependentsDistribution: DistributionBucket[];
  physicalActivityDistribution: DistributionBucket[];
  smokingDistribution: DistributionBucket[];
  alcoholDistribution: DistributionBucket[];
  perceivedRiskDistribution: DistributionBucket[];
}

function buildBuckets(
  counts: Record<string, number>,
  orderedLabels: string[],
  denominator: number
): DistributionBucket[] {
  const denom = Math.max(denominator, 1);
  return orderedLabels.map((label) => {
    const count = counts[label] || 0;
    return {
      label,
      count,
      percentage: Math.round((count / denom) * 100)
    };
  });
}

export function computeSociodemographicMetrics(
  workers: MasterWorker[],
  responses: SociodemographicSurveyResponse[]
): ConsolidatedSociodemographicMetrics {
  const activeWorkers = workers.filter((w) => w.status !== 'INACTIVO');
  const responseByDoc = new Map<string, SociodemographicSurveyResponse>();
  responses.forEach((r) => {
    const k = normalizeDocId(r.docNumber);
    if (k) responseByDoc.set(k, r);
  });

  // Combinar trabajadores de la Base Maestra con respuestas recibidas por el enlace
  const unifiedRows: Array<{
    docNumber: string;
    birthDate?: string;
    hireDate?: string;
    educationLevel?: WorkerEducationLevel;
    profile?: WorkerSociodemographicData;
    hasSurvey: boolean;
  }> = [];

  const seenDocs = new Set<string>();

  activeWorkers.forEach((w) => {
    const docKey = normalizeDocId(w.docNumber);
    seenDocs.add(docKey);
    const matchingResp = responseByDoc.get(docKey);
    const mergedProfile: WorkerSociodemographicData | undefined = matchingResp?.profile || w.sociodemographicProfile;
    unifiedRows.push({
      docNumber: w.docNumber,
      birthDate: matchingResp?.birthDate || w.birthDate,
      hireDate: matchingResp?.hireDate || w.hireDate,
      educationLevel: matchingResp?.educationLevel || w.educationLevel,
      profile: mergedProfile,
      hasSurvey: Boolean(matchingResp || w.sociodemographicProfile?.surveyCompletedAt)
    });
  });

  responses.forEach((r) => {
    const docKey = normalizeDocId(r.docNumber);
    if (seenDocs.has(docKey)) return;
    seenDocs.add(docKey);
    unifiedRows.push({
      docNumber: r.docNumber,
      birthDate: r.birthDate,
      hireDate: r.hireDate,
      educationLevel: r.educationLevel,
      profile: r.profile,
      hasSurvey: true
    });
  });

  const totalWorkers = unifiedRows.length;
  const surveyedWorkers = unifiedRows.filter((u) => u.hasSurvey).length;
  const responseCoveragePct = totalWorkers > 0 ? Math.min(100, Math.round((surveyedWorkers / totalWorkers) * 100)) : 0;

  const ageCounts: Record<string, number> = {};
  const genderCounts: Record<string, number> = {};
  const eduCounts: Record<string, number> = {};
  const senCounts: Record<string, number> = {};
  const maritalCounts: Record<string, number> = {};
  const stratumCounts: Record<string, number> = {};
  const housingCounts: Record<string, number> = {};
  const depCounts: Record<string, number> = {};
  const physCounts: Record<string, number> = {};
  const smokeCounts: Record<string, number> = {};
  const alcCounts: Record<string, number> = {};
  const riskCounts: Record<string, number> = {};

  let ageSum = 0;
  let ageValidCount = 0;
  let headOfHouseholdCount = 0;

  unifiedRows.forEach((row) => {
    // 1. Edad
    const age = calculateWorkerAge(row.birthDate);
    if (age !== null) {
      ageSum += age;
      ageValidCount++;
    }
    const ageLabel = getAgeRangeLabel(age);
    ageCounts[ageLabel] = (ageCounts[ageLabel] || 0) + 1;

    // 2. Antigüedad
    const senYears = calculateSeniorityYears(row.hireDate);
    const senLabel = getSeniorityRangeLabel(senYears);
    senCounts[senLabel] = (senCounts[senLabel] || 0) + 1;

    // 3. Escolaridad
    const eduMap: Record<string, string> = {
      PRIMARIA: 'Primaria',
      BACHILLERATO: 'Bachillerato',
      TECNICO: 'Técnico',
      TECNOLOGO: 'Tecnólogo',
      PROFESIONAL: 'Profesional',
      ESPECIALIZACION: 'Posgrado / Esp.',
      MAESTRIA: 'Posgrado / Esp.',
      DOCTORADO: 'Posgrado / Esp.'
    };
    const eduLabel = eduMap[row.educationLevel || ''] || 'Por diligenciar';
    eduCounts[eduLabel] = (eduCounts[eduLabel] || 0) + 1;

    const p = row.profile;
    if (p) {
      // 4. Género
      const gLabel =
        p.gender === 'MASCULINO'
          ? 'Masculino'
          : p.gender === 'FEMENINO'
            ? 'Femenino'
            : p.gender === 'OTRO'
              ? 'Otro'
              : 'Por diligenciar';
      genderCounts[gLabel] = (genderCounts[gLabel] || 0) + 1;

      // 5. Estado civil
      const mMap: Record<string, string> = {
        SOLTERO: 'Soltero(a)',
        CASADO: 'Casado(a)',
        UNION_LIBRE: 'Unión libre',
        SEPARADO_DIVORCIADO: 'Separado(a) / Divorciado(a)',
        VIUDO: 'Viudo(a)'
      };
      const mLabel = (p.maritalStatus && mMap[p.maritalStatus]) || 'Por diligenciar';
      maritalCounts[mLabel] = (maritalCounts[mLabel] || 0) + 1;

      // 6. Estrato
      const stLabel = p.socioeconomicStratum ? `Estrato ${p.socioeconomicStratum}` : 'Por diligenciar';
      stratumCounts[stLabel] = (stratumCounts[stLabel] || 0) + 1;

      // 7. Vivienda
      const hMap: Record<string, string> = {
        PROPIA: 'Propia',
        ARRENDADA: 'Arrendada',
        FAMILIAR: 'Familiar',
        OTRA: 'Otra'
      };
      const hLabel = (p.housingType && hMap[p.housingType]) || 'Por diligenciar';
      housingCounts[hLabel] = (housingCounts[hLabel] || 0) + 1;

      // 8. Personas a cargo y cabeza de familia
      if (p.isHeadOfHousehold) headOfHouseholdCount++;
      const dCount = p.dependentsCount ?? 0;
      const dLabel = dCount === 0 ? 'Sin personas a cargo' : dCount === 1 ? '1 persona' : dCount === 2 ? '2 personas' : '3 o más personas';
      depCounts[dLabel] = (depCounts[dLabel] || 0) + 1;

      // 9. Actividad física
      const phMap: Record<string, string> = {
        SEDENTARIO: 'Sedentario (Ninguna)',
        OCASIONAL_1_2_SEM: 'Ocasional (1-2 veces/sem)',
        REGULAR_3_MAS_SEM: 'Regular (3+ veces/sem)'
      };
      const phLabel = (p.physicalActivity && phMap[p.physicalActivity]) || 'Por diligenciar';
      physCounts[phLabel] = (physCounts[phLabel] || 0) + 1;

      // 10. Tabaquismo
      const smMap: Record<string, string> = {
        NO_FUMA: 'No fuma',
        FUMADOR_ACTIVO: 'Fumador activo',
        EXFUMADOR: 'Exfumador'
      };
      const smLabel = (p.smokingHabit && smMap[p.smokingHabit]) || 'Por diligenciar';
      smokeCounts[smLabel] = (smokeCounts[smLabel] || 0) + 1;

      // 11. Alcohol
      const alMap: Record<string, string> = {
        NO_CONSUME: 'No consume',
        OCASIONAL_SOCIAL: 'Ocasional / Social',
        FRECUENTE: 'Frecuente'
      };
      const alLabel = (p.alcoholConsumption && alMap[p.alcoholConsumption]) || 'Por diligenciar';
      alcCounts[alLabel] = (alcCounts[alLabel] || 0) + 1;

      // 12. Riesgo percibido
      const rkMap: Record<string, string> = {
        BIOMECANICO: 'Biomecánico (Posturas/Cargas)',
        PSICOSOCIAL: 'Psicosocial (Estrés/Carga)',
        FISICO: 'Físico (Ruido/Iluminación)',
        CONDICIONES_SEGURIDAD: 'Condiciones de Seguridad',
        QUIMICO_BIOLOGICO: 'Químico / Biológico',
        VIAL: 'Seguridad Vial'
      };
      const rkLabel = (p.perceivedPrimaryRisk && rkMap[p.perceivedPrimaryRisk]) || 'Por diligenciar';
      riskCounts[rkLabel] = (riskCounts[rkLabel] || 0) + 1;
    } else {
      genderCounts['Por diligenciar'] = (genderCounts['Por diligenciar'] || 0) + 1;
      maritalCounts['Por diligenciar'] = (maritalCounts['Por diligenciar'] || 0) + 1;
      stratumCounts['Por diligenciar'] = (stratumCounts['Por diligenciar'] || 0) + 1;
      housingCounts['Por diligenciar'] = (housingCounts['Por diligenciar'] || 0) + 1;
      depCounts['Por diligenciar'] = (depCounts['Por diligenciar'] || 0) + 1;
      physCounts['Por diligenciar'] = (physCounts['Por diligenciar'] || 0) + 1;
      smokeCounts['Por diligenciar'] = (smokeCounts['Por diligenciar'] || 0) + 1;
      alcCounts['Por diligenciar'] = (alcCounts['Por diligenciar'] || 0) + 1;
      riskCounts['Por diligenciar'] = (riskCounts['Por diligenciar'] || 0) + 1;
    }
  });

  const denomSurveyed = Math.max(surveyedWorkers, totalWorkers, 1);

  return {
    totalWorkers,
    surveyedWorkers,
    responseCoveragePct,
    averageAge: ageValidCount > 0 ? Math.round(ageSum / ageValidCount) : 0,
    headOfHouseholdCount,
    headOfHouseholdPct: surveyedWorkers > 0 ? Math.round((headOfHouseholdCount / surveyedWorkers) * 100) : 0,
    ageDistribution: buildBuckets(
      ageCounts,
      ['18 a 25 años', '26 a 35 años', '36 a 45 años', '46 a 55 años', 'Mayor de 55 años', 'Sin fecha nac.'],
      totalWorkers
    ),
    genderDistribution: buildBuckets(
      genderCounts,
      ['Masculino', 'Femenino', 'Otro', 'Por diligenciar'],
      totalWorkers
    ),
    educationDistribution: buildBuckets(
      eduCounts,
      ['Primaria', 'Bachillerato', 'Técnico', 'Tecnólogo', 'Profesional', 'Posgrado / Esp.'],
      totalWorkers
    ),
    seniorityDistribution: buildBuckets(
      senCounts,
      ['Menos de 1 año', '1 a 3 años', '4 a 5 años', 'Más de 5 años'],
      totalWorkers
    ),
    maritalStatusDistribution: buildBuckets(
      maritalCounts,
      ['Soltero(a)', 'Casado(a)', 'Unión libre', 'Separado(a) / Divorciado(a)', 'Viudo(a)'],
      denomSurveyed
    ),
    stratumDistribution: buildBuckets(
      stratumCounts,
      ['Estrato 1', 'Estrato 2', 'Estrato 3', 'Estrato 4', 'Estrato 5', 'Estrato 6'],
      denomSurveyed
    ),
    housingDistribution: buildBuckets(
      housingCounts,
      ['Propia', 'Arrendada', 'Familiar', 'Otra'],
      denomSurveyed
    ),
    dependentsDistribution: buildBuckets(
      depCounts,
      ['Sin personas a cargo', '1 persona', '2 personas', '3 o más personas'],
      denomSurveyed
    ),
    physicalActivityDistribution: buildBuckets(
      physCounts,
      ['Regular (3+ veces/sem)', 'Ocasional (1-2 veces/sem)', 'Sedentario (Ninguna)'],
      denomSurveyed
    ),
    smokingDistribution: buildBuckets(
      smokeCounts,
      ['No fuma', 'Exfumador', 'Fumador activo'],
      denomSurveyed
    ),
    alcoholDistribution: buildBuckets(
      alcCounts,
      ['No consume', 'Ocasional / Social', 'Frecuente'],
      denomSurveyed
    ),
    perceivedRiskDistribution: buildBuckets(
      riskCounts,
      [
        'Biomecánico (Posturas/Cargas)',
        'Psicosocial (Estrés/Carga)',
        'Físico (Ruido/Iluminación)',
        'Condiciones de Seguridad',
        'Químico / Biológico',
        'Seguridad Vial'
      ],
      denomSurveyed
    )
  };
}

// ============================================================================
// GENERADOR DE PDF CORPORATIVO DEL PERFIL SOCIODEMOGRÁFICO CONSOLIDADO (3.1.1)
// ============================================================================
export function printSociodemographicProfilePdf(params: {
  org: { name: string; nit: string; logoUrl?: string };
  metrics: ConsolidatedSociodemographicMetrics;
  workers?: MasterWorker[];
  responses?: SociodemographicSurveyResponse[];
  responsibleName?: string;
}) {
  const { org, metrics, workers = [], responses = [] } = params;
  const printWindow = window.open('', '_blank', 'width=1050,height=850');
  if (!printWindow) {
    alert('Habilite las ventanas emergentes para descargar el Perfil Sociodemográfico en PDF.');
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const headerHtml = buildCorporateHeaderHtml({
    orgName: org.name,
    orgNit: org.nit,
    orgLogoUrl: org.logoUrl,
    docTitle: 'PERFIL SOCIODEMOGRÁFICO Y DIAGNÓSTICO POBLACIONAL CONSOLIDADO',
    docSubtitle: 'DECRETO 1072 DE 2015 ART. 2.2.4.6.12 NUM. 4 • RESOLUCIÓN 0312 DE 2019 ESTÁNDAR 3.1.1',
    docCode: 'PR-SGSST-SOC-311',
    docVersion: '01',
    docDate: today,
    extraMetaLabel: 'Cobertura',
    extraMetaValue: `${metrics.surveyedWorkers}/${metrics.totalWorkers} (${metrics.responseCoveragePct}%)`
  });

  const renderBucketRows = (buckets: DistributionBucket[]) =>
    buckets
      .map(
        (b) => `
      <tr>
        <td>${b.label}</td>
        <td style="text-align:center;font-weight:700;">${b.count}</td>
        <td style="text-align:right;font-weight:700;color:#0f766e;">${b.percentage}%</td>
      </tr>`
      )
      .join('');

  const responseByDoc = new Map<string, SociodemographicSurveyResponse>();
  responses.forEach((r) => {
    const k = normalizeDocId(r.docNumber);
    if (k) responseByDoc.set(k, r);
  });

  const activeWorkers = workers.filter((w) => w.status !== 'INACTIVO');
  const workersRowsHtml = activeWorkers
    .map((w) => {
      const resp = responseByDoc.get(normalizeDocId(w.docNumber));
      const bDate = resp?.birthDate || w.birthDate;
      const hDate = resp?.hireDate || w.hireDate;
      const age = calculateWorkerAge(bDate);
      const ageRange = getAgeRangeLabel(age);
      const senRange = getSeniorityRangeLabel(calculateSeniorityYears(hDate));
      const p = resp?.profile || w.sociodemographicProfile;
      return `
      <tr>
        <td><strong>${w.firstName} ${w.lastName}</strong><br/><span style="color:#64748b;font-size:9px;">${w.docType} ${w.docNumber}</span></td>
        <td>${w.position}<br/><span style="color:#64748b;font-size:9px;">${w.area}</span></td>
        <td>${age !== null ? `${age} años (${ageRange})` : ageRange}</td>
        <td>${p?.gender || '—'} / ${p?.maritalStatus?.replace(/_/g, ' ') || '—'}</td>
        <td>${resp?.educationLevel || w.educationLevel || '—'}</td>
        <td>${senRange}</td>
        <td>${p?.socioeconomicStratum ? `Est. ${p.socioeconomicStratum} (${p.housingType || ''})` : '—'}</td>
        <td>${p?.physicalActivity?.replace(/_/g, ' ') || '—'}</td>
      </tr>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Perfil Sociodemográfico Consolidado - ${org.name}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; margin: 0; padding: 22px; font-size: 11px; }
    .toolbar { display: flex; justify-content: space-between; align-items: center; background: #0f766e; color: #fff; padding: 10px 16px; border-radius: 8px; margin-bottom: 16px; }
    .toolbar button { background: #fff; color: #0f766e; border: none; padding: 7px 14px; border-radius: 6px; font-weight: 800; cursor: pointer; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
    .kpi-card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; background: #f8fafc; }
    .kpi-label { font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .kpi-val { font-size: 18px; font-weight: 900; color: #0f172a; margin-top: 2px; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px; }
    .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; page-break-inside: avoid; }
    .card h3 { margin: 0 0 8px 0; font-size: 11px; text-transform: uppercase; color: #0f766e; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; font-size: 10px; }
    th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; }
    th { background: #f1f5f9; font-weight: 700; color: #334155; }
    @media print { .no-print, .toolbar { display: none !important; } body { padding: 0; } }
  </style>
</head>
<body>
  ${headerHtml}
  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-label">Población Trabajadora</div>
      <div class="kpi-val">${metrics.totalWorkers}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Encuestas Diligenciadas</div>
      <div class="kpi-val">${metrics.surveyedWorkers} (${metrics.responseCoveragePct}%)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Edad Promedio</div>
      <div class="kpi-val">${metrics.averageAge > 0 ? `${metrics.averageAge} años` : 'N/D'}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Cabeza de Familia</div>
      <div class="kpi-val">${metrics.headOfHouseholdCount} (${metrics.headOfHouseholdPct}%)</div>
    </div>
  </div>

  <div class="grid-2">
    <div class="card">
      <h3>1. Distribución por Rango de Edades</h3>
      <table>
        <thead><tr><th>Rango de Edad</th><th style="text-align:center;">Trabajadores</th><th style="text-align:right;">%</th></tr></thead>
        <tbody>${renderBucketRows(metrics.ageDistribution)}</tbody>
      </table>
    </div>
    <div class="card">
      <h3>2. Distribución por Género / Sexo</h3>
      <table>
        <thead><tr><th>Género</th><th style="text-align:center;">Trabajadores</th><th style="text-align:right;">%</th></tr></thead>
        <tbody>${renderBucketRows(metrics.genderDistribution)}</tbody>
      </table>
    </div>
    <div class="card">
      <h3>3. Nivel de Escolaridad</h3>
      <table>
        <thead><tr><th>Nivel Educativo</th><th style="text-align:center;">Trabajadores</th><th style="text-align:right;">%</th></tr></thead>
        <tbody>${renderBucketRows(metrics.educationDistribution)}</tbody>
      </table>
    </div>
    <div class="card">
      <h3>4. Antigüedad en la Empresa</h3>
      <table>
        <thead><tr><th>Rango de Antigüedad</th><th style="text-align:center;">Trabajadores</th><th style="text-align:right;">%</th></tr></thead>
        <tbody>${renderBucketRows(metrics.seniorityDistribution)}</tbody>
      </table>
    </div>
    <div class="card">
      <h3>5. Estado Civil</h3>
      <table>
        <thead><tr><th>Estado Civil</th><th style="text-align:center;">Trabajadores</th><th style="text-align:right;">%</th></tr></thead>
        <tbody>${renderBucketRows(metrics.maritalStatusDistribution)}</tbody>
      </table>
    </div>
    <div class="card">
      <h3>6. Estrato Socioeconómico</h3>
      <table>
        <thead><tr><th>Estrato</th><th style="text-align:center;">Trabajadores</th><th style="text-align:right;">%</th></tr></thead>
        <tbody>${renderBucketRows(metrics.stratumDistribution)}</tbody>
      </table>
    </div>
    <div class="card">
      <h3>7. Hábitos de Vida (Actividad Física / Tabaquismo)</h3>
      <table>
        <thead><tr><th>Indicador de Estilo de Vida</th><th style="text-align:center;">Trabajadores</th><th style="text-align:right;">%</th></tr></thead>
        <tbody>
          ${renderBucketRows(metrics.physicalActivityDistribution)}
          ${renderBucketRows(metrics.smokingDistribution)}
        </tbody>
      </table>
    </div>
    <div class="card">
      <h3>8. Principal Factor de Riesgo Percibido</h3>
      <table>
        <thead><tr><th>Peligro / Riesgo Percibido</th><th style="text-align:center;">Trabajadores</th><th style="text-align:right;">%</th></tr></thead>
        <tbody>${renderBucketRows(metrics.perceivedRiskDistribution)}</tbody>
      </table>
    </div>
  </div>

  <div class="card" style="margin-top:12px;">
    <h3>9. Registro Consolidado por Trabajador (Base Maestra)</h3>
    <table>
      <thead>
        <tr>
          <th>Trabajador</th>
          <th>Cargo / Área</th>
          <th>Edad y Rango</th>
          <th>Género / Estado Civil</th>
          <th>Escolaridad</th>
          <th>Antigüedad</th>
          <th>Estrato / Vivienda</th>
          <th>Actividad Física</th>
        </tr>
      </thead>
      <tbody>${workersRowsHtml}</tbody>
    </table>
  </div>
  ${buildControlledDocumentFooterHtml({
    org,
    version: '001',
    date: today,
    defaultChangeDescription:
      'Consolidación oficial del Perfil Sociodemográfico y de Condiciones de Salud de la población trabajadora conforme al Artículo 2.2.4.6.12 del Decreto 1072 de 2015 y Estándar 3.1.1 de la Resolución 0312 de 2019.'
  })}
  ${buildAgaeWatermarkHtml()}
</body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
