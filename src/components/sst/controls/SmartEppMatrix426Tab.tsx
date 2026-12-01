'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useApp } from '@/lib/store';
import {
  analyzeRoleEppWithAi,
  AiEppClarificationQuestion,
  AiEppCompatibilityWarning
} from '@/lib/epp-ai-engine';
import { exportGeneralEppMatrixExcel } from '@/lib/export-epp-excel';
import { exportEppDeliveryReceiptPdf } from '@/lib/export-epp-pdf';
import { EppManualMatrixBuilder } from './EppManualMatrixBuilder';
import {
  EppBodyZone,
  EppDeletedItemLog,
  EppIllustrationType,
  EppMatrixDefinition,
  EppDeliveryRecord,
  SmartRoleEppMatrix
} from '@/types/prevention-controls';
import {
  LinkToAnnualPlanWidget,
  createInitialPatLinkConfig
} from '@/components/sst/annual-plan/LinkToAnnualPlanWidget';
import { LinkToAnnualPlanConfig } from '@/types/annual-work-plan';
import {
  HardHat,
  Search,
  Sparkles,
  CheckCircle2,
  Edit,
  Trash2,
  Plus,
  Download,
  Check,
  Info,
  X,
  ShieldCheck,
  AlertTriangle,
  Users,
  Box,
  GraduationCap,
  Calendar,
  FileText,
  Printer,
  ExternalLink,
  Layers,
  Award,
  ClipboardList,
  Building2,
  Briefcase,
  Activity,
  PenTool,
  RotateCcw
} from 'lucide-react';

interface SmartEppMatrix426TabProps {
  onNavigateToExternalModule?: (
    target: 'MATRIX' | 'INSPECTIONS' | 'TRAINING' | 'DOCUMENTS' | 'ASSETS' | 'ANNUAL_PLAN' | 'CALENDAR' | 'WORKERS'
  ) => void;
}

/**
 * Ilustraciones vectoriales realistas de alta definición para cada categoría de EPP
 */
export function EppProductIllustration({
  type,
  className = 'w-28 h-24'
}: {
  type?: EppIllustrationType;
  className?: string;
}) {
  switch (type) {
    case 'HELMET':
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="helmetDome" cx="40%" cy="28%" r="70%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#F1F5F9" />
              <stop offset="88%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#94A3B8" />
            </radialGradient>
            <linearGradient id="helmetBrim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="60%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
          </defs>
          {/* Sombra */}
          <ellipse cx="90" cy="112" rx="64" ry="9" fill="#0F172A" fillOpacity="0.1" />
          {/* Cúpula del casco */}
          <path
            d="M32 82C32 42 56 18 90 18C124 18 148 42 148 82H32Z"
            fill="url(#helmetDome)"
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />
          {/* Nervadura central superior */}
          <path
            d="M76 20C82 16 98 16 104 20L109 68H71L76 20Z"
            fill="#FFFFFF"
            fillOpacity="0.65"
          />
          {/* Ranuras laterales para accesorios */}
          <rect x="44" y="70" width="18" height="5" rx="2.5" fill="#94A3B8" />
          <rect x="118" y="70" width="18" height="5" rx="2.5" fill="#94A3B8" />
          {/* Visera frontal y borde */}
          <path
            d="M20 82C20 77 45 75 90 75C135 75 160 77 160 84C160 92 132 98 90 98C48 98 20 90 20 82Z"
            fill="url(#helmetBrim)"
            stroke="#94A3B8"
            strokeWidth="1.5"
          />
          {/* Brillo especular */}
          <path
            d="M48 45C56 32 72 25 88 24"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.85"
          />
        </svg>
      );

    case 'GLASSES':
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="lensGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
              <stop offset="45%" stopColor="#E0F2FE" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.7" />
            </linearGradient>
          </defs>
          <ellipse cx="90" cy="112" rx="64" ry="8" fill="#0F172A" fillOpacity="0.1" />
          {/* Patillas traseras */}
          <path
            d="M26 52L76 30C84 27 92 29 98 35"
            stroke="#1E293B"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M154 52L116 30C108 26 98 28 92 34"
            stroke="#0F172A"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          {/* Marco superior envolvente */}
          <path
            d="M22 54C42 46 68 45 90 50C112 45 138 46 158 54"
            stroke="#1E293B"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Lente panorámico en policarbonato */}
          <path
            d="M22 55C42 48 68 47 90 52C112 47 138 48 158 55L154 82C146 92 122 95 104 86L96 74C92 69 88 69 84 74L76 86C58 95 34 92 26 82L22 55Z"
            fill="url(#lensGrad)"
            stroke="#64748B"
            strokeWidth="2"
          />
          {/* Puente nasal ergonómico */}
          <path d="M83 74C86 64 94 64 97 74" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
          {/* Reflejos de lente */}
          <path d="M36 60L54 80" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
          <path d="M46 58L58 72" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
          <path d="M114 58L132 78" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
        </svg>
      );

    case 'GLOVES_CUT':
    case 'GLOVES_DIELECTRIC':
    case 'GLOVES_CHEMICAL': {
      const palmColor =
        type === 'GLOVES_DIELECTRIC'
          ? '#D97706'
          : type === 'GLOVES_CHEMICAL'
          ? '#059669'
          : '#1E293B';
      const bodyColor =
        type === 'GLOVES_DIELECTRIC'
          ? '#F59E0B'
          : type === 'GLOVES_CHEMICAL'
          ? '#10B981'
          : '#94A3B8';
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="90" cy="116" rx="58" ry="8" fill="#0F172A" fillOpacity="0.1" />
          {/* Guante Izquierdo */}
          <g transform="translate(18, 10) rotate(-8 40 55)">
            {/* Puño tejido */}
            <path d="M26 82L22 104H54L50 82H26Z" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
            <path d="M24 98H52" stroke="#475569" strokeWidth="2.5" />
            {/* Dorso tejido HPPE */}
            <path
              d="M22 52L14 32C12 27 17 23 21 26L28 42V18C28 13 35 13 35 18V38V14C35 9 42 9 42 14V38V17C42 12 49 12 49 17V42V25C49 21 55 21 55 26V60C55 72 50 82 50 82H26C26 82 21 70 22 52Z"
              fill={bodyColor}
              stroke="#475569"
              strokeWidth="1.5"
            />
            {/* Recubrimiento de nitrilo/PU en palma y dedos */}
            <path
              d="M25 54C25 44 32 38 40 38C48 38 53 45 53 56C53 66 49 76 47 80H29C27 75 25 64 25 54Z"
              fill={palmColor}
            />
          </g>
          {/* Guante Derecho */}
          <g transform="translate(82, 10) rotate(8 40 55)">
            <path d="M26 82L22 104H54L50 82H26Z" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
            <path d="M24 98H52" stroke="#475569" strokeWidth="2.5" />
            <path
              d="M54 52L62 32C64 27 59 23 55 26L48 42V18C48 13 41 13 41 18V38V14C41 9 34 9 34 14V38V17C34 12 27 12 27 17V42V25C27 21 21 21 21 26V60C21 72 26 82 26 82H50C50 82 55 70 54 52Z"
              fill={bodyColor}
              stroke="#475569"
              strokeWidth="1.5"
            />
            <path
              d="M23 56C23 45 28 38 36 38C44 38 51 44 51 54C51 64 49 75 47 80H29C27 76 23 66 23 56Z"
              fill={palmColor}
            />
          </g>
        </svg>
      );
    }

    case 'BOOTS':
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="90" cy="114" rx="68" ry="8" fill="#0F172A" fillOpacity="0.12" />
          {/* Bota trasera */}
          <g transform="translate(10, 6)">
            <path
              d="M28 24H64L68 62L108 76C118 80 120 92 114 96H22L24 56L28 24Z"
              fill="#334155"
              stroke="#0F172A"
              strokeWidth="2"
            />
            <path d="M20 94H116V102C116 104 114 106 110 106H24C21 106 20 104 20 102V94Z" fill="#0F172A" />
            <path d="M24 94H114" stroke="#F59E0B" strokeWidth="2.5" />
          </g>
          {/* Bota delantera principal */}
          <g transform="translate(42, 12)">
            {/* Cuello acolchado */}
            <path d="M24 18C24 14 58 14 62 20L64 32H24V18Z" fill="#0F172A" />
            {/* Cuerpo de cuero hidrofugado */}
            <path
              d="M24 26H64L70 60L114 74C125 78 128 90 122 96H18L20 56L24 26Z"
              fill="#1E293B"
              stroke="#0F172A"
              strokeWidth="2"
            />
            {/* Puntera reforzada composite */}
            <path
              d="M94 68L114 74C125 78 127 89 122 95H92C90 84 91 74 94 68Z"
              fill="#0F172A"
            />
            {/* Costuras y ojaletes ámbar */}
            <path d="M62 34L72 64" stroke="#F59E0B" strokeWidth="2.5" strokeDasharray="4 4" />
            <path d="M32 62C46 62 66 70 76 92" stroke="#F59E0B" strokeWidth="2" />
            {/* Suela bidensidad antideslizante */}
            <path
              d="M16 94H124V103C124 106 121 108 117 108H22C18 108 16 106 16 103V94Z"
              fill="#0F172A"
            />
            <path d="M18 94H122" stroke="#F59E0B" strokeWidth="3" />
          </g>
        </svg>
      );

    case 'EARMUFFS':
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="90" cy="114" rx="56" ry="8" fill="#0F172A" fillOpacity="0.1" />
          {/* Diadema superior acolchada */}
          <path
            d="M46 68C46 30 66 16 90 16C114 16 134 30 134 68"
            stroke="#1E293B"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M64 22C74 16 106 16 116 22"
            stroke="#0F172A"
            strokeWidth="11"
            strokeLinecap="round"
          />
          {/* Copa izquierda amarilla/negra */}
          <rect x="30" y="54" width="28" height="46" rx="14" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
          <rect x="48" y="56" width="12" height="42" rx="6" fill="#1E293B" />
          {/* Copa derecha amarilla/negra */}
          <rect x="122" y="54" width="28" height="46" rx="14" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
          <rect x="120" y="56" width="12" height="42" rx="6" fill="#1E293B" />
        </svg>
      );

    case 'RESPIRATOR':
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="90" cy="114" rx="62" ry="8" fill="#0F172A" fillOpacity="0.12" />
          {/* Correas elásticas */}
          <path d="M56 38C70 20 110 20 124 38" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
          {/* Cartucho izquierdo */}
          <ellipse cx="44" cy="76" rx="22" ry="26" transform="rotate(-18 44 76)" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <ellipse cx="42" cy="76" rx="15" ry="19" transform="rotate(-18 42 76)" fill="#334155" stroke="#EC4899" strokeWidth="2" />
          {/* Cartucho derecho */}
          <ellipse cx="136" cy="76" rx="22" ry="26" transform="rotate(18 136 76)" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <ellipse cx="138" cy="76" rx="15" ry="19" transform="rotate(18 138 76)" fill="#334155" stroke="#EC4899" strokeWidth="2" />
          {/* Pieza facial media cara en silicona */}
          <path
            d="M90 28C74 28 62 50 58 76C56 92 70 104 90 104C110 104 124 92 122 76C118 50 106 28 90 28Z"
            fill="#475569"
            stroke="#1E293B"
            strokeWidth="2.5"
          />
          {/* Válvula de exhalación frontal */}
          <rect x="76" y="64" width="28" height="26" rx="8" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="81" y1="72" x2="99" y2="72" stroke="#94A3B8" strokeWidth="2" />
          <line x1="81" y1="78" x2="99" y2="78" stroke="#94A3B8" strokeWidth="2" />
          <line x1="81" y1="84" x2="99" y2="84" stroke="#94A3B8" strokeWidth="2" />
        </svg>
      );

    case 'HARNESS':
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="90" cy="116" rx="52" ry="7" fill="#0F172A" fillOpacity="0.1" />
          {/* Reatas principales de hombros */}
          <path d="M62 20L52 96" stroke="#EA580C" strokeWidth="10" strokeLinecap="round" />
          <path d="M118 20L128 96" stroke="#EA580C" strokeWidth="10" strokeLinecap="round" />
          <path d="M62 20L90 56L118 20" stroke="#F97316" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          {/* Banda pectoral y pélvica */}
          <path d="M56 48H124" stroke="#1E293B" strokeWidth="8" strokeLinecap="round" />
          <path d="M48 76H132" stroke="#1E293B" strokeWidth="10" strokeLinecap="round" />
          {/* Perneras */}
          <path d="M52 82C56 102 74 102 80 82" stroke="#EA580C" strokeWidth="8" strokeLinecap="round" />
          <path d="M100 82C106 102 124 102 128 82" stroke="#EA580C" strokeWidth="8" strokeLinecap="round" />
          {/* Argollas D metálicas */}
          <circle cx="90" cy="48" r="7" fill="#E2E8F0" stroke="#475569" strokeWidth="3" />
          <circle cx="46" cy="76" r="6" fill="#E2E8F0" stroke="#475569" strokeWidth="3" />
          <circle cx="134" cy="76" r="6" fill="#E2E8F0" stroke="#475569" strokeWidth="3" />
        </svg>
      );

    case 'FACESHIELD_WELDING':
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="90" cy="114" rx="54" ry="8" fill="#0F172A" fillOpacity="0.12" />
          <path
            d="M48 30C48 18 68 14 90 14C112 14 132 18 132 30L138 86C138 100 116 108 90 108C64 108 42 100 42 86L48 30Z"
            fill="#1E293B"
            stroke="#0F172A"
            strokeWidth="2.5"
          />
          {/* Visor fotosensible */}
          <rect x="56" y="42" width="68" height="32" rx="6" fill="#064E3B" stroke="#10B981" strokeWidth="2.5" />
          <path d="M64 48L82 68" stroke="#6EE7B7" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 180 130" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="90" cy="114" rx="52" ry="8" fill="#0F172A" fillOpacity="0.1" />
          <path
            d="M58 22L74 18L90 42L106 18L122 22L132 48L124 102H56L48 48L58 22Z"
            fill="#Facc15"
            stroke="#CA8A04"
            strokeWidth="2"
          />
          <rect x="54" y="64" width="72" height="8" fill="#E2E8F0" />
          <rect x="55" y="82" width="70" height="8" fill="#E2E8F0" />
        </svg>
      );
  }
}

const BODY_ZONE_LABELS: Record<EppBodyZone, string> = {
  CABEZA: 'Cabeza',
  OJOS_Y_ROSTRO: 'Ojos y Rostro',
  AUDICION: 'Protección Auditiva',
  RESPIRATORIA: 'Protección Respiratoria',
  MANOS_Y_BRAZOS: 'Manos y Brazos',
  PIES_Y_PIERNAS: 'Pies y Piernas',
  CUERPO_ENTERO_ALTURAS: 'Cuerpo Entero / Alturas'
};

export function SmartEppMatrix426Tab({ onNavigateToExternalModule }: SmartEppMatrix426TabProps) {
  const {
    organization,
    sstResponsible,
    workers,
    assets,
    hazardsGlobalState,
    trainingState,
    preventionControlsGlobalState,
    saveRoleEppMatrix,
    upsertEppCatalogItem,
    addEppDelivery,
    showNotification
  } = useApp();

  const [subView, setSubView] = useState<'SMART_MATRIX' | 'SAVED_MATRICES' | 'DELIVERIES'>('SMART_MATRIX');

  // 1. Áreas y Cargos reales de la organización
  const availableAreas = useMemo(() => {
    const set = new Set<string>();
    (organization?.areas || []).forEach(a => a?.trim() && set.add(a.trim()));
    (workers || []).forEach(w => w.area?.trim() && set.add(w.area.trim()));
    (hazardsGlobalState?.hazards || []).forEach(h => {
      if (h.process?.trim()) set.add(h.process.trim());
    });
    if (set.size === 0) set.add('Operaciones');
    return Array.from(set);
  }, [organization?.areas, workers, hazardsGlobalState?.hazards]);

  const [selectedArea, setSelectedArea] = useState<string>(() => availableAreas[0] || 'Operaciones');
  useEffect(() => {
    if (availableAreas.length > 0 && !availableAreas.includes(selectedArea)) {
      setSelectedArea(availableAreas[0]);
    }
  }, [availableAreas, selectedArea]);

  const availableRoles = useMemo(() => {
    const set = new Set<string>();
    (workers || []).forEach(w => w.position?.trim() && set.add(w.position.trim()));
    (hazardsGlobalState?.hazards || []).forEach(h => h.exposedRole?.trim() && set.add(h.exposedRole.trim()));
    (preventionControlsGlobalState?.roleEppMatrices || []).forEach(m => m.jobRole?.trim() && set.add(m.jobRole.trim()));
    if (set.size === 0) set.add('Operario / Auxiliar');
    return Array.from(set);
  }, [workers, hazardsGlobalState?.hazards, preventionControlsGlobalState?.roleEppMatrices]);

  const [selectedRole, setSelectedRole] = useState<string>(() => availableRoles[0] || 'Operario / Auxiliar');
  const [customRoleInput, setCustomRoleInput] = useState<string>('');
  const [specificActivity, setSpecificActivity] = useState<string>('');

  const effectiveRole = (customRoleInput.trim() || selectedRole || '').trim();

  // 2. Consulta automática en Trabajadores, IPERV, Activos y Capacitación
  const activeWorkers = useMemo(() => (workers || []).filter(w => w.status === 'ACTIVO'), [workers]);

  const workersInSelectedRole = useMemo(() => {
    const roleLow = effectiveRole.toLowerCase();
    if (!roleLow) return [];
    return activeWorkers.filter(w => {
      const posLow = (w.position || '').toLowerCase().trim();
      return posLow && (posLow.includes(roleLow) || roleLow.includes(posLow));
    });
  }, [activeWorkers, effectiveRole]);

  const matchedIpervHazards = useMemo(() => {
    const roleLow = effectiveRole.toLowerCase();
    const areaLow = (selectedArea || '').toLowerCase();
    const actLow = (specificActivity || '').toLowerCase();
    const safeHazards = hazardsGlobalState?.hazards || [];

    return safeHazards.filter(h => {
      const hArea = `${h.process || ''} ${h.zone || ''} ${h.activity || ''} ${h.task || ''}`.toLowerCase();
      const hRoles = (h.exposedRole || '').toLowerCase();
      const areaMatch = areaLow && hArea.includes(areaLow);
      const roleMatch = roleLow && (hRoles.includes(roleLow) || hArea.includes(roleLow));
      const actMatch = actLow.length >= 6 && hArea.includes(actLow.slice(0, 12));
      return areaMatch || roleMatch || actMatch;
    });
  }, [hazardsGlobalState?.hazards, selectedArea, effectiveRole, specificActivity]);

  const relatedAssets = useMemo(() => {
    const areaLow = (selectedArea || '').toLowerCase();
    const actLow = (specificActivity || '').toLowerCase();
    const allMachinery = (assets || []).filter(
      a => a.category === 'MACHINERY' || a.category === 'EQUIPMENT' || a.category === 'VEHICLE'
    );
    const areaMatched = allMachinery.filter(a => {
      const loc = `${a.processName || ''} ${a.locationDetails || ''} ${a.name || ''}`.toLowerCase();
      return (areaLow && loc.includes(areaLow)) || (actLow.length >= 5 && loc.includes(actLow.slice(0, 10)));
    });
    return areaMatched.length > 0 ? areaMatched : allMachinery;
  }, [assets, selectedArea, specificActivity]);

  const relatedEppTrainings = useMemo(() => {
    const safeTrainings = trainingState?.planActivities || [];
    return safeTrainings.filter(t =>
      /epp|protecci[oó]n|elemento|riesgo|seguridad/i.test(t.topic || '')
    );
  }, [trainingState?.planActivities]);

  // 3. Estado del análisis IA y tabla editable de revisión profesional
  const [isAnalyzingAi, setIsAnalyzingAi] = useState(false);
  const [analysisMeta, setAnalysisMeta] = useState<{
    source: 'AI_API' | 'FALLBACK_OFFLINE';
    model?: string;
    error?: string;
  } | null>(null);
  const [clarificationQuestions, setClarificationQuestions] = useState<AiEppClarificationQuestion[]>([]);
  const [clarificationAnswers, setClarificationAnswers] = useState<Record<string, string>>({});
  const [compatibilityWarnings, setCompatibilityWarnings] = useState<AiEppCompatibilityWarning[]>([]);
  const [exposureNotes, setExposureNotes] = useState<string[]>([]);

  const [suggestedItems, setSuggestedItems] = useState<EppMatrixDefinition[]>([]);
  const [selectedEppCodes, setSelectedEppCodes] = useState<string[]>([]);
  const [deletedItemsLog, setDeletedItemsLog] = useState<EppDeletedItemLog[]>([]);

  // Modales de detalle, edición y eliminación con justificación
  const [detailModalItem, setDetailModalItem] = useState<EppMatrixDefinition | null>(null);
  const [editingEpp, setEditingEpp] = useState<EppMatrixDefinition | null>(null);
  const [isAddingCustomEpp, setIsAddingCustomEpp] = useState(false);
  const [deletingTarget, setDeletingTarget] = useState<EppMatrixDefinition | null>(null);
  const [deleteReason, setDeleteReason] = useState('');

  // Aprobación humana y vigencia
  const [validityStart, setValidityStart] = useState<string>(() => `${new Date().getFullYear()}-01-01`);
  const [validityEnd, setValidityEnd] = useState<string>(() => `${new Date().getFullYear()}-12-31`);
  const [approvedBy, setApprovedBy] = useState<string>(
    sstResponsible.fullName ? `Ing. SST ${sstResponsible.fullName}` : 'Responsable SG-SST'
  );
  const [approvalReason, setApprovalReason] = useState<string>('Aprobación inicial tras validación técnica');
  const [showPatLinker, setShowPatLinker] = useState(false);
  const [patConfig, setPatConfig] = useState<LinkToAnnualPlanConfig>(() =>
    createInitialPatLinkConfig({
      enabled: true,
      periodicity: 'TRIMESTRAL',
      startDate: new Date().toISOString().substring(0, 10),
      responsibleName: sstResponsible.fullName || 'Responsable SG-SST',
      targetGoal: '100% de trabajadores dotados con EPP certificados según Matriz EPP'
    })
  );
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  // Entrega individual de EPP
  const [isDeliveryModalOpen, setIsDeliveryModalOpen] = useState(false);
  const [deliveryForm, setDeliveryForm] = useState({
    workerId: '',
    workerName: '',
    workerDocId: '',
    workerJobRole: '',
    deliveryDate: new Date().toISOString().substring(0, 10),
    deliveryReason: 'DOTACION_INICIAL' as EppDeliveryRecord['deliveryReason'],
    trainingOnUseReceived: true,
    deliveryIssuerName: sstResponsible.fullName || 'Responsable SG-SST',
    selectedItems: [] as { eppCode: string; eppName: string; quantity: number; size?: string; brand: string; certCode: string }[]
  });
  const [manualDeliveryItemName, setManualDeliveryItemName] = useState('');
  const [manualDeliveryItemSize, setManualDeliveryItemSize] = useState('');
  const signatureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingSigRef = useRef(false);
  const [hasDrawnSig, setHasDrawnSig] = useState(false);
  const [previewSignatureDelivery, setPreviewSignatureDelivery] = useState<EppDeliveryRecord | null>(null);

  const getCanvasPoint = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const handleSigStart = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = signatureCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    isDrawingSigRef.current = true;
    const pt = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0f172a';
  };

  const handleSigMove = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingSigRef.current) return;
    const canvas = signatureCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    setHasDrawnSig(true);
  };

  const handleSigEnd = () => {
    isDrawingSigRef.current = false;
  };

  const clearSignaturePad = () => {
    const canvas = signatureCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawnSig(false);
  };

  const approvedMatrices = useMemo(
    () => (preventionControlsGlobalState?.roleEppMatrices || []).filter(m => !m.status || m.status === 'APROBADA'),
    [preventionControlsGlobalState?.roleEppMatrices]
  );

  // Ejecutar análisis dinámico con la API de IA conectada
  const handleRunAiAnalysis = async () => {
    if (!effectiveRole) {
      showNotification('Seleccione o escriba un cargo antes de analizar.', 'warning');
      return;
    }
    setIsAnalyzingAi(true);
    try {
      const result = await analyzeRoleEppWithAi({
        organizationName: organization?.name,
        economicActivity: organization?.economicActivity,
        ciiu: organization?.ciiu,
        area: selectedArea,
        jobRole: effectiveRole,
        specificActivity: specificActivity.trim() || `Actividades del cargo ${effectiveRole} en ${selectedArea}`,
        clarificationAnswers,
        workersCount: workersInSelectedRole.length,
        workerTaskNotes: workersInSelectedRole.slice(0, 10).map(w => `${w.firstName} ${w.lastName} (${w.position})`),
        ipervHazards: matchedIpervHazards.map(h => ({
          code: h.code,
          classification: h.classification,
          hazardTitle: h.hazardTitle,
          hazardDescription: h.hazardDescription,
          mainRisk: h.mainRisk,
          existingControls: [h.existingControls?.source, h.existingControls?.medium, h.existingControls?.worker]
            .filter(Boolean)
            .join(' | ')
        })),
        linkedAssets: relatedAssets.map(a => ({
          code: a.code,
          name: a.name,
          category: a.category,
          locationDetails: a.locationDetails,
          status: a.status
        })),
        eppTrainings: relatedEppTrainings.map(t => ({
          code: t.code,
          topic: t.topic,
          status: t.status
        }))
      });

      setAnalysisMeta({
        source: result.source,
        model: result.model,
        error: result.error
      });
      setClarificationQuestions(result.clarificationQuestions);
      setCompatibilityWarnings(result.compatibilityWarnings);
      setExposureNotes(result.exposureNotes);
      setSuggestedItems(result.items);
      setSelectedEppCodes(result.items.map(i => i.eppCode));
      setDeletedItemsLog([]);

      if (result.source === 'AI_API') {
        showNotification(
          `✓ Análisis IA completado (${result.items.length} EPP sugeridos para revisión profesional).`,
          'success'
        );
      } else {
        showNotification(
          `Análisis preliminar generado (${result.items.length} EPP). Revise las preguntas técnicas y valide las especificaciones.`,
          'info'
        );
      }
    } finally {
      setIsAnalyzingAi(false);
    }
  };

  // Cargar una matriz aprobada para actualizarla (construcción progresiva sin duplicados)
  const handleLoadApprovedMatrixForEdit = (mtx: SmartRoleEppMatrix) => {
    setSelectedArea(mtx.area);
    setSelectedRole(mtx.jobRole);
    setCustomRoleInput('');
    setSpecificActivity(mtx.specificActivity);
    setSuggestedItems(mtx.items || []);
    setSelectedEppCodes(mtx.selectedEppCodes || []);
    setDeletedItemsLog(mtx.deletedItemsLog || []);
    setValidityStart(mtx.validityStart);
    setValidityEnd(mtx.validityEnd);
    setApprovedBy(mtx.approvedBy);
    setApprovalReason('Actualización por cambio de actividades, riesgos o equipos');
    setClarificationQuestions([]);
    setCompatibilityWarnings([]);
    setExposureNotes([]);
    setAnalysisMeta(null);
    setSubView('SMART_MATRIX');
  };

  // Conservar / Desmarcar EPP en tabla
  const toggleConserveEpp = (eppCode: string) => {
    setSelectedEppCodes(prev =>
      prev.includes(eppCode) ? prev.filter(c => c !== eppCode) : [...prev, eppCode]
    );
  };

  // Eliminar con justificación
  const handleConfirmDeleteWithReason = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletingTarget || !deleteReason.trim()) {
      showNotification('Debe indicar la justificación técnica para eliminar el EPP.', 'warning');
      return;
    }
    const logEntry: EppDeletedItemLog = {
      eppCode: deletingTarget.eppCode,
      eppName: deletingTarget.eppName,
      reason: deleteReason.trim(),
      deletedBy: approvedBy,
      deletedAt: new Date().toISOString().slice(0, 10)
    };
    setDeletedItemsLog(prev => [logEntry, ...prev]);
    setSuggestedItems(prev => prev.filter(i => i.eppCode !== deletingTarget.eppCode));
    setSelectedEppCodes(prev => prev.filter(c => c !== deletingTarget.eppCode));
    setDeletingTarget(null);
    setDeleteReason('');
    showNotification(`EPP retirado con justificación registrada.`, 'info');
  };

  // Abrir modal para agregar EPP manualmente
  const handleOpenAddManualEpp = () => {
    setIsAddingCustomEpp(true);
    setEditingEpp({
      id: `epp-manual-${Date.now()}`,
      eppCode: `EPP-MAN-${String(suggestedItems.length + 1).padStart(2, '0')}`,
      eppName: '',
      bodyZone: 'MANOS_Y_BRAZOS',
      illustrationType: 'GLOVES_CUT',
      standardNormativeCert: 'Por verificar con ficha técnica del fabricante',
      technicalFeatures: '',
      targetJobRoles: [effectiveRole],
      protectionAgainstHazards: '',
      justifyingActivity: specificActivity || `Labores de ${effectiveRole}`,
      estimatedUsefulLifeDays: 180,
      maintenanceInstructions: 'Inspeccionar antes de cada uso y limpiar según fabricante.',
      recommendedTypeAndDesign: '',
      materialAndTechSpecs: '',
      protectionLevelClass: 'Por verificar con ficha técnica',
      restrictionsAndIncompatibilities: 'Verificar compatibilidad con maquinaria y demás EPP.',
      selectionCriteria: 'Seleccionar según talla y ficha técnica vigente; reponer ante deterioro.',
      replacementCriteria: 'Reponer ante rotura, desgaste o vencimiento.',
      isAiGenerated: false,
      reviewStatus: 'AGREGADO_MANUAL'
    });
  };

  const handleSaveEditedEpp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEpp || !editingEpp.eppName.trim()) return;
    const normalized: EppMatrixDefinition = {
      ...editingEpp,
      reviewStatus: isAddingCustomEpp ? 'AGREGADO_MANUAL' : 'EDITADO',
      technicalFeatures:
        editingEpp.technicalFeatures ||
        `${editingEpp.recommendedTypeAndDesign || ''} ${editingEpp.materialAndTechSpecs || ''}`.trim() ||
        'Por definir según ficha técnica'
    };

    setSuggestedItems(prev => {
      const exists = prev.some(i => i.eppCode === normalized.eppCode);
      return exists ? prev.map(i => (i.eppCode === normalized.eppCode ? normalized : i)) : [...prev, normalized];
    });
    if (!selectedEppCodes.includes(normalized.eppCode)) {
      setSelectedEppCodes(prev => [...prev, normalized.eppCode]);
    }
    upsertEppCatalogItem(normalized);
    setEditingEpp(null);
  };

  // Aprobación profesional y guardado progresivo en Matriz Maestra
  const handleApproveRoleMatrix = () => {
    if (selectedEppCodes.length === 0) {
      showNotification('Debe conservar al menos un EPP antes de aprobar la matriz del cargo.', 'warning');
      return;
    }
    if (!approvedBy.trim()) {
      showNotification('Ingrese el nombre del profesional responsable que aprueba la matriz.', 'warning');
      return;
    }

    const ipervNames = matchedIpervHazards.map(h => `${h.code}: ${h.hazardTitle || h.hazardDescription}`);
    const assetNames = relatedAssets.map(a => `${a.code} - ${a.name}`);
    const today = new Date().toISOString().slice(0, 10);

    saveRoleEppMatrix(
      {
        area: selectedArea,
        jobRole: effectiveRole,
        specificActivity: specificActivity.trim() || `Actividades del cargo ${effectiveRole}`,
        selectedEppCodes,
        items: suggestedItems,
        ipervHazardsAnalyzed: ipervNames,
        analyzedAssets: assetNames,
        workersCount: workersInSelectedRole.length || 1,
        status: 'APROBADA',
        deletedItemsLog,
        versionHistory: [
          {
            version: 'V001',
            approvedAt: today,
            approvedBy: approvedBy.trim(),
            reason: approvalReason.trim() || 'Aprobación técnica profesional',
            eppCount: selectedEppCodes.length
          }
        ],
        approvedBy: approvedBy.trim(),
        approvedAt: today,
        validityStart,
        validityEnd
      },
      showPatLinker ? patConfig : undefined
    );

    setSubView('SAVED_MATRICES');
  };

  // Exportación Excel corporativa (4 hojas, solo matrices aprobadas)
  const handleDownloadGeneralExcel = async () => {
    if (approvedMatrices.length === 0) {
      showNotification('No hay matrices aprobadas para exportar. Apruebe al menos un cargo primero.', 'warning');
      return;
    }
    setIsExportingExcel(true);
    try {
      const res = await exportGeneralEppMatrixExcel(approvedMatrices, organization);
      showNotification(`✓ Libro Excel generado (${res.exportedCount} cargo(s) aprobado(s)): ${res.fileName}`, 'success');
    } catch (err) {
      console.error('Error exportando Excel EPP:', err);
      showNotification('No se pudo generar el libro Excel de la Matriz General de EPP.', 'warning');
    } finally {
      setIsExportingExcel(false);
    }
  };

  // Conectar Entregas Individuales con la Matriz Aprobada del Trabajador (sin duplicar registros)
  const handleSelectWorkerForDelivery = (workerId: string) => {
    const w = activeWorkers.find(wk => wk.id === workerId);
    if (!w) return;
    const matchedMtx = approvedMatrices.find(
      m =>
        (m.jobRole || '').toLowerCase().trim() === (w.position || '').toLowerCase().trim() ||
        (w.position || '').toLowerCase().includes((m.jobRole || '').toLowerCase())
    );
    const itemsToDeliver = matchedMtx
      ? matchedMtx.items
          .filter(i => matchedMtx.selectedEppCodes.includes(i.eppCode))
          .map(i => ({
            eppCode: i.eppCode,
            eppName: i.eppName,
            quantity: 1,
            size: '',
            brand: i.brandOrReference || '',
            certCode: i.standardNormativeCert
          }))
      : [];

    setDeliveryForm(prev => ({
      ...prev,
      workerId: w.id,
      workerName: `${w.firstName} ${w.lastName}`,
      workerDocId: w.docNumber || '',
      workerJobRole: w.position || '',
      selectedItems: itemsToDeliver
    }));
  };

  const handleSaveDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliveryForm.workerName || deliveryForm.selectedItems.length === 0) {
      showNotification('Seleccione un trabajador y al menos un EPP entregado.', 'warning');
      return;
    }
    if (!hasDrawnSig) {
      showNotification('Por favor solicite al trabajador firmar en el tablerito digital.', 'warning');
      return;
    }
    const sigDataUrl = signatureCanvasRef.current?.toDataURL('image/png');
    addEppDelivery(
      {
        consecutive: `DOT-${new Date().getFullYear()}-${String(deliveries.length + 1).padStart(4, '0')}`,
        deliveryDate: deliveryForm.deliveryDate,
        workerName: deliveryForm.workerName,
        workerDocId: deliveryForm.workerDocId || 'N/A',
        workerJobRole: deliveryForm.workerJobRole,
        deliveryReason: deliveryForm.deliveryReason,
        itemsDelivered: deliveryForm.selectedItems,
        trainingOnUseReceived: deliveryForm.trainingOnUseReceived,
        workerDigitalSignatureHash: `SIG-${Date.now()}`,
        workerSignatureDataUrl: sigDataUrl,
        deliveryIssuerName: deliveryForm.deliveryIssuerName
      },
      undefined
    );
    clearSignaturePad();
    setIsDeliveryModalOpen(false);
  };

  const deliveries = preventionControlsGlobalState?.eppDeliveries || [];

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* SUB-NAVEGACIÓN */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 text-xs font-bold">
        <button
          type="button"
          onClick={() => setSubView('SMART_MATRIX')}
          className={`px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
            subView === 'SMART_MATRIX'
              ? 'bg-[#0f6b5c] text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>1. Matriz de EPP por Cargo ({approvedMatrices.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubView('DELIVERIES')}
          className={`px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
            subView === 'DELIVERIES'
              ? 'bg-[#0f6b5c] text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" />
          <span>2. Entregas Individuales ({deliveries.length})</span>
        </button>
      </div>

      {/* =================================================================== */}
      {/* VISTA 1: CONSTRUCTOR MANUAL DE MATRIZ DE EPP POR CARGO (SIN IA)     */}
      {/* =================================================================== */}
      {subView === 'SMART_MATRIX' && <EppManualMatrixBuilder />}

      {(subView as string) === 'LEGACY_SMART_MATRIX' && (
        <div className="space-y-5">
          {/* PASO 1: SELECCIÓN DE ÁREA, CARGO, ACTIVIDAD Y CONSULTA AUTOMÁTICA */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-teal-600" />
                <span>Paso 1: Selección de Área, Cargo y Contexto Operativo</span>
              </h3>
              {analysisMeta && (
                <span
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                    analysisMeta.source === 'AI_API'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {analysisMeta.source === 'AI_API'
                    ? `✓ IA Conectada (${analysisMeta.model || 'Gemini/LLM'})`
                    : 'Modo Preliminar (Sin conexión a API IA)'}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Área / Proceso</label>
                <select
                  value={selectedArea}
                  onChange={e => setSelectedArea(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 font-medium focus:outline-teal-600"
                >
                  {availableAreas.map(area => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Cargo (Trabajadores / IPERV)</label>
                <select
                  value={selectedRole}
                  onChange={e => {
                    setSelectedRole(e.target.value);
                    setCustomRoleInput('');
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 font-medium focus:outline-teal-600"
                >
                  {availableRoles.map(role => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">O escribir cargo específico</label>
                <input
                  type="text"
                  value={customRoleInput}
                  onChange={e => setCustomRoleInput(e.target.value)}
                  placeholder="Ej: Operario de Guillotina / Soldador"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 focus:outline-teal-600"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-bold text-slate-700 mb-1">
                Actividad y Tareas Específicas (herramientas, sustancias, energías, equipos)
              </label>
              <textarea
                rows={2}
                value={specificActivity}
                onChange={e => setSpecificActivity(e.target.value)}
                placeholder="Describa la tarea real que ejecuta el trabajador (ej. corte en guillotina, manipulación de solventes orgánicos, trabajo en tablero eléctrico <440V)..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 focus:outline-teal-600"
              />
            </div>

            {/* TARJETAS DE CONTEXTO AUTOMÁTICO DE OTROS MÓDULOS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-1">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between font-bold text-slate-800 mb-1">
                  <span className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-teal-600" /> Trabajadores
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px]">
                    {workersInSelectedRole.length}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">
                  {workersInSelectedRole.length > 0
                    ? `${workersInSelectedRole.length} activo(s) en "${effectiveRole}"`
                    : 'Sin trabajadores vinculados aún a este cargo.'}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between font-bold text-slate-800 mb-1">
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Peligros IPERV
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px]">
                    {matchedIpervHazards.length}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2">
                  {matchedIpervHazards.length > 0
                    ? matchedIpervHazards.map(h => h.hazardTitle || h.classificationLabel).slice(0, 2).join(', ')
                    : 'Sin peligros IPERV asociados a esta área/cargo.'}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between font-bold text-slate-800 mb-1">
                  <span className="flex items-center gap-1.5">
                    <Box className="w-3.5 h-3.5 text-blue-600" /> Activos / Maquinaria
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px]">
                    {relatedAssets.length}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2">
                  {relatedAssets.length > 0
                    ? relatedAssets.map(a => a.name).slice(0, 2).join(', ')
                    : 'Sin maquinaria/equipos vinculados en Activos.'}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between font-bold text-slate-800 mb-1">
                  <span className="flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-purple-600" /> Capacitación EPP
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px]">
                    {relatedEppTrainings.length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-600">
                  <span>{relatedEppTrainings.length} actividad(es)</span>
                  {onNavigateToExternalModule && (
                    <button
                      type="button"
                      onClick={() => onNavigateToExternalModule('TRAINING')}
                      className="text-purple-700 font-bold hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>Ir</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleRunAiAnalysis}
                disabled={isAnalyzingAi}
                className="px-5 py-2.5 rounded-xl bg-[#0f6b5c] hover:bg-[#0c594c] disabled:opacity-60 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isAnalyzingAi ? 'Analizando contexto con IA...' : 'Analizar con IA y Generar EPP'}</span>
              </button>
            </div>
          </div>

          {/* PREGUNTAS DE CLARIFICACIÓN DE LA IA (CUANDO FALTA INFORMACIÓN TÉCNICA) */}
          {clarificationQuestions.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3 text-xs">
              <div className="flex items-center gap-2 font-black text-amber-900">
                <Info className="w-4 h-4 text-amber-600 shrink-0" />
                <span>La IA requiere precisar información técnica antes de definir especificaciones definitivas:</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {clarificationQuestions.map(q => (
                  <div key={q.id} className="bg-white p-3 rounded-xl border border-amber-200/80 space-y-1.5">
                    <p className="font-bold text-slate-900">{q.question}</p>
                    <p className="text-[11px] text-slate-500">{q.hint}</p>
                    <input
                      type="text"
                      value={clarificationAnswers[q.fieldKey || q.id] || ''}
                      onChange={e =>
                        setClarificationAnswers(prev => ({
                          ...prev,
                          [q.fieldKey || q.id]: e.target.value
                        }))
                      }
                      placeholder="Escriba la respuesta técnica aquí..."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-amber-600"
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleRunAiAnalysis}
                  disabled={isAnalyzingAi}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Re-analizar con respuestas</span>
                </button>
              </div>
            </div>
          )}

          {/* ADVERTENCIAS DE INCOMPATIBILIDAD Y NOTAS DE EXPOSICIÓN */}
          {(compatibilityWarnings.length > 0 || exposureNotes.length > 0) && (
            <div className="space-y-2">
              {compatibilityWarnings.map(w => (
                <div
                  key={w.id}
                  className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                    w.severity === 'HIGH'
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-black block">{w.title}</span>
                    <span className="text-[11px]">{w.detail}</span>
                  </div>
                </div>
              ))}
              {exposureNotes.map((note, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-start gap-2">
                  <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
                  <span>{note}</span>
                </div>
              ))}
            </div>
          )}

          {/* PASO 2: TABLA EDITABLE DE REVISIÓN PROFESIONAL */}
          {suggestedItems.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Paso 2: Revisión Técnica del Profesional SG-SST ({selectedEppCodes.length} de {suggestedItems.length} conservados)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    La IA sugiere; el profesional valida, edita especificaciones, agrega o retira con justificación antes de aprobar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenAddManualEpp}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-teal-800 border border-teal-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Agregar EPP manualmente</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px] font-bold">
                      <th className="py-3 px-3 text-center w-20">Conservar</th>
                      <th className="py-3 px-3 min-w-[190px]">EPP / Parte del Cuerpo</th>
                      <th className="py-3 px-3 min-w-[200px]">Peligro, Riesgo y Actividad</th>
                      <th className="py-3 px-3 min-w-[210px]">Especificación Técnica / Material</th>
                      <th className="py-3 px-3 min-w-[180px]">Norma y Nivel Verificable</th>
                      <th className="py-3 px-3 min-w-[190px]">Restricciones / Reposición</th>
                      <th className="py-3 px-3 text-center w-32">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {suggestedItems.map(item => {
                      const isConserved = selectedEppCodes.includes(item.eppCode);
                      return (
                        <tr
                          key={item.eppCode}
                          className={`transition-colors ${isConserved ? 'bg-white hover:bg-slate-50/60' : 'bg-slate-50/60 opacity-60'}`}
                        >
                          <td className="py-3 px-3 text-center align-top">
                            <input
                              type="checkbox"
                              checked={isConserved}
                              onChange={() => toggleConserveEpp(item.eppCode)}
                              className="w-4 h-4 rounded text-teal-600 cursor-pointer"
                              title="Conservar o excluir temporalmente"
                            />
                            <span className="block text-[9px] font-bold text-slate-500 mt-1">
                              {item.reviewStatus || 'CONSERVADO'}
                            </span>
                          </td>
                          <td className="py-3 px-3 align-top">
                            <span className="font-mono text-[10px] font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                              {item.eppCode}
                            </span>
                            <div className="font-bold text-slate-900 mt-1">{item.eppName}</div>
                            <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                              {BODY_ZONE_LABELS[item.bodyZone] || item.bodyZone}
                            </span>
                          </td>
                          <td className="py-3 px-3 align-top text-[11px] text-slate-700 space-y-1">
                            <div>
                              <strong className="text-slate-900">Riesgo:</strong> {item.protectionAgainstHazards}
                            </div>
                            <div className="text-slate-500">
                              <strong>Actividad:</strong> {item.justifyingActivity || specificActivity}
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top text-[11px] text-slate-700 space-y-1">
                            <div>
                              <strong>Tipo:</strong> {item.recommendedTypeAndDesign || '-'}
                            </div>
                            <div>
                              <strong>Material:</strong> {item.materialAndTechSpecs || item.technicalFeatures}
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top text-[11px] text-slate-700 space-y-1">
                            <div className="font-semibold text-slate-900">{item.standardNormativeCert}</div>
                            <div className="text-slate-500">
                              <strong>Nivel:</strong> {item.protectionLevelClass || 'Por verificar'}
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top text-[11px] text-slate-700 space-y-1">
                            <div className="text-rose-800">
                              <strong>Restricción:</strong> {item.restrictionsAndIncompatibilities}
                            </div>
                            <div className="text-slate-500">
                              <strong>Uso/Rep.:</strong> {item.selectionCriteria || item.replacementCriteria}
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => setDetailModalItem(item)}
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                                title="Consultar detalle técnico"
                              >
                                <Info className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsAddingCustomEpp(false);
                                  setEditingEpp({ ...item });
                                }}
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-blue-50 text-blue-700 cursor-pointer"
                                title="Editar especificaciones"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDeletingTarget(item);
                                  setDeleteReason('');
                                }}
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-700 cursor-pointer"
                                title="Eliminar con justificación"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* APROBACIÓN HUMANA Y GUARDADO PROGRESIVO */}
              <div className="p-5 bg-slate-50 border-t border-slate-200 space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Profesional que Aprueba</label>
                    <input
                      type="text"
                      value={approvedBy}
                      onChange={e => setApprovedBy(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Vigencia Desde</label>
                    <input
                      type="date"
                      value={validityStart}
                      onChange={e => setValidityStart(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Vigencia Hasta</label>
                    <input
                      type="date"
                      value={validityEnd}
                      onChange={e => setValidityEnd(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Motivo / Control de Versión</label>
                    <input
                      type="text"
                      value={approvalReason}
                      onChange={e => setApprovalReason(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showPatLinker}
                      onChange={e => setShowPatLinker(e.target.checked)}
                      className="w-4 h-4 rounded text-teal-600"
                    />
                    <span>Vincular seguimiento de dotación al Plan Anual de Trabajo (PAT)</span>
                  </label>

                  <button
                    type="button"
                    onClick={handleApproveRoleMatrix}
                    className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs flex items-center gap-2 shadow-sm cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Aprobar y Guardar Cargo en Matriz Maestra</span>
                  </button>
                </div>

                {showPatLinker && (
                  <LinkToAnnualPlanWidget
                    defaultCategory="INSPECCIONES_SEGURIDAD"
                    activityTitle={`Matriz y Dotación de EPP - ${effectiveRole} (${selectedArea})`}
                    defaultStartDate={validityStart}
                    defaultResponsible={approvedBy}
                    value={patConfig}
                    onChange={setPatConfig}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* VISTA 2: MATRIZ MAESTRA APROBADA (CONSTRUCCIÓN PROGRESIVA)          */}
      {/* =================================================================== */}
      {(subView as string) === 'LEGACY_SAVED_MATRICES' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Matriz Maestra de EPP Aprobada por Área y Cargo ({approvedMatrices.length})
              </h3>
              <p className="text-xs text-slate-500">
                Acumulativa por cargos y áreas sin sobrescribir registros previos. Mantiene historial de versiones.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSubView('SMART_MATRIX')}
                className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar otro cargo / área</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadGeneralExcel}
                disabled={isExportingExcel || approvedMatrices.length === 0}
                className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Descargar matriz general en Excel</span>
              </button>
            </div>
          </div>

          {approvedMatrices.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs">
              <Layers className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="font-bold text-slate-700">Aún no hay cargos aprobados en la Matriz Maestra</p>
              <p className="mt-1">Genere el análisis con IA en el paso 1, valide las especificaciones y apruebe el cargo.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {approvedMatrices.map(mtx => {
                const selectedDefs = (mtx.items || []).filter(i => mtx.selectedEppCodes.includes(i.eppCode));
                return (
                  <div key={mtx.id} className="p-4 rounded-2xl border border-slate-200 hover:border-teal-300 transition-all space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                          {mtx.version || 'V001'} • APROBADA
                        </span>
                        <span className="font-black text-slate-900 text-sm">{mtx.jobRole}</span>
                        <span className="text-slate-500">({mtx.area})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLoadApprovedMatrixForEdit(mtx)}
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-teal-800 border border-teal-300 font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Actualizar / Editar Versión</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-600">{mtx.specificActivity}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedDefs.map(d => (
                        <span
                          key={d.eppCode}
                          className="px-2 py-1 rounded-lg bg-slate-100 text-slate-800 text-[11px] font-semibold border border-slate-200"
                        >
                          {d.eppName}
                        </span>
                      ))}
                    </div>
                    <div className="text-[10px] text-slate-500 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                      <span>Aprobado por: <strong>{mtx.approvedBy}</strong> ({mtx.approvedAt})</span>
                      <span>Vigencia: {mtx.validityStart} a {mtx.validityEnd} · Historial: {(mtx.versionHistory || []).length || 1} versión(es)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* VISTA 3: ENTREGAS INDIVIDUALES CONECTADAS A MATRIZ APROBADA         */}
      {/* =================================================================== */}
      {subView === 'DELIVERIES' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Registro Individual de Entregas de EPP ({deliveries.length})
              </h3>
              <p className="text-xs text-slate-500">
                Conectado directamente a los EPP aprobados por cargo en la Matriz Maestra (sin duplicar registros).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsDeliveryModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-[#0f6b5c] hover:bg-[#0c594c] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar Entrega Individual</span>
            </button>
          </div>

          {deliveries.length === 0 ? (
            <div className="py-10 text-center text-slate-500 text-xs">
              No hay entregas individuales registradas todavía.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px] font-bold">
                    <th className="py-2.5 px-3">Consecutivo</th>
                    <th className="py-2.5 px-3">Fecha</th>
                    <th className="py-2.5 px-3">Trabajador</th>
                    <th className="py-2.5 px-3">Cargo</th>
                    <th className="py-2.5 px-3">EPP Entregados (Talla)</th>
                    <th className="py-2.5 px-3">Capacitación Uso</th>
                    <th className="py-2.5 px-3">Firma y Evidencia</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {deliveries.map(del => (
                    <tr key={del.id}>
                      <td className="py-2.5 px-3 font-mono font-bold text-teal-700">{del.consecutive}</td>
                      <td className="py-2.5 px-3">{del.deliveryDate}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">{del.workerName}</td>
                      <td className="py-2.5 px-3">{del.workerJobRole}</td>
                      <td className="py-2.5 px-3">
                        {del.itemsDelivered.map(i => `${i.eppName} (x${i.quantity}${i.size ? ` • Talla ${i.size}` : ''})`).join(', ')}
                      </td>
                      <td className="py-2.5 px-3">
                        {del.trainingOnUseReceived ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            Sí certificada
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                            Pendiente
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5">
                          {del.workerSignatureDataUrl && (
                            <button
                              type="button"
                              onClick={() => setPreviewSignatureDelivery(del)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-[10px] font-bold text-slate-700 cursor-pointer"
                              title="Ver firma digital del trabajador"
                            >
                              <PenTool className="w-3 h-3 text-teal-700" />
                              <span>Ver Firma</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => exportEppDeliveryReceiptPdf(del, organization)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-teal-300 bg-teal-50 hover:bg-teal-100 text-[10px] font-bold text-teal-800 cursor-pointer"
                            title="Descargar Comprobante de Entrega en PDF"
                          >
                            <Download className="w-3 h-3" />
                            <span>PDF</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL DETALLE TÉCNICO */}
      {detailModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <span className="font-mono text-[10px] font-bold text-teal-700">{detailModalItem.eppCode}</span>
                <h4 className="font-black text-slate-900 text-base">{detailModalItem.eppName}</h4>
              </div>
              <button type="button" onClick={() => setDetailModalItem(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-3 text-xs text-slate-700">
              <div><strong>Parte del cuerpo:</strong> {BODY_ZONE_LABELS[detailModalItem.bodyZone]}</div>
              <div><strong>Peligro y riesgo asociado:</strong> {detailModalItem.protectionAgainstHazards}</div>
              <div><strong>Actividad que justifica su uso:</strong> {detailModalItem.justifyingActivity || specificActivity}</div>
              <div><strong>Tipo y características técnicas:</strong> {detailModalItem.recommendedTypeAndDesign || detailModalItem.technicalFeatures}</div>
              <div><strong>Material:</strong> {detailModalItem.materialAndTechSpecs}</div>
              <div><strong>Nivel o clasificación:</strong> {detailModalItem.protectionLevelClass || 'Por verificar'}</div>
              <div><strong>Norma técnica verificable:</strong> {detailModalItem.standardNormativeCert}</div>
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900">
                <strong>Restricciones e incompatibilidades:</strong> {detailModalItem.restrictionsAndIncompatibilities}
              </div>
              <div><strong>Criterios de selección, uso y reposición:</strong> {detailModalItem.selectionCriteria || detailModalItem.replacementCriteria}</div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDITAR / AGREGAR EPP */}
      {editingEpp && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h4 className="font-black text-slate-900 text-sm">
                {isAddingCustomEpp ? 'Agregar EPP Manualmente' : `Editar Especificaciones (${editingEpp.eppCode})`}
              </h4>
              <button type="button" onClick={() => setEditingEpp(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEditedEpp} className="p-6 overflow-y-auto space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Nombre del EPP *</label>
                  <input
                    type="text"
                    required
                    value={editingEpp.eppName}
                    onChange={e => setEditingEpp({ ...editingEpp, eppName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Parte del Cuerpo Protegida</label>
                  <select
                    value={editingEpp.bodyZone}
                    onChange={e => setEditingEpp({ ...editingEpp, bodyZone: e.target.value as EppBodyZone })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  >
                    {Object.entries(BODY_ZONE_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Peligro y Riesgo Asociado</label>
                <input
                  type="text"
                  value={editingEpp.protectionAgainstHazards}
                  onChange={e => setEditingEpp({ ...editingEpp, protectionAgainstHazards: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Tipo y Características Técnicas</label>
                  <input
                    type="text"
                    value={editingEpp.recommendedTypeAndDesign || ''}
                    onChange={e => setEditingEpp({ ...editingEpp, recommendedTypeAndDesign: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Material</label>
                  <input
                    type="text"
                    value={editingEpp.materialAndTechSpecs || ''}
                    onChange={e => setEditingEpp({ ...editingEpp, materialAndTechSpecs: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Nivel / Clasificación</label>
                  <input
                    type="text"
                    value={editingEpp.protectionLevelClass || ''}
                    onChange={e => setEditingEpp({ ...editingEpp, protectionLevelClass: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Norma Técnica Verificable</label>
                  <input
                    type="text"
                    value={editingEpp.standardNormativeCert}
                    onChange={e => setEditingEpp({ ...editingEpp, standardNormativeCert: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Restricciones e Incompatibilidades</label>
                <textarea
                  rows={2}
                  value={editingEpp.restrictionsAndIncompatibilities || ''}
                  onChange={e => setEditingEpp({ ...editingEpp, restrictionsAndIncompatibilities: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Criterios de Selección, Uso y Reposición</label>
                <textarea
                  rows={2}
                  value={editingEpp.selectionCriteria || editingEpp.replacementCriteria || ''}
                  onChange={e =>
                    setEditingEpp({
                      ...editingEpp,
                      selectionCriteria: e.target.value,
                      replacementCriteria: e.target.value
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingEpp(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold">
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#0f6b5c] text-white font-bold">
                  Guardar Especificación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ELIMINAR CON JUSTIFICACIÓN */}
      {deletingTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmDeleteWithReason}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs"
          >
            <h4 className="font-black text-slate-900 text-sm">
              Eliminar EPP con Justificación Técnica
            </h4>
            <p className="text-slate-600">
              Indique el motivo técnico por el cual retira <strong>{deletingTarget.eppName}</strong> de la matriz de <strong>{effectiveRole}</strong>:
            </p>
            <textarea
              rows={3}
              required
              value={deleteReason}
              onChange={e => setDeleteReason(e.target.value)}
              placeholder="Ej: Riesgo eliminado por control de ingeniería / Incompatible con partes rotativas..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDeletingTarget(null)} className="px-4 py-2 rounded-xl bg-slate-100 font-bold">
                Cancelar
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold">
                Confirmar Retiro
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL ENTREGA INDIVIDUAL CON TALLA Y TABLERITO DIGITAL DE FIRMA */}
      {isDeliveryModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveDelivery}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-black text-slate-900 text-sm">Registrar Entrega Individual de EPP</h4>
                <p className="text-[11px] text-slate-500">Se asociará automáticamente al Expediente SG-SST del colaborador.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearSignaturePad();
                  setIsDeliveryModalOpen(false);
                }}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-bold mb-1">Trabajador *</label>
                <select
                  value={deliveryForm.workerId}
                  onChange={e => handleSelectWorkerForDelivery(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  required
                >
                  <option value="">Seleccione un trabajador...</option>
                  {activeWorkers.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.firstName} {w.lastName} — {w.position}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Fecha de entrega *</label>
                <input
                  type="date"
                  required
                  value={deliveryForm.deliveryDate}
                  onChange={e => setDeliveryForm(prev => ({ ...prev, deliveryDate: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                />
              </div>
            </div>

            {deliveryForm.workerId && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="font-bold text-slate-800 flex items-center justify-between">
                  <span>Elementos a entregar ({deliveryForm.selectedItems.length})</span>
                </div>

                {deliveryForm.selectedItems.length === 0 ? (
                  <p className="text-amber-700 text-[11px]">
                    Este cargo aún no tiene elementos en la Matriz de EPP; puedes agregar uno manualmente abajo.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {deliveryForm.selectedItems.map((it, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-white p-2 rounded-lg border border-slate-200">
                        <div className="col-span-6 font-semibold text-slate-800">
                          {it.eppName}
                          <span className="block text-[10px] font-mono text-slate-400">{it.eppCode}</span>
                        </div>
                        <div className="col-span-2">
                          <label className="text-[9px] text-slate-500 block">Cant.</label>
                          <input
                            type="number"
                            min={1}
                            value={it.quantity}
                            onChange={e => {
                              const q = Math.max(1, Number(e.target.value));
                              setDeliveryForm(prev => ({
                                ...prev,
                                selectedItems: prev.selectedItems.map((s, i) => (i === idx ? { ...s, quantity: q } : s))
                              }));
                            }}
                            className="w-full px-2 py-1 rounded border border-slate-300 text-center font-bold"
                          />
                        </div>
                        <div className="col-span-3">
                          <label className="text-[9px] text-slate-500 block">Talla (si aplica)</label>
                          <input
                            type="text"
                            placeholder="Ej. M, L, 40"
                            value={it.size || ''}
                            onChange={e => {
                              const sz = e.target.value;
                              setDeliveryForm(prev => ({
                                ...prev,
                                selectedItems: prev.selectedItems.map((s, i) => (i === idx ? { ...s, size: sz } : s))
                              }));
                            }}
                            className="w-full px-2 py-1 rounded border border-slate-300"
                          />
                        </div>
                        <div className="col-span-1 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setDeliveryForm(prev => ({
                                ...prev,
                                selectedItems: prev.selectedItems.filter((_, i) => i !== idx)
                              }))
                            }
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                            title="Quitar elemento"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Agregar otro elemento..."
                    value={manualDeliveryItemName}
                    onChange={e => setManualDeliveryItemName(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Talla (opcional)"
                    value={manualDeliveryItemSize}
                    onChange={e => setManualDeliveryItemSize(e.target.value)}
                    className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!manualDeliveryItemName.trim()) return;
                      setDeliveryForm(prev => ({
                        ...prev,
                        selectedItems: [
                          ...prev.selectedItems,
                          {
                            eppCode: `EPP-ENT-${prev.selectedItems.length + 1}`,
                            eppName: manualDeliveryItemName.trim(),
                            quantity: 1,
                            size: manualDeliveryItemSize.trim(),
                            brand: '',
                            certCode: ''
                          }
                        ]
                      }));
                      setManualDeliveryItemName('');
                      setManualDeliveryItemSize('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-teal-700 text-white font-bold cursor-pointer"
                  >
                    + Agregar
                  </button>
                </div>
              </div>
            )}

            {/* Tablerito Digital de Firma del Trabajador */}
            <div className="p-3.5 rounded-xl bg-teal-50/40 border border-teal-200 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold text-teal-950 flex items-center gap-1.5">
                  <PenTool className="w-3.5 h-3.5 text-teal-700" />
                  <span>Firma Digital del Trabajador (Tablerito Táctil) *</span>
                </label>
                <button
                  type="button"
                  onClick={clearSignaturePad}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 bg-white text-[10px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Limpiar firma</span>
                </button>
              </div>
              <canvas
                ref={signatureCanvasRef}
                width={520}
                height={140}
                onMouseDown={handleSigStart}
                onMouseMove={handleSigMove}
                onMouseUp={handleSigEnd}
                onMouseLeave={handleSigEnd}
                onTouchStart={handleSigStart}
                onTouchMove={handleSigMove}
                onTouchEnd={handleSigEnd}
                className="w-full h-32 bg-white border border-dashed border-teal-400 rounded-xl touch-none cursor-crosshair"
              />
              <p className="text-[10px] text-slate-500">
                El trabajador firma directamente con el dedo o mouse para validar el recibido conforme de los EPP.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  clearSignaturePad();
                  setIsDeliveryModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#0f6b5c] text-white font-bold cursor-pointer">
                Guardar Entrega y Asociar al Expediente
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL VISTA PREVIA FIRMA / EVIDENCIA DE ENTREGA */}
      {previewSignatureDelivery && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl border border-slate-200 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="font-black text-slate-900 text-sm">
                Evidencia de Firma — {previewSignatureDelivery.consecutive}
              </h4>
              <button
                type="button"
                onClick={() => setPreviewSignatureDelivery(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1 text-slate-700">
              <p><strong>Trabajador:</strong> {previewSignatureDelivery.workerName}</p>
              <p><strong>Fecha de entrega:</strong> {previewSignatureDelivery.deliveryDate}</p>
              <p><strong>Elementos:</strong> {previewSignatureDelivery.itemsDelivered.map(i => `${i.eppName}${i.size ? ` (Talla ${i.size})` : ''}`).join(', ')}</p>
            </div>
            {previewSignatureDelivery.workerSignatureDataUrl && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-center">
                <img
                  src={previewSignatureDelivery.workerSignatureDataUrl}
                  alt="Firma digital"
                  className="max-h-36 object-contain bg-white rounded border border-slate-200 p-2"
                />
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => exportEppDeliveryReceiptPdf(previewSignatureDelivery, organization)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white font-bold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Descargar Comprobante PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
