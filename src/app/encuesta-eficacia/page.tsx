'use client';

import React, { useState, useEffect } from 'react';
import {
  MessageSquareShare,
  CheckCircle2,
  ShieldCheck,
  Send,
  Building2,
  User,
  CreditCard,
  MapPin,
  Clock,
  Sparkles,
  HelpCircle
} from 'lucide-react';
import {
  pushSurveyResponseToServer,
  getStoredSurveyQuestions,
  SurveyQuestionItem,
  WorkerSurveyAnswerItem,
  DEFAULT_SURVEY_QUESTIONS
} from '@/lib/survey-storage';

export default function EncuestaEficaciaPage() {
  const [questions, setQuestions] = useState<SurveyQuestionItem[]>(DEFAULT_SURVEY_QUESTIONS);
  const [docNumber, setDocNumber] = useState('');
  const [fullName, setFullName] = useState('');
  const [site, setSite] = useState('Sede Principal - Operativa');
  const [answers, setAnswers] = useState<Record<string, 'SI' | 'PARCIAL' | 'NO'>>({});
  const [comments, setComments] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = getStoredSurveyQuestions();
      setQuestions(stored);

      // Intentar cargar preguntas sincronizadas del servidor
      fetch('/api/encuestas.php?accion=listar', { cache: 'no-store' })
        .then(res => res.json())
        .then(data => {
          if (data.ok && Array.isArray(data.questions) && data.questions.length > 0) {
            setQuestions(data.questions);
          }
        })
        .catch(() => {});
    }
  }, []);

  // Inicializar respuestas por defecto en SÍ
  useEffect(() => {
    const initial: Record<string, 'SI' | 'PARCIAL' | 'NO'> = {};
    questions.forEach(q => {
      initial[q.id] = 'SI';
    });
    setAnswers(initial);
  }, [questions]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docNumber.trim() || !fullName.trim()) {
      alert('Por favor ingrese su número de Cédula y Nombre Completo');
      return;
    }

    setIsSubmitting(true);

    const newResponse: WorkerSurveyAnswerItem = {
      id: `R-${Date.now()}`,
      workerDocument: docNumber.trim(),
      workerName: fullName.trim(),
      workerSite: site,
      submittedAt: new Date().toISOString().substring(0, 10),
      answers: { ...answers },
      comments: comments.trim() || undefined
    };

    try {
      await pushSurveyResponseToServer(newResponse);
    } catch (err) {
      console.warn('Error al transmitir encuesta al servidor:', err);
    }

    setIsSubmitting(false);
    setIsSuccess(true);
  };

  const handleReset = () => {
    setDocNumber('');
    setFullName('');
    setComments('');
    setIsSuccess(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-slate-100 flex flex-col items-center justify-center p-3 sm:p-6 font-sans">
      <div className="max-w-2xl w-full bg-white text-slate-800 rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
        
        {/* Encabezado Institucional */}
        <div className="bg-gradient-to-r from-teal-700 via-teal-800 to-emerald-800 text-white p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="p-3 bg-white/10 rounded-2xl backdrop-blur-xs border border-white/20">
              <MessageSquareShare className="w-7 h-7 text-teal-200" />
            </span>
            <div>
              <span className="text-[11px] font-mono tracking-widest uppercase text-teal-200 block font-bold">
                SG-SST • Estándar 2.5.1 • Dec. 1072 Art. 2.2.4.6.14
              </span>
              <h1 className="text-lg sm:text-xl font-black tracking-tight mt-0.5">
                Evaluación de Eficacia de Mecanismos de Comunicación
              </h1>
            </div>
          </div>
          <p className="text-xs text-teal-100 mt-2.5 leading-relaxed">
            Estimado colaborador: Esta breve encuesta permite a la empresa medir la eficacia y claridad de nuestros canales de seguridad y salud en el trabajo. Solo requiere registrar su documento y nombre.
          </p>
        </div>

        {/* Formulario o Pantalla de Éxito */}
        {isSuccess ? (
          <div className="p-8 text-center space-y-5 animate-in zoom-in-95">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-black text-slate-900">¡Encuesta Registrada Exitosamente!</h2>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Agradecemos su participación, <strong className="text-slate-800">{fullName}</strong>. Su opinión ha sido consolidada en la ficha técnica de eficacia del SG-SST.
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-teal-50 border border-teal-200 text-xs text-teal-900 inline-block font-mono">
              Fecha de Registro: {new Date().toLocaleDateString('es-CO')} • C.C. {docNumber}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleReset}
                className="px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs transition-colors shadow-md shadow-teal-700/20"
              >
                Registrar Otra Respuesta
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6 text-xs">
            
            {/* Datos Básicos del Trabajador */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <span className="font-bold text-slate-800 block text-xs flex items-center gap-1.5">
                <User className="w-4 h-4 text-teal-700" />
                Datos del Colaborador Evaluador:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Número de Cédula (C.C.): <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <CreditCard className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={docNumber}
                      onChange={(e) => setDocNumber(e.target.value)}
                      placeholder="ej: 1014285741"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-teal-500 bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Nombre y Apellidos Completos: <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="ej: Carlos Andrés Mendoza"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Preguntas de Evaluación */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="font-black text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-teal-700" />
                  Preguntas de Valoración de Eficacia ({questions.length})
                </span>
                <span className="text-[10px] text-slate-500">Seleccione una opción por cada pregunta</span>
              </div>

              {questions.map((q, idx) => (
                <div key={q.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5 hover:border-teal-300 transition-colors">
                  <div className="flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-teal-700 text-white font-black text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div>
                      <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block">
                        {q.dimension}
                      </span>
                      <p className="font-semibold text-slate-800 text-xs mt-0.5 leading-snug">
                        {q.text}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 pl-8">
                    {[
                      { val: 'SI', label: 'Sí (Totalmente)', color: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300 active-emerald' },
                      { val: 'PARCIAL', label: 'Parcialmente', color: 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300 active-amber' },
                      { val: 'NO', label: 'No (Desconozco)', color: 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-300 active-rose' }
                    ].map(opt => {
                      const isSelected = answers[q.id] === opt.val;
                      return (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setAnswers(prev => ({ ...prev, [q.id]: opt.val as any }))}
                          className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition-all text-center ${
                            isSelected
                              ? opt.val === 'SI'
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                                : opt.val === 'PARCIAL'
                                ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                                : 'bg-rose-600 text-white border-rose-600 shadow-sm'
                              : `${opt.color} text-slate-700`
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Comentarios y Sugerencias */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                ¿Tiene alguna sugerencia para mejorar la comunicación de seguridad y salud? (Opcional):
              </label>
              <textarea
                rows={2}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Escriba aquí sus comentarios o necesidades de información preventiva..."
                className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 bg-white"
              />
            </div>

            {/* Botón de Envío */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-600 disabled:bg-slate-400 text-white font-bold text-sm shadow-lg shadow-teal-700/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <span>Registrando respuesta...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Enviar Encuesta de Eficacia</span>
                  </>
                )}
              </button>
            </div>

          </form>
        )}

        <div className="p-3 bg-slate-100 border-t border-slate-200 text-center text-[11px] text-slate-500">
          Plataforma Segura AGASolutions • Garantía de Confidencialidad y Mejora Continua SG-SST
        </div>
      </div>
    </div>
  );
}
