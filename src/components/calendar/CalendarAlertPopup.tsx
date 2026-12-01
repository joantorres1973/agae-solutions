// src/components/calendar/CalendarAlertPopup.tsx
// Ventana emergente flotante estilo Outlook / Correo para alertas de reuniones y compromisos (15 min antes)
// AGAE SOLUTIONS

'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  Clock,
  MapPin,
  Users,
  X,
  ArrowRight,
  Calendar,
  AlertCircle,
  Volume2,
  CheckCircle2
} from 'lucide-react';
import { UserAgendaEvent, AGENDA_EVENT_TYPES_CONFIG } from '@/types/user-agenda';
import {
  getUserAgendaEvents,
  dismissAlarm,
  snoozeAlarm,
  isAlarmSnoozedOrDismissed,
  playNotificationChime,
  getColombiaNow,
  extractTimeFromText
} from '@/lib/user-agenda-storage';
import { getStoredInspectionRecords } from '@/lib/inspections-storage';
import { useApp } from '@/lib/store';

export const CalendarAlertPopup: React.FC = () => {
  const {
    setActiveTab,
    setSstTargetSubTab,
    tasks,
    annualWorkPlanDocument,
    trainingState,
    isCleanClientEnvironment
  } = useApp();
  const [activeAlert, setActiveAlert] = useState<UserAgendaEvent | null>(null);
  const [minutesRemaining, setMinutesRemaining] = useState<number>(15);
  const [isSnoozedFeedback, setIsSnoozedFeedback] = useState<boolean>(false);

  // Construye la lista consolidada de actividades reales programadas con fecha y hora (Hora Oficial de Colombia)
  const buildConsolidatedTimedEvents = (): UserAgendaEvent[] => {
    const isClean =
      isCleanClientEnvironment ||
      (typeof window !== 'undefined' && localStorage.getItem('agae_is_clean_client_env') !== 'false');

    const consolidated: UserAgendaEvent[] = [];
    const seenKeys = new Set<string>();

    // 1. Eventos de Agenda Personal / Calendario
    const agendaEvents = getUserAgendaEvents();
    agendaEvents.forEach(evt => {
      if (evt.status === 'REALIZADA' || evt.status === 'COMPLETADA' || evt.status === 'CANCELADA') return;
      if (isClean) {
        const isMock =
          evt.id?.startsWith('evt-mock-') ||
          evt.id?.startsWith('evt-00') ||
          evt.id?.startsWith('evt-med-') ||
          evt.id?.startsWith('evt-reu-') ||
          evt.id?.startsWith('evt-per-') ||
          evt.id?.startsWith('evt-vis-') ||
          evt.id?.startsWith('evt-rec-') ||
          evt.responsibleName?.includes('Marcela Rincón');
        if (isMock) return;
      }
      if (evt.linkedId) seenKeys.add(evt.linkedId);
      seenKeys.add(evt.id);
      consolidated.push(evt);
    });

    // 2. Inspecciones Programadas (desde el almacenamiento maestro de inspecciones)
    const storedInspections = getStoredInspectionRecords();
    storedInspections.forEach(rec => {
      if (rec.status === 'REALIZADA' || rec.status === 'CANCELADA') return;
      if (seenKeys.has(rec.id)) return;
      const linkedTask = tasks.find(t => t.linkedId === rec.id);
      const schedTime =
        (rec as any).scheduledTime ||
        extractTimeFromText(linkedTask?.title) ||
        extractTimeFromText(rec.templateName);

      if (!rec.scheduledDate) return;
      seenKeys.add(rec.id);
      consolidated.push({
        id: `insp-alarm-${rec.id}`,
        title: rec.templateName.startsWith('Inspección')
          ? rec.templateName
          : `Inspección Programada: ${rec.templateName}`,
        description: `Inspección técnica (${rec.code}) en ${rec.areaLocation || 'Sede Principal'}`,
        eventType: 'VISITA',
        date: rec.scheduledDate,
        startTime: schedTime || '08:30',
        location: rec.areaLocation || 'Sede Principal',
        responsibleName: rec.inspectorSst || 'Líder SST / COPASST',
        participants: rec.inspectorCopasst
          ? `${rec.inspectorSst}, ${rec.inspectorCopasst}`
          : rec.inspectorSst || 'Líder SST',
        priority: 'ALTA',
        status: 'PROGRAMADA',
        alarmSetting: '15_MIN',
        linkedModule: 'INSPECCIONES',
        linkedId: rec.id,
        createdAt: rec.createdAt || rec.scheduledDate
      });
    });

    // 3. Tareas operativas (ej. Inspecciones o compromisos con hora en el título)
    tasks.forEach(t => {
      if (t.status === 'COMPLETADA') return;
      if (isClean && (t.id?.startsWith('task-onb-') || t.id?.startsWith('task-00'))) return;
      if (t.linkedId && seenKeys.has(t.linkedId)) return;
      if (seenKeys.has(t.id)) return;

      const schedTime = (t as any).scheduledTime || extractTimeFromText(t.title);
      if (!schedTime && t.type !== 'INSPECCION') return;

      const isInsp =
        t.type === 'INSPECCION' ||
        (t.title || '').toLowerCase().includes('inspección') ||
        (t.title || '').toLowerCase().includes('inspeccion');

      seenKeys.add(t.id);
      if (t.linkedId) seenKeys.add(t.linkedId);

      consolidated.push({
        id: `task-alarm-${t.id}`,
        title: t.title.replace(/\s*\(\d{1,2}:\d{2}\)\s*$/, ''),
        description: `${t.module} • ${t.siteName}`,
        eventType: isInsp ? 'VISITA' : 'RECORDATORIO',
        date: t.dueDate,
        startTime: schedTime || '08:30',
        location: t.siteName || 'Sede Principal',
        responsibleName: t.responsible || 'Responsable SST',
        participants: t.responsible || 'Responsable SST',
        priority: t.priority,
        status: 'PROGRAMADA',
        alarmSetting: '15_MIN',
        linkedModule: isInsp ? 'INSPECCIONES' : t.module,
        linkedId: t.linkedId || t.id,
        createdAt: t.dueDate
      });
    });

    // 4. Actividades del Plan Anual de Trabajo (PAT) con fecha y hora programada
    if (annualWorkPlanDocument?.activities) {
      annualWorkPlanDocument.activities.forEach(act => {
        const isMockPat =
          act.primaryResponsible?.includes('Marcela Rincón') ||
          act.primaryResponsible?.includes('Fernando Ortiz Salazar');
        if (isClean && isMockPat) return;

        (act.monthlyOccurrences || []).forEach(occ => {
          if (occ.status === 'CUMPLIDA_VERIFICADA') return;
          if (!occ.scheduledDate) return;
          if (occ.linkedModuleId && seenKeys.has(occ.linkedModuleId)) return;

          const schedTime =
            extractTimeFromText(occ.observations) ||
            extractTimeFromText(act.observations) ||
            extractTimeFromText(act.description);
          if (!schedTime) return;

          consolidated.push({
            id: `pat-alarm-${act.id}-${occ.month}`,
            title: `Plan Anual: ${act.title}`,
            description: act.description || 'Actividad del Plan Anual de Trabajo SG-SST',
            eventType: 'RECORDATORIO',
            date: occ.scheduledDate,
            startTime: schedTime,
            location: 'Sede Principal',
            responsibleName: act.primaryResponsible || 'Líder SG-SST',
            participants: act.primaryResponsible || 'Líder SG-SST',
            priority: act.priority === 'ALTA' ? 'ALTA' : 'MEDIA',
            status: 'PROGRAMADA',
            alarmSetting: '15_MIN',
            linkedModule: 'PAT',
            linkedId: occ.linkedModuleId || act.id,
            createdAt: occ.scheduledDate
          });
        });
      });
    }

    // 5. Capacitaciones programadas
    if (trainingState?.planActivities) {
      trainingState.planActivities.forEach(tr => {
        if (tr.status === 'EJECUTADA' || !tr.scheduledDate) return;
        const isMockTr =
          tr.id?.startsWith('train-mock-') ||
          tr.id?.startsWith('cap-00') ||
          tr.facilitator?.includes('Marcela Rincón');
        if (isClean && isMockTr) return;
        const schedTime = (tr as any).scheduledTime || extractTimeFromText(tr.topic);
        if (!schedTime) return;

        consolidated.push({
          id: `train-alarm-${tr.id}`,
          title: `Capacitación: ${tr.topic}`,
          description: `Facilitador: ${tr.facilitator || 'SG-SST'}`,
          eventType: 'REUNION',
          date: tr.scheduledDate,
          startTime: schedTime,
          location: 'Sede Principal',
          responsibleName: tr.facilitator || 'Líder SG-SST',
          participants: tr.targetAudienceDetail || 'Colaboradores',
          priority: 'MEDIA',
          status: 'PROGRAMADA',
          alarmSetting: '15_MIN',
          linkedModule: 'CAPACITACION',
          linkedId: tr.id,
          createdAt: tr.scheduledDate
        });
      });
    }

    return consolidated;
  };

  // Comprobar eventos próximos (15 min antes en Hora Oficial de Colombia America/Bogota)
  const checkForUpcomingAlarms = () => {
    const events = buildConsolidatedTimedEvents();
    if (!events || events.length === 0) return;

    const colNow = getColombiaNow();
    const todayStr = colNow.dateStr;
    const currentMinutes = colNow.minutesOfDay;

    for (const evt of events) {
      if (evt.status === 'REALIZADA' || evt.status === 'COMPLETADA' || evt.status === 'CANCELADA') {
        continue;
      }
      if (isAlarmSnoozedOrDismissed(evt.id)) {
        continue;
      }

      // Debe coincidir con la fecha actual de Colombia
      if (evt.date !== todayStr) continue;

      if (evt.startTime) {
        const [h, m] = evt.startTime.split(':').map(Number);
        if (!isNaN(h) && !isNaN(m)) {
          const evtMinutes = h * 60 + m;
          const diff = evtMinutes - currentMinutes;

          // Ventana exacta de recordatorio: desde 15 minutos antes (o 60m si 1_HOUR) hasta 5 minutos después del inicio
          const threshold = evt.alarmSetting === '1_HOUR' ? 60 : 15;
          if (diff >= -5 && diff <= threshold) {
            setActiveAlert(evt);
            setMinutesRemaining(Math.max(1, diff));
            playNotificationChime();
            return;
          }
        }
      }
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      checkForUpcomingAlarms();
    }, 900);

    const handleTriggerAlert = (e: Event) => {
      const custom = e as CustomEvent<UserAgendaEvent | undefined>;
      if (custom.detail) {
        setActiveAlert(custom.detail);
        setMinutesRemaining(15);
        playNotificationChime();
      } else {
        const colNow = getColombiaNow();
        const events = buildConsolidatedTimedEvents();
        // Priorizar actividad programada para hoy en Colombia, o la próxima más cercana
        const todayEvent = events.find(ev => ev.date === colNow.dateStr);
        const targetEvt = todayEvent || events[0];
        if (targetEvt) {
          let calcMins = 15;
          if (targetEvt.date === colNow.dateStr && targetEvt.startTime) {
            const [h, m] = targetEvt.startTime.split(':').map(Number);
            if (!isNaN(h) && !isNaN(m)) {
              const diff = h * 60 + m - colNow.minutesOfDay;
              if (diff > 0) calcMins = diff;
            }
          }
          setActiveAlert(targetEvt);
          setMinutesRemaining(calcMins);
          playNotificationChime();
        }
      }
    };

    window.addEventListener('agae-trigger-calendar-alert', handleTriggerAlert);
    window.addEventListener('agae-agenda-events-updated', checkForUpcomingAlarms);
    window.addEventListener('agae-inspections-updated', checkForUpcomingAlarms);
    window.addEventListener('agae-platform-notifications-updated', checkForUpcomingAlarms);

    // Intervalo de chequeo cada 20 segundos con hora colombiana
    const interval = setInterval(checkForUpcomingAlarms, 20000);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
      window.removeEventListener('agae-trigger-calendar-alert', handleTriggerAlert);
      window.removeEventListener('agae-agenda-events-updated', checkForUpcomingAlarms);
      window.removeEventListener('agae-inspections-updated', checkForUpcomingAlarms);
      window.removeEventListener('agae-platform-notifications-updated', checkForUpcomingAlarms);
    };
  }, [tasks, annualWorkPlanDocument, trainingState, isCleanClientEnvironment]);

  if (!activeAlert) return null;

  const isInspectionAlert =
    activeAlert.linkedModule === 'INSPECCIONES' ||
    (activeAlert.title || '').toLowerCase().includes('inspección') ||
    (activeAlert.title || '').toLowerCase().includes('inspeccion');
  const isPatAlert =
    activeAlert.linkedModule === 'PAT' || (activeAlert.title || '').toLowerCase().includes('plan anual');

  const typeConfig = isInspectionAlert
    ? {
      label: 'Inspección Programada',
      color: '#0d9488',
      badgeClass: 'bg-teal-50 text-teal-800 border-teal-200'
    }
    : isPatAlert
      ? {
        label: 'Plan Anual de Trabajo',
        color: '#ea580c',
        badgeClass: 'bg-orange-50 text-orange-800 border-orange-200'
      }
      : AGENDA_EVENT_TYPES_CONFIG[activeAlert.eventType] || {
        label: 'Compromiso',
        color: '#8b5cf6',
        badgeClass: 'bg-purple-50 text-purple-700 border-purple-200'
      };

  const handleSnooze = () => {
    snoozeAlarm(activeAlert.id, 5);
    setIsSnoozedFeedback(true);
    setTimeout(() => {
      setIsSnoozedFeedback(false);
      setActiveAlert(null);
    }, 1200);
  };

  const handleDismiss = () => {
    dismissAlarm(activeAlert.id);
    setActiveAlert(null);
  };

  const handleGoToEvent = () => {
    dismissAlarm(activeAlert.id);
    const alertToRoute = activeAlert;
    setActiveAlert(null);

    if (isInspectionAlert) {
      const targetId = alertToRoute.linkedId || alertToRoute.id.replace(/^insp-alarm-/, '').replace(/^task-alarm-/, '');
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('agae_target_inspection_id', targetId);
        window.dispatchEvent(
          new CustomEvent('agae-target-inspection', { detail: { id: targetId } })
        );
      }
      setActiveTab('inspecciones');
      return;
    }

    if (isPatAlert) {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('agae_sst_target_subtab', 'ANNUAL_PLAN');
        window.dispatchEvent(
          new CustomEvent('agae-target-sst-subtab', { detail: { subtab: 'ANNUAL_PLAN' } })
        );
      }
      setSstTargetSubTab('ANNUAL_PLAN');
      setActiveTab('sst');
      return;
    }

    if (alertToRoute.linkedModule === 'CAPACITACION') {
      setActiveTab('capacitacion');
      return;
    }

    if (typeof window !== 'undefined') {
      sessionStorage.setItem('agae_target_agenda_event_id', alertToRoute.id);
      if (alertToRoute.date) {
        sessionStorage.setItem('agae_target_calendar_date', alertToRoute.date);
        window.dispatchEvent(
          new CustomEvent('agae-target-calendar-date', { detail: { date: alertToRoute.date } })
        );
      }
      window.dispatchEvent(
        new CustomEvent('agae-target-calendar-event', { detail: { eventId: alertToRoute.id } })
      );
      sessionStorage.setItem('agae_management_tab', 'CALENDAR');
    }
    setActiveTab('tasks');
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed bottom-5 right-5 z-[9999] max-w-[390px] w-full bg-white rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] border-2 border-indigo-500/40 p-4 sm:p-4.5 animate-in slide-in-from-bottom-6 fade-in duration-300 font-sans text-slate-800"
    >
      {/* Barra superior de acento degradado */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-sky-400 rounded-t-2xl" />

      {/* Encabezado estilo ventana emergente Outlook / Correo */}
      <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0 shadow-xs">
            <Bell className="w-4 h-4 animate-bounce" />
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider font-black text-indigo-700 block">
              Recordatorio de Actividad Programada (Hora Col)
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                <Clock className="w-3 h-3 text-amber-600" />
                En {minutesRemaining} min
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                {activeAlert.startTime || '08:30'} • {activeAlert.date}
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={handleDismiss}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          title="Descartar alarma"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Cuerpo principal de la alerta */}
      <div className="py-3 space-y-2">
        <div className="flex items-center gap-1.5">
          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${typeConfig.badgeClass}`}>
            {typeConfig.label}
          </span>
          {activeAlert.priority === 'CRITICA' || activeAlert.priority === 'ALTA' ? (
            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
              Prioridad {activeAlert.priority}
            </span>
          ) : null}
        </div>

        <h4 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
          {activeAlert.title}
        </h4>

        <div className="space-y-1 text-xs text-slate-600 pt-1">
          {activeAlert.location && (
            <div className="flex items-center gap-1.5 text-slate-600">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{activeAlert.location}</span>
            </div>
          )}
          {activeAlert.participants && (
            <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
              <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{activeAlert.participants}</span>
            </div>
          )}
        </div>
      </div>

      {/* Feedback de posponer */}
      {isSnoozedFeedback ? (
        <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          Alarma pospuesta por 5 minutos
        </div>
      ) : (
        /* Acciones de la ventanita */
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          <button
            onClick={handleSnooze}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            Posponer 5m
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDismiss}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              Descartar
            </button>
            <button
              onClick={handleGoToEvent}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-600/20 transition-all hover:scale-[1.02] cursor-pointer"
            >
              <span>
                {isInspectionAlert
                  ? 'Ir a Inspección'
                  : isPatAlert
                    ? 'Ir al Plan Anual'
                    : 'Ir al Pendiente'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
