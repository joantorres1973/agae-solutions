'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  ArrowRight,
  X,
  Volume2,
  VolumeX,
  Zap,
  RotateCcw,
  Sliders,
  ChevronRight,
  ArrowLeft,
  Move,
  Flame,
  Wand2,
  Eye,
  CheckCircle2
} from 'lucide-react';

type GeniePhase = 'idle' | 'portal_entrance' | 'settled' | 'speaking' | 'farewell' | 'disappearing' | 'hidden';

interface DialogStep {
  id: number;
  text: string;
  highlightButton: boolean;
  duration: number; // in milliseconds
}

const DIALOG_SEQUENCE: DialogStep[] = [
  {
    id: 1,
    text: '¡Hola! 👋 Qué gusto saludarte. Soy Jeimy, tu consultora HSEQ en AGAE SOLUTIONS.',
    highlightButton: false,
    duration: 4800
  },
  {
    id: 2,
    text: '¿Sabías que cada empresa tiene requisitos diferentes según sus riesgos y número de sedes? No tienes que pagar de más.',
    highlightButton: false,
    duration: 5200
  },
  {
    id: 3,
    text: 'Para conocer tu cotización exacta a la medida y diagnosticar tus 60 estándares en 2 minutos, ¡perfila tu empresa aquí!',
    highlightButton: false,
    duration: 5200
  },
  {
    id: 4,
    text: '¡Mira arriba! 👆 Haz clic en el botón verde "Solicita una cotización" o aquí en mi botón para comenzar. ¡Te espero adentro!',
    highlightButton: true,
    duration: 7500
  }
];

export default function DemoAvatarGeniePage() {
  const [phase, setPhase] = useState<GeniePhase>('portal_entrance');
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ mouseX: 0, mouseY: 0, initialX: 0, initialY: 0 });

  const currentStep = DIALOG_SEQUENCE[currentStepIndex];

  // Web Audio Genie Magical Chimes
  const playGenieChime = (type: 'entrance' | 'disappear' | 'bubble') => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();

      if (type === 'entrance') {
        // Magical rising harp arpeggio: C5, E5, G5, B5, C6, E6
        const freqs = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
        freqs.forEach((f, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, ctx.currentTime + i * 0.09);
          gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.09);
          gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.09 + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.09 + 0.6);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + i * 0.09);
          osc.stop(ctx.currentTime + i * 0.09 + 0.7);
        });
      } else if (type === 'disappear') {
        // Gentle magical descending flutter: E6, C6, G5, E5, C5
        const freqs = [1318.51, 1046.5, 783.99, 659.25, 523.25];
        freqs.forEach((f, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, ctx.currentTime + i * 0.08);
          gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + i * 0.08 + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.5);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + i * 0.08);
          osc.stop(ctx.currentTime + i * 0.08 + 0.6);
        });
      }
    } catch {}
  };

  // Text to speech
  const speakText = (text: string) => {
    if (!soundEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const cleanText = text.replace(/[*_#👋👆👇]/g, '');
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'es-CO';
      utterance.rate = 1.02;
      utterance.pitch = 1.15;
      const voices = window.speechSynthesis.getVoices();
      const female = voices.find(v => v.lang.startsWith('es') && (v.name.includes('Sabina') || v.name.includes('Monica') || v.name.includes('Elena') || v.name.includes('Paulina')));
      if (female) utterance.voice = female;
      window.speechSynthesis.speak(utterance);
    } catch {}
  };

  // Master Entrance Flow
  const startEntranceSequence = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPhase('portal_entrance');
    setCurrentStepIndex(0);
    setPosition({ x: 0, y: 0 });
    playGenieChime('entrance');

    // 1. Entrance takes 1.6s to swirl and emerge
    const settleTimer = setTimeout(() => {
      setPhase('settled');
      
      // 2. Natural pause before speaking: she breathes, takes her place and looks at the visitor
      const speakTimer = setTimeout(() => {
        setPhase('speaking');
        runDialogStep(0);
      }, 900); // 900ms pause AFTER emergence!

      return () => clearTimeout(speakTimer);
    }, 1600);

    return () => clearTimeout(settleTimer);
  };

  // Run a dialog step
  const runDialogStep = (index: number) => {
    setCurrentStepIndex(index);
    speakText(DIALOG_SEQUENCE[index].text);

    const stepDuration = DIALOG_SEQUENCE[index].duration;

    const timer = setTimeout(() => {
      if (index < DIALOG_SEQUENCE.length - 1) {
        // Move to next step
        runDialogStep(index + 1);
      } else {
        // Finished all steps -> Farewell and disappear!
        setPhase('farewell');
        setTimeout(() => {
          triggerDisappear();
        }, 3200); // Give user time to see button, then vanish gracefully
      }
    }, stepDuration);

    return () => clearTimeout(timer);
  };

  // Disappear with reverse genie vortex
  const triggerDisappear = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPhase('disappearing');
    playGenieChime('disappear');

    setTimeout(() => {
      setPhase('hidden');
    }, 1400);
  };

  useEffect(() => {
    startEntranceSequence();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('a')) return;
    setIsDragging(true);
    dragStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      initialX: position.x,
      initialY: position.y
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.mouseX;
    const dy = e.clientY - dragStartRef.current.mouseY;
    setPosition({
      x: dragStartRef.current.initialX + dx,
      y: dragStartRef.current.initialY + dy
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  return (
    <div
      className="min-h-screen bg-slate-950 font-sans text-slate-100 select-none relative overflow-x-hidden"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      {/* ============================================================== */}
      {/* TOP TESTING TOOLBAR */}
      {/* ============================================================== */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-emerald-900/40 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-1.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-bold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a la Página Principal</span>
          </Link>
          <div className="h-4 w-px bg-slate-700 hidden sm:block" />
          <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-400 fill-emerald-400/20" />
            <span>Efecto Genio Cinemático & Avatar Animado (Sin Distorsión)</span>
          </span>
        </div>

        {/* Action Controls for Demo */}
        <div className="flex items-center gap-2">
          {/* Audio toggle */}
          <button
            onClick={() => setSoundEnabled(prev => !prev)}
            className={`p-2 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
              soundEnabled
                ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
            title="Activar o silenciar voz y acordes"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Voz & Sonido ON' : 'Silencio'}</span>
          </button>

          {/* Trigger Entrance */}
          <button
            onClick={startEntranceSequence}
            className="p-2 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/20 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reiniciar Efecto Genio</span>
          </button>

          {/* Force Disappear */}
          {phase !== 'hidden' && phase !== 'disappearing' && (
            <button
              onClick={triggerDisappear}
              className="p-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-700"
            >
              <span>Desaparecer Ahora</span>
            </button>
          )}
        </div>
      </header>

      {/* ============================================================== */}
      {/* SIMULATED REAL HOMEPAGE (AGAE SOLUTIONS) */}
      {/* ============================================================== */}
      <div className="relative bg-white text-slate-900 min-h-[92vh] overflow-hidden">
        
        {/* Real AGAE Navbar simulation */}
        <nav className="border-b border-slate-100 bg-white/95 backdrop-blur-md sticky top-0 z-20 px-6 sm:px-12 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/integral-360/agae-mark.webp" alt="AGAE" className="h-9 w-auto" />
            <div className="leading-tight border-l pl-3 border-slate-200">
              <span className="font-black text-slate-900 text-sm tracking-tight block">AGAE SOLUTIONS</span>
              <span className="text-[9px] text-slate-400 tracking-widest uppercase block">HSEQ · Integral 360+</span>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-6 text-xs font-bold text-slate-600">
            <span className="text-emerald-700 underline underline-offset-8">Inicio</span>
            <span className="hover:text-slate-900 cursor-pointer">Nosotros</span>
            <span className="hover:text-slate-900 cursor-pointer">Soluciones</span>
            <span className="hover:text-slate-900 cursor-pointer">Plataforma</span>
            <span className="hover:text-slate-900 cursor-pointer">Recursos</span>
            <span className="hover:text-slate-900 cursor-pointer">Contacto</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/integral-360"
              className="hidden sm:inline-flex py-2 px-3.5 rounded-xl bg-[#0f3b5f] text-white text-xs font-bold shadow-sm"
            >
              Portal Clientes
            </Link>

            {/* TARGET BUTTON: "Solicita una cotización >" WITH POWERFUL GLOW */}
            <div className="relative">
              <Link
                href="/?vista=wizard"
                className={`relative z-10 py-2.5 px-4 rounded-full text-xs font-black flex items-center gap-1.5 transition-all duration-300 shadow-md ${
                  currentStep.highlightButton && (phase === 'speaking' || phase === 'farewell')
                    ? 'bg-emerald-500 text-slate-950 scale-110 shadow-2xl shadow-emerald-500/80 ring-4 ring-emerald-300 ring-offset-2 animate-pulse'
                    : 'bg-[#22c55e] hover:bg-[#16a34a] text-white'
                }`}
              >
                <span>Solicita una cotización</span>
                <ChevronRight className="w-3.5 h-3.5 stroke-[3]" />
              </Link>

              {/* Pulsing beacon pointer when highlighted */}
              {currentStep.highlightButton && (phase === 'speaking' || phase === 'farewell') && (
                <div className="absolute -bottom-11 right-1/2 translate-x-1/2 whitespace-nowrap bg-emerald-700 text-white text-[11px] font-black px-3 py-1.5 rounded-xl shadow-2xl animate-bounce flex items-center gap-1.5 border border-emerald-400">
                  <Sparkles className="w-3.5 h-3.5 text-yellow-300 fill-yellow-300" />
                  <span>¡Haz clic aquí para cotizar!</span>
                </div>
              )}
            </div>
          </div>
        </nav>

        {/* Hero Section */}
        <div className="max-w-6xl mx-auto px-6 sm:px-12 py-10 sm:py-16 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold tracking-wide uppercase inline-block">
              Empresas más seguras, eficientes y sostenibles
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 leading-[1.15] tracking-tight">
              Soluciones integrales para una gestión empresarial{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-green-500">
                sin límites
              </span>
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
              En <strong>AGAE SOLUTIONS</strong> integramos Seguridad y Salud en el Trabajo, Gestión Ambiental, Seguridad Vial, Calidad e innovación tecnológica para impulsar el crecimiento responsable de tu empresa.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <div className="py-3 px-5 rounded-xl bg-[#0f3b5f] text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-[#0f3b5f]/20">
                <span>Conoce nuestras soluciones</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
              <div className="py-3 px-5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs">
                Explora la plataforma
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="p-4 rounded-3xl bg-gradient-to-br from-slate-100 to-emerald-50/50 border border-slate-200 shadow-xl overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/integral-360/plataforma.webp"
                alt="Plataforma AGAE"
                className="w-full h-auto drop-shadow-md rounded-2xl"
              />
              <div className="mt-3 p-3 rounded-xl bg-white border border-slate-200 text-xs flex items-center justify-between">
                <span className="font-bold text-slate-800">Una sola plataforma, múltiples soluciones</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  HSEQ 360+
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Cards preview */}
        <div className="max-w-6xl mx-auto px-6 sm:px-12 pb-16 grid grid-cols-2 md:grid-cols-4 gap-4 opacity-75 pointer-events-none">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
            <span className="font-black text-slate-900 block">Seguridad y Salud</span>
            <span className="text-[11px] text-slate-500 mt-1 block">SG-SST Dec. 1072</span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
            <span className="font-black text-slate-900 block">Gestión Ambiental</span>
            <span className="text-[11px] text-slate-500 mt-1 block">Dec. 1076 & PGIRS</span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
            <span className="font-black text-slate-900 block">Seguridad Vial</span>
            <span className="text-[11px] text-slate-500 mt-1 block">PESV Res. 40595</span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
            <span className="font-black text-slate-900 block">Sistemas ISO</span>
            <span className="text-[11px] text-slate-500 mt-1 block">9001, 14001, 45001</span>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* CINEMATIC GENIE AVATAR OVERLAY */}
      {/* ============================================================== */}
      {phase !== 'hidden' && (
        <div
          className="fixed z-50 transition-transform duration-75 cursor-grab active:cursor-grabbing pointer-events-auto"
          style={{
            left: `calc(50% + ${position.x}px)`,
            top: `calc(40% + ${position.y}px)`,
            transform: 'translate(-50%, -50%)'
          }}
          onMouseDown={handleMouseDown}
        >
          {/* 1. Magical Genie Lamp & Smoke Whirlwind Animation */}
          {(phase === 'portal_entrance' || phase === 'disappearing') && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center -z-10">
              {/* Expanding glowing energy aura */}
              <div
                className={`w-96 h-96 rounded-full bg-gradient-to-r from-emerald-400 via-teal-300 to-green-500 blur-3xl opacity-70 transition-all duration-1000 ${
                  phase === 'portal_entrance' ? 'scale-125 animate-pulse' : 'scale-0 opacity-0'
                }`}
              />
              {/* Swirling energy rings */}
              <div className="absolute w-72 h-72 rounded-full border-4 border-dashed border-emerald-300/80 animate-spin" />
              <div className="absolute w-56 h-56 rounded-full border-2 border-emerald-200/60 animate-ping" />
            </div>
          )}

          {/* 2. Character Body and Dialog Box */}
          <div
            className={`flex flex-col items-center relative transition-all ease-out ${
              phase === 'portal_entrance'
                ? 'scale-0 translate-y-48 rotate-[-12deg] opacity-0 blur-lg duration-1000'
                : phase === 'disappearing'
                ? 'scale-0 translate-y-48 rotate-[15deg] opacity-0 blur-lg duration-1000'
                : 'scale-100 translate-y-0 rotate-0 opacity-100 blur-0 duration-500'
            }`}
          >
            {/* SPEECH BUBBLE (Only appears AFTER emergence in 'speaking' or 'farewell' phase) */}
            {(phase === 'speaking' || phase === 'farewell') && (
              <div className="mb-2 max-w-[340px] sm:max-w-[400px] p-4 sm:p-5 rounded-3xl bg-white text-slate-900 shadow-[0_25px_60px_rgba(15,110,65,0.40)] border-3 border-emerald-400 relative animate-in fade-in zoom-in-90 slide-in-from-bottom-3 duration-400">
                
                {/* Header with Title and Close */}
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="font-black text-xs text-emerald-800 uppercase tracking-wider flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600 fill-emerald-500/20" />
                      <span>Jeimy · Consultora HSEQ</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                      {phase === 'farewell' ? '¡Hasta pronto!' : `${currentStepIndex + 1} de ${DIALOG_SEQUENCE.length}`}
                    </span>
                    <button
                      onClick={triggerDisappear}
                      className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                      title="Cerrar y desaparecer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Dialog Text */}
                <p className="text-xs sm:text-[13px] text-slate-800 font-semibold leading-relaxed min-h-[50px]">
                  {phase === 'farewell' ? '¡Te esperamos en AGAE SOLUTIONS para hacer crecer tu empresa! 👋✨' : currentStep.text}
                </p>

                {/* Direct CTA Action Button */}
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-col gap-2">
                  <Link
                    href="/?vista=wizard"
                    className={`w-full py-3 px-4 rounded-2xl font-black text-xs flex items-center justify-center gap-2 text-center transition-all transform hover:-translate-y-0.5 active:translate-y-0 shadow-lg cursor-pointer ${
                      currentStep.highlightButton || phase === 'farewell'
                        ? 'bg-gradient-to-r from-emerald-500 via-teal-600 to-green-600 text-white shadow-emerald-500/40 ring-4 ring-emerald-300 animate-pulse'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30'
                    }`}
                  >
                    <Zap className="w-4 h-4 fill-current shrink-0" />
                    <span>Solicitar Cotización & Diagnóstico Ahora</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </Link>

                  {/* Step indicators */}
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex gap-1.5">
                      {DIALOG_SEQUENCE.map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => runDialogStep(idx)}
                          className={`h-2 rounded-full transition-all ${
                            idx === currentStepIndex
                              ? 'w-6 bg-emerald-600'
                              : 'w-2 bg-slate-200 hover:bg-slate-400'
                          }`}
                          title={`Ir al mensaje ${idx + 1}`}
                        />
                      ))}
                    </div>

                    <span className="text-[10px] text-slate-400 flex items-center gap-1 font-semibold">
                      <Move className="w-3 h-3" /> Arrástrame donde quieras
                    </span>
                  </div>
                </div>

                {/* Speech Bubble Tail */}
                <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-5 h-5 bg-white border-b-3 border-r-3 border-emerald-400 transform rotate-45" />
              </div>
            )}

            {/* 3. AVATAR BODY WITH ORGANIC TALKING GESTURES (NATURAL FACE) */}
            <div className="relative group">
              
              {/* Dynamic container with talking gesture motions */}
              <div
                className={`relative w-48 sm:w-56 h-[320px] sm:h-[370px] transition-transform duration-300 ${
                  phase === 'speaking'
                    ? 'animate-[wiggle_3s_ease-in-out_infinite]'
                    : 'animate-[bounce_4s_ease-in-out_infinite]'
                }`}
                style={{
                  transformOrigin: 'bottom center'
                }}
              >
                {/* 100% Clean, Natural, Unaltered Beautiful Avatar Image */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/avatar-jeimy-transparent.png"
                  alt="Jeimy - Consultora HSEQ"
                  className="w-full h-full object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,0.35)]"
                  draggable={false}
                />

                {/* Magical Genie Swirling Mist at her feet */}
                <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-36 h-10 pointer-events-none">
                  <div className="w-full h-full rounded-full bg-gradient-to-r from-emerald-400/30 via-teal-300/40 to-green-400/30 blur-md animate-pulse" />
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-emerald-400 text-xs opacity-75 animate-bounce">
                    ✨ 💨 ✨
                  </div>
                </div>

                {/* Draggable tooltip helper */}
                <div className="absolute -top-2 right-2 bg-slate-900/80 text-white p-1 rounded-full text-[10px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 px-2 shadow">
                  <Move className="w-3 h-3" />
                  <span>Mover</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* FLOATING CORNER RE-TRIGGER BADGE (When Avatar Disappears) */}
      {/* ============================================================== */}
      {phase === 'hidden' && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <button
            onClick={startEntranceSequence}
            className="p-3 pr-5 rounded-full bg-gradient-to-r from-emerald-500 via-teal-600 to-green-600 text-white font-black text-xs shadow-2xl shadow-emerald-500/50 flex items-center gap-3 hover:scale-105 transition-all cursor-pointer border-2 border-white/40"
          >
            <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-white shadow bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/avatar-jeimy-transparent.png"
                alt="Jeimy"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="text-left">
              <span className="block font-black text-xs text-white">¿Deseas Asesoría?</span>
              <span className="block text-[10px] text-emerald-100 font-semibold">¡Llamar a Jeimy! 👋</span>
            </div>
          </button>
        </div>
      )}

      {/* Global CSS for lifelike talking and wiggle motion */}
      <style jsx global>{`
        @keyframes wiggle {
          0%, 100% {
            transform: translateY(0px) rotate(0deg);
          }
          20% {
            transform: translateY(-5px) rotate(-1.5deg);
          }
          40% {
            transform: translateY(-2px) rotate(1.2deg);
          }
          60% {
            transform: translateY(-6px) rotate(-0.8deg);
          }
          80% {
            transform: translateY(-1px) rotate(1deg);
          }
        }
      `}</style>
    </div>
  );
}
