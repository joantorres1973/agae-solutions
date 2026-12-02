'use client';

import React, { useState } from 'react';
import { publicLinkTenantKey } from '@/lib/qr-reports-storage';
import {
  Share2,
  Copy,
  Check,
  Mail,
  MessageSquare,
  QrCode,
  ExternalLink,
  GraduationCap,
  Clock,
  Award,
  Users,
  X,
  Sparkles,
  Send
} from 'lucide-react';
import { VirtualCourse, TrainingPlanActivity, InductionPackage } from '@/types/training';

interface VirtualCourseShareModalProps {
  course: VirtualCourse | null;
  activity?: TrainingPlanActivity | null;
  induction?: InductionPackage | null;
  organizationName: string;
  organizationNit?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const VirtualCourseShareModal: React.FC<VirtualCourseShareModalProps> = ({
  course,
  activity,
  induction,
  organizationName,
  organizationNit,
  isOpen,
  onClose
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);

  if (!isOpen || !course) return null;

  // Build the public link to the course (uses ?aula= query param supported by portal router)
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://agaesolutions.com';
  const linkTenant = publicLinkTenantKey(organizationNit);
  const nitQuery = linkTenant ? `&nit=${encodeURIComponent(linkTenant)}` : '';
  const coursePublicUrl = induction
    ? `${origin}/?aula=${encodeURIComponent(course.code || course.id)}&doc=${encodeURIComponent(induction.workerDocNumber)}&ind=${encodeURIComponent(induction.id)}${nitQuery}`
    : `${origin}/?aula=${encodeURIComponent(course.code || course.id)}${nitQuery}`;

  const isInduction = Boolean(induction);
  const courseTitle = induction
    ? `${induction.type === 'INDUCCION' ? 'Inducción de Nuevo Ingreso' : 'Reinducción Periódica Anual'} en SG-SST - ${course.title}`
    : activity?.topic || course.title;
  const courseObjective = induction
    ? `Socializar y evaluar los conocimientos obligatorios en prevención de riesgos laborales y normatividad SG-SST para ${induction.workerName}.`
    : activity?.objective || course.objective;
  const courseDuration = course.durationMinutes || (activity?.estimatedDurationHours ? activity.estimatedDurationHours * 60 : 60);

  // Preformatted WhatsApp Message
  const whatsappMessage = induction
    ? `🚨 *${induction.type === 'INDUCCION' ? 'INDUCCIÓN OBLIGATORIA' : 'REINDUCCIÓN OBLIGATORIA'} EN SG-SST* 🚨

👤 *Colaborador:* ${induction.workerName}
🆔 *C.C.:* ${induction.workerDocNumber}
💼 *Cargo:* ${induction.workerPosition}
🏢 *Empresa:* ${organizationName}
📚 *Módulo:* ${course.title}
⏱️ *Duración estimada:* ${courseDuration} minutos
🏆 *Calificación mínima aprobatoria:* ${course.minPassingPercentage}%
📅 *Fecha límite:* ${induction.dueDate}

👉 *Ingresa y completa tu inducción interactiva aquí:*
${coursePublicUrl}

✅ Al completar el video interactivo y aprobar la evaluación (≥ ${course.minPassingPercentage}%), el sistema emitirá automáticamente tu *Certificado Digital con Código QR* y registrará tu inducción en el expediente laboral (Dec. 1072 de 2015 Art. 2.2.4.6.11).
_¡Bienvenido(a) y gracias por tu compromiso con la seguridad y la salud en el trabajo!_`
    : `🚨 *CAPACITACIÓN OBLIGATORIA SG-SST* 🚨

🏢 *Empresa:* ${organizationName}
📚 *Tema:* ${courseTitle}
🎯 *Objetivo:* ${courseObjective}
⏱️ *Duración estimada:* ${courseDuration} minutos
🏆 *Calificación mínima:* ${course.minPassingPercentage}%

👉 *Ingresa y presenta tu evaluación interactiva aquí:*
${coursePublicUrl}

✅ Al aprobar la evaluación, obtendrás tu *Certificado Digital con Código QR* válido para tu expediente del SG-SST.
_¡Tu participación es clave para la prevención de accidentes y el autocuidado!_`;

  // Preformatted Email Subject & Body
  const emailSubject = induction
    ? `${induction.type === 'INDUCCION' ? 'Inducción Obligatoria' : 'Reinducción Periódica'} SG-SST: ${induction.workerName} - ${organizationName}`
    : `Capacitación Obligatoria SG-SST: ${courseTitle} - ${organizationName}`;

  const emailBody = induction
    ? `Estimado(a) ${induction.workerName},

Le notificamos la asignación formal de su ${induction.type === 'INDUCCION' ? 'Inducción en SG-SST de Nuevo Ingreso' : 'Reinducción Periódica Anual'} conforme al Decreto 1072 de 2015 Art. 2.2.4.6.11.

• Empresa: ${organizationName}
• Cargo: ${induction.workerPosition}
• Identificación: ${induction.workerDocNumber}
• Curso Aula Virtual: ${course.title}
• Duración estimada: ${courseDuration} minutos
• Puntaje mínimo aprobatorio: ${course.minPassingPercentage}%
• Fecha límite para realizarla: ${induction.dueDate}

Para ingresar al Aula Virtual interactiva y presentar su evaluación, haga clic en el siguiente enlace:
${coursePublicUrl}

Al aprobar la evaluación con mínimo el ${course.minPassingPercentage}%, el sistema emitirá automáticamente su Certificado Digital con código QR y registrará la constancia en su expediente laboral.

Cordialmente,
Equipo de Seguridad y Salud en el Trabajo (SG-SST)
${organizationName}`
    : `Estimado(a) colaborador(a),

Le invitamos a realizar la capacitación obligatoria del Sistema de Gestión de la Seguridad y Salud en el Trabajo (SG-SST):

• Tema: ${courseTitle}
• Objetivo: ${courseObjective}
• Duración: ${courseDuration} minutos
• Calificación mínima aprobatoria: ${course.minPassingPercentage}%

Por favor ingrese al siguiente enlace para ver el video interactivo y presentar la evaluación de conocimientos:
${coursePublicUrl}

Al finalizar y aprobar, su certificado digital será registrado automáticamente en su expediente laboral.

Cordialmente,
Equipo de Seguridad y Salud en el Trabajo (SG-SST)
${organizationName}`;

  // Copy Link handler
  const handleCopyLink = () => {
    navigator.clipboard.writeText(coursePublicUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  // Copy Message handler
  const handleCopyMessage = () => {
    navigator.clipboard.writeText(whatsappMessage);
    setCopiedMessage(true);
    setTimeout(() => setCopiedMessage(false), 2500);
  };

  // WhatsApp share
  const handleShareWhatsApp = () => {
    const encoded = encodeURIComponent(whatsappMessage);
    window.open(`https://api.whatsapp.com/send?text=${encoded}`, '_blank');
  };

  // Email share
  const handleShareEmail = () => {
    const mailto = `mailto:?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
    window.open(mailto, '_blank');
  };

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(coursePublicUrl)}&margin=10`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 my-8 text-xs">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-md">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-800 flex items-center gap-1">
                  <GraduationCap className="w-3 h-3" /> Aula Virtual AGAE
                </span>
                <span className="text-[11px] font-mono text-slate-400 font-bold">
                  {course.code}
                </span>
              </div>
              <h3 className="font-black text-slate-900 text-base leading-tight mt-0.5">
                {induction ? `Compartir Enlace de ${induction.type === 'INDUCCION' ? 'Inducción' : 'Reinducción'}` : 'Compartir Enlace de Capacitación'}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Course Info Summary Box */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
          <h4 className="font-black text-slate-900 text-xs sm:text-sm leading-snug">
            {courseTitle}
          </h4>
          <p className="text-slate-600 text-[11px] line-clamp-2 italic">
            {courseObjective}
          </p>

          <div className="flex items-center gap-4 text-[11px] text-slate-600 pt-2 border-t border-slate-200/80 flex-wrap">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <strong>{courseDuration}</strong> min
            </span>
            <span className="flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-amber-500" />
              Min. <strong>{course.minPassingPercentage}%</strong> para aprobar
            </span>
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-indigo-500" />
              Evaluación interactiva en línea
            </span>
          </div>
        </div>

        {/* Direct Link & Copy */}
        <div className="space-y-1.5">
          <label className="font-bold text-slate-700 block">
            Enlace Directo para los Colaboradores:
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={coursePublicUrl}
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-mono text-[11px] select-all focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              onClick={handleCopyLink}
              className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 text-xs transition-all shadow-sm ${
                copiedLink
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-800 hover:bg-slate-900 text-white'
              }`}
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Primary Share Buttons: WhatsApp & Email */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {/* WhatsApp Button */}
          <button
            onClick={handleShareWhatsApp}
            className="flex items-center justify-center gap-2.5 p-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs shadow-md transition-all active:scale-95 group"
          >
            <MessageSquare className="w-4 h-4 fill-white group-hover:scale-110 transition-transform" />
            <span>Enviar por WhatsApp</span>
          </button>

          {/* Email Button */}
          <button
            onClick={handleShareEmail}
            className="flex items-center justify-center gap-2.5 p-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-black text-xs shadow-md transition-all active:scale-95 group"
          >
            <Mail className="w-4 h-4 group-hover:scale-110 transition-transform" />
            <span>Enviar por Correo</span>
          </button>
        </div>

        {/* QR Code and Full Text Copy Bar */}
        <div className="border border-slate-200 rounded-xl p-3.5 bg-gradient-to-r from-slate-50 to-indigo-50/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-white p-1 rounded-lg border border-slate-200 shadow-sm shrink-0">
              {/* QR Image */}
              <img
                src={qrImageUrl}
                alt="Código QR del Curso"
                className="w-14 h-14 object-contain rounded"
              />
            </div>
            <div>
              <span className="font-black text-slate-800 text-xs block">
                Código QR para Carteleras o Folletos
              </span>
              <p className="text-[11px] text-slate-500 leading-tight">
                Los trabajadores pueden escanearlo con la cámara del celular y responder la evaluación.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 shrink-0">
            <button
              onClick={handleCopyMessage}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-[11px] flex items-center gap-1 shadow-sm"
              title="Copiar texto formateado completo para Teams, Slack o Telegram"
            >
              {copiedMessage ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedMessage ? '¡Texto Copiado!' : 'Copiar Texto'}</span>
            </button>
            <a
              href={coursePublicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px] flex items-center gap-1 text-center justify-center"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Abrir Aula</span>
            </a>
          </div>
        </div>

        {/* Footer info note */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-start gap-2 text-emerald-900 text-[11px]">
          <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <strong>Sincronización Automática:</strong> Cuando los colaboradores completen el video y aprueben el cuestionario interactivo, podrás hacer clic en <em>&quot;Sincronizar Evaluaciones&quot;</em> en la tabla para actualizar la cobertura y registrar las calificaciones en tiempo real.
          </div>
        </div>
      </div>
    </div>
  );
};
