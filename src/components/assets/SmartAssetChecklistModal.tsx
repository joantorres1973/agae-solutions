'use client';

import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  FileText,
  Camera,
  ShieldAlert,
  History,
  BookOpen,
  Layers,
  Upload,
  UserCheck,
  Lock
} from 'lucide-react';
import {
  SharedAsset,
  Gtc45HazardItem,
  EquipmentAssetCard,
  MasterWorker
} from '@/types';
import {
  SmartAssetChecklistTemplate,
  SmartAssetChecklistItem,
  AssetTechnicalProfile,
  AssetCriterionCriticality,
  computeAssetTechnicalFingerprint,
  generateAiSpecificAssetChecklist,
  saveSmartAssetChecklistTemplate
} from '@/lib/smart-asset-checklists';

interface SmartAssetChecklistModalProps {
  asset: SharedAsset;
  initialTemplate: SmartAssetChecklistTemplate;
  hazards: Gtc45HazardItem[];
  equipmentCards: EquipmentAssetCard[];
  workers: MasterWorker[];
  defaultProfessionalName: string;
  onClose: () => void;
  onSavedAndApproved: (
    updatedTemplate: SmartAssetChecklistTemplate,
    updatedAssetMeta?: Record<string, string | number | boolean>,
    proceedToInspection?: boolean
  ) => void;
}

const MACHINERY_SUBTYPE_OPTIONS = [
  'Laminadora térmica / de papel y artes gráficas',
  'Dobladora / Plegadora de lámina metálica',
  'Guillotina / Cortadora / Refiladora industrial',
  'Torno / Fresadora / Centro de Mecanizado CNC',
  'Prensa hidráulica / Troqueladora industrial',
  'Compresor / Equipo Neumático a Presión',
  'Equipo de Izaje / Montacargas / Estibador',
  'Soldadora / Equipo de Corte Térmico',
  'Banda Transportadora / Línea de Empaque',
  'Herramienta de Poder / Esmeril / Taladro / Sierra',
  'Maquinaria Industrial Específica (Otro)'
];

const ENERGY_OPTIONS = ['ELÉCTRICA', 'MECÁNICA', 'TÉRMICA', 'NEUMÁTICA', 'HIDRÁULICA'];

export const SmartAssetChecklistModal: React.FC<SmartAssetChecklistModalProps> = ({
  asset,
  initialTemplate,
  hazards,
  workers,
  defaultProfessionalName,
  onClose,
  onSavedAndApproved
}) => {
  const [activeTab, setActiveTab] = useState<'PROFILE' | 'CHECKLIST' | 'VERSIONS'>(
    initialTemplate.items.length === 0 ? 'PROFILE' : 'CHECKLIST'
  );

  // Perfil técnico del equipo
  const [profile, setProfile] = useState<AssetTechnicalProfile>(initialTemplate.technicalProfile);
  const [items, setItems] = useState<SmartAssetChecklistItem[]>(initialTemplate.items);
  const [approvalStatus, setApprovalStatus] = useState(initialTemplate.approvalStatus);
  const [currentVersion, setCurrentVersion] = useState(initialTemplate.currentVersion || '1.0');
  const [aiAnalysisSummary, setAiAnalysisSummary] = useState<string>('');

  // Datos de validación y aprobación profesional
  const [approverName, setApproverName] = useState<string>(
    initialTemplate.approvedBy && initialTemplate.approvedBy !== 'Plantilla Normativa Estandarizada AGAE'
      ? initialTemplate.approvedBy
      : defaultProfessionalName || ''
  );
  const [approverLicense, setApproverLicense] = useState<string>(
    initialTemplate.approverRoleOrLicense && initialTemplate.approverRoleOrLicense !== 'Estándar Reglamentario SG-SST'
      ? initialTemplate.approverRoleOrLicense
      : 'Responsable del SG-SST / Licencia SST Vigente'
  );
  const [changeReason, setChangeReason] = useState<string>(
    initialTemplate.versionHistory.length === 0
      ? 'Diseño y validación inicial del checklist específico del equipo'
      : 'Actualización técnica de criterios de inspección del activo'
  );

  // Estado para agregar / editar criterio manualmente
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [newCritSection, setNewCritSection] = useState('Seguridad en Punto de Operación');
  const [newCritQuestion, setNewCritQuestion] = useState('');
  const [newCritMethod, setNewCritMethod] = useState('Inspección visual y prueba funcional sin carga');
  const [newCritCriticality, setNewCritCriticality] = useState<AssetCriterionCriticality>('CRITICA');
  const [newCritRef, setNewCritRef] = useState('Criterio Técnico Profesional SST / Manual del Equipo');
  const [newCritPrompt, setNewCritPrompt] = useState('');

  // Peligros IPERV detectados para el área/proceso/equipo
  const matchedIpevrHazards = useMemo(() => {
    const assetAreaLower = (asset.locationDetails || '').toLowerCase();
    const assetProcLower = (asset.processName || '').toLowerCase();
    const assetNameTokens = (asset.name || '')
      .toLowerCase()
      .split(/\s+/)
      .filter(t => t.length >= 4);

    return (hazards || []).filter(h => {
      const hText = `${h.process || ''} ${h.zone || ''} ${h.activity || ''} ${h.task || ''} ${h.hazardDescription || ''}`.toLowerCase();
      return (
        assetNameTokens.some(tok => hText.includes(tok)) ||
        (assetAreaLower.length > 3 && hText.includes(assetAreaLower)) ||
        (assetProcLower.length > 3 && hText.includes(assetProcLower))
      );
    });
  }, [asset, hazards]);

  const toggleEnergySource = (energy: string) => {
    setProfile(prev => {
      const exists = prev.energySources.includes(energy);
      const next = exists
        ? prev.energySources.filter(e => e !== energy)
        : [...prev.energySources, energy];
      return { ...prev, energySources: next };
    });
    if (approvalStatus === 'APROBADO_VIGENTE') {
      setApprovalStatus('REQUIERE_REVISION_POR_CAMBIO');
    }
  };

  const handleProfileFieldChange = (field: keyof AssetTechnicalProfile, value: string) => {
    setProfile(prev => ({
      ...prev,
      [field]: value,
      updatedAt: new Date().toISOString().split('T')[0]
    }));
    if (approvalStatus === 'APROBADO_VIGENTE') {
      setApprovalStatus('REQUIERE_REVISION_POR_CAMBIO');
    }
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: 'MANUAL' | 'PHOTO'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      if (type === 'MANUAL') {
        setProfile(prev => ({
          ...prev,
          manualFileName: file.name,
          manualFileUrl: dataUrl,
          manualReference: prev.manualReference || file.name
        }));
      } else {
        setProfile(prev => ({
          ...prev,
          assetPhotoName: file.name,
          assetPhotoUrl: dataUrl
        }));
      }
      if (approvalStatus === 'APROBADO_VIGENTE') {
        setApprovalStatus('REQUIERE_REVISION_POR_CAMBIO');
      }
    };
    reader.readAsDataURL(file);
  };

  // Proponer checklist específico con IA
  const handleGenerateWithAi = () => {
    const result = generateAiSpecificAssetChecklist(asset, profile, hazards);
    setItems(result.items);
    setApprovalStatus('BORRADOR_IA');
    setAiAnalysisSummary(result.aiSummaryNote);
    setActiveTab('CHECKLIST');
  };

  const handleSaveCriterion = () => {
    if (!newCritQuestion.trim()) return;

    if (editingItemId) {
      setItems(prev =>
        prev.map(it =>
          it.id === editingItemId
            ? {
                ...it,
                categorySection: newCritSection.trim() || 'Verificación Técnica',
                question: newCritQuestion.trim(),
                verificationMethod: newCritMethod.trim(),
                criticality: newCritCriticality,
                sourceReference: newCritRef.trim(),
                defaultObservationsPrompt: newCritPrompt.trim() || undefined
              }
            : it
        )
      );
      setEditingItemId(null);
    } else {
      const nextNum = items.length + 1;
      const newItem: SmartAssetChecklistItem = {
        id: `crit-man-${Date.now()}`,
        code: `C-${String(nextNum).padStart(2, '0')}`,
        categorySection: newCritSection.trim() || 'Verificación Técnica',
        question: newCritQuestion.trim(),
        verificationMethod: newCritMethod.trim() || 'Inspección visual y funcional',
        criticality: newCritCriticality,
        sourceType: 'CRITERIO_PROFESIONAL',
        sourceReference: newCritRef.trim() || 'Criterio Técnico Profesional SST',
        allowedResponses: ['CONFORME', 'NO_CONFORME', 'NO_APLICA'],
        defaultObservationsPrompt: newCritPrompt.trim() || undefined
      };
      setItems(prev => [...prev, newItem]);
    }

    if (approvalStatus === 'APROBADO_VIGENTE') {
      setApprovalStatus('BORRADOR_IA');
    }

    setNewCritQuestion('');
    setNewCritPrompt('');
  };

  const handleEditCriterion = (item: SmartAssetChecklistItem) => {
    setEditingItemId(item.id);
    setNewCritSection(item.categorySection);
    setNewCritQuestion(item.question);
    setNewCritMethod(item.verificationMethod);
    setNewCritCriticality(item.criticality);
    setNewCritRef(item.sourceReference);
    setNewCritPrompt(item.defaultObservationsPrompt || '');
  };

  const handleDeleteCriterion = (id: string) => {
    setItems(prev =>
      prev
        .filter(it => it.id !== id)
        .map((it, idx) => ({
          ...it,
          code: `C-${String(idx + 1).padStart(2, '0')}`
        }))
    );
    if (approvalStatus === 'APROBADO_VIGENTE') {
      setApprovalStatus('BORRADOR_IA');
    }
  };

  const buildAssetMetaUpdates = (): Record<string, string | number | boolean> => ({
    ...(asset.meta || {}),
    machinerySubtype: profile.machinerySubtype || '',
    manufacturer: profile.manufacturer || '',
    model: profile.model || '',
    serialNumber: profile.serialNumber || '',
    operationalFunction: profile.operationalFunction || '',
    energySources: profile.energySources.join(','),
    technicalSpecs: profile.technicalSpecs || '',
    manualReference: profile.manualReference || '',
    manualKeyPoints: profile.manualKeyPoints || '',
    ...(profile.manualFileName ? { manualFileName: profile.manualFileName } : {}),
    ...(profile.assetPhotoName ? { assetPhotoName: profile.assetPhotoName } : {})
  });

  // Guardar como borrador (sin habilitar aún para inspección)
  const handleSaveDraft = () => {
    const todayIso = new Date().toISOString().split('T')[0];
    const draftTemplate: SmartAssetChecklistTemplate = {
      ...initialTemplate,
      assetId: asset.id,
      assetCode: asset.code,
      assetName: asset.name,
      assetCategory: asset.category,
      isStandardizedGeneric: false,
      approvalStatus: items.length > 0 ? 'BORRADOR_IA' : 'SIN_CONFIGURAR',
      currentVersion,
      technicalProfile: profile,
      items,
      linkedIpevrHazardCodes: matchedIpevrHazards.map(h => h.code || h.id),
      updatedAt: todayIso
    };
    saveSmartAssetChecklistTemplate(draftTemplate);
    onSavedAndApproved(draftTemplate, buildAssetMetaUpdates(), false);
  };

  // Validar y aprobar profesionalmente (habilita el checklist con control de versiones)
  const handleApproveAndPublish = (proceedToInspection: boolean) => {
    if (items.length === 0) return;
    if (!approverName.trim()) return;

    const todayIso = new Date().toISOString().split('T')[0];
    const hadPreviousApproval = initialTemplate.versionHistory.length > 0;
    const prevParts = (initialTemplate.currentVersion || '1.0').split('.').map(Number);
    const nextVersion = hadPreviousApproval
      ? `${prevParts[0] || 1}.${(prevParts[1] || 0) + 1}`
      : '1.0';

    const fingerprint = computeAssetTechnicalFingerprint(asset, profile);

    const newVersionEntry = {
      version: nextVersion,
      approvedAt: todayIso,
      approvedBy: approverName.trim(),
      approverRoleOrLicense: approverLicense.trim() || 'Profesional SG-SST',
      changeReason: changeReason.trim() || 'Aprobación profesional del checklist específico del equipo',
      technicalFingerprint: fingerprint,
      itemsCount: items.length,
      itemsSnapshot: items.map(i => ({ ...i }))
    };

    const approvedTemplate: SmartAssetChecklistTemplate = {
      ...initialTemplate,
      assetId: asset.id,
      assetCode: asset.code,
      assetName: asset.name,
      assetCategory: asset.category,
      isStandardizedGeneric: false,
      approvalStatus: 'APROBADO_VIGENTE',
      currentVersion: nextVersion,
      technicalProfile: profile,
      approvedTechnicalFingerprint: fingerprint,
      changeReviewReason: undefined,
      items,
      approvedBy: approverName.trim(),
      approverRoleOrLicense: approverLicense.trim() || 'Profesional SG-SST',
      approvedAt: todayIso,
      linkedIpevrHazardCodes: matchedIpevrHazards.map(h => h.code || h.id),
      versionHistory: [newVersionEntry, ...(initialTemplate.versionHistory || [])],
      updatedAt: todayIso
    };

    setCurrentVersion(nextVersion);
    setApprovalStatus('APROBADO_VIGENTE');
    saveSmartAssetChecklistTemplate(approvedTemplate);
    onSavedAndApproved(approvedTemplate, buildAssetMetaUpdates(), proceedToInspection);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-300 rounded-2xl max-w-4xl w-full p-5 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200 max-h-[93vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 pb-3 gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-black text-slate-900">
                  Checklist Inteligente por Equipo • {asset.name}
                </h2>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-bold border border-slate-200">
                  {asset.code}
                </span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-teal-50 text-teal-800 font-bold border border-teal-200">
                  Versión v{currentVersion}
                </span>
                {approvalStatus === 'APROBADO_VIGENTE' && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    Aprobado por Profesional SST
                  </span>
                )}
                {approvalStatus === 'BORRADOR_IA' && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 text-[10px] font-bold flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-amber-600" />
                    Borrador Pendiente de Aprobación Profesional
                  </span>
                )}
                {approvalStatus === 'REQUIERE_REVISION_POR_CAMBIO' && (
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-300 text-[10px] font-bold flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3 text-rose-600" />
                    Requiere Revisión por Cambio en el Equipo
                  </span>
                )}
                {approvalStatus === 'SIN_CONFIGURAR' && (
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-300 text-[10px] font-bold">
                    Sin Checklist Específico Configurado
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Criterios adaptados al tipo de maquinaria, manual del fabricante, fotografía técnica y matriz de peligros IPERV.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Alerta de revisión por cambio técnico si aplica */}
        {approvalStatus === 'REQUIERE_REVISION_POR_CAMBIO' && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-900">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold block">
                Atención: Se detectó un cambio en el equipo o en sus condiciones técnicas
              </strong>
              <span className="text-[11px]">
                {initialTemplate.changeReviewReason ||
                  'Las características técnicas del activo fueron modificadas. Verifique los criterios de inspección y apruebe una nueva versión antes de habilitar inspecciones.'}
              </span>
            </div>
          </div>
        )}

        {/* Navegación por pasos/pestañas */}
        <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('PROFILE')}
            className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'PROFILE' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 text-teal-600" />
            <span>1. Ficha Técnica, Manual e IPERV</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('CHECKLIST')}
            className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'CHECKLIST' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-teal-600" />
            <span>2. Criterios Específicos y Aprobación ({items.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('VERSIONS')}
            className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'VERSIONS' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5 text-teal-600" />
            <span>3. Control de Versiones ({initialTemplate.versionHistory.length})</span>
          </button>
        </div>

        {/* Contenido principal scrollable */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
          {/* TAB 1: FICHA TÉCNICA, MANUAL DEL FABRICANTE, FOTO Y CRUCE IPERV */}
          {activeTab === 'PROFILE' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Wrench className="w-4 h-4 text-teal-600" />
                    Identificación Técnica de la Maquinaria / Equipo
                  </span>
                  <span className="text-[10px] text-slate-500">
                    No se inventan especificaciones del fabricante: registre los datos reales del equipo
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Tipo Específico de Maquinaria / Equipo *
                    </label>
                    <input
                      type="text"
                      list="machinery-subtype-list"
                      value={profile.machinerySubtype}
                      onChange={e => handleProfileFieldChange('machinerySubtype', e.target.value)}
                      placeholder="Ej. Laminadora térmica de papel / Dobladora de metal"
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 font-semibold"
                    />
                    <datalist id="machinery-subtype-list">
                      {MACHINERY_SUBTYPE_OPTIONS.map(opt => (
                        <option key={opt} value={opt} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Función Operativa en el Proceso *
                    </label>
                    <input
                      type="text"
                      value={profile.operationalFunction}
                      onChange={e => handleProfileFieldChange('operationalFunction', e.target.value)}
                      placeholder="Ej. Laminado térmico de pliegos impresos por rodillos calientes"
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      Fabricante / Marca (Según placa o manual)
                    </label>
                    <input
                      type="text"
                      value={profile.manufacturer}
                      onChange={e => handleProfileFieldChange('manufacturer', e.target.value)}
                      placeholder="Ej. Autobond / Trumpf / Heidelberg (Dejar vacío si no consta)"
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Modelo / Referencia</label>
                      <input
                        type="text"
                        value={profile.model}
                        onChange={e => handleProfileFieldChange('model', e.target.value)}
                        placeholder="Ej. Mini 76 TH / V-130"
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">N° de Serie</label>
                      <input
                        type="text"
                        value={profile.serialNumber}
                        onChange={e => handleProfileFieldChange('serialNumber', e.target.value)}
                        placeholder="Ej. SN-884120"
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Energías peligrosas presentes en el equipo */}
                <div>
                  <label className="font-semibold text-slate-700 block mb-1.5">
                    Fuentes de Energía y Sistemas Activos en el Equipo:
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ENERGY_OPTIONS.map(en => {
                      const active = profile.energySources.includes(en);
                      return (
                        <button
                          key={en}
                          type="button"
                          onClick={() => toggleEnergySource(en)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                            active
                              ? 'bg-teal-600 text-white border-teal-700 shadow-2xs'
                              : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {en}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Características Técnicas Reales (Voltaje, presión, velocidad, temperatura, dispositivos de seguridad instalados)
                  </label>
                  <textarea
                    rows={2}
                    value={profile.technicalSpecs}
                    onChange={e => handleProfileFieldChange('technicalSpecs', e.target.value)}
                    placeholder="Ej. Alimentación trifásica 220V, rodillo calefactor hasta 110°C, presión neumática 6 bar, guarda frontal en entrada de pliegos..."
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              {/* Manual del fabricante y fotografía del equipo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-200 space-y-2.5">
                  <div className="flex items-center gap-1.5 font-bold text-teal-950">
                    <BookOpen className="w-4 h-4 text-teal-700" />
                    <span>Manual del Fabricante y Documentación Técnica</span>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1 text-[11px]">
                      Referencia del Manual / Ficha Técnica
                    </label>
                    <input
                      type="text"
                      value={profile.manualReference}
                      onChange={e => handleProfileFieldChange('manualReference', e.target.value)}
                      placeholder="Ej. Manual de Operación y Mantenimiento Fabricante Cap. 4"
                      className="w-full bg-white border border-teal-300 rounded-lg p-2 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1 text-[11px]">
                      Puntos Críticos de Inspección indicados por el Fabricante (Separar por punto o línea)
                    </label>
                    <textarea
                      rows={2}
                      value={profile.manualKeyPoints}
                      onChange={e => handleProfileFieldChange('manualKeyPoints', e.target.value)}
                      placeholder="Ej. Verificar distancia de guarda de rodillos <= 6 mm. Comprobar termostato de seguridad antes de calentar..."
                      className="w-full bg-white border border-teal-300 rounded-lg p-2 text-slate-800"
                    />
                  </div>
                  <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-dashed border-teal-400 bg-white hover:bg-teal-50 cursor-pointer text-[11px] font-semibold text-teal-800">
                    <Upload className="w-3.5 h-3.5 text-teal-600" />
                    <span>
                      {profile.manualFileName
                        ? `Manual cargado: ${profile.manualFileName}`
                        : 'Adjuntar Manual o Ficha Técnica (PDF / Imagen)'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={e => handleFileUpload(e, 'MANUAL')}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-slate-900">
                      <Camera className="w-4 h-4 text-teal-600" />
                      <span>Fotografía Técnica del Equipo y Riesgos IPERV</span>
                    </div>
                    <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-dashed border-slate-300 bg-white hover:bg-slate-100 cursor-pointer text-[11px] font-semibold text-slate-700">
                      <Camera className="w-3.5 h-3.5 text-teal-600" />
                      <span>
                        {profile.assetPhotoName
                          ? `Foto registrada: ${profile.assetPhotoName}`
                          : 'Subir Fotografía Real del Equipo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={e => handleFileUpload(e, 'PHOTO')}
                        className="hidden"
                      />
                    </label>
                    {profile.assetPhotoUrl && (
                      <div className="h-24 rounded-lg overflow-hidden border border-slate-200 bg-white flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={profile.assetPhotoUrl}
                          alt={asset.name}
                          className="max-h-full object-contain"
                        />
                      </div>
                    )}
                  </div>

                  {/* Resumen de cruce con IPERV */}
                  <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-amber-900 block">
                      Peligros Identificados en Matriz IPERV ({matchedIpevrHazards.length}):
                    </span>
                    {matchedIpevrHazards.length === 0 ? (
                      <p className="text-[11px] text-amber-800">
                        No se encontraron peligros específicos con el nombre exacto del equipo en IPERV; se evaluarán riesgos mecánicos, eléctricos y térmicos del proceso {asset.processName}.
                      </p>
                    ) : (
                      <ul className="space-y-1 text-[11px] text-amber-950">
                        {matchedIpevrHazards.slice(0, 3).map(h => (
                          <li key={h.id} className="truncate">
                            • <strong>{h.code || h.classification}:</strong> {h.hazardDescription} (Nivel {h.riskInterpretation})
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>

              {/* Botón de Generación Inteligente con IA */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-900 via-slate-900 to-teal-950 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-teal-300" />
                    <span className="font-black text-xs uppercase tracking-wider text-teal-200">
                      Motor IA de Checklists Específicos por Maquinaria
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-relaxed max-w-xl">
                    Genera criterios diferenciados para <strong>{profile.machinerySubtype || asset.name}</strong> cruzando su función operativa, energías activas, puntos del manual del fabricante y peligros de la IPERV.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateWithAi}
                  className="px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg cursor-pointer shrink-0 transition-all"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Proponer Checklist Específico con IA</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: CRITERIOS DEL CHECKLIST, EDICIÓN Y VALIDACIÓN PROFESIONAL */}
          {activeTab === 'CHECKLIST' && (
            <div className="space-y-4">
              {aiAnalysisSummary && (
                <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-teal-950 text-[11px] flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-bold">Análisis Técnico IA: </strong>
                    <span>{aiAnalysisSummary}</span>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 text-xs">
                    Criterios de Verificación Específicos para {asset.name} ({items.length})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Respuestas habilitadas en cada ítem: <strong>Cumple (Conforme)</strong>, <strong>No cumple (No Conforme)</strong> y <strong>No aplica (N/A)</strong>.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleGenerateWithAi}
                  className="px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                  <span>Regenerar / Actualizar Propuesta IA</span>
                </button>
              </div>

              {/* Lista de criterios */}
              {items.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-300 space-y-3">
                  <Wrench className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">
                    Aún no se han definido los criterios específicos de inspección para {asset.name}.
                  </p>
                  <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                    Para maquinaria industrial no se utilizan listas genéricas. Genere la propuesta técnica con IA desde la ficha del equipo o agregue los criterios manualmente.
                  </p>
                  <button
                    type="button"
                    onClick={handleGenerateWithAi}
                    className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generar Checklist para {profile.machinerySubtype || asset.name}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-teal-300 transition-all space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-teal-100 text-teal-900">
                            #{idx + 1} ({item.code})
                          </span>
                          <span className="font-bold text-slate-800 text-[11px]">
                            {item.categorySection}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              item.criticality === 'CRITICA'
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : item.criticality === 'MAYOR'
                                  ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                  : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            Criticidad: {item.criticality}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] text-slate-600 font-medium">
                            Fuente: {item.sourceReference}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditCriterion(item)}
                            className="p-1 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-teal-700 hover:border-teal-300 cursor-pointer"
                            title="Editar este criterio"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCriterion(item.id)}
                            className="p-1 rounded-md bg-white border border-slate-200 text-rose-500 hover:bg-rose-50 cursor-pointer"
                            title="Eliminar este criterio"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-slate-900 font-semibold text-xs leading-relaxed">
                        {item.question}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 pt-1 border-t border-slate-200/70">
                        <span>Método de verificación: <strong>{item.verificationMethod}</strong></span>
                        <span>Respuestas: <strong>Cumple • No cumple • No aplica</strong> + Observaciones</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Formulario para agregar o editar criterio */}
              <div className="p-3.5 rounded-xl bg-white border border-slate-300 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-teal-600" />
                    <span>{editingItemId ? 'Editar Criterio Seleccionado' : 'Agregar Nuevo Criterio Técnico al Checklist'}</span>
                  </span>
                  {editingItemId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItemId(null);
                        setNewCritQuestion('');
                      }}
                      className="text-[11px] text-slate-500 hover:text-slate-800 underline cursor-pointer"
                    >
                      Cancelar edición
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1 text-[11px]">
                      Componente / Sistema del Equipo
                    </label>
                    <input
                      type="text"
                      value={newCritSection}
                      onChange={e => setNewCritSection(e.target.value)}
                      placeholder="Ej. Rodillos Calefactores / Cortina Óptica"
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1 text-[11px]">
                      Criticidad en Seguridad
                    </label>
                    <select
                      value={newCritCriticality}
                      onChange={e => setNewCritCriticality(e.target.value as AssetCriterionCriticality)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-bold"
                    >
                      <option value="CRITICA">CRÍTICA (Detiene operación si No Cumple)</option>
                      <option value="MAYOR">MAYOR (Requiere acción correctiva)</option>
                      <option value="MENOR">MENOR (Observación preventiva)</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1 text-[11px]">
                      Fuente Técnica / Referencia
                    </label>
                    <input
                      type="text"
                      value={newCritRef}
                      onChange={e => setNewCritRef(e.target.value)}
                      placeholder="Ej. Manual del Fabricante pág. 14 / IPERV"
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1 text-[11px]">
                    Criterio / Pregunta de Verificación Específica *
                  </label>
                  <textarea
                    rows={2}
                    value={newCritQuestion}
                    onChange={e => setNewCritQuestion(e.target.value)}
                    placeholder="Redacte la condición específica a verificar en este equipo..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={newCritMethod}
                    onChange={e => setNewCritMethod(e.target.value)}
                    placeholder="Método de verificación (ej. Prueba funcional en vacío / Inspección visual)"
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={handleSaveCriterion}
                    className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{editingItemId ? 'Actualizar Criterio' : '+ Agregar Criterio'}</span>
                  </button>
                </div>
              </div>

              {/* Bloque obligatorio de Validación y Aprobación Profesional */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-300 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                    <div>
                      <h4 className="font-black text-emerald-950 text-xs">
                        Validación y Aprobación Profesional Obligatoria
                      </h4>
                      <p className="text-[11px] text-emerald-800">
                        La IA propone criterios de apoyo, pero no habilita el checklist ni determina por sí sola que el equipo es seguro para operar. El profesional SST valida y aprueba esta plantilla.
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-white border border-emerald-300 text-emerald-900 font-mono text-[10px] font-bold shrink-0">
                    Control de Versiones Activo
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="font-bold text-emerald-950 block mb-1 text-[11px]">
                      Profesional Responsable que Aprueba *
                    </label>
                    <input
                      type="text"
                      list="sst-approvers-workers-list"
                      value={approverName}
                      onChange={e => setApproverName(e.target.value)}
                      placeholder="Nombre del Profesional SST"
                      className="w-full bg-white border border-emerald-300 rounded-lg p-2 text-slate-900 font-semibold"
                    />
                    <datalist id="sst-approvers-workers-list">
                      {workers.map(w => (
                        <option key={w.id} value={`${w.firstName} ${w.lastName}`} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="font-bold text-emerald-950 block mb-1 text-[11px]">
                      Cargo / Licencia SST *
                    </label>
                    <input
                      type="text"
                      value={approverLicense}
                      onChange={e => setApproverLicense(e.target.value)}
                      placeholder="Ej. Especialista SST - Lic. 49120"
                      className="w-full bg-white border border-emerald-300 rounded-lg p-2 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-emerald-950 block mb-1 text-[11px]">
                      Motivo de la Versión / Aprobación
                    </label>
                    <input
                      type="text"
                      value={changeReason}
                      onChange={e => setChangeReason(e.target.value)}
                      placeholder="Ej. Aprobación inicial según manual e IPERV"
                      className="w-full bg-white border border-emerald-300 rounded-lg p-2 text-slate-900"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: HISTORIAL DE VERSIONES DE LA PLANTILLA DEL ACTIVO */}
          {activeTab === 'VERSIONS' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-xs">
                  Historial de Versiones Aprobadas del Checklist ({asset.code})
                </span>
                <span className="text-[11px] text-slate-500">
                  Versión actual: <strong>v{currentVersion}</strong>
                </span>
              </div>

              {initialTemplate.versionHistory.length === 0 ? (
                <div className="p-8 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-slate-500">
                  Aún no hay versiones aprobadas en el historial de este activo. Al aprobar el checklist en la pestaña 2 se generará la versión v1.0.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {initialTemplate.versionHistory.map((ver, idx) => (
                    <div
                      key={`${ver.version}-${idx}`}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-900 font-mono font-bold text-xs">
                            Versión v{ver.version}
                          </span>
                          <span className="text-slate-600 text-[11px] font-medium">
                            Fecha de aprobación: {ver.approvedAt}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-emerald-700">
                          {ver.itemsCount} criterios aprobados
                        </span>
                      </div>
                      <p className="text-xs text-slate-800 font-semibold">
                        Motivo: {ver.changeReason}
                      </p>
                      <div className="text-[11px] text-slate-500">
                        Aprobado profesionalmente por: <strong>{ver.approvedBy}</strong> ({ver.approverRoleOrLicense})
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={handleSaveDraft}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Guardar Borrador sin Aprobar</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="button"
              disabled={items.length === 0 || !approverName.trim()}
              onClick={() => handleApproveAndPublish(false)}
              className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Aprobar Plantilla v{currentVersion}</span>
            </button>

            <button
              type="button"
              disabled={items.length === 0 || !approverName.trim()}
              onClick={() => handleApproveAndPublish(true)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Aprobar e Iniciar Inspección</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
