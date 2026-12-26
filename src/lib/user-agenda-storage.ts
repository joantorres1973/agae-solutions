// src/lib/user-agenda-storage.ts
// Gestión centralizada de Agenda Personal, Compromisos y Notificaciones de Tareas
// AGAE SOLUTIONS

import { UserAgendaEvent } from '@/types/user-agenda';
import { Task, AcpmAction } from '@/types';
import { INITIAL_USER_AGENDA_EVENTS } from './user-agenda-mock';
import { resolveCurrentTenantId } from './qr-reports-storage';

export const AGENDA_STORAGE_KEY = 'agae_user_personal_agenda_v1';
export const ALARM_DISMISSED_KEY = 'agae_agenda_alarms_dismissed_v1';
export const ALARM_SNOOZED_KEY = 'agae_agenda_alarms_snoozed_v1';

function getTenantAgendaKey(): string {
  if (typeof window === 'undefined') return AGENDA_STORAGE_KEY;
  try {
    const tid = resolveCurrentTenantId();
    return tid && tid !== 'default' ? `${AGENDA_STORAGE_KEY}_${tid}` : AGENDA_STORAGE_KEY;
  } catch {
    return AGENDA_STORAGE_KEY;
  }
}

export function getUserAgendaEvents(): UserAgendaEvent[] {
  if (typeof window === 'undefined') return INITIAL_USER_AGENDA_EVENTS;
  try {
    const isCleanEnv = localStorage.getItem('agae_is_clean_client_env') !== 'false';
    const key = getTenantAgendaKey();
    const raw = localStorage.getItem(key);
    if (!raw) {
      if (isCleanEnv) {
        localStorage.setItem(key, JSON.stringify([]));
        return [];
      }
      localStorage.setItem(key, JSON.stringify(INITIAL_USER_AGENDA_EVENTS));
      return INITIAL_USER_AGENDA_EVENTS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      if (isCleanEnv) {
        const isMockEvent = (evt: UserAgendaEvent) =>
          evt.id?.startsWith('evt-mock-') ||
          evt.id?.startsWith('evt-00') ||
          evt.id?.startsWith('evt-med-') ||
          evt.id?.startsWith('evt-reu-') ||
          evt.id?.startsWith('evt-per-') ||
          evt.id?.startsWith('evt-vis-') ||
          evt.id?.startsWith('evt-rec-') ||
          evt.responsibleName?.includes('Marcela Rincón');
        const cleanOnly = parsed.filter(evt => !isMockEvent(evt));
        if (cleanOnly.length !== parsed.length) {
          localStorage.setItem(key, JSON.stringify(cleanOnly));
        }
        return cleanOnly;
      }
      return parsed;
    }
    return isCleanEnv ? [] : INITIAL_USER_AGENDA_EVENTS;
  } catch (e) {
    console.error('Error leyendo agenda de localStorage:', e);
    return [];
  }
}

export function saveUserAgendaEvents(events: UserAgendaEvent[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getTenantAgendaKey(), JSON.stringify(events));
    window.dispatchEvent(new CustomEvent('agae-agenda-events-updated', { detail: events }));
  } catch (e) {
    console.error('Error guardando agenda en localStorage:', e);
  }
}

export function saveSingleAgendaEvent(event: UserAgendaEvent): void {
  const current = getUserAgendaEvents();
  const exists = current.some(e => e.id === event.id);
  const updated = exists
    ? current.map(e => e.id === event.id ? event : e)
    : [event, ...current];
  saveUserAgendaEvents(updated);
}

export function deleteAgendaEvent(id: string): void {
  const current = getUserAgendaEvents();
  const filtered = current.filter(e => e.id !== id);
  saveUserAgendaEvents(filtered);
}

// Control de alarmas descartadas y pospuestas
export function getDismissedAlarms(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem(ALARM_DISMISSED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function dismissAlarm(eventId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const dismissed = getDismissedAlarms();
    if (!dismissed.includes(eventId)) {
      sessionStorage.setItem(ALARM_DISMISSED_KEY, JSON.stringify([...dismissed, eventId]));
    }
    window.dispatchEvent(new CustomEvent('agae-alarm-dismissed', { detail: { eventId } }));
  } catch (e) {
    console.warn('Error descartando alarma:', e);
  }
}

export function snoozeAlarm(eventId: string, minutes: number = 5): void {
  if (typeof window === 'undefined') return;
  try {
    const snoozedUntil = Date.now() + minutes * 60 * 1000;
    const raw = sessionStorage.getItem(ALARM_SNOOZED_KEY);
    const map: Record<string, number> = raw ? JSON.parse(raw) : {};
    map[eventId] = snoozedUntil;
    sessionStorage.setItem(ALARM_SNOOZED_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent('agae-alarm-snoozed', { detail: { eventId, snoozedUntil } }));
  } catch (e) {
    console.warn('Error posponiendo alarma:', e);
  }
}

export function isAlarmSnoozedOrDismissed(eventId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const dismissed = getDismissedAlarms();
    if (dismissed.includes(eventId)) return true;

    const raw = sessionStorage.getItem(ALARM_SNOOZED_KEY);
    if (!raw) return false;
    const map: Record<string, number> = JSON.parse(raw);
    const snoozeTime = map[eventId];
    if (snoozeTime && Date.now() < snoozeTime) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

// Utilidad oficial para obtener fecha y hora exacta en huso horario de Colombia (America/Bogota, UTC-5)
export function getColombiaNow(): {
  dateStr: string;
  timeStr: string;
  minutesOfDay: number;
  year: number;
  month: number;
  day: number;
} {
  const now = new Date();
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(now);

    const getPart = (type: string) => parts.find(p => p.type === type)?.value || '00';
    const yearStr = getPart('year');
    const monthStr = getPart('month');
    const dayStr = getPart('day');
    let hourNum = parseInt(getPart('hour'), 10);
    if (hourNum === 24) hourNum = 0;
    const minNum = parseInt(getPart('minute'), 10);

    const dateStr = `${yearStr}-${monthStr}-${dayStr}`;
    const timeStr = `${String(hourNum).padStart(2, '0')}:${String(minNum).padStart(2, '0')}`;
    return {
      dateStr,
      timeStr,
      minutesOfDay: hourNum * 60 + minNum,
      year: parseInt(yearStr, 10),
      month: parseInt(monthStr, 10),
      day: parseInt(dayStr, 10)
    };
  } catch {
    // Fallback UTC-5 manual
    const colTime = new Date(now.getTime() - 5 * 60 * 60 * 1000);
    const y = colTime.getUTCFullYear();
    const m = colTime.getUTCMonth() + 1;
    const d = colTime.getUTCDate();
    const hh = colTime.getUTCHours();
    const mm = colTime.getUTCMinutes();
    return {
      dateStr: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      timeStr: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
      minutesOfDay: hh * 60 + mm,
      year: y,
      month: m,
      day: d
    };
  }
}

export function extractTimeFromText(text?: string): string | undefined {
  if (!text) return undefined;
  const matchParen = text.match(/\((\d{1,2}:\d{2})\)/);
  if (matchParen) {
    const [h, m] = matchParen[1].split(':');
    return `${h.padStart(2, '0')}:${m}`;
  }
  const matchAt = text.match(/(?:a las|hora)\s+(\d{1,2}:\d{2})/i);
  if (matchAt) {
    const [h, m] = matchAt[1].split(':');
    return `${h.padStart(2, '0')}:${m}`;
  }
  return undefined;
}

// Estructura unificada para la campanita de tareas y compromisos del día a día
export interface DailyPendingItem {
  id: string;
  source: 'AGENDA' | 'TASK' | 'ACPM' | 'INSPECCION';
  title: string;
  subtitle: string;
  badge: string;
  badgeColor: string; // tailwind classes
  timeOrDate: string;
  scheduledTime?: string;
  minutesUntil?: number;
  priority: 'CRITICA' | 'ALTA' | 'MEDIA' | 'BAJA';
  status: string;
  isToday: boolean;
  isOverdue: boolean;
  isImminent: boolean; // dentro de 15 minutos antes de la hora programada hoy en Colombia
  targetTab: string;
  targetSubTab?: string;
  targetCode?: string;
  targetId?: string;
  agendaEvent?: UserAgendaEvent;
}

export function calculateDailyPendingItems(
  agendaEvents: UserAgendaEvent[],
  tasks: Task[],
  acpmActions: AcpmAction[]
): {
  items: DailyPendingItem[];
  todayCount: number;
  overdueCount: number;
  totalPendingCount: number;
  isOnboardingOnly?: boolean;
} {
  const result: DailyPendingItem[] = [];
  const colNow = getColombiaNow();
  const todayStr = colNow.dateStr;
  const currentMinutesOfDay = colNow.minutesOfDay;

  // 1. Compromisos de Agenda
  agendaEvents.forEach(evt => {
    if (evt.status === 'REALIZADA' || evt.status === 'COMPLETADA' || evt.status === 'CANCELADA') {
      return;
    }

    const isToday = evt.date === todayStr;
    const isOverdue = evt.date < todayStr;

    // Calcular si está dentro de la ventana de recordatorio (15 min antes en hora colombiana)
    let isImminent = false;
    let minutesUntil: number | undefined = undefined;
    if (isToday && evt.startTime) {
      const [h, m] = evt.startTime.split(':').map(Number);
      if (!isNaN(h) && !isNaN(m)) {
        const eventMinutes = h * 60 + m;
        const diff = eventMinutes - currentMinutesOfDay;
        const threshold = evt.alarmSetting === '1_HOUR' ? 60 : 15;
        if (diff >= -5 && diff <= threshold) {
          isImminent = true;
          minutesUntil = Math.max(1, diff);
        }
      }
    }

    let badge = 'Compromiso';
    let badgeColor = 'bg-purple-50 text-purple-700 border-purple-200';
    if (evt.eventType === 'REUNION') {
      badge = 'Reunión';
      badgeColor = 'bg-purple-50 text-purple-700 border-purple-200';
    } else if (evt.eventType === 'CITA_MEDICA') {
      badge = 'Cita Médica';
      badgeColor = 'bg-rose-50 text-rose-700 border-rose-200';
    } else if (evt.eventType === 'VISITA') {
      badge = 'Visita Técnica';
      badgeColor = 'bg-sky-50 text-sky-700 border-sky-200';
    } else if (evt.eventType === 'RECORDATORIO') {
      badge = 'Recordatorio';
      badgeColor = 'bg-amber-50 text-amber-700 border-amber-200';
    }

    const isLinkedInspection = evt.linkedModule === 'INSPECCIONES' || (evt.title || '').toLowerCase().includes('inspección');

    result.push({
      id: `agenda-${evt.id}`,
      source: 'AGENDA',
      title: evt.title,
      subtitle: `${evt.location || 'Sede Principal'} • ${evt.responsibleName}`,
      badge,
      badgeColor,
      timeOrDate: isToday
        ? evt.startTime
          ? `Hoy • ${evt.startTime}`
          : 'Hoy'
        : evt.startTime
        ? `${evt.date} • ${evt.startTime}`
        : evt.date,
      scheduledTime: evt.startTime,
      minutesUntil,
      priority: evt.priority,
      status: evt.status,
      isToday,
      isOverdue,
      isImminent,
      targetTab: isLinkedInspection ? 'inspecciones' : 'tasks',
      targetSubTab: isLinkedInspection ? 'EXECUTE' : 'CALENDAR',
      targetCode: evt.date,
      targetId: evt.linkedId || evt.id,
      agendaEvent: evt
    });
  });

  // 2. Tareas Operativas del SG-SST (Task)
  tasks.forEach(t => {
    if (t.status === 'COMPLETADA') return;
    const isToday = t.dueDate === todayStr;
    const isOverdue = t.status === 'VENCIDA' || t.dueDate < todayStr;
    const schedTime = (t as any).scheduledTime || extractTimeFromText(t.title);

    let isImminent = false;
    let minutesUntil: number | undefined = undefined;
    if (isToday && schedTime) {
      const [h, m] = schedTime.split(':').map(Number);
      if (!isNaN(h) && !isNaN(m)) {
        const evtMinutes = h * 60 + m;
        const diff = evtMinutes - currentMinutesOfDay;
        if (diff >= -5 && diff <= 15) {
          isImminent = true;
          minutesUntil = Math.max(1, diff);
        }
      }
    }

    const isInspectionTask =
      t.type === 'INSPECCION' ||
      (t.title || '').toLowerCase().includes('inspección') ||
      (t.title || '').toLowerCase().includes('inspeccion');

    result.push({
      id: `task-${t.id}`,
      source: isInspectionTask ? 'INSPECCION' : 'TASK',
      title: t.title,
      subtitle: `${t.module} • ${t.siteName} • ${t.responsible}`,
      badge: t.type,
      badgeColor: isOverdue ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-teal-50 text-teal-700 border-teal-200',
      timeOrDate: isToday
        ? schedTime
          ? `Hoy • ${schedTime}`
          : 'Hoy'
        : schedTime
        ? `${t.dueDate} • ${schedTime}`
        : t.dueDate,
      scheduledTime: schedTime,
      minutesUntil,
      priority: t.priority,
      status: t.status,
      isToday,
      isOverdue,
      isImminent,
      targetTab: isInspectionTask ? 'inspecciones' : t.module === 'SST' ? 'sst' : 'tasks',
      targetSubTab: t.linkedSubTab || (isInspectionTask ? 'EXECUTE' : undefined),
      targetCode: t.linkedModuleCode || t.dueDate,
      targetId: t.linkedId || t.id
    });
  });

  // 3. Acciones Correctivas ACPM Activas
  acpmActions.forEach(a => {
    if (a.status === 'CERRADA') return;
    const isToday = a.dueDate === todayStr;
    const isOverdue = a.status === 'VENCIDA' || a.dueDate < todayStr;

    result.push({
      id: `acpm-${a.id}`,
      source: 'ACPM',
      title: `${a.code}: ${a.title}`,
      subtitle: `Responsable: ${a.responsibleName} • Req: ${a.associatedRequirement.slice(0, 45)}...`,
      badge: 'Acción ACPM',
      badgeColor: isOverdue ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200',
      timeOrDate: isToday ? 'Hoy' : a.dueDate,
      priority: a.priority,
      status: a.status,
      isToday,
      isOverdue,
      isImminent: false,
      targetTab: 'acpm',
      targetCode: a.code,
      targetId: a.id
    });
  });

  // Ordenar: primero inminentes, luego vencidas, luego hoy, luego prioridad
  result.sort((a, b) => {
    if (a.isImminent && !b.isImminent) return -1;
    if (!a.isImminent && b.isImminent) return 1;
    if (a.isOverdue && !b.isOverdue) return -1;
    if (!a.isOverdue && b.isOverdue) return 1;
    if (a.isToday && !b.isToday) return -1;
    if (!a.isToday && b.isToday) return 1;
    return a.timeOrDate.localeCompare(b.timeOrDate);
  });

  const todayCount = result.filter(r => r.isToday || r.isImminent).length;
  const overdueCount = result.filter(r => r.isOverdue).length;

  return {
    items: result,
    todayCount,
    overdueCount,
    totalPendingCount: result.length
  };
}

// Sintetizador de audio web para notificación sonora elegante
export function playNotificationChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    const now = ctx.currentTime;
    // Tono 1: C5 (523.25 Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now); // D5
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.18, now + 0.04);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.36);

    // Tono 2: A5 (880 Hz) para acorde alegre de alerta
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.12);
    gain2.gain.setValueAtTime(0, now + 0.12);
    gain2.gain.linearRampToValueAtTime(0.2, now + 0.16);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.62);
  } catch (err) {
    // Silently ignore if blocked by browser autoplay policy
    console.debug('Audio chime no reproducido:', err);
  }
}
