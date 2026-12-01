'use client';

import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Lock, LogIn, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { WhatsAppIcon, whatsappLink } from '@/components/public/whatsapp-shared';
import { ProfessionalDisclaimer } from '@/components/public/ProfessionalDisclaimer';
import { ForgotPasswordModal } from './ForgotPasswordModal';

export const LoginScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { login, blockedAccountInfo, clearBlockedAccountInfo } = useAuth();
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [showClave, setShowClave] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [passwordJustSet, setPasswordJustSet] = useState(false);
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);

  useEffect(() => {
    try {
      const prefill = sessionStorage.getItem('agae_prefill_login_user');
      if (prefill) {
        setUsuario(prefill);
        sessionStorage.removeItem('agae_prefill_login_user');
      }
      const justSet = sessionStorage.getItem('agae_password_just_set');
      if (justSet === '1') {
        setPasswordJustSet(true);
        sessionStorage.removeItem('agae_password_just_set');
      }
    } catch {}
  }, []);

  const submit = async (u: string, c: string) => {
    setLoading(true);
    setError('');
    clearBlockedAccountInfo();
    try {
      await login(u, c);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos iniciar sesión.');
      setLoading(false);
    }
  };

  const inputCls =
    'w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 py-3.5 text-[15px] text-[#16245c] placeholder:text-slate-400 outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100';

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-white font-sans">
      {/* Brand panel */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#04182b] via-[#082c4a] to-[#0b3d5c] p-12 text-white">
        <div className="pointer-events-none absolute -top-32 -right-24 w-[480px] h-[480px] rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 w-[420px] h-[420px] rounded-full bg-lime-400/10 blur-3xl" />

        <div className="relative">
          <div className="inline-flex rounded-2xl bg-white px-5 py-3 shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/integral-360/agae-mark.webp" alt="AGAE" className="h-12 w-auto" />
          </div>
          <p className="mt-5 font-display text-4xl font-bold tracking-[0.12em]">
            INTEGRAL 360<span className="text-[#a3e635]">+</span>
          </p>
          <p className="mt-3 text-lg text-slate-300 max-w-md">La nueva forma de gestionar tus sistemas.</p>
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/integral-360/plataforma.webp" alt="" className="relative w-full max-w-xl mx-auto drop-shadow-2xl" />

        <p className="relative text-sm text-slate-400">
          SST · Ambiental · Seguridad Vial · Auditorías · Sistemas ISO — en un solo lugar.
        </p>
      </div>

      {/* Form */}
      <div className="flex flex-col px-6 sm:px-12 py-8">
        <button onClick={onBack} className="self-start flex items-center gap-2 text-sm text-slate-500 hover:text-[#16245c]">
          <ArrowLeft className="w-4 h-4" /> Volver a la página web
        </button>

        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-md py-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-agae-light.png" alt="AGAE SOLUTIONS" className="lg:hidden h-14 w-auto mb-6" />
            <span className="text-xs font-semibold tracking-[0.3em] text-[#0e7c8f]">PORTAL CLIENTES</span>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#16245c]">Bienvenido de nuevo</h1>
            <p className="mt-2 text-[#33435c]">
              Ingresa con tu usuario corporativo (o correo electrónico) y la contraseña que creaste desde el enlace enviado a tu correo.
            </p>

            {passwordJustSet && (
              <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-800 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold text-emerald-900">¡Contraseña guardada exitosamente!</strong>
                  <span>Ingresa ahora tu nueva contraseña para acceder a tu plataforma.</span>
                </div>
              </div>
            )}

            <form
              className="mt-6 space-y-4"
              onSubmit={e => {
                e.preventDefault();
                submit(usuario, clave);
              }}
            >
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-[#16245c]">Usuario o Correo Electrónico</span>
                <span className="relative block">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    value={usuario}
                    onChange={e => setUsuario(e.target.value)}
                    required
                    autoComplete="username"
                    autoCapitalize="none"
                    className={inputCls}
                    placeholder="Ej. admin.901695240 o tu correo registrado"
                  />
                </span>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-[#16245c]">Contraseña</span>
                <span className="relative block">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type={showClave ? 'text' : 'password'}
                    value={clave}
                    onChange={e => setClave(e.target.value)}
                    required
                    autoComplete="current-password"
                    className={`${inputCls} pr-12`}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowClave(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-[#16245c]"
                    aria-label={showClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showClave ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </span>
              </label>

              {/* Enlace de Olvido / Creación de Contraseña */}
              <div className="flex items-center justify-between text-xs pt-0.5">
                <span className="text-slate-400">¿Aún no tienes clave o la olvidaste?</span>
                <button
                  type="button"
                  onClick={() => setIsForgotModalOpen(true)}
                  className="font-bold text-[#0e7c8f] hover:text-[#0a5c6a] hover:underline transition-colors cursor-pointer"
                >
                  Crear o restablecer contraseña por correo
                </button>
              </div>

              {blockedAccountInfo ? (
                <div className="rounded-2xl bg-rose-50 border-2 border-rose-300 p-4 space-y-2 text-left">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-800">
                    <Lock className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Cuenta Empresarial Bloqueada</span>
                  </div>
                  <p className="text-xs font-bold text-rose-950">
                    Motivo del bloqueo: {blockedAccountInfo.motivo}
                  </p>
                  <p className="text-[11px] text-rose-700">
                    Comunícate con Administración de AGAE SOLUTIONS para reactivar tu servicio.
                  </p>
                </div>
              ) : (
                error && (
                  <p className="rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700">{error}</p>
                )
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl bg-[#0f3b5f] hover:bg-[#0c3150] text-white font-semibold shadow-lg shadow-[#0f3b5f]/25 transition-all disabled:opacity-70 cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                Ingresar al Portal
              </button>
            </form>

            <div className="my-7 flex items-center gap-4 text-xs text-slate-400">
              <span className="flex-1 h-px bg-slate-200" /> ¿Necesitas Asesoría Comercial? <span className="flex-1 h-px bg-slate-200" />
            </div>

            {/* Solicitud de Demo vía WhatsApp -> CRM */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50/70 via-teal-50/40 to-white border border-emerald-200/80 shadow-xs text-center space-y-3">
              <div className="mx-auto w-11 h-11 rounded-2xl bg-[#25d366] text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
                <WhatsAppIcon className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[#16245c]">
                  Solicita tu Demostración
                </h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                  Escríbenos a nuestra línea oficial de atención. Nuestro equipo te atenderá de inmediato a través de nuestro CRM para coordinar tu acceso guiado.
                </p>
              </div>

              <a
                href={whatsappLink('Hola AGAE SOLUTIONS, me gustaría solicitar un acceso demo a la plataforma AGAE Integral 360+ para mi empresa.')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2.5 py-3 px-4 rounded-xl bg-[#25d366] hover:bg-[#20ba59] text-white font-bold text-sm shadow-lg shadow-emerald-500/25 transition-all hover:-translate-y-0.5"
              >
                <WhatsAppIcon className="w-4 h-4 text-white shrink-0" />
                <span>Solicitar Demo por WhatsApp</span>
              </a>
              <p className="text-[11px] text-slate-400 font-medium">
                ⚡ Respuesta en tiempo real en nuestro canal corporativo
              </p>
            </div>

            <p className="mt-10 flex items-center justify-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Acceso exclusivo para clientes activos de AGAE SOLUTIONS
            </p>
            <div className="mt-2 flex justify-center">
              <a
                href="/admin"
                className="text-[11px] font-bold text-slate-400 hover:text-emerald-700 underline underline-offset-2 transition-colors"
              >
                Consola Super-Administrador (Auditoría de Empresas)
              </a>
            </div>
            <ProfessionalDisclaimer variant="compact" className="mt-3 text-slate-400 justify-center text-center" />
          </div>
        </div>
      </div>

      {/* Modal de Recuperación / Creación de Contraseña */}
      <ForgotPasswordModal
        isOpen={isForgotModalOpen}
        initialIdentifier={usuario}
        onClose={() => setIsForgotModalOpen(false)}
      />
    </div>
  );
};
