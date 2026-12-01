'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/store';
import {
  HelpCircle,
  BookOpen,
  MessageSquare,
  Phone,
  Mail,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Zap,
  HardHat,
  Car,
  Leaf,
  Award,
  Layers,
  Search
} from 'lucide-react';

interface FaqItem {
  q: string;
  a: string;
  category: 'GENERAL' | 'SST' | 'ACPM' | 'INSPECCIONES';
}

const FAQS: FaqItem[] = [
  {
    category: 'GENERAL',
    q: '¿Cómo funciona el principio «Un dato → Múltiples usos» en AGAE SOLUTIONS?',
    a: 'En AGAE SOLUTIONS nunca registras dos veces la misma información. Un hallazgo levantado en una inspección o reporte ciudadano se enlaza directamente a la Matriz central de ACPM; las actividades del Plan Anual alimentan automáticamente la bandeja de Mi Gestión; y las evidencias cargadas son consultables desde auditorías, estándares y el listado maestro sin duplicar archivos.'
  },
  {
    category: 'SST',
    q: '¿Cómo determina la plataforma si mi empresa debe cumplir 7, 21 o 60 estándares?',
    a: 'El Motor Inteligente de Caracterización evalúa automáticamente tu número total de trabajadores y la clase de riesgo ARL conforme a la Resolución 0312 de 2019. Si tu empresa tiene hasta 10 trabajadores y riesgo I-III aplica 7 estándares; de 11 a 50 trabajadores con riesgo I-III aplica 21 estándares; y más de 50 trabajadores o riesgo IV-V aplica los 60 estándares.'
  },
  {
    category: 'ACPM',
    q: '¿Cuándo se considera cerrada y eficaz una acción correctiva (ACPM)?',
    a: 'Una acción ACPM no se cierra únicamente al adjuntar una evidencia. Debe cumplirse el ciclo PHVA: 1) Análisis de causa raíz (5 Porqués / Ishikawa), 2) Ejecución del plan de acción, 3) Verificación de la eficacia en terreno por el responsable SST o COPASST certificando que el peligro no ha vuelto a materializarse.'
  },
  {
    category: 'INSPECCIONES',
    q: '¿Puedo realizar una inspección directamente desde la ficha de un activo?',
    a: 'Sí. En la sección de Activos puedes consultar cualquier equipo, vehículo o extintor y presionar «Ejecutar Inspección», lo cual abrirá el motor central de inspecciones precargando el activo y vinculando el resultado a su hoja de vida técnica.'
  }
];

export const HelpSupportModule: React.FC = () => {
  const { setActiveTab } = useApp();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [searchFaq, setSearchFaq] = useState('');

  const filteredFaqs = FAQS.filter(f =>
    (f.q || '').toLowerCase().includes(searchFaq.toLowerCase()) ||
    (f.a || '').toLowerCase().includes(searchFaq.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-md bg-teal-50 text-teal-700 border border-teal-200">
              Centro de Ayuda & Soporte HSEQ
            </span>
            <span className="text-xs text-slate-500 font-medium">
              Guía de Uso • Normatividad • Asesoría Especializada
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            ¿En qué podemos orientarte hoy?
          </h1>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
            Resuelve dudas sobre el funcionamiento de la plataforma, consulta la fundamentación legal de cada módulo o comunícate con el equipo de consultores HSEQ.
          </p>
        </div>
      </div>

      {/* Quick Guide Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="p-2 w-fit rounded-lg bg-orange-50 text-orange-600">
            <HardHat className="w-5 h-5" />
          </div>
          <h3 className="text-xs font-bold text-slate-900">SG-SST (Dec. 1072)</h3>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            Evaluación inicial, matriz legal, COPASST, presupuesto, plan de trabajo y estándares mínimos 0312.
          </p>
          <button
            onClick={() => setActiveTab('sst')}
            className="text-[11px] font-bold text-orange-600 hover:text-orange-700 block pt-1"
          >
            Ir al módulo →
          </button>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="p-2 w-fit rounded-lg bg-sky-50 text-sky-600">
            <Car className="w-5 h-5" />
          </div>
          <h3 className="text-xs font-bold text-slate-900">Seguridad Vial (PESV)</h3>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            24 pasos metodológicos de la Res. 40595 de 2022, hojas de vida de conductores, vehículos e inspecciones preoperacionales.
          </p>
          <button
            onClick={() => setActiveTab('pesv')}
            className="text-[11px] font-bold text-sky-600 hover:text-sky-700 block pt-1"
          >
            Ir al módulo →
          </button>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="p-2 w-fit rounded-lg bg-emerald-50 text-emerald-600">
            <Leaf className="w-5 h-5" />
          </div>
          <h3 className="text-xs font-bold text-slate-900">Gestión Ambiental</h3>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            Matriz de aspectos e impactos, programas de ahorro de agua/energía, gestión RESPEL y calculadora de huella de carbono.
          </p>
          <button
            onClick={() => setActiveTab('environmental')}
            className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 block pt-1"
          >
            Ir al módulo →
          </button>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="p-2 w-fit rounded-lg bg-purple-50 text-purple-600">
            <Award className="w-5 h-5" />
          </div>
          <h3 className="text-xs font-bold text-slate-900">Sistemas ISO Tri-Norma</h3>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            Estructura de Alto Nivel (HLS) compartida para ISO 9001, ISO 14001 e ISO 45001 sin duplicar auditorías ni matrices.
          </p>
          <button
            onClick={() => setActiveTab('iso')}
            className="text-[11px] font-bold text-purple-600 hover:text-purple-700 block pt-1"
          >
            Ir al módulo →
          </button>
        </div>
      </div>

      {/* FAQ & Support Channels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* FAQs */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Preguntas Frecuentes & Buenas Prácticas
              </h2>
              <p className="text-xs text-slate-500">
                Respuestas inmediatas a los procesos más comunes
              </p>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar duda..."
                value={searchFaq}
                onChange={e => setSearchFaq(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredFaqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={index}
                  className="border border-slate-200 rounded-xl overflow-hidden transition-colors"
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    className="w-full p-3.5 bg-slate-50 hover:bg-slate-100/80 flex items-center justify-between text-left gap-3 transition-colors text-xs font-bold text-slate-800"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="p-4 bg-white text-xs text-slate-600 leading-relaxed border-t border-slate-200 animate-in fade-in">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Support Channels */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="pb-3 border-b border-slate-200">
            <h2 className="text-sm font-bold text-slate-900">
              Canales de Soporte Directo
            </h2>
            <p className="text-xs text-slate-500">
              Atención personalizada para tu organización
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 bg-teal-50/60 rounded-xl border border-teal-200 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-teal-600 text-white shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-teal-900">Asistente IA Contextual</h3>
                <p className="text-teal-700 text-[11px] mt-0.5">
                  Haz clic en el botón flotante inferior para consultar dudas sobre cualquier pantalla activa.
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-slate-800 text-white shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Mesa de Ayuda HSEQ</h3>
                <p className="text-slate-600 text-[11px] mt-0.5">
                  soporte@agaesolutions.com
                </p>
                <span className="text-[10px] text-slate-400">Respuesta en menos de 2 horas hábiles</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-slate-800 text-white shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Línea de Asistencia</h3>
                <p className="text-slate-600 text-[11px] mt-0.5">
                  +57 (601) 745-8900 Ext. 104
                </p>
                <span className="text-[10px] text-slate-400">Lunes a Viernes 7:00 AM - 5:30 PM</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
