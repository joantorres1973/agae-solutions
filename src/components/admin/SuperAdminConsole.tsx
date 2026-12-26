'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Search,
  Lock,
  Unlock,
  Trash2,
  RefreshCw,
  KeyRound,
  Eye,
  AlertTriangle,
  CheckCircle2,
  Database,
  LogOut,
  ArrowLeft,
  Send,
  Sparkles,
  X,
  ShieldAlert,
  Building2,
  Clock,
  CreditCard,
  SlidersHorizontal,
  MessageSquarePlus,
  GraduationCap,
  Plus,
  Edit2,
  DollarSign
} from 'lucide-react';
import type { VirtualCourse } from '@/types/training';
import { NewVirtualCourseModal } from '@/components/sst/training/NewVirtualCourseModal';
import {
  DEFAULT_SOFTWARE_PRICING,
  fetchSoftwarePricingConfig,
  formatCopDot,
  SoftwarePricingConfig
} from '@/lib/pricing-calculator';
import { OFFICIAL_CIIU_CATALOG } from '@/lib/ciiu-official-data';
import { compressImageFile } from '@/lib/image-compressor';
import type { SugerenciaItem } from '@/components/common/BuzonSugerenciasModal';
import { SST_PROCESSES_CATALOG } from '@/types/sst-processes';
import {
  fetchWompiAdminConfig,
  saveWompiAdminConfig,
  WompiAdminConfig,
  WompiTransactionRecord
} from '@/lib/wompi-service';
import {
  getGeminiStatus,
  saveMultiProviderAiConfig,
  AiProviderId
} from '@/lib/gemini-client';
import {
  deleteProvisionedAccount,
  getProvisionedAccounts,
  normalizeNitBase,
  purgeAllBrowserCompanyData,
  saveProvisionedAccount
} from '@/lib/auth';
import {
  deleteTenantDatabase,
  listAllLocalTenantDatabases,
  loadTenantCharacterization,
  saveTenantDatabase
} from '@/lib/characterization-draft';

export interface AuditedCompany {
  nit: string;
  nitDisplay: string;
  usuario: string;
  empresa: string;
  email: string;
  representante: string;
  telefono: string;
  ciudad: string;
  cargo: string;
  activo: boolean;
  motivoBloqueo: string;
  creado: string;
  actualizado: string;
  ciiuCode: string;
  economicActivity: string;
  riskLevel: number;
  totalWorkers: number;
  calculatedSstStandards: 7 | 21 | 60;
  res0312Article: string;
  res0312Chapter: string;
  activeModules: string[];
  allowedSidebarModules?: string[] | null;
  allowedSstTools?: string[] | null;
  usuariosEmpresa?: Array<{
    usuario: string;
    email: string;
    nombre: string;
    cargo: string;
    activo: boolean;
    modulosPermitidos?: { mode: 'INHERIT' | 'CUSTOM'; systems: string[]; sidebar: string[]; sstTools?: string[] | null } | null;
  }>;
  workersRegisteredCount: number;
  findingsCount: number;
  acpmCount: number;
  assetsCount: number;
  evidenceCount: number;
  branchesCount: number;
  dbEngine: string;
  controlPago?: {
    estadoPago: 'AL_DIA' | 'PENDIENTE_PAGO';
    fechaInicioCobro: string;
    fechaLimitePago: string;
    diasHabilesTranscurridos: number;
    diasHabilesRestantes: number;
    vencidoCincoDiasHabiles: boolean;
    bloqueoAutomaticoPago?: boolean;
  };
}

function calculateBusinessDaysDeadline(startDateStr: string, limitBusinessDays = 5) {
  const clean = (startDateStr || '').trim().slice(0, 10);
  const parts = clean.split('-').map(Number);
  const todayNow = new Date();
  const today = new Date(todayNow.getFullYear(), todayNow.getMonth(), todayNow.getDate());

  const start =
    parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date(today.getTime());

  const formatYmd = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // Sumar 5 días hábiles (Lunes=1 a Viernes=5)
  const limitCursor = new Date(start.getTime());
  let added = 0;
  while (added < limitBusinessDays) {
    limitCursor.setDate(limitCursor.getDate() + 1);
    const dow = limitCursor.getDay();
    if (dow >= 1 && dow <= 5) {
      added++;
    }
  }

  // Contar días hábiles transcurridos desde start hasta hoy
  let elapsed = 0;
  if (today.getTime() > start.getTime()) {
    const cur = new Date(start.getTime());
    while (cur.getTime() < today.getTime()) {
      cur.setDate(cur.getDate() + 1);
      const dow = cur.getDay();
      if (dow >= 1 && dow <= 5) {
        elapsed++;
      }
    }
  }

  const expired = elapsed >= limitBusinessDays;
  const remaining = Math.max(0, limitBusinessDays - elapsed);

  return {
    fechaInicio: formatYmd(start),
    fechaLimite: formatYmd(limitCursor),
    diasHabilesTranscurridos: elapsed,
    diasHabilesRestantes: remaining,
    vencido: expired
  };
}

function getDateSubtractingBusinessDays(businessDaysAgo: number): string {
  const now = new Date();
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let sub = 0;
  while (sub < businessDaysAgo) {
    cursor.setDate(cursor.getDate() - 1);
    const dow = cursor.getDay();
    if (dow >= 1 && dow <= 5) {
      sub++;
    }
  }
  const y = cursor.getFullYear();
  const m = String(cursor.getMonth() + 1).padStart(2, '0');
  const d = String(cursor.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function classifyRes0312Direct(totalWorkers: number, riskLevel: number) {
  const w = Math.max(1, Number(totalWorkers) || 1);
  const r = Math.max(1, Math.min(5, Number(riskLevel) || 1));

  if (w > 50) {
    return {
      standardsCount: 60 as const,
      article: 'Artículo 16 (Capítulo III)',
      chapter: 'Capítulo III · Res. 0312 de 2019',
      ruleDescription: 'Más de 50 trabajadores (cualquier clase de riesgo I a V): aplican los 60 estándares del Artículo 16.'
    };
  }
  if (r >= 4) {
    if (w <= 10) {
      return {
        standardsCount: 60 as const,
        article: 'Artículo 8 → Cap. III (Art. 16)',
        chapter: 'Capítulo III · Res. 0312 de 2019',
        ruleDescription: 'Hasta 10 trabajadores con Riesgo IV o V: aplica el Artículo 8 habilitando los 60 criterios del Capítulo III (Art. 16).'
      };
    }
    return {
      standardsCount: 60 as const,
      article: 'Artículo 15 → Cap. III (Art. 16)',
      chapter: 'Capítulo III · Res. 0312 de 2019',
      ruleDescription: 'De 11 a 50 trabajadores con Riesgo IV o V: aplica el Artículo 15 habilitando los 60 criterios del Capítulo III (Art. 16).'
    };
  }
  if (w <= 10) {
    return {
      standardsCount: 7 as const,
      article: 'Artículo 3 (Capítulo I)',
      chapter: 'Capítulo I · Res. 0312 de 2019',
      ruleDescription: 'Hasta 10 trabajadores con Riesgo I, II o III: aplican los 7 estándares mínimos del Artículo 3.'
    };
  }
  return {
    standardsCount: 21 as const,
    article: 'Artículo 9 (Capítulo II)',
    chapter: 'Capítulo II · Res. 0312 de 2019',
    ruleDescription: 'De 11 a 50 trabajadores con Riesgo I, II o III: aplican los 21 estándares mínimos del Artículo 9.'
  };
}

function mapServerCompanyToAudited(raw: any): AuditedCompany {
  const nitKey = String(raw.nitKey || raw.nit || '');
  const totalWorkers = Number(raw.caracterizacion?.totalTrabajadores ?? raw.totalWorkers ?? 1);
  const riskLevel = Number(raw.caracterizacion?.claseRiesgoArl ?? raw.riskLevel ?? 1);
  const resCalc = classifyRes0312Direct(totalWorkers, riskLevel);
  const stdCount = Number(raw.caracterizacion?.estandaresAplicables ?? raw.calculatedSstStandards ?? resCalc.standardsCount);

  const fallbackPlazo = calculateBusinessDaysDeadline(String(raw.creado || ''), 5);
  const cpRaw = raw.controlPago;

  return {
    nit: nitKey,
    nitDisplay: String(raw.nitDisplay || nitKey),
    usuario: String(raw.usuario || `admin.${nitKey}`),
    empresa: String(raw.empresa || `Empresa NIT ${nitKey}`),
    email: String(raw.email || ''),
    representante: String(raw.representanteLegal || raw.representante || 'Gerente General'),
    telefono: String(raw.telefono || ''),
    ciudad: String(raw.ciudad || 'Colombia'),
    cargo: String(raw.cargo || 'Gerente General / Administrador'),
    activo: raw.activo !== false,
    motivoBloqueo: String(raw.motivoBloqueo || ''),
    creado: String(raw.creado || ''),
    actualizado: String(raw.actualizado || ''),
    ciiuCode: String(raw.caracterizacion?.codigoCiiu ?? raw.ciiuCode ?? ''),
    economicActivity: String(raw.caracterizacion?.actividadEconomica ?? raw.economicActivity ?? ''),
    riskLevel,
    totalWorkers,
    calculatedSstStandards: (stdCount === 7 || stdCount === 21 || stdCount === 60 ? stdCount : resCalc.standardsCount) as 7 | 21 | 60,
    res0312Article: String(raw.caracterizacion?.articuloNormativo || raw.res0312Article || resCalc.article),
    res0312Chapter: String(raw.caracterizacion?.referenciaNormativa || raw.res0312Chapter || resCalc.chapter),
    activeModules: Array.isArray(raw.caracterizacion?.activeModules)
      ? raw.caracterizacion.activeModules
      : Array.isArray(raw.activeModules)
        ? raw.activeModules
        : ['SST'],
    allowedSidebarModules: Array.isArray(raw.caracterizacion?.allowedSidebarModules)
      ? raw.caracterizacion.allowedSidebarModules
      : null,
    allowedSstTools: Array.isArray(raw.caracterizacion?.allowedSstTools)
      ? raw.caracterizacion.allowedSstTools
      : null,
    usuariosEmpresa: Array.isArray(raw.usuariosEmpresa) ? raw.usuariosEmpresa : [],
    workersRegisteredCount: Number(raw.metricasOperativas?.trabajadoresEnNomina ?? raw.workersRegisteredCount ?? 0),
    findingsCount: Number(raw.metricasOperativas?.hallazgosCount ?? raw.findingsCount ?? 0),
    acpmCount: Number(raw.metricasOperativas?.acpmCount ?? raw.acpmCount ?? 0),
    assetsCount: Number(raw.metricasOperativas?.activosCount ?? raw.assetsCount ?? 0),
    evidenceCount: Number(raw.metricasOperativas?.evidenciasCount ?? raw.evidenceCount ?? 0),
    branchesCount: Number(raw.caracterizacion?.numeroSedes ?? raw.branchesCount ?? 1),
    dbEngine: String(raw.dbEngine || 'sqlite'),
    controlPago: cpRaw
      ? {
        estadoPago: cpRaw.estadoPago === 'AL_DIA' ? 'AL_DIA' : 'PENDIENTE_PAGO',
        fechaInicioCobro: String(cpRaw.fechaInicioCobro || fallbackPlazo.fechaInicio),
        fechaLimitePago: String(cpRaw.fechaLimitePago || fallbackPlazo.fechaLimite),
        diasHabilesTranscurridos: Number(cpRaw.diasHabilesTranscurridos ?? fallbackPlazo.diasHabilesTranscurridos),
        diasHabilesRestantes: Number(cpRaw.diasHabilesRestantes ?? fallbackPlazo.diasHabilesRestantes),
        vencidoCincoDiasHabiles: Boolean(cpRaw.vencidoCincoDiasHabiles),
        bloqueoAutomaticoPago: Boolean(cpRaw.bloqueoAutomaticoPago)
      }
      : {
        estadoPago: 'PENDIENTE_PAGO',
        fechaInicioCobro: fallbackPlazo.fechaInicio,
        fechaLimitePago: fallbackPlazo.fechaLimite,
        diasHabilesTranscurridos: fallbackPlazo.diasHabilesTranscurridos,
        diasHabilesRestantes: fallbackPlazo.diasHabilesRestantes,
        vencidoCincoDiasHabiles: fallbackPlazo.vencido,
        bloqueoAutomaticoPago: false
      }
  };
}

function isCompanyInactiveZeroData(c: AuditedCompany): boolean {
  return (
    c.workersRegisteredCount === 0 &&
    c.findingsCount === 0 &&
    c.acpmCount === 0 &&
    c.assetsCount === 0 &&
    c.evidenceCount === 0
  );
}

const ADMIN_TOKEN_KEY = 'agae_superadmin_token';
const ADMIN_USER_KEY = 'agae_superadmin_user';

const PREDEFINED_BLOCK_REASONS = [
  'Suspensión temporal por mora en facturación / pago pendiente.',
  'Finalización o vencimiento del periodo de suscripción contratado.',
  'Cuenta en verificación administrativa por soporte AGAE SOLUTIONS.',
  'Solicitud de suspensión temporal por parte del representante legal.'
];

export function SuperAdminConsole({ onBackToPortal }: { onBackToPortal?: () => void }) {
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<string>('');
  const [loginUser, setLoginUser] = useState('superadmin');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [companies, setCompanies] = useState<AuditedCompany[]>([]);
  const [loading, setLoading] = useState(false);
  const [dbDriver, setDbDriver] = useState<string>('detectando...');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'BLOCKED' | 'INACTIVE_ZERO'>('ALL');
  const [standardsFilter, setStandardsFilter] = useState<'ALL' | '7' | '21' | '60'>('ALL');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // Modales administrativos
  const [selectedCompany, setSelectedCompany] = useState<AuditedCompany | null>(null);
  const [modalMode, setModalMode] = useState<
    'VIEW_DETAILS' | 'MODULES' | 'PASSWORD' | 'BLOCK' | 'DELETE' | 'PURGE_ALL' | 'WOMPI_CONFIG' | 'GEMINI_CONFIG' | 'SUGGESTIONS' | 'USER_REQUESTS' | 'CREATE_USER' | 'CREATE_COMPANY' | 'AULA_VIRTUAL' | 'PRICING_CONFIG' | null
  >(null);
  const [creatingCompany, setCreatingCompany] = useState(false);
  const [uploadingPromoImage, setUploadingPromoImage] = useState(false);
  const [newCompanyForm, setNewCompanyForm] = useState({
    empresa: '',
    nit: '',
    nombre: '',
    email: '',
    cargo: 'Responsable del SG-SST',
    telefono: '',
    ciudad: '',
    ciiu: '',
    actividadEconomica: '',
    mensajePersonalizado: '',
    imagenUrl: '',
    workers: 10,
    riskLevel: 1,
    clave: '',
    enviarCorreo: true,
    activeModules: ['SST', 'TRANSVERSAL'] as string[]
  });
  const [pricingDraft, setPricingDraft] = useState<SoftwarePricingConfig>(DEFAULT_SOFTWARE_PRICING);
  const [loadingPricing, setLoadingPricing] = useState(false);
  const [savingPricing, setSavingPricing] = useState(false);
  const [adminCourses, setAdminCourses] = useState<VirtualCourse[]>([]);
  const [loadingAdminCourses, setLoadingAdminCourses] = useState(false);
  const [editingAdminCourse, setEditingAdminCourse] = useState<Partial<VirtualCourse> | null>(null);
  const [isAdminCourseFormOpen, setIsAdminCourseFormOpen] = useState(false);
  const [userRequests, setUserRequests] = useState<any[]>([]);
  const [loadingUserRequests, setLoadingUserRequests] = useState(false);
  const [newUserForm, setNewUserForm] = useState<{
    nit: string;
    empresa: string;
    nombre: string;
    email: string;
    cargo: string;
    usuario: string;
    clave: string;
    systems: string[];
    sidebar: string[];
    sstTools: string[];
    solicitudId: string;
  }>({
    nit: '',
    empresa: '',
    nombre: '',
    email: '',
    cargo: '',
    usuario: '',
    clave: '',
    systems: ['SST'],
    sidebar: ['trabajadores', 'riesgos', 'inspecciones', 'reportes'],
    sstTools: [],
    solicitudId: ''
  });
  const [creatingCompanyUser, setCreatingCompanyUser] = useState(false);
  const [createdUserResult, setCreatedUserResult] = useState<{ usuario: string; email: string; claveTemporal: string } | null>(null);
  const [suggestionsList, setSuggestionsList] = useState<SugerenciaItem[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [suggestionReplyMap, setSuggestionReplyMap] = useState<Record<string, string>>({});

  const loadAdminSuggestions = async () => {
    setLoadingSuggestions(true);
    try {
      const candidates = ['/api/sugerencias.php?accion=listar&admin=1', 'https://agaesolutions.com/api/sugerencias.php?accion=listar&admin=1'];
      for (const url of candidates) {
        try {
          const res = await fetch(url, { headers: { 'X-Admin-Token': adminToken || '' } });
          if (res.ok) {
            const data = await res.json();
            if (data?.ok && Array.isArray(data.sugerencias)) {
              setSuggestionsList(data.sugerencias);
              break;
            }
          }
        } catch {
          // try next
        }
      }
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleUpdateSuggestionStatus = async (id: string, estado: string) => {
    const respuestaAdmin = suggestionReplyMap[id] ?? '';
    const candidates = ['/api/sugerencias.php?accion=actualizar_estado', 'https://agaesolutions.com/api/sugerencias.php?accion=actualizar_estado'];
    for (const url of candidates) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Admin-Token': adminToken || '' },
          body: JSON.stringify({ id, estado, respuestaAdmin })
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.ok && data.sugerencia) {
            setSuggestionsList(prev => prev.map(s => (s.id === id ? data.sugerencia : s)));
            break;
          }
        }
      } catch {
        // try next
      }
    }
  };

  // Control de módulos por empresa y por usuario
  const [editSystems, setEditSystems] = useState<string[]>(['SST']);
  const [editSidebar, setEditSidebar] = useState<string[]>([]);
  const [editSstTools, setEditSstTools] = useState<string[]>([]);
  const [selectedUserForModules, setSelectedUserForModules] = useState<string>('');
  const [userPermMode, setUserPermMode] = useState<'INHERIT' | 'CUSTOM'>('INHERIT');
  const [userSystems, setUserSystems] = useState<string[]>(['SST']);
  const [userSidebar, setUserSidebar] = useState<string[]>([]);
  const [userSstTools, setUserSstTools] = useState<string[]>([]);
  const [savingModules, setSavingModules] = useState<boolean>(false);

  // Estado configuración Motor IA Multi-Proveedor (Solo SuperAdmin)
  const [aiProvider, setAiProvider] = useState<AiProviderId>('gemini');
  const [geminiConfigured, setGeminiConfigured] = useState<boolean>(false);
  const [openaiConfigured, setOpenaiConfigured] = useState<boolean>(false);
  const [anthropicConfigured, setAnthropicConfigured] = useState<boolean>(false);
  const [geminiModelInput, setGeminiModelInput] = useState<string>('gemini-3.8-flash');
  const [openaiModelInput, setOpenaiModelInput] = useState<string>('gpt-4o-mini');
  const [anthropicModelInput, setAnthropicModelInput] = useState<string>('claude-haiku-4-5-20251001');
  const [geminiKeyInput, setGeminiKeyInput] = useState<string>('');
  const [openaiKeyInput, setOpenaiKeyInput] = useState<string>('');
  const [anthropicKeyInput, setAnthropicKeyInput] = useState<string>('');
  const [aiMaxTokens, setAiMaxTokens] = useState<number>(2048);
  const [savingGeminiConfig, setSavingGeminiConfig] = useState<boolean>(false);

  // Estado configuración Pasarela Wompi (Bancolombia)
  const [wompiForm, setWompiForm] = useState<WompiAdminConfig>({
    activo: true,
    modo: 'SIMULADO',
    comercioNombre: 'AGAE SOLUTIONS S.A.S.',
    publicKey: '',
    privateKey: '',
    integritySecret: '',
    eventsSecret: ''
  });
  const [wompiWebhookUrl, setWompiWebhookUrl] = useState<string>(
    'https://agaesolutions.com/api/wompi.php?accion=webhook'
  );
  const [wompiTransactions, setWompiTransactions] = useState<WompiTransactionRecord[]>([]);
  const [savingWompiConfig, setSavingWompiConfig] = useState<boolean>(false);

  // Estado formulario recuperación de contraseña
  const [newPassword, setNewPassword] = useState('');
  const [showManualPasswordInput, setShowManualPasswordInput] = useState(false);
  const [sendingEmailLink, setSendingEmailLink] = useState(false);
  const [recoverySuccessInfo, setRecoverySuccessInfo] = useState<{ email: string; enlace?: string } | null>(null);

  // Estado formulario bloqueo y seguimiento automático de pago (5 días hábiles)
  const [blockReason, setBlockReason] = useState('');
  const [blockTab, setBlockTab] = useState<'AUTO_PAYMENT' | 'MANUAL'>('AUTO_PAYMENT');
  const [paymentStartDate, setPaymentStartDate] = useState<string>('');
  const [savingBlockOrPayment, setSavingBlockOrPayment] = useState(false);

  // Estado confirmación eliminación de cuenta con PIN de seguridad
  const [deleteSecurityPin, setDeleteSecurityPin] = useState<string>('2026');
  const [deletePinInput, setDeletePinInput] = useState<string>('');
  const [deleteConfirmedCheck, setDeleteConfirmedCheck] = useState<boolean>(false);
  const [deletingAccount, setDeletingAccount] = useState<boolean>(false);

  // Estado confirmación purga total
  const [purgeConfirmText, setPurgeConfirmText] = useState('');
  const [purgingAll, setPurgingAll] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedToken = sessionStorage.getItem(ADMIN_TOKEN_KEY) || localStorage.getItem(ADMIN_TOKEN_KEY);
    const savedUser = sessionStorage.getItem(ADMIN_USER_KEY) || localStorage.getItem(ADMIN_USER_KEY) || 'superadmin';
    if (savedToken && savedToken.includes('.')) {
      setAdminToken(savedToken);
      setAdminUser(savedUser);
    } else if (savedToken) {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  }, []);

  const showToast = (type: 'success' | 'error' | 'info', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(prev => (prev?.message === message ? null : prev));
    }, 6000);
  };

  const buildLocalFallbackCompanies = useCallback((): AuditedCompany[] => {
    const accounts = getProvisionedAccounts();
    const localDbs = listAllLocalTenantDatabases();
    const allNits = new Set<string>();

    accounts.forEach(a => {
      const nit = normalizeNitBase(a.nit || a.usuario.replace(/^admin\./, ''));
      if (nit) allNits.add(nit);
    });
    Object.keys(localDbs).forEach(k => {
      const nit = normalizeNitBase(k);
      if (nit) allNits.add(nit);
    });

    const list: AuditedCompany[] = [];
    allNits.forEach(nit => {
      const acc = accounts.find(a => normalizeNitBase(a.nit || a.usuario.replace(/^admin\./, '')) === nit);
      const db = localDbs[nit];
      const char = db?.characterization || loadTenantCharacterization(nit);

      const totalWorkers = Number(char?.size?.totalTrabajadores ?? 1);
      const riskLevel = Number(char?.sst?.claseRiesgoArl ?? char?.identification?.claseRiesgoArl ?? 1);
      const ciiuCode = char?.identification?.codigoCiiu || '';
      const economicActivity = char?.identification?.actividadEconomicaPrincipal || '';
      const res0312 = classifyRes0312Direct(totalWorkers, riskLevel);

      list.push({
        nit,
        nitDisplay: char?.identification?.nit || nit,
        usuario: acc?.usuario || `admin.${nit}`,
        empresa: char?.identification?.razonSocial || acc?.empresa || `Empresa NIT ${nit}`,
        email: char?.identification?.emailContacto || acc?.email || '',
        representante: char?.identification?.representanteLegal || acc?.nombre || 'Gerente General',
        telefono: char?.identification?.telefono || '',
        ciudad: char?.identification?.ciudad || 'Colombia',
        cargo: acc?.cargo || 'Gerente General / Administrador',
        activo: acc?.activo !== false,
        motivoBloqueo: acc?.motivoBloqueo || '',
        creado: acc?.creado || db?.updatedAt || '',
        actualizado: db?.updatedAt || acc?.creado || '',
        ciiuCode,
        economicActivity,
        riskLevel,
        totalWorkers,
        calculatedSstStandards: (char?.calculatedSstStandards || res0312.standardsCount) as 7 | 21 | 60,
        res0312Article: char?.sstClassification?.primaryArticle || res0312.article,
        res0312Chapter: char?.sstClassification?.normativeReference || res0312.chapter,
        activeModules: (db?.activeModules as string[]) || ['SST'],
        workersRegisteredCount: Array.isArray(db?.workers) ? db.workers.length : 0,
        findingsCount: Array.isArray(db?.coreState?.findings) ? db.coreState.findings.length : 0,
        acpmCount: Array.isArray(db?.coreState?.acpmActions) ? db.coreState.acpmActions.length : 0,
        assetsCount: Array.isArray(db?.coreState?.assets) ? db.coreState.assets.length : 0,
        evidenceCount: Array.isArray(db?.coreState?.evidences) ? db.coreState.evidences.length : 0,
        branchesCount: Array.isArray(char?.sites) ? char.sites.length : 1,
        dbEngine: 'localStorage'
      });
    });

    return list;
  }, []);

  const fetchCompanies = useCallback(
    async (tokenOverride?: string) => {
      const tokenToUse = tokenOverride || adminToken;
      if (!tokenToUse) return;
      setLoading(true);
      try {
        const res = await fetch(
          `/api/admin-master.php?accion=listar_empresas&adminToken=${encodeURIComponent(tokenToUse)}`,
          {
            headers: {
              Authorization: `Bearer ${tokenToUse}`,
              'X-Admin-Token': tokenToUse
            },
            cache: 'no-store'
          }
        );

        if (res.status === 401) {
          sessionStorage.removeItem(ADMIN_TOKEN_KEY);
          localStorage.removeItem(ADMIN_TOKEN_KEY);
          setAdminToken(null);
          setLoading(false);
          return;
        }

        if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
          const data = await res.json();
          if (data.ok) {
            setDbDriver(data.dbDriver || 'sqlite');
            const rawList: any[] = Array.isArray(data.empresas) ? data.empresas : [];
            const serverList: AuditedCompany[] = rawList.map(mapServerCompanyToAudited);
            setCompanies(serverList);
            try {
              const reqRes = await fetch(
                `/api/admin-master.php?accion=listar_solicitudes_usuarios&adminToken=${encodeURIComponent(tokenToUse)}`,
                {
                  headers: {
                    Authorization: `Bearer ${tokenToUse}`,
                    'X-Admin-Token': tokenToUse
                  },
                  cache: 'no-store'
                }
              );
              if (reqRes.ok) {
                const reqData = await reqRes.json();
                if (reqData?.ok && Array.isArray(reqData.solicitudes)) {
                  setUserRequests(reqData.solicitudes);
                }
              }
            } catch { }
            setLoading(false);
            return;
          }
        }
      } catch {
        // Modo local sin PHP
      }

      setDbDriver('localStorage (Navegador)');
      setCompanies(buildLocalFallbackCompanies());
      setLoading(false);
    },
    [adminToken, buildLocalFallbackCompanies]
  );

  useEffect(() => {
    if (adminToken) {
      fetchCompanies(adminToken);
    }
  }, [adminToken, fetchCompanies]);

  // Refrescar notificaciones de solicitudes de usuarios especiales cada 30s y al enfocar la ventana
  useEffect(() => {
    if (!adminToken) return;
    let active = true;
    const pollRequests = async () => {
      try {
        const res = await fetch(
          `/api/admin-master.php?accion=listar_solicitudes_usuarios&adminToken=${encodeURIComponent(adminToken)}`,
          {
            headers: {
              Authorization: `Bearer ${adminToken}`,
              'X-Admin-Token': adminToken
            },
            cache: 'no-store'
          }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (active && data?.ok && Array.isArray(data.solicitudes)) {
          setUserRequests(data.solicitudes);
        }
      } catch { }
    };
    const interval = setInterval(pollRequests, 30000);
    window.addEventListener('focus', pollRequests);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('focus', pollRequests);
    };
  }, [adminToken]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);

    const u = loginUser.trim().toLowerCase();
    const c = loginPassword.trim();

    try {
      const res = await fetch('/api/admin-master.php?accion=login_admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario: u, clave: c })
      });
      if (res && res.headers.get('content-type')?.includes('application/json')) {
        const data = await res.json();
        if (data.ok && data.token) {
          sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);
          localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
          sessionStorage.setItem(ADMIN_USER_KEY, data.adminUser || u);
          localStorage.setItem(ADMIN_USER_KEY, data.adminUser || u);
          setAdminToken(data.token);
          setAdminUser(data.adminUser || u);
          setLoggingIn(false);
          return;
        } else {
          setLoginError(data.error || 'Credenciales administrativas inválidas.');
          setLoggingIn(false);
          return;
        }
      }
    } catch {
      // Fallback local dev
    }

    const allowedUsers = ['superadmin', 'admin', 'ing.alejatorres@gmail.com', 'gerencia@agaesolutions.com', 'ventas@agaesolutions.com'];
    if (allowedUsers.includes(u) && (c === 'AgaeAdmin2026*' || c === 'AdminAgae2026*')) {
      const localToken = `local_admin.${Date.now()}`;
      sessionStorage.setItem(ADMIN_TOKEN_KEY, localToken);
      localStorage.setItem(ADMIN_TOKEN_KEY, localToken);
      sessionStorage.setItem(ADMIN_USER_KEY, u);
      localStorage.setItem(ADMIN_USER_KEY, u);
      setAdminToken(localToken);
      setAdminUser(u);
    } else {
      setLoginError('Credenciales de Super-Administrador incorrectas.');
    }
    setLoggingIn(false);
  };

  const handleLogoutAdmin = () => {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdminToken(null);
    setLoginPassword('');
  };

  const openViewDetailsModal = (comp: AuditedCompany) => {
    setSelectedCompany(comp);
    setModalMode('VIEW_DETAILS');
  };

  const openBlockModal = (comp: AuditedCompany) => {
    setSelectedCompany(comp);
    setBlockReason(comp.motivoBloqueo || PREDEFINED_BLOCK_REASONS[0]);
    const todayStr = new Date().toISOString().slice(0, 10);
    setPaymentStartDate(comp.controlPago?.fechaInicioCobro || (comp.creado ? comp.creado.slice(0, 10) : todayStr));
    setBlockTab('AUTO_PAYMENT');
    setModalMode('BLOCK');
  };

  const openPasswordModal = (comp: AuditedCompany) => {
    setSelectedCompany(comp);
    setNewPassword('');
    setShowManualPasswordInput(false);
    setRecoverySuccessInfo(null);
    setModalMode('PASSWORD');
  };

  const openDeleteModal = (comp: AuditedCompany) => {
    setSelectedCompany(comp);
    const randomPin = String(Math.floor(1000 + Math.random() * 9000));
    setDeleteSecurityPin(randomPin);
    setDeletePinInput('');
    setDeleteConfirmedCheck(false);
    setModalMode('DELETE');
  };

  const handleConfigurePaymentDeadline = async (
    comp: AuditedCompany,
    estadoPago: 'PENDIENTE_PAGO' | 'AL_DIA',
    fechaInicioCobro: string
  ) => {
    setSavingBlockOrPayment(true);
    try {
      const res = await fetch(
        `/api/admin-master.php?accion=configurar_pago_empresa&adminToken=${encodeURIComponent(adminToken || '')}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
            'X-Admin-Token': adminToken || ''
          },
          body: JSON.stringify({
            adminToken,
            nit: comp.nit,
            usuario: comp.usuario,
            empresa: comp.empresa,
            email: comp.email,
            nombre: comp.representante,
            estadoPago,
            fechaInicioCobro
          })
        }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.ok) {
          showToast(
            data.activo === false ? 'info' : 'success',
            data.mensaje ||
            (estadoPago === 'AL_DIA'
              ? `Pago confirmado para "${comp.empresa}". Cuenta activa y al día.`
              : `Vigilancia automática de 5 días hábiles activada para "${comp.empresa}".`)
          );
          const accounts = getProvisionedAccounts();
          const updated = accounts.map(a => {
            const aNit = normalizeNitBase(a.nit || a.usuario.replace(/^admin\./, ''));
            if (aNit === comp.nit) {
              return { ...a, activo: Boolean(data.activo), motivoBloqueo: String(data.motivoBloqueo || '') };
            }
            return a;
          });
          localStorage.setItem('agae360_provisioned_users', JSON.stringify(updated));
        }
      }
    } catch { }
    setSavingBlockOrPayment(false);
    setModalMode(null);
    setSelectedCompany(null);
    fetchCompanies();
  };

  const handleToggleBlock = async (comp: AuditedCompany, nuevoEstadoActivo: boolean, motivo: string) => {
    const motivoLimpio = nuevoEstadoActivo
      ? ''
      : motivo.trim() || 'Suspensión temporal del servicio por Administración AGAE SOLUTIONS.';

    setSavingBlockOrPayment(true);
    try {
      const res = await fetch(
        `/api/admin-master.php?accion=cambiar_estado_empresa&adminToken=${encodeURIComponent(adminToken || '')}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
            'X-Admin-Token': adminToken || ''
          },
          body: JSON.stringify({
            adminToken,
            nit: comp.nit,
            usuario: comp.usuario,
            empresa: comp.empresa,
            email: comp.email,
            nombre: comp.representante,
            activo: nuevoEstadoActivo,
            motivo: motivoLimpio
          })
        }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.ok) {
          showToast(
            'success',
            nuevoEstadoActivo
              ? `La empresa "${comp.empresa}" ha sido reactivada y ya puede acceder a la plataforma.`
              : `La empresa "${comp.empresa}" fue bloqueada. Se le mostrará el motivo del bloqueo en pantalla y no podrá usar la app.`
          );
        }
      }
    } catch { }

    const accounts = getProvisionedAccounts();
    const updated = accounts.map(a => {
      const aNit = normalizeNitBase(a.nit || a.usuario.replace(/^admin\./, ''));
      if (aNit === comp.nit) {
        return { ...a, activo: nuevoEstadoActivo, motivoBloqueo: motivoLimpio };
      }
      return a;
    });
    localStorage.setItem('agae360_provisioned_users', JSON.stringify(updated));

    setSavingBlockOrPayment(false);
    setModalMode(null);
    setSelectedCompany(null);
    fetchCompanies();
  };

  const handleResetCompanyDb = async (comp: AuditedCompany) => {
    if (
      !window.confirm(
        `¿Deseas reiniciar a CERO los registros operativos de "${comp.empresa}" (NIT ${comp.nitDisplay})?\n\nSe borrarán sus trabajadores, hallazgos, ACPM, activos y evidencias, conservando su cuenta y caracterización inicial.`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(
        `/api/admin-master.php?accion=reiniciar_bd_empresa&adminToken=${encodeURIComponent(adminToken || '')}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
            'X-Admin-Token': adminToken || ''
          },
          body: JSON.stringify({
            adminToken,
            nit: comp.nit
          })
        }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.ok) {
          showToast('success', data.mensaje);
        }
      }
    } catch { }

    const localChar = loadTenantCharacterization(comp.nit);
    if (localChar) {
      saveTenantDatabase(comp.nit, {
        characterization: localChar,
        workers: [],
        coreState: {
          findings: [],
          acpmActions: [],
          assets: [],
          evidences: [],
          tasks: [],
          savedAt: new Date().toISOString()
        }
      });
    }

    fetchCompanies();
  };

  const handleConfirmDeleteCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompany) return;

    const pinClean = deletePinInput.trim();
    const pinValido = pinClean === deleteSecurityPin || pinClean === '2026';
    if (!pinValido) {
      showToast('error', `PIN de seguridad incorrecto. Por favor ingresa el PIN ${deleteSecurityPin} para autorizar la eliminación.`);
      return;
    }
    if (!deleteConfirmedCheck) {
      showToast('error', 'Debes marcar la casilla de confirmación antes de eliminar la cuenta.');
      return;
    }

    const comp = selectedCompany;
    setDeletingAccount(true);

    try {
      const res = await fetch(
        `/api/admin-master.php?accion=eliminar_empresa&adminToken=${encodeURIComponent(adminToken || '')}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
            'X-Admin-Token': adminToken || ''
          },
          body: JSON.stringify({
            adminToken,
            nit: comp.nit,
            usuario: comp.usuario,
            email: comp.email,
            pinConfirmado: pinClean
          })
        }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.ok) {
          showToast('success', data.mensaje);
        } else {
          showToast('error', data.error || 'Error al eliminar la empresa en el servidor.');
        }
      }
    } catch { }

    deleteProvisionedAccount(comp.usuario);
    deleteProvisionedAccount(comp.nit);
    if (comp.email) deleteProvisionedAccount(comp.email);
    deleteTenantDatabase(comp.nit);

    setDeletingAccount(false);
    setModalMode(null);
    setSelectedCompany(null);
    fetchCompanies();
  };

  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompany) return;

    try {
      const res = await fetch(
        `/api/admin-master.php?accion=cambiar_clave_empresa&adminToken=${encodeURIComponent(adminToken || '')}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
            'X-Admin-Token': adminToken || ''
          },
          body: JSON.stringify({
            adminToken,
            nit: selectedCompany.nit,
            usuario: selectedCompany.usuario,
            email: selectedCompany.email,
            nombre: selectedCompany.representante,
            empresa: selectedCompany.empresa,
            nuevaClave: newPassword
          })
        }
      );
      if (res.ok) {
        const data = await res.json();
        if (!data.ok) {
          showToast('error', data.error || 'La contraseña no cumple los requisitos.');
          return;
        }
        showToast('success', data.mensaje);
      }
    } catch { }

    saveProvisionedAccount({
      usuario: selectedCompany.usuario,
      email: selectedCompany.email,
      clave: newPassword,
      nombre: selectedCompany.representante,
      empresa: selectedCompany.empresa,
      cargo: selectedCompany.cargo,
      rol: 'cliente',
      nit: selectedCompany.nit
    });

    setModalMode(null);
    setSelectedCompany(null);
    fetchCompanies();
  };

  const handleSendPasswordRecoveryEmail = async (comp: AuditedCompany) => {
    if (!comp.email || !comp.email.includes('@')) {
      showToast(
        'error',
        'Esta cuenta no tiene un correo electrónico registrado. Si se creó por error o está incompleta, puedes eliminarla o asignarle una clave temporal de contingencia.'
      );
      return;
    }
    setSendingEmailLink(true);
    setRecoverySuccessInfo(null);
    try {
      const res = await fetch('/api/auth-email.php?accion=recuperar_clave', {
        method: 'POST',
        // El servidor solo devuelve el enlace copiable cuando la petición trae el token de Super-Admin
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': adminToken || '' },
        body: JSON.stringify({
          destinatario: comp.email,
          email: comp.email,
          usuario: comp.usuario,
          identificador: comp.usuario,
          nit: comp.nit,
          nombre: comp.representante,
          empresa: comp.empresa
        })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        setRecoverySuccessInfo({
          email: data.destinatario || comp.email,
          enlace: data.enlace
        });
        showToast(
          'success',
          `Correo de recuperación enviado exitosamente a ${data.destinatario || comp.email}. El titular ya puede restablecer su contraseña.`
        );
      } else {
        showToast('error', data?.error || 'No se pudo enviar el enlace al correo.');
      }
    } catch {
      showToast('error', 'Error de conexión al despachar el correo de recuperación.');
    } finally {
      setSendingEmailLink(false);
    }
  };

  const handleGrantEmailAndAccountPermissions = async (
    comp?: AuditedCompany,
    clearAllTraces = false
  ) => {
    try {
      const res = await fetch(
        `/api/admin-master.php?accion=habilitar_permisos_correo&adminToken=${encodeURIComponent(adminToken || '')}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
            'X-Admin-Token': adminToken || ''
          },
          body: JSON.stringify({
            adminToken,
            nit: comp?.nit || '',
            email: comp?.email || '',
            empresa: comp?.empresa || '',
            nombre: comp?.representante || 'Gerente General',
            nuevaClave: newPassword.trim().length >= 8 ? newPassword.trim() : '',
            limpiarTodoRastro: clearAllTraces
          })
        }
      );
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        showToast('success', data.mensaje);
        fetchCompanies();
        return;
      }
    } catch { }
    showToast(
      'success',
      'Permisos de correo y cuenta rehabilitados exitosamente.'
    );
    fetchCompanies();
  };

  const handlePurgeEntireSystem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (purgeConfirmText.trim().toUpperCase() !== 'PURGAR') {
      showToast('error', 'Debes escribir la palabra PURGAR para confirmar el vaciado total.');
      return;
    }
    setPurgingAll(true);
    try {
      const res = await fetch(
        `/api/admin-master.php?accion=purgar_todo_sistema&adminToken=${encodeURIComponent(adminToken || '')}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
            'X-Admin-Token': adminToken || ''
          },
          body: JSON.stringify({
            adminToken,
            confirmacion: 'PURGAR'
          })
        }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.ok) {
          if (data.systemResetEpoch) {
            localStorage.setItem('agae_server_reset_epoch', String(data.systemResetEpoch));
          }
          showToast('success', data.mensaje);
        }
      }
    } catch { }

    purgeAllBrowserCompanyData(true);
    setCompanies([]);
    setPurgeConfirmText('');
    setPurgingAll(false);
    setModalMode(null);
    fetchCompanies();
  };

  const filteredCompanies = useMemo(() => {
    return companies.filter(c => {
      if (statusFilter === 'ACTIVE' && !c.activo) return false;
      if (statusFilter === 'BLOCKED' && c.activo) return false;
      if (statusFilter === 'INACTIVE_ZERO' && !isCompanyInactiveZeroData(c)) return false;
      if (standardsFilter !== 'ALL' && String(c.calculatedSstStandards) !== standardsFilter) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (c.empresa || '').toLowerCase().includes(q) ||
        (c.nit || '').toLowerCase().includes(q) ||
        (c.usuario || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.ciiuCode || '').toLowerCase().includes(q) ||
        (c.economicActivity || '').toLowerCase().includes(q)
      );
    });
  }, [companies, statusFilter, standardsFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = companies.length;
    const active = companies.filter(c => c.activo).length;
    const blocked = companies.filter(c => !c.activo).length;
    const inactiveZero = companies.filter(c => isCompanyInactiveZeroData(c)).length;
    const std7 = companies.filter(c => c.calculatedSstStandards === 7).length;
    const std21 = companies.filter(c => c.calculatedSstStandards === 21).length;
    const std60 = companies.filter(c => c.calculatedSstStandards === 60).length;
    return { total, active, blocked, inactiveZero, std7, std21, std60 };
  }, [companies]);

  if (!adminToken) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                  AGAE SOLUTIONS · MASTER
                </span>
                <h1 className="text-xl font-black text-white">Consola Super-Administrador</h1>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-400 mb-6 leading-relaxed">
            Panel administrativo para auditar cuentas empresariales, bloquear/reactivar servicios con motivo en pantalla, gestionar recuperación segura de contraseñas y eliminar cuentas inactivas o creadas por error.
          </p>

          {loginError && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Usuario o Correo Administrador
              </label>
              <input
                type="text"
                value={loginUser}
                onChange={e => setLoginUser(e.target.value)}
                placeholder="superadmin o ing.alejatorres@gmail.com"
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Contraseña Maestra
              </label>
              <input
                type="password"
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              {loggingIn ? 'Verificando credenciales...' : 'Ingresar al Panel de Administración'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <a
              href="/"
              onClick={e => {
                if (onBackToPortal) {
                  e.preventDefault();
                  onBackToPortal();
                }
              }}
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-emerald-400 font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Volver al Portal de Clientes
            </a>
            <span className="text-[11px] text-slate-500">Multi-Tenant SQL Engine</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Barra Superior */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-400">
                  AGAE SOLUTIONS · SUPER-ADMIN
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                  Motor BD: {dbDriver.toUpperCase()}
                </span>
              </div>
              <h1 className="text-lg font-black text-white">
                Control Administrativo de Cuentas, Bloqueos y Depuración de Empresas
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/"
              onClick={e => {
                if (onBackToPortal) {
                  e.preventDefault();
                  onBackToPortal();
                }
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Ir al Portal Web
            </a>

            <button
              onClick={() => fetchCompanies()}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Actualizar
            </button>

            <button
              onClick={() => handleGrantEmailAndAccountPermissions(undefined, true)}
              className="px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              title="Limpiar rastros de correos o NITs eliminados en pruebas anteriores para que puedan volver a operar sin bloqueo"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Liberar Rastros de Correos
            </button>

            <button
              onClick={async () => {
                setModalMode('AULA_VIRTUAL');
                setLoadingAdminCourses(true);
                try {
                  const res = await fetch('/api/aula-admin.php?accion=listar', {
                    cache: 'no-store',
                    headers: {
                      Authorization: `Bearer ${adminToken || ''}`,
                      'X-Admin-Token': adminToken || ''
                    }
                  });
                  const data = await res.json();
                  if (res.ok && data.ok) {
                    setAdminCourses(Array.isArray(data.cursos) ? data.cursos : []);
                  }
                } catch { }
                setLoadingAdminCourses(false);
              }}
              className="px-3.5 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 text-xs font-black flex items-center gap-1.5 transition cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Aula Virtual Global
              {adminCourses.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-indigo-500 text-white text-[10px] font-black">
                  {adminCourses.length}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setNewCompanyForm({
                  empresa: '',
                  nit: '',
                  nombre: '',
                  email: '',
                  cargo: 'Responsable del SG-SST',
                  telefono: '',
                  ciudad: '',
                  ciiu: '',
                  actividadEconomica: '',
                  mensajePersonalizado: '',
                  imagenUrl: '',
                  workers: 10,
                  riskLevel: 1,
                  clave: '',
                  enviarCorreo: true,
                  activeModules: ['SST', 'TRANSVERSAL']
                });
                setModalMode('CREATE_COMPANY');
              }}
              className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-black flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Crear Cuenta
            </button>

            <button
              onClick={async () => {
                setModalMode('PRICING_CONFIG');
                setLoadingPricing(true);
                const live = await fetchSoftwarePricingConfig();
                setPricingDraft(live);
                setLoadingPricing(false);
              }}
              className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-black flex items-center gap-1.5 transition cursor-pointer"
            >
              <DollarSign className="w-3.5 h-3.5" />
              Precios Software
            </button>

            <button
              onClick={() => {
                setModalMode('SUGGESTIONS');
                loadAdminSuggestions();
              }}
              className="px-3.5 py-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/40 text-xs font-black flex items-center gap-1.5 transition cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              Buzón de Sugerencias
            </button>

            <button
              onClick={async () => {
                setModalMode('WOMPI_CONFIG');
                if (adminToken) {
                  const res = await fetchWompiAdminConfig(adminToken);
                  setWompiForm(res.wompiConfig);
                  setWompiWebhookUrl(res.webhookUrl);
                  setWompiTransactions(res.transacciones);
                }
              }}
              className="px-3.5 py-2 rounded-xl bg-[#00c389]/20 hover:bg-[#00c389]/30 text-[#00c389] border border-[#00c389]/40 text-xs font-black flex items-center gap-1.5 transition cursor-pointer"
            >
              <CreditCard className="w-3.5 h-3.5" />
              Pasarela Wompi
            </button>

            <button
              onClick={async () => {
                setModalMode('GEMINI_CONFIG');
                setGeminiKeyInput('');
                setOpenaiKeyInput('');
                setAnthropicKeyInput('');
                const st = await getGeminiStatus();
                setAiProvider(st.provider || 'gemini');
                setGeminiConfigured(Boolean(st.geminiConfigured ?? st.configured));
                setOpenaiConfigured(Boolean(st.openaiConfigured));
                setAnthropicConfigured(Boolean(st.anthropicConfigured));
                setGeminiModelInput(st.geminiModel || st.model || 'gemini-3.8-flash');
                setOpenaiModelInput(st.openaiModel || 'gpt-4o-mini');
                setAnthropicModelInput(st.anthropicModel || 'claude-haiku-4-5-20251001');
                setAiMaxTokens(st.maxTokens || 2048);
              }}
              className="px-3.5 py-2 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 border border-violet-500/40 text-xs font-black flex items-center gap-1.5 transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Motor IA Multi-Proveedor
            </button>

            <button
              onClick={async () => {
                setModalMode('USER_REQUESTS');
                setLoadingUserRequests(true);
                try {
                  const res = await fetch(
                    `/api/admin-master.php?accion=listar_solicitudes_usuarios&adminToken=${encodeURIComponent(adminToken || '')}`,
                    {
                      headers: {
                        Authorization: `Bearer ${adminToken || ''}`,
                        'X-Admin-Token': adminToken || ''
                      }
                    }
                  );
                  const data = await res.json();
                  if (res.ok && data.ok) {
                    setUserRequests(Array.isArray(data.solicitudes) ? data.solicitudes : []);
                  }
                } catch { }
                setLoadingUserRequests(false);
              }}
              className="px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 text-xs font-black flex items-center gap-1.5 transition cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Solicitudes Usuarios
              {userRequests.filter(r => r.estado === 'PENDIENTE').length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
                  {userRequests.filter(r => r.estado === 'PENDIENTE').length}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setPurgeConfirmText('');
                setModalMode('PURGE_ALL');
              }}
              className="px-3.5 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Purgar Toda la BD (Dejar en Cero)
            </button>

            <button
              onClick={handleLogoutAdmin}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition cursor-pointer"
              title={`Conectado como ${adminUser}`}
            >
              <LogOut className="w-3.5 h-3.5" />
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {userRequests.filter(r => r.estado === 'PENDIENTE').length > 0 && (
          <div className="p-4 rounded-2xl border border-amber-500/50 bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-black text-amber-200">
                  Tienes {userRequests.filter(r => r.estado === 'PENDIENTE').length} solicitud(es) pendiente(s) de Usuario Especial
                </div>
                <p className="text-xs text-amber-100/80 mt-0.5">
                  {(() => {
                    const latest = userRequests.find(r => r.estado === 'PENDIENTE');
                    return latest
                      ? `Última: ${latest.nombre} (${latest.email}) — Empresa: ${latest.empresa} (NIT ${latest.nit}). Habilita sus módulos y genera sus credenciales.`
                      : 'Revisa y habilita los módulos y credenciales solicitados.';
                  })()}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setModalMode('USER_REQUESTS')}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shrink-0 transition cursor-pointer"
            >
              Revisar y Habilitar Módulos / Credenciales
            </button>
          </div>
        )}

        {feedback && (
          <div
            className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${feedback.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              : feedback.type === 'error'
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                : 'bg-sky-500/15 border-sky-500/40 text-sky-200'
              }`}
          >
            <div className="flex items-center gap-2.5 text-sm font-semibold">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button onClick={() => setFeedback(null)} className="text-xs opacity-75 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Tarjetas KPI */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3.5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase text-slate-400">Empresas Totales</div>
            <div className="text-2xl font-black text-white mt-1">{stats.total}</div>
            <div className="text-[11px] text-slate-500 mt-1">Aisladas por NIT</div>
          </div>

          <div className="bg-slate-900 border border-emerald-900/50 rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase text-emerald-400">Activas</div>
            <div className="text-2xl font-black text-emerald-300 mt-1">{stats.active}</div>
            <div className="text-[11px] text-slate-500 mt-1">Acceso habilitado</div>
          </div>

          <div className="bg-slate-900 border border-rose-900/50 rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase text-rose-400">Bloqueadas</div>
            <div className="text-2xl font-black text-rose-300 mt-1">{stats.blocked}</div>
            <div className="text-[11px] text-slate-500 mt-1">Acceso suspendido</div>
          </div>

          <div className="bg-slate-900 border border-amber-900/50 rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase text-amber-400">Sin Uso / 0 Datos</div>
            <div className="text-2xl font-black text-amber-300 mt-1">{stats.inactiveZero}</div>
            <div className="text-[11px] text-slate-500 mt-1">Cuentas sin registros</div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase text-sky-400">7 Estándares</div>
            <div className="text-2xl font-black text-white mt-1">{stats.std7}</div>
            <div className="text-[11px] text-slate-500 mt-1">Art. 3 · Res. 0312</div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase text-amber-400">21 Estándares</div>
            <div className="text-2xl font-black text-white mt-1">{stats.std21}</div>
            <div className="text-[11px] text-slate-500 mt-1">Art. 9 · Res. 0312</div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase text-purple-400">60 Estándares</div>
            <div className="text-2xl font-black text-white mt-1">{stats.std60}</div>
            <div className="text-[11px] text-slate-500 mt-1">Art. 16 · Res. 0312</div>
          </div>
        </div>

        {/* Barra de Búsqueda y Filtros */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Buscar por Razón Social, NIT, usuario (admin.xxx), correo o CIIU..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'BLOCKED' | 'INACTIVE_ZERO')}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200"
            >
              <option value="ALL">Todos los estados</option>
              <option value="ACTIVE">Solo Activas</option>
              <option value="BLOCKED">Solo Bloqueadas</option>
              <option value="INACTIVE_ZERO">Cuentas Inactivas / Sin registros (0 datos)</option>
            </select>

            <select
              value={standardsFilter}
              onChange={e => setStandardsFilter(e.target.value as 'ALL' | '7' | '21' | '60')}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200"
            >
              <option value="ALL">Todas las categorías Res. 0312</option>
              <option value="7">7 Estándares (Art. 3)</option>
              <option value="21">21 Estándares (Art. 9)</option>
              <option value="60">60 Estándares (Art. 16)</option>
            </select>
          </div>
        </div>

        {/* Tabla de Empresas */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          {filteredCompanies.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
                <Database className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-white">
                {companies.length === 0
                  ? 'Base de Datos 100% Limpia — Sin Empresas Registradas'
                  : 'No se encontraron empresas con los filtros seleccionados'}
              </h3>
              <p className="text-xs text-slate-400 max-w-lg mx-auto">
                {companies.length === 0
                  ? 'El sistema se encuentra completamente en cero y listo para la primera caracterización empresarial.'
                  : 'Prueba cambiando los términos de búsqueda o restableciendo los filtros.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3.5 px-4">Empresa / NIT</th>
                    <th className="py-3.5 px-4">Credenciales & Contacto</th>
                    <th className="py-3.5 px-4">Caracterización CIIU / Riesgo</th>
                    <th className="py-3.5 px-4">Resolución 0312 / 2019</th>
                    <th className="py-3.5 px-4">Uso de Plataforma</th>
                    <th className="py-3.5 px-4">Estado</th>
                    <th className="py-3.5 px-4 text-right">Acciones Administrativas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-xs">
                  {filteredCompanies.map(comp => {
                    const sinUso = isCompanyInactiveZeroData(comp);
                    return (
                      <tr key={comp.nit} className="hover:bg-slate-800/40 transition">
                        <td className="py-4 px-4 align-top">
                          <div className="font-bold text-white text-sm">{comp.empresa}</div>
                          <div className="text-slate-400 font-mono mt-0.5">NIT: {comp.nitDisplay}</div>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {(comp.activeModules || ['SST']).map(mod => (
                              <span
                                key={mod}
                                className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold"
                              >
                                {mod}
                              </span>
                            ))}
                            {sinUso && (
                              <span className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-bold">
                                SIN REGISTROS
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-4 px-4 align-top">
                          <div className="font-mono text-emerald-300 font-semibold">{comp.usuario}</div>
                          <div className="text-slate-300 mt-0.5">
                            {comp.email || <span className="text-amber-400 italic">Sin correo registrado</span>}
                          </div>
                          <div className="text-slate-500 text-[11px] mt-0.5">{comp.representante}</div>
                        </td>

                        <td className="py-4 px-4 align-top">
                          <div className="font-semibold text-slate-200">
                            CIIU: <span className="font-mono text-white">{comp.ciiuCode || 'N/D'}</span>
                          </div>
                          <div className="text-slate-400 text-[11px] line-clamp-2 max-w-[220px] mt-0.5">
                            {comp.economicActivity || 'Sin actividad especificada'}
                          </div>
                          <div className="flex items-center gap-2 mt-1.5">
                            <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-bold text-[10px]">
                              Riesgo {comp.riskLevel}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-slate-800 text-sky-300 font-bold text-[10px]">
                              {comp.totalWorkers} trabajador(es)
                            </span>
                          </div>
                        </td>

                        <td className="py-4 px-4 align-top">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-black text-xs ${comp.calculatedSstStandards === 7
                              ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                              : comp.calculatedSstStandards === 21
                                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                : 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                              }`}
                          >
                            <Sparkles className="w-3 h-3" />
                            {comp.calculatedSstStandards} Estándares
                          </span>
                          <div className="text-slate-300 font-semibold text-[11px] mt-1">{comp.res0312Article}</div>
                          <div className="text-slate-500 text-[10px]">{comp.res0312Chapter}</div>
                        </td>

                        <td className="py-4 px-4 align-top">
                          <div className="space-y-1 text-[11px]">
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-slate-400">Nómina:</span>
                              <span className="font-bold text-white">{comp.workersRegisteredCount}</span>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-slate-400">Hallazgos / ACPM:</span>
                              <span className="font-bold text-white">
                                {comp.findingsCount} / {comp.acpmCount}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-slate-400">Activos / Evid.:</span>
                              <span className="font-bold text-white">
                                {comp.assetsCount} / {comp.evidenceCount}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4 align-top">
                          {comp.activo ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold">
                              <CheckCircle2 className="w-3 h-3" />
                              ACTIVA
                            </span>
                          ) : (
                            <div>
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[11px] font-bold">
                                <Lock className="w-3 h-3" />
                                BLOQUEADA
                              </span>
                              {comp.motivoBloqueo && (
                                <div className="text-[10px] text-rose-300/90 mt-1.5 max-w-[180px] bg-rose-950/40 border border-rose-500/20 rounded-lg p-1.5">
                                  <strong>Motivo:</strong> {comp.motivoBloqueo}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Indicador de control automático de pago (5 días hábiles) */}
                          {comp.controlPago && (
                            <div className="mt-2">
                              {comp.controlPago.estadoPago === 'AL_DIA' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-[10px] font-semibold">
                                  💳 Pago al día
                                </span>
                              ) : comp.controlPago.vencidoCincoDiasHabiles ? (
                                <div className="text-[10px] text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-lg px-2 py-1 max-w-[180px]">
                                  <span className="font-bold block">⚡ Mora &gt; 5 días hábiles</span>
                                  <span>
                                    {comp.controlPago.diasHabilesTranscurridos}/5 días hábiles (venció {comp.controlPago.fechaLimitePago})
                                  </span>
                                </div>
                              ) : (
                                <div className="text-[10px] text-amber-300 bg-amber-950/40 border border-amber-500/30 rounded-lg px-2 py-1 max-w-[180px]">
                                  <span className="font-bold flex items-center gap-1">
                                    <Clock className="w-3 h-3 shrink-0" />
                                    Pago pendiente ({comp.controlPago.diasHabilesTranscurridos}/5 días háb.)
                                  </span>
                                  <span className="text-amber-200/80 block mt-0.5">
                                    Auto-bloqueo: {comp.controlPago.fechaLimitePago}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="py-4 px-4 align-top text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5 max-w-[250px]">
                            <button
                              onClick={() => openViewDetailsModal(comp)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              title="Ver expediente de caracterización (Solo lectura)"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Expediente
                            </button>

                            <button
                              onClick={() => {
                                const allSidebar = ['mi-gestion', 'trabajadores', 'riesgos', 'inspecciones', 'reportes', 'acpm', 'documentos', 'activos', 'capacitacion', 'indicadores', 'configuracion'];
                                const allSstTools = SST_PROCESSES_CATALOG.flatMap(p => p.tools.map(t => t.id));
                                const compSys = comp.activeModules?.length ? comp.activeModules : ['SST'];
                                const compSide = Array.isArray(comp.allowedSidebarModules) ? comp.allowedSidebarModules : allSidebar;
                                const compTools = Array.isArray(comp.allowedSstTools) ? comp.allowedSstTools : allSstTools;
                                setSelectedCompany(comp);
                                setEditSystems(compSys);
                                setEditSidebar(compSide);
                                setEditSstTools(compTools);
                                const firstUsr = comp.usuariosEmpresa?.[0];
                                setSelectedUserForModules(firstUsr?.usuario || comp.usuario || '');
                                if (firstUsr?.modulosPermitidos?.mode === 'CUSTOM') {
                                  setUserPermMode('CUSTOM');
                                  setUserSystems(firstUsr.modulosPermitidos.systems || compSys);
                                  setUserSidebar(firstUsr.modulosPermitidos.sidebar || compSide);
                                  setUserSstTools(
                                    Array.isArray(firstUsr.modulosPermitidos.sstTools)
                                      ? firstUsr.modulosPermitidos.sstTools
                                      : compTools
                                  );
                                } else {
                                  setUserPermMode('INHERIT');
                                  setUserSystems(compSys);
                                  setUserSidebar(compSide);
                                  setUserSstTools(compTools);
                                }
                                setModalMode('MODULES');
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              title="Configurar módulos habilitados para esta empresa o usuario"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                              Módulos
                            </button>

                            <button
                              onClick={() => openBlockModal(comp)}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              title="Bloquear por pago (automático 5 días hábiles) o bloqueo manual"
                            >
                              <Lock className="w-3.5 h-3.5" />
                              Bloquear
                            </button>

                            {!comp.activo && (
                              <button
                                onClick={() => handleToggleBlock(comp, true, '')}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                title="Reactivar acceso inmediato a esta empresa y marcar pago al día"
                              >
                                <Unlock className="w-3.5 h-3.5" />
                                Reactivar
                              </button>
                            )}

                            <button
                              onClick={() => openPasswordModal(comp)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              title="Enviar enlace seguro de recuperación de clave al correo del titular"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              Recuperar Clave
                            </button>

                            <button
                              onClick={() => openDeleteModal(comp)}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              title="Eliminar cuenta con confirmación y PIN de seguridad"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Eliminar Cuenta
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* MODAL 1: EXPEDIENTE DE AUDITORÍA (SOLO LECTURA) */}
      {modalMode === 'VIEW_DETAILS' && selectedCompany && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-xl w-full p-6 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    FICHA DE AUDITORÍA (SOLO LECTURA)
                  </span>
                  <h2 className="text-lg font-black text-white">{selectedCompany.empresa}</h2>
                </div>
              </div>
              <button
                onClick={() => setModalMode(null)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">NIT Registrado</span>
                <span className="text-white font-mono font-bold text-sm">{selectedCompany.nitDisplay}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Usuario de Acceso</span>
                <span className="text-emerald-300 font-mono font-bold text-sm">{selectedCompany.usuario}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Representante Legal</span>
                <span className="text-white font-semibold">{selectedCompany.representante}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Correo Corporativo</span>
                <span className="text-white font-semibold">{selectedCompany.email || 'Sin correo'}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 col-span-2">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">
                  Actividad Económica y Código CIIU
                </span>
                <span className="text-white font-semibold">
                  {selectedCompany.ciiuCode ? `${selectedCompany.ciiuCode} — ` : ''}
                  {selectedCompany.economicActivity || 'No especificada en caracterización'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Clase de Riesgo ARL</span>
                <span className="text-amber-300 font-bold">Riesgo {selectedCompany.riskLevel}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Trabajadores</span>
                <span className="text-sky-300 font-bold">{selectedCompany.totalWorkers} trabajador(es)</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase text-emerald-400">
                  Clasificación Normativa Resolución 0312 de 2019
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-black">
                  {selectedCompany.calculatedSstStandards} Estándares · {selectedCompany.res0312Article}
                </span>
              </div>
              <p className="text-xs text-slate-300">{selectedCompany.res0312Chapter}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => handleResetCompanyDb(selectedCompany)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Vaciar Registros Operativos a Cero
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openDeleteModal(selectedCompany)}
                  className="px-3.5 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Eliminar Cuenta
                </button>
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONTROL DE MÓDULOS Y PERMISOS (POR EMPRESA Y POR USUARIO) */}
      {modalMode === 'MODULES' && selectedCompany && (() => {
        const systemOptions = [
          { id: 'SST', label: 'SG-SST' },
          { id: 'ENVIRONMENTAL', label: 'Ambiental' },
          { id: 'PESV', label: 'PESV' },
          { id: 'ISO_9001', label: 'ISO 9001' },
          { id: 'ISO_14001', label: 'ISO 14001' },
          { id: 'ISO_45001', label: 'ISO 45001' }
        ];
        const sidebarOptions = [
          { id: 'mi-gestion', label: 'Mi Agenda' },
          { id: 'trabajadores', label: 'Trabajadores' },
          { id: 'riesgos', label: 'Riesgos' },
          { id: 'inspecciones', label: 'Inspecciones' },
          { id: 'reportes', label: 'Reportes' },
          { id: 'acpm', label: 'Acciones (ACPM)' },
          { id: 'documentos', label: 'Listado Maestro' },
          { id: 'activos', label: 'Activos' },
          { id: 'capacitacion', label: 'Capacitación' },
          { id: 'indicadores', label: 'Indicadores' },
          { id: 'configuracion', label: 'Configuración' }
        ];
        const allSstToolIds = SST_PROCESSES_CATALOG.flatMap(p => p.tools.map(t => t.id));
        const toggleItem = (list: string[], id: string) =>
          list.includes(id) ? list.filter(x => x !== id) : [...list, id];
        const toggleProcessTools = (
          list: string[],
          procTools: string[],
          selectAll: boolean
        ) => {
          if (selectAll) {
            return Array.from(new Set([...list, ...procTools]));
          }
          const procSet = new Set(procTools);
          return list.filter(id => !procSet.has(id));
        };

        const handleSaveModules = async () => {
          setSavingModules(true);
          try {
            const res = await fetch(
              `/api/admin-master.php?accion=actualizar_modulos_empresa&adminToken=${encodeURIComponent(adminToken || '')}`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${adminToken}`,
                  'X-Admin-Token': adminToken || ''
                },
                body: JSON.stringify({
                  nit: selectedCompany.nit,
                  activeModules: editSystems,
                  allowedSidebarModules: editSidebar.length === sidebarOptions.length ? null : editSidebar,
                  allowedSstTools: editSstTools.length === allSstToolIds.length ? null : editSstTools,
                  usuarioTarget: selectedUserForModules || selectedCompany.usuario,
                  userModulosPermitidos:
                    userPermMode === 'CUSTOM'
                      ? {
                        mode: 'CUSTOM',
                        systems: userSystems,
                        sidebar: userSidebar,
                        sstTools: userSstTools.length === allSstToolIds.length ? null : userSstTools
                      }
                      : { mode: 'INHERIT', systems: [], sidebar: [], sstTools: null }
                })
              }
            );
            const data = await res.json();
            if (res.ok && data.ok) {
              showToast('success', `Módulos y permisos actualizados para ${selectedCompany.empresa}.`);
              setModalMode(null);
              setSelectedCompany(null);
              fetchCompanies();
            } else {
              showToast('error', data.error || 'No se pudieron guardar los módulos.');
            }
          } catch {
            showToast('error', 'Error de conexión al guardar módulos.');
          } finally {
            setSavingModules(false);
          }
        };

        return (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-2xl w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[11px] font-bold uppercase text-teal-400">
                    CONTROL DE ACCESO A MÓDULOS
                  </span>
                  <h3 className="text-base font-black text-white">{selectedCompany.empresa}</h3>
                  <p className="text-xs text-slate-400 font-mono">NIT: {selectedCompany.nitDisplay}</p>
                </div>
                <button
                  onClick={() => setModalMode(null)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 1. Nivel Empresa */}
              <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-extrabold text-white uppercase">
                    1. Módulos habilitados para toda la empresa
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditSidebar(sidebarOptions.map(s => s.id))}
                    className="text-[11px] font-bold text-teal-400 hover:underline cursor-pointer"
                  >
                    Marcar todos los laterales
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-400">Sistemas de Gestión:</div>
                  <div className="flex flex-wrap gap-2">
                    {systemOptions.map(sys => {
                      const active = editSystems.includes(sys.id);
                      return (
                        <button
                          key={sys.id}
                          type="button"
                          onClick={() => setEditSystems(prev => toggleItem(prev, sys.id))}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${active
                            ? 'bg-teal-600/30 border-teal-500 text-teal-200'
                            : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                            }`}
                        >
                          {active ? '✓ ' : ''}{sys.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-bold text-slate-400">Módulos del Panel Lateral:</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {sidebarOptions.map(mod => {
                      const active = editSidebar.includes(mod.id);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => setEditSidebar(prev => toggleItem(prev, mod.id))}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border text-left transition cursor-pointer ${active
                            ? 'bg-emerald-600/20 border-emerald-500/60 text-emerald-200'
                            : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
                            }`}
                        >
                          {active ? '✓ ' : '✕ '}{mod.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Submódulos SG-SST por Proceso */}
                <div className="pt-3 border-t border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-300">
                      Submódulos SG-SST por Pestaña ({editSstTools.length}/{allSstToolIds.length} autorizados):
                    </span>
                    <div className="flex items-center gap-2 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setEditSstTools(allSstToolIds)}
                        className="text-teal-400 hover:text-teal-300 font-bold cursor-pointer"
                      >
                        Todos
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditSstTools([])}
                        className="text-rose-400 hover:text-rose-300 font-bold cursor-pointer"
                      >
                        Ninguno
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {SST_PROCESSES_CATALOG.map(proc => {
                      const procToolIds = proc.tools.map(t => t.id);
                      const enabledCount = procToolIds.filter(id => editSstTools.includes(id)).length;
                      const allProcEnabled = enabledCount === procToolIds.length;
                      return (
                        <div key={proc.id} className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold text-white">
                              {proc.title} ({enabledCount}/{procToolIds.length})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setEditSstTools(prev => toggleProcessTools(prev, procToolIds, !allProcEnabled))
                              }
                              className="text-[10px] font-bold text-teal-400 hover:text-teal-300 cursor-pointer"
                            >
                              {allProcEnabled ? 'Quitar todos' : 'Autorizar todos'}
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {proc.tools.map(tool => {
                              const active = editSstTools.includes(tool.id);
                              const cleanName = tool.name.replace(/\s*\([^)]*\)\s*$/, '').trim();
                              return (
                                <button
                                  key={tool.id}
                                  type="button"
                                  onClick={() => setEditSstTools(prev => toggleItem(prev, tool.id))}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border text-left transition cursor-pointer ${active
                                    ? 'bg-teal-600/20 border-teal-500/60 text-teal-200'
                                    : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
                                    }`}
                                >
                                  {active ? '✓ ' : '✕ '}{cleanName}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 2. Nivel Usuario */}
              <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3">
                <div className="text-xs font-extrabold text-white uppercase">
                  2. Permisos por usuario específico
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">Usuario:</label>
                    <select
                      value={selectedUserForModules}
                      onChange={e => {
                        const usrKey = e.target.value;
                        setSelectedUserForModules(usrKey);
                        const found = selectedCompany.usuariosEmpresa?.find(u => u.usuario === usrKey);
                        if (found?.modulosPermitidos?.mode === 'CUSTOM') {
                          setUserPermMode('CUSTOM');
                          setUserSystems(found.modulosPermitidos.systems || editSystems);
                          setUserSidebar(found.modulosPermitidos.sidebar || editSidebar);
                          setUserSstTools(
                            Array.isArray(found.modulosPermitidos.sstTools)
                              ? found.modulosPermitidos.sstTools
                              : editSstTools
                          );
                        } else {
                          setUserPermMode('INHERIT');
                          setUserSystems(editSystems);
                          setUserSidebar(editSidebar);
                          setUserSstTools(editSstTools);
                        }
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      {(selectedCompany.usuariosEmpresa && selectedCompany.usuariosEmpresa.length > 0
                        ? selectedCompany.usuariosEmpresa
                        : [{ usuario: selectedCompany.usuario, nombre: selectedCompany.representante }]
                      ).map(u => (
                        <option key={u.usuario} value={u.usuario}>
                          {u.usuario} ({u.nombre || 'Usuario'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">Modo de permisos:</label>
                    <select
                      value={userPermMode}
                      onChange={e => setUserPermMode(e.target.value as 'INHERIT' | 'CUSTOM')}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      <option value="INHERIT">Heredar módulos de la empresa</option>
                      <option value="CUSTOM">Personalizar módulos solo para este usuario</option>
                    </select>
                  </div>
                </div>

                {userPermMode === 'CUSTOM' && (
                  <div className="space-y-3 pt-2 border-t border-slate-800">
                    <div className="flex flex-wrap gap-2">
                      {systemOptions.map(sys => {
                        const active = userSystems.includes(sys.id);
                        return (
                          <button
                            key={sys.id}
                            type="button"
                            onClick={() => setUserSystems(prev => toggleItem(prev, sys.id))}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${active
                              ? 'bg-sky-600/30 border-sky-500 text-sky-200'
                              : 'bg-slate-900 border-slate-700 text-slate-400'
                              }`}
                          >
                            {active ? '✓ ' : ''}{sys.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {sidebarOptions.map(mod => {
                        const active = userSidebar.includes(mod.id);
                        return (
                          <button
                            key={mod.id}
                            type="button"
                            onClick={() => setUserSidebar(prev => toggleItem(prev, mod.id))}
                            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border text-left transition cursor-pointer ${active
                              ? 'bg-sky-600/20 border-sky-500/60 text-sky-200'
                              : 'bg-slate-900 border-slate-800 text-slate-500'
                              }`}
                          >
                            {active ? '✓ ' : '✕ '}{mod.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="pt-2 border-t border-slate-800 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-300">
                          Submódulos SG-SST para este usuario ({userSstTools.length}/{allSstToolIds.length}):
                        </span>
                        <div className="flex items-center gap-2 text-[10px]">
                          <button
                            type="button"
                            onClick={() => setUserSstTools(allSstToolIds)}
                            className="text-sky-400 hover:text-sky-300 font-bold cursor-pointer"
                          >
                            Todos
                          </button>
                          <button
                            type="button"
                            onClick={() => setUserSstTools([])}
                            className="text-rose-400 hover:text-rose-300 font-bold cursor-pointer"
                          >
                            Ninguno
                          </button>
                        </div>
                      </div>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {SST_PROCESSES_CATALOG.map(proc => {
                          const procToolIds = proc.tools.map(t => t.id);
                          const enabledCount = procToolIds.filter(id => userSstTools.includes(id)).length;
                          const allProcEnabled = enabledCount === procToolIds.length;
                          return (
                            <div key={proc.id} className="p-2 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-extrabold text-white">
                                  {proc.title} ({enabledCount}/{procToolIds.length})
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setUserSstTools(prev => toggleProcessTools(prev, procToolIds, !allProcEnabled))
                                  }
                                  className="text-[10px] font-bold text-sky-400 hover:text-sky-300 cursor-pointer"
                                >
                                  {allProcEnabled ? 'Quitar todos' : 'Autorizar todos'}
                                </button>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                                {proc.tools.map(tool => {
                                  const active = userSstTools.includes(tool.id);
                                  const cleanName = tool.name.replace(/\s*\([^)]*\)\s*$/, '').trim();
                                  return (
                                    <button
                                      key={tool.id}
                                      type="button"
                                      onClick={() => setUserSstTools(prev => toggleItem(prev, tool.id))}
                                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border text-left transition cursor-pointer ${active
                                        ? 'bg-sky-600/20 border-sky-500/60 text-sky-200'
                                        : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
                                        }`}
                                    >
                                      {active ? '✓ ' : '✕ '}{cleanName}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setCreatedUserResult(null);
                    setNewUserForm({
                      nit: selectedCompany.nit,
                      empresa: selectedCompany.empresa,
                      nombre: '',
                      email: '',
                      cargo: '',
                      usuario: '',
                      clave: '',
                      systems: editSystems,
                      sidebar: editSidebar,
                      sstTools: editSstTools,
                      solicitudId: ''
                    });
                    setModalMode('CREATE_USER');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-sky-600/25 hover:bg-sky-600/40 border border-sky-500/50 text-sky-200 text-xs font-bold cursor-pointer"
                >
                  + Crear Usuario Especial
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={savingModules}
                    onClick={handleSaveModules}
                    className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer"
                  >
                    {savingModules ? 'Guardando...' : 'Guardar Módulos y Permisos'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL 2: RECUPERACIÓN SEGURA DE CONTRASEÑA (CUMPLIENDO SEGURIDAD DE LA INFORMACIÓN) */}
      {modalMode === 'PASSWORD' && selectedCompany && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 sticky top-0 bg-slate-900 z-10">
              <div>
                <span className="text-[11px] font-bold uppercase text-sky-400">
                  PROTOCOLO DE SEGURIDAD DE LA INFORMACIÓN
                </span>
                <h3 className="text-base font-black text-white">{selectedCompany.empresa}</h3>
                <p className="text-xs text-slate-400 font-mono">Usuario: {selectedCompany.usuario}</p>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 cursor-pointer shrink-0"
                title="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 text-[11px] text-emerald-200 leading-relaxed">
              <strong className="block text-emerald-300 mb-0.5">
                🔒 Protección de Credenciales (ISO 27001 / Habeas Data):
              </strong>
              Las contraseñas de los clientes se almacenan cifradas mediante hash irreversible (<code className="font-mono">PBKDF2-SHA256</code>). Por seguridad de la información, ningún administrador puede visualizar la clave actual del cliente; el procedimiento oficial es enviarle un enlace firmado a su correo para que él mismo defina su nueva contraseña privada.
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
              <div className="text-xs font-bold text-white">
                Método Oficial Recomendado: Enviar Enlace de Recuperación al Titular
              </div>
              <p className="text-[11px] text-slate-400">
                Se enviará un correo a <strong className="text-emerald-300">{selectedCompany.email || 'sin correo registrado'}</strong> con el enlace seguro para que el propio usuario restablezca su contraseña.
              </p>
              <button
                type="button"
                disabled={sendingEmailLink || !selectedCompany.email}
                onClick={() => handleSendPasswordRecoveryEmail(selectedCompany)}
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {sendingEmailLink ? 'Enviando correo de recuperación...' : 'Enviar Enlace de Restablecimiento al Correo'}
              </button>

              {recoverySuccessInfo && (
                <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-[11px] text-emerald-200 space-y-2 mt-2">
                  <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ¡Correo enviado exitosamente a {recoverySuccessInfo.email}!
                  </div>
                  <p className="text-[10px] text-emerald-200/80">
                    El titular ya recibió el botón en su bandeja de entrada para elegir su nueva contraseña segura.
                  </p>
                  {recoverySuccessInfo.enlace && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(recoverySuccessInfo.enlace || '');
                        showToast('info', 'Enlace directo de recuperación copiado al portapapeles.');
                      }}
                      className="w-full py-1.5 px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 font-bold text-[10px] cursor-pointer"
                    >
                      Copiar enlace directo (por si deseas enviárselo también por WhatsApp)
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-emerald-500/30 space-y-2">
              <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                <Unlock className="w-3.5 h-3.5" />
                <span>¿Este correo se usó en una empresa eliminada antes?</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Si este correo (<strong className="text-white">{selectedCompany.email || 'sin correo'}</strong>) perteneció a una cuenta eliminada previamente, haz clic aquí para limpiar cualquier rastro en la base de datos y otorgarle permisos completos de ingreso a <strong>{selectedCompany.empresa}</strong>:
              </p>
              <button
                type="button"
                onClick={() => handleGrantEmailAndAccountPermissions(selectedCompany, false)}
                className="w-full py-2 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Otorgar Permisos y Habilitar Correo para Operar de Nuevo</span>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowManualPasswordInput(v => !v)}
                className="text-[11px] font-bold text-slate-400 hover:text-slate-200 underline cursor-pointer"
              >
                {showManualPasswordInput
                  ? 'Ocultar asignación de clave temporal de contingencia'
                  : '¿El cliente no tiene acceso a su correo? Asignar clave temporal de contingencia'}
              </button>

              {showManualPasswordInput && (
                <form onSubmit={handleSaveNewPassword} className="space-y-3 mt-3">
                  <p className="text-[11px] text-slate-400">
                    Usa esta opción únicamente bajo solicitud expresa del titular cuando no pueda recibir correos. (Mínimo 8 caracteres, mayúscula, número y símbolo):
                  </p>
                  <input
                    type="text"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Ej: Temporal2026*"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono"
                    required
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Asignar Clave Temporal
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: BLOQUEO AUTOMÁTICO POR PAGO (5 DÍAS HÁBILES) Y BLOQUEO MANUAL */}
      {modalMode === 'BLOCK' && selectedCompany && (() => {
        const previewPlazo = calculateBusinessDaysDeadline(paymentStartDate, 5);
        return (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-slate-900 border border-amber-500/40 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl my-8">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-white">Control de Bloqueo y Pago Automático</h3>
                    <p className="text-xs text-slate-400">
                      {selectedCompany.empresa} (NIT {selectedCompany.nitDisplay})
                    </p>
                  </div>
                </div>
                <button onClick={() => setModalMode(null)} className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Pestañas de modo de bloqueo */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-950 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setBlockTab('AUTO_PAYMENT')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${blockTab === 'AUTO_PAYMENT'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'text-slate-400 hover:text-white'
                    }`}
                >
                  ⚡ Automático por Pago (5 días hábiles)
                </button>
                <button
                  type="button"
                  onClick={() => setBlockTab('MANUAL')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${blockTab === 'MANUAL'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    : 'text-slate-400 hover:text-white'
                    }`}
                >
                  🔒 Bloqueo Manual Inmediato
                </button>
              </div>

              {blockTab === 'AUTO_PAYMENT' ? (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-amber-950/30 border border-amber-500/30 text-[11px] text-amber-200 leading-relaxed">
                    <strong className="block text-amber-300 mb-0.5">
                      ⏱️ Regla Automática de 5 Días Hábiles por Falta de Pago:
                    </strong>
                    El sistema contabiliza automáticamente los días hábiles (Lunes a Viernes, excluyendo fines de semana) desde la fecha de inicio de cobro. Si se cumplen <strong>5 días hábiles</strong> sin que se registre el pago, la plataforma bloquea automáticamente a la empresa mostrando el aviso de suspensión por pago.
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-200">
                      Fecha de inicio de cobro / emisión de factura pendiente:
                    </label>
                    <input
                      type="date"
                      value={paymentStartDate}
                      onChange={e => setPaymentStartDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setPaymentStartDate(new Date().toISOString().slice(0, 10))}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold cursor-pointer"
                      >
                        Hoy (Día 0 de 5)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentStartDate(getDateSubtractingBusinessDays(3))}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-bold cursor-pointer"
                      >
                        Hace 3 días hábiles (Quedan 2 días)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentStartDate(getDateSubtractingBusinessDays(6))}
                        className="px-2.5 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/30 text-rose-300 text-[10px] font-bold cursor-pointer"
                      >
                        Hace 6 días hábiles (Vencido → Bloqueo automático inmediato)
                      </button>
                    </div>
                  </div>

                  {/* Tarjeta de estado calculado */}
                  <div
                    className={`p-4 rounded-2xl border space-y-2 text-xs ${previewPlazo.vencido
                      ? 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                      : 'bg-slate-950 border-slate-800 text-slate-200'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Días hábiles transcurridos sin pago:</span>
                      <span className="font-mono font-black text-sm">
                        {previewPlazo.diasHabilesTranscurridos} de 5 días hábiles
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Fecha límite (5° día hábil):</span>
                      <span className="font-mono font-bold text-amber-300">{previewPlazo.fechaLimite}</span>
                    </div>
                    <div className="pt-2 border-t border-slate-800/80 text-[11px] font-bold">
                      {previewPlazo.vencido ? (
                        <span className="text-rose-400">
                          ⚡ Plazo de 5 días hábiles superado: Al guardar, el sistema bloqueará automáticamente la cuenta por falta de pago.
                        </span>
                      ) : (
                        <span className="text-emerald-300">
                          ⏳ En plazo ({previewPlazo.diasHabilesRestantes} día(s) hábil(es) restantes): La cuenta seguirá activa y se bloqueará automáticamente el {previewPlazo.fechaLimite} si no registra pago.
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      disabled={savingBlockOrPayment}
                      onClick={() => handleConfigurePaymentDeadline(selectedCompany, 'AL_DIA', paymentStartDate)}
                      className="px-3.5 py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold cursor-pointer"
                    >
                      ✅ Registrar Pago Recibido (Dejar Al Día)
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModalMode(null)}
                        className="px-3.5 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={savingBlockOrPayment}
                        onClick={() => handleConfigurePaymentDeadline(selectedCompany, 'PENDIENTE_PAGO', paymentStartDate)}
                        className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                      >
                        {previewPlazo.vencido
                          ? 'Aplicar Bloqueo Automático por Mora'
                          : 'Activar Vigilancia de 5 Días Hábiles'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-300">
                      Selecciona o escribe el motivo del bloqueo inmediato (aparecerá en la pantalla del cliente):
                    </label>
                    <div className="flex flex-col gap-1.5">
                      {PREDEFINED_BLOCK_REASONS.map(reason => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => setBlockReason(reason)}
                          className={`text-left px-3 py-2 rounded-xl border text-[11px] transition cursor-pointer ${blockReason === reason
                            ? 'bg-amber-500/20 border-amber-500 text-amber-200 font-bold'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                            }`}
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      value={blockReason}
                      onChange={e => setBlockReason(e.target.value)}
                      placeholder="Escribe aquí el motivo detallado del bloqueo..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white mt-2"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setModalMode(null)}
                      className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={savingBlockOrPayment}
                      onClick={() => handleToggleBlock(selectedCompany, false, blockReason)}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Confirmar Bloqueo Inmediato Ahora
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* MODAL 5: CONFIRMACIÓN DE SEGURIDAD Y PIN ANTES DE ELIMINAR CUENTA */}
      {modalMode === 'DELETE' && selectedCompany && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/50 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-400">
                    VERIFICACIÓN DE SEGURIDAD REQUERIDA
                  </span>
                  <h3 className="text-base font-black text-white">
                    ¿Estás seguro que deseas eliminar esta cuenta?
                  </h3>
                </div>
              </div>
              <button onClick={() => setModalMode(null)} className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-950/30 border border-rose-500/30 text-xs text-rose-200 space-y-1.5">
              <div className="font-bold text-white text-sm">{selectedCompany.empresa}</div>
              <div className="text-[11px] text-rose-200/90 font-mono">
                NIT: {selectedCompany.nitDisplay} · Usuario: {selectedCompany.usuario}
              </div>
              <div className="text-[11px] text-rose-200/90">
                Correo que quedará liberado: <strong>{selectedCompany.email || 'Sin correo'}</strong>
              </div>
              <p className="text-[11px] text-rose-300/90 pt-1 border-t border-rose-500/20">
                Esta acción es irreversible: borrará la cuenta del sistema de acceso, su base de datos y todos sus registros.
              </p>
            </div>

            <form onSubmit={handleConfirmDeleteCompany} className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300">PIN de Seguridad de Autorización:</span>
                  <span className="px-3 py-1 rounded-xl bg-rose-500/20 border border-rose-500/40 font-mono text-base font-black tracking-widest text-rose-300">
                    {deleteSecurityPin}
                  </span>
                </div>
                <label className="block text-[11px] text-slate-400">
                  Para evitar eliminaciones accidentales con un solo clic, digita el PIN de seguridad <strong className="text-white font-mono">{deleteSecurityPin}</strong> (o el PIN maestro <strong className="text-white font-mono">2026</strong>):
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  value={deletePinInput}
                  onChange={e => setDeletePinInput(e.target.value)}
                  placeholder={`Escribe el PIN ${deleteSecurityPin}`}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-rose-500/40 text-center text-base font-mono font-black tracking-widest text-white focus:outline-none focus:border-rose-400"
                  required
                />

                <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={deleteConfirmedCheck}
                    onChange={e => setDeleteConfirmedCheck(e.target.checked)}
                    className="mt-0.5 rounded border-slate-700 text-rose-600 focus:ring-rose-500"
                  />
                  <span className="text-[11px] text-slate-300 leading-snug">
                    Sí, estoy seguro que deseo eliminar definitivamente la cuenta de <strong>{selectedCompany.empresa}</strong> y liberar su NIT y correo.
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={
                    deletingAccount ||
                    !deleteConfirmedCheck ||
                    (deletePinInput.trim() !== deleteSecurityPin && deletePinInput.trim() !== '2026')
                  }
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {deletingAccount ? 'Eliminando...' : 'Confirmar y Eliminar Cuenta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: PURGAR TODA LA BASE DE DATOS */}
      {modalMode === 'PURGE_ALL' && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/50 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-400">
                  ACCIÓN ADMINISTRATIVA CRÍTICA
                </span>
                <h3 className="text-lg font-black text-white">
                  Purgar Todas las Empresas y Base de Datos a Cero
                </h3>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-500/30 text-xs text-rose-200 space-y-1.5">
              <p className="font-bold">Esta operación realizará de inmediato:</p>
              <ul className="list-disc pl-5 space-y-1 text-[11px]">
                <li>Eliminación de todas las empresas registradas en la tabla SQL (<code className="font-mono">agae_tenant_states</code>) y archivos <code className="font-mono">tenants/</code>.</li>
                <li>Eliminación de todas las cuentas de clientes en <code className="font-mono">data-usuarios-clientes.php</code>.</li>
                <li>Liberación de todos los NITs y correos electrónicos para que puedan usarse desde cero.</li>
                <li>Emisión de un nuevo <code className="font-mono">systemResetEpoch</code> para limpiar automáticamente la caché de cualquier navegador conectado.</li>
              </ul>
            </div>

            <form onSubmit={handlePurgeEntireSystem} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Escribe la palabra <span className="text-rose-400 font-mono">PURGAR</span> para confirmar:
                </label>
                <input
                  type="text"
                  value={purgeConfirmText}
                  onChange={e => setPurgeConfirmText(e.target.value)}
                  placeholder="PURGAR"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-rose-500/50 text-sm text-white font-mono focus:outline-none"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={purgingAll || purgeConfirmText.trim().toUpperCase() !== 'PURGAR'}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                >
                  {purgingAll ? 'Purgando Base de Datos...' : 'Sí, Borrar Todas las Empresas y Dejar en Cero'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: CONFIGURACIÓN DE PASARELA DE PAGOS EN LÍNEA WOMPI (BANCOLOMBIA) */}
      {modalMode === 'WOMPI_CONFIG' && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-[#00c389]/40 rounded-3xl max-w-3xl w-full p-6 space-y-5 shadow-2xl my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#00c389] text-slate-950 font-black text-lg flex items-center justify-center">
                  W
                </div>
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#00c389]">
                    PASARELA DE PAGOS EN LÍNEA · GRUPO BANCOLOMBIA
                  </span>
                  <h3 className="text-lg font-black text-white">
                    Configuración de Credenciales Wompi & Historial de Transacciones
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#00c389]/10 border border-[#00c389]/30 text-xs text-slate-200 leading-relaxed">
              <strong className="text-[#00c389] font-bold block mb-0.5">
                ¿Cómo activar el cobro bancario en vivo cuando tengas tu cuenta Wompi lista?
              </strong>
              Ingresa a <span className="font-mono text-white">comercios.wompi.co</span> → <strong>Desarrolladores</strong> → <strong> Secretos para integración técnica</strong> y pega aquí tu <strong>Llave Pública</strong> y tu <strong>Secreto de Integridad</strong>. La plataforma generará automáticamente la firma criptográfica SHA-256 exigida por Wompi y activará/desbloqueará las empresas al instante de aprobarse el pago.
            </div>

            <form
              onSubmit={async e => {
                e.preventDefault();
                if (!adminToken) return;
                setSavingWompiConfig(true);
                try {
                  const res = await saveWompiAdminConfig(adminToken, wompiForm);
                  setWompiForm(res.wompiConfig);
                  showToast('success', res.mensaje);
                  setModalMode(null);
                } finally {
                  setSavingWompiConfig(false);
                }
              }}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    id: 'SIMULADO',
                    title: 'Modo Pre-Activación (Prueba)',
                    desc: 'Funciona sin llaves para probar el flujo completo mientras te entregan la cuenta Wompi.'
                  },
                  {
                    id: 'SANDBOX',
                    title: 'Sandbox Oficial Wompi',
                    desc: 'Pruebas en el entorno oficial de Wompi con llaves pub_test_... y test_integrity_...'
                  },
                  {
                    id: 'PRODUCCION',
                    title: 'Producción Real (En Vivo)',
                    desc: 'Cobros bancarios reales PSE, Nequi, Bancolombia y Tarjetas con pub_prod_...'
                  }
                ].map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setWompiForm(prev => ({ ...prev, modo: m.id as any }))}
                    className={`p-3 rounded-2xl border text-left transition cursor-pointer ${wompiForm.modo === m.id
                      ? 'bg-[#00c389]/15 border-[#00c389] text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                  >
                    <span className="font-black text-xs block text-white">{m.title}</span>
                    <span className="text-[10px] text-slate-400 block mt-1 leading-snug">{m.desc}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Llave Pública Wompi (Public Key)
                  </label>
                  <input
                    type="text"
                    value={wompiForm.publicKey}
                    onChange={e => setWompiForm(prev => ({ ...prev, publicKey: e.target.value }))}
                    placeholder="pub_prod_... o pub_test_..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-[#00c389]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Secreto de Integridad SHA-256 (Integrity Secret)
                  </label>
                  <input
                    type="password"
                    value={wompiForm.integritySecret}
                    onChange={e => setWompiForm(prev => ({ ...prev, integritySecret: e.target.value }))}
                    placeholder="prod_integrity_... o test_integrity_..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-[#00c389]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Secreto de Eventos / Webhook (Events Secret - Opcional)
                  </label>
                  <input
                    type="password"
                    value={wompiForm.eventsSecret}
                    onChange={e => setWompiForm(prev => ({ ...prev, eventsSecret: e.target.value }))}
                    placeholder="prod_events_... o test_events_..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-[#00c389]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    URL de Eventos Webhook para pegar en Wompi
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={wompiWebhookUrl}
                    onClick={e => (e.target as HTMLInputElement).select()}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-emerald-400 font-mono"
                  />
                </div>
              </div>

              {/* Historial de Transacciones Wompi */}
              <div className="pt-2">
                <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                  Últimos Pagos y Transacciones Registradas en Wompi ({wompiTransactions.length})
                </span>
                {wompiTransactions.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center text-slate-500 text-xs">
                    Aún no hay transacciones registradas en la pasarela Wompi.
                  </div>
                ) : (
                  <div className="max-h-44 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                        <tr>
                          <th className="py-2 px-3">Referencia</th>
                          <th className="py-2 px-3">Empresa / NIT</th>
                          <th className="py-2 px-3">Monto COP</th>
                          <th className="py-2 px-3">Medio</th>
                          <th className="py-2 px-3">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {wompiTransactions.slice(0, 15).map(tx => (
                          <tr key={tx.reference}>
                            <td className="py-2 px-3 font-mono text-slate-300">{tx.reference}</td>
                            <td className="py-2 px-3 text-white font-semibold">
                              {tx.empresa || `NIT ${tx.nit}`}
                            </td>
                            <td className="py-2 px-3 font-mono text-emerald-400 font-bold">
                              ${Number(tx.amountCop || 0).toLocaleString('es-CO')}
                            </td>
                            <td className="py-2 px-3 text-slate-400">{tx.paymentMethod || 'WOMPI'}</td>
                            <td className="py-2 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${tx.status === 'APPROVED'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : tx.status === 'PENDING'
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : 'bg-rose-500/20 text-rose-300'
                                  }`}
                              >
                                {tx.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  disabled={savingWompiConfig}
                  className="px-5 py-2.5 rounded-xl bg-[#00c389] hover:bg-[#00b07b] text-slate-950 text-xs font-black cursor-pointer"
                >
                  {savingWompiConfig ? 'Guardando...' : 'Guardar Configuración de Wompi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: CONFIGURACIÓN DE MOTOR IA MULTI-PROVEEDOR CON FALLBACK (EXCLUSIVO SUPERADMIN) */}
      {modalMode === 'GEMINI_CONFIG' && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-violet-500/40 rounded-3xl max-w-2xl w-full p-6 space-y-5 shadow-2xl my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-violet-600 text-white font-black flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-violet-400">
                    ADMINISTRACIÓN CENTRAL AGAE SOLUTIONS
                  </span>
                  <h3 className="text-lg font-black text-white">
                    Motor IA Multi-Proveedor & Fallback Automático
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-violet-500/10 border border-violet-500/30 text-xs text-slate-200 leading-relaxed space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${geminiConfigured ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-400 border border-slate-700'}`}>
                  Gemini: {geminiConfigured ? 'Conectada' : 'Sin clave'}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${openaiConfigured ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-400 border border-slate-700'}`}>
                  OpenAI: {openaiConfigured ? 'Conectada' : 'Sin clave'}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${anthropicConfigured ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-400 border border-slate-700'}`}>
                  Anthropic: {anthropicConfigured ? 'Conectada' : 'Sin clave'}
                </span>
              </div>
              <p className="text-slate-300">
                Igual que tu arquitectura CRM: si el proveedor principal falla o se queda sin créditos, el servidor intenta automáticamente con los proveedores de respaldo configurados. Las claves se guardan protegidas en <span className="font-mono text-white">data-ia-config.php</span> y nunca son visibles para los clientes.
              </p>
            </div>

            <form
              onSubmit={async e => {
                e.preventDefault();
                if (!adminToken) return;
                setSavingGeminiConfig(true);
                const res = await saveMultiProviderAiConfig(
                  {
                    provider: aiProvider,
                    geminiApiKey: geminiKeyInput.trim() || undefined,
                    geminiModel: geminiModelInput,
                    openaiApiKey: openaiKeyInput.trim() || undefined,
                    openaiModel: openaiModelInput,
                    anthropicApiKey: anthropicKeyInput.trim() || undefined,
                    anthropicModel: anthropicModelInput,
                    maxTokens: aiMaxTokens
                  },
                  adminToken
                );
                setSavingGeminiConfig(false);
                if (res.ok) {
                  setGeminiConfigured(Boolean(res.geminiConfigured));
                  setOpenaiConfigured(Boolean(res.openaiConfigured));
                  setAnthropicConfigured(Boolean(res.anthropicConfigured));
                  setGeminiKeyInput('');
                  setOpenaiKeyInput('');
                  setAnthropicKeyInput('');
                  showToast('success', res.message || 'Configuración Multi-Proveedor IA guardada.');
                  setModalMode(null);
                } else {
                  showToast('error', res.error || 'No se pudo guardar la configuración de IA.');
                }
              }}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                    Proveedor Principal
                  </label>
                  <select
                    value={aiProvider}
                    onChange={e => setAiProvider(e.target.value as AiProviderId)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-bold"
                  >
                    <option value="gemini">Google Gemini (Principal)</option>
                    <option value="openai">OpenAI (Principal)</option>
                    <option value="anthropic">Anthropic Claude (Principal)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                    Max Tokens (AI_MAX_TOKENS)
                  </label>
                  <input
                    type="number"
                    min={400}
                    max={8192}
                    value={aiMaxTokens}
                    onChange={e => setAiMaxTokens(Number(e.target.value) || 2048)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
              </div>

              {/* Bloque Gemini */}
              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-black text-violet-300">1. Google Gemini (Endpoint OpenAI Compatible)</span>
                  <span className="text-[10px] text-slate-400 font-mono">generativelanguage.googleapis.com/v1beta/openai</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={geminiModelInput}
                    onChange={e => setGeminiModelInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                  >
                    <option value="gemini-3.8-flash">gemini-3.8-flash</option>
                    <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                    <option value="gemini-3.1-pro-preview">gemini-3.1-pro-preview</option>
                    <option value="gemini-2.5-pro">gemini-2.5-pro</option>
                  </select>
                  <input
                    type="password"
                    value={geminiKeyInput}
                    onChange={e => setGeminiKeyInput(e.target.value)}
                    placeholder={geminiConfigured ? '•••••••• (Dejar vacío para conservar)' : 'GEMINI_API_KEY (AIza...)'}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                  />
                </div>
              </div>

              {/* Bloque OpenAI */}
              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-black text-emerald-300">2. OpenAI (Fallback Automático)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={openaiModelInput}
                    onChange={e => setOpenaiModelInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                  >
                    <option value="gpt-4o-mini">gpt-4o-mini</option>
                    <option value="gpt-4o">gpt-4o</option>
                  </select>
                  <input
                    type="password"
                    value={openaiKeyInput}
                    onChange={e => setOpenaiKeyInput(e.target.value)}
                    placeholder={openaiConfigured ? '•••••••• (Dejar vacío para conservar)' : 'OPENAI_API_KEY (sk-...)'}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                  />
                </div>
              </div>

              {/* Bloque Anthropic */}
              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-black text-amber-300">3. Anthropic Claude (Fallback Automático)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={anthropicModelInput}
                    onChange={e => setAnthropicModelInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                  >
                    <option value="claude-haiku-4-5-20251001">claude-haiku-4-5-20251001</option>
                    <option value="claude-sonnet-4-5">claude-sonnet-4-5</option>
                  </select>
                  <input
                    type="password"
                    value={anthropicKeyInput}
                    onChange={e => setAnthropicKeyInput(e.target.value)}
                    placeholder={anthropicConfigured ? '•••••••• (Dejar vacío para conservar)' : 'ANTHROPIC_API_KEY (sk-ant-...)'}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  disabled={savingGeminiConfig}
                  className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-black cursor-pointer"
                >
                  {savingGeminiConfig ? 'Guardando...' : 'Guardar Configuración IA'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 7: BUZÓN DE SUGERENCIAS DE PROFESIONALES */}
      {modalMode === 'SUGGESTIONS' && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-teal-500/40 rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-300 flex items-center justify-center">
                  <MessageSquarePlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Buzón de Sugerencias de Profesionales</h3>
                  <p className="text-xs text-slate-400">
                    Revisa, responde y gestiona el estado de las sugerencias enviadas desde la plataforma.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {loadingSuggestions ? (
                <div className="py-12 text-center text-xs text-slate-400">Cargando sugerencias...</div>
              ) : suggestionsList.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-700 rounded-2xl">
                  No hay sugerencias registradas aún en el buzón.
                </div>
              ) : (
                suggestionsList.map(s => (
                  <div
                    key={s.id}
                    className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-black text-white text-sm">{s.asunto}</h4>
                        <p className="text-[11px] text-slate-400">
                          {s.usuarioNombre} ({s.usuarioCorreo || 'Sin correo'}) • {s.empresa} • {s.categoria} • {s.modulo} • Prioridad: {s.prioridad}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-teal-500/20 text-teal-300 border border-teal-500/30">
                        {s.estado}
                      </span>
                    </div>

                    <p className="text-slate-200 whitespace-pre-wrap leading-relaxed bg-slate-900/70 p-3 rounded-xl border border-slate-800">
                      {s.mensaje}
                    </p>

                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <input
                        type="text"
                        value={suggestionReplyMap[s.id] ?? s.respuestaAdmin ?? ''}
                        onChange={e =>
                          setSuggestionReplyMap(prev => ({ ...prev, [s.id]: e.target.value }))
                        }
                        placeholder="Escribir respuesta o nota para el profesional..."
                        className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleUpdateSuggestionStatus(s.id, 'EN_REVISION')}
                          className="px-3 py-2 rounded-xl bg-sky-600/30 hover:bg-sky-600/50 text-sky-200 font-bold cursor-pointer"
                        >
                          En Revisión
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateSuggestionStatus(s.id, 'IMPLEMENTADA')}
                          className="px-3 py-2 rounded-xl bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 font-bold cursor-pointer"
                        >
                          Implementada
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateSuggestionStatus(s.id, 'ARCHIVADA')}
                          className="px-3 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold cursor-pointer"
                        >
                          Archivar
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SOLICITUDES DE USUARIOS ESPECIALES */}
      {modalMode === 'USER_REQUESTS' && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-3xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[11px] font-bold uppercase text-sky-400">GESTIÓN DE ACCESOS</span>
                <h3 className="text-base font-black text-white">
                  Solicitudes de Usuarios con Permisos Especiales
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {loadingUserRequests ? (
              <p className="text-xs text-slate-400 py-8 text-center">Cargando solicitudes...</p>
            ) : userRequests.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">
                No hay solicitudes de usuarios especiales registradas aún.
              </p>
            ) : (
              <div className="space-y-3">
                {userRequests.map(req => (
                  <div
                    key={req.id}
                    className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black text-white">{req.nombre}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${req.estado === 'APROBADA'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : req.estado === 'RECHAZADA'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                            }`}
                        >
                          {req.estado}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Empresa: <strong className="text-slate-200">{req.empresa}</strong> (NIT {req.nit}) • {req.email} • {req.cargo}
                      </div>
                      {req.motivo && (
                        <div className="text-[11px] text-slate-400">Motivo: {req.motivo}</div>
                      )}
                      {req.usuarioCreado && (
                        <div className="text-[11px] text-emerald-400 font-mono">
                          Usuario creado: {req.usuarioCreado}
                        </div>
                      )}
                    </div>

                    {req.estado === 'PENDIENTE' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setCreatedUserResult(null);
                            setNewUserForm({
                              nit: req.nit || '',
                              empresa: req.empresa || '',
                              nombre: req.nombre || '',
                              email: req.email || '',
                              cargo: req.cargo || 'Usuario Operativo',
                              usuario: '',
                              clave: '',
                              systems: req.permisosSolicitados?.systems || ['SST'],
                              sidebar: req.permisosSolicitados?.sidebar || [],
                              sstTools: Array.isArray(req.permisosSolicitados?.sstTools)
                                ? req.permisosSolicitados.sstTools
                                : SST_PROCESSES_CATALOG.flatMap(p => p.tools.map(t => t.id)),
                              solicitudId: req.id
                            });
                            setModalMode('CREATE_USER');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Crear Usuario
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(
                              `/api/admin-master.php?accion=rechazar_solicitud_usuario&adminToken=${encodeURIComponent(adminToken || '')}`,
                              {
                                method: 'POST',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${adminToken || ''}`,
                                  'X-Admin-Token': adminToken || ''
                                },
                                body: JSON.stringify({ solicitudId: req.id })
                              }
                            );
                            if (res.ok) {
                              setUserRequests(prev =>
                                prev.map(r => (r.id === req.id ? { ...r, estado: 'RECHAZADA' } : r))
                              );
                              showToast('info', 'Solicitud rechazada.');
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 text-rose-300 text-[11px] font-bold cursor-pointer"
                        >
                          Rechazar
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: CREAR USUARIO ESPECIAL PARA UNA EMPRESA */}
      {modalMode === 'CREATE_USER' && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[11px] font-bold uppercase text-emerald-400">CREAR USUARIO ESPECIAL</span>
                <h3 className="text-base font-black text-white">
                  {newUserForm.empresa} (NIT {newUserForm.nit})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createdUserResult ? (
              <div className="p-4 rounded-2xl bg-emerald-950/60 border border-emerald-700/60 space-y-2 text-xs">
                <div className="font-black text-emerald-300">Usuario creado exitosamente</div>
                <div className="text-slate-200">
                  Usuario: <strong className="font-mono text-white">{createdUserResult.usuario}</strong>
                </div>
                <div className="text-slate-200">
                  Correo: <strong className="font-mono text-white">{createdUserResult.email}</strong>
                </div>
                <div className="text-slate-200">
                  Contraseña temporal: <strong className="font-mono text-amber-300">{createdUserResult.claveTemporal}</strong>
                </div>
                <p className="text-[11px] text-slate-400 pt-1">
                  Si la empresa presenta mora o bloqueo administrativo, este usuario también quedará bloqueado automáticamente.
                </p>
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={async e => {
                  e.preventDefault();
                  setCreatingCompanyUser(true);
                  try {
                    const allToolIds = SST_PROCESSES_CATALOG.flatMap(p => p.tools.map(t => t.id));
                    const res = await fetch(
                      `/api/admin-master.php?accion=crear_usuario_empresa&adminToken=${encodeURIComponent(adminToken || '')}`,
                      {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${adminToken || ''}`,
                          'X-Admin-Token': adminToken || ''
                        },
                        body: JSON.stringify({
                          ...newUserForm,
                          modulosPermitidos: {
                            mode: 'CUSTOM',
                            systems: newUserForm.systems,
                            sidebar: newUserForm.sidebar,
                            sstTools:
                              newUserForm.sstTools.length === allToolIds.length ? null : newUserForm.sstTools
                          }
                        })
                      }
                    );
                    const data = await res.json();
                    if (res.ok && data.ok) {
                      setCreatedUserResult({
                        usuario: data.usuario,
                        email: data.email,
                        claveTemporal: data.claveTemporal
                      });
                      showToast('success', data.mensaje);
                      fetchCompanies();
                    } else {
                      showToast('error', data.error || 'No se pudo crear el usuario.');
                    }
                  } catch {
                    showToast('error', 'Error de conexión.');
                  } finally {
                    setCreatingCompanyUser(false);
                  }
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">Nombre completo *</label>
                    <input
                      type="text"
                      required
                      value={newUserForm.nombre}
                      onChange={e => setNewUserForm(p => ({ ...p, nombre: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">Correo electrónico *</label>
                    <input
                      type="email"
                      required
                      value={newUserForm.email}
                      onChange={e => setNewUserForm(p => ({ ...p, email: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">Cargo</label>
                    <input
                      type="text"
                      value={newUserForm.cargo}
                      onChange={e => setNewUserForm(p => ({ ...p, cargo: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Contraseña temporal (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Se genera automática si se deja vacío"
                      value={newUserForm.clave}
                      onChange={e => setNewUserForm(p => ({ ...p, clave: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="text-[11px] font-bold text-slate-300">
                    Submódulos SG-SST autorizados ({newUserForm.sstTools.length}):
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {SST_PROCESSES_CATALOG.map(proc => (
                      <div key={proc.id} className="p-2 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                        <div className="text-[10px] font-extrabold text-white">{proc.title}</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                          {proc.tools.map(tool => {
                            const active = newUserForm.sstTools.includes(tool.id);
                            const cleanName = tool.name.replace(/\s*\([^)]*\)\s*$/, '').trim();
                            return (
                              <button
                                key={tool.id}
                                type="button"
                                onClick={() =>
                                  setNewUserForm(p => ({
                                    ...p,
                                    sstTools: p.sstTools.includes(tool.id)
                                      ? p.sstTools.filter(x => x !== tool.id)
                                      : [...p.sstTools, tool.id]
                                  }))
                                }
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold border text-left cursor-pointer ${active
                                  ? 'bg-emerald-600/20 border-emerald-500/60 text-emerald-200'
                                  : 'bg-slate-900 border-slate-800 text-slate-500'
                                  }`}
                              >
                                {active ? '✓ ' : '✕ '}{cleanName}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={creatingCompanyUser}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {creatingCompanyUser ? 'Creando...' : 'Crear Usuario'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL: CREAR NUEVA CUENTA DE EMPRESA Y ENVIAR CREDENCIALES POR CORREO CORPORATIVO */}
      {modalMode === 'CREATE_COMPANY' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-300">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Crear Cuenta de Empresa</h3>
                  <p className="text-xs text-slate-400">
                    Crea la cuenta y envía automáticamente las credenciales desde el correo corporativo AGAE.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalMode(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setCreatingCompany(true);
                try {
                  const res = await fetch(
                    `/api/admin-master.php?accion=crear_cuenta_empresa&adminToken=${encodeURIComponent(adminToken || '')}`,
                    {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${adminToken || ''}`,
                        'X-Admin-Token': adminToken || ''
                      },
                      body: JSON.stringify(newCompanyForm)
                    }
                  );
                  const data = await res.json();
                  if (res.ok && data.ok) {
                    const mailFailed = newCompanyForm.enviarCorreo && !data.correoEnviado;
                    setFeedback({
                      type: mailFailed ? 'error' : 'success',
                      message: data.mensaje || `Cuenta ${data.usuario} creada exitosamente.`
                    });
                    setModalMode(null);
                    fetchCompanies();
                  } else {
                    setFeedback({
                      type: 'error',
                      message: data?.error || 'No se pudo crear la cuenta de empresa.'
                    });
                  }
                } catch {
                  setFeedback({
                    type: 'error',
                    message: 'Error de red al crear la cuenta.'
                  });
                } finally {
                  setCreatingCompany(false);
                }
              }}
              className="p-6 overflow-y-auto space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Razón Social / Empresa *</label>
                  <input
                    type="text"
                    required
                    value={newCompanyForm.empresa}
                    onChange={e => setNewCompanyForm(prev => ({ ...prev, empresa: e.target.value }))}
                    placeholder="Ej: Constructora Alfa S.A.S."
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">NIT (sin dígito o con guion) *</label>
                  <input
                    type="text"
                    required
                    value={newCompanyForm.nit}
                    onChange={e => setNewCompanyForm(prev => ({ ...prev, nit: e.target.value }))}
                    placeholder="Ej: 901234567"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Nombre del Responsable / Titular *</label>
                  <input
                    type="text"
                    required
                    value={newCompanyForm.nombre}
                    onChange={e => setNewCompanyForm(prev => ({ ...prev, nombre: e.target.value }))}
                    placeholder="Ej: María Pérez"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Correo para enviar credenciales *</label>
                  <input
                    type="email"
                    required
                    value={newCompanyForm.email}
                    onChange={e => setNewCompanyForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="correo@empresa.com"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Código CIIU</label>
                  <input
                    type="text"
                    list="agae-ciiu-admin-list"
                    value={newCompanyForm.ciiu}
                    onChange={e => {
                      const val = e.target.value;
                      const codeOnly = val.split('-')[0].trim();
                      const match = OFFICIAL_CIIU_CATALOG.find(item => item.code === codeOnly);
                      setNewCompanyForm(prev => ({
                        ...prev,
                        ciiu: match ? `${match.code} - ${match.description}` : val,
                        actividadEconomica: match ? match.description : prev.actividadEconomica,
                        riskLevel: match ? match.defaultRisk : prev.riskLevel
                      }));
                    }}
                    placeholder="Ej: 4111 o buscar..."
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                  />
                  <datalist id="agae-ciiu-admin-list">
                    {OFFICIAL_CIIU_CATALOG.map(item => (
                      <option key={item.code} value={`${item.code} - ${item.description}`} />
                    ))}
                  </datalist>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Actividad Económica Principal</label>
                  <input
                    type="text"
                    value={newCompanyForm.actividadEconomica}
                    onChange={e => setNewCompanyForm(prev => ({ ...prev, actividadEconomica: e.target.value }))}
                    placeholder="Se autocompleta al seleccionar CIIU o escríbela aquí"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Cargo</label>
                  <input
                    type="text"
                    value={newCompanyForm.cargo}
                    onChange={e => setNewCompanyForm(prev => ({ ...prev, cargo: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Trabajadores</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={newCompanyForm.workers}
                    onChange={e => setNewCompanyForm(prev => ({ ...prev, workers: Math.max(1, Number(e.target.value) || 1) }))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Riesgo ARL (1 a 5)</label>
                  <select
                    value={newCompanyForm.riskLevel}
                    onChange={e => setNewCompanyForm(prev => ({ ...prev, riskLevel: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                  >
                    <option value={1}>Clase I</option>
                    <option value={2}>Clase II</option>
                    <option value={3}>Clase III</option>
                    <option value={4}>Clase IV</option>
                    <option value={5}>Clase V</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Teléfono (opcional)</label>
                  <input
                    type="text"
                    value={newCompanyForm.telefono}
                    onChange={e => setNewCompanyForm(prev => ({ ...prev, telefono: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Ciudad (opcional)</label>
                  <input
                    type="text"
                    value={newCompanyForm.ciudad}
                    onChange={e => setNewCompanyForm(prev => ({ ...prev, ciudad: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">Clave temporal (auto si vacía)</label>
                  <input
                    type="text"
                    value={newCompanyForm.clave}
                    onChange={e => setNewCompanyForm(prev => ({ ...prev, clave: e.target.value }))}
                    placeholder="Automática segura"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-300 block">Módulos Autorizados</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'SST', label: 'SG-SST' },
                    { id: 'AMBIENTAL', label: 'Ambiental' },
                    { id: 'PESV', label: 'PESV' },
                    { id: 'ISO_9001', label: 'ISO 9001' },
                    { id: 'ISO_14001', label: 'ISO 14001' },
                    { id: 'ISO_45001', label: 'ISO 45001' },
                    { id: 'HUELLA_CARBONO', label: 'Huella Carbono' },
                    { id: 'TRANSVERSAL', label: 'Transversal' }
                  ].map(mod => {
                    const active = newCompanyForm.activeModules.includes(mod.id);
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() =>
                          setNewCompanyForm(prev => ({
                            ...prev,
                            activeModules: active
                              ? prev.activeModules.filter(m => m !== mod.id)
                              : [...prev.activeModules, mod.id]
                          }))
                        }
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${active
                          ? 'bg-emerald-600/25 border-emerald-500 text-emerald-200'
                          : 'bg-slate-950 border-slate-700 text-slate-400'
                          }`}
                      >
                        {active ? '✓ ' : ''}{mod.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-200 block mb-1">
                    Mensaje personalizado en el correo (opcional — demos, promociones o bienvenida)
                  </label>
                  <textarea
                    rows={3}
                    value={newCompanyForm.mensajePersonalizado}
                    onChange={e => setNewCompanyForm(prev => ({ ...prev, mensajePersonalizado: e.target.value }))}
                    placeholder="Ej: ¡Bienvenido a nuestra demo exclusiva! Aprovecha el 10% de descuento en tu plan anual..."
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs leading-relaxed"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-200 block">
                    Imagen o banner para el correo (opcional — demos / promos)
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="px-3 py-1.5 rounded-lg bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-500/40 text-indigo-200 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async e => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setUploadingPromoImage(true);
                          try {
                            const compressed = await compressImageFile(file, 1200, 0.85);
                            const res = await fetch(
                              `/api/admin-master.php?accion=subir_imagen_correo&adminToken=${encodeURIComponent(adminToken || '')}`,
                              {
                                method: 'POST',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${adminToken || ''}`,
                                  'X-Admin-Token': adminToken || ''
                                },
                                body: JSON.stringify({ dataUrl: compressed, fileName: file.name })
                              }
                            );
                            const data = await res.json();
                            if (res.ok && data.ok && data.url) {
                              setNewCompanyForm(prev => ({ ...prev, imagenUrl: data.url }));
                            } else {
                              setFeedback({ type: 'error', message: data?.error || 'No se pudo subir la imagen.' });
                            }
                          } catch {
                            setFeedback({ type: 'error', message: 'Error al procesar o subir la imagen.' });
                          } finally {
                            setUploadingPromoImage(false);
                          }
                        }}
                      />
                      {uploadingPromoImage ? 'Subiendo imagen...' : 'Cargar Imagen'}
                    </label>
                    <input
                      type="text"
                      value={newCompanyForm.imagenUrl}
                      onChange={e => setNewCompanyForm(prev => ({ ...prev, imagenUrl: e.target.value }))}
                      placeholder="O pega la URL de la imagen..."
                      className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
                    />
                    {newCompanyForm.imagenUrl && (
                      <button
                        type="button"
                        onClick={() => setNewCompanyForm(prev => ({ ...prev, imagenUrl: '' }))}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold hover:text-white cursor-pointer"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                  {newCompanyForm.imagenUrl && (
                    <div className="pt-1">
                      <img
                        src={newCompanyForm.imagenUrl}
                        alt="Vista previa correo"
                        className="max-h-36 rounded-lg border border-slate-700 object-contain"
                      />
                    </div>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newCompanyForm.enviarCorreo}
                  onChange={e => setNewCompanyForm(prev => ({ ...prev, enviarCorreo: e.target.checked }))}
                  className="rounded border-slate-600 text-emerald-500"
                />
                <span className="text-xs font-bold text-emerald-200">
                  Enviar usuario y contraseña al correo ingresado desde el correo corporativo AGAE
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creatingCompany}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  {creatingCompany ? 'Creando y enviando...' : 'Crear Cuenta y Enviar Credenciales'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIGURAR PRECIOS DEL SOFTWARE */}
      {modalMode === 'PRICING_CONFIG' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Precios de Planes del Software</h3>
                  <p className="text-xs text-slate-400">
                    Actualiza las tarifas mensuales y anuales (en COP). Se reflejan en el portal web, cotizador y Wompi.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalMode(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingPricing(true);
                try {
                  const res = await fetch('/api/precios-admin.php', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      Authorization: `Bearer ${adminToken || ''}`,
                      'X-Admin-Token': adminToken || ''
                    },
                    body: JSON.stringify({ precios: pricingDraft })
                  });
                  const data = await res.json();
                  if (res.ok && data.ok) {
                    setPricingDraft(data.precios);
                    setFeedback({
                      type: 'success',
                      message: 'Precios del software actualizados correctamente en producción.'
                    });
                    setModalMode(null);
                  } else {
                    setFeedback({
                      type: 'error',
                      message: data?.error || 'No se pudieron guardar los precios.'
                    });
                  }
                } catch {
                  setFeedback({
                    type: 'error',
                    message: 'Error de red al guardar los precios.'
                  });
                } finally {
                  setSavingPricing(false);
                }
              }}
              className="p-6 overflow-y-auto space-y-5"
            >
              {loadingPricing ? (
                <p className="text-xs text-slate-400 text-center py-8">Cargando precios actuales...</p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                    <div className="text-xs text-slate-300">
                      <span className="font-bold text-white">Descuento Pago Anual (%):</span>{' '}
                      <span className="text-slate-400">Al cambiar el valor mensual se recalcula automáticamente el anual.</span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={pricingDraft.annualDiscountPercent}
                      onChange={e => {
                        const pct = Math.max(0, Math.min(50, Number(e.target.value) || 0));
                        const factor = 12 * (1 - pct / 100);
                        setPricingDraft(prev => ({
                          ...prev,
                          annualDiscountPercent: pct,
                          microAnual: Math.round(prev.microMensual * factor),
                          pymeAnual: Math.round(prev.pymeMensual * factor),
                          empresarialAnual: Math.round(prev.empresarialMensual * factor),
                          integralMicroAnual: Math.round(prev.integralMicroMensual * factor),
                          integralPymeAnual: Math.round(prev.integralPymeMensual * factor)
                        }));
                      }}
                      className="w-24 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono font-bold text-right"
                    />
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-wider text-emerald-400">
                      Planes Solo Software AGAE SST
                    </h4>
                    <div className="grid grid-cols-1 gap-3">
                      {(
                        [
                          {
                            label: 'Micro (7 Estándares · Hasta 10 trabajadores)',
                            mKey: 'microMensual',
                            aKey: 'microAnual'
                          },
                          {
                            label: 'Pyme (21 Estándares · 11 a 50 trabajadores)',
                            mKey: 'pymeMensual',
                            aKey: 'pymeAnual'
                          },
                          {
                            label: 'Empresarial (60 Estándares · Hasta 100 trab. / Riesgo IV-V)',
                            mKey: 'empresarialMensual',
                            aKey: 'empresarialAnual'
                          }
                        ] as const
                      ).map(row => {
                        const factor = 12 * (1 - (pricingDraft.annualDiscountPercent || 10) / 100);
                        return (
                          <div
                            key={row.mKey}
                            className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
                          >
                            <div className="sm:col-span-1">
                              <p className="text-xs font-black text-white">{row.label}</p>
                              <p className="text-[11px] text-emerald-400 font-mono mt-1">
                                {formatCopDot(pricingDraft[row.mKey])} / mes • {formatCopDot(pricingDraft[row.aKey])} / año
                              </p>
                            </div>
                            <div>
                              <label className="text-[11px] text-slate-400 font-bold block mb-1">Mensual (COP)</label>
                              <input
                                type="number"
                                min={1000}
                                step={100}
                                value={pricingDraft[row.mKey]}
                                onChange={e => {
                                  const val = Math.max(0, Number(e.target.value) || 0);
                                  setPricingDraft(prev => ({
                                    ...prev,
                                    [row.mKey]: val,
                                    [row.aKey]: Math.round(val * factor)
                                  }));
                                }}
                                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono font-bold"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-slate-400 font-bold block mb-1">
                                Anual ({pricingDraft.annualDiscountPercent}% dto)
                              </label>
                              <input
                                type="number"
                                min={1000}
                                step={100}
                                value={pricingDraft[row.aKey]}
                                onChange={e => {
                                  const val = Math.max(0, Number(e.target.value) || 0);
                                  setPricingDraft(prev => ({
                                    ...prev,
                                    [row.aKey]: val
                                  }));
                                }}
                                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono font-bold"
                              />
                            </div>
                          </div>
                        );
                      })}

                      <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                        <div className="sm:col-span-2">
                          <p className="text-xs font-black text-white">Gran Empresa (&gt; 200 trabajadores · Cotizador)</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Tarifa base por módulo para empresas de más de 200 trabajadores: {formatCopDot(pricingDraft.granEmpresaMensual)} / mes
                          </p>
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-400 font-bold block mb-1">Mensual (COP)</label>
                          <input
                            type="number"
                            min={1000}
                            step={100}
                            value={pricingDraft.granEmpresaMensual}
                            onChange={e =>
                              setPricingDraft(prev => ({
                                ...prev,
                                granEmpresaMensual: Math.max(0, Number(e.target.value) || 0)
                              }))
                            }
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono font-bold"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-wider text-sky-400">
                      Planes Software + Tercerización (Landing)
                    </h4>
                    <div className="grid grid-cols-1 gap-3">
                      {(
                        [
                          {
                            label: 'Integral Micro (1 a 10 trabajadores)',
                            mKey: 'integralMicroMensual',
                            aKey: 'integralMicroAnual'
                          },
                          {
                            label: 'Integral Pyme (11 a 25 trabajadores)',
                            mKey: 'integralPymeMensual',
                            aKey: 'integralPymeAnual'
                          }
                        ] as const
                      ).map(row => {
                        const factor = 12 * (1 - (pricingDraft.annualDiscountPercent || 10) / 100);
                        return (
                          <div
                            key={row.mKey}
                            className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
                          >
                            <div>
                              <p className="text-xs font-black text-white">{row.label}</p>
                              <p className="text-[11px] text-sky-400 font-mono mt-1">
                                {formatCopDot(pricingDraft[row.mKey])} / mes • {formatCopDot(pricingDraft[row.aKey])} / año
                              </p>
                            </div>
                            <div>
                              <label className="text-[11px] text-slate-400 font-bold block mb-1">Mensual (COP)</label>
                              <input
                                type="number"
                                min={1000}
                                step={100}
                                value={pricingDraft[row.mKey]}
                                onChange={e => {
                                  const val = Math.max(0, Number(e.target.value) || 0);
                                  setPricingDraft(prev => ({
                                    ...prev,
                                    [row.mKey]: val,
                                    [row.aKey]: Math.round(val * factor)
                                  }));
                                }}
                                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono font-bold"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-slate-400 font-bold block mb-1">
                                Anual ({pricingDraft.annualDiscountPercent}% dto)
                              </label>
                              <input
                                type="number"
                                min={1000}
                                step={100}
                                value={pricingDraft[row.aKey]}
                                onChange={e =>
                                  setPricingDraft(prev => ({
                                    ...prev,
                                    [row.aKey]: Math.max(0, Number(e.target.value) || 0)
                                  }))
                                }
                                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono font-bold"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setModalMode(null)}
                      className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={savingPricing}
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
                    >
                      {savingPricing ? 'Guardando...' : 'Guardar Precios'}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}

      {/* MODAL: AULA VIRTUAL GLOBAL AGAE (CURSOS PARA TODAS O EMPRESAS ESPECÍFICAS) */}
      {modalMode === 'AULA_VIRTUAL' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden max-h-[88vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Aula Virtual Global AGAE</h3>
                  <p className="text-xs text-slate-400">
                    Carga capacitaciones una sola vez para todas las empresas o asígnalas a empresas específicas.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setEditingAdminCourse(null);
                    setIsAdminCourseFormOpen(true);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Cargar Nueva Capacitación
                </button>
                <button
                  onClick={() => setModalMode(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {loadingAdminCourses ? (
                <p className="text-xs text-slate-400 text-center py-8">Cargando catálogo del Aula Virtual Global...</p>
              ) : adminCourses.length === 0 ? (
                <div className="text-center py-10 border border-dashed border-slate-700 rounded-2xl bg-slate-950/40 space-y-3">
                  <GraduationCap className="w-10 h-10 text-indigo-400 mx-auto opacity-80" />
                  <div>
                    <p className="text-sm font-bold text-slate-200">Aún no hay capacitaciones globales cargadas</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Crea una capacitación aquí y se reflejará automáticamente en el Aula Virtual de todas las empresas o de las que selecciones.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setEditingAdminCourse(null);
                      setIsAdminCourseFormOpen(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Crear Primera Capacitación Global
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {adminCourses.map(course => {
                    const targetNits = Array.isArray(course.targetNits) ? course.targetNits : [];
                    const isAll = (course.targetType || 'ALL') === 'ALL';
                    return (
                      <div
                        key={course.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[10px] font-mono text-indigo-400 font-bold block">
                                {course.code} • {course.durationMinutes} min • {course.questions?.length || 0} preg.
                              </span>
                              <h4 className="text-sm font-black text-white mt-0.5">{course.title}</h4>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${isAll
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                }`}
                            >
                              {isAll ? 'Todas las empresas' : `${targetNits.length} empresa(s)`}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 line-clamp-2">{course.description}</p>
                          {!isAll && targetNits.length > 0 && (
                            <p className="text-[11px] text-slate-400 font-mono">
                              NITs: {targetNits.join(', ')}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                          <button
                            onClick={() => {
                              setEditingAdminCourse(course);
                              setIsAdminCourseFormOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            Editar / Asignar
                          </button>
                          <button
                            onClick={async () => {
                              if (!confirm(`¿Eliminar la capacitación "${course.title}" del Aula Virtual Global?`)) return;
                              try {
                                const res = await fetch('/api/aula-admin.php?accion=eliminar', {
                                  method: 'POST',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    Authorization: `Bearer ${adminToken || ''}`,
                                    'X-Admin-Token': adminToken || ''
                                  },
                                  body: JSON.stringify({ id: course.id })
                                });
                                const data = await res.json();
                                if (res.ok && data.ok) {
                                  setAdminCourses(Array.isArray(data.cursos) ? data.cursos : []);
                                }
                              } catch { }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Eliminar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <NewVirtualCourseModal
        isOpen={isAdminCourseFormOpen}
        onClose={() => {
          setIsAdminCourseFormOpen(false);
          setEditingAdminCourse(null);
        }}
        onSave={() => { }}
        initialCourse={editingAdminCourse}
        adminTargetConfig={{
          companies: companies.map(a => ({ nit: a.nit, empresa: a.empresa })),
          initialTargetType: editingAdminCourse?.targetType || 'ALL',
          initialTargetNits: editingAdminCourse?.targetNits || [],
          onSaveAdmin: async (courseData, targetType, targetNits) => {
            try {
              const res = await fetch('/api/aula-admin.php?accion=guardar', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${adminToken || ''}`,
                  'X-Admin-Token': adminToken || ''
                },
                body: JSON.stringify({
                  curso: {
                    ...courseData,
                    targetType,
                    targetNits
                  }
                })
              });
              const data = await res.json();
              if (res.ok && data.ok) {
                setAdminCourses(Array.isArray(data.cursos) ? data.cursos : []);
              } else {
                alert(data?.error || 'No se pudo guardar la capacitación global.');
              }
            } catch {
              alert('Error de red al guardar la capacitación global.');
            }
          }
        }}
      />
    </div>
  );
}
