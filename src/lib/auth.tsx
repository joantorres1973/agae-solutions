'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AUTH_EXPIRED_EVENT,
  authHeaders,
  clearAuthToken,
  getAdminToken,
  getAuthToken,
  setAuthToken
} from './auth-token';

/**
 * Sesión del Portal Clientes (AGAE Integral 360+).
 * La validación real ocurre en public/api/auth.php (DonWeb).
 */

export interface UserModulePermissions {
  mode: 'INHERIT' | 'CUSTOM';
  systems: string[];
  sidebar: string[];
  sstTools?: string[] | null;
}

export interface PortalUser {
  usuario: string;
  email?: string;
  nombre: string;
  empresa: string;
  cargo: string;
  rol: 'cliente' | 'demo';
  nit?: string;
  modulosPermitidos?: UserModulePermissions | null;
}

export interface ProvisionedAccount {
  usuario: string;
  email?: string;
  clave: string;
  nombre: string;
  empresa: string;
  cargo: string;
  rol: 'cliente' | 'demo';
  nit?: string;
  creado?: string;
  activo?: boolean;
  motivoBloqueo?: string;
}

type AuthStatus = 'checking' | 'anon' | 'authed';

/** Acciones que el usuario demo puede realizar (0 = estrictamente solo lectura / solo mirar). */
export const DEMO_ACTION_LIMIT = 0;
/** Secciones restringidas para el usuario demo (la configuración y parametrización empresarial están reservadas para clientes). */
export const DEMO_LOCKED_TABS: string[] = ['configuracion'];
export const DEMO_CREDENTIALS = { usuario: '', clave: '' };

const API = '/api/auth.php';
const DEV_SESSION_KEY = 'agae360-dev-session';
const PROVISIONED_KEY = 'agae360_provisioned_users';
const CLEAN_DB_EPOCH_KEY = 'agae_clean_db_epoch_2026_10_30_v6_zero';
const SERVER_RESET_EPOCH_KEY = 'agae_server_reset_epoch';

/**
 * Normaliza un NIT colombiano extrayendo los dígitos base sin dígito de verificación (-X)
 * Ej: "901.695.240-1" -> "901695240"
 */
export function normalizeNitBase(nitRaw?: string): string {
  if (!nitRaw) return '';
  const trimmed = nitRaw.trim();
  // Un correo electrónico nunca es un NIT (evita que jtorrs22@gmail.com se convierta en NIT "22")
  if (trimmed.includes('@')) return '';
  const beforeHyphen = trimmed.split('-')[0] || trimmed;
  const digits = beforeHyphen.replace(/[^0-9]/g, '');
  return digits.length > 9 ? digits.substring(0, 9) : digits;
}

/**
 * Verifica si un identificador ingresado (usuario, correo o NIT) coincide con una cuenta aprovisionada
 */
export function matchesProvisionedAccount(account: ProvisionedAccount, identifier?: string): boolean {
  if (!identifier) return false;
  const id = identifier.trim().toLowerCase();
  if (!id) return false;

  const accUser = (account.usuario || '').trim().toLowerCase();
  const accEmail = (account.email || '').trim().toLowerCase();
  const accNitBase = normalizeNitBase(account.nit || accUser.replace(/^admin\./, ''));
  const idNitBase = normalizeNitBase(id.replace(/^admin\./, ''));

  if (accUser && accUser === id) return true;
  if (accEmail && accEmail === id) return true;
  if (accNitBase && idNitBase && accNitBase === idNitBase && (id.startsWith('admin.') || /^\d+$/.test(id.replace(/[.-]/g, '')))) {
    return true;
  }
  return false;
}

/**
 * Purga total del almacenamiento local de empresas (dejando intacta la sesión de Super-Admin si existe).
 */
export function purgeAllBrowserCompanyData(preserveEpochMarker = true): void {
  if (typeof window === 'undefined') return;
  try {
    const adminToken = sessionStorage.getItem('agae_superadmin_token') || localStorage.getItem('agae_superadmin_token');
    const serverEpoch = localStorage.getItem(SERVER_RESET_EPOCH_KEY);

    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('agae') || k.startsWith('AGAE'))) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));

    const sessionKeysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && (k.startsWith('agae') || k.startsWith('AGAE'))) {
        sessionKeysToRemove.push(k);
      }
    }
    sessionKeysToRemove.forEach(k => sessionStorage.removeItem(k));

    if (adminToken) {
      sessionStorage.setItem('agae_superadmin_token', adminToken);
      localStorage.setItem('agae_superadmin_token', adminToken);
    }
    if (serverEpoch) {
      localStorage.setItem(SERVER_RESET_EPOCH_KEY, serverEpoch);
    }
    localStorage.setItem('agae_is_clean_client_env', 'true');
    if (preserveEpochMarker) {
      localStorage.setItem(CLEAN_DB_EPOCH_KEY, 'done');
    }
  } catch {
    // ignore
  }
}

/**
 * Purga automática única de todas las empresas y pruebas anteriores para iniciar en cero listo para la primera caracterización.
 */
export function ensureCleanDatabaseEpoch(): void {
  if (typeof window === 'undefined') return;
  try {
    if (localStorage.getItem(CLEAN_DB_EPOCH_KEY) === 'done') return;
    purgeAllBrowserCompanyData(true);
  } catch {
    // ignore
  }
}

if (typeof window !== 'undefined') {
  ensureCleanDatabaseEpoch();
}

/**
 * Genera una huella hash determinista (FNV-1a 64-bit hex) para evitar guardar o comparar
 * contraseñas en texto plano en localStorage o en el bundle compilado.
 */
function hashLocalSecret(secret: string): string {
  if (secret.startsWith('h1$')) return secret;
  const input = `agae360_salt_v1:${secret.trim()}`;
  let h1 = 0x811c9dc5;
  let h2 = 0xcbf29ce4;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch * 31;
    h2 = Math.imul(h2, 0x01000193);
  }
  return `h1$${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function verifyLocalSecret(plainInput: string, storedSecret: string): boolean {
  if (!storedSecret) return false;
  if (storedSecret.startsWith('h1$')) {
    return hashLocalSecret(plainInput) === storedSecret;
  }
  return storedSecret === plainInput.trim();
}

// El token de sesión se gestiona en ./auth-token (re-exportado aquí por compatibilidad)
export { getAuthToken };

export function getProvisionedAccounts(): ProvisionedAccount[] {
  if (typeof window === 'undefined') return [];
  ensureCleanDatabaseEpoch();
  try {
    const raw = localStorage.getItem(PROVISIONED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Verifica localmente si el correo ya está siendo utilizado por otra empresa / otro NIT
 */
export function checkLocalEmailConflict(emailRaw?: string, nitRaw?: string, companyNameRaw?: string): string | null {
  if (typeof window === 'undefined') return null;
  const email = (emailRaw || '').trim().toLowerCase();
  if (!email || !email.includes('@')) return null;

  const nitBase = normalizeNitBase(nitRaw);
  const companyClean = (companyNameRaw || '').trim().toLowerCase();
  const accounts = getProvisionedAccounts();

  for (const acc of accounts) {
    const accEmail = (acc.email || '').trim().toLowerCase();
    if (!accEmail || accEmail !== email) continue;

    const accNitBase = normalizeNitBase(acc.nit || acc.usuario.replace(/^admin\./, ''));
    const accEmpresa = (acc.empresa || 'otra empresa').trim();
    const accEmpresaClean = accEmpresa.toLowerCase();

    if (nitBase && accNitBase && nitBase !== accNitBase) {
      return `Correo utilizado por otro usuario: El correo ${email} ya se encuentra registrado para la empresa "${accEmpresa}" (NIT ${accNitBase}). No se pueden caracterizar dos empresas con el mismo correo.`;
    }

    if (
      !nitBase ||
      (companyClean &&
        companyClean !== 'mi empresa' &&
        accEmpresaClean &&
        accEmpresaClean !== 'empresa cliente' &&
        accEmpresaClean !== 'mi empresa' &&
        companyClean !== accEmpresaClean &&
        nitBase !== accNitBase)
    ) {
      return `Correo utilizado por otro usuario: El correo ${email} ya está registrado por otro usuario (${accEmpresa}). Por favor utiliza un correo electrónico diferente.`;
    }
  }

  return null;
}

export async function syncServerDeletionsAndBlocks(): Promise<{
  deletedNits: string[];
  deletedEmails: string[];
  blockedMap: Record<string, string>;
}> {
  const result = {
    deletedNits: [] as string[],
    deletedEmails: [] as string[],
    blockedMap: {} as Record<string, string>
  };
  if (typeof window === 'undefined') return result;

  try {
    const sysRes = await fetch('/api/admin-master.php?accion=estado_sistema', { cache: 'no-store' });
    if (sysRes && sysRes.headers.get('content-type')?.includes('application/json')) {
      const sysJson = await sysRes.json();
      if (sysJson?.ok) {
        if (sysJson.systemResetEpoch) {
          const currentEpoch = localStorage.getItem(SERVER_RESET_EPOCH_KEY);
          if (currentEpoch !== String(sysJson.systemResetEpoch)) {
            purgeAllBrowserCompanyData(true);
            localStorage.setItem(SERVER_RESET_EPOCH_KEY, String(sysJson.systemResetEpoch));
            return result;
          }
        }

        if (Array.isArray(sysJson.cuentasEliminadas)) {
          result.deletedNits = sysJson.cuentasEliminadas.map((n: any) => String(n));
          result.deletedNits.forEach(nit => deleteProvisionedAccount(nit));
        }

        if (Array.isArray(sysJson.correosEliminados)) {
          result.deletedEmails = sysJson.correosEliminados.map((e: any) => String(e).toLowerCase());
          const localAccs = getProvisionedAccounts();
          result.deletedEmails.forEach(em => {
            const match = localAccs.find(a => (a.email || '').trim().toLowerCase() === em);
            if (match) {
              const matchNit = normalizeNitBase(match.nit || match.usuario.replace(/^admin\./, ''));
              if (!matchNit || result.deletedNits.includes(matchNit)) {
                deleteProvisionedAccount(em);
              }
            }
          });
        }

        if (sysJson.empresasBloqueadas && typeof sysJson.empresasBloqueadas === 'object') {
          result.blockedMap = sysJson.empresasBloqueadas;
        }

        const currentAccounts = getProvisionedAccounts();
        if (currentAccounts.length > 0) {
          const updated = currentAccounts.map(acc => {
            const aNit = normalizeNitBase(acc.nit || acc.usuario.replace(/^admin\./, ''));
            if (aNit && result.blockedMap[aNit] !== undefined) {
              return {
                ...acc,
                activo: false,
                motivoBloqueo: String(result.blockedMap[aNit])
              };
            }
            return acc;
          });
          localStorage.setItem(PROVISIONED_KEY, JSON.stringify(updated));
        }
      }
    }
  } catch {
    // Modo local sin PHP
  }
  return result;
}

/**
 * Verifica tanto en memoria local como en el servidor si el correo está disponible para caracterizar/registrar la empresa
 */
export async function verifyAccountAvailability(
  emailRaw?: string,
  nitRaw?: string,
  companyNameRaw?: string
): Promise<{ available: boolean; error?: string }> {
  const email = (emailRaw || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return { available: true };
  }

  // Sincronizar primero cualquier eliminación desde el servidor para no retener correos ya borrados
  await syncServerDeletionsAndBlocks();

  try {
    const res = await fetch(`${API}?accion=validar_disponibilidad`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        nit: normalizeNitBase(nitRaw),
        empresa: (companyNameRaw || '').trim()
      })
    });
    if (res.status === 409) {
      const data = await res.json().catch(() => null);
      return {
        available: false,
        error:
          data?.error ||
          `Correo utilizado por otro usuario: El correo ${email} ya está registrado para otra empresa. Por favor ingresa un correo diferente.`
      };
    }
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data?.disponible === true) {
        return { available: true };
      }
    }
  } catch {
    // Modo local sin PHP: usar validación local
    const localConflict = checkLocalEmailConflict(email, nitRaw, companyNameRaw);
    if (localConflict) {
      return { available: false, error: localConflict };
    }
  }

  const localConflictFallback = checkLocalEmailConflict(email, nitRaw, companyNameRaw);
  if (localConflictFallback) {
    return { available: false, error: localConflictFallback };
  }

  return { available: true };
}

export function saveProvisionedAccount(account: ProvisionedAccount): void {
  if (typeof window === 'undefined') return;
  ensureCleanDatabaseEpoch();
  try {
    const rawPassword = account.clave?.trim() || '';
    const existingList = getProvisionedAccounts();
    const nitBase = normalizeNitBase(account.nit || account.usuario.replace(/^admin\./, ''));
    const existingMatch = existingList.find(a => {
      const aNit = normalizeNitBase(a.nit || a.usuario.replace(/^admin\./, ''));
      if (nitBase && aNit) return nitBase === aNit;
      return matchesProvisionedAccount(a, account.usuario);
    });

    const canonicalUser = account.usuario.trim().toLowerCase().startsWith('admin.') && nitBase
      ? `admin.${nitBase}`
      : account.usuario.trim().toLowerCase();

    const normalized: ProvisionedAccount = {
      ...existingMatch,
      ...account,
      usuario: canonicalUser,
      email: (account.email || existingMatch?.email || '').trim().toLowerCase(),
      nit: nitBase || account.nit || existingMatch?.nit || '',
      clave: hashLocalSecret(rawPassword),
      creado: account.creado || existingMatch?.creado || new Date().toISOString()
    };

    const current = existingList.filter(a => {
      const aNit = normalizeNitBase(a.nit || a.usuario.replace(/^admin\./, ''));
      if (nitBase && aNit) return nitBase !== aNit;
      return !matchesProvisionedAccount(a, normalized.usuario);
    });
    current.unshift(normalized);
    localStorage.setItem(PROVISIONED_KEY, JSON.stringify(current.slice(0, 30)));

    // Registrar también en el servidor PHP con PBKDF2-SHA256 para acceso multi-dispositivo
    if (rawPassword && !rawPassword.startsWith('h1$')) {
      const adminToken = getAdminToken();
      fetch(`${API}?accion=registrar_cliente`, {
        method: 'POST',
        // Modificar una cuenta existente exige la sesión de esa empresa o el token de Super-Admin
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
          ...(adminToken ? { 'X-Admin-Token': adminToken } : {})
        },
        body: JSON.stringify({
          usuario: normalized.usuario,
          email: normalized.email || '',
          clave: rawPassword,
          nombre: normalized.nombre,
          empresa: normalized.empresa,
          cargo: normalized.cargo,
          nit: normalized.nit || '',
          rol: normalized.rol
        })
      })
        .then(async res => {
          if (!res.ok) {
            const data = await res.json().catch(() => null);
            console.warn('[AGAE] El servidor no aceptó el registro de la cuenta:', data?.error || res.status);
          }
        })
        .catch(() => {
          // Modo local sin PHP
        });
    }
  } catch {}
}

export function deleteProvisionedAccount(usuarioOrNitOrEmail: string): void {
  if (typeof window === 'undefined') return;
  try {
    const target = (usuarioOrNitOrEmail || '').trim().toLowerCase();
    if (!target) return;
    const targetNit = normalizeNitBase(target.replace(/^admin\./, ''));

    const current = getProvisionedAccounts().filter(a => {
      if (matchesProvisionedAccount(a, target)) return false;
      const aNit = normalizeNitBase(a.nit || a.usuario.replace(/^admin\./, ''));
      if (targetNit && aNit && targetNit === aNit) return false;
      if (a.email && a.email.trim().toLowerCase() === target) return false;
      return true;
    });
    localStorage.setItem(PROVISIONED_KEY, JSON.stringify(current));

    // Limpiar también borradores de caracterización si correspondían a este NIT o correo
    for (const draftKey of ['agae-caracterizacion-borrador-v1', 'agae_saved_client_characterization_v1']) {
      const rawDraft = localStorage.getItem(draftKey);
      if (rawDraft) {
        try {
          const parsed = JSON.parse(rawDraft);
          const dNit = normalizeNitBase(parsed?.characterization?.identification?.nit || parsed?.identification?.nit || '');
          const dEmail = (parsed?.characterization?.identification?.emailContacto || parsed?.identification?.emailContacto || '').trim().toLowerCase();
          if ((targetNit && dNit === targetNit) || (target.includes('@') && dEmail === target)) {
            localStorage.removeItem(draftKey);
          }
        } catch {}
      }
    }

    // Limpiar base de datos local por NIT
    if (targetNit) {
      for (const dbKey of ['agae_tenant_databases_v1', 'agae_tenant_characterizations_v1']) {
        const rawMap = localStorage.getItem(dbKey);
        if (rawMap) {
          try {
            const map = JSON.parse(rawMap);
            if (map && typeof map === 'object') {
              delete map[targetNit];
              localStorage.setItem(dbKey, JSON.stringify(map));
            }
          } catch {}
        }
      }
    }

    // Si la sesión activa era de esta cuenta eliminada, cerrarla
    const rawSession = sessionStorage.getItem(DEV_SESSION_KEY) || localStorage.getItem(DEV_SESSION_KEY);
    if (rawSession) {
      try {
        const sess = JSON.parse(rawSession);
        const sNit = normalizeNitBase(sess?.nit || sess?.usuario?.replace(/^admin\./, '') || '');
        const sEmail = (sess?.email || '').trim().toLowerCase();
        if ((targetNit && sNit === targetNit) || sEmail === target || sess?.usuario?.toLowerCase() === target) {
          sessionStorage.removeItem(DEV_SESSION_KEY);
          localStorage.removeItem(DEV_SESSION_KEY);
          clearAuthToken();
        }
      } catch {}
    }
  } catch {}
}

export interface BlockedAccountInfo {
  empresa: string;
  motivo: string;
  usuario?: string;
  nit?: string;
}

interface AuthContextType {
  status: AuthStatus;
  user: PortalUser | null;
  isDemo: boolean;
  login: (usuario: string, clave: string) => Promise<void>;
  directLogin: (user: PortalUser) => void;
  updateUser: (updates: Partial<PortalUser>) => void;
  logout: () => Promise<void>;
  demoActionsLeft: number;
  /** Returns false (and opens the upsell) when the demo has no actions left. */
  consumeDemoAction: () => boolean;
  isTabLocked: (tab: string) => boolean;
  upsellReason: string | null;
  openUpsell: (reason: string) => void;
  closeUpsell: () => void;
  blockedAccountInfo: BlockedAccountInfo | null;
  clearBlockedAccountInfo: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const isJson = (res: Response) => res.headers.get('content-type')?.includes('application/json');

export const clientLogin = (usuario: string, clave: string): PortalUser => {
  ensureCleanDatabaseEpoch();
  const u = usuario.trim().toLowerCase();
  const c = clave.trim();

  if (!u || !c) {
    throw new Error('Por favor ingresa tu usuario y contraseña.');
  }

  // 1. Cuentas aprovisionadas registradas en el navegador (caracterización / compras)
  const provisioned = getProvisionedAccounts();
  const matchedAccount = provisioned.find(a => matchesProvisionedAccount(a, u));
  if (matchedAccount) {
    if (matchedAccount.activo === false) {
      throw new Error(
        `Tu empresa se encuentra bloqueada por Administración AGAE SOLUTIONS.${
          matchedAccount.motivoBloqueo ? ` Motivo: ${matchedAccount.motivoBloqueo}` : ' Comunícate con soporte para reactivar tu servicio.'
        }`
      );
    }
    if (verifyLocalSecret(c, matchedAccount.clave)) {
      return {
        usuario: matchedAccount.usuario,
        email: matchedAccount.email,
        nombre: matchedAccount.nombre,
        empresa: matchedAccount.empresa,
        cargo: matchedAccount.cargo || 'Gerente General / Administrador',
        rol: matchedAccount.rol || 'cliente',
        nit: matchedAccount.nit
      };
    } else {
      throw new Error('Usuario o contraseña incorrectos.');
    }
  }

  // 2. Cuentas de colaboradores creadas en agae_system_users_v2
  if (typeof window !== 'undefined') {
    try {
      const sysStr = localStorage.getItem('agae_system_users_v2');
      if (sysStr) {
        const sysList = JSON.parse(sysStr);
        if (Array.isArray(sysList)) {
          const foundSysUser = sysList.find(
            (usr: any) =>
              usr.username?.toLowerCase() === u ||
              usr.email?.toLowerCase() === u
          );
          if (foundSysUser) {
            if (foundSysUser.temporaryPassword && verifyLocalSecret(c, foundSysUser.temporaryPassword)) {
              return {
                usuario: foundSysUser.username,
                email: foundSysUser.email,
                nombre: foundSysUser.name,
                empresa: foundSysUser.companyName || 'Empresa Cliente',
                cargo: foundSysUser.jobTitle || foundSysUser.role || 'Colaborador',
                rol: 'cliente'
              };
            } else {
              throw new Error('Usuario o contraseña incorrectos.');
            }
          }
        }
      }
    } catch (e: any) {
      if (e?.message === 'Usuario o contraseña incorrectos.') throw e;
    }
  }

  // 3. Ninguna coincidencia legítima -> Bloquear acceso
  throw new Error(
    'Usuario o contraseña incorrectos. Verifica el usuario y la contraseña enviados a tu correo electrónico.'
  );
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('checking');
  const [user, setUser] = useState<PortalUser | null>(null);
  const [demoActionsUsed, setDemoActionsUsed] = useState(0);
  const [upsellReason, setUpsellReason] = useState<string | null>(null);
  const [blockedAccountInfo, setBlockedAccountInfo] = useState<BlockedAccountInfo | null>(null);
  const usedRef = useRef(0);

  const startSession = useCallback((u: PortalUser | null) => {
    usedRef.current = 0;
    setDemoActionsUsed(0);
    setUser(u);
    setStatus(u ? 'authed' : 'anon');
  }, []);

  // Restore an existing session and sync server reset epoch / deletions / blocks.
  useEffect(() => {
    ensureCleanDatabaseEpoch();
    let cancelled = false;
    (async () => {
      const syncState = await syncServerDeletionsAndBlocks();

      let savedLocal: PortalUser | null = null;
      try {
        savedLocal = JSON.parse(
          sessionStorage.getItem(DEV_SESSION_KEY) ||
            localStorage.getItem(DEV_SESSION_KEY) ||
            'null'
        );
      } catch {}

      const queryUser = savedLocal?.usuario || '';
      const queryNit = normalizeNitBase(savedLocal?.nit || queryUser.replace(/^admin\./, ''));

      if (queryNit && syncState.deletedNits.includes(queryNit)) {
        deleteProvisionedAccount(queryNit);
        if (!cancelled) startSession(null);
        return;
      }

      if (queryNit && syncState.blockedMap[queryNit] !== undefined) {
        if (!cancelled) {
          setBlockedAccountInfo({
            empresa: savedLocal?.empresa || `Empresa NIT ${queryNit}`,
            motivo: syncState.blockedMap[queryNit] || 'Suspensión administrativa del servicio.',
            usuario: queryUser,
            nit: queryNit
          });
          startSession(savedLocal);
        }
        return;
      }

      try {
        const qs = queryUser
          ? `&usuario=${encodeURIComponent(queryUser)}&nit=${encodeURIComponent(queryNit)}`
          : '';
        const res = await fetch(`${API}?accion=sesion${qs}`, { cache: 'no-store', headers: authHeaders() });
        if (isJson(res)) {
          const json = await res.json();
          if (res.status === 410 || json.eliminada) {
            if (queryNit) deleteProvisionedAccount(queryNit);
            if (queryUser) deleteProvisionedAccount(queryUser);
            if (!cancelled) startSession(null);
            return;
          }
          if (res.status === 403 || json.bloqueada) {
            if (!cancelled) {
              setBlockedAccountInfo({
                empresa: json.empresa || savedLocal?.empresa || 'Tu Empresa',
                motivo: json.motivoBloqueo || 'Suspensión administrativa del servicio.',
                usuario: queryUser,
                nit: queryNit
              });
              startSession(savedLocal);
            }
            return;
          }
          if (json.ok && json.usuario) {
            if (json.token) setAuthToken(json.token);
            let uData: PortalUser = json.usuario;
            const provisioned = getProvisionedAccounts();
            const matched = provisioned.find(a => matchesProvisionedAccount(a, uData.usuario));
            if (matched) {
              uData = {
                ...uData,
                email: matched.email || uData.email,
                empresa: matched.empresa || uData.empresa,
                nit: uData.nit || matched.nit,
                nombre: matched.nombre || uData.nombre
              };
            } else if (uData.usuario.startsWith('admin.')) {
              const nitExtracted = normalizeNitBase(uData.usuario.replace('admin.', ''));
              if (!uData.nit) uData.nit = nitExtracted;
            }

            if (!cancelled) {
              setBlockedAccountInfo(null);
              startSession(uData);
            }
            return;
          }
          // El servidor respondió que NO hay sesión válida (token vencido o inexistente): pedir login.
          // Antes se continuaba con la sesión guardada en el navegador y los guardados fallaban en silencio.
          if (json.authenticated === false && savedLocal && savedLocal.rol !== 'demo') {
            try {
              sessionStorage.removeItem(DEV_SESSION_KEY);
              localStorage.removeItem(DEV_SESSION_KEY);
            } catch {}
            clearAuthToken();
            if (!cancelled) startSession(null);
            return;
          }
        }
      } catch {}

      if (savedLocal) {
        const localAccounts = getProvisionedAccounts();
        const matchedLocal = localAccounts.find(a => matchesProvisionedAccount(a, savedLocal?.usuario));
        if (matchedLocal && matchedLocal.activo === false) {
          if (!cancelled) {
            setBlockedAccountInfo({
              empresa: matchedLocal.empresa || savedLocal.empresa,
              motivo: matchedLocal.motivoBloqueo || 'Suspensión administrativa del servicio.',
              usuario: matchedLocal.usuario,
              nit: matchedLocal.nit
            });
          }
        }
      }

      if (!cancelled) startSession(savedLocal);
    })();
    return () => {
      cancelled = true;
    };
  }, [startSession]);

  // Verificación continua en tiempo real mientras la empresa usa la aplicación (detecta bloqueos o eliminaciones al instante)
  useEffect(() => {
    if (!user || user.rol === 'demo') return;
    let active = true;

    const verifyLiveStatus = async () => {
      const uNit = normalizeNitBase(user.nit || user.usuario.replace(/^admin\./, ''));
      const syncState = await syncServerDeletionsAndBlocks();
      if (!active) return;

      if (uNit && syncState.deletedNits.includes(uNit)) {
        deleteProvisionedAccount(uNit);
        deleteProvisionedAccount(user.usuario);
        setBlockedAccountInfo(null);
        startSession(null);
        return;
      }

      if (uNit && syncState.blockedMap[uNit] !== undefined) {
        setBlockedAccountInfo({
          empresa: user.empresa,
          motivo: syncState.blockedMap[uNit] || 'Suspensión administrativa del servicio.',
          usuario: user.usuario,
          nit: uNit
        });
        return;
      }

      try {
        const res = await fetch(
          `${API}?accion=sesion&usuario=${encodeURIComponent(user.usuario)}&nit=${encodeURIComponent(uNit)}`,
          { cache: 'no-store', headers: authHeaders() }
        );
        if (!active || !isJson(res)) return;
        const json = await res.json();
        if (res.status === 410 || json.eliminada) {
          if (uNit) deleteProvisionedAccount(uNit);
          deleteProvisionedAccount(user.usuario);
          setBlockedAccountInfo(null);
          startSession(null);
          return;
        }
        if (res.status === 403 || json.bloqueada) {
          setBlockedAccountInfo({
            empresa: json.empresa || user.empresa,
            motivo: json.motivoBloqueo || 'Suspensión administrativa del servicio.',
            usuario: user.usuario,
            nit: uNit
          });
          return;
        }
        if (json.ok) {
          setBlockedAccountInfo(null);
          if (json.token) setAuthToken(json.token); // sesión deslizante
        } else if (json.authenticated === false && getAuthToken()) {
          // Había token pero el servidor ya no lo acepta (vencido / revocado)
          window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
        }
      } catch {
        // Fallback localStorage
        const localAccounts = getProvisionedAccounts();
        const matched = localAccounts.find(a => matchesProvisionedAccount(a, user.usuario));
        if (matched && matched.activo === false) {
          setBlockedAccountInfo({
            empresa: matched.empresa || user.empresa,
            motivo: matched.motivoBloqueo || 'Suspensión administrativa del servicio.',
            usuario: matched.usuario,
            nit: matched.nit
          });
        }
      }
    };

    const interval = setInterval(verifyLiveStatus, 7000);
    // (la renovación del token también ocurre aquí: cada verificación exitosa devuelve uno nuevo)
    const onFocus = () => verifyLiveStatus();
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [user, startSession]);

  // La API respondió 401: la sesión ya no es válida. Cerrar sesión con aviso (una sola vez), en lugar de
  // dejar al usuario trabajando mientras sus cambios no se guardan en el servidor.
  const authExpiredHandledRef = useRef(false);
  useEffect(() => {
    if (!user || user.rol === 'demo') {
      authExpiredHandledRef.current = false;
      return;
    }
    const onExpired = () => {
      if (authExpiredHandledRef.current) return;
      authExpiredHandledRef.current = true;
      try {
        sessionStorage.removeItem(DEV_SESSION_KEY);
        localStorage.removeItem(DEV_SESSION_KEY);
      } catch {}
      clearAuthToken();
      startSession(null);
      setTimeout(() => {
        window.alert('Tu sesión expiró o ya no es válida. Inicia sesión nuevamente para seguir guardando tus cambios.');
      }, 50);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, [user, startSession]);

  const directLogin = useCallback(
    (newUser: PortalUser) => {
      try {
        sessionStorage.setItem(DEV_SESSION_KEY, JSON.stringify(newUser));
        localStorage.setItem(DEV_SESSION_KEY, JSON.stringify(newUser));
      } catch {}
      startSession(newUser);
    },
    [startSession]
  );

  const updateUser = useCallback((updates: Partial<PortalUser>) => {
    setUser(prev => {
      if (!prev) return null;
      const next: PortalUser = { ...prev, ...updates };
      try {
        sessionStorage.setItem(DEV_SESSION_KEY, JSON.stringify(next));
        localStorage.setItem(DEV_SESSION_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const login = useCallback(
    async (usuario: string, clave: string) => {
      ensureCleanDatabaseEpoch();
      const u = usuario.trim().toLowerCase();
      const c = clave.trim();
      let serverResponded = false;
      let serverOk = false;
      let serverBlocked = false;
      let serverDeleted = false;
      let serverBlockedReason = '';
      let serverBlockedCompany = '';
      let serverUser: PortalUser | null = null;
      let serverError = '';

      await syncServerDeletionsAndBlocks();

      try {
        const res = await fetch(`${API}?accion=ingresar`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usuario: u, clave: c })
        });
        if (res && isJson(res)) {
          serverResponded = true;
          const json = await res.json();
          if (json.ok && json.usuario) {
            serverOk = true;
            serverUser = json.usuario;
            setBlockedAccountInfo(null);
            if (json.token) setAuthToken(json.token);
          } else {
            if (res.status === 410 || json.eliminada) {
              serverDeleted = true;
            }
            if (res.status === 403 || json.bloqueada) {
              serverBlocked = true;
              serverBlockedReason = json.motivoBloqueo || 'Suspensión administrativa del servicio.';
              serverBlockedCompany = json.empresa || 'Tu Empresa';
            }
            serverError = json.error || 'Usuario o contraseña incorrectos.';
          }
        }
      } catch {
        serverResponded = false;
      }

      if (serverDeleted) {
        deleteProvisionedAccount(u);
        throw new Error(serverError || 'Esta cuenta empresarial fue eliminada del sistema.');
      }

      if (serverBlocked) {
        setBlockedAccountInfo({
          empresa: serverBlockedCompany,
          motivo: serverBlockedReason,
          usuario: u
        });
        throw new Error(serverError || `Acceso suspendido por Administración AGAE SOLUTIONS. Motivo: ${serverBlockedReason}`);
      }

      if (serverResponded && (!serverOk || !serverUser)) {
        // SEGURIDAD: el servidor es la única autoridad. Antes, si la clave coincidía con la copia guardada
        // en ESTE navegador se entraba igual y se "sincronizaba" esa clave al servidor.
        throw new Error(serverError || 'Usuario o contraseña incorrectos.');
      }

      if (serverOk && serverUser) {
        let uData: PortalUser = serverUser;
        const provisioned = getProvisionedAccounts();
        const matched = provisioned.find(a => matchesProvisionedAccount(a, u) || matchesProvisionedAccount(a, uData.usuario));
        if (matched) {
          uData = {
            ...uData,
            email: matched.email || uData.email,
            empresa: matched.empresa || uData.empresa,
            nit: uData.nit || matched.nit,
            nombre: matched.nombre || uData.nombre
          };
        } else if (uData.usuario.startsWith('admin.')) {
          const nitExtracted = normalizeNitBase(uData.usuario.replace('admin.', ''));
          if (!uData.nit) uData.nit = nitExtracted;
        }
        try {
          // Sincronizar también en la memoria local del navegador la cuenta autenticada en el servidor
          const currentList = getProvisionedAccounts().filter(
            a => !matchesProvisionedAccount(a, uData.usuario) && !(uData.email && matchesProvisionedAccount(a, uData.email))
          );
          currentList.unshift({
            usuario: uData.usuario,
            email: uData.email || '',
            clave: hashLocalSecret(c),
            nombre: uData.nombre,
            empresa: uData.empresa,
            cargo: uData.cargo || 'Gerente General / Administrador',
            rol: uData.rol || 'cliente',
            nit: uData.nit || ''
          });
          localStorage.setItem(PROVISIONED_KEY, JSON.stringify(currentList.slice(0, 30)));
          sessionStorage.setItem(DEV_SESSION_KEY, JSON.stringify(uData));
          localStorage.setItem(DEV_SESSION_KEY, JSON.stringify(uData));
        } catch {}
        startSession(uData);
        return;
      }

      const clientUser = clientLogin(u, c);
      try {
        sessionStorage.setItem(DEV_SESSION_KEY, JSON.stringify(clientUser));
        localStorage.setItem(DEV_SESSION_KEY, JSON.stringify(clientUser));
      } catch {}
      startSession(clientUser);
    },
    [startSession]
  );

  const logout = useCallback(async () => {
    try {
      await fetch(`${API}?accion=salir`, { method: 'POST' });
    } catch {}
    try {
      sessionStorage.removeItem(DEV_SESSION_KEY);
      localStorage.removeItem(DEV_SESSION_KEY);
    } catch {}
    clearAuthToken();
    setUpsellReason(null);
    setBlockedAccountInfo(null);
    startSession(null);
  }, [startSession]);

  const isDemo = user?.rol === 'demo';

  const consumeDemoAction = useCallback(() => {
    if (!isDemo) return true;
    setUpsellReason(
      'El usuario de Demostración es de solo lectura. No está permitido realizar cambios, crear registros ni editar datos.'
    );
    return false;
  }, [isDemo]);

  const isTabLocked = useCallback((tab: string) => isDemo && DEMO_LOCKED_TABS.includes(tab), [isDemo]);

  const value = useMemo<AuthContextType>(
    () => ({
      status,
      user,
      isDemo,
      login,
      directLogin,
      updateUser,
      logout,
      demoActionsLeft: Math.max(0, DEMO_ACTION_LIMIT - demoActionsUsed),
      consumeDemoAction,
      isTabLocked,
      upsellReason,
      openUpsell: setUpsellReason,
      closeUpsell: () => setUpsellReason(null),
      blockedAccountInfo,
      clearBlockedAccountInfo: () => setBlockedAccountInfo(null)
    }),
    [
      status,
      user,
      isDemo,
      login,
      directLogin,
      updateUser,
      logout,
      demoActionsUsed,
      consumeDemoAction,
      isTabLocked,
      upsellReason,
      blockedAccountInfo
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
