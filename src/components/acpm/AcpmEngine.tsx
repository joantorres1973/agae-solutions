'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  Filter,
  Plus,
  Search,
  FileCheck,
  ShieldAlert,
  ArrowRight,
  Eye,
  History,
  Check,
  X,
  UploadCloud,
  FileText,
  AlertCircle,
  Download,
  Trash2,
  Upload,
  Link as LinkIcon,
  Image as ImageIcon
} from 'lucide-react';
import { AcpmAction, AcpmStatus, Finding, ModuleType, Evidence } from '@/types';

export const AcpmEngine: React.FC = () => {
  const {
    acpmActions,
    findings,
    evidences,
    updateAcpmStatus,
    addAcpmRootCause,
    attachEvidenceToAcpm,
    uploadAndAttachEvidenceToAcpm,
    detachEvidenceFromAcpm,
    verifyAcpmEfficacy,
    createManualAcpm,
    showNotification
  } = useApp();

  const [selectedAcpmId, setSelectedAcpmId] = useState<string>(acpmActions[0]?.id || '');
  const selectedAcpm = useMemo(() => {
    return acpmActions.find(a => a.id === selectedAcpmId) || acpmActions[0] || null;
  }, [acpmActions, selectedAcpmId]);

  const [filterModule, setFilterModule] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [activeTabSub, setActiveTabSub] = useState<'ACTIONS' | 'FINDINGS'>('ACTIONS');

  // Modal states
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyNotes, setVerifyNotes] = useState('');
  const [verifyResult, setVerifyResult] = useState<'EFICAZ' | 'NO_EFICAZ'>('EFICAZ');

  // Evidence modal state
  const [showEvidenceModal, setShowEvidenceModal] = useState<boolean>(false);
  const [evidenceTab, setEvidenceTab] = useState<'UPLOAD' | 'EXISTING'>('UPLOAD');
  const [evidenceTitle, setEvidenceTitle] = useState<string>('');
  const [evidenceType, setEvidenceType] = useState<'IMAGE' | 'PDF' | 'DOCUMENT' | 'CERTIFICATE'>('PDF');
  const [evidenceFileName, setEvidenceFileName] = useState<string>('');
  const [evidenceFileSize, setEvidenceFileSize] = useState<string>('');
  const [evidenceFileUrl, setEvidenceFileUrl] = useState<string>('');
  const [evidenceUploadedBy, setEvidenceUploadedBy] = useState<string>('Ing. Carlos Mendoza (Líder SST)');
  const [evidenceTags, setEvidenceTags] = useState<string>('ACPM, Evidencia, Cierre');
  const [existingEvidenceSearch, setExistingEvidenceSearch] = useState<string>('');

  // Modal new action
  const [showNewModal, setShowNewModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newModule, setNewModule] = useState<ModuleType>('SST');
  const [newRequirement, setNewRequirement] = useState('');
  const [newImmediate, setNewImmediate] = useState('');
  const [newCorrective, setNewCorrective] = useState('');
  const [newResponsible, setNewResponsible] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [newPriority, setNewPriority] = useState<'ALTA' | 'MEDIA' | 'BAJA'>('ALTA');

  // Filtered lists
  const filteredAcpm = acpmActions.filter(a => {
    if (filterModule !== 'ALL' && a.originModule !== filterModule) return false;
    if (filterStatus !== 'ALL' && a.status !== filterStatus) return false;
    return true;
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setEvidenceFileName(file.name);
    const sizeKb = Math.round(file.size / 1024);
    const sizeStr = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
    setEvidenceFileSize(sizeStr);

    if (!evidenceTitle) {
      setEvidenceTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '));
    }

    if (file.type.includes('image')) {
      setEvidenceType('IMAGE');
    } else if (file.type.includes('pdf')) {
      setEvidenceType('PDF');
    } else if (file.name.includes('cert') || file.name.includes('diploma')) {
      setEvidenceType('CERTIFICATE');
    } else {
      setEvidenceType('DOCUMENT');
    }

    const reader = new FileReader();
    reader.onload = () => {
      setEvidenceFileUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAcpm) return;
    if (!evidenceTitle.trim()) {
      showNotification('Por favor ingrese un título para la evidencia', 'warning');
      return;
    }

    const fileName = evidenceFileName || `${evidenceTitle.toLowerCase().replace(/\s+/g, '-')}.pdf`;
    const fileSize = evidenceFileSize || '1.2 MB';
    const url = evidenceFileUrl || `data:application/pdf;base64,mock_${Date.now()}`;
    const tags = evidenceTags.split(',').map(t => t.trim()).filter(Boolean);

    uploadAndAttachEvidenceToAcpm(selectedAcpm.id, {
      title: evidenceTitle.trim(),
      fileType: evidenceType,
      fileName,
      fileSize,
      uploadedBy: evidenceUploadedBy,
      url,
      tags
    });

    setShowEvidenceModal(false);
    setEvidenceTitle('');
    setEvidenceFileName('');
    setEvidenceFileSize('');
    setEvidenceFileUrl('');
  };

  const getStatusBadge = (status: AcpmStatus) => {
    switch (status) {
      case 'CERRADA':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-50 text-emerald-700 border border-emerald-200">CERRADA (EFICAZ)</span>;
      case 'PENDIENTE_VERIFICACION':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-purple-50 text-purple-700 border border-purple-200">POR VERIFICAR</span>;
      case 'EN_EJECUCION':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-sky-50 text-sky-700 border border-sky-200">EN EJECUCIÓN</span>;
      case 'EN_ANALISIS':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-50 text-amber-700 border border-amber-200">EN ANÁLISIS DE CAUSA</span>;
      case 'REABIERTA':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-rose-50 text-rose-700 border border-rose-200">REABIERTA (NO EFICAZ)</span>;
      default:
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-slate-100 text-slate-700 border border-slate-300">ABIERTA</span>;
    }
  };

  const handleCreateAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newResponsible) return;

    createManualAcpm({
      findingId: `find-manual-${Date.now()}`,
      findingCode: `MANUAL-${Date.now().toString().slice(-4)}`,
      title: newTitle,
      originModule: newModule,
      associatedRequirement: newRequirement || 'Norma aplicable del Sistema de Gestión',
      causeAnalysisMethod: '5_WHY',
      rootCauses: ['Pendiente de investigación de causa raíz'],
      immediateAction: newImmediate || 'Corrección inmediata',
      correctiveAction: newCorrective || 'Acción de fondo para eliminar causa',
      responsibleName: newResponsible,
      responsibleEmail: 'responsable@andina.com.co',
      dueDate: newDueDate || '2026-04-30',
      priority: newPriority,
      status: 'ABIERTA',
      evidences: []
    });

    setShowNewModal(false);
    setNewTitle('');
    setNewRequirement('');
    setNewImmediate('');
    setNewCorrective('');
    setNewResponsible('');
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Title & Stats Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-card p-4 rounded-xl border border-slate-300">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-rose-100 text-rose-700 border border-rose-200">
              <AlertOctagon className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900">
              Matriz Central ACPM & Motor de Hallazgos
            </h1>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Gestión integral de Acciones Correctivas, Preventivas y de Mejora. Trazabilidad completa desde el origen hasta el cierre verificado con evidencia.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex rounded-lg bg-slate-50 p-0.5 border border-slate-300">
            <button
              onClick={() => setActiveTabSub('ACTIONS')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTabSub === 'ACTIONS' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Matriz ACPM ({acpmActions.length})
            </button>
            <button
              onClick={() => setActiveTabSub('FINDINGS')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTabSub === 'FINDINGS' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hallazgos Transversales ({findings.length})
            </button>
          </div>

          <button
            onClick={() => setShowNewModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-lg shadow-rose-600/20 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            Nueva ACPM
          </button>
        </div>
      </div>

      {activeTabSub === 'ACTIONS' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Actions List & Filters */}
          <div className="lg:col-span-5 space-y-3">
            {/* Filter controls */}
            <div className="flex items-center gap-2 text-xs">
              <select
                value={filterModule}
                onChange={(e) => setFilterModule(e.target.value)}
                className="bg-slate-50 border border-slate-300 text-slate-800 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-teal-500"
              >
                <option value="ALL">Todos los Módulos</option>
                <option value="SST">SG-SST</option>
                <option value="ENVIRONMENTAL">Ambiental</option>
                <option value="PESV">Seguridad Vial (PESV)</option>
                <option value="ISO_9001">ISO 9001 / HLS</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="bg-slate-50 border border-slate-300 text-slate-800 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-teal-500"
              >
                <option value="ALL">Todos los Estados</option>
                <option value="ABIERTA">Abierta</option>
                <option value="EN_EJECUCION">En Ejecución</option>
                <option value="PENDIENTE_VERIFICACION">Por Verificar</option>
                <option value="CERRADA">Cerrada (Eficaz)</option>
              </select>
            </div>

            {/* List */}
            <div className="space-y-2.5 max-h-[700px] overflow-y-auto pr-1">
              {filteredAcpm.map((action) => {
                const isSelected = selectedAcpm?.id === action.id;
                return (
                  <div
                    key={action.id}
                    onClick={() => setSelectedAcpmId(action.id)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-100 border-teal-200 shadow-md shadow-teal-500/10'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-teal-700">{action.code}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-300">
                          {action.originModule}
                        </span>
                      </div>
                      {getStatusBadge(action.status)}
                    </div>

                    <h2 className="text-xs font-bold text-slate-800 line-clamp-1">{action.title}</h2>
                    <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">{action.correctiveAction}</p>

                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-200 text-[10px] text-slate-600">
                      <span>Resp: <strong className="text-slate-700">{action.responsibleName}</strong></span>
                      <span className="flex items-center gap-1 text-amber-700 font-medium">
                        <Clock className="w-3 h-3" /> Vence: {action.dueDate}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Detailed Action Workspace & Efficacy Verification */}
          <div className="lg:col-span-7">
            {selectedAcpm ? (
              <div className="glass-card rounded-xl p-5 border border-slate-300 space-y-4">
                {/* Header detail */}
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-200">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-black text-teal-700">{selectedAcpm.code}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300">
                        Origen: {selectedAcpm.findingCode}
                      </span>
                      {getStatusBadge(selectedAcpm.status)}
                    </div>
                    <h2 className="text-base font-bold text-slate-900 mt-1">{selectedAcpm.title}</h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Requisito: <strong className="text-slate-700">{selectedAcpm.associatedRequirement}</strong>
                    </p>
                  </div>

                  {/* Verification action button */}
                  {selectedAcpm.status !== 'CERRADA' && (
                    <button
                      onClick={() => setShowVerifyModal(true)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition-all"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Verificar Eficacia
                    </button>
                  )}
                </div>

                {/* Analysis of root cause */}
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-teal-700 uppercase tracking-wider">
                      Análisis de Causa Raíz ({selectedAcpm.causeAnalysisMethod})
                    </span>
                    <span className="text-[10px] text-slate-600">Metodología Formal</span>
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside">
                    {selectedAcpm.rootCauses.map((cause, idx) => (
                      <li key={idx} className="leading-relaxed">{cause}</li>
                    ))}
                  </ul>
                </div>

                {/* Action plans */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block mb-1">
                      Acción Inmediata (Corrección)
                    </span>
                    <p className="text-slate-800">{selectedAcpm.immediateAction}</p>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block mb-1">
                      Acción Correctiva (Elimina Causa)
                    </span>
                    <p className="text-slate-800">{selectedAcpm.correctiveAction}</p>
                  </div>
                </div>

                {/* Evidences Attached (Principio: La acción no se cierra sin evidencia) */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <FileCheck className="w-4 h-4 text-teal-700" />
                        Evidencias de Cumplimiento Asociadas ({selectedAcpm.evidences.length})
                      </span>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Soportes probatorios exigidos por Dec. 1072 Art. 2.2.4.6.33 para verificación de eficacia.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowEvidenceModal(true);
                        setEvidenceTab('UPLOAD');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                    >
                      <Plus className="w-3.5 h-3.5 text-teal-600" />
                      <span>+ Cargar o Vincular Evidencia</span>
                    </button>
                  </div>

                  {selectedAcpm.evidences.length === 0 ? (
                    <div className="p-4 text-center rounded-xl border border-dashed border-slate-300 bg-white text-xs text-slate-500 space-y-1">
                      <p className="font-semibold text-slate-700">Sin evidencias vinculadas aún</p>
                      <p className="text-[11px]">No es posible cerrar formalmente esta acción sin adjuntar el soporte objetivo de campo.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setShowEvidenceModal(true);
                          setEvidenceTab('UPLOAD');
                        }}
                        className="mt-1 text-teal-700 hover:text-teal-900 font-bold underline inline-block"
                      >
                        Subir primer soporte ahora
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {selectedAcpm.evidences.map((evi) => (
                        <div key={evi.id} className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200 text-xs gap-3 shadow-xs hover:border-slate-300 transition-all">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="p-2 rounded-lg bg-teal-50 text-teal-700 border border-teal-100 shrink-0">
                              {evi.fileType === 'IMAGE' ? (
                                <ImageIcon className="w-4 h-4" />
                              ) : (
                                <FileText className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate">{evi.title}</div>
                              <div className="text-[10px] text-slate-500 truncate">
                                {evi.fileName} • {evi.fileSize} • Subido por: {evi.uploadedBy || 'Responsable HSEQ'}
                              </div>
                              {evi.tags && evi.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {evi.tags.map((t, tidx) => (
                                    <span key={tidx} className="text-[9px] bg-slate-100 border border-slate-200 text-slate-600 px-1.5 py-0.2 rounded font-medium">
                                      {t}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[10px] text-emerald-800 font-bold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Validado
                            </span>
                            {evi.url && (
                              <a
                                href={evi.url}
                                download={evi.fileName}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition-colors"
                                title="Descargar / Abrir soporte"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => detachEvidenceFromAcpm(selectedAcpm.id, evi.id)}
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer"
                              title="Desvincular evidencia"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Verification Result Banner (if verified) */}
                {selectedAcpm.verificationResult && (
                  <div className={`p-3.5 rounded-xl border ${
                    selectedAcpm.verificationResult === 'EFICAZ'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        Resultado de Verificación de Eficacia: {selectedAcpm.verificationResult}
                      </span>
                      <span className="text-[10px] opacity-80">{selectedAcpm.verifiedAt}</span>
                    </div>
                    <p className="text-xs leading-relaxed">{selectedAcpm.verificationNotes}</p>
                    <span className="text-[10px] font-medium block mt-1 opacity-70">
                      Verificado por: {selectedAcpm.verifiedBy}
                    </span>
                  </div>
                )}

                {/* Audit Trail / Inmutable History */}
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-2">
                    <History className="w-3.5 h-3.5 text-teal-700" />
                    Historial Trazable e Inmutable de Auditoría
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {selectedAcpm.history.map((hist) => (
                      <div key={hist.id} className="p-2 rounded bg-slate-50 border border-slate-200 text-[11px] text-slate-700 flex items-start justify-between gap-2">
                        <div>
                          <strong className="text-slate-900">{hist.userName}</strong>: {hist.action}
                          {hist.comment && <div className="text-slate-600 text-[10px] mt-0.5 italic">"{hist.comment}"</div>}
                        </div>
                        <span className="text-[9px] text-slate-600 shrink-0">{hist.timestamp}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="glass-card rounded-xl p-10 text-center text-slate-600 text-xs">
                Seleccione una acción ACPM para ver su trazabilidad
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Findings list view */
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {findings.map((f) => (
              <div key={f.id} className="glass-card rounded-xl p-4 border border-slate-300 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs font-bold text-teal-700">{f.code}</span>
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                      f.severity === 'CRITICA' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                      f.severity === 'MAYOR' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                      'bg-slate-100 text-slate-700 border border-slate-300'
                    }`}>
                      {f.severity}
                    </span>
                  </div>

                  <h3 className="text-xs font-bold text-slate-900 mb-1">{f.title}</h3>
                  <p className="text-[11px] text-slate-600 mb-2">{f.description}</p>
                  
                  {f.sharedAssetName && (
                    <div className="text-[10px] text-teal-700 bg-teal-50 px-2 py-1 rounded border border-teal-200 mb-2">
                      Activo Vinculado: <strong>{f.sharedAssetName}</strong>
                    </div>
                  )}

                  <div className="text-[10px] text-slate-600">
                    <div>Origen: <strong>{f.originType}</strong> ({f.originDetail})</div>
                    <div>Criterio: {f.legalCriterion}</div>
                  </div>
                </div>

                <div className="mt-4 pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 font-mono text-[10px]">{f.createdAt}</span>
                  {(() => {
                    const linkedAction = acpmActions.find(a => a.findingId === f.id || a.findingCode === f.code);
                    if (linkedAction) {
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAcpmId(linkedAction.id);
                            setActiveTabSub('ACTIONS');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold border border-teal-200 text-[10px] flex items-center gap-1 transition-all cursor-pointer shadow-xs"
                          title="Abrir y gestionar acción en Matriz ACPM"
                        >
                          <span>Ver en Matriz ACPM ({linkedAction.code})</span>
                          <ArrowRight className="w-3 h-3 text-teal-600" />
                        </button>
                      );
                    }
                    return (
                      <span className="text-slate-700 font-semibold bg-slate-100 px-2 py-0.5 rounded text-[10px]">
                        {f.status}
                      </span>
                    );
                  })()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Verification Efficacy Modal */}
      {showVerifyModal && selectedAcpm && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-50 border border-slate-300 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                Verificación de Eficacia — {selectedAcpm.code}
              </h2>
              <button onClick={() => setShowVerifyModal(false)} className="text-slate-600 hover:text-slate-900">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-700">
              Según las normas ISO y el Decreto 1072, el cierre formal requiere validar en campo que la causa raíz fue efectivamente eliminada.
            </p>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">Calificación de la Verificación</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setVerifyResult('EFICAZ')}
                  className={`p-3 rounded-lg border text-xs font-bold text-center transition-all ${
                    verifyResult === 'EFICAZ'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                      : 'bg-slate-100 border-slate-300 text-slate-600'
                  }`}
                >
                  ✓ EFICAZ (Cerrar Acción)
                </button>

                <button
                  type="button"
                  onClick={() => setVerifyResult('NO_EFICAZ')}
                  className={`p-3 rounded-lg border text-xs font-bold text-center transition-all ${
                    verifyResult === 'NO_EFICAZ'
                      ? 'bg-rose-50 border-rose-500 text-rose-700'
                      : 'bg-slate-100 border-slate-300 text-slate-600'
                  }`}
                >
                  ✗ NO EFICAZ (Reabrir Acción)
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">
                Notas y Evidencia de la Verificación en Campo
              </label>
              <textarea
                rows={3}
                value={verifyNotes}
                onChange={(e) => setVerifyNotes(e.target.value)}
                placeholder="Describa la inspección realizada para constatar que la medida fue eficaz y no se han vuelto a presentar desviaciones..."
                className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowVerifyModal(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  verifyAcpmEfficacy(selectedAcpm.id, verifyResult, verifyNotes || 'Verificación aprobada por la dirección HSEQ', 'Dra. Marcela Rincón');
                  setShowVerifyModal(false);
                  setVerifyNotes('');
                }}
                className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold"
              >
                Registrar Verificación
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New ACPM Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateAction} className="bg-slate-50 border border-slate-300 rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-bold text-slate-900">Nueva Acción ACPM</h2>
              <button type="button" onClick={() => setShowNewModal(false)} className="text-slate-600 hover:text-slate-900">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Título de la Acción *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ej: Implementación de barreras y demarcación en zona de cargue..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Módulo Origen</label>
                  <select
                    value={newModule}
                    onChange={(e) => setNewModule(e.target.value as ModuleType)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="SST">SG-SST (Dec 1072)</option>
                    <option value="ENVIRONMENTAL">Gestión Ambiental</option>
                    <option value="PESV">Seguridad Vial (PESV)</option>
                    <option value="ISO_9001">ISO 9001 / Tri-Norma</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Prioridad</label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as 'ALTA' | 'MEDIA' | 'BAJA')}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="ALTA">Alta (Crítica)</option>
                    <option value="MEDIA">Media</option>
                    <option value="BAJA">Baja</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Requisito Legal o Normativo</label>
                <input
                  type="text"
                  value={newRequirement}
                  onChange={(e) => setNewRequirement(e.target.value)}
                  placeholder="Ej: Dec 1072 Art. 2.2.4.6.24 / Res 40595 Paso 8..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Acción Inmediata (Corrección provisional)</label>
                <input
                  type="text"
                  value={newImmediate}
                  onChange={(e) => setNewImmediate(e.target.value)}
                  placeholder="Ej: Despejar inmediatamente el pasillo y aislar la zona..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Acción Correctiva (Plan definitivo)</label>
                <textarea
                  rows={2}
                  value={newCorrective}
                  onChange={(e) => setNewCorrective(e.target.value)}
                  placeholder="Ej: Modificación del layout de almacenamiento y capacitación obligatoria a operadores..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Responsable de Ejecución *</label>
                  <input
                    type="text"
                    required
                    value={newResponsible}
                    onChange={(e) => setNewResponsible(e.target.value)}
                    placeholder="Ej: Carlos Mendoza (Jefe Operaciones)"
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fecha Compromiso</label>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold"
              >
                Crear Acción ACPM
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Cargar / Vincular Evidencia a la Acción ACPM */}
      {showEvidenceModal && selectedAcpm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-teal-600" />
                  <span>Soporte Probatorio de Cumplimiento • {selectedAcpm.code}</span>
                </h3>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Cargue un archivo digital o vincule un soporte existente del repositorio HSEQ para justificar el cierre.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEvidenceModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sub-tabs inside modal */}
            <div className="flex rounded-lg bg-slate-100 p-1 border border-slate-200 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setEvidenceTab('UPLOAD')}
                className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-all ${
                  evidenceTab === 'UPLOAD' ? 'bg-white text-teal-800 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Upload className="w-3.5 h-3.5 text-teal-600" />
                <span>Cargar Nuevo Archivo / Soporte</span>
              </button>
              <button
                type="button"
                onClick={() => setEvidenceTab('EXISTING')}
                className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-all ${
                  evidenceTab === 'EXISTING' ? 'bg-white text-teal-800 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LinkIcon className="w-3.5 h-3.5 text-teal-600" />
                <span>Vincular del Repositorio ({evidences.length})</span>
              </button>
            </div>

            <div className="overflow-y-auto flex-1 pr-1">
              {evidenceTab === 'UPLOAD' ? (
                <form onSubmit={handleUploadEvidence} className="space-y-3.5 text-xs">
                  {/* File drop zone / picker */}
                  <div className="border-2 border-dashed border-teal-300 hover:border-teal-500 rounded-xl p-4 bg-teal-50/40 text-center transition-colors">
                    <input
                      type="file"
                      id="acpm-evidence-file"
                      className="hidden"
                      accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx"
                      onChange={handleFileChange}
                    />
                    <label
                      htmlFor="acpm-evidence-file"
                      className="cursor-pointer flex flex-col items-center justify-center gap-1.5"
                    >
                      <div className="p-2.5 rounded-full bg-teal-100 text-teal-700">
                        <UploadCloud className="w-6 h-6" />
                      </div>
                      <span className="font-bold text-teal-900">
                        {evidenceFileName ? evidenceFileName : 'Haga clic para seleccionar o arrastre el archivo aquí'}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Formatos soportados: PDF, Imágenes fotográficas (PNG, JPG), Documentos Word o Excel (máx. 15MB)
                      </span>
                      {evidenceFileSize && (
                        <span className="text-[10px] font-mono font-bold text-teal-700 bg-teal-100/70 px-2 py-0.5 rounded-full mt-1">
                          Tamaño: {evidenceFileSize}
                        </span>
                      )}
                    </label>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Nombre o Título Descriptivo de la Evidencia *
                    </label>
                    <input
                      type="text"
                      required
                      value={evidenceTitle}
                      onChange={(e) => setEvidenceTitle(e.target.value)}
                      placeholder="Ej: Registro fotográfico demarcación y despeje de pasillo bodega..."
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 focus:outline-none focus:border-teal-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Tipo de Documento</label>
                      <select
                        value={evidenceType}
                        onChange={(e) => setEvidenceType(e.target.value as any)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                      >
                        <option value="PDF">Documento Técnico / Acta (PDF)</option>
                        <option value="IMAGE">Registro Fotográfico / Imagen</option>
                        <option value="CERTIFICATE">Certificado / Aptitud Laboral</option>
                        <option value="DOCUMENT">Hoja de Cálculo / Otro</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Responsable del Cargue</label>
                      <input
                        type="text"
                        value={evidenceUploadedBy}
                        onChange={(e) => setEvidenceUploadedBy(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Etiquetas / Tags (separadas por coma)</label>
                    <input
                      type="text"
                      value={evidenceTags}
                      onChange={(e) => setEvidenceTags(e.target.value)}
                      placeholder="Ej: Inspección, Bodega, Extintores, Cierre ACPM"
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setShowEvidenceModal(false)}
                      className="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Cargar y Vincular Evidencia</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3 text-xs">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      value={existingEvidenceSearch}
                      onChange={(e) => setExistingEvidenceSearch(e.target.value)}
                      placeholder="Buscar por nombre, archivo o etiqueta..."
                      className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 placeholder-slate-400 text-xs focus:outline-none focus:border-teal-500"
                    />
                  </div>

                  {(() => {
                    const unlinked = evidences.filter(
                      evi => !selectedAcpm.evidences.some(ae => ae.id === evi.id) &&
                      (existingEvidenceSearch === '' ||
                        evi.title.toLowerCase().includes(existingEvidenceSearch.toLowerCase()) ||
                        evi.fileName.toLowerCase().includes(existingEvidenceSearch.toLowerCase()) ||
                        evi.tags?.some(t => t.toLowerCase().includes(existingEvidenceSearch.toLowerCase())))
                    );

                    if (unlinked.length === 0) {
                      return (
                        <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                          No hay evidencias disponibles para vincular con este criterio de búsqueda.
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {unlinked.map(evi => (
                          <div
                            key={evi.id}
                            className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="p-2 rounded-lg bg-teal-50 text-teal-700 border border-teal-200 shrink-0">
                                <FileText className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-bold text-slate-900 truncate">{evi.title}</h4>
                                <p className="text-[10px] text-slate-500 truncate">
                                  {evi.fileName} • {evi.fileSize} • Subido por: {evi.uploadedBy}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                attachEvidenceToAcpm(selectedAcpm.id, evi.id);
                                setShowEvidenceModal(false);
                              }}
                              className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] shrink-0 transition-colors cursor-pointer"
                            >
                              + Vincular
                            </button>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
