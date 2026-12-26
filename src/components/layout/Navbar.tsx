'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import {
  Building2,
  Bell,
  Search,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  LogOut,
  Sliders,
  Check,
  User,
  Shield,
  Layers,
  Sparkles,
  MapPin,
  ExternalLink,
  Calendar,
  ClipboardList,
  ShieldAlert,
  Clock,
  ArrowRight,
  Zap,
  Volume2,
  VolumeX,
  Plus,
  Edit2,
  Trash2,
  X,
  KeyRound
} from 'lucide-react';
import {
  getUserAgendaEvents,
  calculateDailyPendingItems,
  DailyPendingItem,
  getColombiaNow,
  extractTimeFromText
} from '@/lib/user-agenda-storage';
import { getStoredInspectionRecords } from '@/lib/inspections-storage';
import { resolveCurrentTenantId } from '@/lib/qr-reports-storage';
import {
  playGentleReminderChime,
  isReminderSoundEnabled,
  setReminderSoundEnabled
} from '@/lib/reminder-sound';
import { InspectionRecord } from '@/types/inspections';
import { UserAgendaEvent } from '@/types/user-agenda';
import { GlobalNavigationControl } from '@/components/navigation/GlobalNavigationControl';
import { ChangePasswordModal } from '@/components/portal/ChangePasswordModal';
import {
  isStarkingAccount,
  STARKING_NAME,
  STARKING_LEADER_NAME
} from '@/lib/starking-data';

interface NavbarProps {
  onOpenCompanyModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenCompanyModal }) => {
  const {
    organization,
    tasks,
    acpmActions,
    initialEvaluationState,
    annualWorkPlanDocument,
    documentManagementState,
    workers,
    pesvVehicles,
    trainingState,
    policyObjectivesState,
    hazardsGlobalState,
    preventionControlsGlobalState,
    setActiveTab,
    setSstTargetSubTab,
    searchQuery,
    setSearchQuery,
    notification,
    setPortalView,
    showNotification,
    addOrganizationSite,
    updateOrganizationSite,
    deleteOrganizationSite,
    sstResponsible,
    isCleanClientEnvironment
  } = useApp();

  const { user, logout, isDemo } = useAuth();

  // Usuarios del sistema cargados en tiempo real
  const [systemUsers, setSystemUsers] = useState<any[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('agae_system_users_v2');
        if (stored) return JSON.parse(stored);
      } catch {}
    }
    return [];
  });

  useEffect(() => {
    const handleSync = () => {
      try {
        const stored = localStorage.getItem('agae_system_users_v2');
        if (stored) {
          setSystemUsers(JSON.parse(stored));
        } else {
          setSystemUsers([]);
        }
      } catch {}
    };
    window.addEventListener('agae-system-users-updated', handleSync);
    window.addEventListener('agae-sst-responsible-updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('agae-system-users-updated', handleSync);
      window.removeEventListener('agae-sst-responsible-updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  // Usuario de la sesión actual contrastado con los usuarios configurados
  const matchedUser = useMemo(() => {
    if (!systemUsers.length) return null;
    return systemUsers.find(
      u => (user?.usuario && u.username?.toLowerCase() === (user.usuario || '').toLowerCase()) ||
           (user?.nombre && u.name?.toLowerCase() === (user.nombre || '').toLowerCase()) ||
           (user?.usuario && u.email?.toLowerCase() === (user.usuario || '').toLowerCase())
    ) || null;
  }, [systemUsers, user]);

  // Líder / Responsable HSEQ activo de la plataforma
  const activeHseqLeader = useMemo(() => {
    if (matchedUser) {
      return matchedUser;
    }

    if (isStarkingAccount(user?.usuario) || isStarkingAccount(organization?.name)) {
      return {
        name: STARKING_LEADER_NAME,
        jobTitle: 'Líder HSEQ / Responsable SG-SST'
      };
    }

    if (sstResponsible?.fullName && 
        sstResponsible.fullName !== 'Lic. Fernando Ortiz Salazar' && 
        sstResponsible.fullName !== 'Ing. Marcela Rincón Ortiz' &&
        (!String(sstResponsible.fullName || '').toLowerCase().includes('jeimy') || isStarkingAccount(organization?.name))) {
      return {
        name: sstResponsible.fullName,
        jobTitle: sstResponsible.profession || 'Líder HSEQ'
      };
    }

    return {
      name: user?.nombre && user.nombre !== 'Usuario' ? user.nombre : 'Pendiente de Designación por Gerencia',
      jobTitle: user?.cargo || 'Líder HSEQ'
    };
  }, [matchedUser, sstResponsible, user, organization?.name]);

  const userName = useMemo(() => {
    if (isStarkingAccount(user?.usuario) || isStarkingAccount(organization?.name)) {
      return STARKING_LEADER_NAME;
    }
    if (user?.nombre && user.nombre !== 'Usuario') {
      return user.nombre;
    }
    return matchedUser?.name || (user?.usuario?.includes('@') ? user.usuario.split('@')[0] : 'Administrador');
  }, [user, matchedUser, organization?.name]);

  const effectiveLogoUrl = useMemo(() => {
    if (!organization.logoUrl) return undefined;
    if (
      String(organization.logoUrl || '').toLowerCase().includes('starking') &&
      !isStarkingAccount(organization.name) &&
      !isStarkingAccount(user?.usuario)
    ) {
      return undefined;
    }
    return organization.logoUrl;
  }, [organization.logoUrl, organization.name, user?.usuario]);

  // Rol y cargo dinámico
  const userRole = useMemo(() => {
    if (isStarkingAccount(user?.usuario) || isStarkingAccount(organization?.name)) {
      return 'Líder HSEQ / Responsable SG-SST';
    }

    if (matchedUser) {
      if (matchedUser.isPrimaryAdmin && (matchedUser.jobTitle?.toLowerCase().includes('hseq') || matchedUser.role?.includes('Líder HSEQ'))) {
        return `${matchedUser.jobTitle} • Administrador Principal`;
      }
      if (matchedUser.role?.includes('Gerente General') || matchedUser.jobTitle?.toLowerCase().includes('gerente')) {
        return `${matchedUser.jobTitle || 'Gerente General'} • Aprobación Documental`;
      }
      if (matchedUser.isPrimaryAdmin) {
        return `${matchedUser.jobTitle} • Administrador Principal`;
      }
      return matchedUser.jobTitle || matchedUser.role;
    }

    if (user?.cargo && !user.cargo.includes('Líder HSEQ / Gerencia General')) {
      return user.cargo;
    }
    return user?.rol === 'cliente' ? 'Líder HSEQ • Administrador Principal' : 'Profesional SST';
  }, [matchedUser, user, organization?.name]);

  const initials = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w: string) => w[0])
    .join('')
    .toUpperCase() || 'AT';

  const [showOrgDropdown, setShowOrgDropdown] = useState(false);
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [selectedSiteName, setSelectedSiteName] = useState(() => organization.sites?.[0]?.name || 'Sede Principal');
  const [isAddingSite, setIsAddingSite] = useState(false);
  const [newSiteName, setNewSiteName] = useState('');
  const [newSiteCity, setNewSiteCity] = useState('');
  const [editingSiteId, setEditingSiteId] = useState<string | null>(null);
  const [editingSiteName, setEditingSiteName] = useState('');
  const [editingSiteCity, setEditingSiteCity] = useState('');
  const [notificationTab, setNotificationTab] = useState<'ALL' | 'TODAY' | 'OVERDUE' | 'UPDATES'>('ALL');
  const [userAgendaEvents, setUserAgendaEvents] = useState<UserAgendaEvent[]>(() => getUserAgendaEvents());
  const [storedInspections, setStoredInspections] = useState<InspectionRecord[]>(() => getStoredInspectionRecords());
  const getTenantFeedKey = () => {
    const tid = resolveCurrentTenantId();
    return tid && tid !== 'default' ? `agae_platform_updates_feed_v1_${tid}` : 'agae_platform_updates_feed_v1';
  };

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isReminderSoundEnabled());
  const prevNotifCountRef = React.useRef<number | null>(null);

  const [platformUpdatesFeed, setPlatformUpdatesFeed] = useState<Array<{ id: string; message?: string; title?: string; type: string; createdAt?: string; date?: string }>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(getTenantFeedKey());
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return [];
  });

  // Sincronizar sede seleccionada con sedes existentes
  useEffect(() => {
    if (organization.sites && organization.sites.length > 0) {
      if (!organization.sites.some(s => s.name === selectedSiteName)) {
        setSelectedSiteName(organization.sites[0].name);
      }
    }
  }, [organization.sites, selectedSiteName]);

  // Recargar agenda, inspecciones y feed al cambiar de empresa/NIT
  useEffect(() => {
    setUserAgendaEvents(getUserAgendaEvents());
    setStoredInspections(getStoredInspectionRecords());
    try {
      const raw = localStorage.getItem(getTenantFeedKey());
      setPlatformUpdatesFeed(raw ? JSON.parse(raw) : []);
    } catch {
      setPlatformUpdatesFeed([]);
    }
  }, [organization?.nit]);

  useEffect(() => {
    const handleEventsUpdated = () => {
      setUserAgendaEvents(getUserAgendaEvents());
    };
    const handleInspectionsUpdated = () => {
      setStoredInspections(getStoredInspectionRecords());
    };
    const handleFeedUpdated = () => {
      try {
        const raw = localStorage.getItem(getTenantFeedKey());
        setPlatformUpdatesFeed(raw ? JSON.parse(raw) : []);
      } catch {}
    };
    const handleSoundPref = () => {
      setSoundEnabled(isReminderSoundEnabled());
    };
    window.addEventListener('agae-agenda-events-updated', handleEventsUpdated);
    window.addEventListener('agae-inspections-updated', handleInspectionsUpdated);
    window.addEventListener('agae-inspection-updated', handleInspectionsUpdated);
    window.addEventListener('agae-inspection-completed', handleInspectionsUpdated);
    window.addEventListener('agae-platform-notifications-updated', handleFeedUpdated);
    window.addEventListener('agae-reminder-sound-pref-changed', handleSoundPref);
    window.addEventListener('storage', handleInspectionsUpdated);
    return () => {
      window.removeEventListener('agae-agenda-events-updated', handleEventsUpdated);
      window.removeEventListener('agae-inspections-updated', handleInspectionsUpdated);
      window.removeEventListener('agae-inspection-updated', handleInspectionsUpdated);
      window.removeEventListener('agae-inspection-completed', handleInspectionsUpdated);
      window.removeEventListener('agae-platform-notifications-updated', handleFeedUpdated);
      window.removeEventListener('agae-reminder-sound-pref-changed', handleSoundPref);
      window.removeEventListener('storage', handleInspectionsUpdated);
    };
  }, []);

  const [colombiaTick, setColombiaTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setColombiaTick(t => t + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  const pendingData = useMemo(() => {
    void colombiaTick;
    const isCleanEnv = isCleanClientEnvironment || (typeof window !== 'undefined' && localStorage.getItem('agae_is_clean_client_env') !== 'false');

    const colNow = getColombiaNow();
    const todayIso = colNow.dateStr;
    const refToday = isCleanEnv ? todayIso : '2026-03-12';

    // Filtrar tareas operativas y compromisos reales creados deliberadamente por el usuario
    const isMockEvt = (e: any) =>
      e.id?.startsWith('evt-mock-') ||
      e.id?.startsWith('evt-00') ||
      e.id?.startsWith('evt-med-') ||
      e.id?.startsWith('evt-reu-') ||
      e.id?.startsWith('evt-per-') ||
      e.id?.startsWith('evt-vis-') ||
      e.id?.startsWith('evt-rec-') ||
      e.responsibleName?.includes('Marcela');

    const realUserTasks = isCleanEnv
      ? tasks.filter(t => !t.id?.startsWith('task-onb-') && !t.id?.startsWith('task-00'))
      : tasks;
    const realUserAcpm = isCleanEnv
      ? acpmActions.filter(a => !a.id?.startsWith('acpm-0') && !a.id?.startsWith('acpm-ins-') && !a.code?.includes('ACPM-INS-'))
      : acpmActions;
    const realUserEvents = isCleanEnv ? userAgendaEvents.filter(e => !isMockEvt(e)) : userAgendaEvents;

    const base = calculateDailyPendingItems(realUserEvents, realUserTasks, realUserAcpm);

    // Deduplicar si un mismo registro de inspección está en AGENDA y en TASK
    const seenInspectionIds = new Set<string>();
    base.items = base.items.filter(it => {
      if (it.targetTab === 'inspecciones' && it.targetId) {
        if (seenInspectionIds.has(it.targetId)) return false;
        seenInspectionIds.add(it.targetId);
      }
      return true;
    });

    // 1. Agregar Inspecciones programadas o vencidas desde el Módulo Maestro de Inspecciones (deduplicadas con tasks/agenda)
    storedInspections.forEach(rec => {
      if (rec.status === 'REALIZADA' || rec.status === 'CANCELADA') return;
      const dateStr = rec.scheduledDate || rec.executionDate || refToday;
      const inspTitle = rec.templateName || 'Inspección de Seguridad';
      const cleanInspTitle = inspTitle.replace(/^Inspección(?:\s+Programada)?:\s*/i, '').trim().toLowerCase();
      const alreadyInTasks =
        seenInspectionIds.has(rec.id) ||
        base.items.some(
          it =>
            it.targetId === rec.id ||
            it.targetCode === rec.code ||
            it.id === `task-${rec.id}` ||
            it.id === `agenda-evt-ins-${rec.id}` ||
            ((it.targetCode === dateStr || String(it.timeOrDate || '').includes(dateStr) || (dateStr === refToday && it.isToday)) &&
              String(it.title || '').toLowerCase().includes(cleanInspTitle))
        );
      if (alreadyInTasks) return;

      const linkedTask = tasks.find(t => t.linkedId === rec.id);
      const schedTime =
        (rec as any).scheduledTime ||
        extractTimeFromText(linkedTask?.title) ||
        extractTimeFromText(rec.templateName);

      const isOverdue = rec.status === 'VENCIDA' || dateStr < refToday;
      const isToday = dateStr === refToday;

      let isImminent = false;
      let minutesUntil: number | undefined = undefined;
      if (isToday && schedTime) {
        const [h, m] = schedTime.split(':').map(Number);
        if (!isNaN(h) && !isNaN(m)) {
          const diff = h * 60 + m - colNow.minutesOfDay;
          if (diff >= -5 && diff <= 15) {
            isImminent = true;
            minutesUntil = Math.max(1, diff);
          }
        }
      }

      base.items.push({
        id: `insp-notif-${rec.id}`,
        source: 'INSPECCION',
        title: inspTitle.startsWith('Inspección') ? inspTitle : `Inspección Programada: ${inspTitle}`,
        subtitle: `Inspector: ${rec.inspectorSst || 'Líder HSEQ'} • ${rec.areaLocation || 'Sede Principal'}`,
        badge: isOverdue ? 'Inspección Vencida' : isToday ? 'INSPECCION' : 'Inspección Programada',
        badgeColor: isOverdue
          ? 'bg-rose-100 text-rose-800 border-rose-200'
          : 'bg-teal-100 text-teal-800 border-teal-200',
        timeOrDate: isToday
          ? schedTime
            ? `Hoy • ${schedTime}`
            : 'Hoy'
          : schedTime
          ? `${dateStr} • ${schedTime}`
          : dateStr,
        scheduledTime: schedTime,
        minutesUntil,
        priority: isOverdue ? 'ALTA' : 'MEDIA',
        status: 'PENDIENTE',
        isToday,
        isOverdue,
        isImminent,
        targetTab: 'inspecciones',
        targetCode: dateStr,
        targetId: rec.id
      });
    });

    if (preventionControlsGlobalState?.safetyInspections) {
      preventionControlsGlobalState.safetyInspections.forEach(si => {
        const leaderName = si.inspectors?.sstLeaderName || 'Líder SST';
        if (isCleanEnv && (si.id?.startsWith('si-00') || si.id?.startsWith('insp-00') || leaderName.includes('Marcela Rincón'))) return;
        if (si.status === 'EJECUTADA_CONFORME' || si.status === 'CERRADA_EFECTIVA') return;
        const dateStr = si.inspectionDate || refToday;
        const alreadyIn = base.items.some(it => it.targetCode === si.consecutive || (it.timeOrDate === dateStr && (it.title || '').toLowerCase().includes((si.areaLocation || '').toLowerCase())));
        if (alreadyIn) return;
        const isOverdue = dateStr < refToday;
        const isToday = dateStr === refToday;
        base.items.push({
          id: `si-notif-${si.id}`,
          source: 'TASK',
          title: `Inspección ${si.category}: ${si.areaLocation}`,
          subtitle: `Inspector: ${leaderName} • ${si.areaLocation || 'Sede Principal'}`,
          badge: isOverdue ? 'Inspección Vencida' : 'Inspección Programada',
          badgeColor: isOverdue ? 'bg-rose-100 text-rose-800 border-rose-200' : 'bg-teal-100 text-teal-800 border-teal-200',
          timeOrDate: dateStr,
          priority: 'ALTA',
          status: 'PENDIENTE',
          isToday,
          isOverdue,
          isImminent: false,
          targetTab: 'inspecciones',
          targetCode: dateStr
        });
      });
    }

    // 2. Agregar Actividades del Plan Anual de Trabajo (PAT) programadas, en ejecución o vencidas
    if (annualWorkPlanDocument?.activities) {
      const planYear = annualWorkPlanDocument.year || colNow.year;
      annualWorkPlanDocument.activities.forEach(act => {
        const isMockPat =
          act.primaryResponsible?.includes('Marcela Rincón') ||
          act.primaryResponsible?.includes('Fernando Ortiz Salazar') ||
          act.supportResponsible?.includes('Fernando Ortiz Salazar');
        if (isCleanEnv && isMockPat) return;

        const occurrences = act.monthlyOccurrences?.filter(m => m.status !== 'CUMPLIDA_VERIFICADA') || [];
        occurrences.slice(0, 2).forEach(m => {
          const dateStr =
            m.scheduledDate ||
            (act.startDate && Number(act.startDate.split('-')[1]) === m.month ? act.startDate : `${planYear}-${String(m.month).padStart(2, '0')}-15`);
          const schedTime =
            extractTimeFromText(m.observations) ||
            extractTimeFromText(act.observations) ||
            extractTimeFromText(act.description);

          const isOverdue = m.status === 'VENCIDA' || dateStr < refToday;
          const isToday = dateStr === refToday;

          let isImminent = false;
          let minutesUntil: number | undefined = undefined;
          if (isToday && schedTime) {
            const [h, min] = schedTime.split(':').map(Number);
            if (!isNaN(h) && !isNaN(min)) {
              const diff = h * 60 + min - colNow.minutesOfDay;
              if (diff >= -5 && diff <= 15) {
                isImminent = true;
                minutesUntil = Math.max(1, diff);
              }
            }
          }

          base.items.push({
            id: `pat-notif-${act.id}-${m.month}`,
            source: 'TASK',
            title: `Plan Anual: ${act.title}`,
            subtitle: `Responsable: ${act.primaryResponsible || 'Líder SG-SST'} • ${act.category || 'Plan Anual'}`,
            badge: isOverdue ? 'PAT Vencida' : m.status === 'EN_EJECUCION' ? 'PAT En Ejecución' : 'Plan de Trabajo',
            badgeColor: isOverdue
              ? 'bg-rose-100 text-rose-800 border-rose-200'
              : 'bg-orange-100 text-orange-800 border-orange-200',
            timeOrDate: isToday
              ? schedTime
                ? `Hoy • ${schedTime}`
                : 'Hoy'
              : schedTime
              ? `${dateStr} • ${schedTime}`
              : dateStr,
            scheduledTime: schedTime,
            minutesUntil,
            priority: act.priority === 'ALTA' ? 'ALTA' : 'MEDIA',
            status: 'PENDIENTE',
            isToday,
            isOverdue,
            isImminent,
            targetTab: 'sst-plan-trabajo',
            targetCode: dateStr,
            targetId: m.linkedModuleId || act.id
          });
        });
      });
    }

    // 3. Agregar Vencimientos o Revisiones de Documentos (Listado Maestro y Política SST)
    if (documentManagementState?.documents) {
      documentManagementState.documents.forEach(doc => {
        const isUserDoc = !doc.approvedBy?.includes('Fernando Ortiz') && !doc.authorName?.includes('Marcela Rincón');
        const reviewDate = (doc as any).reviewDate as string | undefined;
        const isPendingReview = doc.status === 'PENDIENTE_REVISION' || doc.status === 'PENDIENTE_APROBACION';
        const isReviewSoon = reviewDate && reviewDate <= refToday;
        if (!isPendingReview && !(isUserDoc && isReviewSoon)) return;

        const isOverdue = reviewDate ? reviewDate < refToday : false;
        base.items.push({
          id: `doc-notif-${doc.id}`,
          source: 'TASK',
          title: `Revisión / Vencimiento Documental: ${doc.title}`,
          subtitle: `Código ${doc.code} (v${doc.currentVersion}) • Custodio: ${doc.authorName || 'SG-SST'}`,
          badge: isOverdue ? 'Documento Vencido' : 'Por Revisar / Vencer',
          badgeColor: isOverdue
            ? 'bg-rose-100 text-rose-800 border-rose-200'
            : 'bg-amber-100 text-amber-800 border-amber-200',
          timeOrDate: reviewDate || doc.lastUpdatedDate || 'Revisión requerida',
          priority: 'ALTA',
          status: 'PENDIENTE',
          isToday: reviewDate === refToday,
          isOverdue,
          isImminent: false,
          targetTab: 'documentos',
          targetCode: doc.code
        });
      });
    }

    if (policyObjectivesState?.policy) {
      const pol = policyObjectivesState.policy as any;
      const isMockPol = pol.legalRepresentativeName?.includes('Fernando Ortiz') && pol.companyName === 'Mi Empresa';
      if (!isMockPol && (pol.reviewAlertStatus === 'PROXIMA_A_VENCER' || pol.reviewAlertStatus === 'VENCIDA')) {
        const isOverdue = pol.reviewAlertStatus === 'VENCIDA';
        base.items.push({
          id: 'policy-review-notif',
          source: 'TASK',
          title: `Revisión Anual de Política SST (${pol.documentCode || 'PL-SGSST-GEN-001'})`,
          subtitle: `Estado: ${isOverdue ? 'Vencida' : 'Próxima a revisión'} • Plazo: ${pol.nextReviewDate || refToday}`,
          badge: isOverdue ? 'Política Vencida' : 'Revisión Próxima',
          badgeColor: isOverdue ? 'bg-rose-100 text-rose-800 border-rose-200' : 'bg-amber-100 text-amber-800 border-amber-200',
          timeOrDate: pol.nextReviewDate || refToday,
          priority: 'ALTA',
          status: 'PENDIENTE',
          isToday: false,
          isOverdue,
          isImminent: false,
          targetTab: 'sst-politica',
          targetCode: pol.nextReviewDate || refToday
        });
      }
    }

    // 4. Vencimientos de Exámenes Médicos (EMO), Cursos de Alturas y Vehículos PESV
    if (workers && workers.length > 0) {
      workers.forEach(w => {
        if (isCleanEnv && w.id?.startsWith('wrk-00')) return;
        const workerFullName = `${w.firstName || ''} ${w.lastName || ''}`.trim() || (w as any).name || 'Trabajador';
        const emoStatus = (w as any).emoStatus as string | undefined;
        const emoExpiryDate = ((w as any).emoExpiryDate || (w as any).nextEmoDate) as string | undefined;
        const heightsCourseExpiry = (w as any).heightsCourseExpiry as string | undefined;

        if (emoStatus === 'VENCIDO' || emoStatus === 'POR_VENCER' || (emoExpiryDate && emoExpiryDate <= refToday)) {
          const isOverdue = emoStatus === 'VENCIDO' || (emoExpiryDate ? emoExpiryDate < refToday : false);
          base.items.push({
            id: `wrk-emo-notif-${w.id}`,
            source: 'TASK',
            title: `Vencimiento Examen Médico (EMO): ${workerFullName}`,
            subtitle: `${w.position} • ${w.area} (${w.siteName || 'Sede Principal'})`,
            badge: isOverdue ? 'EMO Vencido' : 'EMO Por Vencer',
            badgeColor: isOverdue ? 'bg-rose-100 text-rose-800 border-rose-200' : 'bg-amber-100 text-amber-800 border-amber-200',
            timeOrDate: emoExpiryDate || 'Pendiente',
            priority: 'ALTA',
            status: 'PENDIENTE',
            isToday: emoExpiryDate === refToday,
            isOverdue,
            isImminent: false,
            targetTab: 'trabajadores',
            targetCode: emoExpiryDate
          });
        }
        if (heightsCourseExpiry && heightsCourseExpiry <= refToday) {
          base.items.push({
            id: `wrk-alt-notif-${w.id}`,
            source: 'TASK',
            title: `Certificado Trabajo en Alturas Vencido: ${workerFullName}`,
            subtitle: `${w.position} • Reentrenamiento anual requerido`,
            badge: 'Curso Vencido',
            badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
            timeOrDate: heightsCourseExpiry,
            priority: 'ALTA',
            status: 'PENDIENTE',
            isToday: heightsCourseExpiry === refToday,
            isOverdue: true,
            isImminent: false,
            targetTab: 'trabajadores',
            targetCode: heightsCourseExpiry
          });
        }
      });
    }

    if (pesvVehicles && pesvVehicles.length > 0) {
      pesvVehicles.forEach(v => {
        if (isCleanEnv && v.id?.startsWith('veh-00')) return;
        const vehDesc = `${v.brand} ${v.modelYear || ''}`.trim();
        if (v.soatExpiry && v.soatExpiry <= refToday) {
          base.items.push({
            id: `veh-soat-notif-${v.id}`,
            source: 'TASK',
            title: `Vencimiento SOAT Vehículo ${v.plate}`,
            subtitle: `${vehDesc} • Conductor: ${v.assignedDriver || 'Sin asignar'}`,
            badge: 'SOAT Vencido',
            badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
            timeOrDate: v.soatExpiry,
            priority: 'ALTA',
            status: 'PENDIENTE',
            isToday: v.soatExpiry === refToday,
            isOverdue: true,
            isImminent: false,
            targetTab: 'activos',
            targetCode: v.soatExpiry
          });
        }
        if (v.rtmExpiry && v.rtmExpiry <= refToday) {
          base.items.push({
            id: `veh-rtm-notif-${v.id}`,
            source: 'TASK',
            title: `Vencimiento Tecnomecánica Vehículo ${v.plate}`,
            subtitle: `${vehDesc} • Conductor: ${v.assignedDriver || 'Sin asignar'}`,
            badge: 'RTM Vencida',
            badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
            timeOrDate: v.rtmExpiry,
            priority: 'ALTA',
            status: 'PENDIENTE',
            isToday: v.rtmExpiry === refToday,
            isOverdue: true,
            isImminent: false,
            targetTab: 'activos',
            targetCode: v.rtmExpiry
          });
        }
      });
    }

    // 5. Capacitaciones programadas y Reportes QR abiertos
    if (trainingState?.planActivities) {
      trainingState.planActivities.forEach(tr => {
        const isMockTrain =
          tr.id?.startsWith('train-mock-') ||
          tr.id?.startsWith('cap-00') ||
          tr.facilitator?.includes('Marcela Rincón') ||
          tr.facilitator?.includes('Fernando Ortiz');
        if (isCleanEnv && isMockTrain) return;
        if (tr.status === 'EJECUTADA') return;
        const dStr = tr.scheduledDate || refToday;
        const isOverdue = dStr < refToday;
        base.items.push({
          id: `train-notif-${tr.id}`,
          source: 'TASK',
          title: `Capacitación: ${tr.topic}`,
          subtitle: `Facilitador: ${tr.facilitator || 'HSEQ'} • ${tr.targetAudienceDetail || 'Personal'}`,
          badge: isOverdue ? 'Capacitación Vencida' : 'Capacitación Programada',
          badgeColor: isOverdue ? 'bg-rose-100 text-rose-800 border-rose-200' : 'bg-emerald-100 text-emerald-800 border-emerald-200',
          timeOrDate: dStr,
          priority: 'MEDIA',
          status: 'PENDIENTE',
          isToday: dStr === refToday,
          isOverdue,
          isImminent: false,
          targetTab: 'capacitacion',
          targetCode: dStr
        });
      });
    }

    if (hazardsGlobalState?.unsafeReports) {
      hazardsGlobalState.unsafeReports.forEach(rep => {
        const repAny = rep as any;
        const reporter = repAny.reportedByWorkerName || repAny.reporterName || 'Colaborador';
        if (isCleanEnv && (rep.id?.startsWith('qr-00') || reporter.includes('Carlos Mendoza'))) return;
        if ((rep.status as string) === 'CERRADO' || (rep.status as string) === 'CERRADO_EFECTIVO' || (rep.status as string) === 'INTERVENIDO_CERRADO') return;
        base.items.push({
          id: `qr-notif-${rep.id}`,
          source: 'TASK',
          title: `Reporte Condición Insegura: ${rep.locationArea}`,
          subtitle: `${rep.description} (Reportado por: ${reporter})`,
          badge: 'Reporte Abierto',
          badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
          timeOrDate: (repAny.reportDate || repAny.reportedAt || refToday).split('T')[0],
          priority: 'ALTA',
          status: 'PENDIENTE',
          isToday: true,
          isOverdue: false,
          isImminent: false,
          targetTab: 'reportes',
          targetCode: repAny.consecutive || rep.id
        });
      });
    }

    // 6. Actualizaciones recientes registradas en plataforma (solo últimos 7 días y de la empresa actual)
    const sevenDaysAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
    platformUpdatesFeed
      .filter(upd => {
        const msg = String(upd.message || upd.title || '').trim();
        if (!msg) return false;
        const tsRaw = upd.createdAt || upd.date;
        if (tsRaw) {
          const parsed = new Date(tsRaw).getTime();
          if (!Number.isNaN(parsed) && parsed < sevenDaysAgoMs) return false;
        }
        return true;
      })
      .slice(0, 8)
      .forEach(upd => {
        const msgText = String(upd.message || upd.title || '').trim();
        const tsSource = upd.createdAt || upd.date;
        const datePart = tsSource ? tsSource.split('T')[0] : refToday;
        const timePart = upd.createdAt ? new Date(upd.createdAt).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }) : 'Reciente';
        const msgLower = msgText.toLowerCase();
        let targetTab = 'tasks';
        if (msgLower.includes('inspección') || msgLower.includes('inspeccion')) targetTab = 'inspecciones';
        else if (msgLower.includes('plan anual') || msgLower.includes('pat')) targetTab = 'sst-plan-trabajo';
        else if (msgLower.includes('documento') || msgLower.includes('política') || msgLower.includes('politica')) targetTab = 'documentos';
        else if (msgLower.includes('riesgo') || msgLower.includes('peligro')) targetTab = 'riesgos';
        else if (msgLower.includes('trabajador')) targetTab = 'trabajadores';

        base.items.push({
          id: `upd-${upd.id}`,
          source: 'TASK',
          title: msgText,
          subtitle: 'Actualización registrada en el sistema de gestión',
          badge: 'Actualización',
          badgeColor: 'bg-sky-100 text-sky-800 border-sky-200',
          timeOrDate: `${datePart} ${timePart}`,
          priority: 'MEDIA',
          status: 'PENDIENTE',
          isToday: datePart === refToday,
          isOverdue: false,
          isImminent: false,
          targetTab,
          targetCode: 'PLATFORM_UPDATE'
        });
      });

    if (initialEvaluationState?.status === 'DEVUELTA_CON_OBSERVACIONES') {
      base.items.unshift({
        id: 'eval-devuelta-alerta',
        source: 'TASK',
        title: '⚠️ Evaluación Inicial Devuelta por Gerencia',
        subtitle: `Observaciones: ${initialEvaluationState.managerialObservations || 'Ajustes requeridos antes de formalización'}`,
        badge: 'Requiere Ajustes',
        badgeColor: 'bg-rose-100 text-rose-800 border-rose-300 font-bold',
        timeOrDate: initialEvaluationState.returnedAt || 'Hoy',
        priority: 'ALTA',
        status: 'PENDIENTE',
        isToday: true,
        isOverdue: true,
        isImminent: true,
        targetTab: 'sst',
        targetCode: 'EVALUACION_DEVUELTA'
      });
    } else if (initialEvaluationState?.status === 'PENDIENTE_VALIDACION') {
      base.items.unshift({
        id: 'eval-pendiente-gerencia',
        source: 'TASK',
        title: '📋 Evaluación Inicial Pendiente de Validación',
        subtitle: `Remitida por ${initialEvaluationState.evaluatorName} para revisión y dictamen de la Alta Dirección.`,
        badge: 'Revisión Gerencial',
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-300 font-bold',
        timeOrDate: 'Pendiente Firma',
        priority: 'MEDIA',
        status: 'PENDIENTE',
        isToday: true,
        isOverdue: false,
        isImminent: false,
        targetTab: 'sst',
        targetCode: 'EVALUACION_PENDIENTE'
      });
    }

    // Recalcular conteos reales sobre todos los ítems consolidados
    const uniqueItems = base.items.filter((item, index, self) => index === self.findIndex(other => other.id === item.id));
    const todayCount = uniqueItems.filter(i => i.isToday || i.isImminent).length;
    const overdueCount = uniqueItems.filter(i => i.isOverdue).length;
    const updatesCount = uniqueItems.filter(i => i.targetCode === 'PLATFORM_UPDATE').length;

    // Si aún no hay absolutamente ninguna actividad ni actualización y la empresa no ha sido configurada, mostrar el recordatorio inicial
    if (uniqueItems.length === 0) {
      const onboardingItem: DailyPendingItem = {
        id: 'onboarding-profile-reminder',
        source: 'TASK',
        title: 'Comienza a implementar tu gestión',
        subtitle: 'Completa la información de tu perfil empresarial y sedes operativas para iniciar.',
        badge: 'Primer Paso',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold',
        timeOrDate: 'Recomendado',
        priority: 'ALTA',
        status: 'PENDIENTE',
        isToday: true,
        isOverdue: false,
        isImminent: false,
        targetTab: 'profile'
      };

      return {
        items: [onboardingItem],
        todayCount: 1,
        overdueCount: 0,
        updatesCount: 0,
        totalPendingCount: 1,
        isOnboardingOnly: true
      };
    }

    return {
      items: uniqueItems,
      todayCount,
      overdueCount,
      updatesCount,
      totalPendingCount: uniqueItems.length,
      isOnboardingOnly: false
    };
  }, [
    userAgendaEvents,
    tasks,
    acpmActions,
    storedInspections,
    preventionControlsGlobalState,
    annualWorkPlanDocument,
    documentManagementState,
    policyObjectivesState,
    workers,
    pesvVehicles,
    trainingState,
    hazardsGlobalState,
    platformUpdatesFeed,
    initialEvaluationState,
    isCleanClientEnvironment
  ]);

  // Reproducir tono sutil cuando llega un nuevo aviso/recordatorio después de montar
  useEffect(() => {
    const count = pendingData.isOnboardingOnly ? 0 : pendingData.totalPendingCount;
    if (prevNotifCountRef.current !== null && count > prevNotifCountRef.current) {
      playGentleReminderChime();
    }
    prevNotifCountRef.current = count;
  }, [pendingData.totalPendingCount, pendingData.isOnboardingOnly]);

  const filteredNotificationItems = useMemo(() => {
    if (notificationTab === 'TODAY') {
      return pendingData.items.filter(item => item.isToday || item.isImminent);
    }
    if (notificationTab === 'OVERDUE') {
      return pendingData.items.filter(item => item.isOverdue);
    }
    if (notificationTab === 'UPDATES') {
      return pendingData.items.filter(item => item.targetCode === 'PLATFORM_UPDATE');
    }
    return pendingData.items;
  }, [pendingData.items, notificationTab]);

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-slate-200/90 px-4 lg:px-6 py-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Global Navigation Controls & Organization Selector Dropdown */}
        <div className="flex items-center gap-3 shrink-0">
          <GlobalNavigationControl />
          <div className="h-6 w-px bg-slate-200 hidden md:block" />
          <div className="relative flex items-center">
            <button
              onClick={() => setShowOrgDropdown(!showOrgDropdown)}
              className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-slate-50/80 hover:bg-slate-100/90 border border-slate-200 transition-all text-left group"
            >
            <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0 overflow-hidden">
              {effectiveLogoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={effectiveLogoUrl} alt={organization.name} className="w-full h-full object-contain p-0.5" />
              ) : (
                <Building2 className="w-4 h-4" />
              )}
            </div>
            <div className="max-w-[260px] truncate">
              <div className="text-xs font-bold text-slate-900 group-hover:text-teal-900 truncate">
                {organization.name}
              </div>
              <div className="text-[11px] text-slate-500 font-medium">
                NIT {organization.nit} • {selectedSiteName}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 ml-1 shrink-0" />
          </button>

          {/* Org & Site Dropdown Menu */}
          {showOrgDropdown && (
            <div className="absolute left-0 top-full mt-2 w-80 rounded-2xl bg-white border border-slate-200 shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Organización Activa
                </span>
                <span className="text-[10px] px-2 py-0.5 bg-teal-50 text-teal-700 border border-teal-200 rounded-md font-bold">
                  {organization.sstStandardCount} Estándares SST
                </span>
              </div>

              <p className="text-xs font-bold text-slate-900">{organization.name}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{organization.economicActivity}</p>

              {/* Sites list */}
              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between pb-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Sedes Operativas ({organization.sites.length})
                  </span>
                  {!isAddingSite && !isDemo && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingSite(true);
                        setNewSiteName('');
                        setNewSiteCity(organization.sites?.[0]?.city || '');
                      }}
                      className="text-[10px] font-bold text-teal-700 hover:text-teal-900 flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Digitar Sede</span>
                    </button>
                  )}
                </div>

                {/* Formulario para digitar nueva sede */}
                {isAddingSite && !isDemo && (
                  <div className="p-2.5 rounded-xl bg-teal-50/80 border border-teal-200 space-y-2 text-xs animate-in fade-in">
                    <span className="font-bold text-teal-900 block text-[11px]">Digitar Nueva Sede</span>
                    <input
                      type="text"
                      placeholder="Nombre de la sede (ej. Sede Norte)"
                      value={newSiteName}
                      onChange={e => setNewSiteName(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white rounded-lg border border-teal-300 outline-none focus:ring-1 focus:ring-teal-500"
                    />
                    <input
                      type="text"
                      placeholder="Ciudad / Municipio (ej. Bogotá D.C.)"
                      value={newSiteCity}
                      onChange={e => setNewSiteCity(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white rounded-lg border border-teal-300 outline-none focus:ring-1 focus:ring-teal-500"
                    />
                    <div className="flex items-center justify-end gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsAddingSite(false)}
                        className="px-2 py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!newSiteName.trim()) {
                            showNotification('Ingresa el nombre de la sede', 'warning');
                            return;
                          }
                          addOrganizationSite({
                            name: newSiteName.trim(),
                            city: newSiteCity.trim() || 'Colombia',
                            address: '',
                            workerCount: 1
                          });
                          setSelectedSiteName(newSiteName.trim());
                          setIsAddingSite(false);
                          setNewSiteName('');
                          setNewSiteCity('');
                        }}
                        className="px-2.5 py-1 text-[11px] font-bold bg-teal-600 hover:bg-teal-500 text-white rounded-md shadow-xs cursor-pointer"
                      >
                        Guardar Sede
                      </button>
                    </div>
                  </div>
                )}

                {/* Lista de sedes configuradas */}
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {organization.sites.map(s => {
                    const isEditing = !isDemo && editingSiteId === s.id;
                    if (isEditing) {
                      return (
                        <div key={s.id} className="p-2 rounded-lg bg-slate-100 border border-slate-300 space-y-1.5 text-xs">
                          <input
                            type="text"
                            value={editingSiteName}
                            onChange={e => setEditingSiteName(e.target.value)}
                            className="w-full px-2 py-1 text-xs bg-white rounded border border-slate-300 outline-none"
                            placeholder="Nombre de la sede"
                          />
                          <input
                            type="text"
                            value={editingSiteCity}
                            onChange={e => setEditingSiteCity(e.target.value)}
                            className="w-full px-2 py-1 text-xs bg-white rounded border border-slate-300 outline-none"
                            placeholder="Ciudad"
                          />
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingSiteId(null)}
                              className="px-2 py-0.5 text-[10px] text-slate-600"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!editingSiteName.trim()) return;
                                updateOrganizationSite(s.id, {
                                  name: editingSiteName.trim(),
                                  city: editingSiteCity.trim() || s.city
                                });
                                if (selectedSiteName === s.name) {
                                  setSelectedSiteName(editingSiteName.trim());
                                }
                                setEditingSiteId(null);
                              }}
                              className="px-2 py-0.5 text-[10px] font-bold bg-teal-600 text-white rounded"
                            >
                              Actualizar
                            </button>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div
                        key={s.id}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                          selectedSiteName === s.name
                            ? 'bg-teal-50 text-teal-800 font-bold border border-teal-200'
                            : 'text-slate-700 hover:bg-slate-50 border border-transparent'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSiteName(s.name);
                            setShowOrgDropdown(false);
                            showNotification(`Sede activa: ${s.name}`, 'info');
                          }}
                          className="flex-1 text-left flex items-center gap-1.5 min-w-0"
                        >
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{s.name} {s.city ? `(${s.city})` : ''}</span>
                        </button>
                        <div className="flex items-center gap-1 shrink-0 ml-1">
                          {selectedSiteName === s.name && <Check className="w-3.5 h-3.5 text-teal-600 mr-1" />}
                          {!isDemo && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingSiteId(s.id);
                                setEditingSiteName(s.name);
                                setEditingSiteCity(s.city);
                              }}
                              className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-slate-700 cursor-pointer"
                              title="Editar nombre de sede"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {isDemo ? (
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs bg-slate-50 p-2 rounded-lg border border-slate-200">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <Shield className="w-3.5 h-3.5 text-amber-600" />
                    <span className="text-[11px] font-medium">Demostración Protegida</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                    Solo Lectura
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => {
                      setShowOrgDropdown(false);
                      setActiveTab('configuracion');
                    }}
                    className="py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold text-center transition-colors"
                  >
                    Configuración
                  </button>
                  <button
                    onClick={() => {
                      setShowOrgDropdown(false);
                      onOpenCompanyModal();
                    }}
                    className="py-1.5 px-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold text-center transition-colors"
                  >
                    Editar Datos
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

        {/* Center: Global Search Bar */}
        <div className="relative flex-1 max-w-lg hidden md:block">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar estándares, riesgos, actividades, documentos..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200/90 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-teal-500 focus:bg-white transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
          />
        </div>

        {/* Right: Notifications, Divider, User Profile */}
        <div className="flex items-center gap-3">
            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotificationsDropdown(!showNotificationsDropdown)}
                className="relative p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                title="Notificaciones y Tareas Pendientes del Día a Día"
              >
                <Bell className="w-5 h-5 text-slate-600" />
                {pendingData.totalPendingCount > 0 && (
                  <span
                    className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 text-white text-[10px] font-black rounded-full flex items-center justify-center shadow-md ${
                      pendingData.isOnboardingOnly ? 'bg-emerald-600' : 'bg-rose-500 animate-pulse'
                    }`}
                  >
                    {pendingData.totalPendingCount}
                  </span>
                )}
              </button>

              {/* Notifications Dropdown */}
              {showNotificationsDropdown && (
                <div className="absolute right-0 mt-2 w-84 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 text-xs">
                  {/* Header with action button */}
                  <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-100">
                    <div>
                      <span className="font-bold text-slate-900 block text-xs">
                        {pendingData.isOnboardingOnly ? 'Tareas & Notificaciones' : 'Tareas & Agenda del Día a Día'}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {pendingData.isOnboardingOnly
                          ? '1 recordatorio inicial para comenzar'
                          : `${pendingData.totalPendingCount} compromisos por gestionar`}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const next = !soundEnabled;
                          setReminderSoundEnabled(next);
                          setSoundEnabled(next);
                          if (next) playGentleReminderChime(true);
                        }}
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                          soundEnabled
                            ? 'bg-teal-50 border-teal-200 text-teal-700 hover:bg-teal-100'
                            : 'bg-slate-100 border-slate-200 text-slate-400 hover:bg-slate-200'
                        }`}
                        title={soundEnabled ? 'Tono de recordatorio activado (clic para silenciar)' : 'Tono silenciado (clic para activar y probar)'}
                      >
                        {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                      </button>

                      {platformUpdatesFeed.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              localStorage.setItem(getTenantFeedKey(), JSON.stringify([]));
                              setPlatformUpdatesFeed([]);
                              window.dispatchEvent(new CustomEvent('agae-platform-notifications-updated', { detail: [] }));
                            } catch {}
                          }}
                          className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-bold cursor-pointer"
                          title="Limpiar historial de actualizaciones"
                        >
                          Limpiar
                        </button>
                      )}

                      {pendingData.isOnboardingOnly && (
                        <button
                          onClick={() => {
                            setShowNotificationsDropdown(false);
                            onOpenCompanyModal();
                          }}
                          className="flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 px-2.5 py-1 rounded-lg transition-all cursor-pointer shadow-xs"
                          title="Diligenciar datos de la empresa y sedes operativas"
                        >
                          <Sparkles className="w-3 h-3 text-emerald-700" />
                          Completar Perfil
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Filter Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 pb-2.5 border-b border-slate-100 mb-2.5">
                    <button
                      onClick={() => setNotificationTab('ALL')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        notificationTab === 'ALL'
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {pendingData.isOnboardingOnly ? 'Recordatorios (1)' : `Todas (${pendingData.totalPendingCount})`}
                    </button>
                    <button
                      onClick={() => setNotificationTab('TODAY')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        notificationTab === 'TODAY'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                      }`}
                    >
                      Hoy ({pendingData.todayCount})
                    </button>
                    <button
                      onClick={() => setNotificationTab('OVERDUE')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        notificationTab === 'OVERDUE'
                          ? 'bg-rose-600 text-white'
                          : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                      }`}
                    >
                      Vencidas ({pendingData.overdueCount})
                    </button>
                    {!pendingData.isOnboardingOnly && (pendingData.updatesCount || 0) > 0 && (
                      <button
                        onClick={() => setNotificationTab('UPDATES')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                          notificationTab === 'UPDATES'
                            ? 'bg-sky-600 text-white'
                            : 'bg-sky-50 text-sky-700 hover:bg-sky-100'
                        }`}
                      >
                        Actualizaciones ({pendingData.updatesCount})
                      </button>
                    )}
                  </div>

                  {/* List of Pending Items */}
                  <div className="max-h-72 overflow-y-auto space-y-2 pr-1 divide-y divide-slate-50">
                    {filteredNotificationItems.length === 0 ? (
                      <div className="py-6 text-center text-slate-400">
                        <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-400 mb-1" />
                        <p className="font-semibold text-xs text-slate-600">¡Al día!</p>
                        <p className="text-[11px]">No hay compromisos pendientes en esta vista.</p>
                      </div>
                    ) : (
                      filteredNotificationItems.map(item => (
                        <div
                          key={item.id}
                          onClick={() => {
                            setShowNotificationsDropdown(false);
                            if (item.id === 'onboarding-profile-reminder' || item.targetTab === 'profile') {
                              onOpenCompanyModal();
                              showNotification('Comienza completando los datos de tu empresa y sedes operativas', 'info');
                              return;
                            }
                            // Si el item tiene una fecha YYYY-MM-DD asociada, guardarla para que el calendario salte directo a ese día/mes
                            const possibleDate =
                              (item.targetCode && /^\d{4}-\d{2}-\d{2}$/.test(item.targetCode) ? item.targetCode : null) ||
                              (item.timeOrDate && /^\d{4}-\d{2}-\d{2}$/.test(item.timeOrDate.slice(0, 10)) ? item.timeOrDate.slice(0, 10) : null);
                            if (possibleDate) {
                              sessionStorage.setItem('agae_target_calendar_date', possibleDate);
                              window.dispatchEvent(
                                new CustomEvent('agae-target-calendar-date', {
                                  detail: { date: possibleDate }
                                })
                              );
                            }

                            if (
                              item.targetTab === 'inspecciones' ||
                              item.source === 'INSPECCION' ||
                              item.badge === 'INSPECCION' ||
                              item.agendaEvent?.linkedModule === 'INSPECCIONES'
                            ) {
                              const inspTarget = item.targetId || item.agendaEvent?.linkedId || item.targetCode || item.id;
                              sessionStorage.setItem('agae_target_inspection_id', inspTarget);
                              window.dispatchEvent(
                                new CustomEvent('agae-target-inspection', {
                                  detail: { id: inspTarget }
                                })
                              );
                              setActiveTab('inspecciones');
                            } else if (item.source === 'AGENDA') {
                              if (item.agendaEvent?.id) {
                                sessionStorage.setItem('agae_target_agenda_event_id', item.agendaEvent.id);
                                window.dispatchEvent(
                                  new CustomEvent('agae-target-calendar-event', {
                                    detail: { eventId: item.agendaEvent.id }
                                  })
                                );
                              }
                              sessionStorage.setItem('agae_management_tab', 'CALENDAR');
                              setActiveTab('tasks');
                            } else if (item.source === 'ACPM') {
                              if (item.targetCode) {
                                sessionStorage.setItem('agae_target_acpm_code', item.targetCode);
                                window.dispatchEvent(
                                  new CustomEvent('agae-target-acpm', {
                                    detail: { code: item.targetCode }
                                  })
                                );
                              }
                              setActiveTab('acpm');
                            } else if (item.targetCode === 'EVALUACION_DEVUELTA' || item.targetCode === 'EVALUACION_PENDIENTE') {
                              sessionStorage.setItem('agae_sst_target_subtab', 'EVALUATION');
                              sessionStorage.setItem('agae_sst_eval_tab', 'VALIDATION');
                              window.dispatchEvent(
                                new CustomEvent('agae-target-sst-subtab', {
                                  detail: { subtab: 'EVALUATION', subSubTab: 'VALIDATION' }
                                })
                              );
                              setActiveTab('sst');
                            } else if (item.targetTab === 'sst-plan-trabajo') {
                              sessionStorage.setItem('agae_sst_target_subtab', 'ANNUAL_PLAN');
                              window.dispatchEvent(
                                new CustomEvent('agae-target-sst-subtab', {
                                  detail: { subtab: 'ANNUAL_PLAN' }
                                })
                              );
                              setSstTargetSubTab('ANNUAL_PLAN');
                              setActiveTab('sst');
                            } else if (item.targetTab === 'sst-politica') {
                              sessionStorage.setItem('agae_sst_target_subtab', 'POLICY');
                              window.dispatchEvent(
                                new CustomEvent('agae-target-sst-subtab', {
                                  detail: { subtab: 'POLICY' }
                                })
                              );
                              setSstTargetSubTab('POLICY');
                              setActiveTab('sst');
                            } else if (
                              item.targetTab === 'documentos' ||
                              item.targetTab === 'trabajadores' ||
                              item.targetTab === 'activos' ||
                              item.targetTab === 'capacitacion' ||
                              item.targetTab === 'reportes' ||
                              item.targetTab === 'riesgos'
                            ) {
                              setActiveTab(item.targetTab);
                            } else if (item.targetTab === 'sst') {
                              setActiveTab('sst');
                            } else {
                              sessionStorage.setItem('agae_management_tab', 'CALENDAR');
                              setActiveTab('tasks');
                            }
                          }}
                          className={`p-2.5 rounded-xl border transition-all cursor-pointer group flex items-start gap-2.5 ${
                            item.id === 'onboarding-profile-reminder'
                              ? 'bg-emerald-50/70 border-emerald-200/90 hover:bg-emerald-100/70'
                              : item.isImminent
                              ? 'bg-indigo-50/60 border-indigo-200 hover:bg-indigo-100/70'
                              : item.isOverdue
                              ? 'bg-rose-50/50 border-rose-200 hover:bg-rose-100/60'
                              : 'bg-slate-50/70 border-slate-200/80 hover:bg-slate-100'
                          }`}
                        >
                          <div className={`p-1.5 rounded-lg border shrink-0 mt-0.5 shadow-2xs ${
                            item.id === 'onboarding-profile-reminder'
                              ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                              : 'bg-white border-slate-200/80 text-slate-700'
                          }`}>
                            {item.id === 'onboarding-profile-reminder' ? (
                              <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                            ) : item.source === 'AGENDA' ? (
                              <Calendar className="w-3.5 h-3.5 text-purple-600" />
                            ) : item.source === 'ACPM' ? (
                              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                            ) : (
                              <ClipboardList className="w-3.5 h-3.5 text-teal-600" />
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1 mb-0.5">
                              <span className="font-bold text-slate-900 truncate text-xs group-hover:text-emerald-950">
                                {item.title}
                              </span>
                              {item.id === 'onboarding-profile-reminder' && (
                                <span className="shrink-0 px-1.5 py-0.2 rounded text-[9px] font-black bg-emerald-200 text-emerald-900 uppercase">
                                  Inicial
                                </span>
                              )}
                              {item.isImminent && (
                                <span className="shrink-0 px-1.5 py-0.2 rounded text-[9px] font-black bg-amber-200/80 text-amber-900 uppercase">
                                  En {item.minutesUntil ?? 15}m
                                </span>
                              )}
                            </div>

                            <div className="text-[11px] text-slate-500 truncate mb-1">
                              {item.subtitle}
                            </div>

                            <div className="flex items-center justify-between gap-1.5 text-[10px]">
                              <div className="flex items-center gap-1.5">
                                <span className={`px-1.5 py-0.2 rounded font-bold border ${item.badgeColor}`}>
                                  {item.badge}
                                </span>
                                <span className="text-slate-500 flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-slate-400" />
                                  {item.timeOrDate}
                                </span>
                              </div>
                              {item.id === 'onboarding-profile-reminder' ? (
                                <span className="text-emerald-700 font-bold hover:underline">
                                  Completar Perfil →
                                </span>
                              ) : (
                                /^\d{4}-\d{2}-\d{2}$/.test((item.targetCode || item.timeOrDate || '').slice(0, 10)) && (
                                  <button
                                    type="button"
                                    onClick={e => {
                                      e.stopPropagation();
                                      const dStr = (item.targetCode && /^\d{4}-\d{2}-\d{2}$/.test(item.targetCode) ? item.targetCode : item.timeOrDate.slice(0, 10));
                                      sessionStorage.setItem('agae_target_calendar_date', dStr);
                                      window.dispatchEvent(
                                        new CustomEvent('agae-target-calendar-date', {
                                          detail: { date: dStr }
                                        })
                                      );
                                      setShowNotificationsDropdown(false);
                                      sessionStorage.setItem('agae_management_tab', 'CALENDAR');
                                      setActiveTab('tasks');
                                    }}
                                    className="text-teal-700 hover:text-teal-900 font-bold hover:underline shrink-0 cursor-pointer"
                                  >
                                    Ver en Calendario →
                                  </button>
                                )
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Footer link */}
                  <div className="pt-2.5 mt-2.5 border-t border-slate-100 flex items-center justify-between">
                    {pendingData.isOnboardingOnly ? (
                      <button
                        onClick={() => {
                          setShowNotificationsDropdown(false);
                          onOpenCompanyModal();
                        }}
                        className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                      >
                        <span>Completar Información de Perfil</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setShowNotificationsDropdown(false);
                          sessionStorage.setItem('agae_management_tab', 'CALENDAR');
                          setActiveTab('tasks');
                        }}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
                      >
                        <span>Ver Agenda & Calendario Completo</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

          {/* Vertical Separator */}
          <div className="h-6 w-px bg-slate-200 hidden sm:block" />

          {/* User Profile Pill */}
          <div className="relative">
            <button
              onClick={() => setShowUserDropdown(!showUserDropdown)}
              className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-slate-50 transition-colors text-left"
            >
              {/* Avatar circle */}
              <div className="w-8 h-8 rounded-full bg-[#0e7c8f] text-white flex items-center justify-center font-bold text-xs shadow-sm">
                {initials}
              </div>

              {/* User details */}
              <div className="hidden lg:block leading-tight text-left">
                <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <span>{userName}</span>
                  {isDemo && (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                      Solo Lectura
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500 font-medium">{userRole}</div>
              </div>

              <ChevronDown className="w-3 h-3 text-slate-400 hidden lg:block" />
            </button>

            {/* User Dropdown */}
            {showUserDropdown && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-slate-200 shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 text-xs">
                <div className="p-2.5 border-b border-slate-100">
                  <div className="font-bold text-slate-900 text-xs">{userName}</div>
                  <div className="text-[11px] text-slate-500 break-all">
                    {matchedUser?.email || (user?.usuario ? (user.usuario.includes('@') ? user.usuario : `${user.usuario}@agaesolutions.com`) : 'usuario@agaesolutions.com')}
                  </div>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                    {userRole}
                  </span>
                  <div className="text-[10px] text-teal-700 font-bold mt-1">{organization.name}</div>

                  {/* Diferenciación explícita con el Líder HSEQ */}
                  <div className="mt-2.5 p-2.5 rounded-xl bg-gradient-to-br from-teal-50 to-emerald-50/70 border border-teal-200 text-[10px] space-y-1 shadow-2xs">
                    <div className="flex items-center justify-between font-bold text-teal-950">
                      <div className="flex items-center gap-1">
                        <Shield className="w-3 h-3 text-teal-700" />
                        <span>Líder / Responsable HSEQ:</span>
                      </div>
                      {activeHseqLeader?.name === userName && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-200 text-emerald-900 font-black border border-emerald-300">
                          Tú
                        </span>
                      )}
                    </div>
                    <p className="text-slate-900 font-bold text-[11px] leading-tight">
                      {activeHseqLeader?.name || 'Pendiente de Designación por Gerencia'}
                    </p>
                    <p className="text-slate-600 text-[10px]">
                      {activeHseqLeader?.jobTitle || 'Profesional / Especialista SST'} • Administrador Técnico
                    </p>
                    {matchedUser?.role?.includes('Gerente General') && (
                      <div className="pt-1 border-t border-teal-200/60 text-[9px] text-teal-800 font-medium">
                        Tu perfil (Gerencia General) cuenta con autorización de Aprobación Documental.
                      </div>
                    )}
                    {!isDemo && (
                      <button
                        onClick={() => {
                          setShowUserDropdown(false);
                          sessionStorage.setItem('agae_config_active_tab', 'ROLES');
                          setActiveTab('configuracion');
                        }}
                        className="text-teal-700 hover:text-teal-900 hover:underline font-bold block text-[9px] pt-1 cursor-pointer"
                      >
                        Configurar Líder HSEQ / Permisos →
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-1 space-y-0.5">
                  {!isDemo && (
                    <>
                      <button
                        onClick={() => {
                          setShowUserDropdown(false);
                          setActiveTab('configuracion');
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-slate-700 hover:bg-slate-50 font-medium text-left"
                      >
                        <Sliders className="w-3.5 h-3.5 text-slate-400" />
                        <span>Configuración de Cuenta</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowUserDropdown(false);
                          setIsChangePasswordOpen(true);
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-slate-700 hover:bg-slate-50 font-medium text-left cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                        <span>Cambiar mi Contraseña</span>
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => {
                      setShowUserDropdown(false);
                      setActiveTab('ayuda');
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-slate-700 hover:bg-slate-50 font-medium text-left"
                  >
                    <Shield className="w-3.5 h-3.5 text-slate-400" />
                    <span>Centro de Ayuda & Normativa</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowUserDropdown(false);
                      logout();
                      setPortalView('landing');
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 font-medium text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Cerrar Sesión</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal para Cambiar Contraseña */}
      {isChangePasswordOpen && (
        <ChangePasswordModal
          isOpen={isChangePasswordOpen}
          onClose={() => setIsChangePasswordOpen(false)}
          user={{
            username: user?.usuario || matchedUser?.username || 'usuario',
            name: userName,
            email: matchedUser?.email || (user?.usuario?.includes('@') ? user.usuario : undefined)
          }}
          onSuccess={() => {
            // Notificación amigable
          }}
        />
      )}

      {/* Floating Toast Notification */}
      {notification && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-2xl border text-xs font-medium animate-in fade-in slide-in-from-bottom-5 duration-300 ${
            notification.type === 'warning'
              ? 'bg-amber-50 text-amber-800 border-amber-200'
              : notification.type === 'info'
              ? 'bg-sky-50 text-sky-800 border-sky-200'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
        >
          {notification.type === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}
    </header>
  );
};
