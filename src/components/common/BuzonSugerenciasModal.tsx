'use client';
import { authHeaders } from '@/lib/auth-token';

import React, { useEffect, useState } from 'react';
import {
  X,
  MessageSquarePlus,
  Send,
  CheckCircle2,
  Clock,
  Inbox,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';

export interface SugerenciaItem {
  id: string;
  empresa: string;
  nit?: string;
  usuarioNombre: string;
  usuarioCorreo: string;
  rol: string;
  categoria: string;
  modulo: string;
  prioridad: string;
  asunto: string;
  mensaje: string;
  estado: 'PENDIENTE' | 'EN_REVISION' | 'IMPLEMENTADA' | 'ARCHIVADA' | string;
  respuestaAdmin?: string;
  fechaCreacion: string;
  fechaRespuesta?: string;
}

interface BuzonSugerenciasModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const LOCAL_STORAGE_KEY = 'agae_buzon_sugerencias_local';

async function fetchSugerenciasApi(pathAndQuery: string, init?: RequestInit) {
  const candidates = [`/api/${pathAndQuery}`, `https://agaesolutions.com/api/${pathAndQuery}`];
  let lastError: unknown = null;
  for (const url of candidates) {
    try {
      // La sesión identifica a quien envía y filtra su historial en el servidor
      const res = await fetch(url, { ...init, headers: { ...(init?.headers as Record<string, string> | undefined), ...authHeaders() } });
      if (res.ok) {
        const data = await res.json();
        return data;
      }
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('No se pudo conectar con el servidor de sugerencias.');
}

export const BuzonSugerenciasModal: React.FC<BuzonSugerenciasModalProps> = ({
  isOpen,
  onClose
}) => {
  const { organization, showNotification } = useApp();
  const { user } = useAuth();

  const [tab, setTab] = useState<'ENVIAR' | 'HISTORIAL'>('ENVIAR');
  const [categoria, setCategoria] = useState('Mejora funcional');
  const [modulo, setModulo] = useState('General / Plataforma');
  const [prioridad, setPrioridad] = useState<'BAJA' | 'MEDIA' | 'ALTA'>('MEDIA');
  const [asunto, setAsunto] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [mySuggestions, setMySuggestions] = useState<SugerenciaItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);

  const userName = user?.nombre || user?.usuario || user?.email || 'Profesional SST';
  const userEmail = user?.email || '';
  const userRole = user?.rol || 'Profesional';

  const loadMySuggestions = async () => {
    setLoadingList(true);
    try {
      const q = userEmail ? `&correo=${encodeURIComponent(userEmail)}` : '';
      const data = await fetchSugerenciasApi(`sugerencias.php?accion=listar${q}`);
      if (data?.ok && Array.isArray(data.sugerencias)) {
        setMySuggestions(data.sugerencias);
        return;
      }
    } catch {
      // Fallback a caché local si se trabaja offline
    } finally {
      setLoadingList(false);
    }

    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        const parsed: SugerenciaItem[] = JSON.parse(raw);
        setMySuggestions(
          userEmail
            ? parsed.filter(s => (s.usuarioCorreo || '').toLowerCase() === userEmail.toLowerCase())
            : parsed
        );
      }
    } catch {
      setMySuggestions([]);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setSentSuccess(false);
      loadMySuggestions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asunto.trim() || !mensaje.trim()) return;
    setSubmitting(true);

    const payload = {
      empresa: organization?.name || 'Sin especificar',
      nit: organization?.nit || '',
      usuarioNombre: userName,
      usuarioCorreo: userEmail,
      rol: userRole,
      categoria,
      modulo,
      prioridad,
      asunto: asunto.trim(),
      mensaje: mensaje.trim()
    };

    try {
      const data = await fetchSugerenciasApi('sugerencias.php?accion=enviar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (data?.ok && data.sugerencia) {
        setMySuggestions(prev => [data.sugerencia, ...prev]);
        setSentSuccess(true);
        setAsunto('');
        setMensaje('');
        showNotification('Sugerencia enviada correctamente al equipo AGAE.', 'success');
        setSubmitting(false);
        return;
      }
    } catch {
      // Guardar respaldo local si no hay red
    }

    const fallbackItem: SugerenciaItem = {
      id: `sug-local-${Date.now()}`,
      ...payload,
      estado: 'PENDIENTE',
      respuestaAdmin: '',
      fechaCreacion: new Date().toISOString()
    };
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      const list: SugerenciaItem[] = raw ? JSON.parse(raw) : [];
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify([fallbackItem, ...list]));
    } catch {
      // ignore
    }
    setMySuggestions(prev => [fallbackItem, ...prev]);
    setSentSuccess(true);
    setAsunto('');
    setMensaje('');
    showNotification('Sugerencia registrada.', 'success');
    setSubmitting(false);
  };

  const statusBadge = (estado: string) => {
    switch (estado) {
      case 'IMPLEMENTADA':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'EN_REVISION':
        return 'bg-sky-100 text-sky-800 border-sky-200';
      case 'ARCHIVADA':
        return 'bg-slate-100 text-slate-600 border-slate-200';
      default:
        return 'bg-amber-100 text-amber-800 border-amber-200';
    }
  };

  return (
    <div className="fixed inset-0 z-[80] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl max-h-[90vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center">
              <MessageSquarePlus className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <h3 className="text-sm font-black">Buzón de Sugerencias — Profesionales</h3>
              <p className="text-[11px] text-slate-300">
                Envía ideas, mejoras normativas, nuevos formatos o ajustes directamente al equipo AGAE.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('ENVIAR')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
              tab === 'ENVIAR'
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> Nueva Sugerencia
          </button>
          <button
            type="button"
            onClick={() => setTab('HISTORIAL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
              tab === 'HISTORIAL'
                ? 'bg-teal-700 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" /> Mis Sugerencias ({mySuggestions.length})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'ENVIAR' ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {sentSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    ¡Gracias por tu aporte! Tu sugerencia fue registrada en el buzón institucional de AGAE.
                  </span>
                </div>
              )}

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="text-slate-800">Profesional:</strong> {userName}
                </span>
                <span>
                  <strong className="text-slate-800">Empresa:</strong> {organization?.name || 'General'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Categoría</label>
                  <select
                    value={categoria}
                    onChange={e => setCategoria(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option>Mejora funcional</option>
                    <option>Nuevo formato / documento</option>
                    <option>Error o ajuste técnico</option>
                    <option>Actualización normativa</option>
                    <option>Experiencia de uso / Diseño</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Módulo</label>
                  <select
                    value={modulo}
                    onChange={e => setModulo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option>General / Plataforma</option>
                    <option>Plan de Emergencias / PON</option>
                    <option>Brigada de Emergencias</option>
                    <option>COPASST / Vigía SST</option>
                    <option>Comité de Convivencia (CCL)</option>
                    <option>Riesgos / IPERV</option>
                    <option>Inspecciones</option>
                    <option>Listado Maestro de Documentos</option>
                    <option>Capacitación / Inducción</option>
                    <option>Ambiental / PESV / ISO</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Prioridad</label>
                  <select
                    value={prioridad}
                    onChange={e => setPrioridad(e.target.value as 'BAJA' | 'MEDIA' | 'ALTA')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option value="BAJA">Baja</option>
                    <option value="MEDIA">Media</option>
                    <option value="ALTA">Alta</option>
                  </select>
                </div>
              </div>

              <div className="text-xs">
                <label className="block font-bold text-slate-700 mb-1">Asunto</label>
                <input
                  type="text"
                  required
                  value={asunto}
                  onChange={e => setAsunto(e.target.value)}
                  placeholder="Ej. Agregar filtro por sede en reportes de inspecciones"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="text-xs">
                <label className="block font-bold text-slate-700 mb-1">
                  Descripción detallada de la sugerencia
                </label>
                <textarea
                  rows={5}
                  required
                  value={mensaje}
                  onChange={e => setMensaje(e.target.value)}
                  placeholder="Describe qué te gustaría mejorar o implementar, en qué pantalla ocurre y cómo ayudaría en tu gestión diaria..."
                  className="w-full p-3 rounded-xl border border-slate-200 text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  disabled={submitting || !asunto.trim() || !mensaje.trim()}
                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 disabled:bg-slate-300 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Enviando...' : 'Enviar Sugerencia'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              {loadingList ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Cargando sugerencias...
                </div>
              ) : mySuggestions.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                  Aún no has enviado sugerencias desde esta cuenta.
                </div>
              ) : (
                mySuggestions.map(s => (
                  <div
                    key={s.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-black text-slate-900">{s.asunto}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${statusBadge(
                          s.estado
                        )}`}
                      >
                        {s.estado}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex flex-wrap gap-2">
                      <span>{s.categoria}</span>
                      <span>•</span>
                      <span>{s.modulo}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {s.fechaCreacion.slice(0, 10)}
                      </span>
                    </div>
                    <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{s.mensaje}</p>
                    {s.respuestaAdmin && (
                      <div className="p-2.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-900 text-[11px]">
                        <strong>Respuesta AGAE:</strong> {s.respuestaAdmin}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
