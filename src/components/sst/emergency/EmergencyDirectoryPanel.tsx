'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  MapPin,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  Trash2
} from 'lucide-react';
import {
  EmergencyDirectoryCategory,
  EmergencyDirectoryContact
} from '@/types/emergency-management';

interface EmergencyDirectoryPanelProps {
  sites: Array<{ id: string; name: string; city?: string; address?: string }>;
  contacts: EmergencyDirectoryContact[];
  selectedSiteName?: string;
  onSelectSiteName?: (siteName: string) => void;
  onSaveContact: (contact: EmergencyDirectoryContact) => void;
  onDeleteContact: (id: string) => void;
  compact?: boolean;
}

const CATEGORY_LABELS: Record<EmergencyDirectoryCategory, string> = {
  BOMBEROS: 'Bomberos',
  AMBULANCIA: 'Ambulancias',
  POLICIA: 'Policía',
  CENTRO_MEDICO: 'Centro Médico',
  IPS: 'IPS / Urgencias',
  ARL: 'ARL',
  BRIGADA_INTERNA: 'Brigada Interna',
  RESPONSABLE_SST: 'Responsable SST',
  OTRO: 'Otro Apoyo'
};

export const EmergencyDirectoryPanel: React.FC<EmergencyDirectoryPanelProps> = ({
  sites,
  contacts,
  selectedSiteName,
  onSelectSiteName,
  onSaveContact,
  onDeleteContact,
  compact = false
}) => {
  const siteOptions = useMemo(() => {
    const names = sites.map(s => s.name).filter(Boolean);
    return names.length > 0 ? names : ['Sede Principal'];
  }, [sites]);

  const [localSite, setLocalSite] = useState(selectedSiteName || siteOptions[0]);
  const activeSite = selectedSiteName || localSite;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState<EmergencyDirectoryCategory>('BOMBEROS');
  const [entityName, setEntityName] = useState('');
  const [phone, setPhone] = useState('');
  const [alternativePhone, setAlternativePhone] = useState('');
  const [address, setAddress] = useState('');
  const [verifiedByProfessional, setVerifiedByProfessional] = useState(false);

  const siteContacts = useMemo(
    () => contacts.filter(c => c.siteName === activeSite),
    [contacts, activeSite]
  );

  const resetForm = () => {
    setEditingId(null);
    setCategory('BOMBEROS');
    setEntityName('');
    setPhone('');
    setAlternativePhone('');
    setAddress('');
    setVerifiedByProfessional(false);
  };

  const handleEdit = (c: EmergencyDirectoryContact) => {
    setEditingId(c.id);
    setCategory(c.category);
    setEntityName(c.entityName);
    setPhone(c.phone);
    setAlternativePhone(c.alternativePhone || '');
    setAddress(c.address || '');
    setVerifiedByProfessional(Boolean(c.verifiedByProfessional));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entityName.trim()) return;
    onSaveContact({
      id: editingId || `dir-${Date.now()}`,
      siteName: activeSite,
      category,
      entityName: entityName.trim(),
      phone: phone.trim(),
      alternativePhone: alternativePhone.trim() || undefined,
      address: address.trim() || undefined,
      verifiedByProfessional: Boolean(verifiedByProfessional && phone.trim().length > 0),
      updatedAt: new Date().toISOString()
    });
    resetForm();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Phone className="w-4 h-4 text-emerald-600" />
            <span>Directorio de Emergencias por Sede</span>
          </h3>
          <p className="text-xs text-slate-500">
            Registra y verifica los números reales de la sede. Nunca se inventan teléfonos y se reutilizan automáticamente en todos los PON de esta sede.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 text-xs">
          <Building2 className="w-4 h-4 text-slate-400" />
          <select
            value={activeSite}
            onChange={e => {
              setLocalSite(e.target.value);
              onSelectSiteName?.(e.target.value);
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 font-bold text-slate-800"
          >
            {siteOptions.map(name => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Formulario de registro / edición */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs bg-slate-50/80 p-3.5 rounded-xl border border-slate-200">
        <div>
          <label className="block font-bold text-slate-700 mb-1">Entidad / Tipo</label>
          <select
            value={category}
            onChange={e => setCategory(e.target.value as EmergencyDirectoryCategory)}
            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
          >
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label className="block font-bold text-slate-700 mb-1">Nombre / Entidad *</label>
          <input
            type="text"
            required
            value={entityName}
            onChange={e => setEntityName(e.target.value)}
            placeholder="Ej: Estación de Bomberos Zona Centro / ARL Sura"
            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Teléfono Principal</label>
          <input
            type="text"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            placeholder="Ingresado por profesional"
            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Contacto Alternativo</label>
          <input
            type="text"
            value={alternativePhone}
            onChange={e => setAlternativePhone(e.target.value)}
            placeholder="Extensión / Celular"
            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Dirección / Ubicación</label>
          <input
            type="text"
            value={address}
            onChange={e => setAddress(e.target.value)}
            placeholder="Dirección física"
            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center justify-between gap-2 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={verifiedByProfessional}
              onChange={e => setVerifiedByProfessional(e.target.checked)}
            />
            <span>Número verificado por el profesional SST (listo para publicar en PON)</span>
          </label>
          <div className="flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-bold cursor-pointer"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingId ? 'Actualizar Contacto' : 'Agregar al Directorio'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Lista de contactos de la sede */}
      {siteContacts.length === 0 ? (
        <div className="p-5 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
          No hay contactos registrados para <strong>{activeSite}</strong>. Agrega los números reales de Bomberos, Ambulancia, Policía, ARL, IPS y Brigada Interna.
        </div>
      ) : (
        <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'} gap-2.5 text-xs`}>
          {siteContacts.map(c => (
            <div
              key={c.id}
              className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex items-start justify-between gap-2"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-800 text-[10px] font-extrabold">
                    {CATEGORY_LABELS[c.category]}
                  </span>
                  {c.verifiedByProfessional && c.phone ? (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold inline-flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> Verificado
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold inline-flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Pendiente validar
                    </span>
                  )}
                </div>
                <div className="font-bold text-slate-900 truncate">{c.entityName}</div>
                <div className="text-slate-700 font-mono">
                  Tel: {c.phone || 'Pendiente de registro'}
                  {c.alternativePhone ? ` • Alt: ${c.alternativePhone}` : ''}
                </div>
                {c.address && (
                  <div className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{c.address}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleEdit(c)}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                  title="Editar"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteContact(c.id)}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                  title="Eliminar"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
