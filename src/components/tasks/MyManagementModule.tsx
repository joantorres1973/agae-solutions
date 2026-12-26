// src/components/tasks/MyManagementModule.tsx
// Centro de Agenda y Calendario Integral estilo Correo / Google Calendar / Outlook
// AGAE SOLUTIONS

'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import {
  Calendar as CalendarIcon,
  Clock,
  ChevronLeft,
  ChevronRight,
  Plus,
  Filter,
  Search,
  Bell,
  CheckCircle2,
  AlertTriangle,
  HeartPulse,
  Users,
  Briefcase,
  MapPin,
  ExternalLink,
  ShieldCheck,
  Check,
  Trash2,
  Edit3,
  FileText,
  Layers,
  Sparkles,
  ArrowRight,
  List,
  Grid3X3,
  CalendarRange,
  X,
  GraduationCap,
  HardHat,
  RotateCcw,
  Volume2,
  VolumeX
} from 'lucide-react';
import {
  playGentleReminderChime,
  isReminderSoundEnabled,
  setReminderSoundEnabled
} from '@/lib/reminder-sound';
import {
  UserAgendaEvent,
  UserAgendaEventType,
  UserAgendaAlarmSetting,
  AGENDA_EVENT_TYPES_CONFIG,
  AGENDA_ALARM_OPTIONS
} from '@/types/user-agenda';
import {
  getUserAgendaEvents,
  saveUserAgendaEvents,
  saveSingleAgendaEvent,
  deleteAgendaEvent,
  extractTimeFromText
} from '@/lib/user-agenda-storage';
import { getStoredInspectionRecords } from '@/lib/inspections-storage';
import { InspectionRecord } from '@/types/inspections';
import { UserAgendaModal } from './UserAgendaModal';
import { ActivityDetailModal } from './MyManagementQuickModals';

export interface UnifiedCalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  location?: string;
  category:
    | 'CITA_MEDICA'
    | 'REUNION'
    | 'PERMISO'
    | 'VISITA'
    | 'RECORDATORIO'
    | 'CAPACITACION'
    | 'INSPECCION'
    | 'PLAN_ANUAL'
    | 'OTRO';
  categoryLabel: string;
  colorClass: {
    pill: string;
    border: string;
    bg: string;
    text: string;
    dot: string;
  };
  priority?: 'CRITICA' | 'ALTA' | 'MEDIA' | 'BAJA';
  status: 'PROGRAMADA' | 'REALIZADA' | 'CANCELADA' | 'EN_PROGRESO' | 'VENCIDA';
  isPersonal: boolean;
  alarmSetting?: UserAgendaAlarmSetting;
  participants?: string;
  description?: string;
  targetTab?: string;
  targetSubTab?: string;
  originCode?: string;
  userAgendaEvent?: UserAgendaEvent;
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const WEEKDAY_NAMES = [
  'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'
];

const WEEKDAY_SHORT = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa', 'Do'];

export const MyManagementModule: React.FC = () => {
  const {
    organization,
    tasks,
    annualWorkPlanDocument,
    copasstState,
    cclState,
    trainingState,
    managerialApprovals,
    documentManagementState,
    workers,
    pesvVehicles,
    preventionControlsGlobalState,
    setActiveTab,
    setSstTargetSubTab,
    showNotification,
    isCleanClientEnvironment
  } = useApp();

  const { user } = useAuth();
  const userName = user?.nombre || 'Líder HSEQ';

  const isCleanEnv = isCleanClientEnvironment || (typeof window !== 'undefined' && localStorage.getItem('agae_is_clean_client_env') !== 'false');

  // 1. Calendar View Mode: 'MONTH' | 'WEEK' | 'AGENDA'
  const [viewMode, setViewMode] = useState<'MONTH' | 'WEEK' | 'AGENDA'>('MONTH');

  // 2. Active date context (always defaults to real current date unless explicitly navigated)
  const [currentDate, setCurrentDate] = useState<Date>(() => {
    if (typeof window !== 'undefined') {
      const targetDateStr = sessionStorage.getItem('agae_target_calendar_date');
      if (targetDateStr && /^\d{4}-\d{2}-\d{2}$/.test(targetDateStr)) {
        const [y, m, d] = targetDateStr.split('-').map(Number);
        return new Date(y, m - 1, d);
      }
    }
    return new Date();
  });

  // Selected date filter (single day focus)
  const [selectedDayFocus, setSelectedDayFocus] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const targetDateStr = sessionStorage.getItem('agae_target_calendar_date');
      if (targetDateStr && /^\d{4}-\d{2}-\d{2}$/.test(targetDateStr)) {
        sessionStorage.removeItem('agae_target_calendar_date');
        return targetDateStr;
      }
    }
    return null;
  });

  // Search query
  const [searchQuery, setSearchQuery] = useState('');

  // Category filter state
  const [selectedCategories, setSelectedCategories] = useState<Record<string, boolean>>({
    ALL: true,
    CITA_MEDICA: true,
    REUNION: true,
    PERMISO: true,
    VISITA: true,
    RECORDATORIO: true,
    CAPACITACION: true,
    INSPECCION: true,
    PLAN_ANUAL: true
  });

  // 3. User Agenda Events & Stored Inspections from storage
  const [userAgendaEvents, setUserAgendaEvents] = useState<UserAgendaEvent[]>(() => {
    return getUserAgendaEvents();
  });

  const [storedInspections, setStoredInspections] = useState<InspectionRecord[]>(() => {
    return getStoredInspectionRecords();
  });

  const [calSoundEnabled, setCalSoundEnabled] = useState<boolean>(() => isReminderSoundEnabled());
  const prevCalCountRef = React.useRef<number | null>(null);

  useEffect(() => {
    setUserAgendaEvents(getUserAgendaEvents());
    setStoredInspections(getStoredInspectionRecords());
  }, [organization?.nit]);

  useEffect(() => {
    const handleSoundPref = () => setCalSoundEnabled(isReminderSoundEnabled());
    window.addEventListener('agae-reminder-sound-pref-changed', handleSoundPref);
    return () => window.removeEventListener('agae-reminder-sound-pref-changed', handleSoundPref);
  }, []);

  // Listen for storage and custom events
  useEffect(() => {
    const handleEventsUpdate = (e: Event) => {
      const custom = e as CustomEvent<UserAgendaEvent[]>;
      if (custom.detail) {
        setUserAgendaEvents(custom.detail);
      } else {
        setUserAgendaEvents(getUserAgendaEvents());
      }
    };
    const handleInspectionsUpdate = () => {
      setStoredInspections(getStoredInspectionRecords());
    };
    const handleTargetDate = (e: Event) => {
      const custom = e as CustomEvent<{ date?: string }>;
      const dStr = custom.detail?.date || sessionStorage.getItem('agae_target_calendar_date');
      if (dStr && /^\d{4}-\d{2}-\d{2}$/.test(dStr)) {
        const [y, m, d] = dStr.split('-').map(Number);
        setCurrentDate(new Date(y, m - 1, d));
        setSelectedDayFocus(dStr);
        sessionStorage.removeItem('agae_target_calendar_date');
      }
    };
    window.addEventListener('agae-agenda-events-updated', handleEventsUpdate);
    window.addEventListener('agae-inspections-updated', handleInspectionsUpdate);
    window.addEventListener('agae-inspection-updated', handleInspectionsUpdate);
    window.addEventListener('agae-inspection-completed', handleInspectionsUpdate);
    window.addEventListener('agae-target-calendar-date', handleTargetDate);
    window.addEventListener('storage', handleInspectionsUpdate);
    return () => {
      window.removeEventListener('agae-agenda-events-updated', handleEventsUpdate);
      window.removeEventListener('agae-inspections-updated', handleInspectionsUpdate);
      window.removeEventListener('agae-inspection-updated', handleInspectionsUpdate);
      window.removeEventListener('agae-inspection-completed', handleInspectionsUpdate);
      window.removeEventListener('agae-target-calendar-date', handleTargetDate);
      window.removeEventListener('storage', handleInspectionsUpdate);
    };
  }, []);

  // 4. Modals state
  const [isAgendaModalOpen, setIsAgendaModalOpen] = useState(false);
  const [agendaModalInitialDate, setAgendaModalInitialDate] = useState<string | undefined>(undefined);
  const [editingAgendaEvent, setEditingAgendaEvent] = useState<UserAgendaEvent | null>(null);
  const [selectedRecordForDetail, setSelectedRecordForDetail] = useState<any | null>(null);

  // Helper styles for categories
  const getCategoryTheme = (cat: UnifiedCalendarEvent['category']) => {
    switch (cat) {
      case 'CITA_MEDICA':
        return {
          pill: 'bg-rose-50 text-rose-800 border-l-4 border-rose-500 hover:bg-rose-100',
          border: 'border-rose-200',
          bg: 'bg-rose-50',
          text: 'text-rose-700',
          dot: 'bg-rose-500'
        };
      case 'REUNION':
        return {
          pill: 'bg-indigo-50 text-indigo-800 border-l-4 border-indigo-500 hover:bg-indigo-100',
          border: 'border-indigo-200',
          bg: 'bg-indigo-50',
          text: 'text-indigo-700',
          dot: 'bg-indigo-500'
        };
      case 'PERMISO':
        return {
          pill: 'bg-amber-50 text-amber-800 border-l-4 border-amber-500 hover:bg-amber-100',
          border: 'border-amber-200',
          bg: 'bg-amber-50',
          text: 'text-amber-700',
          dot: 'bg-amber-500'
        };
      case 'VISITA':
        return {
          pill: 'bg-sky-50 text-sky-800 border-l-4 border-sky-500 hover:bg-sky-100',
          border: 'border-sky-200',
          bg: 'bg-sky-50',
          text: 'text-sky-700',
          dot: 'bg-sky-500'
        };
      case 'RECORDATORIO':
        return {
          pill: 'bg-purple-50 text-purple-800 border-l-4 border-purple-500 hover:bg-purple-100',
          border: 'border-purple-200',
          bg: 'bg-purple-50',
          text: 'text-purple-700',
          dot: 'bg-purple-500'
        };
      case 'CAPACITACION':
        return {
          pill: 'bg-emerald-50 text-emerald-800 border-l-4 border-emerald-500 hover:bg-emerald-100',
          border: 'border-emerald-200',
          bg: 'bg-emerald-50',
          text: 'text-emerald-700',
          dot: 'bg-emerald-500'
        };
      case 'INSPECCION':
        return {
          pill: 'bg-teal-50 text-teal-800 border-l-4 border-[#0094b6] hover:bg-teal-100',
          border: 'border-teal-200',
          bg: 'bg-teal-50',
          text: 'text-teal-700',
          dot: 'bg-[#0094b6]'
        };
      case 'PLAN_ANUAL':
        return {
          pill: 'bg-orange-50 text-orange-800 border-l-4 border-orange-500 hover:bg-orange-100',
          border: 'border-orange-200',
          bg: 'bg-orange-50',
          text: 'text-orange-700',
          dot: 'bg-orange-500'
        };
      default:
        return {
          pill: 'bg-slate-50 text-slate-800 border-l-4 border-slate-500 hover:bg-slate-100',
          border: 'border-slate-200',
          bg: 'bg-slate-50',
          text: 'text-slate-700',
          dot: 'bg-slate-500'
        };
    }
  };

  // 5. Aggregate all calendar events across system and user agenda
  const allEvents = useMemo<UnifiedCalendarEvent[]>(() => {
    const list: UnifiedCalendarEvent[] = [];

    // Helper to determine if an event is mock/demo
    const isMockUserEvent = (uae: UserAgendaEvent) =>
      uae.id?.startsWith('evt-mock-') ||
      uae.id?.startsWith('evt-00') ||
      uae.id?.startsWith('evt-med-') ||
      uae.id?.startsWith('evt-reu-') ||
      uae.id?.startsWith('evt-per-') ||
      uae.id?.startsWith('evt-vis-') ||
      uae.id?.startsWith('evt-rec-') ||
      uae.responsibleName?.includes('Marcela Rincón');

    // A. Personal user agenda events (Citas médicas, Reuniones, Permisos, Visitas, Recordatorios)
    userAgendaEvents.forEach(uae => {
      if (isCleanEnv && isMockUserEvent(uae)) return;
      if (uae.id?.startsWith('evt-ins-') || uae.linkedModule === 'INSPECCIONES') return;
      const cat = (uae.eventType as any) || 'REUNION';
      list.push({
        id: uae.id,
        title: uae.title,
        date: uae.date,
        startTime: uae.startTime,
        endTime: uae.endTime,
        location: uae.location || 'Sede Principal',
        category: cat,
        categoryLabel: AGENDA_EVENT_TYPES_CONFIG[uae.eventType]?.label || 'Agenda Personal',
        colorClass: getCategoryTheme(cat),
        priority: uae.priority,
        status: (uae.status === 'REALIZADA' || uae.status === 'COMPLETADA') ? 'REALIZADA' : uae.status === 'CANCELADA' ? 'CANCELADA' : 'PROGRAMADA',
        isPersonal: true,
        alarmSetting: uae.alarmSetting,
        participants: uae.participants,
        description: uae.description,
        userAgendaEvent: uae
      });
    });

    // B. Capacitaciones del Plan de Formación
    if (trainingState?.planActivities) {
      trainingState.planActivities.forEach((tr, idx) => {
        const isMockTrain =
          tr.id?.startsWith('train-mock-') ||
          tr.id?.startsWith('cap-00') ||
          tr.facilitator?.includes('Marcela Rincón') ||
          tr.facilitator?.includes('Fernando Ortiz');
        if (isCleanEnv && isMockTrain) return;

        const d = tr.scheduledDate || '2026-03-18';
        const isVirtual = tr.modality === 'VIRTUAL_SINCRONICA' || tr.modality === 'AULA_VIRTUAL_AGAE';
        list.push({
          id: `train-${tr.id || idx}`,
          title: `Capacitación: ${tr.topic}`,
          date: d,
          startTime: '14:00',
          endTime: '16:00',
          location: isVirtual ? 'Sesión Virtual Teams/Meet' : 'Aula SST - Sede Principal',
          category: 'CAPACITACION',
          categoryLabel: 'Capacitación SG-SST',
          colorClass: getCategoryTheme('CAPACITACION'),
          priority: 'ALTA',
          status: tr.status === 'EJECUTADA' ? 'REALIZADA' : 'PROGRAMADA',
          isPersonal: false,
          participants: `Público: ${tr.targetAudienceDetail || tr.targetAudienceType} (${tr.facilitator || 'Facilitador HSEQ'})`,
          description: `Objetivo: ${tr.objective || 'Desarrollo de competencias en SST'}. Horas: ${tr.estimatedDurationHours || 2}h.`,
          targetTab: 'capacitacion',
          originCode: tr.code || `CAP-2026-${String(idx + 1).padStart(3, '0')}`
        });
      });
    }

    // C. Actividades del Plan Anual de Trabajo (PAT) sincronizadas con fechas reales o meses vigentes/futuros
    if (annualWorkPlanDocument?.activities) {
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth() + 1;
      const planYear = annualWorkPlanDocument.year || currentYear;
      annualWorkPlanDocument.activities.forEach((act, idx) => {
        const isMockPat =
          act.primaryResponsible?.includes('Marcela Rincón') ||
          act.primaryResponsible?.includes('Fernando Ortiz Salazar') ||
          act.supportResponsible?.includes('Fernando Ortiz Salazar');
        if (isCleanEnv && isMockPat) return;

        if (act.monthlyOccurrences && act.monthlyOccurrences.length > 0) {
          act.monthlyOccurrences.forEach(m => {
            const isPastUnscheduledMonth =
              !m.scheduledDate &&
              m.status !== 'CUMPLIDA_VERIFICADA' &&
              (planYear < currentYear || (planYear === currentYear && m.month < currentMonth));
            if (isPastUnscheduledMonth) return;

            const dateStr =
              m.scheduledDate ||
              (act.startDate && Number(act.startDate.split('-')[1]) === m.month ? act.startDate : `${planYear}-${String(m.month).padStart(2, '0')}-15`);
            list.push({
              id: `pat-${act.id}-${m.month}`,
              title: act.title,
              date: dateStr,
              startTime: '09:00',
              endTime: '11:00',
              location: 'Instalaciones de la empresa',
              category: 'PLAN_ANUAL',
              categoryLabel: 'Plan Anual de Trabajo',
              colorClass: getCategoryTheme('PLAN_ANUAL'),
              priority: act.priority || 'MEDIA',
              status: m.status === 'CUMPLIDA_VERIFICADA' ? 'REALIZADA' : 'PROGRAMADA',
              isPersonal: false,
              participants: act.primaryResponsible,
              description: `Objetivo: ${act.objective || 'Cumplimiento PAT'}. Base: ${act.legalBasis || 'SG-SST'}.`,
              targetTab: 'sst',
              targetSubTab: 'plan-trabajo',
              originCode: act.code || `PAT-${idx + 1}`
            });
          });
        } else if (act.startDate || act.endDate) {
          list.push({
            id: `pat-${act.id}-single`,
            title: act.title,
            date: act.startDate || act.endDate || `${planYear}-03-15`,
            startTime: '09:00',
            endTime: '11:00',
            location: 'Instalaciones de la empresa',
            category: 'PLAN_ANUAL',
            categoryLabel: 'Plan Anual de Trabajo',
            colorClass: getCategoryTheme('PLAN_ANUAL'),
            priority: act.priority || 'MEDIA',
            status: 'PROGRAMADA',
            isPersonal: false,
            participants: act.primaryResponsible,
            description: `Objetivo: ${act.objective || 'Cumplimiento PAT'}. Base: ${act.legalBasis || 'SG-SST'}.`,
            targetTab: 'sst',
            targetSubTab: 'plan-trabajo',
            originCode: act.code || `PAT-${idx + 1}`
          });
        }
      });
    }

    // D. Sesiones de Comité COPASST y Convivencia Laboral
    if (copasstState?.meetings) {
      copasstState.meetings.forEach((m, idx) => {
        const isMockCop = m.id?.startsWith('mtg-cop-00') || m.id?.startsWith('cop-00');
        if (isCleanEnv && isMockCop) return;
        list.push({
          id: `copasst-${m.id || idx}`,
          title: `Reunión Ordinaria COPASST #${m.meetingNumber || idx + 1}`,
          date: m.date || '2026-03-20',
          startTime: m.time || '10:00',
          endTime: '11:30',
          location: m.locationOrLink || 'Sala de Juntas SST',
          category: 'REUNION',
          categoryLabel: 'Comité COPASST',
          colorClass: getCategoryTheme('REUNION'),
          priority: 'ALTA',
          status: m.isClosed ? 'REALIZADA' : 'PROGRAMADA',
          isPersonal: false,
          participants: 'Miembros principales y suplentes COPASST',
          description: `Temas: ${m.agendaTopics?.join(', ') || 'Revisión mensual de SST.'}`,
          targetTab: 'sst',
          targetSubTab: 'copasst',
          originCode: m.actaCode || `ACTA-COP-${idx + 1}`
        });
      });
    }

    if (cclState?.meetings) {
      cclState.meetings.forEach((m, idx) => {
        const isMockCcl = m.id?.startsWith('mtg-ccl-00') || m.id?.startsWith('ccl-00');
        if (isCleanEnv && isMockCcl) return;
        list.push({
          id: `ccl-${m.id || idx}`,
          title: `Reunión Ordinaria Comité Convivencia Laboral`,
          date: m.date || '2026-03-25',
          startTime: m.time || '14:30',
          endTime: '15:30',
          location: m.locationOrLink || 'Sala Privada RRHH',
          category: 'REUNION',
          categoryLabel: 'Comité Convivencia',
          colorClass: getCategoryTheme('REUNION'),
          priority: 'MEDIA',
          status: m.isClosed ? 'REALIZADA' : 'PROGRAMADA',
          isPersonal: false,
          participants: 'Miembros CCL',
          description: `Temas: ${m.agendaTopics?.join(', ') || 'Sesión preventiva de convivencia.'}`,
          targetTab: 'sst',
          targetSubTab: 'ccl',
          originCode: m.actaCode || `ACTA-CCL-${idx + 1}`
        });
      });
    }

    // E. Inspecciones y Tareas operativas reales
    tasks.forEach(t => {
      if (isCleanEnv && (t.id?.startsWith('task-00') || t.id?.startsWith('task-onb-'))) return;
      const isInsp = t.type === 'INSPECCION';
      const cat = isInsp ? 'INSPECCION' : 'OTRO';
      const schedTime = (t as any).scheduledTime || extractTimeFromText(t.title) || '08:30';
      list.push({
        id: `task-${t.id}`,
        title: t.title,
        date: t.dueDate,
        startTime: schedTime,
        endTime: '10:30',
        location: t.siteName || 'Sede Principal',
        category: cat,
        categoryLabel: isInsp ? 'Inspección de Seguridad' : 'Tarea Operativa',
        colorClass: getCategoryTheme(cat),
        priority: t.priority,
        status: t.status === 'COMPLETADA' ? 'REALIZADA' : 'PROGRAMADA',
        isPersonal: false,
        participants: t.responsible,
        description: t.description || 'Actividad programada del sistema de gestión.',
        targetTab: isInsp ? 'inspecciones' : 'sst',
        originCode: t.linkedPatActivityCode || `ACT-${t.id}`
      });
    });

    // E2. Inspecciones almacenadas en el Módulo Maestro de Inspecciones y Controles de Prevención (deduplicadas con tasks)
    storedInspections.forEach(rec => {
      const dateStr = rec.scheduledDate || rec.executionDate;
      if (!dateStr) return;
      const inspTitle = rec.templateName || 'Inspección de Seguridad';
      const alreadyAdded = list.some(
        e =>
          e.category === 'INSPECCION' &&
          (e.id === `insp-${rec.id}` ||
            e.originCode === rec.code ||
            (e.date === dateStr && ((e.title || '').toLowerCase().includes(inspTitle.toLowerCase()) || inspTitle.toLowerCase().includes(e.title.replace(/^Inspección:\s*/i, '').toLowerCase()))))
      );
      if (alreadyAdded) return;

      const schedTime = (rec as any).scheduledTime || extractTimeFromText(rec.templateName) || '08:30';

      list.push({
        id: `insp-${rec.id}`,
        title: inspTitle.startsWith('Inspección') ? inspTitle : `Inspección: ${inspTitle}`,
        date: dateStr,
        startTime: schedTime,
        endTime: '10:30',
        location: rec.areaLocation || 'Sede Principal',
        category: 'INSPECCION',
        categoryLabel: 'Inspección de Seguridad',
        colorClass: getCategoryTheme('INSPECCION'),
        priority: rec.status === 'VENCIDA' ? 'CRITICA' : 'ALTA',
        status: rec.status === 'REALIZADA' ? 'REALIZADA' : rec.status === 'VENCIDA' ? 'VENCIDA' : 'PROGRAMADA',
        isPersonal: false,
        participants: `${rec.inspectorSst || 'Inspector SST'} (${rec.inspectorRole || 'SG-SST'})`,
        description: rec.generalObservations || `Inspección programada en ${rec.areaLocation || 'Sede Principal'}. Código: ${rec.code}.`,
        targetTab: 'inspecciones',
        originCode: rec.code
      });
    });

    if (preventionControlsGlobalState?.safetyInspections) {
      preventionControlsGlobalState.safetyInspections.forEach(si => {
        const leaderName = si.inspectors?.sstLeaderName || 'Inspector SST';
        if (isCleanEnv && (si.id?.startsWith('si-00') || si.id?.startsWith('insp-00') || leaderName.includes('Marcela Rincón'))) return;
        const dateStr = si.inspectionDate;
        if (!dateStr) return;
        const alreadyAdded = list.some(
          e =>
            e.category === 'INSPECCION' &&
            (e.originCode === si.consecutive || (e.date === dateStr && (e.title || '').toLowerCase().includes((si.areaLocation || '').toLowerCase())))
        );
        if (alreadyAdded) return;
        list.push({
          id: `si-${si.id}`,
          title: `Inspección ${si.category}: ${si.areaLocation}`,
          date: dateStr,
          startTime: '09:00',
          endTime: '10:30',
          location: si.areaLocation || 'Sede Principal',
          category: 'INSPECCION',
          categoryLabel: 'Inspección SG-SST',
          colorClass: getCategoryTheme('INSPECCION'),
          priority: 'ALTA',
          status: si.status === 'EJECUTADA_CONFORME' || si.status === 'CERRADA_EFECTIVA' ? 'REALIZADA' : 'PROGRAMADA',
          isPersonal: false,
          participants: leaderName,
          description: `Inspección planeada en ${si.areaLocation}.`,
          targetTab: 'inspecciones',
          originCode: si.consecutive
        });
      });
    }

    // F. Vencimientos de Documentos, Exámenes Médicos (EMO) y Certificados (Recordatorios automáticos)
    if (documentManagementState?.documents) {
      documentManagementState.documents.forEach(doc => {
        const isUserDoc = !doc.approvedBy?.includes('Fernando Ortiz') && !doc.authorName?.includes('Marcela Rincón');
        const reviewDate = (doc as any).reviewDate as string | undefined;
        const isPendingReview = doc.status === 'PENDIENTE_REVISION' || doc.status === 'PENDIENTE_APROBACION';
        if (isCleanEnv && !isUserDoc && !isPendingReview) return;
        if (reviewDate && (isPendingReview || isUserDoc)) {
          list.push({
            id: `doc-exp-${doc.id}`,
            title: `Revisión / Vencimiento Documental: ${doc.title}`,
            date: reviewDate,
            startTime: '08:00',
            endTime: '09:00',
            location: 'Listado Maestro Documental',
            category: 'RECORDATORIO',
            categoryLabel: 'Vencimiento Documental',
            colorClass: getCategoryTheme('RECORDATORIO'),
            priority: 'ALTA',
            status: 'PROGRAMADA',
            isPersonal: false,
            participants: doc.authorName || 'Responsable SG-SST',
            description: `Código: ${doc.code} (v${doc.currentVersion}). Estado: ${doc.status}. Revisión programada: ${reviewDate}.`,
            targetTab: 'documentos',
            originCode: doc.code
          });
        }
      });
    }

    if (workers && workers.length > 0) {
      workers.forEach(w => {
        if (isCleanEnv && w.id?.startsWith('wrk-00')) return;
        const workerFullName = `${w.firstName || ''} ${w.lastName || ''}`.trim() || (w as any).name || 'Trabajador';
        const emoExpiry = (w as any).emoExpiryDate || (w as any).nextEmoDate;
        const heightsExpiry = (w as any).heightsCourseExpiry;
        if (emoExpiry) {
          list.push({
            id: `wrk-emo-${w.id}`,
            title: `Vencimiento EMO: ${workerFullName}`,
            date: emoExpiry,
            startTime: '08:00',
            endTime: '09:00',
            location: w.siteName || 'Sede Principal',
            category: 'CITA_MEDICA',
            categoryLabel: 'Vencimiento EMO',
            colorClass: getCategoryTheme('CITA_MEDICA'),
            priority: 'ALTA',
            status: 'PROGRAMADA',
            isPersonal: false,
            participants: `${workerFullName} (${w.position})`,
            description: `Control periódico de Examen Médico Ocupacional para ${workerFullName}.`,
            targetTab: 'trabajadores',
            originCode: `EMO-${w.docNumber}`
          });
        }
        if (heightsExpiry) {
          list.push({
            id: `wrk-alt-${w.id}`,
            title: `Vencimiento Curso Alturas: ${workerFullName}`,
            date: heightsExpiry,
            startTime: '08:00',
            endTime: '09:00',
            location: w.siteName || 'Sede Principal',
            category: 'RECORDATORIO',
            categoryLabel: 'Certificado Trabajo en Alturas',
            colorClass: getCategoryTheme('RECORDATORIO'),
            priority: 'ALTA',
            status: 'PROGRAMADA',
            isPersonal: false,
            participants: `${workerFullName} (${w.position})`,
            description: `Reentrenamiento anual de trabajo seguro en alturas requerido para ${workerFullName}.`,
            targetTab: 'trabajadores',
            originCode: `ALT-${w.docNumber}`
          });
        }
      });
    }

    if (pesvVehicles && pesvVehicles.length > 0) {
      pesvVehicles.forEach(v => {
        if (isCleanEnv && v.id?.startsWith('veh-00')) return;
        const vehDesc = `${v.brand} ${v.modelYear || ''}`.trim();
        if (v.soatExpiry) {
          list.push({
            id: `veh-soat-${v.id}`,
            title: `Vencimiento SOAT Vehículo ${v.plate}`,
            date: v.soatExpiry,
            startTime: '08:00',
            endTime: '09:00',
            location: 'Flota PESV',
            category: 'RECORDATORIO',
            categoryLabel: 'Vencimiento SOAT',
            colorClass: getCategoryTheme('RECORDATORIO'),
            priority: 'ALTA',
            status: 'PROGRAMADA',
            isPersonal: false,
            participants: v.assignedDriver || 'Coordinador PESV',
            description: `Renovación obligatoria de SOAT para vehículo ${v.plate} (${vehDesc}).`,
            targetTab: 'activos',
            originCode: `SOAT-${v.plate}`
          });
        }
        if (v.rtmExpiry) {
          list.push({
            id: `veh-rtm-${v.id}`,
            title: `Vencimiento Tecnomecánica Vehículo ${v.plate}`,
            date: v.rtmExpiry,
            startTime: '08:00',
            endTime: '09:00',
            location: 'Flota PESV',
            category: 'RECORDATORIO',
            categoryLabel: 'Vencimiento RTM',
            colorClass: getCategoryTheme('RECORDATORIO'),
            priority: 'ALTA',
            status: 'PROGRAMADA',
            isPersonal: false,
            participants: v.assignedDriver || 'Coordinador PESV',
            description: `Revisión Técnico-Mecánica para vehículo ${v.plate} (${vehDesc}).`,
            targetTab: 'activos',
            originCode: `RTM-${v.plate}`
          });
        }
      });
    }

    // G. Default demo commitments to populate the calendar realistically ONLY in demo mode
    if (!isCleanEnv && !list.some(e => e.date === '2026-03-07')) {
      list.push({
        id: 'demo-1',
        title: 'Inspección de montacargas y estanterías',
        date: '2026-03-07',
        startTime: '08:00',
        endTime: '10:00',
        location: 'Bodega Principal',
        category: 'INSPECCION',
        categoryLabel: 'Inspección de Seguridad',
        colorClass: getCategoryTheme('INSPECCION'),
        priority: 'ALTA',
        status: 'REALIZADA',
        isPersonal: false,
        participants: 'Carolina Pérez (SST) & Operadores',
        description: 'Verificación preoperacional y estado de horquillas, luces y frenos.',
        targetTab: 'inspecciones',
        originCode: 'INS-2026-018'
      });
    }

    return list.sort((a, b) => {
      const dateCmp = a.date.localeCompare(b.date);
      if (dateCmp !== 0) return dateCmp;
      return (a.startTime || '').localeCompare(b.startTime || '');
    });
  }, [
    userAgendaEvents,
    trainingState,
    annualWorkPlanDocument,
    copasstState,
    cclState,
    tasks,
    storedInspections,
    preventionControlsGlobalState,
    documentManagementState,
    workers,
    pesvVehicles,
    isCleanEnv
  ]);

  // Reproducir tono sutil cuando ingresa un nuevo compromiso o actividad al calendario
  useEffect(() => {
    if (prevCalCountRef.current !== null && allEvents.length > prevCalCountRef.current) {
      playGentleReminderChime();
    }
    prevCalCountRef.current = allEvents.length;
  }, [allEvents.length]);

  // Filtered events based on category toggle and search
  const filteredEvents = useMemo(() => {
    return allEvents.filter(evt => {
      // 1. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          (evt.title || '').toLowerCase().includes(q) ||
          (evt.location && (evt.location || '').toLowerCase().includes(q)) ||
          (evt.participants && (evt.participants || '').toLowerCase().includes(q)) ||
          (evt.categoryLabel || '').toLowerCase().includes(q);
        if (!matches) return false;
      }

      // 2. Category Filter
      if (!selectedCategories.ALL) {
        if (!selectedCategories[evt.category]) {
          return false;
        }
      }

      // 3. Single Day Focus (if selected)
      if (selectedDayFocus && evt.date !== selectedDayFocus) {
        return false;
      }

      return true;
    });
  }, [allEvents, searchQuery, selectedCategories, selectedDayFocus]);

  // Alarms calculation
  const activeAlarmsList = useMemo(() => {
    return allEvents.filter(e => {
      if (e.status === 'REALIZADA' || e.status === 'CANCELADA') return false;
      return e.alarmSetting && e.alarmSetting !== 'NONE';
    });
  }, [allEvents]);

  // Today's events (March 12, 2026 anchor)
  const todayStr = useMemo(() => {
    const y = currentDate.getFullYear();
    const m = String(currentDate.getMonth() + 1).padStart(2, '0');
    const d = String(currentDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [currentDate]);

  const todayEvents = useMemo(() => {
    return allEvents.filter(e => e.date === todayStr);
  }, [allEvents, todayStr]);

  // Next 7 days events
  const next7DaysEvents = useMemo(() => {
    const start = new Date(currentDate);
    const end = new Date(currentDate);
    end.setDate(end.getDate() + 7);

    const sStr = todayStr;
    const eStr = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;

    return allEvents
      .filter(e => e.date >= sStr && e.date <= eStr && e.status !== 'REALIZADA' && e.status !== 'CANCELADA')
      .slice(0, 6);
  }, [allEvents, currentDate, todayStr]);

  // Pending Managerial Approvals count
  const pendingApprovalsCount = useMemo(() => {
    return managerialApprovals?.filter(a => a.status === 'PENDIENTE').length || 0;
  }, [managerialApprovals]);

  // Calendar month matrix calculation (Monday-first)
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const calendarGrid = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    let startDayOfWeek = firstDay.getDay() - 1; // 0=Mon, 6=Sun
    if (startDayOfWeek === -1) startDayOfWeek = 6;

    const daysInMonth = lastDay.getDate();
    const prevMonthLastDay = new Date(year, month, 0).getDate();

    const cells: Array<{
      dayNumber: number;
      dateString: string;
      isCurrentMonth: boolean;
      isToday: boolean;
      events: UnifiedCalendarEvent[];
    }> = [];

    // Prev month padding
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const dayNum = prevMonthLastDay - i;
      const prevDate = new Date(year, month - 1, dayNum);
      const dateString = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      const dayEvts = filteredEvents.filter(e => e.date === dateString);
      cells.push({
        dayNumber: dayNum,
        dateString,
        isCurrentMonth: false,
        isToday: dateString === todayStr,
        events: dayEvts
      });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEvts = filteredEvents.filter(e => e.date === dateString);
      cells.push({
        dayNumber: d,
        dateString,
        isCurrentMonth: true,
        isToday: dateString === todayStr,
        events: dayEvts
      });
    }

    // Next month padding to fill complete weeks (35 or 42 cells)
    const totalCells = cells.length <= 35 ? 35 : 42;
    const remaining = totalCells - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const nextDate = new Date(year, month + 1, d);
      const dateString = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEvts = filteredEvents.filter(e => e.date === dateString);
      cells.push({
        dayNumber: d,
        dateString,
        isCurrentMonth: false,
        isToday: dateString === todayStr,
        events: dayEvts
      });
    }

    return cells;
  }, [year, month, filteredEvents, todayStr]);

  // Week days calculation for Week View
  const currentWeekDays = useMemo(() => {
    const curr = new Date(currentDate);
    const day = curr.getDay();
    const diff = curr.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
    const monday = new Date(curr.setDate(diff));

    const week: Array<{
      name: string;
      dateString: string;
      dayNumber: number;
      isToday: boolean;
      events: UnifiedCalendarEvent[];
    }> = [];

    for (let i = 0; i < 7; i++) {
      const nextDay = new Date(monday);
      nextDay.setDate(monday.getDate() + i);
      const dateString = `${nextDay.getFullYear()}-${String(nextDay.getMonth() + 1).padStart(2, '0')}-${String(nextDay.getDate()).padStart(2, '0')}`;
      const dayEvts = filteredEvents.filter(e => e.date === dateString);
      week.push({
        name: WEEKDAY_NAMES[i],
        dateString,
        dayNumber: nextDay.getDate(),
        isToday: dateString === todayStr,
        events: dayEvts
      });
    }

    return week;
  }, [currentDate, filteredEvents, todayStr]);

  // Month navigation handlers
  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDayFocus(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDayFocus(null);
  };

  const handleGoToday = () => {
    setCurrentDate(isCleanEnv ? new Date() : new Date(2026, 2, 12));
    setSelectedDayFocus(null);
  };

  // Eventos del mes actual vs otros meses (para auto-enfoque inteligente cuando se programa en otro mes)
  const currentMonthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const currentMonthEventsCount = useMemo(() => {
    return filteredEvents.filter(e => e.date?.startsWith(currentMonthPrefix)).length;
  }, [filteredEvents, currentMonthPrefix]);

  // Si en entorno limpio el mes actual no tiene actividades pero sí hay actividades programadas en otro mes, enfocar automáticamente el mes de la actividad más próxima
  const [hasAutoFocusedMonth, setHasAutoFocusedMonth] = useState(false);
  useEffect(() => {
    if (!hasAutoFocusedMonth && allEvents.length > 0) {
      const hasInCurrentMonth = allEvents.some(e => e.date?.startsWith(currentMonthPrefix));
      if (!hasInCurrentMonth) {
        const firstValid = allEvents.find(e => /^\d{4}-\d{2}-\d{2}$/.test(e.date));
        if (firstValid) {
          const [y, m, d] = firstValid.date.split('-').map(Number);
          setCurrentDate(new Date(y, m - 1, d));
        }
      }
      setHasAutoFocusedMonth(true);
    }
  }, [allEvents, currentMonthPrefix, hasAutoFocusedMonth]);

  // Agenda Event management handlers
  const handleOpenNewAgenda = (targetDate?: string) => {
    setEditingAgendaEvent(null);
    setAgendaModalInitialDate(targetDate || todayStr);
    setIsAgendaModalOpen(true);
  };

  const handleEditAgenda = (event: UserAgendaEvent) => {
    setEditingAgendaEvent(event);
    setAgendaModalInitialDate(event.date);
    setIsAgendaModalOpen(true);
  };

  const handleSaveAgenda = (
    eventData: Omit<UserAgendaEvent, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    if (existingId) {
      const updatedList = userAgendaEvents.map(e =>
        e.id === existingId ? { ...eventData, id: existingId, createdAt: e.createdAt } : e
      );
      setUserAgendaEvents(updatedList);
      saveUserAgendaEvents(updatedList);
      showNotification(`Compromiso "${eventData.title}" actualizado con éxito`, 'success');
    } else {
      const newEvent: UserAgendaEvent = {
        ...eventData,
        id: `agenda-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        createdAt: new Date().toISOString()
      };
      const updatedList = [newEvent, ...userAgendaEvents];
      setUserAgendaEvents(updatedList);
      saveUserAgendaEvents(updatedList);
      const alarmLabel = AGENDA_ALARM_OPTIONS.find(a => a.value === eventData.alarmSetting)?.label || 'Sin alarma';
      showNotification(
        `Compromiso "${eventData.title}" agendado con éxito (${alarmLabel})`,
        'success'
      );
    }
    setIsAgendaModalOpen(false);
    setEditingAgendaEvent(null);
  };

  const handleDeleteAgenda = (id: string) => {
    deleteAgendaEvent(id);
    setUserAgendaEvents(prev => prev.filter(e => e.id !== id));
    showNotification('Compromiso eliminado de la agenda', 'info');
    setIsAgendaModalOpen(false);
    setEditingAgendaEvent(null);
  };

  const handleToggleAgendaStatus = (id: string) => {
    const updated = userAgendaEvents.map(e => {
      if (e.id === id) {
        const nextStatus = e.status === 'REALIZADA' || e.status === 'COMPLETADA' ? 'PROGRAMADA' : 'REALIZADA';
        return { ...e, status: nextStatus as any };
      }
      return e;
    });
    setUserAgendaEvents(updated);
    saveUserAgendaEvents(updated);
    showNotification('Estado del compromiso actualizado en tu agenda', 'success');
  };

  const handleSelectEvent = (evt: UnifiedCalendarEvent) => {
    if (evt.isPersonal && evt.userAgendaEvent) {
      handleEditAgenda(evt.userAgendaEvent);
    } else {
      setSelectedRecordForDetail({
        id: evt.id,
        title: evt.title,
        module: evt.categoryLabel,
        originCode: evt.originCode || 'CAL-SST',
        dueDate: evt.date,
        priority: evt.priority || 'MEDIA',
        status: evt.status,
        responsible: evt.participants || userName,
        description: evt.description || `Compromiso oficial: ${evt.title}. Horario: ${evt.startTime || '08:00'} - ${evt.endTime || '10:00'}. Ubicación: ${evt.location || 'Sede Principal'}.`,
        targetTab: evt.targetTab,
        targetSubTab: evt.targetSubTab
      });
    }
  };

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: allEvents.length,
      CITA_MEDICA: 0,
      REUNION: 0,
      PERMISO: 0,
      VISITA: 0,
      RECORDATORIO: 0,
      CAPACITACION: 0,
      INSPECCION: 0,
      PLAN_ANUAL: 0
    };

    allEvents.forEach(e => {
      if (counts[e.category] !== undefined) {
        counts[e.category]++;
      }
    });

    return counts;
  }, [allEvents]);

  return (
    <div className="space-y-5 animate-in fade-in duration-300 pb-12">
      {/* ---------------------------------------------------------------- */}
      {/* 1. Header estilo Google Calendar / Outlook                       */}
      {/* ---------------------------------------------------------------- */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Branding & Date navigator */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0 shadow-xs">
            <CalendarIcon className="w-6 h-6 stroke-[2.2]" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Cronograma y Agenda de Actividades del SG-SST
              </h1>
              <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                Programación y Seguimiento
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Citas médicas, reuniones, comités, capacitaciones, inspecciones y actividades del Plan Anual de Trabajo.
            </p>
          </div>

          {/* Quick Date Switcher */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 p-1 rounded-xl">
            <button
              onClick={handleGoToday}
              className="px-3 py-1 rounded-lg text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-white transition-all shadow-2xs cursor-pointer"
            >
              Hoy
            </button>
            <button
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white transition-all cursor-pointer"
              title="Mes anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white transition-all cursor-pointer"
              title="Mes siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="text-xs sm:text-sm font-extrabold text-slate-800 px-2">
              {MONTH_NAMES[month]} {year}
            </span>
          </div>
        </div>

        {/* Right: Search, Sound Toggle, View Mode Switcher & + Agendar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              const next = !calSoundEnabled;
              setReminderSoundEnabled(next);
              setCalSoundEnabled(next);
              if (next) playGentleReminderChime(true);
            }}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              calSoundEnabled
                ? 'bg-teal-50 border-teal-200 text-teal-800 hover:bg-teal-100'
                : 'bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100'
            }`}
            title={calSoundEnabled ? 'Tono de recordatorio activado (clic para silenciar)' : 'Tono silenciado (clic para activar y probar)'}
          >
            {calSoundEnabled ? <Volume2 className="w-3.5 h-3.5 text-teal-700" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{calSoundEnabled ? 'Tono' : 'Silencio'}</span>
          </button>
          {/* Search box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Buscar compromiso..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-medium w-40 sm:w-48 focus:bg-white focus:outline-none focus:border-teal-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* View Mode Toggle: Mes, Semana, Agenda */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl text-xs font-bold border border-slate-200/80">
            <button
              onClick={() => setViewMode('MONTH')}
              className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'MONTH'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span>Mes</span>
            </button>
            <button
              onClick={() => setViewMode('WEEK')}
              className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'WEEK'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarRange className="w-3.5 h-3.5" />
              <span>Semana</span>
            </button>
            <button
              onClick={() => setViewMode('AGENDA')}
              className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'AGENDA'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Agenda</span>
            </button>
          </div>

          {/* CTA: + Agendar compromiso */}
          <button
            onClick={() => handleOpenNewAgenda()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0094b6] hover:bg-[#00819e] text-white text-xs font-bold shadow-xs hover:shadow transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>+ Agendar compromiso</span>
          </button>
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* 2. Banner de Alarmas / Avisos de Gestión                          */}
      {/* ---------------------------------------------------------------- */}
      {activeAlarmsList.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4 animate-bounce" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-amber-900 flex items-center gap-2">
                <span>Alarmas y recordatorios activos ({activeAlarmsList.length})</span>
                <span className="text-[10px] bg-amber-200/70 text-amber-950 font-bold px-2 py-0.2 rounded-full">
                  Notificaciones habilitadas
                </span>
              </h4>
              <p className="text-[11px] text-amber-800/90">
                Tus compromisos con aviso anticipado te alertarán antes de la hora fijada.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <button
              onClick={() => {
                window.dispatchEvent(new CustomEvent('agae-trigger-calendar-alert'));
                showNotification('🔔 Ventana flotante de alerta a 15 min activada', 'info');
              }}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 animate-pulse" />
              <span>Probar Alerta (15m)</span>
            </button>
          </div>
        </div>
      )}

      {/* Discreto Banner de Revisiones Gerenciales Pendientes (si existen) */}
      {pendingApprovalsCount > 0 && (
        <div className="p-3 rounded-2xl bg-sky-50/80 border border-sky-200 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-sky-900 font-medium">
            <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" />
            <span>
              Tienes <strong className="font-bold">{pendingApprovalsCount} revisiones gerenciales</strong> pendientes de firma en el sistema.
            </span>
          </div>
          <button
            onClick={() => setActiveTab('sst')}
            className="text-sky-700 hover:text-sky-900 font-bold underline flex items-center gap-1 shrink-0"
          >
            <span>Ver en SG-SST</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* 3. Layout Principal: Panel Lateral (3 cols) + Calendario (9 cols) */}
      {/* ---------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ============================================================== */}
        {/* 3.1 SIDEBAR LATERAL (Filtros, Mini Calendario, Hoy)             */}
        {/* ============================================================== */}
        <div className="lg:col-span-4 xl:col-span-3 space-y-4">
          {/* Mini Calendario de Navegación Rápida */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-800">
                {MONTH_NAMES[month]} {year}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={handlePrevMonth}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={handleNextMonth}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Días de la semana abreviados */}
            <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400">
              {WEEKDAY_SHORT.map((w, idx) => (
                <span key={idx}>{w}</span>
              ))}
            </div>

            {/* Días mini matrix */}
            <div className="grid grid-cols-7 gap-1 text-center text-xs">
              {calendarGrid.map((cell, idx) => {
                const isSelected = selectedDayFocus === cell.dateString;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setSelectedDayFocus(null);
                      } else {
                        setSelectedDayFocus(cell.dateString);
                      }
                    }}
                    className={`relative h-7 w-7 mx-auto rounded-full flex items-center justify-center text-[11px] font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-teal-700 text-white font-bold shadow-xs ring-2 ring-teal-300'
                        : cell.isToday
                        ? 'bg-[#0094b6] text-white font-bold shadow-2xs'
                        : cell.isCurrentMonth
                        ? 'text-slate-700 hover:bg-slate-100'
                        : 'text-slate-300 hover:text-slate-500'
                    }`}
                  >
                    <span>{cell.dayNumber}</span>
                    {cell.events.length > 0 && !cell.isToday && !isSelected && (
                      <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-teal-600" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedDayFocus && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="font-bold text-teal-800">
                  Filtro activo: {selectedDayFocus}
                </span>
                <button
                  onClick={() => setSelectedDayFocus(null)}
                  className="text-slate-400 hover:text-slate-700 underline font-semibold cursor-pointer"
                >
                  Ver todo el mes
                </button>
              </div>
            )}
          </div>

          {/* Categorías y Filtros Tipo Outlook */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-black text-slate-800 flex items-center gap-1.5 uppercase tracking-wider">
                <Filter className="w-3.5 h-3.5 text-teal-600" />
                <span>Mis Calendarios</span>
              </h3>
              <button
                onClick={() => {
                  setSelectedCategories({
                    ALL: true,
                    CITA_MEDICA: true,
                    REUNION: true,
                    PERMISO: true,
                    VISITA: true,
                    RECORDATORIO: true,
                    CAPACITACION: true,
                    INSPECCION: true,
                    PLAN_ANUAL: true
                  });
                  setSelectedDayFocus(null);
                  setSearchQuery('');
                }}
                className="text-[10px] font-bold text-teal-600 hover:underline cursor-pointer"
              >
                Restablecer
              </button>
            </div>

            <div className="space-y-1.5 text-xs">
              {[
                { key: 'ALL', label: 'Todos los compromisos', color: 'bg-slate-700', count: categoryCounts.ALL },
                { key: 'CITA_MEDICA', label: 'Citas médicas', color: 'bg-rose-500', count: categoryCounts.CITA_MEDICA },
                { key: 'REUNION', label: 'Reuniones y comités', color: 'bg-indigo-500', count: categoryCounts.REUNION },
                { key: 'PERMISO', label: 'Permisos de trabajo', color: 'bg-amber-500', count: categoryCounts.PERMISO },
                { key: 'VISITA', label: 'Visitas técnicas', color: 'bg-sky-500', count: categoryCounts.VISITA },
                { key: 'RECORDATORIO', label: 'Recordatorios', color: 'bg-purple-500', count: categoryCounts.RECORDATORIO },
                { key: 'CAPACITACION', label: 'Capacitaciones SG-SST', color: 'bg-emerald-500', count: categoryCounts.CAPACITACION },
                { key: 'INSPECCION', label: 'Inspecciones', color: 'bg-teal-600', count: categoryCounts.INSPECCION },
                { key: 'PLAN_ANUAL', label: 'Plan Anual de Trabajo', color: 'bg-orange-500', count: categoryCounts.PLAN_ANUAL }
              ].map(cat => {
                const isChecked = cat.key === 'ALL' ? selectedCategories.ALL : (selectedCategories.ALL || !!selectedCategories[cat.key]);
                return (
                  <label
                    key={cat.key}
                    className={`flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors ${
                      cat.count > 0 ? 'bg-teal-50/30' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          if (cat.key === 'ALL') {
                            setSelectedCategories({
                              ALL: true,
                              CITA_MEDICA: true,
                              REUNION: true,
                              PERMISO: true,
                              VISITA: true,
                              RECORDATORIO: true,
                              CAPACITACION: true,
                              INSPECCION: true,
                              PLAN_ANUAL: true
                            });
                          } else {
                            // Si estaba en ALL, filtrar específicamente esta categoría o alternarla
                            if (selectedCategories.ALL) {
                              setSelectedCategories({
                                ALL: false,
                                CITA_MEDICA: cat.key === 'CITA_MEDICA',
                                REUNION: cat.key === 'REUNION',
                                PERMISO: cat.key === 'PERMISO',
                                VISITA: cat.key === 'VISITA',
                                RECORDATORIO: cat.key === 'RECORDATORIO',
                                CAPACITACION: cat.key === 'CAPACITACION',
                                INSPECCION: cat.key === 'INSPECCION',
                                PLAN_ANUAL: cat.key === 'PLAN_ANUAL'
                              });
                            } else {
                              setSelectedCategories(prev => ({
                                ...prev,
                                ALL: false,
                                [cat.key]: !prev[cat.key]
                              }));
                            }
                            // Si la categoría tiene actividades en otro mes, saltar automáticamente a ese mes
                            const catEvt = allEvents.find(e => e.category === cat.key && /^\d{4}-\d{2}-\d{2}$/.test(e.date));
                            if (catEvt && !catEvt.date.startsWith(currentMonthPrefix)) {
                              const [y, m, d] = catEvt.date.split('-').map(Number);
                              setCurrentDate(new Date(y, m - 1, d));
                              setSelectedDayFocus(null);
                            }
                          }
                        }}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                      />
                      <span className={`w-2.5 h-2.5 rounded-full ${cat.color} shrink-0`} />
                      <span className="font-semibold text-slate-700">{cat.label}</span>
                    </div>
                    <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full ${
                      cat.count > 0 ? 'bg-teal-100 text-teal-800' : 'text-slate-400'
                    }`}>
                      {cat.count}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* 3.2 ESPACIO PRINCIPAL DEL CALENDARIO Y PENDIENTES DEBAJO       */}
        {/* ============================================================== */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5">
          {/* ------------------------------------------------------------ */}
          {/* VISTA 1: MES (Matriz Completa de Lunes a Domingo)            */}
          {/* ------------------------------------------------------------ */}
          {viewMode === 'MONTH' && (
            <div className="space-y-3">
              {/* Aviso inteligente si el mes en pantalla no tiene actividades pero sí hay programadas en otro mes */}
              {currentMonthEventsCount === 0 && filteredEvents.length > 0 && (
                <div className="p-3 rounded-xl bg-teal-50/90 border border-teal-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-teal-900">
                    <CalendarIcon className="w-4 h-4 text-teal-700 shrink-0" />
                    <span>
                      No hay actividades en <strong>{MONTH_NAMES[month]} {year}</strong>, pero tienes{' '}
                      <strong>{filteredEvents.length} actividad(es) programada(s)</strong> (ej.{' '}
                      <span className="font-bold">{filteredEvents[0].title}</span> el{' '}
                      <span className="font-mono font-bold">{filteredEvents[0].date}</span>).
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const target = filteredEvents[0];
                      if (target && /^\d{4}-\d{2}-\d{2}$/.test(target.date)) {
                        const [y, m, d] = target.date.split('-').map(Number);
                        setCurrentDate(new Date(y, m - 1, d));
                        setSelectedDayFocus(null);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-bold text-[11px] shrink-0 cursor-pointer shadow-2xs"
                  >
                    Ir al mes programado →
                  </button>
                </div>
              )}

              {/* Encabezado de Días de la semana */}
              <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs text-slate-500 pb-1 border-b border-slate-100">
                {WEEKDAY_NAMES.map((w, idx) => (
                  <div key={idx} className="py-1">
                    <span className="hidden sm:inline">{w}</span>
                    <span className="sm:hidden">{WEEKDAY_SHORT[idx]}</span>
                  </div>
                ))}
              </div>

              {/* Cuadrícula Mensual */}
              <div className="grid grid-cols-7 gap-1 sm:gap-1.5 auto-rows-fr">
                {calendarGrid.map((cell, idx) => {
                  const isSelected = selectedDayFocus === cell.dateString;
                  return (
                    <div
                      key={idx}
                      className={`min-h-[95px] sm:min-h-[110px] p-1.5 rounded-xl border transition-all flex flex-col justify-between group ${
                        isSelected
                          ? 'border-teal-500 bg-teal-50/30 ring-2 ring-teal-200'
                          : cell.isCurrentMonth
                          ? 'border-slate-100 bg-white hover:border-slate-300 hover:shadow-2xs'
                          : 'border-slate-100/60 bg-slate-50/60 opacity-60'
                      }`}
                    >
                      {/* Top cell header: Day number and quick + button */}
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                            cell.isToday
                              ? 'bg-[#0094b6] text-white shadow-2xs'
                              : cell.isCurrentMonth
                              ? 'text-slate-800'
                              : 'text-slate-400'
                          }`}
                        >
                          {cell.dayNumber}
                        </span>

                        <button
                          onClick={() => handleOpenNewAgenda(cell.dateString)}
                          className="opacity-0 group-hover:opacity-100 w-5 h-5 rounded-md bg-teal-50 hover:bg-teal-100 text-teal-700 flex items-center justify-center transition-all cursor-pointer"
                          title={`+ Agendar para ${cell.dateString}`}
                        >
                          <Plus className="w-3 h-3 stroke-[3]" />
                        </button>
                      </div>

                      {/* Event chips */}
                      <div className="space-y-1 flex-1 overflow-y-auto max-h-[75px] pr-0.5">
                        {cell.events.slice(0, 3).map(evt => {
                          const isDone = evt.status === 'REALIZADA';
                          return (
                            <div
                              key={evt.id}
                              onClick={e => {
                                e.stopPropagation();
                                handleSelectEvent(evt);
                              }}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold truncate transition-all cursor-pointer flex items-center gap-1 ${
                                isDone ? 'line-through opacity-60 bg-slate-100 text-slate-500' : evt.colorClass.pill
                              }`}
                              title={`${evt.startTime || '08:00'} - ${evt.title} (${evt.categoryLabel})`}
                            >
                              <span className="font-mono text-[9px] shrink-0 font-bold">
                                {evt.startTime || '08:00'}
                              </span>
                              <span className="truncate">{evt.title}</span>
                            </div>
                          );
                        })}

                        {cell.events.length > 3 && (
                          <button
                            onClick={() => setSelectedDayFocus(cell.dateString)}
                            className="text-[9px] font-bold text-teal-700 hover:underline block text-center w-full"
                          >
                            +{cell.events.length - 3} más
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* VISTA 2: SEMANA (7 Columnas Diarias)                          */}
          {/* ------------------------------------------------------------ */}
          {viewMode === 'WEEK' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
                {currentWeekDays.map((wDay, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl border p-2.5 flex flex-col justify-between min-h-[360px] ${
                      wDay.isToday
                        ? 'bg-teal-50/40 border-teal-300 shadow-2xs'
                        : 'bg-white border-slate-200/90'
                    }`}
                  >
                    <div>
                      {/* Day Header */}
                      <div className="border-b border-slate-100 pb-2 mb-2 flex items-center justify-between">
                        <div>
                          <span className="text-[11px] font-bold text-slate-500 block uppercase">
                            {wDay.name.slice(0, 3)}
                          </span>
                          <span className={`text-base font-black ${wDay.isToday ? 'text-teal-700' : 'text-slate-800'}`}>
                            {wDay.dayNumber}
                          </span>
                        </div>

                        <button
                          onClick={() => handleOpenNewAgenda(wDay.dateString)}
                          className="p-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-bold"
                          title="Agendar en este día"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Day Events Stack */}
                      <div className="space-y-2">
                        {wDay.events.length === 0 ? (
                          <p className="text-[11px] text-slate-300 italic text-center py-6">
                            Sin compromisos
                          </p>
                        ) : (
                          wDay.events.map(evt => (
                            <div
                              key={evt.id}
                              onClick={() => handleSelectEvent(evt)}
                              className={`p-2 rounded-xl border text-xs cursor-pointer hover:shadow-xs transition-all ${evt.colorClass.pill}`}
                            >
                              <div className="flex items-center justify-between text-[10px] font-bold">
                                <span>{evt.startTime || '08:00'}</span>
                                <span className={`w-1.5 h-1.5 rounded-full ${evt.colorClass.dot}`} />
                              </div>
                              <h5 className="font-bold text-[11px] mt-0.5 truncate">{evt.title}</h5>
                              {evt.location && (
                                <p className="text-[10px] text-slate-500 truncate mt-0.5">
                                  {evt.location}
                                </p>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------ */}
          {/* VISTA 3: AGENDA (Lista Cronológica de Actividades)           */}
          {/* ------------------------------------------------------------ */}
          {viewMode === 'AGENDA' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-600">
                  Mostrando {filteredEvents.length} compromisos ordenados por fecha
                </span>
                {selectedDayFocus && (
                  <button
                    onClick={() => setSelectedDayFocus(null)}
                    className="text-xs font-bold text-teal-600 hover:underline"
                  >
                    Quitar filtro de día ({selectedDayFocus})
                  </button>
                )}
              </div>

              {filteredEvents.length === 0 ? (
                <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50 space-y-2">
                  <CalendarIcon className="w-8 h-8 text-slate-300 mx-auto" />
                  <h4 className="text-xs font-bold text-slate-700">No hay compromisos con los filtros seleccionados</h4>
                  <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                    Puedes programar citas médicas, reuniones o permisos para mantener toda tu agenda al día con alarmas.
                  </p>
                  <button
                    onClick={() => handleOpenNewAgenda()}
                    className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 text-white font-bold text-xs shadow-xs hover:bg-teal-700 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Agendar compromiso</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredEvents.map(evt => {
                    const isDone = evt.status === 'REALIZADA';
                    const isPersonal = evt.isPersonal;
                    const uae = evt.userAgendaEvent;

                    return (
                      <div
                        key={evt.id}
                        className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                          isDone
                            ? 'bg-slate-50/70 border-slate-200 opacity-75'
                            : 'bg-white border-slate-200/90 hover:border-teal-300 hover:shadow-xs'
                        }`}
                      >
                        <div>
                          {/* Top Badges */}
                          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                                {evt.date} • {evt.startTime || '08:00'} - {evt.endTime || '10:00'}
                              </span>

                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${evt.colorClass.pill}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${evt.colorClass.dot}`} />
                                <span>{evt.categoryLabel}</span>
                              </span>
                            </div>

                            {evt.alarmSetting && evt.alarmSetting !== 'NONE' && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                                <Bell className="w-2.5 h-2.5 text-amber-600" />
                                <span>Alarma</span>
                              </span>
                            )}
                          </div>

                          {/* Title */}
                          <h4 className={`text-xs font-bold ${isDone ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                            {evt.title}
                          </h4>

                          {/* Details */}
                          <div className="space-y-1 mt-2 text-[11px] text-slate-600">
                            {evt.location && (
                              <p className="flex items-center gap-1.5 text-slate-500">
                                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                <span>{evt.location}</span>
                              </p>
                            )}
                            {evt.participants && (
                              <p className="flex items-center gap-1.5 text-slate-500">
                                <Users className="w-3 h-3 text-slate-400 shrink-0" />
                                <span>{evt.participants}</span>
                              </p>
                            )}
                            {evt.description && (
                              <p className="text-[10px] text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100 line-clamp-2">
                                {evt.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Actions row */}
                        <div className="pt-2.5 mt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                          {isPersonal && uae ? (
                            <>
                              <button
                                onClick={() => handleToggleAgendaStatus(uae.id)}
                                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center gap-1 transition-colors cursor-pointer ${
                                  isDone
                                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                                }`}
                              >
                                <Check className="w-3 h-3" />
                                <span>{isDone ? 'Reabrir' : 'Marcar realizada'}</span>
                              </button>

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleEditAgenda(uae)}
                                  className="p-1.5 rounded-lg text-slate-600 hover:text-teal-700 hover:bg-slate-100 cursor-pointer"
                                  title="Editar actividad"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteAgenda(uae.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                  title="Eliminar actividad"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => handleSelectEvent(evt)}
                                className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-[11px] border border-teal-200 cursor-pointer"
                              >
                                Ver detalle
                              </button>

                              {evt.targetTab && (
                                <button
                                  onClick={() => {
                                    if (evt.targetTab === 'sst' && evt.targetSubTab) {
                                      setSstTargetSubTab(evt.targetSubTab);
                                    }
                                    setActiveTab(evt.targetTab as any);
                                  }}
                                  className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
                                >
                                  <span>Ir al módulo</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tabla / Paneles de Hoy en mi agenda y Próximos compromisos debajo del calendario */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Hoy en mi agenda */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-teal-600" />
                <span>Hoy en mi agenda ({todayEvents.length})</span>
              </h3>
              <button
                onClick={() => handleOpenNewAgenda(todayStr)}
                className="text-[11px] font-bold text-teal-600 hover:underline cursor-pointer"
              >
                + Agendar
              </button>
            </div>

            {todayEvents.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-2 text-center">
                Sin actividades programadas para hoy.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {todayEvents.map(evt => (
                  <div
                    key={evt.id}
                    onClick={() => handleSelectEvent(evt)}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer hover:shadow-xs ${evt.colorClass.pill}`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold">
                      <span>{evt.startTime || '08:00'} - {evt.endTime || '10:00'}</span>
                      <span className="uppercase text-[9px]">{evt.categoryLabel}</span>
                    </div>
                    <p className="text-xs font-bold mt-0.5 truncate">{evt.title}</p>
                    {evt.location && (
                      <p className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1 truncate">
                        <MapPin className="w-2.5 h-2.5 shrink-0" />
                        <span>{evt.location}</span>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Próximos compromisos programados */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 space-y-3">
            <h3 className="text-xs font-black text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <CalendarIcon className="w-3.5 h-3.5 text-teal-600" />
              <span>Próximos compromisos ({allEvents.filter(e => e.status !== 'REALIZADA' && e.status !== 'CANCELADA').length})</span>
            </h3>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {(next7DaysEvents.length > 0 ? next7DaysEvents : allEvents.filter(e => e.status !== 'REALIZADA' && e.status !== 'CANCELADA').slice(0, 8)).map(evt => (
                <div
                  key={evt.id}
                  onClick={() => {
                    if (/^\d{4}-\d{2}-\d{2}$/.test(evt.date)) {
                      const [y, m, d] = evt.date.split('-').map(Number);
                      setCurrentDate(new Date(y, m - 1, d));
                    }
                    handleSelectEvent(evt);
                  }}
                  className="p-2 rounded-xl bg-slate-50 hover:bg-teal-50/50 border border-slate-100 hover:border-teal-200 transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-mono font-bold text-slate-600">{evt.date} • {evt.startTime || '09:00'}</span>
                    <span className={`w-2 h-2 rounded-full ${evt.colorClass.dot}`} />
                  </div>
                  <h4 className="text-xs font-bold text-slate-800 truncate mt-0.5">{evt.title}</h4>
                  <span className="text-[10px] text-teal-700 font-semibold">{evt.categoryLabel}</span>
                </div>
              ))}
              {allEvents.filter(e => e.status !== 'REALIZADA' && e.status !== 'CANCELADA').length === 0 && (
                <p className="text-xs text-slate-400 italic py-2 text-center">
                  No hay actividades pendientes.
                </p>
              )}
            </div>
          </div>
        </div>
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* 4. Modales Operativos: Agenda & Detalle                            */}
      {/* ---------------------------------------------------------------- */}
      {/* Modal: Agenda Personal y Alarmas de Vencimiento */}
      <UserAgendaModal
        isOpen={isAgendaModalOpen}
        onClose={() => {
          setIsAgendaModalOpen(false);
          setEditingAgendaEvent(null);
        }}
        onSaveEvent={handleSaveAgenda}
        onDeleteEvent={handleDeleteAgenda}
        initialDate={agendaModalInitialDate}
        existingEvent={editingAgendaEvent}
        defaultResponsibleName={userName}
      />

      {/* Modal: Detalle de Registro de Sistema */}
      <ActivityDetailModal
        isOpen={!!selectedRecordForDetail}
        onClose={() => setSelectedRecordForDetail(null)}
        record={selectedRecordForDetail}
        onNavigateToOrigin={(tab, subTab) => {
          if (tab === 'sst' && subTab) {
            setSstTargetSubTab(subTab);
          }
          setActiveTab(tab);
        }}
      />
    </div>
  );
};

export default MyManagementModule;
