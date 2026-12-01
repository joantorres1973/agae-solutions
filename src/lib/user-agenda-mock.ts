// src/lib/user-agenda-mock.ts
// Datos iniciales de ejemplo para la Agenda Personal y Alarmas del Usuario
// AGAE SOLUTIONS

import { UserAgendaEvent } from '@/types/user-agenda';

export const INITIAL_USER_AGENDA_EVENTS: UserAgendaEvent[] = [
  {
    id: 'evt-med-001',
    title: 'Cita Médica Periódica - Control EPS & Audiometría',
    eventType: 'CITA_MEDICA',
    date: '2026-03-09',
    startTime: '07:30',
    endTime: '09:00',
    location: 'IPS Salud Laboral - Consultorio 302',
    responsibleName: 'Cliente Principal (Líder HSEQ)',
    participants: 'Dr. Fernando Ríos (Especialista Salud Ocupacional)',
    description: 'Control médico semestral preventivo y valoración auditiva ocupacional programada por la empresa.',
    priority: 'ALTA',
    status: 'PROGRAMADA',
    alarmSetting: '1_DAY',
    linkedModule: 'SST',
    createdAt: '2026-03-01T10:00:00Z'
  },
  {
    id: 'evt-reu-002',
    title: 'Reunión Ordinaria de Seguimiento COPASST',
    eventType: 'REUNION',
    date: '2026-03-12',
    startTime: '10:30',
    endTime: '12:00',
    location: 'Sala de Juntas SST / Virtual Teams',
    responsibleName: 'Cliente Principal (Líder HSEQ)',
    participants: 'Miembros Principales y Suplentes COPASST',
    description: 'Revisión mensual de indicadores de accidentalidad, inspecciones de campo y compromisos pendientes del acta anterior.',
    priority: 'ALTA',
    status: 'PROGRAMADA',
    alarmSetting: '1_HOUR',
    linkedModule: 'SST',
    createdAt: '2026-03-02T14:30:00Z'
  },
  {
    id: 'evt-per-003',
    title: 'Permiso Laboral - Diligencia Personal y Trámite Notarial',
    eventType: 'PERMISO',
    date: '2026-03-16',
    startTime: '14:00',
    endTime: '18:00',
    location: 'Notaría 45 de Bogotá / Centro Financiero',
    responsibleName: 'Cliente Principal (Líder HSEQ)',
    participants: 'Autorizado por Gerencia General',
    description: 'Permiso aprobado por talento humano para firma de documentos y diligencias bancarias de ley.',
    priority: 'MEDIA',
    status: 'PROGRAMADA',
    alarmSetting: '1_DAY',
    linkedModule: 'PERSONAL',
    createdAt: '2026-03-03T09:15:00Z'
  },
  {
    id: 'evt-vis-004',
    title: 'Visita Técnica y Recorrido de Seguridad en Bodega Central',
    eventType: 'VISITA',
    date: '2026-03-20',
    startTime: '08:00',
    endTime: '11:30',
    location: 'Sede Principal - Bodega Operativa y Patio de Maniobras',
    responsibleName: 'Cliente Principal (Líder HSEQ)',
    participants: 'Asesor Técnico de ARL Sura y Jefe de Mantenimiento',
    description: 'Inspección locativa conjunta, revisión de guardas de seguridad en maquinaria y validación de extintores.',
    priority: 'ALTA',
    status: 'PROGRAMADA',
    alarmSetting: '1_DAY',
    linkedModule: 'SST',
    createdAt: '2026-03-04T11:00:00Z'
  },
  {
    id: 'evt-rec-005',
    title: 'Recordatorio: Envío de Informe de Autoevaluación a la ARL',
    eventType: 'RECORDATORIO',
    date: '2026-03-25',
    startTime: '16:00',
    endTime: '17:00',
    location: 'Oficina HSEQ / Plataforma Virtual ARL',
    responsibleName: 'Cliente Principal (Líder HSEQ)',
    participants: 'Responsable SG-SST',
    description: 'Cargar el consolidado de los 60 estándares mínimos y plan de mejora anual en el aplicativo oficial de la ARL.',
    priority: 'CRITICA',
    status: 'PROGRAMADA',
    alarmSetting: '2_DAYS',
    linkedModule: 'SST',
    createdAt: '2026-03-05T08:20:00Z'
  }
];
