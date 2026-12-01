// src/types/user-agenda.ts
// Arquitectura de Agenda Personal, Compromisos y Alarmas de Vencimiento
// AGAE SOLUTIONS

export type UserAgendaEventType =
  | 'CITA_MEDICA'
  | 'REUNION'
  | 'PERMISO'
  | 'VISITA'
  | 'RECORDATORIO'
  | 'OTRO';

export type UserAgendaAlarmSetting =
  | 'NONE'
  | 'ON_TIME'
  | '15_MIN'
  | '1_HOUR'
  | '1_DAY'
  | '2_DAYS';

export type UserAgendaPriority = 'CRITICA' | 'ALTA' | 'MEDIA' | 'BAJA';

export type UserAgendaStatus = 'PROGRAMADA' | 'EN_CURSO' | 'REALIZADA' | 'COMPLETADA' | 'CANCELADA';

export interface UserAgendaEvent {
  id: string;
  title: string;
  eventType: UserAgendaEventType;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime?: string; // HH:MM
  location?: string;
  responsibleName: string;
  participants?: string;
  description?: string;
  priority: UserAgendaPriority;
  status: UserAgendaStatus;
  alarmSetting: UserAgendaAlarmSetting;
  alarmDismissed?: boolean;
  linkedModule?: string; // 'SST' | 'PESV' | 'PERSONAL' | 'GENERAL' | 'INSPECCIONES' | 'PAT' | 'CAPACITACION'
  linkedId?: string;
  createdAt: string;
  updatedAt?: string;
}

export const AGENDA_EVENT_TYPES_CONFIG: Record<
  UserAgendaEventType,
  {
    label: string;
    shortLabel: string;
    color: string;
    badgeClass: string;
    borderClass: string;
    dotClass: string;
    defaultDurationMinutes: number;
    description: string;
  }
> = {
  CITA_MEDICA: {
    label: 'Cita médica / Control de salud',
    shortLabel: 'Cita médica',
    color: '#f43f5e',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    borderClass: 'border-l-rose-500',
    dotClass: 'bg-rose-500',
    defaultDurationMinutes: 60,
    description: 'Exámenes médicos, controles EPS/ARL, citas con especialistas o salud ocupacional.'
  },
  REUNION: {
    label: 'Reunión / Comité institucional',
    shortLabel: 'Reunión',
    color: '#8b5cf6',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    borderClass: 'border-l-purple-500',
    dotClass: 'bg-purple-500',
    defaultDurationMinutes: 60,
    description: 'Sesión de COPASST, CCL, comité directivo, revisión con clientes o proveedores.'
  },
  PERMISO: {
    label: 'Permiso laboral / Ausencia justificada',
    shortLabel: 'Permiso',
    color: '#f59e0b',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    borderClass: 'border-l-amber-500',
    dotClass: 'bg-amber-500',
    defaultDurationMinutes: 240,
    description: 'Diligencias personales, compensatorios, calamidades, trámites o permisos aprobados.'
  },
  VISITA: {
    label: 'Visita técnica / Auditoría en campo',
    shortLabel: 'Visita',
    color: '#0284c7',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    borderClass: 'border-l-sky-500',
    dotClass: 'bg-sky-500',
    defaultDurationMinutes: 120,
    description: 'Inspección en sedes operativas, bodegas, auditoría de campo o acompañamiento ARL.'
  },
  RECORDATORIO: {
    label: 'Recordatorio / Tarea personal',
    shortLabel: 'Recordatorio',
    color: '#10b981',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    borderClass: 'border-l-emerald-500',
    dotClass: 'bg-emerald-500',
    defaultDurationMinutes: 30,
    description: 'Fechas límite de informes, pagos, renovaciones de licencias o tareas prioritarias.'
  },
  OTRO: {
    label: 'Otro compromiso / Evento',
    shortLabel: 'Otro',
    color: '#64748b',
    badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
    borderClass: 'border-l-slate-400',
    dotClass: 'bg-slate-400',
    defaultDurationMinutes: 60,
    description: 'Cualquier otra actividad o compromiso no clasificado anteriormente.'
  }
};

export const AGENDA_ALARM_OPTIONS: Array<{
  value: UserAgendaAlarmSetting;
  label: string;
  minutesBefore: number;
}> = [
  { value: 'NONE', label: 'Sin alarma', minutesBefore: 0 },
  { value: 'ON_TIME', label: 'Al momento del evento', minutesBefore: 0 },
  { value: '15_MIN', label: '15 minutos antes', minutesBefore: 15 },
  { value: '1_HOUR', label: '1 hora antes', minutesBefore: 60 },
  { value: '1_DAY', label: '1 día antes (víspera)', minutesBefore: 1440 },
  { value: '2_DAYS', label: '2 días antes', minutesBefore: 2880 }
];
