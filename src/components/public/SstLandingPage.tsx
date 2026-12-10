'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown, BadgeCheck, CalendarClock, ChartColumn, CheckCircle2, ClipboardList, Cog, FileSearch, HardHat,
  Headset, Leaf, Loader2, Send, Settings, ShieldCheck, TrafficCone, Users, type LucideIcon,
} from 'lucide-react';

/*
 * Landing de campaña "Consultores expertos en SST" (embudo de marketing).
 * Regla de esta página: NADA lleva a otra página (sin menú, sin demo, sin WhatsApp, sin enlaces).
 * Todos los botones llevan al formulario de esta misma página.
 * Textos editables en las constantes de abajo.
 */

const ORIGEN = 'Landing Consultores SST';
const ENDPOINT = '/contacto.php';
const FORM_ID = 'formulario';

const benefits: { title: string; text: string; icon: LucideIcon }[] = [
  { title: 'Tu empresa al día con todos los requisitos', text: 'Cumplimos contigo el Decreto 1072 de 2015 y la Resolución 0312 de 2019, a la medida de tu tamaño y nivel de riesgo.', icon: BadgeCheck },
  { title: 'Evita problemas y preocupaciones innecesarias', text: 'Prevén sanciones, accidentes y hallazgos de auditoría con un sistema bien implementado y al día.', icon: ShieldCheck },
  { title: 'Siempre tendrás un equipo dispuesto a ayudarte', text: 'Consultores especializados en SST que te acompañan y responden cuando los necesitas.', icon: Headset },
  { title: 'Ahorra tiempo y enfócate en hacer crecer tu negocio', text: 'Nosotros nos encargamos de la gestión del SG-SST; tú te dedicas a lo que mejor sabes hacer.', icon: CalendarClock },
];

const solutionsList: { title: string; text: string; icon: LucideIcon; color: string; tint: string; image: string }[] = [
  { title: 'Gestión integral', text: 'Tercerizamos y administramos tu SG-SST de principio a fin.', icon: Cog, color: '#137f8a', tint: '#eff6f8', image: '/soluciones/sst/gestion.webp' },
  { title: 'Consultoría y documentación', text: 'Asesoría especializada, estándares mínimos y fortalecimiento documental.', icon: ClipboardList, color: '#4c9a2a', tint: '#f6f8f6', image: '/soluciones/sst/consultoria.webp' },
  { title: 'Formación y cultura', text: 'Capacitaciones, talleres lúdicos y experiencias de aprendizaje para tu equipo.', icon: Users, color: '#d9603a', tint: '#fcf4f0', image: '/soluciones/sst/formacion.webp' },
  { title: 'Auditoría y mejora', text: 'Evaluación, auditoría, identificación de brechas y planes de mejora.', icon: ChartColumn, color: '#3f5d74', tint: '#f0f5f7', image: '/soluciones/sst/auditoria.webp' },
];

const modules: { title: string; icon: LucideIcon; gradient: string }[] = [
  { title: 'SST', icon: HardHat, gradient: 'from-[#22b8d1] to-[#0b6f8f]' },
  { title: 'Ambiental', icon: Leaf, gradient: 'from-[#8fd14f] to-[#3f9a2a]' },
  { title: 'Seguridad vial', icon: TrafficCone, gradient: 'from-[#ff9a5c] to-[#e2582a]' },
  { title: 'Auditorías', icon: FileSearch, gradient: 'from-[#b07cf0] to-[#6a3fc4]' },
  { title: 'Sistemas ISO', icon: Settings, gradient: 'from-[#4f8df7] to-[#1d4fbf]' },
];

const clients = [
  { name: 'Starking', logo: '/clientes/starking.png' },
  { name: 'Vivemed', logo: '/clientes/vivemed.png' },
  { name: 'Horizonta', logo: '/clientes/horizonta.png' },
];

const needOptions = [
  'Implementar o mejorar el SG-SST de mi empresa',
  'Tercerizar la gestión del SG-SST',
  'Conocer la plataforma AGAE Integral 360+',
  'Capacitaciones en SST',
  'Ya soy cliente y necesito soporte técnico',
  'Otra consulta',
];
const workersOptions = ['1 a 10', '11 a 50', '51 a 200', 'Más de 200'];
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'] as const;

/** Lleva al formulario y pone el cursor en el primer campo. */
function goToForm() {
  const form = document.getElementById(FORM_ID);
  if (!form) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  const first = form.querySelector<HTMLInputElement>('input[name="nombre"]');
  window.setTimeout(() => first?.focus({ preventScroll: true }), reduce ? 0 : 500);
}

const CtaButton: React.FC<{ size?: 'md' | 'lg'; className?: string }> = ({ size = 'md', className = '' }) => (
  <button
    type="button"
    onClick={goToForm}
    className={`group inline-flex items-center justify-center gap-3 rounded-full bg-gradient-to-r from-[#7cb342] to-[#2e9d5b] font-display font-bold text-white shadow-[0_14px_34px_-10px_rgba(46,157,91,0.7)] transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-10px_rgba(46,157,91,0.8)] focus:outline-none focus-visible:ring-4 focus-visible:ring-lime-200 ${size === 'lg' ? 'px-10 py-5 text-lg sm:text-2xl' : 'px-8 py-4 text-base sm:text-lg'} ${className}`}
  >
    <span>Quiero hablar con un asesor</span>
    <span className={`rounded-full bg-white/20 flex items-center justify-center transition-transform group-hover:translate-y-0.5 ${size === 'lg' ? 'w-10 h-10' : 'w-8 h-8'}`}>
      <ArrowDown className={size === 'lg' ? 'w-6 h-6' : 'w-5 h-5'} />
    </span>
  </button>
);

const SectionTitle: React.FC<{ eyebrow: string; title: string; light?: boolean }> = ({ eyebrow, title, light }) => (
  <div className="text-center">
    <span className={`text-xs font-semibold tracking-[0.3em] ${light ? 'text-lime-200' : 'text-[#2e9d5b]'}`}>{eyebrow}</span>
    <h2 className={`mt-3 font-display text-3xl sm:text-4xl font-bold leading-tight ${light ? 'text-white' : 'text-[#16245c]'}`}>{title}</h2>
  </div>
);

const inputCls =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-[15px] text-[#16245c] placeholder:text-slate-400 outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100';

const Field: React.FC<{ label: string; required?: boolean; children: React.ReactNode; className?: string }> = ({ label, required, children, className = '' }) => (
  <label className={`block ${className}`}>
    <span className="mb-1.5 block text-sm font-medium text-[#16245c]">
      {label} {required && <span className="text-emerald-600">*</span>}
    </span>
    {children}
  </label>
);

type Status = 'idle' | 'sending' | 'sent' | 'error';

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
    fbq?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
  }
}

const LeadForm: React.FC = () => {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const [sentAsSupport, setSentAsSupport] = useState(false);
  const startedAt = useRef(0);
  const campaign = useRef<Record<string, string>>({});

  // Campaña de la que vino el visitante (Google Ads, Meta, correo…): viaja con el prospecto
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const found: Record<string, string> = {};
    UTM_KEYS.forEach(k => {
      const v = params.get(k);
      if (v) found[k] = v.slice(0, 150);
    });
    campaign.current = found;
  }, []);

  const markStart = () => {
    if (!startedAt.current) startedAt.current = Date.now();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    setStatus('sending');
    setError('');
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          ...campaign.current,
          acepta: data.acepta === 'on',
          t: startedAt.current,
          origen: ORIGEN,
          pagina: window.location.href.split('#')[0].slice(0, 300),
        }),
      });
      if (!res.headers.get('content-type')?.includes('application/json')) {
        throw new Error(
          process.env.NODE_ENV === 'development'
            ? 'Estás en la versión local: el envío solo funciona en la web publicada, porque necesita PHP.'
            : 'El servicio de envío no respondió correctamente.',
        );
      }
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) throw new Error(json?.error || 'No pudimos enviar tus datos en este momento.');
      const support = (data.necesidad || '').toLowerCase().includes('soporte');
      setSentAsSupport(support);
      setStatus('sent');
      form.reset();
      // Conversión para las herramientas de campaña, si están instaladas en el sitio (si no, no hace nada)
      window.dataLayer?.push({ event: 'lead_enviado', origen: ORIGEN, necesidad: data.necesidad || '' });
      window.fbq?.('track', 'Lead', { content_name: ORIGEN });
      window.gtag?.('event', 'generate_lead', { event_category: ORIGEN });
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'No pudimos enviar tus datos en este momento.');
    }
  };

  if (status === 'sent') {
    return (
      <div className="min-h-[460px] flex flex-col items-center justify-center text-center" role="status">
        <span className="w-20 h-20 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <CheckCircle2 className="w-11 h-11" strokeWidth={1.5} />
        </span>
        <h3 className="mt-5 font-display text-2xl font-bold text-[#16245c]">¡Gracias! Recibimos tus datos</h3>
        <p className="mt-2 text-[#33435c] max-w-sm">
          {sentAsSupport
            ? 'Nuestro equipo de soporte técnico revisará tu solicitud y te contactará muy pronto.'
            : 'Un asesor experto en SST se comunicará contigo muy pronto para conocer tu empresa y proponerte la mejor solución.'}
        </p>
        <button
          type="button"
          onClick={() => setStatus('idle')}
          className="mt-6 px-6 py-3 rounded-full border-2 border-[#0f3b5f] text-[#0f3b5f] font-semibold hover:bg-slate-50"
        >
          Enviar otra solicitud
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} onFocus={markStart} className="grid sm:grid-cols-2 gap-x-4 gap-y-5">
      <div className="sm:col-span-2">
        <h3 className="font-display text-2xl font-bold text-[#16245c]">Habla con un asesor</h3>
        <p className="mt-1 text-sm text-slate-500">Déjanos tus datos y te contactamos. Los campos con * son obligatorios.</p>
      </div>

      <Field label="Nombre completo" required>
        <input name="nombre" required maxLength={120} autoComplete="name" className={inputCls} placeholder="Tu nombre" />
      </Field>
      <Field label="Empresa" required>
        <input name="empresa" required maxLength={160} autoComplete="organization" className={inputCls} placeholder="Nombre de la empresa" />
      </Field>
      <Field label="Correo electrónico" required>
        <input name="correo" type="email" required maxLength={160} autoComplete="email" className={inputCls} placeholder="tucorreo@empresa.com" />
      </Field>
      <Field label="Teléfono / WhatsApp" required>
        <input name="telefono" type="tel" required maxLength={40} autoComplete="tel" className={inputCls} placeholder="+57 300 000 0000" />
      </Field>
      <Field label="Cargo">
        <input name="cargo" maxLength={120} autoComplete="organization-title" className={inputCls} placeholder="Gerente, líder SST, RR. HH…" />
      </Field>
      <Field label="Ciudad">
        <input name="ciudad" maxLength={80} autoComplete="address-level2" className={inputCls} placeholder="Bogotá" />
      </Field>
      <Field label="Número de trabajadores">
        <select name="trabajadores" defaultValue="" className={inputCls}>
          <option value="" disabled>Selecciona una opción</option>
          {workersOptions.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      </Field>
      <Field label="¿Qué necesitas?" required>
        <select name="necesidad" required defaultValue="" className={inputCls}>
          <option value="" disabled>Selecciona una opción</option>
          {needOptions.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      </Field>
      <Field label="Cuéntanos un poco más (opcional)" className="sm:col-span-2">
        <textarea name="mensaje" maxLength={4000} rows={3} className={`${inputCls} resize-y`} placeholder="Actividad de tu empresa, plazos, dudas…" />
      </Field>

      {/* Campo trampa: oculto para personas, los robots lo llenan */}
      <input name="sitio_web" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <label className="sm:col-span-2 flex items-start gap-3 text-sm text-[#33435c]">
        <input name="acepta" type="checkbox" required className="mt-0.5 w-4 h-4 accent-emerald-600" />
        <span>
          Autorizo a AGAE SOLUTIONS S.A.S. el tratamiento de mis datos personales para atender mi solicitud y contactarme, de acuerdo con la Ley 1581 de 2012. <span className="text-emerald-600">*</span>
        </span>
      </label>

      {status === 'error' && (
        <p className="sm:col-span-2 rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700" role="alert">
          {error} También puedes escribirnos a <strong>ventas@agaesolutions.com</strong>.
        </p>
      )}

      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={status === 'sending'}
          className="w-full inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-gradient-to-r from-[#7cb342] to-[#2e9d5b] text-white font-display font-bold text-lg shadow-lg shadow-lime-600/25 transition-all hover:-translate-y-0.5 disabled:opacity-70 disabled:hover:translate-y-0"
        >
          {status === 'sending' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          <span>{status === 'sending' ? 'Enviando…' : 'Quiero que me contacten'}</span>
        </button>
        <p className="mt-3 flex items-center justify-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600" /> Tus datos están protegidos y no los compartimos con terceros.
        </p>
      </div>
    </form>
  );
};

export const SstLandingPage: React.FC = () => (
  <main className="flex-1 bg-[#f4f8f6] text-slate-800">
    {/* PORTADA */}
    <section className="relative overflow-hidden bg-white">
      <div className="pointer-events-none absolute -top-40 -left-40 w-[28rem] h-[28rem] rounded-full bg-emerald-100/60 blur-3xl" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14 lg:pb-20">
        <img src="/logo-agae-light.png" alt="AGAE SOLUTIONS" className="h-14 sm:h-16 w-auto" />
        <div className="mt-8 grid lg:grid-cols-[1.05fr_0.95fr] gap-10 items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-100 px-4 py-1.5 text-xs font-semibold tracking-wide text-emerald-700">
              <HardHat className="w-4 h-4" /> SEGURIDAD Y SALUD EN EL TRABAJO
            </span>
            <h1 className="mt-5 font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.05] text-[#16245c]">
              Consultores <span className="bg-gradient-to-r from-[#0f7f86] to-[#2e9d5b] bg-clip-text text-transparent">expertos en SST</span>
            </h1>
            <p className="mt-5 text-lg text-[#33435c] max-w-xl leading-relaxed">
              Acompañamos a tu empresa en el diseño, la implementación y la gestión del SG-SST para que cumpla la norma, proteja a su gente y crezca sin preocupaciones.
            </p>
            <ul className="mt-6 grid sm:grid-cols-2 gap-x-6 gap-y-2 text-[15px] text-[#16245c]">
              {['Decreto 1072 de 2015', 'Resolución 0312 de 2019', 'Consultores especializados', 'Plataforma AGAE Integral 360+'].map(t => (
                <li key={t} className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" /> {t}</li>
              ))}
            </ul>
            <CtaButton className="mt-9" />
          </div>
          <img
            src="/soluciones/sst/hero.webp"
            alt="Casco de seguridad sobre documentos del sistema de gestión SST"
            className="w-full h-auto max-w-xl mx-auto lg:max-w-none"
          />
        </div>
      </div>
    </section>

    {/* BENEFICIOS */}
    <section className="py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <SectionTitle eyebrow="BENEFICIOS" title="Lo que obtiene tu empresa" />
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {benefits.map((b, i) => (
            <div key={b.title} className="relative rounded-3xl bg-white border border-slate-100 p-6 shadow-[0_10px_40px_-15px_rgba(15,40,90,0.25)]">
              <span className="absolute top-5 right-6 font-display text-4xl font-bold text-slate-100">{i + 1}</span>
              <span className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#16788a] to-[#2e9d5b] text-white flex items-center justify-center shadow-md">
                <b.icon className="w-7 h-7" strokeWidth={1.7} />
              </span>
              <h3 className="mt-5 font-display text-lg font-bold leading-snug text-[#16245c]">{b.title}</h3>
              <p className="mt-2 text-sm text-[#33435c] leading-relaxed">{b.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* FORMULARIO DE CONTACTO */}
    <section id={FORM_ID} className="scroll-mt-6 py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto grid lg:grid-cols-[0.8fr_1.2fr] gap-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#0f3b6b] via-[#16788a] to-[#4c9a2a] p-8 sm:p-10 text-white shadow-[0_24px_60px_-24px_rgba(15,59,107,0.6)]">
          <div className="pointer-events-none absolute -top-24 -right-20 w-72 h-72 rounded-full bg-white/10 blur-2xl" />
          <div className="relative">
            <span className="text-xs font-semibold tracking-[0.3em] text-white/80">CONTACTO</span>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold leading-tight">Hablemos de tu empresa</h2>
            <p className="mt-4 text-white/85 leading-relaxed">
              Cuéntanos qué necesitas. Un asesor experto en SST revisará tu caso y te contactará para darte una propuesta a la medida.
            </p>
            <ol className="mt-8 space-y-5">
              {[
                ['Déjanos tus datos', 'Solo toma un minuto.'],
                ['Te contactamos', 'Un asesor conoce tu empresa y sus necesidades.'],
                ['Recibes tu propuesta', 'Una solución a la medida de tu tamaño y riesgo.'],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="w-10 h-10 shrink-0 rounded-full bg-white/15 border border-white/25 flex items-center justify-center font-display font-bold">{i + 1}</span>
                  <span>
                    <span className="block font-semibold">{t}</span>
                    <span className="block text-sm text-white/75">{d}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-8 rounded-2xl bg-white/10 border border-white/15 p-4 text-sm text-white/90">
              ¿Ya eres cliente? Elige <strong>“Ya soy cliente y necesito soporte técnico”</strong> y nuestro equipo de soporte te atenderá.
            </div>
          </div>
        </div>
        <div className="rounded-[2rem] bg-white border border-slate-100 shadow-[0_14px_50px_-20px_rgba(15,40,90,0.3)] p-6 sm:p-10">
          <LeadForm />
        </div>
      </div>
    </section>

    {/* UN POCO SOBRE AGAE 360 */}
    <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-10 items-center">
        <div>
          <span className="text-xs font-semibold tracking-[0.3em] text-[#2e9d5b]">UN POCO SOBRE AGAE 360</span>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold leading-tight text-[#16245c]">
            Consultoría experta y tecnología, en un solo lugar
          </h2>
          <p className="mt-5 text-[#33435c] leading-relaxed">
            En AGAE SOLUTIONS acompañamos a las organizaciones en la gestión de sus sistemas con soluciones prácticas y adaptadas a cada empresa.
            Con <strong>AGAE Integral 360+</strong>, nuestra plataforma, tu gestión de SST queda organizada, al día y disponible cuando la necesitas:
            tareas, indicadores, documentos, capacitaciones y reportes listos para la gerencia y los entes de control.
          </p>
          <p className="mt-4 font-display text-lg text-[#16245c]">
            Un dato, múltiples usos. <span className="font-semibold">Nosotros hacemos más inteligente la gestión.</span>
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            {modules.map(m => (
              <span key={m.title} className="inline-flex items-center gap-2 rounded-full bg-[#f4f8f6] border border-slate-100 pl-1.5 pr-4 py-1.5 text-sm font-semibold text-[#16245c]">
                <span className={`w-8 h-8 rounded-full bg-gradient-to-br ${m.gradient} text-white flex items-center justify-center`}>
                  <m.icon className="w-4 h-4" />
                </span>
                {m.title}
              </span>
            ))}
          </div>
        </div>
        <img
          src="/integral-360/plataforma.webp"
          alt="Plataforma AGAE Integral 360+ con los módulos SST, Ambiental, Vial, Auditorías y Sistemas ISO"
          className="w-full h-auto rounded-3xl"
          loading="lazy"
        />
      </div>
    </section>

    {/* NUESTRAS SOLUCIONES */}
    <section className="py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <SectionTitle eyebrow="NUESTRAS SOLUCIONES" title="Todo lo que tu SG-SST necesita" />
        <div className="mt-10 grid sm:grid-cols-2 gap-5">
          {solutionsList.map(s => (
            <div key={s.title} className="relative overflow-hidden rounded-3xl border border-slate-100 shadow-[0_10px_40px_-15px_rgba(15,40,90,0.25)] min-h-[200px]" style={{ backgroundColor: s.tint }}>
              <img src={s.image} alt="" loading="lazy" className="absolute right-0 bottom-0 h-full w-auto max-w-[45%] object-contain object-right-bottom" />
              <div className="relative p-6 sm:p-8 max-w-[62%]">
                <span className="w-12 h-12 rounded-2xl text-white flex items-center justify-center shadow-md" style={{ backgroundColor: s.color }}>
                  <s.icon className="w-6 h-6" strokeWidth={1.7} />
                </span>
                <h3 className="mt-4 font-display text-xl font-bold text-[#16245c]">{s.title}</h3>
                <p className="mt-2 text-sm text-[#33435c] leading-relaxed">{s.text}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-sm text-[#33435c]">
          También te acompañamos en <strong>Gestión Ambiental</strong>, <strong>Seguridad Vial (PESV)</strong> y <strong>Sistemas de Gestión ISO</strong>.
        </p>
      </div>
    </section>

    {/* CONFÍAN EN NOSOTROS */}
    <section className="py-14 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-5xl mx-auto">
        <SectionTitle eyebrow="CONFÍAN EN NOSOTROS" title="Empresas que ya trabajan con AGAE" />
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-6 items-center">
          {clients.map(c => (
            <div key={c.name} className="h-28 rounded-2xl border border-slate-100 bg-[#f9fbfa] flex items-center justify-center p-6">
              <img src={c.logo} alt={c.name} loading="lazy" className="max-h-16 w-auto max-w-full object-contain grayscale opacity-80 transition hover:grayscale-0 hover:opacity-100" />
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* LLAMADO FINAL: BOTÓN GRANDE */}
    <section className="py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-[#0f3b6b] via-[#16788a] to-[#2e9d5b] px-6 py-14 sm:py-16 text-center text-white shadow-[0_24px_60px_-24px_rgba(15,59,107,0.6)]">
        <div className="pointer-events-none absolute -bottom-24 -left-10 w-80 h-80 rounded-full bg-lime-300/20 blur-3xl" />
        <div className="relative">
          <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">¿Listo para tener tu SG-SST al día?</h2>
          <p className="mt-4 text-white/85 max-w-2xl mx-auto">
            Habla con uno de nuestros consultores expertos y recibe una propuesta a la medida de tu empresa.
          </p>
          <CtaButton size="lg" className="mt-9" />
        </div>
      </div>
    </section>

    <footer className="pb-10 px-4 text-center text-xs text-slate-500">
      © {new Date().getFullYear()} AGAE SOLUTIONS S.A.S. · Bogotá D.C., Colombia · ventas@agaesolutions.com
    </footer>
  </main>
);
