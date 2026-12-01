'use client';

import React, { useState } from 'react';
import {
  X,
  Key,
  Mail,
  User,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Lock,
  Sparkles
} from 'lucide-react';
import { requestPasswordRecovery, findUserAccount, maskEmail } from '@/lib/auth-email-service';
import { WhatsAppIcon, whatsappLink } from '@/components/public/whatsapp-shared';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAutoLogin?: (usuario: string, clave: string) => void;
  initialIdentifier?: string;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  onClose,
  initialIdentifier = ''
}) => {
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [emailInput, setEmailInput] = useState('');
  const [needsEmail, setNeedsEmail] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isUnregistered, setIsUnregistered] = useState(false);

  const [recoveryResult, setRecoveryResult] = useState<{
    emailMasked: string;
    username: string;
  } | null>(null);

  if (!isOpen) return null;

  const handleResetState = () => {
    setIdentifier('');
    setEmailInput('');
    setNeedsEmail(false);
    setLoading(false);
    setError('');
    setIsUnregistered(false);
    setRecoveryResult(null);
  };

  const handleClose = () => {
    handleResetState();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsUnregistered(false);

    const cleanId = identifier.trim();
    if (!cleanId) {
      setError('Por favor ingresa tu usuario, NIT o correo electrónico.');
      return;
    }

    if (!cleanId.includes('@') && !needsEmail) {
      const found = findUserAccount(cleanId);
      if (!found?.email || found.email.includes('@agaesolutions.com')) {
        setNeedsEmail(true);
        return;
      }
    }

    if (needsEmail && (!emailInput || !emailInput.includes('@'))) {
      setError('Por favor escribe el correo electrónico donde recibirás el enlace para crear tu contraseña.');
      return;
    }

    setLoading(true);

    try {
      const res = await requestPasswordRecovery(cleanId, emailInput);
      if (res.success) {
        setIsUnregistered(false);
        setRecoveryResult({
          emailMasked: res.emailMasked || maskEmail(emailInput || cleanId),
          username: res.username || cleanId
        });
      } else {
        if (res.isUnregistered) {
          setIsUnregistered(true);
        }
        setError(res.message || 'No se pudo enviar el enlace de creación de contraseña.');
      }
    } catch (err: any) {
      setError(err?.message || 'Error al procesar la solicitud.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Encabezado */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-[#04182b] to-[#0e7c8f] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-cyan-300">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Crear / Restablecer Contraseña</h3>
              <p className="text-[11px] text-cyan-200">AGAE Integral 360+ • Enlace Personal al Correo</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-5 space-y-4 text-xs">
          {!recoveryResult ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-slate-600 leading-relaxed">
                Ingresa tu <strong>usuario corporativo</strong> o <strong>correo electrónico</strong> registrado. Te enviaremos un <strong>enlace seguro a tu correo</strong> para que tú mismo crees tu contraseña (con letra mayúscula, alfanumérica y carácter especial).
              </p>

              <div>
                <label className="font-bold text-slate-700 block mb-1.5">
                  Usuario, NIT o Correo Registrado *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={e => {
                      setIdentifier(e.target.value);
                      setIsUnregistered(false);
                      if (needsEmail && e.target.value.includes('@')) {
                        setNeedsEmail(false);
                      }
                    }}
                    placeholder="Ej. admin.901695240 o tu.correo@empresa.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-800 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>

              {needsEmail && (
                <div className="p-3 rounded-xl bg-cyan-50/70 border border-cyan-200 space-y-2 animate-in fade-in duration-200">
                  <div className="flex items-center gap-1.5 text-cyan-900 font-bold">
                    <Mail className="w-4 h-4 text-cyan-700" />
                    <span>Confirma tu Correo Electrónico Registrado</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    Ingresa el correo corporativo donde te enviaremos el enlace para elegir tu contraseña:
                  </p>
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={e => setEmailInput(e.target.value)}
                    placeholder="correo@tuempresa.com"
                    className="w-full px-3 py-2 rounded-lg border border-cyan-300 bg-white text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              )}

              {isUnregistered ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-3 animate-in fade-in">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-xs text-amber-950">Cuenta no encontrada</h4>
                      <p className="text-[11px] text-amber-800 mt-1 leading-relaxed">
                        El correo o usuario ingresado no figura aún en nuestra base de datos corporativa. Asegúrate de haber completado primero el registro y pago de tu empresa.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <a
                      href={whatsappLink(`Hola AGAE SOLUTIONS, me gustaría consultar con el Administrador sobre la activación de mi usuario corporativo (${identifier}).`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#0f3b5f] hover:bg-[#0c3150] text-white text-[11px] font-bold shadow-xs transition-all text-center"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5 text-white shrink-0" />
                      <span>Consultar con Admin</span>
                    </a>
                    <a
                      href={whatsappLink(`Hola AGAE SOLUTIONS, me gustaría solicitar una Demostración Oficial de la plataforma Integral 360+ para mi empresa.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#25d366] hover:bg-[#20ba59] text-white text-[11px] font-bold shadow-xs transition-all text-center"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-white shrink-0" />
                      <span>Solicitar Demo Oficial</span>
                    </a>
                  </div>
                </div>
              ) : error ? (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              ) : null}

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 rounded-xl bg-[#0f3b5f] hover:bg-[#0c3150] text-white font-bold flex items-center gap-2 shadow-md shadow-[#0f3b5f]/20 transition-all cursor-pointer disabled:opacity-70"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Enviando enlace...</span>
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4 text-cyan-300" />
                      <span>Enviar Enlace al Correo</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4 text-center py-2 animate-in fade-in duration-200">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 text-emerald-700 mx-auto flex items-center justify-center shadow-xs border border-emerald-200">
                <ShieldCheck className="w-8 h-8 text-emerald-600" />
              </div>

              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-bold tracking-wider uppercase border border-emerald-200 mb-2">
                  Enlace Seguro Enviado
                </span>
                <h4 className="font-bold text-slate-900 text-base">Revisa tu Bandeja de Correo</h4>
                <p className="text-xs text-slate-600 mt-1 max-w-sm mx-auto leading-relaxed">
                  Hemos enviado el enlace personal para que tú mismo crees tu contraseña al correo:
                </p>
                <div className="mt-2.5 inline-block px-4 py-1.5 rounded-lg bg-slate-100 border border-slate-200 font-mono font-bold text-sm text-[#0f3b5f]">
                  {recoveryResult.emailMasked}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-gradient-to-br from-slate-50 to-cyan-50/40 border border-slate-200 text-left space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0f3b5f]">
                  <Lock className="w-4 h-4 text-cyan-700" />
                  <span>Cómo crear tu contraseña desde el enlace</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Abre el correo recibido y haz clic en el botón <strong>«Elegir mi Nueva Contraseña Ahora»</strong>. Allí podrás definir tu propia clave cumpliendo con:
                </p>
                <ul className="text-[11px] text-slate-700 list-disc pl-4 space-y-0.5">
                  <li>Mínimo 8 caracteres</li>
                  <li>Al menos una <strong>letra mayúscula</strong> (A-Z)</li>
                  <li><strong>Alfanumérica</strong> (letras y al menos un número)</li>
                  <li>Al menos un <strong>carácter especial</strong> (*, $, #, !, @, .)</li>
                </ul>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-3 px-4 rounded-xl bg-[#0f3b5f] hover:bg-[#0c3150] text-white font-bold text-xs shadow-md shadow-[#0f3b5f]/25 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Entendido, volver al Inicio de Sesión</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
