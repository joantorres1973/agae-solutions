'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  ShieldCheck,
  User,
  Building2,
  Mail,
  AlertCircle
} from 'lucide-react';
import { saveProvisionedAccount, normalizeNitBase } from '@/lib/auth';

interface SetPasswordScreenProps {
  token: string;
  onSuccessGoToLogin: (username: string) => void;
  onCancel: () => void;
}

interface TokenUserData {
  usuario: string;
  email: string;
  nombre: string;
  empresa: string;
  cargo: string;
  nit: string;
}

function decodeTokenPreview(token: string): TokenUserData | null {
  try {
    const parts = token.trim().split('.');
    if (parts.length < 1) return null;
    const b64 = parts[0].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const jsonStr = decodeURIComponent(
      atob(padded)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      usuario: parsed.usuario || '',
      email: parsed.email || '',
      nombre: parsed.nombre || 'Gerente General',
      empresa: parsed.empresa || 'Mi Empresa',
      cargo: parsed.cargo || 'Gerente General / Administrador',
      nit: parsed.nit || ''
    };
  } catch {
    return null;
  }
}

export function validatePasswordRules(password: string, confirmPassword?: string) {
  const p = password || '';
  const hasMinLength = p.length >= 8;
  const hasUppercase = /[A-Z]/.test(p);
  const hasAlphanumeric = /[a-zA-Z]/.test(p) && /[0-9]/.test(p);
  const hasSpecialChar = /[^a-zA-Z0-9\s]/.test(p);
  const matchesConfirm = confirmPassword !== undefined ? p.length > 0 && p === confirmPassword : true;

  return {
    hasMinLength,
    hasUppercase,
    hasAlphanumeric,
    hasSpecialChar,
    matchesConfirm,
    isValid: hasMinLength && hasUppercase && hasAlphanumeric && hasSpecialChar && matchesConfirm
  };
}

export const SetPasswordScreen: React.FC<SetPasswordScreenProps> = ({
  token,
  onSuccessGoToLogin,
  onCancel
}) => {
  const [accountData, setAccountData] = useState<TokenUserData | null>(() => decodeTokenPreview(token));
  const [verifying, setVerifying] = useState(true);
  const [tokenError, setTokenError] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/auth.php?accion=verificar_token_clave', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token })
        });
        const data = await res.json().catch(() => null);
        if (!active) return;
        if (res.ok && data?.ok && data?.datos) {
          setAccountData(data.datos);
          setTokenError('');
        } else if (data?.error && !decodeTokenPreview(token)) {
          setTokenError(data.error);
        }
      } catch {
        // Modo local: usar preview decodificado del token
      } finally {
        if (active) setVerifying(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  const rules = validatePasswordRules(password, confirmPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!rules.hasMinLength) {
      setSubmitError('La contraseña debe tener mínimo 8 caracteres.');
      return;
    }
    if (!rules.hasUppercase) {
      setSubmitError('La contraseña debe incluir al menos una letra mayúscula (A-Z).');
      return;
    }
    if (!rules.hasAlphanumeric) {
      setSubmitError('La contraseña debe ser alfanumérica (incluir letras y al menos un número 0-9).');
      return;
    }
    if (!rules.hasSpecialChar) {
      setSubmitError('La contraseña debe incluir al menos un carácter especial (*, $, #, !, @, %, &, .).');
      return;
    }
    if (!rules.matchesConfirm) {
      setSubmitError('Las dos contraseñas ingresadas no coinciden.');
      return;
    }

    setSubmitting(true);
    try {
      const cleanPass = password.trim();
      let finalUser = accountData;

      try {
        const res = await fetch('/api/auth.php?accion=establecer_clave_enlace', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, clave: cleanPass })
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || data?.ok === false) {
          throw new Error(data?.error || 'No se pudo guardar la contraseña en el servidor.');
        }
        if (data?.usuario) {
          finalUser = {
            usuario: data.usuario.usuario || accountData?.usuario || '',
            email: data.usuario.email || accountData?.email || '',
            nombre: data.usuario.nombre || accountData?.nombre || 'Gerente General',
            empresa: data.usuario.empresa || accountData?.empresa || 'Mi Empresa',
            cargo: data.usuario.cargo || accountData?.cargo || 'Gerente General / Administrador',
            nit: data.usuario.nit || accountData?.nit || ''
          };
          setAccountData(finalUser);
        }
      } catch (serverErr: any) {
        if (!finalUser) {
          throw serverErr;
        }
      }

      if (finalUser) {
        const nitBase = normalizeNitBase(finalUser.nit || finalUser.usuario.replace(/^admin\./, ''));
        const canonicalUsername = nitBase ? `admin.${nitBase}` : finalUser.usuario;
        saveProvisionedAccount({
          usuario: canonicalUsername,
          email: finalUser.email,
          clave: cleanPass,
          nombre: finalUser.nombre,
          empresa: finalUser.empresa,
          cargo: finalUser.cargo || 'Gerente General / Administrador',
          rol: 'cliente',
          nit: nitBase
        });
      }

      setSavedSuccess(true);
    } catch (err: any) {
      setSubmitError(err?.message || 'Ocurrió un error al guardar tu contraseña.');
    } finally {
      setSubmitting(false);
    }
  };

  const ruleItem = (ok: boolean, label: string) => (
    <li className={`flex items-center gap-2 text-xs font-medium transition-colors ${ok ? 'text-emerald-700' : 'text-slate-500'}`}>
      {ok ? (
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
      ) : (
        <Circle className="w-4 h-4 text-slate-300 shrink-0" />
      )}
      <span>{label}</span>
    </li>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#04182b] via-[#082c4a] to-[#0b3d5c] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-[#04182b] to-[#065f46] text-white">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-emerald-300">
              <KeyRound className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-300 block">
                AGAE INTEGRAL 360+ • SEGURIDAD DE CUENTA
              </span>
              <h1 className="text-lg sm:text-xl font-black text-white">
                Crea tu Contraseña Personal de Acceso
              </h1>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {verifying ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-600">
              <Loader2 className="w-8 h-8 animate-spin text-[#0e7c8f]" />
              <p className="text-xs font-medium">Verificando enlace de seguridad...</p>
            </div>
          ) : tokenError ? (
            <div className="space-y-4 text-center py-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 mx-auto flex items-center justify-center">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-slate-900">Enlace Expirado o No Válido</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{tokenError}</p>
              <button
                type="button"
                onClick={onCancel}
                className="w-full py-3 px-4 rounded-xl bg-[#0f3b5f] hover:bg-[#0c3150] text-white font-bold text-xs transition-all cursor-pointer"
              >
                Ir a Iniciar Sesión / Solicitar Nuevo Enlace
              </button>
            </div>
          ) : savedSuccess ? (
            <div className="space-y-5 text-center py-3 animate-in fade-in duration-200">
              <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center border border-emerald-200">
                <ShieldCheck className="w-9 h-9 text-emerald-600" />
              </div>
              <div>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                  Contraseña Configurada Exitosamente
                </span>
                <h2 className="mt-2 text-xl font-black text-slate-900">
                  ¡Tu Contraseña ha sido Guardada!
                </h2>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Ya puedes ingresar a la plataforma con tu usuario corporativo y la contraseña que acabas de crear.
                </p>
              </div>

              {accountData && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-left space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Usuario de acceso:</span>
                    <span className="font-mono font-bold text-emerald-700">{accountData.usuario}</span>
                  </div>
                  {accountData.email && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Correo electrónico:</span>
                      <span className="font-semibold text-slate-800">{accountData.email}</span>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => onSuccessGoToLogin(accountData?.usuario || '')}
                className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Iniciar Sesión Ahora con mi Nueva Contraseña</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Resumen de la Cuenta */}
              {accountData && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Building2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>{accountData.empresa}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-200/80 text-[11px]">
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>Usuario: <strong className="font-mono text-emerald-700">{accountData.usuario}</strong></span>
                    </div>
                    {accountData.email && (
                      <div className="flex items-center gap-1.5 text-slate-600 truncate">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{accountData.email}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Nueva Contraseña */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Escribe tu Nueva Contraseña *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Ej. MiEmpresa2026*"
                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 font-medium focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirmar Contraseña */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Confirma tu Contraseña *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Repite la misma contraseña"
                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 font-medium focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Checklist de Parámetros de Seguridad */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 block">
                  Parámetros de Seguridad Requeridos:
                </span>
                <ul className="space-y-1.5">
                  {ruleItem(rules.hasMinLength, 'Mínimo 8 caracteres de longitud')}
                  {ruleItem(rules.hasUppercase, 'Al menos una letra mayúscula (A-Z)')}
                  {ruleItem(rules.hasAlphanumeric, 'Alfanumérica: incluye letras y al menos un número (0-9)')}
                  {ruleItem(rules.hasSpecialChar, 'Al menos un carácter especial (*, $, #, !, @, %, &, .)')}
                  {ruleItem(rules.matchesConfirm, 'Ambas contraseñas coinciden exactamente')}
                </ul>
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="pt-1 flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-3 rounded-xl border border-slate-300 text-slate-600 font-bold text-xs hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Volver al Login
                </button>
                <button
                  type="submit"
                  disabled={submitting || !rules.isValid}
                  className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-[#065f46] to-[#047857] hover:from-[#047857] hover:to-[#065f46] text-white font-black text-xs sm:text-sm shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Guardando Contraseña...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Guardar mi Contraseña Segura</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

