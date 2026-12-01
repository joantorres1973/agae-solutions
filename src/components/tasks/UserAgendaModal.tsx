// src/components/tasks/UserAgendaModal.tsx
// Modal interactivo para registrar y gestionar Citas Médicas, Reuniones, Permisos y Alarmas
// AGAE SOLUTIONS

'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Users,
  Bell,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Trash2,
  HeartPulse,
  Briefcase,
  Shield,
  Tag,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import {
  UserAgendaEvent,
  UserAgendaEventType,
  UserAgendaPriority,
  UserAgendaAlarmSetting,
  AGENDA_EVENT_TYPES_CONFIG,
  AGENDA_ALARM_OPTIONS
} from '@/types/user-agenda';

interface UserAgendaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveEvent: (event: Omit<UserAgendaEvent, 'id' | 'createdAt'>, existingId?: string) => void;
  onDeleteEvent?: (id: string) => void;
  initialDate?: string;
  existingEvent?: UserAgendaEvent | null;
  defaultResponsibleName?: string;
}

export const UserAgendaModal: React.FC<UserAgendaModalProps> = ({
  isOpen,
  onClose,
  onSaveEvent,
  onDeleteEvent,
  initialDate,
  existingEvent,
  defaultResponsibleName = 'Cliente Principal (Líder HSEQ)'
}) => {
  const [eventType, setEventType] = useState<UserAgendaEventType>('REUNION');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [responsibleName, setResponsibleName] = useState(defaultResponsibleName);
  const [participants, setParticipants] = useState('');
  const [priority, setPriority] = useState<UserAgendaPriority>('ALTA');
  const [alarmSetting, setAlarmSetting] = useState<UserAgendaAlarmSetting>('1_HOUR');
  const [description, setDescription] = useState('');
  const [linkedModule, setLinkedModule] = useState('SST');

  // Populate form if editing or when opened with initial date
  useEffect(() => {
    if (existingEvent) {
      setEventType(existingEvent.eventType);
      setTitle(existingEvent.title);
      setDate(existingEvent.date);
      setStartTime(existingEvent.startTime || '09:00');
      setEndTime(existingEvent.endTime || '10:00');
      setLocation(existingEvent.location || '');
      setResponsibleName(existingEvent.responsibleName || defaultResponsibleName);
      setParticipants(existingEvent.participants || '');
      setPriority(existingEvent.priority);
      setAlarmSetting(existingEvent.alarmSetting);
      setDescription(existingEvent.description || '');
      setLinkedModule(existingEvent.linkedModule || 'SST');
    } else {
      // Default to initial date or today
      const defaultDate = initialDate || '2026-03-09';
      setDate(defaultDate);
      setEventType('REUNION');
      setTitle('');
      setStartTime('09:00');
      setEndTime('10:00');
      setLocation('');
      setResponsibleName(defaultResponsibleName);
      setParticipants('');
      setPriority('ALTA');
      setAlarmSetting('1_HOUR');
      setDescription('');
      setLinkedModule('SST');
    }
  }, [existingEvent, initialDate, defaultResponsibleName, isOpen]);

  // Adjust default end time when type or start time changes
  const handleTypeSelect = (type: UserAgendaEventType) => {
    setEventType(type);
    const duration = AGENDA_EVENT_TYPES_CONFIG[type].defaultDurationMinutes;
    if (startTime) {
      const [h, m] = startTime.split(':').map(Number);
      const totalMinutes = h * 60 + m + duration;
      const newH = Math.floor(totalMinutes / 60) % 24;
      const newM = totalMinutes % 60;
      setEndTime(`${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;

    onSaveEvent(
      {
        title: title.trim(),
        eventType,
        date,
        startTime,
        endTime,
        location: location.trim() || 'Sede Principal',
        responsibleName: responsibleName.trim() || defaultResponsibleName,
        participants: participants.trim(),
        priority,
        status: existingEvent ? existingEvent.status : 'PROGRAMADA',
        alarmSetting,
        description: description.trim(),
        linkedModule
      },
      existingEvent?.id
    );

    onClose();
  };

  const currentTypeConfig = AGENDA_EVENT_TYPES_CONFIG[eventType];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 via-white to-slate-50 shrink-0">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center border shadow-xs ${currentTypeConfig.badgeClass}`}>
              {eventType === 'CITA_MEDICA' && <HeartPulse className="w-5 h-5" />}
              {eventType === 'REUNION' && <Users className="w-5 h-5" />}
              {eventType === 'PERMISO' && <Clock className="w-5 h-5" />}
              {eventType === 'VISITA' && <MapPin className="w-5 h-5" />}
              {eventType === 'RECORDATORIO' && <Bell className="w-5 h-5" />}
              {eventType === 'OTRO' && <CalendarIcon className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 leading-tight">
                {existingEvent ? 'Editar Compromiso de Agenda' : 'Agendar Nueva Actividad o Compromiso'}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Registra citas médicas, reuniones, permisos y activa alarmas de vencimiento.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          
          {/* 1. Selector de Tipo de Actividad (Grid de 5 botones rápidos) */}
          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1.5 uppercase tracking-wider">
              Tipo de Compromiso *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(Object.keys(AGENDA_EVENT_TYPES_CONFIG) as UserAgendaEventType[]).map(typeKey => {
                const config = AGENDA_EVENT_TYPES_CONFIG[typeKey];
                const isSelected = eventType === typeKey;
                return (
                  <button
                    key={typeKey}
                    type="button"
                    onClick={() => handleTypeSelect(typeKey)}
                    className={`p-2.5 rounded-xl border text-left transition-all flex items-center gap-2 cursor-pointer ${
                      isSelected
                        ? `${config.badgeClass} ring-2 ring-teal-500 font-bold shadow-xs`
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${config.dotClass}`} />
                    <span className="truncate text-xs">{config.shortLabel}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500 mt-1 italic">
              {currentTypeConfig.description}
            </p>
          </div>

          {/* 2. Título de la Actividad */}
          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1">
              Título o Motivo de la Actividad *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder={
                eventType === 'CITA_MEDICA'
                  ? 'Ej: Examen médico periódico ocupacional con EPS Sura'
                  : eventType === 'REUNION'
                  ? 'Ej: Reunión extraordinaria COPASST sobre investigación de accidente'
                  : eventType === 'PERMISO'
                  ? 'Ej: Permiso laboral para diligencia notarial'
                  : eventType === 'VISITA'
                  ? 'Ej: Visita técnica de seguridad a Bodega Operativa'
                  : 'Ej: Entrega de autoevaluación de estándares mínimos a la ARL'
              }
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs font-medium"
            />
          </div>

          {/* 3. Fecha y Horarios */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                Fecha del Evento *
              </label>
              <div className="relative">
                <input
                  type="date"
                  required
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                Hora de Inicio
              </label>
              <input
                type="time"
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs font-mono"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                Hora de Finalización
              </label>
              <input
                type="time"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs font-mono"
              />
            </div>
          </div>

          {/* 4. Ubicación y Alarma de Vencimiento */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                Lugar, Sede o Enlace Virtual
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  placeholder="Ej: Sala de Juntas / Sede Principal / Teams"
                  className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1 flex items-center gap-1">
                <Bell className="w-3.5 h-3.5 text-amber-500" />
                <span>Alarma de Vencimiento / Aviso</span>
              </label>
              <select
                value={alarmSetting}
                onChange={e => setAlarmSetting(e.target.value as UserAgendaAlarmSetting)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs font-medium cursor-pointer"
              >
                {AGENDA_ALARM_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 5. Responsable y Participantes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                Responsable del Registro
              </label>
              <input
                type="text"
                value={responsibleName}
                onChange={e => setResponsibleName(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 shadow-2xs font-medium"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                Participantes / Acompañantes
              </label>
              <input
                type="text"
                value={participants}
                onChange={e => setParticipants(e.target.value)}
                placeholder="Ej: Laura Méndez, Dr. Morales, Gerente"
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 shadow-2xs"
              />
            </div>
          </div>

          {/* 6. Prioridad y Sistema Vinculado */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                Nivel de Prioridad
              </label>
              <div className="flex items-center gap-1.5">
                {(['BAJA', 'MEDIA', 'ALTA', 'CRITICA'] as UserAgendaPriority[]).map(p => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`flex-1 py-1.5 rounded-lg border text-[10px] font-bold transition-all cursor-pointer ${
                      priority === p
                        ? p === 'CRITICA'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                          : p === 'ALTA'
                          ? 'bg-orange-500 text-white border-orange-500 shadow-xs'
                          : p === 'MEDIA'
                          ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                          : 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                Vincular a Sistema / Módulo
              </label>
              <select
                value={linkedModule}
                onChange={e => setLinkedModule(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs font-medium cursor-pointer"
              >
                <option value="SST">SG-SST (Seguridad y Salud en el Trabajo)</option>
                <option value="PESV">PESV (Seguridad Vial)</option>
                <option value="PERSONAL">Agenda Personal / Administrativa</option>
                <option value="TALENTO_HUMANO">Talento Humano / Gestión Laboral</option>
              </select>
            </div>
          </div>

          {/* 7. Notas u Observaciones */}
          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1">
              Notas, Agenda u Observaciones Adicionales
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Detalles sobre puntos a tratar en la reunión, indicaciones de ayuno para exámenes médicos, o soportes requeridos..."
              className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs"
            />
          </div>

          {/* Botones de Acción */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            {existingEvent && onDeleteEvent ? (
              <button
                type="button"
                onClick={() => {
                  if (confirm('¿Deseas eliminar este compromiso de tu agenda?')) {
                    onDeleteEvent(existingEvent.id);
                    onClose();
                  }
                }}
                className="px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-200 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs shadow-md shadow-teal-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{existingEvent ? 'Guardar Cambios' : 'Agendar en mi Calendario'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
