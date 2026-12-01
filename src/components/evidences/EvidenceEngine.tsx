'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  FileCheck2,
  UploadCloud,
  Search,
  Filter,
  FileText,
  Image as ImageIcon,
  Award,
  Link2,
  Plus,
  Eye,
  Download,
  Calendar,
  User,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  Layers,
  Tag,
  Check,
  X,
  RefreshCw,
  FolderOpen,
  Sliders,
  Shield
} from 'lucide-react';
import { Evidence, EvidenceEntityLink } from '@/types';

export const EvidenceEngine: React.FC = () => {
  const {
    evidences,
    addEvidence,
    validateEvidence,
    linkEvidenceToEntity,
    acpmActions,
    assets,
    sstStandards,
    findings,
    showNotification
  } = useApp();
  const { defaultSstLeader } = useMasterWorkerDefaults();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedEvidenceForDetail, setSelectedEvidenceForDetail] = useState<Evidence | null>(null);

  // New evidence form
  const [eTitle, setETitle] = useState('');
  const [eType, setEType] = useState<Evidence['fileType']>('IMAGE');
  const [eFileName, setEFileName] = useState('');
  const [eTags, setETags] = useState('');
  const [eInitialStatus, setEInitialStatus] = useState<'RECIBIDO' | 'VALIDADO'>('VALIDADO');
  const [eInitialValidator, setEInitialValidator] = useState(defaultSstLeader);
  const [eLinkType, setELinkType] = useState<'NONE' | 'ACPM' | 'ASSET' | 'STANDARD'>('NONE');
  const [eLinkTargetId, setELinkTargetId] = useState('');

  // Linking inside Detail Modal
  const [isLinkingNewEntity, setIsLinkingNewEntity] = useState(false);
  const [newLinkEntityType, setNewLinkEntityType] = useState<EvidenceEntityLink['entityType']>('ACPM');
  const [newLinkEntityId, setNewLinkEntityId] = useState('');
  const [newLinkCustomLabel, setNewLinkCustomLabel] = useState('');

  // Stats
  const totalCount = evidences.length;
  const validatedCount = evidences.filter(e => e.status === 'VALIDADO').length;
  const pendingCount = evidences.filter(e => e.status === 'RECIBIDO' || !e.status).length;
  const totalActiveLinks = evidences.reduce((acc, curr) => acc + (curr.linkedEntities?.length || curr.linkedEntityCount || 1), 0);

  const filtered = useMemo(() => {
    return evidences.filter(e => {
      if (filterType !== 'ALL' && e.fileType !== filterType) return false;
      if (filterStatus !== 'ALL') {
        const currentStatus = e.status || 'RECIBIDO';
        if (currentStatus !== filterStatus) return false;
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesTitle = (e.title || '').toLowerCase().includes(q);
        const matchesFile = (e.fileName || '').toLowerCase().includes(q);
        const matchesTags = e.tags?.some(t => t.toLowerCase().includes(q));
        const matchesValidator = e.validatedBy ? (e.validatedBy || '').toLowerCase().includes(q) : false;
        if (!matchesTitle && !matchesFile && !matchesTags && !matchesValidator) return false;
      }
      return true;
    });
  }, [evidences, filterType, filterStatus, searchTerm]);

  // Keep selected modal evidence updated with store state
  const activeDetailEvidence = useMemo(() => {
    if (!selectedEvidenceForDetail) return null;
    return evidences.find(e => e.id === selectedEvidenceForDetail.id) || selectedEvidenceForDetail;
  }, [evidences, selectedEvidenceForDetail]);

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eTitle || !eFileName) return;

    let initialLinks: EvidenceEntityLink[] = [];
    if (eLinkType === 'ACPM' && eLinkTargetId) {
      const target = acpmActions.find(a => a.id === eLinkTargetId);
      if (target) {
        initialLinks.push({
          entityType: 'ACPM',
          entityId: target.id,
          entityLabel: `${target.code} - ${target.title}`,
          linkedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
        });
      }
    } else if (eLinkType === 'ASSET' && eLinkTargetId) {
      const target = assets.find(a => a.id === eLinkTargetId);
      if (target) {
        initialLinks.push({
          entityType: 'ASSET',
          entityId: target.id,
          entityLabel: `${target.code} - ${target.name}`,
          linkedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
        });
      }
    } else if (eLinkType === 'STANDARD' && eLinkTargetId) {
      const target = sstStandards.find(s => s.code === eLinkTargetId);
      if (target) {
        initialLinks.push({
          entityType: 'STANDARD',
          entityId: target.code,
          entityLabel: `Estándar ${target.code} - ${target.title}`,
          linkedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
        });
      }
    }

    const created = addEvidence({
      title: eTitle,
      fileType: eType,
      fileName: eFileName,
      fileSize: '1.8 MB',
      uploadedBy: 'Ing. Carlos Mendoza (Líder SST)',
      url: eType === 'IMAGE' ? 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80' : '#',
      tags: eTags ? eTags.split(',').map(t => t.trim().toUpperCase()) : ['GENERAL', 'SST'],
      status: eInitialStatus,
      validatedBy: eInitialStatus === 'VALIDADO' ? eInitialValidator : undefined,
      validatedAt: eInitialStatus === 'VALIDADO' ? new Date().toISOString().replace('T', ' ').substring(0, 16) : undefined,
      linkedEntities: initialLinks
    });

    setShowUploadModal(false);
    setETitle('');
    setEFileName('');
    setETags('');
    setELinkType('NONE');
    setELinkTargetId('');
  };

  const handleDownload = (evidence: Evidence) => {
    // Generate safe mock download file
    const content = `AGAE SOLUTIONS - COMPROBANTE DE EVIDENCIA OFICIAL HSEQ\n\nID: ${evidence.id}\nTítulo: ${evidence.title}\nArchivo: ${evidence.fileName}\nTamaño: ${evidence.fileSize}\nEstado de Validación: ${evidence.status || 'RECIBIDO'}\nValidado por: ${evidence.validatedBy || 'Pendiente'}\nFecha: ${evidence.uploadedAt}\n\nVínculos Registrados:\n${(evidence.linkedEntities || []).map(l => `- [${l.entityType}] ${l.entityLabel} (${l.linkedAt})`).join('\n')}\n\nDocumento protegido y trazable conforme a Decreto 1072 de 2015 y Res. 0312 de 2019.`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = evidence.fileName.endsWith('.pdf') || evidence.fileName.endsWith('.jpg') ? `${evidence.fileName}.txt` : evidence.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showNotification(`Descargando «${evidence.fileName}»...`, 'success');
  };

  const handleToggleValidation = (evidenceId: string, currentStatus?: 'RECIBIDO' | 'VALIDADO') => {
    const nextStatus = currentStatus === 'VALIDADO' ? 'RECIBIDO' : 'VALIDADO';
    validateEvidence(evidenceId, 'Ing. Carlos Mendoza (Líder SST)', nextStatus);
  };

  const handleAddLinkInModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDetailEvidence) return;

    let targetLabel = newLinkCustomLabel;
    if (newLinkEntityType === 'ACPM' && newLinkEntityId) {
      const target = acpmActions.find(a => a.id === newLinkEntityId);
      if (target) targetLabel = `${target.code} - ${target.title}`;
    } else if (newLinkEntityType === 'ASSET' && newLinkEntityId) {
      const target = assets.find(a => a.id === newLinkEntityId);
      if (target) targetLabel = `${target.code} - ${target.name}`;
    } else if (newLinkEntityType === 'STANDARD' && newLinkEntityId) {
      const target = sstStandards.find(s => s.code === newLinkEntityId);
      if (target) targetLabel = `Estándar ${target.code} - ${target.title}`;
    } else if (newLinkEntityType === 'FINDING' && newLinkEntityId) {
      const target = findings.find(f => f.id === newLinkEntityId);
      if (target) targetLabel = `${target.code} - ${target.title}`;
    }

    if (!targetLabel) {
      showNotification('Por favor selecciona o especifica la entidad a vincular.', 'warning');
      return;
    }

    linkEvidenceToEntity(activeDetailEvidence.id, {
      entityType: newLinkEntityType,
      entityId: newLinkEntityId || `custom-${Date.now()}`,
      entityLabel: targetLabel,
      linkedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    });

    setIsLinkingNewEntity(false);
    setNewLinkEntityId('');
    setNewLinkCustomLabel('');
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Title & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-card p-4 sm:p-5 rounded-2xl border border-slate-300 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-teal-100 text-teal-800 border border-teal-200">
              <FileCheck2 className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Repositorio de Evidencias y Registros del SG-SST
              </h1>
              <p className="text-xs text-slate-600 mt-0.5">
                Conservación y control de registros y soportes de ejecución conforme al <strong>Decreto 1072 de 2015 Art. 2.2.4.6.12 y 2.2.4.6.13</strong>.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => setShowUploadModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-md hover:shadow-lg transition-all shrink-0 self-start sm:self-auto"
        >
          <UploadCloud className="w-4 h-4" />
          <span>+ Cargar Evidencia</span>
        </button>
      </div>

      {/* KPI Counters Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass-card p-3.5 rounded-xl border border-slate-300">
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">
            Total Evidencias
          </span>
          <div className="text-2xl font-black text-slate-900 mt-1">{totalCount}</div>
          <span className="text-[10px] text-slate-500 mt-0.5 block">Repositorio único</span>
        </div>

        <div className="glass-card p-3.5 rounded-xl border border-emerald-300 bg-emerald-50/40">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
              Validadas Técnicamente
            </span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-900 mt-1">{validatedCount}</div>
          <span className="text-[10px] text-emerald-700 font-medium mt-0.5 block">Conformidad probatoria</span>
        </div>

        <div className="glass-card p-3.5 rounded-xl border border-amber-300 bg-amber-50/40">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
              Pendientes de Validación
            </span>
            <Clock className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-900 mt-1">{pendingCount}</div>
          <span className="text-[10px] text-amber-700 font-medium mt-0.5 block">En revisión de SST</span>
        </div>

        <div className="glass-card p-3.5 rounded-xl border border-teal-300 bg-teal-50/40">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block">
              Vínculos Activos
            </span>
            <Link2 className="w-3.5 h-3.5 text-teal-600" />
          </div>
          <div className="text-2xl font-black text-teal-900 mt-1">{totalActiveLinks}</div>
          <span className="text-[10px] text-teal-700 font-medium mt-0.5 block">Interconexiones vivas</span>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-300 shadow-sm text-xs">
        <div className="flex items-center gap-2.5 flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Buscar por título, tag, archivo o validador..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-transparent text-slate-800 text-xs font-semibold focus:outline-none cursor-pointer"
            >
              <option value="ALL">Todos los Estados</option>
              <option value="VALIDADO">✓ Validadas</option>
              <option value="RECIBIDO">⏳ Pendientes (Recibidas)</option>
            </select>
          </div>

          {/* Type Filter */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-transparent text-slate-800 text-xs font-semibold focus:outline-none cursor-pointer"
            >
              <option value="ALL">Todos los Tipos</option>
              <option value="IMAGE">Fotografías</option>
              <option value="DOCUMENT">Documentos / Actas</option>
              <option value="CERTIFICATE">Certificados / Manifiestos</option>
              <option value="PDF">Archivos PDF</option>
            </select>
          </div>
        </div>
      </div>

      {/* Evidences Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(evidence => {
          const isValidated = evidence.status === 'VALIDADO';
          const links = evidence.linkedEntities || [];
          const linkCount = links.length > 0 ? links.length : (evidence.linkedEntityCount || 1);

          return (
            <div
              key={evidence.id}
              className={`glass-card rounded-2xl p-4 border transition-all flex flex-col justify-between group hover:shadow-md ${
                isValidated ? 'border-slate-300 hover:border-emerald-400' : 'border-amber-300 bg-amber-50/15 hover:border-amber-400'
              }`}
            >
              <div>
                {/* Header row: File type, Size & Validation Badge */}
                <div className="flex items-center justify-between mb-2.5">
                  <span className="flex items-center gap-1 text-[10px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-lg border border-teal-200">
                    {evidence.fileType === 'IMAGE' ? <ImageIcon className="w-3 h-3 text-teal-600" /> : <FileText className="w-3 h-3 text-teal-600" />}
                    <span>{evidence.fileType}</span>
                  </span>

                  {/* Status Badge: Validado vs Recibido */}
                  {isValidated ? (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-lg border border-emerald-300">
                      <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                      <span>Validado</span>
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-lg border border-amber-300">
                      <Clock className="w-3 h-3 text-amber-700" />
                      <span>Recibido</span>
                    </span>
                  )}
                </div>

                <h3 className="text-xs font-bold text-slate-900 line-clamp-2 mb-1 group-hover:text-teal-800 transition-colors">
                  {evidence.title}
                </h3>
                <p className="text-[11px] text-slate-500 font-mono truncate mb-2">
                  {evidence.fileName} • <span className="text-slate-400">{evidence.fileSize}</span>
                </p>

                {/* Validation details snippet */}
                {isValidated && evidence.validatedBy && (
                  <div className="text-[10px] text-emerald-800 bg-emerald-50/70 border border-emerald-200 rounded-lg p-1.5 mb-2 flex items-center justify-between">
                    <span className="truncate">Por: <strong>{evidence.validatedBy.split(' ')[0]} {evidence.validatedBy.split(' ')[1] || ''}</strong></span>
                    <span className="text-[9px] text-emerald-700 font-mono">{evidence.validatedAt?.substring(0, 10)}</span>
                  </div>
                )}

                {/* Polymorphic entity link chips */}
                <div className="space-y-1 mb-2.5">
                  <div className="text-[9px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    <Link2 className="w-2.5 h-2.5 text-teal-600" />
                    <span>Entidades Vinculadas ({linkCount}):</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {links.slice(0, 2).map((link, idx) => (
                      <span
                        key={idx}
                        className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-medium truncate max-w-[200px]"
                        title={link.entityLabel}
                      >
                        {link.entityLabel}
                      </span>
                    ))}
                    {links.length > 2 && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 font-bold">
                        +{links.length - 2} más
                      </span>
                    )}
                  </div>
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-1">
                  {evidence.tags?.map(tag => (
                    <span key={tag} className="text-[9px] px-1.5 py-0.2 rounded bg-slate-50 text-slate-600 border border-slate-200 font-mono">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Bottom Card Footer with Actions */}
              <div className="pt-3 mt-3 border-t border-slate-200 text-[10px] flex items-center justify-between gap-2">
                <div className="text-slate-500 truncate max-w-[110px]">
                  <span>{evidence.uploadedBy ? evidence.uploadedBy.split(' ')[0] : 'SST'}</span>
                  <span className="block text-[9px] text-slate-400 font-mono">{evidence.uploadedAt?.substring(0, 10)}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {/* Toggle validation button */}
                  <button
                    onClick={() => handleToggleValidation(evidence.id, evidence.status)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all border ${
                      isValidated
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                        : 'bg-amber-100 text-amber-900 border-amber-300 hover:bg-emerald-100 hover:text-emerald-900 hover:border-emerald-300'
                    }`}
                    title={isValidated ? 'Click para revertir a Recibido' : 'Click para validar técnicamente'}
                  >
                    {isValidated ? 'Validado ✓' : 'Validar'}
                  </button>

                  {/* Download button */}
                  <button
                    onClick={() => handleDownload(evidence)}
                    className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors"
                    title="Descargar archivo de evidencia"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>

                  {/* Detail & Polymorphic links modal button */}
                  <button
                    onClick={() => setSelectedEvidenceForDetail(evidence)}
                    className="p-1 rounded-lg bg-teal-100 hover:bg-teal-200 text-teal-800 border border-teal-300 transition-colors"
                    title="Ver detalle y gestionar vínculos"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* DETAIL & POLYMORPHIC LINKING MODAL */}
      {activeDetailEvidence && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-300 rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-teal-100 text-teal-800 border border-teal-200">
                  <FileCheck2 className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Ficha de Evidencia y Vínculos Polimórficos
                  </h3>
                  <p className="text-[11px] text-slate-600 font-mono">
                    ID: {activeDetailEvidence.id} • {activeDetailEvidence.fileName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedEvidenceForDetail(null);
                  setIsLinkingNewEntity(false);
                }}
                className="text-slate-500 hover:text-slate-800 p-1 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Validation Banner */}
            <div className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs ${
              activeDetailEvidence.status === 'VALIDADO'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}>
              <div className="flex items-center gap-2">
                {activeDetailEvidence.status === 'VALIDADO' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                ) : (
                  <Clock className="w-5 h-5 text-amber-700 shrink-0" />
                )}
                <div>
                  <span className="font-bold block">
                    {activeDetailEvidence.status === 'VALIDADO'
                      ? 'Evidencia con Idoneidad Probatoria Validada'
                      : 'Evidencia en Estado Recibido (Pendiente de Validación Formal)'}
                  </span>
                  <span className="text-[11px] text-slate-600 block">
                    {activeDetailEvidence.status === 'VALIDADO'
                      ? `Validada por: ${activeDetailEvidence.validatedBy} el ${activeDetailEvidence.validatedAt}`
                      : 'Requiere revisión técnica por el Responsable de SST para dar cierre a auditorías.'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleToggleValidation(activeDetailEvidence.id, activeDetailEvidence.status)}
                className={`px-3 py-1.5 rounded-xl font-bold text-xs shrink-0 transition-all ${
                  activeDetailEvidence.status === 'VALIDADO'
                    ? 'bg-white text-emerald-900 border border-emerald-300 hover:bg-emerald-100'
                    : 'bg-emerald-700 hover:bg-emerald-800 text-white shadow'
                }`}
              >
                {activeDetailEvidence.status === 'VALIDADO' ? 'Revertir a Recibido' : 'Validar Ahora ✓'}
              </button>
            </div>

            {/* Metadata Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Tipo de Archivo</span>
                <span className="font-bold text-slate-800">{activeDetailEvidence.fileType}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Tamaño</span>
                <span className="font-mono text-slate-800">{activeDetailEvidence.fileSize}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Cargado Por</span>
                <span className="font-medium text-slate-800 truncate block">{activeDetailEvidence.uploadedBy}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Fecha de Carga</span>
                <span className="font-mono text-slate-800">{activeDetailEvidence.uploadedAt}</span>
              </div>
            </div>

            {/* Preview Section */}
            {activeDetailEvidence.fileType === 'IMAGE' && activeDetailEvidence.url && activeDetailEvidence.url !== '#' && (
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900 flex items-center justify-center max-h-56">
                <img
                  src={activeDetailEvidence.url}
                  alt={activeDetailEvidence.title}
                  className="w-full h-full object-cover max-h-56"
                />
              </div>
            )}

            {/* Polymorphic Links Section */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-teal-700" />
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Vínculos Polimórficos Activos ({activeDetailEvidence.linkedEntities?.length || 0})
                  </h4>
                </div>

                {!isLinkingNewEntity && (
                  <button
                    onClick={() => setIsLinkingNewEntity(true)}
                    className="flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800 bg-teal-50 hover:bg-teal-100 px-2.5 py-1 rounded-lg border border-teal-200 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Vincular a otra entidad</span>
                  </button>
                )}
              </div>

              {/* Form to add a new polymorphic link without duplicating file */}
              {isLinkingNewEntity && (
                <form onSubmit={handleAddLinkInModal} className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-300 space-y-3 text-xs animate-in fade-in">
                  <div className="font-bold text-teal-950 flex items-center justify-between">
                    <span>Vincular este archivo a una nueva entidad operativa:</span>
                    <button
                      type="button"
                      onClick={() => setIsLinkingNewEntity(false)}
                      className="text-slate-500 hover:text-slate-800"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Módulo / Tipo de Entidad</label>
                      <select
                        value={newLinkEntityType}
                        onChange={(e) => {
                          setNewLinkEntityType(e.target.value as any);
                          setNewLinkEntityId('');
                        }}
                        className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800"
                      >
                        <option value="ACPM">Acción ACPM</option>
                        <option value="ASSET">Activo Compartido</option>
                        <option value="STANDARD">Estándar Mínimo (Res. 0312)</option>
                        <option value="FINDING">Hallazgo Central</option>
                        <option value="AUDIT">Auditoría / Inspección</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Seleccionar Registro Específico</label>
                      {newLinkEntityType === 'ACPM' && (
                        <select
                          value={newLinkEntityId}
                          onChange={(e) => setNewLinkEntityId(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800"
                        >
                          <option value="">-- Seleccionar ACPM --</option>
                          {acpmActions.map(a => (
                            <option key={a.id} value={a.id}>{a.code} - {a.title.slice(0, 40)}...</option>
                          ))}
                        </select>
                      )}

                      {newLinkEntityType === 'ASSET' && (
                        <select
                          value={newLinkEntityId}
                          onChange={(e) => setNewLinkEntityId(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800"
                        >
                          <option value="">-- Seleccionar Activo --</option>
                          {assets.map(a => (
                            <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
                          ))}
                        </select>
                      )}

                      {newLinkEntityType === 'STANDARD' && (
                        <select
                          value={newLinkEntityId}
                          onChange={(e) => setNewLinkEntityId(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800"
                        >
                          <option value="">-- Seleccionar Estándar --</option>
                          {sstStandards.slice(0, 20).map(s => (
                            <option key={s.code} value={s.code}>{s.code} - {s.title.slice(0, 45)}...</option>
                          ))}
                        </select>
                      )}

                      {newLinkEntityType === 'FINDING' && (
                        <select
                          value={newLinkEntityId}
                          onChange={(e) => setNewLinkEntityId(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800"
                        >
                          <option value="">-- Seleccionar Hallazgo --</option>
                          {findings.map(f => (
                            <option key={f.id} value={f.id}>{f.code} - {f.title.slice(0, 40)}...</option>
                          ))}
                        </select>
                      )}

                      {newLinkEntityType === 'AUDIT' && (
                        <input
                          type="text"
                          value={newLinkCustomLabel}
                          onChange={(e) => setNewLinkCustomLabel(e.target.value)}
                          placeholder="Ej: Auditoría Trimestral Fontibón"
                          className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800"
                        />
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsLinkingNewEntity(false)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-3.5 py-1 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-bold flex items-center gap-1 shadow"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      Vincular sin duplicar
                    </button>
                  </div>
                </form>
              )}

              {/* Links Table */}
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {(activeDetailEvidence.linkedEntities || []).length === 0 ? (
                  <div className="p-3 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                    No hay vínculos adicionales asociados a esta evidencia.
                  </div>
                ) : (
                  (activeDetailEvidence.linkedEntities || []).map((link, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-800 text-[10px] font-bold border border-teal-200">
                          {link.entityType}
                        </span>
                        <span className="font-semibold text-slate-800 truncate" title={link.entityLabel}>
                          {link.entityLabel}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono shrink-0 ml-2">
                        {link.linkedAt}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => handleDownload(activeDetailEvidence)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold border border-slate-300 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar Archivo Oficial</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedEvidenceForDetail(null)}
                className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL UPLOAD NEW EVIDENCE */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleUpload} className="bg-white border border-slate-300 rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-teal-100 text-teal-800">
                  <UploadCloud className="w-4 h-4" />
                </span>
                <h2 className="text-sm font-bold text-slate-900">Cargar Nueva Evidencia Central</h2>
              </div>
              <button type="button" onClick={() => setShowUploadModal(false)} className="text-slate-500 hover:text-slate-800 font-bold">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Título Descriptivo *</label>
                <input
                  type="text"
                  required
                  value={eTitle}
                  onChange={(e) => setETitle(e.target.value)}
                  placeholder="Ej: Registro Fotográfico Cierre Extintor Bahía 2..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2 text-slate-800 focus:outline-none focus:border-teal-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tipo de Archivo</label>
                  <select
                    value={eType}
                    onChange={(e) => setEType(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2 text-slate-800"
                  >
                    <option value="IMAGE">Fotografía (JPG / PNG)</option>
                    <option value="DOCUMENT">Documento / Acta (PDF / DOC)</option>
                    <option value="CERTIFICATE">Certificado Oficial (PDF)</option>
                    <option value="PDF">Documento PDF</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Nombre de Archivo *</label>
                  <input
                    type="text"
                    required
                    value={eFileName}
                    onChange={(e) => setEFileName(e.target.value)}
                    placeholder="Ej: evidencia_marzo_2026.pdf"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2 text-slate-800 font-mono"
                  />
                </div>
              </div>

              {/* Status and Validation Toggle on upload */}
              <div className="grid grid-cols-2 gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Estado de Idoneidad</label>
                  <select
                    value={eInitialStatus}
                    onChange={(e) => setEInitialStatus(e.target.value as any)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800 font-bold"
                  >
                    <option value="VALIDADO">✓ Validado (Aprobado SST)</option>
                    <option value="RECIBIDO">⏳ Recibido (Pendiente)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Profesional Validador</label>
                  <MasterWorkerDropdown
                    value={eInitialValidator}
                    onChange={setEInitialValidator}
                    className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800"
                  />
                </div>
              </div>

              {/* Initial Polymorphic Link */}
              <div className="p-2.5 rounded-xl bg-teal-50/70 border border-teal-200 space-y-2">
                <span className="font-bold text-teal-950 block">Vinculación Inicial Inmediata:</span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-600 block mb-0.5">Vincular a:</label>
                    <select
                      value={eLinkType}
                      onChange={(e) => {
                        setELinkType(e.target.value as any);
                        setELinkTargetId('');
                      }}
                      className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800 text-xs"
                    >
                      <option value="NONE">Sin vincular ahora</option>
                      <option value="ACPM">Acción ACPM</option>
                      <option value="ASSET">Activo Compartido</option>
                      <option value="STANDARD">Estándar Mínimo SST</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-600 block mb-0.5">Seleccionar destino:</label>
                    {eLinkType === 'ACPM' && (
                      <select
                        value={eLinkTargetId}
                        onChange={(e) => setELinkTargetId(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800 text-xs"
                      >
                        <option value="">-- ACPM --</option>
                        {acpmActions.map(a => (
                          <option key={a.id} value={a.id}>{a.code} - {a.title.slice(0, 30)}...</option>
                        ))}
                      </select>
                    )}

                    {eLinkType === 'ASSET' && (
                      <select
                        value={eLinkTargetId}
                        onChange={(e) => setELinkTargetId(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800 text-xs"
                      >
                        <option value="">-- Activo --</option>
                        {assets.map(a => (
                          <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
                        ))}
                      </select>
                    )}

                    {eLinkType === 'STANDARD' && (
                      <select
                        value={eLinkTargetId}
                        onChange={(e) => setELinkTargetId(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-slate-800 text-xs"
                      >
                        <option value="">-- Estándar --</option>
                        {sstStandards.slice(0, 20).map(s => (
                          <option key={s.code} value={s.code}>{s.code} - {s.title.slice(0, 30)}...</option>
                        ))}
                      </select>
                    )}

                    {eLinkType === 'NONE' && (
                      <div className="p-1.5 text-[11px] text-slate-500 italic bg-white/60 rounded-lg border border-slate-200">
                        Podrás vincularlo después
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Etiquetas (Separadas por coma)</label>
                <input
                  type="text"
                  value={eTags}
                  onChange={(e) => setETags(e.target.value)}
                  placeholder="Ej: SST, INSPECCION, EXTINTORES, BAHIA2"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2 text-slate-800 focus:outline-none focus:border-teal-600"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow transition-colors"
              >
                Guardar en Repositorio
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
