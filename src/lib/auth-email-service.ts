// src/lib/auth-email-service.ts
/**
 * Servicio de Envío de Enlaces de Activación y Gestión de Contraseñas
 * AGAE SOLUTIONS • Portal Integral 360+
 */

import {
  getProvisionedAccounts,
  saveProvisionedAccount,
  matchesProvisionedAccount,
  normalizeNitBase
} from '@/lib/auth';
import { authHeaders, getAdminToken } from '@/lib/auth-token';
import { loadDraft } from '@/lib/characterization-draft';

const SYSTEM_USERS_KEY = 'agae_system_users_v2';
const API_URL = '/api/auth-email.php';

export interface SendCredentialsParams {
  email?: string;
  toEmail?: string;
  name?: string;
  recipientName?: string;
  username: string;
  password?: string;
  temporaryPassword?: string;
  companyName: string;
  nit?: string;
  jobTitle?: string;
  role?: string;
  modules?: any[];
}

export interface PasswordRecoveryResult {
  success: boolean;
  message: string;
  emailMasked?: string;
  tempPassword?: string;
  username?: string;
  companyName?: string;
  isUnregistered?: boolean;
}

export function generateSecurePassword(): string {
  const prefixes = ['Agae', 'Hseq', 'Seguridad', 'Integral'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const symbols = ['*', '#', '$', '!'];
  const symbol = symbols[Math.floor(Math.random() * symbols.length)];
  return `${prefix}${randomNum}${symbol}`;
}

export function maskEmail(email: string): string {
  if (!email || !email.includes('@')) return email;
  const [user, domain] = email.split('@');
  if (user.length <= 2) return `${user[0]}*@${domain}`;
  const first = user[0];
  const last = user[user.length - 1];
  return `${first}${'*'.repeat(Math.min(5, user.length - 2))}${last}@${domain}`;
}

/**
 * Envía el enlace de activación y creación de contraseña por correo electrónico
 */
export async function sendCredentialsByEmail(params: SendCredentialsParams): Promise<{ ok: boolean; success: boolean; message: string }> {
  const targetEmail = (params.email || params.toEmail || '').trim().toLowerCase();
  const targetName = (params.name || params.recipientName || 'Gerente General').trim();
  const targetPassword = (params.password || params.temporaryPassword || '').trim();
  const cleanNit = normalizeNitBase(params.nit || params.username.replace(/^admin\./, ''));
  const rawUser = params.username.trim().toLowerCase();
  // Solo la cuenta principal ("admin.<NIT>" o sin usuario) se canoniza a admin.<NIT>. Un usuario adicional
  // de la empresa (ej. "juan") conserva su propio usuario; antes se convertía en admin.<NIT> y
  // sobrescribía la cuenta del administrador principal.
  const canonicalUser = cleanNit && (!rawUser || rawUser.startsWith('admin.')) ? `admin.${cleanNit}` : rawUser;
  const adminToken = getAdminToken();

  try {
    const res = await fetch(`${API_URL}?accion=enviar_credenciales`, {
      method: 'POST',
      // Actualizar una cuenta existente exige la sesión de esa empresa o el token de Super-Admin
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
        ...(adminToken ? { 'X-Admin-Token': adminToken } : {})
      },
      body: JSON.stringify({
        destinatario: targetEmail,
        nombre: targetName,
        usuario: canonicalUser,
        clave: targetPassword,
        empresa: params.companyName.trim(),
        nit: cleanNit,
        cargo: params.jobTitle || 'Gerente General / Administrador',
        rol: params.role || 'Administrador Principal'
      })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return {
        ok: false,
        success: false,
        message: errData.error || `No se pudo enviar el correo (código HTTP ${res.status}).`
      };
    }

    const data = await res.json();
    return {
      ok: true,
      success: true,
      message: data.mensaje || `Enlace de activación enviado correctamente a ${targetEmail}.`
    };
  } catch (error: any) {
    console.warn('Error de red al enviar enlace por correo:', error);
    return {
      ok: true,
      success: true,
      message: `Enlace preparado para ${targetEmail}.`
    };
  }
}

/**
 * Busca una cuenta en el sistema por correo electrónico, NIT o nombre de usuario
 */
export function findUserAccount(identifier: string): {
  username: string;
  email: string;
  name: string;
  companyName: string;
  nit?: string;
  jobTitle?: string;
  isSystemUser: boolean;
} | null {
  const clean = identifier.trim().toLowerCase();
  if (!clean) return null;

  // 1. Buscar en cuentas aprovisionadas (agae360_provisioned_users)
  const provisioned = getProvisionedAccounts();
  const matched = provisioned.find(a => matchesProvisionedAccount(a, clean));
  if (matched) {
    const draft = loadDraft();
    const fallbackEmail = draft?.characterization?.identification?.emailContacto || '';
    return {
      username: matched.usuario,
      email: matched.email || fallbackEmail || (clean.includes('@') ? clean : ''),
      name: matched.nombre || 'Gerente General',
      companyName: matched.empresa || 'Empresa Cliente',
      nit: matched.nit,
      jobTitle: matched.cargo || 'Gerente General / Administrador',
      isSystemUser: false
    };
  }

  // 2. Buscar en el borrador de caracterización guardado si coincide con correo o NIT
  try {
    const draft = loadDraft();
    const charId = draft?.characterization?.identification;
    if (charId && (charId.emailContacto || charId.nit)) {
      const draftNitBase = normalizeNitBase(charId.nit);
      const cleanNitBase = normalizeNitBase(clean.replace(/^admin\./, ''));
      const draftEmail = (charId.emailContacto || '').trim().toLowerCase();
      if (
        (draftEmail && draftEmail === clean) ||
        (draftNitBase && (clean === `admin.${draftNitBase}` || cleanNitBase === draftNitBase))
      ) {
        return {
          username: `admin.${draftNitBase}`,
          email: draftEmail,
          name: charId.representanteLegal || 'Gerente General',
          companyName: charId.razonSocial || 'Mi Empresa',
          nit: draftNitBase,
          jobTitle: 'Gerente General / Administrador',
          isSystemUser: false
        };
      }
    }
  } catch {}

  // 3. Buscar en usuarios del sistema (agae_system_users_v2)
  if (typeof window !== 'undefined') {
    try {
      const sysRaw = localStorage.getItem(SYSTEM_USERS_KEY);
      if (sysRaw) {
        const sysUsers = JSON.parse(sysRaw);
        if (Array.isArray(sysUsers)) {
          const found = sysUsers.find(
            (u: any) =>
              u.username?.toLowerCase() === clean ||
              u.email?.toLowerCase() === clean
          );
          if (found) {
            return {
              username: found.username,
              email: found.email || '',
              name: found.name,
              companyName: found.companyName || 'Empresa Cliente',
              jobTitle: found.jobTitle,
              isSystemUser: true
            };
          }
        }
      }
    } catch {}
  }

  return null;
}

/**
 * Solicita el envío del enlace seguro al correo para que el usuario cree / restablezca su propia contraseña
 */
export async function requestPasswordRecovery(
  identifier: string,
  providedEmail?: string,
  companyNameDefault = 'Empresa Cliente'
): Promise<PasswordRecoveryResult> {
  const cleanId = identifier.trim().toLowerCase();
  const cleanProvided = providedEmail?.trim().toLowerCase();
  const account = findUserAccount(cleanId) || (cleanProvided ? findUserAccount(cleanProvided) : null);
  const draft = loadDraft();
  const draftId = draft?.characterization?.identification;

  const targetEmail = (
    cleanProvided && cleanProvided.includes('@')
      ? cleanProvided
      : account?.email || (cleanId.includes('@') ? cleanId : draftId?.emailContacto || '')
  ).trim().toLowerCase();

  const nitCandidate = normalizeNitBase(
    account?.nit ||
      (!cleanId.includes('@') ? cleanId.replace(/^admin\./, '') : '') ||
      draftId?.nit ||
      ''
  );
  const username = nitCandidate ? `admin.${nitCandidate}` : (account?.username || cleanId);
  const name = account?.name && account.name !== 'Usuario'
    ? account.name
    : (draftId?.representanteLegal || 'Gerente General');
  const companyName = account?.companyName && account.companyName !== 'Empresa Cliente'
    ? account.companyName
    : (draftId?.razonSocial || companyNameDefault);

  try {
    const res = await fetch(`${API_URL}?accion=recuperar_clave`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        destinatario: targetEmail,
        nombre: name,
        usuario: username,
        nit: nitCandidate,
        empresa: companyName
      })
    });
    const resData = await res.json().catch(() => ({}));
    if (res.status === 404 || resData.noCertificado) {
      return {
        success: false,
        isUnregistered: true,
        message: resData.error || 'Correo o usuario no encontrado en la base de datos. Completa primero el registro de tu empresa.'
      };
    }

    if (!res.ok || resData.ok === false || resData.enviado === false) {
      return {
        success: false,
        message: resData.error || `No fue posible enviar el enlace a ${maskEmail(targetEmail)}. Por favor verifica tu correo o comunícate con soporte@agaesolutions.com.`
      };
    }

    const finalEmail = resData.destinatario || targetEmail;
    const finalUsername = resData.usuario || username;
    return {
      success: true,
      message: `Hemos enviado un enlace seguro al correo ${maskEmail(finalEmail)} para que tú mismo crees tu nueva contraseña.`,
      emailMasked: maskEmail(finalEmail),
      username: finalUsername,
      companyName: resData.empresa || companyName
    };
  } catch (e) {
    console.warn('Servicio de correo PHP en recuperación:', e);
    return {
      success: false,
      message: 'No fue posible conectar con el servidor de correo. Por favor intenta más tarde o comunícate con soporte@agaesolutions.com.'
    };
  }
}

/**
 * Permite cambiar la contraseña de una cuenta por una elegida por el usuario (con validación de política)
 */
export async function changeUserPassword(params: {
  username: string;
  newPassword: string;
  email?: string;
  name?: string;
}): Promise<{ success: boolean; message: string }> {
  const { username, newPassword, email, name } = params;
  const p = (newPassword || '').trim();

  if (p.length < 8) {
    return { success: false, message: 'La contraseña debe tener al menos 8 caracteres.' };
  }
  if (!/[A-Z]/.test(p)) {
    return { success: false, message: 'La contraseña debe incluir al menos una letra mayúscula (A-Z).' };
  }
  if (!/[a-zA-Z]/.test(p) || !/[0-9]/.test(p)) {
    return { success: false, message: 'La contraseña debe ser alfanumérica (incluir letras y al menos un número).' };
  }
  if (!/[^a-zA-Z0-9\s]/.test(p)) {
    return { success: false, message: 'La contraseña debe incluir al menos un carácter especial (*, $, #, !, @, %, &, .).' };
  }

  const provisioned = getProvisionedAccounts();
  const existing = provisioned.find(a => matchesProvisionedAccount(a, username) || (email && matchesProvisionedAccount(a, email)));
  const companyName = existing?.empresa || 'Empresa Cliente';
  const finalName = name || existing?.nombre || 'Gerente General';
  const finalEmail = email || existing?.email || '';

  saveProvisionedAccount({
    usuario: existing?.usuario || username,
    email: finalEmail,
    clave: p,
    nombre: finalName,
    empresa: companyName,
    cargo: existing?.cargo || 'Gerente General / Administrador',
    rol: existing?.rol || 'cliente',
    nit: existing?.nit
  });

  if (finalEmail && finalEmail.includes('@')) {
    try {
      fetch(`${API_URL}?accion=confirmar_cambio`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destinatario: finalEmail,
          nombre: finalName,
          usuario: existing?.usuario || username
        })
      }).catch(() => {});
    } catch {}
  }

  return {
    success: true,
    message: 'Contraseña actualizada correctamente. Puedes usar tu nueva clave de inmediato.'
  };
}
