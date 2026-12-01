import { InspectionRecord, InspectionTemplate } from '@/types/inspections';
import { Finding, AcpmAction } from '@/types';
import { INITIAL_INSPECTION_TEMPLATES, INITIAL_INSPECTION_RECORDS } from './inspections-library-mock';
import { initialSharedAssets } from './mock-data';

import { isStarkingAccount } from './starking-data';

export const INSPECTION_RECORDS_KEY = 'agae_inspection_records_v2';
export const INSPECTION_TEMPLATES_KEY = 'agae_inspection_templates_v2';
export const CORE_STATE_STORAGE_KEY = 'agae_solutions_core_state_v1';

function isCleanClientSession(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const devSessionStr = sessionStorage.getItem('agae360-dev-session') || localStorage.getItem('agae360-dev-session');
    if (devSessionStr) {
      const devUser = JSON.parse(devSessionStr);
      if (isStarkingAccount(devUser?.usuario) || isStarkingAccount(devUser?.empresa)) {
        return false;
      }
      return true;
    }
  } catch {}
  return localStorage.getItem('agae_is_clean_client_env') !== 'false';
}

export function getStoredInspectionTemplates(): InspectionTemplate[] {
  if (typeof window === 'undefined') return INITIAL_INSPECTION_TEMPLATES;
  try {
    const raw = localStorage.getItem(INSPECTION_TEMPLATES_KEY);
    if (!raw) return INITIAL_INSPECTION_TEMPLATES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_INSPECTION_TEMPLATES;
  } catch (e) {
    console.warn('Error reading inspection templates from storage:', e);
    return INITIAL_INSPECTION_TEMPLATES;
  }
}

export function saveStoredInspectionTemplates(templates: InspectionTemplate[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(INSPECTION_TEMPLATES_KEY, JSON.stringify(templates));
    window.dispatchEvent(new CustomEvent('agae-inspection-templates-updated', { detail: templates }));
  } catch (e) {
    console.error('Error saving inspection templates:', e);
  }
}

export function getStoredInspectionRecords(): InspectionRecord[] {
  if (typeof window === 'undefined') return INITIAL_INSPECTION_RECORDS;
  try {
    const isCleanEnv = isCleanClientSession();
    const raw = localStorage.getItem(INSPECTION_RECORDS_KEY);
    
    if (raw === null) {
      if (isCleanEnv) {
        localStorage.setItem(INSPECTION_RECORDS_KEY, JSON.stringify([]));
        return [];
      }
      return INITIAL_INSPECTION_RECORDS;
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return isCleanEnv ? [] : INITIAL_INSPECTION_RECORDS;
    
    // If it's explicitly empty or in clean mode, return only real user inspection records
    if (parsed.length === 0) return [];
    if (isCleanEnv) {
      const seedIds = new Set(INITIAL_INSPECTION_RECORDS.map(s => s.id));
      const isSeed = (r: InspectionRecord) =>
        seedIds.has(r.id) || r.id?.startsWith('insp-00');
      const cleanOnly = parsed.filter(r => !isSeed(r));
      if (cleanOnly.length !== parsed.length) {
        try {
          localStorage.setItem(INSPECTION_RECORDS_KEY, JSON.stringify(cleanOnly));
        } catch {}
      }
      return cleanOnly;
    }
    
    // Only in demo mode: check if any initial seed records are missing; if so, merge them
    const existingIds = new Set(parsed.map(r => r.id));
    const existingCodes = new Set(parsed.map(r => r.code).filter(Boolean));
    const missingSeeds = INITIAL_INSPECTION_RECORDS.filter(r => !existingIds.has(r.id) && (!r.code || !existingCodes.has(r.code)));
    
    // Also enrich any existing records that might be missing signatures with seed signatures
    let enrichedAny = false;
    const enriched = parsed.map(r => {
      if (!r.signatureDataUrl && !r.signatures?.sstSignatureUrl) {
        const seedMatch = INITIAL_INSPECTION_RECORDS.find(s => s.id === r.id || (s.code && s.code === r.code));
        if (seedMatch && (seedMatch.signatureDataUrl || seedMatch.signatures?.sstSignatureUrl)) {
          enrichedAny = true;
          return {
            ...r,
            signatureDataUrl: seedMatch.signatureDataUrl || seedMatch.signatures?.sstSignatureUrl,
            signatures: seedMatch.signatures || r.signatures
          };
        }
      }
      return r;
    });

    if (missingSeeds.length > 0 || enrichedAny) {
      const merged = missingSeeds.length > 0 ? [...enriched, ...missingSeeds] : enriched;
      try {
        localStorage.setItem(INSPECTION_RECORDS_KEY, JSON.stringify(merged));
      } catch (e) {
        // ignore localStorage quota errors
      }
      return merged;
    }
    return enriched;
  } catch (e) {
    console.warn('Error reading inspection records from storage:', e);
    return [];
  }
}

export function saveStoredInspectionRecord(record: InspectionRecord): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getStoredInspectionRecords();
    // Match only if exact ID matches, or if updating a record that was in PROGRAMADA status
    const existingIndex = current.findIndex(
      r => r.id === record.id || (r.code && record.code && r.code === record.code && r.status === 'PROGRAMADA' && record.status === 'REALIZADA')
    );
    let updated: InspectionRecord[];
    if (existingIndex >= 0) {
      updated = [...current];
      updated[existingIndex] = record;
    } else {
      updated = [record, ...current];
    }
    localStorage.setItem(INSPECTION_RECORDS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('agae-inspection-updated', { detail: record }));
  } catch (e) {
    console.error('Error saving inspection record:', e);
  }
}

export const INSPECTIONS_API_URL = '/api/inspecciones.php';
export const CLOUD_RELAY_INSPECTIONS_TOPIC = 'https://ntfy.sh/agae_inspections_relay_v2';

export async function pushInspectionToServer(
  record: InspectionRecord,
  findings: Finding[] = []
): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  let phpSuccess = false;
  let relaySuccess = false;

  // 1. Canal Primario: Servidor DonWeb PHP
  try {
    const res = await fetch(`${INSPECTIONS_API_URL}?accion=guardar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ record, findings })
    });
    if (res.ok) {
      const data = await res.json();
      phpSuccess = !!data.ok;
    }
  } catch (err) {
    console.warn('Endpoint DonWeb PHP no respondió (modo offline/local):', err);
  }

  // 2. Canal de Respaldo Universal: Cloud Relay en tiempo real
  try {
    const lightRecord = {
      ...record,
      items: record.items?.map(it => ({
        ...it,
        photoUrl: undefined,
        photos: []
      }))
    };
    const relayRes = await fetch(CLOUD_RELAY_INSPECTIONS_TOPIC, {
      method: 'POST',
      headers: {
        'Title': `Inspección ${record.code} Realizada`,
        'Priority': 'urgent'
      },
      body: JSON.stringify({
        type: 'INSPECTION_COMPLETED',
        record: lightRecord,
        findings: findings.map(f => ({
          id: f.id,
          code: f.code,
          title: f.title,
          severity: f.severity,
          description: f.description,
          createdAt: f.createdAt,
          siteName: f.siteName
        })),
        timestamp: new Date().toISOString()
      })
    });
    relaySuccess = relayRes.ok;
  } catch (err) {
    console.warn('Cloud Relay no respondió:', err);
  }

  return phpSuccess || relaySuccess;
}

export async function pushScheduledInspectionToServer(record: InspectionRecord): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const res = await fetch(`${INSPECTIONS_API_URL}?accion=programar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ record })
    });
    if (!res.ok) return false;
    const data = await res.json();
    return !!data.ok;
  } catch (err) {
    console.warn('No se pudo registrar programación en servidor (modo local):', err);
    return false;
  }
}

export async function fetchInspectionFromServer(id: string, tenantId?: string): Promise<InspectionRecord | null> {
  if (typeof window === 'undefined' || !id) return null;
  try {
    const qs = new URLSearchParams({ accion: 'obtener', id });
    if (tenantId) qs.set('tenant', tenantId);
    const res = await fetch(`${INSPECTIONS_API_URL}?${qs.toString()}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.ok && data.record ? (data.record as InspectionRecord) : null;
  } catch {
    return null;
  }
}

export async function syncInspectionsWithServer(tenantId?: string): Promise<{
  updated: boolean;
  count: number;
  records: InspectionRecord[];
}> {
  if (typeof window === 'undefined') {
    return { updated: false, count: 0, records: [] };
  }

  let serverRecords: InspectionRecord[] = [];
  let serverFindings: Finding[] = [];

  // 1. Consultar servidor DonWeb PHP
  try {
    const qs = new URLSearchParams({ accion: 'listar' });
    if (tenantId) qs.set('tenant', tenantId);
    const res = await fetch(`${INSPECTIONS_API_URL}?${qs.toString()}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.ok && Array.isArray(data.records)) {
        serverRecords = data.records;
        serverFindings = Array.isArray(data.findings) ? data.findings : [];
      }
    }
  } catch {
    // PHP no disponible en local
  }

  // 2. Consultar Cloud Relay universal para capturar inspecciones de campo
  try {
    const relayRes = await fetch(`${CLOUD_RELAY_INSPECTIONS_TOPIC}/json?poll=1`, { cache: 'no-store' });
    if (relayRes.ok) {
      const text = await relayRes.text();
      const lines = text.trim().split('\n');
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const msg = JSON.parse(line);
          if (msg.event === 'message' && msg.message) {
            const payload = JSON.parse(msg.message);
            if (payload.type === 'INSPECTION_COMPLETED' && payload.record) {
              const rec = payload.record as InspectionRecord;
              const existingIdx = serverRecords.findIndex(r => r.id === rec.id || r.code === rec.code);
              if (existingIdx >= 0) {
                if (rec.status === 'REALIZADA') {
                  serverRecords[existingIdx] = { ...serverRecords[existingIdx], ...rec };
                }
              } else {
                serverRecords.unshift(rec);
              }
              if (Array.isArray(payload.findings)) {
                payload.findings.forEach((f: Finding) => {
                  if (!serverFindings.some(sf => sf.code === f.code)) {
                    serverFindings.push(f);
                  }
                });
              }
            }
          }
        } catch {}
      }
    }
  } catch {
    // Relay no disponible
  }

  const isCleanEnv = isCleanClientSession();
  const localRecords = getStoredInspectionRecords();
  let hasChanges = false;
  let updatedCount = 0;

  const normalizeTenant = (v?: string) => (v || '').replace(/[^0-9a-zA-Z]/g, '').toLowerCase();
  const normActiveTenant = normalizeTenant(tenantId);
  let knownAssetIds = new Set<string>();
  let knownAssetCodes = new Set<string>();
  try {
    const coreRaw = localStorage.getItem(CORE_STATE_STORAGE_KEY);
    if (coreRaw) {
      const core = JSON.parse(coreRaw);
      if (Array.isArray(core.assets)) {
        core.assets.forEach((a: any) => {
          if (a?.id) knownAssetIds.add(String(a.id).trim().toUpperCase());
          if (a?.code) knownAssetCodes.add(String(a.code).trim().toUpperCase());
        });
      }
    }
  } catch {}

  const mergedRecords = [...localRecords];

  for (const sRec of serverRecords) {
    const idx = mergedRecords.findIndex(lr => lr.id === sRec.id || lr.code === sRec.code);
    if (idx >= 0) {
      const local = mergedRecords[idx];
      // Si el servidor/relay tiene la inspección REALIZADA y el cliente aún la tiene PROGRAMADA, actualizar
      if (sRec.status === 'REALIZADA' && local.status !== 'REALIZADA') {
        mergedRecords[idx] = sRec;
        hasChanges = true;
        updatedCount++;
      } else if (
        sRec.status === 'REALIZADA' &&
        local.status === 'REALIZADA' &&
        (sRec.complianceScore !== local.complianceScore ||
         (sRec.items && sRec.items.length > 0 && (!local.items || local.items.length === 0)))
      ) {
        mergedRecords[idx] = { ...local, ...sRec };
        hasChanges = true;
        updatedCount++;
      }
    } else {
      const normRecTenant = normalizeTenant(sRec.tenantId);
      const matchesActiveTenant = !!normActiveTenant && !!normRecTenant && normActiveTenant === normRecTenant;
      const matchesKnownAsset =
        (sRec.assetId && knownAssetIds.has(String(sRec.assetId).trim().toUpperCase())) ||
        (sRec.assetCode && knownAssetCodes.has(String(sRec.assetCode).trim().toUpperCase())) ||
        (sRec.optionalAssetTag && knownAssetCodes.has(String(sRec.optionalAssetTag).trim().toUpperCase()));
      const isBelongingToCleanClient =
        sRec.status === 'REALIZADA' &&
        (matchesActiveTenant || (matchesKnownAsset && (!normRecTenant || normRecTenant === 'default')));

      if (!isCleanEnv || isBelongingToCleanClient) {
        mergedRecords.unshift(sRec);
        hasChanges = true;
        updatedCount++;
      }
    }
  }

  if (hasChanges) {
    localStorage.setItem(INSPECTION_RECORDS_KEY, JSON.stringify(mergedRecords));

    // Sincronizar también hallazgos hacia el core state si hay nuevos
    if (serverFindings.length > 0) {
      try {
        const coreRaw = localStorage.getItem(CORE_STATE_STORAGE_KEY);
        const core = coreRaw ? JSON.parse(coreRaw) : {};
        const existingFindings: Finding[] = Array.isArray(core.findings) ? core.findings : [];
        const existingCodes = new Set(existingFindings.map(f => f.code));

        const newFromRemote = serverFindings.filter(f => !existingCodes.has(f.code));
        if (newFromRemote.length > 0) {
          core.findings = [...newFromRemote, ...existingFindings];
          core.savedAt = new Date().toISOString();
          localStorage.setItem(CORE_STATE_STORAGE_KEY, JSON.stringify(core));
        }
      } catch (err) {
        console.warn('Error sincronizando hallazgos remotos a core state:', err);
      }
    }

    // Sincronizar también vigencias y estado de activos inspeccionados
    try {
      const coreRaw = localStorage.getItem(CORE_STATE_STORAGE_KEY);
      const core = coreRaw ? JSON.parse(coreRaw) : {};
      if (Array.isArray(core.assets) && core.assets.length > 0) {
        let assetsChanged = false;
        core.assets = core.assets.map((asset: any) => {
          const matching = mergedRecords.filter(r =>
            r.status === 'REALIZADA' && (
              r.assetId === asset.id ||
              r.assetCode === asset.code ||
              r.optionalAssetTag === asset.code ||
              (r.code && (r.code || '').toUpperCase().includes((asset.code || '').toUpperCase()))
            )
          );
          if (matching.length === 0) return asset;
          matching.sort((a, b) => (b.executionDate || b.createdAt || '').localeCompare(a.executionDate || a.createdAt || ''));
          const latest = matching[0];
          const latestDate = latest.executionDate || latest.createdAt?.substring(0, 10) || new Date().toISOString().substring(0, 10);
          const hasIssues = (latest.findingsCount || 0) > 0 || (latest.criticalFindings || 0) > 0;
          const nextDate = new Date(new Date(latestDate).getTime() + 30 * 86400000).toISOString().substring(0, 10);
          const newStatus = hasIssues ? 'REVISION_PENDIENTE' : 'OPERATIVO';

          if (asset.lastInspectionDate !== latestDate || asset.status !== newStatus) {
            assetsChanged = true;
            return {
              ...asset,
              lastInspectionDate: latestDate,
              nextInspectionDate: nextDate,
              status: newStatus
            };
          }
          return asset;
        });

        if (assetsChanged) {
          core.savedAt = new Date().toISOString();
          localStorage.setItem(CORE_STATE_STORAGE_KEY, JSON.stringify(core));
          window.dispatchEvent(new CustomEvent('agae-core-state-updated', { detail: { assets: core.assets } }));
        }
      }
    } catch (err) {
      console.warn('Error sincronizando activos desde inspecciones:', err);
    }

    // Notificar a componentes locales
    window.dispatchEvent(new CustomEvent('agae-inspections-sync-completed', { detail: { records: mergedRecords } }));
  }

  return { updated: hasChanges, count: updatedCount, records: mergedRecords };
}

export function syncInspectionRecordsToCoreState(): {
  syncedFindings: number;
  syncedAcpm: number;
} {
  if (typeof window === 'undefined') return { syncedFindings: 0, syncedAcpm: 0 };
  if (isCleanClientSession()) {
    return { syncedFindings: 0, syncedAcpm: 0 };
  }
  try {
    const records = getStoredInspectionRecords();
    const coreRaw = localStorage.getItem(CORE_STATE_STORAGE_KEY);
    const core = coreRaw ? JSON.parse(coreRaw) : {};
    const currentFindings: Finding[] = Array.isArray(core.findings) ? [...core.findings] : [];
    const currentAcpm: AcpmAction[] = Array.isArray(core.acpmActions) ? [...core.acpmActions] : [];

    let newFindingsCount = 0;
    let newAcpmCount = 0;
    let recordsModified = false;

    records.forEach(record => {
      if (record.status !== 'REALIZADA' || !Array.isArray(record.items)) return;

      record.items.forEach(item => {
        if (item.response === 'NO_CONFORME' || item.generatedAcpmCode) {
          const findingCode = `HALL-${record.code}-${item.code.replace('.', '-')}`;
          const findingId = item.generatedFindingId || `find-ins-${record.id}-${item.code.replace('.', '-')}`;

          const itemPhotos: string[] = [];
          if (item.photoUrl && typeof item.photoUrl === 'string' && item.photoUrl.trim()) {
            itemPhotos.push(item.photoUrl);
          }
          if (Array.isArray(item.photos)) {
            item.photos.forEach(p => {
              if (p && !itemPhotos.includes(p)) itemPhotos.push(p);
            });
          }

          let finding = currentFindings.find(
            f =>
              f.code === findingCode ||
              f.id === findingId ||
              (f.originDetail?.includes(record.code) &&
               (f.description?.includes(item.code) || (item.observations && f.description?.includes(item.observations))))
          );

          if (!finding) {
            finding = {
              id: findingId,
              code: findingCode,
              title: `Hallazgo en ${record.templateName}: ${item.question.slice(0, 80)}`,
              originModule: 'SST',
              originType: 'INSPECTION',
              originDetail: `Inspección ${record.code} - ${record.templateName} (${record.areaLocation})`,
              siteName: record.areaLocation,
              processName: 'Inspecciones Técnicas de Seguridad',
              severity:
                item.findingCriticality === 'CRITICO'
                  ? 'CRITICA'
                  : item.findingCriticality === 'ALTO'
                  ? 'MAYOR'
                  : 'MENOR',
              description:
                item.observations || `Incumplimiento detectado en criterio ${item.code}: ${item.question}`,
              reportedBy: `${record.inspectorSst} (Inspector SST)`,
              createdAt: record.executionDate || record.scheduledDate || new Date().toISOString().substring(0, 10),
              status: 'EN_ACPM',
              treatmentType: 'CREAR_ACPM',
              legalCriterion: 'Resolución 0312 de 2019 Estándar 4.1.1 / Decreto 1072 de 2015',
              photos: itemPhotos
            };
            currentFindings.unshift(finding);
            newFindingsCount++;
          }

          let acpmCode = item.generatedAcpmCode;
          if (!acpmCode) {
            acpmCode = `ACPM-INS-${record.code.replace('INS-', '').replace('2026-', '')}-${item.code.replace('.', '')}`;
            item.generatedAcpmCode = acpmCode;
            recordsModified = true;
          }

          const existingAction = currentAcpm.find(
            a =>
              a.code === acpmCode ||
              a.findingCode === findingCode ||
              a.findingId === finding!.id ||
              (a.associatedRequirement?.includes(record.code) && a.title.includes(item.code))
          );

          if (!existingAction) {
            const newAction: AcpmAction = {
              id: `acpm-ins-${record.id}-${item.code.replace('.', '-')}`,
              code: acpmCode,
              findingId: finding.id,
              findingCode: finding.code,
              title: `Hallazgo en ${record.templateName}: ${item.question.slice(0, 90)}`,
              originModule: 'SST',
              actionType: item.findingCriticality === 'CRITICO' ? 'CORRECTIVA' : 'PREVENTIVA',
              associatedRequirement: `Inspección ${record.code} - ${record.templateName} (${record.areaLocation}) • Res. 0312/19`,
              causeAnalysisMethod: '5_WHY',
              rootCauses: [
                `¿Por qué ocurrió la condición? Se detectó incumplimiento en criterio ${item.code}: ${item.question}.`,
                `¿Por qué no se previno con antelación? Falta de verificación periódica y control preventivo en ${record.areaLocation}.`,
                `Causa Raíz: En proceso de formulación y análisis causal por el equipo de seguridad y salud en el trabajo.`
              ],
              immediateAction:
                item.immediateAction ||
                item.observations ||
                `Aseguramiento del área y corrección del criterio ${item.code}`,
              correctiveAction:
                'Implementar medidas de control en la fuente/medio, verificar señalización y realizar seguimiento en próxima inspección.',
              responsibleName: record.inspectorSst || 'Líder SST',
              responsibleEmail: 'sst@andina.com.co',
              dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
              priority:
                item.findingCriticality === 'CRITICO'
                  ? 'ALTA'
                  : item.findingCriticality === 'ALTO'
                  ? 'ALTA'
                  : 'MEDIA',
              status: 'ABIERTA',
              evidences: itemPhotos.map((photoUrl, pIdx) => ({
                id: `evi-ins-${record.id}-${item.code}-${pIdx}`,
                title: `Evidencia fotográfica ${record.code} - Criterio ${item.code}`,
                fileType: 'IMAGE',
                fileName: `evidencia-${item.code}.jpg`,
                fileSize: '120 KB',
                uploadedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
                uploadedBy: record.inspectorSst,
                url: photoUrl,
                tags: ['INSPECCION', 'EVIDENCIA_CAMPO', record.code],
                status: 'VALIDADO',
                linkedEntities: [
                  {
                    entityType: 'INSPECTION',
                    entityId: record.id,
                    entityLabel: record.code,
                    linkedAt: new Date().toISOString()
                  }
                ],
                linkedEntityCount: 1
              })),
              history: [
                {
                  id: `h-ins-${Date.now()}-${item.code}`,
                  timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
                  userName: record.inspectorSst,
                  action: `Acción generada automáticamente desde Inspección ${record.code} (${record.templateName})`,
                  newState: 'ABIERTA'
                }
              ]
            };
            currentAcpm.unshift(newAction);
            newAcpmCount++;
          }
        }
      });
    });

    if (recordsModified) {
      localStorage.setItem(INSPECTION_RECORDS_KEY, JSON.stringify(records));
    }

    // Sincronizar vigencias y estado de activos en core state
    let assetsModified = false;
    if (Array.isArray(core.assets) && core.assets.length > 0) {
      core.assets = core.assets.map((asset: any) => {
        const matching = records.filter(r =>
          r.status === 'REALIZADA' && (
            r.assetId === asset.id ||
            r.assetCode === asset.code ||
            r.optionalAssetTag === asset.code ||
            (r.code && (r.code || '').toUpperCase().includes((asset.code || '').toUpperCase()))
          )
        );
        if (matching.length === 0) return asset;
        matching.sort((a, b) => (b.executionDate || b.createdAt || '').localeCompare(a.executionDate || a.createdAt || ''));
        const latest = matching[0];
        const latestDate = latest.executionDate || latest.createdAt?.substring(0, 10) || new Date().toISOString().substring(0, 10);
        const hasIssues = (latest.findingsCount || 0) > 0 || (latest.criticalFindings || 0) > 0;
        const nextDate = new Date(new Date(latestDate).getTime() + 30 * 86400000).toISOString().substring(0, 10);
        const newStatus = hasIssues ? 'REVISION_PENDIENTE' : 'OPERATIVO';

        if (asset.lastInspectionDate !== latestDate || asset.status !== newStatus) {
          assetsModified = true;
          return {
            ...asset,
            lastInspectionDate: latestDate,
            nextInspectionDate: nextDate,
            status: newStatus
          };
        }
        return asset;
      });
    }

    if (newFindingsCount > 0 || newAcpmCount > 0 || assetsModified) {
      core.findings = currentFindings;
      core.acpmActions = currentAcpm;
      core.savedAt = new Date().toISOString();
      localStorage.setItem(CORE_STATE_STORAGE_KEY, JSON.stringify(core));

      window.dispatchEvent(
        new CustomEvent('agae-core-state-updated', {
          detail: { findings: currentFindings, acpmActions: currentAcpm, assets: core.assets }
        })
      );
    }

    return { syncedFindings: newFindingsCount, syncedAcpm: newAcpmCount };
  } catch (e) {
    console.error('Error in syncInspectionRecordsToCoreState:', e);
    return { syncedFindings: 0, syncedAcpm: 0 };
  }
}

export function completeInspectionAndInjectFindings(
  completedRecord: InspectionRecord,
  newFindings: Finding[] = []
): void {
  if (typeof window === 'undefined') return;
  try {
    // 1. Guardar registro de inspección completado en localStorage local
    saveStoredInspectionRecord(completedRecord);

    // 2. Inyectar hallazgos y acciones ACPM en el núcleo de AGAE SOLUTIONS
    syncInspectionRecordsToCoreState();

    // 2b. Si la inspección corresponde a un activo físico escaneado por QR, actualizar su ficha y estado técnico
    const targetAssetIdentifier = completedRecord.assetCode || completedRecord.optionalAssetTag || completedRecord.assetId;
    if (targetAssetIdentifier) {
      try {
        const coreRaw = localStorage.getItem(CORE_STATE_STORAGE_KEY);
        const core = coreRaw ? JSON.parse(coreRaw) : {};
        const assetsList = Array.isArray(core.assets) && core.assets.length > 0 ? core.assets : initialSharedAssets;
        let updatedAny = false;
        const normCode = (completedRecord.assetCode || completedRecord.optionalAssetTag || '').toUpperCase().trim();
        const recCode = (completedRecord.code || '').toUpperCase().trim();

        const updatedAssets = assetsList.map((a: any) => {
          const aCode = (a.code || '').toUpperCase().trim();
          const isMatch =
            (completedRecord.assetId && a.id === completedRecord.assetId) ||
            (normCode && aCode === normCode) ||
            (normCode && (aCode.includes(normCode) || normCode.includes(aCode))) ||
            (recCode && recCode.includes(aCode));
          if (!isMatch) return a;
          updatedAny = true;
          const hasIssues = (completedRecord.findingsCount || 0) > 0 || (completedRecord.criticalFindings || 0) > 0;
          const todayStr = completedRecord.executionDate || new Date().toISOString().substring(0, 10);
          const nextInspDate = new Date(Date.now() + 30 * 86400000).toISOString().substring(0, 10);
          return {
            ...a,
            lastInspectionDate: todayStr,
            nextInspectionDate: nextInspDate,
            status: hasIssues ? 'REVISION_PENDIENTE' : 'OPERATIVO'
          };
        });

        if (updatedAny) {
          core.assets = updatedAssets;
          core.savedAt = new Date().toISOString();
          localStorage.setItem(CORE_STATE_STORAGE_KEY, JSON.stringify(core));
        }
      } catch (err) {
        console.warn('Error actualizando activo desde inspección QR:', err);
      }

      window.dispatchEvent(
        new CustomEvent('agae-asset-inspected', {
          detail: {
            assetId: completedRecord.assetId,
            assetCode: completedRecord.assetCode || completedRecord.optionalAssetTag,
            inspection: completedRecord
          }
        })
      );
    }

    // 3. Notificar a todas las ventanas / pestañas activas del navegador local
    window.dispatchEvent(
      new CustomEvent('agae-inspection-completed', {
        detail: { record: completedRecord, findings: newFindings }
      })
    );

    // 4. Sincronizar inmediatamente con el servidor PHP en la nube (DonWeb) para que la PC lo reciba en tiempo real
    pushInspectionToServer(completedRecord, newFindings).catch(e => {
      console.warn('No se pudo enviar inspección a servidor:', e);
    });
  } catch (e) {
    console.error('Error completing inspection:', e);
  }
}

