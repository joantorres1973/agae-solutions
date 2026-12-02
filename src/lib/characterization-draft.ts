import type { ModuleType } from '@/types';
import type { CompanyCharacterization } from '@/types/characterization';
import { determineSstCategory, withDerivedValues } from './applicability-engine';

/**
 * Borrador en curso de la caracterización y base de datos aislada por NIT (Multi-Tenant) de cada empresa cliente.
 */
const KEY = 'agae-caracterizacion-borrador-v1';
const PERSISTENT_CLIENT_KEY = 'agae_saved_client_characterization_v1';
const TENANT_CHARACTERIZATIONS_KEY = 'agae_tenant_characterizations_v1';
const TENANT_DATABASES_KEY = 'agae_tenant_databases_v1';

export interface CharacterizationDraft {
  characterization: CompanyCharacterization;
  step: number;
  selectedModules?: ModuleType[];
  serviceModality?: 'SOLO_SOFTWARE' | 'SOFTWARE_TERCERIZACION';
  outsourcedSystems?: ('SST' | 'PESV' | 'AMBIENTAL' | 'ISO')[];
  billingCycle?: 'MENSUAL' | 'ANUAL';
  savedAt: string;
}

export interface TenantDatabaseRecord {
  nitKey: string;
  organization?: any;
  characterization?: CompanyCharacterization;
  sstStandards?: any[];
  sstResponsible?: any;
  activeModules?: ModuleType[];
  workers?: any[];
  coreState?: {
    findings: any[];
    acpmActions: any[];
    assets: any[];
    evidences: any[];
    tasks: any[];
    savedAt: string;
  };
  hazardsGlobalState?: any;
  annualWorkPlanDocument?: any;
  accountabilityState?: any;
  policyObjectivesState?: any;
  trainingState?: any;
  copasstState?: any;
  cclState?: any;
  emergencyManagementGlobalState?: any;
  updatedAt: string;
}

/**
 * Normaliza cualquier representación de NIT ("901.695.240-1", "admin.901695240", "123456-7")
 * extrayendo siempre la base antes del guion de verificación para que coincida 100% con auth.tsx.
 */
/**
 * Un valor "tiene forma de NIT" si solo contiene dígitos y separadores (puntos, comas, espacios)
 * con un dígito de verificación opcional tras guion, y opcionalmente el prefijo "NIT".
 * Ej.: "900.123.456-7", "900123456", "NIT 900 123 456-7".
 */
const NIT_SHAPE = /^(?:nit[\s.:#-]*)?\d[\d\s.,]*(?:-\s*\d+)?$/i;

/**
 * Llave canónica de empresa (tenant).
 * - Si el valor tiene forma de NIT → solo dígitos antes del guion (máx. 9).
 * - Si NO (usuario, correo, nombre) → minúsculas alfanuméricas completas.
 *   Antes "prueba2" se convertía en "2" y varias empresas compartían la misma llave.
 */
export function normalizeNitKey(nit: string | undefined | null): string {
  if (!nit) return '';
  const cleaned = String(nit).trim().replace(/^admin\./i, '');
  if (NIT_SHAPE.test(cleaned)) {
    const sinPrefijo = cleaned.replace(/^nit[\s.:#-]*/i, '');
    const beforeHyphen = sinPrefijo.split('-')[0] || sinPrefijo;
    const digits = beforeHyphen.replace(/\D+/g, '');
    if (digits) {
      return digits.length > 9 ? digits.slice(0, 9) : digits;
    }
  }
  return cleaned.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Algoritmo ANTERIOR de llave (solo dígitos aunque el valor no fuera un NIT: "prueba2" → "2").
 * Se conserva únicamente para localizar y migrar datos guardados con la llave vieja.
 */
export function legacyNitKey(nit: string | undefined | null): string {
  if (!nit) return '';
  const cleaned = String(nit).trim().replace(/^admin\./i, '');
  const beforeHyphen = cleaned.split('-')[0] || cleaned;
  const digits = beforeHyphen.replace(/\D+/g, '');
  if (digits) {
    return digits.length > 9 ? digits.slice(0, 9) : digits;
  }
  return cleaned.toLowerCase().replace(/[^a-z0-9]/g, '');
}

type TenantSessionUser = { usuario?: string; nit?: string; empresa?: string } | null | undefined;

/**
 * ÚNICA llave de empresa para la sesión activa. Se usa igual al GUARDAR y al LEER del servidor.
 * Prioridad: NIT de la cuenta → usuario → nombre de empresa.
 */
export function getSessionTenantKey(user: TenantSessionUser): string {
  if (!user) return '';
  return (
    normalizeNitKey(user.nit) ||
    normalizeNitKey(user.usuario) ||
    String(user.empresa || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  );
}

/**
 * Llave destino para guardar en la nube / caché local.
 * - Con sesión: siempre la llave de sesión (simétrica con la restauración).
 *   Si la cuenta tiene NIT y la organización en memoria tiene OTRO NIT, devuelve '' (no guardar:
 *   el estado en memoria pertenece a otra empresa).
 * - Sin sesión (asistente previo al registro): el NIT de la organización.
 */
export function resolveTenantSaveKey(
  user: TenantSessionUser,
  organizationNit?: string | null,
  characterizationNit?: string | null
): string {
  const orgKey = normalizeNitKey(organizationNit || characterizationNit);
  if (!user) return orgKey;
  const userNitKey = normalizeNitKey(user.nit);
  if (userNitKey && orgKey && orgKey !== userNitKey) return '';
  return getSessionTenantKey(user);
}

/**
 * Devuelve claves candidatas (con y sin separación por guion) para compatibilidad con registros previos.
 * La variante "solo dígitos" se aplica únicamente a valores con forma de NIT, para que
 * "prueba2" no lea datos guardados bajo la llave compartida "2".
 */
function getCandidateNitKeys(nit: string | undefined | null): string[] {
  if (!nit) return [];
  const primary = normalizeNitKey(nit);
  const set = new Set<string>();
  if (primary) set.add(primary);
  const sinAdmin = String(nit).trim().replace(/^admin\./i, '');
  if (NIT_SHAPE.test(sinAdmin)) {
    const rawDigits = sinAdmin.replace(/\D+/g, '');
    const legacy = rawDigits.length > 9 ? rawDigits.slice(0, 9) : rawDigits;
    if (legacy) set.add(legacy);
  }
  return Array.from(set);
}

function enrichCharacterizationNormative(char: CompanyCharacterization): CompanyCharacterization {
  try {
    const derived = withDerivedValues(char);
    const classification = derived.sstClassification || determineSstCategory(derived);
    const totalWorkers = Number(derived.size?.totalTrabajadores) || 0;
    const computedStandards = totalWorkers === 0 ? 7 : classification.standardsCount;
    return {
      ...derived,
      calculatedSstStandards: computedStandards,
      sstClassification: classification
    };
  } catch {
    return char;
  }
}

function hasClientData(draft: CharacterizationDraft | null | undefined): boolean {
  if (!draft?.characterization?.identification) return false;
  const id = draft.characterization.identification;
  return Boolean(
    (id.razonSocial && id.razonSocial.trim().length > 0) ||
    (id.nit && id.nit.trim().length > 0) ||
    (id.representanteLegal && id.representanteLegal.trim().length > 0) ||
    (id.emailContacto && id.emailContacto.trim().length > 0) ||
    (id.actividadEconomicaPrincipal && id.actividadEconomicaPrincipal.trim().length > 0)
  );
}

export function loadDraft(): CharacterizationDraft | null {
  try {
    const raw = localStorage.getItem(KEY);
    const draft = raw ? (JSON.parse(raw) as CharacterizationDraft) : null;
    if (hasClientData(draft) && draft?.characterization) {
      return {
        ...draft,
        characterization: enrichCharacterizationNormative(draft.characterization)
      };
    }
    return draft?.characterization?.identification ? draft : null;
  } catch {
    return null;
  }
}

/**
 * Carga el borrador para el asistente de caracterización SOLO si no corresponde a una empresa
 * que ya fue creada/aprovisionada previamente. Si el borrador era de una empresa anterior ya registrada,
 * lo limpia automáticamente para que la nueva empresa inicie 100% en blanco.
 */
export function loadDraftForNewCompanyWizard(): CharacterizationDraft | null {
  try {
    const draft = loadDraft();
    if (!draft?.characterization?.identification) return null;

    const draftNit = normalizeNitKey(draft.characterization.identification.nit);
    const draftEmail = (draft.characterization.identification.emailContacto || '').trim().toLowerCase();

    const rawProvisioned = localStorage.getItem('agae360_provisioned_users');
    if (rawProvisioned) {
      const accounts = JSON.parse(rawProvisioned);
      if (Array.isArray(accounts)) {
        const alreadyCreated = accounts.some((acc: any) => {
          const accNit = normalizeNitKey(acc?.nit || acc?.usuario);
          const accEmail = (acc?.email || '').trim().toLowerCase();
          if (draftNit && accNit && draftNit === accNit) return true;
          if (draftEmail && accEmail && draftEmail === accEmail) return true;
          return false;
        });
        if (alreadyCreated) {
          clearDraft();
          return null;
        }
      }
    }
    return draft;
  } catch {
    return null;
  }
}

export function saveDraft(draft: Omit<CharacterizationDraft, 'savedAt'>): string | null {
  try {
    const savedAt = new Date().toISOString();
    const previous = loadDraft();
    const enrichedChar = draft.characterization
      ? enrichCharacterizationNormative(draft.characterization)
      : previous?.characterization;
    const nextDraft: CharacterizationDraft = {
      ...previous,
      ...draft,
      characterization: enrichedChar as CompanyCharacterization,
      savedAt
    };
    localStorage.setItem(KEY, JSON.stringify(nextDraft));
    const nitKey = normalizeNitKey(nextDraft.characterization?.identification?.nit);
    if (nitKey && hasClientData(nextDraft)) {
      saveTenantCharacterization(nitKey, nextDraft.characterization);
    }
    return savedAt;
  } catch {
    return null;
  }
}

export function saveTenantCharacterization(nit: string, characterization: CompanyCharacterization): void {
  try {
    const keys = getCandidateNitKeys(nit || characterization?.identification?.nit);
    if (keys.length === 0) return;
    const enriched = enrichCharacterizationNormative(characterization);
    const raw = localStorage.getItem(TENANT_CHARACTERIZATIONS_KEY);
    const map: Record<string, CompanyCharacterization> = raw ? JSON.parse(raw) : {};
    for (const k of keys) {
      map[k] = enriched;
    }
    localStorage.setItem(TENANT_CHARACTERIZATIONS_KEY, JSON.stringify(map));
  } catch {}
}

export function loadTenantCharacterization(nit: string | undefined | null): CompanyCharacterization | null {
  try {
    const keys = getCandidateNitKeys(nit);
    if (keys.length === 0) return null;
    const raw = localStorage.getItem(TENANT_CHARACTERIZATIONS_KEY);
    if (raw) {
      const map: Record<string, CompanyCharacterization> = JSON.parse(raw);
      for (const k of keys) {
        if (map[k]) {
          return enrichCharacterizationNormative(map[k]);
        }
      }
    }
    // Buscar también en la base de datos aislada por tenant
    const tenantDb = loadTenantDatabase(nit);
    if (tenantDb?.characterization?.identification) {
      return enrichCharacterizationNormative(tenantDb.characterization);
    }
    // Fallback solo si el borrador en curso tiene exactamente el mismo NIT
    const draft = loadDraft();
    const draftKeys = getCandidateNitKeys(draft?.characterization?.identification?.nit);
    if (draft?.characterization && draftKeys.some(dk => keys.includes(dk))) {
      return enrichCharacterizationNormative(draft.characterization);
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Guarda o actualiza la base de datos aislada de una empresa específica identificada por su NIT.
 */
export function saveTenantDatabase(
  nit: string | undefined | null,
  partialState: Partial<Omit<TenantDatabaseRecord, 'nitKey' | 'updatedAt'>>
): TenantDatabaseRecord | null {
  try {
    const keys = getCandidateNitKeys(
      nit ||
      partialState.organization?.nit ||
      partialState.characterization?.identification?.nit
    );
    if (keys.length === 0) return null;
    const primaryKey = keys[0];

    const raw = localStorage.getItem(TENANT_DATABASES_KEY);
    const map: Record<string, TenantDatabaseRecord> = raw ? JSON.parse(raw) : {};
    const existing = map[primaryKey] || (keys[1] ? map[keys[1]] : undefined);

    const updatedChar = partialState.characterization
      ? enrichCharacterizationNormative(partialState.characterization)
      : existing?.characterization;

    const record: TenantDatabaseRecord = {
      ...(existing || {}),
      ...partialState,
      characterization: updatedChar,
      nitKey: primaryKey,
      updatedAt: new Date().toISOString()
    };

    for (const k of keys) {
      map[k] = record;
    }

    try {
      localStorage.setItem(TENANT_DATABASES_KEY, JSON.stringify(map));
    } catch {
      // Si se excede la cuota por adjuntos pesados, guardar versión compacta sin Base64 largos
      const compact = JSON.stringify(map).replace(
        /"data:(image|application)\/[^;]+;base64,[A-Za-z0-9+/=]{25000,}"/g,
        '""'
      );
      localStorage.setItem(TENANT_DATABASES_KEY, compact);
    }

    if (updatedChar) {
      saveTenantCharacterization(primaryKey, updatedChar);
    }

    return record;
  } catch {
    return null;
  }
}

/**
 * Carga la base de datos aislada de una empresa específica identificada por su NIT.
 */
export function loadTenantDatabase(nit: string | undefined | null): TenantDatabaseRecord | null {
  try {
    const keys = getCandidateNitKeys(nit);
    if (keys.length === 0) return null;
    const raw = localStorage.getItem(TENANT_DATABASES_KEY);
    if (!raw) return null;
    const map: Record<string, TenantDatabaseRecord> = JSON.parse(raw);
    for (const k of keys) {
      if (map[k]) {
        const rec = map[k];
        if (rec.characterization) {
          rec.characterization = enrichCharacterizationNormative(rec.characterization);
        }
        return rec;
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Guarda la caracterización asociada al NIT de la empresa recién creada y limpia el borrador global
 * para que la creación de una siguiente empresa empiece 100% limpia desde cero.
 */
export function archiveCompletedCompanyDraft(characterization?: CompanyCharacterization | null): void {
  try {
    if (characterization?.identification?.nit) {
      saveTenantCharacterization(characterization.identification.nit, characterization);
    }
    localStorage.removeItem(KEY);
    localStorage.removeItem(PERSISTENT_CLIENT_KEY);
  } catch {}
}

export function clearDraft() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(PERSISTENT_CLIENT_KEY);
  } catch {}
}

/**
 * Elimina de localStorage la base de datos y caracterización de una empresa por su NIT.
 */
export function deleteTenantDatabase(nit: string | undefined | null): void {
  if (typeof window === 'undefined') return;
  try {
    const keys = getCandidateNitKeys(nit);
    if (keys.length === 0) return;

    const rawDb = localStorage.getItem(TENANT_DATABASES_KEY);
    if (rawDb) {
      const mapDb = JSON.parse(rawDb);
      keys.forEach(k => delete mapDb[k]);
      localStorage.setItem(TENANT_DATABASES_KEY, JSON.stringify(mapDb));
    }

    const rawChar = localStorage.getItem(TENANT_CHARACTERIZATIONS_KEY);
    if (rawChar) {
      const mapChar = JSON.parse(rawChar);
      keys.forEach(k => delete mapChar[k]);
      localStorage.setItem(TENANT_CHARACTERIZATIONS_KEY, JSON.stringify(mapChar));
    }
  } catch {}
}

/**
 * Lista todas las bases de datos por NIT almacenadas localmente en el navegador.
 */
export function listAllLocalTenantDatabases(): Record<string, TenantDatabaseRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const rawDb = localStorage.getItem(TENANT_DATABASES_KEY);
    return rawDb ? JSON.parse(rawDb) : {};
  } catch {
    return {};
  }
}

export const formatSavedAt = (iso: string) =>
  new Date(iso).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
