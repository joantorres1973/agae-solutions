// src/app/video-explicativo/page.tsx
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  MousePointerClick,
  ArrowLeft,
  Video,
  CheckCircle2,
  ShieldAlert,
  Users,
  AlertTriangle,
  ClipboardCheck,
  FolderArchive,
  Wrench,
  GraduationCap,
  BarChart3,
  ShoppingCart
} from 'lucide-react';

interface TourChapter {
  id: string;
  num: string;
  moduleTitle: string;
  standardTag: string;
  captionTitle: string;
  captionText: string;
  voiceText: string;
  sidebarIndex: number;
  // Foco de cámara en porcentaje (0..100) sobre el escenario vectorial 16:9
  focusX: number;
  focusY: number;
  zoomScale: number;
  accentColor: string;
  ctaLabel: string;
  kpis: Array<{ label: string; value: string; tone: string }>;
  rows: Array<{ code: string; title: string; detail: string; status: string }>;
}

const TOUR_CHAPTERS: TourChapter[] = [
  {
    id: 'workers',
    num: '01',
    moduleTitle: 'Base Maestra de Trabajadores',
    standardTag: 'Directorio 360° • Encuesta 3.1.1',
    captionTitle: 'Carga masiva desde Excel y registro individual persistente',
    captionText: 'Administra expedientes 360°, organigrama dinámico y encuesta sociodemográfica por QR. Toda la empresa se sincroniza automáticamente con EPP, Salud, COPASST, ATEL y Capacitación.',
    voiceText: 'En la Base Maestra de Trabajadores registras a tu equipo desde Excel o uno a uno, alimentando automáticamente todos los módulos del sistema.',
    sidebarIndex: 2,
    focusX: 62,
    focusY: 68,
    zoomScale: 1.65,
    accentColor: '#059669',
    ctaLabel: '+ Registrar Individualmente',
    kpis: [
      { label: 'Total Activos', value: '48', tone: 'text-emerald-600' },
      { label: 'Alertas Documentales', value: '2', tone: 'text-amber-600' },
      { label: 'Capacitaciones Aprobadas', value: '94%', tone: 'text-sky-600' },
      { label: 'Entregas de EPP', value: '48', tone: 'text-orange-600' }
    ],
    rows: [
      { code: 'TRAB-001', title: 'María Alejandra López', detail: 'Asistente Administrativo • Sede Principal', status: 'ACTIVO' },
      { code: 'TRAB-002', title: 'Carlos Andrés Gómez', detail: 'Operario Laminadora • Producción', status: 'ACTIVO' },
      { code: 'TRAB-003', title: 'Jeimy Alejandra Torres', detail: 'Directora SG-SST • Dirección', status: 'ACTIVO' }
    ]
  },
  {
    id: 'iperv',
    num: '02',
    moduleTitle: 'Matriz IPERV (GTC 45 + IA)',
    standardTag: 'Estándar 4.1.1 • Dec. 1072 / Res. 0312',
    captionTitle: 'Identificación de peligros con IA, auditoría y Excel',
    captionText: 'Valora ND, NE, NP y NR bajo GTC 45, recibe sugerencias ilimitadas de peligros con Gemini IA según tu actividad CIIU, audita fórmulas y descarga en Excel.',
    voiceText: 'En la Matriz IPERV identificas peligros con apoyo de inteligencia artificial, valoras riesgos bajo GTC 45 y exportas la matriz oficial a Excel.',
    sidebarIndex: 3,
    focusX: 83,
    focusY: 43,
    zoomScale: 1.75,
    accentColor: '#059669',
    ctaLabel: '+ Registrar peligro',
    kpis: [
      { label: 'Peligros Identificados', value: '9', tone: 'text-slate-900' },
      { label: 'Riesgos Altos', value: '9', tone: 'text-rose-600' },
      { label: 'En Intervención', value: '8', tone: 'text-amber-600' },
      { label: 'Controles Verificados', value: '1', tone: 'text-emerald-600' }
    ],
    rows: [
      { code: 'PEL-009', title: 'Manipulación manual de cargas — Logística', detail: 'Desórdenes musculoesqueléticos • NR 450 (Alto)', status: 'Verificada' },
      { code: 'PEL-001', title: 'Biomecánico (Postura sedente prolongada)', detail: 'Dirección y Gestión Administrativa • NR 150', status: 'En ejecución' },
      { code: 'PEL-002', title: 'Mecánico — Partes rotativas en Laminadora', detail: 'Atrapamiento / Corte • NR 360 (Alto)', status: 'En ejecución' }
    ]
  },
  {
    id: 'epp',
    num: '03',
    moduleTitle: 'Matriz Inteligente de EPP con IA',
    standardTag: 'Estándar 4.2.6 • Análisis Dinámico',
    captionTitle: 'Recomendación técnica por cargo, máquina y riesgo',
    captionText: 'Consulta automáticamente Trabajadores, IPERV y Activos; la IA sugiere EPP con norma verificable y alerta incompatibilidades (ej. guantes en partes rotativas).',
    voiceText: 'La Matriz Inteligente de EPP analiza cada cargo, riesgo y maquinaria para recomendar protección certificada que luego exportas en Excel de cuatro hojas.',
    sidebarIndex: 3,
    focusX: 78,
    focusY: 20,
    zoomScale: 1.7,
    accentColor: '#4f46e5',
    ctaLabel: 'Descargar matriz general en Excel',
    kpis: [
      { label: 'Cargos Evaluados', value: '6', tone: 'text-indigo-600' },
      { label: 'EPP Aprobados', value: '18', tone: 'text-emerald-600' },
      { label: 'Alertas Maquinaria', value: '2', tone: 'text-amber-600' },
      { label: 'Libro Excel', value: '4 Hojas', tone: 'text-slate-900' }
    ],
    rows: [
      { code: 'EPP-01', title: 'Operario Laminadora — Protección Visual', detail: 'Gafas policarbonato ANSI Z87.1 • Sin partes sueltas', status: 'APROBADO' },
      { code: 'EPP-02', title: 'Operario Laminadora — Protección Auditiva', detail: 'Tapa oídos inserción NRR 25 dB • ANSI S3.19', status: 'APROBADO' },
      { code: 'EPP-03', title: 'Logística — Calzado de Seguridad', detail: 'Puntera compuesta dieléctrica NTC 2257', status: 'APROBADO' }
    ]
  },
  {
    id: 'assets',
    num: '04',
    moduleTitle: 'Inventario y Mantenimiento de Activos',
    standardTag: 'Estándar 4.2.5 • Hojas de Vida y QR',
    captionTitle: 'Rótulos QR, checklist con IA e inspecciones en planta',
    captionText: 'Cada máquina como MAQ-01 Laminadora cuenta con ficha técnica, cronograma preventivo/correctivo, checklist IA específico y ejecución desde celular por código QR.',
    voiceText: 'En Activos controlas maquinaria como la laminadora mediante rótulos QR, mantenimientos preventivos e inspecciones desde cualquier celular.',
    sidebarIndex: 8,
    focusX: 38,
    focusY: 60,
    zoomScale: 1.8,
    accentColor: '#0d9488',
    ctaLabel: 'Inspeccionar MAQ-01',
    kpis: [
      { label: 'Activos Registrados', value: '14', tone: 'text-slate-900' },
      { label: 'Checklists IA', value: '14', tone: 'text-indigo-600' },
      { label: 'Inspecciones QR', value: '28', tone: 'text-emerald-600' },
      { label: 'Mantenimientos', value: '9', tone: 'text-sky-600' }
    ],
    rows: [
      { code: 'MAQ-01', title: 'Laminadora — Producción primer piso', detail: 'Sede Principal • Próxima inspección: 2026-12-17', status: 'OPERATIVO' },
      { code: 'EXT-04', title: 'Extintor Multipropósito ABC 20 lb', detail: 'Pasillo Bodega • Recarga vigente', status: 'OPERATIVO' },
      { code: 'CAR-02', title: 'Estibador Hidráulico Manual', detail: 'Zona Despacho • Checklist semanal', status: 'EN REVISION' }
    ]
  },
  {
    id: 'inspections',
    num: '05',
    moduleTitle: 'Inspecciones de Seguridad y Códigos QR',
    standardTag: 'Estándar 4.2.4 • Plantillas Propias y PDF',
    captionTitle: 'Crea plantillas propias, ejecuta por QR y descarga PDF',
    captionText: 'Ejecuta listas de chequeo propias o de biblioteca desde el celular, reprograma automáticamente la próxima fecha en el Plan Anual y descarga el informe PDF.',
    voiceText: 'En Inspecciones creas tus propias plantillas, las ejecutas escaneando el código QR y descargas al instante el acta oficial en PDF.',
    sidebarIndex: 4,
    focusX: 84,
    focusY: 56,
    zoomScale: 1.85,
    accentColor: '#0284c7',
    ctaLabel: 'Ver reporte PDF (V001)',
    kpis: [
      { label: 'Plantillas Activas', value: '13', tone: 'text-slate-900' },
      { label: 'Conformidad Promedio', value: '100%', tone: 'text-emerald-600' },
      { label: 'Vinculadas al PAT', value: '100%', tone: 'text-sky-600' },
      { label: 'Versión Documental', value: 'V001', tone: 'text-indigo-600' }
    ],
    rows: [
      { code: 'INS-2026-0001', title: 'Puestos de trabajo y ergonomía', detail: 'Sede Principal • Fisioterapeuta SST • 100%', status: 'REALIZADA' },
      { code: 'PLANT-INS-935', title: 'Inspección de agua (Plantilla propia)', detail: 'Frecuencia Semanal • QR personalizado activo', status: 'PROGRAMADA' },
      { code: 'INS-2026-0002', title: 'Inspección preoperacional Laminadora', detail: 'Área Producción • Hallazgos a ACPM', status: 'REALIZADA' }
    ]
  },
  {
    id: 'health',
    num: '06',
    moduleTitle: 'Gestión de la Salud e Incapacidades',
    standardTag: 'Estándar 3.1.4 • Ausentismo Médico',
    captionTitle: 'Incapacidades conectadas automáticamente a Indicadores',
    captionText: 'Registra incapacidades una sola vez seleccionando al trabajador; AGAE calcula los días, protege soportes reservados y actualiza el indicador de Ausentismo.',
    voiceText: 'En Gestión de Salud registras exámenes médicos e incapacidades una sola vez, alimentando automáticamente el indicador central de ausentismo.',
    sidebarIndex: 9,
    focusX: 72,
    focusY: 20,
    zoomScale: 1.75,
    accentColor: '#059669',
    ctaLabel: '5. Incapacidades y Ausentismo',
    kpis: [
      { label: 'Incapacidades Periodo', value: '2', tone: 'text-slate-900' },
      { label: 'Días Acumulados', value: '6 días', tone: 'text-rose-600' },
      { label: 'Activas / Finalizadas', value: '1 / 1', tone: 'text-sky-600' },
      { label: 'Indicador IND-0312-06', value: 'En línea', tone: 'text-emerald-600' }
    ],
    rows: [
      { code: 'AUS-2026-001', title: 'Carlos Gómez — Enfermedad general', detail: '2026-11-10 → 2026-11-12 (3 días) • EPS Sura', status: 'FINALIZADA' },
      { code: 'AUS-2026-002', title: 'María López — Incapacidad laboral', detail: '2026-11-21 → 2026-11-23 (3 días) • ARL', status: 'ACTIVA' }
    ]
  },
  {
    id: 'committees',
    num: '07',
    moduleTitle: 'COPASST y Comité de Convivencia (CCL)',
    standardTag: 'Res. 2013/1986 • Res. 3461/2025',
    captionTitle: 'Elecciones públicas, firma táctil y reserva documental',
    captionText: 'Realiza postulaciones y votaciones secretas por enlace público, firma actas en tablero táctil y protege los expedientes confidenciales del CCL con acceso auditado.',
    voiceText: 'En COPASST y Comité de Convivencia ejecutas votaciones por enlace público, firmas actas en tablero táctil y proteges la confidencialidad legal.',
    sidebarIndex: 9,
    focusX: 76,
    focusY: 56,
    zoomScale: 1.8,
    accentColor: '#0d9488',
    ctaLabel: 'Firma Táctil y PDF Oficial',
    kpis: [
      { label: 'Elección Pública', value: '2 Fases', tone: 'text-teal-600' },
      { label: 'Firma en Tablero', value: 'Táctil', tone: 'text-indigo-600' },
      { label: 'Reserva CCL', value: 'Auditada', tone: 'text-amber-600' },
      { label: 'Actas Oficiales', value: '10 PDFs', tone: 'text-emerald-600' }
    ],
    rows: [
      { code: 'ACTA-COP-01', title: 'Sesión Ordinaria COPASST — Noviembre', detail: 'Firmas manuscritas digitalizadas en tablero', status: 'FIRMADA' },
      { code: 'CCL-2026-001', title: 'Expediente Reservado CCL (Res. 3461)', detail: 'Acceso restringido a integrantes autorizados', status: 'EN SEGUIMIENTO' }
    ]
  },
  {
    id: 'atel',
    num: '08',
    moduleTitle: 'Investigación ATEL (5 Etapas + Voz IA)',
    standardTag: 'Res. 1401/2007 • Entrevista por Voz IA',
    captionTitle: 'Expediente guiado, reconstrucción y ACPM vinculada',
    captionText: 'Recupera automáticamente el reporte inicial, realiza entrevistas por voz con transcripción IA, aplica 5 Porqués, crea acciones en ACPM y descarga el PDF de 9 secciones.',
    voiceText: 'En Investigación ATEL guías todo el expediente en cinco etapas, con entrevista por voz asistida por IA, análisis de causas y PDF técnico.',
    sidebarIndex: 5,
    focusX: 83,
    focusY: 56,
    zoomScale: 1.8,
    accentColor: '#e11d48',
    ctaLabel: 'Continuar investigación (5 Etapas)',
    kpis: [
      { label: 'Etapas Guiadas', value: '5 Etapas', tone: 'text-rose-600' },
      { label: 'Consulta AGAE', value: '8 Módulos', tone: 'text-indigo-600' },
      { label: 'Entrevista Voz', value: 'IA Activa', tone: 'text-emerald-600' },
      { label: 'Informe Oficial', value: '9 Secciones', tone: 'text-slate-900' }
    ],
    rows: [
      { code: 'ATEL-2026-001', title: 'María Alejandra López — Incidente / Accidente', detail: 'Radicado FURAT-2026-001 • Plazo 15 días', status: 'EN INVESTIGACION' },
      { code: 'INV-LAM-01', title: 'Caso Laminadora — Revisión de Guardas', detail: 'Causa validada + Acción ACPM vinculada', status: 'VALIDADO' }
    ]
  },
  {
    id: 'audits',
    num: '09',
    moduleTitle: 'Auditorías Internas, ACPM y Listado Maestro',
    standardTag: '0312+1072 • ISO 45001 • Mi Agenda',
    captionTitle: 'Programa anual, checklists exclusivos e informe final PDF',
    captionText: 'Programa auditorías sincronizadas con Mi Agenda, ejecuta SG-SST Colombia o ISO 45001, envía hallazgos a ACPM y administra múltiples clientes.',
    voiceText: 'Finalmente, en Auditorías Internas planificas tu programa en Mi Agenda, evalúas checklists normativos, envías hallazgos a ACPM y emites el informe final.',
    sidebarIndex: 10,
    focusX: 78,
    focusY: 20,
    zoomScale: 1.75,
    accentColor: '#4338ca',
    ctaLabel: 'Programar Auditoría (Mi Agenda)',
    kpis: [
      { label: 'Checklists Exclusivos', value: '2 Normas', tone: 'text-indigo-600' },
      { label: 'Mi Agenda', value: 'Sincronizada', tone: 'text-emerald-600' },
      { label: 'Hallazgos ACPM', value: 'Directo', tone: 'text-rose-600' },
      { label: 'Listado Maestro', value: 'V001', tone: 'text-slate-900' }
    ],
    rows: [
      { code: 'AUD-2026-001', title: 'Auditoría SG-SST (Res. 0312 + Dec. 1072)', detail: 'Sincronizada en Mi Agenda • 16 criterios', status: 'EN EJECUCION' },
      { code: 'AUD-2026-002', title: 'Auditoría Interna ISO 45001:2018', detail: 'Capítulos 4 al 10 • Informe PDF V001', status: 'PROGRAMADA' }
    ]
  }
];

const SIDEBAR_MENU = [
  { label: 'Inicio', icon: BarChart3 },
  { label: 'Mi Agenda', icon: ClipboardCheck },
  { label: 'Trabajadores', icon: Users },
  { label: 'Riesgos & EPP', icon: AlertTriangle },
  { label: 'Inspecciones', icon: CheckCircle2 },
  { label: 'Reportes & ATEL', icon: ShieldAlert },
  { label: 'Acciones (ACPM)', icon: ClipboardCheck },
  { label: 'Listado Maestro', icon: FolderArchive },
  { label: 'Activos', icon: Wrench },
  { label: 'Salud / Comités', icon: GraduationCap },
  { label: 'Auditorías', icon: ShoppingCart }
];

export default function VideoExplicativoPage() {
  const [chapterIndex, setChapterIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 1.5 | 2>(1);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [isZoomed, setIsZoomed] = useState(false);
  const [clickRipple, setClickRipple] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const exportCanvasRef = useRef<HTMLCanvasElement>(null);
  const ch = TOUR_CHAPTERS[chapterIndex];

  // Detectar voces naturales / neuronales del navegador (Microsoft Online Natural / Google)
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith('es'));
      const sorted = [...all].sort((a, b) => {
        const score = (v: SpeechSynthesisVoice) =>
          (/natural|neural|online/i.test(v.name) ? 4 : 0) +
          (/google/i.test(v.name) ? 3 : 0) +
          (/co|colombia|salome|gonzalo/i.test(v.name + v.lang) ? 2 : 0);
        return score(b) - score(a);
      });
      setAvailableVoices(sorted);
      if (sorted.length > 0 && !selectedVoiceUri) {
        setSelectedVoiceUri(sorted[0].voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, [selectedVoiceUri]);

  // Narración con la mejor voz neuronal disponible
  useEffect(() => {
    if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(ch.voiceText);
    utter.lang = 'es-CO';
    utter.rate = speed === 1 ? 0.98 : speed * 0.95;
    utter.pitch = 1.02;
    const chosen = availableVoices.find(v => v.voiceURI === selectedVoiceUri);
    if (chosen) utter.voice = chosen;
    window.speechSynthesis.speak(utter);
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [chapterIndex, voiceEnabled, speed, ch.voiceText, availableVoices, selectedVoiceUri]);

  // Coreografía automática por capítulo (Vista general -> Zoom al botón -> Clic -> Siguiente)
  useEffect(() => {
    setIsZoomed(false);
    setClickRipple(false);
    const t1 = setTimeout(() => setIsZoomed(true), Math.round(700 / speed));
    const t2 = setTimeout(() => setClickRipple(true), Math.round(2300 / speed));
    const t3 = setTimeout(() => setIsZoomed(false), Math.round(5200 / speed));

    let tNext: ReturnType<typeof setTimeout> | null = null;
    if (isPlaying) {
      tNext = setTimeout(() => {
        if (chapterIndex < TOUR_CHAPTERS.length - 1) {
          setChapterIndex(i => i + 1);
        } else {
          setIsPlaying(false);
        }
      }, Math.round(6400 / speed));
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      if (tNext) clearTimeout(tNext);
    };
  }, [chapterIndex, isPlaying, speed]);

  // Exportación nítida Full HD 1920x1080 en Canvas
  const handleDownloadHdVideo = () => {
    const canvas = exportCanvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      alert('Tu navegador no soporta exportación directa de video.');
      return;
    }
    setIsExporting(true);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond: 6_000_000
    });
    const chunks: Blob[] = [];
    recorder.ondataavailable = e => e.data.size > 0 && chunks.push(e.data);
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'AGAE_Integral_360_Video_HD_1080p.webm';
      a.click();
      URL.revokeObjectURL(url);
      setIsExporting(false);
    };

    const W = 1920;
    const H = 1080;
    const totalChapters = TOUR_CHAPTERS.length;
    const msPerChapter = 3800;
    const startTime = performance.now();
    const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    const drawHdFrame = (now: number) => {
      const elapsed = now - startTime;
      const idx = Math.min(totalChapters - 1, Math.floor(elapsed / msPerChapter));
      const p = (elapsed % msPerChapter) / msPerChapter;
      const c = TOUR_CHAPTERS[idx];

      let z = 1;
      if (p < 0.25) z = 1 + (c.zoomScale - 1) * ease(p / 0.25);
      else if (p <= 0.8) z = c.zoomScale;
      else z = c.zoomScale - (c.zoomScale - 1) * ease((p - 0.8) / 0.2);

      const tx = (c.focusX / 100) * W;
      const ty = (c.focusY / 100) * H;
      const lerp = (z - 1) / Math.max(0.001, c.zoomScale - 1);
      const fx = W / 2 + (tx - W / 2) * lerp;
      const fy = H / 2 + (ty - H / 2) * lerp;

      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(z, z);
      ctx.translate(-fx, -fy);

      // Sidebar
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 320, H);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(28, 28, 264, 68, 16);
      ctx.fill();
      ctx.fillStyle = '#059669';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('AGAE SOLUTIONS', 48, 70);

      SIDEBAR_MENU.forEach((item, mIdx) => {
        const y = 130 + mIdx * 66;
        if (mIdx === c.sidebarIndex) {
          ctx.fillStyle = '#0d9488';
          ctx.beginPath();
          ctx.roundRect(20, y, 280, 52, 12);
          ctx.fill();
        }
        ctx.fillStyle = mIdx === c.sidebarIndex ? '#ffffff' : '#94a3b8';
        ctx.font = mIdx === c.sidebarIndex ? 'bold 20px sans-serif' : '18px sans-serif';
        ctx.fillText(item.label, 42, y + 33);
      });

      // Header
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(320, 0, W - 320, 96);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(c.moduleTitle, 360, 58);

      // KPIs
      c.kpis.forEach((k, kIdx) => {
        const kx = 360 + kIdx * 375;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(kx, 130, 350, 150, 18);
        ctx.fill();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#64748b';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(k.label.toUpperCase(), kx + 24, 168);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 42px sans-serif';
        ctx.fillText(k.value, kx + 24, 232);
      });

      // Tabla real
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(360, 315, W - 400, 480, 20);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.stroke();

      c.rows.forEach((r, rIdx) => {
        const ry = 355 + rIdx * 110;
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.roundRect(390, ry, W - 460, 88, 14);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(`${r.code} — ${r.title}`, 420, ry + 38);
        ctx.fillStyle = '#64748b';
        ctx.font = '17px sans-serif';
        ctx.fillText(r.detail, 420, ry + 68);
      });

      // Botón objetivo nítido
      ctx.fillStyle = c.accentColor;
      ctx.beginPath();
      ctx.roundRect(tx - 160, ty - 34, 320, 68, 16);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.ctaLabel, tx, ty + 8);
      ctx.textAlign = 'left';

      // Cursor HD
      const cp = Math.min(1, p / 0.35);
      const cx = W * 0.45 + (tx - W * 0.45) * ease(cp);
      const cy = H * 0.55 + (ty - H * 0.55) * ease(cp);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 34);
      ctx.lineTo(10, 26);
      ctx.lineTo(18, 40);
      ctx.lineTo(24, 36);
      ctx.lineTo(15, 22);
      ctx.lineTo(26, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      // Subtítulo HD
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.beginPath();
      ctx.roundRect(40, H - 155, W - 80, 125, 20);
      ctx.fill();
      ctx.fillStyle = c.accentColor;
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`CAPÍTULO ${c.num} / ${totalChapters} • ${c.moduleTitle.toUpperCase()}`, 72, H - 114);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(c.captionTitle, 72, H - 78);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '20px sans-serif';
      ctx.fillText(c.captionText.slice(0, 118), 72, H - 46);

      if (elapsed < totalChapters * msPerChapter) {
        requestAnimationFrame(drawHdFrame);
      } else {
        recorder.stop();
      }
    };

    recorder.start();
    requestAnimationFrame(drawHdFrame);
  };

  // Transformación CSS GPU (100% nítida en pantalla Retina/4K)
  const stageTransform = useMemo(() => {
    if (!isZoomed) return 'translate(0%, 0%) scale(1)';
    const dx = 50 - ch.focusX;
    const dy = 50 - ch.focusY;
    return `scale(${ch.zoomScale}) translate(${dx * 0.65}%, ${dy * 0.65}%)`;
  }, [isZoomed, ch.focusX, ch.focusY, ch.zoomScale]);

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Top Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <Link
              href="/integral-360"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
              title="Volver a la plataforma"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-base sm:text-lg font-black flex items-center gap-2">
                <Video className="w-5 h-5 text-emerald-400" />
                Video Interactivo HD — AGAE Integral 360+
              </h1>
              <p className="text-xs text-slate-400">
                Renderizado vectorial nítido (sin pixelación al hacer zoom) y selección de voz natural.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {availableVoices.length > 0 && (
              <select
                value={selectedVoiceUri}
                onChange={e => setSelectedVoiceUri(e.target.value)}
                className="px-2.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 max-w-[220px]"
                title="Selecciona una voz neuronal / natural"
              >
                {availableVoices.map(v => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name.replace(/Microsoft |Google /g, '')}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setVoiceEnabled(v => !v)}
              className={`px-3 py-2 rounded-xl font-bold inline-flex items-center gap-1.5 border cursor-pointer ${
                voiceEnabled ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              {voiceEnabled ? 'Voz Activa' : 'Narración'}
            </button>

            <button
              type="button"
              onClick={() => setSpeed(s => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1))}
              className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 font-bold cursor-pointer"
            >
              {speed}x
            </button>

            <button
              type="button"
              onClick={handleDownloadHdVideo}
              disabled={isExporting}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {isExporting ? 'Exportando HD 1080p...' : 'Descargar Video HD'}
            </button>
          </div>
        </div>

        {/* Escenario Vectorial Nítido 16:9 */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-3 space-y-3">
            <div
              onClick={() => {
                if (chapterIndex < TOUR_CHAPTERS.length - 1) {
                  setChapterIndex(i => i + 1);
                  setIsPlaying(true);
                }
              }}
              className="relative aspect-video rounded-2xl overflow-hidden border border-slate-800 bg-slate-100 shadow-2xl cursor-pointer select-none"
            >
              {/* Cámara Zoom/Pan 100% Vectorial */}
              <div
                className="w-full h-full flex bg-slate-50 text-slate-900 transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] origin-center"
                style={{ transform: stageTransform }}
              >
                {/* Sidebar real de AGAE */}
                <aside className="w-[19%] bg-[#0f172a] text-white p-3 flex flex-col justify-between shrink-0">
                  <div className="space-y-3">
                    <div className="bg-white rounded-xl px-2.5 py-2 text-center">
                      <span className="text-[11px] font-black tracking-tight text-emerald-700">AGAE SOLUTIONS</span>
                    </div>
                    <div className="space-y-1">
                      {SIDEBAR_MENU.map((item, idx) => {
                        const Icon = item.icon;
                        const active = idx === ch.sidebarIndex;
                        return (
                          <div
                            key={item.label}
                            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-semibold flex items-center gap-2 ${
                              active ? 'bg-teal-600 text-white font-bold' : 'text-slate-400'
                            }`}
                          >
                            <Icon className="w-3 h-3 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-teal-600/20 border border-teal-500/30 text-[9px] text-teal-200 font-bold">
                    Asistente IA SST Activo
                  </div>
                </aside>

                {/* Panel Principal */}
                <main className="flex-1 flex flex-col overflow-hidden">
                  {/* Topbar */}
                  <div className="h-11 bg-white border-b border-slate-200 px-4 flex items-center justify-between text-[10px]">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-bold text-slate-700">AGAE</span>
                      <span className="font-bold text-slate-800">{ch.moduleTitle}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-500">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                        NIT 7418528963 • Sede Principal
                      </span>
                    </div>
                  </div>

                  {/* Contenido del Módulo */}
                  <div className="p-4 space-y-3 flex-1">
                    <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between">
                      <div>
                        <div className="text-xs font-black text-slate-900">{ch.moduleTitle}</div>
                        <div className="text-[10px] text-slate-500">{ch.standardTag}</div>
                      </div>
                      <div
                        className="relative px-3 py-1.5 rounded-lg text-white text-[10px] font-bold shadow-md transition-transform"
                        style={{
                          backgroundColor: ch.accentColor,
                          transform: clickRipple ? 'scale(0.95)' : 'scale(1)'
                        }}
                      >
                        {ch.ctaLabel}
                        {clickRipple && (
                          <span
                            className="absolute inset-0 rounded-lg animate-ping opacity-60"
                            style={{ backgroundColor: ch.accentColor }}
                          />
                        )}
                      </div>
                    </div>

                    {/* KPIs */}
                    <div className="grid grid-cols-4 gap-2.5">
                      {ch.kpis.map(k => (
                        <div key={k.label} className="bg-white rounded-xl border border-slate-200 p-2.5">
                          <div className="text-[8px] font-bold text-slate-400 uppercase">{k.label}</div>
                          <div className={`text-base font-black mt-0.5 ${k.tone}`}>{k.value}</div>
                        </div>
                      ))}
                    </div>

                    {/* Tabla real */}
                    <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
                      <div className="text-[9px] font-black text-slate-500 uppercase">Registros Activos y Trazabilidad</div>
                      {ch.rows.map(r => (
                        <div
                          key={r.code}
                          className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between gap-2 text-[10px]"
                        >
                          <div>
                            <div className="font-bold text-slate-900">
                              <span className="font-mono text-teal-700 mr-1.5">{r.code}</span>
                              {r.title}
                            </div>
                            <div className="text-[9px] text-slate-500">{r.detail}</div>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[8px] shrink-0">
                            {r.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </main>

                {/* Cursor animado nítido */}
                <div
                  className="pointer-events-none absolute z-20 transition-all duration-1000 ease-out"
                  style={{
                    left: `${ch.focusX}%`,
                    top: `${ch.focusY}%`,
                    transform: clickRipple ? 'scale(0.85)' : 'scale(1)'
                  }}
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" className="drop-shadow-lg">
                    <path d="M3 2l7 19 3-7 7-3z" fill="#0f172a" stroke="#ffffff" strokeWidth="2" />
                  </svg>
                </div>
              </div>

              {/* Badge superior */}
              <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-950/85 border border-slate-700 text-[11px] font-bold text-emerald-400 flex items-center gap-1.5">
                <MousePointerClick className="w-3.5 h-3.5" /> Clic para avanzar
              </div>

              {/* Barra de subtítulos fija (siempre nítida) */}
              <div className="absolute inset-x-4 bottom-3 bg-slate-950/90 backdrop-blur-md border border-slate-800 rounded-xl px-4 py-3">
                <div className="text-[10px] font-black tracking-wider uppercase" style={{ color: ch.accentColor }}>
                  Capítulo {ch.num} / {TOUR_CHAPTERS.length} • {ch.moduleTitle}
                </div>
                <div className="text-sm font-black text-white mt-0.5">{ch.captionTitle}</div>
                <div className="text-xs text-slate-300 mt-0.5">{ch.captionText}</div>
              </div>
            </div>

            {/* Controles */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-3 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setChapterIndex(i => Math.max(0, i - 1))}
                  disabled={chapterIndex === 0}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying(p => !p)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isPlaying ? 'Pausar' : 'Reproducir'}
                </button>
                <button
                  type="button"
                  onClick={() => setChapterIndex(i => Math.min(TOUR_CHAPTERS.length - 1, i + 1))}
                  disabled={chapterIndex === TOUR_CHAPTERS.length - 1}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChapterIndex(0);
                    setIsPlaying(true);
                  }}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
              <div className="text-slate-300 font-semibold">
                Capítulo {ch.num} de {TOUR_CHAPTERS.length}: <strong className="text-white">{ch.moduleTitle}</strong>
              </div>
            </div>
          </div>

          {/* Capítulos */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-1.5 max-h-[600px] overflow-y-auto">
            <div className="text-xs font-black text-slate-300 px-2 py-1 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" /> Capítulos de la Plataforma
            </div>
            {TOUR_CHAPTERS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setChapterIndex(idx);
                  setIsPlaying(true);
                }}
                className={`w-full text-left p-2.5 rounded-xl border text-xs transition-all cursor-pointer ${
                  idx === chapterIndex
                    ? 'bg-emerald-950/60 border-emerald-500 text-white'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                }`}
              >
                <div className="font-bold flex items-center gap-2">
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400">
                    {item.num}
                  </span>
                  <span className="truncate">{item.moduleTitle}</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">{item.captionTitle}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Canvas oculto Full HD 1920x1080 para exportación de video nítido */}
      <canvas ref={exportCanvasRef} width={1920} height={1080} className="hidden" />
    </div>
  );
}
