// src/components/tasks/MyManagementCalendar.tsx
// Componente interactivo de calendario mensual y agenda personal
// AGAE SOLUTIONS

'use client';

import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  ChevronDown,
  Plus,
  Bell,
  HeartPulse,
  Users,
  Briefcase
} from 'lucide-react';
import { UserAgendaEventType, UserAgendaAlarmSetting, UserAgendaEvent } from '@/types/user-agenda';

export interface CalendarEventItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string;
  location?: string;
  category:
    | 'INSPECCION'
    | 'ACPM'
    | 'CAPACITACION'
    | 'AUDITORIA'
    | 'PLAN_ANUAL'
    | 'DOCUMENTO'
    | 'CITA_MEDICA'
    | 'REUNION'
    | 'PERMISO'
    | 'VISITA'
    | 'RECORDATORIO'
    | 'OTRO';
  module: string;
  priority?: 'CRITICA' | 'ALTA' | 'MEDIA' | 'BAJA';
  status: 'PENDIENTE' | 'EJECUTADA' | 'VENCIDA' | 'EN_PROGRESO' | 'PROGRAMADA' | 'REALIZADA' | 'CANCELADA';
  originCode?: string;
  targetTab?: string;
  targetSubTab?: string;
  description?: string;
  alarmSetting?: UserAgendaAlarmSetting;
  alarmLabel?: string;
  isPersonal?: boolean;
  participants?: string;
  userAgendaEvent?: UserAgendaEvent;
}

interface MyManagementCalendarProps {
  events: CalendarEventItem[];
  onSelectEvent: (event: CalendarEventItem) => void;
  onViewAll?: () => void;
  onAddNewEvent?: (date?: string) => void;
  selectedDateFilter?: string | null;
  onSelectDateFilter?: (date: string | null) => void;
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const WEEKDAYS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa', 'Do'];

export const MyManagementMiniCalendar: React.FC<MyManagementCalendarProps> = ({
  events,
  onSelectEvent,
  onViewAll,
  onAddNewEvent,
  selectedDateFilter,
  onSelectDateFilter
}) => {
  // Current calendar view month/year
  const [currentDate, setCurrentDate] = useState(() => {
    return new Date(2026, 2, 1); // Marzo 2026
  });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Calendar matrix calculation (Monday-first)
  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    // Day of week: 0 is Sun, 1 is Mon... convert to Monday=0, Sunday=6
    let startDayOfWeek = firstDay.getDay() - 1;
    if (startDayOfWeek === -1) startDayOfWeek = 6;

    const daysInMonth = lastDay.getDate();

    const days: Array<{
      dayNumber: number;
      dateString: string;
      isCurrentMonth: boolean;
      hasEvents: boolean;
      eventsCount: number;
      hasMedical: boolean;
      hasMeeting: boolean;
      hasPermit: boolean;
      isToday: boolean;
    }> = [];

    // Empty padding days from previous month
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const dayNum = prevMonthLastDay - i;
      const prevDate = new Date(year, month - 1, dayNum);
      const dateString = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      const dayEvts = events.filter(e => e.date === dateString);
      days.push({
        dayNumber: dayNum,
        dateString,
        isCurrentMonth: false,
        hasEvents: dayEvts.length > 0,
        eventsCount: dayEvts.length,
        hasMedical: dayEvts.some(e => e.category === 'CITA_MEDICA'),
        hasMeeting: dayEvts.some(e => e.category === 'REUNION'),
        hasPermit: dayEvts.some(e => e.category === 'PERMISO'),
        isToday: false
      });
    }

    // Days of current month
    const todayStr = new Date().toISOString().substring(0, 10);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEvents = events.filter(e => e.date === dateString);
      days.push({
        dayNumber: d,
        dateString,
        isCurrentMonth: true,
        hasEvents: dayEvents.length > 0,
        eventsCount: dayEvents.length,
        hasMedical: dayEvents.some(e => e.category === 'CITA_MEDICA'),
        hasMeeting: dayEvents.some(e => e.category === 'REUNION'),
        hasPermit: dayEvents.some(e => e.category === 'PERMISO'),
        isToday: dateString === todayStr || (month === 2 && d === 7) // Highlight 7th like mockup
      });
    }

    // Fill remaining grid to complete 35 or 42 cells (5 or 6 rows)
    const totalCells = days.length <= 35 ? 35 : 42;
    const remaining = totalCells - days.length;
    for (let d = 1; d <= remaining; d++) {
      const nextDate = new Date(year, month + 1, d);
      const dateString = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEvts = events.filter(e => e.date === dateString);
      days.push({
        dayNumber: d,
        dateString,
        isCurrentMonth: false,
        hasEvents: dayEvts.length > 0,
        eventsCount: dayEvts.length,
        hasMedical: dayEvts.some(e => e.category === 'CITA_MEDICA'),
        hasMeeting: dayEvts.some(e => e.category === 'REUNION'),
        hasPermit: dayEvts.some(e => e.category === 'PERMISO'),
        isToday: false
      });
    }

    return days;
  }, [year, month, events]);

  // Next upcoming events (max 3 for widget)
  const upcomingEvents = useMemo(() => {
    return events
      .filter(e => e.status !== 'EJECUTADA' && e.status !== 'REALIZADA' && e.status !== 'CANCELADA')
      .slice(0, 3);
  }, [events]);

  const getCategoryStyle = (cat: CalendarEventItem['category']) => {
    switch (cat) {
      case 'CITA_MEDICA':
        return {
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          badge: 'Cita médica',
          iconType: 'medical'
        };
      case 'REUNION':
        return {
          bg: 'bg-purple-50 text-purple-700 border-purple-200',
          badge: 'Reunión',
          iconType: 'meeting'
        };
      case 'PERMISO':
        return {
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          badge: 'Permiso',
          iconType: 'permit'
        };
      case 'VISITA':
        return {
          bg: 'bg-sky-50 text-sky-700 border-sky-200',
          badge: 'Visita campo',
          iconType: 'visit'
        };
      case 'RECORDATORIO':
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          badge: 'Recordatorio',
          iconType: 'reminder'
        };
      case 'INSPECCION':
        return {
          bg: 'bg-blue-50 text-blue-700 border-blue-200',
          badge: 'Inspección',
          iconType: 'inspection'
        };
      case 'ACPM':
        return {
          bg: 'bg-purple-50 text-purple-700 border-purple-200',
          badge: 'ACPM',
          iconType: 'acpm'
        };
      case 'CAPACITACION':
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          badge: 'Capacitación',
          iconType: 'training'
        };
      case 'PLAN_ANUAL':
        return {
          bg: 'bg-orange-50 text-orange-700 border-orange-200',
          badge: 'Plan Anual',
          iconType: 'plan'
        };
      default:
        return {
          bg: 'bg-slate-50 text-slate-700 border-slate-200',
          badge: 'Agenda',
          iconType: 'other'
        };
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-5 space-y-4">
      {/* Calendar Header with + Agendar Button */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
          <CalendarIcon className="w-4 h-4 text-teal-600" />
          <span>Mi calendario</span>
        </h3>

        <div className="flex items-center gap-1.5">
          {onAddNewEvent && (
            <button
              onClick={() => onAddNewEvent(selectedDateFilter || undefined)}
              className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
              title="Registrar cita médica, reunión, permiso o recordatorio"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Agendar</span>
            </button>
          )}

          {selectedDateFilter && (
            <button
              onClick={() => onSelectDateFilter && onSelectDateFilter(null)}
              className="text-[11px] text-slate-500 hover:text-slate-800 font-semibold underline cursor-pointer"
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Month Navigator */}
      <div className="flex items-center justify-between px-1">
        <button
          onClick={handlePrevMonth}
          className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          title="Mes anterior"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xs font-extrabold text-slate-800">
          {MONTH_NAMES[month]} {year}
        </span>
        <button
          onClick={handleNextMonth}
          className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          title="Mes siguiente"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-slate-400">
        {WEEKDAYS.map((w, idx) => (
          <span key={idx}>{w}</span>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-y-1.5 gap-x-1 text-center text-xs">
        {calendarDays.map((cell, idx) => {
          const isSelected = selectedDateFilter === cell.dateString;
          const isHighlighted = cell.isToday;

          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (onSelectDateFilter) {
                  onSelectDateFilter(isSelected ? null : cell.dateString);
                }
              }}
              className={`relative h-7 w-7 mx-auto rounded-full flex items-center justify-center text-[11px] font-medium transition-all cursor-pointer ${
                isSelected
                  ? 'bg-teal-700 text-white font-bold shadow-sm ring-2 ring-teal-300'
                  : isHighlighted
                  ? 'bg-[#0094b6] text-white font-bold shadow-2xs'
                  : cell.isCurrentMonth
                  ? 'text-slate-700 hover:bg-slate-100'
                  : 'text-slate-300 hover:text-slate-500'
              }`}
            >
              <span>{cell.dayNumber}</span>
              {cell.hasEvents && !isHighlighted && !isSelected && (
                <span className="absolute bottom-0.5 flex gap-0.5">
                  {cell.hasMedical && <span className="w-1 h-1 rounded-full bg-rose-500" />}
                  {cell.hasMeeting && <span className="w-1 h-1 rounded-full bg-purple-500" />}
                  {cell.hasPermit && <span className="w-1 h-1 rounded-full bg-amber-500" />}
                  {!cell.hasMedical && !cell.hasMeeting && !cell.hasPermit && (
                    <span className="w-1 h-1 rounded-full bg-teal-600" />
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Date Filter Quick Bar */}
      {selectedDateFilter && (
        <div className="p-2.5 rounded-xl bg-teal-50/80 border border-teal-200 flex items-center justify-between text-xs animate-in fade-in">
          <div className="flex items-center gap-1.5 text-teal-900 font-bold">
            <CalendarIcon className="w-3.5 h-3.5 text-teal-700" />
            <span>Fecha: {selectedDateFilter}</span>
          </div>
          {onAddNewEvent && (
            <button
              type="button"
              onClick={() => onAddNewEvent(selectedDateFilter)}
              className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
            >
              + Agendar aquí
            </button>
          )}
        </div>
      )}

      {/* Upcoming Events Section */}
      <div className="pt-3 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800">Eventos y compromisos</span>
          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="text-[11px] font-bold text-teal-600 hover:text-teal-700 transition-colors cursor-pointer"
            >
              Ver agenda completa
            </button>
          )}
        </div>

        <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
          {upcomingEvents.length === 0 ? (
            <div className="py-3 px-2 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <p className="text-[11px] text-slate-500 italic">
                No hay actividades registradas en este periodo.
              </p>
              {onAddNewEvent && (
                <button
                  type="button"
                  onClick={() => onAddNewEvent(selectedDateFilter || undefined)}
                  className="mt-1 text-[11px] font-bold text-teal-600 hover:underline cursor-pointer"
                >
                  + Agendar una cita médica o reunión
                </button>
              )}
            </div>
          ) : (
            upcomingEvents.map(evt => {
              const style = getCategoryStyle(evt.category);

              return (
                <div
                  key={evt.id}
                  onClick={() => onSelectEvent(evt)}
                  className="p-2.5 rounded-xl border border-slate-100 hover:border-teal-200 hover:bg-teal-50/20 transition-all cursor-pointer flex items-start gap-2.5 group"
                >
                  <div className={`p-1.5 rounded-lg border shrink-0 mt-0.5 ${style.bg}`}>
                    {style.iconType === 'medical' && <HeartPulse className="w-3.5 h-3.5" />}
                    {style.iconType === 'meeting' && <Users className="w-3.5 h-3.5" />}
                    {style.iconType === 'permit' && <Clock className="w-3.5 h-3.5" />}
                    {style.iconType === 'visit' && <MapPin className="w-3.5 h-3.5" />}
                    {style.iconType === 'reminder' && <Bell className="w-3.5 h-3.5" />}
                    {style.iconType !== 'medical' &&
                      style.iconType !== 'meeting' &&
                      style.iconType !== 'permit' &&
                      style.iconType !== 'visit' &&
                      style.iconType !== 'reminder' && <CalendarIcon className="w-3.5 h-3.5" />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="text-xs font-bold text-slate-800 group-hover:text-teal-900 truncate">
                        {evt.title}
                      </h4>
                      {evt.alarmSetting && evt.alarmSetting !== 'NONE' && (
                        <span
                          className="flex items-center gap-0.5 text-[9px] font-bold text-amber-700 bg-amber-50 px-1 py-0.2 rounded border border-amber-200 shrink-0"
                          title="Alarma programada"
                        >
                          <Bell className="w-2.5 h-2.5 text-amber-600" />
                          <span>Alarma</span>
                        </span>
                      )}
                    </div>

                    <p className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <span className="font-mono text-slate-700 font-semibold">{evt.date}</span>
                      <span>•</span>
                      <span className="font-mono">{evt.time || '08:00 - 10:00'}</span>
                      {evt.location && (
                        <>
                          <span>•</span>
                          <span className="truncate max-w-[120px]">{evt.location}</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
